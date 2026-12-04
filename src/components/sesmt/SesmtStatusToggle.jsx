import React from 'react';

const VARIANT_COLORS = {
  C: { bg: '#10b981', color: '#ffffff' },
  CONFORME: { bg: '#10b981', color: '#ffffff' },
  NC: { bg: '#ef4444', color: '#ffffff' },
  NAO_CONFORME: { bg: '#ef4444', color: '#ffffff' },
  NA: { bg: '#64748b', color: '#ffffff' }
};

/**
 * Padronização visual dos botões Conforme / N/C / N/A em todas as rotinas do módulo SESMT.
 */
export default function SesmtStatusToggle({
  value,
  onChange,
  options = [
    { value: 'C', label: 'C' },
    { value: 'NC', label: 'N/C' }
  ],
  compact = false,
  fullWidth = false
}) {
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: compact ? '3px' : '6px',
      width: fullWidth ? '100%' : 'auto'
    }}>
      {options.map(opt => {
        const isActive = value === opt.value;
        const activeTheme = VARIANT_COLORS[opt.value] || VARIANT_COLORS.C;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            title={opt.title || opt.label}
            style={{
              flex: fullWidth ? 1 : 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              padding: compact ? '0.24rem 0.45rem' : fullWidth ? '0.6rem 0.75rem' : '0.32rem 0.7rem',
              minWidth: compact ? '30px' : fullWidth ? undefined : '42px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: isActive ? activeTheme.bg : '#f1f5f9',
              color: isActive ? activeTheme.color : '#64748b',
              fontSize: compact ? '0.7rem' : fullWidth ? '0.84rem' : '0.75rem',
              fontWeight: 800,
              cursor: 'pointer',
              transition: 'all 0.12s ease',
              whiteSpace: 'nowrap'
            }}
          >
            {opt.icon || null}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

