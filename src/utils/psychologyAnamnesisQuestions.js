// ============================================================
// Catálogo Oficial de Perguntas e Opções da Avaliação Psicológica
// Extraído e padronizado a partir do Google Forms oficial:
// "RELATÓRIO DE AVALIAÇÃO E CONDUTA DA PSICOLOGIA"
// ============================================================

import {
  ESCALAS_TURNO,
  OPCOES_SIM_NAO,
  cleanCpfDigits,
  formatCpf,
  isValidCpf
} from './socialAnamnesisQuestions.js';

export {
  ESCALAS_TURNO,
  OPCOES_SIM_NAO,
  cleanCpfDigits,
  formatCpf,
  isValidCpf
};

export const TIPOS_TRATAMENTO_PSICO = [
  'Hemodiálise - HD',
  'Diálise Peritoneal - DP',
  'Conservador'
];

export const OPCOES_SENTIMENTO_2_SEMANAS = [
  'Bem, na maior parte do tempo',
  'Triste ou desanimado(a)',
  'Ansioso(a) ou preocupado(a)',
  'Irritado(a) ou estressado(a)',
  'Cansado(a) ou sem disposição',
  'Não sei dizer'
];

export const OPCOES_ESTADO_EMOCIONAL = [
  'Muito bom',
  'Bom',
  'Regular',
  'Ruim',
  'Muito ruim'
];

export const OPCOES_SONO = [
  'Bom',
  'Regular',
  'Ruim',
  'Muito ruim'
];

export const OPCOES_FREQUENCIA_ANSIEDADE = [
  'Nunca',
  'Raramente',
  'Às vezes',
  'Frequentemente',
  'Sempre'
];

export const OPCOES_SIGNIFICADO_HD = [
  'É um tratamento necessário para continuar vivendo.',
  'Medo do futuro e do que pode acontecer.',
  'A sensação de que minha vida chegou ao fim.',
  'Ainda estou aprendendo a aceitar o tratamento.'
];

export const OPCOES_MAIS_DIFICIL = [
  'Ficar muitas horas na máquina.',
  'Lidar com as limitações físicas e os sintomas.',
  'Ter que seguir uma alimentação e restrições de líquidos.',
  'Aceitar a necessidade do tratamento.',
  'As mudanças na minha rotina.'
];

export const OPCOES_APOIO_DIA_A_DIA = [
  'Sim, tenho apoio da minha família.',
  'Sim, tenho apoio de amigos ou vizinhos.',
  'Tenho poucas pessoas com quem posso contar.',
  'Não tenho ninguém para me ajudar.'
];

export const OPCOES_FALTA_APOIO = [
  'Não.',
  'Sim, sinto falta de apoio com frequência.',
  'Sim, sinto falta de apoio em quase tudo.'
];

export const OPCOES_SUBSTANCIA_ILICITA = [
  'Sim',
  'Não',
  'Não gostaria de informar.'
];

export const OPCOES_ASSUNTO_PSICOLOGA = [
  'Ansiedade, preocupação ou medo.',
  'Tristeza ou desânimo.',
  'Dificuldades do dia a dia.',
  'Dificuldades para aceitar ou lidar com a hemodiálise.',
  'Problemas familiares ou relacionamentos.',
  'Não sinto necessidade de atendimento no momento.',
  'Jogos on-line',
  'Dificuldade financeira',
  'Outros assunto.'
];

export const OPCOES_STATUS_PSICO = [
  'Triagem',
  'Em Acompanhamento',
  'Prioritário',
  'Concluído'
];

export const INITIAL_PSYCHOLOGY_ANAMNESE = {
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

  // Tratamento
  tipoTratamento: '',
  escalaTurno: '',

  // Estado Emocional e Sintomas
  comoTemSeSentido: '',
  estadoEmocionalAtual: '',
  sono: '',
  afetouAutoestima: '',
  ansiedadeFrequencia: '',

  // Vivência da Doença Renal e Rede de Apoio
  significadoHemodialise: [],
  dificuldadesTratamento: [],
  apoioDiaADia: '',
  faltaApoio: '',

  // Histórico Clínico, Hábitos e Demanda de Atendimento
  acompanhamentoPsicologoAnterior: '',
  acompanhamentoPsiquiatraAnterior: '',
  usaMedicacoesHumorSonoAnsiedade: '',
  usoBebidaAlcoolica: '',
  fuma: '',
  usoSubstanciaIlicita: '',
  gostariaConversarPsicologa: '',
  assuntoConversaPsicologa: '',

  // Campos Exclusivos da Gestão Psicológica (Modo Editável)
  condutaPsicologica: '',
  parecerTecnico: '',
  responsavelTecnico: '',
  crpResponsavel: '',
  statusAcompanhamento: 'Triagem',
  origemPreenchimento: 'psicologia', // 'psicologia' (clínica) ou 'paciente' (link externo /psicologia)
  createdAt: '',
  updatedAt: ''
};

