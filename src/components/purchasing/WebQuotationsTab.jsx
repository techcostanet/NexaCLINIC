import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, Search, Building2, Clock, Copy, Send, Check, Eye, Trash2, Award, 
  FileText, Package, Filter, X, Share2, ChevronDown, CheckSquare,
  Square, Sparkles, TrendingDown, BarChart3, Edit2, ShoppingBag, Mail, Layers, Edit
} from 'lucide-react';
import { dbService } from '../../firebase';
import { generateQuoteToken, generateQuotationCode, generatePurchaseOrderCode, consolidateApprovedPurchaseItems } from '../../services/firebase/purchasingService';
import PurchaseOrderModal from './PurchaseOrderModal';
import PriceHistoryModal from './PriceHistoryModal';

const normalizeText = (str) => {
  return (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
};

export default function WebQuotationsTab({ 
  currentUser, 
  activeUnitId, 
  inventoryItems = [], 
  suppliers = [],
  requisitions = [],
  stockConnected = false,
  approvedRequests = [],
  initialDraftRequests = [],
  initialDraftRequest = null,
  onClearInitialDraft = null,
  onDirectBuyRequest = null,
  onViewRequestDetails = null,
  onAlterOrder = null,
  onPurchasesUpdated = null,
  onUpdateStock
}) {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Selected Quotation for Comparison / Details
  const [activeQuotation, setActiveQuotation] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [showComparisonModal, setShowComparisonModal] = useState(false);

  // Homologation State
  const [homologationMode, setHomologationMode] = useState('split'); // 'single' | 'split'
  const [selectedSingleSupplierId, setSelectedSingleSupplierId] = useState('');
  const [itemSplitAwards, setItemSplitAwards] = useState({}); // itemId -> supplierId
  const [actionLoading, setActionLoading] = useState(false);

  // Quotation Form State (Create / Edit / Duplicate)
  const [showNewModal, setShowNewModal] = useState(false);
  const [editingQuotationId, setEditingQuotationId] = useState(null);
  const [newQuoteForm, setNewQuoteForm] = useState({
    title: '',
    deadline: '',
    notes: '',
    items: [],
    selectedSuppliers: [],
    linkedPurchaseIds: []
  });

  // Extend Deadline Modal State
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [quotationToExtend, setQuotationToExtend] = useState(null);
  const [extendDeadlineDate, setExtendDeadlineDate] = useState('');
  const [extendNotes, setExtendNotes] = useState('');

  // Product Autocomplete & Supplier Search States
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');
  const [showCustomItemInput, setShowCustomItemInput] = useState(false);
  const [customItemForm, setCustomItemForm] = useState({
    productName: '',
    quantity: 1,
    unit: 'un',
    specification: ''
  });

  const productSearchRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (productSearchRef.current && !productSearchRef.current.contains(event.target)) {
        setIsProductDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Share Links Modal
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedQuotationForShare, setSelectedQuotationForShare] = useState(null);
  const [copiedToken, setCopiedToken] = useState(null);
  const [sendingReminderKey, setSendingReminderKey] = useState('');

  // Approved Orders Batch Consolidation Selection (Ideia 3)
  const [selectedApprovedIds, setSelectedApprovedIds] = useState([]);

  // PO / Order View Modal
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderToView, setOrderToView] = useState(null);

  // Price History Modal
  const [showPriceHistoryModal, setShowPriceHistoryModal] = useState(false);
  const [selectedItemForPriceHistory, setSelectedItemForPriceHistory] = useState(null);

  useEffect(() => {
    loadQuotations();
  }, []);

  const openQuotationFromRequests = (reqOrList) => {
    const reqList = Array.isArray(reqOrList) ? reqOrList.filter(Boolean) : [reqOrList].filter(Boolean);
    if (reqList.length === 0) return;

    setEditingQuotationId(null);
    const nextCode = generateQuotationCode(quotations.length);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 3);
    tomorrow.setHours(18, 0, 0, 0);
    const formattedDeadline = tomorrow.toISOString().slice(0, 16);

    const { items: consolidatedItems, linkedPurchaseIds, codes } = consolidateApprovedPurchaseItems(reqList);
    const firstReq = reqList[0];
    const titleLabel = reqList.length > 1
      ? `Consolidada ${codes.join(' + ')}`
      : `Cotação #${firstReq.code || nextCode}${firstReq.sector ? ` (${firstReq.sector})` : ''}`;

    const combinedNotes = reqList.length > 1
      ? `Consolidada (${codes.join(', ')}). Frete CIF prioritário. Pagamento via Boleto 28 dias.`
      : (firstReq.justification || 'Frete CIF prioritário. Pagamento via Boleto 28 dias.');

    setProductSearchQuery('');
    setIsProductDropdownOpen(false);
    setSupplierSearchQuery('');
    setShowCustomItemInput(!stockConnected);
    setCustomItemForm({ productName: '', quantity: 1, unit: 'un', specification: '' });

    setNewQuoteForm({
      code: nextCode,
      title: titleLabel,
      deadline: formattedDeadline,
      notes: combinedNotes,
      items: consolidatedItems.map((it, idx) => ({
        id: it.id || `req_it_${idx}_${Date.now()}`,
        productId: it.productId || 'custom_' + Date.now() + idx,
        productName: it.productName,
        quantity: parseFloat(it.quantity) || 1,
        unit: it.unit || 'un',
        specification: it.specification || '',
        lastPricePaid: parseFloat(it.lastPricePaid) || 0
      })),
      selectedSuppliers: sortedSuppliers.slice(0, 4).map(s => ({
        supplierId: s.id,
        name: s.name,
        tradeName: s.tradeName || s.name,
        cnpj: s.cnpj || '',
        contactPerson: s.contactPerson || '',
        phone: s.phone || '',
        email: s.email || '',
        token: generateQuoteToken(),
        status: 'Pendente'
      })),
      linkedPurchaseIds
    });
    setSelectedApprovedIds([]);
    setShowNewModal(true);
  };

  const openQuotationFromRequest = (req) => openQuotationFromRequests(req ? [req] : []);

  useEffect(() => {
    const incomingList = Array.isArray(initialDraftRequests) && initialDraftRequests.length > 0
      ? initialDraftRequests
      : (initialDraftRequest ? [initialDraftRequest] : []);

    if (incomingList.length > 0) {
      openQuotationFromRequests(incomingList);
      if (typeof onClearInitialDraft === 'function') {
        onClearInitialDraft();
      }
    }
  }, [initialDraftRequest, initialDraftRequests]);

  const loadQuotations = async () => {
    setLoading(true);
    try {
      const list = await dbService.getWebQuotations();
      setQuotations(list || []);
    } catch (err) {
      console.error('Erro ao carregar cotações:', err);
    } finally {
      setLoading(false);
    }
  };

  // Economia Global (Saving) acumulada nas cotações homologadas
  const totalGlobalSavings = useMemo(() => {
    return quotations.reduce((acc, q) => acc + (parseFloat(q.totalSavingsAmount) || 0), 0);
  }, [quotations]);

  // Itens de Estoque estritamente em Ordem Alfabética
  const sortedInventoryItems = useMemo(() => {
    if (!Array.isArray(inventoryItems)) return [];
    return [...inventoryItems].sort((a, b) => 
      (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' })
    );
  }, [inventoryItems]);

  // Filtro Dinâmico por Digitação para Insumos na Cotação
  const filteredQuoteInventoryItems = useMemo(() => {
    const query = normalizeText(productSearchQuery);
    if (!query) {
      return sortedInventoryItems.slice(0, 50);
    }

    const matches = sortedInventoryItems.filter(item => {
      const name = normalizeText(item.name);
      const code = normalizeText(item.code);
      const category = normalizeText(item.category);
      const subgroup = normalizeText(item.subgroup);
      const barcode = normalizeText(item.barcode);
      return name.includes(query) || code.includes(query) || category.includes(query) || subgroup.includes(query) || barcode.includes(query);
    });

    return matches.sort((a, b) => {
      const aStarts = normalizeText(a.name).startsWith(query);
      const bStarts = normalizeText(b.name).startsWith(query);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' });
    }).slice(0, 60);
  }, [sortedInventoryItems, productSearchQuery]);

  // Fornecedores em Ordem Alfabética e com Filtro de Busca
  const sortedSuppliers = useMemo(() => {
    if (!Array.isArray(suppliers)) return [];
    return [...suppliers].sort((a, b) => 
      (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' })
    );
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    const query = normalizeText(supplierSearchQuery);
    if (!query) return sortedSuppliers;

    return sortedSuppliers.filter(s => {
      const name = normalizeText(s.name);
      const trade = normalizeText(s.tradeName);
      const cnpj = normalizeText(s.cnpj);
      const email = normalizeText(s.email);
      const phone = normalizeText(s.phone);
      const contact = normalizeText(s.contactPerson);
      return name.includes(query) || trade.includes(query) || cnpj.includes(query) || email.includes(query) || phone.includes(query) || contact.includes(query);
    });
  }, [sortedSuppliers, supplierSearchQuery]);

  const handleOpenComparison = async (quote) => {
    setActiveQuotation(quote);
    setShowComparisonModal(true);
    setLoadingResponses(true);
    try {
      const respList = await dbService.getQuoteResponses(quote.id);
      setResponses(respList || []);

      // Auto-calculate default lowest-price split
      const autoSplits = {};
      (quote.items || []).forEach(it => {
        let lowestPrice = Infinity;
        let bestSupplierId = null;

        (respList || []).forEach(r => {
          const matchingOffer = (r.items || []).find(oi => oi.itemId === it.id);
          if (matchingOffer && matchingOffer.available && matchingOffer.unitPrice > 0) {
            if (matchingOffer.unitPrice < lowestPrice) {
              lowestPrice = matchingOffer.unitPrice;
              bestSupplierId = r.supplierId || r.supplierName;
            }
          }
        });

        if (bestSupplierId) {
          autoSplits[it.id] = bestSupplierId;
        }
      });

      setItemSplitAwards(quote.winningSplits || autoSplits);
      setSelectedSingleSupplierId(quote.winningSupplierId || (respList[0]?.supplierId || respList[0]?.supplierName || ''));
    } catch (err) {
      console.error('Erro ao carregar propostas da cotação:', err);
    } finally {
      setLoadingResponses(false);
    }
  };

  // Open New Quotation Modal
  const handleOpenNewModal = () => {
    setEditingQuotationId(null);
    const nextCode = generateQuotationCode(quotations.length);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 3);
    tomorrow.setHours(18, 0, 0, 0);

    const formattedDeadline = tomorrow.toISOString().slice(0, 16);

    setProductSearchQuery('');
    setIsProductDropdownOpen(false);
    setSupplierSearchQuery('');
    setShowCustomItemInput(false);
    setCustomItemForm({ productName: '', quantity: 1, unit: 'un', specification: '' });

    setNewQuoteForm({
      code: nextCode,
      title: `Cotação de Insumos #${nextCode}`,
      deadline: formattedDeadline,
      notes: 'Frete CIF prioritário. Pagamento via Boleto 28 dias. Enviar Registro ANVISA para insumos estéreis.',
      items: [],
      linkedPurchaseIds: [],
      selectedSuppliers: sortedSuppliers.slice(0, 4).map(s => ({
        supplierId: s.id,
        name: s.name,
        tradeName: s.tradeName || s.name,
        cnpj: s.cnpj || '',
        contactPerson: s.contactPerson || '',
        phone: s.phone || '',
        email: s.email || '',
        token: generateQuoteToken(),
        status: 'Pendente'
      }))
    });
    setShowCustomItemInput(!stockConnected);
    setShowNewModal(true);
  };

  // Edit Quotation (CRUD - Update)
  const handleEditQuotation = (q) => {
    setEditingQuotationId(q.id);
    setProductSearchQuery('');
    setIsProductDropdownOpen(false);
    setSupplierSearchQuery('');
    setShowCustomItemInput(false);
    setCustomItemForm({ productName: '', quantity: 1, unit: 'un', specification: '' });

    setNewQuoteForm({
      code: q.code,
      title: q.title || '',
      deadline: q.deadline ? (q.deadline.includes('T') ? q.deadline.slice(0, 16) : q.deadline) : '',
      notes: q.notes || '',
      items: (q.items || []).map(i => ({ ...i })),
      linkedPurchaseIds: Array.isArray(q.linkedPurchaseIds) ? q.linkedPurchaseIds : [],
      selectedSuppliers: (q.suppliers || []).map(s => ({
        supplierId: s.supplierId,
        name: s.name,
        tradeName: s.tradeName || s.name,
        cnpj: s.cnpj || '',
        contactPerson: s.contactPerson || '',
        phone: s.phone || '',
        email: s.email || '',
        token: s.token || generateQuoteToken(),
        status: s.status || 'Pendente'
      }))
    });
    setShowNewModal(true);
  };

  // Duplicate Quotation (CRUD - Duplicate)
  const handleDuplicateQuotation = (q) => {
    setEditingQuotationId(null);
    setProductSearchQuery('');
    setIsProductDropdownOpen(false);
    setSupplierSearchQuery('');
    setShowCustomItemInput(false);
    setCustomItemForm({ productName: '', quantity: 1, unit: 'un', specification: '' });

    const nextCode = generateQuotationCode(quotations.length);
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 3);
    futureDate.setHours(18, 0, 0, 0);
    const formattedDeadline = futureDate.toISOString().slice(0, 16);

    const clonedItems = (q.items || []).map(i => ({
      id: 'item_' + Date.now() + Math.random().toString(36).substring(2, 6),
      productId: i.productId,
      productName: i.productName,
      quantity: i.quantity || 1,
      unit: i.unit || 'un',
      specification: i.specification || '',
      lastPricePaid: i.lastPricePaid || 0
    }));

    const clonedSuppliers = (q.suppliers || []).map(s => ({
      supplierId: s.supplierId,
      name: s.name,
      tradeName: s.tradeName || s.name,
      cnpj: s.cnpj || '',
      contactPerson: s.contactPerson || '',
      phone: s.phone || '',
      email: s.email || '',
      token: generateQuoteToken(),
      status: 'Pendente'
    }));

    setNewQuoteForm({
      code: nextCode,
      title: `${q.title} (Cópia)`,
      deadline: formattedDeadline,
      notes: q.notes ? `[Cópia de ${q.code}] ${q.notes}` : `Cópia baseada na cotação ${q.code}`,
      items: clonedItems,
      selectedSuppliers: clonedSuppliers
    });

    setShowNewModal(true);
  };

  // Delete Quotation (CRUD - Delete)
  const handleDeleteQuotation = async (q) => {
    if (!window.confirm(`Deseja realmente excluir a cotação ${q.code} - "${q.title}"?\nEsta ação removerá a cotação e não poderá ser desfeita.`)) {
      return;
    }

    setActionLoading(true);
    try {
      await dbService.deleteWebQuotation(q.id);
      await loadQuotations();
      alert(`Cotação ${q.code} excluída com sucesso.`);
    } catch (err) {
      console.error('Erro ao excluir cotação:', err);
      alert('Erro ao excluir cotação. Tente novamente.');
    } finally {
      setActionLoading(false);
    }
  };

  // Open Extend Deadline Modal
  const handleOpenExtendModal = (q) => {
    setQuotationToExtend(q);
    setExtendNotes('');

    const baseDate = q.deadline && new Date(q.deadline) > new Date()
      ? new Date(q.deadline)
      : new Date();

    baseDate.setDate(baseDate.getDate() + 3);
    baseDate.setHours(18, 0, 0, 0);

    setExtendDeadlineDate(baseDate.toISOString().slice(0, 16));
    setShowExtendModal(true);
  };

  const handleQuickExtendDays = (days) => {
    const baseDate = quotationToExtend?.deadline && new Date(quotationToExtend.deadline) > new Date()
      ? new Date(quotationToExtend.deadline)
      : new Date();

    baseDate.setDate(baseDate.getDate() + days);
    baseDate.setHours(18, 0, 0, 0);
    setExtendDeadlineDate(baseDate.toISOString().slice(0, 16));
  };

  const handleQuickExtendHours = (hours) => {
    const baseDate = quotationToExtend?.deadline && new Date(quotationToExtend.deadline) > new Date()
      ? new Date(quotationToExtend.deadline)
      : new Date();

    baseDate.setHours(baseDate.getHours() + hours);
    setExtendDeadlineDate(baseDate.toISOString().slice(0, 16));
  };

  // Save Extended Deadline
  const handleSaveExtendDeadline = async (e) => {
    e.preventDefault();
    if (!quotationToExtend || !extendDeadlineDate) return;

    setActionLoading(true);
    try {
      await dbService.extendWebQuotationDeadline(quotationToExtend.id, extendDeadlineDate, extendNotes);
      setShowExtendModal(false);
      setQuotationToExtend(null);
      await loadQuotations();
      alert(`Prazo da cotação ${quotationToExtend.code} prorrogado com sucesso!`);
    } catch (err) {
      console.error('Erro ao prorrogar prazo:', err);
      alert('Erro ao prorrogar prazo da cotação.');
    } finally {
      setActionLoading(false);
    }
  };

  // Add Item to Quotation
  const handleAddItemToQuote = (stockItem) => {
    const exists = newQuoteForm.items.some(i => i.productId === stockItem.id);
    if (exists) {
      alert(`O insumo "${stockItem.name}" já está na cesta da cotação.`);
      setProductSearchQuery('');
      setIsProductDropdownOpen(false);
      return;
    }

    const newItem = {
      id: 'item_' + Date.now() + Math.random().toString(36).substr(2, 4),
      productId: stockItem.id,
      productName: stockItem.name,
      quantity: Math.max(1, (parseFloat(stockItem.idealStock) || 20) - (parseFloat(stockItem.currentStock) || 0)),
      unit: stockItem.unit || 'un',
      specification: stockItem.specification || stockItem.category || '',
      lastPricePaid: parseFloat(stockItem.lastPrice || stockItem.averageCost) || 0
    };

    setNewQuoteForm(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));

    setProductSearchQuery('');
    setIsProductDropdownOpen(false);
  };

  // Add Custom Item (Unlisted) to Quotation
  const handleAddCustomItem = () => {
    if (!customItemForm.productName.trim()) {
      alert('Informe o nome do insumo.');
      return;
    }
    const qty = parseInt(customItemForm.quantity) || 1;
    if (qty <= 0) {
      alert('A quantidade deve ser maior que zero.');
      return;
    }

    const newItem = {
      id: 'item_' + Date.now() + Math.random().toString(36).substr(2, 4),
      productId: 'custom_' + Date.now(),
      productName: customItemForm.productName.trim(),
      quantity: qty,
      unit: customItemForm.unit.trim() || 'un',
      specification: customItemForm.specification.trim(),
      lastPricePaid: 0
    };

    setNewQuoteForm(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));

    setCustomItemForm({ productName: '', quantity: 1, unit: 'un', specification: '' });
    setShowCustomItemInput(false);
  };

  // Import Critical Items from Stock
  const handleImportCriticalStock = () => {
    const critical = sortedInventoryItems.filter(item => {
      const curr = parseFloat(item.currentStock) || 0;
      const min = parseFloat(item.minStock) || 0;
      return curr <= min;
    });

    if (critical.length === 0) {
      alert('Nenhum item do estoque está abaixo do nível mínimo no momento.');
      return;
    }

    const itemsToAdd = critical.map(item => ({
      id: 'item_' + Date.now() + Math.random().toString(36).substr(2, 4),
      productId: item.id,
      productName: item.name,
      quantity: Math.max(10, Math.round(((parseFloat(item.minStock) || 10) * 2) - (parseFloat(item.currentStock) || 0))),
      unit: item.unit || 'un',
      specification: item.category || '',
      lastPricePaid: parseFloat(item.lastPrice || item.averageCost) || 0
    }));

    setNewQuoteForm(prev => ({
      ...prev,
      items: [...prev.items, ...itemsToAdd.filter(na => !prev.items.some(ex => ex.productId === na.productId))]
    }));
  };

  const handleImportApprovedRequest = (reqId) => {
    if (!reqId) return;
    const req = (approvedRequests || []).find(r => r.id === reqId);
    if (!req) return;
    const reqItems = (req.items && Array.isArray(req.items) && req.items.length > 0)
      ? req.items
      : [{
          id: 'req_item_1',
          productId: req.productId || 'livre',
          productName: req.productName || 'Item Solicitado',
          quantity: req.quantity || 1,
          unit: req.unit || 'un',
          specification: req.justification || ''
        }];

    setNewQuoteForm(prev => {
      const existingNames = new Set(prev.items.map(i => normalizeText(i.productName)));
      const nextItems = reqItems
        .filter(it => !existingNames.has(normalizeText(it.productName)))
        .map((it, idx) => ({
          id: it.id || `req_${req.id}_${idx}_${Date.now()}`,
          productId: it.productId || `custom_${Date.now()}_${idx}`,
          productName: it.productName,
          quantity: parseFloat(it.quantity) || 1,
          unit: it.unit || 'un',
          specification: it.specification || '',
          lastPricePaid: 0
        }));
      const prevLinked = Array.isArray(prev.linkedPurchaseIds) ? prev.linkedPurchaseIds : [];
      const nextLinked = prevLinked.includes(req.id) ? prevLinked : [...prevLinked, req.id];
      return {
        ...prev,
        items: [...prev.items, ...nextItems],
        linkedPurchaseIds: nextLinked
      };
    });
  };

  // Remove Item from Quote Form
  const handleRemoveItemFromQuote = (itemId) => {
    setNewQuoteForm(prev => ({
      ...prev,
      items: prev.items.filter(i => i.id !== itemId)
    }));
  };

  // Update Item in Quote Form
  const handleUpdateQuoteItem = (itemId, field, value) => {
    setNewQuoteForm(prev => ({
      ...prev,
      items: prev.items.map(i => i.id === itemId ? { ...i, [field]: value } : i)
    }));
  };

  // Toggle Supplier in Quote Form
  const handleToggleSupplier = (supplier) => {
    const isSelected = newQuoteForm.selectedSuppliers.some(s => s.supplierId === supplier.id);
    if (isSelected) {
      setNewQuoteForm(prev => ({
        ...prev,
        selectedSuppliers: prev.selectedSuppliers.filter(s => s.supplierId !== supplier.id)
      }));
    } else {
      setNewQuoteForm(prev => ({
        ...prev,
        selectedSuppliers: [
          ...prev.selectedSuppliers,
          {
            supplierId: supplier.id,
            name: supplier.name,
            tradeName: supplier.tradeName || supplier.name,
            cnpj: supplier.cnpj || '',
            contactPerson: supplier.contactPerson || '',
            phone: supplier.phone || '',
            email: supplier.email || '',
            token: generateQuoteToken(),
            status: 'Pendente'
          }
        ]
      }));
    }
  };

  // Select All Filtered Suppliers
  const handleSelectAllSuppliers = () => {
    const toAdd = filteredSuppliers.map(supplier => ({
      supplierId: supplier.id,
      name: supplier.name,
      tradeName: supplier.tradeName || supplier.name,
      cnpj: supplier.cnpj || '',
      contactPerson: supplier.contactPerson || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      token: generateQuoteToken(),
      status: 'Pendente'
    }));

    setNewQuoteForm(prev => {
      const existingIds = new Set(prev.selectedSuppliers.map(s => s.supplierId));
      const newOnly = toAdd.filter(s => !existingIds.has(s.supplierId));
      return {
        ...prev,
        selectedSuppliers: [...prev.selectedSuppliers, ...newOnly]
      };
    });
  };

  // Deselect All Filtered Suppliers
  const handleDeselectAllSuppliers = () => {
    const removeIds = new Set(filteredSuppliers.map(s => s.id));
    setNewQuoteForm(prev => ({
      ...prev,
      selectedSuppliers: prev.selectedSuppliers.filter(s => !removeIds.has(s.supplierId))
    }));
  };

  // Save / Publish Quotation (Create or Update)
  const handleSaveQuotation = async (e) => {
    e.preventDefault();
    if (newQuoteForm.items.length === 0) {
      alert('Adicione pelo menos um item à cotação.');
      return;
    }
    if (newQuoteForm.selectedSuppliers.length === 0) {
      alert('Selecione pelo menos um fornecedor para enviar a cotação.');
      return;
    }

    setActionLoading(true);
    try {
      const payload = {
        code: newQuoteForm.code || generateQuotationCode(quotations.length),
        title: newQuoteForm.title,
        unitId: activeUnitId || 'geral',
        unit: activeUnitId === 'betim' ? 'Betim' : activeUnitId === 'taguatinga' ? 'Taguatinga' : 'Geral',
        buyerName: currentUser?.name || 'Comprador Nex-Ai CLINIC',
        buyerEmail: currentUser?.email || '',
        deadline: newQuoteForm.deadline,
        notes: newQuoteForm.notes,
        items: newQuoteForm.items,
        suppliers: newQuoteForm.selectedSuppliers,
        linkedPurchaseIds: Array.isArray(newQuoteForm.linkedPurchaseIds) ? newQuoteForm.linkedPurchaseIds : []
      };

      if (editingQuotationId) {
        await dbService.updateWebQuotation(editingQuotationId, payload);
        setShowNewModal(false);
        setEditingQuotationId(null);
        await loadQuotations();
        alert(`Cotação ${payload.code} atualizada com sucesso!`);
      } else {
        payload.status = 'Aberta';
        const created = await dbService.createWebQuotation(payload);
        setShowNewModal(false);
        await loadQuotations();

        // Open share modal immediately
        setSelectedQuotationForShare(created);
        setShowShareModal(true);
      }
    } catch (err) {
      console.error('Erro ao salvar cotação:', err);
      alert('Erro ao salvar cotação. Tente novamente.');
    } finally {
      setActionLoading(false);
    }
  };

  // Copy Link to Clipboard
  const handleCopyLink = (token) => {
    const portalUrl = `${window.location.origin}/?token=${token}`;
    navigator.clipboard.writeText(portalUrl);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 3000);
  };

  // WhatsApp Share Dispatch
  const handleSendWhatsApp = (supplier, quote) => {
    const portalUrl = `${window.location.origin}/?token=${supplier.token}`;
    const cleanPhone = (supplier.phone || '').replace(/\D/g, '');
    const deadlineFormatted = new Date(quote.deadline).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    
    const text = `Olá, *${supplier.contactPerson || supplier.name}*!\n\nA *Nex-Ai CLINIC (${quote.unit})* abriu a Cotação *#${quote.code}* com ${quote.items.length} itens.\n\nPor favor, acesse o link seguro abaixo para digitar seus preços, prazos e condições comerciais até *${deadlineFormatted}*:\n🔗 ${portalUrl}\n\nObrigado!`;

    const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone ? '55' + cleanPhone : ''}&text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  // Homologate Quotation with Purchase Order Generation & Financial Provision
  const handleHomologateQuotation = async () => {
    if (!activeQuotation) return;
    if (responses.length === 0) {
      alert('Não há propostas recebidas para homologação.');
      return;
    }

    if (!window.confirm('Deseja realmente homologar esta cotação, emitir as Ordens de Compra (PO) e gerar a provisão no Contas a Pagar?')) {
      return;
    }

    setActionLoading(true);
    try {
      let winningSupplierName = '';
      const generatedOrders = [];
      let quotationTotalSavings = 0;

      if (homologationMode === 'single') {
        const winningResp = responses.find(r => (r.supplierId || r.supplierName) === selectedSingleSupplierId) || responses[0];
        winningSupplierName = winningResp ? winningResp.supplierName : selectedSingleSupplierId;
        const matchingSupplier = suppliers.find(s => s.id === winningResp.supplierId || s.name === winningResp.supplierName) || {};

        let totalItemsAmount = 0;
        let totalOrderSavings = 0;

        const orderItems = (activeQuotation.items || []).map(item => {
          const offer = (winningResp.items || []).find(oi => oi.itemId === item.id);
          const unitPrice = offer && offer.available ? parseFloat(offer.unitPrice) || 0 : 0;
          const totalPrice = unitPrice * (parseFloat(item.quantity) || 1);
          totalItemsAmount += totalPrice;

          const lastPrice = parseFloat(item.lastPricePaid) || 0;
          if (lastPrice > 0 && unitPrice < lastPrice) {
            totalOrderSavings += (lastPrice - unitPrice) * (parseFloat(item.quantity) || 1);
          }

          return {
            id: 'poi_' + Date.now() + Math.random().toString(36).substr(2, 4),
            itemId: item.id,
            productId: item.productId || '',
            productName: item.productName,
            specification: item.specification || '',
            brand: offer?.brand || '',
            quantity: parseFloat(item.quantity) || 1,
            unit: item.unit || 'un',
            unitPrice: unitPrice,
            totalPrice: totalPrice,
            lastPricePaid: lastPrice
          };
        });

        const freightVal = parseFloat(winningResp.freightValue) || 0;
        const grandTotal = totalItemsAmount + freightVal;
        quotationTotalSavings = totalOrderSavings;

        const leadDays = parseInt(winningResp.leadTimeDays) || 3;
        const deliveryDate = new Date();
        deliveryDate.setDate(deliveryDate.getDate() + leadDays);

        const dueDate = new Date(deliveryDate);
        dueDate.setDate(dueDate.getDate() + 28); // Default Boleto 28 dias

        const orderCode = generatePurchaseOrderCode(quotations.length + generatedOrders.length);
        const payableRefId = 'PAY-' + Math.random().toString(36).substr(2, 7).toUpperCase();

        // 1. Lançamento Automático no Contas a Pagar
        if (dbService.saveAccountsPayable) {
          await dbService.saveAccountsPayable({
            id: payableRefId,
            unit: activeQuotation.unit || 'Betim',
            unitId: activeQuotation.unitId || 'betim',
            costCenterId: '1.1',
            costCenter: 'Almoxarifado & Farmácia',
            mesCompetencia: new Date().toISOString().substring(0, 7),
            fornecedor: winningResp.supplierName,
            cnpj: winningResp.cnpj || matchingSupplier.cnpj || '',
            descricao: `OC #${orderCode} - Cotação #${activeQuotation.code} (${orderItems.length} insumos)`,
            categoria: 'MatMed / Insumos',
            valorTotal: grandTotal,
            dataVencimento: dueDate.toISOString().substring(0, 10),
            formaPagamento: winningResp.paymentTerm || 'Boleto',
            status: 'Pendente',
            origemModulo: 'NexaPROCURE',
            isProvision: true,
            quotationCode: activeQuotation.code,
            purchaseOrderCode: orderCode,
            notes: `Provisão gerada automaticamente na homologação da cotação #${activeQuotation.code}. Fornecedor: ${winningResp.supplierName}.`
          });
        }

        generatedOrders.push({
          id: 'po_' + Date.now(),
          code: orderCode,
          quotationId: activeQuotation.id,
          quotationCode: activeQuotation.code,
          supplierId: winningResp.supplierId || matchingSupplier.id || '',
          supplierName: winningResp.supplierName,
          tradeName: matchingSupplier.tradeName || winningResp.supplierName,
          cnpj: winningResp.cnpj || matchingSupplier.cnpj || '',
          supplierContact: winningResp.contactName || matchingSupplier.contactPerson || '',
          supplierPhone: winningResp.contactPhone || matchingSupplier.phone || '',
          supplierEmail: winningResp.contactEmail || matchingSupplier.email || '',
          unitId: activeQuotation.unitId || 'betim',
          unit: activeQuotation.unit || 'Betim',
          buyerName: activeQuotation.buyerName || currentUser?.name || 'Comprador',
          buyerEmail: activeQuotation.buyerEmail || currentUser?.email || '',
          status: 'Emitido',
          freightType: winningResp.freightType || 'CIF',
          freightValue: freightVal,
          paymentTerm: winningResp.paymentTerm || 'Boleto 28 dias',
          leadTimeDays: leadDays,
          estimatedDeliveryDate: deliveryDate.toISOString().substring(0, 10),
          totalItemsAmount: totalItemsAmount,
          totalGrandAmount: grandTotal,
          savingsAmount: totalOrderSavings,
          payableId: payableRefId,
          observations: winningResp.observations || '',
          items: orderItems,
          createdAt: new Date().toISOString()
        });

      } else {
        // Homologação Split (Menor preço por item entre vários fornecedores)
        winningSupplierName = 'Compra Dividida (Split)';
        const supplierGroups = {}; // supplierKey -> items[]

        (activeQuotation.items || []).forEach(item => {
          const chosenSupplierKey = itemSplitAwards[item.id];
          const resp = responses.find(r => (r.supplierId || r.supplierName) === chosenSupplierKey) || responses[0];
          if (!resp) return;

          const sKey = resp.supplierId || resp.supplierName;
          if (!supplierGroups[sKey]) {
            supplierGroups[sKey] = {
              response: resp,
              supplier: suppliers.find(s => s.id === resp.supplierId || s.name === resp.supplierName) || {},
              items: []
            };
          }

          const offer = (resp.items || []).find(oi => oi.itemId === item.id);
          const unitPrice = offer && offer.available ? parseFloat(offer.unitPrice) || 0 : 0;
          const totalPrice = unitPrice * (parseFloat(item.quantity) || 1);
          const lastPrice = parseFloat(item.lastPricePaid) || 0;

          supplierGroups[sKey].items.push({
            id: 'poi_' + Date.now() + Math.random().toString(36).substr(2, 4),
            itemId: item.id,
            productId: item.productId || '',
            productName: item.productName,
            specification: item.specification || '',
            brand: offer?.brand || '',
            quantity: parseFloat(item.quantity) || 1,
            unit: item.unit || 'un',
            unitPrice: unitPrice,
            totalPrice: totalPrice,
            lastPricePaid: lastPrice
          });
        });

        // Generate PO for each winning split supplier
        let orderCounter = 0;
        for (const sKey of Object.keys(supplierGroups)) {
          const group = supplierGroups[sKey];
          const resp = group.response;
          const matchingSupp = group.supplier;

          const totalItemsAmount = group.items.reduce((acc, it) => acc + it.totalPrice, 0);
          const totalOrderSavings = group.items.reduce((acc, it) => {
            if (it.lastPricePaid > 0 && it.unitPrice < it.lastPricePaid) {
              return acc + ((it.lastPricePaid - it.unitPrice) * it.quantity);
            }
            return acc;
          }, 0);
          quotationTotalSavings += totalOrderSavings;

          const freightVal = parseFloat(resp.freightValue) || 0;
          const grandTotal = totalItemsAmount + freightVal;

          const leadDays = parseInt(resp.leadTimeDays) || 3;
          const deliveryDate = new Date();
          deliveryDate.setDate(deliveryDate.getDate() + leadDays);

          const dueDate = new Date(deliveryDate);
          dueDate.setDate(dueDate.getDate() + 28);

          const orderCode = generatePurchaseOrderCode(quotations.length + orderCounter);
          orderCounter++;
          const payableRefId = 'PAY-' + Math.random().toString(36).substr(2, 7).toUpperCase();

          // Lançamento Automático no Contas a Pagar
          if (dbService.saveAccountsPayable) {
            await dbService.saveAccountsPayable({
              id: payableRefId,
              unit: activeQuotation.unit || 'Betim',
              unitId: activeQuotation.unitId || 'betim',
              costCenterId: '1.1',
              costCenter: 'Almoxarifado & Farmácia',
              mesCompetencia: new Date().toISOString().substring(0, 7),
              fornecedor: resp.supplierName,
              cnpj: resp.cnpj || matchingSupp.cnpj || '',
              descricao: `OC #${orderCode} - Cotação #${activeQuotation.code} (${group.items.length} insumos)`,
              categoria: 'Insumos Hospitalares',
              valorTotal: grandTotal,
              dataVencimento: dueDate.toISOString().substring(0, 10),
              formaPagamento: resp.paymentTerm || 'Boleto',
              status: 'Pendente',
              origemModulo: 'NexaPROCURE',
              isProvision: true,
              quotationCode: activeQuotation.code,
              purchaseOrderCode: orderCode,
              notes: `Provisão gerada automaticamente na homologação split da cotação #${activeQuotation.code}. Fornecedor: ${resp.supplierName}.`
            });
          }

          generatedOrders.push({
            id: 'po_' + Date.now() + '_' + orderCounter,
            code: orderCode,
            quotationId: activeQuotation.id,
            quotationCode: activeQuotation.code,
            supplierId: resp.supplierId || matchingSupp.id || '',
            supplierName: resp.supplierName,
            tradeName: matchingSupp.tradeName || resp.supplierName,
            cnpj: resp.cnpj || matchingSupp.cnpj || '',
            supplierContact: resp.contactName || matchingSupp.contactPerson || '',
            supplierPhone: resp.contactPhone || matchingSupp.phone || '',
            supplierEmail: resp.contactEmail || matchingSupp.email || '',
            unitId: activeQuotation.unitId || 'betim',
            unit: activeQuotation.unit || 'Betim',
            buyerName: activeQuotation.buyerName || currentUser?.name || 'Comprador',
            buyerEmail: activeQuotation.buyerEmail || currentUser?.email || '',
            status: 'Emitido',
            freightType: resp.freightType || 'CIF',
            freightValue: freightVal,
            paymentTerm: resp.paymentTerm || 'Boleto 28 dias',
            leadTimeDays: leadDays,
            estimatedDeliveryDate: deliveryDate.toISOString().substring(0, 10),
            totalItemsAmount: totalItemsAmount,
            totalGrandAmount: grandTotal,
            savingsAmount: totalOrderSavings,
            payableId: payableRefId,
            observations: resp.observations || '',
            items: group.items,
            createdAt: new Date().toISOString()
          });
        }
      }

      await dbService.updateWebQuotation(activeQuotation.id, {
        status: 'Homologada',
        winningSupplierId: homologationMode === 'single' ? selectedSingleSupplierId : undefined,
        winningSupplierName: winningSupplierName,
        winningSplits: homologationMode === 'split' ? itemSplitAwards : undefined,
        purchaseOrders: generatedOrders,
        totalSavingsAmount: quotationTotalSavings
      });

      // Atualiza pedidos vinculados para Aguardando Entrega (rastreamento do comprador)
      const linkedIds = Array.isArray(activeQuotation.linkedPurchaseIds) ? activeQuotation.linkedPurchaseIds : [];
      if (linkedIds.length > 0 && dbService.updatePurchase) {
        const totalOrdersAmount = generatedOrders.reduce((acc, o) => acc + (parseFloat(o.totalGrandAmount) || 0), 0);
        const orderCodes = generatedOrders.map(o => o.code).join(', ');
        const leadDays = Number(generatedOrders[0]?.leadTimeDays) || 3;
        const now = new Date();
        const nowIso = now.toISOString();
        const expectedDate = new Date(now.getTime() + leadDays * 24 * 60 * 60 * 1000).toISOString();
        for (const reqId of linkedIds) {
          const matchedReq = (approvedRequests || []).find(r => r.id === reqId);
          const prevHistory = matchedReq?.history || [];
          await dbService.updatePurchase(reqId, {
            status: 'Aguardando Entrega',
            selectedSupplierName: winningSupplierName,
            totalAmount: totalOrdersAmount,
            purchaseOrderNumber: orderCodes,
            winningQuotationCode: activeQuotation.code,
            purchasedBy: currentUser?.name || 'Comprador',
            purchasedAt: nowIso,
            deliveryDays: leadDays,
            expectedDeliveryDate: expectedDate,
            paymentMethod: generatedOrders[0]?.paymentTerm || 'Boleto',
            history: [
              ...prevHistory,
              {
                status: 'Aguardando Entrega',
                date: nowIso,
                message: `Compra homologada na Cotação #${activeQuotation.code} (${orderCodes}) por ${currentUser?.name || 'Comprador'} — ${winningSupplierName}. Entrega em ${leadDays} dia(s).`
              }
            ]
          });
        }
        if (typeof onPurchasesUpdated === 'function') {
          onPurchasesUpdated();
        }
      }

      setShowComparisonModal(false);
      await loadQuotations();

      if (generatedOrders.length > 0) {
        setOrderToView(generatedOrders[0]);
        setShowOrderModal(true);
      }

      alert(`Cotação homologada com sucesso!\n\n📄 ${generatedOrders.length} Ordem(ns) de Compra gerada(s).\n💰 Provisão financeira lançada no Contas a Pagar.\n🏆 Economia total obtida: ${quotationTotalSavings.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`);
    } catch (err) {
      console.error('Erro ao homologar cotação:', err);
      alert('Erro ao homologar cotação.');
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered Quotations
  const filteredQuotations = useMemo(() => {
    return quotations.filter(q => {
      const matchStatus = statusFilter === 'all' || q.status === statusFilter;
      const matchSearch = searchTerm === '' || 
        q.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.unit?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [quotations, statusFilter, searchTerm]);

  return (
    <div style={styles.tabContainer}>
      
      {/* Top Header & Actions */}
      <div style={styles.topBar}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
          <div style={styles.searchWrapper}>
            <Search size={16} color="#64748b" />
            <input 
              type="text" 
              placeholder="Buscar por código, título ou filial..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
            {searchTerm && <button onClick={() => setSearchTerm('')} style={styles.clearBtn}>×</button>}
          </div>

          <div style={styles.filterWrapper}>
            <Filter size={14} color="#64748b" />
            <select 
              value={statusFilter} 
              onChange={e => setStatusFilter(e.target.value)}
              style={styles.filterSelect}
            >
              <option value="all">Todos os Status</option>
              <option value="Aberta">Abertas</option>
              <option value="Em Análise">Em Análise</option>
              <option value="Homologada">Homologadas</option>
              <option value="Expirada">Expiradas</option>
            </select>
          </div>
        </div>

        <button onClick={handleOpenNewModal} style={styles.btnPrimary}>
          <Plus size={16} />
          <span>Nova Cotação</span>
        </button>
      </div>

      {/* Pedidos Aprovados Prontos para Cotação */}
      {approvedRequests && approvedRequests.length > 0 && (
        <div style={{
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '12px',
          padding: '0.85rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <strong style={{ fontSize: '0.86rem', color: '#1e40af' }}>
              {approvedRequests.length} pedido(s) aprovado(s) aguardando compra ou cotação
            </strong>
            <span style={{ fontSize: '0.76rem', color: '#3b82f6' }}>
              Marque múltiplos pedidos para consolidar em uma única cotação ou clique em Comprar / Cotar:
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {selectedApprovedIds.length >= 2 && (
              <button
                type="button"
                onClick={() => openQuotationFromRequests(approvedRequests.filter(r => selectedApprovedIds.includes(r.id)))}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.4rem 0.75rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title="Consolidar pedidos selecionados em uma única cotação"
              >
                <Layers size={14} />
                <span>Consolidar ({selectedApprovedIds.length})</span>
              </button>
            )}
            {approvedRequests.map(req => {
              const isSelected = selectedApprovedIds.includes(req.id);
              return (
                <div
                  key={req.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.35rem 0.6rem',
                    borderRadius: '8px',
                    border: isSelected ? '2px solid #0284c7' : '1px solid #93c5fd',
                    backgroundColor: isSelected ? '#f0f9ff' : '#ffffff'
                  }}
                  title={`${req.productName} (${req.requesterName})`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() =>
                      setSelectedApprovedIds(prev =>
                        prev.includes(req.id) ? prev.filter(x => x !== req.id) : [...prev, req.id]
                      )
                    }
                    title="Selecionar para consolidar cotação"
                    style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: '#0284c7' }}
                  />
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                    #{req.code || req.id?.substring(0, 6)}
                  </span>
                  <span style={{ fontSize: '0.74rem', color: '#475569' }}>
                    {req.requesterName?.split(' ')[0] || ''} • {req.productName}
                  </span>
                  {onViewRequestDetails && (
                    <button
                      type="button"
                      onClick={() => onViewRequestDetails(req)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.22rem 0.45rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#f8fafc',
                        color: '#334155',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      title="Ver detalhes do pedido"
                    >
                      <Eye size={12} />
                      <span>Ver</span>
                    </button>
                  )}
                  {onAlterOrder && (
                    <button
                      type="button"
                      onClick={() => onAlterOrder(req)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.22rem 0.45rem',
                        borderRadius: '6px',
                        border: '1px solid #fde68a',
                        backgroundColor: '#fffbeb',
                        color: '#b45309',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      title="Alterar itens do pedido com justificativa"
                    >
                      <Edit size={12} />
                      <span>Alterar</span>
                    </button>
                  )}
                  {onDirectBuyRequest && (
                    <button
                      type="button"
                      onClick={() => onDirectBuyRequest(req)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.22rem 0.5rem',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      title="Efetuar compra direta deste pedido"
                    >
                      <ShoppingBag size={12} />
                      <span>Comprar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openQuotationFromRequest(req)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.22rem 0.5rem',
                      borderRadius: '6px',
                      border: '1px solid #93c5fd',
                      backgroundColor: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                    title="Abrir cotação com os itens deste pedido"
                  >
                    <Plus size={12} />
                    <span>Cotar</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* KPI Cards com Indicador de Saving */}
      <div style={styles.kpiGrid}>
        <div style={styles.kpiCard}>
          <span style={styles.kpiLabel}>Total</span>
          <strong style={styles.kpiValue}>{quotations.length}</strong>
        </div>
        <div style={styles.kpiCard}>
          <span style={{ ...styles.kpiLabel, color: '#0284c7' }}>Abertas</span>
          <strong style={{ ...styles.kpiValue, color: '#0284c7' }}>
            {quotations.filter(q => q.status === 'Aberta').length}
          </strong>
        </div>
        <div style={styles.kpiCard}>
          <span style={{ ...styles.kpiLabel, color: '#eab308' }}>Em Análise</span>
          <strong style={{ ...styles.kpiValue, color: '#ca8a04' }}>
            {quotations.filter(q => q.status === 'Em Análise').length}
          </strong>
        </div>
        <div style={styles.kpiCard}>
          <span style={{ ...styles.kpiLabel, color: '#16a34a' }}>Homologadas</span>
          <strong style={{ ...styles.kpiValue, color: '#16a34a' }}>
            {quotations.filter(q => q.status === 'Homologada').length}
          </strong>
        </div>
        <div style={{ ...styles.kpiCard, backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <TrendingDown size={14} color="#16a34a" />
            <span style={{ ...styles.kpiLabel, color: '#15803d' }}>Economia (Saving)</span>
          </div>
          <strong style={{ ...styles.kpiValue, color: '#16a34a' }}>
            {totalGlobalSavings > 0 ? totalGlobalSavings.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'R$ 0,00'}
          </strong>
        </div>
      </div>

      {/* Quotations List */}
      <div style={styles.tableCard}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.theadRow}>
              <th style={styles.th}>Código</th>
              <th style={styles.th}>Título</th>
              <th style={styles.th}>Filial</th>
              <th style={styles.th}>Prazo</th>
              <th style={styles.th}>Progresso</th>
              <th style={styles.th}>Status</th>
              <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={styles.emptyTd}>
                  <div style={styles.spinner}></div>
                  <span>Carregando cotações web...</span>
                </td>
              </tr>
            ) : filteredQuotations.length === 0 ? (
              <tr>
                <td colSpan="7" style={styles.emptyTd}>
                  <Package size={32} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0, fontWeight: '600' }}>Nenhuma cotação encontrada.</p>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Clique em "Nova Cotação" para iniciar uma rodada com fornecedores.</span>
                </td>
              </tr>
            ) : (
              filteredQuotations.map(q => {
                const totalSuppliers = q.suppliers?.length || 0;
                const respondedSuppliers = q.suppliers?.filter(s => s.status === 'Respondida').length || 0;
                const isDeadlinePassed = new Date(q.deadline) < new Date();
                const deadlineFormatted = new Date(q.deadline).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

                return (
                  <tr key={q.id} style={styles.trRow}>
                    <td style={styles.td}>
                      <strong style={{ color: '#0284c7', fontSize: '0.85rem' }}>{q.code}</strong>
                    </td>

                    <td style={styles.td}>
                      <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block' }}>{q.title}</strong>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{q.items?.length || 0} insumos solicitados</span>
                    </td>

                    <td style={styles.td}>
                      <span style={styles.unitBadge}>{q.unit}</span>
                    </td>

                    <td style={styles.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: isDeadlinePassed ? '#991b1b' : '#334155' }}>
                        <Clock size={13} color={isDeadlinePassed ? '#dc2626' : '#64748b'} />
                        <span>{deadlineFormatted}</span>
                      </div>
                    </td>

                    <td style={styles.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={styles.progressBarBg}>
                          <div style={{
                            ...styles.progressBarFill,
                            width: totalSuppliers > 0 ? `${(respondedSuppliers / totalSuppliers) * 100}%` : '0%'
                          }}></div>
                        </div>
                        <span style={{ fontSize: '0.75rem', fontWeight: '700', color: respondedSuppliers > 0 ? '#16a34a' : '#64748b' }}>
                          {respondedSuppliers}/{totalSuppliers}
                        </span>
                      </div>
                    </td>

                    <td style={styles.td}>
                      <span style={{
                        ...styles.statusBadge,
                        backgroundColor: q.status === 'Homologada' ? '#dcfce7' : q.status === 'Em Análise' ? '#fef9c3' : '#e0f2fe',
                        color: q.status === 'Homologada' ? '#15803d' : q.status === 'Em Análise' ? '#a16207' : '#0369a1'
                      }}>
                        {q.status}
                      </span>
                    </td>

                    <td style={{ ...styles.td, textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        {/* Botão de Ordem de Compra se Homologada */}
                        {q.status === 'Homologada' && (
                          <button 
                            onClick={() => {
                              if (q.purchaseOrders && q.purchaseOrders.length > 0) {
                                setOrderToView(q.purchaseOrders[0]);
                                setShowOrderModal(true);
                              } else {
                                const fallbackOrder = {
                                  code: `OC-${q.code}`,
                                  quotationCode: q.code,
                                  supplierName: q.winningSupplierName || 'Fornecedor Homologado',
                                  unit: q.unit,
                                  buyerName: q.buyerName,
                                  status: 'Emitido',
                                  paymentTerm: 'Boleto 28 dias',
                                  freightType: 'CIF',
                                  leadTimeDays: 3,
                                  items: (q.items || []).map(i => ({
                                    ...i,
                                    unitPrice: i.lastPricePaid || 10,
                                    totalPrice: (i.lastPricePaid || 10) * (i.quantity || 1)
                                  })),
                                  totalGrandAmount: (q.items || []).reduce((acc, it) => acc + ((it.lastPricePaid || 10) * (it.quantity || 1)), 0),
                                  createdAt: q.updatedAt || q.createdAt
                                };
                                setOrderToView(fallbackOrder);
                                setShowOrderModal(true);
                              }
                            }}
                            title="Visualizar e Imprimir Ordem de Compra Oficial (PO)" 
                            style={{
                              ...styles.actionBtnPrimary,
                              backgroundColor: '#dcfce7',
                              color: '#15803d',
                              borderColor: '#bbf7d0'
                            }}
                          >
                            <FileText size={13} />
                            <span>Pedido</span>
                          </button>
                        )}

                        <button 
                          onClick={() => handleOpenComparison(q)} 
                          title="Abrir Mapa Comparativo de Preços" 
                          style={styles.actionBtnPrimary}
                        >
                          <Eye size={13} />
                          <span>Comparativo</span>
                        </button>

                        <button 
                          onClick={() => {
                            setSelectedQuotationForShare(q);
                            setShowShareModal(true);
                          }} 
                          title="Ver Links e WhatsApp dos Fornecedores" 
                          style={styles.actionBtnSecondary}
                        >
                          <Share2 size={13} />
                          <span>Links</span>
                        </button>

                        <button 
                          onClick={() => handleOpenExtendModal(q)} 
                          title="Conceder mais prazo aos fornecedores" 
                          style={{
                            ...styles.actionBtnSecondary,
                            color: isDeadlinePassed ? '#dc2626' : '#b45309',
                            backgroundColor: isDeadlinePassed ? '#fef2f2' : '#fffbeb',
                            borderColor: isDeadlinePassed ? '#fecaca' : '#fde68a'
                          }}
                        >
                          <Clock size={13} />
                          <span>Prorrogar</span>
                        </button>

                        <button 
                          onClick={() => handleDuplicateQuotation(q)} 
                          title="Duplicar cotação antiga gerando nova rodada" 
                          style={{
                            ...styles.actionBtnSecondary,
                            color: '#4338ca',
                            backgroundColor: '#eef2ff',
                            borderColor: '#c7d2fe'
                          }}
                        >
                          <Copy size={13} />
                          <span>Duplicar</span>
                        </button>

                        <button 
                          onClick={() => handleEditQuotation(q)} 
                          title="Editar cotação (itens, fornecedores e observações)" 
                          style={styles.actionBtnSecondary}
                        >
                          <Edit2 size={13} />
                          <span>Editar</span>
                        </button>

                        <button 
                          onClick={() => handleDeleteQuotation(q)} 
                          title="Excluir cotação" 
                          style={{
                            ...styles.actionBtnSecondary,
                            color: '#dc2626',
                            backgroundColor: '#fff1f2',
                            borderColor: '#fecdd3'
                          }}
                        >
                          <Trash2 size={13} />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: NOVA COTAÇÃO WEB */}
      {/* ========================================================================= */}
      {showNewModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContentLarge}>
            {/* Cabeçalho Fixo */}
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {editingQuotationId ? <Edit2 size={20} color="#0284c7" /> : <Plus size={20} color="#0284c7" />}
                <h2 style={styles.modalTitle}>
                  {editingQuotationId ? `Editar Cotação (${newQuoteForm.code})` : 'Nova Cotação Web (NexaPROCURE)'}
                </h2>
              </div>
              <button onClick={() => setShowNewModal(false)} style={styles.closeBtn}>×</button>
            </div>

            {/* Formulário com Scroll Interno e Rodapé Fixo */}
            <form 
              onSubmit={handleSaveQuotation} 
              style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                flex: 1, 
                overflow: 'hidden',
                minHeight: 0 
              }}
            >
              <div style={{ 
                padding: '1.25rem 1.5rem', 
                overflowY: 'auto', 
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '1rem' 
              }}>
                {/* Step 1: Informações Gerais */}
                <div style={styles.sectionBox}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.75rem' }}>
                    <FileText size={16} color="#0284c7" />
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>1. Informações da Cotação</strong>
                  </div>

                  <div style={styles.formRow3}>
                    <div className="form-group">
                      <label style={styles.label}>Código</label>
                      <input type="text" readOnly value={newQuoteForm.code} style={{ ...styles.input, backgroundColor: '#f1f5f9', fontWeight: '700' }} />
                    </div>
                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <label style={styles.label}>Título *</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="Ex: Cotação Semanal de Insumos de Hemodiálise" 
                        value={newQuoteForm.title} 
                        onChange={e => setNewQuoteForm({ ...newQuoteForm, title: e.target.value })} 
                        style={styles.input} 
                      />
                    </div>
                  </div>

                  <div style={styles.formRow2}>
                    <div className="form-group">
                      <label style={styles.label}>Prazo Limite *</label>
                      <input 
                        type="datetime-local" 
                        required 
                        value={newQuoteForm.deadline} 
                        onChange={e => setNewQuoteForm({ ...newQuoteForm, deadline: e.target.value })} 
                        style={styles.input} 
                      />
                    </div>
                    <div className="form-group">
                      <label style={styles.label}>Observações para Fornecedores</label>
                      <input 
                        type="text" 
                        placeholder="Orientações de entrega, tipo de frete..." 
                        value={newQuoteForm.notes} 
                        onChange={e => setNewQuoteForm({ ...newQuoteForm, notes: e.target.value })} 
                        style={styles.input} 
                      />
                    </div>
                  </div>
                </div>

                {/* Step 2: Cesta de Itens */}
                <div style={styles.sectionBox}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Package size={16} color="#0284c7" />
                      <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>2. Itens ({newQuoteForm.items.length})</strong>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      {approvedRequests && approvedRequests.length > 0 && (
                        <select
                          value=""
                          onChange={(e) => handleImportApprovedRequest(e.target.value)}
                          style={{ ...styles.input, width: 'auto', minWidth: '190px', fontSize: '0.78rem', padding: '0.3rem 0.5rem' }}
                          title="Importar itens de pedido já aprovado"
                        >
                          <option value="">Importar pedido aprovado...</option>
                          {approvedRequests.map(req => (
                            <option key={req.id} value={req.id}>
                              #{req.code || req.id?.substring(0, 6)} — {req.productName}
                            </option>
                          ))}
                        </select>
                      )}
                      {stockConnected && (
                        <button 
                          type="button" 
                          onClick={handleImportCriticalStock} 
                          style={styles.btnOutlineSecondary}
                          title="Importar todos os insumos abaixo do estoque mínimo"
                        >
                          ⚡ Importar Estoque Crítico
                        </button>
                      )}
                      {stockConnected && (
                        <button
                          type="button"
                          onClick={() => setShowCustomItemInput(!showCustomItemInput)}
                          style={{
                            ...styles.btnOutlineSecondary,
                            backgroundColor: showCustomItemInput ? '#f0f9ff' : '#fff',
                            borderColor: showCustomItemInput ? '#0284c7' : '#bae6fd'
                          }}
                        >
                          <Sparkles size={13} style={{ marginRight: '3px' }} />
                          + Item Livre
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Campo de Busca do Estoque (apenas quando conectado à Farmácia) */}
                  {stockConnected && (
                  <div style={{ position: 'relative', marginBottom: '0.75rem' }} ref={productSearchRef}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }} />
                      <input 
                        type="text"
                        placeholder="Digite para buscar insumo por nome, código ou categoria (ordem alfabética)..."
                        value={productSearchQuery}
                        onChange={e => {
                          setProductSearchQuery(e.target.value);
                          setIsProductDropdownOpen(true);
                        }}
                        onFocus={() => setIsProductDropdownOpen(true)}
                        style={{
                          ...styles.input,
                          paddingLeft: '36px',
                          paddingRight: productSearchQuery ? '60px' : '36px',
                          height: '38px',
                          fontSize: '0.85rem'
                        }}
                      />
                      
                      <div style={{ position: 'absolute', right: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {productSearchQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              setProductSearchQuery('');
                              setIsProductDropdownOpen(false);
                            }}
                            style={styles.deleteIconBtn}
                            title="Limpar busca"
                          >
                            <X size={14} color="#94a3b8" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsProductDropdownOpen(!isProductDropdownOpen)}
                          style={styles.deleteIconBtn}
                          title="Abrir lista de insumos"
                        >
                          <ChevronDown size={16} color="#64748b" />
                        </button>
                      </div>
                    </div>

                    {/* Dropdown Flutuante de Insumos em Ordem Alfabética */}
                    {isProductDropdownOpen && (
                      <div style={styles.autocompleteDropdown}>
                        {filteredQuoteInventoryItems.length === 0 ? (
                          <div style={{ padding: '1rem', textAlign: 'center', color: '#64748b', fontSize: '0.82rem' }}>
                            Nenhum insumo encontrado para "{productSearchQuery}".
                          </div>
                        ) : (
                          <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                            <div style={{ padding: '0.4rem 0.75rem', fontSize: '0.72rem', color: '#94a3b8', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: '700', textTransform: 'uppercase' }}>
                              {filteredQuoteInventoryItems.length} insumos em ordem alfabética (clique para adicionar):
                            </div>
                            {filteredQuoteInventoryItems.map(item => {
                              const isAlreadyAdded = newQuoteForm.items.some(i => i.productId === item.id);
                              const stockNum = parseFloat(item.currentStock) || 0;
                              const minNum = parseFloat(item.minStock) || 0;
                              const isBelowMin = stockNum <= minNum;

                              return (
                                <div
                                  key={item.id}
                                  onClick={() => handleAddItemToQuote(item)}
                                  style={{
                                    ...styles.autocompleteItem,
                                    backgroundColor: isAlreadyAdded ? '#f0fdf4' : '#fff'
                                  }}
                                >
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                      <strong style={{ fontSize: '0.84rem', color: isAlreadyAdded ? '#15803d' : '#1e293b' }}>
                                        {item.name}
                                      </strong>
                                      {item.code && (
                                        <span style={styles.itemCodeBadge}>
                                          #{item.code}
                                        </span>
                                      )}
                                      {isAlreadyAdded && (
                                        <span style={{ fontSize: '0.7rem', color: '#16a34a', fontWeight: '700' }}>
                                          ✓ Na Cesta
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.2rem', fontSize: '0.74rem', color: '#64748b' }}>
                                      {item.category && <span>🏷️ {item.category}</span>}
                                      {item.subgroup && <span>📁 {item.subgroup}</span>}
                                    </div>
                                  </div>

                                  <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                                    <span style={{
                                      fontSize: '0.74rem',
                                      fontWeight: '700',
                                      padding: '0.12rem 0.45rem',
                                      borderRadius: '6px',
                                      backgroundColor: isBelowMin ? '#fef2f2' : '#ecfdf5',
                                      color: isBelowMin ? '#b91c1c' : '#15803d',
                                      border: `1px solid ${isBelowMin ? '#fecaca' : '#bbf7d0'}`
                                    }}>
                                      Saldo: {stockNum} {item.unit || 'un'}
                                    </span>
                                    {item.lastPrice || item.averageCost ? (
                                      <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                                        Último: {parseFloat(item.lastPrice || item.averageCost).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  )}

                  {/* Form de Adição de Item Livre / Personalizado (Sempre aberto quando desconectado do estoque) */}
                  {(!stockConnected || showCustomItemInput) && (
                    <div style={{ backgroundColor: '#fff', border: '1px dashed #0284c7', borderRadius: '8px', padding: '0.75rem', marginBottom: '0.75rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#0369a1', display: 'block', marginBottom: '0.45rem' }}>
                        Adicionar Insumo Não Cadastrado / Livre:
                      </span>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 100px 90px 2fr auto', gap: '0.5rem', alignItems: 'flex-end' }}>
                        <div>
                          <label style={styles.label}>Item *</label>
                          <input 
                            type="text" 
                            placeholder="Descrição do item..." 
                            value={customItemForm.productName} 
                            onChange={e => setCustomItemForm({ ...customItemForm, productName: e.target.value })}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <label style={styles.label}>Quantidade</label>
                          <input 
                            type="number" 
                            min="1" 
                            value={customItemForm.quantity} 
                            onChange={e => setCustomItemForm({ ...customItemForm, quantity: e.target.value })}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <label style={styles.label}>Unidade</label>
                          <input 
                            type="text" 
                            placeholder="un, cx..." 
                            value={customItemForm.unit} 
                            onChange={e => setCustomItemForm({ ...customItemForm, unit: e.target.value })}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <label style={styles.label}>Especificação</label>
                          <input 
                            type="text" 
                            placeholder="Marca, modelo..." 
                            value={customItemForm.specification} 
                            onChange={e => setCustomItemForm({ ...customItemForm, specification: e.target.value })}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={handleAddCustomItem}
                            style={styles.btnPrimary}
                          >
                            + Adicionar
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Items Table in Modal */}
                  <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#fff' }}>
                    <table style={styles.table}>
                      <thead>
                        <tr style={styles.theadRow}>
                          <th style={styles.th}>Insumo</th>
                          <th style={{ ...styles.th, width: '100px' }}>Quantidade</th>
                          <th style={{ ...styles.th, width: '85px' }}>Unidade</th>
                          <th style={{ ...styles.th, width: '120px' }}>Último Preço</th>
                          <th style={{ ...styles.th, width: '40px', textAlign: 'center' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {newQuoteForm.items.length === 0 ? (
                          <tr>
                            <td colSpan="5" style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b', fontSize: '0.8rem' }}>
                              Nenhum insumo adicionado. Digite no campo acima ou clique em "Importar Estoque Crítico".
                            </td>
                          </tr>
                        ) : (
                          newQuoteForm.items.map(item => (
                            <tr key={item.id} style={styles.trRow}>
                              <td style={styles.td}>
                                <input 
                                  type="text" 
                                  value={item.productName} 
                                  onChange={e => handleUpdateQuoteItem(item.id, 'productName', e.target.value)}
                                  style={{ ...styles.input, fontWeight: '600' }}
                                />
                              </td>
                              <td style={styles.td}>
                                <input 
                                  type="number" 
                                  value={item.quantity} 
                                  onChange={e => handleUpdateQuoteItem(item.id, 'quantity', parseFloat(e.target.value) || 1)}
                                  style={styles.input}
                                />
                              </td>
                              <td style={styles.td}>
                                <input 
                                  type="text" 
                                  value={item.unit} 
                                  onChange={e => handleUpdateQuoteItem(item.id, 'unit', e.target.value)}
                                  style={styles.input}
                                />
                              </td>
                              <td style={styles.td}>
                                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                  {item.lastPricePaid ? item.lastPricePaid.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '-'}
                                </span>
                              </td>
                              <td style={{ ...styles.td, textAlign: 'center' }}>
                                <button 
                                  type="button" 
                                  onClick={() => handleRemoveItemFromQuote(item.id)}
                                  style={styles.deleteIconBtn}
                                  title="Remover insumo"
                                >
                                  <Trash2 size={14} color="#ef4444" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Step 3: Fornecedores Convidados */}
                <div style={styles.sectionBox}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Building2 size={16} color="#0284c7" />
                      <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>
                        3. Fornecedores Convidados ({newQuoteForm.selectedSuppliers.length} selecionados)
                      </strong>
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={handleSelectAllSuppliers}
                        style={styles.actionBtnSecondary}
                        title="Selecionar todos os fornecedores visíveis"
                      >
                        <CheckSquare size={13} color="#0284c7" />
                        <span>Selecionar Todos</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllSuppliers}
                        style={styles.actionBtnSecondary}
                        title="Desmarcar fornecedores"
                      >
                        <Square size={13} color="#94a3b8" />
                        <span>Desmarcar Todos</span>
                      </button>
                    </div>
                  </div>

                  {/* Filtro Rápido de Fornecedores */}
                  <div style={{ position: 'relative', marginBottom: '0.65rem' }}>
                    <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '10px', pointerEvents: 'none' }} />
                    <input 
                      type="text" 
                      placeholder="Filtrar fornecedores por nome, CNPJ ou contato..." 
                      value={supplierSearchQuery} 
                      onChange={e => setSupplierSearchQuery(e.target.value)}
                      style={{ ...styles.input, paddingLeft: '32px', height: '34px', fontSize: '0.8rem' }}
                    />
                  </div>

                  {/* Grade Rolável e Responsiva de Fornecedores */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', 
                    gap: '0.5rem', 
                    maxHeight: '200px', 
                    overflowY: 'auto',
                    padding: '2px'
                  }}>
                    {filteredSuppliers.length === 0 ? (
                      <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '1rem', color: '#64748b', fontSize: '0.8rem' }}>
                        Nenhum fornecedor encontrado para o filtro digitado.
                      </div>
                    ) : (
                      filteredSuppliers.map(s => {
                        const isSelected = newQuoteForm.selectedSuppliers.some(sel => sel.supplierId === s.id);
                        return (
                          <div 
                            key={s.id} 
                            onClick={() => handleToggleSupplier(s)}
                            style={{
                              ...styles.supplierCheckCard,
                              backgroundColor: isSelected ? '#f0f9ff' : '#fff',
                              borderColor: isSelected ? '#0284c7' : '#cbd5e1'
                            }}
                          >
                            <input 
                              type="checkbox" 
                              checked={isSelected} 
                              onChange={() => {}} 
                              style={{ cursor: 'pointer' }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <strong style={{ fontSize: '0.8rem', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: isSelected ? '#0369a1' : '#1e293b' }}>
                                {s.name}
                              </strong>
                              <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {s.phone ? `📱 ${s.phone}` : s.email || 'Sem contato'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Actions FIXO no rodapé */}
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowNewModal(false)} style={styles.btnSecondary}>
                  Cancelar
                </button>
                <button type="submit" disabled={actionLoading} style={styles.btnPrimary}>
                  {actionLoading 
                    ? 'Salvando...' 
                    : editingQuotationId 
                      ? `Salvar Cotação (${newQuoteForm.items.length} itens • ${newQuoteForm.selectedSuppliers.length} fornecedores)` 
                      : `Publicar Cotação (${newQuoteForm.items.length} itens • ${newQuoteForm.selectedSuppliers.length} fornecedores)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: LINKS DOS FORNECEDORES & WHATSAPP */}
      {/* ========================================================================= */}
      {showShareModal && selectedQuotationForShare && (() => {
        const allSuppliers = selectedQuotationForShare.suppliers || [];
        const respondedCount = allSuppliers.filter(s => s.status === 'Respondida').length;
        const pendingWithEmail = allSuppliers.filter(s => s.status !== 'Respondida' && s.email && String(s.email).includes('@'));

        const handleSendSupplierEmailReminder = async (tokensList, keyId) => {
          setSendingReminderKey(keyId);
          try {
            const res = await dbService.triggerQuotationSupplierReminders({
              quotationId: selectedQuotationForShare.id,
              supplierTokens: tokensList,
              mode: 'reminder'
            });
            alert(res?.message || `Lembrete enviado para ${res?.sentCount || 0} fornecedor(es) via e-mail.`);
            await loadQuotations();
          } catch (err) {
            alert(`Erro ao enviar lembrete por e-mail: ${err.message}`);
          } finally {
            setSendingReminderKey('');
          }
        };

        return (
          <div style={styles.modalOverlay}>
            <div style={styles.modalContentMedium}>
              <div style={styles.modalHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Share2 size={18} color="#0284c7" />
                  <h2 style={styles.modalTitle}>Links dos Fornecedores ({selectedQuotationForShare.code})</h2>
                </div>
                <button onClick={() => setShowShareModal(false)} style={styles.closeBtn}>×</button>
              </div>

              <div style={{ padding: '1.25rem' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  marginBottom: '0.9rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0'
                }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                    Respondidos: {respondedCount} / {allSuppliers.length}
                  </span>
                  {pendingWithEmail.length > 0 && (
                    <button
                      type="button"
                      disabled={Boolean(sendingReminderKey)}
                      onClick={() => handleSendSupplierEmailReminder(pendingWithEmail.map(x => x.token), 'BULK')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.4rem 0.75rem',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: sendingReminderKey ? 'wait' : 'pointer',
                        opacity: sendingReminderKey ? 0.7 : 1
                      }}
                      title="Cobrar por e-mail todos os fornecedores pendentes com e-mail cadastrado"
                    >
                      <Mail size={14} />
                      <span>{sendingReminderKey === 'BULK' ? 'Enviando...' : `Cobrar (${pendingWithEmail.length})`}</span>
                    </button>
                  )}
                </div>

                <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0 0 1rem 0' }}>
                  Cada fornecedor possui um link exclusivo. Use <strong>WhatsApp</strong>, <strong>E-mail</strong> (para cobrar pendentes) ou <strong>Copiar</strong>.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '350px', overflowY: 'auto' }}>
                  {allSuppliers.map(s => {
                    const isCopied = copiedToken === s.token;
                    const hasEmail = Boolean(s.email && String(s.email).includes('@'));
                    const isPending = s.status !== 'Respondida';
                    const isSendingThis = sendingReminderKey === s.token;
                    return (
                      <div key={s.token} style={styles.shareRowCard}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>{s.name}</strong>
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              backgroundColor: s.status === 'Respondida' ? '#dcfce7' : '#f1f5f9',
                              color: s.status === 'Respondida' ? '#166534' : '#64748b'
                            }}>
                              {s.status}
                            </span>
                            {s.remindedAt && isPending && (
                              <span style={{ fontSize: '0.68rem', color: '#0284c7', fontWeight: 600 }}>
                                Cobrado {new Date(s.remindedAt).toLocaleDateString('pt-BR')}
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '0.15rem' }}>
                            Contato: {s.contactPerson || 'Representante'} {s.phone && `• ${s.phone}`} {hasEmail && `• ${s.email}`}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <button 
                            onClick={() => handleCopyLink(s.token)} 
                            style={styles.actionBtnSecondary}
                            title="Copiar Link Seguro do Fornecedor"
                          >
                            {isCopied ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                            <span>{isCopied ? 'Copiado!' : 'Copiar'}</span>
                          </button>

                          {isPending && (
                            <button
                              type="button"
                              disabled={!hasEmail || Boolean(sendingReminderKey)}
                              onClick={() => handleSendSupplierEmailReminder([s.token], s.token)}
                              style={{
                                ...styles.actionBtnSecondary,
                                backgroundColor: hasEmail ? '#eff6ff' : '#f8fafc',
                                color: hasEmail ? '#1d4ed8' : '#94a3b8',
                                borderColor: hasEmail ? '#bfdbfe' : '#e2e8f0',
                                cursor: hasEmail && !sendingReminderKey ? 'pointer' : 'not-allowed'
                              }}
                              title={hasEmail ? `Enviar lembrete por e-mail para ${s.email}` : 'Fornecedor sem e-mail cadastrado'}
                            >
                              <Mail size={14} />
                              <span>{isSendingThis ? 'Enviando...' : 'E-mail'}</span>
                            </button>
                          )}

                          <button 
                            onClick={() => handleSendWhatsApp(s, selectedQuotationForShare)} 
                            style={styles.btnWhatsApp}
                            title="Enviar convite por WhatsApp"
                          >
                            <Send size={14} />
                            <span>WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button onClick={() => setShowShareModal(false)} style={styles.btnSecondary}>
                  Fechar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 3: MAPA COMPARATIVO DE PREÇOS (QUADRO INTELIGENTE) */}
      {/* ========================================================================= */}
      {showComparisonModal && activeQuotation && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContentFull}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Award size={20} color="#0284c7" />
                <div>
                  <h2 style={styles.modalTitle}>Mapa Comparativo de Cotações — {activeQuotation.code}</h2>
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    {activeQuotation.title} • {activeQuotation.unit}
                  </span>
                </div>
              </div>
              <button onClick={() => setShowComparisonModal(false)} style={styles.closeBtn}>×</button>
            </div>

            <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1 }}>
              
              {loadingResponses ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <div style={styles.spinner}></div>
                  <p style={{ marginTop: '0.75rem', color: '#0369a1', fontWeight: '600' }}>Carregando lances dos fornecedores...</p>
                </div>
              ) : responses.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
                  <Clock size={36} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
                  <h3 style={{ margin: '0 0 0.25rem 0', color: '#0f172a', fontSize: '1rem' }}>Aguardando Respostas</h3>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                    Nenhum fornecedor enviou sua proposta ainda. Você pode reenviar os links pelo botão "Links".
                  </p>
                </div>
              ) : (
                <>
                  {/* Homologation Selection Mode */}
                  <div style={styles.homologationBar}>
                    <div>
                      <strong style={{ fontSize: '0.9rem', color: '#0f172a', display: 'block' }}>Estratégia de Homologação:</strong>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Escolha se deseja dividir a compra pelos melhores preços ou fechar pedido único.
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600' }}>
                        <input 
                          type="radio" 
                          name="homologMode" 
                          value="split" 
                          checked={homologationMode === 'split'} 
                          onChange={() => setHomologationMode('split')}
                        />
                        🏆 Menor Preço por Item (Split)
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600' }}>
                        <input 
                          type="radio" 
                          name="homologMode" 
                          value="single" 
                          checked={homologationMode === 'single'} 
                          onChange={() => setHomologationMode('single')}
                        />
                        📦 Pedido Global Consolidado
                      </label>
                    </div>
                  </div>

                  {/* Matrix Table */}
                  <div style={{ overflowX: 'auto', marginBottom: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                    <table style={styles.matrixTable}>
                      <thead>
                        <tr style={styles.matrixTheadRow}>
                          <th style={{ ...styles.th, minWidth: '220px', position: 'sticky', left: 0, backgroundColor: '#f8fafc', zIndex: 2 }}>
                            Insumo Solicitado
                          </th>
                          <th style={{ ...styles.th, width: '90px', textAlign: 'center' }}>Qtd</th>
                          <th style={{ ...styles.th, width: '110px', textAlign: 'right' }}>Última Compra</th>
                          <th style={{ ...styles.th, width: '120px', textAlign: 'center', backgroundColor: '#f0fdf4', color: '#16a34a' }}>Economia</th>
                          
                          {/* Suppliers Columns */}
                          {responses.map(resp => (
                            <th key={resp.id} style={{ ...styles.th, minWidth: '180px', textAlign: 'center', backgroundColor: '#f0f9ff' }}>
                              <div style={{ fontWeight: '800', color: '#0369a1' }}>{resp.supplierName}</div>
                              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 'normal' }}>
                                Prazo: {resp.leadTimeDays || 3}d • Frete {resp.freightType}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeQuotation.items?.map(item => {
                          // Find lowest price for this item among all responses
                          let lowestPrice = Infinity;
                          responses.forEach(r => {
                            const offer = (r.items || []).find(oi => oi.itemId === item.id);
                            if (offer && offer.available && offer.unitPrice > 0 && offer.unitPrice < lowestPrice) {
                              lowestPrice = offer.unitPrice;
                            }
                          });

                          const lastPrice = parseFloat(item.lastPricePaid) || 0;
                          let itemSaving = 0;
                          let itemSavingPct = 0;
                          if (lastPrice > 0 && lowestPrice < lastPrice && lowestPrice < Infinity) {
                            itemSaving = (lastPrice - lowestPrice) * (parseFloat(item.quantity) || 1);
                            itemSavingPct = ((lastPrice - lowestPrice) / lastPrice) * 100;
                          }

                          return (
                            <tr key={item.id} style={styles.trRow}>
                              <td style={{ ...styles.td, position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 1 }}>
                                <div 
                                  onClick={() => {
                                    setSelectedItemForPriceHistory(item);
                                    setShowPriceHistoryModal(true);
                                  }}
                                  style={{ cursor: 'pointer' }}
                                  title="Clique para abrir histórico detalhado de preços deste insumo"
                                >
                                  <strong style={{ fontSize: '0.85rem', color: '#0284c7', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    {item.productName}
                                    <BarChart3 size={13} color="#0284c7" />
                                  </strong>
                                  {item.specification && (
                                    <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block' }}>{item.specification}</span>
                                  )}
                                </div>
                              </td>

                              <td style={{ ...styles.td, textAlign: 'center', fontWeight: '700' }}>
                                {item.quantity} {item.unit}
                              </td>

                              <td style={{ ...styles.td, textAlign: 'right', fontSize: '0.82rem', color: '#64748b' }}>
                                {lastPrice > 0 ? lastPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '-'}
                              </td>

                              <td style={{ ...styles.td, textAlign: 'center', backgroundColor: '#f0fdf4' }}>
                                {itemSaving > 0 ? (
                                  <span style={{ fontSize: '0.74rem', color: '#15803d', fontWeight: '800', backgroundColor: '#dcfce7', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                                    💰 -{itemSaving.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} ({itemSavingPct.toFixed(0)}%)
                                  </span>
                                ) : lastPrice > 0 ? (
                                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Sem economia</span>
                                ) : (
                                  <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>1ª Compra</span>
                                )}
                              </td>

                              {/* Supplier Offers for this item */}
                              {responses.map(resp => {
                                const offer = (resp.items || []).find(oi => oi.itemId === item.id);
                                const isLowest = offer && offer.available && offer.unitPrice === lowestPrice && lowestPrice < Infinity;
                                const isChosenSplit = itemSplitAwards[item.id] === (resp.supplierId || resp.supplierName);

                                if (!offer || !offer.available) {
                                  return (
                                    <td key={resp.id} style={{ ...styles.td, textAlign: 'center', backgroundColor: '#f8fafc', color: '#94a3b8', fontSize: '0.78rem' }}>
                                      Sem Estoque
                                    </td>
                                  );
                                }

                                return (
                                  <td 
                                    key={resp.id} 
                                    onClick={() => {
                                      if (homologationMode === 'split') {
                                        setItemSplitAwards(prev => ({
                                          ...prev,
                                          [item.id]: resp.supplierId || resp.supplierName
                                        }));
                                      }
                                    }}
                                    style={{
                                      ...styles.td,
                                      textAlign: 'center',
                                      backgroundColor: isChosenSplit ? '#dcfce7' : isLowest ? '#f0fdf4' : '#fff',
                                      border: isChosenSplit ? '2px solid #16a34a' : '1px solid #e2e8f0',
                                      cursor: homologationMode === 'split' ? 'pointer' : 'default'
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
                                      <strong style={{ fontSize: '0.9rem', color: isLowest ? '#15803d' : '#0f172a' }}>
                                        {offer.unitPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                      </strong>
                                      {isLowest && <span title="Menor Preço!">🏆</span>}
                                    </div>
                                    {offer.brand && (
                                      <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block', marginTop: '0.1rem' }}>
                                        Marca: {offer.brand}
                                      </span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}

                        {/* Grand Totals Row */}
                        <tr style={{ backgroundColor: '#f8fafc', fontWeight: '800' }}>
                          <td style={{ ...styles.td, position: 'sticky', left: 0, backgroundColor: '#f8fafc', zIndex: 1 }} colSpan="4">
                            <span style={{ fontSize: '0.88rem', textTransform: 'uppercase' }}>Valor Total da Proposta</span>
                          </td>
                          {responses.map(resp => (
                            <td key={resp.id} style={{ ...styles.td, textAlign: 'center' }}>
                              <strong style={{ fontSize: '1.05rem', color: '#0284c7' }}>
                                {resp.totalGrandAmount?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </strong>
                              {resp.proposalDocUrl && (
                                <a 
                                  href={resp.proposalDocUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  style={{ display: 'block', fontSize: '0.72rem', color: '#0284c7', textDecoration: 'underline', marginTop: '0.2rem' }}
                                >
                                  📄 Ver PDF Proposta
                                </a>
                              )}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Commercial Conditions Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                    {responses.map(resp => (
                      <div key={resp.id} style={styles.conditionCard}>
                        <strong style={{ fontSize: '0.9rem', color: '#0369a1', display: 'block', marginBottom: '0.35rem' }}>
                          {resp.supplierName}
                        </strong>
                        <div style={{ fontSize: '0.78rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <span>🚚 <strong>Frete:</strong> {resp.freightType} {resp.freightValue ? `(R$ ${resp.freightValue})` : '(Incluso)'}</span>
                          <span>💳 <strong>Pagamento:</strong> {resp.paymentTerm}</span>
                          <span>⏱️ <strong>Prazo Entrega:</strong> {resp.leadTimeDays} dias úteis</span>
                          <span>📅 <strong>Validade:</strong> {resp.proposalValidityDays} dias</span>
                          {resp.observations && (
                            <span style={{ fontStyle: 'italic', color: '#64748b', marginTop: '0.25rem', borderTop: '1px dashed #cbd5e1', paddingTop: '0.25rem' }}>
                              "{resp.observations}"
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

            </div>

            {/* Homologation Action Bar */}
            <div style={styles.modalFooter}>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <button 
                  type="button" 
                  onClick={() => {
                    const q = activeQuotation;
                    setShowComparisonModal(false);
                    handleOpenExtendModal(q);
                  }} 
                  style={styles.btnOutlineSecondary}
                  title="Conceder mais prazo aos fornecedores"
                >
                  <Clock size={14} />
                  <span>Prorrogar</span>
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    const q = activeQuotation;
                    setShowComparisonModal(false);
                    handleDuplicateQuotation(q);
                  }} 
                  style={styles.btnOutlineSecondary}
                  title="Duplicar cotação gerando nova rodada"
                >
                  <Copy size={14} />
                  <span>Duplicar</span>
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    const q = activeQuotation;
                    setShowComparisonModal(false);
                    handleEditQuotation(q);
                  }} 
                  style={styles.btnOutlineSecondary}
                  title="Editar dados da cotação"
                >
                  <Edit2 size={14} />
                  <span>Editar</span>
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button onClick={() => setShowComparisonModal(false)} style={styles.btnSecondary}>
                  Fechar
                </button>
                {activeQuotation.status !== 'Homologada' && responses.length > 0 && (
                  <button 
                    onClick={handleHomologateQuotation} 
                    disabled={actionLoading}
                    style={styles.btnSuccess}
                  >
                    <Award size={16} />
                    <span>{actionLoading ? 'Homologando...' : 'Homologar'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: ORDEM DE COMPRA OFICIAL (PO / PURCHASE ORDER) */}
      {/* ========================================================================= */}
      {showOrderModal && (
        <PurchaseOrderModal
          isOpen={showOrderModal}
          onClose={() => setShowOrderModal(false)}
          order={orderToView}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: HISTÓRICO DE PREÇOS E INFLAÇÃO DO INSUMO */}
      {/* ========================================================================= */}
      {showPriceHistoryModal && (
        <PriceHistoryModal
          isOpen={showPriceHistoryModal}
          onClose={() => setShowPriceHistoryModal(false)}
          item={selectedItemForPriceHistory}
          quotations={quotations}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: PRORROGAR PRAZO DA COTAÇÃO */}
      {/* ========================================================================= */}
      {showExtendModal && quotationToExtend && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContentMedium}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={18} color="#d97706" />
                <h2 style={styles.modalTitle}>Prorrogar Prazo • {quotationToExtend.code}</h2>
              </div>
              <button onClick={() => setShowExtendModal(false)} style={styles.closeBtn}>×</button>
            </div>

            <form onSubmit={handleSaveExtendDeadline} style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Info Card */}
                <div style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem'
                }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.25rem' }}>
                    {quotationToExtend.title}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span>Filial: <strong>{quotationToExtend.unit}</strong></span>
                    <span>•</span>
                    <span>Itens: <strong>{quotationToExtend.items?.length || 0}</strong></span>
                    <span>•</span>
                    <span>Fornecedores: <strong>{quotationToExtend.suppliers?.length || 0}</strong></span>
                  </div>
                  <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ color: '#475569' }}>Prazo Atual:</span>
                    <strong style={{ color: new Date(quotationToExtend.deadline) < new Date() ? '#dc2626' : '#0369a1' }}>
                      {new Date(quotationToExtend.deadline).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </strong>
                    {new Date(quotationToExtend.deadline) < new Date() && (
                      <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#991b1b', fontWeight: '700' }}>
                        Expirada
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Add Buttons */}
                <div>
                  <label style={{ ...styles.label, marginBottom: '0.4rem', display: 'block' }}>Acréscimo Rápido</label>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button 
                      type="button" 
                      onClick={() => handleQuickExtendHours(24)} 
                      style={styles.quickDayBtn}
                    >
                      +24h
                    </button>
                    <button 
                      type="button" 
                      onClick={() => handleQuickExtendDays(2)} 
                      style={styles.quickDayBtn}
                    >
                      +2 Dias
                    </button>
                    <button 
                      type="button" 
                      onClick={() => handleQuickExtendDays(3)} 
                      style={styles.quickDayBtn}
                    >
                      +3 Dias
                    </button>
                    <button 
                      type="button" 
                      onClick={() => handleQuickExtendDays(5)} 
                      style={styles.quickDayBtn}
                    >
                      +5 Dias
                    </button>
                    <button 
                      type="button" 
                      onClick={() => handleQuickExtendDays(7)} 
                      style={styles.quickDayBtn}
                    >
                      +7 Dias
                    </button>
                  </div>
                </div>

                {/* New Deadline Input */}
                <div className="form-group">
                  <label style={styles.label}>Novo Prazo Limite *</label>
                  <input 
                    type="datetime-local" 
                    required 
                    value={extendDeadlineDate} 
                    onChange={e => setExtendDeadlineDate(e.target.value)} 
                    style={styles.input} 
                  />
                  <span style={{ fontSize: '0.73rem', color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
                    Os fornecedores convidados poderão acessar o portal e enviar propostas até este novo horário.
                  </span>
                </div>

                {/* Notes Input */}
                <div className="form-group">
                  <label style={styles.label}>Motivo da Prorrogação (Opcional)</label>
                  <input 
                    type="text" 
                    placeholder="Ex: Fornecedores solicitaram mais tempo para composição de frete" 
                    value={extendNotes} 
                    onChange={e => setExtendNotes(e.target.value)} 
                    style={styles.input} 
                  />
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowExtendModal(false)} style={styles.btnSecondary}>
                  Cancelar
                </button>
                <button type="submit" disabled={actionLoading} style={{ ...styles.btnPrimary, backgroundColor: '#d97706' }}>
                  <Clock size={15} />
                  <span>{actionLoading ? 'Prorrogando...' : 'Confirmar Prorrogação'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

const styles = {
  tabContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem'
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    backgroundColor: '#fff',
    padding: '1rem 1.25rem',
    borderRadius: '10px',
    border: '1px solid var(--border-color)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
  },
  searchWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0.4rem 0.75rem',
    minWidth: '280px'
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontSize: '0.82rem',
    width: '100%'
  },
  clearBtn: {
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    color: '#94a3b8',
    fontSize: '1.1rem'
  },
  filterWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0.4rem 0.75rem'
  },
  filterSelect: {
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontSize: '0.82rem',
    color: '#334155',
    cursor: 'pointer'
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '1rem'
  },
  kpiCard: {
    backgroundColor: '#fff',
    padding: '1rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
  },
  kpiLabel: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontWeight: '700',
    textTransform: 'uppercase',
    display: 'block'
  },
  kpiValue: {
    fontSize: '1.5rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
    display: 'block',
    marginTop: '0.25rem'
  },
  tableCard: {
    backgroundColor: '#fff',
    borderRadius: '10px',
    border: '1px solid var(--border-color)',
    overflowX: 'auto',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left'
  },
  theadRow: {
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid var(--border-color)'
  },
  th: {
    padding: '0.75rem 1rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.02em'
  },
  trRow: {
    borderBottom: '1px solid #f1f5f9',
    transition: 'background-color 0.15s ease'
  },
  td: {
    padding: '0.75rem 1rem',
    fontSize: '0.85rem',
    verticalAlign: 'middle'
  },
  emptyTd: {
    textAlign: 'center',
    padding: '3rem 1rem',
    color: 'var(--text-secondary)'
  },
  unitBadge: {
    fontSize: '0.75rem',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    backgroundColor: '#f1f5f9',
    color: '#475569',
    fontWeight: '600'
  },
  statusBadge: {
    fontSize: '0.75rem',
    padding: '0.2rem 0.55rem',
    borderRadius: '6px',
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  progressBarBg: {
    width: '70px',
    height: '6px',
    backgroundColor: '#e2e8f0',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#16a34a',
    borderRadius: '3px'
  },
  btnPrimary: {
    backgroundColor: '#0891b2',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '0.5rem 1rem',
    fontWeight: '700',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    cursor: 'pointer'
  },
  btnSecondary: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.5rem 1rem',
    fontWeight: '700',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  btnSuccess: {
    backgroundColor: '#16a34a',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '0.5rem 1.25rem',
    fontWeight: '800',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    cursor: 'pointer'
  },
  btnOutlineSecondary: {
    backgroundColor: '#fff',
    color: '#0369a1',
    border: '1px solid #bae6fd',
    borderRadius: '6px',
    padding: '0.35rem 0.75rem',
    fontWeight: '700',
    fontSize: '0.78rem',
    cursor: 'pointer'
  },
  btnWhatsApp: {
    backgroundColor: '#22c55e',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '0.35rem 0.65rem',
    fontWeight: '700',
    fontSize: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    cursor: 'pointer'
  },
  actionBtnPrimary: {
    backgroundColor: '#e0f2fe',
    color: '#0284c7',
    border: '1px solid #bae6fd',
    borderRadius: '6px',
    padding: '0.35rem 0.65rem',
    fontWeight: '700',
    fontSize: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    cursor: 'pointer'
  },
  actionBtnSecondary: {
    backgroundColor: '#f8fafc',
    color: '#475569',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.35rem 0.65rem',
    fontWeight: '700',
    fontSize: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    cursor: 'pointer'
  },
  quickDayBtn: {
    backgroundColor: '#f1f5f9',
    color: '#334155',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.35rem 0.65rem',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  deleteIconBtn: {
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    padding: '0.25rem'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '1rem'
  },
  modalContentLarge: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '850px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
  },
  modalContentMedium: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '550px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
  },
  modalContentFull: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '1100px',
    maxHeight: '92vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
  },
  modalHeader: {
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  modalTitle: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0f172a'
  },
  closeBtn: {
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '1.4rem',
    color: '#94a3b8',
    cursor: 'pointer',
    lineHeight: 1
  },
  modalFooter: {
    padding: '1rem 1.25rem',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.75rem',
    backgroundColor: '#f8fafc'
  },
  formRow3: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gap: '0.75rem',
    marginBottom: '0.75rem'
  },
  formRow2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.75rem',
    marginBottom: '0.75rem'
  },
  label: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#475569',
    marginBottom: '0.25rem',
    display: 'block'
  },
  input: {
    width: '100%',
    padding: '0.45rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
    boxSizing: 'border-box'
  },
  select: {
    width: '100%',
    padding: '0.45rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
    backgroundColor: '#fff',
    boxSizing: 'border-box'
  },
  sectionBox: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.85rem',
    marginBottom: '0.85rem'
  },
  supplierCheckCard: {
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.5rem 0.65rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
    userSelect: 'none',
    transition: 'all 0.15s ease'
  },
  shareRowCard: {
    backgroundColor: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.75rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem'
  },
  homologationBar: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    marginBottom: '1rem'
  },
  matrixTable: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left'
  },
  matrixTheadRow: {
    backgroundColor: '#f8fafc',
    borderBottom: '2px solid #cbd5e1'
  },
  conditionCard: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.75rem 1rem'
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #e2e8f0',
    borderTop: '3px solid #0891b2',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    margin: '0 auto'
  },
  autocompleteDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: '4px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    zIndex: 1050,
    overflow: 'hidden'
  },
  autocompleteItem: {
    padding: '0.6rem 0.85rem',
    borderBottom: '1px solid #f1f5f9',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
    gap: '0.75rem'
  },
  itemCodeBadge: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: '#0369a1',
    backgroundColor: '#e0f2fe',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px'
  }
};
