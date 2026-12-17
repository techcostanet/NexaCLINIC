// Cargos e Setores Padronizados para o NexaHR
// Regras: 1 palavra apenas, primeira letra maiúscula, ordem alfabética estrita

export const STANDARD_ROLES = [
  'Administrador',
  'Administrativo',
  'Almoxarife',
  'Analista',
  'Assistente',
  'Atendente',
  'Auxiliar',
  'Biomédico',
  'Comprador',
  'Coordenador',
  'Copeiro',
  'Diretor',
  'Enfermeiro',
  'Engenheiro',
  'Estagiário',
  'Estoquista',
  'Farmacêutico',
  'Faturista',
  'Fisioterapeuta',
  'Gerente',
  'Higienista',
  'Líder',
  'Manutenção',
  'Médico',
  'Motorista',
  'Nefrologista',
  'Nutricionista',
  'Plantonista',
  'Psicólogo',
  'Recepcionista',
  'Secretária',
  'Supervisor',
  'Técnico'
].sort((a, b) => a.localeCompare(b, 'pt-BR'));

export const STANDARD_SECTORS = [
  { id: 'administracao', name: 'Administração', description: 'Diretoria e Gestão Administrativa' },
  { id: 'almoxarifado', name: 'Almoxarifado', description: 'Almoxarifado Central' },
  { id: 'ambulatorio', name: 'Ambulatório', description: 'Ambulatório e Consultórios' },
  { id: 'atendimento', name: 'Atendimento', description: 'Atendimento ao Paciente' },
  { id: 'ccih', name: 'CCIH', description: 'Controle de Infecção Hospitalar' },
  { id: 'cirurgico', name: 'Cirúrgico', description: 'Bloco Cirúrgico e Acessos' },
  { id: 'clinica', name: 'Clínica', description: 'Área Clínica Geral' },
  { id: 'cme', name: 'CME', description: 'Central de Material e Esterilização' },
  { id: 'commissions', name: 'Comissões', description: 'Comissões Clínicas e CCIH' },
  { id: 'compras', name: 'Compras', description: 'Compras e Suprimentos' },
  { id: 'consultorios', name: 'Consultórios', description: 'Consultórios Clínicos e Médicos' },
  { id: 'copa', name: 'Copa', description: 'Copa e Serviços de Alimentação' },
  { id: 'cta', name: 'CTA', description: 'Central de Terapia e Apoio' },
  { id: 'diretoria', name: 'Diretoria', description: 'Diretoria Geral' },
  { id: 'dml', name: 'DML', description: 'Depósito de Material de Limpeza' },
  { id: 'enfermagem', name: 'Enfermagem', description: 'Equipe e Coordenação de Enfermagem' },
  { id: 'engenharia', name: 'Engenharia', description: 'Engenharia Clínica' },
  { id: 'estoque', name: 'Estoque', description: 'Controle de Estoque e Logística' },
  { id: 'farmacia', name: 'Farmácia', description: 'Farmácia Clínica e Hospitalar' },
  { id: 'faturamento', name: 'Faturamento', description: 'Faturamento e APACs' },
  { id: 'financeiro', name: 'Financeiro', description: 'Financeiro e Controladoria' },
  { id: 'fisioterapia', name: 'Fisioterapia', description: 'Fisioterapia e Reabilitação' },
  { id: 'hemodialise', name: 'Hemodiálise', description: 'Salões de Hemodiálise' },
  { id: 'higienizacao', name: 'Higienização', description: 'Higienização e Limpeza' },
  { id: 'laboratorio', name: 'Laboratório', description: 'Laboratório Clínico e Análises' },
  { id: 'lavatorio', name: 'Lavatório', description: 'Lavatórios e Assepsia' },
  { id: 'manutencao', name: 'Manutenção', description: 'Manutenção Predial e Equipamentos' },
  { id: 'medica', name: 'Médico', description: 'Corpo Clínico e Nefrologia' },
  { id: 'multiprofissional', name: 'Multiprofissional', description: 'Equipe Multiprofissional Integrada' },
  { id: 'nutricao', name: 'Nutrição', description: 'Nutrição Clínica' },
  { id: 'osmose', name: 'Osmose', description: 'Tratamento de Água (ETA / Osmose)' },
  { id: 'ouvidoria', name: 'Ouvidoria', description: 'Ouvidoria e Experiência do Paciente' },
  { id: 'peritoneal', name: 'Peritoneal', description: 'Diálise Peritoneal (DP)' },
  { id: 'portaria', name: 'Portaria', description: 'Portaria e Controle de Acesso' },
  { id: 'psicologia', name: 'Psicologia', description: 'Psicologia Clínica' },
  { id: 'qualidade', name: 'Qualidade', description: 'Qualidade e Auditoria' },
  { id: 'recepcao', name: 'Recepção', description: 'Recepção e Cadastro' },
  { id: 'reuso', name: 'Reuso', description: 'Reúso de Dialisadores' },
  { id: 'rh', name: 'RH', description: 'Recursos Humanos e DP' },
  { id: 'secretaria', name: 'Secretaria', description: 'Secretaria Executiva e Apoio Administrativo' },
  { id: 'sesmt', name: 'SESMT', description: 'Segurança e Medicina do Trabalho' },
  { id: 'social', name: 'Social', description: 'Serviço Social' },
  { id: 'subestacao', name: 'Subestação', description: 'Subestação e Geradores' },
  { id: 'ti', name: 'TI', description: 'Tecnologia da Informação e CPD' }
].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

