import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  ClipboardList,
  FileText,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Edit2,
  Trash2,
  X,
  Check,
  Calendar
} from 'lucide-react';
import { dbService } from '../../../firebase';
import { formatDateBR, getLocalDateString } from '../../../utils/dateUtils';
import { formatCurrency } from '../../../services/firebase/foodWasteService';

const isNutritionItem = (item) => {
  if (!item) return false;
  const cat = String(item.category || '').toLowerCase();
  const sub = String(item.subgroup || '').toLowerCase();
  return cat.includes('nutri') || sub.includes('snd') || sub.includes('cozinha');
};

export default function NutritionStockTab({ unitId = 'betim', currentUser = null }) {
  const [subTab, setSubTab] = useState('produtos'); // 'produtos' | 'solicitacoes' | 'notas' | 'movimentacoes' | 'lotes'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Dados compartilhados da fonte única (.STOCK)
  const [allItems, setAllItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [batches, setBatches] = useState([]);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos'); // 'Todos' | 'Normal' | 'Baixo' | 'Crítico'
  const [txTypeFilter, setTxTypeFilter] = useState('Todos');

  // Modal Cadastro / Edição de Produto
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    code: '',
    name: '',
    unit: 'UNIDADE',
    minStock: 5,
    currentStock: 0,
    price: 0,
    barcode: ''
  });

  // Modal Movimentação Rápida (Entrada / Saída)
  const [showTxModal, setShowTxModal] = useState(false);
  const [txTargetItem, setTxTargetItem] = useState(null);
  const [txForm, setTxForm] = useState({
    type: 'Entrada',
    quantity: '',
    batch: '',
    expiryDate: '',
    notes: ''
  });

  // Modal Solicitação de Produtos (estilo Enfermagem -> Farmácia)
  const [showReqModal, setShowReqModal] = useState(false);
  const [reqLocation, setReqLocation] = useState('Copa / Cozinha');
  const [reqNotes, setReqNotes] = useState('');
  const [reqItems, setReqItems] = useState([{ itemId: '', name: '', unit: 'UNIDADE', quantity: 1 }]);

  // Modal Entrada de Nota Fiscal
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    number: '',
    supplier: '',
    entryDate: getLocalDateString(),
    dueDate: getLocalDateString(),
    notes: ''
  });
  const [invoiceItems, setInvoiceItems] = useState([
    { itemId: '', name: '', quantity: 1, unitPrice: 0, batch: '', expiryDate: '' }
  ]);

  const showNotice = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [itemsRes, txRes, reqRes, supRes, invRes, batchRes] = await Promise.all([
        dbService.getInventoryItems ? dbService.getInventoryItems().catch(() => []) : [],
        dbService.getStockTransactions ? dbService.getStockTransactions().catch(() => []) : [],
        dbService.getMaterialRequisitions ? dbService.getMaterialRequisitions().catch(() => []) : [],
        dbService.getSuppliers ? dbService.getSuppliers().catch(() => []) : [],
        dbService.getPurchaseInvoices ? dbService.getPurchaseInvoices().catch(() => []) : [],
        dbService.getProductBatches ? dbService.getProductBatches().catch(() => []) : []
      ]);

      setAllItems(itemsRes || []);
      setTransactions(txRes || []);
      setRequisitions(reqRes || []);
      setSuppliers(supRes || []);
      setInvoices(invRes || []);
      setBatches(batchRes || []);
    } catch (err) {
      console.error('Erro ao carregar estoque da Nutrição:', err);
      showNotice('error', 'Erro ao carregar dados do estoque.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [unitId]);

  // Itens exclusivos de Nutrição (fonte única)
  const nutritionItems = useMemo(() => {
    return (allItems || [])
      .filter(isNutritionItem)
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [allItems]);

  const nutritionItemIds = useMemo(() => new Set(nutritionItems.map(i => i.id)), [nutritionItems]);

  // Filtro de Produtos
  const filteredItems = useMemo(() => {
    return nutritionItems.filter(item => {
      const cur = Number(item.currentStock) || 0;
      const min = Number(item.minStock) || 0;
      const status = cur <= 0 ? 'Crítico' : cur <= min ? 'Baixo' : 'Normal';
      if (statusFilter !== 'Todos' && status !== statusFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const name = String(item.name || '').toLowerCase();
        const code = String(item.code || '').toLowerCase();
        const barcode = String(item.barcode || '').toLowerCase();
        if (!name.includes(q) && !code.includes(q) && !barcode.includes(q)) return false;
      }
      return true;
    });
  }, [nutritionItems, statusFilter, search]);

  // Solicitações relacionadas à Nutrição
  const nutritionRequisitions = useMemo(() => {
    return (requisitions || [])
      .filter(r => {
        const loc = String(r.salonLocation || r.sector || '').toLowerCase();
        const hasNutriItem = (r.items || []).some(it => nutritionItemIds.has(it.itemId));
        return loc.includes('nutri') || loc.includes('copa') || loc.includes('cozinha') || hasNutriItem;
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [requisitions, nutritionItemIds]);

  // Movimentações de Nutrição
  const nutritionTransactions = useMemo(() => {
    return (transactions || [])
      .filter(t => nutritionItemIds.has(t.itemId))
      .filter(t => txTypeFilter === 'Todos' || t.type === txTypeFilter)
      .filter(t => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return String(t.itemName || '').toLowerCase().includes(q) || String(t.notes || '').toLowerCase().includes(q);
      })
      .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  }, [transactions, nutritionItemIds, txTypeFilter, search]);

  // Notas Fiscais da Nutrição
  const nutritionInvoices = useMemo(() => {
    return (invoices || [])
      .filter(inv => {
        const origin = String(inv.originModule || inv.sector || '').toLowerCase();
        const hasNutriItem = (inv.items || []).some(it => nutritionItemIds.has(it.itemId));
        return origin.includes('nutri') || hasNutriItem;
      })
      .sort((a, b) => new Date(b.entryDate || b.createdAt || 0).getTime() - new Date(a.entryDate || a.createdAt || 0).getTime());
  }, [invoices, nutritionItemIds]);

  // Lotes de Nutrição
  const nutritionBatches = useMemo(() => {
    return (batches || [])
      .filter(b => nutritionItemIds.has(b.itemId) && (Number(b.quantity) || 0) > 0)
      .sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));
  }, [batches, nutritionItemIds]);

  // Estatísticas
  const stats = useMemo(() => {
    const total = nutritionItems.length;
    const low = nutritionItems.filter(i => (Number(i.currentStock) || 0) > 0 && (Number(i.currentStock) || 0) <= (Number(i.minStock) || 0)).length;
    const critical = nutritionItems.filter(i => (Number(i.currentStock) || 0) <= 0).length;
    const pendingReqs = nutritionRequisitions.filter(r => r.status === 'Pendente').length;
    return { total, low, critical, pendingReqs };
  }, [nutritionItems, nutritionRequisitions]);

  // Salvar Produto (Novo ou Edição) -> grava em inventory_items como 'Nutrição'
  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemForm.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        code: itemForm.code.trim() || `NUT-${Date.now().toString().slice(-4)}`,
        name: itemForm.name.trim().toUpperCase(),
        unit: itemForm.unit || 'UNIDADE',
        category: 'Nutrição',
        subgroup: 'SND - COZINHA',
        minStock: Number(itemForm.minStock) || 0,
        currentStock: Number(itemForm.currentStock) || 0,
        price: Number(itemForm.price) || 0,
        barcode: itemForm.barcode.trim(),
        updatedAt: new Date().toISOString()
      };

      if (editingItem) {
        await dbService.updateInventoryItem(editingItem.id, payload);
        showNotice('success', `Produto "${payload.name}" atualizado no estoque!`);
      } else {
        await dbService.createInventoryItem({ ...payload, createdAt: new Date().toISOString() });
        showNotice('success', `Produto "${payload.name}" cadastrado na Nutrição e visível no Estoque!`);
      }
      setShowItemModal(false);
      setEditingItem(null);
      await loadData();
    } catch (err) {
      showNotice('error', 'Erro ao salvar produto: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Abrir Movimentação Rápida
  const openTxModal = (item, type) => {
    setTxTargetItem(item);
    setTxForm({ type, quantity: '', batch: '', expiryDate: '', notes: '' });
    setShowTxModal(true);
  };

  // Confirmar Movimentação (Entrada / Saída / Ajuste)
  const handleSaveTx = async (e) => {
    e.preventDefault();
    if (!txTargetItem) return;
    const qty = parseFloat(txForm.quantity) || 0;
    if (qty <= 0) {
      showNotice('error', 'Informe uma quantidade maior que zero.');
      return;
    }

    const current = Number(txTargetItem.currentStock) || 0;
    let nextStock = current;
    if (txForm.type === 'Entrada') nextStock = current + qty;
    else if (txForm.type === 'Saída') {
      if (qty > current) {
        showNotice('error', `Saldo insuficiente. Saldo atual: ${current} ${txTargetItem.unit}.`);
        return;
      }
      nextStock = current - qty;
    } else {
      nextStock = qty; // Ajuste direto
    }

    setSaving(true);
    try {
      const targetUnit = unitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
      await dbService.updateInventoryItem(txTargetItem.id, { currentStock: nextStock });
      await dbService.createStockTransaction({
        itemId: txTargetItem.id,
        itemName: txTargetItem.name,
        quantity: qty,
        type: txForm.type,
        batch: txForm.batch || 'S/L',
        expiryDate: txForm.expiryDate || '',
        operator: currentUser?.name || currentUser?.email || 'Nutrição',
        date: new Date().toISOString(),
        notes: txForm.notes || `${txForm.type} registrada pela Nutrição`,
        unitId,
        unit: targetUnit
      });

      if (txForm.type === 'Entrada' && (txForm.batch || txForm.expiryDate) && dbService.saveProductBatch) {
        await dbService.saveProductBatch({
          itemId: txTargetItem.id,
          itemName: txTargetItem.name,
          batchNumber: txForm.batch || `LOTE-${Date.now().toString().slice(-4)}`,
          expiryDate: txForm.expiryDate || '',
          quantity: qty,
          unitId,
          unit: targetUnit
        });
      }

      setShowTxModal(false);
      showNotice('success', `${txForm.type} registrada! Novo saldo: ${nextStock} ${txTargetItem.unit}.`);
      await loadData();
    } catch (err) {
      showNotice('error', 'Erro ao registrar movimentação: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Criar Solicitação de Produtos (igual Enfermagem -> Farmácia)
  const handleSaveRequisition = async (e) => {
    e.preventDefault();
    const validItems = reqItems.filter(i => i.itemId && (Number(i.quantity) || 0) > 0);
    if (validItems.length === 0) {
      showNotice('error', 'Adicione pelo menos um produto válido à solicitação.');
      return;
    }

    setSaving(true);
    try {
      const targetUnit = unitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
      const payload = {
        requisitionCode: `REQ-NUT-${Date.now().toString().slice(-5)}`,
        requestedBy: currentUser?.name || currentUser?.email || 'Nutrição',
        userId: currentUser?.uid || 'user-nutrition',
        patientId: null,
        patientName: 'Uso Geral (Nutrição)',
        salonLocation: reqLocation || 'Nutrição / Copa',
        sector: 'Nutrição',
        status: 'Pendente',
        notes: reqNotes,
        items: validItems.map(it => ({
          itemId: it.itemId,
          name: it.name,
          unit: it.unit,
          requestedQty: Number(it.quantity) || 1,
          quantity: Number(it.quantity) || 1
        })),
        unitId,
        unit: targetUnit,
        createdAt: new Date().toISOString()
      };

      await dbService.saveMaterialRequisition(payload);
      setShowReqModal(false);
      setReqNotes('');
      setReqItems([{ itemId: '', name: '', unit: 'UNIDADE', quantity: 1 }]);
      showNotice('success', `Solicitação ${payload.requisitionCode} enviada com sucesso!`);
      await loadData();
    } catch (err) {
      showNotice('error', 'Erro ao enviar solicitação: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Atender Solicitação (baixa estoque central + registra Saída)
  const handleFulfillRequisition = async (req) => {
    if (!window.confirm(`Confirmar atendimento e baixa no estoque para a solicitação ${req.requisitionCode || req.id}?`)) return;
    setSaving(true);
    try {
      const targetUnit = req.unit || (unitId === 'taguatinga' ? 'Taguatinga' : 'Betim');
      for (const reqIt of (req.items || [])) {
        const qty = Number(reqIt.requestedQty || reqIt.quantity) || 0;
        if (!reqIt.itemId || qty <= 0) continue;
        const itemObj = allItems.find(i => i.id === reqIt.itemId);
        if (itemObj) {
          const nextStock = Math.max(0, (Number(itemObj.currentStock) || 0) - qty);
          await dbService.updateInventoryItem(itemObj.id, { currentStock: nextStock });
          await dbService.createStockTransaction({
            itemId: itemObj.id,
            itemName: itemObj.name,
            quantity: qty,
            type: 'Saída',
            batch: 'REQ-NUT',
            operator: currentUser?.name || currentUser?.email || 'Nutrição',
            date: new Date().toISOString(),
            notes: `Atendimento solicitação ${req.requisitionCode || req.id} (${req.salonLocation || 'Nutrição'})`,
            unitId: req.unitId || unitId,
            unit: targetUnit
          });
        }
      }

      await dbService.saveMaterialRequisition({
        ...req,
        status: 'Atendida',
        fulfilledBy: currentUser?.name || currentUser?.email || 'Nutrição',
        fulfilledAt: new Date().toISOString()
      });

      showNotice('success', `Solicitação ${req.requisitionCode || ''} atendida e baixada do estoque!`);
      await loadData();
    } catch (err) {
      showNotice('error', 'Erro ao atender solicitação: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRequisition = async (req) => {
    if (!window.confirm('Deseja excluir esta solicitação pendente?')) return;
    try {
      await dbService.deleteMaterialRequisition(req.id);
      showNotice('success', 'Solicitação removida.');
      await loadData();
    } catch (err) {
      showNotice('error', 'Erro ao excluir solicitação.');
    }
  };

  // Salvar Entrada de Nota Fiscal (integra Estoque + Movimentações + Lotes + Financeiro)
  const handleSaveInvoice = async (e) => {
    e.preventDefault();
    const validItems = invoiceItems.filter(i => i.itemId && (Number(i.quantity) || 0) > 0);
    if (!invoiceForm.number.trim() || !invoiceForm.supplier.trim() || validItems.length === 0) {
      showNotice('error', 'Preencha número da nota, fornecedor e ao menos 1 produto.');
      return;
    }

    setSaving(true);
    try {
      const totalValue = validItems.reduce((sum, i) => sum + ((Number(i.quantity) || 0) * (Number(i.unitPrice) || 0)), 0);
      const targetUnit = unitId === 'taguatinga' ? 'Taguatinga' : 'Betim';

      await dbService.createPurchaseInvoice({
        number: invoiceForm.number.trim(),
        supplier: invoiceForm.supplier.trim(),
        entryDate: invoiceForm.entryDate || getLocalDateString(),
        dueDate: invoiceForm.dueDate || getLocalDateString(),
        totalValue,
        invoiceType: 'product',
        originModule: 'Nutrição',
        sector: 'Nutrição',
        notes: invoiceForm.notes || 'Entrada de Nota pela Nutrição',
        unitId,
        unit: targetUnit,
        items: validItems.map(it => ({
          itemId: it.itemId,
          name: it.name,
          quantity: Number(it.quantity) || 0,
          unitPrice: Number(it.unitPrice) || 0,
          batch: it.batch || 'NF-NUT',
          expiryDate: it.expiryDate || ''
        }))
      });

      // Salva lotes caso informados
      if (dbService.saveProductBatch) {
        for (const it of validItems) {
          if (it.batch || it.expiryDate) {
            await dbService.saveProductBatch({
              itemId: it.itemId,
              itemName: it.name,
              batchNumber: it.batch || `NF-${invoiceForm.number.trim()}`,
              expiryDate: it.expiryDate || '',
              quantity: Number(it.quantity) || 0,
              unitId,
              unit: targetUnit
            });
          }
        }
      }

      setShowInvoiceModal(false);
      setInvoiceForm({ number: '', supplier: '', entryDate: getLocalDateString(), dueDate: getLocalDateString(), notes: '' });
      setInvoiceItems([{ itemId: '', name: '', quantity: 1, unitPrice: 0, batch: '', expiryDate: '' }]);
      showNotice('success', `Nota Fiscal ${invoiceForm.number} lançada! Estoque abastecido e integrado ao Financeiro.`);
      await loadData();
    } catch (err) {
      showNotice('error', 'Erro ao lançar nota fiscal: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.container}>
      {toast && (
        <div style={{
          ...styles.toast,
          backgroundColor: toast.type === 'success' ? '#dcfce7' : '#fee2e2',
          color: toast.type === 'success' ? '#166534' : '#991b1b',
          borderColor: toast.type === 'success' ? '#86efac' : '#fca5a5'
        }}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span style={{ flex: 1, fontSize: '0.85rem', fontWeight: 600 }}>{toast.text}</span>
          <button onClick={() => setToast(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
      )}

      {/* INDICADORES DO ESTOQUE DE NUTRIÇÃO */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <span style={styles.statTitle}>Itens</span>
          <strong style={{ ...styles.statNumber, color: '#059669' }}>{stats.total}</strong>
          <span style={styles.statSub}>cadastrados na Nutrição</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statTitle}>Baixo</span>
          <strong style={{ ...styles.statNumber, color: '#d97706' }}>{stats.low}</strong>
          <span style={styles.statSub}>abaixo do mínimo</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statTitle}>Crítico</span>
          <strong style={{ ...styles.statNumber, color: '#dc2626' }}>{stats.critical}</strong>
          <span style={styles.statSub}>saldo zerado</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statTitle}>Solicitações</span>
          <strong style={{ ...styles.statNumber, color: '#0284c7' }}>{stats.pendingReqs}</strong>
          <span style={styles.statSub}>pendentes de atendimento</span>
        </div>
      </div>

      {/* BARRA DE NAVEGAÇÃO INTERNA DO ESTOQUE DA NUTRIÇÃO */}
      <div style={styles.topBar}>
        <div style={styles.subTabSwitch}>
          {[
            { id: 'produtos', label: 'Produtos', icon: Package },
            { id: 'solicitacoes', label: 'Solicitações', icon: ClipboardList },
            { id: 'notas', label: 'Notas', icon: FileText },
            { id: 'movimentacoes', label: 'Movimentações', icon: Layers },
            { id: 'lotes', label: 'Lotes', icon: Calendar }
          ].map(tab => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                style={{
                  ...styles.subTabBtn,
                  backgroundColor: active ? '#059669' : 'transparent',
                  color: active ? '#ffffff' : '#475569'
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {subTab === 'produtos' && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setItemForm({ code: '', name: '', unit: 'UNIDADE', minStock: 5, currentStock: 0, price: 0, barcode: '' });
                setShowItemModal(true);
              }}
              style={styles.btnPrimary}
            >
              <Plus size={15} />
              Produto
            </button>
          )}
          {subTab === 'solicitacoes' && (
            <button type="button" onClick={() => setShowReqModal(true)} style={styles.btnPrimary}>
              <Plus size={15} />
              Solicitar
            </button>
          )}
          {subTab === 'notas' && (
            <button type="button" onClick={() => setShowInvoiceModal(true)} style={styles.btnPrimary}>
              <Plus size={15} />
              Nota
            </button>
          )}
          <button type="button" onClick={loadData} style={styles.btnSecondary} title="Atualizar">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>
        </div>
      </div>

      {/* BARRA DE BUSCA E FILTROS */}
      {(subTab === 'produtos' || subTab === 'movimentacoes') && (
        <div style={styles.filterBar}>
          <div style={styles.searchBox}>
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, código ou observação..."
              style={styles.searchInput}
            />
          </div>

          {subTab === 'produtos' && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {['Todos', 'Normal', 'Baixo', 'Crítico'].map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  style={{
                    ...styles.filterPill,
                    backgroundColor: statusFilter === st ? '#059669' : '#f1f5f9',
                    color: statusFilter === st ? '#ffffff' : '#475569'
                  }}
                >
                  {st}
                </button>
              ))}
            </div>
          )}

          {subTab === 'movimentacoes' && (
            <div style={{ display: 'flex', gap: '6px' }}>
              {['Todos', 'Entrada', 'Saída', 'Ajuste'].map(tp => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setTxTypeFilter(tp)}
                  style={{
                    ...styles.filterPill,
                    backgroundColor: txTypeFilter === tp ? '#0284c7' : '#f1f5f9',
                    color: txTypeFilter === tp ? '#ffffff' : '#475569'
                  }}
                >
                  {tp}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA: PRODUTOS */}
      {subTab === 'produtos' && (
        <div style={styles.tableCard}>
          {loading ? (
            <div style={styles.emptyBox}>Carregando produtos da Nutrição...</div>
          ) : filteredItems.length === 0 ? (
            <div style={styles.emptyBox}>Nenhum produto encontrado com os filtros selecionados.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Código</th>
                    <th style={styles.th}>Produto</th>
                    <th style={styles.th}>Unidade</th>
                    <th style={styles.th}>Saldo</th>
                    <th style={styles.th}>Mínimo</th>
                    <th style={styles.th}>Valor</th>
                    <th style={styles.th}>Status</th>
                    <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => {
                    const cur = Number(item.currentStock) || 0;
                    const min = Number(item.minStock) || 0;
                    const st = cur <= 0 ? 'Crítico' : cur <= min ? 'Baixo' : 'Normal';
                    const stColor = st === 'Crítico' ? { bg: '#fee2e2', fg: '#991b1b' } : st === 'Baixo' ? { bg: '#fef3c7', fg: '#92400e' } : { bg: '#dcfce7', fg: '#166534' };
                    return (
                      <tr key={item.id} style={styles.tr}>
                        <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '0.78rem', color: '#64748b' }}>{item.code || '—'}</td>
                        <td style={{ ...styles.td, fontWeight: 600 }}>{item.name}</td>
                        <td style={styles.td}>{item.unit || 'UNIDADE'}</td>
                        <td style={{ ...styles.td, fontWeight: 800, color: stColor.fg }}>{cur}</td>
                        <td style={styles.td}>{min}</td>
                        <td style={styles.td}>{formatCurrency(item.price || 0)}</td>
                        <td style={styles.td}>
                          <span style={{ ...styles.badge, backgroundColor: stColor.bg, color: stColor.fg }}>{st}</span>
                        </td>
                        <td style={{ ...styles.td, textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button onClick={() => openTxModal(item, 'Entrada')} style={styles.miniBtnGreen} title="Registrar Entrada">
                              <ArrowDownLeft size={13} /> Entrada
                            </button>
                            <button onClick={() => openTxModal(item, 'Saída')} style={styles.miniBtnAmber} title="Registrar Saída">
                              <ArrowUpRight size={13} /> Saída
                            </button>
                            <button
                              onClick={() => {
                                setEditingItem(item);
                                setItemForm({
                                  code: item.code || '',
                                  name: item.name || '',
                                  unit: item.unit || 'UNIDADE',
                                  minStock: item.minStock || 0,
                                  currentStock: item.currentStock || 0,
                                  price: item.price || 0,
                                  barcode: item.barcode || ''
                                });
                                setShowItemModal(true);
                              }}
                              style={styles.miniBtnGray}
                              title="Editar"
                            >
                              <Edit2 size={13} />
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
      )}

      {/* SUB-ABA: SOLICITAÇÕES DE PRODUTOS */}
      {subTab === 'solicitacoes' && (
        <div style={styles.tableCard}>
          {nutritionRequisitions.length === 0 ? (
            <div style={styles.emptyBox}>
              Nenhuma solicitação de produtos registrada pela Nutrição.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Código</th>
                    <th style={styles.th}>Data</th>
                    <th style={styles.th}>Local</th>
                    <th style={styles.th}>Solicitante</th>
                    <th style={styles.th}>Itens</th>
                    <th style={styles.th}>Status</th>
                    <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {nutritionRequisitions.map(req => {
                    const isPending = req.status === 'Pendente';
                    return (
                      <tr key={req.id} style={styles.tr}>
                        <td style={{ ...styles.td, fontWeight: 700, color: '#0284c7' }}>{req.requisitionCode || req.id.slice(0, 8)}</td>
                        <td style={styles.td}>{formatDateBR(String(req.createdAt || '').slice(0, 10))}</td>
                        <td style={styles.td}>{req.salonLocation || 'Nutrição'}</td>
                        <td style={styles.td}>{req.requestedBy || '—'}</td>
                        <td style={styles.td}>
                          {(req.items || []).map((it, idx) => (
                            <div key={idx} style={{ fontSize: '0.78rem' }}>
                              <strong>{it.requestedQty || it.quantity}x</strong> {it.name}
                            </div>
                          ))}
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.badge,
                            backgroundColor: isPending ? '#fef3c7' : '#dcfce7',
                            color: isPending ? '#b45309' : '#166534'
                          }}>
                            {req.status}
                          </span>
                        </td>
                        <td style={{ ...styles.td, textAlign: 'center' }}>
                          {isPending ? (
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button onClick={() => handleFulfillRequisition(req)} disabled={saving} style={styles.miniBtnGreen}>
                                <Check size={13} /> Atender
                              </button>
                              <button onClick={() => handleDeleteRequisition(req)} style={styles.miniBtnRed} title="Excluir">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Concluída</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA: NOTAS FISCAIS */}
      {subTab === 'notas' && (
        <div style={styles.tableCard}>
          {nutritionInvoices.length === 0 ? (
            <div style={styles.emptyBox}>Nenhuma Nota Fiscal lançada para itens de Nutrição.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Data</th>
                    <th style={styles.th}>Número</th>
                    <th style={styles.th}>Fornecedor</th>
                    <th style={styles.th}>Itens</th>
                    <th style={styles.th}>Valor</th>
                    <th style={styles.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {nutritionInvoices.map(inv => (
                    <tr key={inv.id} style={styles.tr}>
                      <td style={styles.td}>{formatDateBR(inv.entryDate)}</td>
                      <td style={{ ...styles.td, fontWeight: 700 }}>{inv.number}</td>
                      <td style={styles.td}>{inv.supplier}</td>
                      <td style={styles.td}>{(inv.items || []).length} itens</td>
                      <td style={{ ...styles.td, fontWeight: 700, color: '#059669' }}>{formatCurrency(inv.totalValue || 0)}</td>
                      <td style={styles.td}>
                        <span style={{ ...styles.badge, backgroundColor: '#dcfce7', color: '#166534' }}>{inv.status || 'Processada'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA: MOVIMENTAÇÕES */}
      {subTab === 'movimentacoes' && (
        <div style={styles.tableCard}>
          {nutritionTransactions.length === 0 ? (
            <div style={styles.emptyBox}>Nenhuma movimentação encontrada.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Data</th>
                    <th style={styles.th}>Tipo</th>
                    <th style={styles.th}>Produto</th>
                    <th style={styles.th}>Quantidade</th>
                    <th style={styles.th}>Operador</th>
                    <th style={styles.th}>Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {nutritionTransactions.slice(0, 100).map(tx => (
                    <tr key={tx.id} style={styles.tr}>
                      <td style={styles.td}>{formatDateBR(String(tx.date || '').slice(0, 10))}</td>
                      <td style={styles.td}>
                        <span style={{
                          ...styles.badge,
                          backgroundColor: tx.type === 'Entrada' ? '#dcfce7' : tx.type === 'Saída' ? '#fee2e2' : '#e0f2fe',
                          color: tx.type === 'Entrada' ? '#166534' : tx.type === 'Saída' ? '#991b1b' : '#0369a1'
                        }}>
                          {tx.type}
                        </span>
                      </td>
                      <td style={{ ...styles.td, fontWeight: 600 }}>{tx.itemName}</td>
                      <td style={{ ...styles.td, fontWeight: 700 }}>{tx.quantity}</td>
                      <td style={styles.td}>{tx.operator || '—'}</td>
                      <td style={{ ...styles.td, fontSize: '0.78rem', color: '#64748b' }}>{tx.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA: LOTES & VALIDADE */}
      {subTab === 'lotes' && (
        <div style={styles.tableCard}>
          {nutritionBatches.length === 0 ? (
            <div style={styles.emptyBox}>Nenhum lote com validade cadastrado para itens de Nutrição.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Produto</th>
                    <th style={styles.th}>Lote</th>
                    <th style={styles.th}>Validade</th>
                    <th style={styles.th}>Quantidade</th>
                    <th style={styles.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {nutritionBatches.map(b => {
                    const today = getLocalDateString();
                    const isExpired = b.expiryDate && b.expiryDate < today;
                    return (
                      <tr key={b.id} style={styles.tr}>
                        <td style={{ ...styles.td, fontWeight: 600 }}>{b.itemName}</td>
                        <td style={styles.td}>{b.batchNumber}</td>
                        <td style={styles.td}>{b.expiryDate ? formatDateBR(b.expiryDate) : '—'}</td>
                        <td style={{ ...styles.td, fontWeight: 700 }}>{b.quantity}</td>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.badge,
                            backgroundColor: isExpired ? '#fee2e2' : '#dcfce7',
                            color: isExpired ? '#991b1b' : '#166534'
                          }}>
                            {isExpired ? 'Vencido' : 'Válido'}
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
      )}

      {/* MODAL CADASTRO / EDIÇÃO DE PRODUTO */}
      {showItemModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>{editingItem ? 'Editar' : 'Produto'}</h3>
              <button onClick={() => setShowItemModal(false)} style={styles.closeBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveItem}>
              <div style={styles.modalBody}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Nome</label>
                  <input type="text" required value={itemForm.name} onChange={e => setItemForm({ ...itemForm, name: e.target.value })} style={styles.input} placeholder="Ex: Açúcar Cristal 5kg" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Código</label>
                    <input type="text" value={itemForm.code} onChange={e => setItemForm({ ...itemForm, code: e.target.value })} style={styles.input} placeholder="Auto" />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Unidade</label>
                    <select value={itemForm.unit} onChange={e => setItemForm({ ...itemForm, unit: e.target.value })} style={styles.input}>
                      <option value="UNIDADE">UNIDADE</option>
                      <option value="PACOTE">PACOTE</option>
                      <option value="CAIXA">CAIXA</option>
                      <option value="FRASCO">FRASCO</option>
                      <option value="KG">KG</option>
                      <option value="LITRO">LITRO</option>
                      <option value="ROLO">ROLO</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Saldo</label>
                    <input type="number" step="0.01" value={itemForm.currentStock} onChange={e => setItemForm({ ...itemForm, currentStock: e.target.value })} style={styles.input} />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Mínimo</label>
                    <input type="number" step="0.01" value={itemForm.minStock} onChange={e => setItemForm({ ...itemForm, minStock: e.target.value })} style={styles.input} />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Preço</label>
                    <input type="number" step="0.01" value={itemForm.price} onChange={e => setItemForm({ ...itemForm, price: e.target.value })} style={styles.input} />
                  </div>
                </div>
              </div>
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowItemModal(false)} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" disabled={saving} style={styles.btnPrimary}>{saving ? 'Salvando...' : 'Salvar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MOVIMENTAÇÃO RÁPIDA */}
      {showTxModal && txTargetItem && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>{txForm.type}</h3>
              <button onClick={() => setShowTxModal(false)} style={styles.closeBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveTx}>
              <div style={styles.modalBody}>
                <div style={{ padding: '10px', backgroundColor: '#f8fafc', borderRadius: '8px', fontSize: '0.85rem' }}>
                  <strong>{txTargetItem.name}</strong><br />
                  Saldo atual: <strong>{txTargetItem.currentStock || 0} {txTargetItem.unit}</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Tipo</label>
                    <select value={txForm.type} onChange={e => setTxForm({ ...txForm, type: e.target.value })} style={styles.input}>
                      <option value="Entrada">Entrada</option>
                      <option value="Saída">Saída</option>
                      <option value="Ajuste">Ajuste</option>
                    </select>
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Quantidade</label>
                    <input type="number" step="0.01" min="0.01" required value={txForm.quantity} onChange={e => setTxForm({ ...txForm, quantity: e.target.value })} style={styles.input} />
                  </div>
                </div>
                {txForm.type === 'Entrada' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Lote</label>
                      <input type="text" value={txForm.batch} onChange={e => setTxForm({ ...txForm, batch: e.target.value })} style={styles.input} placeholder="Opcional" />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Validade</label>
                      <input type="date" value={txForm.expiryDate} onChange={e => setTxForm({ ...txForm, expiryDate: e.target.value })} style={styles.input} />
                    </div>
                  </div>
                )}
                <div style={styles.formGroup}>
                  <label style={styles.label}>Observação</label>
                  <input type="text" value={txForm.notes} onChange={e => setTxForm({ ...txForm, notes: e.target.value })} style={styles.input} placeholder="Motivo ou destino..." />
                </div>
              </div>
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowTxModal(false)} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" disabled={saving} style={styles.btnPrimary}>{saving ? 'Salvando...' : 'Confirmar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SOLICITAÇÃO DE PRODUTOS */}
      {showReqModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '580px' }}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Solicitação</h3>
              <button onClick={() => setShowReqModal(false)} style={styles.closeBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveRequisition}>
              <div style={styles.modalBody}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Destino</label>
                  <input type="text" value={reqLocation} onChange={e => setReqLocation(e.target.value)} style={styles.input} required />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Itens</label>
                  {reqItems.map((row, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                      <select
                        value={row.itemId}
                        onChange={e => {
                          const found = nutritionItems.find(it => it.id === e.target.value);
                          const copy = [...reqItems];
                          copy[idx] = {
                            ...copy[idx],
                            itemId: e.target.value,
                            name: found ? found.name : '',
                            unit: found ? found.unit : 'UNIDADE'
                          };
                          setReqItems(copy);
                        }}
                        style={{ ...styles.input, flex: 1 }}
                        required
                      >
                        <option value="">Selecionar produto...</option>
                        {nutritionItems.map(it => (
                          <option key={it.id} value={it.id}>{it.name} (Saldo: {it.currentStock || 0})</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={row.quantity}
                        onChange={e => {
                          const copy = [...reqItems];
                          copy[idx].quantity = e.target.value;
                          setReqItems(copy);
                        }}
                        style={{ ...styles.input, width: '80px' }}
                        required
                      />
                      {reqItems.length > 1 && (
                        <button type="button" onClick={() => setReqItems(reqItems.filter((_, i) => i !== idx))} style={styles.miniBtnRed}>
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setReqItems([...reqItems, { itemId: '', name: '', unit: 'UNIDADE', quantity: 1 }])}
                    style={{ ...styles.btnSecondary, alignSelf: 'flex-start', fontSize: '0.78rem', padding: '5px 10px' }}
                  >
                    <Plus size={13} /> Item
                  </button>
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Observação</label>
                  <input type="text" value={reqNotes} onChange={e => setReqNotes(e.target.value)} style={styles.input} placeholder="Opcional" />
                </div>
              </div>
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowReqModal(false)} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" disabled={saving} style={styles.btnPrimary}>{saving ? 'Enviando...' : 'Solicitar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ENTRADA DE NOTA FISCAL */}
      {showInvoiceModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '680px' }}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Nota</h3>
              <button onClick={() => setShowInvoiceModal(false)} style={styles.closeBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveInvoice}>
              <div style={styles.modalBody}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '10px' }}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Número</label>
                    <input type="text" required value={invoiceForm.number} onChange={e => setInvoiceForm({ ...invoiceForm, number: e.target.value })} style={styles.input} placeholder="Ex: 12345" />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Fornecedor</label>
                    <input
                      type="text"
                      list="nutriSuppliersList"
                      required
                      value={invoiceForm.supplier}
                      onChange={e => setInvoiceForm({ ...invoiceForm, supplier: e.target.value })}
                      style={styles.input}
                      placeholder="Nome do fornecedor..."
                    />
                    <datalist id="nutriSuppliersList">
                      {suppliers.map(s => <option key={s.id} value={s.name} />)}
                    </datalist>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Emissão</label>
                    <input type="date" value={invoiceForm.entryDate} onChange={e => setInvoiceForm({ ...invoiceForm, entryDate: e.target.value })} style={styles.input} />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Vencimento</label>
                    <input type="date" value={invoiceForm.dueDate} onChange={e => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })} style={styles.input} />
                  </div>
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Itens</label>
                  {invoiceItems.map((row, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 70px 90px 90px 115px auto', gap: '6px', alignItems: 'center', marginBottom: '6px' }}>
                      <select
                        value={row.itemId}
                        onChange={e => {
                          const found = nutritionItems.find(it => it.id === e.target.value);
                          const copy = [...invoiceItems];
                          copy[idx] = {
                            ...copy[idx],
                            itemId: e.target.value,
                            name: found ? found.name : '',
                            unitPrice: found ? (found.price || 0) : 0
                          };
                          setInvoiceItems(copy);
                        }}
                        style={styles.input}
                        required
                      >
                        <option value="">Produto...</option>
                        {nutritionItems.map(it => <option key={it.id} value={it.id}>{it.name}</option>)}
                      </select>
                      <input type="number" min="0.01" step="0.01" value={row.quantity} onChange={e => { const c = [...invoiceItems]; c[idx].quantity = e.target.value; setInvoiceItems(c); }} style={styles.input} placeholder="Qtd" title="Quantidade" />
                      <input type="number" min="0" step="0.01" value={row.unitPrice} onChange={e => { const c = [...invoiceItems]; c[idx].unitPrice = e.target.value; setInvoiceItems(c); }} style={styles.input} placeholder="R$" title="Valor Unitário" />
                      <input type="text" value={row.batch} onChange={e => { const c = [...invoiceItems]; c[idx].batch = e.target.value; setInvoiceItems(c); }} style={styles.input} placeholder="Lote" title="Lote" />
                      <input type="date" value={row.expiryDate} onChange={e => { const c = [...invoiceItems]; c[idx].expiryDate = e.target.value; setInvoiceItems(c); }} style={styles.input} title="Validade" />
                      {invoiceItems.length > 1 && (
                        <button type="button" onClick={() => setInvoiceItems(invoiceItems.filter((_, i) => i !== idx))} style={styles.miniBtnRed}><X size={13} /></button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setInvoiceItems([...invoiceItems, { itemId: '', name: '', quantity: 1, unitPrice: 0, batch: '', expiryDate: '' }])}
                    style={{ ...styles.btnSecondary, alignSelf: 'flex-start', fontSize: '0.78rem', padding: '5px 10px' }}
                  >
                    <Plus size={13} /> Item
                  </button>
                </div>
              </div>
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowInvoiceModal(false)} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" disabled={saving} style={styles.btnPrimary}>{saving ? 'Processando...' : 'Lançar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  toast: { display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '8px', border: '1px solid' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' },
  statCard: { backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '2px' },
  statTitle: { fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' },
  statNumber: { fontSize: '1.5rem', fontWeight: 800 },
  statSub: { fontSize: '0.75rem', color: '#94a3b8' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', backgroundColor: '#ffffff', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' },
  subTabSwitch: { display: 'inline-flex', flexWrap: 'wrap', gap: '4px', backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '8px' },
  subTabBtn: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '6px', border: 'none', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' },
  filterBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', backgroundColor: '#ffffff', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' },
  searchBox: { display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 260px', backgroundColor: '#f8fafc', padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' },
  searchInput: { border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '0.85rem' },
  filterPill: { padding: '6px 12px', borderRadius: '16px', border: 'none', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' },
  tableCard: { backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '10px 12px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#475569', textAlign: 'left' },
  tr: { borderBottom: '1px solid #f1f5f9' },
  td: { padding: '9px 12px', fontSize: '0.85rem', color: '#0f172a' },
  badge: { padding: '3px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 },
  emptyBox: { padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' },
  btnPrimary: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#ffffff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' },
  btnSecondary: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' },
  miniBtnGreen: { display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #a7f3d0', backgroundColor: '#ecfdf5', color: '#047857', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' },
  miniBtnAmber: { display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #fde68a', backgroundColor: '#fffbeb', color: '#b45309', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' },
  miniBtnGray: { display: 'inline-flex', alignItems: 'center', padding: '4px 7px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', color: '#475569', cursor: 'pointer' },
  miniBtnRed: { display: 'inline-flex', alignItems: 'center', padding: '4px 7px', borderRadius: '6px', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', cursor: 'pointer' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' },
  modalCard: { backgroundColor: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '460px', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)' },
  modalHeader: { padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc' },
  modalTitle: { margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' },
  modalBody: { padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '75vh', overflowY: 'auto' },
  modalFooter: { padding: '12px 18px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '8px', backgroundColor: '#f8fafc' },
  formGroup: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: { fontSize: '0.78rem', fontWeight: 700, color: '#334155' },
  input: { padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', outline: 'none' }
};
