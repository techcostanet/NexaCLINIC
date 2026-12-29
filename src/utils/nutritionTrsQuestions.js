// ============================================================
// Catálogo Oficial de Perguntas e Opções — Anamnese Nutricional TRS
// Extraído e padronizado a partir do PDF oficial:
// "Dialize — FICHA DE ANAMNESE NUTRICIONAL – TRS (HD / DP)" (2 páginas)
// ============================================================

import {
  cleanCpfDigits,
  formatCpf,
  isValidCpf,
  calcularImcEClassificacao,
  parseDecimalPt,
  calcularIdade,
  mapPatientRoomToOption,
  formatShortDateBr
} from './nutritionAnamnesisQuestions.js';

export {
  cleanCpfDigits,
  formatCpf,
  isValidCpf,
  calcularImcEClassificacao,
  parseDecimalPt,
  calcularIdade,
  mapPatientRoomToOption,
  formatShortDateBr
};

export const TRS_TIPOS = ['HD', 'DP'];
export const TRS_SEXOS = ['F', 'M'];
export const TRS_TURNOS = ['1º Turno', '2º Turno', '3º Turno'];
export const TRS_ESCALAS = ['Segunda / Quarta / Sexta', 'Terça / Quinta / Sábado'];
export const TRS_SALOES = ['Salão 01', 'Salão 02', 'Salão 03'];

export const TRS_APETITE = ['Excelente', 'Bom', 'Regular', 'Ruim'];
export const TRS_APETITE_VARIACAO = ['Sem alteração', 'Aumentou', 'Diminuiu'];
export const TRS_SIM_NAO = ['Não', 'Sim'];

export const TRS_SINTOMAS_GI = [
  'Náuseas',
  'Vômitos',
  'Gastrite',
  'Pirose',
  'Plenitude gástrica',
  'Saciedade precoce'
];

export const TRS_INTESTINO = ['Normal', 'Constipação', 'Diarreia', 'Irregular'];
export const TRS_DIURESE = ['Anúria', 'Oligúria', 'Normal'];

export const TRS_ESTADO_FISICO = ['Hidratado', 'Desidratado', 'Normocorado', 'Hipocorado'];
export const TRS_EDEMA = ['Sem', 'Com'];
export const TRS_COMPORTAMENTO = ['Alerta', 'Sonolento', 'Orientado', 'Desorientado T/E'];
export const TRS_MOBILIDADE = ['Deambula', 'Cadeirante', 'Acamado'];

export const TRS_REFEICOES_24H = [
  { key: 'cafeManha', label: 'Café da manhã' },
  { key: 'colacao', label: 'Colação' },
  { key: 'almoco', label: 'Almoço' },
  { key: 'cafeTarde', label: 'Café da tarde' },
  { key: 'jantar', label: 'Jantar' },
  { key: 'ceia', label: 'Ceia' }
];

export const TRS_SAL_QTD = ['Pouco', 'Normal', 'Muito'];
export const TRS_USO_SAL = ['Cocção', 'Mesa'];

export const TRS_STATUS = [
  'Triagem',
  'Em Acompanhamento',
  'Prioritário',
  'Concluído'
];

export const TRS_METAS_REFERENCIA =
  'Fósforo: 1.000 mg/dia | Potássio: 2.000 mg/dia | Sódio: 2.000 mg/dia';

export const EMPTY_RECORDATORIO_24H = {
  cafeManha: { alimento: '', quantidade: '' },
  colacao: { alimento: '', quantidade: '' },
  almoco: { alimento: '', quantidade: '' },
  cafeTarde: { alimento: '', quantidade: '' },
  jantar: { alimento: '', quantidade: '' },
  ceia: { alimento: '', quantidade: '' }
};

