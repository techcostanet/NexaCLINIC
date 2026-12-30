/**
 * Utilitário de Leitura e Validação de Boletos Bancários
 * Suporta extração de texto via PDF.js, decodificação direta de código de barras ITF-25
 * (em imagens embutidas no PDF, páginas vetorizadas sem texto selecionável e imagens PNG/JPG),
 * conversão 44 <-> 47/48 dígitos FEBRABAN, validação Mod-10/Mod-11 e cálculo de vencimento/valor.
 */
import * as pdfjsLib from 'pdfjs-dist';
import {
  isClinicCnpj,
  renderPdfPageToCanvas,
  recognizeVisualTextOcr
} from './pdfVisualExtractor';
import {
  decodeFebrabanFreeField,
  applyLearnedBoletoModels,
  normalizeTextToken
} from './documentModelsEngine';

// Configuração do worker remoto seguro para PDF.js
try {
  if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
} catch (e) {
  console.warn('Não foi possível configurar worker remoto do pdf.js:', e);
}

const KNOWN_BANKS = {
  '001': 'Banco do Brasil',
  '033': 'Santander',
  '077': 'Banco Inter',
  '104': 'Caixa Econômica Federal',
  '208': 'BTG Pactual',
  '237': 'Bradesco',
  '260': 'Nubank',
  '336': 'C6 Bank',
  '341': 'Banco Itaú S.A.',
  '403': 'Cora',
  '422': 'Banco Safra',
  '748': 'Sicredi',
  '756': 'Sicoob'
};

// Padrões Interleaved 2 of 5 (ITF): 0 = barra/espaço estreito, 1 = largo
const ITF_DIGIT_PATTERNS = {
  '00110': '0',
  '10001': '1',
  '01001': '2',
  '11000': '3',
  '00101': '4',
  '10100': '5',
  '01100': '6',
  '00011': '7',
  '10010': '8',
  '01010': '9'
};

/**
 * Remove qualquer caractere que não seja número
 */
export function cleanDigitableLine(value) {
  if (!value) return '';
  return String(value).replace(/\D/g, '');
}

/**
 * Formata uma linha digitável de acordo com o padrão FEBRABAN
 * - 47 dígitos (Cobrança Bancária): 00000.00000 00000.000000 00000.000000 0 00000000000000
 * - 48 dígitos (Concessionárias/Tributos): 00000000000-0 00000000000-0 00000000000-0 00000000000-0
 */
export function formatDigitableLine(value) {
  const digits = cleanDigitableLine(value);

  if (digits.length === 47) {
    return `${digits.slice(0, 5)}.${digits.slice(5, 10)} ${digits.slice(10, 15)}.${digits.slice(15, 21)} ${digits.slice(21, 26)}.${digits.slice(26, 32)} ${digits.slice(32, 33)} ${digits.slice(33, 47)}`;
  }

  if (digits.length === 48) {
    return `${digits.slice(0, 12)} ${digits.slice(12, 24)} ${digits.slice(24, 36)} ${digits.slice(36, 48)}`;
  }

  return value || '';
}

/**
 * Valida se uma string é uma linha digitável válida (47 ou 48 dígitos)
 */
export function isValidDigitableLine(value) {
  const digits = cleanDigitableLine(value);
  return digits.length === 47 || digits.length === 48;
}

function calcMod10(numStr) {
  let sum = 0;
  let weight = 2;
  for (let i = numStr.length - 1; i >= 0; i--) {
    let prod = parseInt(numStr[i], 10) * weight;
    if (prod > 9) prod = Math.floor(prod / 10) + (prod % 10);
    sum += prod;
    weight = weight === 2 ? 1 : 2;
  }
  return (10 - (sum % 10)) % 10;
}

function calcMod11Bank(numStr) {
  let sum = 0;
  let weight = 2;
  for (let i = numStr.length - 1; i >= 0; i--) {
    sum += parseInt(numStr[i], 10) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const remainder = sum % 11;
  const dv = 11 - remainder;
  return (dv === 0 || dv === 10 || dv === 11) ? 1 : dv;
}

function calcMod11Arrecadacao(numStr) {
  let sum = 0;
  let weight = 2;
  for (let i = numStr.length - 1; i >= 0; i--) {
    sum += parseInt(numStr[i], 10) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const remainder = sum % 11;
  if (remainder === 0 || remainder === 1) return 0;
  if (remainder === 10) return 1;
  return 11 - remainder;
}

/**
 * Valida o dígito verificador geral de um código de barras de 44 dígitos (FEBRABAN)
 */
export function isValidBarcode44(code44) {
  const d = cleanDigitableLine(code44);
  if (d.length !== 44) return false;

  if (d.startsWith('8')) {
    const body = d.slice(0, 3) + d.slice(4);
    const idValor = d[2];
    const expected = (idValor === '6' || idValor === '7')
      ? calcMod10(body)
      : calcMod11Arrecadacao(body);
    return String(expected) === d[3];
  }

  const body = d.slice(0, 4) + d.slice(5);
  return String(calcMod11Bank(body)) === d[4];
}

/**
 * Converte código de barras de 44 dígitos para linha digitável (47 ou 48 dígitos)
 */
export function barcode44ToDigitableLine(code44) {
  const d = cleanDigitableLine(code44);
  if (d.length !== 44) return '';

  if (d.startsWith('8')) {
    const idValor = d[2];
    const useMod10 = idValor === '6' || idValor === '7';
    let out = '';
    for (let i = 0; i < 44; i += 11) {
      const block = d.slice(i, i + 11);
      const dv = useMod10 ? calcMod10(block) : calcMod11Arrecadacao(block);
      out += block + String(dv);
    }
    return out;
  }

  const campo1Base = d.slice(0, 4) + d.slice(19, 24);
  const campo2Base = d.slice(24, 34);
  const campo3Base = d.slice(34, 44);
  const dvGeral = d[4];
  const fatorValor = d.slice(5, 19);

  return (
    campo1Base + String(calcMod10(campo1Base)) +
    campo2Base + String(calcMod10(campo2Base)) +
    campo3Base + String(calcMod10(campo3Base)) +
    dvGeral +
    fatorValor
  );
}

/**
 * Extrai código de barras de 44 dígitos a partir de uma linha digitável (47 ou 48 dígitos)
 */
export function digitableLineToBarcode44(line) {
  const d = cleanDigitableLine(line);
  if (d.length === 44) return d;
  if (d.length === 47) {
    return d.slice(0, 4) + d[32] + d.slice(33, 47) + d.slice(4, 9) + d.slice(10, 20) + d.slice(21, 31);
  }
  if (d.length === 48) {
    return d.slice(0, 11) + d.slice(12, 23) + d.slice(24, 35) + d.slice(36, 47);
  }
  return '';
}

/**
 * Converte Fator de Vencimento FEBRABAN (4 dígitos) em data YYYY-MM-DD
 * Trata automaticamente o ciclo pós-22/02/2025 (reset para fator 1000) e o ciclo anterior (1997-10-07).
 */
export function dueFactorToIsoDate(factorInput) {
  const factor = typeof factorInput === 'number' ? factorInput : parseInt(String(factorInput || ''), 10);
  if (!factor || isNaN(factor) || factor <= 0) return null;

  // A partir de 22/02/2025 o fator foi reiniciado em 1000.
  // Fatores entre 1000 e 6999 representam datas de 2025 em diante neste ciclo;
  // fatores >= 7000 correspondem ao ciclo anterior (1997-10-07 + factor = 2016..2025-02-21).
  if (factor >= 1000 && factor < 7000) {
    const base2025 = new Date(Date.UTC(2025, 1, 22));
    base2025.setUTCDate(base2025.getUTCDate() + (factor - 1000));
    return base2025.toISOString().slice(0, 10);
  }

  const base1997 = new Date(Date.UTC(1997, 9, 7));
  base1997.setUTCDate(base1997.getUTCDate() + factor);
  return base1997.toISOString().slice(0, 10);
}

/**
 * Verifica se uma string é um código PIX Copia e Cola (EMV BR Code)
 */
export function isPixCopyPaste(value) {
  if (!value) return false;
  const compact = String(value).replace(/\s+/g, '').trim();
  return compact.length >= 40 && compact.startsWith('000201') && /br\.gov\.bcb\.pix/i.test(compact);
}

/**
 * Normaliza código de pagamento preservando PIX Copia e Cola EMV alfanumérico
 * e mantendo cleanDigitableLine para linhas digitáveis numéricas FEBRABAN.
 */
/**
 * Verifica se uma string é uma Chave PIX (CPF, CNPJ, e-mail, telefone internacional ou EVP UUID)
 */
export function isPixKeyCode(value) {
  if (!value) return false;
  const trimmed = String(value).trim();
  if (!trimmed || trimmed.length > 100) return false;
  if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(trimmed)) return true; // CPF formatado
  if (/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(trimmed)) return true; // CNPJ formatado
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return true; // E-mail
  if (/^\+\d{10,15}$/.test(trimmed)) return true; // Telefone +55...
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true; // EVP
  return false;
}

/**
 * Normaliza código de pagamento preservando PIX Copia e Cola EMV alfanumérico
 * e Chaves PIX (CPF/CNPJ/e-mail/telefone/EVP), mantendo cleanDigitableLine para linhas FEBRABAN.
 */
export function normalizePaymentCode(value) {
  if (!value) return '';
  if (isPixCopyPaste(value)) {
    return String(value).replace(/[\r\n\t]+/g, '').trim();
  }
  if (isPixKeyCode(value)) {
    return String(value).trim();
  }
  return cleanDigitableLine(value);
}

/**
 * Extrai código PIX Copia e Cola (EMV BR Code) de texto/linhas de boleto ou guia governamental (ex.: GFD FGTS Digital).
 * Preserva espaços internos legítimos do campo Merchant Name (ex.: "CAIXA ECONOMICA FEDERAL") para não invalidar o CRC16.
 */
export function extractPixCopyPaste(rawText = '', rawLines = []) {
  const lines = Array.isArray(rawLines) && rawLines.length > 0
    ? rawLines
    : String(rawText || '').split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const norm = normalizeTextToken(lines[i]);
    if (norm.includes('PIX COPIA E COLA')) {
      let acc = '';
      // Verifica se o EMV já começou na mesma linha após ":"
      const afterColon = lines[i].split(':').slice(1).join(':').trim();
      if (afterColon.startsWith('000201')) {
        acc = afterColon;
      }
      for (let k = i + 1; k < Math.min(i + 6, lines.length); k++) {
        const segNorm = normalizeTextToken(lines[k]);
        if (segNorm.startsWith('PAYLOAD LOCATION') || segNorm.startsWith('OBSERVACOES') || segNorm.startsWith('AUTENTICACAO')) {
          break;
        }
        const cleaned = String(lines[k] || '').trim();
        if (!cleaned) continue;
        if (!acc && !cleaned.startsWith('000201')) continue;
        acc += cleaned;
        if (/6304[0-9A-Fa-f]{4}$/.test(acc)) break;
      }
      const crcMatch = acc.match(/(000201[^\r\n]{40,}?6304[0-9A-Fa-f]{4})/);
      if (crcMatch && isPixCopyPaste(crcMatch[1])) {
        return crcMatch[1].trim();
      }
      if (isPixCopyPaste(acc)) return acc.trim();
    }
  }

  // Fallback global no texto completo (preserva espaços internos legítimos do EMV)
  const textStr = String(rawText || '');
  const exactEmvMatch = textStr.match(/(000201[^\r\n]{40,}?6304[0-9A-Fa-f]{4})/);
  if (exactEmvMatch && isPixCopyPaste(exactEmvMatch[1])) {
    return exactEmvMatch[1].trim();
  }

  return '';
}

