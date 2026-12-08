/**
 * payslipPdfParser.js
 * Extrator especializado em Holerites / Recibos de Pagamento (PDF único multipágina,
 * PDFs individuais e pacotes compactados .ZIP).
 * Extrai dados cadastrais (incluindo CPF e Cargo), bases, totais e todas as rubricas
 * detalhadas (proventos, descontos e referências) para integração com Youk Manager / Flit
 * e o módulo RH do Nex-Ai CLINIC.
 */

import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';

// Configuração do Worker do PDF.js
try {
  if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
} catch (e) {
  console.warn('Configuração de worker do PDF.js:', e);
}

// Utilitários de parsing de valores monetários e números em PT-BR
export function parseCurrencyBR(valStr) {
  if (valStr === null || valStr === undefined || valStr === '') return 0;
  if (typeof valStr === 'number') return valStr;
  const clean = String(valStr)
    .replace(/[^\d,-]/g, '')
    .replace(',', '.');
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
}

export function formatCurrencyBR(num) {
  if (num === null || num === undefined) return '0,00';
  return Number(num).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function normalizeDigits(val) {
  return String(val || '').replace(/\D/g, '');
}

// Normalizador de texto para comparação de nomes (remove acentos e espaços extras)
export function normalizeName(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extrai texto posicional com coordenadas de um PDF, agrupado por página.
 */
export async function extractPdfTextItemsByPage(arrayBuffer) {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const pages = [];

  try {
    const totalPages = pdf.numPages;
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const items = (textContent.items || [])
        .map(it => ({
          str: (it.str || '').trim(),
          x: Math.round(it.transform[4]),
          y: Math.round(it.transform[5]),
          w: Math.round(it.width || 0),
          h: Math.round(it.height || 0),
          page: pageNum
        }))
        .filter(it => it.str.length > 0);

      pages.push({
        pageNum,
        totalPages,
        height: viewport.height || 842,
        width: viewport.width || 595,
        items
      });
    }
  } finally {
    try {
      if (pdf && typeof pdf.destroy === 'function') {
        await pdf.destroy();
      }
    } catch (_) {}
  }

  return pages;
}

/**
 * Compatibilidade: retorna todos os itens planos de todas as páginas de um PDF.
 */
export async function extractPdfTextItems(arrayBuffer) {
  const pages = await extractPdfTextItemsByPage(arrayBuffer);
  return pages.flatMap(p => p.items);
}

/**
 * Agrupa itens do PDF em linhas baseadas na coordenada Y (tolerância de +- 3px)
 */
export function groupItemsIntoLines(items) {
  // Ordena por página, depois por Y decrescente (topo para baixo) e X crescente (esquerda para direita)
  const sorted = [...items].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    if (Math.abs(b.y - a.y) > 3) return b.y - a.y;
    return a.x - b.x;
  });

  const lines = [];
  let curLine = [];
  let lastY = null;
  let lastPage = null;

  for (const it of sorted) {
    if (lastY === null || (it.page === lastPage && Math.abs(it.y - lastY) <= 3)) {
      curLine.push(it);
      lastY = it.y;
      lastPage = it.page;
    } else {
      curLine.sort((a, b) => a.x - b.x);
      lines.push(curLine);
      curLine = [it];
      lastY = it.y;
      lastPage = it.page;
    }
  }

  if (curLine.length) {
    curLine.sort((a, b) => a.x - b.x);
    lines.push(curLine);
  }

  return lines;
}

// Frases de cabeçalho/rubricas que nunca representam o nome de um colaborador
const INVALID_EXACT_PHRASES = [
  'NOME DO FUNCIONARIO', 'ASSINATURA DO FUNCIONARIO', 'RECIBO DE PAGAMENTO',
  'DEMONSTRATIVO DE PAGAMENTO', 'FOLHA MENSAL', 'TOTAL DE VENCIMENTOS',
  'TOTAL DE DESCONTOS', 'VALOR LIQUIDO', 'SALARIO BASE', 'DIAS NORMAIS',
  'VALE TRANSPORTE', 'TROCO DO MES', 'HORAS EXTRAS'
];

// Termos usados apenas quando validamos heurísticas soltas (nome de arquivo / fallback)
const STRICT_NON_NAME_WORDS = [
  'NORMAIS', 'VENCIMENTOS', 'DESCONTOS', 'LIQUIDO', 'DEMONSTRATIVO',
  'FOLHA', 'RECIBO', 'PAGAMENTO', 'ASSINATURA', 'INSS', 'FGTS', 'IRRF',
  'INSALUBRIDADE', 'ALIMENTACAO', 'TRANSPORTE', 'EMPRESTIMO',
  'PISO', 'EXTRAS', 'REFLEXO', 'DSR', 'MENSALISTA', 'COMPLEMENTO', 'FUNCAO'
];

export function isValidEmployeeName(name, strict = false) {
  if (!name || typeof name !== 'string') return false;
  const clean = normalizeName(name);
  if (clean.length < 3) return false;
  // Deve conter ao menos uma palavra com 2+ letras
  if (!/[A-Z]{2,}/.test(clean)) return false;

  for (const phrase of INVALID_EXACT_PHRASES) {
    if (clean === phrase || clean.startsWith(phrase + ' ')) return false;
  }

  if (strict) {
    const words = new Set(clean.split(' '));
    for (const term of STRICT_NON_NAME_WORDS) {
      if (words.has(term)) return false;
    }
  }

  return true;
}

