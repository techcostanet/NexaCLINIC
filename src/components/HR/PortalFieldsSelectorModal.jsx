import React, { useState, useEffect } from 'react';
import { X, SlidersHorizontal, Check, Copy, Save, RotateCcw, RefreshCw } from 'lucide-react';
import {
  PORTAL_UPDATE_GROUPS,
  PORTAL_FIELD_PRESETS,
  DEFAULT_PORTAL_UPDATE_FIELDS,
  sanitizePortalFieldIds
} from '../../utils/portalUpdateFieldsConfig';
import { savePortalUpdateFieldsConfig } from '../../services/firebase/mealService';

const SCOPES = [
  { id: 'all', label: 'Todas' },
  { id: 'betim', label: 'Betim' },
  { id: 'taguatinga', label: 'Taguatinga' }
];

export default function PortalFieldsSelectorModal({
  isOpen,
  onClose,
  config,
  initialUnitId = 'all',
  currentUser,
  onSaved
}) {
  const [scope, setScope] = useState('all');
  const [draftDefault, setDraftDefault] = useState(DEFAULT_PORTAL_UPDATE_FIELDS);
  const [draftByUnit, setDraftByUnit] = useState({});
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const initScope = initialUnitId === 'betim' || initialUnitId === 'taguatinga' ? initialUnitId : 'all';
    setScope(initScope);
    setDraftDefault(
      Array.isArray(config?.defaultFields)
        ? sanitizePortalFieldIds(config.defaultFields)
        : [...DEFAULT_PORTAL_UPDATE_FIELDS]
    );
    const nextByUnit = {};
    if (config?.byUnit && typeof config.byUnit === 'object') {
      Object.entries(config.byUnit).forEach(([k, v]) => {
        if (Array.isArray(v)) nextByUnit[k] = sanitizePortalFieldIds(v);
      });
    }
    setDraftByUnit(nextByUnit);
    setFeedback('');
    setCopied(false);
  }, [isOpen, config, initialUnitId]);

  if (!isOpen) return null;

  const isCustomForUnit = scope !== 'all' && Array.isArray(draftByUnit[scope]);
  const activeList = scope === 'all'
    ? draftDefault
    : (isCustomForUnit ? draftByUnit[scope] : draftDefault);

  const setActiveList = (nextFields) => {
    const clean = sanitizePortalFieldIds(nextFields);
    if (scope === 'all') {
      setDraftDefault(clean);
    } else {
      setDraftByUnit(prev => ({ ...prev, [scope]: clean }));
    }
  };

  const toggleField = (fieldId) => {
    if (activeList.includes(fieldId)) {
      setActiveList(activeList.filter(id => id !== fieldId));
    } else {
      setActiveList([...activeList, fieldId]);
    }
  };

  const toggleGroup = (group) => {
    const ids = group.fields.map(f => f.id);
    const allSelected = ids.every(id => activeList.includes(id));
    if (allSelected) {
      setActiveList(activeList.filter(id => !ids.includes(id)));
    } else {
      setActiveList([...activeList, ...ids]);
    }
  };

  const handleResetUnitToDefault = () => {
    if (scope === 'all') {
      setDraftDefault([...DEFAULT_PORTAL_UPDATE_FIELDS]);
      return;
    }
    setDraftByUnit(prev => {
      const next = { ...prev };
      delete next[scope];
      return next;
    });
  };

  const portalUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://nexa-index.web.app'}/portal`;

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(portalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback('');
    try {
      const saved = await savePortalUpdateFieldsConfig({
        defaultFields: draftDefault,
        byUnit: draftByUnit,
        updatedBy: currentUser?.name || currentUser?.email || 'RH'
      });
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      console.error('Erro ao salvar campos do portal:', err);
      setFeedback(err?.message || 'Erro ao salvar configuração.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.iconBox}>
              <SlidersHorizontal size={20} color="#4f46e5" />
            </div>
            <div>
              <h2 style={styles.title}>Campos</h2>
              <p style={styles.subtitle}>Escolha quais campos o colaborador atualiza no Portal da Empresa</p>
            </div>
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn} title="Fechar">
            <X size={18} />
          </button>
        </div>

        {/* Scope selector + link */}
        <div style={styles.topControls}>
          <div style={styles.scopeTabs}>
            {SCOPES.map(sc => {
              const active = scope === sc.id;
              const hasOverride = sc.id !== 'all' && Array.isArray(draftByUnit[sc.id]);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScope(sc.id)}
                  style={{
                    ...styles.scopeBtn,
                    ...(active ? styles.scopeBtnActive : {})
                  }}
                >
                  {sc.label}
                  {hasOverride ? <span style={styles.overrideDot} title="Configuração própria" /> : null}
                </button>
              );
            })}
          </div>

          <div style={styles.linkBar}>
            <span style={styles.linkText}>{portalUrl}</span>
            <button type="button" onClick={handleCopyUrl} style={styles.copyBtn}>
              {copied ? <Check size={13} color="#15803d" /> : <Copy size={13} />}
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>

        {/* Status hint + presets */}
        <div style={styles.presetRow}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {PORTAL_FIELD_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setActiveList(preset.fields)}
                style={styles.presetBtn}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {scope !== 'all' && (
              <span style={{ fontSize: '11.5px', color: isCustomForUnit ? '#4338ca' : '#64748b', fontWeight: 600 }}>
                {isCustomForUnit ? 'Própria' : 'Padrão'}
              </span>
            )}
            <button
              type="button"
              onClick={handleResetUnitToDefault}
              style={styles.resetBtn}
              title={scope === 'all' ? 'Restaurar padrão inicial' : 'Herdar configuração de Todas'}
            >
              <RotateCcw size={13} /> Padrão
            </button>
          </div>
        </div>

        {feedback && (
          <div style={styles.errorBox}>{feedback}</div>
        )}

        {/* Groups grid */}
        <div style={styles.groupsGrid}>
          {PORTAL_UPDATE_GROUPS.map(group => {
            const ids = group.fields.map(f => f.id);
            const selectedCount = ids.filter(id => activeList.includes(id)).length;
            const allSelected = selectedCount === ids.length;
            return (
              <div key={group.id} style={styles.groupCard}>
                <div style={styles.groupHead}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group)}
                    style={styles.groupToggleBtn}
                  >
                    <span style={{
                      ...styles.miniCheck,
                      background: allSelected ? '#4f46e5' : selectedCount > 0 ? '#c7d2fe' : '#ffffff',
                      borderColor: selectedCount > 0 ? '#4f46e5' : '#cbd5e1'
                    }}>
                      {allSelected ? <Check size={11} color="#fff" strokeWidth={3} /> : null}
                    </span>
                    <span style={styles.groupTitle}>{group.label}</span>
                  </button>
                  <span style={styles.groupCount}>{selectedCount}/{ids.length}</span>
                </div>

                <div style={styles.fieldsList}>
                  {group.fields.map(field => {
                    const checked = activeList.includes(field.id);
                    return (
                      <label
                        key={field.id}
                        style={{
                          ...styles.fieldChip,
                          borderColor: checked ? '#a5b4fc' : '#e2e8f0',
                          background: checked ? '#eef2ff' : '#ffffff',
                          color: checked ? '#312e81' : '#475569'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleField(field.id)}
                          style={{ accentColor: '#4f46e5', width: '15px', height: '15px', margin: 0, cursor: 'pointer' }}
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <span style={{ fontSize: '12.5px', color: '#475569', fontWeight: 700 }}>
            {activeList.length} campos selecionados
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={onClose} style={styles.btnSecondary}>
              Cancelar
            </button>
            <button type="button" disabled={saving} onClick={handleSave} style={styles.btnPrimary}>
              {saving ? <RefreshCw size={15} className="spin" /> : <Save size={15} />}
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    padding: '16px'
  },
  modal: {
    background: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '820px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    padding: '20px 22px',
    gap: '14px',
    overflow: 'hidden',
    boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.28)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '12px',
    borderBottom: '1px solid #f1f5f9'
  },
  iconBox: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    background: '#eef2ff',
    border: '1px solid #c7d2fe',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  title: { margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' },
  subtitle: { margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' },
  closeBtn: { background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' },
  topControls: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap'
  },
  scopeTabs: {
    display: 'inline-flex',
    background: '#f1f5f9',
    padding: '4px',
    borderRadius: '10px',
    gap: '4px'
  },
  scopeBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 14px',
    borderRadius: '7px',
    border: 'none',
    background: 'transparent',
    color: '#475569',
    fontSize: '12.5px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  scopeBtnActive: {
    background: '#4f46e5',
    color: '#ffffff',
    boxShadow: '0 1px 3px rgba(79, 70, 229, 0.28)'
  },
  overrideDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: '#f59e0b'
  },
  linkBar: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '9px',
    padding: '5px 8px 5px 12px',
    maxWidth: '100%'
  },
  linkText: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#4338ca',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  copyBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 8px',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    background: '#ffffff',
    color: '#334155',
    fontSize: '11.5px',
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  presetRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap'
  },
  presetBtn: {
    padding: '5px 10px',
    borderRadius: '999px',
    border: '1px solid #cbd5e1',
    background: '#ffffff',
    color: '#334155',
    fontSize: '11.5px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  resetBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '5px 10px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    background: '#f8fafc',
    color: '#475569',
    fontSize: '11.5px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  errorBox: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '12.5px',
    fontWeight: 600
  },
  groupsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '12px',
    overflowY: 'auto',
    paddingRight: '2px'
  },
  groupCard: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  groupHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #e2e8f0',
    paddingBottom: '6px'
  },
  groupToggleBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    border: 'none',
    background: 'transparent',
    padding: 0,
    cursor: 'pointer'
  },
  miniCheck: {
    width: '16px',
    height: '16px',
    borderRadius: '4px',
    border: '1.5px solid',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  groupTitle: {
    fontSize: '12px',
    fontWeight: 800,
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },
  groupCount: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#64748b'
  },
  fieldsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  fieldChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '7px 10px',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    paddingTop: '12px',
    borderTop: '1px solid #f1f5f9',
    flexWrap: 'wrap'
  },
  btnSecondary: {
    padding: '9px 16px',
    borderRadius: '9px',
    border: '1px solid #cbd5e1',
    background: '#f8fafc',
    color: '#334155',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '9px 18px',
    borderRadius: '9px',
    border: 'none',
    background: '#4f46e5',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer'
  }
};