function parsePtBrMoneyValue(raw) {
  if (!raw) return 0;
  const normalized = String(raw).replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
  const val = parseFloat(normalized);
  return Number.isFinite(val) && val > 0 ? Math.round(val * 100) / 100 : 0;
}

function parseBrDateToIso(raw) {
  if (!raw) return '';
  const m = String(raw).match(/(\d{2})[/.-](\d{2})[/.-](\d{4})/);
  if (!m) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/**
 * Parser nativo para GFD — Guia do FGTS Digital (Caixa Econômica Federal / Ministério do Trabalho e Emprego).
 * Suporta guias de Consignado, FGTS Mensal/Rescisório ou ambas as composições.
 */
export function parseFgtsDigitalGuide(rawText = '', rawLines = []) {
  const lines = Array.isArray(rawLines) && rawLines.length > 0
    ? rawLines.map(l => String(l || '').trim()).filter(Boolean)
    : String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const fullText = rawText || lines.join('\n');
  const normFull = normalizeTextToken(fullText);

  const isFgtsDigital =
    normFull.includes('GFD - GUIA DO FGTS DIGITAL') ||
    normFull.includes('GUIA DO FGTS DIGITAL') ||
    normFull.includes('FGTSDIGITAL.SISTEMA.GOV.BR') ||
    (
      normFull.includes('FGTS DIGITAL') &&
      (normFull.includes('VALOR A RECOLHER') || normFull.includes('TOTAL DA GUIA') || normFull.includes('PIX COPIA E COLA'))
    );

  if (!isFgtsDigital) return null;

  // 1. Vencimento ("Pagar este documento até")
  let dueDate = '';
  for (let i = 0; i < lines.length; i++) {
    if (normalizeTextToken(lines[i]).includes('PAGAR ESTE DOCUMENTO ATE')) {
      for (let k = i; k < Math.min(i + 4, lines.length); k++) {
        const d = parseBrDateToIso(lines[k]);
        if (d) {
          dueDate = d;
          break;
        }
      }
      if (dueDate) break;
    }
  }
  if (!dueDate) {
    const dueMatch = fullText.match(/pagar\s+este\s+documento\s+at[eé][\s\S]{0,120}?(\d{2}[/.-]\d{2}[/.-]\d{4})/i);
    if (dueMatch) dueDate = parseBrDateToIso(dueMatch[1]);
  }

  // 2. Valor total ("Total da Guia:" ou "Valor a recolher")
  let amount = 0;
  const totalGuiaMatch = fullText.match(/total\s+da\s+guia[:\s]*R?\$?\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i);
  if (totalGuiaMatch) {
    amount = parsePtBrMoneyValue(totalGuiaMatch[1]);
  }
  if (!amount) {
    for (let i = 0; i < lines.length; i++) {
      if (normalizeTextToken(lines[i]).includes('VALOR A RECOLHER')) {
        for (let k = i + 1; k < Math.min(i + 4, lines.length); k++) {
          const matches = lines[k].match(/[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}/g);
          if (matches && matches.length > 0) {
            amount = parsePtBrMoneyValue(matches[matches.length - 1]);
            break;
          }
        }
        if (amount) break;
      }
    }
  }

  // 3. Identificador & Tag
  let documentNumber = '';
  let tag = '';
  for (let i = 0; i < lines.length; i++) {
    if (normalizeTextToken(lines[i]).includes('IDENTIFICADOR')) {
      for (let k = i; k < Math.min(i + 3, lines.length); k++) {
        const idMatch = lines[k].match(/\b(\d{12,20}-\d)\b/);
        if (idMatch) {
          documentNumber = idMatch[1];
          const afterId = lines[k].slice(lines[k].indexOf(idMatch[1]) + idMatch[1].length).trim();
          const beforeAmount = afterId.replace(/\s+[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}\s*$/, '').trim();
          if (beforeAmount) tag = beforeAmount;
          break;
        }
      }
      if (documentNumber) break;
    }
  }
  if (!documentNumber) {
    const fallbackId = fullText.match(/\b(\d{12,20}-\d)\b/);
    if (fallbackId) documentNumber = fallbackId[1];
  }

  // 4. Empregador (CPF/CNPJ raiz + Nome/Razão Social)
  let employerCnpjRoot = '';
  let employerName = '';
  for (const line of lines) {
    const empMatch = line.match(/^\s*(\d{2}\.\d{3}\.\d{3}(?:\/\d{4}-\d{2})?)\s+(.+)$/);
    if (empMatch) {
      employerCnpjRoot = empMatch[1];
      employerName = empMatch[2]
        .replace(/\s+[àa]s\s+\d{2}:\d{2}(?::\d{2})?(?:\s*\([^)]*\))?.*$/i, '')
        .trim();
      break;
    }
  }

  // 5. Detecção automática da unidade (Taguatinga / Betim)
  const normEmployer = normalizeTextToken(employerName);
  const cnpjDigits = cleanDigitableLine(employerCnpjRoot);
  let detectedUnitId = '';
  let detectedUnitName = '';
  if (normEmployer.includes('TAGUATINGA') || cnpjDigits.startsWith('50797062') || normFull.includes('DIALIZE TAGUATINGA')) {
    detectedUnitId = 'taguatinga';
    detectedUnitName = 'Taguatinga';
  } else if (normEmployer.includes('BETIM') || normFull.includes('DIALIZE BETIM')) {
    detectedUnitId = 'betim';
    detectedUnitName = 'Betim';
  }

  // 6. Competência (MM/YYYY e YYYY-MM)
  let competence = '';
  const tagCompMatch = tag.match(/\b(0[1-9]|1[0-2])\/(20\d{2})\b/);
  if (tagCompMatch) {
    competence = `${tagCompMatch[1]}/${tagCompMatch[2]}`;
  } else {
    for (let i = 0; i < lines.length; i++) {
      if (normalizeTextToken(lines[i]).includes('COMPETENCIA')) {
        for (let k = i; k < Math.min(i + 3, lines.length); k++) {
          const cm = lines[k].match(/\b(0[1-9]|1[0-2])\/(20\d{2})\b/);
          if (cm) {
            competence = `${cm[1]}/${cm[2]}`;
            break;
          }
        }
        if (competence) break;
      }
    }
  }
  const competenceIso = competence ? `${competence.slice(3, 7)}-${competence.slice(0, 2)}` : '';

  // 7. Composição (FGTS regular vs. Consignado)
  const noRegularFgts = normFull.includes('NAO HA INFORMACOES DE RECOLHIMENTOS DO FGTS');
  const totalConsignadoMatch = fullText.match(/total\s+consignado[:\s]*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})(?:\s+([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}))?(?:\s+([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}))?/i);
  const totalFgtsMatch = fullText.match(/total\s+(?:recolhimentos\s+)?fgts[:\s]*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i);

  const consignadoAmount = totalConsignadoMatch ? parsePtBrMoneyValue(totalConsignadoMatch[1]) : 0;
  const consignadoCharges = (totalConsignadoMatch && totalConsignadoMatch[2]) ? parsePtBrMoneyValue(totalConsignadoMatch[2]) : 0;
  const regularFgtsAmount = totalFgtsMatch ? parsePtBrMoneyValue(totalFgtsMatch[1]) : 0;
  const isConsignado = Boolean(totalConsignadoMatch || consignadoAmount > 0);
  const hasRegularFgts = Boolean(!noRegularFgts && (regularFgtsAmount > 0 || normFull.includes('TOTAL FGTS')));

  // 8. Data de geração e Payload Location
  let generationDate = '';
  const genMatch = fullText.match(/data\s+de\s+gera[cç][aã]o\s+da\s+guia[:\s]*(\d{2}\/\d{2}\/\d{4}(?:\s+[àa]s\s+\d{2}:\d{2}(?::\d{2})?)?)/i);
  if (genMatch) generationDate = genMatch[1].replace(/\s+[àa]s\s+/i, ' ').trim();

  let payloadLocation = '';
  const locMatch = fullText.match(/(pix-qrcode\.caixa\.gov\.br\/api\/v2\/cobv\/[0-9a-f]{32})/i);
  if (locMatch) payloadLocation = locMatch[1];

  // 9. Descrição e Observações sugeridas
  let labelType = 'GFD FGTS Digital';
  if (isConsignado && hasRegularFgts) labelType = 'GFD FGTS Digital + Consignado';
  else if (isConsignado && noRegularFgts) labelType = 'GFD FGTS Digital (Consignado)';
  const suggestedDescription = competence ? `${labelType} — Comp. ${competence}` : labelType;

  const fmtBrl = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const noteParts = [];
  if (tag) noteParts.push(`Tag: ${tag}`);
  if (regularFgtsAmount > 0) noteParts.push(`FGTS: ${fmtBrl(regularFgtsAmount)}`);
  if (consignadoAmount > 0) noteParts.push(`Consignado: ${fmtBrl(consignadoAmount)}`);
  if (consignadoCharges > 0) noteParts.push(`Encargos Consignado: ${fmtBrl(consignadoCharges)}`);
  if (employerName) {
    noteParts.push(employerCnpjRoot ? `Empregador: ${employerName} (CNPJ raiz ${employerCnpjRoot})` : `Empregador: ${employerName}`);
  }
  if (generationDate) noteParts.push(`Gerada em ${generationDate}`);
  const instructions = noteParts.join(' | ');

  // 10. PIX Copia e Cola
  const pixCopyPaste = extractPixCopyPaste(fullText, lines);

  return {
    isFgtsDigital: true,
    documentType: 'FGTS_DIGITAL',
    digitableLine: '',
    formattedLine: '',
    barcode: '',
    pixCopyPaste,
    dueDate: dueDate || null,
    amount: amount || null,
    bankCode: '104',
    bankName: 'Caixa Econômica Federal (FGTS Digital)',
    nossoNumero: '',
    agencyCode: '',
    wallet: '',
    barcodeAccountSignature: '',
    beneficiaryName: 'FGTS Digital — Caixa Econômica Federal',
    beneficiaryCnpj: '00360305000104',
    documentDate: parseBrDateToIso(generationDate) || '',
    processingDate: '',
    documentNumber,
    especieDoc: 'GFD',
    instructions,
    tag,
    competence,
    competenceIso,
    employerName,
    employerCnpjRoot,
    detectedUnitId,
    detectedUnitName,
    isConsignado,
    hasRegularFgts,
    consignadoAmount,
    consignadoCharges,
    regularFgtsAmount,
    generationDate,
    payloadLocation,
    suggestedPaymentMethod: 'PIX',
    suggestedCostCenterId: '3.2',
    suggestedCategory: 'Folha de Pagamento & Encargos Sociais',
    suggestedNatureType: 'Custo Fixo Recorrente',
    suggestedDescription,
    matchedModelId: 'builtin-gfd-fgts-digital',
    matchedModelName: 'GFD — Guia do FGTS Digital (Caixa / MTE)'
  };
}