// Remove conectivos e preposições comuns em nomes em português (DE, DA, DO, DOS, DAS, E)
export function getNameTokens(normalizedStr) {
  const stopwords = new Set(['DE', 'DA', 'DO', 'DOS', 'DAS', 'E']);
  return (normalizedStr || '')
    .split(' ')
    .filter(t => t.length > 0 && !stopwords.has(t));
}

// Coeficiente de Dice / Bigramas para similaridade textual
export function diceCoefficient(str1, str2) {
  const s1 = (str1 || '').replace(/\s+/g, '');
  const s2 = (str2 || '').replace(/\s+/g, '');
  if (s1 === s2) return 1.0;
  if (s1.length < 2 || s2.length < 2) return 0.0;

  const getBigrams = (str) => {
    const bigrams = new Map();
    for (let i = 0; i < str.length - 1; i++) {
      const bg = str.slice(i, i + 2);
      bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
    }
    return bigrams;
  };

  const bg1 = getBigrams(s1);
  const bg2 = getBigrams(s2);
  let intersection = 0;

  for (const [bg, count] of bg1.entries()) {
    if (bg2.has(bg)) {
      intersection += Math.min(count, bg2.get(bg));
    }
  }

  const total = (s1.length - 1) + (s2.length - 1);
  return total > 0 ? (2.0 * intersection) / total : 0;
}

// Distância de Levenshtein
export function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + cost
      );
    }
  }
  return d[m][n];
}

// Similaridade combinada de nomes (Levenshtein + Dice + Token Jaccard)
export function nameSimilarity(str1, str2) {
  const n1 = normalizeName(str1);
  const n2 = normalizeName(str2);
  if (!n1 || !n2) return 0;
  if (n1 === n2) return 1.0;

  const c1 = n1.replace(/\s+/g, '');
  const c2 = n2.replace(/\s+/g, '');
  if (c1 === c2) return 1.0;

  const dice = diceCoefficient(c1, c2);
  const maxLen = Math.max(c1.length, c2.length);
  const levDist = levenshteinDistance(c1, c2);
  const levScore = maxLen > 0 ? (1.0 - levDist / maxLen) : 0;

  const tokens1 = getNameTokens(n1);
  const tokens2 = getNameTokens(n2);
  const set2 = new Set(tokens2);
  const common = tokens1.filter(t => set2.has(t)).length;
  const tokenJaccard = common / (new Set([...tokens1, ...tokens2]).size || 1);

  return (levScore * 0.4) + (dice * 0.3) + (tokenJaccard * 0.3);
}

function isTableHeaderLine(lineStr) {
  const norm = normalizeName(lineStr);
  return norm.includes('CODIGO') && norm.includes('DESCRICAO') && norm.includes('VENCIMENTOS');
}

function parseFilenameMetadata(fileName) {
  const meta = { month: '', year: '', employeeCode: '', employeeName: '' };
  if (!fileName) return meta;

  // Padrão Alterdata: 370-09-2026-M-5-SUILAJULIANARODRIGUESNOGUEIRA-Recibo de Pagamento.pdf
  const fnMatch = fileName.match(/(\d+)-(\d{2})-(\d{4})-[A-Za-z]+-(\d+)-([A-Za-z0-9_]+)/i);
  if (fnMatch) {
    meta.month = fnMatch[2];
    meta.year = fnMatch[3];
    meta.employeeCode = fnMatch[4];
    meta.employeeName = fnMatch[5].replace(/_/g, ' ').trim();
    return meta;
  }

  // Padrão individual: "5 - SUILA JULIANA.pdf"
  const altMatch1 = fileName.match(/^(\d+)[\s_-]+([A-Za-zÀ-ÿ\s]+?)(?:[-_.]|$)/);
  if (altMatch1) {
    meta.employeeCode = altMatch1[1];
    meta.employeeName = altMatch1[2].trim();
    return meta;
  }

  const cleanFn = fileName.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ').trim();
  // Só aproveita nome solto do arquivo se parecer nome de pessoa, não nome de lote como "HOLERITES NOVEMBRO"
  const fnNorm = normalizeName(cleanFn);
  if (
    /[A-Za-zÀ-ÿ]{3,}/.test(cleanFn) &&
    !fnNorm.includes('HOLERITE') &&
    !fnNorm.includes('FOLHA') &&
    isValidEmployeeName(cleanFn, true)
  ) {
    meta.employeeName = cleanFn;
  }

  return meta;
}

/**
 * Analisa uma única página (que pode ter 1 via ou 2 vias idênticas empilhadas)
 * e retorna o objeto estruturado do contracheque.
 */
