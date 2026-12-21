import React, { useMemo, useState } from 'react';
import {
  ShoppingCart,
  Bell,
  Mail,
  Send,
  Check,
  Search,
  Clock,
  AlertCircle,
  CheckCircle2,
  Edit,
  History
} from 'lucide-react';
import { getUserNotificationEmail } from '../../services/firebase/authService';
import { DEFAULT_PURCHASING_DEADLINE_ALERTS } from '../../services/firebase/systemService';

const HOURS_OPTIONS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

export default function PurchasingSettingsTab({
  tenantSettings,
  setTenantSettings,
  usersList = [],
  profiles = [],
  emailSettings = {},
  emailLogs = [],
  actionLoading = false,
  testingAlert = false,
  themeColor = '#0891b2',
  onSaveStockConnected,
  onSaveRequireDirectorApproval,
  onSaveDeadlineAlerts,
  onTriggerAlert,
  onQuickEditUser
}) {
  const [userSearch, setUserSearch] = useState('');
  const [recipientFilter, setRecipientFilter] = useState('all'); // 'all' | 'with_email' | 'selected'
  const [testEmailTarget, setTestEmailTarget] = useState('');

  const alertConfig = useMemo(() => ({
    ...DEFAULT_PURCHASING_DEADLINE_ALERTS,
    ...(tenantSettings?.purchasingDeadlineAlerts || {})
  }), [tenantSettings?.purchasingDeadlineAlerts]);

  const updateAlertConfig = (patch) => {
    setTenantSettings(prev => ({
      ...prev,
      purchasingDeadlineAlerts: {
        ...DEFAULT_PURCHASING_DEADLINE_ALERTS,
        ...(prev?.purchasingDeadlineAlerts || {}),
        ...patch
      }
    }));
  };

  const integrationSenderEmail = emailSettings?.senderEmail || emailSettings?.smtpUser || 'integracao@dialize.com.br';
  const stockConnected = Boolean(tenantSettings?.purchasingStockConnected);
  const requireDirectorApproval = Boolean(tenantSettings?.purchasingRequireDirectorApproval);
  const selectedIds = useMemo(() => new Set((alertConfig.recipientUserIds || []).map(String)), [alertConfig.recipientUserIds]);

  const enrichedUsers = useMemo(() => {
    return (usersList || [])
      .filter(u => u.status !== 'inactive')
      .map(u => {
        const uid = String(u.id || u.uid || '');
        const resolvedEmail = getUserNotificationEmail(u);
        const profileObj = profiles.find(p => p.id === u.role);
        return {
          ...u,
          uidKey: uid,
          resolvedEmail,
          profileName: profileObj?.name || u.role || 'Usuário',
          isSelected: selectedIds.has(uid)
        };
      })
      .sort((a, b) => {
        if (a.isSelected !== b.isSelected) return a.isSelected ? -1 : 1;
        return (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' });
      });
  }, [usersList, profiles, selectedIds]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return enrichedUsers.filter(u => {
      if (recipientFilter === 'with_email' && !u.resolvedEmail) return false;
      if (recipientFilter === 'selected' && !u.isSelected) return false;
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.resolvedEmail || '').toLowerCase().includes(q) ||
        (u.profileName || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedUsers, userSearch, recipientFilter]);

  const selectedWithEmailCount = useMemo(
    () => enrichedUsers.filter(u => u.isSelected && u.resolvedEmail).length,
    [enrichedUsers]
  );

  const purchasingEmailLogs = useMemo(() => {
    return (emailLogs || []).filter(l => String(l.moduleSource || '').includes('Compras')).slice(0, 12);
  }, [emailLogs]);

  const toggleUserRecipient = (uidKey) => {
    const next = new Set(selectedIds);
    if (next.has(uidKey)) next.delete(uidKey);
    else next.add(uidKey);
    updateAlertConfig({ recipientUserIds: Array.from(next) });
  };

  const handleSelectAllWithEmail = () => {
    const ids = enrichedUsers.filter(u => Boolean(u.resolvedEmail)).map(u => u.uidKey);
    updateAlertConfig({ recipientUserIds: ids });
  };

  const handleClearRecipients = () => {
    updateAlertConfig({ recipientUserIds: [] });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Card 1: Integração com Estoque */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <div>
            <h3 style={styles.cardTitle}>
              <ShoppingCart size={19} color={themeColor} />
              <span>Operação</span>
            </h3>
            <p style={styles.cardDesc}>
              Define se o módulo Compras opera no modo autônomo ou conectado ao Estoque da Farmácia.
            </p>
          </div>
          <span style={{
            ...styles.statusPill,
            backgroundColor: stockConnected ? '#ecfeff' : '#f1f5f9',
            color: stockConnected ? '#0e7490' : '#475569',
            borderColor: stockConnected ? '#a5f3fc' : '#cbd5e1'
          }}>
            {stockConnected ? 'Estoque' : 'Autônomo'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          {[
            { id: false, label: 'Autônomo', desc: 'Desconectado do estoque da farmácia (contagem, pedidos, aprovações e compra direta).' },
            { id: true, label: 'Estoque', desc: 'Conectado ao catálogo e almoxarifado da farmácia (reposição crítica e entrada automática).' }
          ].map(opt => {
            const active = stockConnected === opt.id;
            return (
              <button
                key={String(opt.id)}
                type="button"
                disabled={actionLoading}
                onClick={() => onSaveStockConnected(opt.id, opt.label)}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  border: active ? `2px solid ${themeColor}` : '1px solid var(--border-color, #e2e8f0)',
                  backgroundColor: active ? 'rgba(8, 145, 178, 0.08)' : '#ffffff',
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontWeight: '700', fontSize: '0.9rem', color: active ? themeColor : 'var(--text-primary)' }}>
                  {opt.label}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.25rem', lineHeight: 1.4 }}>
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 2: Alçada de Aprovação (Gestor vs Gestor + Diretor) */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <div>
            <h3 style={styles.cardTitle}>
              <CheckCircle2 size={19} color={themeColor} />
              <span>Aprovação</span>
            </h3>
            <p style={styles.cardDesc}>
              Define se o Gestor aprova e libera diretamente para compras ou se exige segunda alçada do Diretor.
            </p>
          </div>
          <span style={{
            ...styles.statusPill,
            backgroundColor: requireDirectorApproval ? '#f0f9ff' : '#dcfce7',
            color: requireDirectorApproval ? '#0369a1' : '#166534',
            borderColor: requireDirectorApproval ? '#bae6fd' : '#bbf7d0'
          }}>
            {requireDirectorApproval ? 'Diretor' : 'Gestor'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          {[
            { id: false, label: 'Gestor', desc: 'Apenas o Gestor aprova o pedido e libera diretamente para cotação e compra.' },
            { id: true, label: 'Diretor', desc: 'Ativa segunda alçada do Diretor após o Gestor antes de liberar para compras.' }
          ].map(opt => {
            const active = requireDirectorApproval === opt.id;
            return (
              <button
                key={String(opt.id)}
                type="button"
                disabled={actionLoading}
                onClick={() => onSaveRequireDirectorApproval && onSaveRequireDirectorApproval(opt.id, opt.label)}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  border: active ? `2px solid ${themeColor}` : '1px solid var(--border-color, #e2e8f0)',
                  backgroundColor: active ? 'rgba(8, 145, 178, 0.08)' : '#ffffff',
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontWeight: '700', fontSize: '0.9rem', color: active ? themeColor : 'var(--text-primary)' }}>
                  {opt.label}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.25rem', lineHeight: 1.4 }}>
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 3: Alertas Automáticos de Prazo */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <div>
            <h3 style={styles.cardTitle}>
              <Bell size={19} color={themeColor} />
              <span>Alertas</span>
            </h3>
            <p style={styles.cardDesc}>
              Lembretes automáticos mensais por e-mail avisando os responsáveis sobre o prazo de criação de pedidos de compra.
            </p>
          </div>

          <button
            type="button"
            onClick={() => updateAlertConfig({ enabled: !alertConfig.enabled })}
            style={{
              padding: '0.35rem 0.9rem',
              borderRadius: '999px',
              border: 'none',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              backgroundColor: alertConfig.enabled ? '#dcfce7' : '#f1f5f9',
              color: alertConfig.enabled ? '#166534' : '#64748b'
            }}
          >
            {alertConfig.enabled ? 'Ativo' : 'Inativo'}
          </button>
        </div>

        {/* Banner do Canal de Integração */}
        <div style={styles.integrationBanner}>
          <Mail size={16} color="#0369a1" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: '0.82rem', color: '#0c4a6e' }}>
            <strong>Remetente:</strong> Os alertas são enviados automaticamente através do e-mail de integração{' '}
            <code style={{ backgroundColor: '#ffffff', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 700 }}>
              {integrationSenderEmail}
            </code>{' '}
            configurado na aba <strong>E-mail</strong>.
          </div>
        </div>

        {/* Cronograma: Primeiro (Dia 16), Último (Dia 18), Horário */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem', marginBottom: '1.1rem' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={styles.fieldLabel}>Primeiro</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Dia</span>
              <input
                type="number"
                min="1"
                max="28"
                value={alertConfig.firstNoticeDay}
                onChange={e => updateAlertConfig({ firstNoticeDay: Math.min(28, Math.max(1, parseInt(e.target.value, 10) || 16)) })}
                style={styles.numberInput}
              />
            </div>
            <span style={styles.fieldHint}>1º aviso mensal (padrão: dia 16)</span>
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label style={styles.fieldLabel}>Último</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Dia</span>
              <input
                type="number"
                min="1"
                max="28"
                value={alertConfig.lastNoticeDay}
                onChange={e => updateAlertConfig({ lastNoticeDay: Math.min(28, Math.max(1, parseInt(e.target.value, 10) || 18)) })}
                style={styles.numberInput}
              />
            </div>
            <span style={styles.fieldHint}>Último aviso mensal (padrão: dia 18)</span>
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label style={styles.fieldLabel}>Horário</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Clock size={15} color="#64748b" />
              <select
                value={alertConfig.sendHour}
                onChange={e => updateAlertConfig({ sendHour: parseInt(e.target.value, 10) })}
                style={styles.selectInput}
              >
                {HOURS_OPTIONS.map(h => (
                  <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                ))}
              </select>
            </div>
            <span style={styles.fieldHint}>Horário de Brasília (BRT)</span>
          </div>
        </div>

        {/* Destinatários (Usuários com E-mail) */}
        <div style={{ borderTop: '1px solid var(--border-color, #e2e8f0)', paddingTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.65rem' }}>
            <div>
              <label style={styles.fieldLabel}>Destinatários ({selectedWithEmailCount})</label>
              <span style={styles.fieldHint}>
                Selecione quais usuários receberão os avisos nos dias {alertConfig.firstNoticeDay} e {alertConfig.lastNoticeDay}.
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={handleSelectAllWithEmail} style={styles.smallOutlineBtn}>
                Marcar
              </button>
              <button type="button" onClick={handleClearRecipients} style={styles.smallOutlineBtn}>
                Limpar
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.7rem' }}>
            <div style={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Buscar usuário por nome, e-mail ou perfil..."
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                style={styles.searchInput}
              />
            </div>

            <select
              value={recipientFilter}
              onChange={e => setRecipientFilter(e.target.value)}
              style={{ ...styles.selectInput, width: 'auto' }}
            >
              <option value="all">Todos ({enrichedUsers.length})</option>
              <option value="with_email">Com E-mail ({enrichedUsers.filter(u => u.resolvedEmail).length})</option>
              <option value="selected">Selecionados ({selectedIds.size})</option>
            </select>
          </div>

          <div style={styles.usersListBox}>
            {filteredUsers.length === 0 ? (
              <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                Nenhum usuário encontrado com os filtros atuais.
              </div>
            ) : (
              filteredUsers.map(u => {
                const hasEmail = Boolean(u.resolvedEmail);
                return (
                  <div
                    key={u.uidKey}
                    style={{
                      ...styles.userRow,
                      backgroundColor: u.isSelected ? 'rgba(8, 145, 178, 0.06)' : '#ffffff'
                    }}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, cursor: hasEmail ? 'pointer' : 'default', minWidth: 0 }}>
                      <input
                        type="checkbox"
                        disabled={!hasEmail}
                        checked={u.isSelected}
                        onChange={() => toggleUserRecipient(u.uidKey)}
                        style={{ width: '16px', height: '16px', cursor: hasEmail ? 'pointer' : 'not-allowed', flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: '700', fontSize: '0.84rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {u.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {u.profileName} • Login: {u.email}
                        </div>
                      </div>
                    </label>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                      {hasEmail ? (
                        <span style={styles.emailValidPill}>
                          <CheckCircle2 size={12} /> {u.resolvedEmail}
                        </span>
                      ) : (
                        <>
                          <span style={styles.emailMissingPill}>
                            <AlertCircle size={12} /> Sem e-mail
                          </span>
                          {onQuickEditUser && (
                            <button
                              type="button"
                              onClick={() => onQuickEditUser(u)}
                              style={styles.quickEditBtn}
                              title="Cadastrar e-mail de recebimento para este usuário"
                            >
                              <Edit size={12} /> Cadastrar
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* E-mails Extras */}
        <div className="form-group" style={{ marginTop: '1rem', marginBottom: 0 }}>
          <label style={styles.fieldLabel}>Extras</label>
          <input
            type="text"
            placeholder="Ex: compras@dialize.com.br, diretoria@dialize.com.br"
            value={alertConfig.extraEmails || ''}
            onChange={e => updateAlertConfig({ extraEmails: e.target.value })}
            style={styles.textInput}
          />
          <span style={styles.fieldHint}>
            Opcional: outros e-mails separados por vírgula ou ponto e vírgula além dos usuários selecionados.
          </span>
        </div>

        {/* Rodapé: Salvar e Testar Disparo */}
        <div style={styles.footerBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="email"
              placeholder={`E-mail para teste (padrão: ${integrationSenderEmail})`}
              value={testEmailTarget}
              onChange={e => setTestEmailTarget(e.target.value)}
              style={{ ...styles.textInput, width: '250px' }}
            />
            <button
              type="button"
              disabled={testingAlert || actionLoading}
              onClick={() => onTriggerAlert({
                noticeType: 'first',
                testRecipientEmail: testEmailTarget.trim() || integrationSenderEmail,
                isTest: true,
                configOverride: alertConfig
              })}
              style={styles.testBtn}
              title={`Enviar e-mail de teste simulando o 1º aviso (Dia ${alertConfig.firstNoticeDay})`}
            >
              <Send size={13} /> Testar 1º
            </button>
            <button
              type="button"
              disabled={testingAlert || actionLoading}
              onClick={() => onTriggerAlert({
                noticeType: 'last',
                testRecipientEmail: testEmailTarget.trim() || integrationSenderEmail,
                isTest: true,
                configOverride: alertConfig
              })}
              style={styles.testBtn}
              title={`Enviar e-mail de teste simulando o último aviso (Dia ${alertConfig.lastNoticeDay})`}
            >
              <Send size={13} /> Testar Último
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={testingAlert || actionLoading}
              onClick={() => {
                if (window.confirm(`Deseja disparar agora os avisos de compra para os ${selectedWithEmailCount} usuário(s) selecionado(s)?`)) {
                  onTriggerAlert({
                    noticeType: new Date().getDate() >= Number(alertConfig.lastNoticeDay) ? 'last' : 'first',
                    isTest: false,
                    configOverride: alertConfig
                  });
                }
              }}
              style={styles.sendNowBtn}
            >
              <Send size={14} /> Disparar
            </button>

            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onSaveDeadlineAlerts(alertConfig)}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', backgroundColor: themeColor, borderColor: themeColor }}
            >
              <Check size={16} /> Salvar
            </button>
          </div>
        </div>
      </div>

      {/* Card 3: Histórico de Envios */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <div>
            <h3 style={styles.cardTitle}>
              <History size={18} color={themeColor} />
              <span>Histórico</span>
            </h3>
            <p style={styles.cardDesc}>
              Últimos disparos registrados pelo módulo Compras usando {integrationSenderEmail}.
            </p>
          </div>
        </div>

        {purchasingEmailLogs.length === 0 ? (
          <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Nenhum alerta enviado por Compras até o momento.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={styles.th}>Data</th>
                  <th style={styles.th}>Destinatário</th>
                  <th style={styles.th}>Assunto</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {purchasingEmailLogs.map(log => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={styles.td}>
                      {log.sentAt ? new Date(log.sentAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-'}
                    </td>
                    <td style={{ ...styles.td, fontWeight: 600 }}>{log.to}</td>
                    <td style={styles.td}>{log.subject}</td>
                    <td style={styles.td}>
                      <span style={{
                        padding: '0.15rem 0.5rem',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        backgroundColor: String(log.status || '').includes('Erro') ? '#fee2e2' : '#dcfce7',
                        color: String(log.status || '').includes('Erro') ? '#991b1b' : '#166534'
                      }}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  card: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    borderRadius: '12px',
    padding: '1.25rem',
    border: '1px solid var(--border-color, #e2e8f0)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginBottom: '1rem'
  },
  cardTitle: {
    margin: 0,
    fontSize: '1.05rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem'
  },
  cardDesc: {
    margin: '0.2rem 0 0 0',
    fontSize: '0.8rem',
    color: 'var(--text-muted)'
  },
  statusPill: {
    padding: '0.25rem 0.7rem',
    borderRadius: '999px',
    fontSize: '0.75rem',
    fontWeight: '700',
    border: '1px solid'
  },
  integrationBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    padding: '0.75rem 0.9rem',
    borderRadius: '8px',
    backgroundColor: '#f0f9ff',
    border: '1px solid #bae6fd',
    marginBottom: '1rem'
  },
  fieldLabel: {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginBottom: '0.25rem'
  },
  fieldHint: {
    display: 'block',
    fontSize: '0.73rem',
    color: 'var(--text-muted)',
    marginTop: '0.2rem'
  },
  numberInput: {
    width: '72px',
    padding: '0.45rem 0.5rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color, #cbd5e1)',
    fontWeight: '700',
    textAlign: 'center',
    fontSize: '0.88rem'
  },
  selectInput: {
    padding: '0.45rem 0.65rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color, #cbd5e1)',
    fontSize: '0.84rem',
    fontWeight: '600',
    backgroundColor: '#ffffff'
  },
  textInput: {
    width: '100%',
    padding: '0.5rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color, #cbd5e1)',
    fontSize: '0.84rem',
    backgroundColor: '#ffffff'
  },
  searchBox: {
    flex: 1,
    minWidth: '220px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0 0.7rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color, #cbd5e1)',
    backgroundColor: '#ffffff'
  },
  searchInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    padding: '0.45rem 0',
    fontSize: '0.82rem',
    backgroundColor: 'transparent'
  },
  smallOutlineBtn: {
    padding: '0.3rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid var(--border-color, #cbd5e1)',
    backgroundColor: '#ffffff',
    fontSize: '0.75rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  usersListBox: {
    maxHeight: '280px',
    overflowY: 'auto',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '10px',
    divideY: '1px solid #f1f5f9'
  },
  userRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.65rem',
    padding: '0.55rem 0.85rem',
    borderBottom: '1px solid #f1f5f9',
    flexWrap: 'wrap'
  },
  emailValidPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.18rem 0.55rem',
    borderRadius: '999px',
    fontSize: '0.72rem',
    fontWeight: '600',
    backgroundColor: '#ecfdf5',
    color: '#065f46',
    border: '1px solid #a7f3d0'
  },
  emailMissingPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.18rem 0.55rem',
    borderRadius: '999px',
    fontSize: '0.72rem',
    fontWeight: '600',
    backgroundColor: '#fffbeb',
    color: '#b45309',
    border: '1px solid #fde68a'
  },
  quickEditBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    border: '1px solid #93c5fd',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    fontSize: '0.72rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  footerBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginTop: '1.15rem',
    paddingTop: '1rem',
    borderTop: '1px solid var(--border-color, #e2e8f0)'
  },
  testBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.45rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  sendNowBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #0284c7',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  th: {
    padding: '0.5rem 0.75rem',
    textAlign: 'left',
    color: '#64748b',
    fontWeight: '700'
  },
  td: {
    padding: '0.55rem 0.75rem',
    color: 'var(--text-primary)'
  }
};