function addDaysToIsoDate(isoDate, days) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Parser nativo para TRCT — Termo de Rescisão do Contrato de Trabalho (padrão oficial MTE / HomologNet).
 * Extrai apenas da seção/página 1 (até o primeiro Valor Líquido com montante) para evitar ruídos
 * do Termo de Quitação (página 2) ou Comunicados de Consignado (página 3).
 */
export function parseTrctRescissionGuide(rawText = '', rawLines = []) {
  const allLines = Array.isArray(rawLines) && rawLines.length > 0
    ? rawLines.map(l => String(l || '').trim()).filter(Boolean)
    : String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const fullText = rawText || allLines.join('\n');
  const normFull = normalizeTextToken(fullText);

  const isTrct =
    normFull.includes('TERMO DE RESCISAO DO CONTRATO DE TRABALHO') ||
    (normFull.includes('IDENTIFICACAO DO TRABALHADOR') && normFull.includes('VERBAS RESCISORIAS'));

  if (!isTrct) return null;

  // Delimita à página 1 (até a primeira ocorrência de "VALOR LIQUIDO" com valor monetário ou "TERMO DE QUITACAO")
  const page1Lines = [];
  for (let i = 0; i < allLines.length; i++) {
    const ln = allLines[i];
    const normLn = normalizeTextToken(ln);
    if (i > 5 && (normLn.startsWith('TERMO DE QUITACAO DE RESCISAO') || normLn.startsWith('COMUNICADO SOBRE DESCONTO DE EMPRESTIMO'))) {
      break;
    }
    page1Lines.push(ln);
    if (normLn.includes('VALOR LIQUIDO') && /[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}/.test(ln)) {
      break;
    }
  }
  const lines = page1Lines.length > 0 ? page1Lines : allLines;
  const page1Text = lines.join('\n');

  // 1. Empregador (01 CNPJ/CEI + 02 Razão Social/Nome)
  let employerCnpj = '';
  let employerName = '';
  for (let i = 0; i < lines.length; i++) {
    if (normalizeTextToken(lines[i]).includes('01 CNPJ/CEI')) {
      for (let k = i + 1; k < Math.min(i + 3, lines.length); k++) {
        const m = lines[k].match(/^\s*(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})\s+(.+)$/);
        if (m) {
          employerCnpj = m[1];
          employerName = m[2].trim();
          break;
        }
      }
      if (employerName) break;
    }
  }

  // 2. Unidade (Betim / Taguatinga)
  const normEmployer = normalizeTextToken(employerName);
  const empCnpjDigits = cleanDigitableLine(employerCnpj);
  let detectedUnitId = '';
  let detectedUnitName = '';
  if (normEmployer.includes('TAGUATINGA') || empCnpjDigits.startsWith('50797062')) {
    detectedUnitId = 'taguatinga';
    detectedUnitName = 'Taguatinga';
  } else if (normEmployer.includes('BETIM') || empCnpjDigits.startsWith('58476786')) {
    detectedUnitId = 'betim';
    detectedUnitName = 'Betim';
  }

  // 3. Trabalhador (10 PIS/PASEP + 11 Nome — suporta casos sem PIS, ex.: Menor Aprendiz)
  let workerPis = '';
  let workerName = '';
  for (let i = 0; i < lines.length; i++) {
    const normLn = normalizeTextToken(lines[i]);
    if (normLn.includes('10 PIS/PASEP') || (normLn.includes('PIS/PASEP') && normLn.includes('11 NOME'))) {
      for (let k = i + 1; k < Math.min(i + 3, lines.length); k++) {
        const candidate = lines[k].trim();
        if (!candidate) continue;
        const pisMatch = candidate.match(/^(\d{3}\.\d{5}\.\d{2}-\d)\s+(.+)$/);
        if (pisMatch) {
          workerPis = pisMatch[1];
          workerName = pisMatch[2].trim();
        } else {
          workerName = candidate;
        }
        break;
      }
      if (workerName) break;
    }
  }

  // 4. CPF do trabalhador (18 CPF)
  let workerCpf = '';
  for (let i = 0; i < lines.length; i++) {
    if (normalizeTextToken(lines[i]).includes('18 CPF')) {
      for (let k = i; k < Math.min(i + 3, lines.length); k++) {
        const m = lines[k].match(/\b(\d{3}\.\d{3}\.\d{3}-\d{2})\b/);
        if (m) {
          workerCpf = m[1];
          break;
        }
      }
      if (workerCpf) break;
    }
  }
  if (!workerCpf) {
    const fallbackCpf = page1Text.match(/\b(\d{3}\.\d{3}\.\d{3}-\d{2})\b/);
    if (fallbackCpf) workerCpf = fallbackCpf[1];
  }

  // 5. Causa do afastamento (22 Causa do Afastamento)
  let dismissalCause = '';
  for (let i = 0; i < lines.length; i++) {
    if (normalizeTextToken(lines[i]).includes('22 CAUSA DO AFASTAMENTO')) {
      const parts = [];
      for (let k = i + 1; k < Math.min(i + 4, lines.length); k++) {
        const n = normalizeTextToken(lines[k]);
        if (n.startsWith('23 ') || n.includes('REMUNERACAO MES ANT')) break;
        parts.push(lines[k].trim());
      }
      dismissalCause = parts.join(' ').trim();
      break;
    }
  }

  // 6. Datas (Admissão / Afastamento) e Código de Afastamento (ex.: RA1, RA2, SJ2)
  let admissionDateIso = '';
  let dismissalDateIso = '';
  let dismissalCode = '';
  for (let i = 0; i < lines.length; i++) {
    const normLn = normalizeTextToken(lines[i]);
    if (normLn.includes('24 DATA DE ADMISSAO') || normLn.includes('26 DATA DE AFASTAMENTO')) {
      for (let k = i + 1; k < Math.min(i + 3, lines.length); k++) {
        const row = lines[k];
        const dates = row.match(/\b\d{2}\/\d{2}\/\d{4}\b/g);
        if (dates && dates.length >= 2) {
          admissionDateIso = parseBrDateToIso(dates[0]);
          dismissalDateIso = parseBrDateToIso(dates[dates.length - 1]);
          const codeMatch = row.match(/\b([A-Z]{2}\d|[A-Z]\d{2}|SJ\d|PD\d|RA\d|JC\d)\s*$/);
          if (codeMatch) dismissalCode = codeMatch[1];
          break;
        }
      }
      if (dismissalDateIso) break;
    }
  }

  // 7. Vencimento legal CLT (Art. 477 § 6º: até 10 dias corridos após o afastamento)
  const dueDate = dismissalDateIso ? addDaysToIsoDate(dismissalDateIso, 10) : '';
  const competenceIso = dismissalDateIso ? dismissalDateIso.slice(0, 7) : '';
  const competence = competenceIso ? `${competenceIso.slice(5, 7)}/${competenceIso.slice(0, 4)}` : '';

  // 8. Categoria do Trabalhador (30 Categoria do Trabalhador)
  let workerCategory = '';
  for (let i = 0; i < lines.length; i++) {
    if (normalizeTextToken(lines[i]).includes('30 CATEGORIA DO TRABALHADOR')) {
      for (let k = i + 1; k < Math.min(i + 3, lines.length); k++) {
        const m = lines[k].match(/(\d{2}\s*-\s*.+)$/);
        if (m) {
          workerCategory = m[1].trim();
          break;
        }
      }
      if (workerCategory) break;
    }
  }

  // 9. Valores (Total Bruto, Total Deduções e Valor Líquido — somente da página 1)
  const grossMatch = page1Text.match(/total\s+bruto\s*R?\$?\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i);
  const dedMatch = page1Text.match(/total\s+dedu[cç][oõ]es\s*R?\$?\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i);
  const netMatch = page1Text.match(/valor\s+l[ií]quido\s*R?\$?\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i);

  const grossAmount = grossMatch ? parsePtBrMoneyValue(grossMatch[1]) : 0;
  const deductionsAmount = dedMatch ? parsePtBrMoneyValue(dedMatch[1]) : 0;
  const netAmount = netMatch ? parsePtBrMoneyValue(netMatch[1]) : 0;

  // 10. Nº documento, descrição e observações
  const fmtBrDate = (iso) => (iso && iso.length === 10 ? iso.split('-').reverse().join('/') : '');
  const fmtBrl = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const docParts = ['TRCT'];
  if (dismissalDateIso) docParts.push(dismissalDateIso.replace(/-/g, ''));
  if (dismissalCode) docParts.push(dismissalCode);
  const documentNumber = docParts.join('-');

  const suggestedDescription = `TRCT — Rescisão Trabalhista${dismissalCode ? ` (${dismissalCode})` : ''}${workerName ? ` — ${workerName}` : ''}`;

  const noteParts = [];
  if (workerCpf) noteParts.push(`Chave PIX (CPF): ${workerCpf}`);
  if (admissionDateIso) noteParts.push(`Admissão: ${fmtBrDate(admissionDateIso)}`);
  if (dismissalDateIso) noteParts.push(`Afastamento: ${fmtBrDate(dismissalDateIso)}`);
  if (dueDate) noteParts.push(`Prazo legal CLT (10d): ${fmtBrDate(dueDate)}`);
  if (dismissalCode) noteParts.push(`Cód: ${dismissalCode}`);
  if (dismissalCause) noteParts.push(`Causa: ${dismissalCause}`);
  if (workerCategory) noteParts.push(`Categoria: ${workerCategory}`);
  if (workerPis) noteParts.push(`PIS: ${workerPis}`);
  if (grossAmount > 0) noteParts.push(`Bruto: ${fmtBrl(grossAmount)}`);
  if (deductionsAmount > 0) noteParts.push(`Deduções: ${fmtBrl(deductionsAmount)}`);
  if (netAmount > 0) noteParts.push(`Líquido: ${fmtBrl(netAmount)}`);
  if (employerName) {
    noteParts.push(employerCnpj ? `Empregador: ${employerName} (${employerCnpj})` : `Empregador: ${employerName}`);
  }
  const instructions = noteParts.join(' | ');

  return {
    isTrct: true,
    isFgtsDigital: false,
    documentType: 'TRCT',
    digitableLine: '',
    formattedLine: '',
    barcode: '',
    pixCopyPaste: '',
    pixKey: workerCpf || '',
    dueDate: dueDate || null,
    amount: netAmount || null,
    grossAmount,
    deductionsAmount,
    bankCode: '',
    bankName: 'Rescisão Trabalhista (TRCT)',
    nossoNumero: '',
    agencyCode: '',
    wallet: '',
    barcodeAccountSignature: '',
    beneficiaryName: workerName,
    beneficiaryCnpj: workerCpf,
    documentDate: dismissalDateIso || '',
    processingDate: '',
    documentNumber,
    especieDoc: 'TRCT',
    instructions,
    competence,
    competenceIso,
    admissionDate: admissionDateIso,
    dismissalDate: dismissalDateIso,
    dismissalCode,
    dismissalCause,
    workerCategory,
    workerPis,
    employerName,
    employerCnpj,
    detectedUnitId,
    detectedUnitName,
    suggestedPaymentMethod: 'PIX',
    suggestedCostCenterId: '3.1',
    suggestedCategory: 'Folha de Pagamento & Encargos Sociais',
    suggestedNatureType: 'Custo Variável / Operacional',
    suggestedDescription,
    matchedModelId: 'builtin-trct-rescisao',
    matchedModelName: 'TRCT — Termo de Rescisão do Contrato de Trabalho (MTE)'
  };
}

