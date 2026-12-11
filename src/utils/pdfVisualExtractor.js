/**
 * pdfVisualExtractor.js
 * Motor híbrido para extração visual e estrutural de documentos PDF e Imagens:
 * 1. Metadados internos do PDF (/Title, /Subject) e camada textual nativa (pdfjs-dist)
 * 2. Decodificação instantânea de QR Codes embutidos (jsQR em XObjects e Canvas) — ex: Portal Nacional NFS-e (50 dígitos) e NF-e SEFAZ (44 dígitos)
 * 3. Decodificação estrutural matemática das Chaves de Acesso de 50 dígitos (NFS-e Nacional) e 44 dígitos (NF-e)
 * 4. OCR Visual em Português (tesseract.js WASM) renderizado em alta definição quando o PDF é vetorizado ("Microsoft Print to PDF") ou digitalizado.
 */

import * as pdfjsLib from 'pdfjs-dist';
import jsQR from 'jsqr';
import { createWorker } from 'tesseract.js';

try {
  if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
} catch (e) {
  console.warn('Configuração de worker PDF.js:', e);
}

// CNPJ das unidades da clínica (para jamais confundir Tomador/Pagador com Fornecedor/Beneficiário)
export const CLINIC_CNPJS_PREFIXES = ['58476786', '05206246', '04768257'];

export function isClinicCnpj(cnpjInput) {
  const digits = String(cnpjInput || '').replace(/\D/g, '');
  if (!digits) return false;
  return CLINIC_CNPJS_PREFIXES.some(pref => digits.startsWith(pref));
}

/**
 * Decodifica matematicamente os campos embutidos na Chave de Acesso:
 * - 50 dígitos (DANFSe / NFS-e Nacional): cMun(7) + amb/tpInsc(2) + CNPJ(14) + nNFSe(13) + AAMM(4) + cNFSe(9) + DV(1)
 * - 44 dígitos (DANFE / NF-e Modelo 55): cUF(2) + AAMM(4) + CNPJ(14) + mod(2) + serie(3) + nNF(9) + tpEmis(1) + cNF(8) + DV(1)
 */
export function decodeAccessKeyStructure(rawKey) {
  const digits = String(rawKey || '').replace(/\D/g, '');

  if (digits.length === 50) {
    const ibgeCode = digits.slice(0, 7);
    const cnpjCandidate = digits.slice(9, 23);
    const rawNum = digits.slice(23, 36);
    const aamm = digits.slice(36, 40);
    const parsedNum = parseInt(rawNum, 10);
    const yy = aamm.slice(0, 2);
    const mm = aamm.slice(2, 4);
    const competence = (parseInt(mm, 10) >= 1 && parseInt(mm, 10) <= 12) ? `${mm}/20${yy}` : '';

    return {
      keyType: 'NFSE_NACIONAL_50',
      accessKey: digits,
      ibgeCode,
      supplierCnpj: (!isClinicCnpj(cnpjCandidate) && /^\d{14}$/.test(cnpjCandidate)) ? cnpjCandidate : '',
      invoiceNumber: (!isNaN(parsedNum) && parsedNum > 0) ? String(parsedNum) : '',
      series: '',
      competence,
      invoiceType: 'service'
    };
  }

  if (digits.length === 44) {
    const aamm = digits.slice(2, 6);
    const cnpjCandidate = digits.slice(6, 20);
    const modelCode = digits.slice(20, 22);
    const rawSeries = digits.slice(22, 25);
    const rawNum = digits.slice(25, 34);
    const parsedNum = parseInt(rawNum, 10);
    const parsedSeries = parseInt(rawSeries, 10);
    const yy = aamm.slice(0, 2);
    const mm = aamm.slice(2, 4);
    const competence = (parseInt(mm, 10) >= 1 && parseInt(mm, 10) <= 12) ? `${mm}/20${yy}` : '';

    return {
      keyType: 'NFE_44',
      accessKey: digits,
      modelCode,
      supplierCnpj: (!isClinicCnpj(cnpjCandidate) && /^\d{14}$/.test(cnpjCandidate)) ? cnpjCandidate : '',
      invoiceNumber: (!isNaN(parsedNum) && parsedNum > 0) ? String(parsedNum) : '',
      series: !isNaN(parsedSeries) ? String(parsedSeries) : '',
      competence,
      invoiceType: modelCode === '55' ? 'product' : 'service'
    };
  }

  return null;
}

/**
 * Converte buffer de imagem do PDF.js (1bpp, RGB 24bpp ou RGBA 32bpp) para RGBA Uint8ClampedArray
 */
