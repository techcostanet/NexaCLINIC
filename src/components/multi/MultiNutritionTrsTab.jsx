import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  FileSpreadsheet, Plus, Search, Download, Share2, Edit3, Trash2,
  AlertTriangle, Copy, X, QrCode, ExternalLink, Send, Activity,
  Droplets, Flame, Pill, ShieldAlert, CheckCircle2, Link2, FileText, Accessibility
} from 'lucide-react';
import {
  getNutritionTrsList,
  deleteNutritionTrs,
  exportNutritionTrsToExcel
} from '../../services/firebase/multiService';
import {
  calcularAlertasTrs,
  calcularResumoTrs,
  normalizeTrsArray
} from '../../utils/nutritionTrsQuestions';
import { generateNutritionTrsPdf } from '../../utils/nutritionTrsPdfGenerator';
import NutritionTrsForm from './NutritionTrsForm';
import NutritionTrsPatientView from './NutritionTrsPatientView';

export default function MultiNutritionTrsTab({ unitId = 'betim', currentUser = null }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTurno, setFilterTurno] = useState('all');
  const [filterAlerta, setFilterAlerta] = useState('all');

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showPatientKiosk, setShowPatientKiosk] = useState(false);
  const [kioskData, setKioskData] = useState(null);
  const [shareModalItem, setShareModalItem] = useState(null);
  const [showPublicLinkModal, setShowPublicLinkModal] = useState(false);
  const [publicQrDataUrl, setPublicQrDataUrl] = useState('');
  const [copiedText, setCopiedText] = useState(false);
  const [copiedPublicUrl, setCopiedPublicUrl] = useState(false);

  const publicTrsUrl = `${window.location.origin}/trs`;

  useEffect(() => {
    if (!showPublicLinkModal) return;
    QRCode.toDataURL(publicTrsUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#0e7490', light: '#ffffff' }
    })
      .then(url => setPublicQrDataUrl(url))
      .catch(() => setPublicQrDataUrl(''));
  }, [showPublicLinkModal, publicTrsUrl]);

  useEffect(() => {
    loadData();
  }, [unitId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getNutritionTrsList(unitId);
      setRecords(data || []);
    } catch (err) {
      console.warn('Erro ao carregar fichas TRS:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Deseja realmente remover a ficha TRS de "${name}"?`)) return;
    try {
      await deleteNutritionTrs(id, currentUser);
      setRecords(prev => prev.filter(x => x.id !== id));
    } catch {
      alert('Erro ao excluir ficha TRS.');
    }
  };

  const resumo = useMemo(() => calcularResumoTrs(records), [records]);

  const filteredList = useMemo(() => {
    return records.filter(a => {
      if (searchTerm) {
        const s = searchTerm.toLowerCase();
        const sDigits = searchTerm.replace(/\D/g, '');
        const nome = (a.nomeCompleto || '').toLowerCase();
        const cpfStr = String(a.cpf || '').replace(/\D/g, '');
        const cid = (a.cidade || '').toLowerCase();
        if (!nome.includes(s) && !(sDigits && cpfStr.includes(sDigits)) && !cid.includes(s)) return false;
      }

      if (filterTurno !== 'all' && !(a.turno || '').includes(filterTurno)) return false;

      if (filterAlerta !== 'all') {
        const als = calcularAlertasTrs(a);
        const sintomas = normalizeTrsArray(a.sintomasGi);
        const usoSal = normalizeTrsArray(a.usoSal);
        if (filterAlerta === 'risco' && !(a.statusAcompanhamento === 'Prioritário' || als.some(x => x.gravidade === 'critica' || x.gravidade === 'alta'))) return false;
        if (filterAlerta === 'sintomas' && sintomas.length === 0) return false;
        if (filterAlerta === 'diurese' && !(a.diurese === 'Anúria' || a.diurese === 'Oligúria')) return false;
        if (filterAlerta === 'sal' && !(a.salQuantidade === 'Muito' || usoSal.includes('Mesa'))) return false;
        if (filterAlerta === 'suplemento' && a.suplementoModulo !== 'Sim') return false;
        if (filterAlerta === 'edema' && a.edema !== 'Com') return false;
      }

      return true;
    });
  }, [records, searchTerm, filterTurno, filterAlerta]);

  const handleExport = () => {
    exportNutritionTrsToExcel(
      filteredList,
      `Anamnese_Nutricional_TRS_${unitId}_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const getShareLink = (item) => {
    const base = window.location.origin;
    const patId = item.patientId || item.id || 'novo';
    return `${base}/?anamnese_trs=${patId}`;
  };

  const handleCopyText = (text, setter) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2500);
  };

  const kpiCards = [
    { key: 'all', label: 'Respondidos', value: resumo.total, sub: `${resumo.vinculados} vinculados`, color: '#0e7490', bg: '#ecfeff', icon: CheckCircle2 },
    { key: 'risco', label: 'Risco', value: resumo.riscoAlto, sub: `${resumo.viaLink} via link`, color: '#dc2626', bg: '#fef2f2', icon: ShieldAlert },
    { key: 'sintomas', label: 'Sintomas', value: resumo.comSintomas, sub: 'Gastro', color: '#d97706', bg: '#fffbeb', icon: AlertTriangle },
    { key: 'diurese', label: 'Diurese', value: resumo.anuriaOliguria, sub: 'Reduzida', color: '#0284c7', bg: '#f0f9ff', icon: Droplets },
    { key: 'sal', label: 'Sal', value: resumo.salExcessivo, sub: 'Elevado', color: '#ea580c', bg: '#fff7ed', icon: Flame },
    { key: 'suplemento', label: 'Suplemento', value: resumo.usaSuplemento, sub: 'Em uso', color: '#7c3aed', bg: '#f5f3ff', icon: Pill }
  ];

  const analyticalCards = [
    { title: 'Apetite', icon: FileSpreadsheet, color: '#0e7490', badge: `${resumo.total} fichas`, items: resumo.apetiteDist },
    { title: 'Sintomas', icon: Activity, color: '#d97706', badge: `${resumo.comSintomas} ativos`, items: resumo.sintomasDist },
    { title: 'Diurese', icon: Droplets, color: '#0284c7', badge: `${resumo.comEdema} edema`, items: resumo.diureseDist },
    { title: 'Mobilidade', icon: Accessibility, color: '#7c3aed', badge: `IMC ${resumo.imcMedio}`, items: resumo.mobilidadeDist }
  ];

  return (
    <div style={styles.container}>
      {/* CABEÇALHO DE IDENTIFICAÇÃO DA FICHA TRS */}
      <div style={styles.contextStrip}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={styles.contextBadge}>TRS</span>
          <strong style={{ fontSize: '0.88rem', color: '#0c4a6e' }}>
            Ficha de Anamnese Nutricional – Terapia Renal Substitutiva (HD / DP)
          </strong>
        </div>
        <span style={{ fontSize: '0.75rem', color: '#0e7490', fontWeight: 600 }}>
          Link exclusivo: /trs
        </span>
      </div>

      {/* 6 KPIs CLICÁVEIS (1 PALAVRA) */}
      <div style={styles.kpiGrid}>
        {kpiCards.map(k => {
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
        {analyticalCards.map(card => {
          const Icon = card.icon;
          const denom = Math.max(1, resumo.total);
          return (
            <div key={card.title} style={{ backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-color, #e2e8f0)', borderTop: `3px solid ${card.color}`, borderRadius: '12px', padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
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
                  Aguardando respostas pelo link /trs.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {card.items.map(it => {
                    const pct = Math.min(100, Math.round((it.count / denom) * 100));
                    return (
                      <div key={it.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', color: '#334155' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }} title={it.label}>{it.label}</span>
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
            placeholder="Buscar por paciente, CPF ou cidade..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={styles.searchInput}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select value={filterTurno} onChange={(e) => setFilterTurno(e.target.value)} style={styles.selectFilter}>
            <option value="all">Turno</option>
            <option value="1º">1º Turno</option>
            <option value="2º">2º Turno</option>
            <option value="3º">3º Turno</option>
          </select>

          <select value={filterAlerta} onChange={(e) => setFilterAlerta(e.target.value)} style={styles.selectFilter}>
            <option value="all">Alerta</option>
            <option value="risco">Risco</option>
            <option value="sintomas">Sintomas</option>
            <option value="diurese">Diurese</option>
            <option value="sal">Sal</option>
            <option value="suplemento">Suplemento</option>
            <option value="edema">Edema</option>
          </select>

          <button
            type="button"
            onClick={() => setShowPublicLinkModal(true)}
            style={{ ...styles.btnSecondary, borderColor: '#0e7490', color: '#0e7490', backgroundColor: '#ecfeff' }}
            title="Copiar link público exclusivo (/trs)"
          >
            <QrCode size={15} /> Link
          </button>

          <button type="button" onClick={handleExport} style={styles.btnSecondary} title="Exportar Excel">
            <Download size={15} /> Exportar
          </button>

          <button
            type="button"
            onClick={() => { setSelectedRecord(null); setShowFormModal(true); }}
            style={styles.btnPrimary}
          >
            <Plus size={16} /> Ficha
          </button>
        </div>
      </div>

      {/* TABELA */}
      <div style={styles.tableCard}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Carregando fichas TRS...
          </div>
        ) : filteredList.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Nenhuma ficha TRS encontrada com os filtros selecionados.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.trHead}>
                  <th style={styles.th}>Paciente</th>
                  <th style={styles.th}>TRS</th>
                  <th style={styles.th}>IMC</th>
                  <th style={styles.th}>Alertas</th>
                  <th style={styles.th}>Status</th>
                  <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map(item => {
                  const alertas = calcularAlertasTrs(item);
                  return (
                    <tr key={item.id} style={styles.trBody}>
                      <td style={styles.td}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.nomeCompleto}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.15rem' }}>
                          {item.cpf && <span style={{ fontWeight: 600, color: '#334155' }}>CPF: {item.cpf}</span>}
                          <span>{item.cidade || ''}</span>
                          {(item.patientLinked || item.patientId) ? (
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.08rem 0.4rem', borderRadius: '999px', backgroundColor: '#cffafe', color: '#155e75', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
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
                        <div style={{ fontWeight: 700, color: '#0e7490', fontSize: '0.82rem' }}>{item.trsTipo || '-'} {item.turno ? `• ${item.turno}` : ''}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {[item.escala, item.salao].filter(Boolean).join(' • ')}
                        </div>
                      </td>

                      <td style={styles.td}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {item.imc || '-'}{item.pesoSeco ? <span style={{ fontWeight: 400, fontSize: '0.74rem', color: '#64748b' }}> • {item.pesoSeco}</span> : null}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{item.classificacaoImc || ''}</div>
                      </td>

                      <td style={styles.td}>
                        {alertas.length === 0 ? (
                          <span style={{ fontSize: '0.75rem', color: '#0e7490', fontWeight: 600 }}>Estável</span>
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
                            {alertas.length > 3 && <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700 }}>+{alertas.length - 3}</span>}
                          </div>
                        )}
                      </td>

                      <td style={styles.td}>
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '999px',
                          backgroundColor: item.statusAcompanhamento === 'Prioritário' ? '#fee2e2' : item.statusAcompanhamento === 'Concluído' ? '#dcfce7' : '#e0f2fe',
                          color: item.statusAcompanhamento === 'Prioritário' ? '#991b1b' : item.statusAcompanhamento === 'Concluído' ? '#166534' : '#075985'
                        }}>
                          {item.statusAcompanhamento || 'Triagem'}
                        </span>
                      </td>

                      <td style={{ ...styles.td, textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                          <button
                            type="button"
                            onClick={() => generateNutritionTrsPdf(item)}
                            style={{ ...styles.actionIconBtn, color: '#0e7490', borderColor: '#a5f3fc', backgroundColor: '#ecfeff' }}
                            title="PDF TRS"
                          >
                            <FileText size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => { setSelectedRecord(item); setShowFormModal(true); }}
                            style={styles.actionIconBtn}
                            title="Editar"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button type="button" onClick={() => setShareModalItem(item)} style={styles.actionIconBtn} title="Enviar link">
                            <Share2 size={15} />
                          </button>
                          <button type="button" onClick={() => handleDelete(item.id, item.nomeCompleto)} style={{ ...styles.actionIconBtn, color: '#dc2626' }} title="Excluir">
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

      {/* MODAL FICHA INTERNA */}
      {showFormModal && (
        <NutritionTrsForm
          record={selectedRecord}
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

      {/* MODO PACIENTE */}
      {showPatientKiosk && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, overflowY: 'auto', backgroundColor: '#f1f5f9' }}>
          <NutritionTrsPatientView
            initialData={kioskData}
            onFinished={() => { setShowPatientKiosk(false); setKioskData(null); loadData(); }}
          />
        </div>
      )}

      {/* MODAL LINK PÚBLICO (/trs) */}
      {showPublicLinkModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.shareModal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#0e7490', fontSize: '1.05rem' }}>
                <Link2 size={18} /> Link Público TRS
              </div>
              <button type="button" onClick={() => setShowPublicLinkModal(false)} style={styles.btnCloseModal}><X size={18} /></button>
            </div>
            <p style={{ fontSize: '0.83rem', color: '#475569', margin: '0 0 0.9rem', lineHeight: 1.45 }}>
              Link exclusivo para a <strong>Ficha de Anamnese Nutricional – TRS</strong>. Não exige login/senha e vincula pelo <strong>CPF</strong>.
            </p>
            {publicQrDataUrl && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.9rem' }}>
                <img src={publicQrDataUrl} alt="QR Code TRS" style={{ width: '190px', height: '190px', borderRadius: '12px', border: '1px solid #a5f3fc', padding: '0.4rem', backgroundColor: '#fff' }} />
              </div>
            )}
            <div style={styles.linkBox}>{publicTrsUrl}</div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.95rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => handleCopyText(publicTrsUrl, setCopiedPublicUrl)} style={{ ...styles.btnPrimary, flex: 1, justifyContent: 'center' }}>
                <Copy size={15} /> {copiedPublicUrl ? 'Copiado' : 'Copiar'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Olá! Por favor, preencha sua Ficha de Anamnese Nutricional – TRS pelo link: ${publicTrsUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...styles.btnWhats, flex: 1, justifyContent: 'center', textDecoration: 'none' }}
              >
                <Send size={15} /> WhatsApp
              </a>
              <a href={publicTrsUrl} target="_blank" rel="noopener noreferrer" style={{ ...styles.btnSecondary, justifyContent: 'center', textDecoration: 'none' }}>
                <ExternalLink size={15} /> Abrir
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL COMPARTILHAMENTO INDIVIDUAL */}
      {shareModalItem && (
        <div style={styles.modalOverlay}>
          <div style={styles.shareModal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, color: '#0f172a' }}>Enviar</div>
              <button type="button" onClick={() => setShareModalItem(null)} style={styles.btnCloseModal}><X size={18} /></button>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#475569', margin: '0 0 0.7rem' }}>
              Paciente: <strong>{shareModalItem.nomeCompleto}</strong>
            </p>
            <div style={styles.linkBox}>{getShareLink(shareModalItem)}</div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.95rem' }}>
              <button type="button" onClick={() => handleCopyText(getShareLink(shareModalItem), setCopiedText)} style={{ ...styles.btnPrimary, flex: 1, justifyContent: 'center' }}>
                <Copy size={15} /> {copiedText ? 'Copiado' : 'Copiar'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Olá ${shareModalItem.nomeCompleto}! Preencha sua Ficha Nutricional TRS pelo link: ${getShareLink(shareModalItem)}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...styles.btnWhats, flex: 1, justifyContent: 'center', textDecoration: 'none' }}
              >
                <Send size={15} /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  contextStrip: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', padding: '0.6rem 0.95rem', borderRadius: '10px', backgroundColor: '#ecfeff', border: '1px solid #a5f3fc' },
  contextBadge: { fontSize: '0.7rem', fontWeight: 800, backgroundColor: '#0e7490', color: '#ffffff', padding: '0.14rem 0.5rem', borderRadius: '999px' },
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' },
  kpiCard: { backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '12px', padding: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.7rem', cursor: 'pointer' },
  kpiIcon: { width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  kpiVal: { fontSize: '1.35rem', fontWeight: 800, lineHeight: 1.1 },
  kpiLabel: { fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)' },
  kpiSub: { fontSize: '0.68rem', color: 'var(--text-secondary, #64748b)' },
  analyticsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' },
  actionsBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', backgroundColor: 'var(--bg-card, #ffffff)', padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid var(--border-color, #e2e8f0)' },
  searchBox: { display: 'flex', alignItems: 'center', gap: '0.5rem', flex: '1 1 240px', backgroundColor: '#f8fafc', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' },
  searchInput: { border: 'none', backgroundColor: 'transparent', outline: 'none', width: '100%', fontSize: '0.86rem' },
  selectFilter: { padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', fontSize: '0.82rem', fontWeight: 600, color: '#334155', cursor: 'pointer' },
  btnPrimary: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#0e7490', color: '#ffffff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' },
  btnSecondary: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' },
  btnWhats: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#16a34a', color: '#ffffff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' },
  tableCard: { backgroundColor: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '12px', overflow: 'hidden' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' },
  trHead: { backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
  th: { textAlign: 'left', padding: '0.7rem 0.9rem', fontSize: '0.74rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.03em' },
  trBody: { borderBottom: '1px solid #f1f5f9' },
  td: { padding: '0.75rem 0.9rem', verticalAlign: 'middle' },
  badgeViaPaciente: { fontSize: '0.66rem', fontWeight: 700, padding: '0.08rem 0.4rem', borderRadius: '999px', backgroundColor: '#ecfeff', color: '#0e7490', border: '1px solid #a5f3fc' },
  actionIconBtn: { border: '1px solid #e2e8f0', backgroundColor: '#ffffff', color: '#475569', borderRadius: '7px', padding: '0.35rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '1rem' },
  shareModal: { backgroundColor: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '440px', padding: '1.25rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15)' },
  btnCloseModal: { border: 'none', backgroundColor: '#f1f5f9', color: '#475569', borderRadius: '8px', padding: '0.35rem', cursor: 'pointer', display: 'inline-flex' },
  linkBox: { padding: '0.6rem 0.8rem', borderRadius: '8px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#0f172a', wordBreak: 'break-all', fontFamily: 'monospace' }
};