/**
 * Extrai vencimento (YYYY-MM-DD) a partir da linha digitável ou código de barras
 */
export function extractDueDateFromDigitableLine(digitsOrLine) {
  if (isPixCopyPaste(digitsOrLine) || isPixKeyCode(digitsOrLine)) return null;
  const digits = cleanDigitableLine(digitsOrLine);
  if (digits.length === 47) {
    return dueFactorToIsoDate(digits.slice(33, 37));
  }
  if (digits.length === 44 && !digits.startsWith('8')) {
    return dueFactorToIsoDate(digits.slice(5, 9));
  }
  return null;
}

/**
 * Extrai valor em reais a partir dos dígitos da linha digitável (47/48) ou código de barras (44)
 */
export function extractAmountFromDigitableLine(digitsOrLine) {
  if (isPixCopyPaste(digitsOrLine) || isPixKeyCode(digitsOrLine)) return null;
  const digits = cleanDigitableLine(digitsOrLine);
  if (!digits) return null;

  if (digits.length === 47) {
    const numericVal = parseInt(digits.slice(37, 47), 10);
    return (!isNaN(numericVal) && numericVal > 0) ? numericVal / 100 : null;
  }

  if (digits.length === 44 && !digits.startsWith('8')) {
    const numericVal = parseInt(digits.slice(9, 19), 10);
    return (!isNaN(numericVal) && numericVal > 0) ? numericVal / 100 : null;
  }

  const b44 = digits.length === 48 ? digitableLineToBarcode44(digits) : digits;
  if (b44.length === 44 && b44.startsWith('8') && (b44[2] === '6' || b44[2] === '8')) {
    const numericVal = parseInt(b44.slice(4, 15), 10);
    return (!isNaN(numericVal) && numericVal > 0) ? numericVal / 100 : null;
  }

  return null;
}

/**
 * Enriquece metadados bancários a partir da linha digitável ou código de barras de 44 dígitos
 */