export function parsePayslipPageItems(pageItems, fileName = '', pageHeight = 842, pageNum = 1) {
  const allLines = groupItemsIntoLines(pageItems);
  const fnMeta = parseFilenameMetadata(fileName);

  const payslip = {
    fileName,
    pageNumber: pageNum,
    companyName: 'DIALIZE BETIM SOLUCOES MEDICAS LTDA',
    companyCnpj: '58.476.786/0001-06',
    receiptType: 'Demonstrativo de Pagamento',
    month: fnMeta.month || '',
    year: fnMeta.year || '',
    periodLabel: '',
    employeeCode: fnMeta.employeeCode || '',
    employeeName: '',
    cpf: '',
    role: '',
    cbo: '',
    admissionDate: '',
    department: '1',
    branch: '1',
    contractType: 'Mensalista',
    baseSalary: 0,
    grossEarnings: 0,
    totalDiscounts: 0,
    netSalary: 0,
    baseInss: 0,
    baseFgts: 0,
    fgtsValue: 0,
    baseIrrf: 0,
    irrfRate: 0,
    events: [],
    rawLines: allLines
  };

  // Detecta páginas com 2 vias empilhadas (superior y > midY e inferior y <= midY).
  // Isola apenas UMA via completa para impedir duplicação de verbas ou interferência nos blocos finais.
  const midY = pageHeight ? Math.round(pageHeight * 0.495) : 420;
  const topLines = allLines.filter(l => l[0].y > midY);
  const bottomLines = allLines.filter(l => l[0].y <= midY);

  const hasTopTable = topLines.some(l => isTableHeaderLine(l.map(it => it.str).join(' ')));
  const hasBottomTable = bottomLines.some(l => isTableHeaderLine(l.map(it => it.str).join(' ')));

  let targetLines = allLines;
  if (hasTopTable && hasBottomTable) {
    // Ambas as vias estão completas (padrão Domínio e Alterdata 2 vias): usar via superior por ter menor risco de corte no rodapé
    targetLines = topLines;
  } else if (hasTopTable && !hasBottomTable) {
    // Só a via superior tem tabela -> verifica se toda a página faz parte de uma via única
    targetLines = allLines;
  } else if (!hasTopTable && hasBottomTable) {
    targetLines = bottomLines;
  }

  // Localiza limites verticais e coordenadas horizontais dinâmicas das colunas da tabela
  let headerY = null;
  let footerY = null;
  let refColX = null;
  let earnColX = null;
  let discColX = null;
  let sigHeaderX = null;

  for (const l of targetLines) {
    const text = l.map(it => it.str).join(' ');
    for (const it of l) {
      if (it.str.includes('Assinatura') && it.x > 500) {
        sigHeaderX = sigHeaderX === null ? it.x : Math.min(sigHeaderX, it.x);
      }
    }

    if (isTableHeaderLine(text)) {
      if (headerY === null || l[0].y > headerY) {
        headerY = l[0].y;
        refColX = l.find(it => normalizeName(it.str).includes('REFERENCIA'))?.x ?? null;
        earnColX = l.find(it => normalizeName(it.str).includes('VENCIMENTOS'))?.x ?? null;
        discColX = l.find(it => normalizeName(it.str).includes('DESCONTOS'))?.x ?? null;
      }
    }
    if (text.includes('Total de Vencimentos') || text.includes('Salário Base') || text.includes('Valor Líquido')) {
      if (footerY === null || l[0].y > footerY) {
        // Primeiro rodapé abaixo da tabela
        if (!text.includes('Salário Base') || footerY === null) {
          footerY = l[0].y;
        }
      }
    }
  }

  // Limites X exatos calculados a partir dos cabeçalhos da tabela (com margens seguras)
  const descMaxX = refColX ? Math.min(Math.max(refColX - 2, 265), 300) : 295;
  const earnMinX = (refColX && earnColX)
    ? Math.round((refColX + 45 + earnColX) / 2)
    : 353;
  const discMinX = (earnColX && discColX)
    ? Math.round((earnColX + 60 + discColX) / 2)
    : 442;
  const tableMaxX = (sigHeaderX && sigHeaderX > 510) ? sigHeaderX - 8 : 525;

  let grossExplicitlyRead = false;
  let discExplicitlyRead = false;
  let netExplicitlyRead = false;

  // Extração estrutural apenas dentro da via selecionada (targetLines)
  for (let i = 0; i < targetLines.length; i++) {
    const line = targetLines[i];
    const lineStr = line.map(it => it.str).join(' ');

    // Razão Social da Empresa
    if (
      (lineStr.includes('DIALIZE') || lineStr.includes('SOLUCOES MEDICAS') || (i === 0 && lineStr.length > 5 && !lineStr.includes('CNPJ'))) &&
      !lineStr.includes('Vencimentos') &&
      !lineStr.includes('Nome do Funcionário')
    ) {
      const cleanedCompany = lineStr.replace(/CNPJ:\s*[\d./-]+.*$/i, '').replace(/^\d+\s*-\s*/, '').trim();
      if (cleanedCompany.length > 3) {
        payslip.companyName = cleanedCompany;
      }
    }

    // CNPJ da Empresa
    const cnpjMatch = lineStr.match(/(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})/);
    if (cnpjMatch) {
      payslip.companyCnpj = cnpjMatch[1];
    }

    // Competência / Mês e Ano (ex: "Novembro de 2026" ou "11/2026")
    const monthYearMatch = lineStr.match(/(Janeiro|Fevereiro|Março|Marco|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro)\s+de\s+(\d{4})/i);
    if (monthYearMatch) {
      const monthMap = {
        'janeiro': '01', 'fevereiro': '02', 'março': '03', 'marco': '03', 'abril': '04',
        'maio': '05', 'junho': '06', 'julho': '07', 'agosto': '08', 'setembro': '09',
        'outubro': '10', 'novembro': '11', 'dezembro': '12'
      };
      payslip.month = monthMap[monthYearMatch[1].toLowerCase()] || payslip.month || '01';
      payslip.year = monthYearMatch[2];
      payslip.periodLabel = `${monthYearMatch[1]} de ${monthYearMatch[2]}`;
    } else if (!payslip.month && (lineStr.includes('Folha') || lineStr.includes('Competência'))) {
      const slashMonth = lineStr.match(/\b(0[1-9]|1[0-2])\/(20\d{2})\b/);
      if (slashMonth) {
        payslip.month = slashMonth[1];
        payslip.year = slashMonth[2];
      }
    }

    // Tipo do Recibo
    if (lineStr.includes('Folha Mensal') || lineStr.includes('Mensalista')) {
      payslip.receiptType = 'Demonstrativo de Pagamento';
      payslip.contractType = 'Mensalista';
    }

    // Identificação do Funcionário (Código, Nome, CPF, CBO, Depto, Filial) + Linha seguinte (Cargo + Admissão)
    const isEmployeeHeaderLine = (
      (lineStr.includes('Nome do Funcionário') || lineStr.includes('Nome do Empregado') || lineStr.includes('Nome do Colaborador')) &&
      !lineStr.includes('Assinatura') &&
      !lineStr.includes('Vencimentos') &&
      !lineStr.includes('Descrição') &&
      !lineStr.includes('Referência')
    );

    if (isEmployeeHeaderLine && i + 1 < targetLines.length && !payslip.employeeName) {
      const empLine = targetLines[i + 1];
      const codeItem = empLine.find(it => it.x < 50 && /^\d+$/.test(it.str));
      if (codeItem) {
        payslip.employeeCode = codeItem.str;
      }

      // Captura CPF na mesma linha do funcionário (padrão Domínio)
      const cpfItem = empLine.find(it => /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(it.str));
      if (cpfItem) {
        const cpfMatch = cpfItem.str.match(/(\d{3}\.\d{3}\.\d{3}-\d{2})/);
        if (cpfMatch) payslip.cpf = cpfMatch[1];
      }

      // Nome completo (aceita nomes extensos que avançam visualmente sobre x=270..360, excluindo CPF)
      const nameItems = empLine.filter(
        it => it.x >= 35 && it.x < 365 && it !== cpfItem && !/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(it.str)
      );
      if (nameItems.length > 0) {
        const candidateName = nameItems.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
        if (isValidEmployeeName(candidateName, false)) {
          payslip.employeeName = candidateName;
        }
      }

      // CBO, Departamento e Filial
      const cboItem = empLine.find(it => it.x >= 350 && it.x < 420 && /^\d{4,6}$/.test(it.str));
      if (cboItem) payslip.cbo = cboItem.str;

      const deptItem = empLine.find(it => it.x >= 420 && it.x < 475 && /^\d+$/.test(it.str));
      if (deptItem) payslip.department = deptItem.str;

      const branchItem = empLine.find(it => it.x >= 475 && it.x < tableMaxX && /^\d+$/.test(it.str));
      if (branchItem) payslip.branch = branchItem.str;

      // Linha imediatamente abaixo do nome: Cargo e Data de Admissão (suporta qualquer cargo!)
      if (i + 2 < targetLines.length) {
        const roleLine = targetLines[i + 2];
        const roleLineStr = roleLine.map(it => it.str).join(' ');
        if (!isTableHeaderLine(roleLineStr)) {
          const admMatch = roleLineStr.match(/(\d{2}\/\d{2}\/\d{4})/);
          if (admMatch && !payslip.admissionDate) {
            payslip.admissionDate = admMatch[1];
          }
          const roleItems = roleLine.filter(
            it => it.x >= 35 && it.x < 365 && !/admiss[aã]o/i.test(it.str) && !/^\d{2}\/\d{2}\/\d{4}$/.test(it.str)
          );
          if (roleItems.length > 0 && !payslip.role) {
            payslip.role = roleItems.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
          }
        }
      }
    }

    // Formato inline ("Nome: ...", "Funcionário: ...")
    if (!payslip.employeeName && (lineStr.includes('Nome:') || lineStr.includes('Funcionário:') || lineStr.includes('Empregado:'))) {
      const inlineMatch = lineStr.match(/(?:Nome|Funcionário|Empregado):\s*([A-Za-zÀ-ÿ\s]+)/i);
      if (inlineMatch && isValidEmployeeName(inlineMatch[1], false)) {
        payslip.employeeName = inlineMatch[1].trim();
      }
    }

    // Fallback de Cargo e Admissão caso não tenha vindo na estrutura padrão acima
    if (!payslip.admissionDate && lineStr.includes('Admissão:')) {
      const admMatch = lineStr.match(/(\d{2}\/\d{2}\/\d{4})/);
      if (admMatch) payslip.admissionDate = admMatch[1];
      if (!payslip.role) {
        const roleItems = line.filter(it => it.x >= 35 && it.x < 365 && !/admiss[aã]o/i.test(it.str));
        if (roleItems.length > 0) payslip.role = roleItems.map(it => it.str).join(' ').trim();
      }
    }

    // Totais de Vencimentos e Descontos
    if (lineStr.includes('Total de Vencimentos') || lineStr.includes('Total de Descontos')) {
      if (i + 1 < targetLines.length) {
        const nextLine = targetLines[i + 1];
        const earnVal = nextLine.find(it => it.x >= earnMinX && it.x < discMinX && /[\d.,]+/.test(it.str));
        const discVal = nextLine.find(it => it.x >= discMinX && it.x < tableMaxX && /[\d.,]+/.test(it.str));
        if (earnVal) {
          payslip.grossEarnings = parseCurrencyBR(earnVal.str);
          grossExplicitlyRead = true;
        }
        if (discVal) {
          payslip.totalDiscounts = parseCurrencyBR(discVal.str);
          discExplicitlyRead = true;
        }
      }
    }

    // Valor Líquido
    if (lineStr.includes('Valor Líquido')) {
      const netValItem = line.find(it => it.x >= discMinX - 25 && it.x < tableMaxX && /\d/.test(it.str));
      if (netValItem) {
        payslip.netSalary = parseCurrencyBR(netValItem.str);
        netExplicitlyRead = true;
      } else if (i + 1 < targetLines.length) {
        const nextLine = targetLines[i + 1];
        const nextNetVal = nextLine.find(it => it.x >= discMinX - 25 && it.x < tableMaxX && /\d/.test(it.str));
        if (nextNetVal) {
          payslip.netSalary = parseCurrencyBR(nextNetVal.str);
          netExplicitlyRead = true;
        }
      }
    }

    // Linha de Bases (Salário Base, Sal. Contr. INSS, Base Cálc. FGTS, F.G.T.S do Mês, Base Cálc. IRRF, Faixa IRRF)
    if (lineStr.includes('Salário Base') || lineStr.includes('Sal. Contr. INSS') || lineStr.includes('Base Cálc. FGTS')) {
      let baseLine = null;
      for (let k = i + 1; k < Math.min(i + 4, targetLines.length); k++) {
        if (targetLines[k].some(it => /^\d{1,3}(?:\.\d{3})*,\d{2}$/.test(it.str))) {
          baseLine = targetLines[k];
          break;
        }
      }

      if (baseLine) {
        const baseSalItem = baseLine.find(it => it.x < 80);
        if (baseSalItem) payslip.baseSalary = parseCurrencyBR(baseSalItem.str);

        const inssItem = baseLine.find(it => it.x >= 80 && it.x < 180);
        if (inssItem) payslip.baseInss = parseCurrencyBR(inssItem.str);

        const fgtsItem = baseLine.find(it => it.x >= 180 && it.x < 280);
        if (fgtsItem) payslip.baseFgts = parseCurrencyBR(fgtsItem.str);

        const fgtsMonthItem = baseLine.find(it => it.x >= 280 && it.x < earnMinX);
        if (fgtsMonthItem) payslip.fgtsValue = parseCurrencyBR(fgtsMonthItem.str);

        const irrfItem = baseLine.find(it => it.x >= earnMinX && it.x < discMinX);
        if (irrfItem) payslip.baseIrrf = parseCurrencyBR(irrfItem.str);

        const irrfRateItem = baseLine.find(it => it.x >= discMinX && it.x < tableMaxX);
        if (irrfRateItem) payslip.irrfRate = parseCurrencyBR(irrfRateItem.str);
      }
    }
  }

  // Extração das Rubricas / Verbas estritamente dentro da tabela de eventos (sem margem de assinatura)
  for (const line of targetLines) {
    const firstIt = line[0];
    const isWithinTableBounds = (headerY && footerY)
      ? (firstIt.y < headerY - 2 && firstIt.y > footerY + 2)
      : true;

    if (isWithinTableBounds && firstIt && /^\d{1,5}$/.test(firstIt.str) && firstIt.x < 35) {
      const lineStrFull = line.map(it => it.str).join(' ');
      if (
        (!payslip.employeeName || !lineStrFull.includes(payslip.employeeName)) &&
        !lineStrFull.includes('Código') &&
        !lineStrFull.includes('Admissão') &&
        !lineStrFull.includes('Departamento') &&
        !lineStrFull.includes('Filial') &&
        !lineStrFull.includes('CBO')
      ) {
        const code = firstIt.str;
        const descItems = line.filter(it => it.x >= 35 && it.x < descMaxX);
        const refItems = line.filter(it => it.x >= descMaxX && it.x < earnMinX);
        const earnItems = line.filter(it => it.x >= earnMinX && it.x < discMinX);
        const discItems = line.filter(it => it.x >= discMinX && it.x < tableMaxX);

        const description = descItems.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
        const reference = refItems.length > 0 ? refItems.map(it => it.str).join(' ').trim() : '0';
        const earnings = earnItems.length > 0
          ? earnItems.reduce((acc, it) => acc + parseCurrencyBR(it.str), 0)
          : 0;
        const discounts = discItems.length > 0
          ? discItems.reduce((acc, it) => acc + parseCurrencyBR(it.str), 0)
          : 0;

        if (description && (earnings > 0 || discounts > 0 || code)) {
          payslip.events.push({
            code,
            description,
            reference,
            earnings: Math.round(earnings * 100) / 100,
            discounts: Math.round(discounts * 100) / 100
          });
        }
      }
    }
  }

  // Fallbacks: caso o nome ou código não tenham sido lidos do PDF, usa os metadados do arquivo
  if (!payslip.employeeName && fnMeta.employeeName && isValidEmployeeName(fnMeta.employeeName, true)) {
    payslip.employeeName = fnMeta.employeeName;
  }
  if (!payslip.employeeCode && fnMeta.employeeCode) {
    payslip.employeeCode = fnMeta.employeeCode;
  }

  // Backup para salário base caso zerado mas tenha DIAS NORMAIS / SALARIO
  if (!payslip.baseSalary && payslip.events.length > 0) {
    const normalDays = payslip.events.find(e => e.description.includes('NORMAIS') || e.description.includes('SALARIO'));
    if (normalDays && normalDays.earnings > 0) {
      payslip.baseSalary = normalDays.earnings;
    }
  }

  // Validação matemática: confere soma das verbas contra Total de Vencimentos / Descontos / Líquido
  const sumEventsEarnings = Math.round(payslip.events.reduce((acc, ev) => acc + (ev.earnings || 0), 0) * 100) / 100;
  const sumEventsDiscounts = Math.round(payslip.events.reduce((acc, ev) => acc + (ev.discounts || 0), 0) * 100) / 100;

  if (!grossExplicitlyRead && sumEventsEarnings > 0) {
    payslip.grossEarnings = sumEventsEarnings;
  }
  if (!discExplicitlyRead && sumEventsDiscounts > 0) {
    payslip.totalDiscounts = sumEventsDiscounts;
  }
  if (!netExplicitlyRead) {
    payslip.netSalary = Math.round((payslip.grossEarnings - payslip.totalDiscounts) * 100) / 100;
  }

  const earningsDiff = Math.abs(sumEventsEarnings - payslip.grossEarnings);
  const discountsDiff = Math.abs(sumEventsDiscounts - payslip.totalDiscounts);
  const netDiff = Math.abs((Math.round((payslip.grossEarnings - payslip.totalDiscounts) * 100) / 100) - payslip.netSalary);

  payslip.sumEventsEarnings = sumEventsEarnings;
  payslip.sumEventsDiscounts = sumEventsDiscounts;
  payslip.hasMathMismatch = payslip.events.length > 0 && (earningsDiff > 0.02 || discountsDiff > 0.02 || netDiff > 0.02);

  return payslip;
}

