import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Laptop, Wifi, Printer, ShieldCheck, KeyRound, HelpCircle,
  CheckCircle2, Clock, AlertCircle, Camera, X, Copy, Check,
  Search, Star, Send, BookOpen, ChevronDown, ChevronRight,
  HardDrive, Mail, ArrowRight, RefreshCw, Sparkles
} from 'lucide-react';
import { dbService } from '../../firebase';
import { compressImage } from '../../utils/imageCompressor';
import { CLINIC_SECTOR_NAMES } from '../../data/hrConstants';

const PROFILE_STORAGE_KEY = 'nexa_ti_portal_profile';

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
  { id: 'Hardware', label: 'Computador', icon: Laptop, wikiCat: 'Periféricos' },
  { id: 'Rede', label: 'Internet', icon: Wifi, wikiCat: 'Rede' },
  { id: 'Impressoras', label: 'Impressora', icon: Printer, wikiCat: 'Impressoras' },
  { id: 'Sistemas', label: 'Sistema', icon: ShieldCheck, wikiCat: 'Sistemas' },
  { id: 'Acessos', label: 'Acesso', icon: KeyRound, wikiCat: 'Sistemas' },
  { id: 'Outros', label: 'Outro', icon: HelpCircle, wikiCat: '' }
];

const URGENCY_OPTIONS = [
  { id: 'Média', label: 'Normal', sla: '24h', color: '#0369a1', bg: '#e0f2fe', border: '#7dd3fc' },
  { id: 'Alta', label: 'Urgente', sla: '8h', color: '#c2410c', bg: '#ffedd5', border: '#fdba74' },
  { id: 'Crítico', label: 'Parado', sla: '2h', color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' }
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

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function StarRatingPicker({ value, onChange, disabled = false }) {
  return (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', alignItems: 'center' }}>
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
              padding: '4px',
              cursor: disabled ? 'default' : 'pointer',
              transform: active ? 'scale(1.1)' : 'scale(1)',
              transition: 'transform 0.12s ease'
            }}
          >
            <Star
              size={34}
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
  const savedProfile = useMemo(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, []);

  const [activeTab, setActiveTab] = useState(initialProtocol ? 'track' : 'open'); // 'open' | 'track'

  // Form state
  const [name, setName] = useState(savedProfile.name || '');
  const [email, setEmail] = useState(savedProfile.email || '');
  const [managerEmail, setManagerEmail] = useState(savedProfile.managerEmail || '');
  const [sector, setSector] = useState(savedProfile.sector || 'Recepção');
  const [category, setCategory] = useState('Hardware');
  const [priority, setPriority] = useState('Média');
  const [description, setDescription] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // QR Asset state
  const [linkedAsset, setLinkedAsset] = useState(null);
  const [assetLoading, setAssetLoading] = useState(false);

  // Success / Deflection states
  const [createdTicket, setCreatedTicket] = useState(null);
  const [deflectedArticle, setDeflectedArticle] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Wiki articles for deflection
  const [wikiArticles, setWikiArticles] = useState([]);
  const [expandedWikiId, setExpandedWikiId] = useState(null);

  // Tracking state
  const [lookupQuery, setLookupQuery] = useState(initialProtocol || savedProfile.email || '');
  const [lookupResults, setLookupResults] = useState([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupSearched, setLookupSearched] = useState(false);

  // CSAT state (both direct ?avaliar= and inline)
  const [evalTicket, setEvalTicket] = useState(null);
  const [evalLoading, setEvalLoading] = useState(Boolean(initialEvalCode));
  const [evalNotFound, setEvalNotFound] = useState(false);
  const [csatDrafts, setCsatDrafts] = useState({}); // { [orderId]: { rating, comment, saving, done } }

  const fileInputRef = useRef(null);

  // Load Wiki articles once for smart deflection
  useEffect(() => {
    let active = true;
    if (dbService.getITWikiArticlesAsync) {
      dbService.getITWikiArticlesAsync()
        .then(items => { if (active) setWikiArticles(items || []); })
        .catch(() => {});
    }
    return () => { active = false; };
  }, []);

  // Load asset if opened via QR Code (?ativo=PAT-001)
  useEffect(() => {
    if (!initialAssetCode) return;
    let active = true;
    setAssetLoading(true);
    dbService.getITAssetByCode?.(initialAssetCode)
      .then((asset) => {
        if (!active) return;
        if (asset) {
          setLinkedAsset(asset);
          if (asset.sector) setSector(asset.sector);
          if (asset.type === 'Impressora') setCategory('Impressoras');
          else if (asset.type === 'Rede') setCategory('Rede');
          else if (asset.type === 'Desktop' || asset.type === 'Notebook' || asset.type === 'Periférico') setCategory('Hardware');
        }
      })
      .catch(() => {})
      .finally(() => { if (active) setAssetLoading(false); });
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

  // Auto-search if opened with ?protocolo=TI-...
  useEffect(() => {
    if (initialProtocol && !initialEvalCode) {
      runLookup(initialProtocol);
    }
  }, [initialProtocol, initialEvalCode]);

  const suggestedWiki = useMemo(() => {
    if (!wikiArticles.length) return [];
    const descNorm = normalizeText(description);
    const catObj = CATEGORIES.find(c => c.id === category);
    const words = descNorm.split(/\s+/).filter(w => w.length >= 4);

    const scored = wikiArticles.map(art => {
      const hay = normalizeText(`${art.title} ${art.summary} ${(art.steps || []).join(' ')}`);
      let score = 0;
      if (catObj && catObj.wikiCat && art.category === catObj.wikiCat) score += 2;
      words.forEach(w => {
        if (hay.includes(w)) score += 3;
      });
      return { art, score };
    });

    const minScore = words.length > 0 ? 3 : 2;
    return scored
      .filter(s => s.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .map(s => s.art);
  }, [wikiArticles, description, category]);

  const runLookup = async (rawQuery) => {
    const q = String(rawQuery || '').trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupSearched(true);
    try {
      const isEmail = q.includes('@');
      const items = await dbService.lookupPublicITTickets(
        isEmail ? { email: q } : { protocol: q }
      );
      setLookupResults(items || []);
    } catch (err) {
      console.error('Erro ao buscar chamados:', err);
      setLookupResults([]);
    } finally {
      setLookupLoading(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    setFormError('');
    try {
      const compressed = await compressImage(file, 900, 900, 0.7);
      setAttachmentDataUrl(compressed.dataUrl);
      setAttachmentName(file.name || 'anexo.jpg');
    } catch (err) {
      console.error('Erro ao comprimir imagem:', err);
      setFormError('Não foi possível processar a imagem. Tente outra foto.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeflected = async (art) => {
    try {
      await dbService.recordITWikiDeflection?.({
        articleId: art.id,
        articleTitle: art.title,
        category: art.category,
        sector,
        requesterEmail: email.trim()
      });
    } catch {}
    setDeflectedArticle(art);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanManagerEmail = managerEmail.trim().toLowerCase();
    const cleanDesc = description.trim();

    if (!cleanName) {
      setFormError('Informe seu nome.');
      return;
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setFormError('Informe um e-mail válido para receber as atualizações do chamado.');
      return;
    }
    if (cleanManagerEmail && !EMAIL_REGEX.test(cleanManagerEmail)) {
      setFormError('Informe um e-mail válido para o gestor ou deixe em branco.');
      return;
    }
    if (!cleanDesc || cleanDesc.length < 5) {
      setFormError('Descreva brevemente o problema.');
      return;
    }

    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({
        name: cleanName,
        email: cleanEmail,
        managerEmail: cleanManagerEmail,
        sector
      }));
    } catch {}

    setSubmitting(true);
    try {
      const catLabel = CATEGORIES.find(c => c.id === category)?.label || category;
      const firstLine = cleanDesc.split(/\n/)[0].trim();
      const autoTitle = firstLine.length > 72
        ? `${firstLine.slice(0, 69)}...`
        : firstLine.length < 10
          ? `${catLabel}: ${firstLine}`
          : firstLine;

      const payload = {
        title: autoTitle,
        description: cleanDesc,
        category,
        subcategory: catLabel,
        sector,
        priority,
        origin: 'public',
        requesterName: cleanName,
        requesterEmail: cleanEmail,
        managerEmail: cleanManagerEmail,
        requesterSector: sector,
        assetId: linkedAsset?.id || null,
        assetCode: linkedAsset?.code || null,
        assetName: linkedAsset?.name || null,
        attachmentDataUrl: attachmentDataUrl || null,
        attachmentName: attachmentName || null,
        unitId: 'betim',
        unit: 'Betim',
        status: 'Aberta'
      };

      const saved = await dbService.saveITServiceOrder(
        payload,
        'Chamado aberto pelo portal público /ti.',
        true
      );
      setCreatedTicket(saved);
      setLookupQuery(saved?.code || cleanEmail);
    } catch (err) {
      console.error('Erro ao abrir chamado público de T.I.:', err);
      setFormError('Não foi possível enviar o chamado agora. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyProtocol = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleResetNew = () => {
    setCreatedTicket(null);
    setDeflectedArticle(null);
    setDescription('');
    setAttachmentDataUrl('');
    setAttachmentName('');
    setFormError('');
    setPriority('Média');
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
      setLookupResults(prev => prev.map(item => item.id === ticket.id ? { ...item, ...updated } : item));
    } catch (err) {
      console.error('Erro ao salvar avaliação:', err);
      setCsatDrafts(prev => ({ ...prev, [ticket.id]: { ...draft, saving: false } }));
    }
  };

  // Dedicated Direct CSAT View (?avaliar=TI-...)
  if (initialEvalCode) {
    const draft = evalTicket ? (csatDrafts[evalTicket.id] || { rating: 5, comment: '', saving: false, done: Boolean(evalTicket.csatRating) }) : null;
    return (
      <div style={styles.page}>
        <div style={styles.shell}>
          <div style={styles.header}>
            <div style={styles.brandRow}>
              <div style={styles.logoBox}><Laptop size={22} color="#ffffff" /></div>
              <div>
                <div style={styles.brandTitle}>Nex-Ai • Suporte T.I.</div>
                <div style={styles.brandSub}>Avaliação de Atendimento</div>
              </div>
            </div>
          </div>

          <div style={styles.card}>
            {evalLoading ? (
              <div style={styles.centerBox}>
                <RefreshCw size={26} color="#4f46e5" className="spin" />
                <div style={styles.muted}>Carregando chamado...</div>
              </div>
            ) : evalNotFound || !evalTicket ? (
              <div style={styles.centerBox}>
                <AlertCircle size={36} color="#ef4444" />
                <div style={{ fontWeight: 700, fontSize: '16px', color: '#0f172a' }}>Chamado não encontrado</div>
                <div style={styles.muted}>Verifique o código {initialEvalCode}.</div>
                <button
                  type="button"
                  onClick={() => { window.location.href = `${window.location.origin}/ti`; }}
                  style={{ ...styles.btnPrimary, marginTop: '12px' }}
                >
                  Abrir
                </button>
              </div>
            ) : draft.done ? (
              <div style={styles.centerBox}>
                <div style={styles.successCircle}><CheckCircle2 size={38} color="#16a34a" /></div>
                <h2 style={{ margin: '8px 0 4px', fontSize: '20px', color: '#0f172a' }}>Obrigado!</h2>
                <div style={styles.muted}>Sua avaliação para <strong>{evalTicket.code}</strong> foi registrada.</div>
                <div style={{ marginTop: '12px' }}>
                  <StarRatingPicker value={draft.rating} onChange={() => {}} disabled />
                </div>
                {draft.comment && (
                  <div style={styles.quoteBox}>"{draft.comment}"</div>
                )}
                <button
                  type="button"
                  onClick={() => { window.location.href = `${window.location.origin}/ti`; }}
                  style={{ ...styles.btnSecondary, marginTop: '16px', width: '100%' }}
                >
                  Voltar
                </button>
              </div>
            ) : (
              <div>
                <div style={styles.evalTicketBox}>
                  <span style={styles.protocolTag}>{evalTicket.code}</span>
                  <div style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a', marginTop: '6px' }}>{evalTicket.title}</div>
                  {evalTicket.assignedTechnician && (
                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>Técnico: {evalTicket.assignedTechnician}</div>
                  )}
                </div>

                <div style={{ textAlign: 'center', margin: '18px 0 10px' }}>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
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

                <label style={styles.label}>Comentário</label>
                <textarea
                  rows="3"
                  placeholder="Opcional: conte como podemos melhorar..."
                  value={draft.comment}
                  onChange={(e) => setCsatDrafts(prev => ({
                    ...prev,
                    [evalTicket.id]: { ...draft, comment: e.target.value }
                  }))}
                  style={styles.textarea}
                />

                <button
                  type="button"
                  disabled={draft.saving}
                  onClick={() => handleSaveCsat(evalTicket)}
                  style={{ ...styles.btnPrimary, width: '100%', marginTop: '14px' }}
                >
                  <Send size={17} /> {draft.saving ? 'Enviando...' : 'Enviar'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.brandRow}>
            <div style={styles.logoBox}><Laptop size={22} color="#ffffff" /></div>
            <div>
              <div style={styles.brandTitle}>Nex-Ai • Suporte T.I.</div>
              <div style={styles.brandSub}>Rápido, simples e direto no seu e-mail</div>
            </div>
          </div>

          <div style={styles.tabs}>
            <button
              type="button"
              onClick={() => { setActiveTab('open'); }}
              style={{ ...styles.tabBtn, ...(activeTab === 'open' ? styles.tabBtnActive : {}) }}
            >
              Abrir
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('track');
                if (lookupQuery && !lookupSearched) runLookup(lookupQuery);
              }}
              style={{ ...styles.tabBtn, ...(activeTab === 'track' ? styles.tabBtnActive : {}) }}
            >
              Acompanhar
            </button>
          </div>
        </div>

        {/* TAB: ABRIR CHAMADO */}
        {activeTab === 'open' && (
          <div style={styles.card}>
            {deflectedArticle ? (
              <div style={styles.centerBox}>
                <div style={styles.successCircle}><Sparkles size={36} color="#16a34a" /></div>
                <h2 style={{ margin: '10px 0 6px', fontSize: '20px', color: '#0f172a' }}>Que bom que resolveu!</h2>
                <div style={styles.muted}>
                  Ficamos felizes que a dica <strong>"{deflectedArticle.title}"</strong> ajudou você na hora.
                </div>
                <button type="button" onClick={handleResetNew} style={{ ...styles.btnPrimary, marginTop: '18px', width: '100%' }}>
                  Novo
                </button>
              </div>
            ) : createdTicket ? (
              <div style={styles.centerBox}>
                <div style={styles.successCircle}><CheckCircle2 size={38} color="#16a34a" /></div>
                <h2 style={{ margin: '8px 0 4px', fontSize: '20px', color: '#0f172a' }}>Chamado Enviado!</h2>
                <div style={styles.muted}>Guarde o número do seu protocolo:</div>

                <div style={styles.protocolBox}>
                  <span style={styles.protocolBig}>{createdTicket.code}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyProtocol(createdTicket.code)}
                    style={styles.copyIconBtn}
                  >
                    {copiedCode ? <Check size={16} color="#16a34a" /> : <Copy size={16} />}
                    {copiedCode ? 'Copiado' : 'Copiar'}
                  </button>
                </div>

                <div style={styles.emailHintBox}>
                  <Mail size={16} color="#4338ca" style={{ flexShrink: 0 }} />
                  <span>
                    As atualizações serão enviadas para <strong>{createdTicket.requesterEmail}</strong>
                    {createdTicket.managerEmail ? (
                      <> e cópia para o gestor <strong>{createdTicket.managerEmail}</strong></>
                    ) : null}.
                  </span>
                </div>

                <div style={{ fontSize: '13px', color: '#64748b', marginTop: '6px' }}>
                  Prazo estimado: <strong>{createdTicket.slaHours || 24}h</strong>
                </div>

                <div style={{ display: 'flex', gap: '10px', width: '100%', marginTop: '18px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('track');
                      setLookupQuery(createdTicket.code);
                      runLookup(createdTicket.code);
                    }}
                    style={{ ...styles.btnSecondary, flex: 1 }}
                  >
                    Acompanhar
                  </button>
                  <button type="button" onClick={handleResetNew} style={{ ...styles.btnPrimary, flex: 1 }}>
                    Novo
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={styles.form}>
                {/* QR Asset Banner */}
                {assetLoading && (
                  <div style={styles.assetBanner}>
                    <RefreshCw size={16} className="spin" /> Identificando equipamento...
                  </div>
                )}
                {linkedAsset && (
                  <div style={styles.assetBanner}>
                    <HardDrive size={18} color="#4338ca" style={{ flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#4338ca', textTransform: 'uppercase' }}>
                        Equipamento Identificado
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#1e1b4b' }}>
                        {linkedAsset.code} — {linkedAsset.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLinkedAsset(null)}
                      style={styles.assetClearBtn}
                      title="Remover"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {formError && (
                  <div style={styles.errorBox}>
                    <AlertCircle size={18} style={{ flexShrink: 0 }} />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Identification */}
                <div style={styles.gridTwo}>
                  <div>
                    <label style={styles.label}>Nome *</label>
                    <input
                      type="text"
                      required
                      placeholder="Seu nome"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      style={styles.input}
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <label style={styles.label}>Setor *</label>
                    <select
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      style={styles.input}
                    >
                      {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={styles.label}>E-mail *</label>
                  <input
                    type="email"
                    required
                    placeholder="voce@clinica.com.br"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={styles.input}
                    autoComplete="email"
                    inputMode="email"
                  />
                  <div style={styles.helperText}>Obrigatório para você receber o andamento por e-mail.</div>
                </div>

                <div>
                  <label style={styles.label}>Gestor</label>
                  <input
                    type="email"
                    placeholder="gestor@clinica.com.br (opcional)"
                    value={managerEmail}
                    onChange={(e) => setManagerEmail(e.target.value)}
                    style={styles.input}
                    inputMode="email"
                  />
                  <div style={styles.helperText}>Opcional: recebe a abertura e todas as atualizações por e-mail.</div>
                </div>

                {/* Category chips */}
                <div>
                  <label style={styles.label}>Categoria</label>
                  <div style={styles.catGrid}>
                    {CATEGORIES.map(cat => {
                      const IconComp = cat.icon;
                      const active = category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          style={{
                            ...styles.catChip,
                            ...(active ? styles.catChipActive : {})
                          }}
                        >
                          <IconComp size={20} color={active ? '#4f46e5' : '#64748b'} />
                          <span style={{ fontSize: '13px', fontWeight: active ? 700 : 600, color: active ? '#312e81' : '#334155' }}>
                            {cat.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label style={styles.label}>Descrição *</label>
                  <textarea
                    rows="3"
                    required
                    placeholder="Conte rapidamente o que aconteceu..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    style={styles.textarea}
                  />
                </div>

                {/* Smart Wiki Self-Service Deflection */}
                {suggestedWiki.length > 0 && (
                  <div style={styles.wikiWrap}>
                    <div style={styles.wikiHeader}>
                      <BookOpen size={15} color="#047857" />
                      <span>Dica rápida — veja se isso resolve agora:</span>
                    </div>
                    {suggestedWiki.map(art => {
                      const expanded = expandedWikiId === art.id;
                      return (
                        <div key={art.id} style={styles.wikiItem}>
                          <button
                            type="button"
                            onClick={() => setExpandedWikiId(expanded ? null : art.id)}
                            style={styles.wikiToggle}
                          >
                            <span style={{ flex: 1, textAlign: 'left', fontWeight: 700, fontSize: '13px', color: '#065f46' }}>
                              {art.title}
                            </span>
                            {expanded ? <ChevronDown size={16} color="#047857" /> : <ChevronRight size={16} color="#047857" />}
                          </button>
                          {expanded && (
                            <div style={styles.wikiBody}>
                              <ol style={{ margin: '0 0 10px', paddingLeft: '18px', fontSize: '13px', color: '#334155', lineHeight: 1.5 }}>
                                {(art.steps || []).map((step, i) => (
                                  <li key={i} style={{ marginBottom: '4px' }}>{step}</li>
                                ))}
                              </ol>
                              <button
                                type="button"
                                onClick={() => handleDeflected(art)}
                                style={styles.wikiSolvedBtn}
                              >
                                <CheckCircle2 size={15} /> Resolveu
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Urgency */}
                <div>
                  <label style={styles.label}>Urgência</label>
                  <div style={styles.urgencyRow}>
                    {URGENCY_OPTIONS.map(opt => {
                      const active = priority === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPriority(opt.id)}
                          style={{
                            ...styles.urgencyBtn,
                            backgroundColor: active ? opt.bg : '#f8fafc',
                            borderColor: active ? opt.border : '#e2e8f0',
                            color: active ? opt.color : '#475569'
                          }}
                        >
                          <span style={{ fontWeight: 700, fontSize: '14px' }}>{opt.label}</span>
                          <span style={{ fontSize: '11px', opacity: 0.85 }}>{opt.sla}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Photo */}
                <div>
                  <label style={styles.label}>Foto</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    style={{ display: 'none' }}
                  />
                  {attachmentDataUrl ? (
                    <div style={styles.previewRow}>
                      <img src={attachmentDataUrl} alt="Anexo" style={styles.previewImg} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {attachmentName || 'Foto anexada'}
                        </div>
                        <button
                          type="button"
                          onClick={() => { setAttachmentDataUrl(''); setAttachmentName(''); }}
                          style={styles.removePhotoBtn}
                        >
                          <X size={13} /> Remover
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={() => fileInputRef.current?.click()}
                      style={styles.photoBtn}
                    >
                      <Camera size={18} color="#475569" />
                      <span>{compressing ? 'Processando...' : 'Anexar'}</span>
                    </button>
                  )}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={submitting || compressing}
                  style={{ ...styles.btnPrimary, width: '100%', marginTop: '4px' }}
                >
                  {submitting ? (
                    <><RefreshCw size={18} className="spin" /> Enviando...</>
                  ) : (
                    <>Enviar <ArrowRight size={18} /></>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB: ACOMPANHAR */}
        {activeTab === 'track' && (
          <div style={styles.card}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runLookup(lookupQuery);
              }}
              style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}
            >
              <input
                type="text"
                placeholder="Protocolo ou e-mail"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                style={{ ...styles.input, flex: 1 }}
              />
              <button type="submit" disabled={lookupLoading} style={styles.searchBtn}>
                <Search size={18} /> Buscar
              </button>
            </form>

            {lookupLoading ? (
              <div style={styles.centerBox}>
                <RefreshCw size={24} color="#4f46e5" className="spin" />
                <div style={styles.muted}>Buscando chamados...</div>
              </div>
            ) : !lookupSearched ? (
              <div style={styles.centerBox}>
                <Clock size={30} color="#94a3b8" />
                <div style={styles.muted}>Digite seu protocolo ou e-mail para acompanhar.</div>
              </div>
            ) : lookupResults.length === 0 ? (
              <div style={styles.centerBox}>
                <AlertCircle size={30} color="#94a3b8" />
                <div style={styles.muted}>Nenhum chamado encontrado.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {lookupResults.map(ticket => {
                  const sb = STATUS_BADGE[ticket.status] || { bg: '#f1f5f9', color: '#334155' };
                  const isResolved = ['Resolvida', 'Concluída'].includes(ticket.status);
                  const draft = csatDrafts[ticket.id] || {
                    rating: ticket.csatRating || 5,
                    comment: ticket.csatComment || '',
                    saving: false,
                    done: Boolean(ticket.csatRating)
                  };

                  return (
                    <div key={ticket.id} style={styles.ticketCard}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={styles.protocolTag}>{ticket.code}</span>
                        <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700, backgroundColor: sb.bg, color: sb.color }}>
                          {ticket.status}
                        </span>
                      </div>

                      <div style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a', marginTop: '6px' }}>{ticket.title}</div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                        {ticket.sector} • {new Date(ticket.openDate).toLocaleString('pt-BR')}
                      </div>

                      {ticket.assignedTechnician && (
                        <div style={{ fontSize: '13px', color: '#4338ca', fontWeight: 600, marginTop: '6px' }}>
                          Técnico: {ticket.assignedTechnician}
                        </div>
                      )}

                      {(ticket.diagnostic || ticket.solutionApplied) && (
                        <div style={styles.solutionBox}>
                          {ticket.diagnostic && <div><strong>Diagnóstico:</strong> {ticket.diagnostic}</div>}
                          {ticket.solutionApplied && <div style={{ marginTop: '4px' }}><strong>Solução:</strong> {ticket.solutionApplied}</div>}
                        </div>
                      )}

                      {/* Recent timeline */}
                      {Array.isArray(ticket.timelineLogs) && ticket.timelineLogs.length > 0 && (
                        <div style={styles.timelineMini}>
                          {ticket.timelineLogs.slice(0, 3).map((log, i) => (
                            <div key={log.id || i} style={{ fontSize: '12px', color: '#475569', padding: '4px 0', borderBottom: i < Math.min(2, ticket.timelineLogs.length - 1) ? '1px solid #f1f5f9' : 'none' }}>
                              <span style={{ fontWeight: 700, color: '#0f172a' }}>{new Date(log.date).toLocaleDateString('pt-BR')}</span> — {log.note}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* CSAT inline when resolved */}
                      {isResolved && (
                        <div style={styles.csatBox}>
                          {draft.done ? (
                            <div style={{ textAlign: 'center', fontSize: '13px', color: '#166534', fontWeight: 700 }}>
                              ⭐ Avaliado com {draft.rating}/5 {draft.comment ? `— "${draft.comment}"` : ''}
                            </div>
                          ) : (
                            <div>
                              <div style={{ textAlign: 'center', fontSize: '13px', fontWeight: 700, color: '#166534', marginBottom: '6px' }}>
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
                                placeholder="Comentário opcional..."
                                value={draft.comment}
                                onChange={(e) => setCsatDrafts(prev => ({
                                  ...prev,
                                  [ticket.id]: { ...draft, comment: e.target.value }
                                }))}
                                style={{ ...styles.input, marginTop: '8px', fontSize: '14px' }}
                              />
                              <button
                                type="button"
                                disabled={draft.saving}
                                onClick={() => handleSaveCsat(ticket)}
                                style={{ ...styles.wikiSolvedBtn, width: '100%', justifyContent: 'center', marginTop: '8px', padding: '10px' }}
                              >
                                <Check size={16} /> {draft.saving ? 'Salvando...' : 'Avaliar'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div style={styles.footer}>
          Nex-Ai CLINIC • Central de Suporte T.I.
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(180deg, #eef2ff 0%, #f8fafc 38%, #f1f5f9 100%)',
    padding: '14px 12px 32px',
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    boxSizing: 'border-box'
  },
  shell: {
    maxWidth: '540px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  header: {
    background: 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)',
    borderRadius: '18px',
    padding: '16px',
    color: '#ffffff',
    boxShadow: '0 10px 25px -8px rgba(79, 70, 229, 0.45)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  logoBox: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    background: 'rgba(255,255,255,0.18)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  brandTitle: {
    fontSize: '18px',
    fontWeight: 800,
    lineHeight: 1.2
  },
  brandSub: {
    fontSize: '12px',
    opacity: 0.9
  },
  tabs: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '6px',
    background: 'rgba(15, 23, 42, 0.2)',
    padding: '4px',
    borderRadius: '12px'
  },
  tabBtn: {
    border: 'none',
    borderRadius: '9px',
    padding: '10px 12px',
    fontSize: '14px',
    fontWeight: 700,
    background: 'transparent',
    color: 'rgba(255,255,255,0.85)',
    cursor: 'pointer',
    minHeight: '42px'
  },
  tabBtnActive: {
    background: '#ffffff',
    color: '#312e81',
    boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
  },
  card: {
    background: '#ffffff',
    borderRadius: '18px',
    padding: '18px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 6px 20px -8px rgba(15, 23, 42, 0.1)'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  gridTwo: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px'
  },
  label: {
    display: 'block',
    fontSize: '12px',
    fontWeight: 700,
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    marginBottom: '5px'
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '12px',
    borderRadius: '11px',
    border: '1px solid #cbd5e1',
    fontSize: '16px',
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none',
    minHeight: '46px'
  },
  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '12px',
    borderRadius: '11px',
    border: '1px solid #cbd5e1',
    fontSize: '16px',
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none',
    fontFamily: 'inherit',
    resize: 'vertical'
  },
  helperText: {
    fontSize: '11px',
    color: '#64748b',
    marginTop: '4px'
  },
  catGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px'
  },
  catChip: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '12px 6px',
    borderRadius: '12px',
    border: '1.5px solid #e2e8f0',
    background: '#f8fafc',
    cursor: 'pointer',
    minHeight: '68px'
  },
  catChipActive: {
    borderColor: '#4f46e5',
    background: '#eef2ff'
  },
  urgencyRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px'
  },
  urgencyBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    padding: '10px 6px',
    borderRadius: '12px',
    border: '1.5px solid #e2e8f0',
    cursor: 'pointer',
    minHeight: '54px'
  },
  photoBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: '100%',
    padding: '12px',
    borderRadius: '11px',
    border: '1.5px dashed #cbd5e1',
    background: '#f8fafc',
    color: '#475569',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    minHeight: '46px'
  },
  previewRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px',
    borderRadius: '11px',
    border: '1px solid #cbd5e1',
    background: '#f8fafc'
  },
  previewImg: {
    width: '58px',
    height: '58px',
    objectFit: 'cover',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    flexShrink: 0
  },
  removePhotoBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    marginTop: '4px',
    border: 'none',
    background: '#fee2e2',
    color: '#b91c1c',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    background: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '12px',
    padding: '14px 18px',
    fontSize: '16px',
    fontWeight: 700,
    cursor: 'pointer',
    minHeight: '50px',
    boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)'
  },
  btnSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    background: '#f1f5f9',
    color: '#1e293b',
    border: '1px solid #cbd5e1',
    borderRadius: '12px',
    padding: '12px 16px',
    fontSize: '15px',
    fontWeight: 700,
    cursor: 'pointer',
    minHeight: '48px'
  },
  searchBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    background: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: '11px',
    padding: '0 16px',
    fontSize: '14px',
    fontWeight: 700,
    cursor: 'pointer',
    minHeight: '46px',
    whiteSpace: 'nowrap'
  },
  assetBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: '#eef2ff',
    border: '1px solid #c7d2fe',
    borderRadius: '12px',
    padding: '10px 12px',
    fontSize: '13px',
    color: '#312e81'
  },
  assetClearBtn: {
    border: 'none',
    background: 'transparent',
    color: '#6366f1',
    cursor: 'pointer',
    padding: '4px'
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#fee2e2',
    border: '1px solid #fca5a5',
    color: '#991b1b',
    borderRadius: '11px',
    padding: '10px 12px',
    fontSize: '13px',
    fontWeight: 600
  },
  wikiWrap: {
    background: '#ecfdf5',
    border: '1px solid #a7f3d0',
    borderRadius: '12px',
    padding: '10px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  wikiHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 700,
    color: '#065f46'
  },
  wikiItem: {
    background: '#ffffff',
    border: '1px solid #a7f3d0',
    borderRadius: '9px',
    overflow: 'hidden'
  },
  wikiToggle: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    border: 'none',
    background: 'transparent',
    padding: '10px 12px',
    cursor: 'pointer'
  },
  wikiBody: {
    padding: '0 12px 12px',
    borderTop: '1px solid #d1fae5',
    paddingTop: '8px'
  },
  wikiSolvedBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: '#16a34a',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 14px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  centerBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    padding: '18px 8px',
    gap: '8px'
  },
  successCircle: {
    width: '68px',
    height: '68px',
    borderRadius: '50%',
    background: '#dcfce7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  protocolBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    background: '#f8fafc',
    border: '2px dashed #4f46e5',
    borderRadius: '12px',
    padding: '12px 16px',
    marginTop: '8px',
    width: '100%',
    boxSizing: 'border-box',
    flexWrap: 'wrap'
  },
  protocolBig: {
    fontSize: '22px',
    fontWeight: 900,
    color: '#312e81',
    letterSpacing: '0.5px'
  },
  copyIconBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    background: '#eef2ff',
    color: '#4338ca',
    border: '1px solid #c7d2fe',
    borderRadius: '8px',
    padding: '6px 10px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  emailHintBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#eef2ff',
    borderRadius: '10px',
    padding: '10px 12px',
    fontSize: '13px',
    color: '#312e81',
    width: '100%',
    boxSizing: 'border-box',
    marginTop: '8px',
    textAlign: 'left'
  },
  muted: {
    fontSize: '14px',
    color: '#64748b',
    lineHeight: 1.4
  },
  ticketCard: {
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '14px',
    background: '#ffffff'
  },
  protocolTag: {
    display: 'inline-block',
    fontSize: '12px',
    fontWeight: 800,
    color: '#4338ca',
    background: '#eef2ff',
    padding: '3px 8px',
    borderRadius: '6px'
  },
  solutionBox: {
    marginTop: '10px',
    background: '#f8fafc',
    borderLeft: '3px solid #4f46e5',
    borderRadius: '6px',
    padding: '8px 10px',
    fontSize: '13px',
    color: '#334155',
    lineHeight: 1.45
  },
  timelineMini: {
    marginTop: '8px',
    paddingTop: '6px',
    borderTop: '1px solid #f1f5f9'
  },
  csatBox: {
    marginTop: '10px',
    background: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '10px',
    padding: '12px'
  },
  evalTicketBox: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '12px'
  },
  quoteBox: {
    background: '#f8fafc',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '13px',
    color: '#475569',
    fontStyle: 'italic'
  },
  footer: {
    textAlign: 'center',
    fontSize: '12px',
    color: '#94a3b8',
    paddingTop: '4px'
  }
};