function pdfImageToRgba(imgObj) {
  if (!imgObj || !imgObj.data || !imgObj.width || !imgObj.height) return null;
  const { width, height, data, kind } = imgObj;
  const totalPixels = width * height;
  const rgba = new Uint8ClampedArray(totalPixels * 4);

  // 1-bit monochrome
  const rowBytes1Bpp = Math.ceil(width / 8);
  if (kind === 1 || data.length === rowBytes1Bpp * height) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const byte = data[y * rowBytes1Bpp + (x >> 3)];
        const val = ((byte >> (7 - (x & 7))) & 1) ? 255 : 0;
        const dst = (y * width + x) * 4;
        rgba[dst] = val;
        rgba[dst + 1] = val;
        rgba[dst + 2] = val;
        rgba[dst + 3] = 255;
      }
    }
    return rgba;
  }

  // RGBA 32-bit
  if (data.length === totalPixels * 4) {
    rgba.set(data);
    return rgba;
  }

  // RGB 24-bit
  if (data.length === totalPixels * 3) {
    for (let src = 0, dst = 0; src < data.length; src += 3, dst += 4) {
      rgba[dst] = data[src];
      rgba[dst + 1] = data[src + 1];
      rgba[dst + 2] = data[src + 2];
      rgba[dst + 3] = 255;
    }
    return rgba;
  }

  // Grayscale 8-bit
  if (data.length === totalPixels) {
    for (let src = 0, dst = 0; src < data.length; src++, dst += 4) {
      rgba[dst] = data[src];
      rgba[dst + 1] = data[src];
      rgba[dst + 2] = data[src];
      rgba[dst + 3] = 255;
    }
    return rgba;
  }

  return null;
}

