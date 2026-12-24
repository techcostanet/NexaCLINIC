// ============================================================
// Catálogo Oficial de Perguntas, Opções & Escore MIS (Nutrição)
// Extraído e padronizado a partir de:
// 1. Google Forms "RELATÓRIO DE AVALIAÇÃO E CONDUTA NUTRICIONAL"
// 2. Ficha de Avaliação Nutricional — Escore MIS (Kalantar-Zadeh et al., 2001)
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

export const OPCOES_SEXO = [
  'Feminino',
  'Masculino'
];

// Perguntas simples no link público (/nutricao) que alimentam os Itens 1 e 4 do Escore MIS
export const OPCOES_ALTERACAO_PESO_MIS = [
  'Sem alteração, ganho ou perda < 0,5 kg',
  'Perda ≥ 0,5 kg e < 1,0 kg',
  'Perda ≥ 1,0 kg, mas < 5% do peso corporal',
  'Perda ≥ 5% do peso corporal'
];

export const OPCOES_CAPACIDADE_FUNCIONAL_MIS = [
  'Normal ou melhorada; sente-se bem',
  'Cansaço frequente; dificuldade ocasional para deambulação basal',
  'Dificuldade para atividades independentes (ex.: ir ao banheiro)',
  'Restrito ao leito ou cadeira; pouca ou nenhuma atividade física'
];

export const MIS_CCM_NOTA =
  '*CCM (Comorbidades Clínicas Maiores): insuficiência cardíaca classe III ou IV, AIDS avançada, doença arterial coronariana grave, DPOC moderada a grave, sequela neurológica importante, neoplasia metastática ou quimioterapia recente.';

export const MIS_REFERENCIA =
  'Kalantar-Zadeh K, Kopple JD, Block G, Humphreys MH. A malnutrition-inflammation score is correlated with morbidity and mortality in maintenance hemodialysis patients. Am J Kidney Dis. 2001.';

