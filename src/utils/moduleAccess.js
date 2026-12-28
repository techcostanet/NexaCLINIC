export const SYSTEM_MODULES = [
  {
    id: 'assist',
    permKey: 'assist',
    label: 'Assistencial',
    legacyAllowedRoles: ['admin', 'nursing', 'commission', 'professional', 'clinical', 'doctor', 'receptionist', 'rh', 'sesmt', 'secretary']
  },
  {
    id: 'medical',
    permKey: 'medical',
    label: 'Médico',
    legacyAllowedRoles: ['admin', 'nursing', 'commission', 'professional', 'clinical', 'doctor']
  },
  {
    id: 'reception',
    permKey: 'reception',
    label: 'Recepção',
    legacyAllowedRoles: ['admin', 'professional', 'receptionist', 'secretary']
  },
  {
    id: 'clinical',
    permKey: 'clinical',
    label: 'Clínico',
    legacyAllowedRoles: ['admin', 'professional', 'clinical', 'doctor']
  },
  {
    id: 'stock',
    permKey: 'stock',
    label: 'Estoque',
    legacyAllowedRoles: ['admin', 'professional', 'stock_keeper']
  },
  {
    id: 'maintenance',
    permKey: 'maintenance',
    label: 'Manutenção',
    universalDefault: true,
    legacyAllowedRoles: ['admin', 'professional', 'technician', 'rh', 'doctor']
  },
  {
    id: 'quality',
    permKey: 'index',
    label: 'Qualidade',
    legacyAllowedRoles: ['admin', 'professional', 'rh', 'financial']
  },
  {
    id: 'hr',
    permKey: 'hr',
    label: 'RH',
    legacyAllowedRoles: ['admin', 'rh']
  },
  {
    id: 'finance',
    permKey: 'finance',
    label: 'Financeiro',
    legacyAllowedRoles: ['admin', 'financial']
  },
  {
    id: 'apac',
    permKey: 'apac',
    label: 'Faturamento',
    legacyAllowedRoles: ['admin', 'financial', 'receptionist', 'secretary']
  },
  {
    id: 'calendar',
    permKey: 'calendar',
    label: 'Agenda',
    legacyAllowedRoles: ['admin', 'nursing', 'commission', 'professional', 'clinical', 'doctor', 'receptionist', 'secretary']
  },
  {
    id: 'purchasing',
    permKey: 'purchasing',
    label: 'Compras',
    legacyAllowedRoles: ['admin', 'professional', 'rh', 'receptionist', 'secretary']
  },
  {
    id: 'requisitions',
    permKey: 'requisitions',
    label: 'Enfermagem',
    legacyAllowedRoles: ['admin', 'nursing', 'commission', 'nurse_tech', 'professional', 'clinical', 'doctor', 'technician']
  },
  {
    id: 'reuse',
    permKey: 'reuse',
    label: 'Reuso',
    legacyAllowedRoles: ['admin', 'nursing', 'commission', 'nurse_tech', 'professional', 'clinical', 'doctor']
  },
  {
    id: 'multi',
    permKey: 'multi',
    label: 'Multidisciplinar',
    legacyAllowedRoles: ['admin', 'professional', 'clinical', 'social_service', 'psychology', 'nutrition', 'nursing', 'commission', 'doctor']
  },
  {
    id: 'commissions',
    permKey: 'commissions',
    label: 'Comissões',
    legacyAllowedRoles: ['admin', 'commission', 'doctor', 'clinical']
  },
  {
    id: 'sesmt',
    permKey: 'sesmt',
    label: 'SESMT',
    legacyAllowedRoles: ['admin', 'rh', 'technician', 'sesmt']
  },
  {
    id: 'config',
    permKey: 'config',
    label: 'Configurações',
    legacyAllowedRoles: ['admin']
  }
];

export function getModulePermKey(moduleId) {
  return moduleId === 'quality' ? 'index' : moduleId;
}

export function getModuleMeta(moduleId) {
  return SYSTEM_MODULES.find((m) => m.id === moduleId || m.permKey === moduleId) || null;
}

export function normalizeUserRole(role) {
  if (!role) return 'reception';
  if (role === 'rh' || role === 'hr') return 'hr';
  if (role === 'receptionist') return 'reception';
  if (role === 'professional') return 'clinical';
  return role;
}

export function resolveUserProfileConfig(userOrRole, profiles = []) {
  const rawRole = typeof userOrRole === 'string'
    ? userOrRole
    : (userOrRole?.role || 'reception');
  const isRhRole = rawRole === 'rh' || rawRole === 'hr';
  const normalized = normalizeUserRole(rawRole);

  return (profiles || []).find((p) => (
    p.id === rawRole ||
    p.id === normalized ||
    (isRhRole && (p.id === 'hr' || p.id === 'rh'))
  )) || null;
}

