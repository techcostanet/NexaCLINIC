/**
 * DANFE & NFS-e PDF Parser (Híbrido: Texto Nativo + QR Code Fiscal + OCR Visual + Modelos Aprendidos)
 * Extrai 100% dos dados estruturados e observações de Notas Fiscais Eletrônicas em PDF
 * (DANFE NF-e de produtos, DANFSe v2.0 Nacional e NFS-e municipais — mesmo quando impressos via "Microsoft Print to PDF" ou digitalizados).
 */
import {
  extractRichPdfContent,
  decodeAccessKeyStructure,
  isClinicCnpj
} from './pdfVisualExtractor';
import { applyLearnedInvoiceModels } from './documentModelsEngine';

function parseCurrencyValue(str) {
  if (!str) return 0;
  const cleaned = String(str).replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
}

function brDateToIso(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).replace(/[.-]/g, '/').split('/');
  if (parts.length === 3 && parts[2].length === 4) {
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return '';
}

export async function parseDanfePdf(arrayBuffer, fileName = '') {
  try {
    const rich = await extractRichPdfContent(arrayBuffer, {
      enableVisualOcr: true,
      maxOcrPages: 2,
      ocrScale: 2.15
    });

    const fullText = rich.fullText || '';
    const lines = rich.lines || [];

    // 1. Chave de Acesso: prioriza QR Code / Metadado PDF / Nome do arquivo, depois texto/OCR
    let accessKey = rich.embeddedAccessKey || '';
    if (!accessKey && fileName) {
      const fn50 = fileName.match(/(\d{50})/);
      const fn44 = fileName.match(/(\d{44})/);
      if (fn50) accessKey = fn50[1];
      else if (fn44) accessKey = fn44[1];
    }

    const cleanDigits = fullText.replace(/[\s.-]/g, '');
    if (!accessKey) {
      const m50 = cleanDigits.match(/(\d{50})/);
      const m44 = cleanDigits.match(/(\d{44})/) || fullText.match(/(?:\d{4}\s+){10}\d{4}/);
      if (m50) accessKey = m50[1];
      else if (m44) accessKey = m44[0].replace(/\D/g, '');
    }

    const keyInfo = accessKey ? decodeAccessKeyStructure(accessKey) : rich.decodedKeyInfo;

    // 2. Identificação de Tipo: Nota de Serviço (NFS-e / DANFSe Nacional / NFCom Modelo 62 / Fatura) vs Nota de Produto (NF-e)
    const isNfcom =
      keyInfo?.modelCode === '62' ||
      /NOTA\s+FISCAL\s+FATURA\s+DE\s+SERVI[ÇC]OS\s+DE\s+COMUNICA[ÇC][ÃA]O/i.test(fullText) ||
      /VALOR\s+TOTAL\s+NFCOM/i.test(fullText) ||
      /\bNFCOM\b/i.test(fullText) ||
      /MODELO[:\s]*62\b/i.test(fullText);

    const isDanfseNacional =
      keyInfo?.keyType === 'NFSE_NACIONAL_50' ||
      /DANFSE\b/i.test(fullText) ||
      /DOCUMENTO\s+AUXILIAR\s+DA\s+NFS-?E/i.test(fullText) ||
      /SISTEMA\s+NACIONAL\s+DA\s+NFS-?E/i.test(fullText) ||
      /CHAVE\s+DE\s+ACESSO\s+(?:DA\s+)?NFS-?E/i.test(fullText) ||
      /N[ÚU]MERO\s+DA\s+NFS-?E/i.test(fullText) ||
      /VALOR\s+L[ÍI]QUIDO\s+DA\s+NFS-?E/i.test(fullText);

    let isServiceNfse =
      isNfcom ||
      isDanfseNacional ||
      keyInfo?.invoiceType === 'service' ||
      /NOTA\s+FISCAL\s+(?:DE\s+)?SERVI[ÇC]O/i.test(fullText) ||
      /NFS-?E\b/i.test(fullText) ||
      /FATURA\b/i.test(fullText) ||
      /CONTA\s*AZUL/i.test(fullText) ||
      /DISCRIMINA[ÇC][ÃA]O\s+DOS\s+SERVI[ÇC]OS/i.test(fullText) ||
      /DESCRI[ÇC][ÃA]O\s+DO\s+SERVI[ÇC]O/i.test(fullText) ||
      /PRESTADOR\s*(?:\/\s*FORNECEDOR|(?:DE\s+)?SERVI[ÇC]OS?)/i.test(fullText) ||
      /C[ÓO]DIGO\s+DE\s+VERIFICA[ÇC][ÃA]O/i.test(fullText) ||
      /PREFEITURA\s+MUNICIPAL/i.test(fullText) ||
      /SECRETARIA\s+(?:MUNICIPAL\s+)?DE\s+FINAN[ÇC]AS/i.test(fullText) ||
      /ISSQN\b/i.test(fullText) ||
      /TOMADOR\s*(?:\/\s*ADQUIRENTE|DE\s+SERVI[ÇC]OS?)?/i.test(fullText) ||
      /VALOR\s+DA\s+OPERA[ÇC][ÃA]O\s*\/\s*SERVI[ÇC]O/i.test(fullText) ||
      /VALOR\s+DOS\s+SERVI[ÇC]OS/i.test(fullText);

    if (!accessKey && isServiceNfse) {
      const codDigitalMatch = fullText.match(/CHAVE\s+DE\s+CODIFICA[ÇC][ÃA]O\s+DIGITAL[:\s]*([A-F0-9.\-]{16,45})/i);
      const verifMatch =
        fullText.match(/(?:C[ÓO]DIGO|C[ÓO]D\.?)\s+(?:DE\s+)?VERIFICA[ÇC][ÃA]O[:\s]*([A-Z0-9\-_]{4,25})/i) ||
        fullText.match(/AUTENTICIDADE[:\s]*([A-Z0-9\-_]{4,25})/i);
      if (codDigitalMatch) accessKey = codDigitalMatch[1].trim();
      else if (verifMatch) accessKey = verifMatch[1].trim();
    }

    // Helper para buscar valor na linha do rótulo ou logo abaixo (layout tabular DANFSe v2.0 / DANFE)
    const findNextLineAfterLabel = (labelRegex, limitIdx = lines.length, startIdx = 0) => {
      const maxIdx = Math.min(limitIdx, lines.length);
      for (let idx = startIdx; idx < maxIdx; idx++) {
        if (labelRegex.test(lines[idx])) {
          return {
            lineIdx: idx,
            line: lines[idx],
            nextLine: lines[idx + 1] || '',
            secondNextLine: lines[idx + 2] || ''
          };
        }
      }
      return null;
    };

    // 3. Número do Documento Fiscal, Série, DPS e Competência
    let number = keyInfo?.invoiceNumber || '';
    let isFallbackNumber = false;
    let series = keyInfo?.series || '';
    let dpsNumber = '';
    let competence = keyInfo?.competence || '';

    const danfseNumLineInfo = findNextLineAfterLabel(/N[ÚU]MERO\s+DA\s+NFS-?E/i);
    if (!number && danfseNumLineInfo?.nextLine) {
      const m = danfseNumLineInfo.nextLine.match(/^\s*([0-9]{1,12})\b/);
      if (m) number = m[1];
    }

    // Na grade DANFSe v2.0, a linha abaixo de "NÚMERO DA NFS-E | COMPETÊNCIA DA NFS-E | DATA E HORA DA EMISSÃO" traz: "2828 03/12/2026 03/12/2026 12:05:48"
    if (danfseNumLineInfo?.nextLine) {
      const datesInRow = danfseNumLineInfo.nextLine.match(/(\d{2}\/\d{2}\/\d{4})/g) || [];
      if (datesInRow.length >= 1 && !competence) {
        competence = datesInRow[0];
      }
    }

    const dpsLineInfo = findNextLineAfterLabel(/N[ÚU]MERO\s+DA\s+DPS/i);
    if (dpsLineInfo?.nextLine) {
      const tokens = dpsLineInfo.nextLine.trim().split(/\s+/);
      if (tokens[0] && /^\d+$/.test(tokens[0])) dpsNumber = tokens[0];
      if (tokens[1] && /^\d+$/.test(tokens[1]) && !series) series = tokens[1];
    }

    if (!series) {
      const seriesMatch = fullText.match(/S[ÉE]RIE[:\s]*0*([0-9]{1,5})\b/i);
      if (seriesMatch) series = seriesMatch[1];
    }
    if (!competence) {
      const refMatch = fullText.match(/REFER[ÊE]NCIA[:\s]*(\d{2}\/\d{4})/i);
      const perCompMatch = fullText.match(/PER[ÍI]ODO\s+COMPET[ÊE]NCIA[:\s]*(\d{2})(\d{2})\b/i);
      const perApurMatch = fullText.match(/PER[ÍI]ODO\s+APURA[ÇC][ÃA]O[:\s]*\d{2}\/\d{2}\/\d{4}\s*[-–aA]+\s*\d{2}\/(\d{2})\/(\d{4})/i);
      if (refMatch) competence = refMatch[1];
      else if (perCompMatch && parseInt(perCompMatch[2], 10) >= 1 && parseInt(perCompMatch[2], 10) <= 12) {
        competence = `${perCompMatch[2]}/20${perCompMatch[1]}`;
      } else if (perApurMatch) {
        competence = `${perApurMatch[1]}/${perApurMatch[2]}`;
      }
    }

    if (!number) {
      const danfseNumMatch = fullText.match(/N[ÚU]MERO\s+DA\s+NFS-?E[\s:\r\n]+([0-9]{1,12})\b/i);
      const modeloNumMatch = fullText.match(/MODELO\s*\d{2}\s*[-–]?\s*S[ÉE]RIE\s*\d+\s*N[ºo°.:]*\s*0*([0-9]{1,12})\b/i);
      const nfcomNumMatch = fullText.match(/NOTA\s+FISCAL\s+FATURA\s*(?:N[ºo°.\s:]*|NUMERO[:\s]*)0*([0-9]{1,12})\b/i);
      const vendaMatch = fullText.match(/VENDA\s*[:\s]*([0-9]{3,9})/i);
      const faturaNumMatch = fullText.match(/(?:FATURA|DUPLICATA|RECIBO)\s*(?:N[ºo°.\s:]*|NUMERO[:\s]*|[:\r\n]+\s*)0*([0-9]{4,12})\b/i);
      const nfseNumMatch = fullText.match(/NFS-?e\s*(?:N[ºo°.\s:]*|NUMERO[:\s]*)([0-9.]+)/i);
      const nfeNumMatch = fullText.match(/NF-?e\s*(?:N[ºo°.\s:]*|NUMERO[:\s]*)([0-9.]+)/i);
      const docNumMatch = fullText.match(/N[ÚU]MERO(?:\s+DA\s+NOTA|\s+DA\s+FATURA|\s+DO\s+DOC(?:UMENTO)?)?[:\s]*([0-9.]+)/i);
      const fnNumMatch = fileName ? fileName.match(/\b(\d{2,9})\s*(?:NF|NFS|DANFE)/i) : null;

      if (danfseNumMatch) number = danfseNumMatch[1];
      else if (modeloNumMatch) number = modeloNumMatch[1];
      else if (nfcomNumMatch) number = nfcomNumMatch[1];
      else if (vendaMatch) number = vendaMatch[1];
      else if (faturaNumMatch) number = faturaNumMatch[1];
      else if (nfseNumMatch) number = nfseNumMatch[1].replace(/\./g, '');
      else if (nfeNumMatch) number = nfeNumMatch[1].replace(/\./g, '');
      else if (docNumMatch) number = docNumMatch[1].replace(/\./g, '');
      else if (fnNumMatch) number = fnNumMatch[1];
    }

    // 4. Data de Emissão
    const nowLocal = new Date();
    const todayLocalStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
    let issueDate = '';

    // Em faturas de telecom com 2 páginas (Pág. 1 = Fatura/Capa + Pág. 2 = NFCom Modelo 62), prioriza a Emissão da folha fiscal Modelo 62
    if (isNfcom) {
      const modelo62DateMatch = fullText.match(/MODELO\s*62[\s\S]{0,260}?EMISS[ÃA]O[:\s]*([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i);
      if (modelo62DateMatch) {
        issueDate = brDateToIso(modelo62DateMatch[1]);
      }
    }

    const danfseDateInfo = !issueDate ? findNextLineAfterLabel(/DATA\s+E\s+HORA\s+DA\s+EMISS[ÃA]O\s+DA\s+NFS-?E/i) : null;
    if (danfseDateInfo?.nextLine) {
      const allDates = danfseDateInfo.nextLine.match(/(\d{2}\/\d{2}\/\d{4})/g) || [];
      if (allDates.length > 0) {
        // Se a linha contém Competência + Emissão (ex: 03/12/2026 03/12/2026 12:05:48), pega a data da emissão
        issueDate = brDateToIso(allDates[allDates.length >= 2 ? 1 : 0]);
      }
    }

    if (!issueDate) {
      const emissaoMatch =
        fullText.match(/DATA\s+(?:E\s+HORA\s+)?DA\s+EMISS[ÃA]O(?:\s+DA\s+NFS-?E)?[\s:\r\n]*([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i) ||
        fullText.match(/EMISS[ÃA]O\s*(?:EM|DE|:)?\s*([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i) ||
        fullText.match(/DATA\s+(?:DA\s+)?EMISS[ÃA]O[:\s]*([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i) ||
        fullText.match(/([0-9]{2}\/[0-9]{2}\/[0-9]{4})/);
      if (emissaoMatch) {
        issueDate = brDateToIso(emissaoMatch[1]);
      }
    }
    if (!issueDate) issueDate = todayLocalStr;

    // 5. Isolamento Estrito do Bloco Prestador / Fornecedor (antes de TOMADOR / ADQUIRENTE / DADOS DO CLIENTE / DADOS DO DESTINATÁRIO)
    const tomadorIndex = lines.findIndex(l => /TOMADOR\s*(?:\/\s*ADQUIRENTE|DE\s+SERVI[ÇC]OS?|DOS\s+SERVI[ÇC]OS)?|DADOS\s+DO\s+(?:DESTINAT[ÁA]RIO|CLIENTE)/i.test(l));
    const prestadorStartIndex = Math.max(0, lines.findIndex(l => /PRESTADOR\s*(?:\/\s*FORNECEDOR|DE\s+SERVI[ÇC]OS?)?|RAZ[ÃA]O\s+SOCIAL:/i.test(l)));
    const prestadorLineLimit = tomadorIndex > 0 ? tomadorIndex : lines.length;
    const prestadorSectionMatch =
      fullText.match(/PRESTADOR\s*(?:\/\s*FORNECEDOR|DE\s+SERVI[ÇC]OS?)?([\s\S]+?)(?=TOMADOR\s*(?:\/\s*ADQUIRENTE|DE\s+SERVI[ÇC]OS?|DOS\s+SERVI[ÇC]OS)|DADOS\s+DO\s+CLIENTE|INTERMEDI[ÁA]RIO|SERVI[ÇC]O\s+PRESTADO|$)/i) ||
      fullText.match(/(?:DOC\.?\s+AUXILIAR[\s\S]*?|RAZ[ÃA]O\s+SOCIAL:[\s\S]*?)(?=DADOS\s+DO\s+(?:DESTINAT[ÁA]RIO|CLIENTE)|$)/i);
    const prestadorText = prestadorSectionMatch
      ? prestadorSectionMatch[0]
      : lines.slice(0, prestadorLineLimit).join('\n');

    // CNPJ do Fornecedor: prioriza chave de acesso decodificada, depois CNPJ formatado ou 14 dígitos puros após "CNPJ:"
    let supplierCnpj = keyInfo?.supplierCnpj || '';
    if (!supplierCnpj) {
      const extractCnpjs = (src) => {
        const formatted = (src.match(/\d{2}\.?\d{3}\.?\d{3}\/\d{4}-\d{2}/g) || []).map(c => c.replace(/\D/g, ''));
        const rawLabeled = [...src.matchAll(/CNPJ(?:\s*\/\s*CPF)?[:\s]*(\d{14})\b/gi)].map(m => m[1]);
        return [...formatted, ...rawLabeled].filter(c => c.length === 14 && !isClinicCnpj(c));
      };
      const prestCnpjs = extractCnpjs(prestadorText);
      const allCnpjs = extractCnpjs(fullText);

      if (prestCnpjs.length > 0) supplierCnpj = prestCnpjs[0];
      else if (allCnpjs.length > 0) supplierCnpj = allCnpjs[0];
    }

    const phoneLineInfo = findNextLineAfterLabel(/\bTELEFONE\b/i, prestadorLineLimit, prestadorStartIndex);
    const phoneFromHeaderRow = phoneLineInfo?.nextLine?.match(/(?:\(\d{2}\)\s*\d{4,5}-?\d{4}|\b\d{10,11}\b)$/)?.[0] || '';
    const supplierPhoneMatch =
      prestadorText.match(/\(\d{2}\)\s*\d{4,5}-?\d{4,5}/) ||
      prestadorText.match(/\b(\d{2}\s+\d{4,5}-\d{4,5})\b/) ||
      prestadorText.match(/TELEFONE[:\s]*(\d{10,11}|\d{2}\s*\d{4,5}-?\d{4})/i);
    let supplierPhone = (supplierPhoneMatch ? (supplierPhoneMatch[1] || supplierPhoneMatch[0]).trim() : '') || phoneFromHeaderRow;
    const phoneDigits = supplierPhone.replace(/\D/g, '');
    if (phoneDigits.length === 10) {
      supplierPhone = `(${phoneDigits.slice(0, 2)}) ${phoneDigits.slice(2, 6)}-${phoneDigits.slice(6)}`;
    } else if (phoneDigits.length === 11) {
      supplierPhone = `(${phoneDigits.slice(0, 2)}) ${phoneDigits.slice(2, 7)}-${phoneDigits.slice(7)}`;
    }
    const supplierEmailMatch = prestadorText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const supplierEmail = (supplierEmailMatch && !supplierEmailMatch[0].toLowerCase().includes('dialize'))
      ? supplierEmailMatch[0].trim().toLowerCase()
      : '';

    // Endereço e Município do Fornecedor dentro do bloco Prestador (prioriza grade linha-a-linha sobre texto plano)
    let supplierAddress = '';
    let supplierCity = '';
    const addrInfo = findNextLineAfterLabel(/^ENDERE[ÇC]O\b/i, prestadorLineLimit, prestadorStartIndex);
    if (addrInfo?.nextLine) {
      supplierAddress = addrInfo.nextLine
        .replace(/\s+[A-Z0-9._%+-]+[@&][A-Z0-9.-]+\.[A-Z]{2,}.*$/i, '')
        .replace(/E-?MAIL.*$/i, '')
        .replace(/[\s.—\-_|]+$/, '')
        .trim();
    } else {
      const prestLines = lines.slice(prestadorStartIndex, prestadorLineLimit);
      const inlineAddrLine = prestLines.find(l => /ENDERE[ÇC]O[:\s]+/i.test(l));
      if (inlineAddrLine) {
        supplierAddress = inlineAddrLine
          .replace(/^.*ENDERE[ÇC]O[:\s]+/i, '')
          .replace(/\s+[A-Z0-9._%+-]+[@&][A-Z0-9.-]+\.[A-Z]{2,}.*$/i, '')
          .trim();
      } else {
        const streetLine = lines.slice(0, prestadorLineLimit).find(l => /^(?:RUA|AV\.?|AVENIDA|ROD\.?|RODOVIA|ALAMEDA|PRA[ÇC]A|TRAVESSA)\s+/i.test(l));
        if (streetLine) {
          supplierAddress = streetLine
            .replace(/\s*CNPJ[:\s]*[\d./-]+.*$/i, '')
            .replace(/\s*[-–]\s*\/?\s*(?:BELO HORIZONTE|BETIM|CONTAGEM|[A-ZÀ-ÿ\s]{3,28})\s*[-/]\s*(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)?\s*$/i, '')
            .replace(/\s*-\s*\/\s*/g, ' - ')
            .replace(/[\s-]+$/, '')
            .trim();
        }
      }
    }
    let cityMatch =
      prestadorText.match(/([A-ZÀ-Ý][a-zà-ÿ]+(?:\s+(?:de|da|do|dos|das|[A-ZÀ-Ý][a-zà-ÿ]+)){0,3})\s*[-/]\s*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/) ||
      prestadorText.match(/[-–]\s*([A-ZÀ-Ý]{3,}(?:\s+[A-ZÀ-Ý]{2,}){0,3})\s*[-/\r\n]+\s*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/);
    if (!cityMatch) {
      const munLineInfo = findNextLineAfterLabel(/MUNIC[ÍI]PIO\s*\/\s*SIGLA\s*UF/i, prestadorLineLimit, prestadorStartIndex);
      if (munLineInfo?.nextLine) {
        cityMatch = munLineInfo.nextLine.match(/([A-ZÀ-Ýa-zà-ÿ\s]{2,32})\s*\/\s*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/i);
      }
    }
    if (cityMatch) {
      const rawCity = cityMatch[1].trim();
      if (rawCity && rawCity.length <= 32) {
        const formattedCity = rawCity === rawCity.toUpperCase()
          ? rawCity.toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase())
          : rawCity;
        supplierCity = `${formattedCity} / ${cityMatch[2].toUpperCase()}`;
      }
    }

    // 6. Nome do Fornecedor / Razão Social
    let supplierName = '';
    const nameRowInfo = findNextLineAfterLabel(/NOME\s*(?:\/\s*(?:NOME\s+EMPRESARIAL|RAZ[ÃA]O\s+SOCIAL)|EMPRESARIAL)/i, prestadorLineLimit, prestadorStartIndex);
    if (nameRowInfo?.nextLine) {
      const candidate = nameRowInfo.nextLine
        .replace(/\s+\d{7}\s*\/\s*\d{2}\.?\d{3}-?\d{3}.*$/, '')
        .replace(/\s+[A-ZÀ-Ý][a-zà-ÿ]+(?:\s+(?:de|da|do|dos|das|[A-ZÀ-Ý][a-zà-ÿ]+)){0,3}\s*\/\s*(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b.*$/, '')
        .replace(/\s+-\s*$/, '')
        .trim();
      if (candidate && candidate.length > 2 && !/TOMADOR|ENDERE[ÇC]O|CNPJ|MUNIC[ÍI]PIO|DIALIZE/i.test(candidate)) {
        supplierName = candidate;
      }
    }

    if (!supplierName) {
      const emitMatch =
        prestadorText.match(/NOME\s*\/\s*NOME\s+EMPRESARIAL[\s:\r\n]+([^\n\r]+)/i) ||
        fullText.match(/PRESTADOR\s+DE\s+SERVI[ÇC]OS?[:\s]+([^\n\r]+)/i) ||
        fullText.match(/RECEBEMOS\s+DE\s+([^.,\n]+)/i) ||
        prestadorText.match(/RAZ[ÃA]O\s+SOCIAL[:\s]*([^\n\r]+)/i) ||
        fullText.match(/NOME\s*\/\s*RAZ[ÃA]O\s+SOCIAL[:\s]*([^\n\r]+)/i);

      if (emitMatch && emitMatch[1] && !/FORNECEDOR\s+CNPJ|CNPJ\s*\/\s*CPF|DIALIZE/i.test(emitMatch[1])) {
        supplierName = emitMatch[1]
          .replace(/MUNIC[ÍI]PIO.*$/i, '')
          .replace(/C[ÓO]DIGO\s+IBGE.*$/i, '')
          .trim()
          .replace(/\s{2,}/g, ' ');
      } else {
        for (const line of lines.slice(0, Math.min(25, prestadorLineLimit))) {
          const uLine = line.toUpperCase();
          if (
            (uLine.includes('LTDA') || uLine.includes('S.A') || uLine.includes('S/A') || uLine.includes('INSTITUTO') ||
             uLine.includes('ASSOCIACAO') || uLine.includes('ASSOCIAÇÃO') || uLine.includes('FUNDACAO') ||
             uLine.includes('CONSULTORIA') || uLine.includes('COMERCIO') || uLine.includes('DISTRIBUIDORA') ||
             uLine.includes('INDUSTRIA') || uLine.includes('SERVICOS') || uLine.includes('ENGENHARIA') || uLine.includes('MEDICA')) &&
            !uLine.includes('DIALIZE') &&
            !uLine.includes('CONTA AZUL INSTITUICAO') &&
            !uLine.includes('INSTITUICAO DE ASSISTENCIA')
          ) {
            supplierName = line.trim();
            break;
          }
        }
      }
    }

    // 7. Impostos, Retenções, Valor Bruto e Valor Líquido (suporta OCR onde "R$" pode ser lido como "R$", "RS" ou "R5")
    let totalValue = 0;
    const moneyNumRx = '([0-9]{1,3}(?:\\.[0-9]{3})*,[0-9]{2})';
    const currPrefix = '(?:R[\\$S5]\\s*)?';

    const extractLabeledMoney = (labelRx) => {
      const rx = new RegExp(`(?:${labelRx.source})[\\s:\\r\\n]*${currPrefix}${moneyNumRx}`, 'i');
      const m = fullText.match(rx);
      if (m?.[1]) {
        const v = parseCurrencyValue(m[1]);
        if (v > 0) return v;
      }
      const info = findNextLineAfterLabel(labelRx);
      if (info) {
        const combined = `${info.line} ${info.nextLine}`;
        const matches = combined.match(/[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}/g) || [];
        const pos = matches.map(parseCurrencyValue).find(v => v > 0);
        if (pos > 0) return pos;
      }
      return 0;
    };

    const grossValue =
      extractLabeledMoney(/VALOR\s+DA\s+OPERA[ÇC][ÃA]O\s*\/\s*SERVI[ÇC]O/) ||
      extractLabeledMoney(/VALOR\s+TOTAL\s+DA\s+NFS-?E/) ||
      extractLabeledMoney(/VALOR\s+DOS\s+SERVI[ÇC]OS/) ||
      0;

    const netValueDirect =
      extractLabeledMoney(/VALOR\s+L[ÍI]QUIDO\s+DA\s+NFS-?E(?:\s*\+\s*IBS\/CBS)?/) ||
      extractLabeledMoney(/VALOR\s+L[ÍI]QUIDO\b/) ||
      0;

    const issqnValue = extractLabeledMoney(/ISSQN\s+APURADO/);
    const issqnRateMatch = fullText.match(/AL[ÍI]QUOTA\s+APLICADA[\s:\r\n]*([0-9]{1,2},[0-9]{2})\s*%/i);
    const issqnRate = issqnRateMatch ? parseCurrencyValue(issqnRateMatch[1]) : 0;
    const issqnRetained = /RETEN[ÇC][ÃA]O\s+DO\s+ISSQN[\s:\r\n]+(?!N[ÃA]O\s+RETIDO)RETID[OA]/i.test(fullText);

    const irrfValue = extractLabeledMoney(/\bIRRF\b/);
    const inssValue = extractLabeledMoney(/CONTRIBUI[ÇC][ÃA]O\s+PREVIDENCI[ÁA]RIA\s*-\s*RETIDA|\bINSS\s+RETIDO\b/);
    const csrfValue = extractLabeledMoney(/CONTRIBUI[ÇC][ÕO]ES\s+SOCIAIS\s*-\s*RETIDAS|PIS\/COFINS\/CSLL\s+RETID[OA]S/);
    const ibsValue = extractLabeledMoney(/VALOR\s+TOTAL\s+APURADO\s*-\s*IBS/);
    const cbsValue = extractLabeledMoney(/VALOR\s+TOTAL\s+APURADO\s*-\s*CBS/);
    const ibsCbsTotal = extractLabeledMoney(/TOTAL\s+DO\s+IBS\/CBS/) || Math.round((ibsValue + cbsValue) * 100) / 100;

    let totalRetentions = extractLabeledMoney(/TOTAL\s+DAS\s+RETEN[ÇC][ÕO]ES(?:\s*\([^\)]+\))?/);
    const sumDetailedRetentions = Math.round((irrfValue + inssValue + csrfValue + (issqnRetained ? issqnValue : 0)) * 100) / 100;
    if (totalRetentions <= 0 && sumDetailedRetentions > 0) {
      totalRetentions = sumDetailedRetentions;
    }

    const totalCandidates = [
      netValueDirect > 0 ? String(netValueDirect).replace('.', ',') : null,
      fullText.match(new RegExp(`VALOR\\s+L[ÍI]QUIDO\\s+DA\\s+NFS-?E(?:\\s*\\+\\s*IBS\\/CBS)?[\\s:\\r\\n]*${currPrefix}${moneyNumRx}`, 'i'))?.[1],
      fullText.match(new RegExp(`VALOR\\s+TOTAL\\s+NFCOM[\\s:\\r\\n]*${currPrefix}${moneyNumRx}`, 'i'))?.[1],
      fullText.match(new RegExp(`VALOR\\s+DA\\s+OPERA[ÇC][ÃA]O\\s*\\/\\s*SERVI[ÇC]O[\\s:\\r\\n]*${currPrefix}${moneyNumRx}`, 'i'))?.[1],
      fullText.match(new RegExp(`VALOR\\s+TOTAL\\s+DA\\s+(?:NOTA|NFS-?E)[\\s:\\r\\n]*${currPrefix}${moneyNumRx}`, 'i'))?.[1],
      fullText.match(new RegExp(`VALOR\\s+(?:DO\\s+DOC(?:UMENTO)?|A\\s+PAGAR|DA\\s+FATURA|DOS\\s+SERVI[ÇC]OS|TOTAL)[:\\s]*${currPrefix}${moneyNumRx}`, 'i'))?.[1],
      fullText.match(new RegExp(`VALOR\\s+(?:L[ÍI]QUIDO|COBRADO)[:\\s]*${currPrefix}${moneyNumRx}`, 'i'))?.[1],
      fullText.match(new RegExp(`TOTAL[:\\s]*${currPrefix}${moneyNumRx}`, 'i'))?.[1]
    ];

    for (const cand of totalCandidates) {
      const parsedVal = typeof cand === 'string' && !cand.includes('.') && cand.includes(',')
        ? parseCurrencyValue(cand)
        : parseCurrencyValue(cand);
      if (parsedVal > 0) {
        totalValue = parsedVal;
        break;
      }
    }

    if (netValueDirect > 0) {
      totalValue = netValueDirect;
    } else if (grossValue > 0 && totalRetentions > 0 && (totalValue <= 0 || Math.abs(totalValue - grossValue) < 0.05)) {
      totalValue = Math.round((grossValue - totalRetentions) * 100) / 100;
    }

    const taxesPayload = {
      issqnValue,
      issqnRate,
      issqnRetained,
      irrfValue,
      inssValue,
      csrfValue,
      ibsValue,
      cbsValue,
      ibsCbsTotal
    };
    const hasAnyTaxes = grossValue > 0 || totalRetentions > 0 || irrfValue > 0 || csrfValue > 0 || inssValue > 0 || issqnValue > 0 || ibsCbsTotal > 0;

    // Layout em grade DANFSe v2.0 / DANFCom onde os valores ficam na linha abaixo do cabeçalho de totais
    if (totalValue <= 0) {
      for (const labelRx of [
        /VALOR\s+TOTAL\s+NFCOM/i,
        /VALOR\s+TOTAL\s+DA\s+NFS-?E/i,
        /VALOR\s+DA\s+OPERA[ÇC][ÃA]O/i,
        /VALOR\s+L[ÍI]QUIDO\s+DA\s+NFS-?E/i,
        /BASE\s+DE\s+C[ÁA]LCULO\s+AP[ÓO]S/i
      ]) {
        const info = findNextLineAfterLabel(labelRx);
        if (info) {
          const combined = `${info.line} ${info.nextLine} ${info.secondNextLine}`;
          const moneyMatches = combined.match(/[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}/g) || [];
          const positiveVal = moneyMatches.map(parseCurrencyValue).find(v => v > 0);
          if (positiveVal > 0) {
            totalValue = positiveVal;
            break;
          }
        }
      }
    }

    if (totalValue <= 0) {
      const allMoney = fullText.match(/R[\$S5]\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/gi) || [];
      const positives = allMoney.map(parseCurrencyValue).filter(v => v > 0);
      if (positives.length > 0) {
        totalValue = Math.max(...positives);
      }
    }

    // 8. Discriminação / Descrição dos Serviços
    let serviceDescription = '';
    let isFallbackDescription = false;

    // Primeiro verifica tabelas de Fatura / NFCom com cabeçalho "DESCRIÇÃO DOS SERVIÇOS VLR UNIT. / VLR TOTAL"
    const serviceTableHeaderIdx = lines.findIndex(l =>
      /DESCRI[ÇC][ÃA]O\s+DOS\s+SERVI[ÇC]OS/i.test(l) && /VLR\s*(?:UNIT|TOTAL)|BASE\s+ICMS|QTDE/i.test(l)
    );
    if (serviceTableHeaderIdx >= 0 && lines[serviceTableHeaderIdx + 1]) {
      const cleanItemRow = lines[serviceTableHeaderIdx + 1]
        .replace(/^\s*\d{1,3}\s+/, '')
        .replace(/\s+R[\$S5]\s*[0-9.,]+.*$/i, '')
        .trim();
      if (cleanItemRow && cleanItemRow.length > 3) {
        serviceDescription = cleanItemRow.slice(0, 500);
      }
    }

    if (!serviceDescription) {
      const discMatch =
        fullText.match(/DESCRI[ÇC][ÃA]O\s+DO\s+SERVI[ÇC]O[\s:\r\n]+([\s\S]+?)(?=TRIBUTA[ÇC][ÃA]O|ISSQN|VALOR\s+TOTAL|RETEN[ÇC][ÕO]ES|INFORMA[ÇC][ÕO]ES|$)/i) ||
        fullText.match(/DISCRIMINA[ÇC][ÃA]O\s+DOS\s+SERVI[ÇC]OS[:\s]*([\s\S]+?)(?=VALOR|RETEN[ÇC][ÕO]ES|C[ÓO]DIGO|IMPOSTOS|BASE\s+DE\s+C[ÁA]LCULO|INFORMA[ÇC][ÕO]ES|DADOS\s+ADICIONAIS|$)/i) ||
        fullText.match(/DESCRI[ÇC][ÃA]O\s+DOS\s+SERVI[ÇC]OS[:\s]*([\s\S]+?)(?=VALOR|RETEN[ÇC][ÕO]ES|C[ÓO]DIGO|IMPOSTOS|$)/i);

      if (discMatch && discMatch[1] && !/^\s*\/\s*PRODUTOS/i.test(discMatch[1])) {
        serviceDescription = discMatch[1].trim().replace(/\s+/g, ' ').slice(0, 500);
      } else if (isNfcom) {
        // Extrai linha do item na grade DANFCom: "# Descrição Cclass UN QTD V. UNIT ..."
        const nfcomItemMatch = fullText.match(/(?:^|\n)\s*\d{1,3}\s+([^\r\n]+?)\s+\d{5,8}\s+[A-Z]{1,4}\s+\d+(?:,\d+)?\s+[0-9.,]+/m);
        if (nfcomItemMatch && nfcomItemMatch[1]) {
          serviceDescription = nfcomItemMatch[1].trim().replace(/\s+/g, ' ').slice(0, 500);
        }
      }
    }

    // 9. Observações / Informações Complementares / Dados Adicionais da Nota Fiscal / Fatura
    let notes = '';
    const notesMatch =
      fullText.match(/INFORMA[ÇC][ÕO]ES\s+COMPLEMENTARES[\s:\r\n]+([\s\S]+?)(?=NOTA\s+FISCAL\s+DE\s+SERVI[ÇC]OS\s+ELETR[ÔO]NICA\s+GERADA|[ÁA]REA\s+DO\s+CONTRIBUINTE|RESERVADO\s+AO\s+FISCO|IMPRESSO\s+EM|HTTPS?:\/\/|$)/i) ||
      fullText.match(/DADOS\s+ADICIONAIS[\s:\r\n]+([\s\S]+?)(?=RESERVADO\s+AO\s+FISCO|$)/i) ||
      fullText.match(/OBSERVA[ÇC][ÕO]ES[\s:\r\n]+([\s\S]+?)(?=VALOR\s+TOTAL|ASSINATURA|$)/i);

    if (notesMatch && notesMatch[1]) {
      const cleanedNotes = notesMatch[1]
        .replace(/INFORMA[ÇC][ÕO]ES\s+COMPLEMENTARES/gi, '')
        .replace(/DATA\s+CIENTIFICA[ÇC][ÃA]O[\s\S]*$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleanedNotes && cleanedNotes !== '-') {
        notes = cleanedNotes.slice(0, 1000);
      }
    }

    // Para Faturas de Serviços / NFCom Telecom sem bloco "Informações Complementares", consolida metadados fiscais e notas legais do rodapé
    if (!notes && (isNfcom || /FATURA\s+DE\s+SERVI[ÇC]OS/i.test(fullText))) {
      const noteParts = [];
      const refNum = fullText.match(/NR\s+DE\s+REFER[ÊE]NCIA[:\s]*([0-9A-Z\-]+)/i)?.[1] || fullText.match(/FATURA[:\r\n\s]+([0-9]{4,12})\b/i)?.[1];
      if (refNum && refNum !== number) noteParts.push(`Fatura / Ref: ${refNum}`);
      const apur = fullText.match(/PER[ÍI]ODO\s+APURA[ÇC][ÃA]O[:\s]*(\d{2}\/\d{2}\/\d{4}\s*[-–]\s*\d{2}\/\d{2}\/\d{4})/i)?.[1];
      if (apur) noteParts.push(`Período Apuração: ${apur}`);
      const cfop = fullText.match(/CFOP[:\s]*(\d{4})/i)?.[1];
      if (cfop) noteParts.push(`CFOP: ${cfop}`);
      const ie = fullText.match(/\bIE[:\s]*([0-9.-]{6,18})/i)?.[1];
      if (ie) noteParts.push(`IE: ${ie}`);
      const aliquotaNote = fullText.match(/"(Al[íi]quota\s+vigente[^"]+)"/i)?.[1];
      if (aliquotaNote) noteParts.push(aliquotaNote.trim());
      if (noteParts.length > 0) {
        notes = noteParts.join(' • ').slice(0, 1000);
      }
    }

    // 10. Linha Digitável Embutida e Faturas / Parcelas
    let embeddedDigitableLine = '';
    const boletoMatch =
      fullText.match(/(\d{5}[.\s]?\d{5}\s+\d{5}[.\s]?\d{6}\s+\d{5}[.\s]?\d{6}\s+\d\s+\d{14})/) ||
      fullText.match(/\b(7759\d{43})\b/) ||
      fullText.match(/\b(\d{47,48})\b/);
    if (boletoMatch) {
      embeddedDigitableLine = boletoMatch[1].replace(/\D/g, '');
    }

    let installments = [];
    const faturaSectionMatch = fullText.match(/(?:FATURA|DUPLICATA|PARCELAS|DADOS\s+DA\s+FATURA|CONDI[ÇC][ÕO]ES\s+DE\s+PAGAMENTO)[\s\S]{1,600}?(?=(?:C[ÁA]LCULO\s+DO\s+IMPOSTO|DADOS\s+DO\s+PRODUTO|TRANSPORTADOR|DADOS\s+ADICIONAIS|DISCRIMINA[ÇC][ÃA]O|VALOR\s+TOTAL|$))/i);
    if (faturaSectionMatch) {
      const dupRegex = /(?:(\d{1,3}|\d{1,2}\/\d{1,2})\s+)?(\d{2}\/\d{2}\/\d{4})\s+(?:R[\$S5]\s*)?([0-9.,]{3,15})/gi;
      let dupMatch;
      const seenInstallments = new Set();
      while ((dupMatch = dupRegex.exec(faturaSectionMatch[0])) !== null) {
        const dVenc = brDateToIso(dupMatch[2]);
        const year = dVenc ? parseInt(dVenc.slice(0, 4), 10) : 0;
        if (year >= 2020 && year <= 2035) {
          const vVal = parseCurrencyValue(dupMatch[3]);
          const key = `${dVenc}_${vVal.toFixed(2)}`;
          if (vVal > 0 && !seenInstallments.has(key)) {
            seenInstallments.add(key);
            installments.push({
              installmentNumber: dupMatch[1] || String(installments.length + 1),
              dueDate: dVenc,
              amount: vVal,
              digitableLine: embeddedDigitableLine || ''
            });
          }
        }
      }
    }

    if (installments.length === 0) {
      const singleVencMatch =
        fullText.match(/VENCIMENTO\s*(?:EM|DE|:)?\s*([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i) ||
        fullText.match(/DATA\s+(?:DE\s+)?VENCIMENTO[:\s]*([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4})/i);
      if (singleVencMatch) {
        const dVenc = brDateToIso(singleVencMatch[1]);
        const year = dVenc ? parseInt(dVenc.slice(0, 4), 10) : 0;
        if (year >= 2020 && year <= 2035) {
          installments.push({
            installmentNumber: '1/1',
            dueDate: dVenc,
            amount: totalValue,
            digitableLine: embeddedDigitableLine || ''
          });
        }
      }
    }

    if (installments.length > 1) {
      installments = installments.map((inst, idx) => ({
        ...inst,
        installmentNumber: inst.installmentNumber && inst.installmentNumber.includes('/')
          ? inst.installmentNumber
          : `${idx + 1}/${installments.length}`
      }));
    }

    const sumInstallments = installments.reduce((acc, inst) => acc + (parseFloat(inst.amount) || 0), 0);
    if (totalValue <= 0 && sumInstallments > 0) {
      totalValue = sumInstallments;
    }

    // 11. Itens de Produtos (para NF-e de mercadorias)
    const items = [];
    if (!isServiceNfse) {
      const itemRegex = /(?:^|\n)\s*([A-Z0-9\-_]{2,15})\s+([A-Z0-9\s/.,\-()]+?)\s+(?:[0-9]{8}\s+)?[0-9]{3,4}\s+[A-Z0-9]{2,4}\s+([0-9.,]+)\s+([0-9.,]+)\s+([0-9.,]+)/gi;
      let itemMatch;
      while ((itemMatch = itemRegex.exec(fullText)) !== null) {
        const code = itemMatch[1].trim();
        const desc = itemMatch[2].trim().replace(/\s{2,}/g, ' ');
        const qty = parseCurrencyValue(itemMatch[3]) || 1;
        const unitVal = parseCurrencyValue(itemMatch[4]);
        const totalItemVal = parseCurrencyValue(itemMatch[5]) || (qty * unitVal);

        if (desc.length > 2 && !desc.toUpperCase().includes('VALOR') && !desc.toUpperCase().includes('BASE')) {
          items.push({
            xmlCode: code,
            xmlName: desc,
            quantity: qty,
            price: unitVal,
            total: totalItemVal,
            batch: '',
            expiryDate: ''
          });
        }
      }

      if (items.length === 0 && keyInfo?.keyType !== 'NFE_44') {
        isServiceNfse = true;
      }
    }

    if (!number) {
      number = String(Math.floor(100000 + Math.random() * 900000));
      isFallbackNumber = true;
    }

    if (isServiceNfse && !serviceDescription) {
      isFallbackDescription = true;
      serviceDescription = `Prestação de serviços conforme documento Nº ${number}`;
    }

    let draftResult = {
      number,
      isFallbackNumber,
      series: series || '',
      dpsNumber: dpsNumber || '',
      competence: competence || '',
      accessKey: accessKey || '',
      issueDate,
      grossValue: grossValue > 0 ? grossValue : (totalValue > 0 ? totalValue : 0),
      totalRetentions: totalRetentions > 0 ? totalRetentions : 0,
      netValue: totalValue > 0 ? totalValue : (sumInstallments > 0 ? sumInstallments : 0),
      totalValue: totalValue > 0 ? totalValue : (sumInstallments > 0 ? sumInstallments : 0),
      taxes: hasAnyTaxes ? taxesPayload : null,
      supplierName: supplierName || '',
      supplierCnpj: supplierCnpj || '',
      supplierPhone: supplierPhone || '',
      supplierEmail: supplierEmail || '',
      supplierAddress: supplierAddress || '',
      supplierCity: supplierCity || '',
      items: isServiceNfse ? [] : items,
      installments,
      sourceType: 'PDF',
      invoiceType: isServiceNfse ? 'service' : 'product',
      serviceDescription: serviceDescription || '',
      isFallbackDescription,
      serviceCategory: isNfcom ? 'TI, Telecom & Softwares de Saúde' : 'Serviços Terceirizados',
      notes: notes || '',
      digitableLine: embeddedDigitableLine || '',
      usedOcr: rich.usedOcr,
      rawLines: lines,
      rawText: fullText,
      matchedModelId: '',
      matchedModelName: ''
    };

    // 12. Aplica os Modelos Aprendidos no Sistema (âncoras ensinadas + enriquecimento do fornecedor)
    draftResult = applyLearnedInvoiceModels(draftResult, lines, fullText);

    if (!draftResult.supplierName) {
      draftResult.supplierName = draftResult.invoiceType === 'service'
        ? 'Prestador Identificado via PDF (NFS-e)'
        : 'Fornecedor Identificado via PDF';
    }

    const defaultDueDate = new Date();
    defaultDueDate.setDate(defaultDueDate.getDate() + 30);
    const finalTotal = draftResult.totalValue > 0 ? draftResult.totalValue : 0;

    if (!draftResult.installments || draftResult.installments.length === 0) {
      draftResult.installments = [{
        installmentNumber: '1/1',
        dueDate: defaultDueDate.toISOString().substring(0, 10),
        amount: finalTotal,
        digitableLine: draftResult.digitableLine || ''
      }];
    } else if (draftResult.installments.length === 1 && (!draftResult.installments[0].amount || draftResult.installments[0].amount <= 0) && finalTotal > 0) {
      draftResult.installments[0].amount = finalTotal;
    }

    return draftResult;
  } catch (error) {
    console.error('Erro ao fazer parse do PDF DANFE/NFS-e:', error);
    throw new Error('Não foi possível ler os dados do PDF. Verifique se é um arquivo DANFE ou NFS-e válido.');
  }
}