// 10 componentes oficiais do Escore MIS (Kalantar-Zadeh et al., 2001)
export const MIS_COMPONENTS = [
  {
    key: 'item1',
    numero: 1,
    secao: 'A',
    secaoTitulo: 'A) HISTÓRIA CLÍNICA E NUTRICIONAL',
    titulo: 'Alteração no peso seco pós-diálise',
    subtitulo: '(últimos 3–6 meses)',
    autoSource: 'paciente',
    opcoes: [
      { pontos: 0, rotulo: 'Sem alteração, ganho ou perda < 0,5 kg' },
      { pontos: 1, rotulo: 'Perda ≥ 0,5 kg e < 1,0 kg' },
      { pontos: 2, rotulo: 'Perda ≥ 1,0 kg, mas < 5% do peso corporal' },
      { pontos: 3, rotulo: 'Perda ≥ 5% do peso corporal' }
    ]
  },
  {
    key: 'item2',
    numero: 2,
    secao: 'A',
    secaoTitulo: 'A) HISTÓRIA CLÍNICA E NUTRICIONAL',
    titulo: 'Ingestão alimentar',
    subtitulo: '',
    autoSource: 'paciente',
    opcoes: [
      { pontos: 0, rotulo: 'Bom apetite, dieta sólida habitual sem redução' },
      { pontos: 1, rotulo: 'Dieta sólida discretamente subótima' },
      { pontos: 2, rotulo: 'Redução moderada geral e/ou dieta líquida completa' },
      { pontos: 3, rotulo: 'Dieta líquida hipocalórica até inanição' }
    ]
  },
  {
    key: 'item3',
    numero: 3,
    secao: 'A',
    secaoTitulo: 'A) HISTÓRIA CLÍNICA E NUTRICIONAL',
    titulo: 'Sintomas gastrointestinais',
    subtitulo: '',
    autoSource: 'paciente',
    opcoes: [
      { pontos: 0, rotulo: 'Sem sintomas, bom apetite' },
      { pontos: 1, rotulo: 'Sintomas leves, apetite reduzido ou náusea ocasional' },
      { pontos: 2, rotulo: 'Vômitos ocasionais ou sintomas GI moderados' },
      { pontos: 3, rotulo: 'Diarreia ou vômitos frequentes ou anorexia grave' }
    ]
  },
  {
    key: 'item4',
    numero: 4,
    secao: 'A',
    secaoTitulo: 'A) HISTÓRIA CLÍNICA E NUTRICIONAL',
    titulo: 'Capacidade funcional',
    subtitulo: '(relacionada à nutrição)',
    autoSource: 'paciente',
    opcoes: [
      { pontos: 0, rotulo: 'Normal ou melhorada; sente-se bem' },
      { pontos: 1, rotulo: 'Cansaço frequente; dificuldade ocasional para deambulação basal' },
      { pontos: 2, rotulo: 'Dificuldade para atividades independentes (ex.: ir ao banheiro)' },
      { pontos: 3, rotulo: 'Restrito ao leito ou cadeira; pouca ou nenhuma atividade física' }
    ]
  },
  {
    key: 'item5',
    numero: 5,
    secao: 'A',
    secaoTitulo: 'A) HISTÓRIA CLÍNICA E NUTRICIONAL',
    titulo: 'Comorbidades e tempo em diálise',
    subtitulo: '',
    autoSource: 'cadastro',
    opcoes: [
      { pontos: 0, rotulo: '< 1 ano em diálise e sem comorbidades' },
      { pontos: 1, rotulo: '1 a 4 anos em diálise ou comorbidade leve (sem CCM*)' },
      { pontos: 2, rotulo: '> 4 anos em diálise ou comorbidade moderada (1 CCM*)' },
      { pontos: 3, rotulo: 'Comorbidades múltiplas graves (≥ 2 CCM*)' }
    ]
  },
  {
    key: 'item6',
    numero: 6,
    secao: 'B',
    secaoTitulo: 'B) EXAME FÍSICO (CONFORME CRITÉRIOS DA AVALIAÇÃO SUBJETIVA GLOBAL)',
    titulo: 'Perda de gordura subcutânea',
    subtitulo: '(abaixo dos olhos, tríceps, bíceps, tórax)',
    autoSource: 'manual',
    opcoes: [
      { pontos: 0, rotulo: 'Sem alteração' },
      { pontos: 1, rotulo: 'Leve' },
      { pontos: 2, rotulo: 'Moderada' },
      { pontos: 3, rotulo: 'Grave' }
    ]
  },
  {
    key: 'item7',
    numero: 7,
    secao: 'B',
    secaoTitulo: 'B) EXAME FÍSICO (CONFORME CRITÉRIOS DA AVALIAÇÃO SUBJETIVA GLOBAL)',
    titulo: 'Sinais de perda muscular',
    subtitulo: '(têmporas, clavícula, escápula, costelas, quadríceps, joelho, interósseo)',
    autoSource: 'manual',
    opcoes: [
      { pontos: 0, rotulo: 'Sem alteração' },
      { pontos: 1, rotulo: 'Leve' },
      { pontos: 2, rotulo: 'Moderada' },
      { pontos: 3, rotulo: 'Grave' }
    ]
  },
  {
    key: 'item8',
    numero: 8,
    secao: 'C',
    secaoTitulo: 'C) ÍNDICE ANTROPOMÉTRICO',
    titulo: 'Índice de Massa Corporal — IMC',
    subtitulo: '(kg/m²)',
    autoSource: 'imc',
    opcoes: [
      { pontos: 0, rotulo: '≥ 20,0' },
      { pontos: 1, rotulo: '18,0 – 19,9' },
      { pontos: 2, rotulo: '16,0 – 17,9' },
      { pontos: 3, rotulo: '< 16,0' }
    ]
  },
  {
    key: 'item9',
    numero: 9,
    secao: 'D',
    secaoTitulo: 'D) PARÂMETROS LABORATORIAIS',
    titulo: 'Albumina sérica',
    subtitulo: '(g/dL)',
    autoSource: 'lis_albumina',
    opcoes: [
      { pontos: 0, rotulo: '≥ 4,0' },
      { pontos: 1, rotulo: '3,5 – 3,9' },
      { pontos: 2, rotulo: '3,0 – 3,4' },
      { pontos: 3, rotulo: '< 3,0' }
    ]
  },
  {
    key: 'item10',
    numero: 10,
    secao: 'D',
    secaoTitulo: 'D) PARÂMETROS LABORATORIAIS',
    titulo: 'Capacidade total de ligação do ferro — TIBC',
    subtitulo: '(mg/dL)',
    autoSource: 'lis_tibc',
    opcoes: [
      { pontos: 0, rotulo: '≥ 250' },
      { pontos: 1, rotulo: '200 – 249' },
      { pontos: 2, rotulo: '150 – 199' },
      { pontos: 3, rotulo: '< 150' }
    ]
  }
];