export const INITIAL_NUTRITION_TRS = {
  // Controle e Vínculo
  patientId: '',
  patientChartNumber: '',
  patientLinked: false,
  cpf: '',
  cpfDigits: '',
  unitId: 'betim',
  dataAvaliacao: '',

  // 1. IDENTIFICAÇÃO
  nomeCompleto: '',
  idade: '',
  sexo: '', // 'F' | 'M'
  cidade: '',
  trsTipo: '', // 'HD' | 'DP'
  turno: '',
  escala: '',
  salao: '',
  transferencia: '',
  comorbidades: '', // 'Não' | 'Sim'
  comorbidadesQuais: '',

  // 2. TRIAGEM CLÍNICA, GASTROINTESTINAL E RENAL
  apetite: '',
  apetiteVariacao: '',
  apetiteTempoCausa: '',
  disturbiosMastigacaoDegluticao: '', // 'Não' | 'Sim'
  sintomasGi: [],
  alergiaIntolerancia: '', // 'Não' | 'Sim'
  alergiaQuais: '',
  intestino: '',
  diurese: '',
  diurese24hMl: '',

  // 3. CONTEXTO SOCIAL, HÁBITOS E EXAME FÍSICO
  moraCom: '',
  preparaRefeicoes: '',
  comeFora: '', // 'Não' | 'Sim'
  atividadeFisica: '', // 'Não' | 'Sim'
  atividadeTipoFreq: '',
  tabagismo: '', // 'Não' | 'Sim'
  tabagismoQtd: '',
  etilismo: '', // 'Não' | 'Sim'
  etilismoQualFreq: '',
  ingestaoHidricaDia: '',
  suplementoModulo: '', // 'Não' | 'Sim'
  suplementoQualQtd: '',
  estadoFisico: [],
  edema: '', // 'Sem' | 'Com'
  edemaLocal: '',
  lesoesUlceras: '', // 'Não' | 'Sim'
  lesoesLocal: '',
  comportamento: [],
  mobilidade: '',
  observacoesFisico: '',

  // 4. RECORDATÓRIO ALIMENTAR DE 24 HORAS E PADRÃO ALIMENTAR
  recordatorio24h: {
    cafeManha: { alimento: '', quantidade: '' },
    colacao: { alimento: '', quantidade: '' },
    almoco: { alimento: '', quantidade: '' },
    cafeTarde: { alimento: '', quantidade: '' },
    jantar: { alimento: '', quantidade: '' },
    ceia: { alimento: '', quantidade: '' }
  },
  fimDeSemana: '',
  preferenciasAlimentares: '',
  sal: '', // 'Não' | 'Sim'
  salTipo: '',
  salQuantidade: '', // 'Pouco' | 'Normal' | 'Muito'
  usoSal: [], // ['Cocção', 'Mesa']
  temperosErvas: '', // 'Não' | 'Sim'
  temperosQuais: '',

  // 5. ANTROPOMETRIA, NECESSIDADES E CONDUTA
  alteracaoPeso6m: '', // 'Não' | 'Sim'
  alteracaoPesoCausa: '',
  pesoSeco: '',
  pesoPreHd: '',
  pesoPosHd: '',
  altura: '',
  imc: '',
  classificacaoImc: '',
  pesoIdeal: '',
  cb: '',
  adPercentual: '',
  cbClassificacao: '',
  cp: '',
  getKcalDia: '',
  ptnGDia: '',
  dn: '',
  dietaPrevia: '', // 'Não' | 'Sim'
  dietaPreviaQual: '',

  // Conduta e Assinatura
  condutaNutricional: '',
  responsavelTecnico: '',
  crnResponsavel: '',
  statusAcompanhamento: 'Triagem',
  origemPreenchimento: 'trs', // 'trs' (clínica) ou 'paciente' (link /trs)
  createdAt: '',
  updatedAt: ''
};

