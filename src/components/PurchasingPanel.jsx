import React, { useState, useEffect, useMemo } from 'react';
import { usePersistedTab } from '../hooks/usePersistedTab';
import { 
  ShoppingBag, ClipboardList, ClipboardCheck, CheckSquare, DollarSign, Truck, Plus, 
  Search, Building2, User, Clock, ArrowRight, ShieldAlert, Award,
  Edit, Trash2, X, AlertTriangle, ArrowUpDown, ChevronUp, ChevronDown,
  Package, Zap, CheckCircle2, History, Filter, RefreshCw, Layers, Info,
  ListFilter, Maximize2, Eye, FileText, Tag, Sparkles, TrendingUp,
  TrendingDown, BarChart3, PieChart
} from 'lucide-react';
import { dbService } from '../firebase';
import { useUnit } from '../contexts/UnitContext';
import UnitSelector from './common/UnitSelector';
import WebQuotationsTab from './purchasing/WebQuotationsTab';
import PurchaseRequestModal from './purchasing/PurchaseRequestModal';
import PurchaseDetailsModal from './purchasing/PurchaseDetailsModal';
import PriceHistoryModal from './purchasing/PriceHistoryModal';
import SectorCountTab from './purchasing/SectorCountTab';
import BuyerWorkspaceTab from './purchasing/BuyerWorkspaceTab';
import {
  getPurchasingAccessLevel,
  isOwnPurchaseRequest,
  getNextUniquePurchaseCode,
  computePurchaseItemChanges,
  getPurchaseSectorCounts,
  createPurchaseSectorCount,
  updatePurchaseSectorCount,
  generateSectorCountCode,
  filterScopedCountsForUser,
  getLatestUserProductCountsMap,
  mergeSectorCountsWithPurchaseCounts
} from '../services/firebase/purchasingService';

