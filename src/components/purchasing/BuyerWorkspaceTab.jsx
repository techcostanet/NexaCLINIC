import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  Truck,
  History,
  Search,
  Eye,
  Edit,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Clock
} from 'lucide-react';

const normalizeText = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export default function BuyerWorkspaceTab({
  purchases = [],
  getStatusBadgeColor,
  onViewDetails,
  onAlterOrder,
  onDirectBuy,
  onQuoteOrder,
  onConsolidateOrders,
  onMarkDelivered,
  requireDirectorApproval = false,
  actionLoading = false
}) {
  const [subView, setSubView] = useState('released'); // 'released' | 'deliveries' | 'history'
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIdsForConsolidation, setSelectedIdsForConsolidation] = useState([]);

  const getItems = (req) => {
    if (Array.isArray(req?.items) && req.items.length > 0) return req.items;
    if (req?.productName) {
      return [{ productName: req.productName, quantity: req.quantity || 1, unit: req.unit || 'un' }];
    }
    return [];
  };

  const getExpectedDeliveryDate = (req) => {
    if (req?.expectedDeliveryDate) return new Date(req.expectedDeliveryDate);
    const baseDate = req?.purchasedAt || req?.updatedAt || req?.createdAt;
    if (!baseDate) return null;
    const d = new Date(baseDate);
    d.setDate(d.getDate() + (parseInt(req?.deliveryDays, 10) || 3));
    return d;
  };

  const releasedList = useMemo(
    () => purchases
      .filter(p => p.status === 'Aguardando Cotação')
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
    [purchases]
  );

  const deliveriesList = useMemo(
    () => purchases
      .filter(p => p.status === 'Aguardando Entrega' || (p.status === 'Finalizado' && p.purchasedAt))
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'Aguardando Entrega' ? -1 : 1;
        return new Date(b.purchasedAt || b.createdAt || 0) - new Date(a.purchasedAt || a.createdAt || 0);
      }),
    [purchases]
  );

  const pendingDeliveryCount = useMemo(
    () => purchases.filter(p => p.status === 'Aguardando Entrega').length,
    [purchases]
  );

  const filteredList = useMemo(() => {
    let base = purchases;
    if (subView === 'released') base = releasedList;
    else if (subView === 'deliveries') base = deliveriesList;
    else {
      base = [...purchases].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      if (statusFilter !== 'all') {
        if (statusFilter === 'Recusado') {
          base = base.filter(p => (p.status || '').toLowerCase().includes('recusad'));
        } else {
          base = base.filter(p => p.status === statusFilter);
        }
      }
    }

    const q = normalizeText(searchTerm);
    if (!q) return base;
    return base.filter(p => {
      const mCode = normalizeText(p.code).includes(q);
      const mSupp = normalizeText(p.selectedSupplierName).includes(q);
      const mReq = normalizeText(p.requesterName).includes(q);
      const mSec = normalizeText(p.sector).includes(q);
      const mProd = normalizeText(p.productName).includes(q);
      const mOc = normalizeText(p.purchaseOrderNumber).includes(q);
      const mItems = getItems(p).some(i => normalizeText(i.productName).includes(q));
      return mCode || mSupp || mReq || mSec || mProd || mOc || mItems;
    });
  }, [purchases, subView, releasedList, deliveriesList, statusFilter, searchTerm]);

  const toggleSelectConsolidate = (id) => {
    setSelectedIdsForConsolidation(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleConsolidateClick = () => {
    const selectedOrders = releasedList.filter(r => selectedIdsForConsolidation.includes(r.id));
    if (selectedOrders.length < 2) return;
    onConsolidateOrders(selectedOrders);
    setSelectedIdsForConsolidation([]);
  };

  return (
    <div style={styles.wrapper}>
      {/* Sub-navegação da Mesa do Comprador */}
      <div style={styles.topHeader}>
        <div>
          <h3 style={styles.heading}>
            <ShoppingBag size={19} color="#0891b2" />
            <span>Comprador</span>
          </h3>
          <p style={styles.subheading}>
            Visão completa de compras para pedidos liberados de todos os setores, entregas em andamento e histórico geral.
          </p>
        </div>

        <div style={styles.subTabs}>
          <button
            type="button"
            onClick={() => setSubView('released')}
            style={{ ...styles.subTabBtn, ...(subView === 'released' ? styles.subTabActive : {}) }}
          >
            <ShoppingBag size={14} />
            <span>Liberados ({releasedList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubView('deliveries')}
            style={{ ...styles.subTabBtn, ...(subView === 'deliveries' ? styles.subTabActive : {}) }}
          >
            <Truck size={14} />
            <span>Entregas ({pendingDeliveryCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubView('history')}
            style={{ ...styles.subTabBtn, ...(subView === 'history' ? styles.subTabActive : {}) }}
          >
            <History size={14} />
            <span>Histórico ({purchases.length})</span>
          </button>
        </div>
      </div>

      {/* Filtros + Consolidação em Lote */}
      <div style={styles.filterBar}>
        <div style={styles.searchBox}>
          <Search size={16} color="#64748b" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por pedido (#SOL), OC, insumo, fornecedor, setor ou solicitante..."
            style={styles.searchInput}
          />
          {searchTerm && (
            <button type="button" onClick={() => setSearchTerm('')} style={styles.clearBtn}>×</button>
          )}
        </div>

        {subView === 'history' && (
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={styles.select}
          >
            <option value="all">Todos</option>
            <option value="Aguardando Gestor">Aguardando Gestor</option>
            {(requireDirectorApproval || purchases.some(p => p.status === 'Aguardando Diretor')) && (
              <option value="Aguardando Diretor">Aguardando Diretor</option>
            )}
            <option value="Aguardando Cotação">Aguardando Cotação</option>
            <option value="Aguardando Entrega">Aguardando Entrega</option>
            <option value="Finalizado">Finalizado</option>
            <option value="Recusado">Recusados</option>
          </select>
        )}

        {subView === 'released' && releasedList.length >= 2 && (
          <button
            type="button"
            disabled={selectedIdsForConsolidation.length < 2}
            onClick={handleConsolidateClick}
            style={{
              ...styles.consolidateBtn,
              opacity: selectedIdsForConsolidation.length < 2 ? 0.5 : 1,
              cursor: selectedIdsForConsolidation.length < 2 ? 'not-allowed' : 'pointer'
            }}
            title="Marque 2 ou mais pedidos liberados para somar itens repetidos em 1 cotação"
          >
            <Layers size={15} />
            <span>Consolidar ({selectedIdsForConsolidation.length})</span>
          </button>
        )}
      </div>

      {/* Tabela */}
      <div style={styles.tableCard}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.theadRow}>
              {subView === 'released' && <th style={{ ...styles.th, width: '36px' }}></th>}
              <th style={styles.th}>Código</th>
              <th style={styles.th}>Setor</th>
              <th style={styles.th}>Solicitante</th>
              <th style={styles.th}>Insumos</th>
              {subView === 'deliveries' && (
                <>
                  <th style={styles.th}>Fornecedor</th>
                  <th style={styles.th}>Previsão</th>
                </>
              )}
              <th style={styles.th}>Status</th>
              <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan={subView === 'released' ? 7 : subView === 'deliveries' ? 8 : 6} style={styles.emptyTd}>
                  <ShoppingBag size={30} color="#94a3b8" style={{ marginBottom: '0.4rem' }} />
                  <div style={{ fontWeight: 700, color: '#334155' }}>Nenhum registro encontrado.</div>
                </td>
              </tr>
            ) : (
              filteredList.map(req => {
                const items = getItems(req);
                const badge = getStatusBadgeColor ? getStatusBadgeColor(req.status) : { bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' };
                const isChecked = selectedIdsForConsolidation.includes(req.id);
                const etaDate = subView === 'deliveries' ? getExpectedDeliveryDate(req) : null;
                const isLate = Boolean(
                  subView === 'deliveries' &&
                  req.status === 'Aguardando Entrega' &&
                  etaDate &&
                  etaDate.getTime() < Date.now()
                );

                return (
                  <tr key={req.id} style={styles.tr}>
                    {subView === 'released' && (
                      <td style={styles.td}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectConsolidate(req.id)}
                          style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                        />
                      </td>
                    )}
                    <td style={styles.td}>
                      <strong style={{ color: '#0891b2', fontSize: '0.84rem' }}>
                        #{req.code || req.id?.substring(0, 7)}
                      </strong>
                      {req.priority === 'Urgente' && <span style={{ marginLeft: '0.25rem' }}>🚨</span>}
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                        {req.createdAt ? new Date(req.createdAt).toLocaleDateString('pt-BR') : '-'}
                      </div>
                      {Array.isArray(req.adjustmentLogs) && req.adjustmentLogs.length > 0 && (
                        <span style={styles.adjustedBadge}>Ajustado ({req.adjustmentLogs.length})</span>
                      )}
                    </td>
                    <td style={styles.td}>
                      <span style={styles.sectorTag}>{req.sector || 'Geral'}</span>
                    </td>
                    <td style={styles.td}>
                      <strong style={{ fontSize: '0.82rem', color: '#1e293b' }}>{req.requesterName || 'Profissional'}</strong>
                    </td>
                    <td style={styles.td}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {items.slice(0, 2).map((it, idx) => (
                          <span key={idx} style={styles.itemPill}>
                            <strong>{it.quantity}{it.unit || 'un'}</strong> {it.productName}
                          </span>
                        ))}
                        {items.length > 2 && (
                          <span style={styles.morePill} onClick={() => onViewDetails(req)}>
                            +{items.length - 2}
                          </span>
                        )}
                      </div>
                    </td>

                    {subView === 'deliveries' && (
                      <>
                        <td style={styles.td}>
                          <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{req.selectedSupplierName || '-'}</strong>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {req.purchaseOrderNumber ? `OC: ${req.purchaseOrderNumber} • ` : ''}
                            {req.totalAmount > 0 ? parseFloat(req.totalAmount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : ''}
                          </div>
                        </td>
                        <td style={styles.td}>
                          {etaDate ? (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              padding: '0.18rem 0.5rem',
                              borderRadius: '999px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              backgroundColor: req.status === 'Finalizado' ? '#dcfce7' : isLate ? '#fef2f2' : '#eff6ff',
                              color: req.status === 'Finalizado' ? '#166534' : isLate ? '#b91c1c' : '#1d4ed8'
                            }}>
                              {req.status === 'Finalizado'
                                ? <CheckCircle2 size={12} />
                                : isLate
                                ? <AlertTriangle size={12} />
                                : <Clock size={12} />}
                              {req.status === 'Finalizado'
                                ? `Entregue`
                                : `${etaDate.toLocaleDateString('pt-BR')}${isLate ? ' (Atrasado)' : ''}`}
                            </span>
                          ) : '-'}
                        </td>
                      </>
                    )}

                    <td style={styles.td}>
                      <span style={{
                        ...styles.statusBadge,
                        backgroundColor: badge.bg,
                        color: badge.text,
                        borderColor: badge.border
                      }}>
                        {req.status}
                      </span>
                    </td>

                    <td style={{ ...styles.td, textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button type="button" onClick={() => onViewDetails(req)} style={styles.iconBtn} title="Ver Detalhes">
                          <Eye size={14} color="#0891b2" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onAlterOrder(req)}
                          style={{ ...styles.textBtn, borderColor: '#fde68a', backgroundColor: '#fffbeb', color: '#b45309' }}
                          title="Alterar itens do pedido com justificativa"
                        >
                          <Edit size={12} />
                          <span>Alterar</span>
                        </button>

                        {req.status === 'Aguardando Cotação' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onDirectBuy(req)}
                              style={{ ...styles.textBtn, border: 'none', backgroundColor: '#059669', color: '#ffffff' }}
                            >
                              <ShoppingBag size={12} />
                              <span>Comprar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onQuoteOrder(req)}
                              style={{ ...styles.textBtn, borderColor: '#93c5fd', backgroundColor: '#eff6ff', color: '#1d4ed8' }}
                            >
                              <Plus size={12} />
                              <span>Cotar</span>
                            </button>
                          </>
                        )}

                        {req.status === 'Aguardando Entrega' && onMarkDelivered && (
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => onMarkDelivered(req)}
                            style={{ ...styles.textBtn, border: 'none', backgroundColor: '#0284c7', color: '#ffffff' }}
                          >
                            <CheckCircle2 size={12} />
                            <span>Entregue</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  topHeader: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '14px',
    padding: '1rem 1.25rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.85rem'
  },
  heading: {
    margin: 0,
    fontSize: '1.08rem',
    fontWeight: '800',
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem'
  },
  subheading: {
    margin: '0.2rem 0 0 0',
    fontSize: '0.8rem',
    color: '#64748b'
  },
  subTabs: {
    display: 'inline-flex',
    backgroundColor: '#f1f5f9',
    padding: '0.25rem',
    borderRadius: '10px',
    gap: '0.25rem',
    flexWrap: 'wrap'
  },
  subTabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#475569',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  subTabActive: {
    backgroundColor: '#ffffff',
    color: '#0891b2',
    fontWeight: '700',
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)'
  },
  filterBar: {
    display: 'flex',
    gap: '0.65rem',
    flexWrap: 'wrap',
    alignItems: 'center'
  },
  searchBox: {
    flex: 1,
    minWidth: '240px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0 0.85rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff'
  },
  searchInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    padding: '0.6rem 0',
    fontSize: '0.85rem',
    backgroundColor: 'transparent'
  },
  clearBtn: {
    border: 'none',
    background: 'transparent',
    fontSize: '1.1rem',
    color: '#94a3b8',
    cursor: 'pointer'
  },
  select: {
    padding: '0.55rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: '600'
  },
  consolidateBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1rem',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: '700'
  },
  tableCard: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    overflowX: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  theadRow: {
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0'
  },
  th: {
    padding: '0.7rem 0.85rem',
    textAlign: 'left',
    fontSize: '0.74rem',
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9'
  },
  td: {
    padding: '0.7rem 0.85rem',
    verticalAlign: 'middle'
  },
  emptyTd: {
    padding: '2.5rem',
    textAlign: 'center',
    color: '#64748b'
  },
  sectorTag: {
    display: 'inline-block',
    padding: '0.18rem 0.5rem',
    borderRadius: '6px',
    backgroundColor: '#f1f5f9',
    color: '#334155',
    fontSize: '0.72rem',
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  adjustedBadge: {
    display: 'inline-block',
    marginTop: '0.15rem',
    padding: '0.08rem 0.38rem',
    borderRadius: '4px',
    backgroundColor: '#fef3c7',
    color: '#92400e',
    fontSize: '0.66rem',
    fontWeight: '700'
  },
  itemPill: {
    fontSize: '0.75rem',
    padding: '0.16rem 0.45rem',
    borderRadius: '6px',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    color: '#1e293b'
  },
  morePill: {
    fontSize: '0.72rem',
    padding: '0.16rem 0.45rem',
    borderRadius: '6px',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    fontWeight: '700',
    cursor: 'pointer'
  },
  statusBadge: {
    display: 'inline-block',
    padding: '0.2rem 0.55rem',
    borderRadius: '999px',
    border: '1px solid',
    fontSize: '0.72rem',
    fontWeight: '700'
  },
  iconBtn: {
    padding: '0.32rem',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center'
  },
  textBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.28rem 0.55rem',
    borderRadius: '6px',
    border: '1px solid',
    fontSize: '0.73rem',
    fontWeight: '700',
    cursor: 'pointer'
  }
};