export function normalizeTrsArray(val) {
  if (Array.isArray(val)) {
    return val.map(v => String(v || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val.split(',').map(v => v.trim()).filter(Boolean);
  }
  return [];
}

export function normalizeRecordatorio24h(raw) {
  const out = {};
  for (const meal of TRS_REFEICOES_24H) {
    const src = raw?.[meal.key] || {};
    out[meal.key] = {
      alimento: String(src.alimento || ''),
      quantidade: String(src.quantidade || '')
    };
  }
  return out;
}

export function calcularPesoIdealENecessidades(pesoSeco, altura) {
  const peso = parseDecimalPt(pesoSeco);
  const altRaw = parseDecimalPt(altura);
  const altM = Number.isFinite(altRaw) && altRaw > 0 ? (altRaw > 3 ? altRaw / 100 : altRaw) : NaN;

  const pesoIdeal = (Number.isFinite(altM) && altM > 0.5 && altM <= 2.6)
    ? (22 * altM * altM).toFixed(1)
    : '';
  const getSugerido = (Number.isFinite(peso) && peso > 0)
    ? String(Math.round(peso * 30))
    : '';
  const ptnSugerido = (Number.isFinite(peso) && peso > 0)
    ? (peso * 1.2).toFixed(1)
    : '';

  return { pesoIdeal, getSugerido, ptnSugerido };
}

export function mapPatientToTrsDefaults(pat = {}) {
  const gRaw = String(pat.gender || pat.sexo || '').trim().toUpperCase();
  const sexo = gRaw.startsWith('F') ? 'F' : (gRaw.startsWith('M') ? 'M' : '');

  const tRaw = String(pat.treatmentType || pat.tipoTratamento || '').trim().toUpperCase();
  const trsTipo = tRaw.includes('DP') ? 'DP' : (tRaw.includes('HD') || tRaw.includes('HEMOD') ? 'HD' : '');

  const shRaw = String(pat.shift || pat.turno || '').trim().toLowerCase();
  let turno = '';
  if (shRaw.includes('1')) turno = '1º Turno';
  else if (shRaw.includes('2')) turno = '2º Turno';
  else if (shRaw.includes('3')) turno = '3º Turno';

  const frRaw = String(pat.dialysisFrequency || pat.frequenciaDialise || '').trim().toLowerCase();
  let escala = '';
  if (frRaw.includes('ter') || frRaw.includes('qui') || frRaw.includes('sab') || frRaw.includes('sáb')) {
    escala = 'Terça / Quinta / Sábado';
  } else if (frRaw.includes('seg') || frRaw.includes('qua') || frRaw.includes('sex')) {
    escala = 'Segunda / Quarta / Sexta';
  }

  const roomOpt = mapPatientRoomToOption(pat.room || pat.sala || '');
  const salao = roomOpt ? roomOpt.replace('Sala', 'Salão') : '';

  const age = calcularIdade(pat.birthDate || pat.dataNascimento || pat.data_nascimento || '');
  const dryW = pat.dryWeight || pat.pesoSeco || '';

  return {
    patientId: pat.id || '',
    patientChartNumber: pat.chartNumber || '',
    patientLinked: Boolean(pat.id),
    cpf: pat.cpf ? formatCpf(pat.cpf) : '',
    cpfDigits: pat.cpf ? cleanCpfDigits(pat.cpf) : '',
    unitId: pat.unitId || 'betim',
    nomeCompleto: pat.name || pat.nome || '',
    idade: age !== '' ? String(age) : '',
    sexo,
    cidade: pat.city || pat.cidade || '',
    trsTipo,
    turno,
    escala,
    salao,
    pesoSeco: dryW ? String(dryW) : ''
  };
}

export function calcularAlertasTrs(a = {}) {
  const alertas = [];
  const sintomas = normalizeTrsArray(a.sintomasGi);
  const estado = normalizeTrsArray(a.estadoFisico);
  const usoSal = normalizeTrsArray(a.usoSal);

  if (a.apetite === 'Ruim') {
    alertas.push({ tipo: 'apetite', rotulo: 'Apetite Ruim', gravidade: 'alta' });
  } else if (a.apetite === 'Regular' && a.apetiteVariacao === 'Diminuiu') {
    alertas.push({ tipo: 'apetite', rotulo: 'Apetite ↓', gravidade: 'media' });
  }

  if (a.disturbiosMastigacaoDegluticao === 'Sim') {
    alertas.push({ tipo: 'mastigacao', rotulo: 'Mastigação/Degl.', gravidade: 'alta' });
  }

  if (sintomas.length >= 2) {
    alertas.push({ tipo: 'sintomas', rotulo: `${sintomas.length} Sintomas GI`, gravidade: 'alta' });
  } else if (sintomas.length === 1) {
    alertas.push({ tipo: 'sintomas', rotulo: sintomas[0], gravidade: 'media' });
  }

  if (a.diurese === 'Anúria') {
    alertas.push({ tipo: 'diurese', rotulo: 'Anúria', gravidade: 'media' });
  }

  if (a.edema === 'Com') {
    alertas.push({ tipo: 'edema', rotulo: 'Edema', gravidade: 'alta' });
  }

  if (a.lesoesUlceras === 'Sim') {
    alertas.push({ tipo: 'lesoes', rotulo: 'Lesões', gravidade: 'alta' });
  }

  if (estado.includes('Desidratado') || estado.includes('Hipocorado')) {
    alertas.push({ tipo: 'estado', rotulo: estado.includes('Desidratado') ? 'Desidratado' : 'Hipocorado', gravidade: 'alta' });
  }

  if (a.alteracaoPeso6m === 'Sim') {
    alertas.push({ tipo: 'peso', rotulo: 'Alteração Peso', gravidade: 'alta' });
  }

  const imcNum = parseDecimalPt(a.imc);
  if (Number.isFinite(imcNum) && imcNum > 0) {
    if (imcNum < 18.5) {
      alertas.push({ tipo: 'imc', rotulo: 'Baixo Peso', gravidade: 'critica' });
    } else if (imcNum >= 30) {
      alertas.push({ tipo: 'imc', rotulo: 'Obesidade', gravidade: 'media' });
    }
  }

  if (a.salQuantidade === 'Muito' || usoSal.includes('Mesa')) {
    alertas.push({ tipo: 'sal', rotulo: 'Excesso Sal', gravidade: 'media' });
  }

  if (a.mobilidade === 'Acamado') {
    alertas.push({ tipo: 'mobilidade', rotulo: 'Acamado', gravidade: 'alta' });
  }

  return alertas;
}

function sortDistMap(mapObj, limit = 6) {
  return Object.entries(mapObj)
    .filter(([label]) => Boolean(label))
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function calcularResumoTrs(list = []) {
  const arr = Array.isArray(list) ? list : [];
  const total = arr.length;

  let vinculados = 0;
  let viaLink = 0;
  let riscoAlto = 0;
  let comSintomas = 0;
  let anuriaOliguria = 0;
  let salExcessivo = 0;
  let usaSuplemento = 0;
  let comEdema = 0;
  let imcSum = 0;
  let imcCount = 0;

  const apetiteMap = {};
  const sintomasMap = {};
  const diureseMap = {};
  const mobilidadeMap = {};

  arr.forEach((a) => {
    const als = calcularAlertasTrs(a);
    const sintomas = normalizeTrsArray(a.sintomasGi);
    const usoSal = normalizeTrsArray(a.usoSal);

    if (a.patientLinked || a.patientId) vinculados++;
    if (a.origemPreenchimento === 'paciente') viaLink++;
    if (a.statusAcompanhamento === 'Prioritário' || als.some(x => x.gravidade === 'critica' || x.gravidade === 'alta')) {
      riscoAlto++;
    }
    if (sintomas.length > 0) comSintomas++;
    if (a.diurese === 'Anúria' || a.diurese === 'Oligúria') anuriaOliguria++;
    if (a.salQuantidade === 'Muito' || usoSal.includes('Mesa')) salExcessivo++;
    if (a.suplementoModulo === 'Sim') usaSuplemento++;
    if (a.edema === 'Com') comEdema++;

    const imcNum = parseDecimalPt(a.imc);
    if (Number.isFinite(imcNum) && imcNum > 5 && imcNum < 90) {
      imcSum += imcNum;
      imcCount++;
    }

    const apKey = a.apetite || 'Não informado';
    apetiteMap[apKey] = (apetiteMap[apKey] || 0) + 1;

    if (sintomas.length === 0) {
      sintomasMap['Sem sintomas'] = (sintomasMap['Sem sintomas'] || 0) + 1;
    } else {
      sintomas.forEach(s => { sintomasMap[s] = (sintomasMap[s] || 0) + 1; });
    }

    const dKey = a.diurese || 'Não informado';
    diureseMap[dKey] = (diureseMap[dKey] || 0) + 1;

    const mKey = a.mobilidade || 'Não informado';
    mobilidadeMap[mKey] = (mobilidadeMap[mKey] || 0) + 1;
  });

  return {
    total,
    vinculados,
    viaLink,
    riscoAlto,
    comSintomas,
    anuriaOliguria,
    salExcessivo,
    usaSuplemento,
    comEdema,
    imcMedio: imcCount > 0 ? (imcSum / imcCount).toFixed(1) : '-',
    apetiteDist: sortDistMap(apetiteMap, 6),
    sintomasDist: sortDistMap(sintomasMap, 6),
    diureseDist: sortDistMap(diureseMap, 6),
    mobilidadeDist: sortDistMap(mobilidadeMap, 6)
  };
}