export const MIS_GUIA_GORDURA_SUBCUTANEA = [
  {
    regiao: 'Abaixo dos olhos',
    normal: 'Área levemente abaulada',
    leveModerada: 'Aparência algo encovada, leves olheiras',
    grave: 'Aparência fundo/encovada, depressão, olheiras marcadas'
  },
  {
    regiao: 'Tríceps',
    normal: 'Grande espaço entre os dedos ao pinçar',
    leveModerada: 'Alguma espessura, pele frouxa',
    grave: 'Pouquíssimo espaço ou os dedos se tocam'
  },
  {
    regiao: 'Tórax / costelas / flancos',
    normal: 'Tórax cheio; costelas não aparecem; crista ilíaca discreta',
    leveModerada: 'Costelas visíveis, sem depressões marcadas; crista ilíaca algo proeminente',
    grave: 'Depressão evidente entre costelas; crista ilíaca muito proeminente'
  }
];

export const MIS_GUIA_MASSA_MUSCULAR = [
  {
    regiao: 'Têmporas',
    normal: 'Músculo bem definido',
    leveModerada: 'Depressão leve',
    grave: 'Encovamento e depressão acentuada'
  },
  {
    regiao: 'Clavícula',
    normal: 'Não visível em homens; pode aparecer em mulheres, sem proeminência',
    leveModerada: 'Alguma proeminência',
    grave: 'Proeminente e destacada'
  },
  {
    regiao: 'Ombros / acrômio',
    normal: 'Contorno arredondado',
    leveModerada: 'Perda do contorno; acrômio levemente saliente',
    grave: 'Formato quadrado; ossos proeminentes'
  },
  {
    regiao: 'Escápula / costelas',
    normal: 'Ossos não proeminentes; sem depressões',
    leveModerada: 'Depressões leves em alguns pontos',
    grave: 'Ossos proeminentes com depressões importantes'
  },
  {
    regiao: 'Joelho / quadríceps',
    normal: 'Massa preservada',
    leveModerada: 'Depressão leve',
    grave: 'Joelho proeminente, depressão medial grave'
  }
];

export const EMPTY_MIS_SCORES = {
  item1: null,
  item2: null,
  item3: null,
  item4: null,
  item5: null,
  item6: null,
  item7: null,
  item8: null,
  item9: null,
  item10: null
};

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
  sexo: '',
  dataInicioDialise: '',
  tempoDialise: '',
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
  alteracaoPeso3a6m: '',

  // Sintomas e Sinais Clínicos
  apetite: '',
  mastigacao: '',
  degluticao: '',
  funcionamentoIntestinal: '',
  funcionamentoIntestinalOutro: '',
  nauseasVomitos: '',
  feridasLesoesPele: '',
  capacidadeFuncional: '',

  // Hábitos e Consumo Alimentar
  responsavelPreparo: '',
  numeroRefeicoesDia: '',
  bebidasHabituais: '',
  consumoLiquidosMlDia: '',
  habitosAlimentaresRelevantes: '',
  consumoFrequente: [],
  consumoFrequenteOutro: '',

  // Escore MIS (Kalantar-Zadeh et al., 2001)
  misScores: { ...EMPTY_MIS_SCORES },
  misTotal: null,
  misPreenchidos: 0,
  misClassificacao: '',
  misLabAlbumina: '',
  misLabAlbuminaData: '',
  misLabTibc: '',
  misLabTibcData: '',

  // Campos Exclusivos da Gestão Nutricional (Modo Editável)
  condutaNutricional: '',
  responsavelTecnico: '',
  crnResponsavel: '',
  statusAcompanhamento: 'Triagem',
  origemPreenchimento: 'nutricao', // 'nutricao' (clínica) ou 'paciente' (link externo)
  createdAt: '',
  updatedAt: ''
};