export function getBaseModuleAccess(user, profiles = [], modId) {
  const mod = getModuleMeta(modId);
  const resolvedId = mod ? mod.id : modId;
  const permKey = mod ? mod.permKey : getModulePermKey(modId);

  // Módulo de Manutenção (NexaSERVICE) é universal por padrão
  if (resolvedId === 'maintenance') return true;

  const userRole = user?.role || 'reception';
  // Admin sempre visualiza todos os módulos por padrão
  if (userRole === 'admin') return true;

  const isRhRole = userRole === 'rh' || userRole === 'hr';
  const normalizedUserRole = normalizeUserRole(userRole);
  const userProfileConfig = resolveUserProfileConfig(userRole, profiles);

  // Matriz RBAC dinâmica tem prioridade sobre allowedSectors legado
  if (userProfileConfig && userProfileConfig.permissions && userProfileConfig.permissions[permKey] !== undefined) {
    return userProfileConfig.permissions[permKey] !== 'none';
  }

  // Restrições legadas por setor no objeto do usuário
  if (user?.allowedSectors && Array.isArray(user.allowedSectors)) {
    const modSector = resolvedId === 'hr' ? 'rh'
      : resolvedId === 'quality' ? 'qualidade'
      : resolvedId === 'stock' ? 'estoque'
      : resolvedId === 'purchasing' ? 'compras'
      : resolvedId === 'clinical' ? 'medica'
      : resolvedId === 'finance' ? 'faturamento'
      : resolvedId === 'reception' ? 'recepcao'
      : resolvedId;

    if (user.allowedSectors.length > 0 && !user.allowedSectors.includes('all') && !user.allowedSectors.includes('admin')) {
      if (isRhRole) {
        return resolvedId === 'hr' || resolvedId === 'quality' || resolvedId === 'maintenance';
      }
      return user.allowedSectors.includes(modSector);
    }
  }

  if (isRhRole) {
    return resolvedId === 'hr' || resolvedId === 'quality' || resolvedId === 'maintenance';
  }

  if (mod && Array.isArray(mod.legacyAllowedRoles)) {
    return mod.legacyAllowedRoles.includes(userRole) || mod.legacyAllowedRoles.includes(normalizedUserRole);
  }

  return true;
}

export function getModuleOverrideValue(user, modId) {
  const overrides = user?.moduleOverrides;
  if (!overrides || typeof overrides !== 'object') return null;

  const mod = getModuleMeta(modId);
  const resolvedId = mod ? mod.id : modId;
  const permKey = mod ? mod.permKey : getModulePermKey(modId);

  const raw = overrides[permKey] !== undefined ? overrides[permKey] : overrides[resolvedId];
  if (raw === undefined || raw === null) return null;

  if (raw === false || raw === 'none' || raw === 'deny') return 'none';
  if (raw === true || raw === 'write' || raw === 'allow') return 'write';
  if (raw === 'read') return 'read';
  return null;
}

export function hasUserModuleAccess(user, profiles = [], modId) {
  const overrideVal = getModuleOverrideValue(user, modId);
  if (overrideVal === 'none') return false;
  if (overrideVal === 'write' || overrideVal === 'read') return true;

  return getBaseModuleAccess(user, profiles, modId);
}

export function sanitizeModuleOverridesForProfile(overrides, userOrRole, profiles = []) {
  if (!overrides || typeof overrides !== 'object') return {};

  const baseUser = typeof userOrRole === 'string'
    ? { role: userOrRole }
    : { ...(userOrRole || {}), moduleOverrides: {} };

  const clean = {};
  for (const mod of SYSTEM_MODULES) {
    const raw = overrides[mod.permKey] !== undefined ? overrides[mod.permKey] : overrides[mod.id];
    if (raw === undefined || raw === null) continue;

    let normalizedOverride = null;
    if (raw === false || raw === 'none' || raw === 'deny') normalizedOverride = 'none';
    else if (raw === true || raw === 'write' || raw === 'allow' || raw === 'read') normalizedOverride = raw === 'read' ? 'read' : 'write';

    if (!normalizedOverride) continue;

    const baseAllowed = getBaseModuleAccess(baseUser, profiles, mod.id);
    if (normalizedOverride === 'none' && baseAllowed) {
      clean[mod.permKey] = 'none';
    } else if ((normalizedOverride === 'write' || normalizedOverride === 'read') && !baseAllowed) {
      clean[mod.permKey] = normalizedOverride;
    }
  }
  return clean;
}

export function summarizeUserModuleOverrides(user, profiles = []) {
  const added = [];
  const removed = [];
  let activeCount = 0;

  for (const mod of SYSTEM_MODULES) {
    const baseAllowed = getBaseModuleAccess(user, profiles, mod.id);
    const effectiveAllowed = hasUserModuleAccess(user, profiles, mod.id);
    if (effectiveAllowed) activeCount += 1;

    if (!baseAllowed && effectiveAllowed) {
      added.push(mod);
    } else if (baseAllowed && !effectiveAllowed) {
      removed.push(mod);
    }
  }

  return {
    added,
    removed,
    activeCount,
    totalCount: SYSTEM_MODULES.length
  };
}