/**
 * Lê um Buffer PDF (de 1 página ou multipágina, como o PDF grande da contabilidade)
 * e retorna um array com todos os holerites encontrados, com progresso por página.
 */
export async function parseSinglePdfPages(arrayBuffer, fileName = '', onPageProgress = null) {
  const pages = await extractPdfTextItemsByPage(arrayBuffer);
  const results = [];

  for (let i = 0; i < pages.length; i++) {
    const pg = pages[i];
    const parsed = parsePayslipPageItems(pg.items, fileName, pg.height, pg.pageNum);

    if (typeof onPageProgress === 'function') {
      await onPageProgress(pg.pageNum, pg.totalPages, parsed);
    }

    // Ignora páginas completamente vazias/em branco sem colaborador nem verbas
    const hasContent = parsed.events.length > 0 || parsed.employeeName || parsed.grossEarnings > 0;
    if (!hasContent) continue;

    // Caso raro: continuação de um mesmo colaborador cuja página anterior não teve Totais
    const prev = results[results.length - 1];
    const isContinuation =
      prev &&
      !prev.netSalary &&
      prev.grossEarnings === 0 &&
      prev.employeeCode &&
      parsed.employeeCode === prev.employeeCode &&
      parsed.events.length > 0;

    if (isContinuation) {
      prev.events.push(...parsed.events);
      if (parsed.grossEarnings > 0) prev.grossEarnings = parsed.grossEarnings;
      if (parsed.totalDiscounts > 0) prev.totalDiscounts = parsed.totalDiscounts;
      if (parsed.netSalary > 0) prev.netSalary = parsed.netSalary;
      if (parsed.baseSalary > 0) prev.baseSalary = parsed.baseSalary;
      if (parsed.baseInss > 0) prev.baseInss = parsed.baseInss;
      if (parsed.baseFgts > 0) prev.baseFgts = parsed.baseFgts;
      if (parsed.fgtsValue > 0) prev.fgtsValue = parsed.fgtsValue;
      if (parsed.baseIrrf > 0) prev.baseIrrf = parsed.baseIrrf;
      prev.sumEventsEarnings = Math.round(prev.events.reduce((a, e) => a + (e.earnings || 0), 0) * 100) / 100;
      prev.sumEventsDiscounts = Math.round(prev.events.reduce((a, e) => a + (e.discounts || 0), 0) * 100) / 100;
      prev.hasMathMismatch =
        Math.abs(prev.sumEventsEarnings - prev.grossEarnings) > 0.02 ||
        Math.abs(prev.sumEventsDiscounts - prev.totalDiscounts) > 0.02;
    } else {
      results.push(parsed);
    }
  }

  return results;
}

