import React, { useState, useEffect, useMemo } from 'react';
import { usePersistedTab } from '../../../hooks/usePersistedTab';
import { dbService } from '../../../firebase';
import { useUnit } from '../../../contexts/UnitContext';
import { parseDanfePdf } from '../../../utils/danfePdfParser';
import { parseBoletoPdf, parseBoletoImage, formatDigitableLine, cleanDigitableLine, barcode44ToDigitableLine } from '../../../utils/boletoParser';
import { getCachedDocumentModels } from '../../../utils/documentModelsEngine';
import { getLocalDateString, formatDateBR } from '../../../utils/dateUtils';
import { 
  Package, Boxes, Clock, Calendar, Plus, Search, 
  X, FileText, UploadCloud, Briefcase, Warehouse,
  CheckCircle2, AlertTriangle, AlertCircle, ArrowUpRight, ArrowDownLeft, Trash2, Edit,
  ArrowUpDown, ArrowUp, ArrowDown, RefreshCw, Send, ClipboardList, Repeat
} from 'lucide-react';

export function useStockLogic(currentUser) {
  const { activeUnitId, activeUnit, filterByActiveUnit, matchItemUnit } = useUnit();

  const safeArray = (val) => {
    if (Array.isArray(val)) return val;
    if (val && typeof val === 'object') return Object.values(val);
    return [];
  };

  const [activeTab, setActiveTab] = usePersistedTab('stock', 'inventory'); // 'inventory' | 'physical_inventory' | 'transfers' | 'invoices' | 'suppliers' | 'sectors' | 'transactions' | 'expiry' | 'loans'
  
  // Data States
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loans, setLoans] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [stockLocations, setStockLocations] = useState([]);
  const [inventories, setInventories] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [productBatches, setProductBatches] = useState([]);
  const [productKits, setProductKits] = useState([]);
  const [tenantSettings, setTenantSettings] = useState({ requisitionTTLHours: 1 });

  // Filtragem de Dados pela Unidade Ativa
  const currentItems = useMemo(() => filterByActiveUnit(items), [items, activeUnitId]);
  const currentTransactions = useMemo(() => filterByActiveUnit(transactions), [transactions, activeUnitId]);
  const currentInvoices = useMemo(() => filterByActiveUnit(invoices), [invoices, activeUnitId]);
  const currentLoans = useMemo(() => filterByActiveUnit(loans), [loans, activeUnitId]);
  const currentRequisitions = useMemo(() => filterByActiveUnit(requisitions), [requisitions, activeUnitId]);
  const currentInventories = useMemo(() => filterByActiveUnit(inventories), [inventories, activeUnitId]);
  const currentTransfers = useMemo(() => filterByActiveUnit(transfers), [transfers, activeUnitId]);
  const currentProductBatches = useMemo(() => filterByActiveUnit(productBatches), [productBatches, activeUnitId]);
  const currentSuppliers = useMemo(() => filterByActiveUnit(suppliers), [suppliers, activeUnitId]);
  
  // Traceability & Recall State
  const [traceabilitySearchTerm, setTraceabilitySearchTerm] = useState('');
  const [traceabilityResult, setTraceabilityResult] = useState({ batches: [], dispensations: [] });
  const [traceabilityLoading, setTraceabilityLoading] = useState(false);
  
  // Requisition Fulfillment Modal State
  const [showFulfillModal, setShowFulfillModal] = useState(false);
  const [fulfillingReq, setFulfillingReq] = useState(null);
  const [fulfillItems, setFulfillItems] = useState([]);
  const [fulfillmentNotes, setFulfillmentNotes] = useState('');
  
  // Physical Inventories Modal & Counting State
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [editingInventory, setEditingInventory] = useState(null);
  const [inventoryForm, setInventoryForm] = useState({
    title: '',
    locationId: '',
    notes: ''
  });
  const [showCountModal, setShowCountModal] = useState(false);
  const [countingInventory, setCountingInventory] = useState(null);
  const [countItems, setCountItems] = useState([]);

  // Stock Transfers Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState({
    originLocationId: '',
    destinationLocationId: '',
    itemId: '',
    quantity: '',
    batch: '',
    expiryDate: '',
    operator: 'Almoxarife João',
    notes: ''
  });

  // Product Kits Modal State (Kits de Insumos / Hemodiálise)
  const [showKitModal, setShowKitModal] = useState(false);
  const [editingKit, setEditingKit] = useState(null);
  const [kitForm, setKitForm] = useState({
    code: '',
    name: '',
    category: 'Hemodiálise',
    description: '',
    suggestedLocation: 'Salão 1',
    items: []
  });

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Modelos Aprendidos de Notas Fiscais e Boletos
  const [showModelTrainerModal, setShowModelTrainerModal] = useState(false);
  const [documentModels, setDocumentModels] = useState(() => getCachedDocumentModels());

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Column Sorting States for each tab
  const [inventorySort, setInventorySort] = useState({ key: 'name', direction: 'asc' });
  const [transactionSort, setTransactionSort] = useState({ key: 'date', direction: 'desc' });
  const [supplierSort, setSupplierSort] = useState({ key: 'name', direction: 'asc' });
  const [sectorSort, setSectorSort] = useState({ key: 'name', direction: 'asc' });
  const [invoiceSort, setInvoiceSort] = useState({ key: 'entryDate', direction: 'desc' });
  const [loanSort, setLoanSort] = useState({ key: 'loanDate', direction: 'desc' });
  const [kitSort, setKitSort] = useState({ key: 'name', direction: 'asc' });

  // Modals States
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    name: '',
    category: 'Insumo Clínico / MatMed',
    currentStock: '0',
    minStock: '10',
    unit: 'unidades',
    price: '0.00',
    hasBatchControl: false,
    isControlled: false,
    defaultSectorId: ''
  });

  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    cnpj: '',
    contact: '',
    phone: '',
    email: ''
  });

  const [showSectorModal, setShowSectorModal] = useState(false);
  const [editingSector, setEditingSector] = useState(null);
  const [sectorForm, setSectorForm] = useState({
    name: '',
    description: ''
  });

  // Loans Modal State (Empréstimos de Produtos / Medicamentos)
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);
  const [loanForm, setLoanForm] = useState({
    type: 'Concedido',
    productName: '',
    quantity: '1',
    unit: 'Caixa(s)',
    partnerName: '',
    loanDate: new Date().toISOString().substring(0, 10),
    expectedReturnDate: '',
    notes: ''
  });

  // Manual Transaction Modal State
  const [showTxForm, setShowTxForm] = useState(false);
  const [txForm, setTxForm] = useState({
    itemId: '',
    quantity: '',
    type: 'Entrada',
    batch: '',
    expiryDate: '',
    operator: 'Almoxarife João',
    notes: '',
    sectorId: ''
  });

  // XML & NFS-e Import Wizard States
  const [showXmlWizard, setShowXmlWizard] = useState(false);
  const [xmlWizardStep, setXmlWizardStep] = useState(1);
  const [xmlData, setXmlData] = useState(null);
  const [xmlError, setXmlError] = useState('');
  const [entryMode, setEntryMode] = useState('upload'); // 'upload' | 'manual'
  const [invoiceTypeFilter, setInvoiceTypeFilter] = useState('all'); // 'all' | 'product' | 'service'
  const [selectedInvoiceDetail, setSelectedInvoiceDetail] = useState(null);
  const [showInvoiceDetailModal, setShowInvoiceDetailModal] = useState(false);
  const [supplierMapping, setSupplierMapping] = useState({
    exists: false,
    id: '',
    name: '',
    cnpj: '',
    contact: '',
    phone: '',
    email: ''
  });
  const [itemMappings, setItemMappings] = useState([]);
  const [accountsPayable, setAccountsPayable] = useState([]);
  const [duplicateInvoiceWarning, setDuplicateInvoiceWarning] = useState(null);
  const [duplicateBoletoWarning, setDuplicateBoletoWarning] = useState(null);

  // Boleto Bancário no Assistente de Entrada
  const [boletoData, setBoletoData] = useState({
    fileUrl: '',
    fileName: '',
    digitableLine: '',
    dueDate: '',
    amount: ''
  });
  const [boletoLoading, setBoletoLoading] = useState(false);
  const [boletoError, setBoletoError] = useState('');

  // Formatters e Normalizadores
  const formatCnpj = (v) => {
    if (!v) return '';
    const clean = v.replace(/\D/g, '');
    if (clean.length !== 14) return v;
    return `${clean.substring(0, 2)}.${clean.substring(2, 5)}.${clean.substring(5, 8)}/${clean.substring(8, 12)}-${clean.substring(12, 14)}`;
  };

  const cleanCnpj = (v) => (v ? String(v).replace(/\D/g, '') : '');
  const cleanKey = (k) => String(k || '').replace(/[^a-zA-Z0-9]/g, '');
  const normalizeInvoiceNumber = (n) => String(n || '').trim().replace(/^0+/, '');

  // Verificação de Duplicidade de Notas Fiscais
  const checkDuplicateInvoice = (data, invoiceList = invoices, payList = accountsPayable) => {
    if (!data) return { isDuplicate: false };
    const num = normalizeInvoiceNumber(data.number);
    const key = cleanKey(data.accessKey);
    const cnpj = cleanCnpj(data.supplierCnpj || supplierMapping?.cnpj);
    const name = (data.supplierName || supplierMapping?.name || '').trim().toLowerCase();
    const currentUnit = getSelectedUnit();

    if (!num && !key) return { isDuplicate: false };

    // 1. Verificação por Chave de Acesso (NF-e 44 dígitos ou código verificador NFS-e)
    if (key && key.length >= 10) {
      const matchInv = (invoiceList || []).find(inv => {
        const invKey = cleanKey(inv.accessKey);
        return invKey && invKey.length >= 10 && invKey === key;
      });
      if (matchInv) {
        const crossUnit = matchInv.unitId && matchInv.unitId !== currentUnit;
        return {
          isDuplicate: true,
          invoice: matchInv,
          reason: `Chave de Acesso já cadastrada no sistema (${key.slice(0, 8)}...${key.slice(-4)})`,
          crossUnit,
          matchedBy: 'accessKey'
        };
      }

      const matchPay = (payList || []).find(p => {
        const pKey = cleanKey(p.accessKey);
        return pKey && pKey.length >= 10 && pKey === key;
      });
      if (matchPay) {
        return {
          isDuplicate: true,
          invoice: {
            number: matchPay.invoiceNumber || data.number,
            supplierName: matchPay.supplier,
            supplierCnpj: matchPay.cnpj,
            totalValue: matchPay.amount,
            entryDate: matchPay.dueDate || (matchPay.createdAt ? matchPay.createdAt.substring(0, 10) : ''),
            unit: matchPay.unit,
            unitId: matchPay.unitId,
            status: matchPay.status || 'Pendente'
          },
          reason: `Chave de Acesso já registrada no Contas a Pagar`,
          crossUnit: matchPay.unitId && matchPay.unitId !== currentUnit,
          matchedBy: 'accessKey'
        };
      }
    }

    // 2. Verificação por Número da Nota + Fornecedor
    if (num) {
      const matchInv = (invoiceList || []).find(inv => {
        const invNum = normalizeInvoiceNumber(inv.number);
        if (!invNum || invNum !== num) return false;

        const invCnpj = cleanCnpj(inv.supplierCnpj);
        if (cnpj && invCnpj && cnpj === invCnpj) return true;

        const invName = (inv.supplierName || '').trim().toLowerCase();
        if (name && invName && (name === invName || name.includes(invName) || invName.includes(name))) return true;

        return false;
      });

      if (matchInv) {
        const crossUnit = matchInv.unitId && matchInv.unitId !== currentUnit;
        return {
          isDuplicate: true,
          invoice: matchInv,
          reason: `Nota Fiscal Nº ${data.number} já cadastrada para o fornecedor "${matchInv.supplierName || name}"`,
          crossUnit,
          matchedBy: 'numberAndSupplier'
        };
      }

      const matchPay = (payList || []).find(p => {
        const pNum = normalizeInvoiceNumber(p.invoiceNumber);
        if (!pNum || pNum !== num) return false;

        const pCnpj = cleanCnpj(p.cnpj);
        if (cnpj && pCnpj && cnpj === pCnpj) return true;

        const pName = (p.supplier || '').trim().toLowerCase();
        if (name && pName && (name === pName || name.includes(pName) || pName.includes(name))) return true;

        return false;
      });

      if (matchPay) {
        return {
          isDuplicate: true,
          invoice: {
            number: matchPay.invoiceNumber || data.number,
            supplierName: matchPay.supplier,
            supplierCnpj: matchPay.cnpj,
            totalValue: matchPay.amount,
            entryDate: matchPay.dueDate || (matchPay.createdAt ? matchPay.createdAt.substring(0, 10) : ''),
            unit: matchPay.unit,
            unitId: matchPay.unitId,
            status: matchPay.status || 'Pendente'
          },
          reason: `Nota Fiscal Nº ${data.number} já consta no Contas a Pagar para o fornecedor "${matchPay.supplier || name}"`,
          crossUnit: matchPay.unitId && matchPay.unitId !== currentUnit,
          matchedBy: 'numberAndSupplier'
        };
      }
    }

    return { isDuplicate: false };
  };

  // Verificação de Duplicidade de Boletos Bancários
  const checkDuplicateBoleto = (digitableLine, currentInstallmentIndex = null, installmentsList = (xmlData?.installments || [])) => {
    const clean = cleanDigitableLine(digitableLine);
    if (!clean || clean.length < 30) return { isDuplicate: false };

    // 1. Checa contra títulos existentes no Contas a Pagar
    const matchedPayable = (accountsPayable || []).find(p => {
      const pClean = cleanDigitableLine(p.digitableLine);
      return pClean && pClean.length >= 30 && pClean === clean;
    });

    if (matchedPayable) {
      return {
        isDuplicate: true,
        payable: matchedPayable,
        reason: `Linha digitável já cadastrada no Contas a Pagar (Título: ${matchedPayable.description || matchedPayable.invoiceNumber || 'S/N'}, Fornecedor: ${matchedPayable.supplier}, Vencimento: ${matchedPayable.dueDate ? matchedPayable.dueDate.split('-').reverse().join('/') : 'N/I'}, Valor: R$ ${parseFloat(matchedPayable.amount || 0).toFixed(2)})`
      };
    }

    // 2. Checa contra parcelas de notas arquivadas
    for (const inv of (invoices || [])) {
      for (const inst of (inv.installments || [])) {
        const instClean = cleanDigitableLine(inst.digitableLine);
        if (instClean && instClean.length >= 30 && instClean === clean) {
          return {
            isDuplicate: true,
            payable: {
              supplier: inv.supplierName,
              invoiceNumber: inv.number,
              dueDate: inst.dueDate,
              amount: inst.amount,
              description: `Nota Nº ${inv.number} (Parcela ${inst.installmentNumber || '1/1'})`
            },
            reason: `Linha digitável já utilizada na Nota Fiscal Nº ${inv.number} (${inv.supplierName})`
          };
        }
      }
    }

    // 3. Checa duplicação entre parcelas da própria nota atual
    if (installmentsList && installmentsList.length > 1) {
      const duplicateIndex = installmentsList.findIndex((inst, idx) => {
        if (currentInstallmentIndex !== null && idx === currentInstallmentIndex) return false;
        const otherClean = cleanDigitableLine(inst.digitableLine);
        return otherClean && otherClean.length >= 30 && otherClean === clean;
      });

      if (duplicateIndex !== -1) {
        return {
          isDuplicate: true,
          reason: `Esta linha digitável já foi atribuída à Parcela ${installmentsList[duplicateIndex].installmentNumber || (duplicateIndex + 1)} da mesma nota.`
        };
      }
    }

    return { isDuplicate: false };
  };

  // Garante dados atualizados para validação pré-wizard e pré-commit
  const ensureInvoicesAndPayables = async () => {
    try {
      const [invList, payList] = await Promise.all([
        dbService.getPurchaseInvoices ? dbService.getPurchaseInvoices().catch(() => []) : [],
        dbService.getAccountsPayable ? dbService.getAccountsPayable().catch(() => []) : []
      ]);
      const safeInv = safeArray(invList);
      const safePay = safeArray(payList);
      setInvoices(safeInv);
      setAccountsPayable(safePay);
      return { invList: safeInv, payList: safePay };
    } catch (e) {
      console.warn('Erro ao atualizar notas e contas a pagar:', e);
      return { invList: invoices, payList: accountsPayable };
    }
  };

  // Sugestão 1: Adição/Remoção Dinâmica de Itens na Nota de Produtos (NF-e Manual)
  const handleAddItemMapping = () => {
    const newItemCode = `PROD-${(itemMappings.length + 1).toString().padStart(2, '0')}`;
    const defaultItem = items[0];
    setItemMappings(prev => [
      ...prev,
      {
        xmlCode: newItemCode,
        xmlName: defaultItem ? defaultItem.name : 'Novo Insumo Clínico',
        quantity: 1,
        price: defaultItem ? (parseFloat(defaultItem.price) || 0) : 0,
        batch: '',
        expiryDate: '',
        mappedItemId: defaultItem ? defaultItem.id : 'CREATE_NEW'
      }
    ]);
  };

  const handleRemoveItemMapping = (indexOrCode) => {
    setItemMappings(prev => prev.filter((m, idx) => idx !== indexOrCode && m.xmlCode !== indexOrCode));
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchTabData(activeTab);
  }, [activeTab]);

  const getTimeRemaining = (createdAt) => {
    if (!createdAt) return null;
    const ttlHours = parseFloat(tenantSettings?.requisitionTTLHours) || 1;
    const ttlMs = ttlHours * 60 * 60 * 1000;
    const createdMs = new Date(createdAt).getTime();
    if (isNaN(createdMs)) return null;
    const diff = (createdMs + ttlMs) - Date.now();
    if (diff <= 0) return { expired: true, text: 'Expirada', mins: 0 };
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return { expired: false, text: `${mins}m restantes`, mins, urgent: mins <= 15, attention: mins <= 30 };
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return { expired: false, text: `${hrs}h ${remMins}m`, mins, urgent: false, attention: false };
  };

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // Garante execução prévia da saneamento/migração de notas antes de carregar saldos e títulos
      const invList = dbService.getPurchaseInvoices ? await dbService.getPurchaseInvoices().catch(() => []) : [];
      const [itemList, supList, secList, catList, locList, batchList, kitList, reqList, tSettings, payList] = await Promise.all([
        dbService.getInventoryItems ? dbService.getInventoryItems().catch(() => []) : [],
        dbService.getSuppliers ? dbService.getSuppliers().catch(() => []) : [],
        dbService.getStockSectors ? dbService.getStockSectors().catch(() => []) : [],
        dbService.getProductCategories ? dbService.getProductCategories().catch(() => []) : [],
        dbService.getStockLocations ? dbService.getStockLocations().catch(() => []) : [],
        dbService.getProductBatches ? dbService.getProductBatches().catch(() => []) : [],
        dbService.getProductKits ? dbService.getProductKits().catch(() => []) : [],
        dbService.getMaterialRequisitions ? dbService.getMaterialRequisitions().catch(() => []) : [],
        dbService.getTenantSettings ? dbService.getTenantSettings().catch(() => ({ requisitionTTLHours: 1 })) : { requisitionTTLHours: 1 },
        dbService.getAccountsPayable ? dbService.getAccountsPayable().catch(() => []) : []
      ]);
      
      setItems(safeArray(itemList));
      setSuppliers(safeArray(supList));
      setSectors(safeArray(secList));
      setStockLocations(safeArray(locList));
      setProductBatches(safeArray(batchList));
      setProductKits(safeArray(kitList));
      setRequisitions(safeArray(reqList));
      setInvoices(safeArray(invList));
      setAccountsPayable(safeArray(payList));
      if (tSettings) setTenantSettings(tSettings);
      setCategoriesList((catList && safeArray(catList).length > 0) ? safeArray(catList) : [
        { id: 'cat-matmed', name: 'MatMed' },
        { id: 'cat-medicamento', name: 'Medicamento' },
        { id: 'cat-controlado', name: 'Controlado' },
        { id: 'cat-concentrado', name: 'Concentrado' },
        { id: 'cat-capilar', name: 'Dialisador' },
        { id: 'cat-linhas', name: 'Linhas' },
        { id: 'cat-fistula', name: 'Acesso' },
        { id: 'cat-curativo', name: 'Curativo' },
        { id: 'cat-opme', name: 'OPME' },
        { id: 'cat-fios', name: 'Sutura' },
        { id: 'cat-descartaveis', name: 'Descartáveis' },
        { id: 'cat-epi', name: 'EPI' },
        { id: 'cat-limpeza', name: 'Higiene' },
        { id: 'cat-osmose', name: 'Osmose' },
        { id: 'cat-peritoneal', name: 'Peritoneal' },
        { id: 'cat-nutricao', name: 'Nutrição' },
        { id: 'cat-ti', name: 'Tecnologia' },
        { id: 'cat-manutencao', name: 'Manutenção' },
        { id: 'cat-escritorio', name: 'Escritório' },
        { id: 'cat-patrimonio', name: 'Patrimônio' }
      ]);

      if (itemList && itemList.length > 0) {
        setTxForm(f => ({ 
          ...f, 
          itemId: itemList[0].id,
          sectorId: locList?.[0]?.id || secList?.[0]?.id || ''
        }));
        setItemForm(f => ({
          ...f,
          defaultSectorId: locList?.[0]?.id || secList?.[0]?.id || ''
        }));
      }

      if (dbService.getDocumentModels) {
        dbService.getDocumentModels()
          .then(modelsList => {
            if (Array.isArray(modelsList)) setDocumentModels(modelsList);
          })
          .catch(() => {});
      }

      if (locList && locList.length > 0) {
        setInventoryForm(f => ({ ...f, locationId: locList[0].id }));
        setTransferForm(f => ({
          ...f,
          originLocationId: locList[0].id,
          destinationLocationId: locList[1]?.id || locList[0].id,
          itemId: itemList?.[0]?.id || ''
        }));
      }
    } catch (err) {
      console.error(err);
      showAlert('Erro ao carregar dados iniciais do estoque.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async (tab) => {
    try {
      if (tab === 'invoices') {
        if (dbService.getDocumentModels) {
          dbService.getDocumentModels()
            .then(modelsList => {
              if (Array.isArray(modelsList)) setDocumentModels(modelsList);
            })
            .catch(() => {});
        }
        const invList = await (dbService.getPurchaseInvoices ? dbService.getPurchaseInvoices().catch(() => []) : []);
        let payList = [];
        try {
          if (dbService.getAccountsPayable) {
            payList = await dbService.getAccountsPayable().catch(() => []);
          }
        } catch (e) {
          console.warn('Erro ao carregar accounts_payable para cruzar valores:', e);
        }

        const enrichedInvoices = safeArray(invList).map(inv => {
          let val = parseFloat(inv.totalValue) || 0;
          if (val <= 0) {
            // 1. Tentar soma das parcelas registradas no documento
            const instSum = (inv.installments || []).reduce((acc, inst) => acc + (parseFloat(inst.amount) || 0), 0);
            if (instSum > 0) {
              val = instSum;
            } else if (payList.length > 0) {
              // 2. Cruzar com Contas a Pagar do financeiro gerado durante a entrada
              const matched = payList.filter(p => 
                (inv.number && String(p.invoiceNumber) === String(inv.number)) ||
                (inv.accessKey && p.accessKey && String(p.accessKey) === String(inv.accessKey)) ||
                (inv.number && (p.description || '').includes(String(inv.number)))
              );
              const paySum = matched.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
              if (paySum > 0) {
                val = paySum;
                // Auto-correção persistente no banco de dados
                if (dbService.updatePurchaseInvoice) {
                  dbService.updatePurchaseInvoice(inv.id, { totalValue: paySum, invoiceType: 'service' }).catch(() => {});
                }
              }
            }
          }
          return { ...inv, totalValue: val };
        });
        setInvoices(enrichedInvoices);
      } else if (tab === 'transactions' && transactions.length === 0) {
        const txList = await (dbService.getStockTransactions ? dbService.getStockTransactions().catch(() => []) : []);
        // Slice to 100 max to prevent React memory rendering crash (Tela Branca)
        setTransactions(safeArray(txList).slice(0, 100));
      } else if (tab === 'requisitions' && requisitions.length === 0) {
        const reqList = await (dbService.getMaterialRequisitions ? dbService.getMaterialRequisitions().catch(() => []) : []);
        setRequisitions(safeArray(reqList));
      } else if (tab === 'physical_inventory' && inventories.length === 0) {
        const invsList = await (dbService.getInventories ? dbService.getInventories().catch(() => []) : []);
        setInventories(safeArray(invsList));
      } else if (tab === 'transfers' && transfers.length === 0) {
        const transList = await (dbService.getStockTransfers ? dbService.getStockTransfers().catch(() => []) : []);
        setTransfers(safeArray(transList));
      } else if (tab === 'loans' && loans.length === 0) {
        const loanList = await (dbService.getStockLoans ? dbService.getStockLoans().catch(() => []) : []);
        setLoans(safeArray(loanList));
      } else if (tab === 'expiry') {
        const bList = await (dbService.getProductBatches ? dbService.getProductBatches().catch(() => []) : []);
        setProductBatches(safeArray(bList));
      } else if (tab === 'kits' && productKits.length === 0) {
        const kitList = await (dbService.getProductKits ? dbService.getProductKits().catch(() => []) : []);
        setProductKits(safeArray(kitList));
      }
    } catch (err) {
      console.error(`Erro ao carregar dados da aba ${tab}:`, err);
    }
  };

  const fetchData = async () => {
    await fetchInitialData();
    await fetchTabData(activeTab);
  };

  const showAlert = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  // Sorting Helper Functions
  const sortData = (list, sortConfig) => {
    if (!Array.isArray(list)) return [];
    if (!sortConfig || !sortConfig.key) return list;
    return [...list].sort((a, b) => {
      let valA = (a && a[sortConfig.key]) ?? '';
      let valB = (b && b[sortConfig.key]) ?? '';

      if (['currentStock', 'minStock', 'price', 'quantity', 'totalValue'].includes(sortConfig.key)) {
        valA = parseFloat(valA) || 0;
        valB = parseFloat(valB) || 0;
      } else {
        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();
      }

      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  const renderSortHeader = (label, key, currentSort, setSort) => {
    const isActive = currentSort.key === key;
    return (
      <th 
        style={{ padding: '0.75rem 1rem', fontWeight: '600', color: '#64748b', borderBottom: '1px solid var(--border-color)', backgroundColor: '#f8fafc', textAlign: 'left', cursor: 'pointer', userSelect: 'none' }} 
        onClick={() => {
          setSort({
            key,
            direction: isActive && currentSort.direction === 'asc' ? 'desc' : 'asc'
          });
        }}
        title={`Clique para ordenar por ${label}`}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span>{label}</span>
          {isActive ? (
            currentSort.direction === 'asc' ? <ArrowUp size={13} color="#10b981" /> : <ArrowDown size={13} color="#10b981" />
          ) : (
            <ArrowUpDown size={12} color="#94a3b8" />
          )}
        </div>
      </th>
    );
  };

  // ----------------------------------------------------
  // Item Methods
  // ----------------------------------------------------
  const handleOpenAddModal = () => {
    setEditingItem(null);
    setItemForm({
      name: '',
      category: categoriesList[0]?.name || 'MatMed',
      currentStock: '0',
      minStock: '10',
      unit: 'unidades',
      price: '0.00',
      hasBatchControl: false,
      isControlled: false,
      defaultSectorId: stockLocations[0]?.id || sectors[0]?.id || '',
      purchasingSector: ''
    });
    setShowItemModal(true);
  };

  const handleOpenEditModal = (item) => {
    setEditingItem(item);
    setItemForm({
      name: item.name || '',
      category: item.category || (categoriesList[0]?.name || 'MatMed'),
      currentStock: (item.currentStock ?? 0).toString(),
      minStock: (item.minStock ?? 0).toString(),
      unit: item.unit || 'unidades',
      price: item.price ? item.price.toString() : '0.00',
      hasBatchControl: !!item.hasBatchControl,
      isControlled: !!item.isControlled,
      defaultSectorId: item.defaultSectorId || item.defaultLocationId || (stockLocations[0]?.id || sectors[0]?.id || ''),
      purchasingSector: item.purchasingSector || ''
    });
    setShowItemModal(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemForm.name) return showAlert('Nome do item é obrigatório.', 'warning');

    setActionLoading(true);
    try {
      const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';

      const data = {
        name: itemForm.name,
        category: itemForm.category,
        currentStock: parseFloat(itemForm.currentStock) || 0,
        minStock: parseFloat(itemForm.minStock) || 0,
        unit: itemForm.unit,
        price: parseFloat(itemForm.price) || 0,
        hasBatchControl: !!itemForm.hasBatchControl,
        isControlled: !!itemForm.isControlled,
        defaultSectorId: itemForm.defaultSectorId,
        purchasingSector: itemForm.purchasingSector || '',
        unitId: targetUnitId,
        unit: targetUnit
      };

      if (editingItem) {
        await dbService.updateInventoryItem(editingItem.id, data);
        showAlert('Item atualizado com sucesso!', 'success');
      } else {
        await dbService.createInventoryItem(data);
        showAlert('Item cadastrado com sucesso!', 'success');
      }
      setShowItemModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao salvar item no catálogo.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuickPurchaseRequest = async (item) => {
    setActionLoading(true);
    try {
      const neededQty = Math.max(10, (parseFloat(item.minStock) * 2) - parseFloat(item.currentStock));
      await dbService.createPurchase({
        type: 'Reposição',
        selectedStockId: item.id,
        productId: item.id,
        productName: item.name,
        quantity: neededQty,
        justification: `Reposição automática gerada por Estoque Crítico (Saldo: ${item.currentStock}, Mínimo: ${item.minStock}).`,
        sector: item.category || 'Almoxarifado',
        status: 'Aguardando Gestor',
        requesterName: 'Almoxarifado (Estoque)',
        requesterEmail: 'estoque@clinica.com',
        history: [
          { status: 'Aguardando Gestor', date: new Date().toISOString(), message: `Solicitação gerada automaticamente pelo alerta de estoque baixo no almoxarifado.` }
        ]
      });
      showAlert(`Solicitação de compra para "${item.name}" enviada para o Portal de Compras com sucesso!`, 'success');
    } catch (err) {
      console.error(err);
      showAlert('Erro ao enviar solicitação de compra.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Supplier Methods
  // ----------------------------------------------------
  const handleOpenSupplierAdd = () => {
    setEditingSupplier(null);
    setSupplierForm({ name: '', cnpj: '', contact: '', phone: '', email: '' });
    setShowSupplierModal(true);
  };

  const handleOpenSupplierEdit = (supplier) => {
    setEditingSupplier(supplier);
    setSupplierForm({
      name: supplier.name,
      cnpj: supplier.cnpj || '',
      contact: supplier.contact || '',
      phone: supplier.phone || '',
      email: supplier.email || ''
    });
    setShowSupplierModal(true);
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    if (!supplierForm.name) return showAlert('Razão social/nome é obrigatório.', 'warning');

    setActionLoading(true);
    try {
      if (editingSupplier) {
        await dbService.updateSupplier(editingSupplier.id, supplierForm);
        showAlert('Fornecedor atualizado!', 'success');
      } else {
        await dbService.createSupplier({
          ...supplierForm,
          unitId: activeUnitId,
          unit: activeUnit?.name || (activeUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim'),
          units: [activeUnitId]
        });
        showAlert('Fornecedor cadastrado!', 'success');
      }
      setShowSupplierModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao salvar fornecedor.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Sector Methods
  // ----------------------------------------------------
  const handleOpenSectorAdd = () => {
    setEditingSector(null);
    setSectorForm({ name: '', description: '' });
    setShowSectorModal(true);
  };

  const handleOpenSectorEdit = (sec) => {
    setEditingSector(sec);
    setSectorForm({
      name: sec.name,
      description: sec.description || ''
    });
    setShowSectorModal(true);
  };

  const handleSaveSector = async (e) => {
    e.preventDefault();
    if (!sectorForm.name) return showAlert('Nome do setor é obrigatório.', 'warning');

    setActionLoading(true);
    try {
      if (editingSector) {
        await dbService.updateStockSector(editingSector.id, sectorForm);
        showAlert('Setor de estoque atualizado!', 'success');
      } else {
        await dbService.createStockSector(sectorForm);
        showAlert('Setor de estoque cadastrado!', 'success');
      }
      setShowSectorModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao salvar setor de estoque.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };
  const handleDeleteItem = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este item do catálogo de estoque?')) return;
    setActionLoading(true);
    try {
      if (dbService.deleteInventoryItem) await dbService.deleteInventoryItem(id);
      showAlert('Item excluído do catálogo.', 'success');
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir item.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSupplier = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este fornecedor?')) return;
    setActionLoading(true);
    try {
      if (dbService.deleteSupplier) await dbService.deleteSupplier(id);
      showAlert('Fornecedor excluído.', 'success');
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir fornecedor.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSector = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este setor físico?')) return;
    setActionLoading(true);
    try {
      if (dbService.deleteStockSector) await dbService.deleteStockSector(id);
      showAlert('Setor de estoque excluído.', 'success');
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir setor.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Product Kit Methods (Kits de Insumos)
  // ----------------------------------------------------
  const handleOpenKitAdd = () => {
    setEditingKit(null);
    setKitForm({
      code: `KIT-${String((productKits || []).length + 1).padStart(3, '0')}`,
      name: '',
      category: 'Hemodiálise',
      description: '',
      suggestedLocation: 'Salão 1',
      items: []
    });
    setShowKitModal(true);
  };

  const handleOpenKitEdit = (kit) => {
    setEditingKit(kit);
    setKitForm({
      code: kit.code || '',
      name: kit.name || '',
      category: kit.category || 'Hemodiálise',
      description: kit.description || '',
      suggestedLocation: kit.suggestedLocation || 'Salão 1',
      items: kit.items ? [...kit.items] : []
    });
    setShowKitModal(true);
  };

  const handleKitItemAdd = (itemId, quantity = 1) => {
    const itemObj = items.find(i => i.id === itemId);
    if (!itemObj) return;
    const existing = kitForm.items.find(i => i.itemId === itemId);
    if (existing) {
      setKitForm({
        ...kitForm,
        items: kitForm.items.map(i => i.itemId === itemId ? { ...i, quantity: i.quantity + quantity } : i)
      });
    } else {
      setKitForm({
        ...kitForm,
        items: [
          ...kitForm.items,
          {
            itemId: itemObj.id,
            itemName: itemObj.name,
            unit: itemObj.unit || 'unidades',
            quantity: quantity,
            price: parseFloat(itemObj.price) || 0,
            isControlled: !!itemObj.isControlled
          }
        ]
      });
    }
  };

  const handleKitItemRemove = (itemId) => {
    setKitForm({
      ...kitForm,
      items: kitForm.items.filter(i => i.itemId !== itemId)
    });
  };

  const handleKitItemQtyChange = (itemId, newQty) => {
    const qty = Math.max(1, parseFloat(newQty) || 1);
    setKitForm({
      ...kitForm,
      items: kitForm.items.map(i => i.itemId === itemId ? { ...i, quantity: qty } : i)
    });
  };

  const handleSaveKit = async (e) => {
    e?.preventDefault();
    if (!kitForm.name.trim()) {
      showAlert('Nome do Kit é obrigatório.', 'warning');
      return;
    }
    if (!kitForm.items || kitForm.items.length === 0) {
      showAlert('Adicione pelo menos um insumo componente ao Kit.', 'warning');
      return;
    }

    setActionLoading(true);
    try {
      const calculatedCost = kitForm.items.reduce((acc, it) => {
        const itemObj = items.find(i => i.id === it.itemId);
        const itemPrice = parseFloat(itemObj?.price) || (parseFloat(it.price) || 0);
        return acc + (itemPrice * (parseFloat(it.quantity) || 1));
      }, 0);

      const hasControlled = kitForm.items.some(it => {
        const itemObj = items.find(i => i.id === it.itemId);
        return itemObj?.isControlled || it.isControlled;
      });

      const payload = {
        ...kitForm,
        id: editingKit ? editingKit.id : undefined,
        totalCost: calculatedCost,
        hasControlledMedicine: hasControlled
      };

      const saved = await dbService.saveProductKit(payload);
      if (editingKit) {
        setProductKits(prev => prev.map(k => k.id === saved.id ? saved : k));
        showAlert(`Kit "${saved.name}" atualizado com sucesso!`, 'success');
      } else {
        setProductKits(prev => [saved, ...prev]);
        showAlert(`Kit "${saved.name}" cadastrado com sucesso!`, 'success');
      }
      setShowKitModal(false);
    } catch (err) {
      console.error('Erro ao salvar kit:', err);
      showAlert('Erro ao salvar kit de produtos.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteKit = async (kitId, kitName) => {
    if (!window.confirm(`Deseja realmente excluir o kit "${kitName}"?`)) return;
    try {
      await dbService.deleteProductKit(kitId);
      setProductKits(prev => prev.filter(k => k.id !== kitId));
      showAlert(`Kit "${kitName}" removido com sucesso.`, 'success');
    } catch (err) {
      console.error(err);
      showAlert('Erro ao excluir kit de produtos.', 'danger');
    }
  };

  // ----------------------------------------------------
  // Stock Loans Methods (Empréstimos)
  // ----------------------------------------------------
  const handleOpenLoanAdd = () => {
    setEditingLoan(null);
    setLoanForm({
      type: 'Concedido',
      productName: items[0]?.name || '',
      quantity: '1',
      unit: 'Caixa(s)',
      partnerName: '',
      loanDate: new Date().toISOString().substring(0, 10),
      expectedReturnDate: '',
      notes: ''
    });
    setShowLoanModal(true);
  };

  const handleOpenLoanEdit = (loan) => {
    setEditingLoan(loan);
    setLoanForm({
      type: loan.type,
      productName: loan.productName,
      quantity: String(loan.quantity),
      unit: loan.unit || 'Caixa(s)',
      partnerName: loan.partnerName,
      loanDate: loan.loanDate || new Date().toISOString().substring(0, 10),
      expectedReturnDate: loan.expectedReturnDate || '',
      notes: loan.notes || ''
    });
    setShowLoanModal(true);
  };

  const handleSaveLoan = async (e) => {
    e.preventDefault();
    if (!loanForm.productName || !loanForm.partnerName) {
      return showAlert('Informe o produto e a instituição parceira.', 'warning');
    }

    setActionLoading(true);
    try {
      const payload = {
        ...loanForm,
        ...(editingLoan ? { id: editingLoan.id, status: editingLoan.status } : { status: 'Ativo' })
      };
      await dbService.saveStockLoan(payload);
      showAlert(editingLoan ? 'Empréstimo atualizado com sucesso!' : 'Empréstimo de produto cadastrado com sucesso!', 'success');
      setShowLoanModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao salvar empréstimo.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnLoan = async (loan) => {
    if (!window.confirm(`Confirmar a devolução/baixa do empréstimo de "${loan.productName}" com ${loan.partnerName}?`)) return;
    setActionLoading(true);
    try {
      await dbService.returnStockLoan(loan.id);
      showAlert(`Empréstimo de "${loan.productName}" marcado como Devolvido!`, 'success');
      fetchData();
    } catch (err) {
      showAlert('Erro ao dar baixa no empréstimo.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteLoan = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir o registro deste empréstimo?')) return;
    setActionLoading(true);
    try {
      await dbService.deleteStockLoan(id);
      showAlert('Empréstimo excluído com sucesso.', 'success');
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir empréstimo.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Physical Inventories Handlers
  // ----------------------------------------------------
  const handleOpenInventoryAdd = () => {
    setEditingInventory(null);
    setInventoryForm({
      title: `Inventário Físico - ${new Date().toLocaleDateString('pt-BR')}`,
      locationId: stockLocations[0]?.id || '',
      notes: ''
    });
    setShowInventoryModal(true);
  };

  const handleSaveInventory = async (e) => {
    e.preventDefault();
    if (!inventoryForm.title || !inventoryForm.locationId) {
      return showAlert('Título e Local de Estoque são obrigatórios.', 'warning');
    }
    setActionLoading(true);
    try {
      const loc = stockLocations.find(l => l.id === inventoryForm.locationId);
      const payload = {
        title: inventoryForm.title,
        locationId: inventoryForm.locationId,
        locationName: loc ? loc.name : 'Estoque Geral',
        notes: inventoryForm.notes,
        status: 'Em Andamento',
        items: items.map(i => ({
          itemId: i.id,
          itemName: i.name,
          category: i.category,
          unit: i.unit,
          price: i.price,
          systemCount: i.currentStock,
          physicalCount: i.currentStock
        }))
      };
      await dbService.saveInventory(payload);
      showAlert('Inventário físico aberto com sucesso! Digite as contagens.', 'success');
      setShowInventoryModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao abrir inventário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenCountModal = (inv) => {
    setCountingInventory(inv);
    if (inv.items && inv.items.length > 0) {
      setCountItems(inv.items);
    } else {
      setCountItems(items.map(i => ({
        itemId: i.id,
        itemName: i.name,
        category: i.category,
        unit: i.unit,
        price: i.price,
        systemCount: i.currentStock,
        physicalCount: i.currentStock
      })));
    }
    setShowCountModal(true);
  };

  const handleUpdatePhysicalCount = (itemId, val) => {
    setCountItems(list => list.map(item => {
      if (item.itemId === itemId) {
        return { ...item, physicalCount: val };
      }
      return item;
    }));
  };

  const handleSaveCountDraft = async () => {
    if (!countingInventory) return;
    setActionLoading(true);
    try {
      await dbService.saveInventory({
        ...countingInventory,
        items: countItems
      });
      showAlert('Contagem física salva como rascunho.', 'success');
      setShowCountModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao salvar contagem.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalizeInventorySubmit = async () => {
    if (!countingInventory) return;
    if (!window.confirm('Atenção: Ao concluir o inventário, os saldos de estoque do sistema serão ATUALIZADOS AUTOMATICAMENTE conforme a contagem física! Deseja continuar?')) return;
    
    setActionLoading(true);
    try {
      await dbService.finalizeInventory(countingInventory.id, countItems, 'Auditor de Estoque');
      showAlert('Inventário finalizado e saldos de estoque ajustados com sucesso!', 'success');
      setShowCountModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao finalizar inventário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteInventory = async (id, title) => {
    if (!window.confirm(`Deseja cancelar/excluir o inventário "${title}"?`)) return;
    setActionLoading(true);
    try {
      await dbService.deleteInventory(id);
      showAlert('Inventário excluído.', 'success');
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir inventário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Stock Transfers Handlers
  // ----------------------------------------------------
  const handleOpenTransferModal = () => {
    if (stockLocations.length < 2) {
      return showAlert('Você precisa ter pelo menos 2 locais de estoque cadastrados para efetuar transferências. Cadastre em Módulo T.I > Locais de Estoque.', 'warning');
    }
    if (items.length === 0) {
      return showAlert('Cadastre produtos no catálogo antes de efetuar transferências.', 'warning');
    }
    setTransferForm({
      originLocationId: stockLocations[0].id,
      destinationLocationId: stockLocations[1]?.id || stockLocations[0].id,
      itemId: items[0].id,
      quantity: '1',
      batch: '',
      expiryDate: '',
      operator: 'Almoxarife João',
      notes: ''
    });
    setShowTransferModal(true);
  };

  const handleSaveTransfer = async (e) => {
    e.preventDefault();
    if (transferForm.originLocationId === transferForm.destinationLocationId) {
      return showAlert('O local de origem e destino devem ser diferentes!', 'warning');
    }
    const qty = parseFloat(transferForm.quantity);
    if (isNaN(qty) || qty <= 0) return showAlert('Insira uma quantidade válida.', 'warning');

    const selectedItem = items.find(i => i.id === transferForm.itemId);
    if (!selectedItem) return showAlert('Produto não encontrado.', 'warning');

    if (selectedItem.currentStock < qty) {
      return showAlert(`Estoque insuficiente no local de origem! Saldo disponível: ${selectedItem.currentStock} ${selectedItem.unit}`, 'danger');
    }

    const originLoc = stockLocations.find(l => l.id === transferForm.originLocationId);
    const destLoc = stockLocations.find(l => l.id === transferForm.destinationLocationId);

    setActionLoading(true);
    try {
      await dbService.saveStockTransfer({
        originLocationId: transferForm.originLocationId,
        originLocationName: originLoc ? originLoc.name : 'Origem',
        destinationLocationId: transferForm.destinationLocationId,
        destinationLocationName: destLoc ? destLoc.name : 'Destino',
        itemId: transferForm.itemId,
        itemName: selectedItem.name,
        quantity: qty,
        unit: selectedItem.unit || 'unidades',
        batch: transferForm.batch || 'TRANSF',
        expiryDate: transferForm.expiryDate || '',
        operator: transferForm.operator,
        notes: transferForm.notes
      });

      showAlert(`Transferência de ${qty} ${selectedItem.unit} de "${selectedItem.name}" realizada com sucesso!`, 'success');
      setShowTransferModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao registrar transferência.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTransfer = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este registro de transferência?')) return;
    setActionLoading(true);
    try {
      await dbService.deleteStockTransfer(id);
      showAlert('Registro de transferência excluído.', 'success');
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir transferência.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Manual Transaction Methods
  // ----------------------------------------------------
  const handleOpenTxForm = () => {
    if (items.length === 0) {
      return showAlert('Cadastre pelo menos um item no estoque antes de realizar movimentações.', 'warning');
    }
    setTxForm({
      itemId: items[0].id,
      quantity: '',
      type: 'Entrada',
      batch: '',
      expiryDate: '',
      operator: 'Almoxarife João',
      notes: '',
      sectorId: sectors[0]?.id || ''
    });
    setShowTxForm(true);
  };

  const handleSaveTransaction = async (e) => {
    e.preventDefault();
    if (!txForm.itemId || !txForm.quantity) return showAlert('Selecione o item e a quantidade.', 'warning');

    const qty = parseFloat(txForm.quantity);
    if (isNaN(qty) || qty <= 0) return showAlert('A quantidade deve ser maior que zero.', 'warning');

    const selectedItem = items.find(i => i.id === txForm.itemId);
    if (txForm.type === 'Saída' && selectedItem.currentStock < qty) {
      return showAlert(`Estoque insuficiente! Saldo atual: ${selectedItem.currentStock} ${selectedItem.unit}`, 'danger');
    }

    setActionLoading(true);
    try {
      await dbService.createStockTransaction({
        itemId: txForm.itemId,
        itemName: selectedItem.name,
        quantity: qty,
        type: txForm.type,
        batch: txForm.batch,
        expiryDate: txForm.expiryDate,
        operator: txForm.operator,
        notes: txForm.notes,
        sectorId: txForm.sectorId
      });

      if (txForm.type === 'Entrada' && txForm.batch && dbService.upsertProductBatchOnEntry) {
        await dbService.upsertProductBatchOnEntry({
          itemId: txForm.itemId,
          itemName: selectedItem.name,
          batchNumber: txForm.batch,
          expiryDate: txForm.expiryDate || '',
          quantity: qty,
          unit: selectedItem.unit || 'unidades',
          costPrice: selectedItem.price || 0,
          supplierName: 'Entrada Manual',
          invoiceNumber: 'MANUAL',
          sectorId: txForm.sectorId
        });
      }

      showAlert('Movimentação registrada com sucesso!', 'success');
      setShowTxForm(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao registrar movimentação.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Requisition Fulfillment Methods (Atendimento de Requisições & Rastreabilidade)
  // ----------------------------------------------------
  const handleOpenFulfillModal = (req) => {
    setFulfillingReq(req);
    const initialItems = req.items ? req.items.map(i => {
      // Find candidate batches for this item ordered by FEFO (expiryDate asc)
      const itemBatches = (productBatches || [])
        .filter(b => b.itemId === i.itemId && (parseFloat(b.currentQuantity) || 0) > 0)
        .sort((a, b) => new Date(a.expiryDate || '9999-12-31') - new Date(b.expiryDate || '9999-12-31'));

      const bestBatch = itemBatches.length > 0 ? itemBatches[0] : null;

      return {
        ...i,
        deliveredQuantity: i.deliveredQuantity > 0 ? i.deliveredQuantity : i.requestedQuantity,
        batchId: i.batchId || (bestBatch ? bestBatch.id : ''),
        batchNumber: i.batchNumber || (bestBatch ? bestBatch.batchNumber : (i.batch || '')),
        expiryDate: i.expiryDate || (bestBatch ? bestBatch.expiryDate : '')
      };
    }) : [];
    setFulfillItems(initialItems);
    setFulfillmentNotes(req.fulfillment?.notes || '');
    setShowFulfillModal(true);
  };

  const handleFulfillQuantityChange = (index, val) => {
    const qty = parseInt(val, 10);
    const updated = [...fulfillItems];
    updated[index].deliveredQuantity = isNaN(qty) || qty < 0 ? 0 : qty;
    setFulfillItems(updated);
  };

  const handleFulfillBatchChange = (index, selectedBatchId) => {
    const updated = [...fulfillItems];
    if (!selectedBatchId) {
      updated[index].batchId = '';
      updated[index].batchNumber = '';
      updated[index].expiryDate = '';
    } else {
      const foundBatch = (productBatches || []).find(b => b.id === selectedBatchId);
      if (foundBatch) {
        updated[index].batchId = foundBatch.id;
        updated[index].batchNumber = foundBatch.batchNumber;
        updated[index].expiryDate = foundBatch.expiryDate;
      }
    }
    setFulfillItems(updated);
  };

  const handleFulfillManualBatchChange = (index, field, value) => {
    const updated = [...fulfillItems];
    updated[index][field] = value;
    setFulfillItems(updated);
  };

  const handleFillAllRequestedQuantity = () => {
    const updated = fulfillItems.map(i => ({
      ...i,
      deliveredQuantity: i.requestedQuantity
    }));
    setFulfillItems(updated);
  };

  const handleProcessFulfillment = async (targetStatus) => {
    if (!fulfillingReq) return;

    setActionLoading(true);
    try {
      let finalStatus = targetStatus;
      
      if (targetStatus === 'AUTO') {
        const totalRequested = fulfillItems.reduce((acc, i) => acc + (i.requestedQuantity || 0), 0);
        const totalDelivered = fulfillItems.reduce((acc, i) => acc + (i.deliveredQuantity || 0), 0);
        
        if (totalDelivered <= 0) {
          finalStatus = 'Cancelado';
        } else if (totalDelivered < totalRequested) {
          finalStatus = 'Parcial';
        } else {
          finalStatus = 'Entregue';
        }
      }

      if (finalStatus === 'Entregue' || finalStatus === 'Parcial') {
        for (const fItem of fulfillItems) {
          const delQty = parseFloat(fItem.deliveredQuantity) || 0;
          if (delQty > 0) {
            const targetStockItem = items.find(i => i.id === fItem.itemId || i.name.toLowerCase() === fItem.itemName.toLowerCase());
            if (targetStockItem) {
              // 1. Deduct general stock
              const newStock = Math.max(0, (parseFloat(targetStockItem.currentStock) || 0) - delQty);
              await dbService.updateInventoryItem(targetStockItem.id, {
                ...targetStockItem,
                currentStock: newStock
              });

              // 2. Deduct specific batch if selected
              if (fItem.batchId && dbService.deductProductBatch) {
                await dbService.deductProductBatch(fItem.batchId, delQty);
              }

              // 3. Register transaction log
              await dbService.createStockTransaction({
                itemId: targetStockItem.id,
                itemName: targetStockItem.name,
                quantity: delQty,
                type: 'Saída',
                batch: fItem.batchNumber || 'GERAL',
                expiryDate: fItem.expiryDate || '',
                operator: 'Farmácia Central',
                notes: `Atendimento Requisição ${fulfillingReq.requisitionCode} (Destino: ${fulfillingReq.patientName || 'Salão'})`
              });

              // 4. Record patient dispensation for complete traceability & chart history
              if (dbService.savePatientDispensation) {
                await dbService.savePatientDispensation({
                  patientId: fulfillingReq.patientId || '',
                  patientName: fulfillingReq.patientName || 'Uso Geral / Salão',
                  requisitionId: fulfillingReq.id,
                  requisitionCode: fulfillingReq.requisitionCode || '',
                  requestedBy: fulfillingReq.requestedBy || 'Enfermagem',
                  fulfilledBy: 'Farmácia Central',
                  itemId: targetStockItem.id,
                  itemName: targetStockItem.name,
                  quantity: delQty,
                  unit: fItem.unit || targetStockItem.unit || 'unidades',
                  batchId: fItem.batchId || '',
                  batchNumber: fItem.batchNumber || '',
                  expiryDate: fItem.expiryDate || '',
                  date: new Date().toISOString(),
                  notes: fulfillmentNotes
                });
              }
            }
          }
        }
      }

      const updatedReqPayload = {
        ...fulfillingReq,
        status: finalStatus,
        items: fulfillItems,
        fulfillment: {
          fulfilledBy: 'Farmácia Central',
          fulfilledAt: new Date().toISOString(),
          notes: fulfillmentNotes
        }
      };

      await dbService.saveMaterialRequisition(updatedReqPayload);

      if (dbService.createAuditLog) {
        await dbService.createAuditLog({
          operator: 'Farmácia Central',
          action: `Atendimento de Requisição (${finalStatus})`,
          details: `Requisição ${fulfillingReq.requisitionCode} finalizada com status "${finalStatus}". Solicitada por: ${fulfillingReq.requestedBy}. Paciente: ${fulfillingReq.patientName || 'Uso Geral'}.`
        });
      }

      showAlert(`Requisição ${fulfillingReq.requisitionCode} processada como "${finalStatus}" e baixa efetuada no estoque!`, 'success');
      setShowFulfillModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao processar atendimento de requisição.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Traceability & Recall Search
  // ----------------------------------------------------
  const handleSearchTraceability = async (term = null) => {
    const queryTerm = term !== null ? term : traceabilitySearchTerm;
    if (!queryTerm || !queryTerm.trim()) {
      setTraceabilityResult({ batches: [], dispensations: [] });
      return;
    }
    setTraceabilityLoading(true);
    try {
      if (dbService.getBatchTraceability) {
        const res = await dbService.getBatchTraceability(queryTerm);
        setTraceabilityResult(res || { batches: [], dispensations: [] });
      }
    } catch (e) {
      console.error('Erro ao buscar rastreabilidade:', e);
      showAlert('Erro ao buscar rastreabilidade do lote.', 'danger');
    } finally {
      setTraceabilityLoading(false);
    }
  };

  // ----------------------------------------------------
  // Início de Entrada Manual de Nota (Serviço ou Produto)
  // ----------------------------------------------------
  const handleStartManualServiceEntry = (type = 'service') => {
    ensureInvoicesAndPayables();
    setDuplicateInvoiceWarning(null);
    setDuplicateBoletoWarning(null);
    const today = getLocalDateString();
    const defaultDueDate = new Date();
    defaultDueDate.setDate(defaultDueDate.getDate() + 30);

    const isProduct = type === 'product';
    const defaultItem = items[0];

    setXmlData({
      number: '',
      accessKey: '',
      issueDate: today,
      entryDate: today,
      totalValue: '',
      supplierName: '',
      supplierCnpj: '',
      serviceDescription: '',
      serviceCategory: 'Serviços Terceirizados',
      items: isProduct ? [{
        xmlCode: 'PROD-01',
        xmlName: defaultItem ? defaultItem.name : 'Novo Insumo Clínico',
        quantity: 1,
        price: defaultItem ? (parseFloat(defaultItem.price) || 0) : 0,
        total: defaultItem ? (parseFloat(defaultItem.price) || 0) : 0,
        batch: '',
        expiryDate: '',
        isService: false
      }] : [{
        xmlCode: 'SERV-01',
        xmlName: 'Serviço Prestado',
        quantity: 1,
        price: 0,
        total: 0,
        batch: '',
        expiryDate: '',
        isService: true
      }],
      installments: [{
        installmentNumber: '1/1',
        dueDate: defaultDueDate.toISOString().substring(0, 10),
        amount: ''
      }],
      sourceType: 'MANUAL',
      invoiceType: type
    });

    setSupplierMapping({
      exists: false,
      id: '',
      name: '',
      cnpj: '',
      contact: isProduct ? 'Fornecedor de Insumos' : 'Prestador de Serviço',
      phone: '',
      email: ''
    });

    setItemMappings(isProduct ? [{
      xmlCode: 'PROD-01',
      xmlName: defaultItem ? defaultItem.name : 'Novo Insumo Clínico',
      quantity: 1,
      price: defaultItem ? (parseFloat(defaultItem.price) || 0) : 0,
      batch: '',
      expiryDate: '',
      mappedItemId: defaultItem ? defaultItem.id : 'CREATE_NEW'
    }] : [{
      xmlCode: 'SERV-01',
      xmlName: 'Serviço Prestado',
      quantity: 1,
      price: 0,
      batch: '',
      expiryDate: '',
      mappedItemId: 'SERVICE_NO_STOCK'
    }]);

    setXmlError('');
    handleRemoveBoleto();
    setEntryMode('manual');
    setXmlWizardStep(1);
    setShowXmlWizard(true);
  };

  const handleStartImportWizard = () => {
    ensureInvoicesAndPayables();
    setDuplicateInvoiceWarning(null);
    setDuplicateBoletoWarning(null);
    handleRemoveBoleto();
    setXmlData(null);
    setEntryMode('upload');
    setXmlWizardStep(1);
    setXmlError('');
    setShowXmlWizard(true);
  };

  const findExistingSupplierSafe = (rawCnpj, rawName) => {
    const cnpjDigits = cleanCnpj(rawCnpj);
    if (cnpjDigits && cnpjDigits.length >= 11) {
      const byCnpj = suppliers.find(s => cleanCnpj(s.cnpj) === cnpjDigits);
      if (byCnpj) return byCnpj;
    }
    const normAlnum = (val) => String(val || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const normTarget = String(rawName || '').trim().toUpperCase();
    const compactTarget = normAlnum(rawName);
    if (normTarget && normTarget.length >= 4 && !normTarget.includes('IDENTIFICADO VIA PDF')) {
      const byName = suppliers.find(s => {
        const sName = String(s.name || '').trim().toUpperCase();
        return sName === normTarget || (compactTarget.length >= 6 && normAlnum(sName) === compactTarget);
      });
      if (byName) return byName;
    }
    return null;
  };

  const handleSaveLearnedModel = async (modelPayload, rawFields = {}) => {
    const saved = dbService.saveDocumentModel
      ? await dbService.saveDocumentModel(modelPayload)
      : modelPayload;

    if (dbService.getDocumentModels) {
      const refreshed = await dbService.getDocumentModels();
      setDocumentModels(refreshed);
    } else {
      setDocumentModels(getCachedDocumentModels());
    }

    // Auto-cadastra ou enriquece o fornecedor/beneficiário na base de fornecedores
    const supName = (modelPayload.docCategory === 'boleto' ? modelPayload.beneficiaryName : modelPayload.supplierName) || '';
    const supCnpjDigits = cleanCnpj(modelPayload.docCategory === 'boleto' ? modelPayload.beneficiaryCnpj : modelPayload.supplierCnpj);
    if (supName && supName.length >= 3) {
      const existing = findExistingSupplierSafe(supCnpjDigits, supName);
      const formatted = supCnpjDigits ? formatCnpj(supCnpjDigits) : '';
      if (!existing && dbService.createSupplier) {
        try {
          const created = await dbService.createSupplier({
            name: supName,
            cnpj: formatted,
            contact: modelPayload.docCategory === 'boleto' ? 'Beneficiário Boleto' : 'Emitente Nota Fiscal',
            phone: rawFields.supplierPhone || '',
            email: rawFields.supplierEmail || '',
            address: rawFields.supplierAddress || '',
            city: rawFields.supplierCity || ''
          });
          setSuppliers(prev => [...prev, created]);
        } catch (supErr) {
          console.warn('Fornecedor não pôde ser auto-criado ao gravar modelo:', supErr);
        }
      } else if (existing && dbService.updateSupplier) {
        const patch = {};
        if (!existing.cnpj && formatted) patch.cnpj = formatted;
        if (!existing.phone && rawFields.supplierPhone) patch.phone = rawFields.supplierPhone;
        if (!existing.email && rawFields.supplierEmail) patch.email = rawFields.supplierEmail;
        if (!existing.address && rawFields.supplierAddress) patch.address = rawFields.supplierAddress;
        if (!existing.city && rawFields.supplierCity) patch.city = rawFields.supplierCity;
        if (Object.keys(patch).length > 0) {
          try {
            await dbService.updateSupplier(existing.id, { ...existing, ...patch });
            setSuppliers(prev => prev.map(s => (s.id === existing.id ? { ...s, ...patch } : s)));
          } catch (_) {}
        }
      }
    }

    showAlert(`Modelo "${saved.modelName}" aprendido e gravado com sucesso!`, 'success');
    return saved;
  };

  const handleDeleteLearnedModel = async (modelId) => {
    if (dbService.deleteDocumentModel) {
      await dbService.deleteDocumentModel(modelId);
    }
    setDocumentModels(getCachedDocumentModels());
    showAlert('Modelo removido do catálogo.', 'info');
  };

  const handleImportLearnedInvoice = (fields, modelPayload) => {
    const todayLocal = getLocalDateString();
    const totalVal = parseFloat(fields.totalValue) || 0;
    const isService = (fields.invoiceType || 'service') === 'service';
    const defaultDue = new Date();
    defaultDue.setDate(defaultDue.getDate() + 30);

    setEntryMode('upload');
    setXmlError('');
    setXmlData({
      number: fields.number || String(Math.floor(100000 + Math.random() * 900000)),
      series: fields.series || '',
      dpsNumber: fields.dpsNumber || '',
      competence: fields.competence || '',
      accessKey: fields.accessKey || '',
      issueDate: fields.issueDate || todayLocal,
      entryDate: todayLocal,
      grossValue: parseFloat(fields.grossValue) || totalVal,
      totalRetentions: parseFloat(fields.totalRetentions) || 0,
      netValue: totalVal,
      totalValue: totalVal,
      taxes: (parseFloat(fields.irrfValue) > 0 || parseFloat(fields.csrfValue) > 0 || parseFloat(fields.issqnValue) > 0 || parseFloat(fields.ibsCbsTotal) > 0 || parseFloat(fields.inssValue) > 0)
        ? {
            irrfValue: parseFloat(fields.irrfValue) || 0,
            csrfValue: parseFloat(fields.csrfValue) || 0,
            inssValue: parseFloat(fields.inssValue) || 0,
            issqnValue: parseFloat(fields.issqnValue) || 0,
            ibsCbsTotal: parseFloat(fields.ibsCbsTotal) || 0
          }
        : null,
      supplierName: fields.supplierName || '',
      supplierCnpj: cleanCnpj(fields.supplierCnpj || ''),
      supplierPhone: fields.supplierPhone || '',
      supplierEmail: fields.supplierEmail || '',
      supplierAddress: fields.supplierAddress || '',
      supplierCity: fields.supplierCity || '',
      items: [],
      installments: [{
        installmentNumber: '1/1',
        dueDate: defaultDue.toISOString().substring(0, 10),
        amount: totalVal,
        digitableLine: ''
      }],
      sourceType: 'PDF',
      invoiceType: isService ? 'service' : 'product',
      serviceDescription: fields.serviceDescription || '',
      serviceCategory: fields.serviceCategory || 'Serviços Terceirizados',
      notes: fields.notes || '',
      matchedModelName: modelPayload?.modelName || fields.modelName || ''
    });

    const existing = findExistingSupplierSafe(fields.supplierCnpj, fields.supplierName);
    if (existing) {
      setSupplierMapping({
        exists: true,
        id: existing.id,
        name: existing.name,
        cnpj: existing.cnpj || formatCnpj(fields.supplierCnpj || ''),
        contact: existing.contact || '',
        phone: existing.phone || fields.supplierPhone || '',
        email: existing.email || fields.supplierEmail || '',
        address: existing.address || fields.supplierAddress || '',
        city: existing.city || fields.supplierCity || ''
      });
    } else {
      setSupplierMapping({
        exists: false,
        id: '',
        name: fields.supplierName || '',
        cnpj: formatCnpj(fields.supplierCnpj || ''),
        contact: isService ? 'Prestador NFS-e' : 'Emitente NF-e',
        phone: fields.supplierPhone || '',
        email: fields.supplierEmail || '',
        address: fields.supplierAddress || '',
        city: fields.supplierCity || ''
      });
    }

    setItemMappings([]);
    setDuplicateInvoiceWarning(null);
    setXmlWizardStep(2);
    setShowXmlWizard(true);
  };

  // ----------------------------------------------------
  // XML & PDF (DANFE / NFS-e) Import Methods (Parser)
  // ----------------------------------------------------
  const handleXmlUpload = async (e) => {
    setXmlError('');
    const file = e.target.files[0];
    if (!file) return;

    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';

    if (isPdf) {
      setActionLoading(true);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const parsed = await parseDanfePdf(arrayBuffer, file.name);
        const isService = (parsed.invoiceType === 'service') || (!parsed.items || parsed.items.length === 0);

        const sumInst = (parsed.installments || []).reduce((acc, inst) => acc + (parseFloat(inst.amount) || 0), 0);
        const finalTotal = (parseFloat(parsed.totalValue) > 0) ? parseFloat(parsed.totalValue) : sumInst;

        const todayLocal = getLocalDateString();
        const existingSupplier = findExistingSupplierSafe(parsed.supplierCnpj, parsed.supplierName);
        const resolvedSupName = existingSupplier?.name || parsed.supplierName || '';
        const resolvedSupCnpj = parsed.supplierCnpj || cleanCnpj(existingSupplier?.cnpj || '');
        const formattedEmbeddedLine = parsed.digitableLine ? cleanDigitableLine(parsed.digitableLine) : '';
        const normalizedInstallments = (parsed.installments && parsed.installments.length > 0)
          ? parsed.installments.map((inst, idx) => ({
              ...inst,
              digitableLine: cleanDigitableLine(inst.digitableLine || (idx === 0 ? formattedEmbeddedLine : ''))
            }))
          : [{
              installmentNumber: '1/1',
              dueDate: parsed.issueDate || todayLocal,
              amount: finalTotal,
              digitableLine: formattedEmbeddedLine
            }];

        setXmlData({
          number: parsed.number,
          series: parsed.series || '',
          dpsNumber: parsed.dpsNumber || '',
          competence: parsed.competence || '',
          accessKey: parsed.accessKey,
          issueDate: parsed.issueDate || todayLocal,
          entryDate: todayLocal,
          grossValue: parsed.grossValue > 0 ? parsed.grossValue : finalTotal,
          totalRetentions: parsed.totalRetentions > 0 ? parsed.totalRetentions : 0,
          netValue: finalTotal,
          totalValue: finalTotal,
          taxes: parsed.taxes || null,
          supplierName: resolvedSupName,
          supplierCnpj: resolvedSupCnpj,
          supplierPhone: parsed.supplierPhone || existingSupplier?.phone || '',
          supplierEmail: parsed.supplierEmail || existingSupplier?.email || '',
          supplierAddress: parsed.supplierAddress || existingSupplier?.address || '',
          supplierCity: parsed.supplierCity || existingSupplier?.city || '',
          items: isService ? [] : parsed.items,
          installments: normalizedInstallments,
          sourceType: 'PDF',
          invoiceType: isService ? 'service' : 'product',
          serviceDescription: parsed.serviceDescription || (isService ? `Prestação de serviços conforme documento Nº ${parsed.number}` : ''),
          serviceCategory: parsed.serviceCategory || 'Serviços Terceirizados',
          notes: parsed.notes || '',
          digitableLine: formattedEmbeddedLine,
          matchedModelName: parsed.matchedModelName || '',
          usedOcr: Boolean(parsed.usedOcr)
        });

        // Se o PDF já continha linha digitável de boleto (ex: 4INFRA / NFCom), pré-preenche boletoData
        if (formattedEmbeddedLine) {
          setBoletoData(prev => ({
            ...prev,
            digitableLine: formattedEmbeddedLine,
            dueDate: normalizedInstallments[0]?.dueDate || '',
            amount: String(finalTotal || '')
          }));
        }

        // Step 2 Setup: Check if supplier exists (com proteção contra CNPJ vazio)
        const formattedCnpj = formatCnpj(resolvedSupCnpj);

        if (existingSupplier) {
          setSupplierMapping({
            exists: true,
            id: existingSupplier.id,
            name: existingSupplier.name,
            cnpj: existingSupplier.cnpj || formattedCnpj,
            contact: existingSupplier.contact || '',
            phone: existingSupplier.phone || parsed.supplierPhone || '',
            email: existingSupplier.email || parsed.supplierEmail || '',
            address: existingSupplier.address || parsed.supplierAddress || '',
            city: existingSupplier.city || parsed.supplierCity || ''
          });
        } else {
          setSupplierMapping({
            exists: false,
            id: '',
            name: parsed.supplierName,
            cnpj: formattedCnpj,
            contact: isService ? 'Prestador NFS-e' : 'Contato DANFE PDF',
            phone: parsed.supplierPhone || '',
            email: parsed.supplierEmail || '',
            address: parsed.supplierAddress || '',
            city: parsed.supplierCity || ''
          });
        }

        // Step 3 Setup: Build item mappings
        if (isService) {
          setItemMappings([]);
        } else {
          const mappings = (parsed.items || []).map(pi => {
            const matchedItem = items.find(item => 
              item.name.toLowerCase().includes(pi.xmlName.toLowerCase()) || 
              pi.xmlName.toLowerCase().includes(item.name.toLowerCase())
            );

            return {
              xmlCode: pi.xmlCode,
              xmlName: pi.xmlName,
              quantity: pi.quantity,
              price: pi.price,
              batch: pi.batch || '',
              expiryDate: pi.expiryDate || '',
              mappedItemId: matchedItem ? matchedItem.id : 'CREATE_NEW'
            };
          });
          setItemMappings(mappings);
        }

        // Checagem preventiva de duplicidade da nota fiscal
        const dupCheck = checkDuplicateInvoice({
          number: parsed.number,
          accessKey: parsed.accessKey,
          supplierCnpj: parsed.supplierCnpj,
          supplierName: parsed.supplierName
        });

        if (dupCheck.isDuplicate) {
          setDuplicateInvoiceWarning(dupCheck);
          showAlert(`Atenção: Nota já cadastrada no sistema (${dupCheck.reason})!`, 'danger');
          setXmlWizardStep(1);
          return;
        }

        setDuplicateInvoiceWarning(null);
        // Mantém na Etapa 2 (Fornecedor) para o usuário conferir os dados importados e o vínculo antes de ir ao Financeiro
        setXmlWizardStep(2);
      } catch (err) {
        console.error(err);
        setXmlError(err.message || 'Erro ao processar o arquivo PDF da DANFE/NFS-e.');
      } finally {
        setActionLoading(false);
      }
      return;
    }

    // XML parsing
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(evt.target.result, 'text/xml');
        
        // Verifica se é XML de NFCom (Modelo 62 - Nota Fiscal Fatura de Serviços de Comunicação Eletrônica)
        const xmlMod = xmlDoc.getElementsByTagName('mod')[0]?.textContent?.trim();
        const isNfcomXml = xmlDoc.getElementsByTagName('nfcomProc').length > 0 ||
                           xmlDoc.getElementsByTagName('NFCom').length > 0 ||
                           xmlDoc.getElementsByTagName('infNFCom').length > 0 ||
                           xmlMod === '62';

        if (isNfcomXml) {
          const numNfcom = String(parseInt(xmlDoc.getElementsByTagName('nNF')[0]?.textContent || '0', 10) || xmlDoc.getElementsByTagName('nNF')[0]?.textContent || '');
          const serieNfcom = xmlDoc.getElementsByTagName('serie')[0]?.textContent?.trim() || '1';
          const chNfcom = xmlDoc.getElementsByTagName('chNFCom')[0]?.textContent?.trim() ||
                          xmlDoc.getElementsByTagName('infNFCom')[0]?.getAttribute('Id')?.replace(/^NFCom/i, '') || '';
          const dhEmiRaw = xmlDoc.getElementsByTagName('dhEmi')[0]?.textContent || '';
          const issueDateNfcom = dhEmiRaw ? dhEmiRaw.substring(0, 10) : getLocalDateString();

          const compFatRaw = xmlDoc.getElementsByTagName('CompetFat')[0]?.textContent?.trim() || '';
          const competenceNfcom = /^\d{6}$/.test(compFatRaw) ? `${compFatRaw.slice(4, 6)}/${compFatRaw.slice(0, 4)}` : '';
          const dVencFat = xmlDoc.getElementsByTagName('dVencFat')[0]?.textContent?.trim() || '';
          const codBarras44 = cleanDigitableLine(xmlDoc.getElementsByTagName('codBarras')[0]?.textContent || '');
          const digitableFromBarcode = codBarras44.length === 44 ? barcode44ToDigitableLine(codBarras44) : codBarras44;

          const rawEmitName = (xmlDoc.querySelector('emit xNome')?.textContent || xmlDoc.getElementsByTagName('xNome')[0]?.textContent || 'Prestador NFCom').replace(/\s+/g, ' ').trim();
          const emitCnpj = xmlDoc.querySelector('emit CNPJ')?.textContent?.trim() || '';
          const emitFoneRaw = xmlDoc.querySelector('emit enderEmit fone')?.textContent?.trim() || '';
          const emitEmail = (xmlDoc.querySelector('emit enderEmit email')?.textContent || '').trim().toLowerCase();
          const emitLgr = xmlDoc.querySelector('emit enderEmit xLgr')?.textContent?.trim() || '';
          const emitNro = xmlDoc.querySelector('emit enderEmit nro')?.textContent?.trim() || '';
          const emitBairro = xmlDoc.querySelector('emit enderEmit xBairro')?.textContent?.trim() || '';
          const emitMun = xmlDoc.querySelector('emit enderEmit xMun')?.textContent?.trim() || '';
          const emitUf = xmlDoc.querySelector('emit enderEmit UF')?.textContent?.trim() || '';
          const emitAddress = [emitLgr, emitNro, emitBairro].filter(Boolean).join(', ');
          const emitCity = [emitMun, emitUf].filter(Boolean).join(' / ');
          const emitPhone = /^\d{10}$/.test(emitFoneRaw)
            ? `(${emitFoneRaw.slice(0, 2)}) ${emitFoneRaw.slice(2, 6)}-${emitFoneRaw.slice(6)}`
            : emitFoneRaw;

          const vNfcom = parseFloat(
            xmlDoc.getElementsByTagName('vTotDFe')[0]?.textContent ||
            xmlDoc.getElementsByTagName('vNF')[0]?.textContent ||
            0
          );

          const detProds = [...xmlDoc.getElementsByTagName('xProd')]
            .map(n => (n.textContent || '').replace(/\s+/g, ' ').trim())
            .filter(Boolean);
          const serviceDescNfcom = detProds.join(' | ') || `Serviço de Comunicação NFCom Nº ${numNfcom}`;

          const pixPayload = xmlDoc.getElementsByTagName('urlQRCodePIX')[0]?.textContent?.trim() || '';
          const nfcomNotes = [
            xmlDoc.getElementsByTagName('infCpl')[0]?.textContent || '',
            pixPayload ? `Pix Copia e Cola: ${pixPayload}` : ''
          ].filter(Boolean).join(' | ').trim();

          const defaultDue = new Date();
          defaultDue.setDate(defaultDue.getDate() + 30);
          const dueDateNfcom = /^\d{4}-\d{2}-\d{2}$/.test(dVencFat) ? dVencFat : defaultDue.toISOString().substring(0, 10);

          const existingSupplier = findExistingSupplierSafe(emitCnpj, rawEmitName);
          const resolvedSupName = existingSupplier?.name || rawEmitName;

          const nfcomInstallments = [{
            installmentNumber: '1/1',
            dueDate: dueDateNfcom,
            amount: vNfcom,
            digitableLine: digitableFromBarcode || ''
          }];

          setXmlData({
            number: numNfcom,
            series: serieNfcom,
            competence: competenceNfcom,
            accessKey: chNfcom,
            issueDate: issueDateNfcom,
            entryDate: getLocalDateString(),
            totalValue: vNfcom,
            supplierName: resolvedSupName,
            supplierCnpj: emitCnpj,
            supplierPhone: emitPhone || existingSupplier?.phone || '',
            supplierEmail: emitEmail || existingSupplier?.email || '',
            supplierAddress: emitAddress || existingSupplier?.address || '',
            supplierCity: emitCity || existingSupplier?.city || '',
            serviceDescription: serviceDescNfcom.slice(0, 500),
            serviceCategory: 'TI, Telecom & Softwares de Saúde',
            notes: nfcomNotes,
            digitableLine: digitableFromBarcode || '',
            documentModel: 'NFCom (Modelo 62)',
            matchedModelName: 'NFCom Modelo 62 (XML)',
            items: [{
              xmlCode: 'SERV-NFCOM',
              xmlName: serviceDescNfcom.slice(0, 200),
              quantity: 1,
              price: vNfcom,
              total: vNfcom,
              batch: '',
              expiryDate: '',
              isService: true
            }],
            installments: nfcomInstallments,
            sourceType: 'XML',
            invoiceType: 'service'
          });

          if (digitableFromBarcode) {
            setBoletoData(prev => ({
              ...prev,
              digitableLine: digitableFromBarcode,
              dueDate: dueDateNfcom,
              amount: String(vNfcom || '')
            }));
          }

          const formattedCnpj = formatCnpj(emitCnpj);
          if (existingSupplier) {
            setSupplierMapping({
              exists: true,
              id: existingSupplier.id,
              name: existingSupplier.name,
              cnpj: existingSupplier.cnpj || formattedCnpj,
              contact: existingSupplier.contact || '',
              phone: existingSupplier.phone || emitPhone || '',
              email: existingSupplier.email || emitEmail || '',
              address: existingSupplier.address || emitAddress || '',
              city: existingSupplier.city || emitCity || ''
            });
          } else {
            setSupplierMapping({
              exists: false,
              id: '',
              name: resolvedSupName,
              cnpj: formattedCnpj,
              contact: 'Prestador NFCom (Mod. 62)',
              phone: emitPhone || '',
              email: emitEmail || '',
              address: emitAddress || '',
              city: emitCity || ''
            });
          }

          setItemMappings([{
            xmlCode: 'SERV-NFCOM',
            xmlName: serviceDescNfcom.slice(0, 200),
            quantity: 1,
            price: vNfcom,
            batch: '',
            expiryDate: '',
            mappedItemId: 'SERVICE_NO_STOCK'
          }]);

          const dupCheck = checkDuplicateInvoice({
            number: numNfcom,
            accessKey: chNfcom,
            supplierCnpj: emitCnpj,
            supplierName: resolvedSupName
          });

          if (dupCheck.isDuplicate) {
            setDuplicateInvoiceWarning(dupCheck);
            showAlert(`Atenção: NFCom Nº ${numNfcom} já cadastrada no sistema (${dupCheck.reason})!`, 'danger');
            setXmlWizardStep(1);
            return;
          }

          setDuplicateInvoiceWarning(null);
          setXmlWizardStep(2);
          return;
        }

        // Verifica se é XML de NFS-e (padrão ABRASF, municipal ou nacional)
        const isNfseXml = xmlDoc.getElementsByTagName('CompNfse').length > 0 ||
                          xmlDoc.getElementsByTagName('Nfse').length > 0 ||
                          xmlDoc.getElementsByTagName('InfNfse').length > 0 ||
                          xmlDoc.getElementsByTagName('tcCompNfse').length > 0 ||
                          xmlDoc.getElementsByTagName('ConsultarNfseResposta').length > 0 ||
                          xmlDoc.getElementsByTagName('NFSe').length > 0 ||
                          xmlDoc.getElementsByTagName('infNFSe').length > 0;

        if (isNfseXml) {
          const numNfse = xmlDoc.getElementsByTagName('Numero')[0]?.textContent ||
                          xmlDoc.getElementsByTagName('nNFSe')[0]?.textContent ||
                          xmlDoc.getElementsByTagName('NumeroRps')[0]?.textContent ||
                          String(Math.floor(100000 + Math.random() * 900000));

          const codVerif = xmlDoc.getElementsByTagName('CodigoVerificacao')[0]?.textContent ||
                           xmlDoc.getElementsByTagName('cVerif')[0]?.textContent ||
                           xmlDoc.getElementsByTagName('chNFSe')[0]?.textContent ||
                           xmlDoc.getElementsByTagName('infNFSe')[0]?.getAttribute('Id')?.replace(/^NFS/i, '') || '';

          const dEmiRaw = xmlDoc.getElementsByTagName('DataEmissao')[0]?.textContent ||
                          xmlDoc.getElementsByTagName('dhEmi')[0]?.textContent ||
                          xmlDoc.getElementsByTagName('dhProc')[0]?.textContent ||
                          xmlDoc.getElementsByTagName('dCompet')[0]?.textContent ||
                          xmlDoc.getElementsByTagName('dEmi')[0]?.textContent || '';
          const issueDate = dEmiRaw ? dEmiRaw.substring(0, 10) : getLocalDateString();

          const prestadorNome = xmlDoc.querySelector('PrestadorServico RazaoSocial')?.textContent ||
                                xmlDoc.querySelector('Prestador RazaoSocial')?.textContent ||
                                xmlDoc.querySelector('emit xNome')?.textContent ||
                                xmlDoc.querySelector('prest xNome')?.textContent ||
                                xmlDoc.getElementsByTagName('RazaoSocial')[0]?.textContent ||
                                xmlDoc.getElementsByTagName('xNome')[0]?.textContent ||
                                'Prestador de Serviço';

          const prestadorCnpj = xmlDoc.querySelector('PrestadorServico Cnpj')?.textContent ||
                                xmlDoc.querySelector('IdentificacaoPrestador Cnpj')?.textContent ||
                                xmlDoc.querySelector('emit CNPJ')?.textContent ||
                                xmlDoc.querySelector('prest CNPJ')?.textContent ||
                                xmlDoc.getElementsByTagName('Cnpj')[0]?.textContent ||
                                xmlDoc.getElementsByTagName('CNPJ')[0]?.textContent || '';

          const vServ = parseFloat(xmlDoc.getElementsByTagName('ValorServicos')[0]?.textContent ||
                                   xmlDoc.getElementsByTagName('ValorLiquidoNfse')[0]?.textContent ||
                                   xmlDoc.getElementsByTagName('vLiq')[0]?.textContent ||
                                   xmlDoc.getElementsByTagName('vServ')[0]?.textContent ||
                                   xmlDoc.getElementsByTagName('vServPrest')[0]?.textContent ||
                                   xmlDoc.getElementsByTagName('vNFSe')[0]?.textContent || 0);

          const discriminacao = xmlDoc.getElementsByTagName('Discriminacao')[0]?.textContent ||
                                xmlDoc.getElementsByTagName('xDescServ')[0]?.textContent ||
                                `Prestação de serviços conforme NFS-e Nº ${numNfse}`;

          const defaultDueDate = new Date();
          defaultDueDate.setDate(defaultDueDate.getDate() + 30);

          // Extração estruturada de parcelas da NFS-e (ABRASF ou formatos municipais)
          let nfseInstallments = [];
          const parcNodes = xmlDoc.querySelectorAll('Parcelas Parcela, CondicaoPagamento Parcela, CondicoesPagamento Parcela, Parcela, duplicata, infNfse Parcela');
          if (parcNodes && parcNodes.length > 0) {
            parcNodes.forEach((pNode, idx) => {
              const pNum = pNode.querySelector('Numero, nDup, NumeroParcela')?.textContent || `${idx + 1}/${parcNodes.length}`;
              const pVenc = pNode.querySelector('DataVencimento, dVenc, Vencimento')?.textContent || '';
              const pVal = parseFloat(pNode.querySelector('Valor, vDup, ValorParcela')?.textContent || 0);
              if (pVal > 0) {
                nfseInstallments.push({
                  installmentNumber: pNum.includes('/') ? pNum : `${idx + 1}/${parcNodes.length}`,
                  dueDate: pVenc ? pVenc.substring(0, 10) : defaultDueDate.toISOString().substring(0, 10),
                  amount: pVal
                });
              }
            });
          }

          // Fallback: busca por condições de prazo no texto da discriminação (ex: 30 / 60 / 90 dias)
          if (nfseInstallments.length === 0 && vServ > 0) {
            const daysMatch = discriminacao.match(/(\d{1,3})\s*\/\s*(\d{1,3})(?:\s*\/\s*(\d{1,3}))?(?:\s*\/\s*(\d{1,3}))?\s*(?:DIAS|DD)/i);
            if (daysMatch) {
              const days = [daysMatch[1], daysMatch[2], daysMatch[3], daysMatch[4]].filter(Boolean).map(Number);
              if (days.length > 1) {
                const baseDate = new Date(issueDate);
                const partVal = Math.round((vServ / days.length) * 100) / 100;
                let sumP = 0;
                days.forEach((dayOffset, idx) => {
                  const dDate = new Date(baseDate);
                  dDate.setDate(dDate.getDate() + dayOffset);
                  const thisVal = (idx === days.length - 1) ? Math.round((vServ - sumP) * 100) / 100 : partVal;
                  sumP += thisVal;
                  nfseInstallments.push({
                    installmentNumber: `${idx + 1}/${days.length}`,
                    dueDate: dDate.toISOString().substring(0, 10),
                    amount: thisVal
                  });
                });
              }
            }
          }

          if (nfseInstallments.length === 0) {
            nfseInstallments = [{
              installmentNumber: '1/1',
              dueDate: defaultDueDate.toISOString().substring(0, 10),
              amount: vServ
            }];
          }

          const nfseNotes = xmlDoc.getElementsByTagName('OutrasInformacoes')[0]?.textContent ||
                            xmlDoc.getElementsByTagName('xInfComp')[0]?.textContent ||
                            xmlDoc.getElementsByTagName('infCpl')[0]?.textContent || '';

          setXmlData({
            number: numNfse,
            accessKey: codVerif,
            issueDate: issueDate,
            entryDate: getLocalDateString(),
            totalValue: vServ,
            supplierName: prestadorNome,
            supplierCnpj: prestadorCnpj,
            serviceDescription: discriminacao.trim().slice(0, 500),
            serviceCategory: 'Serviços Terceirizados',
            notes: nfseNotes.trim(),
            items: [{
              xmlCode: 'SERV-01',
              xmlName: discriminacao.trim().slice(0, 200) || `Serviço NFS-e Nº ${numNfse}`,
              quantity: 1,
              price: vServ,
              total: vServ,
              batch: '',
              expiryDate: '',
              isService: true
            }],
            installments: nfseInstallments,
            sourceType: 'XML',
            invoiceType: 'service'
          });

          const formattedCnpj = formatCnpj(prestadorCnpj);
          const existingSupplier = findExistingSupplierSafe(prestadorCnpj, prestadorNome);

          if (existingSupplier) {
            setSupplierMapping({
              exists: true,
              id: existingSupplier.id,
              name: existingSupplier.name,
              cnpj: existingSupplier.cnpj,
              contact: existingSupplier.contact || '',
              phone: existingSupplier.phone || '',
              email: existingSupplier.email || ''
            });
          } else {
            setSupplierMapping({
              exists: false,
              id: '',
              name: prestadorNome,
              cnpj: formattedCnpj,
              contact: 'Prestador XML NFS-e',
              phone: '',
              email: ''
            });
          }

          setItemMappings([{
            xmlCode: 'SERV-01',
            xmlName: discriminacao.trim().slice(0, 200) || `Serviço NFS-e Nº ${numNfse}`,
            quantity: 1,
            price: vServ,
            batch: '',
            expiryDate: '',
            mappedItemId: 'SERVICE_NO_STOCK'
          }]);

          // Checagem preventiva de duplicidade da NFS-e
          const dupCheck = checkDuplicateInvoice({
            number: numNfse,
            accessKey: codVerif,
            supplierCnpj: prestadorCnpj,
            supplierName: prestadorNome
          });

          if (dupCheck.isDuplicate) {
            setDuplicateInvoiceWarning(dupCheck);
            showAlert(`Atenção: NFS-e já cadastrada no sistema (${dupCheck.reason})!`, 'danger');
            setXmlWizardStep(1);
            return;
          }

          setDuplicateInvoiceWarning(null);
          // Mantém na Etapa 2 (Fornecedor) para o usuário conferir os dados importados da NFS-e
          setXmlWizardStep(2);
          return;
        }

        // Caso seja NF-e de Produtos
        const nNF = xmlDoc.getElementsByTagName('nNF')[0]?.textContent;
        if (!nNF) {
          throw new Error('Nós obrigatórios de NF-e ou NFS-e não encontrados. Certifique-se de que é um XML de Nota Fiscal válido.');
        }

        const chNFe = xmlDoc.getElementsByTagName('chNFe')[0]?.textContent || 
                       xmlDoc.getElementsByTagName('infNFe')[0]?.getAttribute('Id')?.replace('NFe', '') || '';
        const dhEmi = xmlDoc.getElementsByTagName('dhEmi')[0]?.textContent || 
                       xmlDoc.getElementsByTagName('dEmi')[0]?.textContent || '';
        const vNF = parseFloat(xmlDoc.getElementsByTagName('vNF')[0]?.textContent || 0);

        // Emitente (Supplier)
        const emitName = xmlDoc.querySelector('emit xNome')?.textContent || '';
        const emitCnpj = xmlDoc.querySelector('emit CNPJ')?.textContent || '';

        // Products details
        const detNodes = xmlDoc.getElementsByTagName('det');
        const parsedItems = [];

        for (let i = 0; i < detNodes.length; i++) {
          const det = detNodes[i];
          const cProd = det.querySelector('prod cProd')?.textContent || '';
          const xProd = det.querySelector('prod xProd')?.textContent || '';
          const qCom = parseFloat(det.querySelector('prod qCom')?.textContent || 0);
          const vUnCom = parseFloat(det.querySelector('prod vUnCom')?.textContent || 0);
          const vProd = parseFloat(det.querySelector('prod vProd')?.textContent || 0);
          
          // Try to extract batch/expiry info (commonly inside rastro/med)
          const nLote = det.querySelector('rastro nLote')?.textContent || det.querySelector('med nLote')?.textContent || '';
          const dVal = det.querySelector('rastro dVal')?.textContent || det.querySelector('med dVal')?.textContent || '';

          parsedItems.push({
            xmlCode: cProd,
            xmlName: xProd,
            quantity: qCom,
            price: vUnCom,
            total: vProd,
            batch: nLote,
            expiryDate: dVal
          });
        }

        // Extract installments / duplicatas (<cobr><dup>)
        const dupNodes = xmlDoc.getElementsByTagName('dup');
        const installments = [];
        if (dupNodes.length > 0) {
          for (let i = 0; i < dupNodes.length; i++) {
            const dup = dupNodes[i];
            const nDup = dup.querySelector('nDup')?.textContent || `${i + 1}/${dupNodes.length}`;
            const dVenc = dup.querySelector('dVenc')?.textContent || '';
            const vDup = parseFloat(dup.querySelector('vDup')?.textContent || 0);
            if (vDup > 0) {
              installments.push({
                installmentNumber: nDup,
                dueDate: dVenc,
                amount: vDup
              });
            }
          }
        }

        const issueDate = (dhEmi || '').substring(0, 10) || getLocalDateString();
        const serieNFe = xmlDoc.getElementsByTagName('serie')[0]?.textContent || '';
        const nfeNotes = [
          xmlDoc.getElementsByTagName('infCpl')[0]?.textContent || '',
          xmlDoc.getElementsByTagName('infAdFisco')[0]?.textContent || ''
        ].filter(Boolean).join(' | ').trim();

        // Save parsed XML state
        setXmlData({
          number: nNF,
          series: serieNFe,
          accessKey: chNFe,
          issueDate: issueDate,
          entryDate: getLocalDateString(),
          totalValue: vNF,
          supplierName: emitName,
          supplierCnpj: emitCnpj,
          items: parsedItems,
          installments: installments.length > 0 ? installments : [{
            installmentNumber: '1/1',
            dueDate: issueDate,
            amount: vNF
          }],
          sourceType: 'XML',
          invoiceType: 'product',
          serviceDescription: '',
          notes: nfeNotes
        });

        // Step 2 Setup: Check if supplier exists
        const formattedCnpj = formatCnpj(emitCnpj);
        const existingSupplier = findExistingSupplierSafe(emitCnpj, emitName);
        
        if (existingSupplier) {
          setSupplierMapping({
            exists: true,
            id: existingSupplier.id,
            name: existingSupplier.name,
            cnpj: existingSupplier.cnpj,
            contact: existingSupplier.contact,
            phone: existingSupplier.phone,
            email: existingSupplier.email
          });
        } else {
          setSupplierMapping({
            exists: false,
            id: '',
            name: emitName,
            cnpj: formattedCnpj,
            contact: 'Contato XML',
            phone: '',
            email: ''
          });
        }

        // Step 3 Setup: Build item mappings
        const mappings = parsedItems.map(pi => {
          // Attempt fuzzy match by name
          const matchedItem = items.find(item => 
            item.name.toLowerCase().includes(pi.xmlName.toLowerCase()) || 
            pi.xmlName.toLowerCase().includes(item.name.toLowerCase())
          );

          return {
            xmlCode: pi.xmlCode,
            xmlName: pi.xmlName,
            quantity: pi.quantity,
            price: pi.price,
            batch: pi.batch || '',
            expiryDate: pi.expiryDate || '',
            mappedItemId: matchedItem ? matchedItem.id : 'CREATE_NEW'
          };
        });

        // Checagem preventiva de duplicidade da NF-e
        const dupCheck = checkDuplicateInvoice({
          number: nNF,
          accessKey: chNFe,
          supplierCnpj: emitCnpj,
          supplierName: emitName
        });

        if (dupCheck.isDuplicate) {
          setDuplicateInvoiceWarning(dupCheck);
          showAlert(`Atenção: NF-e já cadastrada no sistema (${dupCheck.reason})!`, 'danger');
          setXmlWizardStep(1);
          return;
        }

        setDuplicateInvoiceWarning(null);
        setItemMappings(mappings);
        // Mantém na Etapa 2 (Fornecedor) para conferência do documento e fornecedor reconhecido
        setXmlWizardStep(2);
      } catch (err) {
        console.error(err);
        setXmlError(err.message || 'Erro ao processar o arquivo XML.');
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmSupplierMapping = async () => {
    // If supplier doesn't exist, we must create it
    if (!supplierMapping.exists) {
      setActionLoading(true);
      try {
        const newSup = await dbService.createSupplier({
          name: supplierMapping.name,
          cnpj: supplierMapping.cnpj,
          contact: supplierMapping.contact,
          phone: supplierMapping.phone,
          email: supplierMapping.email
        });
        
        setSupplierMapping(f => ({ ...f, exists: true, id: newSup.id }));
        showAlert(`Fornecedor ${newSup.name} cadastrado com sucesso!`, 'success');
      } catch (err) {
        showAlert('Erro ao auto-cadastrar fornecedor.', 'danger');
        setActionLoading(false);
        return;
      } finally {
        setActionLoading(false);
      }
    }
    // Avanca para a Etapa 3: Financeiro
    setXmlWizardStep(3);
  };

  const handleUpdateInstallment = (index, field, value) => {
    const finalValue = field === 'digitableLine'
      ? cleanDigitableLine(value)
      : (field === 'amount' ? (parseFloat(value) || 0) : value);

    setXmlData(prev => {
      if (!prev || !prev.installments) return prev;
      const updated = [...prev.installments];
      updated[index] = {
        ...updated[index],
        [field]: finalValue
      };
      return { ...prev, installments: updated };
    });

    if (index === 0 && field === 'digitableLine') {
      setBoletoData(prev => ({ ...prev, digitableLine: finalValue }));
      const dupCheck = checkDuplicateBoleto(finalValue, 0);
      if (dupCheck.isDuplicate) {
        setDuplicateBoletoWarning(dupCheck);
        setBoletoError(`⚠️ Boleto Duplicado! ${dupCheck.reason}`);
      } else {
        setDuplicateBoletoWarning(null);
        setBoletoError('');
      }
    }
  };

  // Upload e leitura de Boleto diretamente em uma parcela específica
  const handleInstallmentBoletoUpload = async (index, file) => {
    if (!file) return;
    setBoletoError('');
    setBoletoLoading(true);
    try {
      const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
      let parsed = { digitableLine: '', dueDate: '', amount: null };

      if (isPdf) {
        const buffer = await file.arrayBuffer();
        parsed = await parseBoletoPdf(buffer);
      } else {
        parsed = await parseBoletoImage(file);
      }

      const currentUnitId = getSelectedUnit();
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `boletos/${currentUnitId}/${Date.now()}_${cleanFileName}`;
      let uploadedUrl = '';

      if (dbService.uploadFileToStorage) {
        try {
          uploadedUrl = await dbService.uploadFileToStorage(file, storagePath);
        } catch (uploadErr) {
          console.warn('Aviso: erro ao fazer upload do arquivo de boleto para storage:', uploadErr);
        }
      }

      let updatedInsts = [];
      let comparedExpectedAmount = 0;
      setXmlData(prev => {
        if (!prev) return prev;
        const insts = [...(prev.installments || [])];
        if (!insts[index]) return prev;
        const currentAmt = parseFloat(insts[index].amount) || 0;
        const prevTotal = parseFloat(prev.totalValue) || 0;
        comparedExpectedAmount = currentAmt > 0 ? currentAmt : prevTotal;

        const nextAmt = (parsed.amount && currentAmt <= 0) ? parsed.amount : insts[index].amount;
        insts[index] = {
          ...insts[index],
          digitableLine: parsed.digitableLine || insts[index].digitableLine || '',
          barcode: parsed.barcode || insts[index].barcode || '',
          dueDate: parsed.dueDate || insts[index].dueDate,
          amount: nextAmt,
          boletoExtractedAmount: parsed.amount || null,
          bankCode: parsed.bankCode || '',
          bankName: parsed.bankName || '',
          nossoNumero: parsed.nossoNumero || '',
          agencyCode: parsed.agencyCode || '',
          wallet: parsed.wallet || '',
          especieDoc: parsed.especieDoc || '',
          documentNumber: parsed.documentNumber || '',
          documentDate: parsed.documentDate || '',
          beneficiaryName: parsed.beneficiaryName || '',
          beneficiaryCnpj: parsed.beneficiaryCnpj || '',
          boletoInstructions: parsed.instructions || insts[index].boletoInstructions || '',
          matchedModelName: parsed.matchedModelName || '',
          boletoFileName: file.name,
          boletoUrl: uploadedUrl
        };
        updatedInsts = insts;

        const shouldFillTotal = prevTotal <= 0 && insts.length === 1 && parsed.amount > 0;
        return {
          ...prev,
          totalValue: shouldFillTotal ? parsed.amount : prev.totalValue,
          installments: insts
        };
      });

      if (index === 0) {
        setBoletoData({
          fileUrl: uploadedUrl,
          fileName: file.name,
          digitableLine: parsed.digitableLine || '',
          dueDate: parsed.dueDate || '',
          amount: parsed.amount ? String(parsed.amount) : '',
          bankName: parsed.bankName || '',
          beneficiaryName: parsed.beneficiaryName || '',
          beneficiaryCnpj: parsed.beneficiaryCnpj || '',
          documentNumber: parsed.documentNumber || '',
          nossoNumero: parsed.nossoNumero || '',
          agencyCode: parsed.agencyCode || '',
          wallet: parsed.wallet || '',
          instructions: parsed.instructions || ''
        });
      }

      if (parsed.digitableLine) {
        const dupCheck = checkDuplicateBoleto(parsed.digitableLine, index, updatedInsts);
        if (dupCheck.isDuplicate) {
          setDuplicateBoletoWarning(dupCheck);
          setBoletoError(`⚠️ Boleto Duplicado! ${dupCheck.reason}`);
          showAlert('Atenção: Este boleto já está cadastrado no sistema!', 'danger');
          return;
        }
        setDuplicateBoletoWarning(null);
        const infoParts = [];
        if (parsed.bankName) infoParts.push(parsed.bankName);
        if (parsed.beneficiaryName) infoParts.push(parsed.beneficiaryName);
        if (parsed.dueDate) infoParts.push(`Venc: ${parsed.dueDate.split('-').reverse().join('/')}`);
        if (parsed.amount) infoParts.push(`R$ ${Number(parsed.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
        const detailsSuffix = infoParts.length > 0 ? ` (${infoParts.join(' • ')})` : '';

        if (parsed.amount && comparedExpectedAmount > 0 && Math.abs(parsed.amount - comparedExpectedAmount) > 0.02) {
          showAlert(
            `Atenção na Parcela ${index + 1}: Valor do boleto (R$ ${parsed.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) diverge do valor da nota/parcela (R$ ${comparedExpectedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})!`,
            'warning'
          );
        } else {
          showAlert(`Boleto da parcela ${index + 1} importado integralmente${detailsSuffix}!`, 'success');
        }
      } else {
        setDuplicateBoletoWarning(null);
        showAlert(`Boleto da parcela ${index + 1} anexado. Informe o código se desejar.`, 'info');
      }
    } catch (err) {
      console.error('Erro ao ler boleto da parcela:', err);
      setBoletoError('Falha ao processar o boleto. Você pode preencher o código manualmente.');
    } finally {
      setBoletoLoading(false);
    }
  };

  const handleRemoveInstallmentBoleto = (index) => {
    setXmlData(prev => {
      if (!prev || !prev.installments) return prev;
      const updated = [...prev.installments];
      if (!updated[index]) return prev;
      updated[index] = {
        ...updated[index],
        boletoUrl: '',
        boletoFileName: '',
        digitableLine: ''
      };
      return { ...prev, installments: updated };
    });
    if (index === 0) {
      handleRemoveBoleto();
    }
  };

  const handleAddInstallment = () => {
    setXmlData(prev => {
      if (!prev) return prev;
      const currentList = prev.installments || [];
      const nextNum = currentList.length + 1;
      const defaultDueDate = new Date();
      defaultDueDate.setDate(defaultDueDate.getDate() + (30 * nextNum));
      
      const updated = [
        ...currentList,
        {
          installmentNumber: `${nextNum}/${nextNum}`,
          dueDate: defaultDueDate.toISOString().substring(0, 10),
          amount: 0
        }
      ];
      return { ...prev, installments: updated };
    });
  };

  const handleRemoveInstallment = (index) => {
    setXmlData(prev => {
      if (!prev || !prev.installments) return prev;
      const updated = prev.installments.filter((_, idx) => idx !== index);
      return { ...prev, installments: updated };
    });
  };

  const handleSplitInstallments = (count) => {
    setXmlData(prev => {
      if (!prev) return prev;
      const total = parseFloat(prev.totalValue) || 0;
      if (total <= 0 || count <= 0) return prev;
      const baseDate = prev.issueDate ? new Date(prev.issueDate) : new Date();
      const partVal = Math.round((total / count) * 100) / 100;
      let sumP = 0;
      const newInst = [];
      for (let i = 0; i < count; i++) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() + (30 * (i + 1)));
        const val = (i === count - 1) ? Math.round((total - sumP) * 100) / 100 : partVal;
        sumP += val;
        newInst.push({
          installmentNumber: `${i + 1}/${count}`,
          dueDate: d.toISOString().substring(0, 10),
          amount: val,
          digitableLine: (count === 1 ? (prev.installments?.[0]?.digitableLine || '') : '')
        });
      }
      return { ...prev, installments: newInst };
    });
  };

  const handleBalanceInstallments = () => {
    setXmlData(prev => {
      if (!prev || !prev.installments || prev.installments.length === 0) return prev;
      const total = parseFloat(prev.totalValue) || 0;
      if (total <= 0) return prev;
      const list = [...prev.installments];
      const sumOthers = list.slice(0, -1).reduce((acc, inst) => acc + (parseFloat(inst.amount) || 0), 0);
      const remainder = Math.max(0, Math.round((total - sumOthers) * 100) / 100);
      list[list.length - 1] = {
        ...list[list.length - 1],
        amount: remainder
      };
      return { ...prev, installments: list };
    });
  };

  const handleMappingItemChange = (xmlCode, itemId) => {
    setItemMappings(prev => prev.map(m => m.xmlCode === xmlCode ? { ...m, mappedItemId: itemId } : m));
  };

  const handleMappingFieldChange = (xmlCode, field, value) => {
    setItemMappings(prev => prev.map(m => m.xmlCode === xmlCode ? { ...m, [field]: value } : m));
  };

  // Upload e leitura do Boleto Bancário
  const handleBoletoUpload = async (e) => {
    setBoletoError('');
    const file = e.target.files?.[0];
    if (!file) return;

    setBoletoLoading(true);
    try {
      const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
      let parsed = { digitableLine: '', dueDate: '', amount: null };

      if (isPdf) {
        const buffer = await file.arrayBuffer();
        parsed = await parseBoletoPdf(buffer);
      } else {
        parsed = await parseBoletoImage(file);
      }

      const currentUnitId = getSelectedUnit();
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `boletos/${currentUnitId}/${Date.now()}_${cleanFileName}`;
      let uploadedUrl = '';

      if (dbService.uploadFileToStorage) {
        try {
          uploadedUrl = await dbService.uploadFileToStorage(file, storagePath);
        } catch (uploadErr) {
          console.warn('Aviso: erro ao fazer upload do arquivo de boleto para storage:', uploadErr);
        }
      }

      setBoletoData({
        fileUrl: uploadedUrl,
        fileName: file.name,
        digitableLine: parsed.digitableLine || '',
        dueDate: parsed.dueDate || '',
        amount: parsed.amount ? String(parsed.amount) : ''
      });

      // Se houver linha digitável e parcelas na nota, sincroniza na primeira parcela
      if (parsed.digitableLine) {
        setXmlData(prev => {
          if (!prev) return prev;
          const insts = [...(prev.installments || [])];
          if (insts.length > 0) {
            insts[0] = {
              ...insts[0],
              digitableLine: parsed.digitableLine,
              dueDate: parsed.dueDate || insts[0].dueDate,
              amount: parsed.amount ? parsed.amount : insts[0].amount,
              boletoFileName: file.name,
              boletoUrl: uploadedUrl
            };
            return { ...prev, installments: insts };
          }
          return prev;
        });

        const dupCheck = checkDuplicateBoleto(parsed.digitableLine);
        if (dupCheck.isDuplicate) {
          setDuplicateBoletoWarning(dupCheck);
          setBoletoError(`⚠️ Boleto Duplicado! ${dupCheck.reason}`);
          showAlert(`Atenção: Este boleto já está cadastrado no sistema!`, 'danger');
          return;
        }
        setDuplicateBoletoWarning(null);
        showAlert('Boleto lido com sucesso! Linha digitável identificada.', 'success');
      } else {
        setDuplicateBoletoWarning(null);
        showAlert('Boleto anexado. Não identificamos o código automaticamente, mas você pode digitá-lo.', 'info');
      }
    } catch (err) {
      console.error('Erro ao ler boleto:', err);
      setBoletoError('Falha ao processar o boleto. Você pode preencher os dados manualmente.');
    } finally {
      setBoletoLoading(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const handleRemoveBoleto = () => {
    setBoletoData({
      fileUrl: '',
      fileName: '',
      digitableLine: '',
      dueDate: '',
      amount: ''
    });
    setBoletoError('');
    setDuplicateBoletoWarning(null);
  };

  const handleBoletoChange = (field, value) => {
    const finalVal = field === 'digitableLine' ? cleanDigitableLine(value) : value;
    setBoletoData(prev => ({
      ...prev,
      [field]: finalVal
    }));
    if (field === 'digitableLine') {
      const dupCheck = checkDuplicateBoleto(finalVal);
      if (dupCheck.isDuplicate) {
        setDuplicateBoletoWarning(dupCheck);
        setBoletoError(`⚠️ Boleto Duplicado! ${dupCheck.reason}`);
      } else {
        setDuplicateBoletoWarning(null);
        setBoletoError('');
      }
    }
  };

  const getSelectedUnit = () => {
    try {
      const stored = localStorage.getItem('nexa_active_unit');
      if (stored && stored !== 'all') return stored;
    } catch (e) {}
    if (currentUser?.primaryUnit && currentUser.primaryUnit !== 'all') return currentUser.primaryUnit;
    return 'betim';
  };

  const handleFinishXmlWizard = async () => {
    setActionLoading(true);
    const currentUnitId = getSelectedUnit();
    const currentUnitName = currentUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
    try {
      // 1. Atualização preventiva dos registros do banco para integridade total
      const { invList: freshInvoices, payList: freshPayables } = await ensureInvoicesAndPayables();

      // 2. Trava atômica de duplicidade de nota fiscal
      const dupInv = checkDuplicateInvoice({
        number: xmlData?.number,
        accessKey: xmlData?.accessKey,
        supplierCnpj: supplierMapping?.cnpj || xmlData?.supplierCnpj,
        supplierName: supplierMapping?.name || xmlData?.supplierName
      }, freshInvoices, freshPayables);

      if (dupInv.isDuplicate) {
        setDuplicateInvoiceWarning(dupInv);
        showAlert(`Operação Bloqueada: ${dupInv.reason}!`, 'danger');
        setActionLoading(false);
        return;
      }

      // 3. Trava atômica de duplicidade de boleto no anexo principal
      if (boletoData?.digitableLine) {
        const dupBoleto = checkDuplicateBoleto(boletoData.digitableLine, null, xmlData?.installments || []);
        if (dupBoleto.isDuplicate) {
          setDuplicateBoletoWarning(dupBoleto);
          setBoletoError(`⚠️ Boleto Duplicado! ${dupBoleto.reason}`);
          showAlert(`Operação Bloqueada: ${dupBoleto.reason}!`, 'danger');
          setActionLoading(false);
          return;
        }
      }

      // 4. Trava atômica de duplicidade de boleto em cada parcela configurada
      const currentInsts = xmlData?.installments || [];
      for (let i = 0; i < currentInsts.length; i++) {
        const inst = currentInsts[i];
        if (inst.digitableLine) {
          const dupInst = checkDuplicateBoleto(inst.digitableLine, i, currentInsts);
          if (dupInst.isDuplicate) {
            showAlert(`Operação Bloqueada na Parcela ${inst.installmentNumber || (i + 1)}: ${dupInst.reason}!`, 'danger');
            setActionLoading(false);
            return;
          }
        }
      }

      const isService = xmlData?.invoiceType === 'service' || (!itemMappings || itemMappings.length === 0);

      // Garante vínculo/cadastro do fornecedor mesmo se o usuário navegar livremente pelas etapas clicáveis
      let resolvedSupplierId = supplierMapping.id || '';
      let resolvedSupplierName = supplierMapping.name || xmlData?.supplierName || '';
      const resolvedSupplierCnpj = supplierMapping.cnpj || xmlData?.supplierCnpj || '';
      if (!supplierMapping.exists && resolvedSupplierName) {
        const createdSup = await dbService.createSupplier({
          name: resolvedSupplierName,
          cnpj: resolvedSupplierCnpj,
          contact: supplierMapping.contact || '',
          phone: supplierMapping.phone || xmlData?.supplierPhone || '',
          email: supplierMapping.email || xmlData?.supplierEmail || '',
          address: supplierMapping.address || xmlData?.supplierAddress || '',
          city: supplierMapping.city || xmlData?.supplierCity || ''
        });
        resolvedSupplierId = createdSup.id;
        resolvedSupplierName = createdSup.name || resolvedSupplierName;
        setSupplierMapping(f => ({ ...f, exists: true, id: createdSup.id }));
      }
      const sumInst = (xmlData?.installments || []).reduce((acc, inst) => acc + (parseFloat(inst.amount) || 0), 0);
      const finalInvoiceTotal = (parseFloat(xmlData?.totalValue) > 0) ? parseFloat(xmlData.totalValue) : (sumInst > 0 ? sumInst : 0);

      // Mescla dados de boleto principal na 1ª parcela quando aplicável e calcula metadados consolidados da nota
      const rawInsts = (xmlData?.installments && xmlData.installments.length > 0)
        ? xmlData.installments
        : [{ installmentNumber: '1/1', dueDate: xmlData?.issueDate || getLocalDateString(), amount: finalInvoiceTotal }];

      const mergedInstallments = rawInsts.map((inst, idx) => {
        if (idx === 0) {
          return {
            ...inst,
            boletoUrl: inst.boletoUrl || boletoData?.fileUrl || '',
            boletoFileName: inst.boletoFileName || boletoData?.fileName || '',
            digitableLine: inst.digitableLine || boletoData?.digitableLine || ''
          };
        }
        return inst;
      });

      const firstBoletoInst = mergedInstallments.find(i => i?.boletoUrl || i?.digitableLine);
      const invoiceBoletoUrl = boletoData?.fileUrl || firstBoletoInst?.boletoUrl || '';
      const invoiceBoletoFileName = boletoData?.fileName || firstBoletoInst?.boletoFileName || '';
      const invoiceDigitableLine = boletoData?.digitableLine || firstBoletoInst?.digitableLine || '';
      const invoiceHasBoleto = Boolean(invoiceBoletoUrl || invoiceDigitableLine);

      if (isService) {
        // --- FLUXO DE NOTA DE SERVIÇOS PRESTADOS (NFS-e) ---
        const serviceItems = [{
          name: xmlData.serviceDescription || 'Serviço Prestado',
          quantity: 1,
          price: finalInvoiceTotal,
          total: finalInvoiceTotal,
          isService: true
        }];

        // Step 1: Gravar NFS-e no histórico e gerar automaticamente o Contas a Pagar único por parcela
        await dbService.createPurchaseInvoice({
          number: xmlData.number,
          series: xmlData.series || '',
          dpsNumber: xmlData.dpsNumber || '',
          competence: xmlData.competence || '',
          accessKey: xmlData.accessKey || '',
          issueDate: xmlData.issueDate,
          entryDate: xmlData.entryDate || getLocalDateString(),
          supplierId: resolvedSupplierId,
          supplierName: resolvedSupplierName,
          supplierCnpj: resolvedSupplierCnpj,
          supplierPhone: supplierMapping.phone || xmlData.supplierPhone || '',
          supplierEmail: supplierMapping.email || xmlData.supplierEmail || '',
          supplierAddress: supplierMapping.address || xmlData.supplierAddress || '',
          supplierCity: supplierMapping.city || xmlData.supplierCity || '',
          grossValue: parseFloat(xmlData.grossValue) || finalInvoiceTotal,
          totalRetentions: parseFloat(xmlData.totalRetentions) || 0,
          netValue: finalInvoiceTotal,
          totalValue: finalInvoiceTotal,
          taxes: xmlData.taxes || null,
          items: serviceItems,
          installments: mergedInstallments,
          unitId: currentUnitId,
          unit: currentUnitName,
          invoiceType: 'service',
          serviceDescription: xmlData.serviceDescription || '',
          serviceCategory: xmlData.serviceCategory || 'Serviços Terceirizados',
          notes: xmlData.notes || '',
          boletoUrl: invoiceBoletoUrl,
          boletoFileName: invoiceBoletoFileName,
          digitableLine: invoiceDigitableLine,
          hasBoleto: invoiceHasBoleto
        });

        showAlert(`Nota Fiscal de Serviços Nº ${xmlData.number} processada! Documento arquivado e ${mergedInstallments.length} conta(s) a pagar lançada(s) no Financeiro.`, 'success');
        handleRemoveBoleto();
        setShowXmlWizard(false);
        const { invList } = await ensureInvoicesAndPayables();
        setInvoices(safeArray(invList));
        fetchData();
        return;
      }

      // --- FLUXO DE NOTA FISCAL DE PRODUTOS / INSUMOS (NF-e) ---
      // Step 1: Create all new items if mapped to CREATE_NEW
      const finalItemsList = [];
      const updatedItemList = [...items];

      for (const m of itemMappings) {
        let itemId = m.mappedItemId;
        let name = m.xmlName;

        if (itemId === 'CREATE_NEW') {
          // Auto create in inventory catalog
          const newCat = await dbService.createInventoryItem({
            name: name,
            category: 'Insumo Clínico',
            currentStock: 0,
            minStock: 10,
            unit: 'unidades',
            price: m.price,
            hasBatchControl: !!(m.batch || m.expiryDate),
            defaultSectorId: sectors[0]?.id || '',
            unitId: currentUnitId,
            unit: currentUnitName
          });
          itemId = newCat.id;
          updatedItemList.push(newCat);
        }

        finalItemsList.push({
          itemId,
          name: m.xmlName,
          quantity: m.quantity,
          price: m.price,
          total: m.quantity * m.price,
          batch: m.batch,
          expiryDate: m.expiryDate
        });

        // Register in product_batches if lot info exists
        if (m.batch && dbService.upsertProductBatchOnEntry) {
          await dbService.upsertProductBatchOnEntry({
            itemId: itemId,
            itemName: m.xmlName,
            batchNumber: m.batch,
            expiryDate: m.expiryDate || '',
            quantity: m.quantity,
            unit: 'unidades',
            costPrice: m.price,
            supplierName: resolvedSupplierName,
            invoiceNumber: xmlData.number,
            unitId: currentUnitId,
            unit: currentUnitName
          });
        }

        // Register in stock_transactions for audit trace and update currentStock once
        await dbService.createStockTransaction({
          itemId: itemId,
          itemName: m.xmlName,
          quantity: m.quantity,
          type: 'Entrada',
          batch: m.batch || 'ENTRADA-NFE',
          expiryDate: m.expiryDate || '',
          operator: currentUser?.name || currentUser?.email || 'Farmácia Central',
          notes: `Entrada NF-e Nº ${xmlData.number} (${resolvedSupplierName})`,
          unitId: currentUnitId,
          unit: currentUnitName
        });
      }

      // Step 2: Grava NF-e e gera automaticamente o Contas a Pagar único por parcela (sem duplicar saldo de estoque)
      await dbService.createPurchaseInvoice({
        number: xmlData.number,
        series: xmlData.series || '',
        dpsNumber: xmlData.dpsNumber || '',
        competence: xmlData.competence || '',
        accessKey: xmlData.accessKey,
        issueDate: xmlData.issueDate,
        entryDate: xmlData.entryDate || getLocalDateString(),
        supplierId: resolvedSupplierId,
        supplierName: resolvedSupplierName,
        supplierCnpj: resolvedSupplierCnpj,
        supplierPhone: supplierMapping.phone || xmlData.supplierPhone || '',
        supplierEmail: supplierMapping.email || xmlData.supplierEmail || '',
        supplierAddress: supplierMapping.address || xmlData.supplierAddress || '',
        supplierCity: supplierMapping.city || xmlData.supplierCity || '',
        totalValue: finalInvoiceTotal,
        items: finalItemsList,
        installments: mergedInstallments,
        unitId: currentUnitId,
        unit: currentUnitName,
        invoiceType: 'product',
        notes: xmlData.notes || '',
        boletoUrl: invoiceBoletoUrl,
        boletoFileName: invoiceBoletoFileName,
        digitableLine: invoiceDigitableLine,
        hasBoleto: invoiceHasBoleto,
        skipStockMovement: true
      });

      // Atualiza o saldo local dos produtos imediatamente
      setItems(prevItems => {
        return prevItems.map(item => {
          const matchedEntry = finalItemsList.find(fi => fi.itemId === item.id);
          if (matchedEntry) {
            return {
              ...item,
              currentStock: (parseFloat(item.currentStock) || 0) + (parseFloat(matchedEntry.quantity) || 0)
            };
          }
          return item;
        });
      });

      showAlert(`Nota Fiscal Nº ${xmlData.number} processada! Estoque abastecido e ${mergedInstallments.length} conta(s) a pagar lançada(s) no Financeiro.`, 'success');
      handleRemoveBoleto();
      setShowXmlWizard(false);
      const { invList } = await ensureInvoicesAndPayables();
      setInvoices(safeArray(invList));
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao finalizar importação da nota fiscal.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteInvoice = async (id) => {
    if (!window.confirm('Deseja realmente remover esta nota fiscal do histórico de entradas?')) return;
    setActionLoading(true);
    try {
      if (dbService.deletePurchaseInvoice) {
        await dbService.deletePurchaseInvoice(id);
      }
      showAlert('Nota fiscal excluída com sucesso!', 'success');
      await ensureInvoicesAndPayables();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao excluir nota fiscal.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveInvoiceValue = async (invoiceId, newValue) => {
    const val = parseFloat(newValue) || 0;
    setActionLoading(true);
    try {
      if (dbService.updatePurchaseInvoice) {
        await dbService.updatePurchaseInvoice(invoiceId, { totalValue: val });
      }
      setInvoices(prev => prev.map(inv => inv.id === invoiceId ? { ...inv, totalValue: val } : inv));
      ensureInvoicesAndPayables();
      if (selectedInvoiceDetail?.id === invoiceId) {
        setSelectedInvoiceDetail(prev => ({ ...prev, totalValue: val }));
      }
      showAlert(`Valor da nota fiscal atualizado para R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}!`, 'success');
    } catch (err) {
      console.error(err);
      showAlert('Erro ao atualizar valor da nota.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFixInvoiceType = async (invoice, newType = 'service', explicitValue = null) => {
    setActionLoading(true);
    try {
      let newTotal = explicitValue !== null ? parseFloat(explicitValue) : (parseFloat(invoice?.totalValue) || 0);

      if (newTotal <= 0) {
        const sumInst = (invoice?.installments || []).reduce((acc, inst) => acc + (parseFloat(inst.amount) || 0), 0);
        if (sumInst > 0) {
          newTotal = sumInst;
        } else if (dbService.getAccountsPayable) {
          const payList = await dbService.getAccountsPayable().catch(() => []);
          const matched = payList.filter(p => 
            (invoice.number && String(p.invoiceNumber) === String(invoice.number)) ||
            (invoice.accessKey && p.accessKey && String(p.accessKey) === String(invoice.accessKey)) ||
            (invoice.number && (p.description || '').includes(String(invoice.number)))
          );
          const paySum = matched.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
          if (paySum > 0) newTotal = paySum;
        }
      }
      
      const updateData = {
        invoiceType: newType,
        totalValue: newTotal,
        serviceDescription: invoice.serviceDescription || (newType === 'service' ? `Prestação de serviços conforme NFS-e Nº ${invoice.number}` : '')
      };

      if (dbService.updatePurchaseInvoice) {
        await dbService.updatePurchaseInvoice(invoice.id, updateData);
      }
      
      setInvoices(prev => prev.map(inv => inv.id === invoice.id ? { ...inv, ...updateData } : inv));
      if (selectedInvoiceDetail?.id === invoice.id) {
        setSelectedInvoiceDetail(prev => ({ ...prev, ...updateData }));
      }
      showAlert(`Nota Fiscal Nº ${invoice.number} atualizada para ${newType === 'service' ? 'Serviço' : 'Produto'} com valor de R$ ${newTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}!`, 'success');
    } catch (err) {
      console.error(err);
      showAlert('Erro ao atualizar nota.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteBatch = async (id) => {
    if (!window.confirm('Deseja realmente remover este lote do controle de estoque?')) return;
    setActionLoading(true);
    try {
      await dbService.deleteProductBatch(id);
      showAlert('Lote removido com sucesso!', 'success');
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao remover lote.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };


  // ----------------------------------------------------
  // Expiry Calculations & Filtering
  // ----------------------------------------------------
  const getExpiryStatus = (expiryDate) => {
    if (!expiryDate) return { text: 'N/A', color: 'var(--text-muted)', class: '' };
    const expiry = new Date(expiryDate);
    const today = new Date();
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { text: 'Vencido', color: 'var(--danger-color)' };
    }
    if (diffDays <= 60) {
      return { text: `Vence em ${diffDays}d`, color: 'var(--warning-color)' };
    }
    return { text: `Válido (${diffDays}d)`, color: 'var(--success-color)' };
  };

  const getFilteredItems = () => {
    if (!Array.isArray(currentItems)) return [];
    return currentItems.filter(item => {
      if (!item) return false;
      const name = item.name ? String(item.name).toLowerCase() : '';
      const matchesSearch = name.includes((searchTerm || '').toLowerCase());
      const matchesCategory = filterCategory ? item.category === filterCategory : true;
      return matchesSearch && matchesCategory;
    });
  };

  const getLowStockItems = () => {
    if (!Array.isArray(currentItems)) return [];
    return currentItems.filter(i => {
      if (!i) return false;
      const current = parseFloat(i.currentStock) || 0;
      const min = parseFloat(i.minStock) || 0;
      return current <= min;
    });
  };

  const getExpiryTransactions = () => {
    if (Array.isArray(currentProductBatches) && currentProductBatches.length > 0) {
      return currentProductBatches.map(b => ({
        id: b.id,
        itemId: b.itemId,
        itemName: b.itemName,
        batch: b.batchNumber,
        quantity: b.currentQuantity !== undefined ? b.currentQuantity : b.initialQuantity,
        initialQuantity: b.initialQuantity,
        date: b.createdAt,
        expiryDate: b.expiryDate,
        status: b.status || 'Ativo',
        invoiceNumber: b.invoiceNumber,
        supplierName: b.supplierName,
        operator: b.supplierName || 'Entrada NF-e'
      })).sort((a, b) => {
        if (!a.expiryDate) return 1;
        if (!b.expiryDate) return -1;
        return new Date(a.expiryDate) - new Date(b.expiryDate);
      });
    }

    if (!Array.isArray(currentTransactions)) return [];
    return currentTransactions
      .filter(t => t && t.type === 'Entrada' && t.expiryDate)
      .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
  };

  const filteredItems = getFilteredItems();
  const lowStockItems = getLowStockItems();
  const expiryList = getExpiryTransactions();

  return {
    activeTab,
    setActiveTab,
    items: currentItems,
    setItems,
    transactions: currentTransactions,
    setTransactions,
    suppliers: currentSuppliers,
    setSuppliers,
    sectors,
    setSectors,
    invoices: currentInvoices,
    setInvoices,
    loans: currentLoans,
    setLoans,
    categoriesList,
    setCategoriesList,
    requisitions: currentRequisitions,
    setRequisitions,
    stockLocations,
    setStockLocations,
    inventories: currentInventories,
    setInventories,
    transfers: currentTransfers,
    setTransfers,
    productBatches: currentProductBatches,
    setProductBatches,
    handleDeleteBatch,
    showFulfillModal,
    setShowFulfillModal,
    fulfillingReq,
    setFulfillingReq,
    fulfillItems,
    setFulfillItems,
    fulfillmentNotes,
    setFulfillmentNotes,
    showInventoryModal,
    setShowInventoryModal,
    editingInventory,
    setEditingInventory,
    inventoryForm,
    setInventoryForm,
    showCountModal,
    setShowCountModal,
    countingInventory,
    setCountingInventory,
    countItems,
    setCountItems,
    showTransferModal,
    setShowTransferModal,
    transferForm,
    setTransferForm,
    loading,
    setLoading,
    actionLoading,
    setActionLoading,
    message,
    setMessage,
    searchTerm,
    setSearchTerm,
    filterCategory,
    setFilterCategory,
    inventorySort,
    setInventorySort,
    transactionSort,
    setTransactionSort,
    supplierSort,
    setSupplierSort,
    sectorSort,
    setSectorSort,
    invoiceSort,
    setInvoiceSort,
    loanSort,
    setLoanSort,
    showItemModal,
    setShowItemModal,
    editingItem,
    setEditingItem,
    itemForm,
    setItemForm,
    showSupplierModal,
    setShowSupplierModal,
    editingSupplier,
    setEditingSupplier,
    supplierForm,
    setSupplierForm,
    showSectorModal,
    setShowSectorModal,
    editingSector,
    setEditingSector,
    sectorForm,
    setSectorForm,
    showLoanModal,
    setShowLoanModal,
    editingLoan,
    setEditingLoan,
    loanForm,
    setLoanForm,
    showTxForm,
    setShowTxForm,
    txForm,
    setTxForm,
    showXmlWizard,
    setShowXmlWizard,
    xmlWizardStep,
    setXmlWizardStep,
    xmlData,
    setXmlData,
    xmlError,
    setXmlError,
    supplierMapping,
    setSupplierMapping,
    itemMappings,
    setItemMappings,
    fetchData,
    showAlert,
    sortData,
    renderSortHeader,
    handleOpenAddModal,
    handleOpenEditModal,
    handleSaveItem,
    handleQuickPurchaseRequest,
    handleOpenSupplierAdd,
    handleOpenSupplierEdit,
    handleSaveSupplier,
    handleOpenSectorAdd,
    handleOpenSectorEdit,
    handleSaveSector,
    handleDeleteItem,
    handleDeleteSupplier,
    handleDeleteSector,
    handleOpenLoanAdd,
    handleOpenLoanEdit,
    handleSaveLoan,
    handleReturnLoan,
    handleDeleteLoan,
    handleOpenInventoryAdd,
    handleSaveInventory,
    handleOpenCountModal,
    handleUpdatePhysicalCount,
    handleSaveCountDraft,
    handleFinalizeInventorySubmit,
    handleDeleteInventory,
    handleOpenTransferModal,
    handleSaveTransfer,
    handleDeleteTransfer,
    handleOpenTxForm,
    handleSaveTransaction,
    handleOpenFulfillModal,
    handleFulfillQuantityChange,
    handleFulfillBatchChange,
    handleFulfillManualBatchChange,
    handleFillAllRequestedQuantity,
    handleProcessFulfillment,
    traceabilitySearchTerm,
    setTraceabilitySearchTerm,
    traceabilityResult,
    setTraceabilityResult,
    traceabilityLoading,
    setTraceabilityLoading,
    handleSearchTraceability,
    handleXmlUpload,
    handleConfirmSupplierMapping,
    handleUpdateInstallment,
    handleAddInstallment,
    handleRemoveInstallment,
    handleSplitInstallments,
    handleBalanceInstallments,
    handleMappingItemChange,
    handleMappingFieldChange,
    handleFinishXmlWizard,
    accountsPayable,
    setAccountsPayable,
    duplicateInvoiceWarning,
    setDuplicateInvoiceWarning,
    duplicateBoletoWarning,
    setDuplicateBoletoWarning,
    checkDuplicateInvoice,
    checkDuplicateBoleto,
    handleAddItemMapping,
    handleRemoveItemMapping,
    boletoData,
    setBoletoData,
    boletoLoading,
    boletoError,
    handleBoletoUpload,
    handleInstallmentBoletoUpload,
    handleRemoveInstallmentBoleto,
    handleRemoveBoleto,
    handleBoletoChange,
    formatCnpj,
    cleanCnpj,
    getExpiryStatus,
    getFilteredItems,
    getLowStockItems,
    getExpiryTransactions,
    productKits,
    setProductKits,
    kitSort,
    setKitSort,
    showKitModal,
    setShowKitModal,
    editingKit,
    setEditingKit,
    kitForm,
    setKitForm,
    handleOpenKitAdd,
    handleOpenKitEdit,
    handleKitItemAdd,
    handleKitItemRemove,
    handleKitItemQtyChange,
    handleSaveKit,
    entryMode,
    setEntryMode,
    handleStartManualServiceEntry,
    handleStartImportWizard,
    handleDeleteInvoice,
    handleFixInvoiceType,
    handleSaveInvoiceValue,
    invoiceTypeFilter,
    setInvoiceTypeFilter,
    selectedInvoiceDetail,
    setSelectedInvoiceDetail,
    showInvoiceDetailModal,
    setShowInvoiceDetailModal,
    showModelTrainerModal,
    setShowModelTrainerModal,
    documentModels,
    handleSaveLearnedModel,
    handleDeleteLearnedModel,
    handleImportLearnedInvoice,
    filteredItems,
    lowStockItems,
    expiryList,
    tenantSettings,
    setTenantSettings,
    getTimeRemaining
  };
}
