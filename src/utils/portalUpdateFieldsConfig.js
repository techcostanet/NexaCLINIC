// Configuração compartilhada dos campos de atualização cadastral do Portal da Empresa (/portal)
// Rótulos estritamente concisos (1 palavra) conforme .agents/AGENTS.md

export const PORTAL_UPDATE_GROUPS = [
  {
    id: 'pessoais',
    label: 'Pessoais',
    fields: [
      { id: 'birthDate', label: 'Nascimento' },
      { id: 'gender', label: 'Gênero' },
      { id: 'motherName', label: 'Mãe' },
      { id: 'cns', label: 'CNS' }
    ]
  },
  {
    id: 'documento',
    label: 'Documento',
    fields: [
      { id: 'docType', label: 'Documento' },
      { id: 'rg', label: 'Número' },
      { id: 'rgIssuer', label: 'Órgão' },
      { id: 'rgUf', label: 'UF' },
      { id: 'rgIssueDate', label: 'Emissão' }
    ]
  },
  {
    id: 'endereco',
    label: 'Endereço',
    fields: [
      { id: 'addressType', label: 'Tipo' },
      { id: 'cep', label: 'CEP' },
      { id: 'streetType', label: 'Logradouro' },
      { id: 'address', label: 'Endereço' },
      { id: 'addressNumber', label: 'Número' },
      { id: 'addressComplement', label: 'Complemento' },
      { id: 'neighborhood', label: 'Bairro' },
      { id: 'city', label: 'Cidade' },
      { id: 'state', label: 'Estado' }
    ]
  },
  {
    id: 'contato',
    label: 'Contato',
    fields: [
      { id: 'phone', label: 'Celular' },
      { id: 'email', label: 'E-mail' }
    ]
  },
  {
    id: 'bancarios',
    label: 'Bancários',
    fields: [
      { id: 'bankAccountType', label: 'Tipo' },
      { id: 'bankName', label: 'Banco' },
      { id: 'bankAgency', label: 'Agência' },
      { id: 'bankAccount', label: 'Conta' },
      { id: 'pixKey', label: 'PIX' }
    ]
  }
];

export const PORTAL_UPDATE_FIELDS = PORTAL_UPDATE_GROUPS.flatMap(g =>
  g.fields.map(f => ({ ...f, groupId: g.id, groupLabel: g.label }))
);

export const ALL_PORTAL_UPDATE_FIELD_IDS = PORTAL_UPDATE_FIELDS.map(f => f.id);

// Padrão retrocompatível com os 19 campos originais de conta salário / atualização
export const DEFAULT_PORTAL_UPDATE_FIELDS = [
  'docType',
  'rg',
  'rgIssuer',
  'rgUf',
  'rgIssueDate',
  'addressType',
  'cep',
  'streetType',
  'address',
  'addressNumber',
  'addressComplement',
  'neighborhood',
  'phone',
  'email',
  'bankAccountType',
  'bankName',
  'bankAgency',
  'bankAccount',
  'pixKey'
];

export const PORTAL_FIELD_PRESETS = [
  { id: 'todos', label: 'Todos', fields: ALL_PORTAL_UPDATE_FIELD_IDS },
  { id: 'pessoais', label: 'Pessoais', fields: ['birthDate', 'gender', 'motherName', 'cns', 'docType', 'rg', 'rgIssuer', 'rgUf', 'rgIssueDate'] },
  { id: 'contato', label: 'Contato', fields: ['cep', 'streetType', 'address', 'addressNumber', 'addressComplement', 'neighborhood', 'city', 'state', 'phone', 'email'] },
  { id: 'bancarios', label: 'Bancários', fields: ['bankAccountType', 'bankName', 'bankAgency', 'bankAccount', 'pixKey'] },
  { id: 'limpar', label: 'Limpar', fields: [] }
];

export const sanitizePortalFieldIds = (list) => {
  if (!Array.isArray(list)) return [...DEFAULT_PORTAL_UPDATE_FIELDS];
  const valid = new Set(ALL_PORTAL_UPDATE_FIELD_IDS);
  return Array.from(new Set(list.filter(id => valid.has(id))));
};

export const resolvePortalFieldsForUnit = (config, unitId = 'all') => {
  if (!config || typeof config !== 'object') {
    return [...DEFAULT_PORTAL_UPDATE_FIELDS];
  }
  const normalizedUnit = String(unitId || 'all').trim().toLowerCase();
  if (normalizedUnit && normalizedUnit !== 'all' && config.byUnit && Array.isArray(config.byUnit[normalizedUnit])) {
    return sanitizePortalFieldIds(config.byUnit[normalizedUnit]);
  }
  if (Array.isArray(config.defaultFields)) {
    return sanitizePortalFieldIds(config.defaultFields);
  }
  return [...DEFAULT_PORTAL_UPDATE_FIELDS];
};

/**
 * Remove menções específicas de unidade (ex.: "Betim", "Taguatinga", "- MG", "- DF")
 * do nome da empresa para manter o Portal da Empresa multi-unidade.
 */
export const formatMultiUnitBrandName = (rawName) => {
  const original = String(rawName || '').trim();
  if (!original) return '';
  const cleaned = original
    .replace(/\b(unidade|filial)\b/gi, '')
    .replace(/\b(betim|taguatinga)\b/gi, '')
    .replace(/\s*[-–—/]\s*(mg|df)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–—•,]+|[\s\-–—•,]+$/g, '')
    .trim();
  return cleaned || original;
};
