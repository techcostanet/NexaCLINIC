/**
 * DANFE & NFS-e PDF Parser
 * Extrai dados estruturados de Notas Fiscais Eletrônicas em PDF (DANFE NF-e de produtos e NFS-e de serviços)
 */
import * as pdfjsLib from 'pdfjs-dist';

// Configurar o worker do PDF.js
try {
  if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
} catch (e) {
  console.warn('Não foi possível configurar worker remoto do pdf.js:', e);
}

export async function parseDanfePdf(arrayBuffer) {
  try {
    let fullText = '';
    const lines = [];

    // 1. Extração via PDF.js com timeout de 3.5 segundos para evitar qualquer travamento
    try {
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout no PDF.js')), 3500)
      );
      const pdf = await Promise.race([loadingTask.promise, timeoutPromise]);
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageItems = textContent.items || [];
        
        let lastY = null;
        let currentLine = '';

        for (const item of pageItems) {
          if (lastY === null || Math.abs(item.transform[5] - lastY) < 4) {
            currentLine += (currentLine ? ' ' : '') + item.str;
          } else {
            if (currentLine.trim()) lines.push(currentLine.trim());
            currentLine = item.str;
          }
          lastY = item.transform[5];
        }
        if (currentLine.trim()) lines.push(currentLine.trim());
        
        const pageText = pageItems.map(item => item.str).join(' ');
        fullText += '\n' + pageText;
      }
    } catch (loadErr) {
      console.warn('PDF.js expirou ou falhou, acionando fallback de decodificação direta:', loadErr);
      try {
        const decoder = new TextDecoder('latin1');
        fullText = decoder.decode(arrayBuffer);
        lines.push(...fullText.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean));
      } catch (decErr) {
        console.error('Falha no fallback:', decErr);
      }
    }

    // 2. Identificação de Tipo: Nota de Serviço (NFS-e / DANFSe Nacional / Fatura / Conta Azul) vs Nota de Produto (NF-e)
    const isDanfseNacional = /DANFSE\b/i.test(fullText) ||
                             /DOCUMENTO\s+AUXILIAR\s+DA\s+NFS-?E/i.test(fullText) ||
                             /SISTEMA\s+NACIONAL\s+DA\s+NFS-?E/i.test(fullText) ||
                             /CHAVE\s+DE\s+ACESSO\s+(?:DA\s+)?NFS-?E/i.test(fullText) ||
                             /N[ÚU]MERO\s+DA\s+NFS-?E/i.test(fullText) ||
                             /VALOR\s+L[ÍI]QUIDO\s+DA\s+NFS-?E/i.test(fullText);

    let isServiceNfse = isDanfseNacional ||
                        /NOTA\s+FISCAL\s+(?:DE\s+)?SERVI[ÇC]O/i.test(fullText) ||
                        /NFS-?E\b/i.test(fullText) ||
                        /FATURA\b/i.test(fullText) ||
                        /CONTA\s*AZUL/i.test(fullText) ||
                        /COBRAN[ÇC]A/i.test(fullText) ||
                        /CONSULTORIA/i.test(fullText) ||
                        /DISCRIMINA[ÇC][ÃA]O\s+DOS\s+SERVI[ÇC]OS/i.test(fullText) ||
                        /PRESTADOR\s+(?:DE\s+)?SERVI[ÇC]OS?/i.test(fullText) ||
                        /C[ÓO]DIGO\s+DE\s+VERIFICA[ÇC][ÃA]O/i.test(fullText) ||
                        /PREFEITURA\s+MUNICIPAL/i.test(fullText) ||
                        /SECRETARIA\s+(?:MUNICIPAL\s+)?DE\s+FINAN[ÇC]AS/i.test(fullText) ||
                        /LOCA[ÇC][ÃA]O/i.test(fullText) ||
                        /M[ÁA]QUINAS/i.test(fullText) ||
                        /ISSQN\b/i.test(fullText) ||
                        /TOMADOR\s+(?:DE\s+SERVI[ÇC]OS?)?/i.test(fullText) ||
                        /VALOR\s+DOS\s+SERVI[ÇC]OS/i.test(fullText) ||
                        /FATURA\s+(?:DE\s+)?LOCA[ÇC][ÃA]O/i.test(fullText) ||
                        /RECIBO\s+(?:DE\s+)?(?:LOCA[ÇC][ÃA]O|SERVI[ÇC]O)/i.test(fullText);

    // 3. Chave de Acesso (50 dígitos NFS-e Nacional, 44 dígitos NF-e) ou Código de Verificação (NFS-e)
    let accessKey = '';
    const cleanDigits = fullText.replace(/[\s\.-]/g, '');
    const nfseKey50Match = isServiceNfse ? cleanDigits.match(/\b\d{50}\b/) : null;
    const keyMatch = !isServiceNfse ? (cleanDigits.match(/\b\d{44}\b/) || fullText.match(/(?:\d{4}\s+){10}\d{4}/)) : null;

    if (nfseKey50Match) {
      accessKey = nfseKey50Match[0];
    } else if (keyMatch) {
      accessKey = keyMatch[0].replace(/\s+/g, '');
    } else if (isServiceNfse) {
      const verifMatch = fullText.match(/(?:C[ÓO]DIGO|C[ÓO]D\.?)\s+(?:DE\s+)?VERIFICA[ÇC][ÃA]O[:\s]*([A-Z0-9\-_]{4,25})/i) ||
                         fullText.match(/AUTENTICIDADE[:\s]*([A-Z0-9\-_]{4,25})/i);
      if (verifMatch) {
        accessKey = verifMatch[1].trim();
      }
    }

    // Helper para buscar valor na linha do rótulo ou na linha imediatamente abaixo (layout em grade DANFSe v2.0)
    const findNextLineAfterLabel = (labelRegex, limitIdx = lines.length) => {
      const maxIdx = Math.min(limitIdx, lines.length);
      for (let idx = 0; idx < maxIdx; idx++) {
        if (labelRegex.test(lines[idx])) {
          return { lineIdx: idx, line: lines[idx], nextLine: lines[idx + 1] || '' };
        }
      }
      return null;
    };

    // 4. Número do Documento Fiscal (prioriza DANFSe Nacional, Fatura/Venda/NFS-e)
    let number = '';
    const danfseNumMatch = fullText.match(/N[ÚU]MERO\s+DA\s+NFS-?E[\s:\r\n]+([0-9]{1,12})\b/i);
    const danfseNumLineInfo = findNextLineAfterLabel(/N[ÚU]MERO\s+DA\s+NFS-?E/i);
    const danfseNextLineNum = danfseNumLineInfo?.nextLine?.match(/^\s*([0-9]{1,12})\b/);

    const vendaMatch = fullText.match(/VENDA\s*[:\s]*([0-9]{3,9})/i);
    const faturaNumMatch = fullText.match(/(?:FATURA|DUPLICATA|RECIBO)\s*(?:N[ºo°\.\s:]*|NUMERO[:\s]*)([0-9]{1,9})/i);
    const nfseNumMatch = fullText.match(/NFS-?e\s*(?:N[ºo°\.\s:]*|NUMERO[:\s]*)([0-9\.]+)/i);
    const nfeNumMatch = fullText.match(/NF-?e\s*(?:N[ºo°\.\s:]*|NUMERO[:\s]*)([0-9\.]+)/i);
    const nossoNumMatch = fullText.match(/NOSSO\s+N[ÚU]MERO[:\s]*([0-9]{1,15})/i);
    const docNumMatch = fullText.match(/N[ÚU]MERO(?:\s+DA\s+NOTA|\s+DA\s+FATURA|\s+DO\s+DOC(?:UMENTO)?)?[:\s]*([0-9\.]+)/i);

    if (isDanfseNacional && (danfseNumMatch || danfseNextLineNum)) {
      number = (danfseNumMatch ? danfseNumMatch[1] : danfseNextLineNum[1]).replace(/\./g, '');
    } else if (vendaMatch) {
      number = vendaMatch[1];
    } else if (faturaNumMatch) {
      number = faturaNumMatch[1];
    } else if (nfseNumMatch) {
      number = nfseNumMatch[1].replace(/\./g, '');
    } else if (nossoNumMatch) {
      number = String(parseInt(nossoNumMatch[1], 10));
    } else if (nfeNumMatch) {
      number = nfeNumMatch[1].replace(/\./g, '');
    } else if (docNumMatch) {
      number = docNumMatch[1].replace(/\./g, '');
    }

    // 5. Data de Emissão (suporta "Emissão em DD/MM/AAAA", DANFSe v2.0 e variações)
    const nowLocal = new Date();
    const todayLocalStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
    let issueDate = todayLocalStr;

    const danfseDateInfo = findNextLineAfterLabel(/DATA\s+E\s+HORA\s+DA\s+EMISS[ÃA]O\s+DA\s+NFS-?E/i);
    const danfseNextDate = danfseDateInfo?.nextLine?.match(/([0-9]{2}\/[0-9]{2}\/[0-9]{4})/);
    const emissaoMatch = fullText.match(/DATA\s+(?:E\s+HORA\s+)?DA\s+EMISS[ÃA]O\s+DA\s+NFS-?E[\s:\r\n]*([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i) ||
                         fullText.match(/EMISS[ÃA]O\s*(?:EM|DE|:)?\s*([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i) ||
                         fullText.match(/DATA\s+(?:DA\s+)?EMISS[ÃA]O[:\s]*([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i) ||
                         fullText.match(/DATA\/HORA\s+DA\s+EMISS[ÃA]O[:\s]*([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i) ||
                         danfseNextDate ||
                         fullText.match(/([0-9]{2}\/[0-9]{2}\/[0-9]{4})/);
    if (emissaoMatch) {
      const parts = emissaoMatch[1].replace(/[\.-]/g, '/').split('/');
      if (parts.length === 3) {
        issueDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }

    // 6. Bloco Prestador / Fornecedor (evita misturar dados do Tomador)
    const tomadorIndex = lines.findIndex(l => /TOMADOR\s*(?:\/\s*ADQUIRENTE|DE\s+SERVI[ÇC]OS?)?/i.test(l));
    const prestadorLineLimit = tomadorIndex > 0 ? tomadorIndex : lines.length;
    const prestadorSectionMatch = fullText.match(/PRESTADOR\s*(?:\/\s*FORNECEDOR|DE\s+SERVI[ÇC]OS?)([\s\S]+?)(?=TOMADOR\s*(?:\/\s*ADQUIRENTE|DE\s+SERVI[ÇC]OS?)|INTERMEDI[ÁA]RIO|SERVI[ÇC]O\s+PRESTADO|$)/i);
    const prestadorText = prestadorSectionMatch ? prestadorSectionMatch[1] : fullText;

    let supplierCnpj = '';
    const prestadorCnpjMatches = prestadorText.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g) || [];
    const allCnpjMatches = fullText.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g) || [];
    const filterNonDialize = (arr) => arr.filter(c => !c.includes('58.476.786') && !c.includes('05.206.246') && !c.includes('04.768.257'));
    const validPrestCnpjs = filterNonDialize(prestadorCnpjMatches);
    const nonDializeCnpjs = filterNonDialize(allCnpjMatches);

    if (validPrestCnpjs.length > 0) {
      supplierCnpj = validPrestCnpjs[0].replace(/\D/g, '');
    } else if (nonDializeCnpjs.length > 0) {
      supplierCnpj = nonDializeCnpjs[0].replace(/\D/g, '');
    } else if (allCnpjMatches.length > 0) {
      supplierCnpj = allCnpjMatches[0].replace(/\D/g, '');
    }

    const supplierPhoneMatch = prestadorText.match(/\(\d{2}\)\s*\d{4,5}-\d{4}/);
    const supplierPhone = supplierPhoneMatch ? supplierPhoneMatch[0].trim() : '';
    const supplierEmailMatch = prestadorText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const supplierEmail = (supplierEmailMatch && !supplierEmailMatch[0].toLowerCase().includes('dialize'))
      ? supplierEmailMatch[0].trim().toLowerCase()
      : '';

    // 7. Nome do Fornecedor / Razão Social
    let supplierName = '';
    if (isDanfseNacional) {
      const nameRowInfo = findNextLineAfterLabel(/NOME\s*\/\s*NOME\s+EMPRESARIAL/i, prestadorLineLimit);
      if (nameRowInfo && nameRowInfo.nextLine) {
        let candidate = nameRowInfo.nextLine
          .replace(/\s+\d{7}\s*\/\s*\d{2}\.\d{3}-\d{3}.*$/, '')
          .replace(/\s+[A-Za-zÀ-ÿ\s\-\.]+\s*\/\s*[A-Z]{2}\b.*$/, '')
          .replace(/\s+-\s*$/, '')
          .trim();
        if (candidate && !/TOMADOR|ENDERE[ÇC]O|CNPJ|MUNIC[ÍI]PIO|DIALIZE/i.test(candidate)) {
          supplierName = candidate;
        }
      }
      if (!supplierName) {
        const inlineNameMatch = prestadorText.match(/NOME\s*\/\s*NOME\s+EMPRESARIAL[\s:\r\n]+([^\n\r]+)/i);
        if (inlineNameMatch && inlineNameMatch[1]) {
          const cleaned = inlineNameMatch[1]
            .replace(/MUNIC[ÍI]PIO.*$/i, '')
            .replace(/C[ÓO]DIGO\s+IBGE.*$/i, '')
            .replace(/\s+[A-Za-zÀ-ÿ\s]+\/\s*[A-Z]{2}\b.*$/, '')
            .trim();
          if (cleaned && cleaned.length > 2 && !/MUNIC[ÍI]PIO|DIALIZE/i.test(cleaned)) {
            supplierName = cleaned;
          }
        }
      }
    }

    if (!supplierName) {
      const emitMatch = fullText.match(/SACADOR\s*\/\s*AVALISTA[:\s]*([^\n\r]+)/i) ||
                        fullText.match(/PRESTADOR\s+DE\s+SERVI[ÇC]OS?[:\s]+([^\n\r]+)/i) ||
                        fullText.match(/RECEBEMOS\s+DE\s+([^\.,\n]+)/i) ||
                        fullText.match(/RAZ[ÃA]O\s+SOCIAL[:\s]*([^\n]+)/i) ||
                        fullText.match(/NOME\s*\/\s*RAZ[ÃA]O\s+SOCIAL[:\s]*([^\n]+)/i);
      if (emitMatch && emitMatch[1] && !/FORNECEDOR\s+CNPJ|CNPJ\s*\/\s*CPF/i.test(emitMatch[1])) {
        supplierName = emitMatch[1].trim().replace(/\s{2,}/g, ' ');
      } else {
        for (const line of lines.slice(0, Math.min(20, prestadorLineLimit))) {
          const uLine = line.toUpperCase();
          if ((uLine.includes('LTDA') || uLine.includes('S.A') || uLine.includes('S/A') || uLine.includes('INSTITUTO') || uLine.includes('CONSULTORIA') || uLine.includes('COMERCIO') || uLine.includes('DISTRIBUIDORA') || uLine.includes('INDUSTRIA') || uLine.includes('SERVICOS') || uLine.includes('ENGENHARIA') || uLine.includes('MEDICA')) &&
              !uLine.includes('DIALIZE') && !uLine.includes('CONTA AZUL INSTITUICAO')) {
            supplierName = line.trim();
            break;
          }
        }
      }
    }
    if (!supplierName) {
      supplierName = isServiceNfse ? 'Prestador Identificado via PDF (NFS-e)' : 'Fornecedor Identificado via PDF';
    }

    // 8. Valor Total do Documento (prioriza totais reais positivos e ignora R$ 0,00 de impostos/deduções)
    const parseCurrencyValue = (str) => {
      if (!str) return 0;
      const cleaned = String(str).replace(/[^\d,\.]/g, '').replace(/\./g, '').replace(',', '.');
      return parseFloat(cleaned) || 0;
    };

    let totalValue = 0;
    const totalCandidates = [
      fullText.match(/VALOR\s+L[ÍI]QUIDO\s+DA\s+NFS-?E(?:\s*\+\s*IBS\/CBS)?[\s:\r\n]*R?\$?\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i)?.[1],
      fullText.match(/VALOR\s+DA\s+OPERA[ÇC][ÃA]O\s*\/\s*SERVI[ÇC]O[\s:\r\n]*R?\$?\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i)?.[1],
      fullText.match(/VALOR\s+(?:DO\s+DOC(?:UMENTO)?|A\s+PAGAR|DA\s+FATURA|DOS\s+SERVI[ÇC]OS|TOTAL)[:\s]*R?\$?\s*([0-9\.,]+)/i)?.[1],
      fullText.match(/VALOR\s+TOTAL\s+DA\s+NOTA[:\s]*R?\$?\s*([0-9\.,]+)/i)?.[1],
      fullText.match(/VALOR\s+(?:L[ÍI]QUIDO|COBRADO)[:\s]*R?\$?\s*([0-9\.,]+)/i)?.[1],
      fullText.match(/TOTAL\s+DA\s+NOTA[:\s]*R?\$?\s*([0-9\.,]+)/i)?.[1],
      fullText.match(/VALOR\s+TOTAL\s+L[ÍI]QUIDO[:\s]*R?\$?\s*([0-9\.,]+)/i)?.[1],
      fullText.match(/(?:VALOR|FATURA|TOTAL)\s*[:\s]*R\$\s*([0-9\.,]+)/i)?.[1]
    ];

    for (const cand of totalCandidates) {
      const parsedVal = parseCurrencyValue(cand);
      if (parsedVal > 0) {
        totalValue = parsedVal;
        break;
      }
    }

    // Fallback para layout tabular DANFSe v2.0 onde os valores R$ ficam na linha abaixo dos rótulos
    if (totalValue <= 0) {
      for (const labelRx of [/VALOR\s+L[ÍI]QUIDO\s+DA\s+NFS-?E/i, /VALOR\s+DA\s+OPERA[ÇC][ÃA]O/i, /VALOR\s+TOTAL\s+DA\s+NFS-?E/i]) {
        const info = findNextLineAfterLabel(labelRx);
        if (info) {
          const combined = `${info.line} ${info.nextLine}`;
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
      const allMoney = fullText.match(/R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/g) || [];
      for (const m of allMoney) {
        const v = parseCurrencyValue(m);
        if (v > 0) {
          totalValue = v;
          break;
        }
      }
    }

    // 8.1 Discriminação / Descrição dos Serviços
    let serviceDescription = '';
    const discMatch = fullText.match(/DESCRI[ÇC][ÃA]O\s+DO\s+SERVI[ÇC]O[\s:\r\n]+([\s\S]+?)(?=TRIBUTA[ÇC][ÃA]O|ISSQN|VALOR\s+TOTAL|RETEN[ÇC][ÕO]ES|INFORMA[ÇC][ÕO]ES|$)/i) ||
                      fullText.match(/DISCRIMINA[ÇC][ÃA]O\s+DOS\s+SERVI[ÇC]OS[:\s]*([\s\S]+?)(?=VALOR|RETEN[ÇC][ÕO]ES|C[ÓO]DIGO|IMPOSTOS|BASE\s+DE\s+C[ÁA]LCULO|INFORMA[ÇC][ÕO]ES|DADOS\s+ADICIONAIS|$)/i) ||
                      fullText.match(/DESCRI[ÇC][ÃA]O\s+DOS\s+SERVI[ÇC]OS[:\s]*([\s\S]+?)(?=VALOR|RETEN[ÇC][ÕO]ES|C[ÓO]DIGO|IMPOSTOS|$)/i) ||
                      fullText.match(/DADOS\s+DO\s+SERVI[ÇC]O[:\s]*([\s\S]+?)(?=VALOR|IMPOSTO|$)/i);
    if (discMatch && discMatch[1]) {
      serviceDescription = discMatch[1].trim().replace(/\s{2,}/g, ' ').slice(0, 300);
    }
    if (!serviceDescription && isServiceNfse) {
      serviceDescription = `Prestação de serviços conforme documento Nº ${number || 'S/N'} (${supplierName})`;
    }

    // 8.2 Linha Digitável do Boleto Embutido (se presente no próprio PDF da nota/fatura)
    let embeddedDigitableLine = '';
    const boletoMatch = fullText.match(/(\d{5}[\.\s]?\d{5}\s+\d{5}[\.\s]?\d{6}\s+\d{5}[\.\s]?\d{6}\s+\d\s+\d{14})/) ||
                        fullText.match(/\b(7759\d{43})\b/) ||
                        fullText.match(/\b(\d{47,48})\b/);
    if (boletoMatch) {
      embeddedDigitableLine = boletoMatch[1].replace(/\D/g, '');
    }

    // 9. Faturas / Duplicatas / Parcelas
    let installments = [];
    const faturaSectionMatch = fullText.match(/(?:FATURA|DUPLICATA|PARCELAS|DADOS\s+DA\s+FATURA|CONDI[ÇC][ÕO]ES\s+DE\s+PAGAMENTO)[\s\S]{1,600}?(?=(?:C[ÁA]LCULO\s+DO\s+IMPOSTO|DADOS\s+DO\s+PRODUTO|TRANSPORTADOR|DADOS\s+ADICIONAIS|DISCRIMINA[ÇC][ÃA]O|VALOR\s+TOTAL|$))/i);
    const textToSearchInstallments = faturaSectionMatch ? faturaSectionMatch[0] : fullText;

    const dupRegex = /(?:(\d{1,3}|\d{1,2}\/\d{1,2})\s+)?(\d{2}\/\d{2}\/\d{4})\s+(?:R\$\s*)?([0-9\.,]{3,15})/g;
    let dupMatch;
    const seenInstallments = new Set();

    while ((dupMatch = dupRegex.exec(textToSearchInstallments)) !== null) {
      const dParts = dupMatch[2].split('/');
      const year = parseInt(dParts[2], 10);
      if (year >= 2020 && year <= 2035) {
        const dVenc = `${dParts[2]}-${dParts[1].padStart(2, '0')}-${dParts[0].padStart(2, '0')}`;
        const vVal = parseFloat(dupMatch[3].replace(/\./g, '').replace(',', '.')) || 0;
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

    // Padrão B: NFS-e / Fatura "Vencimento em DD/MM/AAAA"
    if (installments.length === 0) {
      const singleVencMatch = fullText.match(/VENCIMENTO\s*(?:EM|DE|:)?\s*([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i) ||
                              fullText.match(/DATA\s+(?:DE\s+)?VENCIMENTO[:\s]*([0-9]{2}[\/\.-][0-9]{2}[\/\.-][0-9]{4})/i);
      if (singleVencMatch) {
        const dParts = singleVencMatch[1].replace(/[\.-]/g, '/').split('/');
        const year = parseInt(dParts[2], 10);
        if (year >= 2020 && year <= 2035) {
          const dVenc = `${dParts[2]}-${dParts[1].padStart(2, '0')}-${dParts[0].padStart(2, '0')}`;
          installments.push({
            installmentNumber: '1/1',
            dueDate: dVenc,
            amount: totalValue,
            digitableLine: embeddedDigitableLine || ''
          });
        }
      }
    }

    // Formatar número da parcela com padrão "1/N, 2/N, 3/N"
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

    // 10. Itens de Produtos (apenas para notas físicas de produto)
    const items = [];
    if (!isServiceNfse) {
      const itemRegex = /(?:^|\n)\s*([A-Z0-9\-_]{2,15})\s+([A-Z0-9\s\/\.,\-\(\)]+?)\s+(?:[0-9]{8}\s+)?[0-9]{3,4}\s+[A-Z0-9]{2,4}\s+([0-9\.,]+)\s+([0-9\.,]+)\s+([0-9\.,]+)/gi;
      let itemMatch;
      while ((itemMatch = itemRegex.exec(fullText)) !== null) {
        const code = itemMatch[1].trim();
        const desc = itemMatch[2].trim().replace(/\s{2,}/g, ' ');
        const qty = parseFloat(itemMatch[3].replace(/\./g, '').replace(',', '.')) || 1;
        const unitVal = parseFloat(itemMatch[4].replace(/\./g, '').replace(',', '.')) || 0;
        const totalItemVal = parseFloat(itemMatch[5].replace(/\./g, '').replace(',', '.')) || (qty * unitVal);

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

      if (items.length === 0 && !keyMatch) {
        isServiceNfse = true;
      }
    }

    if (isServiceNfse && !serviceDescription) {
      serviceDescription = `Prestação de serviços conforme documento Nº ${number || 'S/N'} (${supplierName})`;
    }

    const defaultDueDate = new Date();
    defaultDueDate.setDate(defaultDueDate.getDate() + 30);
    const calculatedTotal = totalValue > 0 ? totalValue : (sumInstallments > 0 ? sumInstallments : 0);

    return {
      number: number || String(Math.floor(100000 + Math.random() * 900000)),
      accessKey: accessKey || '',
      issueDate: issueDate,
      totalValue: calculatedTotal,
      supplierName: supplierName,
      supplierCnpj: supplierCnpj,
      supplierPhone: supplierPhone || '',
      supplierEmail: supplierEmail || '',
      items: isServiceNfse ? [] : items,
      installments: installments.length > 0 ? installments : [{
        installmentNumber: '1/1',
        dueDate: defaultDueDate.toISOString().substring(0, 10),
        amount: calculatedTotal,
        digitableLine: embeddedDigitableLine || ''
      }],
      sourceType: 'PDF',
      invoiceType: isServiceNfse ? 'service' : 'product',
      serviceDescription: serviceDescription || '',
      digitableLine: embeddedDigitableLine || ''
    };
  } catch (error) {
    console.error('Erro ao fazer parse do PDF DANFE/NFS-e:', error);
    throw new Error('Não foi possível ler os dados do PDF. Verifique se é um arquivo DANFE ou NFS-e válido.');
  }
}
