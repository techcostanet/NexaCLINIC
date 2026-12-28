import React, { useMemo } from 'react';
import { Lock, RotateCcw, Plus, Minus, Check } from 'lucide-react';
import { SYSTEM_MODULES, getBaseModuleAccess, getModuleOverrideValue } from '../../utils/moduleAccess';

export default function UserModuleOverridesGrid({
  userRole,
  userBase = null,
  profiles = [],
  overrides = {},
  onChange,
  isEditingSelf = false,
  themeColor = '#8b5cf6',
  compact = false
}) {
  const effectiveBaseUser = useMemo(() => ({
    ...(userBase || {}),
    role: userRole || userBase?.role || 'reception',
    moduleOverrides: {}
  }), [userBase, userRole]);

  const items = useMemo(() => {
    return SYSTEM_MODULES.map((mod) => {
      const baseAllowed = getBaseModuleAccess(effectiveBaseUser, profiles, mod.id);
      const overrideVal = getModuleOverrideValue({ moduleOverrides: overrides }, mod.id);
      const effectiveAllowed = overrideVal === 'none'
        ? false
        : (overrideVal === 'write' || overrideVal === 'read')
        ? true
        : baseAllowed;

      let state = 'profile';
      if (!baseAllowed && effectiveAllowed) state = 'added';
      else if (baseAllowed && !effectiveAllowed) state = 'removed';

      return { mod, baseAllowed, effectiveAllowed, state };
    });
  }, [effectiveBaseUser, profiles, overrides]);

  const addedCount = items.filter((i) => i.state === 'added').length;
  const removedCount = items.filter((i) => i.state === 'removed').length;
  const activeCount = items.filter((i) => i.effectiveAllowed).length;
  const hasAnyOverride = addedCount > 0 || removedCount > 0;

  const handleToggle = (item) => {
    const { mod, baseAllowed, effectiveAllowed } = item;
    if (isEditingSelf && mod.permKey === 'config' && effectiveAllowed) {
      return;
    }

    const next = { ...(overrides || {}) };
    const nextAllowed = !effectiveAllowed;

    delete next[mod.id];
    if (nextAllowed === baseAllowed) {
      delete next[mod.permKey];
    } else if (nextAllowed && !baseAllowed) {
      next[mod.permKey] = 'write';
    } else {
      next[mod.permKey] = 'none';
    }

    onChange(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? '0.6rem' : '0.85rem' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.5rem',
        padding: compact ? '0.45rem 0.65rem' : '0.6rem 0.85rem',
        backgroundColor: 'var(--surface-muted, #f8fafc)',
        border: '1px solid var(--border-color, #e2e8f0)',
        borderRadius: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--text-primary)' }}>
            Ativos: {activeCount}/{SYSTEM_MODULES.length}
          </span>
          {addedCount > 0 && (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.2rem',
              padding: '0.15rem 0.45rem',
              borderRadius: '999px',
              fontSize: '0.7rem',
              fontWeight: '700',
              backgroundColor: '#ecfdf5',
              color: '#047857',
              border: '1px solid #a7f3d0'
            }}>
              <Plus size={11} /> {addedCount} {addedCount === 1 ? 'Extra' : 'Extras'}
            </span>
          )}
          {removedCount > 0 && (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.2rem',
              padding: '0.15rem 0.45rem',
              borderRadius: '999px',
              fontSize: '0.7rem',
              fontWeight: '700',
              backgroundColor: '#fff1f2',
              color: '#be123c',
              border: '1px solid #fecdd3'
            }}>
              <Minus size={11} /> {removedCount} {removedCount === 1 ? 'Removido' : 'Removidos'}
            </span>
          )}
          {!hasAnyOverride && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Padrão do perfil
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!hasAnyOverride}
          onClick={() => onChange({})}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.25rem 0.6rem',
            borderRadius: '6px',
            border: '1px solid var(--border-color, #cbd5e1)',
            backgroundColor: hasAnyOverride ? '#ffffff' : 'transparent',
            color: hasAnyOverride ? 'var(--text-primary)' : 'var(--text-muted)',
            fontSize: '0.72rem',
            fontWeight: '600',
            cursor: hasAnyOverride ? 'pointer' : 'not-allowed',
            opacity: hasAnyOverride ? 1 : 0.55
          }}
        >
          <RotateCcw size={12} />
          <span>Restaurar</span>
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: compact
          ? 'repeat(auto-fill, minmax(150px, 1fr))'
          : 'repeat(auto-fill, minmax(175px, 1fr))',
        gap: compact ? '0.45rem' : '0.6rem'
      }}>
        {items.map((item) => {
          const { mod, effectiveAllowed, state } = item;
          const locked = isEditingSelf && mod.permKey === 'config' && effectiveAllowed;

          let borderStyle = '1px solid var(--border-color, #e2e8f0)';
          let bg = '#ffffff';
          let badgeBg = '#f1f5f9';
          let badgeColor = '#475569';
          let badgeLabel = 'Perfil';

          if (state === 'added') {
            borderStyle = '1.5px solid #10b981';
            bg = '#ecfdf5';
            badgeBg = '#d1fae5';
            badgeColor = '#047857';
            badgeLabel = 'Extra';
          } else if (state === 'removed') {
            borderStyle = '1.5px dashed #f43f5e';
            bg = '#fff1f2';
            badgeBg = '#ffe4e6';
            badgeColor = '#be123c';
            badgeLabel = 'Removido';
          } else if (effectiveAllowed) {
            borderStyle = `1px solid ${themeColor}55`;
            bg = `${themeColor}0a`;
          } else {
            bg = 'var(--surface-muted, #f8fafc)';
          }

          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => handleToggle(item)}
              disabled={locked}
              title={locked ? 'Bloqueado para evitar perda do próprio acesso.' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.4rem',
                padding: compact ? '0.45rem 0.6rem' : '0.6rem 0.75rem',
                borderRadius: '8px',
                border: borderStyle,
                backgroundColor: bg,
                cursor: locked ? 'not-allowed' : 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                width: '100%'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                <span style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '4px',
                  flexShrink: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: effectiveAllowed
                    ? (state === 'added' ? '#10b981' : themeColor)
                    : '#ffffff',
                  border: effectiveAllowed
                    ? 'none'
                    : (state === 'removed' ? '1.5px solid #f43f5e' : '1.5px solid #cbd5e1'),
                  color: '#ffffff'
                }}>
                  {effectiveAllowed && <Check size={11} strokeWidth={3} />}
                </span>
                <span style={{
                  fontSize: compact ? '0.76rem' : '0.8rem',
                  fontWeight: effectiveAllowed ? '700' : '500',
                  color: effectiveAllowed ? 'var(--text-primary)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  textDecoration: state === 'removed' ? 'line-through' : 'none'
                }}>
                  {mod.label}
                </span>
              </div>

              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                fontSize: '0.64rem',
                fontWeight: '700',
                padding: '0.1rem 0.35rem',
                borderRadius: '999px',
                backgroundColor: badgeBg,
                color: badgeColor,
                flexShrink: 0
              }}>
                {locked ? <Lock size={10} /> : null}
                {badgeLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

