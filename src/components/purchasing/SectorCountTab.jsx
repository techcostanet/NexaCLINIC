import React, { useState, useMemo } from 'react';
import {
  ClipboardCheck,
  History,
  Search,
  Plus,
  CheckCircle2,
  ShoppingCart,
  Save,
  Eye,
  X,
  Tag,
  Sparkles,
  Package
} from 'lucide-react';
import { CLINIC_ALL_SECTORS } from '../../data/hrConstants';
import {
  filterScopedCountsForUser,
  getLatestUserProductCountsMap
} from '../../services/firebase/purchasingService';

const normalizeText = (str) =>
  (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const getSectorDisplayName = (sectorIdOrName) => {
  if (!sectorIdOrName) return 'Sem Setor';
  const match = CLINIC_ALL_SECTORS.find(
    s => s.id === sectorIdOrName || normalizeText(s.name) === normalizeText(sectorIdOrName)
  );
  return match ? match.name : sectorIdOrName;
};

export default function SectorCountTab({
  user,
  isRequesterOnly = true,
  canViewAllCounts = false,
  inventoryItems = [],
  counts = [],
  actionLoading = false,
  onSaveCount,
  onGenerateOrderFromCount,
  onUpdateProductSector
}) {
  const showAllCounts = Boolean(canViewAllCounts || !isRequesterOnly);
  const [subView, setSubView] = useState(showAllCounts ? 'history' : 'count'); // 'count' | 'history'
  const [sectorFilter, setSectorFilter] = useState('all'); // 'all' | 'unassigned' | sectorId
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyCounted, setOnlyCounted] = useState(false);
  const [countNotes, setCountNotes] = useState('');

  // Draft de contagens: { [rowKey]: { counted: string, toOrder: string } }
  const [draftEntries, setDraftEntries] = useState({});

  // Itens avulsos contados nesta sessão (fora do catálogo)
  const [adHocItems, setAdHocItems] = useState([]);
  const [showAdHocForm, setShowAdHocForm] = useState(false);
  const [adHocForm, setAdHocForm] = useState({
    productName: '',
    sectorId: 'geral',
    unit: 'Unidade',
    countedQty: '0',
    requestedQty: '0'
  });

  // Histórico e Detalhes
  const [historySearch, setHistorySearch] = useState('');
  const [historyUserFilter, setHistoryUserFilter] = useState('all');
  const [historySectorFilter, setHistorySectorFilter] = useState('all');
  const [viewingCount, setViewingCount] = useState(null);
  const [savingSectorItemId, setSavingSectorItemId] = useState(null);

  const scopedCounts = useMemo(
    () => filterScopedCountsForUser(counts || [], user),
    [counts, user]
  );

  const latestUserCountsMap = useMemo(
    () => getLatestUserProductCountsMap(counts || [], user),
    [counts, user]
  );

  const catalogRows = useMemo(() => {
    const base = (inventoryItems || []).map(it => ({
      rowKey: it.id,
      productId: it.id,
      productName: it.name || 'Item',
      code: it.code || '',
      category: it.category || '',
      unit: it.unit || 'Unidade',
      minStock: Number(it.minStock) || 0,
      idealStock: Number(it.idealStock) || (Number(it.minStock) > 0 ? Number(it.minStock) * 2 : 0),
      purchasingSector: it.purchasingSector || '',
      isAdHoc: false
    }));

    const sortedBase = base.sort((a, b) =>
      a.productName.localeCompare(b.productName, 'pt-BR', { sensitivity: 'base' })
    );

    return [...adHocItems, ...sortedBase];
  }, [inventoryItems, adHocItems]);

  const filteredRows = useMemo(() => {
    return catalogRows.filter(row => {
      if (sectorFilter === 'unassigned') {
        if (row.purchasingSector) return false;
      } else if (sectorFilter !== 'all') {
        const matchSec =
          row.purchasingSector === sectorFilter ||
          normalizeText(row.purchasingSector) === normalizeText(getSectorDisplayName(sectorFilter));
        if (!matchSec) return false;
      }

      if (onlyCounted) {
        const entry = draftEntries[row.rowKey];
        if (!entry || entry.counted === '' || entry.counted === undefined) return false;
      }

      if (searchTerm.trim()) {
        const q = normalizeText(searchTerm);
        const mName = normalizeText(row.productName).includes(q);
        const mCode = normalizeText(row.code).includes(q);
        const mCat = normalizeText(row.category).includes(q);
        if (!mName && !mCode && !mCat) return false;
      }

      return true;
    });
  }, [catalogRows, sectorFilter, onlyCounted, draftEntries, searchTerm]);

  const countedSummary = useMemo(() => {
    const countedList = [];
    catalogRows.forEach(row => {
      const entry = draftEntries[row.rowKey];
      if (!entry || entry.counted === '' || entry.counted === undefined) return;
      const countedVal = parseFloat(String(entry.counted).replace(',', '.'));
      if (Number.isNaN(countedVal) || countedVal < 0) return;

      const orderRaw = entry.toOrder === '' || entry.toOrder === undefined ? 0 : parseFloat(String(entry.toOrder).replace(',', '.'));
      const orderVal = Number.isNaN(orderRaw) || orderRaw < 0 ? 0 : orderRaw;

      countedList.push({
        productId: row.productId,
        productName: row.productName,
        unit: row.unit,
        category: row.category || '',
        sectorId: row.purchasingSector || '',
        sectorName: getSectorDisplayName(row.purchasingSector),
        countedQty: countedVal,
        minStock: row.minStock || 0,
        idealStock: row.idealStock || 0,
        requestedQty: orderVal
      });
    });

    const toOrderList = countedList.filter(i => i.requestedQty > 0);
    return { countedList, toOrderList };
  }, [catalogRows, draftEntries]);

  const handleCountInputChange = (row, value) => {
    setDraftEntries(prev => {
      const existing = prev[row.rowKey] || { counted: '', toOrder: '' };
      return {
        ...prev,
        [row.rowKey]: {
          ...existing,
          counted: value
        }
      };
    });
  };

  const handleOrderInputChange = (row, value) => {
    setDraftEntries(prev => {
      const existing = prev[row.rowKey] || { counted: '0', toOrder: '' };
      return {
        ...prev,
        [row.rowKey]: {
          ...existing,
          counted: existing.counted === '' ? '0' : existing.counted,
          toOrder: value
        }
      };
    });
  };

  const handleAddAdHocItem = (e) => {
    e.preventDefault();
    const name = adHocForm.productName.trim();
    if (!name) return;

    const key = 'avulso_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const newRow = {
      rowKey: key,
      productId: key,
      productName: name,
      code: '',
      category: 'Avulso',
      unit: adHocForm.unit.trim() || 'Unidade',
      minStock: 0,
      idealStock: 0,
      purchasingSector: adHocForm.sectorId || '',
      isAdHoc: true
    };

    setAdHocItems(prev => [newRow, ...prev]);
    setDraftEntries(prev => ({
      ...prev,
      [key]: {
        counted: adHocForm.countedQty === '' ? '0' : String(adHocForm.countedQty),
        toOrder: adHocForm.requestedQty === '' ? '0' : String(adHocForm.requestedQty)
      }
    }));

    setAdHocForm({
      productName: '',
      sectorId: sectorFilter !== 'all' && sectorFilter !== 'unassigned' ? sectorFilter : 'geral',
      unit: 'Unidade',
      countedQty: '0',
      requestedQty: '0'
    });
    setShowAdHocForm(false);
  };

  const handleChangeProductSector = async (row, newSectorId) => {
    if (row.isAdHoc) {
      setAdHocItems(prev => prev.map(it => (it.rowKey === row.rowKey ? { ...it, purchasingSector: newSectorId } : it)));
      return;
    }
    if (!onUpdateProductSector) return;
    setSavingSectorItemId(row.productId);
    try {
      await onUpdateProductSector(row.productId, newSectorId);
    } finally {
      setSavingSectorItemId(null);
    }
  };

  const handleSave = async (generateOrderAfter = false) => {
    if (countedSummary.countedList.length === 0) {
      alert('Preencha a quantidade contada em pelo menos um produto antes de salvar.');
      return;
    }
    if (generateOrderAfter && countedSummary.toOrderList.length === 0) {
      alert('Informe uma quantidade na coluna "Pedir" em pelo menos um item para gerar o pedido de compra.');
      return;
    }

    const ok = await onSaveCount({
      sectorFilter: sectorFilter === 'all' ? 'Todos' : sectorFilter === 'unassigned' ? 'Sem Setor' : getSectorDisplayName(sectorFilter),
      notes: countNotes.trim(),
      items: countedSummary.countedList,
      generateOrderAfter
    });

    if (ok) {
      setDraftEntries({});
      setAdHocItems([]);
      setCountNotes('');
      setOnlyCounted(false);
      if (!generateOrderAfter) {
        setSubView('history');
      }
    }
  };

  const historyUserOptions = useMemo(() => {
    const names = new Set();
    (scopedCounts || []).forEach(c => {
      if (c?.userName) names.add(c.userName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [scopedCounts]);

  const historySectorOptions = useMemo(() => {
    const secs = new Set();
    (scopedCounts || []).forEach(c => {
      if (c?.sectorFilter) secs.add(c.sectorFilter);
    });
    return Array.from(secs).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [scopedCounts]);

  const filteredHistory = useMemo(() => {
    return scopedCounts.filter(c => {
      if (historyUserFilter !== 'all' && c.userName !== historyUserFilter) return false;
      if (historySectorFilter !== 'all' && (c.sectorFilter || 'Geral') !== historySectorFilter) return false;
      if (!historySearch.trim()) return true;
      const q = normalizeText(historySearch);
      const mCode = normalizeText(c.code).includes(q);
      const mUser = normalizeText(c.userName).includes(q);
      const mSec = normalizeText(c.sectorFilter).includes(q);
      const mPed = normalizeText(c.linkedPurchaseCode).includes(q);
      const mItems = (c.items || []).some(i => normalizeText(i.productName).includes(q));
      return mCode || mUser || mSec || mPed || mItems;
    });
  }, [scopedCounts, historySearch, historyUserFilter, historySectorFilter]);

  return (
    <div style={styles.wrapper}>
      {/* Sub-navegação da Contagem */}
      <div style={styles.topHeader}>
        <div>
          <h3 style={styles.heading}>
            <ClipboardCheck size={19} color="#0891b2" />
            <span>Contagem</span>
          </h3>
          <p style={styles.subheading}>
            Registre a contagem do estoque encontrado antes de montar seu pedido de compra. Tudo que for contado fica salvo no seu histórico e a última contagem acompanha o pedido.
          </p>
        </div>

        <div style={styles.subTabs}>
          <button
            type="button"
            onClick={() => setSubView('count')}
            style={{
              ...styles.subTabBtn,
              ...(subView === 'count' ? styles.subTabBtnActive : {})
            }}
          >
            <ClipboardCheck size={15} />
            <span>Contar</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('history')}
            style={{
              ...styles.subTabBtn,
              ...(subView === 'history' ? styles.subTabBtnActive : {})
            }}
          >
            <History size={15} />
            <span>Contagens ({scopedCounts.length})</span>
          </button>
        </div>
      </div>

      {/* VISÃO 1: CONTAGEM */}
      {subView === 'count' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {/* Barra de Filtros e Ações */}
          <div style={styles.filterBar}>
            <div style={styles.searchBox}>
              <Search size={16} color="#64748b" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar produto por nome, código ou categoria..."
                style={styles.searchInput}
              />
              {searchTerm && (
                <button type="button" onClick={() => setSearchTerm('')} style={styles.clearBtn}>×</button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={sectorFilter}
                onChange={e => setSectorFilter(e.target.value)}
                style={styles.select}
                title="Filtrar produtos por setor"
              >
                <option value="all">Todos os Setores</option>
                <option value="unassigned">Sem Setor Definido</option>
                {CLINIC_ALL_SECTORS.map(sec => (
                  <option key={sec.id} value={sec.id}>{sec.name}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyCounted(v => !v)}
                style={{
                  ...styles.pillBtn,
                  backgroundColor: onlyCounted ? '#0891b2' : '#ffffff',
                  color: onlyCounted ? '#ffffff' : '#475569',
                  borderColor: onlyCounted ? '#0891b2' : '#cbd5e1'
                }}
              >
                <span>Contados ({countedSummary.countedList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAdHocForm(v => !v)}
                style={{
                  ...styles.pillBtn,
                  backgroundColor: showAdHocForm ? '#eff6ff' : '#ffffff',
                  color: '#0369a1',
                  borderColor: '#93c5fd'
                }}
              >
                <Plus size={14} />
                <span>Item Avulso</span>
              </button>
            </div>
          </div>

          {/* Formulário rápido para contar item fora do catálogo */}
          {showAdHocForm && (
            <form onSubmit={handleAddAdHocItem} style={styles.adHocCard}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0369a1', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Sparkles size={14} /> Contar Item Não Listado no Catálogo
                </span>
                <button type="button" onClick={() => setShowAdHocForm(false)} style={styles.clearBtn}>×</button>
              </div>
              <div style={styles.adHocGrid}>
                <div>
                  <label style={styles.miniLabel}>Produto *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Papel A4, Toner..."
                    value={adHocForm.productName}
                    onChange={e => setAdHocForm(p => ({ ...p, productName: e.target.value }))}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.miniLabel}>Setor</label>
                  <select
                    value={adHocForm.sectorId}
                    onChange={e => setAdHocForm(p => ({ ...p, sectorId: e.target.value }))}
                    style={styles.select}
                  >
                    {CLINIC_ALL_SECTORS.map(sec => (
                      <option key={sec.id} value={sec.id}>{sec.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={styles.miniLabel}>Unidade</label>
                  <input
                    type="text"
                    value={adHocForm.unit}
                    onChange={e => setAdHocForm(p => ({ ...p, unit: e.target.value }))}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.miniLabel}>Contado</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={adHocForm.countedQty}
                    onChange={e => setAdHocForm(p => ({ ...p, countedQty: e.target.value }))}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.miniLabel}>Pedir</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={adHocForm.requestedQty}
                    onChange={e => setAdHocForm(p => ({ ...p, requestedQty: e.target.value }))}
                    style={styles.input}
                  />
                </div>
                <button type="submit" style={styles.primaryBtn}>
                  <Plus size={14} />
                  <span>Incluir</span>
                </button>
              </div>
            </form>
          )}

          {/* Tabela de Contagem */}
          <div style={styles.tableCard}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.theadRow}>
                  <th style={styles.th}>Produto</th>
                  <th style={{ ...styles.th, width: '175px' }}>Setor</th>
                  <th style={{ ...styles.th, width: '90px' }}>Unidade</th>
                  <th style={{ ...styles.th, width: '145px' }}>Última</th>
                  <th style={{ ...styles.th, width: '115px' }}>Contado</th>
                  <th style={{ ...styles.th, width: '115px' }}>Pedir</th>
                  <th style={{ ...styles.th, width: '115px', textAlign: 'right' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={styles.emptyTd}>
                      <Package size={32} color="#94a3b8" style={{ marginBottom: '0.4rem' }} />
                      <div style={{ fontWeight: 700, color: '#334155' }}>
                        {catalogRows.length === 0
                          ? 'Nenhum produto carregado do estoque.'
                          : 'Nenhum produto encontrado para este filtro.'}
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        {catalogRows.length === 0
                          ? 'Você pode contar usando o botão "+ Item Avulso" acima ou verificar a conexão com Estoque em .CONFIG.'
                          : 'Tente trocar o filtro de Setor ou digite outro termo na busca.'}
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredRows.map(row => {
                    const entry = draftEntries[row.rowKey] || { counted: '', toOrder: '' };
                    const hasCounted = entry.counted !== '' && entry.counted !== undefined;
                    const countedVal = hasCounted ? parseFloat(String(entry.counted).replace(',', '.')) : null;
                    const orderVal = entry.toOrder !== '' && entry.toOrder !== undefined
                      ? parseFloat(String(entry.toOrder).replace(',', '.'))
                      : 0;

                    const normName = normalizeText(row.productName);
                    const lastSnap =
                      (!row.isAdHoc && latestUserCountsMap.byProductId.get(row.productId)) ||
                      latestUserCountsMap.byProductName.get(normName) ||
                      null;

                    return (
                      <tr
                        key={row.rowKey}
                        style={{
                          ...styles.tr,
                          backgroundColor: hasCounted ? (orderVal > 0 ? '#f0f9ff' : '#f0fdf4') : '#ffffff'
                        }}
                      >
                        <td style={styles.td}>
                          <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.86rem' }}>
                            {row.productName}
                          </div>
                          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.15rem', flexWrap: 'wrap' }}>
                            {row.code && (
                              <span style={styles.codeTag}>#{row.code}</span>
                            )}
                            {row.category && (
                              <span style={styles.catTag}>{row.category}</span>
                            )}
                          </div>
                        </td>

                        <td style={styles.td}>
                          <select
                            value={row.purchasingSector || ''}
                            disabled={savingSectorItemId === row.productId}
                            onChange={(e) => handleChangeProductSector(row, e.target.value)}
                            style={{
                              ...styles.inlineSelect,
                              color: row.purchasingSector ? '#0369a1' : '#64748b',
                              borderColor: row.purchasingSector ? '#bae6fd' : '#e2e8f0',
                              backgroundColor: row.purchasingSector ? '#f0f9ff' : '#f8fafc'
                            }}
                            title="Setorizar produto"
                          >
                            <option value="">Sem Setor</option>
                            {CLINIC_ALL_SECTORS.map(sec => (
                              <option key={sec.id} value={sec.id}>{sec.name}</option>
                            ))}
                          </select>
                        </td>

                        <td style={styles.td}>
                          <span style={{ fontSize: '0.8rem', color: '#475569' }}>{row.unit}</span>
                        </td>

                        <td style={styles.td}>
                          {lastSnap ? (
                            <div style={{ fontSize: '0.76rem', color: '#334155' }}>
                              <strong style={{ color: '#0f172a' }}>{lastSnap.countedQty}</strong>{' '}
                              <span style={{ color: '#64748b' }}>
                                ({lastSnap.countedAt ? new Date(lastSnap.countedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : ''})
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>-</span>
                          )}
                        </td>

                        <td style={styles.td}>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="-"
                            value={entry.counted}
                            onChange={e => handleCountInputChange(row, e.target.value)}
                            style={{
                              ...styles.numInput,
                              borderColor: hasCounted ? '#0891b2' : '#cbd5e1',
                              fontWeight: hasCounted ? '700' : '400'
                            }}
                          />
                        </td>

                        <td style={styles.td}>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0"
                            value={entry.toOrder}
                            onChange={e => handleOrderInputChange(row, e.target.value)}
                            style={{
                              ...styles.numInput,
                              borderColor: orderVal > 0 ? '#0284c7' : '#cbd5e1',
                              backgroundColor: orderVal > 0 ? '#eff6ff' : '#ffffff',
                              color: orderVal > 0 ? '#1d4ed8' : '#0f172a',
                              fontWeight: orderVal > 0 ? '700' : '400'
                            }}
                          />
                        </td>

                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          {!hasCounted || Number.isNaN(countedVal) ? (
                            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Aguardando</span>
                          ) : orderVal > 0 ? (
                            <span style={styles.badgeOrder}>Pedir {orderVal}</span>
                          ) : (
                            <span style={styles.badgeOk}>Suficiente</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Barra Fixa de Conclusão da Contagem */}
          <div style={styles.bottomBar}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', flex: 1 }}>
              <span style={styles.summaryPill}>
                <strong>{countedSummary.countedList.length}</strong> contado(s)
              </span>
              <span style={{ ...styles.summaryPill, backgroundColor: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}>
                <strong>{countedSummary.toOrderList.length}</strong> para pedir
              </span>
              <input
                type="text"
                value={countNotes}
                onChange={e => setCountNotes(e.target.value)}
                placeholder="Observação opcional (ex: Conferência armário recepção)..."
                style={{ ...styles.input, flex: 1, minWidth: '220px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={actionLoading || countedSummary.countedList.length === 0}
                onClick={() => handleSave(false)}
                style={{
                  ...styles.secondaryBtn,
                  opacity: (actionLoading || countedSummary.countedList.length === 0) ? 0.55 : 1,
                  cursor: (actionLoading || countedSummary.countedList.length === 0) ? 'not-allowed' : 'pointer'
                }}
              >
                <Save size={15} />
                <span>Salvar Contagem</span>
              </button>

              <button
                type="button"
                disabled={actionLoading || countedSummary.toOrderList.length === 0}
                onClick={() => handleSave(true)}
                style={{
                  ...styles.primaryBtn,
                  backgroundColor: '#059669',
                  opacity: (actionLoading || countedSummary.toOrderList.length === 0) ? 0.55 : 1,
                  cursor: (actionLoading || countedSummary.toOrderList.length === 0) ? 'not-allowed' : 'pointer'
                }}
              >
                <ShoppingCart size={15} />
                <span>Salvar e Gerar Pedido ({countedSummary.toOrderList.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISÃO 2: HISTÓRICO DE CONTAGENS DO USUÁRIO */}
      {subView === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={styles.filterBar}>
            <div style={styles.searchBox}>
              <Search size={16} color="#64748b" />
              <input
                type="text"
                value={historySearch}
                onChange={e => setHistorySearch(e.target.value)}
                placeholder="Buscar por código, setor, produto ou pedido vinculado..."
                style={styles.searchInput}
              />
              {historySearch && (
                <button type="button" onClick={() => setHistorySearch('')} style={styles.clearBtn}>×</button>
              )}
            </div>

            {showAllCounts && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  value={historyUserFilter}
                  onChange={e => setHistoryUserFilter(e.target.value)}
                  style={styles.select}
                  title="Filtrar por Solicitante"
                >
                  <option value="all">Solicitante</option>
                  {historyUserOptions.map(uName => (
                    <option key={uName} value={uName}>{uName}</option>
                  ))}
                </select>
                <select
                  value={historySectorFilter}
                  onChange={e => setHistorySectorFilter(e.target.value)}
                  style={styles.select}
                  title="Filtrar por Setor"
                >
                  <option value="all">Setor</option>
                  {historySectorOptions.map(sec => (
                    <option key={sec} value={sec}>{getSectorDisplayName(sec)}</option>
                  ))}
                </select>
              </div>
            )}

            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
              {showAllCounts ? `${filteredHistory.length} contagem(ns)` : 'Apenas suas contagens'}
            </span>
          </div>

          <div style={styles.tableCard}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.theadRow}>
                  <th style={styles.th}>Código</th>
                  <th style={styles.th}>Data</th>
                  {showAllCounts && <th style={styles.th}>Solicitante</th>}
                  <th style={styles.th}>Setor</th>
                  <th style={styles.th}>Contados</th>
                  <th style={styles.th}>Pedido</th>
                  <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={showAllCounts ? 7 : 6} style={styles.emptyTd}>
                      <History size={32} color="#94a3b8" style={{ marginBottom: '0.4rem' }} />
                      <div style={{ fontWeight: 700, color: '#334155' }}>Nenhuma contagem registrada.</div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        Use a aba "Contar" para registrar o que foi encontrado antes do pedido de compra.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map(cnt => (
                    <tr key={cnt.id || cnt.code} style={styles.tr}>
                      <td style={styles.td}>
                        <strong style={{ color: '#0891b2' }}>#{cnt.code}</strong>
                      </td>
                      <td style={styles.td}>
                        <span style={{ fontSize: '0.8rem', color: '#475569' }}>
                          {cnt.countedAt ? new Date(cnt.countedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-'}
                        </span>
                      </td>
                      {showAllCounts && (
                        <td style={styles.td}>
                          <span style={{ fontWeight: 600, fontSize: '0.82rem' }}>{cnt.userName}</span>
                        </td>
                      )}
                      <td style={styles.td}>
                        <span style={styles.catTag}>{getSectorDisplayName(cnt.sectorFilter || 'Geral')}</span>
                      </td>
                      <td style={styles.td}>
                        <strong>{cnt.totalCounted ?? cnt.items?.length ?? 0}</strong>{' '}
                        <span style={{ fontSize: '0.76rem', color: '#64748b' }}>itens</span>
                      </td>
                      <td style={styles.td}>
                        {cnt.linkedPurchaseCode ? (
                          <span style={styles.badgeOrder}>#{cnt.linkedPurchaseCode}</span>
                        ) : (cnt.totalRequestedItems || 0) > 0 ? (
                          <span style={{ fontSize: '0.76rem', color: '#b45309', fontWeight: 600 }}>
                            {cnt.totalRequestedItems} marcado(s)
                          </span>
                        ) : (
                          <span style={styles.badgeOk}>Suficiente</span>
                        )}
                      </td>
                      <td style={{ ...styles.td, textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setViewingCount(cnt)}
                          style={styles.pillBtn}
                        >
                          <Eye size={14} />
                          <span>Ver</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DETALHES DA CONTAGEM SALVA */}
      {viewingCount && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  Contagem #{viewingCount.code}
                </h3>
                <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                  {viewingCount.userName} • {viewingCount.countedAt ? new Date(viewingCount.countedAt).toLocaleString('pt-BR') : '-'} • Filtro: {viewingCount.sectorFilter || 'Todos'}
                </span>
              </div>
              <button type="button" onClick={() => setViewingCount(null)} style={styles.clearBtn}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1rem 1.25rem', overflowY: 'auto', flex: 1 }}>
              {viewingCount.notes && (
                <div style={{ marginBottom: '0.85rem', padding: '0.6rem 0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#334155' }}>
                  <strong>Observação:</strong> {viewingCount.notes}
                </div>
              )}

              <div style={styles.tableCard}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.theadRow}>
                      <th style={styles.th}>Produto</th>
                      <th style={styles.th}>Setor</th>
                      <th style={styles.th}>Contado</th>
                      <th style={styles.th}>Pedido</th>
                      <th style={{ ...styles.th, textAlign: 'right' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewingCount.items || []).map((it, idx) => (
                      <tr key={idx} style={styles.tr}>
                        <td style={{ ...styles.td, fontWeight: 700 }}>{it.productName}</td>
                        <td style={styles.td}>
                          <span style={styles.catTag}>{it.sectorName || getSectorDisplayName(it.sectorId)}</span>
                        </td>
                        <td style={styles.td}>
                          <strong>{it.countedQty}</strong> {it.unit}
                        </td>
                        <td style={styles.td}>
                          {it.requestedQty > 0 ? (
                            <strong style={{ color: '#1d4ed8' }}>{it.requestedQty} {it.unit}</strong>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>0</span>
                          )}
                        </td>
                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          {it.requestedQty > 0 ? (
                            <span style={styles.badgeOrder}>Solicitado</span>
                          ) : (
                            <span style={styles.badgeOk}>Suficiente</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={styles.modalFooter}>
              {!viewingCount.linkedPurchaseCode && (viewingCount.items || []).some(i => i.requestedQty > 0) && onGenerateOrderFromCount && (
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingCount;
                    setViewingCount(null);
                    onGenerateOrderFromCount(target);
                  }}
                  style={{ ...styles.primaryBtn, backgroundColor: '#059669' }}
                >
                  <ShoppingCart size={15} />
                  <span>Gerar Pedido</span>
                </button>
              )}
              <button type="button" onClick={() => setViewingCount(null)} style={styles.secondaryBtn}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    border: '1px solid var(--border-color, #e2e8f0)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  topHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '1rem',
    flexWrap: 'wrap'
  },
  heading: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 800,
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem'
  },
  subheading: {
    margin: '0.25rem 0 0 0',
    fontSize: '0.8rem',
    color: '#64748b',
    maxWidth: '720px'
  },
  subTabs: {
    display: 'inline-flex',
    backgroundColor: '#f1f5f9',
    padding: '0.25rem',
    borderRadius: '10px',
    gap: '0.25rem'
  },
  subTabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.9rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#475569',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  subTabBtnActive: {
    backgroundColor: '#ffffff',
    color: '#0891b2',
    fontWeight: 700,
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)'
  },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
    padding: '0.75rem',
    backgroundColor: '#f8fafc',
    borderRadius: '10px',
    border: '1px solid #e2e8f0'
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0.4rem 0.7rem',
    flex: 1,
    minWidth: '220px'
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    width: '100%',
    fontSize: '0.84rem',
    backgroundColor: 'transparent'
  },
  clearBtn: {
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    fontSize: '1.1rem',
    cursor: 'pointer',
    lineHeight: 1
  },
  select: {
    padding: '0.45rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: 600,
    color: '#0f172a'
  },
  inlineSelect: {
    width: '100%',
    padding: '0.3rem 0.45rem',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    fontSize: '0.76rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  pillBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.42rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.78rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  adHocCard: {
    backgroundColor: '#f0f9ff',
    border: '1px dashed #0284c7',
    borderRadius: '10px',
    padding: '0.85rem 1rem'
  },
  adHocGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1.2fr 0.9fr 0.7fr 0.7fr auto',
    gap: '0.5rem',
    alignItems: 'flex-end'
  },
  miniLabel: {
    display: 'block',
    fontSize: '0.7rem',
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase',
    marginBottom: '0.2rem'
  },
  input: {
    width: '100%',
    padding: '0.45rem 0.65rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box'
  },
  tableCard: {
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    overflowX: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.83rem'
  },
  theadRow: {
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0'
  },
  th: {
    padding: '0.65rem 0.75rem',
    textAlign: 'left',
    fontSize: '0.72rem',
    fontWeight: 800,
    textTransform: 'uppercase',
    color: '#64748b'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9'
  },
  td: {
    padding: '0.55rem 0.75rem',
    verticalAlign: 'middle'
  },
  emptyTd: {
    padding: '2.5rem 1rem',
    textAlign: 'center',
    color: '#64748b'
  },
  codeTag: {
    fontSize: '0.7rem',
    fontWeight: 700,
    color: '#475569',
    backgroundColor: '#f1f5f9',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px'
  },
  catTag: {
    fontSize: '0.7rem',
    fontWeight: 700,
    color: '#0369a1',
    backgroundColor: '#e0f2fe',
    padding: '0.12rem 0.45rem',
    borderRadius: '999px'
  },
  numInput: {
    width: '100%',
    padding: '0.35rem 0.5rem',
    borderRadius: '6px',
    border: '1.5px solid #cbd5e1',
    fontSize: '0.85rem',
    textAlign: 'center',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box'
  },
  badgeOk: {
    display: 'inline-block',
    padding: '0.2rem 0.55rem',
    borderRadius: '999px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    fontSize: '0.72rem',
    fontWeight: 700
  },
  badgeOrder: {
    display: 'inline-block',
    padding: '0.2rem 0.55rem',
    borderRadius: '999px',
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    fontSize: '0.72rem',
    fontWeight: 700
  },
  bottomBar: {
    position: 'sticky',
    bottom: '0.5rem',
    zIndex: 10,
    backgroundColor: '#ffffff',
    border: '1.5px solid #cbd5e1',
    borderRadius: '12px',
    padding: '0.75rem 1rem',
    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap'
  },
  summaryPill: {
    fontSize: '0.8rem',
    padding: '0.35rem 0.7rem',
    borderRadius: '999px',
    backgroundColor: '#f1f5f9',
    color: '#334155',
    border: '1px solid #e2e8f0'
  },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 0.95rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 0.95rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontWeight: 700,
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    backdropFilter: 'blur(2px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '1rem'
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    maxWidth: '780px',
    width: '100%',
    maxHeight: '88vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
  },
  modalHeader: {
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  modalFooter: {
    padding: '0.85rem 1.25rem',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.5rem',
    backgroundColor: '#f8fafc'
  }
};