export function extractBankMetadata(digitsOrLine) {
  const barcode = digitableLineToBarcode44(digitsOrLine);
  if (barcode.length !== 44 || barcode.startsWith('8')) {
    return { barcode, bankCode: '', bankName: '', nossoNumero: '', agencyCode: '', wallet: '', accountSignature: '' };
  }

  const bankCode = barcode.slice(0, 3);
  const bankName = KNOWN_BANKS[bankCode] || `Banco ${bankCode}`;
  const free = decodeFebrabanFreeField(barcode);

  return {
    barcode,
    bankCode,
    bankName,
    nossoNumero: free.nossoNumero || (bankCode === '341' ? barcode.slice(22, 30) : ''),
    agencyCode: free.agencyCode || '',
    wallet: free.wallet || '',
    accountSignature: free.accountSignature || ''
  };
}

// =========================================================================
// Decodificador Puro em JavaScript de Código de Barras Interleaved 2 of 5
// =========================================================================

function decodeItfRunSequence(runs) {
  if (!runs || runs.length !== 227) return '';

  // Todas as barras (índices pares) devem ser pretas e os espaços (ímpares) brancos
  for (let i = 0; i < runs.length; i++) {
    if (runs[i].isBar !== (i % 2 === 0 ? 1 : 0)) return '';
  }

  const lens = runs.map(r => r.len);
  const minL = Math.min(...lens);
  const maxL = Math.max(...lens);
  if (minL <= 0 || maxL < minL * 1.45) return '';

  const mid = (minL + maxL) / 2;
  const bits = runs.map(r => (r.len > mid ? '1' : '0')).join('');

  // Start guard: 4 estreitos ('0000'), Stop guard: largo + 2 estreitos ('100')
  if (bits.slice(0, 4) !== '0000' || bits.slice(-3) !== '100') return '';

  let decoded = '';
  for (let i = 4; i < bits.length - 3; i += 10) {
    const barPattern = bits[i] + bits[i + 2] + bits[i + 4] + bits[i + 6] + bits[i + 8];
    const spacePattern = bits[i + 1] + bits[i + 3] + bits[i + 5] + bits[i + 7] + bits[i + 9];
    const d1 = ITF_DIGIT_PATTERNS[barPattern];
    const d2 = ITF_DIGIT_PATTERNS[spacePattern];
    if (!d1 || !d2) return '';
    decoded += d1 + d2;
  }

  return (decoded.length === 44 && isValidBarcode44(decoded)) ? decoded : '';
}

function scanRowForItfBarcode(getLumAtX, width, threshold) {
  const runs = [];
  let curColor = null;
  let curLen = 0;

  for (let x = 0; x < width; x++) {
    const isBar = getLumAtX(x) < threshold ? 1 : 0;
    if (curColor === null) {
      curColor = isBar;
      curLen = 1;
    } else if (isBar === curColor) {
      curLen++;
    } else {
      runs.push({ isBar: curColor, len: curLen });
      curColor = isBar;
      curLen = 1;
    }
  }
  if (curColor !== null) runs.push({ isBar: curColor, len: curLen });

  // Remove bordas brancas externas (quiet zones)
  let startIdx = 0;
  let endIdx = runs.length;
  if (runs[startIdx]?.isBar === 0) startIdx++;
  if (endIdx > startIdx && runs[endIdx - 1]?.isBar === 0) endIdx--;
  const trimmed = runs.slice(startIdx, endIdx);

  // Caso padrão: imagem recortada do código de barras (exatamente 227 elementos)
  if (trimmed.length === 227) {
    const direct = decodeItfRunSequence(trimmed);
    if (direct) return direct;
  }

  // Página completa / imagem com moldura ao redor: segmenta nas zonas brancas amplas (quiet zones)
  if (trimmed.length > 227) {
    const barWidths = trimmed.filter(r => r.isBar === 1).map(r => r.len).sort((a, b) => a - b);
    const baseNarrow = barWidths[Math.floor(barWidths.length * 0.15)] || 1;
    const quietThreshold = Math.max(baseNarrow * 6, 12);

    let seg = [];
    for (const r of trimmed) {
      if (r.isBar === 0 && r.len >= quietThreshold) {
        if (seg.length === 227) {
          const hit = decodeItfRunSequence(seg);
          if (hit) return hit;
        }
        seg = [];
      } else {
        if (seg.length > 0 || r.isBar === 1) seg.push(r);
      }
    }
    if (seg.length === 227) {
      const hit = decodeItfRunSequence(seg);
      if (hit) return hit;
    }

    // Janela deslizante para casos em que há apenas 1-2 elementos ruidosos nas extremidades
    for (let i = 0; i <= trimmed.length - 227; i++) {
      if (trimmed[i].isBar !== 1) continue;
      const hit = decodeItfRunSequence(trimmed.slice(i, i + 227));
      if (hit) return hit;
    }
  }

  return '';
}

/**
 * Decodifica código de barras ITF-25 (44 dígitos) a partir de um buffer de pixels (1bpp, RGB ou RGBA)
 */
export function decodeItfFromPixelBuffer(data, width, height, kind = null) {
  if (!data || !width || !height) return '';

  const is1Bpp = kind === 1 || data.length === Math.ceil(width / 8) * height;
  const rowBytes1Bpp = Math.ceil(width / 8);
  const channels = is1Bpp ? 1 : Math.max(1, Math.round(data.length / (width * height)));

  const rowFractions = [0.5, 0.35, 0.65, 0.2, 0.8, 0.72, 0.78, 0.85, 0.88, 0.92, 0.45, 0.55];
  const rowIndices = [...new Set(rowFractions.map(f => Math.min(height - 1, Math.max(0, Math.floor(height * f)))))];
  const thresholds = is1Bpp ? [128] : [128, 165, 95, 190];

  for (const y of rowIndices) {
    const getLumAtX = is1Bpp
      ? (x) => {
          const b = data[y * rowBytes1Bpp + (x >> 3)];
          return ((b >> (7 - (x & 7))) & 1) ? 255 : 0;
        }
      : (x) => {
          const idx = (y * width + x) * channels;
          return channels >= 3
            ? (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2])
            : data[idx];
        };

    for (const threshold of thresholds) {
      const barcode = scanRowForItfBarcode(getLumAtX, width, threshold);
      if (barcode) return barcode;
    }
  }

  // Varredura densa no terço inferior e região central caso as linhas fixas não tenham acertado
  const stepY = Math.max(1, Math.floor(height / 48));
  for (let y = Math.floor(height * 0.95); y >= Math.floor(height * 0.15); y -= stepY) {
    const getLumAtX = is1Bpp
      ? (x) => {
          const b = data[y * rowBytes1Bpp + (x >> 3)];
          return ((b >> (7 - (x & 7))) & 1) ? 255 : 0;
        }
      : (x) => {
          const idx = (y * width + x) * channels;
          return channels >= 3
            ? (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2])
            : data[idx];
        };

    const barcode = scanRowForItfBarcode(getLumAtX, width, 140);
    if (barcode) return barcode;
  }

  return '';
}

async function getPdfObjSafely(objs, id, timeoutMs = 800) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    try {
      objs.get(id, (obj) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(obj || null);
        }
      });
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

async function detectBarcodeViaNativeApi(source) {
  try {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      // @ts-ignore
      const detector = new window.BarcodeDetector({ formats: ['itf', 'code_128', 'codabar', 'qr_code'] });
      const barcodes = await detector.detect(source);
      if (barcodes && barcodes.length > 0) {
        for (const b of barcodes) {
          const raw = cleanDigitableLine(b.rawValue);
          if (raw.length === 44 || raw.length === 47 || raw.length === 48) {
            return raw;
          }
        }
      }
    }
  } catch {
    // Fallback silencioso para decodificador ITF-25 puro
  }
  return '';
}

async function extractBarcodeFromPdfPageVisuals(page) {
  // 1. Inspeciona imagens XObject embutidas diretamente na página (ex: boletos Itaú/Bradesco/Sicoob)
  try {
    const ops = await page.getOperatorList();
    const imageIds = [];
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      if (fn === pdfjsLib.OPS.paintImageXObject && ops.argsArray[i]?.[0]) {
        imageIds.push(ops.argsArray[i][0]);
      } else if (fn === pdfjsLib.OPS.paintInlineImageXObject && ops.argsArray[i]?.[0]) {
        const inlineImg = ops.argsArray[i][0];
        if (inlineImg?.data && inlineImg?.width >= 200) {
          const code = decodeItfFromPixelBuffer(inlineImg.data, inlineImg.width, inlineImg.height, inlineImg.kind);
          if (code) return code;
        }
      }
    }

    for (const imgId of [...new Set(imageIds)]) {
      const imgObj = await getPdfObjSafely(page.objs, imgId);
      if (imgObj && imgObj.data && imgObj.width >= 200 && imgObj.height >= 20) {
        const code = decodeItfFromPixelBuffer(imgObj.data, imgObj.width, imgObj.height, imgObj.kind);
        if (code) return code;
      }
    }
  } catch (opErr) {
    console.warn('Inspeção direta de imagens PDF ignorada:', opErr);
  }

  // 2. Fallback no navegador: renderiza a página PDF em Canvas (cobre barras vetoriais e imagens escaladas)
  if (typeof document !== 'undefined') {
    try {
      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = 2200;
      const scale = Math.min(3.5, Math.max(2.0, targetWidth / (baseViewport.width || 600)));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const nativeHit = await detectBarcodeViaNativeApi(canvas);
        if (nativeHit) return nativeHit;

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const itfHit = decodeItfFromPixelBuffer(imgData.data, canvas.width, canvas.height, 3);
        if (itfHit) return itfHit;
      }
    } catch (renderErr) {
      console.warn('Renderização de fallback do boleto PDF em canvas falhou:', renderErr);
    }
  }

  return '';
}

