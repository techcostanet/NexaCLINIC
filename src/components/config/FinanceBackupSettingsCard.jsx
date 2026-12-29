import React, { useMemo, useState } from 'react';
import {
  Mail,
  Send,
  Check,
  Clock,
  FileSpreadsheet,
  History,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
  UserPlus
} from 'lucide-react';
import { DEFAULT_FINANCE_WEEKLY_BACKUP } from '../../services/firebase/systemService';
import { getUserNotificationEmail } from '../../services/firebase/authService';

const WEEKDAYS = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Segunda' },
  { value: 2, label: 'Terça' },
  { value: 3, label: 'Quarta' },
  { value: 4, label: 'Quinta' },
  { value: 5, label: 'Sexta' },
  { value: 6, label: 'Sábado' }
];

const HOURS = Array.from({ length: 15 }, (_, idx) => idx + 6); // 06:00 .. 20:00

export default function FinanceBackupSettingsCard({
  tenantSettings,
  setTenantSettings,
  usersList = [],
  emailSettings = {},
  emailLogs = [],
  actionLoading = false,
  sendingBackup = false,
  onSaveConfig,
  onTriggerBackup
}) {
  const [testEmailTarget, setTestEmailTarget] = useState('');

  const cfg = useMemo(() => ({
    ...DEFAULT_FINANCE_WEEKLY_BACKUP,
    ...(tenantSettings?.financeWeeklyBackup || {})
  }), [tenantSettings?.financeWeeklyBackup]);

  const updateCfg = (patch) => {
    setTenantSettings(prev => ({
      ...prev,
      financeWeeklyBackup: {
        ...DEFAULT_FINANCE_WEEKLY_BACKUP,
        ...(prev?.financeWeeklyBackup || {}),
        ...patch
      }
    }));
  };

  const smtpSender = emailSettings?.senderEmail || emailSettings?.smtpUser || 'integracao@dialize.com.br';
  const lastRun = tenantSettings?.financeWeeklyBackupLastRun || null;

  const financeLogs = useMemo(() => {
    return (emailLogs || [])
      .filter(l => String(l.moduleSource || '').includes('Financeiro'))
      .slice(0, 10);
  }, [emailLogs]);

  const quickUsers = useMemo(() => {
    const existingTokens = new Set(
      String(cfg.recipients || '')
        .split(/[,;\s\n]+/)
        .map(s => s.trim().toLowerCase())
        .filter(Boolean)
    );
    return (usersList || [])
      .filter(u => u.status !== 'inactive')
      .map(u => ({ id: u.id || u.uid, name: u.name || '', email: getUserNotificationEmail(u) }))
      .filter(u => u.email && !existingTokens.has(u.email.toLowerCase()))
      .slice(0, 8);
  }, [usersList, cfg.recipients]);

  const handleAppendRecipient = (email) => {
    const tokens = String(cfg.recipients || '')
      .split(/[,;\s\n]+/)
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
    const clean = email.trim().toLowerCase();
    if (!tokens.includes(clean)) tokens.push(clean);
    updateCfg({ recipients: tokens.join(', ') });
  };

  const selectedSheetsCount = [cfg.includePayable, cfg.includeReceivable, cfg.includeAgreements].filter(v => v !== false).length;

  const toggleChips = [
    { key: 'includePayable', label: 'Pagar', desc: 'Contas a pagar' },
    { key: 'includeReceivable', label: 'Receber', desc: 'Contas a receber' },
    { key: 'includeAgreements', label: 'Acordos', desc: 'Acordos ativos e quitados' },
    { key: 'includeSummaryInBody', label: 'Resumo', desc: 'Totais no corpo do e-mail' }
  ];

  const formatDateTime = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    } catch {
      return String(iso);
    }
  };

  return (
    <div style={{
      backgroundColor: 'var(--bg-card)',
      border: '1px solid var(--border-color)',
      borderRadius: '12px',
      padding: '1.25rem 1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.1rem'
    }}>
      {/* Cabeçalho */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '0.85rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <FileSpreadsheet size={20} color="#0e7490" />
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Backup
            </h3>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '0.15rem 0.55rem',
              borderRadius: '999px',
              backgroundColor: cfg.enabled !== false ? '#dcfce7' : '#f1f5f9',
              color: cfg.enabled !== false ? '#166534' : '#475569'
            }}>
              {cfg.enabled !== false ? 'Ativo' : 'Pausado'}
            </span>
          </div>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Envio automático semanal em Excel (.xlsx) via SMTP: <strong>{smtpSender}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => updateCfg({ enabled: cfg.enabled === false })}
          style={{
            padding: '0.4rem 0.9rem',
            borderRadius: '8px',
            border: `1px solid ${cfg.enabled !== false ? '#16a34a' : 'var(--border-color)'}`,
            backgroundColor: cfg.enabled !== false ? '#f0fdf4' : 'var(--surface-muted, #f1f5f9)',
            color: cfg.enabled !== false ? '#166534' : 'var(--text-primary)',
            fontWeight: 700,
            fontSize: '0.8rem',
            cursor: 'pointer'
          }}
        >
          {cfg.enabled !== false ? 'Desativar' : 'Ativar'}
        </button>
      </div>

      {/* Agendamento e Escopo */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
        gap: '0.85rem'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>Dia</label>
          <select
            className="form-control"
            value={cfg.dayOfWeek ?? 1}
            onChange={(e) => updateCfg({ dayOfWeek: Number(e.target.value) })}
          >
            {WEEKDAYS.map(d => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>Horário</label>
          <select
            className="form-control"
            value={cfg.sendHour ?? 8}
            onChange={(e) => updateCfg({ sendHour: Number(e.target.value) })}
          >
            {HOURS.map(h => (
              <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>Escopo</label>
          <select
            className="form-control"
            value={cfg.scope || 'all'}
            onChange={(e) => updateCfg({ scope: e.target.value })}
          >
            <option value="all">Completa</option>
            <option value="current_year_and_open">Atual</option>
          </select>
        </div>
      </div>

      {/* Planilhas & Resumo */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>Planilhas</label>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.6rem'
        }}>
          {toggleChips.map((chip) => {
            const checked = cfg[chip.key] !== false;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => updateCfg({ [chip.key]: !checked })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: `1px solid ${checked ? '#0e7490' : 'var(--border-color)'}`,
                  backgroundColor: checked ? 'rgba(14, 116, 144, 0.08)' : 'var(--bg-card)',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: checked ? '#0e7490' : 'var(--text-primary)' }}>
                    {chip.label}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {chip.desc}
                  </div>
                </div>
                <span style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: checked ? '#0e7490' : '#e2e8f0',
                  color: '#ffffff',
                  flexShrink: 0
                }}>
                  {checked && <Check size={13} />}
                </span>
              </button>
            );
          })}
        </div>
        {selectedSheetsCount === 0 && (
          <div style={{ fontSize: '0.75rem', color: '#dc2626', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem' }}>
            <AlertCircle size={14} /> Selecione ao menos uma planilha (Pagar, Receber ou Acordos).
          </div>
        )}
      </div>

      {/* Destinatários */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Mail size={14} /> Destinatários
        </label>
        <input
          type="text"
          className="form-control"
          placeholder="financeiro@dialize.com.br, gestor@dialize.com.br"
          value={cfg.recipients || ''}
          onChange={(e) => updateCfg({ recipients: e.target.value })}
        />
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          Separe múltiplos e-mails por vírgula. Escopo <strong>Atual</strong> inclui apenas o ano corrente e títulos em aberto.
        </span>
        {quickUsers.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.2rem' }}>
            {quickUsers.map(u => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleAppendRecipient(u.email)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  padding: '0.2rem 0.5rem',
                  borderRadius: '999px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--surface-muted, #f8fafc)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer'
                }}
                title={`Adicionar ${u.email}`}
              >
                <UserPlus size={11} />
                <span>{u.name || u.email}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Último Envio */}
      {lastRun && (
        <div style={{
          padding: '0.65rem 0.9rem',
          borderRadius: '8px',
          backgroundColor: String(lastRun.status || '').startsWith('Erro') ? '#fef2f2' : '#f0fdfa',
          border: `1px solid ${String(lastRun.status || '').startsWith('Erro') ? '#fecaca' : '#99f6e4'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
          fontSize: '0.78rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: String(lastRun.status || '').startsWith('Erro') ? '#991b1b' : '#0f766e', fontWeight: 600 }}>
            {String(lastRun.status || '').startsWith('Erro') ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
            <span>{lastRun.status}</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>• {formatDateTime(lastRun.sentAt)}</span>
          </div>
          <div style={{ color: 'var(--text-muted)' }}>
            {lastRun.recipients}
          </div>
        </div>
      )}

      {/* Ações */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
        borderTop: '1px solid var(--border-color)',
        paddingTop: '0.9rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flex: '1 1 260px', maxWidth: '380px' }}>
          <input
            type="email"
            className="form-control"
            placeholder="E-mail para teste rápido..."
            value={testEmailTarget}
            onChange={(e) => setTestEmailTarget(e.target.value)}
            style={{ fontSize: '0.82rem' }}
          />
          <button
            type="button"
            disabled={sendingBackup || selectedSheetsCount === 0 || !testEmailTarget.trim()}
            onClick={() => onTriggerBackup && onTriggerBackup({ testRecipientEmail: testEmailTarget.trim(), isTest: true, configOverride: cfg })}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.48rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #0e7490',
              backgroundColor: '#f0f9ff',
              color: '#0e7490',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: (sendingBackup || selectedSheetsCount === 0 || !testEmailTarget.trim()) ? 'not-allowed' : 'pointer',
              opacity: (sendingBackup || selectedSheetsCount === 0 || !testEmailTarget.trim()) ? 0.6 : 1,
              whiteSpace: 'nowrap'
            }}
          >
            <FlaskConical size={14} />
            <span>Testar</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={sendingBackup || selectedSheetsCount === 0}
            onClick={() => onTriggerBackup && onTriggerBackup({ isTest: false, configOverride: cfg })}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: '1px solid #0e7490',
              backgroundColor: '#0e7490',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: (sendingBackup || selectedSheetsCount === 0) ? 'not-allowed' : 'pointer',
              opacity: (sendingBackup || selectedSheetsCount === 0) ? 0.65 : 1
            }}
          >
            {sendingBackup ? <Clock size={15} /> : <Send size={15} />}
            <span>{sendingBackup ? 'Enviando...' : 'Enviar'}</span>
          </button>

          <button
            type="button"
            disabled={actionLoading || selectedSheetsCount === 0}
            onClick={() => onSaveConfig && onSaveConfig(cfg)}
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1.25rem' }}
          >
            <Check size={16} />
            <span>Salvar</span>
          </button>
        </div>
      </div>

      {/* Histórico */}
      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-primary)', marginBottom: '0.55rem' }}>
          <History size={15} color="#0e7490" />
          <span>Histórico</span>
        </div>

        {financeLogs.length === 0 ? (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>
            Nenhum envio registrado ainda. O primeiro envio automático ocorre na próxima segunda-feira às 08:00.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--surface-muted, #f8fafc)', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ textAlign: 'left', padding: '0.45rem 0.6rem', color: 'var(--text-muted)' }}>Data</th>
                  <th style={{ textAlign: 'left', padding: '0.45rem 0.6rem', color: 'var(--text-muted)' }}>Destino</th>
                  <th style={{ textAlign: 'left', padding: '0.45rem 0.6rem', color: 'var(--text-muted)' }}>Anexos</th>
                  <th style={{ textAlign: 'left', padding: '0.45rem 0.6rem', color: 'var(--text-muted)' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {financeLogs.map((log, idx) => {
                  const isErr = String(log.status || '').startsWith('Erro');
                  return (
                    <tr key={log.id || idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.45rem 0.6rem', whiteSpace: 'nowrap' }}>{formatDateTime(log.sentAt)}</td>
                      <td style={{ padding: '0.45rem 0.6rem' }}>{log.to || '—'}</td>
                      <td style={{ padding: '0.45rem 0.6rem', color: 'var(--text-muted)' }}>{log.preview || '—'}</td>
                      <td style={{ padding: '0.45rem 0.6rem' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '0.12rem 0.45rem',
                          borderRadius: '999px',
                          backgroundColor: isErr ? '#fee2e2' : '#dcfce7',
                          color: isErr ? '#991b1b' : '#166534'
                        }}>
                          {log.status || 'Enviado'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
