import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Plus, Search, ShieldCheck, AlertTriangle, AlertCircle,
  CheckCircle2, Bell, Edit, Trash2, Check, RefreshCw, KeyRound
} from 'lucide-react';
import { dbService } from '../../firebase';

const LICENSE_TYPES = [
  'Certificado A1',
  'Certificado A3',
  'Licença',
  'Domínio',
  'Garantia',
  'Contrato',
  'SSL',
  'Outro'
];

function getDaysRemaining(expiryDate) {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}/.test(String(expiryDate))) return null;
  const clean = String(expiryDate).slice(0, 10);
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const expMs = Date.parse(`${clean}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(expMs) || Number.isNaN(todayMs)) return null;
  return Math.round((expMs - todayMs) / 86400000);
}

function getExpiryStatus(item) {
  if (item.status === 'Cancelado') {
    return { key: 'cancelled', label: 'Cancelado', bg: '#f1f5f9', color: '#64748b', border: '#cbd5e1' };
  }
  const days = getDaysRemaining(item.expiryDate);
  if (days === null) return { key: 'ok', label: 'Vigente', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' };
  if (days < 0) return { key: 'expired', label: 'Vencido', bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5' };
  if (days <= 7) return { key: 'critical', label: 'Crítico', bg: '#ffedd5', color: '#c2410c', border: '#fdba74' };
  if (days <= 30) return { key: 'warning', label: 'Atenção', bg: '#fef3c7', color: '#b45309', border: '#fde68a' };
  return { key: 'ok', label: 'Vigente', bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' };
}

function formatBrDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return '—';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export default function ITLicensesModal({ isOpen, onClose, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('Todos');
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [alerting, setAlerting] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [form, setForm] = useState({
    name: '',
    type: 'Certificado A1',
    vendor: '',
    identifier: '',
    expiryDate: '',
    cost: '',
    responsible: '',
    notifyEmail: '',
    status: 'Ativo',
    notes: ''
  });

  useEffect(() => {
    if (isOpen) {
      loadItems();
    }
  }, [isOpen]);

  const showToast = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback({ text: '', type: '' }), 4500);
  };

  const loadItems = async () => {
    setLoading(true);
    try {
      const data = await dbService.getITLicenses?.();
      setItems(data || []);
    } catch (err) {
      console.error('Erro ao carregar licenças:', err);
      showToast('Erro ao carregar vencimentos.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const metrics = useMemo(() => {
    let expired = 0;
    let critical = 0;
    let warning = 0;
    let ok = 0;
    items.forEach(it => {
      const st = getExpiryStatus(it);
      if (st.key === 'expired') expired += 1;
      else if (st.key === 'critical') critical += 1;
      else if (st.key === 'warning') warning += 1;
      else if (st.key === 'ok') ok += 1;
    });
    return { total: items.length, expired, critical, warning, ok };
  }, [items]);

  const filteredItems = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return items.filter(it => {
      const matchSearch =
        !term ||
        (it.name || '').toLowerCase().includes(term) ||
        (it.vendor || '').toLowerCase().includes(term) ||
        (it.identifier || '').toLowerCase().includes(term) ||
        (it.responsible || '').toLowerCase().includes(term);
      const matchType = typeFilter === 'Todos' || it.type === typeFilter;
      return matchSearch && matchType;
    });
  }, [items, searchTerm, typeFilter]);

  if (!isOpen) return null;

  const handleOpenNew = () => {
    setEditingItem(null);
    setForm({
      name: '',
      type: 'Certificado A1',
      vendor: '',
      identifier: '',
      expiryDate: '',
      cost: '',
      responsible: '',
      notifyEmail: '',
      status: 'Ativo',
      notes: ''
    });
    setIsEditing(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name || '',
      type: item.type || 'Licença',
      vendor: item.vendor || '',
      identifier: item.identifier || '',
      expiryDate: String(item.expiryDate || '').slice(0, 10),
      cost: item.cost ? String(item.cost) : '',
      responsible: item.responsible || '',
      notifyEmail: item.notifyEmail || '',
      status: item.status || 'Ativo',
      notes: item.notes || ''
    });
    setIsEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.expiryDate) {
      showToast('Preencha nome e vencimento.', 'danger');
      return;
    }
    setSaving(true);
    try {
      await dbService.saveITLicense({
        ...(editingItem ? { id: editingItem.id, previousExpiryDate: editingItem.expiryDate } : {}),
        ...form,
        cost: Number(String(form.cost || 0).replace(',', '.')) || 0
      });
      setIsEditing(false);
      setEditingItem(null);
      await loadItems();
      onChanged?.();
      showToast('Registro salvo com sucesso!');
    } catch (err) {
      console.error('Erro ao salvar vencimento:', err);
      showToast('Erro ao salvar registro.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deseja realmente excluir este registro?')) return;
    try {
      await dbService.deleteITLicense(id);
      await loadItems();
      onChanged?.();
      showToast('Registro removido.');
    } catch (err) {
      console.error('Erro ao excluir licença:', err);
      showToast('Erro ao excluir registro.', 'danger');
    }
  };

  const handleSendAlerts = async () => {
    setAlerting(true);
    try {
      const res = await dbService.triggerItLicenseAlertsNow({ forceResend: true });
      if (res?.sent) {
        showToast(`Alerta enviado para ${res.recipients.length} e-mail(s) (${res.itemsCount} item(ns)).`);
      } else if (res?.reason === 'no_items') {
        showToast('Nenhum item vencido ou nos próximos 30 dias.', 'danger');
      } else if (res?.reason === 'no_recipients') {
        showToast('Cadastre um e-mail no item ou em Configurações > E-mail.', 'danger');
      } else {
        showToast('Nenhum alerta disparado.', 'danger');
      }
    } catch (err) {
      console.error('Erro ao disparar alertas:', err);
      showToast(err?.message || 'Erro ao enviar alertas.', 'danger');
    } finally {
      setAlerting(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.iconBox}>
              <KeyRound size={22} color="#d97706" />
            </div>
            <div>
              <h2 style={styles.title}>Licenças</h2>
              <p style={styles.subtitle}>Certificados digitais, softwares, domínios e garantias (alertas 30d e 7d)</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={alerting}
              onClick={handleSendAlerts}
              style={styles.btnAmber}
              title="Disparar alerta por e-mail agora"
            >
              {alerting ? <RefreshCw size={14} className="spin" /> : <Bell size={14} />}
              Alertar
            </button>
            <button type="button" onClick={handleOpenNew} style={styles.btnPrimary}>
              <Plus size={15} /> Novo
            </button>
            <button type="button" onClick={onClose} style={styles.closeBtn}>
              <X size={18} />
            </button>
          </div>
        </div>

        {feedback.text && (
          <div style={{
            ...styles.alert,
            backgroundColor: feedback.type === 'danger' ? '#fee2e2' : '#dcfce7',
            color: feedback.type === 'danger' ? '#991b1b' : '#166534'
          }}>
            {feedback.type === 'danger' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* KPIs */}
        <div style={styles.kpiRow}>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Total</span>
            <span style={{ ...styles.kpiVal, color: '#0f172a' }}>{metrics.total}</span>
          </div>
          <div style={{ ...styles.kpiCard, borderColor: '#fecaca', background: '#fef2f2' }}>
            <span style={{ ...styles.kpiLabel, color: '#991b1b' }}>Vencidos</span>
            <span style={{ ...styles.kpiVal, color: '#b91c1c' }}>{metrics.expired}</span>
          </div>
          <div style={{ ...styles.kpiCard, borderColor: '#fed7aa', background: '#fff7ed' }}>
            <span style={{ ...styles.kpiLabel, color: '#9a3412' }}>Crítico</span>
            <span style={{ ...styles.kpiVal, color: '#c2410c' }}>{metrics.critical}</span>
          </div>
          <div style={{ ...styles.kpiCard, borderColor: '#fde68a', background: '#fffbeb' }}>
            <span style={{ ...styles.kpiLabel, color: '#92400e' }}>Atenção</span>
            <span style={{ ...styles.kpiVal, color: '#b45309' }}>{metrics.warning}</span>
          </div>
          <div style={{ ...styles.kpiCard, borderColor: '#bbf7d0', background: '#f0fdf4' }}>
            <span style={{ ...styles.kpiLabel, color: '#166534' }}>Vigentes</span>
            <span style={{ ...styles.kpiVal, color: '#15803d' }}>{metrics.ok}</span>
          </div>
        </div>

        {/* Filters */}
        <div style={styles.filterBar}>
          <div style={styles.searchBox}>
            <Search size={15} color="#94a3b8" />
            <input
              type="text"
              placeholder="Buscar por nome, fornecedor, responsável..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={styles.selectFilter}
          >
            <option value="Todos">Tipo</option>
            {LICENSE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Table */}
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Item</th>
                <th style={styles.th}>Tipo</th>
                <th style={styles.th}>Fornecedor</th>
                <th style={styles.th}>Vencimento</th>
                <th style={styles.th}>Prazo</th>
                <th style={styles.th}>Status</th>
                <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={styles.emptyTd}>Carregando...</td></tr>
              ) : filteredItems.length === 0 ? (
                <tr><td colSpan="7" style={styles.emptyTd}>Nenhum registro encontrado.</td></tr>
              ) : (
                filteredItems.map(item => {
                  const st = getExpiryStatus(item);
                  const days = getDaysRemaining(item.expiryDate);
                  const prazoText = item.status === 'Cancelado'
                    ? '—'
                    : days === null
                      ? '—'
                      : days < 0
                        ? `-${Math.abs(days)}d`
                        : days === 0
                          ? 'Hoje'
                          : `${days}d`;
                  return (
                    <tr key={item.id} style={styles.tr}>
                      <td style={styles.td}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.name}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          {item.identifier ? `${item.identifier} • ` : ''}{item.responsible || ''}
                        </div>
                      </td>
                      <td style={styles.td}><span style={styles.typeBadge}>{item.type}</span></td>
                      <td style={styles.td}>{item.vendor || '—'}</td>
                      <td style={styles.td}>{formatBrDate(item.expiryDate)}</td>
                      <td style={{ ...styles.td, fontWeight: 700, color: st.color }}>{prazoText}</td>
                      <td style={styles.td}>
                        <span style={{ ...styles.badge, backgroundColor: st.bg, color: st.color, borderColor: st.border }}>
                          {st.label}
                        </span>
                      </td>
                      <td style={{ ...styles.td, textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          <button type="button" onClick={() => handleOpenEdit(item)} style={styles.iconBtn} title="Editar">
                            <Edit size={14} />
                          </button>
                          <button type="button" onClick={() => handleDelete(item.id)} style={{ ...styles.iconBtn, color: '#b91c1c', background: '#fef2f2', borderColor: '#fecaca' }} title="Excluir">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Submodal: Create / Edit */}
        {isEditing && (
          <div style={styles.subOverlay}>
            <div style={styles.subModal}>
              <div style={styles.subHeader}>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                  {editingItem ? 'Editar' : 'Novo'}
                </h3>
                <button type="button" onClick={() => setIsEditing(false)} style={styles.closeBtn}><X size={16} /></button>
              </div>
              <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={styles.row}>
                  <div style={{ flex: 2 }}>
                    <label style={styles.label}>Nome</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Certificado e-CNPJ Dialize Betim"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Tipo</label>
                    <select
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                      style={styles.input}
                    >
                      {LICENSE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div style={styles.row}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Fornecedor</label>
                    <input
                      type="text"
                      placeholder="Ex: Certisign, Microsoft"
                      value={form.vendor}
                      onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Identificador</label>
                    <input
                      type="text"
                      placeholder="Chave, domínio ou serial"
                      value={form.identifier}
                      onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                </div>

                <div style={styles.row}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Vencimento</label>
                    <input
                      type="date"
                      required
                      value={form.expiryDate}
                      onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Valor</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={form.cost}
                      onChange={(e) => setForm({ ...form, cost: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      style={styles.input}
                    >
                      <option value="Ativo">Ativo</option>
                      <option value="Cancelado">Cancelado</option>
                    </select>
                  </div>
                </div>

                <div style={styles.row}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Responsável</label>
                    <input
                      type="text"
                      placeholder="Nome"
                      value={form.responsible}
                      onChange={(e) => setForm({ ...form, responsible: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>E-mail</label>
                    <input
                      type="email"
                      placeholder="alerta@clinica.com.br"
                      value={form.notifyEmail}
                      onChange={(e) => setForm({ ...form, notifyEmail: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                </div>

                <div>
                  <label style={styles.label}>Observações</label>
                  <textarea
                    rows="2"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    style={{ ...styles.input, fontFamily: 'inherit', resize: 'vertical' }}
                  />
                </div>

                <div style={styles.subFooter}>
                  <button type="button" onClick={() => setIsEditing(false)} style={styles.btnSecondary}>Cancelar</button>
                  <button type="submit" disabled={saving} style={styles.btnPrimary}>
                    <Check size={15} /> {saving ? 'Salvando...' : 'Salvar'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '16px'
  },
  modal: {
    background: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '960px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    padding: '20px',
    gap: '14px',
    overflow: 'hidden',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    borderBottom: '1px solid #f1f5f9',
    paddingBottom: '12px',
    flexWrap: 'wrap'
  },
  iconBox: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    background: '#fef3c7',
    border: '1px solid #fde68a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' },
  subtitle: { margin: 0, fontSize: '12px', color: '#64748b' },
  closeBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' },
  alert: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 600
  },
  kpiRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
    gap: '10px'
  },
  kpiCard: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '10px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  kpiLabel: { fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' },
  kpiVal: { fontSize: '20px', fontWeight: 800 },
  filterBar: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  searchBox: {
    flex: 1,
    minWidth: '200px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '7px 12px'
  },
  searchInput: { border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '13px' },
  selectFilter: {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    background: '#ffffff',
    fontSize: '13px'
  },
  tableWrap: { flex: 1, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' },
  th: {
    textAlign: 'left',
    padding: '10px 12px',
    background: '#f8fafc',
    color: '#475569',
    fontWeight: 700,
    borderBottom: '1px solid #e2e8f0',
    position: 'sticky',
    top: 0
  },
  tr: { borderBottom: '1px solid #f1f5f9' },
  td: { padding: '10px 12px', color: '#334155', verticalAlign: 'middle' },
  emptyTd: { textAlign: 'center', padding: '28px', color: '#94a3b8' },
  typeBadge: {
    background: '#f1f5f9',
    color: '#334155',
    padding: '2px 8px',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: 600
  },
  badge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 700,
    border: '1px solid'
  },
  iconBtn: {
    background: '#f8fafc',
    border: '1px solid #cbd5e1',
    color: '#475569',
    borderRadius: '6px',
    padding: '5px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center'
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  btnAmber: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: '#d97706',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  btnSecondary: {
    background: '#f1f5f9',
    color: '#334155',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  subOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    padding: '16px'
  },
  subModal: {
    background: '#ffffff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '580px',
    padding: '20px',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
  },
  subHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '14px',
    paddingBottom: '10px',
    borderBottom: '1px solid #f1f5f9'
  },
  row: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  label: {
    display: 'block',
    fontSize: '11px',
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase',
    marginBottom: '4px'
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '8px 10px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '13px',
    color: '#0f172a'
  },
  subFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px',
    paddingTop: '8px',
    borderTop: '1px solid #f1f5f9'
  }
};
