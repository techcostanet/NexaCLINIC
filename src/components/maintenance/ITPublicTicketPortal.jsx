import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Laptop, Wifi, Printer, Monitor, KeyRound, Mail, Phone,
  ShieldAlert, HelpCircle, CheckCircle2, Clock, AlertCircle,
  Copy, Check, Star, Send, HardDrive, LogOut, RefreshCw,
  ArrowRight, Inbox, Activity, ShieldCheck, MessageSquare, X, Paperclip, RotateCcw
} from 'lucide-react';
import { dbService } from '../../firebase';
import { CLINIC_SECTOR_NAMES } from '../../data/hrConstants';
import { compressImageFileToDataUrl, extractPastedImageFile } from '../../utils/itImageAttachment';
import './ITPublicTicketPortal.css';

const SESSION_EMAIL_KEY = 'nexa_ti_portal_session_email';
const PREFS_KEY = 'nexa_ti_portal_prefs';

const SECTORS = Array.from(new Set([
  'Recepção',
  'Salão A de Hemodiálise',
  'Salão B de Hemodiálise',
  'Salão C de Hemodiálise',
  'Enfermagem',
  'Posto de Enfermagem',
  'Consultório Médico',
  'Farmácia Clínica',
  'Laboratório',
  'CTA',
  'Reúso de Dialisadores',
  'CME',
  'Faturamento',
  'Financeiro',
  'RH',
  'Compras',
  'SESMT',
  'Diretoria',
  'Sala de Servidores',
  'Copa',
  'Geral',
  ...CLINIC_SECTOR_NAMES
])).sort((a, b) => a.localeCompare(b, 'pt-BR'));

const CATEGORIES = [
  { id: 'computador', label: 'Computador', category: 'Hardware', subcategory: 'Desktop', icon: Laptop },
  { id: 'internet', label: 'Internet', category: 'Rede', subcategory: 'Wi-Fi', icon: Wifi },
  { id: 'impressora', label: 'Impressora', category: 'Impressoras', subcategory: 'Impressora', icon: Printer },
  { id: 'sistema', label: 'Sistema', category: 'Sistemas', subcategory: 'Nex-Ai CLINIC', icon: Monitor },
  { id: 'acesso', label: 'Acesso', category: 'Acessos', subcategory: 'Permissão de Módulo', icon: KeyRound },
  { id: 'email', label: 'E-mail', category: 'Acessos', subcategory: 'E-mail Corporativo', icon: Mail },
  { id: 'telefonia', label: 'Telefonia', category: 'Telefonia', subcategory: 'Ramal VoIP', icon: Phone },
  { id: 'seguranca', label: 'Segurança', category: 'Segurança', subcategory: 'Bloqueio de Segurança', icon: ShieldAlert },
  { id: 'outro', label: 'Outro', category: 'Outros', subcategory: 'Geral', icon: HelpCircle }
];

const URGENCY_OPTIONS = [
  { id: 'Média', label: 'Normal', sla: '24h', color: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd' },
  { id: 'Alta', label: 'Urgente', sla: '8h', color: '#c2410c', bg: '#fff7ed', border: '#fdba74' },
  { id: 'Crítico', label: 'Parado', sla: '2h', color: '#b91c1c', bg: '#fef2f2', border: '#fca5a5' }
];

const STATUS_BADGE = {
  'Aberta': { bg: '#e0f2fe', color: '#0369a1' },
  'Em Triagem': { bg: '#ede9fe', color: '#6d28d9' },
  'Em Atendimento': { bg: '#e0e7ff', color: '#4338ca' },
  'Aguardando Usuário': { bg: '#fef3c7', color: '#b45309' },
  'Aguardando Peça': { bg: '#ffedd5', color: '#c2410c' },
  'Resolvida': { bg: '#dcfce7', color: '#15803d' },
  'Concluída': { bg: '#dcfce7', color: '#15803d' },
  'Cancelada': { bg: '#fee2e2', color: '#991b1b' }
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function deriveNameFromEmail(email) {
  const local = String(email || '').split('@')[0] || 'Colaborador';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ') || 'Colaborador';
}

function StarRatingPicker({ value, onChange, disabled = false }) {
  return (
    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange(star)}
            aria-label={`${star} estrela${star > 1 ? 's' : ''}`}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '3px',
              cursor: disabled ? 'default' : 'pointer',
              transform: active ? 'scale(1.08)' : 'scale(1)',
              transition: 'transform 0.12s ease'
            }}
          >
            <Star
              size={28}
              fill={active ? '#f59e0b' : 'none'}
              color={active ? '#d97706' : '#cbd5e1'}
              strokeWidth={1.8}
            />
          </button>
        );
      })}
    </div>
  );
}

