// ============================================================
// Tabelas Oficiais e Helpers de Exportação Sicoob
// "Abertura de Conta Salário Massiva" (sem coluna TIPO CARTÃO)
// ============================================================

export const SICOOB_DOC_TYPES = [
  '1-CARTEIRA DE IDENTIDADE',
  '2-REGISTRO ÚNICO DE IDENTIDADE CIVIL RIC',
  '3-CARTEIRA DE IDENTIDADE PROFISSIONAL',
  '4-CARTEIRA DE IDENTIDADE MILITAR',
  '5-CARTEIRA NACIONAL DE HABILITAÇÃO CNH',
  '6-PASSAPORTE',
  '7-CARTEIRA DE TRABALHO E PREVIDÊNCIA SOCIAL - CTPS',
  '8-REGISTRO NACIONAL DE ESTRANGEIRO - RNE',
  '9-CERTIDÃO DE NASCIMENTO',
  '10- PROTOCOLO DE SOLICITAÇÃO DE RNE'
];

export const SICOOB_ADDRESS_TYPES = [
  '0-RESIDENCIAL',
  '1-COMERCIAL',
  '2-OUTROS',
  '3-CAIXA POSTAL',
  '4-ZONA RURAL',
  '5-RURAL SEM CADASTRO'
];

export const SICOOB_STREET_TYPES = [
  '1-AEROPORTO',
  '2-ALAMEDA',
  '3-ÁREA',
  '4-AVENIDA',
  '5-CAMPO',
  '6-CHÁCARA',
  '7-COLÔNIA',
  '8-CONDOMÍNIO',
  '9-CONJUNTO',
  '10-DISTRITO',
  '11-ESPLANADA',
  '12-ESTAÇÃO',
  '13-ESTRADA',
  '14-FAVELA',
  '15-FAZENDA',
  '16-FEIRA',
  '17-JARDIM',
  '18-LADEIRA',
  '19-LAGO',
  '20-LAGOA',
  '21-LARGO',
  '22-LOTEAMENTO',
  '23-MORRO',
  '24-NÚCLEO',
  '25-PARQUE',
  '26-PASSARELA',
  '27-PÁTIO',
  '28-PRAÇA',
  '29-QUADRA',
  '30-RECANTO',
  '31-RESIDENCIAL',
  '32-RODOVIA',
  '33-RUA',
  '34-SETOR',
  '35-SÍTIO',
  '36-TRAVESSA',
  '37-TRECHO',
  '38-TREVO',
  '39-VALE',
  '40-VEREDA',
  '41-VIA',
  '42-VIADUTO',
  '43-VIELA',
  '44-VILA',
  '99-OUTRO'
];

export const SICOOB_UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR',
  'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'
];