/**
 * Analisa e extrai dados de um único PDF individual de contracheque (compatibilidade)
 */
export async function parseSinglePayslipPdf(arrayBuffer, fileName = '') {
  const list = await parseSinglePdfPages(arrayBuffer, fileName);
  return list[0] || parsePayslipPageItems([], fileName, 842, 1);
}

/**
 * Cruza o holerite lido com a base de colaboradores do Nex-Ai CLINIC.
 * Prioriza CPF exato (11 dígitos), seguido por Matrícula, Nome Exato,
 * Nome Compacto, Token Overlap e Similaridade Fuzzy por Proximidade.
 */
export function matchEmployee(payslip, employeesList = []) {
  if (!employeesList || employeesList.length === 0) {
    return { isMatched: false, employee: null, confidence: 0, matchMethod: null };
  }

  // 0. Tentar por CPF exato extraído do holerite (100% determinístico)
  const pCpfDigits = normalizeDigits(payslip.cpf);
  if (pCpfDigits.length === 11) {
    const byCpf = employeesList.find(emp => normalizeDigits(emp.cpf) === pCpfDigits);
    if (byCpf) {
      return { isMatched: true, employee: byCpf, confidence: 100, matchMethod: 'cpf' };
    }
  }

  const pCode = payslip.employeeCode ? String(payslip.employeeCode).trim() : '';
  const pCodeNum = pCode ? parseInt(pCode, 10) : null;
  const pName = payslip.employeeName || '';
  const pNorm = normalizeName(pName);
  const pCompact = pNorm.replace(/\s+/g, '');
  const pTokens = getNameTokens(pNorm);

  // 1. Tentar por Matrícula / Registration (exata ou comparação numérica sem zeros à esquerda)
  if (pCode) {
    const byCode = employeesList.find(emp => {
      const empReg = emp.registration || emp.code || emp.matricula;
      if (!empReg) return false;
      const cleanReg = String(empReg).trim();
      if (cleanReg === pCode) return true;
      if (pCodeNum !== null && !isNaN(pCodeNum)) {
        const empRegNum = parseInt(cleanReg, 10);
        return !isNaN(empRegNum) && empRegNum === pCodeNum;
      }
      return false;
    });
    if (byCode) {
      return { isMatched: true, employee: byCode, confidence: 100, matchMethod: 'matricula' };
    }
  }

  // 2. Tentar por Nome Completo Normalizado Exato
  if (pNorm) {
    const byExact = employeesList.find(emp => normalizeName(emp.name) === pNorm);
    if (byExact) {
      return { isMatched: true, employee: byExact, confidence: 100, matchMethod: 'nome_exato' };
    }

    // 3. Tentar por Nome Compacto (sem espaços)
    const byCompact = employeesList.find(emp => {
      const eNorm = normalizeName(emp.name);
      return eNorm.replace(/\s+/g, '') === pCompact;
    });
    if (byCompact) {
      return { isMatched: true, employee: byCompact, confidence: 99, matchMethod: 'nome_compacto' };
    }

    // 4. Tentar por Primeiro + Último Nome e Interseção de Tokens
    if (pTokens.length >= 2) {
      const byTokens = employeesList.find(emp => {
        const eTokens = getNameTokens(normalizeName(emp.name));
        if (eTokens.length < 2) return false;
        return eTokens[0] === pTokens[0] && eTokens[eTokens.length - 1] === pTokens[pTokens.length - 1];
      });
      if (byTokens) {
        return { isMatched: true, employee: byTokens, confidence: 95, matchMethod: 'primeiro_e_ultimo_nome' };
      }
    }
  }

  // 5. Tentar por Proximidade e Similaridade Máxima (Fuzzy Matching com limiar de 68%)
  if (pNorm && pNorm.length >= 3) {
    let bestMatch = null;
    let highestScore = 0;

    for (const emp of employeesList) {
      const eNorm = normalizeName(emp.name);
      if (!eNorm) continue;

      const score = nameSimilarity(pNorm, eNorm);
      if (score > highestScore) {
        highestScore = score;
        bestMatch = emp;
      }
    }

    if (bestMatch && highestScore >= 0.68) {
      return {
        isMatched: true,
        employee: bestMatch,
        confidence: Math.round(highestScore * 100),
        matchMethod: 'fuzzy_proximidade'
      };
    }
  }

  // 6. Tentativa adicional via nome do arquivo Alterdata
  if (payslip.fileName) {
    const fnMatch = payslip.fileName.match(/(\d+)-(\d{2})-(\d{4})-[A-Za-z]+-(\d+)-([A-Za-z0-9_]+)/i);
    const rawFnName = fnMatch ? fnMatch[5] : '';
    if (rawFnName) {
      const fnNorm = normalizeName(rawFnName);
      const fnCompact = fnNorm.replace(/\s+/g, '');
      const byFn = employeesList.find(emp => {
        const eNorm = normalizeName(emp.name);
        return eNorm.replace(/\s+/g, '') === fnCompact;
      });
      if (byFn) {
        return { isMatched: true, employee: byFn, confidence: 95, matchMethod: 'arquivo_nome' };
      }
    }
  }

  return { isMatched: false, employee: null, confidence: 0, matchMethod: null };
}