export default function ITPublicTicketPortal({
  initialAssetCode = '',
  initialProtocol = '',
  initialEvalCode = ''
}) {
  const savedPrefs = useMemo(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, []);

  // Auth-by-email session state
  const [sessionEmail, setSessionEmail] = useState(() => {
    try {
      const stored = (localStorage.getItem(SESSION_EMAIL_KEY) || '').trim().toLowerCase();
      return EMAIL_REGEX.test(stored) ? stored : '';
    } catch {
      return '';
    }
  });
  const [loginInput, setLoginInput] = useState(sessionEmail || savedPrefs.lastEmail || '');
  const [loginError, setLoginError] = useState('');

  // Form state
  const [sector, setSector] = useState(savedPrefs.sector || 'Recepção');
  const [managerEmail, setManagerEmail] = useState(savedPrefs.managerEmail || '');
  const [categoryKey, setCategoryKey] = useState('computador');
  const [priority, setPriority] = useState('Média');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdTicket, setCreatedTicket] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [newAttachment, setNewAttachment] = useState(null);

  // QR Asset state
  const [linkedAsset, setLinkedAsset] = useState(null);

  // User tickets list state
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('todos'); // 'todos' | 'abertos' | 'resolvidos'

  // Ticket detail / reply modal state
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyAttachment, setReplyAttachment] = useState(null);
  const [replySending, setReplySending] = useState(false);
  const [replyFeedback, setReplyFeedback] = useState(null);
  const [autoOpenedProtocol, setAutoOpenedProtocol] = useState(false);
  const [reopenBoxOpen, setReopenBoxOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);

  // CSAT state (direct ?avaliar= and inline)
  const [evalTicket, setEvalTicket] = useState(null);
  const [evalLoading, setEvalLoading] = useState(Boolean(initialEvalCode));
  const [evalNotFound, setEvalNotFound] = useState(false);
  const [csatDrafts, setCsatDrafts] = useState({});

  const loadMyTickets = useCallback(async (emailToLoad) => {
    const clean = String(emailToLoad || '').trim().toLowerCase();
    if (!clean || !EMAIL_REGEX.test(clean)) return;
    setTicketsLoading(true);
    try {
      const items = await dbService.lookupPublicITTickets?.({ email: clean });
      setTickets(items || []);
    } catch (err) {
      console.error('Erro ao carregar chamados do usuário:', err);
      setTickets([]);
    } finally {
      setTicketsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionEmail && !initialEvalCode) {
      loadMyTickets(sessionEmail);
    }
  }, [sessionEmail, initialEvalCode, loadMyTickets]);

  // Auto-open ticket detail modal when arriving via email link (?protocolo=TI-...)
  useEffect(() => {
    if (autoOpenedProtocol || !initialProtocol || tickets.length === 0) return;
    const match = tickets.find(t => String(t.code || '').toLowerCase() === String(initialProtocol).trim().toLowerCase());
    if (match) {
      setSelectedTicketId(match.id);
      setAutoOpenedProtocol(true);
    }
  }, [autoOpenedProtocol, initialProtocol, tickets]);

  const handleAttachPortalFile = async (file, target = 'new') => {
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      if (target === 'reply') {
        setReplyAttachment(compressed);
        setReplyFeedback({ type: 'success', text: 'Print/imagem anexado à resposta.' });
      } else {
        setNewAttachment(compressed);
      }
    } catch (err) {
      if (target === 'reply') {
        setReplyFeedback({ type: 'error', text: err?.message || 'Erro ao anexar imagem.' });
      } else {
        setFormError(err?.message || 'Erro ao anexar imagem.');
      }
    }
  };

  const handleSendPublicReply = async (ticket) => {
    if (!ticket || (!replyText.trim() && !replyAttachment?.dataUrl)) return;
    setReplySending(true);
    setReplyFeedback(null);
    try {
      const updated = await dbService.addPublicITTicketReply(ticket.id, {
        authorName: ticket.requesterName || sessionEmail.split('@')[0],
        authorEmail: sessionEmail,
        message: replyText.trim(),
        attachmentDataUrl: replyAttachment?.dataUrl || '',
        attachmentName: replyAttachment?.name || ''
      });
      if (updated) {
        setTickets(prev => prev.map(t => (t.id === updated.id ? { ...t, ...updated } : t)));
      }
      setReplyText('');
      setReplyAttachment(null);
      setReplyFeedback({ type: 'success', text: 'Mensagem enviada! A equipe de T.I. foi notificada por e-mail.' });
    } catch (err) {
      console.error('Erro ao enviar resposta no portal:', err);
      setReplyFeedback({ type: 'error', text: err?.message || 'Não foi possível enviar sua resposta.' });
    } finally {
      setReplySending(false);
    }
  };

  const handleReopenPublicTicket = async (ticket) => {
    if (!ticket) return;
    setReopening(true);
    setReplyFeedback(null);
    try {
      const updated = await dbService.reopenITTicket(ticket.id, {
        authorName: ticket.requesterName || sessionEmail.split('@')[0],
        authorEmail: sessionEmail,
        reason: reopenReason.trim()
      });
      if (updated) {
        setTickets(prev => prev.map(t => (t.id === updated.id ? { ...t, ...updated } : t)));
      }
      setReopenBoxOpen(false);
      setReopenReason('');
      setReplyFeedback({ type: 'success', text: 'Chamado reaberto! A equipe de T.I. foi notificada por e-mail.' });
    } catch (err) {
      setReplyFeedback({ type: 'error', text: err?.message || 'Não foi possível reabrir o chamado.' });
    } finally {
      setReopening(false);
    }
  };

  // Load asset if opened via QR Code (?ativo=PAT-001)
  useEffect(() => {
    if (!initialAssetCode) return;
    let active = true;
    dbService.getITAssetByCode?.(initialAssetCode)
      .then((asset) => {
        if (!active || !asset) return;
        setLinkedAsset(asset);
        if (asset.sector) setSector(asset.sector);
        if (asset.type === 'Impressora') setCategoryKey('impressora');
        else if (asset.type === 'Rede') setCategoryKey('internet');
        else if (['Desktop', 'Notebook', 'Periférico'].includes(asset.type)) setCategoryKey('computador');
      })
      .catch(() => {});
    return () => { active = false; };
  }, [initialAssetCode]);

  // Direct CSAT evaluation route (?avaliar=TI-2026-XXXX)
  useEffect(() => {
    if (!initialEvalCode) return;
    let active = true;
    setEvalLoading(true);
    dbService.lookupPublicITTickets?.({ protocol: initialEvalCode })
      .then((list) => {
        if (!active) return;
        if (list && list.length > 0) {
          setEvalTicket(list[0]);
          setCsatDrafts(prev => ({
            ...prev,
            [list[0].id]: {
              rating: list[0].csatRating || 5,
              comment: list[0].csatComment || '',
              saving: false,
              done: Boolean(list[0].csatRating)
            }
          }));
        } else {
          setEvalNotFound(true);
        }
      })
      .catch(() => { if (active) setEvalNotFound(true); })
      .finally(() => { if (active) setEvalLoading(false); });
    return () => { active = false; };
  }, [initialEvalCode]);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    const clean = loginInput.trim().toLowerCase();
    if (!clean || !EMAIL_REGEX.test(clean)) {
      setLoginError('Informe um e-mail válido para acessar o portal.');
      return;
    }
    try {
      localStorage.setItem(SESSION_EMAIL_KEY, clean);
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        ...savedPrefs,
        lastEmail: clean
      }));
    } catch {}
    setSessionEmail(clean);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(SESSION_EMAIL_KEY);
    } catch {}
    setLoginInput(sessionEmail);
    setSessionEmail('');
    setTickets([]);
    setCreatedTicket(null);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setCreatedTicket(null);

    const cleanManager = managerEmail.trim().toLowerCase();
    const cleanDesc = description.trim();

    if (cleanManager && !EMAIL_REGEX.test(cleanManager)) {
      setFormError('Informe um e-mail válido para o gestor ou deixe em branco.');
      return;
    }
    if (!cleanDesc || cleanDesc.length < 5) {
      setFormError('Descreva brevemente o problema.');
      return;
    }

    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        lastEmail: sessionEmail,
        sector,
        managerEmail: cleanManager
      }));
    } catch {}

    setSubmitting(true);
    try {
      const catObj = CATEGORIES.find(c => c.id === categoryKey) || CATEGORIES[0];
      const firstLine = cleanDesc.split(/\n/)[0].trim();
      const autoTitle = firstLine.length > 72
        ? `${firstLine.slice(0, 69)}...`
        : firstLine.length < 10
          ? `${catObj.label}: ${firstLine}`
          : firstLine;

      const payload = {
        title: autoTitle,
        description: cleanDesc,
        category: catObj.category,
        subcategory: catObj.subcategory,
        sector,
        priority,
        origin: 'public',
        requesterName: deriveNameFromEmail(sessionEmail),
        requesterEmail: sessionEmail,
        managerEmail: cleanManager,
        requesterSector: sector,
        assetId: linkedAsset?.id || null,
        assetCode: linkedAsset?.code || null,
        assetName: linkedAsset?.name || null,
        unitId: 'betim',
        unit: 'Betim',
        status: 'Aberta',
        ...(newAttachment?.dataUrl
          ? { attachmentDataUrl: newAttachment.dataUrl, attachmentName: newAttachment.name || 'print.jpg' }
          : {})
      };

      const saved = await dbService.saveITServiceOrder(
        payload,
        'Chamado aberto pelo portal de suporte T.I. (/ti).',
        true
      );
      setCreatedTicket(saved);
      setDescription('');
      setNewAttachment(null);
      setPriority('Média');
      await loadMyTickets(sessionEmail);
    } catch (err) {
      console.error('Erro ao abrir chamado de T.I.:', err);
      setFormError('Não foi possível abrir o chamado agora. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleSaveCsat = async (ticket) => {
    const draft = csatDrafts[ticket.id] || { rating: 5, comment: '' };
    if (!draft.rating) return;
    setCsatDrafts(prev => ({ ...prev, [ticket.id]: { ...draft, saving: true } }));
    try {
      const updated = await dbService.submitITTicketCsat(ticket.id, {
        rating: draft.rating,
        comment: draft.comment || ''
      });
      setCsatDrafts(prev => ({ ...prev, [ticket.id]: { ...draft, saving: false, done: true } }));
      if (evalTicket && evalTicket.id === ticket.id) {
        setEvalTicket(prev => ({ ...prev, ...updated }));
      }
      setTickets(prev => prev.map(item => item.id === ticket.id ? { ...item, ...updated } : item));
    } catch (err) {
      console.error('Erro ao salvar avaliação:', err);
      setCsatDrafts(prev => ({ ...prev, [ticket.id]: { ...draft, saving: false } }));
    }
  };

  const kpis = useMemo(() => {
    let abertos = 0;
    let andamento = 0;
    let resolvidos = 0;
    tickets.forEach(t => {
      if (['Resolvida', 'Concluída', 'Cancelada'].includes(t.status)) resolvidos += 1;
      else if (['Em Atendimento', 'Em Triagem', 'Aguardando Usuário', 'Aguardando Peça'].includes(t.status)) andamento += 1;
      else abertos += 1;
    });
    return { abertos, andamento, resolvidos };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    if (statusFilter === 'abertos') {
      return tickets.filter(t => !['Resolvida', 'Concluída', 'Cancelada'].includes(t.status));
    }
    if (statusFilter === 'resolvidos') {
      return tickets.filter(t => ['Resolvida', 'Concluída', 'Cancelada'].includes(t.status));
    }
    return tickets;
  }, [tickets, statusFilter]);

  // Direct CSAT evaluation view (?avaliar=TI-...)
  if (initialEvalCode) {
    const draft = evalTicket
      ? (csatDrafts[evalTicket.id] || { rating: 5, comment: '', saving: false, done: Boolean(evalTicket.csatRating) })
      : null;

    return (
      <div className="ti-portal-root ti-portal-eval-page">
        <div className="ti-portal-eval-card">
          <div style={{ background: '#0f172a', color: '#fff', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="ti-portal-brand-icon"><Laptop size={20} /></div>
            <div>
              <div className="ti-portal-brand-name" style={{ fontSize: '17px' }}>Nex-Ai<span className="ti-portal-brand-dot">.TI</span></div>
              <div className="ti-portal-brand-sub">Avaliação de Atendimento</div>
            </div>
          </div>

          <div className="ti-portal-card-body">
            {evalLoading ? (
              <div className="ti-portal-empty">
                <RefreshCw size={24} className="spin" color="#2563eb" />
                <span>Carregando chamado...</span>
              </div>
            ) : evalNotFound || !evalTicket ? (
              <div className="ti-portal-empty">
                <AlertCircle size={32} color="#dc2626" />
                <strong style={{ color: '#0f172a' }}>Chamado não encontrado</strong>
                <span>Verifique o protocolo {initialEvalCode}.</span>
                <button type="button" className="ti-portal-btn-primary" style={{ marginTop: '8px' }} onClick={() => { window.location.href = `${window.location.origin}/ti`; }}>
                  Voltar
                </button>
              </div>
            ) : draft.done ? (
              <div className="ti-portal-empty">
                <CheckCircle2 size={40} color="#16a34a" />
                <h2 style={{ margin: '4px 0 0', fontSize: '20px', color: '#0f172a' }}>Obrigado!</h2>
                <span>Sua avaliação para <strong>{evalTicket.code}</strong> foi registrada.</span>
                <StarRatingPicker value={draft.rating} onChange={() => {}} disabled />
                {draft.comment ? <em style={{ fontSize: '13px', color: '#475569' }}>"{draft.comment}"</em> : null}
                <button type="button" className="ti-portal-btn-ghost" style={{ marginTop: '10px' }} onClick={() => { window.location.href = `${window.location.origin}/ti`; }}>
                  Voltar
                </button>
              </div>
            ) : (
              <div className="ti-portal-form">
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                  <span className="ti-portal-code">{evalTicket.code}</span>
                  <div style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a', marginTop: '6px' }}>{evalTicket.title}</div>
                  {evalTicket.assignedTechnician ? (
                    <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '2px' }}>Técnico: {evalTicket.assignedTechnician}</div>
                  ) : null}
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                    Como foi nosso atendimento?
                  </div>
                  <StarRatingPicker
                    value={draft.rating}
                    onChange={(val) => setCsatDrafts(prev => ({
                      ...prev,
                      [evalTicket.id]: { ...draft, rating: val }
                    }))}
                  />
                </div>

                <div>
                  <label className="ti-portal-label">Comentário</label>
                  <textarea
                    className="ti-portal-textarea"
                    rows="3"
                    placeholder="Opcional: conte como podemos melhorar..."
                    value={draft.comment}
                    onChange={(e) => setCsatDrafts(prev => ({
                      ...prev,
                      [evalTicket.id]: { ...draft, comment: e.target.value }
                    }))}
                  />
                </div>

                <button
                  type="button"
                  disabled={draft.saving}
                  onClick={() => handleSaveCsat(evalTicket)}
                  className="ti-portal-btn-primary"
                >
                  <Send size={16} /> {draft.saving ? 'Enviando...' : 'Enviar'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Email-only Login Screen
  if (!sessionEmail) {
    return (
      <div className="ti-portal-root ti-portal-login-page">
        <div className="ti-portal-login-card">
          <div className="ti-portal-login-brand">
            <div className="ti-portal-brand-badge">
              <div className="ti-portal-brand-icon">
                <Laptop size={21} />
              </div>
              <div>
                <div className="ti-portal-brand-name">Nex-Ai<span className="ti-portal-brand-dot">.TI</span></div>
                <div className="ti-portal-brand-sub">Suporte Técnico</div>
              </div>
            </div>

            <div>
              <h1 className="ti-portal-login-headline">Central de Chamados de T.I.</h1>
              <p className="ti-portal-login-desc">
                Abra solicitações e acompanhe todos os seus chamados em um só lugar, com atualizações automáticas direto no seu e-mail.
              </p>

              <div className="ti-portal-feature-list">
                <div className="ti-portal-feature-item">
                  <div className="ti-portal-feature-icon"><Mail size={14} /></div>
                  <span>Acesso simples usando apenas o seu e-mail</span>
                </div>
                <div className="ti-portal-feature-item">
                  <div className="ti-portal-feature-icon"><Activity size={14} /></div>
                  <span>Visão em tempo real dos chamados abertos</span>
                </div>
                <div className="ti-portal-feature-item">
                  <div className="ti-portal-feature-icon"><ShieldCheck size={14} /></div>
                  <span>Cópia opcional para ciência do gestor</span>
                </div>
              </div>
            </div>

            <div className="ti-portal-login-foot">Nex-Ai CLINIC • Tecnologia da Informação</div>
          </div>

          <div className="ti-portal-login-form-pane">
            <div>
              <h2 className="ti-portal-login-title">Entrar</h2>
              <p className="ti-portal-login-subtitle">
                Informe seu e-mail para abrir chamados ou consultar os já registrados.
              </p>
            </div>

            {linkedAsset && (
              <div className="ti-portal-alert ti-portal-alert-asset" style={{ marginBottom: 0 }}>
                <HardDrive size={17} />
                <div>
                  <strong style={{ display: 'block', fontSize: '12px' }}>Ativo identificado</strong>
                  <span>{linkedAsset.code} — {linkedAsset.name}</span>
                </div>
              </div>
            )}

            {loginError && (
              <div className="ti-portal-alert ti-portal-alert-error" style={{ marginBottom: 0 }}>
                <AlertCircle size={17} style={{ flexShrink: 0 }} />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="ti-portal-form">
              <div>
                <label className="ti-portal-label" htmlFor="ti-login-email">E-mail</label>
                <div className="ti-portal-input-icon-wrap">
                  <Mail size={16} className="ti-portal-input-icon" />
                  <input
                    id="ti-login-email"
                    type="email"
                    required
                    autoFocus
                    autoComplete="email"
                    inputMode="email"
                    placeholder="voce@clinica.com.br"
                    value={loginInput}
                    onChange={(e) => setLoginInput(e.target.value)}
                    className="ti-portal-input ti-portal-input-with-icon"
                  />
                </div>
                <div className="ti-portal-help">Nenhuma senha é necessária.</div>
              </div>

              <button type="submit" className="ti-portal-btn-primary" style={{ width: '100%' }}>
                Entrar <ArrowRight size={17} />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Workspace (Responsive PC 2-column / Mobile stacked)
  return (
    <div className="ti-portal-root">
      <header className="ti-portal-topbar">
        <div className="ti-portal-topbar-inner">
          <div className="ti-portal-topbar-brand">
            <div className="ti-portal-topbar-icon">
              <Laptop size={19} />
            </div>
            <div>
              <div className="ti-portal-topbar-title">Nex-Ai<span className="ti-portal-topbar-dot">.TI</span></div>
              <div className="ti-portal-topbar-sub">Central de Suporte</div>
            </div>
          </div>

          <div className="ti-portal-topbar-actions">
            <div className="ti-portal-email-pill" title={sessionEmail}>
              <Mail size={14} color="#2563eb" />
              <span>{sessionEmail}</span>
            </div>
            <button
              type="button"
              onClick={() => loadMyTickets(sessionEmail)}
              disabled={ticketsLoading}
              className="ti-portal-btn-ghost"
              title="Atualizar chamados"
            >
              <RefreshCw size={14} className={ticketsLoading ? 'spin' : ''} />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="ti-portal-btn-ghost"
              title="Trocar e-mail"
            >
              <LogOut size={14} />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="ti-portal-main">
        {/* Summary KPIs */}
        <section className="ti-portal-kpi-row">
          <div className="ti-portal-kpi">
            <div>
              <div className="ti-portal-kpi-label">Abertos</div>
              <div className="ti-portal-kpi-value" style={{ color: '#0369a1' }}>{kpis.abertos}</div>
            </div>
            <div className="ti-portal-kpi-icon" style={{ background: '#e0f2fe', color: '#0369a1' }}>
              <Inbox size={20} />
            </div>
          </div>
          <div className="ti-portal-kpi">
            <div>
              <div className="ti-portal-kpi-label">Andamento</div>
              <div className="ti-portal-kpi-value" style={{ color: '#4338ca' }}>{kpis.andamento}</div>
            </div>
            <div className="ti-portal-kpi-icon" style={{ background: '#e0e7ff', color: '#4338ca' }}>
              <Clock size={20} />
            </div>
          </div>
          <div className="ti-portal-kpi">
            <div>
              <div className="ti-portal-kpi-label">Resolvidos</div>
              <div className="ti-portal-kpi-value" style={{ color: '#15803d' }}>{kpis.resolvidos}</div>
            </div>
            <div className="ti-portal-kpi-icon" style={{ background: '#dcfce7', color: '#15803d' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
        </section>

        {/* Main 2-column Desktop / 1-column Mobile Workspace */}
        <section className="ti-portal-workspace">
          {/* LEFT: New Ticket Form */}
          <div className="ti-portal-card ti-portal-card-sticky">
            <div className="ti-portal-card-head">
              <div>
                <h2 className="ti-portal-card-title">Novo Chamado</h2>
                <p className="ti-portal-card-desc">Atualizações enviadas para {sessionEmail}</p>
              </div>
            </div>

            <div className="ti-portal-card-body">
              {createdTicket && (
                <div className="ti-portal-alert ti-portal-alert-success">
                  <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800 }}>
                      Chamado {createdTicket.code} aberto!
                    </div>
                    <div style={{ fontSize: '12.5px', marginTop: '2px' }}>
                      Enviado para <strong>{createdTicket.requesterEmail}</strong>
                      {createdTicket.managerEmail ? (
                        <> e cópia para <strong>{createdTicket.managerEmail}</strong></>
                      ) : null}.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(createdTicket.code)}
                    className="ti-portal-copy-btn"
                  >
                    {copiedCode ? <Check size={13} /> : <Copy size={13} />}
                    {copiedCode ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
              )}

              {linkedAsset && (
                <div className="ti-portal-alert ti-portal-alert-asset">
                  <HardDrive size={17} style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <strong style={{ fontSize: '12px', display: 'block' }}>Ativo</strong>
                    <span>{linkedAsset.code} — {linkedAsset.name}</span>
                  </div>
                  <button
                    type="button"
                    className="ti-portal-btn-ghost"
                    style={{ padding: '4px 8px', minHeight: '28px', fontSize: '11px' }}
                    onClick={() => setLinkedAsset(null)}
                  >
                    Remover
                  </button>
                </div>
              )}

              {formError && (
                <div className="ti-portal-alert ti-portal-alert-error">
                  <AlertCircle size={17} style={{ flexShrink: 0 }} />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="ti-portal-form">
                <div className="ti-portal-field-row">
                  <div>
                    <label className="ti-portal-label" htmlFor="ti-sector">Setor</label>
                    <select
                      id="ti-sector"
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      className="ti-portal-select"
                    >
                      {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="ti-portal-label" htmlFor="ti-manager">Gestor</label>
                    <input
                      id="ti-manager"
                      type="email"
                      inputMode="email"
                      placeholder="Opcional (e-mail em cópia)"
                      value={managerEmail}
                      onChange={(e) => setManagerEmail(e.target.value)}
                      className="ti-portal-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="ti-portal-label">Categoria</label>
                  <div className="ti-portal-cat-grid">
                    {CATEGORIES.map(cat => {
                      const IconComp = cat.icon;
                      const isActive = categoryKey === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategoryKey(cat.id)}
                          className={`ti-portal-cat-btn${isActive ? ' active' : ''}`}
                        >
                          <IconComp size={19} />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="ti-portal-label">Urgência</label>
                  <div className="ti-portal-urgency-row">
                    {URGENCY_OPTIONS.map(opt => {
                      const active = priority === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPriority(opt.id)}
                          className="ti-portal-urgency-btn"
                          style={active ? {
                            backgroundColor: opt.bg,
                            borderColor: opt.border,
                            color: opt.color,
                            boxShadow: `0 0 0 1px ${opt.border}`
                          } : undefined}
                        >
                          <span>{opt.label}</span>
                          <small>{opt.sla}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="ti-portal-label" htmlFor="ti-desc">Descrição</label>
                  <textarea
                    id="ti-desc"
                    required
                    rows="4"
                    placeholder="Descreva claramente o que está acontecendo... (cole um print com Ctrl+V)"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    onPaste={(e) => {
                      const file = extractPastedImageFile(e);
                      if (file) {
                        e.preventDefault();
                        handleAttachPortalFile(file, 'new');
                      }
                    }}
                    className="ti-portal-textarea"
                  />
                  <div className="ti-portal-attach-row">
                    <label className="ti-portal-attach-btn">
                      <Paperclip size={13} /> Anexar
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleAttachPortalFile(file, 'new');
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <span className="ti-portal-attach-hint">Cole um print (Ctrl+V) ou anexe uma foto</span>
                  </div>
                  {newAttachment?.dataUrl && (
                    <div className="ti-portal-attach-preview">
                      <img src={newAttachment.dataUrl} alt="Prévia" />
                      <span>{newAttachment.name}</span>
                      <button type="button" onClick={() => setNewAttachment(null)}>Remover</button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="ti-portal-btn-primary"
                  style={{ width: '100%' }}
                >
                  {submitting ? (
                    <><RefreshCw size={17} className="spin" /> Enviando...</>
                  ) : (
                    <>Enviar <ArrowRight size={17} /></>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: My Tickets */}
          <div className="ti-portal-card">
            <div className="ti-portal-card-head">
              <div>
                <h2 className="ti-portal-card-title">Chamados ({tickets.length})</h2>
                <p className="ti-portal-card-desc">Abertos por você ou com você em cópia</p>
              </div>
              <div className="ti-portal-filter-pills">
                <button
                  type="button"
                  onClick={() => setStatusFilter('todos')}
                  className={`ti-portal-pill${statusFilter === 'todos' ? ' active' : ''}`}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('abertos')}
                  className={`ti-portal-pill${statusFilter === 'abertos' ? ' active' : ''}`}
                >
                  Abertos
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('resolvidos')}
                  className={`ti-portal-pill${statusFilter === 'resolvidos' ? ' active' : ''}`}
                >
                  Resolvidos
                </button>
              </div>
            </div>

            <div className="ti-portal-card-body">
              {ticketsLoading ? (
                <div className="ti-portal-empty">
                  <RefreshCw size={24} className="spin" color="#2563eb" />
                  <span>Carregando chamados...</span>
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="ti-portal-empty">
                  <Inbox size={32} color="#cbd5e1" />
                  <strong style={{ color: '#334155' }}>Nenhum chamado encontrado</strong>
                  <span>Os chamados abertos com {sessionEmail} aparecerão aqui.</span>
                </div>
              ) : (
                <div className="ti-portal-tickets-list">
                  {filteredTickets.map(ticket => {
                    const sb = STATUS_BADGE[ticket.status] || { bg: '#f1f5f9', color: '#334155' };
                    const isResolved = ['Resolvida', 'Concluída'].includes(ticket.status);
                    const isManagerView = String(ticket.requesterEmail || '').trim().toLowerCase() !== sessionEmail &&
                      String(ticket.managerEmail || '').trim().toLowerCase() === sessionEmail;
                    const isHighlighted = Boolean(initialProtocol) &&
                      String(ticket.code || '').toLowerCase() === String(initialProtocol).trim().toLowerCase();

                    const draft = csatDrafts[ticket.id] || {
                      rating: ticket.csatRating || 5,
                      comment: ticket.csatComment || '',
                      saving: false,
                      done: Boolean(ticket.csatRating)
                    };

                    return (
                      <article
                        key={ticket.id}
                        className={`ti-portal-ticket ti-portal-ticket-clickable${isHighlighted ? ' highlighted' : ''}`}
                        onClick={() => {
                          setSelectedTicketId(ticket.id);
                          setReplyText('');
                          setReplyAttachment(null);
                          setReplyFeedback(null);
                          setReopenBoxOpen(false);
                          setReopenReason('');
                        }}
                        title="Clique para ver atualizações e responder"
                      >
                        <div className="ti-portal-ticket-top">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span className="ti-portal-code">{ticket.code}</span>
                            {isManagerView && <span className="ti-portal-role-tag">Gestor</span>}
                            {Array.isArray(ticket.timelineLogs) && ticket.timelineLogs.length > 0 && (
                              <span className="ti-portal-msg-count">
                                <MessageSquare size={11} /> {ticket.timelineLogs.length}
                              </span>
                            )}
                          </div>
                          <span
                            className="ti-portal-status"
                            style={{ backgroundColor: sb.bg, color: sb.color }}
                          >
                            {ticket.status}
                          </span>
                        </div>

                        <div className="ti-portal-ticket-title">{ticket.title}</div>

                        <div className="ti-portal-ticket-meta">
                          <span>{ticket.sector}</span>
                          <span>{ticket.category}</span>
                          <span>{new Date(ticket.openDate).toLocaleString('pt-BR')}</span>
                          {ticket.assignedTechnician ? (
                            <span style={{ color: '#2563eb', fontWeight: 600 }}>Técnico: {ticket.assignedTechnician}</span>
                          ) : null}
                        </div>

                        {(ticket.diagnostic || ticket.solutionApplied) && (
                          <div className="ti-portal-solution">
                            {ticket.diagnostic ? <div><strong>Diagnóstico:</strong> {ticket.diagnostic}</div> : null}
                            {ticket.solutionApplied ? <div style={{ marginTop: ticket.diagnostic ? '3px' : 0 }}><strong>Solução:</strong> {ticket.solutionApplied}</div> : null}
                          </div>
                        )}

                        {Array.isArray(ticket.timelineLogs) && ticket.timelineLogs.length > 0 && (
                          <div className="ti-portal-timeline">
                            {ticket.timelineLogs.slice(0, 3).map((log, i) => (
                              <div key={log.id || i}>
                                <strong style={{ color: '#0f172a' }}>
                                  {new Date(log.date).toLocaleDateString('pt-BR')}
                                </strong>{' '}
                                — {log.note}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="ti-portal-ticket-cta">
                          <MessageSquare size={12} />
                          <span>Clique para ver atualizações e responder</span>
                        </div>

                        {isResolved && !isManagerView && (
                          <div className="ti-portal-csat" onClick={(e) => e.stopPropagation()}>
                            {draft.done ? (
                              <div style={{ textAlign: 'center', fontSize: '12.5px', color: '#166534', fontWeight: 700 }}>
                                ⭐ Avaliado com {draft.rating}/5{draft.comment ? ` — "${draft.comment}"` : ''}
                              </div>
                            ) : (
                              <div>
                                <div style={{ textAlign: 'center', fontSize: '12.5px', fontWeight: 700, color: '#166534', marginBottom: '4px' }}>
                                  Avaliar Atendimento
                                </div>
                                <StarRatingPicker
                                  value={draft.rating}
                                  onChange={(val) => setCsatDrafts(prev => ({
                                    ...prev,
                                    [ticket.id]: { ...draft, rating: val }
                                  }))}
                                />
                                <input
                                  type="text"
                                  className="ti-portal-input"
                                  placeholder="Comentário opcional..."
                                  value={draft.comment}
                                  onChange={(e) => setCsatDrafts(prev => ({
                                    ...prev,
                                    [ticket.id]: { ...draft, comment: e.target.value }
                                  }))}
                                  style={{ marginTop: '8px', minHeight: '38px', padding: '7px 10px', fontSize: '13px' }}
                                />
                                <button
                                  type="button"
                                  disabled={draft.saving}
                                  onClick={() => handleSaveCsat(ticket)}
                                  className="ti-portal-btn-success"
                                  style={{ width: '100%', marginTop: '8px' }}
                                >
                                  <Check size={15} /> {draft.saving ? 'Salvando...' : 'Avaliar'}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="ti-portal-footer">
        Nex-Ai CLINIC • Central de Suporte Técnico
      </footer>

      {/* Modal: Detalhes do Chamado & Responder */}
      {selectedTicketId && (() => {
        const modalTicket = tickets.find(t => t.id === selectedTicketId);
        if (!modalTicket) return null;
        const sb = STATUS_BADGE[modalTicket.status] || { bg: '#f1f5f9', color: '#334155' };
        const canReply = modalTicket.status !== 'Cancelada';
        return (
          <div
            className="ti-portal-modal-overlay"
            onClick={() => setSelectedTicketId(null)}
          >
            <div
              className="ti-portal-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ti-portal-modal-head">
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="ti-portal-code">{modalTicket.code}</span>
                    <span className="ti-portal-status" style={{ backgroundColor: sb.bg, color: sb.color }}>
                      {modalTicket.status}
                    </span>
                  </div>
                  <h3 className="ti-portal-modal-title">{modalTicket.title}</h3>
                </div>
                <button
                  type="button"
                  className="ti-portal-modal-close"
                  onClick={() => setSelectedTicketId(null)}
                  title="Fechar"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="ti-portal-modal-body">
                <div className="ti-portal-ticket-meta" style={{ marginBottom: '12px' }}>
                  <span><strong>Setor:</strong> {modalTicket.sector}</span>
                  <span><strong>Categoria:</strong> {modalTicket.category}</span>
                  <span><strong>Prioridade:</strong> {modalTicket.priority}</span>
                  <span><strong>Técnico:</strong> {modalTicket.assignedTechnician || 'Em atribuição'}</span>
                  <span><strong>Abertura:</strong> {new Date(modalTicket.openDate).toLocaleString('pt-BR')}</span>
                </div>

                <div className="ti-portal-modal-desc">
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Descrição
                  </div>
                  <div style={{ fontSize: '13.5px', color: '#1e293b', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                    {modalTicket.description}
                  </div>
                  {modalTicket.attachmentDataUrl && (
                    <div style={{ marginTop: '10px' }}>
                      <a href={modalTicket.attachmentDataUrl} target="_blank" rel="noreferrer">
                        <img
                          src={modalTicket.attachmentDataUrl}
                          alt={modalTicket.attachmentName || 'Anexo'}
                          style={{ maxWidth: '220px', maxHeight: '160px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                        />
                      </a>
                    </div>
                  )}
                </div>

                {(modalTicket.diagnostic || modalTicket.solutionApplied) && (
                  <div className="ti-portal-solution" style={{ marginTop: '12px' }}>
                    {modalTicket.diagnostic ? <div><strong>Diagnóstico:</strong> {modalTicket.diagnostic}</div> : null}
                    {modalTicket.solutionApplied ? <div style={{ marginTop: modalTicket.diagnostic ? '4px' : 0 }}><strong>Solução:</strong> {modalTicket.solutionApplied}</div> : null}
                  </div>
                )}

                {modalTicket.status === 'Aguardando Usuário' && (
                  <div className="ti-portal-waiting-banner">
                    A equipe de T.I. aguarda sua resposta ou novas informações abaixo.
                  </div>
                )}

                <div style={{ marginTop: '16px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MessageSquare size={14} color="#2563eb" /> Histórico ({(modalTicket.timelineLogs || []).length})
                  </div>

                  {(() => {
                    const reopenInfo = dbService.canReopenITTicket ? dbService.canReopenITTicket(modalTicket) : { canReopen: false, hoursRemaining: 0 };
                    if (!reopenInfo.canReopen) return null;
                    return (
                      <div className="ti-portal-reopen-card">
                        <div className="ti-portal-reopen-top">
                          <span>O problema voltou? Reabertura disponível por mais <strong>{reopenInfo.hoursRemaining}h</strong>.</span>
                          {!reopenBoxOpen && (
                            <button
                              type="button"
                              className="ti-portal-reopen-btn"
                              onClick={() => setReopenBoxOpen(true)}
                            >
                              <RotateCcw size={13} /> Reabrir
                            </button>
                          )}
                        </div>
                        {reopenBoxOpen && (
                          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <input
                              type="text"
                              className="ti-portal-input"
                              placeholder="Motivo da reabertura (opcional)..."
                              value={reopenReason}
                              onChange={(e) => setReopenReason(e.target.value)}
                            />
                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                              <button type="button" className="ti-portal-btn-ghost" onClick={() => setReopenBoxOpen(false)}>Cancelar</button>
                              <button
                                type="button"
                                disabled={reopening}
                                className="ti-portal-btn-primary"
                                style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}
                                onClick={() => handleReopenPublicTicket(modalTicket)}
                              >
                                <RotateCcw size={13} /> {reopening ? 'Reabrindo...' : 'Confirmar'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {canReply && (
                    <div className="ti-portal-reply-box">
                      <textarea
                        rows="3"
                        className="ti-portal-textarea"
                        placeholder="Responder às atualizações da T.I. ou adicionar informações... (cole um print com Ctrl+V)"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        onPaste={(e) => {
                          const file = extractPastedImageFile(e);
                          if (file) {
                            e.preventDefault();
                            handleAttachPortalFile(file, 'reply');
                          }
                        }}
                      />
                      {replyAttachment?.dataUrl && (
                        <div className="ti-portal-attach-preview" style={{ marginTop: '8px' }}>
                          <img src={replyAttachment.dataUrl} alt="Prévia" />
                          <span>{replyAttachment.name}</span>
                          <button type="button" onClick={() => setReplyAttachment(null)}>Remover</button>
                        </div>
                      )}
                      {replyFeedback && (
                        <div className={`ti-portal-alert ${replyFeedback.type === 'success' ? 'ti-portal-alert-success' : 'ti-portal-alert-error'}`} style={{ marginTop: '8px' }}>
                          {replyFeedback.text}
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', gap: '8px', flexWrap: 'wrap' }}>
                        <label className="ti-portal-attach-btn">
                          <Paperclip size={13} /> Anexar
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleAttachPortalFile(file, 'reply');
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          disabled={replySending || (!replyText.trim() && !replyAttachment?.dataUrl)}
                          onClick={() => handleSendPublicReply(modalTicket)}
                          className="ti-portal-btn-primary"
                          style={{ minHeight: '38px', padding: '0 16px', fontSize: '13px' }}
                        >
                          <Send size={14} /> {replySending ? 'Enviando...' : 'Enviar'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="ti-portal-modal-timeline">
                    {(!Array.isArray(modalTicket.timelineLogs) || modalTicket.timelineLogs.length === 0) ? (
                      <div style={{ fontSize: '12.5px', color: '#94a3b8', padding: '12px 0' }}>
                        Nenhuma atualização registrada ainda.
                      </div>
                    ) : (
                      modalTicket.timelineLogs.map((log, i) => {
                        const isReq = log.senderRole === 'requester' || (
                          !log.senderRole &&
                          String(log.author || '').trim().toLowerCase() === String(modalTicket.requesterName || '').trim().toLowerCase()
                        );
                        return (
                          <div key={log.id || i} className={`ti-portal-modal-log ${isReq ? 'is-requester' : 'is-ti'}`}>
                            <div className="ti-portal-modal-log-head">
                              <strong>{log.author || (isReq ? 'Solicitante' : 'T.I.')}</strong>
                              <span className={`ti-portal-modal-role ${isReq ? 'is-requester' : 'is-ti'}`}>
                                {isReq ? 'Solicitante' : 'T.I.'}
                              </span>
                              <span style={{ fontSize: '11px', color: '#64748b', marginLeft: 'auto' }}>
                                {new Date(log.date).toLocaleString('pt-BR')}
                              </span>
                            </div>
                            <div className="ti-portal-modal-log-note">{log.note}</div>
                            {log.attachmentDataUrl && (
                              <a href={log.attachmentDataUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: '8px' }}>
                                <img
                                  src={log.attachmentDataUrl}
                                  alt={log.attachmentName || 'Anexo'}
                                  style={{ maxWidth: '240px', maxHeight: '160px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                                />
                              </a>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
