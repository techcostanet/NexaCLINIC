// ============================================================
// Catálogo Oficial de Perguntas e Opções da Avaliação Nutricional
// Extraído e padronizado a partir do Google Forms oficial:
// "RELATÓRIO DE AVALIAÇÃO E CONDUTA NUTRICIONAL"
// ============================================================

import {
  TIPOS_TRATAMENTO,
  ESCALAS_TURNO,
  SALAS_TRATAMENTO,
  OPCOES_SIM_NAO,
  cleanCpfDigits,
  formatCpf,
  isValidCpf
} from './socialAnamnesisQuestions.js';

export {
  TIPOS_TRATAMENTO,
  ESCALAS_TURNO,
  SALAS_TRATAMENTO,
  OPCOES_SIM_NAO,
  cleanCpfDigits,
  formatCpf,
  isValidCpf
};

export const OPCOES_APETITE = [
  'Normal',
  'Reduzido',
  'Aumentado',
  'Irregular'
];

export const OPCOES_MASTIGACAO = [
  'Preservada',
  'Dificuldade',
  'Usa prótese',
  'Perda parcial ou total da dentição'
];

export const OPCOES_DEGLUTICAO = [
  'Preservada',
  'Dificuldade',
  'Engasgos frequentes'
];

export const OPCOES_INTESTINO = [
  'Normal',
  'Constipação',
  'Diarréia',
  'Outro:'
];

export const OPCOES_CONSUMO_FREQUENTE = [
  'Refrigerantes',
  'Sucos industrializados',
  'Biscoitos',
  'Doces',
  'Embutidos',
  'Queijos',
  'Alimentos congelados/prontos',
  'Temperos/caldos industrializados',
  'Salgadinhos',
  'Fast-food',
  'Alimentos ricos em sódio',
  'Outros:'
];

export const OPCOES_STATUS_NUTRICAO = [
  'Triagem',
  'Em Acompanhamento',
  'Risco Nutricional',
  'Concluído'
];

export const INITIAL_NUTRITION_ANAMNESE = {
  // Identificação e Motor de Paciente
  patientId: '',
  patientChartNumber: '',
  patientLinked: false,
  cpf: '',
  cpfDigits: '',
  unitId: 'betim',
  nomeCompleto: '',
  dataNascimento: '',
  telefonePrincipal: '',
  telefoneSecundario: '',

  // Tratamento
  tipoTratamento: '',
  escalaTurno: '',
  salaTratamento: '',

  // Antropometria
  pesoSeco: '',
  pesoPreHd: '',
  pesoPosHd: '',
  altura: '',
  imc: '',
  classificacaoImc: '',

  // Sintomas e Sinais Clínicos
  apetite: '',
  mastigacao: '',
  degluticao: '',
  funcionamentoIntestinal: '',
  funcionamentoIntestinalOutro: '',
  nauseasVomitos: '',
  feridasLesoesPele: '',

  // Hábitos e Consumo Alimentar
  responsavelPreparo: '',
  numeroRefeicoesDia: '',
  bebidasHabituais: '',
  consumoLiquidosMlDia: '',
  habitosAlimentaresRelevantes: '',
  consumoFrequente: [],
  consumoFrequenteOutro: '',

  // Campos Exclusivos da Gestão Nutricional (Modo Editável)
  condutaNutricional: '',
  responsavelTecnico: '',
  crnResponsavel: '',
  statusAcompanhamento: 'Triagem',
  origemPreenchimento: 'nutricao', // 'nutricao' (clínica) ou 'paciente' (link externo)
  createdAt: '',
  updatedAt: ''
};

// Converte string decimal em português ("68,5 kg", "1,72 m", "172") para número
export function parseDecimalPt(value) {
  if (value === null || value === undefined || value === '') return NaN;
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  const cleaned = String(value)
    .replace(/\s+/g, '')
    .replace(/[^0-9.,-]/g, '');
  if (!cleaned) return NaN;

  // Trata casos como "1.720,5" vs "1,72" vs "68.5"
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const num = parseFloat(normalized);
  return Number.isFinite(num) ? num : NaN;
}

