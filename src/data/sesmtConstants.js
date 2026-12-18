/**
 * Constantes e Mapeamentos do Módulo SESMT (Segurança e Medicina do Trabalho)
 * Nex-Ai CLINIC
 */

export const SESMT_SECTORS = [
  'D.P',
  'Salão 1',
  'Salão 2',
  'Salão 3',
  'Hemodiálise Externa',
  'Bloco Cirúrgico',
  'Reuso',
  'Sala Amarela',
  'Recepção',
  'Recepção 2',
  'Copa',
  'Lavatório',
  'Consultórios',
  'Ambulatório',
  'Corredor Central',
  'Osmose',
  'Manutenção'
];

export const DEFAULT_SECTOR_EMAILS = {
  'osmose': { email1: 'manutencao@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'manutenção': { email1: 'manutencao@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'manutencao': { email1: 'manutencao@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'subestação': { email1: 'ti@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'subestacao': { email1: 'ti@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'subestação de energia': { email1: 'ti@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'geradores': { email1: 'ti@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'gerador': { email1: 'ti@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'lavatório': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'lavatorio': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'recepção 2': { email1: 'atendimento@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'recepcao 2': { email1: 'atendimento@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'consultórios': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'consultorios': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'salão 1': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'salao 1': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'salão 2': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'salao 2': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'salão 3': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'salao 3': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'd.p': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'diálise peritoneal': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'dialise peritoneal': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'hemodiálise externa': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'hemodialise externa': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'bloco cirúrgico': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'bloco cirurgico': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'reuso': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'sala amarela': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'recepção': { email1: 'recepcao@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'recepcao': { email1: 'recepcao@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'copa': { email1: 'nutricao@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'ambulatório': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'ambulatorio': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' },
  'corredor central': { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' }
};

export const getSectorDefaultEmails = (sectorName) => {
  if (!sectorName) return { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' };
  const clean = sectorName.trim().toLowerCase();
  return DEFAULT_SECTOR_EMAILS[clean] || { email1: 'coordenfermagembetim@dialize.com.br', email2: 'sesmtbetim@dialize.com.br' };
};

export const DEFAULT_SESMT_TABS_CONFIG = {
  dashboard: true,
  equipamentos: true,
  epi: true,
  residuos: true,
  copa: false,        // Desativada por padrão na configuração da empresa
  extintores: true,
  hidrantes: true,
  subestacao: true,   // Checklist Semanal – Subestação de Energia
  geradores: true,    // Manutenção Preventiva dos Geradores
  historico: true,
  exams: false        // Desativada por padrão na configuração da empresa
};

export const SESMT_TABS_LIST = [
  { id: 'dashboard', label: 'Dashboard', desc: 'Indicadores gerais e gráficos do SESMT' },
  { id: 'equipamentos', label: 'Equipamentos', desc: 'Cadastro e controle de extintores e hidrantes' },
  { id: 'epi', label: 'EPI', desc: 'Checklist diário de EPI e segurança' },
  { id: 'residuos', label: 'Resíduos', desc: 'Vistoria diária de lixo infectante (PGRSS)' },
  { id: 'copa', label: 'Copa', desc: 'Boas práticas sanitárias da copa' },
  { id: 'extintores', label: 'Extintores', desc: 'Inspeção semanal de extintores' },
  { id: 'hidrantes', label: 'Hidrantes', desc: 'Inspeção semanal de hidrantes' },
  { id: 'subestacao', label: 'Subestação', desc: 'Checklist semanal da Subestação de Energia' },
  { id: 'geradores', label: 'Geradores', desc: 'Manutenção preventiva semanal dos geradores' },
  { id: 'historico', label: 'Histórico', desc: 'Consulta, impressão e auditoria de inspeções' },
  { id: 'exams', label: 'Exames', desc: 'Controle de exames ocupacionais (ASO)' }
];

export const SUBSTATION_CHECKLIST_SECTIONS = [
  {
    id: 'seguranca_acesso',
    title: 'SEGURANÇA E ACESSO',
    items: [
      { id: 'portoes_cercas', label: 'Portões e cercas em bom estado e trancados' },
      { id: 'sinalizacao_seguranca', label: 'Sinalização de segurança visível e legível' },
      { id: 'iluminacao_emergencia', label: 'Iluminação de emergência funcional' },
      { id: 'epi_epc', label: 'EPI e EPC em bom estado' },
      { id: 'local_limpo', label: 'Local limpo/organizado, sem obstrução de passagem' }
    ]
  },
  {
    id: 'equipamentos_eletricos',
    title: 'EQUIPAMENTOS ELÉTRICOS',
    items: [
      { id: 'transformadores', label: 'Transformadores sem vazamentos ou ruídos anormais' },
      { id: 'disjuntores_chaves', label: 'Disjuntores e chaves seccionadoras sem sinais de superaquecimento' },
      { id: 'paineis_controle', label: 'Painéis de controle limpos e com cabos organizados' }
    ]
  },
  {
    id: 'condicoes_ambientais',
    title: 'CONDIÇÕES AMBIENTAIS',
    items: [
      { id: 'ausencia_umidade', label: 'Ausência de água, umidade excessiva ou poeira acumulada' },
      { id: 'ventilacao_adequada', label: 'Ventilação adequada (natural ou forçada)' },
      { id: 'temperatura_ambiente', label: 'Temperatura ambiente dentro dos limites operacionais' }
    ]
  },
  {
    id: 'combate_incendio',
    title: 'SISTEMA DE COMBATE A INCÊNDIO',
    items: [
      { id: 'extintores_local', label: 'Extintores no local, com carga e validade em dia' },
      { id: 'acesso_desobstruido', label: 'Acesso desobstruído aos equipamentos de emergência' },
      { id: 'rotas_fuga', label: 'Sinalização de rotas de fuga visível' }
    ]
  },
  {
    id: 'aterramento_continuidade',
    title: 'ATERRAMENTO E CONTINUIDADE',
    items: [
      { id: 'conexoes_aterramento', label: 'Conexões de aterramento firmes e sem corrosão' },
      { id: 'oxidacoes_barramentos', label: 'Sem sinais de oxidações nos barramentos' }
    ]
  }
];

export const GENERATOR_CHECKLIST_SECTIONS = [
  {
    id: 'eletrica',
    title: 'ELÉTRICA',
    items: [
      { id: 'quadros_eletricos_inst', label: 'Verificação de quadros elétricos' },
      { id: 'iluminacao_interna_externa', label: 'Verificação de iluminação interna/externa' },
      { id: 'tomadas_baixa_tensao', label: 'Verificação de tomadas internas de baixa tensão' },
      { id: 'quadros_gerais', label: 'Verificação de quadros Gerais' }
    ]
  },
  {
    id: 'civil',
    title: 'CIVIL',
    items: [
      { id: 'telhado_calhas_dutos', label: 'Verificar telhado/calhas e dutos' },
      { id: 'pintura_interna_externa', label: 'Verificar pintura interna e externa' },
      { id: 'realizar_limpeza', label: 'Realizar limpeza' }
    ]
  },
  {
    id: 'gerador_1',
    title: 'GERADOR 1',
    items: [
      { id: 'vibracoes_anormais', label: 'Verificar vibrações anormais' },
      { id: 'limpeza_gerador', label: 'Verificar limpeza' },
      { id: 'cabos_bateria', label: 'Verificar cabos de bateria' },
      { id: 'carga_bateria', label: 'Verificar carga de bateria' },
      { id: 'quadros_eletricos_ger', label: 'Verificar quadros elétricos' },
      { id: 'nivel_combustivel', label: 'Verificar nível do combustível' },
      { id: 'nivel_agua', label: 'Verificar nível de água' },
      { id: 'oleo_motor', label: 'Verificar óleo do motor' },
      { id: 'comandos_operacao', label: 'Testar comandos de operação' }
    ]
  },
  {
    id: 'combate_incendio',
    title: 'SISTEMA DE COMBATE A INCÊNDIO',
    items: [
      { id: 'extintores_local', label: 'Extintores no local, com carga e validade em dia' },
      { id: 'acesso_desobstruido', label: 'Acesso desobstruído aos equipamentos de emergência' },
      { id: 'rotas_fuga', label: 'Sinalização de rotas de fuga visível' }
    ]
  }
];

export const DEFAULT_GENERATOR_SPECS = {
  equipmentCode: 'Gerador CNVN',
  model: 'CUMMINS GT41250UQ72 C250 D6',
  kva: '313 KVA / 250 KW',
  liters: '400 LITROS',
  autonomy: 'Autonomia de 8 horas'
};