const STREET_PREFIX_RULES = [
  { regex: /^(?:AEROPORTO)\b\.?\s*/i, type: '1-AEROPORTO' },
  { regex: /^(?:ALAMEDA|AL)\b\.?\s*/i, type: '2-ALAMEDA' },
  { regex: /^(?:AREA|ÁREA)\b\.?\s*/i, type: '3-ÁREA' },
  { regex: /^(?:AVENIDA|AV)\b\.?\s*/i, type: '4-AVENIDA' },
  { regex: /^(?:CAMPO)\b\.?\s*/i, type: '5-CAMPO' },
  { regex: /^(?:CHACARA|CHÁCARA)\b\.?\s*/i, type: '6-CHÁCARA' },
  { regex: /^(?:COLONIA|COLÔNIA)\b\.?\s*/i, type: '7-COLÔNIA' },
  { regex: /^(?:CONDOMINIO|CONDOMÍNIO|COND)\b\.?\s*/i, type: '8-CONDOMÍNIO' },
  { regex: /^(?:CONJUNTO|CONJ)\b\.?\s*/i, type: '9-CONJUNTO' },
  { regex: /^(?:DISTRITO)\b\.?\s*/i, type: '10-DISTRITO' },
  { regex: /^(?:ESPLANADA)\b\.?\s*/i, type: '11-ESPLANADA' },
  { regex: /^(?:ESTACAO|ESTAÇÃO)\b\.?\s*/i, type: '12-ESTAÇÃO' },
  { regex: /^(?:ESTRADA|EST)\b\.?\s*/i, type: '13-ESTRADA' },
  { regex: /^(?:FAVELA)\b\.?\s*/i, type: '14-FAVELA' },
  { regex: /^(?:FAZENDA|FAZ)\b\.?\s*/i, type: '15-FAZENDA' },
  { regex: /^(?:FEIRA)\b\.?\s*/i, type: '16-FEIRA' },
  { regex: /^(?:JARDIM|JD)\b\.?\s*/i, type: '17-JARDIM' },
  { regex: /^(?:LADEIRA)\b\.?\s*/i, type: '18-LADEIRA' },
  { regex: /^(?:LAGO)\b\.?\s*/i, type: '19-LAGO' },
  { regex: /^(?:LAGOA)\b\.?\s*/i, type: '20-LAGOA' },
  { regex: /^(?:LARGO)\b\.?\s*/i, type: '21-LARGO' },
  { regex: /^(?:LOTEAMENTO|LOT)\b\.?\s*/i, type: '22-LOTEAMENTO' },
  { regex: /^(?:MORRO)\b\.?\s*/i, type: '23-MORRO' },
  { regex: /^(?:NUCLEO|NÚCLEO)\b\.?\s*/i, type: '24-NÚCLEO' },
  { regex: /^(?:PARQUE|PQ)\b\.?\s*/i, type: '25-PARQUE' },
  { regex: /^(?:PASSARELA)\b\.?\s*/i, type: '26-PASSARELA' },
  { regex: /^(?:PATIO|PÁTIO)\b\.?\s*/i, type: '27-PÁTIO' },
  { regex: /^(?:PRACA|PRAÇA|PÇA|PCA)\b\.?\s*/i, type: '28-PRAÇA' },
  { regex: /^(?:QUADRA|QD)\b\.?\s*/i, type: '29-QUADRA' },
  { regex: /^(?:RECANTO)\b\.?\s*/i, type: '30-RECANTO' },
  { regex: /^(?:RESIDENCIAL|RES)\b\.?\s*/i, type: '31-RESIDENCIAL' },
  { regex: /^(?:RODOVIA|ROD|MG|BR)\b\.?(?=\s|\d|-)/i, type: '32-RODOVIA', keepPrefix: true },
  { regex: /^(?:RUA|R)\b\.?\s*/i, type: '33-RUA' },
  { regex: /^(?:SETOR)\b\.?\s*/i, type: '34-SETOR' },
  { regex: /^(?:SITIO|SÍTIO)\b\.?\s*/i, type: '35-SÍTIO' },
  { regex: /^(?:TRAVESSA|TV|TRAV)\b\.?\s*/i, type: '36-TRAVESSA' },
  { regex: /^(?:TRECHO)\b\.?\s*/i, type: '37-TRECHO' },
  { regex: /^(?:TREVO)\b\.?\s*/i, type: '38-TREVO' },
  { regex: /^(?:VALE)\b\.?\s*/i, type: '39-VALE' },
  { regex: /^(?:VEREDA)\b\.?\s*/i, type: '40-VEREDA' },
  { regex: /^(?:VIA)\b\.?\s*/i, type: '41-VIA' },
  { regex: /^(?:VIADUTO)\b\.?\s*/i, type: '42-VIADUTO' },
  { regex: /^(?:VIELA)\b\.?\s*/i, type: '43-VIELA' },
  { regex: /^(?:VILA|VL)\b\.?\s*/i, type: '44-VILA' },
  { regex: /^(?:BECO|BC)\b\.?\s*/i, type: '99-OUTRO', keepPrefix: true }
];

const COMPLEMENT_KEYWORDS = /^(?:AP(?:TO|ARTAMENTO)?|BL(?:OCO)?|CS|CASA|CX|CAIXA|LT|LOTE|QD|QUADRA|SALA|SL|FUNDOS|SOBRADO|KM|CONJ|ANDAR)\b/i;