function getPdfObjWithTimeout(objs, id, timeoutMs = 800) {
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

/**
 * Inspeciona imagens XObject da página PDF e/ou Canvas renderizado em busca de QR Codes fiscais
 */
export async function extractQrPayloadsFromPdfPage(page, renderedCanvas = null) {
  const payloads = [];

  try {
    const ops = await page.getOperatorList();
    const imageIds = [];
    for (let i = 0; i < ops.fnArray.length; i++) {
      if (ops.fnArray[i] === pdfjsLib.OPS.paintImageXObject && ops.argsArray[i]?.[0]) {
        imageIds.push(ops.argsArray[i][0]);
      }
    }

    for (const imgId of [...new Set(imageIds)]) {
      const imgObj = await getPdfObjWithTimeout(page.objs, imgId);
      if (imgObj && imgObj.width >= 45 && imgObj.width <= 900 && imgObj.height >= 45 && imgObj.height <= 900) {
        const rgba = pdfImageToRgba(imgObj);
        if (rgba) {
          const hit = jsQR(rgba, imgObj.width, imgObj.height);
          if (hit?.data) {
            payloads.push(hit.data);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Leitura direta de QR XObject ignorada:', err);
  }

  if (payloads.length === 0 && renderedCanvas && typeof renderedCanvas.getContext === 'function') {
    try {
      const ctx = renderedCanvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        const imgData = ctx.getImageData(0, 0, renderedCanvas.width, renderedCanvas.height);
        const hit = jsQR(imgData.data, renderedCanvas.width, renderedCanvas.height);
        if (hit?.data) payloads.push(hit.data);
      }
    } catch (_) {
      // ignora erro de leitura de canvas
    }
  }

  return [...new Set(payloads)];
}

/**
 * Renderiza uma página do PDF em um elemento Canvas (apenas no navegador ou ambiente com DOM)
 */
export async function renderPdfPageToCanvas(page, scale = 2.15) {
  if (typeof document === 'undefined') return null;
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas;
}

/**
 * Gera uma miniatura / preview DataURL (PNG) da primeira página de um PDF para o painel de Aprendizado de Modelos
 */
export async function renderPdfPreviewDataUrl(arrayBuffer, scale = 1.45) {
  if (typeof document === 'undefined') return '';
  let pdf = null;
  try {
    const copy = arrayBuffer.slice ? arrayBuffer.slice(0) : arrayBuffer;
    pdf = await pdfjsLib.getDocument({ data: copy }).promise;
    const page = await pdf.getPage(1);
    const canvas = await renderPdfPageToCanvas(page, scale);
    return canvas ? canvas.toDataURL('image/png') : '';
  } catch (err) {
    console.warn('Falha ao renderizar preview do PDF:', err);
    return '';
  } finally {
    try {
      if (pdf && typeof pdf.destroy === 'function') await pdf.destroy();
    } catch (_) {
      // ignore
    }
  }
}

// Worker singleton reutilizável do Tesseract.js (evita recarregar WASM/idioma a cada nota ou boleto)
let sharedOcrWorkerPromise = null;

async function getSharedPortugueseOcrWorker() {
  if (!sharedOcrWorkerPromise) {
    sharedOcrWorkerPromise = (async () => {
      try {
        const worker = await createWorker('por');
        return worker;
      } catch (err) {
        sharedOcrWorkerPromise = null;
        throw err;
      }
    })();
  }
  return sharedOcrWorkerPromise;
}

/**
 * Executa OCR em Português sobre um Canvas, Blob, File, Buffer ou DataURL com timeout de segurança
 */
export async function recognizeVisualTextOcr(imageSource, timeoutMs = 22000) {
  if (!imageSource) return { text: '', lines: [] };

  try {
    const worker = await getSharedPortugueseOcrWorker();
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Tempo limite do OCR visual excedido')), timeoutMs)
    );

    const result = await Promise.race([
      worker.recognize(imageSource),
      timeoutPromise
    ]);

    const rawText = result?.data?.text || '';
    const lines = rawText
      .split(/\r?\n/)
      .map(l => l.replace(/\s+/g, ' ').trim())
      .filter(Boolean);

    return { text: rawText, lines };
  } catch (err) {
    console.warn('Aviso no OCR visual:', err);
    return { text: '', lines: [] };
  }
}

/**
 * Extrai todo o conteúdo disponível de um PDF (texto selecionável + metadados + QR Codes + fallback OCR visual quando vetorizado)
 */
export async function extractRichPdfContent(arrayBuffer, options = {}) {
  const { enableVisualOcr = true, maxOcrPages = 2, ocrScale = 2.15 } = options;
  const safeCopy = arrayBuffer.slice ? arrayBuffer.slice(0) : arrayBuffer;

  let fullText = '';
  const lines = [];
  const qrPayloads = [];
  let metadataTitle = '';
  let usedOcr = false;
  let pdf = null;

  try {
    const loadingTask = pdfjsLib.getDocument({ data: safeCopy });
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout ao abrir PDF')), 6000)
    );
    pdf = await Promise.race([loadingTask.promise, timeoutPromise]);

    try {
      const meta = await pdf.getMetadata();
      metadataTitle = meta?.info?.Title || '';
    } catch (_) {
      // sem metadados
    }

    let selectableCharCount = 0;

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageItems = (textContent.items || [])
        .map(it => ({
          str: (it.str || '').trim(),
          x: Math.round(it.transform?.[4] || 0),
          y: Math.round(it.transform?.[5] || 0)
        }))
        .filter(it => it.str.length > 0);

      // Ordena de cima para baixo (Y decrescente) e esquerda para direita (X crescente)
      pageItems.sort((a, b) => {
        if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
        return a.x - b.x;
      });

      let lastY = null;
      let curLine = [];
      for (const it of pageItems) {
        selectableCharCount += it.str.length;
        if (lastY === null || Math.abs(it.y - lastY) <= 4) {
          curLine.push(it.str);
        } else {
          if (curLine.length > 0) lines.push(curLine.join(' '));
          curLine = [it.str];
        }
        lastY = it.y;
      }
      if (curLine.length > 0) lines.push(curLine.join(' '));

      if (pageItems.length > 0) {
        fullText += '\n' + pageItems.map(i => i.str).join(' ');
      }

      // Sempre verifica QR Codes na primeira página (mesmo em PDFs vetorizados "Microsoft Print to PDF")
      if (pageNum === 1) {
        const qrs = await extractQrPayloadsFromPdfPage(page, null);
        qrPayloads.push(...qrs);
      }
    }

    // Se o PDF não tem texto selecionável (ex: "Microsoft: Print To PDF", curvas ou digitalização), aciona OCR Visual!
    if (selectableCharCount < 25 && enableVisualOcr && typeof document !== 'undefined') {
      const pagesToOcr = Math.min(pdf.numPages, maxOcrPages);
      for (let pageNum = 1; pageNum <= pagesToOcr; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const canvas = await renderPdfPageToCanvas(page, ocrScale);
        if (canvas) {
          if (pageNum === 1 && qrPayloads.length === 0) {
            const canvasQrs = await extractQrPayloadsFromPdfPage(page, canvas);
            qrPayloads.push(...canvasQrs);
          }
          const ocrRes = await recognizeVisualTextOcr(canvas);
          if (ocrRes.text) {
            usedOcr = true;
            fullText += '\n' + ocrRes.text;
            lines.push(...ocrRes.lines);
          }
        }
      }
    }
  } finally {
    // Não destrói imediatamente se caller precisar abrir outro documento, fecha de modo seguro
    try {
      if (pdf && typeof pdf.destroy === 'function') {
        await pdf.destroy();
      }
    } catch (_) {
      // ignore
    }
  }

  // Procura chaves de 50 ou 44 dígitos nos QR Codes ou no /Title do PDF
  let embeddedAccessKey = '';
  for (const qr of qrPayloads) {
    const key50 = String(qr).match(/(\d{50})/);
    const key44 = String(qr).match(/(\d{44})/);
    if (key50) {
      embeddedAccessKey = key50[1];
      break;
    }
    if (key44) {
      embeddedAccessKey = key44[1];
      break;
    }
  }

  if (!embeddedAccessKey && metadataTitle) {
    const title50 = metadataTitle.match(/(\d{50})/);
    const title44 = metadataTitle.match(/(\d{44})/);
    if (title50) embeddedAccessKey = title50[1];
    else if (title44) embeddedAccessKey = title44[1];
  }

  return {
    fullText: fullText.trim(),
    lines,
    qrPayloads: [...new Set(qrPayloads)],
    metadataTitle,
    embeddedAccessKey,
    decodedKeyInfo: embeddedAccessKey ? decodeAccessKeyStructure(embeddedAccessKey) : null,
    usedOcr
  };
}