// ============================================================
// Helpers de Mapeamento Automático do Cadastro de Pacientes
// ============================================================

export function mapPatientTreatmentToOption(raw = '') {
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return '';
  if (s.includes('DPI') || s.includes('INTERMITENTE')) return 'Diálise Peritoneal Intermitente – DPI';
  if (s === 'DP' || s.includes('PERITONEAL')) return 'Diálise Peritoneal – DP';
  if (s === 'HD' || s.includes('HEMOD')) return 'Hemodiálise – HD';
  return TIPOS_TRATAMENTO.includes(raw) ? raw : '';
}

export function mapPatientRoomToOption(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (SALAS_TRATAMENTO.includes(s)) return s;
  const match = s.match(/([123])/);
  if (match) return `Sala 0${match[1]}`;
  return '';
}

export function mapPatientShiftToOption(shift = '', frequency = '') {
  const sh = String(shift || '').trim().toLowerCase();
  const fr = String(frequency || '').trim().toLowerCase();
  if (!sh) return '';
  if (ESCALAS_TURNO.includes(shift)) return shift;

  let turnoNum = '';
  if (sh.includes('1')) turnoNum = '1º turno';
  else if (sh.includes('2')) turnoNum = '2º turno';
  else if (sh.includes('3')) turnoNum = '3º turno';
  if (!turnoNum) return '';

  const isTqs = fr.includes('ter') || fr.includes('qui') || fr.includes('sab') || fr.includes('sáb') || sh.includes('ter');
  const isSqs = fr.includes('seg') || fr.includes('qua') || fr.includes('sex') || sh.includes('seg');

  if (isTqs) return `${turnoNum} – Terça / Quinta / Sábado`;
  if (isSqs) return `${turnoNum} – Segunda / Quarta / Sexta`;
  return '';
}

function parseFlexDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) {
    const d = new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function calcularIdade(birthDate) {
  const d = parseFlexDate(birthDate);
  if (!d) return '';
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return age >= 0 && age <= 130 ? age : '';
}

export function calcularTempoDialise(admissionDate) {
  const d = parseFlexDate(admissionDate);
  if (!d) return { anos: null, meses: null, texto: '', misItem5Base: null };
  const today = new Date();
  let totalMonths = (today.getFullYear() - d.getFullYear()) * 12 + (today.getMonth() - d.getMonth());
  if (today.getDate() < d.getDate()) totalMonths--;
  if (totalMonths < 0) return { anos: null, meses: null, texto: '', misItem5Base: null };

  const anos = Math.floor(totalMonths / 12);
  const meses = totalMonths % 12;
  let texto = '';
  if (anos === 0) texto = `${meses} ${meses === 1 ? 'mês' : 'meses'}`;
  else if (meses === 0) texto = `${anos} ${anos === 1 ? 'ano' : 'anos'}`;
  else texto = `${anos}a ${meses}m`;

  const misItem5Base = anos < 1 ? 0 : (anos <= 4 ? 1 : 2);
  return { anos, meses, texto, misItem5Base };
}

export function formatShortDateBr(raw) {
  const d = parseFlexDate(raw);
  if (!d) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

// ============================================================
// Cálculos Decimais, IMC & Consumo Frequente
// ============================================================

export function parseDecimalPt(value) {
  if (value === null || value === undefined || value === '') return NaN;
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  const cleaned = String(value)
    .replace(/\s+/g, '')
    .replace(/[^0-9.,-]/g, '');
  if (!cleaned) return NaN;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const num = parseFloat(normalized);
  return Number.isFinite(num) ? num : NaN;
}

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

export function normalizeConsumoFrequente(val) {
  if (Array.isArray(val)) {
    return val.map(v => String(v || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val.split(',').map(v => v.trim()).filter(Boolean);
  }
  return [];
}

// ============================================================
// Pontuação Automática do Escore MIS (Itens 1–10)
// ============================================================

export function pontuarMisImc(imc) {
  const n = parseDecimalPt(imc);
  if (!Number.isFinite(n) || n <= 5 || n > 90) return null;
  if (n >= 20.0) return 0;
  if (n >= 18.0) return 1;
  if (n >= 16.0) return 2;
  return 3;
}

export function pontuarMisAlbumina(alb) {
  const n = parseDecimalPt(alb);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n >= 4.0) return 0;
  if (n >= 3.5) return 1;
  if (n >= 3.0) return 2;
  return 3;
}

export function pontuarMisTibc(tibc) {
  const n = parseDecimalPt(tibc);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n >= 250) return 0;
  if (n >= 200) return 1;
  if (n >= 150) return 2;
  return 3;
}

// Extrai Albumina e CTLF/TIBC mais recentes de uma lista de sessões laboratoriais LIS
export function extractLatestMisLabs(exams = []) {
  const sorted = [...(Array.isArray(exams) ? exams : [])].sort((a, b) =>
    String(b?.date || '').localeCompare(String(a?.date || ''))
  );
  let albumin = null;
  let albuminDate = '';
  let ironBindingCapacity = null;
  let tibcDate = '';

  for (const ex of sorted) {
    if (albumin === null && ex?.albumin !== null && ex?.albumin !== undefined && ex?.albumin !== '') {
      const n = parseDecimalPt(ex.albumin);
      if (Number.isFinite(n) && n > 0) {
        albumin = n;
        albuminDate = ex.date || '';
      }
    }
    if (
      ironBindingCapacity === null &&
      ex?.ironBindingCapacity !== null &&
      ex?.ironBindingCapacity !== undefined &&
      ex?.ironBindingCapacity !== ''
    ) {
      const n = parseDecimalPt(ex.ironBindingCapacity);
      if (Number.isFinite(n) && n > 0) {
        ironBindingCapacity = n;
        tibcDate = ex.date || '';
      }
    }
    if (albumin !== null && ironBindingCapacity !== null) break;
  }

  return { albumin, albuminDate, ironBindingCapacity, tibcDate };
}

function isScoreSet(v) {
  return v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
}

export function sugerirMisDeAnamnese(formData = {}, latestLab = null, patientInfo = null, { overwrite = false } = {}) {
  const current = { ...EMPTY_MIS_SCORES, ...(formData.misScores || {}) };
  const next = { ...current };

  const setIf = (key, val, alwaysOverwriteWhenAuto = false) => {
    if (val === null || val === undefined || !Number.isFinite(Number(val))) return;
    if (overwrite || alwaysOverwriteWhenAuto || !isScoreSet(next[key])) {
      next[key] = Number(val);
    }
  };

  // Item 1: Alteração no peso seco (3-6m)
  const wIdx = OPCOES_ALTERACAO_PESO_MIS.indexOf(formData.alteracaoPeso3a6m);
  if (wIdx >= 0) setIf('item1', wIdx);

  // Item 2: Ingestão alimentar (estimado pelo apetite)
  if (formData.apetite === 'Normal' || formData.apetite === 'Aumentado') setIf('item2', 0);
  else if (formData.apetite === 'Irregular') setIf('item2', 1);
  else if (formData.apetite === 'Reduzido') setIf('item2', 2);

  // Item 3: Sintomas gastrointestinais
  const hasDiarreia = formData.funcionamentoIntestinal === 'Diarréia';
  const hasNausea = formData.nauseasVomitos === 'Sim';
  if (hasDiarreia && hasNausea) setIf('item3', 3);
  else if (hasDiarreia || hasNausea) setIf('item3', 2);
  else if (formData.apetite === 'Reduzido' || formData.apetite === 'Irregular') setIf('item3', 1);
  else if (formData.funcionamentoIntestinal || formData.nauseasVomitos || formData.apetite) setIf('item3', 0);

  // Item 4: Capacidade funcional
  const cIdx = OPCOES_CAPACIDADE_FUNCIONAL_MIS.indexOf(formData.capacidadeFuncional);
  if (cIdx >= 0) setIf('item4', cIdx);

  // Item 5: Baseado no tempo em diálise (sem CCMs — profissional pode elevar se houver CCM)
  const tempoInfo = calcularTempoDialise(patientInfo?.admissionDate || formData.dataInicioDialise);
  if (tempoInfo.misItem5Base !== null) {
    setIf('item5', tempoInfo.misItem5Base);
  }

  // Item 8: IMC (automático sempre que vazio ou overwrite)
  const s8 = pontuarMisImc(formData.imc);
  if (s8 !== null) setIf('item8', s8, false);

  // Item 9: Albumina sérica (LIS)
  const albVal = latestLab?.albumin ?? formData.misLabAlbumina;
  const s9 = pontuarMisAlbumina(albVal);
  if (s9 !== null) setIf('item9', s9, false);

  // Item 10: TIBC / CTLF (LIS)
  const tibcVal = latestLab?.ironBindingCapacity ?? formData.misLabTibc;
  const s10 = pontuarMisTibc(tibcVal);
  if (s10 !== null) setIf('item10', s10, false);

  return next;
}

export function calcularEscoreMis(misScores = {}) {
  let total = 0;
  let preenchidos = 0;
  for (let i = 1; i <= 10; i++) {
    const v = misScores?.[`item${i}`];
    if (isScoreSet(v)) {
      const n = Math.min(3, Math.max(0, Number(v)));
      total += n;
      preenchidos++;
    }
  }

  if (preenchidos === 0) {
    return {
      total: null,
      preenchidos: 0,
      completo: false,
      emRisco: false,
      nivel: 'pendente',
      rotulo: 'Pendente',
      cor: '#64748b'
    };
  }

  const completo = preenchidos === 10;
  if (total <= 5) {
    return { total, preenchidos, completo, emRisco: false, nivel: 'adequado', rotulo: 'Adequado (≤ 5)', cor: '#059669' };
  }
  if (total <= 7) {
    return { total, preenchidos, completo, emRisco: true, nivel: 'atencao', rotulo: 'Atenção (6–7)', cor: '#d97706' };
  }
  return { total, preenchidos, completo, emRisco: true, nivel: 'risco', rotulo: 'Risco (> 7)', cor: '#dc2626' };
}

// ============================================================
// Avaliação de Alertas & Resumo para KPIs (.MULTI > Nutrição)
// ============================================================

export function calcularAlertasNutricionais(a = {}) {
  const alertas = [];

  const mis = calcularEscoreMis(a.misScores);
  const misScore = mis.total !== null ? mis.total : (isScoreSet(a.misTotal) ? Number(a.misTotal) : null);
  if (misScore !== null && misScore > 5) {
    alertas.push({
      tipo: 'mis',
      rotulo: `MIS ${misScore}/30`,
      gravidade: misScore >= 8 ? 'critica' : 'alta'
    });
  }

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

  let misAvaliados = 0;
  let misRisco = 0;
  let misSum = 0;
  const misMap = {
    'Adequado (0–5)': 0,
    'Atenção (6–7)': 0,
    'Risco (≥ 8)': 0,
    'Pendente': 0
  };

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

    const misInfo = calcularEscoreMis(a.misScores);
    const misScore = misInfo.total !== null ? misInfo.total : (isScoreSet(a.misTotal) ? Number(a.misTotal) : null);
    if (misScore !== null) {
      misAvaliados++;
      misSum += misScore;
      if (misScore > 5) misRisco++;
      if (misScore <= 5) misMap['Adequado (0–5)']++;
      else if (misScore <= 7) misMap['Atenção (6–7)']++;
      else misMap['Risco (≥ 8)']++;
    } else {
      misMap['Pendente']++;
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

  const misDist = Object.entries(misMap)
    .filter(([, count]) => count > 0)
    .map(([label, count]) => ({ label, count }));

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
    misAvaliados,
    misRisco,
    misMedio: misAvaliados > 0 ? (misSum / misAvaliados).toFixed(1) : '-',
    misDist,
    apetiteDist: sortDistMap(apetiteMap, 6),
    imcDist: sortDistMap(imcMap, 6),
    intestinoDist: sortDistMap(intestinoMap, 6),
    consumoDist: sortDistMap(consumoMap, 6)
  };
}