export function parseBrazilianAddress(rawAddress) {
  const original = String(rawAddress || '').replace(/\s+/g, ' ').trim();
  if (!original) {
    return { streetType: '33-RUA', street: '', number: '', complement: '', neighborhood: '' };
  }

  let streetType = '33-RUA';
  let working = original;

  // Detecta tipo de logradouro no início
  for (const rule of STREET_PREFIX_RULES) {
    const match = working.match(rule.regex);
    if (match) {
      streetType = rule.type;
      if (!rule.keepPrefix) {
        working = working.slice(match[0].length).trim();
      }
      break;
    }
  }

  let street = '';
  let number = '';
  let complement = '';
  let neighborhood = '';

  // Caso 1: Contém vírgulas (ex: "ITAPARICA,89, CX 1, JARDIM TERESOPOLIS" ou "ASTRAPÉIA, 126 A - SENHORA DE FÁTIMA")
  if (working.includes(',')) {
    const parts = working.split(',').map(p => p.trim()).filter(Boolean);
    street = parts[0] || '';
    const rest = parts.slice(1).join(', ').trim();

    if (parts.length >= 2) {
      // Extrai possível bairro separado por " - " ou "-" no final
      let tail = parts.slice(1);
      const lastIdx = tail.length - 1;
      if (tail[lastIdx].includes(' - ')) {
        const dashParts = tail[lastIdx].split(' - ').map(s => s.trim()).filter(Boolean);
        neighborhood = dashParts.pop() || '';
        tail[lastIdx] = dashParts.join(' - ');
      } else if (tail.length >= 3) {
        // Ex: "89, CX 1, JARDIM TERESOPOLIS"
        neighborhood = tail.pop() || '';
      } else if (tail.length === 2) {
        // Ex: "89, BRASILEIA" vs "89, AP 302"
        if (!COMPLEMENT_KEYWORDS.test(tail[1])) {
          neighborhood = tail.pop() || '';
        }
      }

      const numPart = (tail[0] || '').trim();
      const numMatch = numPart.match(/^(?:N[º°o.]?\s*)?(\d+[A-Za-z]?|S\/N|SN)\b[\s,-]*(.*)$/i);
      if (numMatch) {
        number = numMatch[1].toUpperCase();
        const extraFromNum = (numMatch[2] || '').trim();
        const extraFromTail = tail.slice(1).filter(Boolean).join(' ').trim();
        complement = [extraFromNum, extraFromTail].filter(Boolean).join(' ').trim();
      } else {
        const fallbackComp = tail.filter(Boolean).join(' ').trim();
        if (rest && !neighborhood) {
          complement = fallbackComp;
        } else {
          complement = fallbackComp;
        }
      }
    }
  } else {
    // Caso 2: Sem vírgula (ex: "joao rodrigues da silva 32 bueno franco" ou "Cambará 311 apto 402 santo antonio")
    let mainPart = working;
    if (working.includes(' - ')) {
      const dashParts = working.split(' - ').map(s => s.trim()).filter(Boolean);
      if (dashParts.length >= 2) {
        neighborhood = dashParts.pop() || '';
        mainPart = dashParts.join(' - ');
      }
    }

    const m = mainPart.match(/^(.*?)\s+(?:N[º°o.]?\s*)?(\d+[A-Za-z]?|S\/N)\b\s*(.*)$/i);
    if (m) {
      street = m[1].replace(/[,;-]+$/, '').trim();
      number = m[2].toUpperCase();
      let after = (m[3] || '').trim();
      if (after) {
        if (neighborhood) {
          complement = after;
        } else {
          // Separa complemento inicial (ex: "apto 402", "cx1", "bl 7", "a") do bairro restante
          const compMatch = after.match(/^((?:(?:AP(?:TO|ARTAMENTO)?|BL(?:OCO)?|CS|CASA|CX|CAIXA|LT|LOTE|QD|QUADRA|SALA|SL|KM|ANDAR)\s*[A-Za-z0-9-]+|[A-Za-z]\b)(?:\s+(?:AP(?:TO|ARTAMENTO)?|BL(?:OCO)?|CS|CASA|CX|CAIXA|LT|LOTE|QD|QUADRA|SALA|SL|KM|ANDAR)\s*[A-Za-z0-9-]+)*)\s*(.*)$/i);
          if (compMatch && compMatch[1]) {
            complement = compMatch[1].trim();
            neighborhood = (compMatch[2] || '').replace(/^[-,\s]+/, '').trim();
          } else {
            neighborhood = after.replace(/^[-,\s]+/, '').trim();
          }
        }
      }
    } else {
      street = mainPart;
    }
  }

  return {
    streetType,
    street: street.replace(/^[-,\s]+|[-,\s]+$/g, ''),
    number: number.trim(),
    complement: complement.replace(/^[-,\s]+|[-,\s]+$/g, ''),
    neighborhood: neighborhood.replace(/^[-,\s]+|[-,\s]+$/g, '')
  };
}

export function splitPhoneDddAndMobile(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return { ddd: '', mobile: '' };
  if (digits.length > 11 && digits.startsWith('55')) {
    digits = digits.slice(2);
  }
  if (digits.length >= 10) {
    return {
      ddd: digits.slice(0, 2),
      mobile: digits.slice(2, 11)
    };
  }
  return { ddd: '', mobile: digits };
}

export function formatDateToBr(dateStr) {
  const s = String(dateStr || '').trim();
  if (!s) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return s;
}

export function formatCpfDigits(cpf) {
  const digits = String(cpf || '').replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
  }
  return String(cpf || '').trim();
}

export function formatCepDigits(cep) {
  const digits = String(cep || '').replace(/\D/g, '');
  if (digits.length === 8) {
    return digits;
  }
  return String(cep || '').trim();
}

export function formatSicoobOptionLabel(opt) {
  return String(opt || '').replace(/^\d+\s*-\s*/, '').trim();
}