function brDateToIsoBoleto(str) {
  if (!str) return '';
  const parts = String(str).replace(/[.-]/g, '/').split('/');
  if (parts.length === 3 && parts[2].length === 4) {
    const y = parseInt(parts[2], 10);
    if (y >= 2020 && y <= 2036) {
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  return '';
}

/**
 * Extrai campos cadastrais, documentais e instruções/observações do texto (nativo ou OCR) do boleto
 */
export function extractStructuredBoletoTextFields(fullText = '', lines = []) {
  const fields = {
    beneficiaryName: '',
    beneficiaryCnpj: '',
    agencyCode: '',
    documentDate: '',
    processingDate: '',
    documentNumber: '',
    especieDoc: '',
    wallet: '',
    nossoNumero: '',
    instructions: ''
  };

  if (!fullText && (!lines || lines.length === 0)) return fields;

  const effectiveLines = (lines && lines.length > 0)
    ? lines
    : fullText.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

  // Isola a 1ª via / seção antes do Pagador para capturar Beneficiário e Instruções sem duplicar as 2 vias
  const firstPagadorIdx = effectiveLines.findIndex(l =>
    /^(?:NOME\s+DO\s+)?PAGADOR\b|^SACADO\b/i.test(l.trim())
  );
  const topSlipLines = firstPagadorIdx > 0 ? effectiveLines.slice(0, firstPagadorIdx) : effectiveLines;
  const topSlipText = topSlipLines.join('\n');

  // 1. CNPJ do Beneficiário (exclui qualquer CNPJ da clínica pagadora)
  const cnpjMatches = (topSlipText.match(/\d{2}\.?\d{3}\.?\d{3}\/\d{4}-\d{2}/g) || [])
    .map(c => c.replace(/\D/g, ''))
    .filter(c => c.length === 14 && !isClinicCnpj(c));
  if (cnpjMatches.length > 0) {
    fields.beneficiaryCnpj = cnpjMatches[0];
  } else {
    const anyCnpjs = (fullText.match(/\d{2}\.?\d{3}\.?\d{3}\/\d{4}-\d{2}/g) || [])
      .map(c => c.replace(/\D/g, ''))
      .filter(c => c.length === 14 && !isClinicCnpj(c));
    if (anyCnpjs.length > 0) fields.beneficiaryCnpj = anyCnpjs[0];
  }

  // 2. Nome do Beneficiário
  for (let i = 0; i < topSlipLines.length; i++) {
    const ln = topSlipLines[i];
    if (/BENEFICI[ÁA]RIO|CEDENTE/i.test(ln) && !/AG[ÊE]NCIA|C[ÓO]DIGO/i.test(ln)) {
      // Pode estar na mesma linha após ":" ou na linha imediatamente abaixo
      const inline = ln.replace(/^.*?(?:ENDERE[ÇC]O|BENEFICI[ÁA]RIO|CEDENTE)[:\s/-]*/i, '').trim();
      const candidateRaw = (inline && inline.length > 3 && !/AG[ÊE]NCIA|C[ÓO]DIGO|CNPJ\s*\/\s*CPF/i.test(inline))
        ? inline
        : (topSlipLines[i + 1] || '');
      if (candidateRaw) {
        const cleaned = candidateRaw
          .replace(/\s*[-–]?\s*(?:CPF\/)?CNPJ[:\s]*\d{2}\.?\d{3}\.?\d{3}\/\d{4}-\d{2}.*$/i, '')
          .replace(/\s+\d{3,5}\s*\/\s*\d{3,8}\s*-?\s*\d.*$/, '')
          .replace(/AG[ÊE]NCIA.*$/i, '')
          .trim();
        if (cleaned.length >= 3 && !/DIALIZE|PAG[ÁA]VEL\s+EM\s+QUALQUER\s+BANCO|DATA\s+DO\s+DOCUMENTO/i.test(cleaned)) {
          fields.beneficiaryName = cleaned;
          break;
        }
      }
    }
  }

  if (!fields.beneficiaryName) {
    const benefWithCnpj = topSlipLines.find(l =>
      /\d{2}\.?\d{3}\.?\d{3}\/\d{4}-\d{2}/.test(l) && !/DIALIZE|PAGADOR/i.test(l)
    );
    if (benefWithCnpj) {
      const cleaned = benefWithCnpj
        .replace(/\s*[-–]?\s*(?:CPF\/)?CNPJ.*$/i, '')
        .replace(/\d{2}\.?\d{3}\.?\d{3}\/\d{4}-\d{2}.*$/, '')
        .trim();
      if (cleaned.length >= 3) fields.beneficiaryName = cleaned;
    }
  }

  // 3. Agência / Código Beneficiário (ex: 6505/15142 - 0 ou BTG 0001-0 / 8017504-0)
  const agMatch = topSlipText.match(/\b(\d{4}(?:-\d)?\s*\/\s*\d{4,8}\s*-\s*\d)\b/);
  if (agMatch) {
    fields.agencyCode = agMatch[1].replace(/\s+/g, '');
  }

  // 4. Linha tabular padrão FEBRABAN: "30/11/2026 63547 DM N 03/12/2026 00063547"
  for (let i = 0; i < topSlipLines.length; i++) {
    const ln = topSlipLines[i];
    const tabMatch = ln.match(/(\d{2}\/\d{2}\/\d{4})\s+([A-Z0-9\-/]{1,18})\s+(DM|DS|NP|RC|NF|ND|OU|SERV|FAT)\b(?:\s+[SN])?(?:\s+(\d{2}\/\d{2}\/\d{4}))?(?:\s+([0-9\-/]{4,20}))?/i);
    if (tabMatch) {
      fields.documentDate = brDateToIsoBoleto(tabMatch[1]);
      fields.documentNumber = tabMatch[2].trim();
      fields.especieDoc = tabMatch[3].toUpperCase();
      if (tabMatch[4]) fields.processingDate = brDateToIsoBoleto(tabMatch[4]);
      if (tabMatch[5]) fields.nossoNumero = tabMatch[5].trim();
      break;
    }
  }

  if (!fields.documentDate) {
    const docDateIdx = topSlipLines.findIndex(l => /DATA\s+DO\s+DOCUMENTO/i.test(l));
    if (docDateIdx >= 0 && topSlipLines[docDateIdx + 1]) {
      const nextLn = topSlipLines[docDateIdx + 1];
      const dates = nextLn.match(/(\d{2}\/\d{2}\/\d{4})/g) || [];
      if (dates[0]) fields.documentDate = brDateToIsoBoleto(dates[0]);
      if (dates[1]) fields.processingDate = brDateToIsoBoleto(dates[1]);
      const tokens = nextLn.replace(/\d{2}\/\d{2}\/\d{4}/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (tokens[0] && /^\d{2,15}$/.test(tokens[0]) && !fields.documentNumber) {
        fields.documentNumber = tokens[0];
      }
    }
  }

  // 4.5 Fallbacks por rótulo para layouts multi-linha (ex: BTG Pactual)
  if (!fields.documentNumber) {
    const numDocIdx = topSlipLines.findIndex(l => /^(?:N[º°o.]?\s*DOCUMENTO|NUM\.?\s*DO\s*DOCUMENTO)/i.test(l.trim()));
    if (numDocIdx >= 0) {
      const sameLine = topSlipLines[numDocIdx].replace(/^.*?(?:N[º°o.]?\s*DOCUMENTO|NUM\.?\s*DO\s*DOCUMENTO)[:\s]*/i, '').trim();
      const cand = sameLine || (topSlipLines[numDocIdx + 1] || '').trim();
      const m = cand.match(/^([A-Z0-9\-\/]{2,20})\b/i);
      if (m) fields.documentNumber = m[1];
    }
  }

  if (!fields.nossoNumero) {
    const nnIdx = topSlipLines.findIndex(l => /^NOSSO\s+N[ÚU]MERO/i.test(l.trim()));
    if (nnIdx >= 0) {
      const sameLine = topSlipLines[nnIdx].replace(/^.*?NOSSO\s+N[ÚU]MERO[:\s]*/i, '').trim();
      const cand = sameLine || (topSlipLines[nnIdx + 1] || '').trim();
      const m = cand.match(/^([0-9\-/]{3,20})\b/);
      if (m) fields.nossoNumero = m[1];
    }
  }

  if (!fields.especieDoc) {
    const espLine = topSlipLines.find(l => /ESP[ÉE]CIE\s+DOC\.?\s+(DM|DS|NP|RC|NF|ND|OU|SERV|FAT)\b/i.test(l));
    if (espLine) {
      const m = espLine.match(/ESP[ÉE]CIE\s+DOC\.?\s+(DM|DS|NP|RC|NF|ND|OU|SERV|FAT)\b/i);
      if (m) fields.especieDoc = m[1].toUpperCase();
    }
  }

  // 5. Carteira (aceita 1 a 3 dígitos, ex: BTG Carteira 1 ou Itaú 109)
  const cartIdx = topSlipLines.findIndex(l => /\bCARTEIRA\b/i.test(l));
  if (cartIdx >= 0) {
    const inlineCart = topSlipLines[cartIdx].match(/\bCARTEIRA\b[:\s]*(\d{1,3})\b/i);
    if (inlineCart) {
      fields.wallet = inlineCart[1];
    } else if (topSlipLines[cartIdx + 1]) {
      const cMatch = topSlipLines[cartIdx + 1].match(/\b(\d{1,3})\b/);
      if (cMatch) fields.wallet = cMatch[1];
    }
  }

  // 6. Instruções / Observações do Boleto (remove rótulos das caixas laterais direitas e deduplica)
  const instIdx = topSlipLines.findIndex(l => /\bINSTRU[ÇC][ÕO]ES\b/i.test(l));
  if (instIdx >= 0) {
    const collected = [];
    const seenNorm = new Set();
    for (let k = instIdx + 1; k < Math.min(instIdx + 10, topSlipLines.length); k++) {
      let row = topSlipLines[k]
        .replace(/\([-+*=]\)\s*(?:Descontos\s*\/?\s*Abatimentos|Outras\s*Dedu[çc][õo]es|Juros\s*\/?\s*Multa|Mora\s*\/?\s*Multa|Outros\s*Acr[ée]scimos|Valor\s*Cobrado|Valor\s*Pago|Valor\s*do\s*Documento)/gi, '')
        .replace(/^[\s.—–\-+*=|_~]+|[\s.—–\-+*=|_~]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (!row) continue;
      if (/^(?:NOME\s+DO\s+)?PAGADOR\b|^SACADOR\b|^ENDERE[ÇC]O:/i.test(row)) break;

      const norm = normalizeTextToken(row);
      if (
        norm.length >= 4 &&
        !seenNorm.has(norm) &&
        norm !== 'DESCONTOS ABATIMENTOS' &&
        norm !== 'JUROS MULTA' &&
        norm !== 'VALOR PAGO'
      ) {
        seenNorm.add(norm);
        collected.push(row);
      }
    }
    if (collected.length > 0) {
      fields.instructions = collected.join(' | ');
    }
  }

  return fields;
}

function buildParsedBoletoResult({
  digitableLine = '',
  barcode = '',
  dueDate = null,
  amount = null,
  rawText = '',
  rawLines = [],
  usedOcr = false
}) {
  // Detecta primeiro Guia GFD (FGTS Digital / PIX-only) para preservar o EMV e evitar override por outros modelos
  const fgtsGuide = parseFgtsDigitalGuide(rawText, rawLines);
  if (fgtsGuide) {
    return {
      ...fgtsGuide,
      dueDate: fgtsGuide.dueDate || dueDate || null,
      amount: (fgtsGuide.amount && fgtsGuide.amount > 0) ? fgtsGuide.amount : ((amount && amount > 0) ? amount : null),
      usedOcr,
      rawLines,
      rawText
    };
  }

  // Detecta TRCT (Termo de Rescisão do Contrato de Trabalho) antes de cair em heurísticas de boleto
  const trctGuide = parseTrctRescissionGuide(rawText, rawLines);
  if (trctGuide) {
    return {
      ...trctGuide,
      usedOcr,
      rawLines,
      rawText
    };
  }

  let finalLine = cleanDigitableLine(digitableLine);
  let finalBarcode = cleanDigitableLine(barcode);

  if (finalBarcode.length === 44 && !finalLine) {
    finalLine = barcode44ToDigitableLine(finalBarcode);
  } else if ((finalLine.length === 47 || finalLine.length === 48) && !finalBarcode) {
    finalBarcode = digitableLineToBarcode44(finalLine);
  }

  const lineDueDate = extractDueDateFromDigitableLine(finalLine || finalBarcode);
  const lineAmount = extractAmountFromDigitableLine(finalLine || finalBarcode);
  const meta = extractBankMetadata(finalLine || finalBarcode);
  const textFields = extractStructuredBoletoTextFields(rawText, rawLines);
  const pixCopyPaste = extractPixCopyPaste(rawText, rawLines);

  const baseResult = {
    digitableLine: finalLine,
    formattedLine: formatDigitableLine(finalLine),
    barcode: finalBarcode || meta.barcode || '',
    pixCopyPaste,
    dueDate: dueDate || lineDueDate || null,
    amount: (amount && amount > 0) ? amount : (lineAmount || null),
    bankCode: meta.bankCode,
    bankName: meta.bankName,
    nossoNumero: textFields.nossoNumero || meta.nossoNumero || '',
    agencyCode: textFields.agencyCode || meta.agencyCode || '',
    wallet: textFields.wallet || meta.wallet || '',
    barcodeAccountSignature: meta.accountSignature || '',
    beneficiaryName: textFields.beneficiaryName || '',
    beneficiaryCnpj: textFields.beneficiaryCnpj || '',
    documentDate: textFields.documentDate || '',
    processingDate: textFields.processingDate || '',
    documentNumber: textFields.documentNumber || '',
    especieDoc: textFields.especieDoc || '',
    instructions: textFields.instructions || '',
    isFgtsDigital: false,
    documentType: pixCopyPaste && !finalLine ? 'PIX_GUIDE' : 'BOLETO',
    usedOcr,
    rawLines,
    rawText,
    matchedModelId: '',
    matchedModelName: ''
  };

  return applyLearnedBoletoModels(baseResult, rawLines, rawText);
}

/**
 * Extrai dados estruturados de um arquivo PDF de Boleto Bancário
 * @param {ArrayBuffer} arrayBuffer - Buffer do arquivo PDF
 * @returns {Promise<{ digitableLine: string, formattedLine: string, barcode: string, dueDate: string|null, amount: number|null, bankCode: string, bankName: string, nossoNumero: string, rawText: string }>}
 */
export async function parseBoletoPdf(arrayBuffer) {
  try {
    let fullText = '';
    const textItems = [];
    const lines = [];
    let usedOcr = false;
    let pdfDoc = null;

    const safeCopy = arrayBuffer.slice ? arrayBuffer.slice(0) : arrayBuffer;

    // 1. Extração via PDF.js com timeout de 6 segundos
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout no PDF.js')), 6000)
      );

      const loadingTask = pdfjsLib.getDocument({ data: safeCopy });
      pdfDoc = await Promise.race([loadingTask.promise, timeoutPromise]);

      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const textContent = await page.getTextContent();
        const pageItems = (textContent.items || [])
          .map(it => ({
            str: (it.str || '').trim(),
            x: Math.round(it.transform?.[4] || 0),
            y: Math.round(it.transform?.[5] || 0)
          }))
          .filter(it => it.str.length > 0);

        pageItems.sort((a, b) => (Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.x - b.x));

        let lastY = null;
        let curRow = [];
        for (const item of pageItems) {
          textItems.push(item.str);
          if (lastY === null || Math.abs(item.y - lastY) <= 4) {
            curRow.push(item.str);
          } else {
            if (curRow.length > 0) lines.push(curRow.join(' '));
            curRow = [item.str];
          }
          lastY = item.y;
        }
        if (curRow.length > 0) lines.push(curRow.join(' '));

        if (pageItems.length > 0) {
          fullText += '\n' + pageItems.map(item => item.str).join(' ');
        }
      }
    } catch (pdfErr) {
      console.warn('PDF.js falhou ou deu timeout, usando fallback de texto puro para boleto:', pdfErr);
      const decoder = new TextDecoder('utf-8', { fatal: false });
      fullText = decoder.decode(arrayBuffer);
    }

    // 1.5 Se o PDF for vetorizado ("Microsoft Print to PDF") ou digitalizado (sem texto selecionável),
    // executa OCR visual na 1ª página para capturar Beneficiário, CNPJ, Nº Documento e Instruções/Observações!
    if (textItems.length < 10 && pdfDoc && typeof document !== 'undefined') {
      try {
        const firstPage = await pdfDoc.getPage(1);
        const canvas = await renderPdfPageToCanvas(firstPage, 2.05);
        if (canvas) {
          const ocrRes = await recognizeVisualTextOcr(canvas);
          if (ocrRes.text) {
            usedOcr = true;
            fullText += '\n' + ocrRes.text;
            lines.push(...ocrRes.lines);
          }
        }
      } catch (ocrErr) {
        console.warn('OCR visual do boleto ignorado:', ocrErr);
      }
    }

    // 1. Busca por Linha Digitável no texto
    let digitableLine = '';

    // Tentativa 1: Regex para linha digitável formatada de 47 dígitos
    const regex47Format = /(\d{5}\.\d{5}\s+\d{5}\.\d{6}\s+\d{5}\.\d{6}\s+\d\s+\d{14})/;
    const match47Format = fullText.match(regex47Format);
    if (match47Format) {
      digitableLine = cleanDigitableLine(match47Format[1]);
    }

    // Tentativa 2: Sequência de blocos numéricos agrupados
    if (!digitableLine) {
      const regexBlocks = /(\d{5}[\.\s]?\d{5}\s+\d{5}[\.\s]?\d{6}\s+\d{5}[\.\s]?\d{6}\s+\d\s+\d{14})/;
      const matchBlocks = fullText.match(regexBlocks);
      if (matchBlocks) {
        digitableLine = cleanDigitableLine(matchBlocks[1]);
      }
    }

    // Tentativa 3: Linha contínua ininterrupta de 47 ou 48 dígitos
    if (!digitableLine) {
      const matchContinuous = fullText.match(/\b(\d{47,48})\b/);
      if (matchContinuous) {
        digitableLine = cleanDigitableLine(matchContinuous[1]);
      }
    }

    // Tentativa 4: Linha de Concessionária / Arrecadação (48 dígitos, começa com 8)
    if (!digitableLine) {
      const regex48Format = /(8\d{11}[\s\-]?\d?\s+\d{11}[\s\-]?\d?\s+\d{11}[\s\-]?\d?\s+\d{11}[\s\-]?\d?)/;
      const match48Format = fullText.match(regex48Format);
      if (match48Format) {
        const cleaned = cleanDigitableLine(match48Format[1]);
        if (cleaned.length === 48) {
          digitableLine = cleaned;
        }
      }
    }

    // Tentativa 5: Varredura de números contínuos nos itens de texto
    if (!digitableLine) {
      for (const item of textItems) {
        const cleaned = cleanDigitableLine(item);
        if (cleaned.length === 47 || cleaned.length === 48) {
          digitableLine = cleaned;
          break;
        }
      }
    }

    // Tentativa 6: Junta sequências numéricas adjacentes em múltiplos spans
    if (!digitableLine) {
      const allDigitsOnly = fullText.replace(/[^\d\s]/g, '');
      const candidateMatches = allDigitsOnly.match(/(?:\d[\s\n]*){47,48}/g);
      if (candidateMatches && candidateMatches.length > 0) {
        for (const cand of candidateMatches) {
          const candClean = cleanDigitableLine(cand);
          if (candClean.length === 47 || candClean.length === 48) {
            digitableLine = candClean;
            break;
          }
        }
      }
    }

    // 2. Decodificação Visual Matemática (ITF-25 em imagem XObject embutida ou Canvas):
    // Sempre priorizada sobre OCR textual pois possui validação de checksum Mod-11/Mod-10 FEBRABAN!
    let decodedBarcode = '';
    const isTextLineChecksumValid = digitableLine && isValidBarcode44(digitableLineToBarcode44(digitableLine));
    if ((!isTextLineChecksumValid || usedOcr) && pdfDoc) {
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const visualCode = await extractBarcodeFromPdfPageVisuals(page);
        if (visualCode) {
          if (visualCode.length === 44) {
            decodedBarcode = visualCode;
            digitableLine = barcode44ToDigitableLine(visualCode);
          } else {
            digitableLine = visualCode;
          }
          break;
        }
      }
    }

    // 3. Busca por Data de Vencimento (prioriza fator FEBRABAN validado por checksum, depois rótulo explícito)
    let dueDate = '';
    const hasVerifiedBarcode = Boolean(
      decodedBarcode || (digitableLine && isValidBarcode44(digitableLineToBarcode44(digitableLine)))
    );
    if (hasVerifiedBarcode && digitableLine) {
      dueDate = extractDueDateFromDigitableLine(digitableLine) || '';
    }

    if (!dueDate) {
      const explicitDueMatch =
        fullText.match(/(?:data\s+de\s+vencimento|vencimento|pagar\s+este\s+documento\s+at[eé])[:\s]*([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i) ||
        fullText.match(/vencimento\s+em\s+([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i) ||
        fullText.match(/(?:data\s+de\s+vencimento|pagar\s+este\s+documento\s+at[eé])[\s\S]{1,120}?([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i);

      if (explicitDueMatch) {
        const rawDate = explicitDueMatch[1].replace(/[.-]/g, '/');
        const parts = rawDate.split('/');
        if (parts.length === 3 && parts[2].length === 4) {
          dueDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      }
    }

    if (!dueDate && digitableLine) {
      dueDate = extractDueDateFromDigitableLine(digitableLine) || '';
    }

    if (!dueDate) {
      const genericDateMatch = fullText.match(/([0-9]{2}\/[0-9]{2}\/[0-9]{4})/);
      if (genericDateMatch) {
        const parts = genericDateMatch[1].split('/');
        if (parts.length === 3 && parts[2].length === 4) {
          dueDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      }
    }

    // 4. Busca por Valor
    let amount = 0;
    if (digitableLine) {
      const calculatedAmount = extractAmountFromDigitableLine(digitableLine);
      if (calculatedAmount && calculatedAmount > 0) {
        amount = calculatedAmount;
      }
    }

    if (!amount) {
      const valMatch = fullText.match(/(?:total\s+da\s+guia|valor\s+do\s+doc(?:umento)?|valor\s+a\s+recolher|valor\s+a\s+pagar|valor\s+cobrado|valor|total\s+a\s+pagar)[:\s]*R?\$?\s*([0-9\.,]+)/i);
      if (valMatch) {
        const rawVal = valMatch[1].replace(/\./g, '').replace(',', '.');
        amount = parseFloat(rawVal) || 0;
      }
    }

    try {
      if (pdfDoc && typeof pdfDoc.destroy === 'function') {
        await pdfDoc.destroy();
      }
    } catch (_) {
      // ignore
    }

    return buildParsedBoletoResult({
      digitableLine,
      barcode: decodedBarcode,
      dueDate: dueDate || null,
      amount: amount || null,
      rawText: fullText,
      rawLines: lines,
      usedOcr
    });
  } catch (error) {
    console.error('Erro ao processar boleto em PDF:', error);
    return {
      digitableLine: '',
      formattedLine: '',
      barcode: '',
      dueDate: null,
      amount: null,
      bankCode: '',
      bankName: '',
      nossoNumero: '',
      agencyCode: '',
      wallet: '',
      beneficiaryName: '',
      beneficiaryCnpj: '',
      documentDate: '',
      documentNumber: '',
      especieDoc: '',
      instructions: '',
      rawLines: [],
      rawText: ''
    };
  }
}

/**
 * Tenta ler o código de barras de uma imagem de boleto usando BarcodeDetector do navegador
 * e decodificador ITF-25 em canvas, retornando também vencimento, valor e banco.
 * @param {File|Blob} imageFile
 */
export async function parseBoletoImage(imageFile) {
  try {
    let detectedCode = '';
    let ocrText = '';
    let ocrLines = [];

    if (typeof window !== 'undefined') {
      const imageBitmap = await createImageBitmap(imageFile);

      // 1. BarcodeDetector nativo quando disponível
      const nativeHit = await detectBarcodeViaNativeApi(imageBitmap);
      if (nativeHit) {
        detectedCode = nativeHit;
      }

      // 2. Fallback em Canvas com decodificador ITF-25 puro em JavaScript + OCR Visual das instruções e beneficiário
      if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = imageBitmap.width;
        canvas.height = imageBitmap.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(imageBitmap, 0, 0);
          if (!detectedCode) {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const itfCode = decodeItfFromPixelBuffer(imgData.data, canvas.width, canvas.height, 3);
            if (itfCode) detectedCode = itfCode;
          }
          const ocrRes = await recognizeVisualTextOcr(canvas);
          if (ocrRes.text) {
            ocrText = ocrRes.text;
            ocrLines = ocrRes.lines;
          }
        }
      }
    }

    if (detectedCode || ocrText) {
      const isCode44 = detectedCode.length === 44;
      return buildParsedBoletoResult({
        digitableLine: isCode44 ? '' : detectedCode,
        barcode: isCode44 ? detectedCode : '',
        rawText: ocrText,
        rawLines: ocrLines,
        usedOcr: Boolean(ocrText)
      });
    }
  } catch (err) {
    console.warn('Falha ao ler código de barras/OCR na imagem:', err);
  }

  return {
    digitableLine: '',
    formattedLine: '',
    barcode: '',
    dueDate: null,
    amount: null,
    bankCode: '',
    bankName: '',
    nossoNumero: '',
    agencyCode: '',
    wallet: '',
    beneficiaryName: '',
    beneficiaryCnpj: '',
    documentDate: '',
    documentNumber: '',
    especieDoc: '',
    instructions: ''
  };
}