// Calcula IMC e classificação OMS / renal a partir de peso seco (kg) e altura (m ou cm)
export function calcularImcEClassificacao(pesoSeco, altura) {
  const peso = parseDecimalPt(pesoSeco);
  const altRaw = parseDecimalPt(altura);
  if (!Number.isFinite(peso) || !Number.isFinite(altRaw) || peso <= 0 || altRaw <= 0) {
    return { imc: '', classificacao: '' };
  }
  const altM = altRaw > 3 ? altRaw / 100 : altRaw;
  if (altM <= 0.5 || altM > 2.6) {
    return { imc: '', classificacao: '' };
  }
  const imcNum = peso / (altM * altM);
  const imc = imcNum.toFixed(1);

  let classificacao = '';
  if (imcNum < 18.5) classificacao = 'Baixo peso (< 18,5)';
  else if (imcNum < 25) classificacao = 'Eutrofia (18,5 a 24,9)';
  else if (imcNum < 30) classificacao = 'Sobrepeso (25,0 a 29,9)';
  else if (imcNum < 35) classificacao = 'Obesidade Grau I (30,0 a 34,9)';
  else if (imcNum < 40) classificacao = 'Obesidade Grau II (35,0 a 39,9)';
  else classificacao = 'Obesidade Grau III (>= 40,0)';

  return { imc, classificacao };
}