export default function PurchasingPanel({ currentUser }) {
  const { activeUnitId, filterByActiveUnit, matchItemUnit } = useUnit();
  const [activeTab, setActiveTab] = usePersistedTab('purchasing', 'requests'); // 'reposition' | 'requests' | 'count' | 'approvals' | 'quotes' | 'suppliers'
  const [purchases, setPurchases] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [sectorCounts, setSectorCounts] = useState([]);
  const [tenantSettings, setTenantSettings] = useState({});
  const [showSalonModal, setShowSalonModal] = useState(false);
  const [selectedItemBreakdown, setSelectedItemBreakdown] = useState(null);
  const [user, setUser] = useState(currentUser || null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Filtros da Aba Reposição
  const [repositionSearch, setRepositionSearch] = useState('');
  const [repositionCategory, setRepositionCategory] = useState('all');
  const [repositionSeverity, setRepositionSeverity] = useState('all'); // 'all' | 'zero' | 'below_min'
  const [repositionAbcFilter, setRepositionAbcFilter] = useState('all'); // 'all' | 'A' | 'B' | 'C'

  // Histórico de Preços
  const [showPriceHistoryModal, setShowPriceHistoryModal] = useState(false);
  const [selectedItemForPriceHistory, setSelectedItemForPriceHistory] = useState(null);

  // Modos de Visualização das Solicitações (Compacta como Padrão)
  const [requestsViewMode, setRequestsViewMode] = useState(() => {
    return localStorage.getItem('nexa_purchases_view_mode') || 'compact';
  });

  const handleSetViewMode = (mode) => {
    setRequestsViewMode(mode);
    localStorage.setItem('nexa_purchases_view_mode', mode);
  };

  // Filtros da Esteira de Pedidos
  const [requestsSearch, setRequestsSearch] = useState('');
  const [requestsStatusFilter, setRequestsStatusFilter] = useState('all');

  // Modais de Solicitação (Multi-Item e Detalhes)
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRequestDetails, setSelectedRequestDetails] = useState(null);

  // Modal de Compra Direta (após aprovações) & Cotação Web a partir de solicitação
  const [buyingRequest, setBuyingRequest] = useState(null);
  const [buyItemsSelection, setBuyItemsSelection] = useState([]);
  const [draftQuotationRequests, setDraftQuotationRequests] = useState([]);
  const [buyForm, setBuyForm] = useState({
    supplierName: '',
    supplierId: '',
    totalAmount: '',
    paymentMethod: 'Boleto',
    deliveryDays: '3',
    purchaseOrderNumber: '',
    notes: ''
  });

  const stockConnected = Boolean(tenantSettings?.purchasingStockConnected);
  const requireDirectorApproval = Boolean(tenantSettings?.purchasingRequireDirectorApproval);

  // Fornecedores e Ordenação
  const [supplierSearch, setSupplierSearch] = useState('');
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supplierSortField, setSupplierSortField] = useState('name');
  const [supplierSortDirection, setSupplierSortDirection] = useState('asc'); // 'asc' | 'desc'
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    tradeName: '',
    cnpj: '',
    phone: '',
    email: '',
    contactPerson: '',
    address: '',
    leadTime: 3,
    status: 'Homologado',
    notes: ''
  });

  useEffect(() => {
    if (currentUser) {
      setUser(currentUser);
    } else {
      const sessionUserId = sessionStorage.getItem('sistema_indicadores_session');
      if (dbService.getUsers) {
        dbService.getUsers().then(users => {
          const found = users?.find(u => u.uid === sessionUserId);
          if (found) setUser(found);
          else setUser({ name: 'Administrador TechCosta', role: 'admin', email: 'contato@techcosta.net' });
        });
      }
    }

    fetchData();
  }, [currentUser]);

  const fetchData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const settings = dbService.getTenantSettings ? await dbService.getTenantSettings() : {};
      const isStockEnabled = Boolean(settings?.purchasingStockConnected);

      const [purList, itemsList, suppList, reqList, countsList] = await Promise.all([
        dbService.getPurchases ? dbService.getPurchases() : [],
        (isStockEnabled || activeTab === 'count') && dbService.getInventoryItems ? dbService.getInventoryItems() : [],
        dbService.getSuppliers ? dbService.getSuppliers() : [],
        isStockEnabled && dbService.getMaterialRequisitions ? dbService.getMaterialRequisitions() : [],
        getPurchaseSectorCounts()
      ]);

      setTenantSettings(settings || {});
      setPurchases(purList || []);
      setInventoryItems(itemsList || []);
      setSuppliers(suppList || []);
      setRequisitions(reqList || []);
      setSectorCounts(countsList || []);
    } catch (err) {
      console.error('Erro ao carregar dados do portal de compras:', err);
      showAlert('Erro ao carregar dados de compras.', 'danger');
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const showAlert = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  // Helper para normalizar insumos da solicitação (Multi-Item vs Legado)
  const getRequestItems = (req) => {
    if (req.items && Array.isArray(req.items) && req.items.length > 0) {
      return req.items;
    }
    if (req.productName) {
      return [{
        id: 'legacy_1',
        type: req.type || 'Reposição',
        productId: req.productId || '',
        productName: req.productName,
        quantity: req.quantity || 1,
        unit: req.unit || 'Unidade',
        specification: req.justification || ''
      }];
    }
    return [];
  };

  // Permissões e Níveis de Acesso no NexaPROCURE (RBAC)
  const { isPurchasingAdmin, isPurchasingApprover, isRequesterOnly } = useMemo(
    () => getPurchasingAccessLevel(user),
    [user]
  );

  // Permissão para editar solicitação (solicitante no status inicial ou admin)
  const canUserEditRequest = (req) => {
    if (!user || !req) return false;
    if (isPurchasingAdmin) return true;
    const userEmail = (user.email || '').toLowerCase().trim();
    const userName = (user.name || '').toLowerCase().trim();
    const isOwner = (req.requesterEmail && req.requesterEmail.toLowerCase() === userEmail) ||
                    (req.requesterName && req.requesterName.toLowerCase() === userName);
    const isInitialStatus = req.status === 'Aguardando Gestor' || (req.status && req.status.toLowerCase().includes('recusad'));
    return isOwner && isInitialStatus;
  };

  const canUserDeleteRequest = (req) => {
    return canUserEditRequest(req);
  };

  // Redirecionamento automático de aba baseado no perfil e modo de conexão com Estoque
  useEffect(() => {
    if (isRequesterOnly && !['requests', 'count'].includes(activeTab)) {
      setActiveTab('requests');
    } else if (!isPurchasingAdmin && isPurchasingApprover && ['reposition', 'buyer', 'quotes', 'suppliers'].includes(activeTab)) {
      setActiveTab('requests');
    } else if (!stockConnected && activeTab === 'reposition') {
      setActiveTab('requests');
    }
  }, [isRequesterOnly, isPurchasingApprover, isPurchasingAdmin, stockConnected, activeTab]);

  // Carrega catálogo de produtos sob demanda ao abrir a aba Contagem mesmo com Estoque desconectado
  useEffect(() => {
    if (activeTab === 'count' && inventoryItems.length === 0 && dbService.getInventoryItems) {
      dbService.getInventoryItems().then(list => setInventoryItems(list || [])).catch(() => {});
    }
  }, [activeTab, inventoryItems.length]);

  // Filtragem de Dados pela Unidade Ativa
  const currentPurchases = useMemo(() => filterByActiveUnit(purchases), [purchases, activeUnitId]);
  const currentInventoryItems = useMemo(() => filterByActiveUnit(inventoryItems), [inventoryItems, activeUnitId]);
  const currentRequisitions = useMemo(() => filterByActiveUnit(requisitions), [requisitions, activeUnitId]);
  const currentSectorCounts = useMemo(() => filterByActiveUnit(sectorCounts), [sectorCounts, activeUnitId]);

  const unifiedSectorCounts = useMemo(
    () => mergeSectorCountsWithPurchaseCounts(currentSectorCounts, currentPurchases),
    [currentSectorCounts, currentPurchases]
  );

  const scopedCounts = useMemo(
    () => filterScopedCountsForUser(unifiedSectorCounts, user),
    [unifiedSectorCounts, user]
  );

  const latestUserCounts = useMemo(
    () => getLatestUserProductCountsMap(unifiedSectorCounts, user),
    [unifiedSectorCounts, user]
  );

  // Na aba Pedidos, TODO usuário (inclusive Admin/Gestor) visualiza exclusivamente seus próprios pedidos
  const ownPurchases = useMemo(
    () => (currentPurchases || []).filter(p => isOwnPurchaseRequest(p, user)),
    [currentPurchases, user]
  );

  // Pedidos Exibidos na aba Pedidos com Filtros de Busca e Status (apenas do próprio usuário)
  const displayedPurchases = useMemo(() => {
    let list = [...ownPurchases];

    // Filtro de Status
    if (requestsStatusFilter !== 'all') {
      if (requestsStatusFilter === 'Recusado') {
        list = list.filter(p => p.status && p.status.toLowerCase().includes('recusad'));
      } else {
        list = list.filter(p => p.status === requestsStatusFilter);
      }
    }

    // Busca textual (código, produto, itens, solicitante, justificativa)
    if (requestsSearch.trim()) {
      const term = requestsSearch.toLowerCase().trim();
      list = list.filter(p => {
        const matchCode = p.code?.toLowerCase().includes(term);
        const matchProd = p.productName?.toLowerCase().includes(term);
        const matchReq = p.requesterName?.toLowerCase().includes(term);
        const matchJust = p.justification?.toLowerCase().includes(term);
        const matchSector = p.sector?.toLowerCase().includes(term);
        const matchItems = p.items && Array.isArray(p.items) && p.items.some(i => i.productName?.toLowerCase().includes(term));
        return matchCode || matchProd || matchReq || matchJust || matchSector || matchItems;
      });
    }

    // Ordenar pelas mais recentes
    return list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [ownPurchases, requestsStatusFilter, requestsSearch]);

  // Itens com Cálculo dos 4 Saldos (Físico, Reservado, Disponível, Trânsito) + Curva ABC
  const enrichedInventoryItems = useMemo(() => {
    const rawEnriched = currentInventoryItems.map(item => {
      const physicalStock = parseFloat(item.currentStock) || 0;
      const minStock = parseFloat(item.minStock) || 0;
      const idealStock = parseFloat(item.idealStock) || (minStock * 2 > 0 ? minStock * 2 : 20);

      // Requisições Ativas (Pendente ou Parcial) que comprometem este item
      const activeReqsForItem = currentRequisitions.filter(r => 
        (r.status === 'Pendente' || r.status === 'Parcial') &&
        r.items && r.items.some(i => i.itemId === item.id || (i.itemName && i.itemName.toLowerCase() === (item.name || '').toLowerCase()))
      );

      let committedStock = 0;
      const salonBreakdown = [];

      activeReqsForItem.forEach(r => {
        const matchItem = r.items.find(i => i.itemId === item.id || (i.itemName && i.itemName.toLowerCase() === (item.name || '').toLowerCase()));
        if (matchItem) {
          const reqQty = parseFloat(matchItem.requestedQuantity) || 0;
          const delQty = parseFloat(matchItem.deliveredQuantity) || 0;
          const pendingQty = Math.max(0, reqQty - delQty);
          committedStock += pendingQty;
          if (pendingQty > 0) {
            salonBreakdown.push({
              code: r.requisitionCode,
              salon: r.salonLocation || 'Salão Geral',
              requestedBy: r.requestedBy || 'Técnica',
              patient: r.patientName || 'Uso Geral',
              qty: pendingQty,
              unit: matchItem.unit || item.unit || 'un',
              status: r.status,
              createdAt: r.createdAt
            });
          }
        }
      });

      // Saldo Disponível Real (Físico - Reservado)
      const availableStock = Math.max(0, physicalStock - committedStock);

      // Compras em Trânsito (Pedidos de Compra Abertos com suporte Multi-Item)
      const inTransitPurchases = currentPurchases.filter(p => 
        p.status !== 'Finalizado' && p.status !== 'Rejeitado' && !p.status?.toLowerCase().includes('recusad')
      );

      let inTransitStock = 0;
      inTransitPurchases.forEach(p => {
        const pItems = getRequestItems(p);
        pItems.forEach(pi => {
          if (pi.productId === item.id || (pi.productName && pi.productName.toLowerCase() === (item.name || '').toLowerCase())) {
            inTransitStock += (parseFloat(pi.quantity) || 0);
          }
        });
      });

      const projectedStock = availableStock + inTransitStock;

      // Sugestão de Compra Inteligente
      const suggestedQty = Math.max(0, Math.round(idealStock - projectedStock));

      // É Crítico se o Disponível for menor/igual ao Mínimo ou Zerado
      const isCritical = (availableStock <= minStock) || (availableStock === 0);

      // Valor financeiro para classificação da Curva ABC
      const unitPrice = parseFloat(item.lastPrice || item.averageCost || item.salePrice || 10);
      const financialValue = unitPrice * Math.max(1, idealStock);

      return {
        ...item,
        physicalStock,
        committedStock,
        availableStock,
        inTransitStock,
        projectedStock,
        minStock,
        idealStock,
        suggestedQty,
        isCritical,
        salonBreakdown,
        activeReqCount: activeReqsForItem.length,
        unitPrice,
        financialValue
      };
    });

    // Classificação Curva ABC (80% Classe A / 15% Classe B / 5% Classe C)
    const sortedByValue = [...rawEnriched].sort((a, b) => b.financialValue - a.financialValue);
    const totalInventoryValue = sortedByValue.reduce((acc, it) => acc + it.financialValue, 0) || 1;

    let accumulatedValue = 0;
    const abcMap = {};

    sortedByValue.forEach(item => {
      accumulatedValue += item.financialValue;
      const pct = (accumulatedValue / totalInventoryValue) * 100;
      let abcClass = 'C';
      if (pct <= 80) {
        abcClass = 'A';
      } else if (pct <= 95) {
        abcClass = 'B';
      } else {
        abcClass = 'C';
      }
      abcMap[item.id] = { abcClass, accumulatedPercent: pct };
    });

    return rawEnriched.map(item => ({
      ...item,
      abcClass: abcMap[item.id]?.abcClass || 'C',
      accumulatedPercent: abcMap[item.id]?.accumulatedPercent || 100
    }));
  }, [currentInventoryItems, currentRequisitions, currentPurchases]);

  // Itens Críticos do Estoque (Baseados no Saldo Disponível)
  const criticalItems = useMemo(() => {
    return enrichedInventoryItems.filter(item => item.isCritical);
  }, [enrichedInventoryItems]);

  // Itens Críticos Filtrados
  const filteredCriticalItems = useMemo(() => {
    return criticalItems.filter(item => {
      // Busca
      if (repositionSearch) {
        const term = repositionSearch.toLowerCase();
        const matchName = item.name?.toLowerCase().includes(term);
        const matchCode = item.code?.toLowerCase().includes(term);
        const matchCat = item.category?.toLowerCase().includes(term);
        if (!matchName && !matchCode && !matchCat) return false;
      }

      // Categoria
      if (repositionCategory !== 'all' && item.category !== repositionCategory) {
        return false;
      }

      // Gravidade (baseada em Disponível)
      const avail = item.availableStock;
      const min = item.minStock;
      if (repositionSeverity === 'zero' && avail > 0) return false;
      if (repositionSeverity === 'below_min' && (avail === 0 || avail > min)) return false;

      // Curva ABC
      if (repositionAbcFilter !== 'all' && item.abcClass !== repositionAbcFilter) {
        return false;
      }

      return true;
    });
  }, [criticalItems, repositionSearch, repositionCategory, repositionSeverity, repositionAbcFilter]);

  // Categorias únicas dos itens do estoque
  const inventoryCategories = useMemo(() => {
    const set = new Set();
    currentInventoryItems.forEach(i => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set);
  }, [currentInventoryItems]);

  // Contagens de Aprovações Pendentes
  const pendingApprovalsCount = useMemo(() => {
    return currentPurchases.filter(p => p.status === 'Aguardando Gestor' || p.status === 'Aguardando Diretor').length;
  }, [currentPurchases]);

  // Contagem de Cotações Pendentes
  const pendingQuotesCount = useMemo(() => {
    return currentPurchases.filter(p => p.status === 'Aguardando Cotação').length;
  }, [currentPurchases]);

  // Ordenação de Fornecedores Clicável
  const handleSortSuppliers = (field) => {
    if (supplierSortField === field) {
      setSupplierSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSupplierSortField(field);
      setSupplierSortDirection('asc');
    }
  };

  const sortedSuppliers = useMemo(() => {
    const list = suppliers.filter(s => 
      !supplierSearch || 
      (s.name && s.name.toLowerCase().includes(supplierSearch.toLowerCase())) ||
      (s.tradeName && s.tradeName.toLowerCase().includes(supplierSearch.toLowerCase())) ||
      (s.cnpj && s.cnpj.includes(supplierSearch)) ||
      (s.contactPerson && s.contactPerson.toLowerCase().includes(supplierSearch.toLowerCase()))
    );

    return list.sort((a, b) => {
      let aVal = a[supplierSortField] ?? '';
      let bVal = b[supplierSortField] ?? '';

      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();

      if (aVal < bVal) return supplierSortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return supplierSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [suppliers, supplierSearch, supplierSortField, supplierSortDirection]);

  // Atualizar Setor de Compra do Produto no catálogo (categorização progressiva)
  const handleUpdateProductSector = async (productId, purchasingSector) => {
    if (!productId || !dbService.updateInventoryItem) return;
    try {
      await dbService.updateInventoryItem(productId, { purchasingSector });
      setInventoryItems(prev => prev.map(it => it.id === productId ? { ...it, purchasingSector } : it));
      showAlert('Setor do produto atualizado!', 'success');
    } catch (err) {
      console.error('Erro ao atualizar setor do produto:', err);
      showAlert('Erro ao atualizar setor do produto.', 'danger');
    }
  };

  // Gerar Pedido pré-preenchido a partir de uma Contagem registrada
  const handleGenerateOrderFromCount = (countRecord) => {
    if (!countRecord) return;
    const orderItems = (countRecord.items || [])
      .filter(it => Number(it.requestedQty) > 0)
      .map((it, idx) => ({
        id: `cnt_${idx}_${Date.now()}`,
        type: it.productId ? 'Reposição' : 'Novo',
        productId: it.productId || '',
        productName: it.productName,
        quantity: Number(it.requestedQty) || 1,
        unit: it.unit || 'Unidade',
        specification: it.notes || '',
        lastCountedQty: Number.isFinite(Number(it.countedQty)) ? Number(it.countedQty) : null,
        lastCountedAt: countRecord.countedAt || countRecord.createdAt || new Date().toISOString(),
        lastCountCode: countRecord.code || ''
      }));

    if (orderItems.length === 0) {
      showAlert('Nenhum item com quantidade a pedir nesta contagem.', 'warning');
      return;
    }

    const resolvedSector = (countRecord.sectorFilter && !['all', 'unassigned'].includes(countRecord.sectorFilter))
      ? countRecord.sectorFilter
      : 'farmacia';

    setEditingRequest({
      items: orderItems,
      sector: resolvedSector,
      justification: countRecord.notes
        ? `Baseado na Contagem #${countRecord.code || ''}: ${countRecord.notes}`
        : `Gerado a partir da Contagem #${countRecord.code || ''}.`,
      priority: 'Normal',
      originCountId: countRecord.id || '',
      originCountCode: countRecord.code || ''
    });
    setShowRequestModal(true);
  };

  // Salvar Contagem Completa de Setor
  const handleSaveSectorCount = async ({ sectorFilter, notes, items, generateOrderAfter }) => {
    if (!items || items.length === 0) {
      showAlert('Preencha ao menos um produto contado antes de salvar.', 'warning');
      return false;
    }
    setActionLoading(true);
    try {
      const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
      const code = generateSectorCountCode(sectorCounts);
      const countedAt = new Date().toISOString();

      const payload = {
        code,
        unitId: targetUnitId,
        unit: targetUnit,
        sectorFilter: sectorFilter || 'all',
        notes: notes || '',
        items,
        totalCounted: items.length,
        totalRequestedItems: items.filter(it => Number(it.requestedQty) > 0).length,
        userUid: user?.uid || currentUser?.uid || '',
        userName: user?.name || currentUser?.name || 'Profissional',
        userEmail: user?.email || currentUser?.email || '',
        countedAt,
        status: 'Registrada'
      };

      const savedCount = await createPurchaseSectorCount(payload);
      setSectorCounts(prev => [savedCount, ...prev]);
      showAlert(`Contagem #${code} registrada com ${items.length} item(ns)!`, 'success');

      if (generateOrderAfter) {
        handleGenerateOrderFromCount(savedCount);
      }
      return true;
    } catch (err) {
      console.error('Erro ao salvar contagem:', err);
      showAlert('Erro ao registrar contagem.', 'danger');
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  // Abertura do Modal de Novo Pedido (com suporte a pré-preenchimento)
  const handleOpenNewRequest = (prepopulatedItem = null) => {
    if (prepopulatedItem) {
      setEditingRequest({
        items: [prepopulatedItem],
        sector: prepopulatedItem.sector || 'farmacia',
        justification: prepopulatedItem.justification || '',
        priority: 'Normal'
      });
    } else {
      setEditingRequest(null);
    }
    setShowRequestModal(true);
  };

  // Abertura do Modal de Edição de Solicitação Existente
  const handleOpenEditRequest = (req) => {
    setEditingRequest(req);
    setShowRequestModal(true);
  };

  // Abrir Detalhes da Solicitação
  const handleOpenDetails = (req) => {
    setSelectedRequestDetails(req);
    setShowDetailsModal(true);
  };

  // Abrir Modal de Solicitação Rápida para Item Crítico Específico
  const handleQuickRequestItem = (item) => {
    const avail = item.availableStock;
    const phys = item.physicalStock;
    const res = item.committedStock;
    const min = item.minStock;
    const trans = item.inTransitStock;
    const suggestedQty = item.suggestedQty > 0 ? item.suggestedQty : Math.max(1, Math.round(item.idealStock - avail));

    handleOpenNewRequest({
      id: 'item_quick_' + Date.now(),
      type: 'Reposição',
      productId: item.id,
      productName: item.name,
      quantity: suggestedQty,
      unit: item.unit || 'Unidade',
      specification: '',
      sector: item.category === 'Medicamento' ? 'farmacia' : 'enfermagem',
      justification: `Reposição Inteligente: Saldo Disponível (${avail} ${item.unit || 'un'}) crítico perante o mínimo (${min} ${item.unit || 'un'}). [Físico: ${phys}, Reservado: ${res}, Trânsito: ${trans}].`
    });
  };

  // Gerar Solicitação Consolidada em Lote para TODOS os Itens Críticos
  const handleBatchRequestAllCritical = async () => {
    if (criticalItems.length === 0) {
      showAlert('Nenhum item crítico para reposição no momento.', 'warning');
      return;
    }

    if (!window.confirm(`Deseja gerar um pedido de compra consolidado contendo todos os ${criticalItems.length} itens críticos calculados sobre o saldo disponível?`)) {
      return;
    }

    setActionLoading(true);
    try {
      const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';

      const batchItems = criticalItems.map((item, idx) => {
        const avail = item.availableStock;
        const phys = item.physicalStock;
        const res = item.committedStock;
        const min = item.minStock;
        const trans = item.inTransitStock;
        const suggestedQty = item.suggestedQty > 0 ? item.suggestedQty : Math.max(1, Math.round(item.idealStock - avail));

        return {
          id: 'batch_item_' + idx,
          type: 'Reposição',
          productId: item.id,
          productName: item.name,
          quantity: suggestedQty,
          unit: item.unit || 'Unidade',
          specification: `Saldo Disponível: ${avail} / Mín: ${min} [Físico: ${phys}, Reservado: ${res}, Trânsito: ${trans}]`
        };
      });

      const newCode = await getNextUniquePurchaseCode(purchases);
      const totalQty = batchItems.reduce((acc, it) => acc + it.quantity, 0);

      const newRequest = {
        code: newCode,
        type: 'Reposição',
        sector: 'farmacia',
        priority: 'Urgente',
        productId: 'lote-critico',
        productName: `Lote Crítico de Reposição (${batchItems.length} insumos)`,
        quantity: totalQty,
        unit: 'itens',
        justification: `Reposição em Lote Inteligente: ${batchItems.length} insumos com saldo disponível abaixo do estoque mínimo.`,
        items: batchItems,
        itemsCount: batchItems.length,
        requesterName: currentUser?.name || 'Comprador NexaPROCURE',
        requesterEmail: currentUser?.email || 'compras@dialize.com.br',
        status: 'Aguardando Gestor',
        unitId: targetUnitId,
        unit: targetUnit,
        history: [
          { 
            status: 'Aguardando Gestor', 
            date: new Date().toISOString(), 
            message: `Pedido #${newCode} gerado via Reposição Crítica em Lote com ${batchItems.length} insumos.` 
          }
        ]
      };

      await dbService.createPurchase(newRequest);
      showAlert(`Sucesso! Pedido #${newCode} gerado com ${batchItems.length} insumos críticos.`, 'success');
      fetchData(false);
      setActiveTab('requests');
    } catch (err) {
      console.error(err);
      showAlert('Erro ao gerar pedido em lote.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // Salvar Pedido Multi-Item (Criação ou Atualização)
  const handleSaveRequest = async (formData) => {
    setActionLoading(true);
    try {
      const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';

      const items = formData.items || [];
      const totalQty = items.reduce((acc, it) => acc + (parseFloat(it.quantity) || 0), 0);
      const primaryProductName = items.length === 1 
        ? items[0].productName 
        : `${items[0].productName} (+${items.length - 1} itens)`;

      if (editingRequest && editingRequest.id) {
        // Modo Edição / Alteração com rastreabilidade completa
        const actorName = user?.name || currentUser?.name || 'Comprador';
        const actorEmail = user?.email || currentUser?.email || '';
        const actorUid = user?.uid || currentUser?.uid || '';
        const prevItems = getRequestItems(editingRequest);
        const itemChanges = computePurchaseItemChanges(prevItems, items);
        if ((editingRequest.sector || '') !== (formData.sector || '')) {
          itemChanges.push(`Setor: ${editingRequest.sector || '-'} → ${formData.sector || '-'}`);
        }
        if ((editingRequest.priority || 'Normal') !== (formData.priority || 'Normal')) {
          itemChanges.push(`Prioridade: ${editingRequest.priority || 'Normal'} → ${formData.priority || 'Normal'}`);
        }
        const reason = (formData.adjustmentReason || '').trim();
        const nowIso = new Date().toISOString();

        const historyMsg = reason
          ? `Pedido alterado por ${actorName}. Motivo: "${reason}".${itemChanges.length > 0 ? ` (${itemChanges.join('; ')})` : ''}`
          : `Pedido atualizado por ${actorName}. (${items.length} itens${itemChanges.length > 0 ? `: ${itemChanges.join('; ')}` : ''})`;

        const updatedHistory = [
          ...(editingRequest.history || []),
          {
            status: editingRequest.status,
            date: nowIso,
            message: historyMsg
          }
        ];

        const nextAdjustmentLogs = (reason || (isPurchasingAdmin && itemChanges.length > 0))
          ? [
              ...(editingRequest.adjustmentLogs || []),
              {
                date: nowIso,
                actorUid,
                actorName,
                actorEmail,
                reason: reason || 'Ajuste administrativo de itens',
                changes: itemChanges.length > 0 ? itemChanges : ['Dados gerais atualizados'],
                previousItems: prevItems,
                newItems: items
              }
            ]
          : (editingRequest.adjustmentLogs || []);

        await dbService.updatePurchase(editingRequest.id, {
          sector: formData.sector,
          priority: formData.priority,
          justification: formData.justification,
          items: items,
          itemsCount: items.length,
          productName: primaryProductName,
          quantity: totalQty,
          unit: items[0]?.unit || 'un',
          history: updatedHistory,
          adjustmentLogs: nextAdjustmentLogs
        });

        showAlert(`Pedido #${editingRequest.code || ''} atualizado com sucesso!`, 'success');
      } else {
        // Modo Criação
        const newCode = await getNextUniquePurchaseCode(purchases);
        const newPurchase = {
          code: newCode,
          type: stockConnected ? (items.some(i => i.type === 'Novo') ? 'Misto' : 'Reposição') : 'Pedido',
          sector: formData.sector,
          priority: formData.priority,
          justification: formData.justification,
          items: items,
          itemsCount: items.length,
          productId: items[0]?.productId || 'multiplo',
          productName: primaryProductName,
          quantity: totalQty,
          unit: items[0]?.unit || 'un',
          originCountId: formData.originCountId || editingRequest?.originCountId || '',
          originCountCode: formData.originCountCode || editingRequest?.originCountCode || '',
          requesterUid: user?.uid || currentUser?.uid || '',
          requesterName: user?.name || currentUser?.name || 'Profissional',
          requesterEmail: user?.email || currentUser?.email || '',
          status: 'Aguardando Gestor',
          unitId: targetUnitId,
          unit: targetUnit,
          history: [
            { 
              status: 'Aguardando Gestor', 
              date: new Date().toISOString(), 
              message: `Pedido #${newCode} criado por ${user?.name || 'Profissional'} com ${items.length} insumos.` 
            }
          ]
        };

        const createdPurchase = await dbService.createPurchase(newPurchase);
        const linkedCountId = newPurchase.originCountId;
        if (linkedCountId) {
          try {
            await updatePurchaseSectorCount(linkedCountId, {
              linkedPurchaseId: createdPurchase?.id || '',
              linkedPurchaseCode: newCode
            });
          } catch (linkErr) {
            console.warn('Não foi possível vincular pedido à contagem de origem:', linkErr);
          }
          setActiveTab('requests');
        } else {
          const itemsWithInlineCount = items.filter(
            i => i.lastCountedQty !== null && i.lastCountedQty !== undefined && String(i.lastCountedQty).trim() !== ''
          );
          if (itemsWithInlineCount.length > 0) {
            try {
              const autoCountCode = generateSectorCountCode(sectorCounts);
              await createPurchaseSectorCount({
                code: autoCountCode,
                userUid: user?.uid || currentUser?.uid || '',
                userEmail: user?.email || currentUser?.email || '',
                userName: user?.name || currentUser?.name || 'Solicitante',
                unitId: targetUnitId,
                unit: targetUnit,
                sectorFilter: formData.sector || 'Geral',
                notes: formData.justification || `Contagem registrada junto ao Pedido #${newCode}`,
                totalCounted: itemsWithInlineCount.length,
                totalRequestedItems: itemsWithInlineCount.length,
                linkedPurchaseId: createdPurchase?.id || '',
                linkedPurchaseCode: newCode,
                countedAt: new Date().toISOString(),
                items: itemsWithInlineCount.map(i => ({
                  productId: i.productId || '',
                  productName: i.productName || 'Insumo',
                  unit: i.unit || 'un',
                  category: i.category || '',
                  sectorId: formData.sector || '',
                  sectorName: formData.sector || 'Geral',
                  countedQty: Number(i.lastCountedQty) || 0,
                  requestedQty: Number(i.quantity) || 0,
                  notes: i.specification || ''
                }))
              });
            } catch (autoErr) {
              console.warn('Não foi possível gravar contagem automática do pedido:', autoErr);
            }
          }
        }
        showAlert(`Pedido #${newCode} criado com sucesso (${items.length} insumos)!`, 'success');
      }

      setShowRequestModal(false);
      setEditingRequest(null);
      fetchData(false);
    } catch (err) {
      console.error('Erro ao salvar pedido:', err);
      showAlert('Erro ao salvar pedido.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // Excluir Pedido de Compra
  const handleDeleteRequest = async (req) => {
    const reqName = req.code ? `#${req.code}` : `"${req.productName}"`;
    if (!window.confirm(`Deseja realmente excluir o pedido ${reqName}?`)) return;

    setActionLoading(true);
    try {
      if (dbService.deletePurchase) {
        await dbService.deletePurchase(req.id);
      } else {
        await dbService.updatePurchase(req.id, { status: 'Cancelada', deleted: true });
      }
      showAlert(`Pedido ${reqName} excluído com sucesso!`, 'success');
      if (selectedRequestDetails?.id === req.id) {
        setShowDetailsModal(false);
        setSelectedRequestDetails(null);
      }
      fetchData(false);
    } catch (err) {
      console.error('Erro ao excluir pedido:', err);
      showAlert('Erro ao excluir pedido.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // Aprovação Gestor (direto para Cotação/Compra quando Diretor estiver desativado em .CONFIG)
  const handleApproveManager = async (req, approve = true) => {
    const actorName = user?.name || currentUser?.name || 'Gestor';
    const nextStatus = approve
      ? (requireDirectorApproval ? 'Aguardando Diretor' : 'Aguardando Cotação')
      : 'Recusado pelo Gestor';
    const message = approve
      ? (requireDirectorApproval
          ? `Aprovado pelo Gestor (${actorName}). Enviado ao Diretor.`
          : `Aprovado pelo Gestor (${actorName}). Liberado para compras.`)
      : `Recusado pelo Gestor (${actorName}).`;

    const updatedHistory = [
      ...(req.history || []),
      {
        status: nextStatus,
        date: new Date().toISOString(),
        message
      }
    ];

    try {
      await dbService.updatePurchase(req.id, {
        status: nextStatus,
        history: updatedHistory
      });
      showAlert(
        approve
          ? (requireDirectorApproval ? 'Aprovado! Enviado ao Diretor.' : 'Pedido aprovado pelo Gestor e liberado para compras!')
          : 'Pedido recusado.',
        'success'
      );
      fetchData(false);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao processar aprovação.', 'danger');
    }
  };

  // Aprovação Diretor
  const handleApproveDirector = async (req, approve = true) => {
    const actorName = user?.name || currentUser?.name || 'Diretor';
    const updatedHistory = [
      ...(req.history || []),
      { 
        status: approve ? 'Aguardando Cotação' : 'Recusado pelo Diretor', 
        date: new Date().toISOString(), 
        message: approve ? `Autorizado pela Diretoria (${actorName}). Liberado para compras.` : `Recusado pela Diretoria (${actorName}).` 
      }
    ];

    try {
      await dbService.updatePurchase(req.id, {
        status: approve ? 'Aguardando Cotação' : 'Recusado pelo Diretor',
        history: updatedHistory
      });
      showAlert(approve ? 'Verba autorizada! Liberado para o comprador.' : 'Compra recusada pela diretoria.', 'success');
      fetchData(false);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao processar aprovação da diretoria.', 'danger');
    }
  };

  // Abrir Modal de Compra Direta para solicitação aprovada (suporta compra item a item e parcial)
  const handleOpenBuyModal = (req) => {
    if (!req) return;
    const reqItems = getRequestItems(req);
    setBuyingRequest(req);
    setBuyItemsSelection(
      reqItems.map((it, idx) => ({
        ...it,
        _rowKey: it.id || `buy_it_${idx}`,
        selected: true,
        unitPrice: it.unitPrice ? String(it.unitPrice) : ''
      }))
    );
    setBuyForm({
      supplierName: req.selectedSupplierName || '',
      supplierId: req.selectedSupplierId || '',
      totalAmount: req.totalAmount ? String(req.totalAmount) : '',
      paymentMethod: req.paymentMethod || 'Boleto',
      deliveryDays: String(req.deliveryDays || 3),
      purchaseOrderNumber: req.purchaseOrderNumber || '',
      notes: req.purchaseNotes || ''
    });
  };

  const handleToggleBuyItem = (rowKey) => {
    setBuyItemsSelection(prev => {
      const next = prev.map(it => it._rowKey === rowKey ? { ...it, selected: !it.selected } : it);
      const itemSum = next.reduce((acc, it) => {
        if (!it.selected) return acc;
        const p = parseFloat(String(it.unitPrice || '0').replace(',', '.')) || 0;
        const q = parseFloat(it.quantity) || 1;
        return acc + (p * q);
      }, 0);
      if (itemSum > 0) {
        setBuyForm(f => ({ ...f, totalAmount: itemSum.toFixed(2) }));
      }
      return next;
    });
  };

  const handleBuyItemUnitPriceChange = (rowKey, rawPrice) => {
    setBuyItemsSelection(prev => {
      const next = prev.map(it => it._rowKey === rowKey ? { ...it, unitPrice: rawPrice } : it);
      const itemSum = next.reduce((acc, it) => {
        if (!it.selected) return acc;
        const p = parseFloat(String(it.unitPrice || '0').replace(',', '.')) || 0;
        const q = parseFloat(it.quantity) || 1;
        return acc + (p * q);
      }, 0);
      if (itemSum > 0) {
        setBuyForm(f => ({ ...f, totalAmount: itemSum.toFixed(2) }));
      }
      return next;
    });
  };

  const handleSendToWebQuotation = (reqOrList) => {
    if (!reqOrList) return;
    const list = Array.isArray(reqOrList) ? reqOrList.filter(Boolean) : [reqOrList];
    if (list.length === 0) return;
    setBuyingRequest(null);
    setDraftQuotationRequests(list);
    setActiveTab('quotes');
  };

  const handleMarkPurchaseDelivered = async (req) => {
    if (!req?.id) return;
    const actorName = user?.name || currentUser?.name || 'Comprador';
    const nowIso = new Date().toISOString();
    setActionLoading(true);
    try {
      await dbService.updatePurchase(req.id, {
        status: 'Finalizado',
        deliveredAt: nowIso,
        deliveredConfirmedBy: actorName,
        history: [
          ...(req.history || []),
          {
            status: 'Finalizado',
            date: nowIso,
            message: `Entrega recebida e confirmada por ${actorName}.`
          }
        ]
      });
      showAlert(`Pedido #${req.code || ''} marcado como Entregue!`, 'success');
      fetchData(false);
    } catch (err) {
      console.error('Erro ao confirmar entrega:', err);
      showAlert('Erro ao confirmar recebimento.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // Efetivação da Compra (item a item, com compra parcial automática e envio para fila de Entregas)
  const handleConfirmDirectPurchase = async (e) => {
    e.preventDefault();
    if (!buyingRequest) return;
    const suppName = (buyForm.supplierName || '').trim();
    if (!suppName) {
      return showAlert('Informe o fornecedor da compra.', 'danger');
    }

    const selectedItems = buyItemsSelection.filter(it => it.selected);
    const remainingItems = buyItemsSelection.filter(it => !it.selected);
    if (selectedItems.length === 0) {
      return showAlert('Selecione ao menos 1 item do pedido para comprar.', 'warning');
    }

    const enrichedSelectedItems = selectedItems.map(({ _rowKey, selected: _sel, ...rest }) => {
      const unitP = parseFloat(String(rest.unitPrice || '0').replace(',', '.')) || 0;
      const qtyN = parseFloat(rest.quantity) || 1;
      return {
        ...rest,
        unitPrice: unitP,
        totalPrice: unitP > 0 ? Number((unitP * qtyN).toFixed(2)) : 0,
        ...(unitP > 0 ? { lastPricePaid: unitP } : {})
      };
    });

    const itemsComputedTotal = enrichedSelectedItems.reduce((acc, it) => acc + (it.totalPrice || 0), 0);
    const typedTotal = parseFloat(String(buyForm.totalAmount || '0').replace(',', '.')) || 0;
    const totalVal = itemsComputedTotal > 0 ? itemsComputedTotal : typedTotal;
    const leadDays = parseInt(buyForm.deliveryDays, 10) || 3;
    const buyerName = user?.name || currentUser?.name || 'Comprador';
    const nowIso = new Date().toISOString();
    const expectedDate = new Date();
    expectedDate.setDate(expectedDate.getDate() + leadDays);
    const expectedDeliveryDate = expectedDate.toISOString();
    const payableRefId = totalVal > 0 ? 'PAY-' + Math.random().toString(36).substr(2, 7).toUpperCase() : '';

    const boughtPrimaryName = enrichedSelectedItems.length === 1
      ? enrichedSelectedItems[0].productName
      : `${enrichedSelectedItems[0].productName} (+${enrichedSelectedItems.length - 1} itens)`;
    const boughtTotalQty = enrichedSelectedItems.reduce((acc, it) => acc + (parseFloat(it.quantity) || 0), 0);

    const updatedHistory = [
      ...(buyingRequest.history || []),
      {
        status: 'Aguardando Entrega',
        date: nowIso,
        message: `Compra efetuada com ${suppName} (${enrichedSelectedItems.length} ${enrichedSelectedItems.length === 1 ? 'item' : 'itens'})${totalVal > 0 ? ` por R$ ${totalVal.toFixed(2)}` : ''} por ${buyerName}. Prev. entrega: ${expectedDate.toLocaleDateString('pt-BR')}.${buyForm.purchaseOrderNumber ? ` OC/NF: ${buyForm.purchaseOrderNumber}.` : ''}${remainingItems.length > 0 ? ` (${remainingItems.length} item(ns) restante(s) desmembrado(s)).` : ''}`
      }
    ];

    setActionLoading(true);
    try {
      await dbService.updatePurchase(buyingRequest.id, {
        status: 'Aguardando Entrega',
        items: enrichedSelectedItems,
        itemsCount: enrichedSelectedItems.length,
        productName: boughtPrimaryName,
        quantity: boughtTotalQty,
        purchasedItems: enrichedSelectedItems,
        selectedSupplierId: buyForm.supplierId || '',
        selectedSupplierName: suppName,
        totalAmount: totalVal,
        paymentMethod: buyForm.paymentMethod,
        deliveryDays: leadDays,
        expectedDeliveryDate,
        purchaseOrderNumber: buyForm.purchaseOrderNumber.trim(),
        purchaseNotes: buyForm.notes.trim(),
        purchasedBy: buyerName,
        purchasedAt: nowIso,
        history: updatedHistory,
        ...(payableRefId ? { payableId: payableRefId, paymentStatus: 'Pendente' } : {})
      });

      // Se compra foi parcial, cria pedido residual aprovado para os itens restantes
      let residualCode = '';
      if (remainingItems.length > 0) {
        residualCode = await getNextUniquePurchaseCode(purchases);
        const cleanResidualItems = remainingItems.map(({ _rowKey, selected: _sel, unitPrice: _up, ...rest }) => rest);
        const resQty = cleanResidualItems.reduce((acc, it) => acc + (parseFloat(it.quantity) || 0), 0);
        const resPrimary = cleanResidualItems.length === 1
          ? cleanResidualItems[0].productName
          : `${cleanResidualItems[0].productName} (+${cleanResidualItems.length - 1} itens)`;

        await dbService.createPurchase({
          code: residualCode,
          type: buyingRequest.type || 'Pedido',
          sector: buyingRequest.sector || 'geral',
          priority: buyingRequest.priority || 'Normal',
          justification: buyingRequest.justification || `Saldo remanescente do pedido #${buyingRequest.code || ''}`,
          items: cleanResidualItems,
          itemsCount: cleanResidualItems.length,
          productId: cleanResidualItems[0]?.productId || 'multiplo',
          productName: resPrimary,
          quantity: resQty,
          requesterUid: buyingRequest.requesterUid || '',
          requesterName: buyingRequest.requesterName || 'Profissional',
          requesterEmail: buyingRequest.requesterEmail || '',
          splitFromCode: buyingRequest.code || '',
          status: 'Aguardando Cotação',
          unitId: buyingRequest.unitId || 'betim',
          unit: buyingRequest.unit || 'Betim',
          history: [
            {
              status: 'Aguardando Cotação',
              date: nowIso,
              message: `Desmembrado da compra parcial do pedido #${buyingRequest.code || ''} por ${buyerName} (${cleanResidualItems.length} itens pendentes para outro fornecedor).`
            }
          ]
        });
      }

      // Entrada automática no Estoque somente quando a integração com Farmácia/Estoque estiver ativa
      if (stockConnected && dbService.createStockTransaction) {
        for (const item of enrichedSelectedItems) {
          await dbService.createStockTransaction({
            itemId: item.productId || buyingRequest.productId,
            itemName: item.productName || buyingRequest.productName,
            quantity: item.quantity,
            type: 'Entrada',
            batch: 'NEXAPROCURE-' + Math.random().toString(36).substr(2, 5).toUpperCase(),
            expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
            operator: buyerName,
            notes: `Entrada automática via NexaPROCURE. Fornecedor: ${suppName}`
          });
        }
      }

      // Lançamento automático no Contas a Pagar quando houver valor informado
      if (totalVal > 0 && dbService.saveAccountsPayable) {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + leadDays + 25);
        await dbService.saveAccountsPayable({
          id: payableRefId,
          unit: buyingRequest.unit || 'Betim',
          unitId: buyingRequest.unitId || 'betim',
          costCenterId: '1.1',
          mesCompetencia: nowIso.substring(0, 7),
          fornecedor: suppName,
          descricao: `Compra #${buyingRequest.code || ''}: ${boughtPrimaryName}`,
          categoria: buyingRequest.sector || 'Compras',
          valorTotal: totalVal,
          dataVencimento: dueDate.toISOString().substring(0, 10),
          formaPagamento: buyForm.paymentMethod || 'Boleto',
          status: 'Pendente',
          origemModulo: 'NexaPROCURE'
        });
      }

      showAlert(
        residualCode
          ? `Compra #${buyingRequest.code || ''} registrada em Entregas! Saldo restante liberado no pedido #${residualCode}.`
          : `Compra #${buyingRequest.code || ''} registrada e enviada para acompanhamento em Entregas!`,
        'success'
      );
      setBuyingRequest(null);
      fetchData(false);
    } catch (err) {
      console.error('Erro ao registrar compra:', err);
      showAlert('Erro ao finalizar compra.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // Fornecedores - Ações
  const handleOpenSupplierAdd = () => {
    setEditingSupplier(null);
    setSupplierForm({
      name: '',
      tradeName: '',
      cnpj: '',
      phone: '',
      email: '',
      contactPerson: '',
      address: '',
      leadTime: 3,
      status: 'Homologado',
      notes: ''
    });
    setShowSupplierModal(true);
  };

  const handleOpenSupplierEdit = (sup) => {
    setEditingSupplier(sup);
    setSupplierForm({
      name: sup.name || '',
      tradeName: sup.tradeName || '',
      cnpj: sup.cnpj || '',
      phone: sup.phone || '',
      email: sup.email || '',
      contactPerson: sup.contactPerson || '',
      address: sup.address || '',
      leadTime: sup.leadTime || 3,
      status: sup.status || 'Homologado',
      notes: sup.notes || ''
    });
    setShowSupplierModal(true);
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (editingSupplier) {
        await dbService.updateSupplier(editingSupplier.id, supplierForm);
        showAlert(`Fornecedor "${supplierForm.name}" atualizado!`, 'success');
      } else {
        await dbService.createSupplier ? await dbService.createSupplier(supplierForm) : await dbService.addSupplier(supplierForm);
        showAlert(`Fornecedor "${supplierForm.name}" cadastrado!`, 'success');
      }
      setShowSupplierModal(false);
      const updated = await dbService.getSuppliers();
      setSuppliers(updated || []);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao salvar fornecedor.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSupplier = async (id, name) => {
    if (!window.confirm(`Deseja realmente remover o fornecedor "${name}"?`)) return;
    setActionLoading(true);
    try {
      await dbService.deleteSupplier(id);
      showAlert(`Fornecedor "${name}" removido!`, 'success');
      const updated = await dbService.getSuppliers();
      setSuppliers(updated || []);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao remover fornecedor.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'Aguardando Gestor': return { bg: '#fffbeb', text: '#b45309', border: '#fde68a' };
      case 'Aguardando Diretor': return { bg: '#f0f9ff', text: '#0369a1', border: '#bae6fd' };
      case 'Aguardando Cotação': return { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' };
      case 'Aguardando Entrega': return { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' };
      case 'Finalizado': return { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' };
      default: return { bg: '#fef2f2', text: '#b91c1c', border: '#fecaca' };
    }
  };

  return (
    <div style={styles.container}>
      {/* Toast Alert */}
      {message.text && (
        <div style={{
          ...styles.alertToast,
          backgroundColor: message.type === 'success' ? '#10b981' : message.type === 'warning' ? '#f59e0b' : '#ef4444'
        }}>
          {message.text}
        </div>
      )}

      {/* Hero Header Padronizado */}
      <div style={styles.heroSection}>
        <div style={styles.heroLeft}>
          <div style={styles.heroIconBadge}>
            <ShoppingBag size={28} color="#fff" />
          </div>
          <div>
            <h1 style={styles.heroTitle}>NexaPROCURE</h1>
            <p style={styles.heroSubtitle}>
              {isRequesterOnly 
                ? 'Seus pedidos de compra individuais e acompanhamento de aprovações em tempo real.'
                : stockConnected
                  ? 'Gestão de compras hospitalares, reposição de estoque crítico, cotações web e fornecedores.'
                  : 'Gestão de pedidos de compra, alçadas de aprovação, cotações e aquisições autônomas.'}
            </p>
          </div>
        </div>

        <div style={styles.heroActions}>
          <UnitSelector compact showLabel={false} />
          {stockConnected && isPurchasingAdmin && activeTab === 'reposition' && criticalItems.length > 0 && (
            <button 
              onClick={handleBatchRequestAllCritical}
              disabled={actionLoading}
              style={styles.batchBtn}
              title="Gerar pedido consolidado para todos os itens abaixo do mínimo"
            >
              <Zap size={18} />
              <span>Pedido em Lote</span>
            </button>
          )}

          <button 
            onClick={() => handleOpenNewRequest()}
            style={styles.primaryBtn}
          >
            <Plus size={18} />
            <span>Novo Pedido</span>
          </button>
        </div>
      </div>

      {/* Abas com Controle de Acesso (RBAC) */}
      <div style={styles.tabsWrapper}>
        {stockConnected && isPurchasingAdmin && (
          <button 
            onClick={() => setActiveTab('reposition')} 
            style={{
              ...styles.tabBtn,
              color: activeTab === 'reposition' ? '#0891b2' : 'var(--text-secondary)',
              borderBottomColor: activeTab === 'reposition' ? '#0891b2' : 'transparent',
              fontWeight: activeTab === 'reposition' ? '700' : '600'
            }}
          >
            <Zap size={16} color={activeTab === 'reposition' ? '#0891b2' : 'currentColor'} />
            <span>Reposição</span>
            {criticalItems.length > 0 && (
              <span style={styles.badgeDanger}>{criticalItems.length}</span>
            )}
          </button>
        )}

        <button 
          onClick={() => setActiveTab('requests')} 
          style={{
            ...styles.tabBtn,
            color: activeTab === 'requests' ? '#0891b2' : 'var(--text-secondary)',
            borderBottomColor: activeTab === 'requests' ? '#0891b2' : 'transparent',
            fontWeight: activeTab === 'requests' ? '700' : '600'
          }}
        >
          <ClipboardList size={16} color={activeTab === 'requests' ? '#0891b2' : 'currentColor'} />
          <span>Pedidos</span>
          <span style={styles.badgeNeutral}>{ownPurchases.length}</span>
        </button>

        <button 
          onClick={() => setActiveTab('count')} 
          style={{
            ...styles.tabBtn,
            color: activeTab === 'count' ? '#0891b2' : 'var(--text-secondary)',
            borderBottomColor: activeTab === 'count' ? '#0891b2' : 'transparent',
            fontWeight: activeTab === 'count' ? '700' : '600'
          }}
        >
          <ClipboardCheck size={16} color={activeTab === 'count' ? '#0891b2' : 'currentColor'} />
          <span>Contagem</span>
          {scopedCounts.length > 0 && (
            <span style={styles.badgeNeutral}>{scopedCounts.length}</span>
          )}
        </button>

        {isPurchasingApprover && (
          <button 
            onClick={() => setActiveTab('approvals')} 
            style={{
              ...styles.tabBtn,
              color: activeTab === 'approvals' ? '#0891b2' : 'var(--text-secondary)',
              borderBottomColor: activeTab === 'approvals' ? '#0891b2' : 'transparent',
              fontWeight: activeTab === 'approvals' ? '700' : '600'
            }}
          >
            <CheckSquare size={16} color={activeTab === 'approvals' ? '#0891b2' : 'currentColor'} />
            <span>Aprovações</span>
            {pendingApprovalsCount > 0 && (
              <span style={styles.badgeWarning}>{pendingApprovalsCount}</span>
            )}
          </button>
        )}

        {isPurchasingAdmin && (
          <>
            <button 
              onClick={() => setActiveTab('buyer')} 
              style={{
                ...styles.tabBtn,
                color: activeTab === 'buyer' ? '#0891b2' : 'var(--text-secondary)',
                borderBottomColor: activeTab === 'buyer' ? '#0891b2' : 'transparent',
                fontWeight: activeTab === 'buyer' ? '700' : '600'
              }}
            >
              <ShoppingBag size={16} color={activeTab === 'buyer' ? '#0891b2' : 'currentColor'} />
              <span>Comprador</span>
              {(pendingQuotesCount > 0 || currentPurchases.some(p => p.status === 'Aguardando Entrega')) && (
                <span style={styles.badgeInfo}>
                  {pendingQuotesCount + currentPurchases.filter(p => p.status === 'Aguardando Entrega').length}
                </span>
              )}
            </button>

            <button 
              onClick={() => setActiveTab('quotes')} 
              style={{
                ...styles.tabBtn,
                color: activeTab === 'quotes' ? '#0891b2' : 'var(--text-secondary)',
                borderBottomColor: activeTab === 'quotes' ? '#0891b2' : 'transparent',
                fontWeight: activeTab === 'quotes' ? '700' : '600'
              }}
            >
              <DollarSign size={16} color={activeTab === 'quotes' ? '#0891b2' : 'currentColor'} />
              <span>Cotações</span>
              {pendingQuotesCount > 0 && (
                <span style={styles.badgeInfo}>{pendingQuotesCount}</span>
              )}
            </button>

            <button 
              onClick={() => setActiveTab('suppliers')} 
              style={{
                ...styles.tabBtn,
                color: activeTab === 'suppliers' ? '#0891b2' : 'var(--text-secondary)',
                borderBottomColor: activeTab === 'suppliers' ? '#0891b2' : 'transparent',
                fontWeight: activeTab === 'suppliers' ? '700' : '600'
              }}
            >
              <Building2 size={16} color={activeTab === 'suppliers' ? '#0891b2' : 'currentColor'} />
              <span>Fornecedores</span>
              <span style={styles.badgeNeutral}>{suppliers.length}</span>
            </button>
          </>
        )}
      </div>

      {loading ? (
        <div style={styles.emptyState}>
          <RefreshCw size={32} color="#0891b2" className="spin" />
          <p style={{ marginTop: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Carregando dados de compras e estoque...
          </p>
        </div>
      ) : (
        <>
          {/* TAB 1: REPOSIÇÃO CRÍTICA (Apenas quando Estoque conectado) */}
          {stockConnected && activeTab === 'reposition' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Cards de Métricas da Reposição Inteligente */}
              <div style={styles.repositionMetricsGrid}>
                <div style={styles.repositionMetricCard}>
                  <span style={styles.metricLabel}>Total Crítico</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.25rem' }}>
                    <strong style={{ fontSize: '1.6rem', color: criticalItems.length > 0 ? '#ef4444' : '#10b981' }}>
                      {criticalItems.length}
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>insumos</span>
                  </div>
                </div>

                <div style={styles.repositionMetricCard}>
                  <span style={styles.metricLabel}>Disponível Zerado</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.25rem' }}>
                    <strong style={{ fontSize: '1.6rem', color: '#b91c1c' }}>
                      {criticalItems.filter(i => i.availableStock === 0).length}
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>urgentes</span>
                  </div>
                </div>

                <div style={styles.repositionMetricCard}>
                  <span style={styles.metricLabel}>Abaixo do Mínimo</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.25rem' }}>
                    <strong style={{ fontSize: '1.6rem', color: '#d97706' }}>
                      {criticalItems.filter(i => i.availableStock > 0 && i.availableStock <= i.minStock).length}
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>em risco</span>
                  </div>
                </div>

                <div style={styles.repositionMetricCard}>
                  <span style={styles.metricLabel}>Em Trânsito</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.25rem' }}>
                    <strong style={{ fontSize: '1.6rem', color: '#0369a1' }}>
                      {enrichedInventoryItems.filter(i => i.inTransitStock > 0).length}
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>pedidos abertos</span>
                  </div>
                </div>

                {/* Card Curva ABC */}
                <div style={{ ...styles.repositionMetricCard, backgroundColor: '#faf5ff', borderColor: '#e9d5ff' }}>
                  <span style={{ ...styles.metricLabel, color: '#7c3aed' }}>Curva ABC Crítica</span>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.75rem', backgroundColor: '#7c3aed', color: '#fff', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: '800' }} title="Classe A: 80% do valor financeiro do estoque">
                      A: {criticalItems.filter(i => i.abcClass === 'A').length}
                    </span>
                    <span style={{ fontSize: '0.75rem', backgroundColor: '#d97706', color: '#fff', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: '800' }} title="Classe B: 15% do valor financeiro">
                      B: {criticalItems.filter(i => i.abcClass === 'B').length}
                    </span>
                    <span style={{ fontSize: '0.75rem', backgroundColor: '#64748b', color: '#fff', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: '800' }} title="Classe C: 5% do valor financeiro">
                      C: {criticalItems.filter(i => i.abcClass === 'C').length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Barra de Filtros da Reposição */}
              <div style={styles.filterBar}>
                <div style={styles.searchBox}>
                  <Search size={18} color="var(--text-secondary)" />
                  <input 
                    type="text"
                    placeholder="Buscar insumo crítico por nome ou código..."
                    value={repositionSearch}
                    onChange={(e) => setRepositionSearch(e.target.value)}
                    style={styles.searchInput}
                  />
                  {repositionSearch && (
                    <button onClick={() => setRepositionSearch('')} style={styles.clearSearchBtn}>×</button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select 
                    value={repositionCategory} 
                    onChange={(e) => setRepositionCategory(e.target.value)}
                    style={styles.selectInput}
                  >
                    <option value="all">📁 Categorias</option>
                    {inventoryCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>

                  <select 
                    value={repositionSeverity} 
                    onChange={(e) => setRepositionSeverity(e.target.value)}
                    style={styles.selectInput}
                  >
                    <option value="all">⚠️ Gravidade</option>
                    <option value="zero">🔴 Disponível Zerado (0)</option>
                    <option value="below_min">🟡 Abaixo do Mínimo</option>
                  </select>

                  <select 
                    value={repositionAbcFilter} 
                    onChange={(e) => setRepositionAbcFilter(e.target.value)}
                    style={styles.selectInput}
                  >
                    <option value="all">📊 Curva ABC</option>
                    <option value="A">⭐ Classe A (80% valor)</option>
                    <option value="B">⚡ Classe B (15% valor)</option>
                    <option value="C">📦 Classe C (5% valor)</option>
                  </select>

                  <button onClick={() => fetchData(true)} style={styles.refreshBtn} title="Atualizar estoque e requisições em tempo real">
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>

              {/* Tabela Inteligente dos 4 Saldos de Estoque */}
              <div style={styles.tableCard}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.theadRow}>
                      <th style={styles.th}>Insumo</th>
                      <th style={styles.th}>Curva</th>
                      <th style={styles.th}>Categoria</th>
                      <th style={styles.th}>Físico</th>
                      <th style={styles.th}>Reservado</th>
                      <th style={styles.th}>Disponível</th>
                      <th style={styles.th}>Trânsito</th>
                      <th style={styles.th}>Mínimo</th>
                      <th style={styles.th}>Sugestão</th>
                      <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCriticalItems.length === 0 ? (
                      <tr>
                        <td colSpan="10" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                          <CheckCircle2 size={36} color="#10b981" style={{ margin: '0 auto 0.5rem auto' }} />
                          <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Estoque em Nível Seguro!</div>
                          <span style={{ fontSize: '0.85rem' }}>Nenhum insumo está com saldo disponível abaixo do estoque mínimo.</span>
                        </td>
                      </tr>
                    ) : (
                      filteredCriticalItems.map(item => {
                        const isZeroAvail = item.availableStock === 0;

                        return (
                          <tr key={item.id} style={styles.tr}>
                            <td style={styles.td}>
                              <div 
                                onClick={() => {
                                  setSelectedItemForPriceHistory(item);
                                  setShowPriceHistoryModal(true);
                                }}
                                style={{ cursor: 'pointer' }}
                                title="Clique para ver histórico de preços deste insumo"
                              >
                                <div style={{ fontWeight: '700', color: '#0284c7', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  {item.name}
                                  <BarChart3 size={12} color="#0284c7" />
                                </div>
                                {item.code && (
                                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Cód: {item.code}</span>
                                )}
                              </div>
                            </td>
                            <td style={styles.td}>
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: '800',
                                padding: '0.15rem 0.45rem',
                                borderRadius: '4px',
                                border: '1px solid',
                                backgroundColor: item.abcClass === 'A' ? '#f5f3ff' : item.abcClass === 'B' ? '#fef3c7' : '#f1f5f9',
                                color: item.abcClass === 'A' ? '#7c3aed' : item.abcClass === 'B' ? '#b45309' : '#475569',
                                borderColor: item.abcClass === 'A' ? '#ddd6fe' : item.abcClass === 'B' ? '#fde68a' : '#cbd5e1'
                              }} title={`Curva ABC: Classe ${item.abcClass}`}>
                                Classe {item.abcClass}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={styles.categoryBadge}>
                                {item.category || 'Geral'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                                {item.physicalStock} {item.unit || 'un'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              {item.committedStock > 0 ? (
                                <button 
                                  type="button" 
                                  onClick={() => { setSelectedItemBreakdown(item); setShowSalonModal(true); }}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '0.25rem 0.55rem',
                                    borderRadius: '6px',
                                    backgroundColor: '#fef3c7',
                                    color: '#b45309',
                                    border: '1px solid #fde68a',
                                    fontWeight: '700',
                                    fontSize: '0.78rem',
                                    cursor: 'pointer'
                                  }}
                                  title="Clique para ver requisições e salões demandantes"
                                >
                                  ⚠️ {item.committedStock} {item.unit || 'un'}
                                </button>
                              ) : (
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>0</span>
                              )}
                            </td>
                            <td style={styles.td}>
                              <span style={{
                                ...styles.stockStatusBadge,
                                backgroundColor: isZeroAvail ? '#fef2f2' : '#fffbeb',
                                color: isZeroAvail ? '#ef4444' : '#d97706',
                                borderColor: isZeroAvail ? '#fecaca' : '#fde68a',
                                fontWeight: '800'
                              }}>
                                {item.availableStock} {item.unit || 'un'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              {item.inTransitStock > 0 ? (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  fontSize: '0.78rem',
                                  backgroundColor: '#e0f2fe',
                                  color: '#0369a1',
                                  padding: '0.2rem 0.5rem',
                                  borderRadius: '4px',
                                  fontWeight: '700',
                                  border: '1px solid #bae6fd'
                                }}>
                                  <Truck size={12} /> +{item.inTransitStock} {item.unit || 'un'}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>-</span>
                              )}
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontWeight: '600', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                {item.minStock} {item.unit || 'un'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontWeight: '800', color: '#0891b2', fontSize: '0.9rem' }}>
                                +{item.suggestedQty} {item.unit || 'un'}
                              </span>
                            </td>
                            <td style={{ ...styles.td, textAlign: 'right' }}>
                              <button 
                                onClick={() => handleQuickRequestItem(item)}
                                style={styles.quickOrderBtn}
                                title="Pedir compra direta deste item"
                              >
                                <Zap size={14} />
                                <span>Pedir</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: SOLICITAÇÕES DE COMPRA (COM 3 MODOS DE VISUALIZAÇÃO E MULTI-ITEM) */}
          {activeTab === 'requests' && (
            <div style={styles.listCard}>
              {/* Barra Superior da Esteira */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    📋 Esteira de Pedidos
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Acompanhe o andamento dos pedidos, insumos e aprovações em tempo real.
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  {/* Aba Pedidos exibe sempre exclusivamente os pedidos do próprio usuário logado */}
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '999px',
                    backgroundColor: '#f0f9ff',
                    color: '#0369a1',
                    border: '1px solid #bae6fd'
                  }}>
                    Meus Pedidos ({ownPurchases.length})
                  </span>

                  {/* Seletor de Modos de Visualização (Compacta, Normal, Estendida) */}
                  <div style={styles.viewModeToggle}>
                    <button
                      onClick={() => handleSetViewMode('compact')}
                      style={{
                        ...styles.viewModeBtn,
                        backgroundColor: requestsViewMode === 'compact' ? '#0891b2' : 'transparent',
                        color: requestsViewMode === 'compact' ? '#fff' : 'var(--text-secondary)',
                        fontWeight: requestsViewMode === 'compact' ? '700' : '500'
                      }}
                      title="Visualização Compacta (Tabela Padrão)"
                    >
                      <ListFilter size={14} />
                      <span>Compacta</span>
                    </button>
                    <button
                      onClick={() => handleSetViewMode('normal')}
                      style={{
                        ...styles.viewModeBtn,
                        backgroundColor: requestsViewMode === 'normal' ? '#0891b2' : 'transparent',
                        color: requestsViewMode === 'normal' ? '#fff' : 'var(--text-secondary)',
                        fontWeight: requestsViewMode === 'normal' ? '700' : '500'
                      }}
                      title="Visualização Normal (Cards)"
                    >
                      <Layers size={14} />
                      <span>Normal</span>
                    </button>
                    <button
                      onClick={() => handleSetViewMode('extended')}
                      style={{
                        ...styles.viewModeBtn,
                        backgroundColor: requestsViewMode === 'extended' ? '#0891b2' : 'transparent',
                        color: requestsViewMode === 'extended' ? '#fff' : 'var(--text-secondary)',
                        fontWeight: requestsViewMode === 'extended' ? '700' : '500'
                      }}
                      title="Visualização Estendida (Cards Completos com Stepper e Itens)"
                    >
                      <Maximize2 size={14} />
                      <span>Estendida</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Barra de Busca e Filtros Rápidos */}
              <div style={styles.filterBar}>
                <div style={styles.searchBox}>
                  <Search size={18} color="var(--text-secondary)" />
                  <input 
                    type="text" 
                    placeholder="Buscar por código (#SOL), insumo, solicitante ou setor..."
                    value={requestsSearch}
                    onChange={(e) => setRequestsSearch(e.target.value)}
                    style={styles.searchInput}
                  />
                  {requestsSearch && (
                    <button onClick={() => setRequestsSearch('')} style={styles.clearSearchBtn}>×</button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select 
                    value={requestsStatusFilter}
                    onChange={(e) => setRequestsStatusFilter(e.target.value)}
                    style={styles.selectInput}
                  >
                    <option value="all">🔍 Todos os Status</option>
                    <option value="Aguardando Gestor">⏳ Aguardando Gestor</option>
                    {(requireDirectorApproval || currentPurchases.some(p => p.status === 'Aguardando Diretor')) && (
                      <option value="Aguardando Diretor">🔑 Aguardando Diretor</option>
                    )}
                    <option value="Aguardando Cotação">💰 Aguardando Cotação</option>
                    <option value="Finalizado">✅ Finalizado</option>
                    <option value="Recusado">❌ Recusados</option>
                  </select>

                  <button onClick={() => fetchData(true)} style={styles.refreshBtn} title="Recarregar">
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>

              {/* Conteúdo da Esteira nos 3 Modos */}
              {displayedPurchases.length === 0 ? (
                <div style={styles.emptyState}>
                  <ClipboardList size={36} color="#94a3b8" style={{ margin: '0 auto 0.5rem auto' }} />
                  <p style={{ fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
                    Nenhum pedido encontrado.
                  </p>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {requestsSearch || requestsStatusFilter !== 'all' 
                      ? 'Tente ajustar os filtros de busca ou status.'
                      : 'Clique em "+ Novo Pedido" para criar um novo pedido de insumos.'}
                  </span>
                </div>
              ) : (
                <>
                  {/* MODO 1: VISUALIZAÇÃO COMPACTA (PADRÃO ⭐ - TABELA DENSA E EFICIENTE) */}
                  {requestsViewMode === 'compact' && (
                    <div style={styles.tableCard}>
                      <table style={styles.table}>
                        <thead>
                          <tr style={styles.theadRow}>
                            <th style={{ ...styles.th, width: '130px' }}>Código</th>
                            <th style={{ ...styles.th, width: '110px' }}>Data</th>
                            <th style={{ ...styles.th, width: '110px' }}>Setor</th>
                            <th style={styles.th}>Solicitante</th>
                            <th style={styles.th}>Insumos</th>
                            <th style={{ ...styles.th, width: '150px' }}>Status</th>
                            <th style={{ ...styles.th, textAlign: 'right', width: '130px' }}>Ações</th>
                          </tr>
                        </thead>
                        <tbody>
                          {displayedPurchases.map(req => {
                            const badge = getStatusBadgeColor(req.status);
                            const items = getRequestItems(req);
                            const canEdit = canUserEditRequest(req);
                            const canDelete = canUserDeleteRequest(req);

                            return (
                              <tr key={req.id} style={styles.tr}>
                                <td style={styles.td}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                    <strong style={{ color: '#0891b2', fontSize: '0.85rem' }}>
                                      {req.code ? `#${req.code}` : `#${req.id.substring(0, 7)}`}
                                    </strong>
                                    {req.priority === 'Urgente' && (
                                      <span style={styles.urgentMiniBadge}>🚨</span>
                                    )}
                                  </div>
                                </td>
                                <td style={styles.td}>
                                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                    {req.createdAt ? new Date(req.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '-'}
                                  </span>
                                </td>
                                <td style={styles.td}>
                                  <span style={styles.categoryBadge}>
                                    {req.sector || 'Geral'}
                                  </span>
                                </td>
                                <td style={styles.td}>
                                  <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.82rem' }}>
                                    {req.requesterName || 'Profissional'}
                                  </div>
                                </td>
                                <td style={styles.td}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                    {items.slice(0, 2).map((it, idx) => (
                                      <span key={idx} style={styles.compactItemPill} title={it.specification || it.productName}>
                                        <strong>{it.quantity}{it.unit || 'un'}</strong> {it.productName}
                                      </span>
                                    ))}
                                    {items.length > 2 && (
                                      <span style={styles.compactMorePill} onClick={() => handleOpenDetails(req)}>
                                        +{items.length - 2} mais
                                      </span>
                                    )}
                                  </div>
                                </td>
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
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                    {isPurchasingAdmin && req.status === 'Aguardando Cotação' && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenBuyModal(req)}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.25rem',
                                          padding: '0.25rem 0.55rem',
                                          borderRadius: '6px',
                                          border: 'none',
                                          backgroundColor: '#059669',
                                          color: '#ffffff',
                                          fontSize: '0.72rem',
                                          fontWeight: '700',
                                          cursor: 'pointer'
                                        }}
                                        title="Efetuar compra deste pedido aprovado"
                                      >
                                        <ShoppingBag size={12} />
                                        <span>Comprar</span>
                                      </button>
                                    )}
                                    <button 
                                      type="button"
                                      onClick={() => handleOpenDetails(req)} 
                                      style={styles.actionIconBtn}
                                      title="Visualizar Detalhes"
                                    >
                                      <Eye size={15} color="#0891b2" />
                                    </button>
                                    {canEdit && (
                                      <button 
                                        type="button"
                                        onClick={() => handleOpenEditRequest(req)} 
                                        style={styles.actionIconBtn}
                                        title="Editar Pedido"
                                      >
                                        <Edit size={15} color="#d97706" />
                                      </button>
                                    )}
                                    {canDelete && (
                                      <button 
                                        type="button"
                                        onClick={() => handleDeleteRequest(req)} 
                                        style={{ ...styles.actionIconBtn, color: '#ef4444' }}
                                        title="Excluir Pedido"
                                      >
                                        <Trash2 size={15} color="#ef4444" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* MODO 2: VISUALIZAÇÃO NORMAL (CARDS MÉDIOS INFORMATIVOS) */}
                  {requestsViewMode === 'normal' && (
                    <div style={styles.normalCardsGrid}>
                      {displayedPurchases.map(req => {
                        const badge = getStatusBadgeColor(req.status);
                        const items = getRequestItems(req);
                        const canEdit = canUserEditRequest(req);
                        const canDelete = canUserDeleteRequest(req);

                        return (
                          <div key={req.id} style={styles.normalCard}>
                            {/* Topo do Card */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                  <strong style={{ color: '#0891b2', fontSize: '0.95rem' }}>
                                    {req.code ? `#${req.code}` : `#${req.id.substring(0, 7)}`}
                                  </strong>
                                  {req.priority === 'Urgente' && (
                                    <span style={styles.urgentMiniBadge}>🚨 Urgente</span>
                                  )}
                                </div>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'block', marginTop: '0.15rem' }}>
                                  {req.createdAt ? new Date(req.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-'}
                                </span>
                              </div>
                              <span style={{
                                ...styles.statusBadge,
                                backgroundColor: badge.bg,
                                color: badge.text,
                                borderColor: badge.border
                              }}>
                                {req.status}
                              </span>
                            </div>

                            {/* Solicitante e Setor */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', padding: '0.45rem 0.65rem', borderRadius: '6px', fontSize: '0.78rem' }}>
                              <span style={{ color: 'var(--text-primary)', fontWeight: '600' }}>
                                👤 {req.requesterName || 'Profissional'}
                              </span>
                              <span style={styles.categoryBadge}>
                                {req.sector || 'Geral'}
                              </span>
                            </div>

                            {/* Insumos */}
                            <div>
                              <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                Insumos ({items.length}):
                              </span>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.25rem' }}>
                                {items.slice(0, 3).map((it, idx) => (
                                  <div key={idx} style={styles.cardItemRow}>
                                    <span style={{ fontWeight: '700', color: '#0891b2' }}>{it.quantity} {it.unit || 'un'}</span>
                                    <span style={{ color: 'var(--text-primary)', fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {it.productName}
                                    </span>
                                  </div>
                                ))}
                                {items.length > 3 && (
                                  <span style={{ fontSize: '0.72rem', color: '#0891b2', fontWeight: '600', cursor: 'pointer' }} onClick={() => handleOpenDetails(req)}>
                                    +{items.length - 3} outros itens no pedido...
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Justificativa */}
                            {req.justification && (
                              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                "{req.justification}"
                              </p>
                            )}

                            {/* Rodapé de Ações */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9', marginTop: 'auto' }}>
                              <button
                                type="button"
                                onClick={() => handleOpenDetails(req)}
                                style={styles.cardDetailBtn}
                              >
                                <Eye size={13} />
                                <span>Detalhes</span>
                              </button>

                              <div style={{ display: 'flex', gap: '0.35rem' }}>
                                {isPurchasingAdmin && req.status === 'Aguardando Cotação' && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenBuyModal(req)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.25rem',
                                      padding: '0.3rem 0.65rem',
                                      borderRadius: '6px',
                                      border: 'none',
                                      backgroundColor: '#059669',
                                      color: '#ffffff',
                                      fontSize: '0.74rem',
                                      fontWeight: '700',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <ShoppingBag size={12} />
                                    <span>Comprar</span>
                                  </button>
                                )}
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditRequest(req)}
                                    style={styles.cardEditBtn}
                                    title="Editar Pedido"
                                  >
                                    <Edit size={13} />
                                    <span>Editar</span>
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRequest(req)}
                                    style={styles.cardDeleteBtn}
                                    title="Excluir Pedido"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* MODO 3: VISUALIZAÇÃO ESTENDIDA (CARDS AMPLOS COM STEPPER E DETALHES COMPLETOS) */}
                  {requestsViewMode === 'extended' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {displayedPurchases.map(req => {
                        const badge = getStatusBadgeColor(req.status);
                        const items = getRequestItems(req);
                        const canEdit = canUserEditRequest(req);
                        const canDelete = canUserDeleteRequest(req);

                        return (
                          <div key={req.id} style={styles.extendedCard}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                                    Pedido #{req.code || req.id.substring(0, 7)}
                                  </strong>
                                  <span style={styles.categoryBadge}>{req.sector?.toUpperCase() || 'GERAL'}</span>
                                  {req.priority === 'Urgente' && (
                                    <span style={styles.urgentMiniBadge}>🚨 URGENTE</span>
                                  )}
                                </div>
                                <span style={{ fontSize: '0.78rem', display: 'block', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                  Solicitante: <strong>{req.requesterName}</strong> | Criado em: {req.createdAt ? new Date(req.createdAt).toLocaleString('pt-BR') : '-'}
                                </span>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ ...styles.statusBadge, backgroundColor: badge.bg, color: badge.text, borderColor: badge.border }}>
                                  {req.status}
                                </span>
                                {isPurchasingAdmin && req.status === 'Aguardando Cotação' && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenBuyModal(req)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.25rem',
                                      padding: '0.35rem 0.7rem',
                                      borderRadius: '6px',
                                      border: 'none',
                                      backgroundColor: '#059669',
                                      color: '#ffffff',
                                      fontSize: '0.75rem',
                                      fontWeight: '700',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <ShoppingBag size={13} />
                                    <span>Comprar</span>
                                  </button>
                                )}
                                {canEdit && (
                                  <button onClick={() => handleOpenEditRequest(req)} style={styles.cardEditBtn} title="Editar">
                                    <Edit size={14} /> <span>Editar</span>
                                  </button>
                                )}
                                {canDelete && (
                                  <button onClick={() => handleDeleteRequest(req)} style={styles.cardDeleteBtn} title="Excluir">
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Stepper Timeline Visual */}
                            <div style={styles.timelineWrapper}>
                              <div style={styles.timelineTrack}></div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', width: '100%' }}>
                                {((requireDirectorApproval || req.status === 'Aguardando Diretor')
                                  ? ['Pedido', 'Gestor', 'Diretor', 'Cotação', 'Finalizado']
                                  : ['Pedido', 'Gestor', 'Cotação', 'Finalizado']
                                ).map((step, idx) => {
                                  let isDone = false;
                                  if (step === 'Pedido') isDone = true;
                                  if (step === 'Gestor' && ['Aguardando Diretor', 'Aguardando Cotação', 'Aguardando Entrega', 'Finalizado'].includes(req.status)) isDone = true;
                                  if (step === 'Diretor' && ['Aguardando Cotação', 'Aguardando Entrega', 'Finalizado'].includes(req.status)) isDone = true;
                                  if (step === 'Cotação' && ['Aguardando Entrega', 'Finalizado'].includes(req.status)) isDone = true;
                                  if (step === 'Finalizado' && req.status === 'Finalizado') isDone = true;

                                  return (
                                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                      <div style={{ 
                                        ...styles.timelineNode, 
                                        backgroundColor: isDone ? '#10b981' : '#e2e8f0',
                                        color: isDone ? '#fff' : '#94a3b8'
                                      }}>
                                        {idx + 1}
                                      </div>
                                      <span style={{ fontSize: '0.65rem', color: isDone ? '#10b981' : 'var(--text-secondary)', fontWeight: '600', marginTop: '0.25rem' }}>
                                        {step}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Tabela de Itens Integrada no Card */}
                            <div style={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                                <thead>
                                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                    <th style={{ padding: '0.45rem 0.75rem', textAlign: 'left', color: '#64748b' }}>Insumo</th>
                                    <th style={{ padding: '0.45rem 0.75rem', textAlign: 'left', color: '#64748b', width: '110px' }}>Tipo</th>
                                    <th style={{ padding: '0.45rem 0.75rem', textAlign: 'left', color: '#64748b', width: '120px' }}>Contagem</th>
                                    <th style={{ padding: '0.45rem 0.75rem', textAlign: 'left', color: '#64748b', width: '120px' }}>Quantidade</th>
                                    <th style={{ padding: '0.45rem 0.75rem', textAlign: 'left', color: '#64748b' }}>Especificação</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {items.map((it, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                      <td style={{ padding: '0.45rem 0.75rem', fontWeight: '700' }}>{it.productName}</td>
                                      <td style={{ padding: '0.45rem 0.75rem' }}>
                                        <span style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem', borderRadius: '4px', backgroundColor: it.type === 'Reposição' ? '#ecfeff' : '#fdf4ff', color: it.type === 'Reposição' ? '#0891b2' : '#a21caf', fontWeight: '700' }}>
                                          {it.type || 'Reposição'}
                                        </span>
                                      </td>
                                      <td style={{ padding: '0.45rem 0.75rem', color: '#0369a1', fontWeight: '600' }}>
                                        {it.lastCountedQty !== undefined && it.lastCountedQty !== null ? `${it.lastCountedQty} ${it.unit || 'un'}` : '-'}
                                      </td>
                                      <td style={{ padding: '0.45rem 0.75rem', fontWeight: '700', color: '#0891b2' }}>
                                        {it.quantity} {it.unit || 'un'}
                                      </td>
                                      <td style={{ padding: '0.45rem 0.75rem', color: 'var(--text-secondary)' }}>
                                        {it.specification || '-'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            {/* Justificativa */}
                            {req.justification && (
                              <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '0.6rem 0.85rem', fontSize: '0.8rem', color: '#92400e', fontStyle: 'italic' }}>
                                "{req.justification}"
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB CONTAGEM DE ESTOQUE POR SETOR */}
          {activeTab === 'count' && (
            <SectorCountTab
              user={user}
              isRequesterOnly={isRequesterOnly}
              canViewAllCounts={isPurchasingApprover || isPurchasingAdmin}
              inventoryItems={currentInventoryItems.length > 0 ? currentInventoryItems : inventoryItems}
              counts={unifiedSectorCounts}
              actionLoading={actionLoading}
              onSaveCount={handleSaveSectorCount}
              onGenerateOrderFromCount={handleGenerateOrderFromCount}
              onUpdateProductSector={handleUpdateProductSector}
            />
          )}

          {/* TAB 3: APROVAÇÕES PENDENTES (MULTI-ITEM AWARE) */}
          {activeTab === 'approvals' && (
            <div style={styles.listCard}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
                🔑 Alçadas de Aprovações Pendentes
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {currentPurchases.filter(p => p.status === 'Aguardando Gestor' || p.status === 'Aguardando Diretor').length === 0 ? (
                  <p style={styles.noDataText}>Nenhuma aprovação pendente no momento.</p>
                ) : (
                  currentPurchases.filter(p => p.status === 'Aguardando Gestor' || p.status === 'Aguardando Diretor').map(req => {
                    const isManagerLevel = req.status === 'Aguardando Gestor';
                    const items = getRequestItems(req);

                    return (
                      <div key={req.id} style={styles.approvalRow}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span style={{ 
                              fontSize: '0.7rem', 
                              padding: '0.15rem 0.5rem', 
                              borderRadius: '6px', 
                              backgroundColor: isManagerLevel ? '#fffbeb' : '#f0f9ff', 
                              color: isManagerLevel ? '#b45309' : '#0369a1',
                              fontWeight: '700',
                              textTransform: 'uppercase'
                            }}>
                              {req.status}
                            </span>
                            <strong style={{ fontSize: '0.95rem' }}>
                              {req.code ? `Pedido #${req.code}` : req.productName}
                            </strong>
                            <span style={styles.categoryBadge}>{req.sector?.toUpperCase() || 'GERAL'}</span>
                          </div>

                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                            Solicitante: <strong>{req.requesterName}</strong> | Total: <strong>{items.length} insumos</strong> ({req.quantity} unidades)
                          </div>

                          {/* Preview de Itens */}
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                            {items.map((it, idx) => (
                              <span key={idx} style={styles.compactItemPill}>
                                <strong>{it.quantity}{it.unit || 'un'}</strong> {it.productName}
                                {it.lastCountedQty !== undefined && it.lastCountedQty !== null ? ` (Contado: ${it.lastCountedQty})` : ''}
                              </span>
                            ))}
                          </div>

                          {req.justification && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '0.35rem', paddingLeft: '0.5rem', borderLeft: '2px solid #e5e7eb' }}>
                              "{req.justification}"
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(req)}
                            style={styles.cardDetailBtn}
                          >
                            <Eye size={14} />
                            <span>Ver</span>
                          </button>

                          {isManagerLevel ? (
                            <>
                              <button onClick={() => handleApproveManager(req, false)} style={styles.rejectBtn}>Recusar</button>
                              <button onClick={() => handleApproveManager(req, true)} style={styles.approveBtn}>Aprovar</button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => handleApproveDirector(req, false)} style={styles.rejectBtn}>Recusar</button>
                              <button onClick={() => handleApproveDirector(req, true)} style={styles.approveBtn}>Autorizar Verba</button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB DO COMPRADOR: LIBERADOS, ENTREGAS & HISTÓRICO GERAL */}
          {isPurchasingAdmin && activeTab === 'buyer' && (
            <BuyerWorkspaceTab
              purchases={currentPurchases}
              getStatusBadgeColor={getStatusBadgeColor}
              onViewDetails={handleOpenDetails}
              onAlterOrder={handleOpenEditRequest}
              onDirectBuy={handleOpenBuyModal}
              onQuoteOrder={(req) => handleSendToWebQuotation([req])}
              onConsolidateOrders={(list) => handleSendToWebQuotation(list)}
              onMarkDelivered={handleMarkPurchaseDelivered}
              requireDirectorApproval={requireDirectorApproval}
              actionLoading={actionLoading}
            />
          )}

          {/* TAB 4: COTAÇÕES WEB E E-PROCUREMENT */}
          {activeTab === 'quotes' && (
            <WebQuotationsTab 
              currentUser={user}
              activeUnitId={activeUnitId}
              inventoryItems={currentInventoryItems}
              suppliers={suppliers}
              requisitions={currentRequisitions}
              stockConnected={stockConnected}
              approvedRequests={currentPurchases.filter(p => p.status === 'Aguardando Cotação')}
              initialDraftRequests={draftQuotationRequests}
              onClearInitialDraft={() => setDraftQuotationRequests([])}
              onDirectBuyRequest={handleOpenBuyModal}
              onViewRequestDetails={handleOpenDetails}
              onAlterOrder={handleOpenEditRequest}
              onPurchasesUpdated={() => fetchData(false)}
              onUpdateStock={() => fetchData(false)}
            />
          )}

          {/* TAB 5: GESTÃO DE FORNECEDORES (Colunas Clicáveis para Ordenação) */}
          {activeTab === 'suppliers' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={styles.filterBar}>
                <div style={styles.searchBox}>
                  <Search size={18} color="var(--text-secondary)" />
                  <input 
                    type="text" 
                    placeholder="Buscar fornecedor por razão, fantasia, CNPJ ou contato..." 
                    value={supplierSearch} 
                    onChange={e => setSupplierSearch(e.target.value)} 
                    style={styles.searchInput}
                  />
                  {supplierSearch && (
                    <button onClick={() => setSupplierSearch('')} style={styles.clearSearchBtn}>×</button>
                  )}
                </div>
                <button onClick={handleOpenSupplierAdd} style={styles.primaryBtn}>
                  <Plus size={16} /> <span>Novo Fornecedor</span>
                </button>
              </div>

              <div style={styles.tableCard}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.theadRow}>
                      <th 
                        onClick={() => handleSortSuppliers('name')}
                        style={{ ...styles.th, cursor: 'pointer', userSelect: 'none' }}
                        title="Clique para ordenar por Razão Social"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>Razão</span>
                          {supplierSortField === 'name' ? (
                            supplierSortDirection === 'asc' ? <ChevronUp size={14} color="#0891b2" /> : <ChevronDown size={14} color="#0891b2" />
                          ) : (
                            <ArrowUpDown size={12} color="#9ca3af" />
                          )}
                        </div>
                      </th>

                      <th 
                        onClick={() => handleSortSuppliers('cnpj')}
                        style={{ ...styles.th, cursor: 'pointer', userSelect: 'none' }}
                        title="Clique para ordenar por CNPJ"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>CNPJ</span>
                          {supplierSortField === 'cnpj' ? (
                            supplierSortDirection === 'asc' ? <ChevronUp size={14} color="#0891b2" /> : <ChevronDown size={14} color="#0891b2" />
                          ) : (
                            <ArrowUpDown size={12} color="#9ca3af" />
                          )}
                        </div>
                      </th>

                      <th 
                        onClick={() => handleSortSuppliers('contactPerson')}
                        style={{ ...styles.th, cursor: 'pointer', userSelect: 'none' }}
                        title="Clique para ordenar por Contato"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>Contato</span>
                          {supplierSortField === 'contactPerson' ? (
                            supplierSortDirection === 'asc' ? <ChevronUp size={14} color="#0891b2" /> : <ChevronDown size={14} color="#0891b2" />
                          ) : (
                            <ArrowUpDown size={12} color="#9ca3af" />
                          )}
                        </div>
                      </th>

                      <th 
                        onClick={() => handleSortSuppliers('email')}
                        style={{ ...styles.th, cursor: 'pointer', userSelect: 'none' }}
                        title="Clique para ordenar por Email"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>Email</span>
                          {supplierSortField === 'email' ? (
                            supplierSortDirection === 'asc' ? <ChevronUp size={14} color="#0891b2" /> : <ChevronDown size={14} color="#0891b2" />
                          ) : (
                            <ArrowUpDown size={12} color="#9ca3af" />
                          )}
                        </div>
                      </th>

                      <th 
                        onClick={() => handleSortSuppliers('leadTime')}
                        style={{ ...styles.th, cursor: 'pointer', userSelect: 'none' }}
                        title="Clique para ordenar por Prazo"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>Prazo</span>
                          {supplierSortField === 'leadTime' ? (
                            supplierSortDirection === 'asc' ? <ChevronUp size={14} color="#0891b2" /> : <ChevronDown size={14} color="#0891b2" />
                          ) : (
                            <ArrowUpDown size={12} color="#9ca3af" />
                          )}
                        </div>
                      </th>

                      <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedSuppliers.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>
                          Nenhum fornecedor encontrado. Clique em "Novo Fornecedor" para cadastrar.
                        </td>
                      </tr>
                    ) : (
                      sortedSuppliers.map(sup => (
                        <tr key={sup.id} style={styles.tr}>
                          <td style={styles.td}>
                            <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{sup.name}</div>
                            {sup.tradeName && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{sup.tradeName}</span>
                            )}
                          </td>
                          <td style={styles.td}>{sup.cnpj || '-'}</td>
                          <td style={styles.td}>
                            <div>{sup.contactPerson || '-'}</div>
                            {sup.phone && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{sup.phone}</span>}
                          </td>
                          <td style={styles.td}>{sup.email || '-'}</td>
                          <td style={styles.td}>
                            <span style={styles.leadTimeBadge}>
                              <Truck size={12} /> {sup.leadTime || 3} dias
                            </span>
                          </td>
                          <td style={{ ...styles.td, textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                              <button onClick={() => handleOpenSupplierEdit(sup)} style={styles.cardActionBtn} title="Editar">
                                <Edit size={15} />
                              </button>
                              <button onClick={() => handleDeleteSupplier(sup.id, sup.name)} style={{ ...styles.cardActionBtn, color: '#ef4444' }} title="Excluir">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL: NOVO / EDITAR PEDIDO (MULTI-ITEM) */}
      <PurchaseRequestModal 
        show={showRequestModal}
        onClose={() => { setShowRequestModal(false); setEditingRequest(null); }}
        onSave={handleSaveRequest}
        editingRequest={editingRequest}
        inventoryItems={currentInventoryItems && currentInventoryItems.length > 0 ? currentInventoryItems : inventoryItems}
        latestUserCounts={latestUserCounts}
        stockConnected={stockConnected}
        currentUser={user}
        isBuyerMode={isPurchasingAdmin}
        actionLoading={actionLoading}
      />

      {/* MODAL: DETALHES COMPLETOS DO PEDIDO */}
      <PurchaseDetailsModal 
        show={showDetailsModal}
        onClose={() => { setShowDetailsModal(false); setSelectedRequestDetails(null); }}
        request={selectedRequestDetails}
        onEdit={handleOpenEditRequest}
        onDelete={handleDeleteRequest}
        onBuy={handleOpenBuyModal}
        isBuyer={isPurchasingAdmin}
        canEdit={canUserEditRequest(selectedRequestDetails)}
        canDelete={canUserDeleteRequest(selectedRequestDetails)}
        requireDirectorApproval={requireDirectorApproval}
        getStatusBadgeColor={getStatusBadgeColor}
      />

      {/* MODAL: EFETUAR COMPRA DE SOLICITAÇÃO APROVADA */}
      {buyingRequest && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalContent, maxWidth: '640px' }}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingBag size={20} color="#059669" />
                <div>
                  <h3 style={styles.modalTitle}>
                    Efetuar Compra #{buyingRequest.code || buyingRequest.id?.substring(0, 7)}
                  </h3>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    Solicitante: {buyingRequest.requesterName} • Setor: {buyingRequest.sector || 'Geral'}
                  </span>
                </div>
              </div>
              <button onClick={() => setBuyingRequest(null)} style={styles.modalCloseBtn}>×</button>
            </div>

            <form onSubmit={handleConfirmDirectPurchase} style={styles.modalForm}>
              {/* Tabela item a item com checkbox (compra parcial) e preço unitário */}
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.75rem', marginBottom: '0.65rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                    Itens ({buyItemsSelection.filter(i => i.selected).length}/{buyItemsSelection.length})
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                    Desmarque os itens que NÃO serão comprados agora para gerar saldo restante.
                  </span>
                </div>
                <div style={{ maxHeight: '190px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px', backgroundColor: '#ffffff' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '0.35rem 0.45rem', width: '32px', textAlign: 'center' }}>✓</th>
                        <th style={{ padding: '0.35rem 0.45rem', textAlign: 'left', color: '#475569' }}>Item</th>
                        <th style={{ padding: '0.35rem 0.45rem', width: '75px', textAlign: 'right', color: '#475569' }}>Qtd</th>
                        <th style={{ padding: '0.35rem 0.45rem', width: '110px', textAlign: 'right', color: '#475569' }}>Unitário (R$)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buyItemsSelection.map(it => (
                        <tr key={it._rowKey} style={{ borderBottom: '1px solid #f1f5f9', opacity: it.selected ? 1 : 0.48 }}>
                          <td style={{ padding: '0.35rem 0.45rem', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={it.selected}
                              onChange={() => handleToggleBuyItem(it._rowKey)}
                              style={{ width: '15px', height: '15px', cursor: 'pointer' }}
                            />
                          </td>
                          <td style={{ padding: '0.35rem 0.45rem', fontWeight: 600, color: '#0f172a' }}>
                            {it.productName}
                          </td>
                          <td style={{ padding: '0.35rem 0.45rem', textAlign: 'right', color: '#0891b2', fontWeight: 700 }}>
                            {it.quantity} {it.unit || 'un'}
                          </td>
                          <td style={{ padding: '0.35rem 0.45rem', textAlign: 'right' }}>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              disabled={!it.selected}
                              placeholder="0,00"
                              value={it.unitPrice}
                              onChange={e => handleBuyItemUnitPriceChange(it._rowKey, e.target.value)}
                              style={{ width: '92px', padding: '0.25rem 0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', textAlign: 'right', fontSize: '0.78rem' }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {suppliers.length > 0 && (
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Cadastro (Opcional)</label>
                  <select
                    value={buyForm.supplierId}
                    onChange={(e) => {
                      const sup = suppliers.find(s => s.id === e.target.value);
                      setBuyForm(prev => ({
                        ...prev,
                        supplierId: e.target.value,
                        supplierName: sup ? sup.name : prev.supplierName,
                        deliveryDays: sup?.leadTime ? String(sup.leadTime) : prev.deliveryDays
                      }));
                    }}
                    style={styles.modalInput}
                  >
                    <option value="">Selecionar fornecedor cadastrado...</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={styles.formRow}>
                <div style={{ flex: 2 }}>
                  <label style={styles.formLabel}>Fornecedor *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nome do fornecedor..."
                    value={buyForm.supplierName}
                    onChange={e => setBuyForm(prev => ({ ...prev, supplierName: e.target.value }))}
                    style={styles.modalInput}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0,00"
                    value={buyForm.totalAmount}
                    onChange={e => setBuyForm(prev => ({ ...prev, totalAmount: e.target.value }))}
                    style={styles.modalInput}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Pagamento</label>
                  <select
                    value={buyForm.paymentMethod}
                    onChange={e => setBuyForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    style={styles.modalInput}
                  >
                    <option value="Boleto">Boleto</option>
                    <option value="PIX">PIX</option>
                    <option value="Cartão">Cartão</option>
                    <option value="Transferência">Transferência</option>
                    <option value="Dinheiro">Dinheiro</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Prazo (Dias)</label>
                  <input
                    type="number"
                    min="0"
                    value={buyForm.deliveryDays}
                    onChange={e => setBuyForm(prev => ({ ...prev, deliveryDays: e.target.value }))}
                    style={styles.modalInput}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Pedido</label>
                  <input
                    type="text"
                    placeholder="OC / NF..."
                    value={buyForm.purchaseOrderNumber}
                    onChange={e => setBuyForm(prev => ({ ...prev, purchaseOrderNumber: e.target.value }))}
                    style={styles.modalInput}
                  />
                </div>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.formLabel}>Observações</label>
                <textarea
                  rows={2}
                  placeholder="Link da compra, número do orçamento ou detalhes da entrega..."
                  value={buyForm.notes}
                  onChange={e => setBuyForm(prev => ({ ...prev, notes: e.target.value }))}
                  style={styles.modalTextarea}
                />
              </div>

              <div style={{ ...styles.modalActions, justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => handleSendToWebQuotation(buyingRequest)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.55rem 0.9rem',
                    borderRadius: '8px',
                    border: '1px solid #0284c7',
                    backgroundColor: '#f0f9ff',
                    color: '#0369a1',
                    fontSize: '0.82rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  <DollarSign size={14} />
                  <span>Cotar Fornecedores</span>
                </button>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setBuyingRequest(null)}
                    style={styles.modalCancelBtn}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    style={{ ...styles.modalSubmitBtn, backgroundColor: '#059669' }}
                  >
                    {actionLoading ? 'Salvando...' : 'Finalizar Compra'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORNECEDOR */}
      {showSupplierModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={20} color="#0891b2" />
                <h3 style={styles.modalTitle}>
                  {editingSupplier ? 'Editar Fornecedor' : 'Cadastrar Fornecedor'}
                </h3>
              </div>
              <button onClick={() => setShowSupplierModal(false)} style={styles.modalCloseBtn}>×</button>
            </div>

            <form onSubmit={handleSaveSupplier} style={styles.modalForm}>
              <div style={styles.formRow}>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Razão *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Razão social completa..." 
                    value={supplierForm.name} 
                    onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })} 
                    style={styles.modalInput} 
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Fantasia</label>
                  <input 
                    type="text" 
                    placeholder="Nome fantasia..." 
                    value={supplierForm.tradeName} 
                    onChange={e => setSupplierForm({ ...supplierForm, tradeName: e.target.value })} 
                    style={styles.modalInput} 
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>CNPJ *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="00.000.000/0001-00" 
                    value={supplierForm.cnpj} 
                    onChange={e => setSupplierForm({ ...supplierForm, cnpj: e.target.value })} 
                    style={styles.modalInput} 
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Telefone</label>
                  <input 
                    type="text" 
                    placeholder="(00) 00000-0000" 
                    value={supplierForm.phone} 
                    onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })} 
                    style={styles.modalInput} 
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Email</label>
                  <input 
                    type="email" 
                    placeholder="vendas@fornecedor.com" 
                    value={supplierForm.email} 
                    onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })} 
                    style={styles.modalInput} 
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Contato</label>
                  <input 
                    type="text" 
                    placeholder="Nome do vendedor/representante..." 
                    value={supplierForm.contactPerson} 
                    onChange={e => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })} 
                    style={styles.modalInput} 
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Prazo (Dias)</label>
                  <input 
                    type="number" 
                    placeholder="Ex: 3" 
                    value={supplierForm.leadTime} 
                    onChange={e => setSupplierForm({ ...supplierForm, leadTime: e.target.value })} 
                    style={styles.modalInput} 
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.formLabel}>Status</label>
                  <select 
                    value={supplierForm.status} 
                    onChange={e => setSupplierForm({ ...supplierForm, status: e.target.value })} 
                    style={styles.modalInput}
                  >
                    <option value="Homologado">Homologado</option>
                    <option value="Preferencial">Preferencial</option>
                    <option value="Em Análise">Em Análise</option>
                    <option value="Bloqueado">Bloqueado</option>
                  </select>
                </div>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.formLabel}>Endereço</label>
                <input 
                  type="text" 
                  placeholder="Rua, Número, Bairro, Cidade - UF" 
                  value={supplierForm.address} 
                  onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })} 
                  style={styles.modalInput} 
                />
              </div>

              <div style={styles.modalActions}>
                <button 
                  type="button" 
                  onClick={() => setShowSupplierModal(false)} 
                  style={styles.modalCancelBtn}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={actionLoading} 
                  style={styles.modalSubmitBtn}
                >
                  {actionLoading ? 'Salvando...' : editingSupplier ? 'Atualizar' : 'Cadastrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DETALHAMENTO DE RESERVAS POR SALÃO / TÉCNICA */}
      {showSalonModal && selectedItemBreakdown && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalContent, maxWidth: '620px' }}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Layers size={20} color="#b45309" />
                <h3 style={styles.modalTitle}>Detalhamento de Requisições Abertas</h3>
              </div>
              <button onClick={() => { setShowSalonModal(false); setSelectedItemBreakdown(null); }} style={styles.modalCloseBtn}>×</button>
            </div>

            <div style={{ padding: '1.25rem' }}>
              <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '0.85rem', marginBottom: '1rem' }}>
                <strong style={{ color: '#b45309', fontSize: '0.95rem' }}>{selectedItemBreakdown.name}</strong>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.35rem', fontSize: '0.82rem', color: '#92400e', flexWrap: 'wrap' }}>
                  <span>Físico: <strong>{selectedItemBreakdown.physicalStock} {selectedItemBreakdown.unit || 'un'}</strong></span>
                  <span>Reservado: <strong>{selectedItemBreakdown.committedStock} {selectedItemBreakdown.unit || 'un'}</strong></span>
                  <span>Disponível: <strong>{selectedItemBreakdown.availableStock} {selectedItemBreakdown.unit || 'un'}</strong></span>
                  <span>Mínimo: <strong>{selectedItemBreakdown.minStock} {selectedItemBreakdown.unit || 'un'}</strong></span>
                </div>
              </div>

              <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                Requisições que Comprometeram o Estoque:
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
                {selectedItemBreakdown.salonBreakdown.map((req, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <strong style={{ color: 'var(--primary-color)', fontSize: '0.85rem' }}>{req.code}</strong>
                        <span style={{ fontSize: '0.75rem', backgroundColor: '#e0f2fe', color: '#0369a1', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: '700' }}>
                          📍 {req.salon}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        Solicitante: <strong>{req.requestedBy}</strong> | Destino: <strong>{req.patient}</strong>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                        Data: {req.createdAt ? new Date(req.createdAt).toLocaleString('pt-BR') : '-'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#b45309' }}>
                        {req.qty} {req.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => { setShowSalonModal(false); setSelectedItemBreakdown(null); }}
                  style={styles.primaryBtn}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: HISTÓRICO DE PREÇOS E AUDITORIA DO INSUMO */}
      {showPriceHistoryModal && (
        <PriceHistoryModal
          isOpen={showPriceHistoryModal}
          onClose={() => setShowPriceHistoryModal(false)}
          item={selectedItemForPriceHistory}
          purchases={purchases}
        />
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '1.5rem',
    maxWidth: '1280px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem'
  },
  alertToast: {
    position: 'fixed',
    top: '20px',
    right: '20px',
    color: '#fff',
    padding: '0.85rem 1.25rem',
    borderRadius: '10px',
    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.15)',
    zIndex: 9999,
    fontSize: '0.875rem',
    fontWeight: '600',
    animation: 'slideIn 0.3s ease-out'
  },
  heroSection: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
    backgroundColor: '#fff',
    padding: '1.5rem',
    borderRadius: '16px',
    border: '1px solid var(--border-color)',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
    flexWrap: 'wrap',
    gap: '1.25rem'
  },
  heroLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem'
  },
  heroIconBadge: {
    width: '56px',
    height: '56px',
    borderRadius: '14px',
    background: 'linear-gradient(135deg, #0891b2 0%, #0284c7 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 16px rgba(8, 145, 178, 0.25)',
    flexShrink: 0
  },
  heroTitle: {
    fontSize: '1.6rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
    margin: 0
  },
  heroSubtitle: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    margin: '0.35rem 0 0 0',
    maxWidth: '600px'
  },
  heroActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap'
  },
  primaryBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#0891b2',
    color: '#fff',
    border: 'none',
    padding: '0.75rem 1.25rem',
    borderRadius: '10px',
    fontWeight: '600',
    fontSize: '0.9rem',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(8, 145, 178, 0.25)',
    transition: 'all 0.15s ease'
  },
  batchBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    backgroundColor: '#fef2f2',
    color: '#ef4444',
    border: '1px solid #fecaca',
    padding: '0.75rem 1.15rem',
    borderRadius: '10px',
    fontWeight: '700',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  tabsWrapper: {
    display: 'flex',
    gap: '0.25rem',
    borderBottom: '2px solid var(--border-color)',
    paddingBottom: '2px',
    flexWrap: 'wrap'
  },
  tabBtn: {
    background: 'none',
    border: 'none',
    padding: '0.75rem 1.25rem',
    fontSize: '0.875rem',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    marginBottom: '-2px',
    transition: 'all 0.15s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem'
  },
  badgeDanger: {
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '0.1rem 0.45rem',
    borderRadius: '10px',
    backgroundColor: '#ef4444',
    color: '#fff'
  },
  badgeWarning: {
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '0.1rem 0.45rem',
    borderRadius: '10px',
    backgroundColor: '#f59e0b',
    color: '#fff'
  },
  badgeInfo: {
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '0.1rem 0.45rem',
    borderRadius: '10px',
    backgroundColor: '#0284c7',
    color: '#fff'
  },
  badgeNeutral: {
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '0.1rem 0.45rem',
    borderRadius: '10px',
    backgroundColor: '#f3f4f6',
    color: 'var(--text-secondary)'
  },
  repositionMetricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '0.75rem'
  },
  repositionMetricCard: {
    backgroundColor: '#fff',
    padding: '1rem 1.25rem',
    borderRadius: '12px',
    border: '1px solid var(--border-color)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  metricLabel: {
    fontSize: '0.78rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase'
  },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: '#fff',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    border: '1px solid var(--border-color)',
    flexWrap: 'wrap'
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#f9fafb',
    padding: '0.45rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    flex: '1 1 250px'
  },
  searchInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    width: '100%',
    fontSize: '0.85rem',
    color: 'var(--text-primary)'
  },
  clearSearchBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.1rem',
    cursor: 'pointer',
    color: 'var(--text-secondary)'
  },
  selectInput: {
    padding: '0.45rem 0.65rem',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    backgroundColor: '#fff',
    fontSize: '0.82rem',
    color: 'var(--text-primary)',
    cursor: 'pointer'
  },
  refreshBtn: {
    padding: '0.5rem',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    backgroundColor: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#64748b'
  },
  segmentedToggle: {
    display: 'inline-flex',
    backgroundColor: '#f1f5f9',
    padding: '3px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0'
  },
  segmentedBtn: {
    border: 'none',
    padding: '0.35rem 0.75rem',
    borderRadius: '6px',
    fontSize: '0.78rem',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  viewModeToggle: {
    display: 'inline-flex',
    backgroundColor: '#f1f5f9',
    padding: '3px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    gap: '2px'
  },
  viewModeBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    border: 'none',
    padding: '0.35rem 0.65rem',
    borderRadius: '6px',
    fontSize: '0.78rem',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  tableCard: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    border: '1px solid var(--border-color)',
    overflowX: 'auto',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left'
  },
  theadRow: {
    backgroundColor: '#f9fafb',
    borderBottom: '1px solid #e5e7eb'
  },
  th: {
    padding: '0.75rem 1rem',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--text-secondary)'
  },
  tr: {
    borderBottom: '1px solid #f3f4f6',
    transition: 'background-color 0.15s ease'
  },
  td: {
    padding: '0.75rem 1rem',
    fontSize: '0.85rem',
    verticalAlign: 'middle'
  },
  categoryBadge: {
    fontSize: '0.72rem',
    fontWeight: '600',
    backgroundColor: '#f3f4f6',
    color: 'var(--text-primary)',
    padding: '0.15rem 0.5rem',
    borderRadius: '6px',
    display: 'inline-block'
  },
  stockStatusBadge: {
    fontSize: '0.78rem',
    fontWeight: '700',
    padding: '0.2rem 0.55rem',
    borderRadius: '6px',
    border: '1px solid',
    display: 'inline-block'
  },
  leadTimeBadge: {
    fontSize: '0.75rem',
    fontWeight: '600',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem'
  },
  quickOrderBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: '#0891b2',
    color: '#fff',
    border: 'none',
    padding: '0.35rem 0.75rem',
    borderRadius: '6px',
    fontWeight: '600',
    fontSize: '0.78rem',
    cursor: 'pointer'
  },
  listCard: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '1.25rem',
    border: '1px solid var(--border-color)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  statusBadge: {
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.2rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid transparent',
    display: 'inline-block',
    whiteSpace: 'nowrap'
  },
  urgentMiniBadge: {
    fontSize: '0.68rem',
    fontWeight: '800',
    backgroundColor: '#fef2f2',
    color: '#ef4444',
    border: '1px solid #fecaca',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px'
  },
  compactItemPill: {
    fontSize: '0.75rem',
    padding: '0.15rem 0.5rem',
    backgroundColor: '#f1f5f9',
    color: '#334155',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    whiteSpace: 'nowrap'
  },
  compactMorePill: {
    fontSize: '0.72rem',
    padding: '0.15rem 0.45rem',
    backgroundColor: '#ecfeff',
    color: '#0891b2',
    borderRadius: '6px',
    border: '1px solid #cffafe',
    fontWeight: '700',
    cursor: 'pointer'
  },
  actionIconBtn: {
    background: 'none',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    padding: '0.35rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease'
  },
  normalCardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '1rem'
  },
  normalCard: {
    backgroundColor: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '1.1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    transition: 'transform 0.15s ease, box-shadow 0.15s ease'
  },
  cardItemRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.78rem',
    backgroundColor: '#f8fafc',
    padding: '0.25rem 0.5rem',
    borderRadius: '4px'
  },
  cardDetailBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.35rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #cffafe',
    backgroundColor: '#ecfeff',
    color: '#0891b2',
    fontWeight: '700',
    fontSize: '0.75rem',
    cursor: 'pointer'
  },
  cardEditBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.35rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #fed7aa',
    backgroundColor: '#fffbeb',
    color: '#d97706',
    fontWeight: '700',
    fontSize: '0.75rem',
    cursor: 'pointer'
  },
  cardDeleteBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.35rem 0.55rem',
    borderRadius: '6px',
    border: '1px solid #fecaca',
    backgroundColor: '#fef2f2',
    color: '#ef4444',
    fontWeight: '700',
    fontSize: '0.75rem',
    cursor: 'pointer'
  },
  extendedCard: {
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  timelineWrapper: {
    position: 'relative',
    marginTop: '0.5rem',
    paddingTop: '0.5rem'
  },
  timelineTrack: {
    position: 'absolute',
    top: '18px',
    left: '5%',
    right: '5%',
    height: '2px',
    backgroundColor: '#e2e8f0',
    zIndex: 1
  },
  timelineNode: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: '700',
    position: 'relative',
    zIndex: 2
  },
  approvalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    backgroundColor: '#f9fafb',
    borderRadius: '10px',
    border: '1px solid #e5e7eb',
    gap: '1rem',
    flexWrap: 'wrap'
  },
  approveBtn: {
    backgroundColor: '#10b981',
    color: '#fff',
    border: 'none',
    padding: '0.45rem 0.85rem',
    borderRadius: '6px',
    fontSize: '0.82rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  rejectBtn: {
    backgroundColor: '#fff',
    color: '#ef4444',
    border: '1px solid #fecaca',
    padding: '0.45rem 0.85rem',
    borderRadius: '6px',
    fontSize: '0.82rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  cardActionBtn: {
    background: 'none',
    border: 'none',
    padding: '0.25rem',
    cursor: 'pointer',
    color: 'var(--text-secondary)'
  },
  emptyState: {
    textAlign: 'center',
    padding: '3rem 1.5rem',
    backgroundColor: '#fff',
    borderRadius: '12px',
    border: '1px dashed #d1d5db'
  },
  noDataText: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    textAlign: 'center',
    margin: '1.5rem 0'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '1rem'
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '560px',
    maxHeight: '90vh',
    overflowY: 'auto',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #f3f4f6'
  },
  modalTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    margin: 0
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    lineHeight: 1
  },
  modalForm: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem'
  },
  formRow: {
    display: 'flex',
    gap: '0.75rem'
  },
  formLabel: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--text-secondary)'
  },
  modalInput: {
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '0.85rem',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box'
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.65rem',
    paddingTop: '0.5rem',
    borderTop: '1px solid #f3f4f6'
  },
  modalCancelBtn: {
    padding: '0.55rem 1.15rem',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    backgroundColor: '#fff',
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    cursor: 'pointer'
  },
  modalSubmitBtn: {
    padding: '0.55rem 1.35rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0891b2',
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#fff',
    cursor: 'pointer'
  }
};