// Normaliza campos de múltipla seleção garantindo sempre array de strings
export function normalizeMultiChoiceArray(val) {
  if (Array.isArray(val)) {
    return val.map(v => String(v || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val.split(',').map(v => v.trim()).filter(Boolean);
  }
  return [];
}

// Avaliação rápida de alertas e prioridade psicológica
export function calcularAlertasPsicologicos(a = {}) {
  const alertas = [];
  const significados = normalizeMultiChoiceArray(a.significadoHemodialise);

  if (significados.includes('A sensação de que minha vida chegou ao fim.')) {
    alertas.push({ tipo: 'desesperanca', rotulo: 'Desesperança', gravidade: 'critica' });
  }

  if (a.estadoEmocionalAtual === 'Muito ruim') {
    alertas.push({ tipo: 'emocional', rotulo: 'Emocional Crítico', gravidade: 'critica' });
  } else if (a.estadoEmocionalAtual === 'Ruim') {
    alertas.push({ tipo: 'emocional', rotulo: 'Emocional Ruim', gravidade: 'alta' });
  }

  if (
    a.comoTemSeSentido === 'Triste ou desanimado(a)' ||
    a.comoTemSeSentido === 'Ansioso(a) ou preocupado(a)' ||
    a.comoTemSeSentido === 'Irritado(a) ou estressado(a)'
  ) {
    alertas.push({ tipo: 'humor', rotulo: 'Sofrimento Psíquico', gravidade: 'alta' });
  }

  if (a.ansiedadeFrequencia === 'Sempre') {
    alertas.push({ tipo: 'ansiedade', rotulo: 'Ansiedade Contínua', gravidade: 'critica' });
  } else if (a.ansiedadeFrequencia === 'Frequentemente') {
    alertas.push({ tipo: 'ansiedade', rotulo: 'Ansiedade Frequente', gravidade: 'alta' });
  }

  if (a.sono === 'Muito ruim' || a.sono === 'Ruim') {
    alertas.push({ tipo: 'sono', rotulo: 'Sono Alterado', gravidade: 'media' });
  }

  if (a.afetouAutoestima === 'Sim') {
    alertas.push({ tipo: 'autoestima', rotulo: 'Autoestima', gravidade: 'media' });
  }

  if (
    a.apoioDiaADia === 'Não tenho ninguém para me ajudar.' ||
    a.faltaApoio === 'Sim, sinto falta de apoio em quase tudo.' ||
    a.faltaApoio === 'Sim, sinto falta de apoio com frequência.'
  ) {
    alertas.push({ tipo: 'apoio', rotulo: 'Falta Apoio', gravidade: 'alta' });
  }

  if (a.gostariaConversarPsicologa === 'Sim') {
    alertas.push({ tipo: 'solicitacao', rotulo: 'Solicitou Psicóloga', gravidade: 'alta' });
  }

  if (a.usoSubstanciaIlicita === 'Sim') {
    alertas.push({ tipo: 'substancia', rotulo: 'Substância', gravidade: 'media' });
  }

  return alertas;
}

// ============================================================
// Resumo e Distribuições para KPIs & Cards Analíticos (.MULTI > Psicologia)
// ============================================================

function sortDistMap(mapObj, limit = 6) {
  return Object.entries(mapObj)
    .filter(([label]) => Boolean(label))
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function calcularResumoPsicologia(anamneses = []) {
  const list = Array.isArray(anamneses) ? anamneses : [];
  const total = list.length;

  let vinculados = 0;
  let viaLink = 0;
  let prioritarios = 0;
  let solicitouAtendimento = 0;
  let ansiedadeFrequente = 0;
  let sonoAlterado = 0;
  let faltaApoio = 0;

  const emocionalMap = {};
  const sonoMap = {};
  const apoioMap = {};
  const assuntoMap = {};

  list.forEach((a) => {
    const als = calcularAlertasPsicologicos(a);
    const hasLink = Boolean(a.patientLinked || a.patientId);
    if (hasLink) vinculados++;
    if (a.origemPreenchimento === 'paciente') viaLink++;

    if (
      a.statusAcompanhamento === 'Prioritário' ||
      als.some(x => x.gravidade === 'critica' || x.gravidade === 'alta')
    ) {
      prioritarios++;
    }
    if (a.gostariaConversarPsicologa === 'Sim') solicitouAtendimento++;
    if (a.ansiedadeFrequencia === 'Frequentemente' || a.ansiedadeFrequencia === 'Sempre') {
      ansiedadeFrequente++;
    }
    if (a.sono === 'Ruim' || a.sono === 'Muito ruim') sonoAlterado++;
    if (
      a.apoioDiaADia === 'Não tenho ninguém para me ajudar.' ||
      a.faltaApoio === 'Sim, sinto falta de apoio com frequência.' ||
      a.faltaApoio === 'Sim, sinto falta de apoio em quase tudo.'
    ) {
      faltaApoio++;
    }

    const emKey = a.estadoEmocionalAtual || 'Não informado';
    emocionalMap[emKey] = (emocionalMap[emKey] || 0) + 1;

    const snKey = a.sono || 'Não informado';
    sonoMap[snKey] = (sonoMap[snKey] || 0) + 1;

    const apKey = a.apoioDiaADia || 'Não informado';
    apoioMap[apKey] = (apoioMap[apKey] || 0) + 1;

    const asKey = a.assuntoConversaPsicologa || 'Não informado';
    assuntoMap[asKey] = (assuntoMap[asKey] || 0) + 1;
  });

  return {
    total,
    vinculados,
    pendentesVinculo: Math.max(0, total - vinculados),
    viaLink,
    prioritarios,
    solicitouAtendimento,
    ansiedadeFrequente,
    sonoAlterado,
    faltaApoio,
    emocionalDist: sortDistMap(emocionalMap, 6),
    sonoDist: sortDistMap(sonoMap, 6),
    apoioDist: sortDistMap(apoioMap, 6),
    assuntosDist: sortDistMap(assuntoMap, 6)
  };
}