// Normaliza consumoFrequente garantindo sempre array de strings
export function normalizeConsumoFrequente(val) {
  if (Array.isArray(val)) {
    return val.map(v => String(v || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val.split(',').map(v => v.trim()).filter(Boolean);
  }
  return [];
}

// Avaliação rápida de alertas e risco nutricional
export function calcularAlertasNutricionais(a = {}) {
  const alertas = [];

  if (a.apetite === 'Reduzido' || a.apetite === 'Irregular') {
    alertas.push({ tipo: 'apetite', rotulo: 'Apetite Alterado', gravidade: 'alta' });
  }

  if (a.mastigacao === 'Dificuldade' || a.mastigacao === 'Perda parcial ou total da dentição') {
    alertas.push({ tipo: 'mastigacao', rotulo: 'Déficit Mastigatório', gravidade: 'media' });
  }

  if (a.degluticao === 'Engasgos frequentes') {
    alertas.push({ tipo: 'degluticao', rotulo: 'Risco Disfagia', gravidade: 'critica' });
  } else if (a.degluticao === 'Dificuldade') {
    alertas.push({ tipo: 'degluticao', rotulo: 'Disfagia', gravidade: 'alta' });
  }

  if (a.funcionamentoIntestinal === 'Constipação' || a.funcionamentoIntestinal === 'Diarréia') {
    alertas.push({ tipo: 'intestino', rotulo: a.funcionamentoIntestinal, gravidade: 'media' });
  }

  if (a.nauseasVomitos === 'Sim') {
    alertas.push({ tipo: 'nauseas', rotulo: 'Náuseas', gravidade: 'alta' });
  }

  if (a.feridasLesoesPele === 'Sim') {
    alertas.push({ tipo: 'feridas', rotulo: 'Lesão Pele', gravidade: 'alta' });
  }

  const imcNum = parseDecimalPt(a.imc);
  if (Number.isFinite(imcNum) && imcNum > 0) {
    if (imcNum < 18.5) {
      alertas.push({ tipo: 'imc', rotulo: 'Baixo Peso', gravidade: 'critica' });
    } else if (imcNum >= 30) {
      alertas.push({ tipo: 'imc', rotulo: 'Obesidade', gravidade: 'media' });
    }
  }

  const liquidosNum = parseDecimalPt(a.consumoLiquidosMlDia);
  if (Number.isFinite(liquidosNum) && liquidosNum > 1500) {
    alertas.push({ tipo: 'liquidos', rotulo: 'Excesso Hídrico', gravidade: 'alta' });
  }

  const consumoList = normalizeConsumoFrequente(a.consumoFrequente);
  if (
    consumoList.length >= 3 ||
    consumoList.includes('Alimentos ricos em sódio') ||
    consumoList.includes('Temperos/caldos industrializados') ||
    consumoList.includes('Embutidos')
  ) {
    alertas.push({ tipo: 'sodio', rotulo: 'Ultraprocessados', gravidade: 'media' });
  }

  return alertas;
}

// ============================================================
// Resumo e Distribuições para KPIs & Cards Analíticos (.MULTI > Nutrição)
// ============================================================

function sortDistMap(mapObj, limit = 6) {
  return Object.entries(mapObj)
    .filter(([label]) => Boolean(label))
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function calcularResumoNutricao(anamneses = []) {
  const list = Array.isArray(anamneses) ? anamneses : [];
  const total = list.length;

  let vinculados = 0;
  let viaLink = 0;
  let riscoAlto = 0;
  let apetiteAlterado = 0;
  let disfagiaMastigacao = 0;
  let nauseas = 0;
  let lesoes = 0;
  let excessoHidrico = 0;
  let imcSum = 0;
  let imcCount = 0;

  const apetiteMap = {};
  const imcMap = {};
  const intestinoMap = {};
  const consumoMap = {};

  list.forEach((a) => {
    const als = calcularAlertasNutricionais(a);
    const hasLink = Boolean(a.patientLinked || a.patientId);
    if (hasLink) vinculados++;
    if (a.origemPreenchimento === 'paciente') viaLink++;

    if (
      a.statusAcompanhamento === 'Risco Nutricional' ||
      als.some(x => x.gravidade === 'critica' || x.gravidade === 'alta')
    ) {
      riscoAlto++;
    }
    if (a.apetite === 'Reduzido' || a.apetite === 'Irregular') apetiteAlterado++;
    if (
      a.degluticao === 'Dificuldade' ||
      a.degluticao === 'Engasgos frequentes' ||
      a.mastigacao === 'Dificuldade' ||
      a.mastigacao === 'Perda parcial ou total da dentição'
    ) {
      disfagiaMastigacao++;
    }
    if (a.nauseasVomitos === 'Sim') nauseas++;
    if (a.feridasLesoesPele === 'Sim') lesoes++;
    if (als.some(x => x.tipo === 'liquidos')) excessoHidrico++;

    const imcNum = parseDecimalPt(a.imc);
    if (Number.isFinite(imcNum) && imcNum > 5 && imcNum < 90) {
      imcSum += imcNum;
      imcCount++;
    }

    const apKey = a.apetite || 'Não informado';
    apetiteMap[apKey] = (apetiteMap[apKey] || 0) + 1;

    const imcKey = a.classificacaoImc || 'Não informado';
    imcMap[imcKey] = (imcMap[imcKey] || 0) + 1;

    const intKey = a.funcionamentoIntestinal || 'Não informado';
    intestinoMap[intKey] = (intestinoMap[intKey] || 0) + 1;

    const cList = normalizeConsumoFrequente(a.consumoFrequente);
    if (cList.length === 0) {
      consumoMap['Não informado'] = (consumoMap['Não informado'] || 0) + 1;
    } else {
      cList.forEach((item) => {
        consumoMap[item] = (consumoMap[item] || 0) + 1;
      });
    }
  });

  return {
    total,
    vinculados,
    pendentesVinculo: Math.max(0, total - vinculados),
    viaLink,
    riscoAlto,
    apetiteAlterado,
    disfagiaMastigacao,
    nauseas,
    lesoes,
    excessoHidrico,
    imcMedio: imcCount > 0 ? (imcSum / imcCount).toFixed(1) : '-',
    apetiteDist: sortDistMap(apetiteMap, 6),
    imcDist: sortDistMap(imcMap, 6),
    intestinoDist: sortDistMap(intestinoMap, 6),
    consumoDist: sortDistMap(consumoMap, 6)
  };
}