// Espaços físicos e áreas operacionais extras usados em Compras, TI, Manutenção e Chamados
const EXTRA_CLINIC_OPERATIONAL_AREAS = [
  { id: 'acesso_externo', name: 'Acesso Externo' },
  { id: 'area_tecnica', name: 'Área Técnica' },
  { id: 'bloco_cirurgico', name: 'Bloco Cirúrgico' },
  { id: 'corredor_central', name: 'Corredor Central' },
  { id: 'hemodialise_externa', name: 'Hemodiálise Externa' },
  { id: 'posto_enfermagem', name: 'Posto de Enfermagem' },
  { id: 'recepcao_2', name: 'Recepção 2' },
  { id: 'sala_amarela', name: 'Sala Amarela' },
  { id: 'sala_maquinas', name: 'Sala de Máquinas' },
  { id: 'sala_servidores', name: 'Sala de Servidores' },
  { id: 'salao_1', name: 'Salão 1' },
  { id: 'salao_2', name: 'Salão 2' },
  { id: 'salao_3', name: 'Salão 3' }
];

export const CLINIC_ALL_SECTORS = [
  { id: 'geral', name: 'Geral', description: 'Uso Geral da Clínica' },
  ...([...STANDARD_SECTORS, ...EXTRA_CLINIC_OPERATIONAL_AREAS]
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')))
];

export const CLINIC_SECTOR_NAMES = CLINIC_ALL_SECTORS.map(s => s.name);

export const normalizeSingleWord = (val) => {
  if (!val) return '';
  const trimmed = String(val).trim();
  const upper = trimmed.toUpperCase();
  if (upper === 'RH' || upper === 'SESMT' || upper === 'TI' || upper === 'DP') {
    return upper;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('copeir') || lower.includes('copa')) return 'Copeiro';
  if (lower.includes('enferm')) return 'Enfermeiro';
  if (lower.includes('médic') || lower.includes('medic')) return 'Médico';
  if (lower.includes('técnic') || lower.includes('tecnic')) return 'Técnico';
  if (lower.includes('recep')) return 'Recepcionista';
  if (lower.includes('secret')) return 'Secretária';
  if (lower.includes('admin') || lower.includes('auxiliar admin')) return 'Administrativo';
  if (lower.includes('nutri')) return 'Nutricionista';
  if (lower.includes('psico')) return 'Psicólogo';
  if (lower.includes('farma')) return 'Farmacêutico';
  if (lower.includes('fatur')) return 'Faturista';
  if (lower.includes('manuten')) return 'Manutenção';
  if (lower.includes('limpez') || lower.includes('higien')) return 'Higienista';
  if (lower.includes('almox')) return 'Almoxarife';
  if (lower.includes('compr')) return 'Comprador';
  if (lower.includes('social')) return 'Social';
  if (lower.includes('geren')) return 'Gerente';
  if (lower.includes('diret')) return 'Diretor';
  if (lower.includes('superv')) return 'Supervisor';
  if (lower.includes('auxiliar')) return 'Auxiliar';
  if (lower.includes('atendente')) return 'Atendente';
  if (lower.includes('analista')) return 'Analista';
  if (lower.includes('assistente')) return 'Assistente';

  const firstWord = trimmed.split(/[\s/_\-()]+/)[0];
  if (!firstWord) return '';
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
};

export const normalizeSectorName = (val) => {
  if (!val) return '';
  const trimmed = String(val).trim();
  const upper = trimmed.toUpperCase();
  if (upper === 'RH' || upper === 'SESMT' || upper === 'TI' || upper === 'DP' || upper === 'CME' || upper === 'CTA' || upper === 'CCIH' || upper === 'DML') {
    return upper;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('copa')) return 'Copa';
  if (lower.includes('hemod')) return 'Hemodiálise';
  if (lower.includes('periton') || lower.includes('dp')) return 'Peritoneal';
  if (lower.includes('médic') || lower.includes('medic') || lower.includes('corpo')) return 'Médico';
  if (lower.includes('enferm')) return 'Enfermagem';
  if (lower.includes('farmac') || lower.includes('almox')) return 'Farmácia';
  if (lower.includes('estoq')) return 'Estoque';
  if (lower.includes('recep') || lower.includes('atend')) return 'Recepção';
  if (lower.includes('secret')) return 'Secretaria';
  if (lower.includes('fatur') || lower.includes('apac')) return 'Faturamento';
  if (lower.includes('engenh')) return 'Engenharia';
  if (lower.includes('manut')) return 'Manutenção';
  if (lower.includes('qualid') || lower.includes('bi')) return 'Qualidade';
  if (lower.includes('comiss') || lower.includes('ccih')) return 'Comissões';
  if (lower.includes('multi')) return 'Multiprofissional';
  if (lower.includes('psico')) return 'Psicologia';
  if (lower.includes('nutri')) return 'Nutrição';
  if (lower.includes('fisio')) return 'Fisioterapia';
  if (lower.includes('social')) return 'Social';
  if (lower.includes('laborat')) return 'Laboratório';
  if (lower.includes('reus') || lower.includes('reús')) return 'Reuso';
  if (lower.includes('osmos') || lower.includes('eta')) return 'Osmose';
  if (lower.includes('cirurg') || lower.includes('cirúrg')) return 'Cirúrgico';
  if (lower.includes('lavat')) return 'Lavatório';
  if (lower.includes('subest') || lower.includes('gerador')) return 'Subestação';
  if (lower.includes('portar')) return 'Portaria';
  if (lower.includes('ouvid')) return 'Ouvidoria';
  if (lower.includes('rh') || lower.includes('humano')) return 'RH';
  if (lower.includes('financ') || lower.includes('control')) return 'Financeiro';
  if (lower.includes('compr') || lower.includes('suprim')) return 'Compras';
  if (lower.includes('sesmt') || lower.includes('seguran')) return 'SESMT';
  if (lower.includes('ti') || lower.includes('informát') || lower.includes('cpd')) return 'TI';
  if (lower.includes('higien') || lower.includes('limpez')) return 'Higienização';
  if (lower.includes('diret') || lower.includes('admin')) return 'Administração';

  const firstWord = trimmed.split(/[\s/_\-()]+/)[0];
  if (!firstWord) return '';
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
};
