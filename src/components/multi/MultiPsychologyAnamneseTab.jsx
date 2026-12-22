import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  Brain, Plus, Search, Download, Share2, Edit3, Trash2,
  AlertTriangle, Copy, X, QrCode, ExternalLink,
  Send, Moon, HeartHandshake, ShieldAlert, CheckCircle2,
  Link2, MessageSquareHeart
} from 'lucide-react';
import {
  getPsychologyAnamneses,
  deletePsychologyAnamnese,
  exportPsychologyAnamnesesToExcel
} from '../../services/firebase/multiService';
import {
  calcularAlertasPsicologicos,
  calcularResumoPsicologia
} from '../../utils/psychologyAnamnesisQuestions';
import PsychologyAnamneseForm from './PsychologyAnamneseForm';
import PsychologyAnamnesePatientView from './PsychologyAnamnesePatientView';

export default function MultiPsychologyAnamneseTab({ unitId = 'betim', currentUser = null }) {
  const [anamneses, setAnamneses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTurno, setFilterTurno] = useState('all');
  const [filterAlerta, setFilterAlerta] = useState('all');

  // Modais
  const [selectedAnamnese, setSelectedAnamnese] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showPatientKiosk, setShowPatientKiosk] = useState(false);
  const [kioskData, setKioskData] = useState(null);
  const [shareModalItem, setShareModalItem] = useState(null);
  const [showPublicLinkModal, setShowPublicLinkModal] = useState(false);
  const [publicQrDataUrl, setPublicQrDataUrl] = useState('');
  const [copiedText, setCopiedText] = useState(false);
  const [copiedPublicUrl, setCopiedPublicUrl] = useState(false);

  const publicPsychologyUrl = `${window.location.origin}/psicologia`;

  useEffect(() => {
    if (!showPublicLinkModal) return;
    QRCode.toDataURL(publicPsychologyUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#5b21b6', light: '#ffffff' }
    })
      .then(url => setPublicQrDataUrl(url))
      .catch(() => setPublicQrDataUrl(''));
  }, [showPublicLinkModal, publicPsychologyUrl]);

  useEffect(() => {
    loadData();
  }, [unitId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getPsychologyAnamneses(unitId);
      setAnamneses(data || []);
    } catch (err) {
      console.warn('Erro ao carregar avaliações psicológicas:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Deseja realmente remover a avaliação psicológica de "${name}"?`)) return;
    try {
      await deletePsychologyAnamnese(id, currentUser);
      setAnamneses(prev => prev.filter(x => x.id !== id));
    } catch {
      alert('Erro ao excluir registro.');
    }
  };

  const resumo = useMemo(() => calcularResumoPsicologia(anamneses), [anamneses]);

  const filteredList = useMemo(() => {
    return anamneses.filter(a => {
      if (searchTerm) {
        const s = searchTerm.toLowerCase();
        const sDigits = searchTerm.replace(/\D/g, '');
        const nome = (a.nomeCompleto || '').toLowerCase();
        const cpfStr = String(a.cpf || '').replace(/\D/g, '');
        const tel = (a.telefonePrincipal || '').toLowerCase();
        if (!nome.includes(s) && !(sDigits && cpfStr.includes(sDigits)) && !tel.includes(s)) {
          return false;
        }
      }

      if (filterTurno !== 'all') {
        if (!a.escalaTurno || !a.escalaTurno.includes(filterTurno)) return false;
      }

      if (filterAlerta !== 'all') {
        const als = calcularAlertasPsicologicos(a);
        if (filterAlerta === 'prioritarios' && !(a.statusAcompanhamento === 'Prioritário' || als.some(x => x.gravidade === 'critica' || x.gravidade === 'alta'))) return false;
        if (filterAlerta === 'solicitacoes' && a.gostariaConversarPsicologa !== 'Sim') return false;
        if (filterAlerta === 'ansiedade' && !(a.ansiedadeFrequencia === 'Frequentemente' || a.ansiedadeFrequencia === 'Sempre')) return false;
        if (filterAlerta === 'sono' && !(a.sono === 'Ruim' || a.sono === 'Muito ruim')) return false;
        if (filterAlerta === 'apoio' && !als.some(x => x.tipo === 'apoio')) return false;
      }

      return true;
    });
  }, [anamneses, searchTerm, filterTurno, filterAlerta]);

  const handleExport = () => {
    exportPsychologyAnamnesesToExcel(
      filteredList,
      `Avaliacao_Psicologica_${unitId}_${new Date().toISOString().substring(0, 10)}.xlsx`
    );
  };

  const getShareLink = (item) => {
    const base = window.location.origin;
    const patId = item.patientId || item.id || 'novo';
    return `${base}/?anamnese_psicologia=${patId}`;
  };

  const handleCopyText = (text, setter) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2500);
  };

  const kpiCards = [
    { key: 'all', label: 'Respondidos', value: resumo.total, sub: `${resumo.vinculados} vinculados`, color: '#7c3aed', bg: '#f5f3ff', icon: CheckCircle2 },
    { key: 'prioritarios', label: 'Prioritários', value: resumo.prioritarios, sub: `${resumo.viaLink} via link`, color: '#dc2626', bg: '#fef2f2', icon: ShieldAlert },
    { key: 'solicitacoes', label: 'Solicitações', value: resumo.solicitouAtendimento, sub: 'Pediram conversa', color: '#0284c7', bg: '#f0f9ff', icon: MessageSquareHeart },
    { key: 'ansiedade', label: 'Ansiedade', value: resumo.ansiedadeFrequente, sub: 'Frequente/Sempre', color: '#d97706', bg: '#fffbeb', icon: AlertTriangle },
    { key: 'sono', label: 'Sono', value: resumo.sonoAlterado, sub: 'Ruim/Muito ruim', color: '#6d28d9', bg: '#ede9fe', icon: Moon },
    { key: 'apoio', label: 'Apoio', value: resumo.faltaApoio, sub: 'Carência', color: '#e11d48', bg: '#fff1f2', icon: HeartHandshake }
  ];

  const analyticalCards = [
    { title: 'Emocional', icon: Brain, color: '#7c3aed', badge: `${resumo.prioritarios} prioritários`, items: resumo.emocionalDist },
    { title: 'Sono', icon: Moon, color: '#0284c7', badge: `${resumo.sonoAlterado} alterados`, items: resumo.sonoDist },
    { title: 'Apoio', icon: HeartHandshake, color: '#059669', badge: `${resumo.faltaApoio} carentes`, items: resumo.apoioDist },
    { title: 'Assuntos', icon: MessageSquareHeart, color: '#ea580c', badge: `${resumo.solicitouAtendimento} pedidos`, items: resumo.assuntosDist }
  ];

  return (
    <div style={styles.container}>
      {/* 6 KPIs CLICÁVEIS (RÓTULOS DE 1 PALAVRA) */}
      <div style={styles.kpiGrid}>
        {kpiCards.map((k) => {
          const Icon = k.icon;
          const active = filterAlerta === k.key;
          return (
            <button
              key={k.key}
              type="button"
              onClick={() => setFilterAlerta(prev => (prev === k.key ? 'all' : k.key))}
              style={{
                ...styles.kpiCard,
                borderColor: active ? k.color : 'var(--border-color, #e2e8f0)',
                boxShadow: active ? `0 0 0 2px ${k.color}33` : 'none'
              }}
            >
              <div style={{ ...styles.kpiIcon, backgroundColor: k.bg, color: k.color }}>
                <Icon size={20} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ ...styles.kpiVal, color: k.color }}>{k.value}</div>
                <div style={styles.kpiLabel}>{k.label}</div>
                <div style={styles.kpiSub}>{k.sub}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 4 CARDS ANALÍTICOS */}
      <div style={styles.analyticsGrid}>
        {analyticalCards.map((card) => {
          const Icon = card.icon;
          const denom = Math.max(1, resumo.total);
          return (
            <div
              key={card.title}
              style={{
                backgroundColor: 'var(--bg-card, #ffffff)',
                border: '1px solid var(--border-color, #e2e8f0)',
                borderTop: `3px solid ${card.color}`,
                borderRadius: '12px',
                padding: '0.85rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary, #0f172a)' }}>
                  <Icon size={15} color={card.color} />
                  <span>{card.title}</span>
                </div>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: card.color, backgroundColor: '#f8fafc', padding: '0.15rem 0.45rem', borderRadius: '999px', border: '1px solid #e2e8f0' }}>
                  {card.badge}
                </span>
              </div>

              {card.items.length === 0 ? (
                <div style={{ fontSize: '0.76rem', color: '#94a3b8', padding: '0.35rem 0' }}>
                  Aguardando respostas pelo link público.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {card.items.map((it) => {
                    const pct = Math.min(100, Math.round((it.count / denom) * 100));
                    return (
                      <div key={it.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', color: '#334155' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }} title={it.label}>
                            {it.label}
                          </span>
                          <strong>{it.count} ({pct}%)</strong>
                        </div>
                        <div style={{ height: '5px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, backgroundColor: card.color, borderRadius: '999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* BARRA DE AÇÕES */}
      <div style={styles.actionsBar}>
        <div style={styles.searchBox}>
          <Search size={16} color="var(--text-secondary)" />
          <input
            type="text"
            placeholder="Buscar por paciente, CPF ou telefone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={styles.searchInput}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select value={filterTurno} onChange={(e) => setFilterTurno(e.target.value)} style={styles.selectFilter}>
            <option value="all">Turno</option>
            <option value="1º turno">1º Turno</option>
            <option value="2º turno">2º Turno</option>
            <option value="3º turno">3º Turno</option>
          </select>

          <select value={filterAlerta} onChange={(e) => setFilterAlerta(e.target.value)} style={styles.selectFilter}>
            <option value="all">Alerta</option>
            <option value="prioritarios">Prioritários</option>
            <option value="solicitacoes">Solicitações</option>
            <option value="ansiedade">Ansiedade</option>
            <option value="sono">Sono</option>
            <option value="apoio">Apoio</option>
          </select>

          <button
            type="button"
            onClick={() => setShowPublicLinkModal(true)}
            style={{
              ...styles.btnSecondary,
              borderColor: '#7c3aed',
              color: '#7c3aed',
              backgroundColor: '#f5f3ff'
            }}
            title="Copiar link público curto (/psicologia) sem login e senha"
          >
            <QrCode size={15} />
            Link
          </button>

          <button type="button" onClick={handleExport} style={styles.btnSecondary} title="Exportar Excel">
            <Download size={15} />
            Exportar
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedAnamnese(null);
              setShowFormModal(true);
            }}
            style={styles.btnPrimary}
          >
            <Plus size={16} />
            Anamnese
          </button>
        </div>
      </div>

      {/* TABELA */}
      <div style={styles.tableCard}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Carregando avaliações psicológicas...
          </div>
        ) : filteredList.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Nenhuma avaliação psicológica encontrada com os filtros selecionados.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.trHead}>
                  <th style={styles.th}>Paciente</th>
                  <th style={styles.th}>Turno</th>
                  <th style={styles.th}>Emocional</th>
                  <th style={styles.th}>Alertas</th>
                  <th style={styles.th}>Status</th>
                  <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((item) => {
                  const alertas = calcularAlertasPsicologicos(item);
                  return (
                    <tr key={item.id} style={styles.trBody}>
                      <td style={styles.td}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {item.nomeCompleto}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.15rem' }}>
                          {item.cpf && <span style={{ fontWeight: 600, color: '#334155' }}>CPF: {item.cpf}</span>}
                          <span>{item.telefonePrincipal || 'Sem telefone'}</span>
                          {(item.patientLinked || item.patientId) ? (
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.08rem 0.4rem', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#166534', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                              <CheckCircle2 size={10} /> Vinculado
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.08rem 0.4rem', borderRadius: '999px', backgroundColor: '#fef3c7', color: '#92400e' }}>
                              Pendente
                            </span>
                          )}
                          {item.origemPreenchimento === 'paciente' && (
                            <span style={styles.badgeViaPaciente}>Link</span>
                          )}
                        </div>
                      </td>

                      <td style={styles.td}>
                        <div style={{ fontSize: '0.82rem' }}>{item.escalaTurno || '-'}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {item.tipoTratamento || ''}
                        </div>
                      </td>

                      <td style={styles.td}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {item.estadoEmocionalAtual || '-'}
                          {item.sono ? <span style={{ fontWeight: 400, fontSize: '0.74rem', color: '#64748b' }}> • Sono: {item.sono}</span> : null}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          {item.comoTemSeSentido || ''}
                        </div>
                      </td>

                      <td style={styles.td}>
                        {alertas.length === 0 ? (
                          <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>Estável</span>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                            {alertas.slice(0, 3).map((al, i) => (
                              <span key={i} style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '0.12rem 0.45rem',
                                borderRadius: '999px',
                                backgroundColor: al.gravidade === 'critica' ? '#fee2e2' : al.gravidade === 'alta' ? '#ffedd5' : '#fef9c3',
                                color: al.gravidade === 'critica' ? '#991b1b' : al.gravidade === 'alta' ? '#9a3412' : '#854d0e'
                              }}>
                                {al.rotulo}
                              </span>
                            ))}
                            {alertas.length > 3 && (
                              <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>
                                +{alertas.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td style={styles.td}>
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '999px',
                          backgroundColor: item.statusAcompanhamento === 'Prioritário' ? '#fee2e2' : item.statusAcompanhamento === 'Concluído' ? '#dcfce7' : '#ede9fe',
                          color: item.statusAcompanhamento === 'Prioritário' ? '#991b1b' : item.statusAcompanhamento === 'Concluído' ? '#166534' : '#5b21b6'
                        }}>
                          {item.statusAcompanhamento || 'Triagem'}
                        </span>
                      </td>

                      <td style={{ ...styles.td, textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAnamnese(item);
                              setShowFormModal(true);
                            }}
                            style={styles.actionIconBtn}
                            title="Editar"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setShareModalItem(item)}
                            style={styles.actionIconBtn}
                            title="Enviar link"
                          >
                            <Share2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id, item.nomeCompleto)}
                            style={{ ...styles.actionIconBtn, color: '#dc2626' }}
                            title="Excluir"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL FORMULÁRIO INTERNO */}
      {showFormModal && (
        <PsychologyAnamneseForm
          anamnese={selectedAnamnese}
          unitId={unitId}
          currentUser={currentUser}
          onClose={() => setShowFormModal(false)}
          onSaved={() => loadData()}
          onOpenPatientMode={(data) => {
            setKioskData(data);
            setShowFormModal(false);
            setShowPatientKiosk(true);
          }}
        />
      )}

      {/* MODAL MODO TOTEM / PACIENTE */}
      {showPatientKiosk && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, overflowY: 'auto', backgroundColor: '#f1f5f9' }}>
          <PsychologyAnamnesePatientView
            initialData={kioskData}
            onFinished={() => {
              setShowPatientKiosk(false);
              setKioskData(null);
              loadData();
            }}
          />
        </div>
      )}

      {/* MODAL LINK PÚBLICO (/psicologia) */}
      {showPublicLinkModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.shareModal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, color: '#5b21b6', fontSize: '1.05rem' }}>
                <Link2 size={18} />
                <span>Link Público</span>
              </div>
              <button type="button" onClick={() => setShowPublicLinkModal(false)} style={styles.btnCloseModal}>
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.84rem', color: '#475569', margin: '0 0 1rem 0', lineHeight: 1.45 }}>
              Compartilhe este endereço com os pacientes. Não exige login ou senha e vincula automaticamente pelo <strong>CPF</strong>.
            </p>

            {publicQrDataUrl && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
                <img src={publicQrDataUrl} alt="QR Code Avaliação Psicológica" style={{ width: '190px', height: '190px', borderRadius: '12px', border: '1px solid #ddd6fe', padding: '0.4rem', backgroundColor: '#fff' }} />
              </div>
            )}

            <div style={styles.linkBox}>{publicPsychologyUrl}</div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleCopyText(publicPsychologyUrl, setCopiedPublicUrl)}
                style={{ ...styles.btnPrimary, flex: 1, justifyContent: 'center' }}
              >
                <Copy size={15} />
                {copiedPublicUrl ? 'Copiado' : 'Copiar'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Olá! Por favor, preencha seu Relatório de Avaliação Psicológica pelo link: ${publicPsychologyUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...styles.btnWhats, flex: 1, justifyContent: 'center', textDecoration: 'none' }}
              >
                <Send size={15} />
                WhatsApp
              </a>
              <a
                href={publicPsychologyUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...styles.btnSecondary, justifyContent: 'center', textDecoration: 'none' }}
              >
                <ExternalLink size={15} />
                Abrir
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL COMPARTILHAMENTO INDIVIDUAL */}
      {shareModalItem && (
        <div style={styles.modalOverlay}>
          <div style={styles.shareModal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <div style={{ fontWeight: 800, color: '#0f172a' }}>Enviar</div>
              <button type="button" onClick={() => setShareModalItem(null)} style={styles.btnCloseModal}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#475569', margin: '0 0 0.75rem 0' }}>
              Paciente: <strong>{shareModalItem.nomeCompleto}</strong>
            </p>
            <div style={styles.linkBox}>{getShareLink(shareModalItem)}</div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button
                type="button"
                onClick={() => handleCopyText(getShareLink(shareModalItem), setCopiedText)}
                style={{ ...styles.btnPrimary, flex: 1, justifyContent: 'center' }}
              >
                <Copy size={15} />
                {copiedText ? 'Copiado' : 'Copiar'}
              </button>
              <a
                href={`https://wa.me/${String(shareModalItem.telefonePrincipal || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${shareModalItem.nomeCompleto}! Preencha sua Avaliação Psicológica pelo link: ${getShareLink(shareModalItem)}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...styles.btnWhats, flex: 1, justifyContent: 'center', textDecoration: 'none' }}
              >
                <Send size={15} />
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '0.75rem'
  },
  kpiCard: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '12px',
    padding: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.7rem',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  kpiIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  kpiVal: {
    fontSize: '1.35rem',
    fontWeight: 800,
    lineHeight: 1.1
  },
  kpiLabel: {
    fontSize: '0.78rem',
    fontWeight: 700,
    color: 'var(--text-primary, #0f172a)'
  },
  kpiSub: {
    fontSize: '0.68rem',
    color: 'var(--text-secondary, #64748b)'
  },
  analyticsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.75rem'
  },
  actionsBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
    backgroundColor: 'var(--bg-card, #ffffff)',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    border: '1px solid var(--border-color, #e2e8f0)'
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flex: '1 1 240px',
    backgroundColor: '#f8fafc',
    padding: '0.45rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #e2e8f0'
  },
  searchInput: {
    border: 'none',
    backgroundColor: 'transparent',
    outline: 'none',
    width: '100%',
    fontSize: '0.86rem'
  },
  selectFilter: {
    padding: '0.45rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: 600,
    color: '#334155',
    cursor: 'pointer'
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.5rem 0.95rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#7c3aed',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  btnSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.5rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontWeight: 600,
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  btnWhats: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.5rem 0.85rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#16a34a',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  tableCard: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '12px',
    overflow: 'hidden'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.85rem'
  },
  trHead: {
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0'
  },
  th: {
    textAlign: 'left',
    padding: '0.7rem 0.9rem',
    fontSize: '0.74rem',
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.03em'
  },
  trBody: {
    borderBottom: '1px solid #f1f5f9'
  },
  td: {
    padding: '0.75rem 0.9rem',
    verticalAlign: 'middle'
  },
  badgeViaPaciente: {
    fontSize: '0.66rem',
    fontWeight: 700,
    padding: '0.08rem 0.4rem',
    borderRadius: '999px',
    backgroundColor: '#f5f3ff',
    color: '#6d28d9',
    border: '1px solid #ddd6fe'
  },
  actionIconBtn: {
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    color: '#475569',
    borderRadius: '7px',
    padding: '0.35rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1200,
    padding: '1rem'
  },
  shareModal: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '440px',
    padding: '1.25rem',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)'
  },
  btnCloseModal: {
    border: 'none',
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderRadius: '8px',
    padding: '0.35rem',
    cursor: 'pointer',
    display: 'inline-flex'
  },
  linkBox: {
    padding: '0.6rem 0.8rem',
    borderRadius: '8px',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    fontSize: '0.8rem',
    color: '#0f172a',
    wordBreak: 'break-all',
    fontFamily: 'monospace'
  }
};

