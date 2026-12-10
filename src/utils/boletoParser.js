/**
 * Utilitário de Leitura e Validação de Boletos Bancários
 * Suporta extração de texto via PDF.js, decodificação direta de código de barras ITF-25
 * (em imagens embutidas no PDF, páginas vetorizadas sem texto selecionável e imagens PNG/JPG),
 * conversão 44 <-> 47/48 dígitos FEBRABAN, validação Mod-10/Mod-11 e cálculo de vencimento/valor.
 */
import * as pdfjsLib from 'pdfjs-dist';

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
 * Extrai vencimento (YYYY-MM-DD) a partir da linha digitável ou código de barras
 */
export function extractDueDateFromDigitableLine(digitsOrLine) {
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
    return { barcode, bankCode: '', bankName: '', nossoNumero: '' };
  }

  const bankCode = barcode.slice(0, 3);
  const bankName = KNOWN_BANKS[bankCode] || `Banco ${bankCode}`;
  let nossoNumero = '';

  // Padrão Banco Itaú (341): posições 19..21 = carteira (3), 22..29 = Nosso Número (8 dígitos)
  if (bankCode === '341') {
    nossoNumero = barcode.slice(22, 30);
  }

  return { barcode, bankCode, bankName, nossoNumero };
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

function buildParsedBoletoResult({ digitableLine = '', barcode = '', dueDate = null, amount = null, rawText = '' }) {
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

  return {
    digitableLine: finalLine,
    formattedLine: formatDigitableLine(finalLine),
    barcode: finalBarcode || meta.barcode || '',
    dueDate: dueDate || lineDueDate || null,
    amount: (amount && amount > 0) ? amount : (lineAmount || null),
    bankCode: meta.bankCode,
    bankName: meta.bankName,
    nossoNumero: meta.nossoNumero,
    rawText
  };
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
    let pdfDoc = null;

    // 1. Extração via PDF.js com timeout de 5 segundos
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout no PDF.js')), 5000)
      );

      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      pdfDoc = await Promise.race([loadingTask.promise, timeoutPromise]);

      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const textContent = await page.getTextContent();
        const pageItems = textContent.items || [];

        for (const item of pageItems) {
          if (item.str) {
            textItems.push(item.str.trim());
          }
        }

        const pageText = pageItems.map(item => item.str).join(' ');
        fullText += '\n' + pageText;
      }
    } catch (pdfErr) {
      console.warn('PDF.js falhou ou deu timeout, usando fallback de texto puro para boleto:', pdfErr);
      const decoder = new TextDecoder('utf-8', { fatal: false });
      fullText = decoder.decode(arrayBuffer);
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

    // 2. Fallback Visual (ITF-25 em imagem embutida ou renderização da página):
    // Essencial para boletos com fontes convertidas em curvas/vetores (ex: Banco Itaú S.A.) ou PDFs digitalizados
    let decodedBarcode = '';
    if (!digitableLine && pdfDoc) {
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

    // 3. Busca por Data de Vencimento (prioriza rótulo explícito ou fator de vencimento FEBRABAN)
    let dueDate = '';
    const explicitDueMatch =
      fullText.match(/(?:vencimento|data\s+de\s+vencimento|venc)[:\s]*([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i) ||
      fullText.match(/vencimento\s+em\s+([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i) ||
      fullText.match(/(?:vencimento|data\s+de\s+vencimento|venc)[\s\S]{1,40}?([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i);

    if (explicitDueMatch) {
      const rawDate = explicitDueMatch[1].replace(/[\.-]/g, '/');
      const parts = rawDate.split('/');
      if (parts.length === 3 && parts[2].length === 4) {
        dueDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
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
      const valMatch = fullText.match(/(?:valor\s+do\s+doc(?:umento)?|valor\s+a\s+pagar|valor\s+cobrado|valor|total\s+a\s+pagar)[:\s]*R?\$?\s*([0-9\.,]+)/i);
      if (valMatch) {
        const rawVal = valMatch[1].replace(/\./g, '').replace(',', '.');
        amount = parseFloat(rawVal) || 0;
      }
    }

    return buildParsedBoletoResult({
      digitableLine,
      barcode: decodedBarcode,
      dueDate: dueDate || null,
      amount: amount || null,
      rawText: fullText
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
    if (typeof window !== 'undefined') {
      const imageBitmap = await createImageBitmap(imageFile);

      // 1. BarcodeDetector nativo quando disponível
      const nativeHit = await detectBarcodeViaNativeApi(imageBitmap);
      if (nativeHit) {
        const isCode44 = nativeHit.length === 44;
        return buildParsedBoletoResult({
          digitableLine: isCode44 ? '' : nativeHit,
          barcode: isCode44 ? nativeHit : ''
        });
      }

      // 2. Fallback em Canvas com decodificador ITF-25 puro em JavaScript
      if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = imageBitmap.width;
        canvas.height = imageBitmap.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(imageBitmap, 0, 0);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const itfCode = decodeItfFromPixelBuffer(imgData.data, canvas.width, canvas.height, 3);
          if (itfCode) {
            return buildParsedBoletoResult({ barcode: itfCode });
          }
        }
      }
    }
  } catch (err) {
    console.warn('Falha ao ler código de barras na imagem:', err);
  }

  return {
    digitableLine: '',
    formattedLine: '',
    barcode: '',
    dueDate: null,
    amount: null,
    bankCode: '',
    bankName: '',
    nossoNumero: ''
  };
}