function attachMatchAndId(parsed, employeesList, indexNumber) {
  const matchRes = matchEmployee(parsed, employeesList);
  return {
    ...parsed,
    id: 'ps-' + indexNumber,
    isMatched: matchRes.isMatched,
    matchedEmployee: matchRes.employee,
    matchConfidence: matchRes.confidence || 0,
    matchMethod: matchRes.matchMethod
  };
}

/**
 * Processa um arquivo ZIP, um PDF grande multipágina ou uma lista de PDFs individuais (até 50MB).
 */
export async function parsePayslipsBatch(fileOrFiles, employeesList = [], onProgress = () => {}) {
  const payslips = [];
  const errors = [];

  const MAX_BYTES = 50 * 1024 * 1024;
  const checkSize = (file) => {
    if (file && file.size > MAX_BYTES) {
      throw new Error(`Arquivo "${file.name}" excede o limite suportado de 50MB (tamanho atual: ${(file.size / (1024 * 1024)).toFixed(1)}MB).`);
    }
  };

  if (fileOrFiles instanceof File) {
    checkSize(fileOrFiles);
  } else if (Array.isArray(fileOrFiles)) {
    fileOrFiles.forEach(checkSize);
  }

  const singleFile = fileOrFiles instanceof File
    ? fileOrFiles
    : (Array.isArray(fileOrFiles) && fileOrFiles.length === 1 ? fileOrFiles[0] : null);

  const isSingleZip = singleFile && (singleFile.name.toLowerCase().endsWith('.zip') || (singleFile.type || '').includes('zip'));

  if (isSingleZip) {
    const zip = new JSZip();
    const contents = await zip.loadAsync(singleFile);
    const pdfEntries = [];

    contents.forEach((relativePath, zipEntry) => {
      if (!zipEntry.dir && relativePath.toLowerCase().endsWith('.pdf') && !relativePath.includes('__MACOSX')) {
        pdfEntries.push(zipEntry);
      }
    });

    const total = pdfEntries.length;
    for (let idx = 0; idx < total; idx++) {
      const entry = pdfEntries[idx];
      const percent = total > 0 ? Math.round(((idx + 1) / total) * 100) : 100;
      onProgress({ current: idx + 1, total, fileName: entry.name, percent });

      await new Promise(r => setTimeout(r, 4));

      try {
        const arrayBuffer = await entry.async('arraybuffer');
        const pagePayslips = await parseSinglePdfPages(arrayBuffer, entry.name);
        for (const parsed of pagePayslips) {
          payslips.push(attachMatchAndId(parsed, employeesList, payslips.length + 1));
        }
      } catch (err) {
        console.warn(`Erro ao processar PDF ${entry.name}:`, err);
        errors.push({ fileName: entry.name, error: err.message || 'Erro de leitura' });
      }
    }
  } else {
    const files = Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles];
    const totalFiles = files.length;

    for (let idx = 0; idx < totalFiles; idx++) {
      const file = files[idx];
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pagePayslips = await parseSinglePdfPages(
          arrayBuffer,
          file.name,
          async (pageNum, totalPages, parsed) => {
            if (totalFiles === 1) {
              const percent = totalPages > 0 ? Math.round((pageNum / totalPages) * 100) : 100;
              const label = parsed.employeeName
                ? `Página ${pageNum} de ${totalPages} • ${parsed.employeeName}`
                : `${file.name} (Página ${pageNum} de ${totalPages})`;
              onProgress({ current: pageNum, total: totalPages, fileName: label, percent });
            } else {
              const percent = totalFiles > 0 ? Math.round(((idx + pageNum / Math.max(totalPages, 1)) / totalFiles) * 100) : 100;
              onProgress({
                current: idx + 1,
                total: totalFiles,
                fileName: `${file.name} (${pageNum}/${totalPages})`,
                percent
              });
            }
            if (pageNum % 4 === 0 || pageNum === totalPages) {
              await new Promise(r => setTimeout(r, 0));
            }
          }
        );

        for (const parsed of pagePayslips) {
          payslips.push(attachMatchAndId(parsed, employeesList, payslips.length + 1));
        }
      } catch (err) {
        console.warn(`Erro ao processar ${file.name}:`, err);
        errors.push({ fileName: file.name, error: err.message || 'Erro de leitura' });
      }
    }
  }

  // Resumo (alinhado com os filtros da tabela: Vinculado = matched com CPF disponível)
  const totalCount = payslips.length;
  const matchedCount = payslips.filter(p => p.isMatched && (p.matchedEmployee?.cpf || p.cpf)).length;
  const readyCount = payslips.filter(p => !!(p.matchedEmployee?.cpf || p.cpf)).length;
  const unmatchedCount = totalCount - matchedCount;
  const totalEarnings = Math.round(payslips.reduce((acc, p) => acc + (p.grossEarnings || 0), 0) * 100) / 100;
  const totalDiscounts = Math.round(payslips.reduce((acc, p) => acc + (p.totalDiscounts || 0), 0) * 100) / 100;
  const totalNet = Math.round(payslips.reduce((acc, p) => acc + (p.netSalary || 0), 0) * 100) / 100;
  const integrityErrorsCount = payslips.filter(p => p.hasMathMismatch).length;

  return {
    summary: {
      totalCount,
      matchedCount,
      readyCount,
      unmatchedCount,
      totalEarnings,
      totalDiscounts,
      totalNet,
      integrityErrorsCount,
      errorsCount: errors.length,
      errors
    },
    items: payslips
  };
}
