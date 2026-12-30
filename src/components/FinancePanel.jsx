import React, { useState, useEffect, useMemo, useRef } from 'react';
import { usePersistedTab } from '../hooks/usePersistedTab';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  FileText, 
  Upload, 
  Trash2, 
  Check, 
  AlertCircle, 
  Calendar, 
  Briefcase, 
  Plus, 
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Settings,
  Eye,
  EyeOff,
  Save,
  Clock,
  Edit,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  PieChart,
  BarChart2,
  Layers,
  AlertTriangle,
  FileSpreadsheet,
  Building2,
  CheckCircle2,
  Sliders,
  Calculator,
  ArrowUpRight,
  ShieldCheck,
  Target,
  Search,
  Activity,
  Copy,
  Boxes,
  Package,
  RotateCcw
} from 'lucide-react';

import { dbService } from '../firebase';
import { parseBoletoPdf, parseBoletoImage, extractDueDateFromDigitableLine, isPixCopyPaste, isPixKeyCode, normalizePaymentCode } from '../utils/boletoParser';
import { parseOfxContent, parseCsvStatement, matchStatementWithTitles } from '../utils/ofxParser';
import FinanceReportsModal from './FinanceReportsModal';
import CnabExportModal from './CnabExportModal';
import import2026Data from '../data/import_2026.json';
import { useUnit } from '../contexts/UnitContext';
import ModuleHeader from './common/ModuleHeader';

export const EXPENSE_CATEGORIES = [
  'Material Médico-Hospitalar (MatMed)',
  'Medicamentos & Farmácia Clínica',
  'Concentrados & Soluções para Diálise',
  'Dialisadores & Linhas de Sangue',
  'Laboratórios & Exames Especializados',
  'Gases Medicinais (Oxigênio/Ar)',
  'Tratamento de Água & Osmose Reversa',
  'Engenharia Clínica & Manutenção de Equipamentos',
  'Lavanderia & Higienização Hospitalar',
  'Gestão de Resíduos de Saúde (Lixo Infectante/RSS)',
  'Nutrição, Dietética & Copa de Pacientes',
  'Serviços Médicos & Honorários PJ',
  'Folha de Pagamento & Encargos Sociais',
  'Infraestrutura, Aluguel & Predial',
  'TI, Telecom & Softwares de Saúde',
  'Jurídico, Contabilidade & Taxas Regulatórias',
  'Despesas Gerais & Administrativas',
  'Insumo Clínico',
  'Concentrado',
  'Medicamento',
  'Serviço/Utilidades',
  'Equipamento',
  'Outros'
];

export const BANK_OPTIONS = [
  { value: 'Sicoob', label: 'Sicoob (Banco 756)' },
  { value: 'BRB', label: 'BRB (Banco de Brasília - 070)' },
  { value: 'Inter', label: 'Banco Inter (077)' },
  { value: 'Nubank', label: 'Nubank (Nu Pagamentos - 260)' },
  { value: 'Itaú Unibanco (PJ)', label: 'Itaú Unibanco (341)' },
  { value: 'Banco do Brasil', label: 'Banco do Brasil (001)' },
  { value: 'Bradesco', label: 'Bradesco (237)' },
  { value: 'Caixa Econômica', label: 'Caixa Econômica (104)' },
  { value: 'Santander', label: 'Santander (033)' },
  { value: 'Stone', label: 'Stone Pagamentos' },
  { value: 'Outro', label: 'Outro Banco' }
];

export const DEFAULT_FINANCE_TABS_CONFIG = {
  dashboard: true,
  payable: true,
  receivable: true,
  budget: false,
  cashflow_projection: false,
  agreements: false,
  installments: false,
  reconciliation: false,
  dre: false
};

export const DEFAULT_FINANCE_BUTTONS_CONFIG = {
  cnabHeader: false,
  remessaPayable: false,
  syncStockPayable: false
};

export const DEFAULT_FINANCE_REPORTS_CONFIG = {
  EXTRATO_GERAL: false,
  CONTAS_PAGAR: true,       // 2. Contas a Pagar
  CONTAS_RECEBER: true,     // 3. Contas a Receber
  INADIMPLENCIA: false,
  DESPESAS_CC: false,
  RECEITAS_CAT: false,
  DRE: false,
  FLUXO_CAIXA_DIARIO: false,
  PREVISAO_CAIXA: false,
  TITULOS_PAGOS: false,
  FIXO_VARIAVEL: false,
  MEIO_PAGAMENTO: false,
  TOP_FORNECEDORES: false,
  FATURAMENTO_FILIAL: false,
  AUDITORIA: false
};

export default function FinancePanel({ currentUser, isReportsOpen, setIsReportsOpen }) {
  const { activeUnitId, activeUnit, isConsolidated, filterByActiveUnit, getUnitMeta, units } = useUnit();

  const matchItemUnit = (item) => {
    if (!item) return false;
    if (activeUnitId === 'all') return true;
    const itemUnit = item.unitId || item.unit || item.filial || 'betim';
    const cleanUnit = String(itemUnit).toLowerCase().trim();
    if (activeUnitId === 'betim') return cleanUnit === 'betim' || cleanUnit === 'btm';
    if (activeUnitId === 'taguatinga') return cleanUnit === 'taguatinga' || cleanUnit === 'tag';
    return cleanUnit === activeUnitId;
  };

  const [activeTab, setActiveTab] = usePersistedTab('finance', 'dashboard'); // 'dashboard' | 'payable' | 'receivable' | 'budget' | 'cashflow_projection' | 'agreements' | 'installments' | 'reconciliation'
  const [payableList, setPayableList] = useState([]);
  const [receivableList, setReceivableList] = useState([]);
  const [costCenters, setCostCenters] = useState([]);
  const [budgetPlans, setBudgetPlans] = useState([]);
  const [agreementsList, setAgreementsList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState(() => activeUnit?.shortName || (activeUnitId === 'all' ? 'Todas' : (activeUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim')));
  const [loading, setLoading] = useState(true);
  const [tenantSettings, setTenantSettings] = useState(null);
  const [showCnabModal, setShowCnabModal] = useState(false);

  // Dynamic Finance Tabs Visibility
  const [localTabsOverride, setLocalTabsOverride] = useState(() => {
    try {
      const saved = localStorage.getItem('nexa_finance_tabs_config');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const financeTabsConfig = useMemo(() => {
    const merged = { ...DEFAULT_FINANCE_TABS_CONFIG };
    if (tenantSettings && tenantSettings.financeVisibleTabs) {
      Object.assign(merged, tenantSettings.financeVisibleTabs);
    }
    if (localTabsOverride) {
      Object.assign(merged, localTabsOverride);
    }
    return merged;
  }, [tenantSettings, localTabsOverride]);

  // Dynamic Finance Buttons Visibility
  const [localButtonsOverride, setLocalButtonsOverride] = useState(() => {
    try {
      const saved = localStorage.getItem('nexa_finance_buttons_config');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const financeButtonsConfig = useMemo(() => {
    const merged = { ...DEFAULT_FINANCE_BUTTONS_CONFIG };
    if (tenantSettings && tenantSettings.financeVisibleButtons) {
      Object.assign(merged, tenantSettings.financeVisibleButtons);
    }
    if (localButtonsOverride) {
      Object.assign(merged, localButtonsOverride);
    }
    return merged;
  }, [tenantSettings, localButtonsOverride]);

  useEffect(() => {
    const handleTabsChanged = () => {
      try {
        const saved = localStorage.getItem('nexa_finance_tabs_config');
        if (saved) setLocalTabsOverride(JSON.parse(saved));
      } catch (e) {
        console.error('Erro ao ler abas locais:', e);
      }
    };
    const handleButtonsChanged = () => {
      try {
        const saved = localStorage.getItem('nexa_finance_buttons_config');
        if (saved) setLocalButtonsOverride(JSON.parse(saved));
      } catch (e) {
        console.error('Erro ao ler botões locais:', e);
      }
    };
    const handleDataCleared = () => {
      loadData();
    };
    window.addEventListener('finance-tabs-changed', handleTabsChanged);
    window.addEventListener('finance-buttons-changed', handleButtonsChanged);
    window.addEventListener('finance-data-cleared', handleDataCleared);
    return () => {
      window.removeEventListener('finance-tabs-changed', handleTabsChanged);
      window.removeEventListener('finance-buttons-changed', handleButtonsChanged);
      window.removeEventListener('finance-data-cleared', handleDataCleared);
    };
  }, []);

  // Fallback to first visible tab if activeTab is hidden
  useEffect(() => {
    if (!financeTabsConfig[activeTab]) {
      const tabOrder = ['dashboard', 'payable', 'receivable', 'budget', 'cashflow_projection', 'agreements', 'installments', 'reconciliation', 'dre'];
      const firstVisible = tabOrder.find(t => financeTabsConfig[t]);
      if (firstVisible) {
        setActiveTab(firstVisible);
      }
    }
  }, [financeTabsConfig, activeTab]);

  useEffect(() => {
    setSelectedUnit(activeUnit?.shortName || (activeUnitId === 'all' ? 'Todas' : (activeUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim')));
  }, [activeUnitId, activeUnit]);

  // States for new Budget & Agreement Modals / Forms
  const [showAddBudget, setShowAddBudget] = useState(false);
  const [newBudget, setNewBudget] = useState({
    costCenterId: '1.1',
    plannedAmount: '',
    year: 2026,
    month: 7,
    notes: ''
  });

  const [showAddAgreement, setShowAddAgreement] = useState(false);
  const [newAgreement, setNewAgreement] = useState({
    supplier: '',
    supplierId: '',
    cnpj: '',
    costCenterId: '1.1',
    totalAmount: '',
    installmentCount: '6',
    installmentAmount: '',
    dueDay: '25',
    firstDueDate: '',
    unit: 'Betim',
    notes: '',
    generatePayables: true,
    scheduleType: 'standard',
    customSchedule: []
  });
  const [customQuickFill, setCustomQuickFill] = useState({
    entryAmount: '',
    entryDate: '',
    installmentCount: '4',
    installmentAmount: '',
    firstInstallmentDate: ''
  });
  const [agreementCnpjSearching, setAgreementCnpjSearching] = useState(false);
  const [agreementCnpjStatus, setAgreementCnpjStatus] = useState(null);
  const [selectedAgreementDetailId, setSelectedAgreementDetailId] = useState(null);
  const [generatingAgreementId, setGeneratingAgreementId] = useState(null);

  const COST_CENTER_GROUPS = [
    { id: '1', name: '1. OPERACIONAL CLÍNICO & ASSISTENCIAL' },
    { id: '2', name: '2. INFRAESTRUTURA, HOTELARIA & UTILIDADES' },
    { id: '3', name: '3. RECURSOS HUMANOS & GESTÃO DE PESSOAS' },
    { id: '4', name: '4. GOVERNANÇA, ADMINISTRATIVO & TI' },
    { id: '5', name: '5. FINANCEIRO, FISCAL & LOGÍSTICA' },
    { id: '6', name: '6. OUTROS & MOVIMENTAÇÕES ESPECIAIS' }
  ];
  const [showCostCentersModal, setShowCostCentersModal] = useState(false);
  const [costCenterSearch, setCostCenterSearch] = useState('');
  const [savingCostCenter, setSavingCostCenter] = useState(false);
  const [costCenterForm, setCostCenterForm] = useState({ id: '', parentId: '5', code: '', name: '' });

  const computeNextCostCenterCode = (parentId, list = costCenters) => {
    const prefix = `${parentId}.`;
    let maxSub = 0;
    (list || []).forEach(cc => {
      const c = String(cc.code || cc.id || '');
      if (c.startsWith(prefix)) {
        const sub = parseInt(c.slice(prefix.length), 10);
        if (!isNaN(sub) && sub > maxSub) maxSub = sub;
      }
    });
    return `${parentId}.${maxSub + 1}`;
  };

  const handleOpenCostCentersModal = () => {
    setCostCenterSearch('');
    setCostCenterForm({
      id: '',
      parentId: '5',
      code: computeNextCostCenterCode('5', costCenters),
      name: ''
    });
    setShowCostCentersModal(true);
  };

  const handleSaveCostCenter = async (e) => {
    e.preventDefault();
    const code = String(costCenterForm.code || '').trim();
    const name = String(costCenterForm.name || '').trim();
    if (!code || !name) {
      alert('Informe o código e o nome do centro de custo.');
      return;
    }
    const isEditing = Boolean(costCenterForm.id);
    if (!isEditing && costCenters.some(c => String(c.id || c.code).trim() === code)) {
      alert(`Já existe um centro de custo com o código ${code}.`);
      return;
    }
    const groupObj = COST_CENTER_GROUPS.find(g => g.id === costCenterForm.parentId) || COST_CENTER_GROUPS[4];
    setSavingCostCenter(true);
    try {
      await dbService.saveCostCenter({
        id: isEditing ? costCenterForm.id : code,
        code,
        name,
        parentId: groupObj.id,
        parentName: groupObj.name,
        unit: selectedUnit === 'Todas' ? 'Betim' : selectedUnit
      });
      await loadData();
      const updatedRefList = isEditing
        ? costCenters.map(c => (c.id === costCenterForm.id ? { ...c, code, name, parentId: groupObj.id } : c))
        : [...costCenters, { id: code, code, name, parentId: groupObj.id }];
      setCostCenterForm({
        id: '',
        parentId: groupObj.id,
        code: computeNextCostCenterCode(groupObj.id, updatedRefList),
        name: ''
      });
      setCopiedToast(isEditing ? 'Centro de custo atualizado!' : 'Centro de custo criado!');
      setTimeout(() => setCopiedToast(''), 3000);
    } catch (err) {
      console.error('Erro ao salvar centro de custo:', err);
      alert('Erro ao salvar centro de custo: ' + (err.message || 'Falha no servidor'));
    } finally {
      setSavingCostCenter(false);
    }
  };

  const handleEditCostCenter = (cc) => {
    const pId = String(cc.parentId || String(cc.code || cc.id || '5').split('.')[0] || '5');
    setCostCenterForm({
      id: cc.id,
      parentId: pId,
      code: cc.code || cc.id,
      name: cc.name || ''
    });
  };

  const handleDeleteCostCenter = async (cc) => {
    const linkedCount = payableList.filter(p => p.costCenterId === cc.id).length;
    const warningMsg = linkedCount > 0
      ? `Excluir "${cc.code || cc.id} - ${cc.name}"? Existem ${linkedCount} lançamento(s) vinculados a este centro (eles continuarão salvos sem este centro).`
      : `Excluir o centro de custo "${cc.code || cc.id} - ${cc.name}"?`;
    if (!window.confirm(warningMsg)) return;
    try {
      await dbService.deleteCostCenter(cc.id);
      if (costCenterForm.id === cc.id) {
        setCostCenterForm({
          id: '',
          parentId: '5',
          code: computeNextCostCenterCode('5', costCenters.filter(c => c.id !== cc.id)),
          name: ''
        });
      }
      await loadData();
      setCopiedToast('Centro de custo excluído!');
      setTimeout(() => setCopiedToast(''), 3000);
    } catch (err) {
      console.error('Erro ao excluir centro de custo:', err);
      alert('Erro ao excluir centro de custo: ' + (err.message || 'Falha no servidor'));
    }
  };

  // Initial Cash Balance for Cashflow Projection
  const [initialCashBalance, setInitialCashBalance] = useState(() => {
    try {
      const saved = localStorage.getItem('sistema_indicadores_initial_cash_balance');
      return saved !== null ? parseFloat(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [showEditCashBalance, setShowEditCashBalance] = useState(false);
  const [tempCashBalance, setTempCashBalance] = useState('');

  // Manual Bank Statement Modal State
  const [showAddManualStatement, setShowAddManualStatement] = useState(false);
  const [newManualStatement, setNewManualStatement] = useState({
    date: new Date().toISOString().substring(0, 10),
    bankName: 'Sicoob',
    description: '',
    amount: '',
    type: 'Débito'
  });

  const [partialItem, setPartialItem] = useState(null);
  const [partialAmountPaid, setPartialAmountPaid] = useState('');
  const [partialPaymentDate, setPartialPaymentDate] = useState(() => new Date().toISOString().substring(0, 10));
  const openPartialPaymentModal = (item, suggestedAmount = '') => {
    setPartialItem(item);
    setPartialAmountPaid(suggestedAmount);
    setPartialPaymentDate(new Date().toISOString().substring(0, 10));
  };
  const [showImportBetimModal, setShowImportBetimModal] = useState(false);

  // Melhoria 1 & 2: OFX Parser e Sincronização Estoque -> Financeiro
  const ofxFileInputRef = useRef(null);
  const [isProcessingOfx, setIsProcessingOfx] = useState(false);
  const [isSyncingStock, setIsSyncingStock] = useState(false);
  const [ofxSummaryModal, setOfxSummaryModal] = useState(null);


  // Custom Dashboard Layout for Financial Operator
  const DEFAULT_FINANCE_LAYOUT = [
    { id: 'payables_month', name: '📅 Contas a Pagar do Mês', size: 'small', visible: true },
    { id: 'overdue_current_month', name: '🔴 Vencidos do Mês', size: 'small', visible: true },
    { id: 'overdue_prev_month', name: '⚠️ Vencidos do Mês Anterior', size: 'small', visible: true },
    { id: 'payables_7days', name: '🗓️ Contas a Pagar (Próximos 7 Dias)', size: 'small', visible: true },
    { id: 'payables_15days', name: '🗓️ Contas a Pagar (Próximos 15 Dias)', size: 'small', visible: true },
    { id: 'receivables_today', name: '🟢 Contas a Receber Hoje', size: 'small', visible: true },
    { id: 'cash_flow_summary', name: '💵 Saldo em Caixa (Realizado)', size: 'small', visible: true },
    { id: 'overdue_alerts', name: '⚠️ Títulos em Atraso Geral', size: 'small', visible: true },
    { id: 'cash_flow_bar', name: '📊 Fluxo de Caixa (Entradas vs Saídas)', size: 'medium', visible: true },
    { id: 'cost_distribution', name: '🍰 Distribuição de Despesas por Centro de Custo', size: 'medium', visible: true },
    { id: 'ebitda', name: '📈 EBITDA Realizado (Visão Executiva)', size: 'small', visible: false },
    { id: 'apac_glosa', name: '📋 Glosas e APACs', size: 'small', visible: true }
  ];

  const [dashboardLayout, setDashboardLayout] = useState(() => {
    try {
      const saved = localStorage.getItem('sistema_indicadores_finance_dashboard_layout');
      if (!saved) return DEFAULT_FINANCE_LAYOUT;
      const parsed = JSON.parse(saved).filter(c => c.id !== 'payables_today');
      const validCardIds = new Set(DEFAULT_FINANCE_LAYOUT.map(c => c.id));
      const filteredSaved = parsed.filter(c => validCardIds.has(c.id));
      const existingIds = new Set(filteredSaved.map(c => c.id));
      const missingCards = DEFAULT_FINANCE_LAYOUT.filter(c => !existingIds.has(c.id));
      if (missingCards.length > 0) {
        return [...missingCards, ...filteredSaved];
      }
      return filteredSaved;
    } catch {
      return DEFAULT_FINANCE_LAYOUT;
    }
  });

  const [isCustomizingDashboard, setIsCustomizingDashboard] = useState(false);

  const handleSaveDashboardLayout = (newLayout) => {
    setDashboardLayout(newLayout);
    try {
      localStorage.setItem('sistema_indicadores_finance_dashboard_layout', JSON.stringify(newLayout));
    } catch (e) {
      console.error(e);
    }
  };

  const handleMoveCard = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= dashboardLayout.length) return;
    const updated = [...dashboardLayout];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    handleSaveDashboardLayout(updated);
  };

  const handleChangeCardSize = (id, newSize) => {
    const updated = dashboardLayout.map(card => card.id === id ? { ...card, size: newSize } : card);
    handleSaveDashboardLayout(updated);
  };

  const handleToggleCardVisibility = (id) => {
    const updated = dashboardLayout.map(card => card.id === id ? { ...card, visible: !card.visible } : card);
    handleSaveDashboardLayout(updated);
  };

  const handleResetDashboardLayout = () => {
    handleSaveDashboardLayout(DEFAULT_FINANCE_LAYOUT);
  };

  // Form & Editing states for manual additions / edits
  const [showAddPayable, setShowAddPayable] = useState(false);
  const [showAddReceivable, setShowAddReceivable] = useState(false);
  const [editingPayable, setEditingPayable] = useState(null);
  const [editingReceivable, setEditingReceivable] = useState(null);

  // Estados de Boletos Bancários no Financeiro
  const [previewBoletoItem, setPreviewBoletoItem] = useState(null);
  const [copiedToast, setCopiedToast] = useState('');
  const [manualBoletoLoading, setManualBoletoLoading] = useState(false);
  const [payableCnpjSearching, setPayableCnpjSearching] = useState(false);
  const [payableCnpjStatus, setPayableCnpjStatus] = useState(null);

  const [newPayable, setNewPayable] = useState({
    supplier: '',
    cnpj: '',
    description: '',
    amount: '',
    dueDate: '',
    category: 'Material Médico-Hospitalar (MatMed)',
    costCenterId: '1.1',
    invoiceNumber: '',
    paymentMethod: 'PIX',
    bankAccount: 'Sicoob',
    natureType: 'Custo Variável / Operacional',
    boletoUrl: '',
    boletoFileName: '',
    digitableLine: ''
  });

  const [newReceivable, setNewReceivable] = useState({
    client: '',
    category: 'Convênio',
    description: '',
    amount: '',
    dueDate: '',
    invoiceNumber: '',
    paymentMethod: 'PIX',
    bankAccount: 'Sicoob'
  });

  // Filter & Sort states
  const [payableFilter, setPayableFilter] = useState('Todos'); // 'Todos' | 'Pendente' | 'Pago' | 'Atrasado'
  const [payableSearchText, setPayableSearchText] = useState('');
  const [payableStartDate, setPayableStartDate] = useState('');
  const [payableEndDate, setPayableEndDate] = useState('');
  const [payableMonthFilter, setPayableMonthFilter] = useState('');
  const [receivableFilter, setReceivableFilter] = useState('Todos'); // 'Todos' | 'Pendente' | 'Pago'

  // Formato das linhas de registros em Contas a Pagar ('compacta' por padrão | 'normal')
  const [payableRowDensity, setPayableRowDensity] = useState(() => {
    try {
      return localStorage.getItem('sistema_indicadores_payable_density') || 'compacta';
    } catch {
      return 'compacta';
    }
  });

  const handleSetPayableDensity = (density) => {
    setPayableRowDensity(density);
    try {
      localStorage.setItem('sistema_indicadores_payable_density', density);
    } catch (err) {
      console.error(err);
    }
  };

  // Seletor Fácil de Mês e Ano para o Dashboard (padrão: mês corrente)
  const now = new Date();
  const [selectedDashboardYear, setSelectedDashboardYear] = useState(() => now.getFullYear());
  const [selectedDashboardMonth, setSelectedDashboardMonth] = useState(() => now.getMonth() + 1); // 1-12 | 0 = 'Ano Todo'

  const MONTH_NAMES = [
    { value: 1, label: 'Jan', full: 'Janeiro' },
    { value: 2, label: 'Fev', full: 'Fevereiro' },
    { value: 3, label: 'Mar', full: 'Março' },
    { value: 4, label: 'Abr', full: 'Abril' },
    { value: 5, label: 'Mai', full: 'Maio' },
    { value: 6, label: 'Jun', full: 'Junho' },
    { value: 7, label: 'Jul', full: 'Julho' },
    { value: 8, label: 'Ago', full: 'Agosto' },
    { value: 9, label: 'Set', full: 'Setembro' },
    { value: 10, label: 'Out', full: 'Outubro' },
    { value: 11, label: 'Nov', full: 'Novembro' },
    { value: 12, label: 'Dez', full: 'Dezembro' }
  ];

  const [payableSort, setPayableSort] = useState({ key: 'dueDate', direction: 'asc' });
  const [receivableSort, setReceivableSort] = useState({ key: 'dueDate', direction: 'asc' });
  const [debtSort, setDebtSort] = useState({ key: 'firstDueDate', direction: 'asc' });
  const [budgetSort, setBudgetSort] = useState({ key: 'code', direction: 'asc' });
  const [agreementSort, setAgreementSort] = useState({ key: 'supplier', direction: 'asc' });
  const [reconciliationSort, setReconciliationSort] = useState({ key: 'date', direction: 'asc' });
  const [projectionSort, setProjectionSort] = useState({ key: 'monthIndex', direction: 'asc' });

  // Debts & Installments States
  const [debtsList, setDebtsList] = useState([]);
  const [bankStatements, setBankStatements] = useState([]);

  const [showAddDebt, setShowAddDebt] = useState(false);
  const [editingDebt, setEditingDebt] = useState(null);
  const [newDebt, setNewDebt] = useState({
    creditor: '',
    cnpj: '',
    totalAmount: '',
    installmentCount: '12',
    installmentAmount: '',
    firstDueDate: new Date().toISOString().substring(0, 10),
    category: 'Equipamento',
    notes: ''
  });
  const [selectedDebtDetail, setSelectedDebtDetail] = useState(null);

  // Modal interativo de detalhe de Card do Dashboard
  const [selectedDashboardDetail, setSelectedDashboardDetail] = useState(null);
  const [detailFilter, setDetailFilter] = useState('');
  const [selectedCostDistributionKey, setSelectedCostDistributionKey] = useState('ALL');
  const [reclassifyingPayableId, setReclassifyingPayableId] = useState(null);

  // Sorting Helper Function
  const sortList = (list, sortConfig) => {
    if (!sortConfig || !sortConfig.key) return list;
    return [...list].sort((a, b) => {
      let valA = a[sortConfig.key] ?? '';
      let valB = b[sortConfig.key] ?? '';

      if (['amount', 'totalAmount', 'installmentAmount', 'installmentCount', 'planned', 'realized', 'due', 'devio', 'pctExecution', 'paidInstallments', 'devido', 'pago', 'saldo', 'fluxo', 'monthIndex'].includes(sortConfig.key)) {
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

  const renderSortableHeader = (label, key, currentSort, setSort, options = {}) => {
    const isActive = currentSort.key === key;
    const { compact = false, tooltip = '', style = {}, align = 'left' } = options;
    const headerTitle = tooltip ? `Clique para ordenar por ${tooltip}` : `Clique para ordenar por ${label}`;
    return (
      <th 
        style={{
          ...styles.th,
          ...(compact ? {
            padding: '0.42rem 0.3rem',
            fontSize: '0.68rem',
            letterSpacing: '0.02em',
          } : {}),
          textAlign: align,
          cursor: 'pointer',
          userSelect: 'none',
          ...style
        }} 
        onClick={() => {
          setSort({
            key,
            direction: isActive && currentSort.direction === 'asc' ? 'desc' : 'asc'
          });
        }}
        title={headerTitle}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: compact ? '2px' : '4px' }}>
          <span>{label}</span>
          {isActive ? (
            currentSort.direction === 'asc'
              ? <ArrowUp size={compact ? 11 : 13} color="#10b981" />
              : <ArrowDown size={compact ? 11 : 13} color="#10b981" />
          ) : (
            <ArrowUpDown size={compact ? 10 : 12} color="#94a3b8" />
          )}
        </div>
      </th>
    );
  };

  // Load database tables
  const loadData = async () => {
    setLoading(true);
    try {
      const pay = await dbService.getAccountsPayable();
      const rec = await dbService.getAccountsReceivable();
      const debts = dbService.getDebts ? await dbService.getDebts() : [];
      const stmts = dbService.getBankStatements ? await dbService.getBankStatements() : [];
      const cCenters = dbService.getCostCenters ? await dbService.getCostCenters() : [];
      const bPlans = dbService.getBudgetPlans ? await dbService.getBudgetPlans() : [];
      const agrs = dbService.getAgreements ? await dbService.getAgreements() : [];
      const sups = dbService.getSuppliers ? await dbService.getSuppliers() : [];
      const tSettings = dbService.getTenantSettings ? await dbService.getTenantSettings().catch(() => ({})) : {};

      setPayableList(pay);
      setReceivableList(rec);
      setDebtsList(debts);
      setBankStatements(stmts);
      setCostCenters(cCenters);
      setBudgetPlans(bPlans);
      setAgreementsList(agrs);
      setSuppliersList(sups);
      if (tSettings) setTenantSettings(tSettings);
    } catch (err) {
      console.error('Erro ao buscar dados financeiros:', err);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadData();
  }, []);

  // Handlers for Debts & Installments
  const handleSaveDebt = async (e) => {
    e.preventDefault();
    if (!newDebt.creditor || !newDebt.totalAmount) {
      alert('Preencha o credor e o valor total da dívida.');
      return;
    }
    try {
      await dbService.saveDebt(newDebt);
      setShowAddDebt(false);
      setEditingDebt(null);
      setNewDebt({
        creditor: '',
        cnpj: '',
        totalAmount: '',
        installmentCount: '12',
        installmentAmount: '',
        firstDueDate: new Date().toISOString().substring(0, 10),
        category: 'Equipamento',
        notes: ''
      });
      loadData();
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar parcelamento.');
    }
  };

  const handleEditDebtClick = (debt) => {
    setNewDebt({
      id: debt.id,
      creditor: debt.creditor || '',
      cnpj: debt.cnpj || '',
      totalAmount: debt.totalAmount ? String(debt.totalAmount) : '',
      installmentCount: debt.installmentCount ? String(debt.installmentCount) : '12',
      installmentAmount: debt.installmentAmount ? String(debt.installmentAmount) : '',
      firstDueDate: debt.firstDueDate || new Date().toISOString().substring(0, 10),
      category: debt.category || 'Equipamento',
      notes: debt.notes || ''
    });
    setShowAddDebt(true);
  };

  const handleDeleteDebt = async (id) => {
    if (confirm('Deseja realmente excluir esta dívida e todas as suas parcelas pendentes em Contas a Pagar?')) {
      try {
        await dbService.deleteDebt(id);
        if (selectedDebtDetail?.id === id) setSelectedDebtDetail(null);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleEditBudgetClick = (bPlan, ccId) => {
    if (bPlan) {
      setNewBudget({
        id: bPlan.id,
        costCenterId: bPlan.costCenterId || ccId,
        plannedAmount: bPlan.plannedAmount ? String(bPlan.plannedAmount) : '',
        year: bPlan.year || 2026,
        month: bPlan.month || 7,
        notes: bPlan.notes || ''
      });
    } else {
      setNewBudget({
        costCenterId: ccId || '1.1',
        plannedAmount: '',
        year: 2026,
        month: 7,
        notes: ''
      });
    }
    setShowAddBudget(true);
  };

  const handleDeleteBudgetPlan = async (id) => {
    if (confirm('Deseja realmente excluir esta meta orçamentária?')) {
      try {
        if (dbService.deleteBudgetPlan) await dbService.deleteBudgetPlan(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const addMonthsClamped = (baseDateStr, monthsToAdd) => {
    const m = String(baseDateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    const startYear = parseInt(m[1], 10);
    const startMonth = parseInt(m[2], 10);
    const startDay = parseInt(m[3], 10);
    const totalMonths = (startYear * 12) + (startMonth - 1) + monthsToAdd;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = (totalMonths % 12) + 1;
    const maxDay = new Date(targetYear, targetMonth, 0).getDate();
    const targetDay = Math.min(startDay, maxDay);
    return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
  };

  const buildAgreementInstallments = (agreement) => {
    const cc = costCenters.find(c => c.id === agreement.costCenterId);
    const unitName = agreement.unit || (selectedUnit === 'Todas' ? 'Betim' : selectedUnit);
    const unitId = String(agreement.unitId || unitName).toLowerCase().includes('taguatinga') ? 'taguatinga' : 'betim';
    const categoryName = cc?.name || agreement.category || 'Acordos';
    const nowIso = new Date().toISOString();

    if (agreement.scheduleType === 'custom' && Array.isArray(agreement.customSchedule) && agreement.customSchedule.length > 0) {
      const count = agreement.customSchedule.length;
      return agreement.customSchedule.map((item, i) => {
        const isPaidItem = item.status === 'Pago';
        const amt = Number((parseFloat(item.amount) || 0).toFixed(2));
        const dueDate = item.dueDate || '';
        const padNum = String(i + 1).padStart(2, '0');
        const label = String(item.label || `Parcela ${padNum}`).trim();
        const beneficiary = String(item.beneficiary || agreement.supplier || '').trim();
        const beneficiaryDoc = String(item.beneficiaryDoc || agreement.cnpj || '').trim();
        return {
          id: `pay-agr-${agreement.id}-p${padNum}`,
          agreementId: agreement.id,
          unit: unitName,
          unitId,
          supplier: beneficiary,
          supplierId: beneficiary === agreement.supplier ? (agreement.supplierId || '') : '',
          cnpj: beneficiaryDoc,
          amount: amt,
          amountPaid: isPaidItem ? amt : 0,
          status: isPaidItem ? 'Pago' : 'Pendente',
          paymentDate: isPaidItem ? (item.paymentDate || dueDate) : '',
          installment: i + 1,
          installmentNumber: i + 1,
          installmentCount: count,
          installmentInfo: label,
          installmentLabel: label,
          dueDate,
          competence: dueDate ? dueDate.substring(0, 7) : '',
          costCenterId: agreement.costCenterId || '',
          costCenter: cc?.name || '',
          category: categoryName,
          natureType: 'Custo Variável / Operacional',
          invoiceNumber: label,
          description: item.description || `Acordo ${agreement.supplier} — ${label}`,
          bankAccount: item.bankAccount || 'Itaú Unibanco (PJ)',
          paymentMethod: item.paymentMethod || 'PIX',
          notes: item.paymentDetails || '',
          source: 'ACORDO_FINANCEIRO',
          createdAt: nowIso
        };
      });
    }

    const count = Math.max(1, parseInt(agreement.installmentCount, 10) || 1);
    const fallbackDueDay = Math.min(28, Math.max(1, parseInt(agreement.dueDay, 10) || 25));
    const today = new Date();
    const fallbackFirstDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(fallbackDueDay).padStart(2, '0')}`;
    const startDate = agreement.firstDueDate || fallbackFirstDate;
    const instAmount = Number((parseFloat(agreement.installmentAmount) || ((parseFloat(agreement.totalAmount) || 0) / count)).toFixed(2));

    const list = [];
    for (let i = 0; i < count; i++) {
      const dueDate = addMonthsClamped(startDate, i);
      const padNum = String(i + 1).padStart(2, '0');
      const padCount = String(count).padStart(2, '0');
      list.push({
        id: `pay-agr-${agreement.id}-p${padNum}`,
        agreementId: agreement.id,
        unit: unitName,
        unitId,
        supplier: agreement.supplier,
        supplierId: agreement.supplierId || '',
        cnpj: agreement.cnpj || '',
        amount: instAmount,
        amountPaid: 0,
        status: 'Pendente',
        paymentDate: '',
        installment: i + 1,
        installmentNumber: i + 1,
        installmentCount: count,
        dueDate,
        competence: dueDate ? dueDate.substring(0, 7) : '',
        costCenterId: agreement.costCenterId || '',
        costCenter: cc?.name || '',
        category: categoryName,
        natureType: 'Custo Variável / Operacional',
        invoiceNumber: `ACORDO-${padNum}/${padCount}`,
        description: `Acordo ${agreement.supplier} (Parc. ${padNum}/${padCount})`,
        bankAccount: 'Itaú Unibanco (PJ)',
        paymentMethod: 'Boleto Bancário',
        source: 'ACORDO_FINANCEIRO',
        createdAt: nowIso
      });
    }
    return list;
  };

  const syncAgreementProgress = async (agreementId, overridePayable = null, deletedPayableId = null) => {
    if (!agreementId || !dbService.saveAgreement) return;
    const agr = agreementsList.find(a => a.id === agreementId);
    if (!agr) return;

    const linked = payableList
      .filter(p => p.agreementId === agreementId && p.id !== deletedPayableId)
      .map(p => (overridePayable && p.id === overridePayable.id ? overridePayable : p));

    if (overridePayable && overridePayable.agreementId === agreementId && !linked.some(p => p.id === overridePayable.id)) {
      linked.push(overridePayable);
    }

    const paidCount = linked.filter(p => isItemPaid(p)).length;
    const totalCount = Math.max(Number(agr.installmentCount) || 0, linked.length);
    const nextStatus = totalCount > 0 && paidCount >= totalCount ? 'Quitado' : 'Ativo';

    if (Number(agr.paidInstallments || 0) !== paidCount || agr.status !== nextStatus) {
      await dbService.saveAgreement({
        ...agr,
        paidInstallments: paidCount,
        status: nextStatus,
        updatedAt: new Date().toISOString()
      });
    }
  };

  const handleOpenNewAgreement = () => {
    setAgreementCnpjStatus(null);
    setCustomQuickFill({
      entryAmount: '',
      entryDate: '',
      installmentCount: '4',
      installmentAmount: '',
      firstInstallmentDate: ''
    });
    setNewAgreement({
      supplier: '',
      supplierId: '',
      cnpj: '',
      costCenterId: costCenters[0]?.id || '1.1',
      totalAmount: '',
      installmentCount: '6',
      installmentAmount: '',
      dueDay: '25',
      firstDueDate: '',
      unit: selectedUnit === 'Todas' ? 'Betim' : selectedUnit,
      notes: '',
      generatePayables: true,
      scheduleType: 'standard',
      customSchedule: []
    });
    setShowAddAgreement(true);
  };

  const handleEditAgreementClick = (agr) => {
    setAgreementCnpjStatus(null);
    setNewAgreement({
      id: agr.id,
      supplier: agr.supplier || '',
      supplierId: agr.supplierId || '',
      cnpj: agr.cnpj || '',
      costCenterId: agr.costCenterId || costCenters[0]?.id || '1.1',
      totalAmount: agr.totalAmount ? String(agr.totalAmount) : '',
      installmentCount: agr.installmentCount ? String(agr.installmentCount) : '6',
      installmentAmount: agr.installmentAmount ? String(agr.installmentAmount) : '',
      dueDay: agr.dueDay ? String(agr.dueDay) : '25',
      firstDueDate: agr.firstDueDate || '',
      unit: agr.unit || (selectedUnit === 'Todas' ? 'Betim' : selectedUnit),
      notes: agr.notes || '',
      generatePayables: false,
      scheduleType: agr.scheduleType || 'standard',
      customSchedule: Array.isArray(agr.customSchedule) ? agr.customSchedule : []
    });
    setShowAddAgreement(true);
  };

  const handleAddCustomScheduleRow = () => {
    setNewAgreement(prev => {
      const nextIdx = (prev.customSchedule || []).length + 1;
      return {
        ...prev,
        customSchedule: [
          ...(prev.customSchedule || []),
          {
            id: `cs-${Date.now()}-${nextIdx}`,
            label: `Parcela ${String(nextIdx).padStart(2, '0')}`,
            beneficiary: prev.supplier || '',
            beneficiaryDoc: prev.cnpj || '',
            dueDate: '',
            amount: '',
            status: 'Pendente',
            paymentDate: '',
            paymentMethod: 'PIX',
            paymentDetails: ''
          }
        ]
      };
    });
  };

  const handleUpdateCustomScheduleRow = (rowId, field, value) => {
    setNewAgreement(prev => ({
      ...prev,
      customSchedule: (prev.customSchedule || []).map(row => (
        row.id === rowId ? { ...row, [field]: value } : row
      ))
    }));
  };

  const handleRemoveCustomScheduleRow = (rowId) => {
    setNewAgreement(prev => ({
      ...prev,
      customSchedule: (prev.customSchedule || []).filter(row => row.id !== rowId)
    }));
  };

  const handleQuickFillCustomSchedule = () => {
    const rows = [];
    const todayStrLocal = new Date().toISOString().substring(0, 10);
    const entryAmt = parseFloat(customQuickFill.entryAmount) || 0;
    const entryDate = customQuickFill.entryDate || '';
    if (entryAmt > 0 && entryDate) {
      rows.push({
        id: `cs-entry-${Date.now()}`,
        label: 'Entrada',
        beneficiary: newAgreement.supplier || '',
        beneficiaryDoc: newAgreement.cnpj || '',
        dueDate: entryDate,
        amount: String(Number(entryAmt.toFixed(2))),
        status: entryDate < todayStrLocal ? 'Pago' : 'Pendente',
        paymentDate: entryDate < todayStrLocal ? entryDate : '',
        paymentMethod: 'PIX',
        paymentDetails: ''
      });
    }
    const instCount = Math.max(0, parseInt(customQuickFill.installmentCount, 10) || 0);
    const instAmt = parseFloat(customQuickFill.installmentAmount) || 0;
    const firstDate = customQuickFill.firstInstallmentDate || (entryDate ? addMonthsClamped(entryDate, 1) : '');
    if (instCount > 0 && instAmt > 0 && firstDate) {
      const padTotal = String(instCount).padStart(2, '0');
      for (let i = 0; i < instCount; i++) {
        const d = addMonthsClamped(firstDate, i);
        rows.push({
          id: `cs-p-${Date.now()}-${i}`,
          label: `Parcela ${String(i + 1).padStart(2, '0')}/${padTotal}`,
          beneficiary: newAgreement.supplier || '',
          beneficiaryDoc: newAgreement.cnpj || '',
          dueDate: d,
          amount: String(Number(instAmt.toFixed(2))),
          status: d < todayStrLocal ? 'Pago' : 'Pendente',
          paymentDate: d < todayStrLocal ? d : '',
          paymentMethod: 'PIX',
          paymentDetails: ''
        });
      }
    }
    if (rows.length === 0) {
      alert('Preencha ao menos Entrada + Data ou Parcelas + Valor + 1ª Parcela.');
      return;
    }
    setNewAgreement(prev => ({ ...prev, customSchedule: rows }));
  };

  const handleGenerateAgreementInstallments = async (agr) => {
    if (!agr || !dbService.saveAgreementInstallmentsBatch) return;
    setGeneratingAgreementId(agr.id);
    try {
      const existingIds = new Set(payableList.filter(p => p.agreementId === agr.id).map(p => p.id));
      const allInstallments = buildAgreementInstallments(agr);
      const missing = allInstallments.filter(item => !existingIds.has(item.id));
      if (missing.length === 0) {
        setCopiedToast('Todas as parcelas já estão no Contas a Pagar.');
        setTimeout(() => setCopiedToast(''), 3000);
        return;
      }
      await dbService.saveAgreementInstallmentsBatch(missing);
      setCopiedToast(`${missing.length} parcela(s) gerada(s) no Contas a Pagar!`);
      setTimeout(() => setCopiedToast(''), 3500);
      await loadData();
    } catch (err) {
      console.error(err);
      alert('Erro ao gerar parcelas: ' + (err.message || 'Falha no servidor'));
    } finally {
      setGeneratingAgreementId(null);
    }
  };

  const handleDeleteAgreement = async (agrOrId) => {
    const agrId = typeof agrOrId === 'string' ? agrOrId : agrOrId?.id;
    if (!agrId) return;
    if (confirm('Excluir este acordo? As parcelas pendentes vinculadas também serão removidas (as pagas serão preservadas).')) {
      try {
        let deletedCount = 0;
        let keptPaidCount = 0;
        if (dbService.deleteAgreementPendingPayables) {
          const res = await dbService.deleteAgreementPendingPayables(agrId);
          deletedCount = res?.deletedCount || 0;
          keptPaidCount = res?.keptPaidCount || 0;
        }
        if (dbService.deleteAgreement) await dbService.deleteAgreement(agrId);
        if (selectedAgreementDetailId === agrId) setSelectedAgreementDetailId(null);
        setCopiedToast(
          keptPaidCount > 0
            ? `Acordo excluído (${deletedCount} pendentes removidas, ${keptPaidCount} pagas mantidas).`
            : `Acordo excluído (${deletedCount} parcelas pendentes removidas).`
        );
        setTimeout(() => setCopiedToast(''), 4000);
        loadData();
      } catch (err) {
        console.error(err);
        alert('Erro ao excluir acordo: ' + (err.message || 'Falha no servidor'));
      }
    }
  };

  const handleSaveInitialCashBalance = (e) => {
    e.preventDefault();
    const val = parseFloat(tempCashBalance);
    if (isNaN(val)) return alert('Informe um valor válido para o saldo inicial de caixa.');
    setInitialCashBalance(val);
    try {
      localStorage.setItem('sistema_indicadores_initial_cash_balance', String(val));
    } catch (err) {
      console.error(err);
    }
    setShowEditCashBalance(false);
  };

  const handleSaveManualStatement = async (e) => {
    e.preventDefault();
    if (!newManualStatement.description || !newManualStatement.amount) {
      alert('Preencha a descrição e o valor da movimentação bancária.');
      return;
    }
    try {
      const numVal = parseFloat(newManualStatement.amount) || 0;
      const finalAmt = newManualStatement.type === 'Débito' ? -Math.abs(numVal) : Math.abs(numVal);
      const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
      await dbService.saveBankStatement({
        date: newManualStatement.date,
        bankName: newManualStatement.bankName || 'Sicoob',
        description: newManualStatement.description,
        amount: finalAmt,
        type: newManualStatement.type,
        status: 'Pendente',
        unitId: targetUnitId,
        unit: targetUnit,
        note: 'Lançamento manual de extrato',
        importedAt: new Date().toISOString()
      });
      setShowAddManualStatement(false);
      setNewManualStatement({
        date: new Date().toISOString().substring(0, 10),
        bankName: 'Sicoob',
        description: '',
        amount: '',
        type: 'Débito'
      });
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteStatement = async (id) => {
    if (confirm('Deseja remover este item do extrato bancário?')) {
      try {
        if (dbService.deleteBankStatement) await dbService.deleteBankStatement(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleUnreconcileStatement = async (stmt) => {
    if (confirm('Deseja desfazer a conciliação deste lançamento bancário?')) {
      try {
        await dbService.saveBankStatement({
          ...stmt,
          status: 'Pendente',
          note: 'Conciliação desfeita pelo operador'
        });
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Melhoria 2: Sincronização Automática Estoque -> Financeiro
  const handleSyncStockInvoices = async () => {
    setIsSyncingStock(true);
    try {
      const res = await dbService.syncStockInvoicesToPayables();
      await loadData();
      const count = res?.createdCount || 0;
      setCopiedToast(count > 0 
        ? `${count} nota(s) fiscal(is) do estoque integradas ao Contas a Pagar!` 
        : 'Todas as notas fiscais do estoque já estão sincronizadas!');
      setTimeout(() => setCopiedToast(''), 4000);
    } catch (err) {
      console.error('Erro ao sincronizar notas do estoque:', err);
      alert('Erro ao sincronizar notas fiscais do estoque.');
    } finally {
      setIsSyncingStock(false);
    }
  };

  // Melhoria 1: Leitura Real de Extrato OFX/CSV e Auto-Matching
  const handleOfxFileSelected = async (e) => {
    const file = e.target?.files?.[0];
    if (!file) return;

    setIsProcessingOfx(true);
    try {
      const fileText = await file.text();
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      const parsed = isCsv 
        ? { transactions: parseCsvStatement(fileText), bankName: 'Extrato Bancário' } 
        : parseOfxContent(fileText);

      if (!parsed.transactions || parsed.transactions.length === 0) {
        alert('Nenhuma transação financeira foi identificada no arquivo.');
        return;
      }

      let matchedCount = 0;
      const processedList = [];

      for (const trn of parsed.transactions) {
        const matchRes = matchStatementWithTitles(trn, payableList, receivableList);
        const enrichedTrn = {
          ...trn,
          matchedTitleId: matchRes.matchedTitle?.id || null,
          matchedTitleDesc: matchRes.matchedTitle?.description || matchRes.matchedTitle?.supplier || matchRes.matchedTitle?.client || '',
          matchedTitleAmount: matchRes.matchedTitle?.amount || 0,
          matchedTitleDueDate: matchRes.matchedTitle?.dueDate || '',
          matchConfidence: matchRes.confidence,
          matchReason: matchRes.reason,
          note: matchRes.hasMatch ? `Match sugerido: ${matchRes.reason}` : trn.note
        };

        if (matchRes.hasMatch) matchedCount++;

        if (dbService.saveBankStatement) {
          await dbService.saveBankStatement(enrichedTrn);
        }
        processedList.push(enrichedTrn);
      }

      await loadData();

      setOfxSummaryModal({
        fileName: file.name,
        bankName: parsed.bankName || 'Banco Integrado',
        totalTransactions: processedList.length,
        matchedCount,
        transactions: processedList
      });
    } catch (err) {
      console.error('Erro ao processar extrato bancário:', err);
      alert('Erro ao ler arquivo de extrato: ' + err.message);
    } finally {
      setIsProcessingOfx(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleAutoReconcileAllMatches = async () => {
    if (!ofxSummaryModal?.transactions) return;
    const toReconcile = ofxSummaryModal.transactions.filter(t => t.matchedTitleId && t.status !== 'Conciliado');
    
    let doneCount = 0;
    for (const stmt of toReconcile) {
      try {
        if (stmt.type === 'Débito' && dbService.saveAccountsPayable) {
          await dbService.saveAccountsPayable({
            id: stmt.matchedTitleId,
            status: 'Pago',
            paymentDate: stmt.date
          });
        } else if (stmt.type === 'Crédito' && dbService.saveAccountsReceivable) {
          await dbService.saveAccountsReceivable({
            id: stmt.matchedTitleId,
            status: 'Pago',
            receivedDate: stmt.date
          });
        }

        if (dbService.saveBankStatement) {
          await dbService.saveBankStatement({
            ...stmt,
            status: 'Conciliado',
            note: `Conciliado com ${stmt.matchedTitleDesc}`
          });
        }
        doneCount++;
      } catch (e) {
        console.error(e);
      }
    }

    await loadData();
    setOfxSummaryModal(null);
    setCopiedToast(`${doneCount} título(s) baixados e conciliados automaticamente!`);
    setTimeout(() => setCopiedToast(''), 4000);
  };

  const handleReconcileWithMatch = async (stmt) => {
    try {
      if (stmt.matchedTitleId) {
        if (stmt.type === 'Débito' && dbService.saveAccountsPayable) {
          await dbService.saveAccountsPayable({
            id: stmt.matchedTitleId,
            status: 'Pago',
            paymentDate: stmt.date
          });
        } else if (stmt.type === 'Crédito' && dbService.saveAccountsReceivable) {
          await dbService.saveAccountsReceivable({
            id: stmt.matchedTitleId,
            status: 'Pago',
            receivedDate: stmt.date
          });
        }
      }

      if (dbService.saveBankStatement) {
        await dbService.saveBankStatement({
          ...stmt,
          status: 'Conciliado',
          note: stmt.matchedTitleDesc ? `Conciliado com ${stmt.matchedTitleDesc}` : 'Conciliado pelo operador'
        });
      }

      await loadData();
      setCopiedToast('Lançamento conciliado e título baixado no financeiro!');
      setTimeout(() => setCopiedToast(''), 3000);
    } catch (err) {
      console.error('Erro ao conciliar:', err);
      alert('Erro ao realizar conciliação.');
    }
  };

  const handleSaveBudgetPlan = async (e) => {
    e.preventDefault();
    if (!newBudget.plannedAmount) {
      alert('Informe o valor planejado da meta.');
      return;
    }
    try {
      if (dbService.saveBudgetPlan) {
        await dbService.saveBudgetPlan({
          ...newBudget,
          unit: selectedUnit === 'Todas' ? 'Betim' : selectedUnit,
          plannedAmount: parseFloat(newBudget.plannedAmount) || 0
        });
      }
      setShowAddBudget(false);
      setNewBudget({ costCenterId: '1.1', plannedAmount: '', year: 2026, month: 7, notes: '' });
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAgreementCnpjLookup = async (rawCnpj, forceExternal = false) => {
    const digits = String(rawCnpj || '').replace(/\D/g, '');
    if (!digits) {
      setAgreementCnpjStatus({ type: 'error', text: 'Digite o CNPJ para buscar.' });
      return;
    }

    const localMatch = findSupplierByCnpj(digits);
    if (localMatch) {
      setNewAgreement(prev => ({
        ...prev,
        cnpj: formatCnpjMask(localMatch.cnpj || digits),
        supplier: localMatch.name || localMatch.fantasia || '',
        supplierId: localMatch.id || ''
      }));
      setAgreementCnpjStatus({
        type: 'success',
        text: `Fornecedor cadastrado: ${localMatch.name}${localMatch.city ? ' (' + localMatch.city + ')' : ''}`
      });
      return;
    }

    if (digits.length < 14) {
      if (forceExternal) {
        setAgreementCnpjStatus({ type: 'error', text: 'Informe os 14 dígitos do CNPJ.' });
      }
      return;
    }

    setAgreementCnpjSearching(true);
    setAgreementCnpjStatus(null);
    try {
      const resp = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
      if (!resp.ok) {
        setAgreementCnpjStatus({ type: 'error', text: 'CNPJ não encontrado.' });
        return;
      }
      const data = await resp.json();
      const supName = (data?.razao_social || data?.nome_fantasia || '').trim();
      if (supName) {
        setNewAgreement(prev => ({
          ...prev,
          cnpj: formatCnpjMask(digits),
          supplier: supName,
          supplierId: ''
        }));
        const loc = [data?.municipio, data?.uf].filter(Boolean).join('/');
        setAgreementCnpjStatus({
          type: 'success',
          text: `Receita Federal: ${supName}${loc ? ' (' + loc + ')' : ''}`
        });
      } else {
        setAgreementCnpjStatus({ type: 'error', text: 'CNPJ não encontrado.' });
      }
    } catch {
      setAgreementCnpjStatus({ type: 'info', text: 'Não encontrado na base local.' });
    } finally {
      setAgreementCnpjSearching(false);
    }
  };

  const handleSaveAgreement = async (e) => {
    e.preventDefault();
    const isCustom = newAgreement.scheduleType === 'custom';
    const isCreating = !newAgreement.id;
    const targetUnit = newAgreement.unit || (selectedUnit === 'Todas' ? 'Betim' : selectedUnit);
    const targetUnitId = String(targetUnit).toLowerCase().includes('taguatinga') ? 'taguatinga' : 'betim';
    const cc = costCenters.find(c => c.id === newAgreement.costCenterId);

    if (!newAgreement.supplier) {
      alert('Informe o fornecedor.');
      return;
    }

    let tot = 0;
    let instVal = 0;
    let count = 1;
    let firstDueDate = newAgreement.firstDueDate || '';
    let lastDueDate = '';
    let dueDay = firstDueDate ? firstDueDate.slice(8, 10) : (newAgreement.dueDay || '25');
    let paidCount = 0;
    let validCustomRows = [];

    if (isCustom) {
      validCustomRows = (newAgreement.customSchedule || [])
        .map((r, i) => ({
          ...r,
          id: r.id || `cs-${Date.now()}-${i}`,
          label: String(r.label || `Parcela ${String(i + 1).padStart(2, '0')}`).trim(),
          beneficiary: String(r.beneficiary || newAgreement.supplier).trim(),
          beneficiaryDoc: String(r.beneficiaryDoc || newAgreement.cnpj || '').trim(),
          amount: Number((parseFloat(r.amount) || 0).toFixed(2)),
          status: r.status === 'Pago' ? 'Pago' : 'Pendente',
          paymentDate: r.status === 'Pago' ? (r.paymentDate || r.dueDate || '') : '',
          paymentMethod: r.paymentMethod || 'PIX',
          paymentDetails: String(r.paymentDetails || '').trim()
        }))
        .filter(r => r.dueDate && r.amount > 0);

      if (validCustomRows.length === 0) {
        alert('Adicione ao menos um lançamento com vencimento e valor maior que zero.');
        return;
      }

      tot = Number(validCustomRows.reduce((s, r) => s + r.amount, 0).toFixed(2));
      count = validCustomRows.length;
      instVal = Number((tot / count).toFixed(2));
      paidCount = validCustomRows.filter(r => r.status === 'Pago').length;
      const sortedDates = validCustomRows.map(r => r.dueDate).filter(Boolean).sort();
      firstDueDate = sortedDates[0] || '';
      lastDueDate = sortedDates[sortedDates.length - 1] || '';
      dueDay = firstDueDate ? firstDueDate.slice(8, 10) : '05';
    } else {
      const rawTot = parseFloat(newAgreement.totalAmount) || 0;
      const rawInst = parseFloat(newAgreement.installmentAmount) || 0;
      count = Math.max(1, parseInt(newAgreement.installmentCount, 10) || 1);

      if (!rawTot && !rawInst) {
        alert('Informe o fornecedor e o valor total ou da parcela.');
        return;
      }

      tot = rawTot > 0 ? Number(rawTot.toFixed(2)) : Number((rawInst * count).toFixed(2));
      instVal = rawInst > 0 ? Number(rawInst.toFixed(2)) : Number((tot / count).toFixed(2));
      lastDueDate = firstDueDate ? addMonthsClamped(firstDueDate, count - 1) : '';
      dueDay = firstDueDate ? firstDueDate.slice(8, 10) : (newAgreement.dueDay || '25');
    }

    try {
      const { generatePayables, ...agreementFields } = newAgreement;
      const existingAgr = !isCreating ? agreementsList.find(a => a.id === newAgreement.id) : null;
      const savedPayload = {
        ...agreementFields,
        scheduleType: isCustom ? 'custom' : 'standard',
        customSchedule: isCustom ? validCustomRows : [],
        unit: targetUnit,
        unitId: targetUnitId,
        costCenterId: newAgreement.costCenterId || '',
        costCenter: cc?.name || '',
        category: cc?.name || 'Acordos',
        totalAmount: tot,
        installmentCount: count,
        installmentAmount: instVal,
        dueDay,
        firstDueDate,
        lastDueDate,
        paidInstallments: isCreating ? paidCount : (existingAgr?.paidInstallments || 0),
        status: isCreating ? (paidCount >= count ? 'Quitado' : 'Ativo') : (existingAgr?.status || 'Ativo'),
        updatedAt: new Date().toISOString()
      };

      const savedAgr = dbService.saveAgreement ? await dbService.saveAgreement(savedPayload) : savedPayload;

      if (isCreating && generatePayables !== false && savedAgr?.id && dbService.saveAgreementInstallmentsBatch) {
        const installments = buildAgreementInstallments({ ...savedPayload, id: savedAgr.id });
        await dbService.saveAgreementInstallmentsBatch(installments);
        setCopiedToast(`Acordo salvo e ${installments.length} lançamento(s) gerado(s) no Contas a Pagar!`);
      } else if (!isCreating && savedAgr?.id && dbService.saveAgreementInstallmentsBatch) {
        const linkedPayables = payableList.filter(p => p.agreementId === savedAgr.id);
        const nowSyncIso = new Date().toISOString();
        const toSync = linkedPayables
          .filter(p =>
            p.unit !== targetUnit ||
            p.unitId !== targetUnitId ||
            (p.costCenterId || '') !== (savedPayload.costCenterId || '') ||
            (p.costCenter || '') !== (savedPayload.costCenter || '') ||
            (p.category || '') !== (savedPayload.category || '')
          )
          .map(p => ({
            ...p,
            unit: targetUnit,
            unitId: targetUnitId,
            costCenterId: savedPayload.costCenterId,
            costCenter: savedPayload.costCenter,
            category: savedPayload.category,
            updatedAt: nowSyncIso
          }));
        if (toSync.length > 0) {
          await dbService.saveAgreementInstallmentsBatch(toSync);
          setCopiedToast(`Acordo atualizado e ${toSync.length} lançamento(s) sincronizado(s) no Contas a Pagar!`);
        } else {
          setCopiedToast('Acordo atualizado!');
        }
      } else {
        setCopiedToast(isCreating ? 'Acordo cadastrado!' : 'Acordo atualizado!');
      }
      setTimeout(() => setCopiedToast(''), 4000);

      setShowAddAgreement(false);
      setAgreementCnpjStatus(null);
      setNewAgreement({
        supplier: '',
        supplierId: '',
        cnpj: '',
        costCenterId: costCenters[0]?.id || '1.1',
        totalAmount: '',
        installmentCount: '6',
        installmentAmount: '',
        dueDay: '25',
        firstDueDate: '',
        unit: selectedUnit === 'Todas' ? 'Betim' : selectedUnit,
        notes: '',
        generatePayables: true,
        scheduleType: 'standard',
        customSchedule: []
      });
      await loadData();
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar acordo: ' + (err.message || 'Falha no servidor'));
    }
  };

  const handleConfirmPartialPayment = async (e) => {
    e.preventDefault();
    if (!partialItem) return;
    const paidVal = parseFloat(partialAmountPaid) || 0;
    if (paidVal <= 0) {
      alert('Informe um valor pago maior que zero.');
      return;
    }
    const totalAmount = parseFloat(partialItem.amount) || 0;
    const prevPaid = parseFloat(partialItem.amountPaid) || 0;
    const newTotalPaid = Number((prevPaid + paidVal).toFixed(2));
    
    let newStatus = 'PAGO_PARCIAL';
    if (newTotalPaid >= totalAmount - 0.009) {
      newStatus = 'Pago';
    }

    try {
      const updatedPayable = {
        ...partialItem,
        amountPaid: newTotalPaid,
        status: newStatus,
        paymentDate: partialPaymentDate
      };
      await dbService.saveAccountsPayable(updatedPayable);
      if (partialItem.agreementId) {
        await syncAgreementProgress(partialItem.agreementId, updatedPayable);
      }
      if (newStatus === 'Pago' && partialItem.purchaseId && dbService.updatePurchase) {
        await dbService.updatePurchase(partialItem.purchaseId, {
          paymentStatus: 'Quitado'
        });
      }
      setPartialItem(null);
      setPartialAmountPaid('');
      setPartialPaymentDate(new Date().toISOString().substring(0, 10));
      setCopiedToast('Baixa parcial registrada com sucesso!');
      setTimeout(() => setCopiedToast(''), 3000);
      loadData();
    } catch (err) {
      console.error(err);
      alert('Erro ao registrar baixa parcial: ' + (err.message || 'Falha no servidor'));
    }
  };

  const handleImportBetimData = async () => {
    try {
      const currentPayables = await dbService.getAccountsPayable();
      let insertedCount = 0;
      let duplicateCount = 0;

      for (const record of import2026Data) {
        const supplier = String(record.fornecedor || '').trim();
        const description = String(record.despesa || '').trim();
        let amount = Number(record.valor);
        if (isNaN(amount)) amount = 0;
        
        let dueDate = record.vencimento;
        if (dueDate && dueDate.includes('/')) {
          const parts = dueDate.split('/');
          if (parts.length === 3) {
            dueDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
          }
        }

        let status = 'Pendente';
        const st = String(record.status || '').toUpperCase().trim();
        if (st === 'PAGO') status = 'Pago';
        else if (st === 'ATRASADO') status = 'Atrasado';
        else if (st === 'A VENCER' || st === 'PARCELAMENTO' || st === 'A VENCER ') status = 'Pendente';

        let costCenter = '2.1.0'; 
        const grp = String(record.grupo || '').toUpperCase();
        if (grp.includes('MAT') || grp.includes('MED')) costCenter = '1.1.0'; 
        else if (grp.includes('FUNCIONAMENTO') || grp.includes('ENERGIA')) costCenter = '2.1.0';
        else if (grp.includes('PESSOAL') || grp.includes('FGTS')) costCenter = '3.1.0'; 
        else if (grp.includes('IMPOSTOS')) costCenter = '3.2.0';

        const isDuplicate = currentPayables.some(p => {
          const pAmount = Number(p.amount) || 0;
          return p.supplier === supplier && Math.abs(pAmount - amount) < 0.01 && p.dueDate === dueDate;
        });

        if (!isDuplicate) {
          await dbService.saveAccountsPayable({
            supplier: supplier,
            cnpj: '00.000.000/0001-00',
            description: description,
            amount: amount,
            dueDate: dueDate,
            category: record.grupo || 'Serviço/Utilidades',
            invoiceNumber: String(record.nf || ''),
            status: status,
            costCenter: costCenter,
            createdAt: new Date().toISOString()
          });
          insertedCount++;
        } else {
          duplicateCount++;
        }
      }

      await loadData();
      setShowImportBetimModal(false);
      alert(`Planilha importada! Novos: ${insertedCount}. Duplicados ignorados: ${duplicateCount}.`);
    } catch (err) {
      console.error(err);
      alert('Erro ao importar: ' + err.message);
    }
  };

  const handleQuickReconcile = async (stmt) => {

    try {
      const targetUnitId = stmt.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId);
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
      if (stmt.type === 'Débito' && dbService.saveAccountsPayable) {
        await dbService.saveAccountsPayable({
          supplier: stmt.description,
          cnpj: '00.000.000/0001-00',
          description: `Conciliação Automática: ${stmt.description}`,
          amount: Math.abs(parseFloat(stmt.amount) || 0),
          dueDate: stmt.date,
          category: 'Serviço/Utilidades',
          invoiceNumber: `EXT-${stmt.id}`,
          status: 'Pago',
          paymentDate: stmt.date,
          unitId: targetUnitId,
          unit: targetUnit
        });
      } else if (stmt.type === 'Crédito' && dbService.saveAccountsReceivable) {
        await dbService.saveAccountsReceivable({
          client: stmt.description,
          category: 'Convênio',
          description: `Conciliação Automática: ${stmt.description}`,
          amount: Math.abs(parseFloat(stmt.amount) || 0),
          dueDate: stmt.date,
          invoiceNumber: `EXT-${stmt.id}`,
          status: 'Pago',
          receivedDate: stmt.date,
          unitId: targetUnitId,
          unit: targetUnit
        });
      }

      if (dbService.saveBankStatement) {
        await dbService.saveBankStatement({
          ...stmt,
          status: 'Conciliado',
          note: 'Conciliado manualmente via painel de conciliação'
        });
      }

      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const formatCnpjMask = (val) => {
    const digits = String(val || '').replace(/\D/g, '').slice(0, 14);
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  };

  const findSupplierByCnpj = (rawCnpj) => {
    const targetDigits = String(rawCnpj || '').replace(/\D/g, '');
    if (!targetDigits) return null;
    const matchFn = (s) => String(s?.cnpj || '').replace(/\D/g, '') === targetDigits;
    return currentSuppliersList.find(matchFn) || suppliersList.find(matchFn) || null;
  };

  const findSupplierByName = (rawName) => {
    const clean = String(rawName || '').trim().toLowerCase();
    if (!clean) return null;
    const matchFn = (s) =>
      String(s?.name || '').trim().toLowerCase() === clean ||
      String(s?.fantasia || '').trim().toLowerCase() === clean;
    return currentSuppliersList.find(matchFn) || suppliersList.find(matchFn) || null;
  };

  const applyPayablePatch = (patch) => {
    if (editingPayable) {
      setEditingPayable(prev => ({ ...prev, ...patch }));
    } else {
      setNewPayable(prev => ({ ...prev, ...patch }));
    }
  };

  const handlePayableCnpjLookup = async (rawCnpj, forceExternal = false) => {
    const digits = String(rawCnpj || '').replace(/\D/g, '');
    if (!digits) {
      setPayableCnpjStatus({ type: 'error', text: 'Digite o CNPJ para buscar.' });
      return;
    }

    const localMatch = findSupplierByCnpj(digits);
    if (localMatch) {
      applyPayablePatch({
        cnpj: formatCnpjMask(localMatch.cnpj || digits),
        supplier: localMatch.name || localMatch.fantasia || ''
      });
      setPayableCnpjStatus({
        type: 'success',
        text: `Fornecedor cadastrado: ${localMatch.name}${localMatch.city ? ' (' + localMatch.city + ')' : ''}`
      });
      return;
    }

    if (digits.length < 14) {
      if (forceExternal) {
        setPayableCnpjStatus({ type: 'error', text: 'Informe os 14 dígitos do CNPJ.' });
      }
      return;
    }

    setPayableCnpjSearching(true);
    setPayableCnpjStatus(null);
    try {
      const resp = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
      if (!resp.ok) {
        setPayableCnpjStatus({ type: 'error', text: 'CNPJ não encontrado.' });
        return;
      }
      const data = await resp.json();
      const supName = (data?.razao_social || data?.nome_fantasia || '').trim();
      if (supName) {
        applyPayablePatch({
          cnpj: formatCnpjMask(digits),
          supplier: supName
        });
        const loc = [data?.municipio, data?.uf].filter(Boolean).join('/');
        setPayableCnpjStatus({
          type: 'success',
          text: `Receita Federal: ${supName}${loc ? ' (' + loc + ')' : ''}`
        });
      } else {
        setPayableCnpjStatus({ type: 'error', text: 'CNPJ não encontrado.' });
      }
    } catch {
      setPayableCnpjStatus({ type: 'info', text: 'Não encontrado na base local.' });
    } finally {
      setPayableCnpjSearching(false);
    }
  };

  // Save Payable (Create or Edit)
  const handleSavePayable = async (e) => {
    e.preventDefault();
    const itemToSave = editingPayable || newPayable;
    if (!itemToSave.supplier || !itemToSave.amount || !itemToSave.dueDate) return;

    try {
      const targetUnitId = itemToSave.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId);
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
      const savedPayable = {
        ...itemToSave,
        unitId: targetUnitId,
        unit: targetUnit,
        amount: parseFloat(itemToSave.amount),
        status: itemToSave.status || 'Pendente',
        paymentDate: itemToSave.paymentDate || ''
      };
      await dbService.saveAccountsPayable(savedPayable);
      if (savedPayable.agreementId) {
        await syncAgreementProgress(savedPayable.agreementId, savedPayable);
      }
      setShowAddPayable(false);
      setEditingPayable(null);
      setPayableCnpjStatus(null);
      setNewPayable({
        supplier: '',
        cnpj: '',
        description: '',
        amount: '',
        dueDate: '',
        category: 'Material Médico-Hospitalar (MatMed)',
        costCenterId: '1.1',
        invoiceNumber: '',
        paymentMethod: 'PIX',
        bankAccount: 'Sicoob',
        natureType: 'Custo Variável / Operacional',
        unitId: activeUnitId === 'all' ? 'betim' : activeUnitId,
        boletoUrl: '',
        boletoFileName: '',
        digitableLine: ''
      });
      setCopiedToast(editingPayable ? 'Despesa atualizada com sucesso!' : 'Despesa cadastrada com sucesso!');
      setTimeout(() => setCopiedToast(''), 3000);
      loadData();
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar despesa: ' + (err.message || 'Falha de comunicação com o banco'));
    }
  };

  const handleManualBoletoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setManualBoletoLoading(true);
    try {
      const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
      let parsed = { digitableLine: '', dueDate: '', amount: null };
      if (isPdf) {
        const buffer = await file.arrayBuffer();
        parsed = await parseBoletoPdf(buffer);
      } else {
        parsed = await parseBoletoImage(file);
      }
      const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `boletos/${targetUnitId}/${Date.now()}_${cleanFileName}`;
      let uploadedUrl = '';
      if (dbService.uploadFileToStorage) {
        try {
          uploadedUrl = await dbService.uploadFileToStorage(file, storagePath);
        } catch (uploadErr) {
          console.warn('Aviso: falha no upload do boleto para storage:', uploadErr);
        }
      }
      const paymentCode = parsed.digitableLine || parsed.pixCopyPaste || parsed.pixKey || '';
      const patch = {
        boletoUrl: uploadedUrl,
        boletoFileName: file.name,
        digitableLine: paymentCode,
        pixCopyPaste: parsed.pixCopyPaste || '',
        pixKey: parsed.pixKey || '',
        documentType: parsed.documentType || '',
        hasBoleto: true
      };
      if (parsed.dueDate) patch.dueDate = parsed.dueDate;
      if (parsed.amount) patch.amount = String(parsed.amount);

      const enrichTarget = (prev) => {
        const next = { ...prev, ...patch };
        if (parsed.isFgtsDigital) {
          if (!editingPayable || !next.supplier) {
            next.supplier = parsed.beneficiaryName || 'FGTS Digital — Caixa Econômica Federal';
          }
          if (!next.cnpj) next.cnpj = '00.360.305/0001-04';
          if (!next.description && parsed.suggestedDescription) {
            next.description = parsed.suggestedDescription;
          }
          if (!next.invoiceNumber && parsed.documentNumber) {
            next.invoiceNumber = parsed.documentNumber;
          }
          if (parsed.competenceIso) {
            next.competence = parsed.competenceIso;
          }
          if (!editingPayable || !next.costCenterId || next.costCenterId === '1.1') {
            const targetCcId = parsed.suggestedCostCenterId || '3.2';
            const matchedCc = costCenters.find(cc => cc.id === targetCcId);
            next.costCenterId = targetCcId;
            if (matchedCc) next.costCenter = matchedCc.name;
            next.category = parsed.suggestedCategory || 'Folha de Pagamento & Encargos Sociais';
            next.natureType = parsed.suggestedNatureType || 'Custo Fixo Recorrente';
          }
          if (parsed.detectedUnitId) {
            next.unitId = parsed.detectedUnitId;
            next.unit = parsed.detectedUnitName || (parsed.detectedUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim');
          }
          next.paymentMethod = parsed.suggestedPaymentMethod || 'PIX';
        } else if (parsed.isTrct) {
          if (parsed.beneficiaryName && (!editingPayable || !next.supplier)) {
            next.supplier = parsed.beneficiaryName;
          }
          if (parsed.beneficiaryCnpj && (!editingPayable || !next.cnpj)) {
            next.cnpj = parsed.beneficiaryCnpj;
          }
          if (!next.description && parsed.suggestedDescription) {
            next.description = parsed.suggestedDescription;
          }
          if (!next.invoiceNumber && parsed.documentNumber) {
            next.invoiceNumber = parsed.documentNumber;
          }
          if (parsed.competenceIso) {
            next.competence = parsed.competenceIso;
          }
          if (!editingPayable || !next.costCenterId || next.costCenterId === '1.1') {
            const targetCcId = parsed.suggestedCostCenterId || '3.1';
            const matchedCc = costCenters.find(cc => cc.id === targetCcId);
            next.costCenterId = targetCcId;
            if (matchedCc) next.costCenter = matchedCc.name;
            next.category = parsed.suggestedCategory || 'Folha de Pagamento & Encargos Sociais';
            next.natureType = parsed.suggestedNatureType || 'Custo Variável / Operacional';
          }
          if (parsed.detectedUnitId) {
            next.unitId = parsed.detectedUnitId;
            next.unit = parsed.detectedUnitName || (parsed.detectedUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim');
          }
          next.paymentMethod = parsed.suggestedPaymentMethod || 'PIX';
        } else {
          if (!next.supplier && parsed.beneficiaryName) next.supplier = parsed.beneficiaryName;
          if (!next.cnpj && parsed.beneficiaryCnpj) next.cnpj = parsed.beneficiaryCnpj;
          if (!next.invoiceNumber && parsed.documentNumber) next.invoiceNumber = parsed.documentNumber;
        }
        if (parsed.instructions && (!next.notes || !next.notes.includes(parsed.instructions))) {
          next.notes = next.notes ? `${next.notes} | ${parsed.instructions}` : parsed.instructions;
        }
        return next;
      };

      if (editingPayable) {
        setEditingPayable(prev => enrichTarget(prev));
      } else {
        const defaultMethod = parsed.suggestedPaymentMethod || ((parsed.pixCopyPaste || parsed.pixKey) && !parsed.digitableLine ? 'PIX' : 'Boleto Bancário');
        setNewPayable(prev => ({ ...enrichTarget(prev), paymentMethod: defaultMethod }));
      }
      const boletoParts = [];
      if (parsed.isFgtsDigital) {
        if (parsed.detectedUnitName) boletoParts.push(parsed.detectedUnitName);
        if (parsed.dueDate) boletoParts.push(`Venc: ${parsed.dueDate.split('-').reverse().join('/')}`);
        if (parsed.amount) boletoParts.push(`R$ ${Number(parsed.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
        boletoParts.push('PIX');
        setCopiedToast(`Guia FGTS Digital lida (${boletoParts.join(' • ')})!`);
      } else if (parsed.isTrct) {
        if (parsed.beneficiaryName) boletoParts.push(parsed.beneficiaryName.split(' ')[0]);
        if (parsed.detectedUnitName) boletoParts.push(parsed.detectedUnitName);
        if (parsed.dueDate) boletoParts.push(`Prazo CLT: ${parsed.dueDate.split('-').reverse().join('/')}`);
        if (parsed.amount) boletoParts.push(`Líq: R$ ${Number(parsed.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
        boletoParts.push('PIX');
        setCopiedToast(`TRCT lido (${boletoParts.join(' • ')})!`);
      } else {
        if (parsed.bankName) boletoParts.push(parsed.bankName);
        if (parsed.dueDate) boletoParts.push(`Venc: ${parsed.dueDate.split('-').reverse().join('/')}`);
        if (parsed.amount) boletoParts.push(`R$ ${Number(parsed.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
        setCopiedToast(boletoParts.length > 0 ? `Boleto lido (${boletoParts.join(' • ')})!` : 'Boleto anexado com sucesso!');
      }
      setTimeout(() => setCopiedToast(''), 3000);
    } catch (err) {
      console.error('Erro no upload de boleto manual:', err);
    } finally {
      setManualBoletoLoading(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  // Save Receivable (Create or Edit)
  const handleSaveReceivable = async (e) => {
    e.preventDefault();
    const itemToSave = editingReceivable || newReceivable;
    if (!itemToSave.client || !itemToSave.amount || !itemToSave.dueDate) return;

    try {
      const targetUnitId = itemToSave.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId);
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
      await dbService.saveAccountsReceivable({
        ...itemToSave,
        unitId: targetUnitId,
        unit: targetUnit,
        amount: parseFloat(itemToSave.amount),
        status: itemToSave.status || 'Pendente',
        receivedDate: itemToSave.receivedDate || ''
      });
      setShowAddReceivable(false);
      setEditingReceivable(null);
      setNewReceivable({
        client: '',
        category: 'Convênio',
        description: '',
        amount: '',
        dueDate: '',
        invoiceNumber: '',
        unitId: activeUnitId === 'all' ? 'betim' : activeUnitId
      });
      setCopiedToast(editingReceivable ? 'Receita atualizada com sucesso!' : 'Receita cadastrada com sucesso!');
      setTimeout(() => setCopiedToast(''), 3000);
      loadData();
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar receita: ' + (err.message || 'Falha de comunicação com o banco'));
    }
  };

  // Mark Payable as Paid
  const handleTogglePayableStatus = async (item) => {
    const currentlyPaid = isItemPaid(item);
    const nextStatus = currentlyPaid ? 'Pendente' : 'Pago';
    const paymentDate = nextStatus === 'Pago' ? new Date().toISOString().substring(0, 10) : '';
    const totalAmt = parseFloat(item.amount) || 0;
    const nextAmountPaid = nextStatus === 'Pago' ? totalAmt : 0;
    try {
      const updatedPayable = {
        ...item,
        status: nextStatus,
        paymentDate,
        amountPaid: nextAmountPaid
      };
      await dbService.saveAccountsPayable(updatedPayable);

      // Sync progress back to Agreement if linked
      if (item.agreementId) {
        await syncAgreementProgress(item.agreementId, updatedPayable);
      }

      // Synchronize back to Purchasing Order if applicable
      if (item.purchaseId && dbService.updatePurchase) {
        await dbService.updatePurchase(item.purchaseId, {
          paymentStatus: nextStatus === 'Pago' ? 'Quitado' : 'Pendente'
        });
      }

      setCopiedToast(nextStatus === 'Pago' ? 'Título liquidado como Pago!' : 'Título alterado para Pendente!');
      setTimeout(() => setCopiedToast(''), 3000);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  // Mark Receivable as Paid
  const handleToggleReceivableStatus = async (item) => {
    const currentlyPaid = isItemPaid(item);
    const nextStatus = currentlyPaid ? 'Pendente' : 'Pago';
    const receivedDate = nextStatus === 'Pago' ? new Date().toISOString().substring(0, 10) : '';
    const totalAmt = parseFloat(item.amount) || 0;
    const nextAmountPaid = nextStatus === 'Pago' ? totalAmt : 0;
    try {
      await dbService.saveAccountsReceivable({
        ...item,
        status: nextStatus,
        receivedDate,
        amountPaid: nextAmountPaid
      });
      setCopiedToast(nextStatus === 'Pago' ? 'Recebimento liquidado!' : 'Recebimento alterado para Pendente!');
      setTimeout(() => setCopiedToast(''), 3000);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Payable
  const handleDeletePayable = async (id) => {
    if (confirm('Deseja realmente excluir este lançamento financeiro?')) {
      try {
        const deletedItem = payableList.find(p => p.id === id);
        await dbService.deleteAccountsPayable(id);
        if (deletedItem?.agreementId) {
          await syncAgreementProgress(deletedItem.agreementId, null, id);
        }
        setCopiedToast('Lançamento excluído com sucesso!');
        setTimeout(() => setCopiedToast(''), 3000);
        loadData();
      } catch (err) {
        console.error(err);
        alert('Erro ao excluir lançamento: ' + (err.message || 'Falha no servidor'));
      }
    }
  };

  // Delete Receivable
  const handleDeleteReceivable = async (id) => {
    if (confirm('Deseja realmente excluir este recebimento?')) {
      try {
        await dbService.deleteAccountsReceivable(id);
        setCopiedToast('Recebimento excluído com sucesso!');
        setTimeout(() => setCopiedToast(''), 3000);
        loadData();
      } catch (err) {
        console.error(err);
        alert('Erro ao excluir recebimento: ' + (err.message || 'Falha no servidor'));
      }
    }
  };

  // Helper function to check if item is paid/received (case-insensitive and amount-aware)
  const isItemPaid = (item) => {
    if (!item) return false;
    const s = String(item.status || '').trim().toLowerCase();
    const amt = parseFloat(item.amount) || 0;
    const paid = parseFloat(item.amountPaid) || 0;
    return s === 'pago' || s === 'recebido' || (amt > 0 && paid >= amt);
  };

  // Calculate Metrics based on active unit filter (or consolidated if all)
  const currentPayableList = useMemo(() => payableList.filter(matchItemUnit), [payableList, activeUnitId]);
  const currentReceivableList = useMemo(() => receivableList.filter(matchItemUnit), [receivableList, activeUnitId]);
  const currentDebtsList = useMemo(() => debtsList.filter(matchItemUnit), [debtsList, activeUnitId]);
  const currentBankStatements = useMemo(() => bankStatements.filter(matchItemUnit), [bankStatements, activeUnitId]);
  const currentBudgetPlans = useMemo(() => budgetPlans.filter(matchItemUnit), [budgetPlans, activeUnitId]);
  const currentAgreementsList = useMemo(() => agreementsList.filter(matchItemUnit), [agreementsList, activeUnitId]);
  const currentSuppliersList = useMemo(() => suppliersList.filter(matchItemUnit), [suppliersList, activeUnitId]);

  const totalReceivables = currentReceivableList.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const receivedAmount = currentReceivableList.filter(r => isItemPaid(r)).reduce((acc, curr) => acc + (parseFloat(curr.amountPaid || curr.amount) || 0), 0);
  const pendingReceivables = totalReceivables - receivedAmount;

  const totalPayables = currentPayableList.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const paidAmount = currentPayableList.filter(p => isItemPaid(p)).reduce((acc, curr) => acc + (parseFloat(curr.amountPaid || curr.amount) || 0), 0);
  const pendingPayables = totalPayables - paidAmount;

  const ebitda = receivedAmount - paidAmount; // Operacional líquido realizado
  const ebitdaProjected = totalReceivables - totalPayables; // Projetado mensal
  
  // Reclassificar Centro de Custo de um título a pagar direto do detalhamento
  const handleReclassifyPayableCostCenter = async (payableItem, newCostCenterId) => {
    if (!payableItem?.id) return;
    setReclassifyingPayableId(payableItem.id);
    try {
      const cc = costCenters.find(c => c.id === newCostCenterId);
      const updated = {
        ...payableItem,
        costCenterId: cc ? cc.id : '',
        costCenter: cc ? cc.name : '',
        category: cc ? cc.name : (payableItem.category || 'Outros')
      };
      await dbService.saveAccountsPayable(updated);
      setPayableList(prev => prev.map(p => (p.id === payableItem.id ? updated : p)));
      setCopiedToast(cc ? `Classificado em ${cc.code} - ${cc.name}` : 'Centro de custo removido');
      setTimeout(() => setCopiedToast(''), 3000);
    } catch (err) {
      console.error('Erro ao reclassificar centro de custo:', err);
      alert('Erro ao atualizar centro de custo: ' + (err.message || 'Falha ao salvar'));
    } finally {
      setReclassifyingPayableId(null);
    }
  };

  // Distribuição de despesas agrupada por Centro de Custo (com fallback de categoria quando não classificado)
  const costCenterDistribution = useMemo(() => {
    const map = {};
    currentPayableList.forEach(p => {
      const cc = costCenters.find(c => c.id === p.costCenterId);
      const fallbackCat = p.category || 'Sem Classificação';
      const key = cc ? `cc:${cc.id}` : `cat:${fallbackCat}`;
      if (!map[key]) {
        map[key] = {
          key,
          costCenterId: cc ? cc.id : null,
          code: cc ? cc.code : null,
          name: cc ? cc.name : fallbackCat,
          label: cc ? `${cc.code} - ${cc.name}` : fallbackCat,
          total: 0,
          count: 0,
          items: []
        };
      }
      const amt = parseFloat(p.amount) || 0;
      map[key].total += amt;
      map[key].count += 1;
      map[key].items.push(p);
    });
    const groups = Object.values(map).sort((a, b) => b.total - a.total);
    groups.forEach(g => {
      g.items.sort((a, b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0));
    });
    return { groups, byKey: map };
  }, [currentPayableList, costCenters]);

  // Operational Dashboard Calculations (Today & Overdue)
  const todayStr = new Date().toISOString().substring(0, 10);

  // Month & Year Filter Prefixes
  const selectedMonthStr = String(selectedDashboardMonth).padStart(2, '0');
  const selectedMonthPrefix = selectedDashboardMonth === 0 
    ? `${selectedDashboardYear}-` 
    : `${selectedDashboardYear}-${selectedMonthStr}`;

  // Previous month calculation
  let prevMonthVal = selectedDashboardMonth === 0 ? (now.getMonth() === 0 ? 12 : now.getMonth()) : (selectedDashboardMonth === 1 ? 12 : selectedDashboardMonth - 1);
  let prevYearVal = selectedDashboardMonth === 0 ? (now.getMonth() === 0 ? selectedDashboardYear - 1 : selectedDashboardYear) : (selectedDashboardMonth === 1 ? selectedDashboardYear - 1 : selectedDashboardYear);
  const prevMonthPrefix = `${prevYearVal}-${String(prevMonthVal).padStart(2, '0')}`;

  // 1. Contas a pagar do Mês (Saldo Pendente)
  const payablesSelectedMonthList = currentPayableList.filter(p => {
    return p.dueDate && p.dueDate.startsWith(selectedMonthPrefix);
  });
  const pendingPayablesSelectedMonthList = payablesSelectedMonthList.filter(p => !isItemPaid(p));
  const totalPayablesSelectedMonth = payablesSelectedMonthList.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const paidPayablesSelectedMonth = payablesSelectedMonthList
    .filter(p => isItemPaid(p))
    .reduce((acc, curr) => acc + (parseFloat(curr.amountPaid || curr.amount) || 0), 0);
  const pendingPayablesSelectedMonth = pendingPayablesSelectedMonthList.reduce((acc, curr) => {
    const amt = parseFloat(curr.amount) || 0;
    const paid = parseFloat(curr.amountPaid) || 0;
    return acc + Math.max(0, amt - paid);
  }, 0);

  // 2. Vencidos do Mês Anterior
  const overduePrevMonthList = currentPayableList.filter(p => {
    const matchMonth = p.dueDate && p.dueDate.startsWith(prevMonthPrefix);
    const isPaid = isItemPaid(p);
    return matchMonth && !isPaid;
  });
  const totalOverduePrevMonth = overduePrevMonthList.reduce((acc, curr) => {
    const amt = parseFloat(curr.amount) || 0;
    const paid = parseFloat(curr.amountPaid) || 0;
    return acc + Math.max(0, amt - paid);
  }, 0);

  // 3. Vencidos do Mês Corrente / Selecionado
  const overdueSelectedMonthList = currentPayableList.filter(p => {
    const matchMonth = p.dueDate && p.dueDate.startsWith(selectedMonthPrefix);
    const isPaid = isItemPaid(p);
    const isOverdue = p.dueDate && p.dueDate < todayStr;
    return matchMonth && !isPaid && isOverdue;
  });
  const totalOverdueSelectedMonth = overdueSelectedMonthList.reduce((acc, curr) => {
    const amt = parseFloat(curr.amount) || 0;
    const paid = parseFloat(curr.amountPaid) || 0;
    return acc + Math.max(0, amt - paid);
  }, 0);

  const receivablesToday = currentReceivableList.filter(r => (r.dueDate || '') === todayStr);
  const totalReceivablesToday = receivablesToday.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  const receivedToday = receivablesToday.filter(r => isItemPaid(r)).reduce((acc, curr) => acc + (parseFloat(curr.amountPaid || curr.amount) || 0), 0);

  const totalReceivedRealized = currentReceivableList.filter(r => isItemPaid(r)).reduce((acc, curr) => acc + (parseFloat(curr.amountPaid || curr.amount) || 0), 0);
  const totalPaidRealized = currentPayableList.filter(p => isItemPaid(p)).reduce((acc, curr) => acc + (parseFloat(curr.amountPaid || curr.amount) || 0), 0);
  const realizedBalance = totalReceivedRealized - totalPaidRealized;

  const overduePayables = currentPayableList.filter(p => !isItemPaid(p) && (p.dueDate || '') < todayStr);
  const overdueReceivables = currentReceivableList.filter(r => !isItemPaid(r) && (r.dueDate || '') < todayStr);
  const totalOverdueAmount = overduePayables.reduce((a, c) => a + (parseFloat(c.amount) || 0), 0) + overdueReceivables.reduce((a, c) => a + (parseFloat(c.amount) || 0), 0);

  // 7 Days & 15 Days Payables Calculations (Strictly Unit Filtered)
  const todayObj = new Date();
  todayObj.setHours(0, 0, 0, 0);

  const date7Days = new Date(todayObj);
  date7Days.setDate(date7Days.getDate() + 7);
  const date7DaysStr = date7Days.toISOString().substring(0, 10);

  const date15Days = new Date(todayObj);
  date15Days.setDate(date15Days.getDate() + 15);
  const date15DaysStr = date15Days.toISOString().substring(0, 10);

  const payables7DaysList = currentPayableList.filter(p => !isItemPaid(p) && (p.dueDate || '') >= todayStr && (p.dueDate || '') <= date7DaysStr);
  const totalPayables7Days = payables7DaysList.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

  const payables15DaysList = currentPayableList.filter(p => !isItemPaid(p) && (p.dueDate || '') >= todayStr && (p.dueDate || '') <= date15DaysStr);
  const totalPayables15Days = payables15DaysList.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

  // Contas a Pagar - Contadores de Status
  const totalPayablesCount = currentPayableList.length;
  const pendingPayablesCount = currentPayableList.filter(p => !isItemPaid(p)).length;
  const paidPayablesCount = currentPayableList.filter(p => isItemPaid(p)).length;
  const overduePayablesCount = currentPayableList.filter(p => !isItemPaid(p) && (p.dueDate || '') < todayStr).length;

  // Contas a Pagar - Filtros Combináveis (Texto + Período + Status)
  const filteredPayables = useMemo(() => {
    const term = (payableSearchText || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return currentPayableList.filter(p => {
      // 1. Filtro de Status
      const isPaid = isItemPaid(p);
      if (payableFilter === 'Pago' && !isPaid) return false;
      if (payableFilter === 'Pendente' && isPaid) return false;
      if (payableFilter === 'Atrasado' && (isPaid || (p.dueDate && p.dueDate >= todayStr))) return false;

      // 2. Filtro de Período (Início e Fim flexíveis)
      if (payableStartDate && p.dueDate && p.dueDate < payableStartDate) return false;
      if (payableEndDate && p.dueDate && p.dueDate > payableEndDate) return false;
      if (!payableStartDate && !payableEndDate && payableMonthFilter && p.dueDate) {
        if (!p.dueDate.startsWith(payableMonthFilter)) return false;
      }

      // 3. Pesquisa por Texto (Fornecedor, Nota, Boleto, Descrição, Centro, Categoria, Banco, Valor)
      if (term) {
        const cc = costCenters.find(c => c.id === p.costCenterId);
        const textPayload = [
          p.supplier,
          p.invoiceNumber,
          p.digitableLine,
          p.description,
          p.notes,
          p.category,
          p.bankAccount,
          p.natureType,
          p.amount,
          p.amountPaid,
          cc?.name,
          cc?.code,
          p.unit
        ].filter(Boolean).join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        if (!textPayload.includes(term)) return false;
      }

      return true;
    });
  }, [currentPayableList, payableFilter, payableStartDate, payableEndDate, payableMonthFilter, payableSearchText, costCenters, todayStr]);

  const filteredPayableTotal = useMemo(() => {
    return filteredPayables.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  }, [filteredPayables]);

  const filteredPayablePaidTotal = useMemo(() => {
    return filteredPayables.reduce((acc, curr) => acc + (parseFloat(curr.amountPaid || (isItemPaid(curr) ? curr.amount : 0)) || 0), 0);
  }, [filteredPayables]);

  const handleSetPayablePeriodPreset = (preset) => {
    const d = new Date();
    const y = d.getFullYear();
    const m = d.getMonth();
    if (preset === 'currentMonth') {
      const start = new Date(y, m, 1).toISOString().substring(0, 10);
      const end = new Date(y, m + 1, 0).toISOString().substring(0, 10);
      setPayableStartDate(start);
      setPayableEndDate(end);
      setPayableMonthFilter('');
    } else if (preset === 'next30') {
      const start = d.toISOString().substring(0, 10);
      const end = new Date(d.getTime() + 30 * 86400000).toISOString().substring(0, 10);
      setPayableStartDate(start);
      setPayableEndDate(end);
      setPayableMonthFilter('');
    } else if (preset === 'all') {
      setPayableStartDate('');
      setPayableEndDate('');
      setPayableMonthFilter('');
    }
  };

  const handleClearPayableFilters = () => {
    setPayableSearchText('');
    setPayableStartDate('');
    setPayableEndDate('');
    setPayableMonthFilter('');
    setPayableFilter('Todos');
  };

  // Simulated APAC alert list (Only for Betim / Global, Empty for other units)
  const mockApacs = (activeUnitId === 'taguatinga') ? [] : [
    { id: '1', patientName: 'ADAIR PRAXEDES MORENO', code: '0303020059', expires: '2026-07-28', status: 'Atenção' },
    { id: '2', patientName: 'ADAO LUCIANO DIAS', code: '0303020059', expires: '2026-08-15', status: 'Ativa' },
    { id: '3', patientName: 'ADRIANO BRANDAO DA SILVA', code: '0303020059', expires: '2026-07-20', status: 'Urgente' },
    { id: '4', patientName: 'AGMAR DE SOUZA TAVARES', code: '0303020059', expires: '2026-09-02', status: 'Ativa' },
    { id: '5', patientName: 'ALAN ALVES DE SOUZA', code: '0303020059', expires: '2026-07-22', status: 'Urgente' }
  ];

  const getApacBadgeStyle = (status) => {
    switch (status) {
      case 'Urgente': return { backgroundColor: '#fecaca', color: '#b91c1c' };
      case 'Atenção': return { backgroundColor: '#fef3c7', color: '#b45309' };
      default: return { backgroundColor: '#d1fae5', color: '#065f46' };
    }
  };

  if (loading && payableList.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column' }}>
        <RefreshCw size={36} className="spin-animation" style={{ color: '#10b981' }} />
        <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>Carregando dados financeiros...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Cabeçalho Oficial do Módulo */}
      <ModuleHeader
        icon={DollarSign}
        title=".FINANCE"
        subtitle="Gestão financeira integrada, fluxo de caixa, conciliação bancária, DRE e controle orçamentário."
        gradient="linear-gradient(135deg, #10b981, #059669)"
        dotColor="#10b981"
        actions={
          <>
            {financeButtonsConfig.cnabHeader && (
              <button
                type="button"
                onClick={() => setShowCnabModal(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.55rem 0.95rem',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-card, #ffffff)',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  color: 'var(--text-primary, #0f172a)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: 'var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.05))'
                }}
                title="Exportação de Remessa CNAB 240 Sicoob"
              >
                <FileSpreadsheet size={16} color="#10b981" />
                <span>CNAB</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenCostCentersModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 0.95rem',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-card, #ffffff)',
                border: '1px solid var(--border-color, #e2e8f0)',
                color: 'var(--text-primary, #0f172a)',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: 'var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.05))'
              }}
              title="Gerenciar Centros de Custo"
            >
              <Layers size={16} color="#10b981" />
              <span>Centros</span>
            </button>

            <button
              type="button"
              onClick={loadData}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-card, #ffffff)',
                border: '1px solid var(--border-color, #e2e8f0)',
                color: 'var(--text-secondary, #64748b)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: 'var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.05))'
              }}
              title="Atualizar dados"
            >
              <RefreshCw size={16} />
            </button>
          </>
        }
      />

      {/* Navigation tabs */}
      <div style={styles.tabsHeader}>
        <div style={styles.tabs}>
          {financeTabsConfig.dashboard && (
            <button 
              onClick={() => setActiveTab('dashboard')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'dashboard' ? styles.tabBtnActive : {}) }}
            >
              <BarChart2 size={16} />
              <span>Dashboard</span>
            </button>
          )}
          {financeTabsConfig.payable && (
            <button 
              onClick={() => setActiveTab('payable')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'payable' ? styles.tabBtnActive : {}) }}
            >
              <TrendingDown size={16} />
              <span>Pagar</span>
              <span style={{
                fontSize: '0.72rem',
                padding: '0.1rem 0.45rem',
                borderRadius: '10px',
                backgroundColor: activeTab === 'payable' ? '#10b981' : 'var(--surface-muted, #e2e8f0)',
                color: activeTab === 'payable' ? '#ffffff' : 'var(--text-secondary, #64748b)',
                fontWeight: '700'
              }}>
                {currentPayableList.length}
              </span>
            </button>
          )}
          {financeTabsConfig.receivable && (
            <button 
              onClick={() => setActiveTab('receivable')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'receivable' ? styles.tabBtnActive : {}) }}
            >
              <TrendingUp size={16} />
              <span>Receber</span>
              <span style={{
                fontSize: '0.72rem',
                padding: '0.1rem 0.45rem',
                borderRadius: '10px',
                backgroundColor: activeTab === 'receivable' ? '#10b981' : 'var(--surface-muted, #e2e8f0)',
                color: activeTab === 'receivable' ? '#ffffff' : 'var(--text-secondary, #64748b)',
                fontWeight: '700'
              }}>
                {currentReceivableList.length}
              </span>
            </button>
          )}
          {financeTabsConfig.budget && (
            <button 
              onClick={() => setActiveTab('budget')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'budget' ? styles.tabBtnActive : {}) }}
            >
              <Target size={16} />
              <span>Orçamento</span>
            </button>
          )}
          {financeTabsConfig.cashflow_projection && (
            <button 
              onClick={() => setActiveTab('cashflow_projection')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'cashflow_projection' ? styles.tabBtnActive : {}) }}
            >
              <Activity size={16} />
              <span>Projeção</span>
            </button>
          )}
          {financeTabsConfig.agreements && (
            <button 
              onClick={() => setActiveTab('agreements')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'agreements' ? styles.tabBtnActive : {}) }}
            >
              <ShieldCheck size={16} />
              <span>Acordos</span>
              <span style={{
                fontSize: '0.72rem',
                padding: '0.1rem 0.45rem',
                borderRadius: '10px',
                backgroundColor: activeTab === 'agreements' ? '#10b981' : 'var(--surface-muted, #e2e8f0)',
                color: activeTab === 'agreements' ? '#ffffff' : 'var(--text-secondary, #64748b)',
                fontWeight: '700'
              }}>
                {currentAgreementsList.length}
              </span>
            </button>
          )}
          {financeTabsConfig.installments && (
            <button 
              onClick={() => setActiveTab('installments')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'installments' ? styles.tabBtnActive : {}) }}
            >
              <Building2 size={16} />
              <span>Dívidas</span>
              <span style={{
                fontSize: '0.72rem',
                padding: '0.1rem 0.45rem',
                borderRadius: '10px',
                backgroundColor: activeTab === 'installments' ? '#10b981' : 'var(--surface-muted, #e2e8f0)',
                color: activeTab === 'installments' ? '#ffffff' : 'var(--text-secondary, #64748b)',
                fontWeight: '700'
              }}>
                {currentDebtsList.length}
              </span>
            </button>
          )}
          {financeTabsConfig.reconciliation && (
            <button 
              onClick={() => setActiveTab('reconciliation')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'reconciliation' ? styles.tabBtnActive : {}) }}
            >
              <CheckCircle2 size={16} />
              <span>Conciliação</span>
            </button>
          )}
          {financeTabsConfig.dre && (
            <button 
              onClick={() => setActiveTab('dre')} 
              style={{ ...styles.tabBtn, ...(activeTab === 'dre' ? styles.tabBtnActive : {}) }}
            >
              <FileSpreadsheet size={16} />
              <span>DRE</span>
            </button>
          )}
        </div>
      </div>


      {/* Portal Dashboard view */}
      {activeTab === 'dashboard' && (
        <div>
          {/* Seletor Fácil de Mês e Ano (1 Clique, padrão: Mês Corrente) */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justify: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            backgroundColor: 'var(--bg-card)',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={18} color="#10b981" />
              <span style={{ fontWeight: '700', fontSize: '0.875rem', color: 'var(--text-primary)' }}>Filtro de Período do Dashboard:</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {/* Seletor de Ano */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', backgroundColor: 'var(--bg-secondary)', padding: '0.2rem 0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                <button onClick={() => setSelectedDashboardYear(prev => prev - 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0.1rem 0.3rem', color: 'var(--text-primary)' }} title="Ano Anterior"><ChevronLeft size={14} /></button>
                <span style={{ fontWeight: '700', fontSize: '0.85rem', color: '#10b981', minWidth: '42px', textAlign: 'center' }}>{selectedDashboardYear}</span>
                <button onClick={() => setSelectedDashboardYear(prev => prev + 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0.1rem 0.3rem', color: 'var(--text-primary)' }} title="Próximo Ano"><ChevronRight size={14} /></button>
              </div>

              {/* Botões de Mês (1 Clique) */}
              <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {MONTH_NAMES.map(m => {
                  const isCurrentRealMonth = (m.value === (now.getMonth() + 1)) && (selectedDashboardYear === now.getFullYear());
                  const isSelected = selectedDashboardMonth === m.value;
                  return (
                    <button
                      key={m.value}
                      onClick={() => setSelectedDashboardMonth(m.value)}
                      style={{
                        padding: '0.3rem 0.55rem',
                        fontSize: '0.78rem',
                        fontWeight: isSelected ? '700' : '500',
                        borderRadius: '6px',
                        border: isSelected ? '1px solid #10b981' : '1px solid var(--border-color)',
                        backgroundColor: isSelected ? '#10b981' : (isCurrentRealMonth ? 'rgba(16,185,129,0.1)' : 'var(--bg-secondary)'),
                        color: isSelected ? '#ffffff' : (isCurrentRealMonth ? '#059669' : 'var(--text-primary)'),
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      title={isCurrentRealMonth ? `${m.label} (Mês Atual)` : `Selecionar ${m.full}`}
                    >
                      {m.label}
                    </button>
                  );
                })}

                {/* Botão de Atalho para Mês Atual */}
                <button
                  onClick={() => {
                    setSelectedDashboardYear(now.getFullYear());
                    setSelectedDashboardMonth(now.getMonth() + 1);
                  }}
                  style={{
                    padding: '0.3rem 0.6rem',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    border: '1px solid #3b82f6',
                    backgroundColor: (selectedDashboardMonth === now.getMonth() + 1 && selectedDashboardYear === now.getFullYear()) ? '#3b82f6' : 'transparent',
                    color: (selectedDashboardMonth === now.getMonth() + 1 && selectedDashboardYear === now.getFullYear()) ? '#ffffff' : '#3b82f6',
                    cursor: 'pointer',
                    marginLeft: '0.25rem'
                  }}
                  title="Restaurar visualização para o mês corrente"
                >
                  Mês Atual
                </button>

                {/* Botão de Ano Todo */}
                <button
                  onClick={() => setSelectedDashboardMonth(0)}
                  style={{
                    padding: '0.3rem 0.6rem',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    border: selectedDashboardMonth === 0 ? '1px solid #8b5cf6' : '1px solid var(--border-color)',
                    backgroundColor: selectedDashboardMonth === 0 ? '#8b5cf6' : 'transparent',
                    color: selectedDashboardMonth === 0 ? '#ffffff' : 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                  title="Visualizar todo o ano acumulado"
                >
                  Ano Todo
                </button>
              </div>
            </div>
          </div>

          {/* Customization Toolbar Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', padding: '0.5rem 0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <div>
              <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>Painel de Operações Financeiras</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                Exibindo: <strong>{selectedDashboardMonth > 0 ? MONTH_NAMES[selectedDashboardMonth - 1].full : 'Ano Todo'} / {selectedDashboardYear}</strong>
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button 
                onClick={() => setIsCustomizingDashboard(!isCustomizingDashboard)}
                style={{
                  padding: '0.35rem 0.75rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: isCustomizingDashboard ? '#10b981' : 'var(--bg-secondary)',
                  color: isCustomizingDashboard ? '#ffffff' : 'var(--text-primary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <Settings size={14} />
                <span>{isCustomizingDashboard ? 'Concluir Ajustes' : 'Personalizar Painel'}</span>
              </button>
              {isCustomizingDashboard && (
                <button 
                  onClick={handleResetDashboardLayout}
                  style={{
                    padding: '0.35rem 0.6rem',
                    fontSize: '0.75rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  Restaurar Padrão
                </button>
              )}
            </div>
          </div>

          {/* Customization Drawer when editing */}
          {isCustomizingDashboard && (
            <div style={{ marginBottom: '1rem', padding: '0.75rem', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#166534', display: 'block', marginBottom: '0.5rem' }}>Exibir / Ocultar Quadros Operacionais:</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {dashboardLayout.map(card => (
                  <button
                    key={card.id}
                    onClick={() => handleToggleCardVisibility(card.id)}
                    style={{
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      borderRadius: '4px',
                      border: '1px solid #86efac',
                      backgroundColor: card.visible ? '#dcfce7' : '#f1f5f9',
                      color: card.visible ? '#15803d' : '#64748b',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    {card.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                    <span>{card.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Grid Layout Container */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '1rem',
            alignItems: 'stretch'
          }}>
            {dashboardLayout
              .filter(card => card.visible || isCustomizingDashboard)
              .map((card, index) => {
                const getGridSpan = (size) => {
                  switch (size) {
                    case 'large': return 'span 4';
                    case 'medium': return 'span 2';
                    default: return 'span 1';
                  }
                };

                return (
                  <div
                    key={card.id}
                    onClick={() => {
                      if (!isCustomizingDashboard) {
                        if (card.id === 'cost_distribution') {
                          setSelectedCostDistributionKey('ALL');
                        }
                        setSelectedDashboardDetail(card);
                        setDetailFilter('');
                      }
                    }}
                    style={{
                      gridColumn: getGridSpan(card.size),
                      backgroundColor: 'var(--bg-card)',
                      borderRadius: '10px',
                      border: isCustomizingDashboard ? '2px dashed #10b981' : '1px solid var(--border-color)',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      opacity: !card.visible && isCustomizingDashboard ? 0.5 : 1,
                      cursor: isCustomizingDashboard ? 'default' : 'pointer',
                      transition: 'all 0.2s ease',
                      boxShadow: isCustomizingDashboard ? 'none' : '0 1px 3px rgba(0,0,0,0.05)'
                    }}
                    title={isCustomizingDashboard ? '' : `Clique para ver os detalhes completos de ${card.name}`}
                  >
                    {/* Controls overlay in customizing mode */}
                    {isCustomizingDashboard && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(16,185,129,0.08)', padding: '0.35rem 0.5rem', borderRadius: '6px', marginBottom: '0.75rem', fontSize: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                          <button disabled={index === 0} onClick={() => handleMoveCard(index, -1)} style={{ border: 'none', background: 'none', cursor: 'pointer', opacity: index === 0 ? 0.3 : 1 }} title="Mover para esquerda/cima"><ChevronLeft size={16} /></button>
                          <button disabled={index === dashboardLayout.length - 1} onClick={() => handleMoveCard(index, 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', opacity: index === dashboardLayout.length - 1 ? 0.3 : 1 }} title="Mover para direita/baixo"><ChevronRight size={16} /></button>
                          <span style={{ fontWeight: '700', color: '#10b981' }}>Pos. {index + 1}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <span style={{ fontWeight: '600' }}>Tamanho:</span>
                          <select value={card.size || 'small'} onChange={e => handleChangeCardSize(card.id, e.target.value)} style={{ fontSize: '0.75rem', padding: '0.15rem 0.3rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                            <option value="small">Pequeno (1 Col)</option>
                            <option value="medium">Médio (2 Col)</option>
                            <option value="large">Grande (4 Col)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* Operational Card Content Renderers */}
                    {card.id === 'payables_month' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>Contas a Pagar do Mês ({selectedDashboardMonth > 0 ? MONTH_NAMES[selectedDashboardMonth - 1].label : 'Ano'}/{selectedDashboardYear})</span>
                          <Calendar size={18} color="#3b82f6" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: '#3b82f6' }}>
                          R$ {pendingPayablesSelectedMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}

                    {card.id === 'overdue_current_month' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>Vencidos do Mês ({selectedDashboardMonth > 0 ? MONTH_NAMES[selectedDashboardMonth - 1].label : 'Ano'}/{selectedDashboardYear})</span>
                          <AlertTriangle size={18} color="#ef4444" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: totalOverdueSelectedMonth > 0 ? '#ef4444' : '#10b981' }}>
                          R$ {totalOverdueSelectedMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <div style={styles.kpiFooter}>
                          {overdueSelectedMonthList.length} conta(s) vencida(s) no período
                        </div>
                      </div>
                    )}

                    {card.id === 'overdue_prev_month' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>Vencidos do Mês Anterior ({MONTH_NAMES[prevMonthVal - 1].label}/{prevYearVal})</span>
                          <Clock size={18} color="#f59e0b" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: totalOverduePrevMonth > 0 ? '#f59e0b' : '#10b981' }}>
                          R$ {totalOverduePrevMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <div style={styles.kpiFooter}>
                          {overduePrevMonthList.length} conta(s) pendente(s) do mês anterior
                        </div>
                      </div>
                    )}

                    {card.id === 'payables_7days' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>A Pagar (Próximos 7 Dias)</span>
                          <Calendar size={18} color="#f59e0b" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: '#f59e0b' }}>
                          R$ {totalPayables7Days.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <div style={styles.kpiFooter}>
                          {payables7DaysList.length} conta(s) a vencer nos próximos 7 dias
                        </div>
                      </div>
                    )}

                    {card.id === 'payables_15days' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>A Pagar (Próximos 15 Dias)</span>
                          <Calendar size={18} color="#3b82f6" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: '#3b82f6' }}>
                          R$ {totalPayables15Days.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <div style={styles.kpiFooter}>
                          {payables15DaysList.length} conta(s) a vencer nos próximos 15 dias
                        </div>
                      </div>
                    )}

                    {card.id === 'receivables_today' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>Contas a Receber Hoje</span>
                          <TrendingUp size={18} color="#10b981" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: '#10b981' }}>
                          R$ {totalReceivablesToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <div style={styles.kpiFooter}>
                          Recebido hoje: R$ {receivedToday.toLocaleString('pt-BR')} ({receivablesToday.length} títulos)
                        </div>
                      </div>
                    )}

                    {card.id === 'cash_flow_summary' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>Saldo em Caixa (Realizado)</span>
                          <DollarSign size={18} color="#3b82f6" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: realizedBalance >= 0 ? '#3b82f6' : '#ef4444' }}>
                          R$ {realizedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <div style={styles.kpiFooter}>
                          Entradas: R$ {totalReceivedRealized.toLocaleString('pt-BR')} | Saídas: R$ {totalPaidRealized.toLocaleString('pt-BR')}
                        </div>
                      </div>
                    )}

                    {card.id === 'overdue_alerts' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>Títulos em Atraso (Cobrança & Juros)</span>
                          <Clock size={18} color="#f59e0b" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: '#f59e0b' }}>
                          {overduePayables.length + overdueReceivables.length} pendência(s)
                        </span>
                        <div style={styles.kpiFooter}>
                          Total acumulado: R$ {totalOverdueAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                    )}

                    {card.id === 'cash_flow_bar' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                        <h3 style={styles.sectionTitle}>Fluxo de Caixa (Entradas vs. Saídas)</h3>
                        <div style={styles.chartBarWrapper}>
                          <div style={styles.chartBarLabel}>
                            <span>Entradas (Receitas Previstas)</span>
                            <strong>R$ {totalReceivables.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                          </div>
                          <div style={styles.progressBarBg}>
                            <div style={{ ...styles.progressBarFill, width: '100%', backgroundColor: '#10b981' }} />
                          </div>
                          <span style={styles.barPercentage}>Recebido: R$ {receivedAmount.toLocaleString('pt-BR')} ({((receivedAmount / (totalReceivables || 1)) * 100).toFixed(1)}%)</span>
                        </div>
                        <div style={styles.chartBarWrapper}>
                          <div style={styles.chartBarLabel}>
                            <span>Saídas (Despesas Previstas)</span>
                            <strong>R$ {totalPayables.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                          </div>
                          <div style={styles.progressBarBg}>
                            <div style={{ ...styles.progressBarFill, width: `${((totalPayables / (totalReceivables || 1)) * 100).toFixed(1)}%`, backgroundColor: '#ef4444' }} />
                          </div>
                          <span style={styles.barPercentage}>Pago: R$ {paidAmount.toLocaleString('pt-BR')} ({((paidAmount / (totalPayables || 1)) * 100).toFixed(1)}%)</span>
                        </div>
                      </div>
                    )}

                    {card.id === 'cost_distribution' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', gap: '0.5rem' }}>
                          <h3 style={{ ...styles.sectionTitle, margin: 0 }}>Distribuição de Despesas</h3>
                          {!isCustomizingDashboard && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                              Clique no centro para auditar
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {costCenterDistribution.groups.length === 0 ? (
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '0.75rem 0' }}>
                              Nenhuma despesa cadastrada para esta unidade.
                            </div>
                          ) : (
                            costCenterDistribution.groups.map((group) => {
                              const perc = ((group.total / (totalPayables || 1)) * 100).toFixed(1);
                              return (
                                <div
                                  key={group.key}
                                  onClick={(e) => {
                                    if (isCustomizingDashboard) return;
                                    e.stopPropagation();
                                    setSelectedCostDistributionKey(group.key);
                                    setSelectedDashboardDetail(card);
                                    setDetailFilter('');
                                  }}
                                  title={`Clique para conferir os ${group.count} lançamento(s) de ${group.label}`}
                                  style={{
                                    ...styles.costItem,
                                    padding: '0.45rem 0.6rem',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    cursor: isCustomizingDashboard ? 'default' : 'pointer',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onMouseEnter={(e) => {
                                    if (!isCustomizingDashboard) {
                                      e.currentTarget.style.backgroundColor = '#eff6ff';
                                      e.currentTarget.style.borderColor = '#93c5fd';
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#f8fafc';
                                    e.currentTarget.style.borderColor = '#e2e8f0';
                                  }}
                                >
                                  <div style={styles.costInfo}>
                                    <span style={{ ...styles.costCatName, display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                      <span>{group.label}</span>
                                      <span style={{ fontSize: '0.68rem', color: '#475569', fontWeight: '700', backgroundColor: '#e2e8f0', padding: '0.05rem 0.4rem', borderRadius: '999px' }}>
                                        {group.count}
                                      </span>
                                      {!group.costCenterId && (
                                        <span style={{ fontSize: '0.66rem', color: '#b45309', fontWeight: '700', backgroundColor: '#fef3c7', padding: '0.05rem 0.35rem', borderRadius: '4px' }}>
                                          Sem centro
                                        </span>
                                      )}
                                    </span>
                                    <span style={styles.costPerc}>{perc}%</span>
                                  </div>
                                  <div style={styles.costBarBg}>
                                    <div style={{ ...styles.costBarFill, width: `${perc}%`, backgroundColor: group.costCenterId ? '#3b82f6' : '#f59e0b' }} />
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={styles.costValue}>R$ {group.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                    {!isCustomizingDashboard && (
                                      <span style={{ fontSize: '0.7rem', color: '#2563eb', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                        Ver contas <ChevronRight size={12} />
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}

                    {card.id === 'ebitda' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>EBITDA Realizado (Visão Executiva)</span>
                          <TrendingUp size={18} color="#10b981" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: ebitda >= 0 ? '#10b981' : '#ef4444' }}>
                          R$ {ebitda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <div style={styles.kpiFooter}>
                          Projetado Total: R$ {ebitdaProjected.toLocaleString('pt-BR')}
                        </div>
                      </div>
                    )}

                    {card.id === 'apac_glosa' && (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <div style={styles.kpiHeader}>
                          <span style={styles.kpiLabel}>Glosa de Convênios & APACs</span>
                          <AlertCircle size={18} color="#ef4444" />
                        </div>
                        <span style={{ ...styles.kpiValue, color: '#ef4444' }}>1,84%</span>
                        <div style={styles.kpiFooter}>
                          {mockApacs.filter(a => a.status === 'Urgente').length} APAC(s) exigindo renovação urgente
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {/* Modal Interativo de Detalhamento dos Cards KPI do Dashboard */}
          {selectedDashboardDetail && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '1rem',
              backdropFilter: 'blur(4px)'
            }}>
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                width: '100%',
                maxWidth: selectedDashboardDetail.id === 'cost_distribution' ? '1080px' : '900px',
                maxHeight: '90vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                overflow: 'hidden'
              }}>
                {/* Modal Header */}
                <div style={{
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#f8fafc'
                }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Detalhamento Completo: {selectedDashboardDetail.name}
                    </h3>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Listagem detalhada e diagnósticos consolidados em tempo real
                    </span>
                  </div>
                  <button 
                    onClick={() => setSelectedDashboardDetail(null)}
                    style={{
                      border: 'none',
                      backgroundColor: 'transparent',
                      cursor: 'pointer',
                      padding: '0.25rem',
                      borderRadius: '4px',
                      color: 'var(--text-secondary)'
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Modal Search / Action Filter Bar */}
                <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '1rem', backgroundColor: '#ffffff' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                      type="text" 
                      placeholder="Pesquisar nos registros deste card..."
                      value={detailFilter}
                      onChange={e => setDetailFilter(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.45rem 0.75rem 0.45rem 2.25rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.85rem'
                      }}
                    />
                  </div>
                </div>

                {/* Modal Body Table Content based on Card ID */}
                <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
                  {/* CARD: payables_month */}
                  {selectedDashboardDetail.id === 'payables_month' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe', marginBottom: '1rem', color: '#1e40af', fontSize: '0.875rem' }}>
                        <strong>Contas Pendentes do Mês ({selectedDashboardMonth > 0 ? MONTH_NAMES[selectedDashboardMonth - 1].full : 'Ano Todo'}/{selectedDashboardYear}):</strong> Total de <strong>R$ {pendingPayablesSelectedMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong> em {pendingPayablesSelectedMonthList.length} conta(s) em aberto.
                      </div>
                      <table style={styles.table}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc' }}>
                            <th style={styles.th}>Fornecedor</th>
                            <th style={styles.th}>Categoria</th>
                            <th style={styles.th}>Vencimento</th>
                            <th style={styles.th}>Valor</th>
                            <th style={styles.th}>Status</th>
                            <th style={styles.th}>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pendingPayablesSelectedMonthList
                            .filter(p => (p.supplier || '').toLowerCase().includes(detailFilter.toLowerCase()) || (p.category || '').toLowerCase().includes(detailFilter.toLowerCase()))
                            .map(p => {
                              const amt = parseFloat(p.amount) || 0;
                              const paid = parseFloat(p.amountPaid) || 0;
                              const due = Math.max(0, amt - paid);
                              return (
                                <tr key={p.id} style={styles.tr}>
                                  <td style={styles.td}><strong>{p.supplier}</strong></td>
                                  <td style={styles.td}>{p.category}</td>
                                  <td style={styles.td}>{p.dueDate ? p.dueDate.split('-').reverse().join('/') : '-'}</td>
                                  <td style={{ ...styles.td, fontWeight: '700' }}>R$ {due.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                  <td style={styles.td}>
                                    <span style={{
                                      backgroundColor: p.dueDate < todayStr ? '#fee2e2' : '#e0f2fe',
                                      color: p.dueDate < todayStr ? '#991b1b' : '#0369a1',
                                      padding: '0.2rem 0.5rem',
                                      borderRadius: '4px',
                                      fontSize: '0.75rem',
                                      fontWeight: '700'
                                    }}>
                                      {p.dueDate < todayStr ? '⚠️ Vencido' : '⏳ A Vencer'}
                                    </span>
                                  </td>
                                  <td style={styles.td}>
                                    <button
                                      onClick={() => {
                                        setSelectedDashboardDetail(null);
                                        setActiveTab('payable');
                                        openPartialPaymentModal(p, due);
                                      }}
                                      style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer' }}
                                    >
                                      Baixar
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* CARD: overdue_current_month */}
                  {selectedDashboardDetail.id === 'overdue_current_month' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', marginBottom: '1rem', color: '#991b1b', fontSize: '0.875rem' }}>
                        <strong>Vencidos no Mês ({selectedDashboardMonth > 0 ? MONTH_NAMES[selectedDashboardMonth - 1].full : 'Ano'}/{selectedDashboardYear}):</strong> {overdueSelectedMonthList.length} conta(s) vencida(s) totalizando <strong>R$ {totalOverdueSelectedMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong> em aberto.
                      </div>
                      <table style={styles.table}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc' }}>
                            <th style={styles.th}>Fornecedor</th>
                            <th style={styles.th}>Vencimento</th>
                            <th style={styles.th}>Valor</th>
                            <th style={styles.th}>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overdueSelectedMonthList
                            .filter(p => (p.supplier || '').toLowerCase().includes(detailFilter.toLowerCase()))
                            .map(p => {
                              const amt = parseFloat(p.amount) || 0;
                              const paid = parseFloat(p.amountPaid) || 0;
                              const due = Math.max(0, amt - paid);
                              return (
                                <tr key={p.id} style={styles.tr}>
                                  <td style={styles.td}><strong>{p.supplier}</strong></td>
                                  <td style={{ ...styles.td, color: '#ef4444', fontWeight: '700' }}>{p.dueDate?.split('-').reverse().join('/')}</td>
                                  <td style={{ ...styles.td, fontWeight: '700', color: '#ef4444' }}>R$ {due.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                  <td style={styles.td}>
                                    <button
                                      onClick={() => {
                                        setSelectedDashboardDetail(null);
                                        setActiveTab('payable');
                                        openPartialPaymentModal(p, due);
                                      }}
                                      style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer' }}
                                    >
                                      Baixar
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* CARD: overdue_prev_month */}
                  {selectedDashboardDetail.id === 'overdue_prev_month' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '1rem', color: '#92400e', fontSize: '0.875rem' }}>
                        <strong>Pendências do Mês Anterior ({MONTH_NAMES[prevMonthVal - 1].full}/{prevYearVal}):</strong> {overduePrevMonthList.length} conta(s) não quitadas no mês anterior, totalizando <strong>R$ {totalOverduePrevMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>.
                      </div>
                      <table style={styles.table}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc' }}>
                            <th style={styles.th}>Fornecedor</th>
                            <th style={styles.th}>Vencimento</th>
                            <th style={styles.th}>Valor</th>
                            <th style={styles.th}>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overduePrevMonthList
                            .filter(p => (p.supplier || '').toLowerCase().includes(detailFilter.toLowerCase()))
                            .map(p => {
                              const amt = parseFloat(p.amount) || 0;
                              const paid = parseFloat(p.amountPaid) || 0;
                              const due = Math.max(0, amt - paid);
                              return (
                                <tr key={p.id} style={styles.tr}>
                                  <td style={styles.td}><strong>{p.supplier}</strong></td>
                                  <td style={{ ...styles.td, color: '#f59e0b', fontWeight: '700' }}>{p.dueDate?.split('-').reverse().join('/')}</td>
                                  <td style={{ ...styles.td, fontWeight: '700', color: '#b45309' }}>R$ {due.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                  <td style={styles.td}>
                                    <button
                                      onClick={() => {
                                        setSelectedDashboardDetail(null);
                                        setActiveTab('payable');
                                        openPartialPaymentModal(p, due);
                                      }}
                                      style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer' }}
                                    >
                                      Baixar
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* CARD: payables_7days */}
                  {selectedDashboardDetail.id === 'payables_7days' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '1rem', color: '#92400e', fontSize: '0.875rem' }}>
                        <strong>Resumo:</strong> {payables7DaysList.length} conta(s) a vencer nos próximos 7 dias, somando <strong>R$ {totalPayables7Days.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>.
                      </div>
                      <table style={styles.table}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc' }}>
                            <th style={styles.th}>Fornecedor</th>
                            <th style={styles.th}>Categoria</th>
                            <th style={styles.th}>Vencimento</th>
                            <th style={styles.th}>Valor (R$)</th>
                            <th style={styles.th}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payables7DaysList
                            .filter(p => (p.supplier || '').toLowerCase().includes(detailFilter.toLowerCase()))
                            .map(p => (
                              <tr key={p.id} style={styles.tr}>
                                <td style={styles.td}><strong>{p.supplier}</strong></td>
                                <td style={styles.td}>{p.category}</td>
                                <td style={styles.td}>{p.dueDate ? p.dueDate.split('-').reverse().join('/') : '-'}</td>
                                <td style={{ ...styles.td, fontWeight: '700' }}>R$ {(parseFloat(p.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                <td style={styles.td}>
                                  <span style={{ backgroundColor: '#fef3c7', color: '#b45309', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '700' }}>
                                    {p.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* CARD: payables_15days */}
                  {selectedDashboardDetail.id === 'payables_15days' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe', marginBottom: '1rem', color: '#1e40af', fontSize: '0.875rem' }}>
                        <strong>Resumo:</strong> {payables15DaysList.length} conta(s) a vencer nos próximos 15 dias, totalizando <strong>R$ {totalPayables15Days.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>.
                      </div>
                      <table style={styles.table}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc' }}>
                            <th style={styles.th}>Fornecedor</th>
                            <th style={styles.th}>Categoria</th>
                            <th style={styles.th}>Vencimento</th>
                            <th style={styles.th}>Valor (R$)</th>
                            <th style={styles.th}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payables15DaysList
                            .filter(p => (p.supplier || '').toLowerCase().includes(detailFilter.toLowerCase()))
                            .map(p => (
                              <tr key={p.id} style={styles.tr}>
                                <td style={styles.td}><strong>{p.supplier}</strong></td>
                                <td style={styles.td}>{p.category}</td>
                                <td style={styles.td}>{p.dueDate ? p.dueDate.split('-').reverse().join('/') : '-'}</td>
                                <td style={{ ...styles.td, fontWeight: '700' }}>R$ {(parseFloat(p.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                <td style={styles.td}>
                                  <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '700' }}>
                                    {p.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* CARD: receivables_today */}
                  {selectedDashboardDetail.id === 'receivables_today' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', marginBottom: '1rem', color: '#166534', fontSize: '0.875rem' }}>
                        <strong>Resumo:</strong> Contas a receber previstas para HOJE no valor total de <strong>R$ {totalReceivablesToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>. Já recebidos: <strong>R$ {receivedToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>.
                      </div>
                      <table style={styles.table}>
                        <thead>
                          <tr style={{ backgroundColor: 'var(--surface-muted, #f8fafc)' }}>
                            <th style={styles.th}>Cliente</th>
                            <th style={styles.th}>Categoria</th>
                            <th style={styles.th}>Documento</th>
                            <th style={styles.th}>Valor</th>
                            <th style={styles.th}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {receivablesToday
                            .filter(r => (r.client || '').toLowerCase().includes(detailFilter.toLowerCase()))
                            .map(r => (
                              <tr key={r.id} style={styles.tr}>
                                <td style={styles.td}><strong>{r.client}</strong></td>
                                <td style={styles.td}>{r.category}</td>
                                <td style={styles.td}>{r.invoiceNumber || '-'}</td>
                                <td style={{ ...styles.td, fontWeight: '700' }}>R$ {(parseFloat(r.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                <td style={styles.td}>
                                  <span style={{ backgroundColor: isItemPaid(r) ? '#dcfce7' : '#fee2e2', color: isItemPaid(r) ? '#166534' : '#991b1b', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '700' }}>
                                    {isItemPaid(r) ? '✓ Recebido' : '⏳ Pendente'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* CARD: cash_flow_summary */}
                  {selectedDashboardDetail.id === 'cash_flow_summary' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe', marginBottom: '1rem', color: '#1e40af', fontSize: '0.875rem' }}>
                        <strong>Extrato Realizado:</strong> Saldo líquido de <strong>R$ {realizedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong> (Total Entradas Quitadas: R$ {totalReceivedRealized.toLocaleString('pt-BR')} | Total Saídas Quitadas: R$ {totalPaidRealized.toLocaleString('pt-BR')}).
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                          <h4 style={{ margin: '0 0 0.5rem 0', color: '#166534' }}>🟢 Entradas Quitadas (Recebidas)</h4>
                          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.85rem' }}>
                            {currentReceivableList.filter(r => isItemPaid(r)).slice(0, 10).map(r => (
                              <li key={r.id} style={{ padding: '0.35rem 0', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
                                <span>{r.client}</span>
                                <strong>R$ {(parseFloat(r.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 style={{ margin: '0 0 0.5rem 0', color: '#991b1b' }}>🔴 Saídas Quitadas (Pagas)</h4>
                          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.85rem' }}>
                            {currentPayableList.filter(p => isItemPaid(p)).slice(0, 10).map(p => (
                              <li key={p.id} style={{ padding: '0.35rem 0', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
                                <span>{p.supplier}</span>
                                <strong>R$ {(parseFloat(p.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* CARD: overdue_alerts */}
                  {selectedDashboardDetail.id === 'overdue_alerts' && (
                    <div>
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '1rem', color: '#92400e', fontSize: '0.875rem' }}>
                        <strong>Alerta de Cobrança:</strong> {overduePayables.length} despesa(s) atrasada(s) e {overdueReceivables.length} receita(s) em atraso, somando <strong>R$ {totalOverdueAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>.
                      </div>
                      <h4 style={{ margin: '0 0 0.5rem 0', color: '#ef4444' }}>🔴 Despesas em Atraso (Pagar)</h4>
                      <table style={styles.table}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc' }}>
                            <th style={styles.th}>Fornecedor</th>
                            <th style={styles.th}>Vencimento</th>
                            <th style={styles.th}>Valor (R$)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overduePayables.map(p => (
                            <tr key={p.id} style={styles.tr}>
                              <td style={styles.td}><strong>{p.supplier}</strong></td>
                              <td style={{ ...styles.td, color: '#ef4444', fontWeight: '700' }}>{p.dueDate?.split('-').reverse().join('/')}</td>
                              <td style={{ ...styles.td, fontWeight: '700' }}>R$ {(parseFloat(p.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* CARD: cost_distribution */}
                  {selectedDashboardDetail.id === 'cost_distribution' && (() => {
                    const activeGroup = selectedCostDistributionKey !== 'ALL'
                      ? costCenterDistribution.byKey[selectedCostDistributionKey]
                      : null;
                    const baseItems = activeGroup ? activeGroup.items : currentPayableList;
                    const term = detailFilter.trim().toLowerCase();
                    const visibleItems = baseItems.filter(p => {
                      if (!term) return true;
                      const cc = costCenters.find(c => c.id === p.costCenterId);
                      const haystack = [
                        p.supplier,
                        p.cnpj,
                        p.invoiceNumber,
                        p.description,
                        p.category,
                        cc ? `${cc.code} ${cc.name}` : '',
                        p.dueDate
                      ].filter(Boolean).join(' ').toLowerCase();
                      return haystack.includes(term);
                    });
                    const visibleTotal = visibleItems.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
                    const percOfAll = ((visibleTotal / (totalPayables || 1)) * 100).toFixed(1);

                    return (
                      <div>
                        {/* Banner Resumo do Centro Selecionado */}
                        <div style={{
                          padding: '0.85rem 1rem',
                          backgroundColor: '#eff6ff',
                          borderRadius: '8px',
                          border: '1px solid #bfdbfe',
                          marginBottom: '0.85rem',
                          color: '#1e3a8a',
                          fontSize: '0.875rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.75rem'
                        }}>
                          <div>
                            <strong>{activeGroup ? activeGroup.label : 'Todos os Centros de Custo'}:</strong>{' '}
                            {visibleItems.length} título(s) somando{' '}
                            <strong>R$ {visibleTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>{' '}
                            ({percOfAll}% do total)
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#1e40af' }}>Centro</label>
                            <select
                              value={selectedCostDistributionKey}
                              onChange={e => setSelectedCostDistributionKey(e.target.value)}
                              style={{
                                padding: '0.35rem 0.6rem',
                                borderRadius: '6px',
                                border: '1px solid #93c5fd',
                                backgroundColor: '#ffffff',
                                fontSize: '0.8rem',
                                fontWeight: '600',
                                color: '#0f172a',
                                maxWidth: '320px'
                              }}
                            >
                              <option value="ALL">Todos ({currentPayableList.length})</option>
                              {costCenterDistribution.groups.map(g => (
                                <option key={g.key} value={g.key}>
                                  {g.label} ({g.count}) — R$ {g.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Atalhos clicáveis por Centro */}
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                          <button
                            type="button"
                            onClick={() => setSelectedCostDistributionKey('ALL')}
                            style={{
                              padding: '0.25rem 0.6rem',
                              borderRadius: '999px',
                              border: selectedCostDistributionKey === 'ALL' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                              backgroundColor: selectedCostDistributionKey === 'ALL' ? '#2563eb' : '#f8fafc',
                              color: selectedCostDistributionKey === 'ALL' ? '#ffffff' : '#334155',
                              fontSize: '0.73rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            Todos ({currentPayableList.length})
                          </button>
                          {costCenterDistribution.groups.map(g => {
                            const isActive = selectedCostDistributionKey === g.key;
                            return (
                              <button
                                key={g.key}
                                type="button"
                                onClick={() => setSelectedCostDistributionKey(g.key)}
                                style={{
                                  padding: '0.25rem 0.6rem',
                                  borderRadius: '999px',
                                  border: isActive ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                  backgroundColor: isActive ? '#2563eb' : '#f8fafc',
                                  color: isActive ? '#ffffff' : '#334155',
                                  fontSize: '0.73rem',
                                  fontWeight: '600',
                                  cursor: 'pointer'
                                }}
                                title={`${g.label}: R$ ${g.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                              >
                                {g.code ? `${g.code} · ` : ''}{g.name.length > 26 ? `${g.name.slice(0, 26)}…` : g.name} ({g.count})
                              </button>
                            );
                          })}
                        </div>

                        {visibleItems.length === 0 ? (
                          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
                            Nenhum título de Contas a Pagar encontrado para este filtro.
                          </div>
                        ) : (
                          <table style={styles.table}>
                            <thead>
                              <tr style={{ backgroundColor: '#f8fafc' }}>
                                <th style={styles.th}>Fornecedor</th>
                                <th style={styles.th}>Categoria</th>
                                <th style={styles.th}>Centro</th>
                                <th style={styles.th}>Vencimento</th>
                                <th style={styles.th}>Valor</th>
                                <th style={styles.th}>Status</th>
                                <th style={styles.th}>Ações</th>
                              </tr>
                            </thead>
                            <tbody>
                              {visibleItems.map(p => {
                                const amt = parseFloat(p.amount) || 0;
                                const paid = parseFloat(p.amountPaid) || 0;
                                const dueBalance = Math.max(0, amt - paid);
                                const isPaid = isItemPaid(p) || dueBalance <= 0;
                                const isOverdue = !isPaid && p.dueDate && p.dueDate < todayStr;

                                return (
                                  <tr key={p.id} style={styles.tr}>
                                    <td style={styles.td}>
                                      <div style={{ fontWeight: '700', color: '#0f172a' }}>{p.supplier || '-'}</div>
                                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                        {p.cnpj ? p.cnpj : 'Sem CNPJ'}
                                        {p.invoiceNumber ? ` · NF ${p.invoiceNumber}` : ''}
                                        {p.description ? ` · ${p.description}` : ''}
                                      </div>
                                    </td>
                                    <td style={{ ...styles.td, fontSize: '0.78rem', color: '#475569' }}>
                                      {p.category || '-'}
                                    </td>
                                    <td style={styles.td}>
                                      <select
                                        value={p.costCenterId || ''}
                                        disabled={reclassifyingPayableId === p.id}
                                        onChange={e => handleReclassifyPayableCostCenter(p, e.target.value)}
                                        title="Alterar classificação de Centro de Custo"
                                        style={{
                                          padding: '0.28rem 0.4rem',
                                          borderRadius: '6px',
                                          border: p.costCenterId ? '1px solid #cbd5e1' : '1px solid #f59e0b',
                                          backgroundColor: p.costCenterId ? '#ffffff' : '#fffbeb',
                                          fontSize: '0.76rem',
                                          fontWeight: '600',
                                          color: '#0f172a',
                                          maxWidth: '220px'
                                        }}
                                      >
                                        <option value="">Sem centro</option>
                                        {costCenters.map(cc => (
                                          <option key={cc.id} value={cc.id}>
                                            {cc.code} - {cc.name}
                                          </option>
                                        ))}
                                      </select>
                                    </td>
                                    <td style={{ ...styles.td, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                                      {p.dueDate ? p.dueDate.split('-').reverse().join('/') : '-'}
                                    </td>
                                    <td style={{ ...styles.td, fontWeight: '700', whiteSpace: 'nowrap' }}>
                                      R$ {amt.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                    </td>
                                    <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>
                                      <span style={{
                                        backgroundColor: isPaid ? '#dcfce7' : (isOverdue ? '#fee2e2' : '#e0f2fe'),
                                        color: isPaid ? '#166534' : (isOverdue ? '#991b1b' : '#0369a1'),
                                        padding: '0.2rem 0.5rem',
                                        borderRadius: '4px',
                                        fontSize: '0.72rem',
                                        fontWeight: '700'
                                      }}>
                                        {isPaid ? 'Pago' : (isOverdue ? 'Vencido' : 'Pendente')}
                                      </span>
                                    </td>
                                    <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>
                                      <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedDashboardDetail(null);
                                            setActiveTab('payable');
                                            setEditingPayable({ ...p, amount: String(p.amount) });
                                            setShowAddPayable(false);
                                          }}
                                          style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', color: '#334155', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                                          title="Abrir formulário completo para editar classificação"
                                        >
                                          <Edit size={12} />
                                          <span>Editar</span>
                                        </button>
                                        {!isPaid && dueBalance > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSelectedDashboardDetail(null);
                                              setActiveTab('payable');
                                              openPartialPaymentModal(p, dueBalance);
                                            }}
                                            style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                                          >
                                            Baixar
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    );
                  })()}

                  {/* GENERIC FALLBACK FOR OTHER CARDS */}
                  {['cash_flow_bar', 'ebitda', 'apac_glosa'].includes(selectedDashboardDetail.id) && (
                    <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      <h4>📊 Consolidação Gerencial do Indicador</h4>
                      <p>Este card apresenta a consolidação acumulada de métricas do sistema financeiro e de auditoria da clínica.</p>
                      <ul>
                        <li><strong>Contas a Receber Totais:</strong> R$ {totalReceivables.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</li>
                        <li><strong>Contas a Pagar Totais:</strong> R$ {totalPayables.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</li>
                        <li><strong>Diferença de Caixa Projetada:</strong> R$ {ebitdaProjected.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</li>
                      </ul>
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', backgroundColor: '#f8fafc' }}>
                  <button onClick={() => setSelectedDashboardDetail(null)} style={styles.btnSecondary}>
                    Fechar Detalhamento
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Accounts Payable (Contas a Pagar) View */}
      {activeTab === 'payable' && (
        <div style={styles.tabContent}>
          {/* Actions Bar & Combined Filter Bar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
            {/* Top row: Status badges & primary action buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              {/* Status Badges */}
              <div style={styles.filtersGroup}>
                <button 
                  type="button"
                  onClick={() => setPayableFilter('Todos')}
                  style={{ ...styles.filterBadge, ...(payableFilter === 'Todos' ? styles.filterBadgeActive : {}) }}
                >
                  Todos ({totalPayablesCount})
                </button>
                <button 
                  type="button"
                  onClick={() => setPayableFilter('Pendente')}
                  style={{ ...styles.filterBadge, ...(payableFilter === 'Pendente' ? styles.filterBadgeActive : {}) }}
                >
                  Pendente ({pendingPayablesCount})
                </button>
                <button 
                  type="button"
                  onClick={() => setPayableFilter('Pago')}
                  style={{ ...styles.filterBadge, ...(payableFilter === 'Pago' ? styles.filterBadgeActive : {}) }}
                >
                  Pago ({paidPayablesCount})
                </button>
                {overduePayablesCount > 0 && (
                  <button 
                    type="button"
                    onClick={() => setPayableFilter('Atrasado')}
                    style={{ 
                      ...styles.filterBadge, 
                      ...(payableFilter === 'Atrasado' ? { backgroundColor: '#ef4444', borderColor: '#ef4444', color: '#fff' } : { color: '#dc2626', borderColor: '#fecaca', backgroundColor: '#fef2f2' }) 
                    }}
                  >
                    Atrasado ({overduePayablesCount})
                  </button>
                )}
              </div>

              {/* Right actions: Density + Aux Buttons + Nova Despesa */}
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                {/* Linhas Density */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', backgroundColor: 'var(--bg-secondary)', padding: '0.2rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0 0.3rem', fontWeight: '600' }}>Linhas:</span>
                  <button
                    type="button"
                    onClick={() => handleSetPayableDensity('compacta')}
                    style={{
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: payableRowDensity === 'compacta' ? '700' : '500',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: payableRowDensity === 'compacta' ? 'var(--bg-card)' : 'transparent',
                      color: payableRowDensity === 'compacta' ? '#10b981' : 'var(--text-muted)',
                      boxShadow: payableRowDensity === 'compacta' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                    title="Modo Compacto (Padrão): exibe mais registros por página"
                  >
                    <Sliders size={12} />
                    <span>Compacta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPayableDensity('normal')}
                    style={{
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: payableRowDensity === 'normal' ? '700' : '500',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: payableRowDensity === 'normal' ? 'var(--bg-card)' : 'transparent',
                      color: payableRowDensity === 'normal' ? '#10b981' : 'var(--text-muted)',
                      boxShadow: payableRowDensity === 'normal' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                    title="Modo Normal: espaçamento padrão"
                  >
                    <Layers size={12} />
                    <span>Normal</span>
                  </button>
                </div>

                {financeButtonsConfig.remessaPayable && (
                  <button 
                    type="button"
                    onClick={() => setShowCnabModal(true)}
                    style={{
                      ...styles.btnSecondary,
                      backgroundColor: '#f0f9ff',
                      color: '#0284c7',
                      border: '1px solid #bae6fd',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontWeight: '700',
                      padding: '0.45rem 0.75rem',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                    title="Gerar arquivo de remessa Sicoob CNAB 240 para pagamento de boletos"
                  >
                    <FileSpreadsheet size={15} />
                    <span>Remessa</span>
                  </button>
                )}
                {financeButtonsConfig.syncStockPayable && (
                  <button 
                    type="button"
                    onClick={handleSyncStockInvoices}
                    disabled={isSyncingStock}
                    style={{
                      ...styles.btnSecondary,
                      backgroundColor: 'rgba(16,185,129,0.08)',
                      color: '#059669',
                      border: '1px solid rgba(16,185,129,0.25)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontWeight: '700',
                      padding: '0.45rem 0.75rem',
                      borderRadius: '6px',
                      cursor: isSyncingStock ? 'not-allowed' : 'pointer'
                    }}
                    title="Sincronizar notas fiscais cadastradas no estoque diretamente no Contas a Pagar"
                  >
                    <Boxes size={15} />
                    <span>{isSyncingStock ? 'Sincronizando...' : 'Estoque'}</span>
                  </button>
                )}
                <button 
                  type="button"
                  onClick={() => {
                    setEditingPayable(null);
                    setPayableCnpjStatus(null);
                    setShowAddPayable(!showAddPayable);
                  }} 
                  style={styles.btnPrimary}
                >
                  <Plus size={14} />
                  <span>Despesa</span>
                </button>
              </div>
            </div>

            {/* Combined Filters Row: Text search + Date range + Quick presets + Clear button */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              backgroundColor: 'var(--bg-card, #ffffff)',
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color, #e2e8f0)',
              flexWrap: 'wrap'
            }}>
              {/* Text Search Input */}
              <div style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                flex: '1 1 240px',
                minWidth: '220px'
              }}>
                <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.65rem', pointerEvents: 'none' }} />
                <input 
                  type="text"
                  value={payableSearchText}
                  onChange={e => setPayableSearchText(e.target.value)}
                  placeholder="Buscar fornecedor, nota, boleto, descrição..."
                  style={{
                    width: '100%',
                    padding: '0.45rem 2rem 0.45rem 2.1rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.825rem',
                    outline: 'none',
                    backgroundColor: 'var(--bg-secondary, #f8fafc)',
                    color: 'var(--text-primary)'
                  }}
                />
                {payableSearchText && (
                  <button 
                    type="button"
                    onClick={() => setPayableSearchText('')}
                    style={{ position: 'absolute', right: '0.5rem', border: 'none', background: 'none', cursor: 'pointer', padding: '0.2rem', color: 'var(--text-muted)' }}
                    title="Limpar busca"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Period Date Range: Início & Fim */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Início:</span>
                <input 
                  type="date"
                  value={payableStartDate}
                  onChange={e => {
                    setPayableStartDate(e.target.value);
                    setPayableMonthFilter('');
                  }}
                  style={{
                    padding: '0.38rem 0.5rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.8rem',
                    backgroundColor: 'var(--bg-secondary, #f8fafc)',
                    color: 'var(--text-primary)',
                    outline: 'none'
                  }}
                  title="Data de Vencimento Inicial"
                />
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Fim:</span>
                <input 
                  type="date"
                  value={payableEndDate}
                  onChange={e => {
                    setPayableEndDate(e.target.value);
                    setPayableMonthFilter('');
                  }}
                  style={{
                    padding: '0.38rem 0.5rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.8rem',
                    backgroundColor: 'var(--bg-secondary, #f8fafc)',
                    color: 'var(--text-primary)',
                    outline: 'none'
                  }}
                  title="Data de Vencimento Final"
                />

                {/* Quick Period Presets */}
                <button
                  type="button"
                  onClick={() => handleSetPayablePeriodPreset('currentMonth')}
                  style={{
                    padding: '0.35rem 0.55rem',
                    fontSize: '0.75rem',
                    borderRadius: '5px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                  title="Definir período para o mês atual"
                >
                  Mês
                </button>
                <button
                  type="button"
                  onClick={() => handleSetPayablePeriodPreset('next30')}
                  style={{
                    padding: '0.35rem 0.55rem',
                    fontSize: '0.75rem',
                    borderRadius: '5px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                  title="Próximos 30 dias"
                >
                  30d
                </button>
              </div>

              {/* Clear Filters Button (shown when any filter is active) */}
              {(payableSearchText || payableStartDate || payableEndDate || payableMonthFilter || payableFilter !== 'Todos') && (
                <button
                  type="button"
                  onClick={handleClearPayableFilters}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.38rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #fecaca',
                    backgroundColor: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                  title="Limpar todos os filtros e mostrar tudo"
                >
                  <RotateCcw size={12} />
                  <span>Limpar</span>
                </button>
              )}
            </div>

            {/* Filtered Results Summary Bar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.35rem 0.5rem',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              flexWrap: 'wrap',
              gap: '0.5rem'
            }}>
              <div>
                <span>Exibindo <strong>{filteredPayables.length}</strong> de <strong>{totalPayablesCount}</strong> títulos</span>
                {(payableSearchText || payableStartDate || payableEndDate || payableMonthFilter || payableFilter !== 'Todos') && (
                  <span style={{ color: '#0284c7', marginLeft: '0.5rem', fontWeight: '600' }}>
                    (Filtros combinados ativos)
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <span>Total: <strong style={{ color: 'var(--text-primary)' }}>R$ {filteredPayableTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                <span>Pago: <strong style={{ color: '#059669' }}>R$ {filteredPayablePaidTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                <span>Saldo: <strong style={{ color: '#dc2626' }}>R$ {(filteredPayableTotal - filteredPayablePaidTotal).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
              </div>
            </div>
          </div>

          {/* Add / Edit Payable Form */}
          {(showAddPayable || editingPayable) && (
            <form onSubmit={handleSavePayable} style={styles.formContainer}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>
                  {editingPayable ? '✏️ Editar Lançamento - Contas a Pagar' : '➕ Novo Lançamento - Contas a Pagar'}
                </h4>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowAddPayable(false);
                    setEditingPayable(null);
                    setPayableCnpjStatus(null);
                  }} 
                  style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                >
                  <X size={18} color="var(--text-secondary)" />
                </button>
              </div>

              <div style={styles.formGrid}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>CNPJ</label>
                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      list="suppliers-cnpj-datalist"
                      value={editingPayable ? (editingPayable.cnpj || '') : (newPayable.cnpj || '')}
                      onChange={e => {
                        const masked = formatCnpjMask(e.target.value);
                        const digits = masked.replace(/\D/g, '');
                        setPayableCnpjStatus(null);
                        applyPayablePatch({ cnpj: masked });
                        if (digits.length === 14) {
                          handlePayableCnpjLookup(masked, false);
                        }
                      }}
                      placeholder="00.000.000/0000-00"
                      maxLength={18}
                      style={{ ...styles.input, flex: 1 }}
                    />
                    <button
                      type="button"
                      disabled={payableCnpjSearching}
                      onClick={() => handlePayableCnpjLookup(editingPayable ? editingPayable.cnpj : newPayable.cnpj, true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.52rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#f8fafc',
                        color: '#334155',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        cursor: payableCnpjSearching ? 'wait' : 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                      title="Procurar fornecedor pelo CNPJ"
                    >
                      <Search size={14} />
                      <span>{payableCnpjSearching ? '...' : 'Buscar'}</span>
                    </button>
                  </div>
                  <datalist id="suppliers-cnpj-datalist">
                    {suppliersList
                      .filter(s => s.cnpj)
                      .map((s, idx) => (
                        <option key={s.id || idx} value={formatCnpjMask(s.cnpj)}>
                          {s.name}
                        </option>
                      ))}
                  </datalist>
                  {payableCnpjStatus && (
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: '600',
                      color: payableCnpjStatus.type === 'success' ? '#059669' : payableCnpjStatus.type === 'error' ? '#dc2626' : '#64748b'
                    }}>
                      {payableCnpjStatus.text}
                    </span>
                  )}
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Fornecedor</label>
                  <input 
                    type="text" 
                    list="suppliers-payable-datalist"
                    value={editingPayable ? editingPayable.supplier : newPayable.supplier} 
                    onChange={e => {
                      const val = e.target.value;
                      const matched = findSupplierByName(val);
                      const patch = matched?.cnpj
                        ? { supplier: val, cnpj: formatCnpjMask(matched.cnpj) }
                        : { supplier: val };
                      applyPayablePatch(patch);
                    }} 
                    placeholder="Nome do fornecedor"
                    style={styles.input} 
                    required 
                  />
                  <datalist id="suppliers-payable-datalist">
                    {suppliersList.map((s, idx) => (
                      <option key={s.id || idx} value={s.name}>
                        {s.cnpj ? `${s.cnpj}${s.city ? ' - ' + s.city : ''}` : (s.fantasia || '')}
                      </option>
                    ))}
                  </datalist>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Valor</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={editingPayable ? editingPayable.amount : newPayable.amount} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, amount: e.target.value });
                      else setNewPayable({ ...newPayable, amount: e.target.value });
                    }} 
                    placeholder="0,00"
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Vencimento</label>
                  <input 
                    type="date" 
                    value={editingPayable ? editingPayable.dueDate : newPayable.dueDate} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, dueDate: e.target.value });
                      else setNewPayable({ ...newPayable, dueDate: e.target.value });
                    }} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Categoria</label>
                  <select 
                    value={editingPayable ? editingPayable.category : newPayable.category} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, category: e.target.value });
                      else setNewPayable({ ...newPayable, category: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    {EXPENSE_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Centro</label>
                  <select 
                    value={editingPayable ? (editingPayable.costCenterId || '1.1') : (newPayable.costCenterId || '1.1')} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, costCenterId: e.target.value });
                      else setNewPayable({ ...newPayable, costCenterId: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    {costCenters.map(cc => (
                      <option key={cc.id} value={cc.id}>{cc.code} - {cc.name}</option>
                    ))}
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Nota</label>
                  <input 
                    type="text" 
                    value={editingPayable ? (editingPayable.invoiceNumber || '') : newPayable.invoiceNumber} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, invoiceNumber: e.target.value });
                      else setNewPayable({ ...newPayable, invoiceNumber: e.target.value });
                    }} 
                    placeholder="Ex: NF-98421"
                    style={styles.input} 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Pagamento</label>
                  <select 
                    value={editingPayable ? (editingPayable.paymentMethod || 'PIX') : newPayable.paymentMethod} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, paymentMethod: e.target.value });
                      else setNewPayable({ ...newPayable, paymentMethod: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    <option value="PIX">PIX</option>
                    <option value="Boleto Bancário">Boleto</option>
                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                    <option value="Cartão de Débito">Cartão de Débito</option>
                    <option value="Transferência">Transferência (TED)</option>
                    <option value="Dinheiro">Dinheiro</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Banco</label>
                  <select 
                    value={editingPayable ? (editingPayable.bankAccount || 'Sicoob') : newPayable.bankAccount} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, bankAccount: e.target.value });
                      else setNewPayable({ ...newPayable, bankAccount: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    {BANK_OPTIONS.map(b => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Tipo</label>
                  <select 
                    value={editingPayable ? (editingPayable.natureType || 'Custo Variável / Operacional') : newPayable.natureType} 
                    onChange={e => {
                      if (editingPayable) setEditingPayable({ ...editingPayable, natureType: e.target.value });
                      else setNewPayable({ ...newPayable, natureType: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    <option value="Custo Variável / Operacional">Variável (Insumos/Materiais)</option>
                    <option value="Custo Fixo Recorrente">Fixo (Aluguel/Folha/TI)</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Filial</label>
                  <select 
                    value={editingPayable ? (editingPayable.unitId || 'betim') : (newPayable.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId))} 
                    onChange={e => {
                      const uId = e.target.value;
                      const uName = uId === 'taguatinga' ? 'Taguatinga' : 'Betim';
                      if (editingPayable) setEditingPayable({ ...editingPayable, unitId: uId, unit: uName });
                      else setNewPayable({ ...newPayable, unitId: uId, unit: uName });
                    }} 
                    style={styles.input}
                  >
                    <option value="betim">🏢 Unidade Betim - MG</option>
                    <option value="taguatinga">🏢 Unidade Taguatinga - DF</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Boleto</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                    <input
                      type="file"
                      id="manual-payable-boleto-input"
                      accept=".pdf,application/pdf,image/*"
                      onChange={handleManualBoletoUpload}
                      style={{ display: 'none' }}
                    />
                    <label
                      htmlFor="manual-payable-boleto-input"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.45rem 0.75rem',
                        backgroundColor: '#f0f9ff',
                        color: '#0369a1',
                        border: '1px solid #bae6fd',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      <Upload size={14} />
                      {manualBoletoLoading ? 'Lendo...' : (editingPayable?.boletoUrl || newPayable.boletoUrl ? 'Alterar' : 'Anexar')}
                    </label>
                    {(editingPayable?.boletoFileName || newPayable.boletoFileName) && (
                      <span style={{ fontSize: '0.75rem', color: '#166534', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }} title={editingPayable?.boletoFileName || newPayable.boletoFileName}>
                        ✓ {editingPayable?.boletoFileName || newPayable.boletoFileName}
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ ...styles.inputGroup, gridColumn: 'span 2' }}>
                  <label style={styles.label}>Código</label>
                  <input 
                    type="text" 
                    value={editingPayable ? (editingPayable.digitableLine || '') : (newPayable.digitableLine || '')} 
                    onChange={e => {
                      const val = normalizePaymentCode(e.target.value);
                      if (editingPayable) setEditingPayable({ ...editingPayable, digitableLine: val });
                      else setNewPayable({ ...newPayable, digitableLine: val });
                    }} 
                    placeholder="Linha digitável, PIX Copia e Cola ou Chave PIX"
                    style={{ ...styles.input, fontFamily: 'monospace', fontSize: '0.85rem' }} 
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowAddPayable(false);
                    setEditingPayable(null);
                    setPayableCnpjStatus(null);
                  }} 
                  style={styles.btnSecondary}
                >
                  Cancelar
                </button>
                <button type="submit" style={styles.btnSave}>
                  {editingPayable ? 'Salvar' : 'Adicionar'}
                </button>
              </div>
            </form>
          )}

          {/* Table list */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                {payableRowDensity === 'compacta' ? (
                  <tr>
                    {renderSortableHeader('Fornecedor', 'supplier', payableSort, setPayableSort, { compact: true })}
                    {renderSortableHeader('NF', 'invoiceNumber', payableSort, setPayableSort, { compact: true, tooltip: 'Nota', style: { width: '1%' } })}
                    {renderSortableHeader('Bol.', 'digitableLine', payableSort, setPayableSort, { compact: true, tooltip: 'Boleto', align: 'center', style: { width: '1%' } })}
                    {renderSortableHeader('P.', 'installmentInfo', payableSort, setPayableSort, { compact: true, tooltip: 'Parcela', align: 'center', style: { width: '1%' } })}
                    {renderSortableHeader('Centro', 'costCenterId', payableSort, setPayableSort, { compact: true })}
                    {renderSortableHeader('Venc.', 'dueDate', payableSort, setPayableSort, { compact: true, tooltip: 'Vencimento', style: { width: '1%' } })}
                    {renderSortableHeader('Valor', 'amount', payableSort, setPayableSort, { compact: true, tooltip: 'Devido', align: 'right', style: { width: '1%' } })}
                    {renderSortableHeader('Pago', 'amountPaid', payableSort, setPayableSort, { compact: true, tooltip: 'Pago', align: 'right', style: { width: '1%' } })}
                    {renderSortableHeader('Status', 'status', payableSort, setPayableSort, { compact: true, align: 'center', style: { width: '1%' } })}
                    <th style={{ ...styles.th, width: '1%', padding: '0.42rem 0.3rem', fontSize: '0.68rem', letterSpacing: '0.02em', position: 'sticky', right: 0, top: 0, backgroundColor: '#f8fafc', zIndex: 10, boxShadow: '-3px 0 6px rgba(0,0,0,0.05)', textAlign: 'right' }}>
                      Ações
                    </th>
                  </tr>
                ) : (
                  <tr>
                    {renderSortableHeader('Fornecedor', 'supplier', payableSort, setPayableSort)}
                    {renderSortableHeader('Nota', 'invoiceNumber', payableSort, setPayableSort)}
                    {renderSortableHeader('Boleto', 'digitableLine', payableSort, setPayableSort)}
                    {renderSortableHeader('Parcela', 'installmentInfo', payableSort, setPayableSort)}
                    {renderSortableHeader('Centro', 'costCenterId', payableSort, setPayableSort)}
                    {renderSortableHeader('Vencimento', 'dueDate', payableSort, setPayableSort)}
                    {renderSortableHeader('Devido', 'amount', payableSort, setPayableSort)}
                    {renderSortableHeader('Pago', 'amountPaid', payableSort, setPayableSort)}
                    {renderSortableHeader('Status', 'status', payableSort, setPayableSort)}
                    <th style={{ ...styles.th, padding: '0.75rem 1rem', position: 'sticky', right: 0, top: 0, backgroundColor: '#f8fafc', zIndex: 10, boxShadow: '-3px 0 6px rgba(0,0,0,0.05)' }}>
                      Ações
                    </th>
                  </tr>
                )}
              </thead>
              <tbody>
                {sortList(filteredPayables, payableSort).map(p => {
                  const amt = parseFloat(p.amount) || 0;
                  const paid = parseFloat(p.amountPaid) || 0;
                  const dueBalance = Math.max(0, amt - paid);
                  const isPaid = isItemPaid(p) || dueBalance <= 0;
                  const cc = costCenters.find(c => c.id === p.costCenterId);
                  const isCompact = payableRowDensity === 'compacta';
                  const cellPadding = isCompact ? '0.2rem 0.3rem' : '0.75rem 1rem';
                  const cellFontSize = isCompact ? '0.73rem' : '0.85rem';
                  const fullDueDateBr = p.dueDate ? p.dueDate.split('-').reverse().join('/') : '-';
                  const shortDueDateBr = p.dueDate && p.dueDate.length >= 10
                    ? `${p.dueDate.slice(8, 10)}/${p.dueDate.slice(5, 7)}/${p.dueDate.slice(2, 4)}`
                    : fullDueDateBr;
                  const isTaguatinga = p.unitId === 'taguatinga' || p.unit === 'Taguatinga';
                  const supplierTooltip = [
                    p.supplier,
                    isTaguatinga ? 'Filial: Taguatinga' : 'Filial: Betim',
                    p.paymentMethod ? `Pagamento: ${p.paymentMethod}` : '',
                    p.description || ''
                  ].filter(Boolean).join(' • ');

                  let statusBg = '#fee2e2';
                  let statusColor = '#991b1b';
                  let statusLabel = isCompact ? 'Atrasado' : (p.status || 'ATRASADO');
                  let statusTooltip = `Saldo: R$ ${dueBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

                  if (isPaid) {
                    statusBg = '#d1fae5';
                    statusColor = '#065f46';
                    statusLabel = isCompact ? 'Pago' : '✓ PAGO';
                    statusTooltip = `Quitado: R$ ${paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
                  } else if (p.status === 'PARCIAL' || (paid > 0 && dueBalance > 0)) {
                    statusBg = '#fef3c7';
                    statusColor = '#92400e';
                    statusLabel = isCompact ? 'Parcial' : `PARCIAL (R$ ${paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})`;
                    statusTooltip = `Pago: R$ ${paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | Saldo: R$ ${dueBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
                  } else if (p.status === 'A_VENCER' || (p.dueDate && p.dueDate >= todayStr)) {
                    statusBg = '#e0f2fe';
                    statusColor = '#0369a1';
                    statusLabel = isCompact ? 'A vencer' : '⏳ A VENCER';
                    statusTooltip = `Vencimento: ${fullDueDateBr}`;
                  }

                  return (
                    <tr key={p.id} style={{ ...styles.tr, height: isCompact ? '27px' : 'auto' }}>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, lineHeight: isCompact ? '1.15' : '1.3' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: isCompact ? '0.25rem' : '0.3rem', flexWrap: isCompact ? 'nowrap' : 'wrap' }}>
                          <strong
                            style={{ whiteSpace: isCompact ? 'nowrap' : 'normal', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: isCompact ? '185px' : 'none', display: 'inline-block' }}
                            title={supplierTooltip}
                          >
                            {p.supplier}
                          </strong>
                          {/* Badge de Filial (no compacto apenas em visão consolidada) */}
                          {(!isCompact || activeUnitId === 'all') && (
                            <span style={{ 
                              fontSize: '0.6rem', 
                              padding: '0.04rem 0.28rem', 
                              borderRadius: '3px', 
                              backgroundColor: isTaguatinga ? '#ecfdf5' : '#eef2ff', 
                              color: isTaguatinga ? '#065f46' : '#4338ca', 
                              fontWeight: '700', 
                              border: `1px solid ${isTaguatinga ? '#a7f3d0' : '#c7d2fe'}`, 
                              whiteSpace: 'nowrap' 
                            }}>
                              {isCompact ? (isTaguatinga ? 'TAG' : 'BTM') : (isTaguatinga ? 'Taguatinga' : 'Betim')}
                            </span>
                          )}
                          {!isCompact && p.paymentMethod && (
                            <span style={{ fontSize: '0.62rem', padding: '0.05rem 0.35rem', borderRadius: '3px', backgroundColor: '#f0fdf4', color: '#166534', fontWeight: '700', border: '1px solid #bbf7d0', whiteSpace: 'nowrap' }}>
                              💳 {p.paymentMethod}
                            </span>
                          )}
                          {!isCompact && p.purchaseId ? (
                            <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: '#e0f2fe', color: '#0369a1', fontWeight: '700' }}>
                              🛒 Compras
                            </span>
                          ) : (!isCompact && (p.origin === 'stock_invoice' || p.invoiceId)) ? (
                            <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(16,185,129,0.1)', color: '#059669', fontWeight: '700', border: '1px solid rgba(16,185,129,0.25)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <Boxes size={10} /> Estoque
                            </span>
                          ) : (!isCompact && p.invoiceNumber) ? (
                            <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#475569', fontWeight: '700' }}>
                              NF #{p.invoiceNumber}
                            </span>
                          ) : null}
                        </div>
                        {!isCompact && p.description && <div style={{ ...styles.subtext, marginTop: '0.15rem' }}>{p.description}</div>}
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap', width: isCompact ? '1%' : 'auto' }}>
                        {isCompact ? (
                          <span
                            style={{ fontWeight: '600', color: '#0f172a', display: 'inline-block', maxWidth: '72px', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'middle' }}
                            title={p.invoiceNumber ? `NF ${p.invoiceNumber}` : 'Sem nota'}
                          >
                            {p.invoiceNumber || '-'}
                          </span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#0f172a' }}>NF #{p.invoiceNumber || '-'}</span>
                          </div>
                        )}
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap', textAlign: isCompact ? 'center' : 'left', width: isCompact ? '1%' : 'auto' }}>
                        {isCompact ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                            {p.boletoUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewBoletoItem(p)}
                                style={{ padding: '0.18rem', backgroundColor: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd', borderRadius: '4px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                title="Visualizar Boleto"
                              >
                                <FileText size={12} />
                              </button>
                            )}
                            {p.digitableLine && (
                              <button
                                type="button"
                                onClick={() => {
                                  const isEmv = isPixCopyPaste(p.digitableLine);
                                  const isKey = isPixKeyCode(p.digitableLine);
                                  navigator.clipboard?.writeText(p.digitableLine);
                                  setCopiedToast(
                                    isEmv ? `PIX Copia e Cola copiado (${p.supplier})`
                                      : isKey ? `Chave PIX copiada (${p.supplier})`
                                      : `Código copiado (${p.supplier})`
                                  );
                                  setTimeout(() => setCopiedToast(''), 3000);
                                }}
                                style={{ padding: '0.18rem', backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', borderRadius: '4px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                title={
                                  isPixCopyPaste(p.digitableLine) ? 'Copiar PIX Copia e Cola'
                                    : isPixKeyCode(p.digitableLine) ? `Copiar Chave PIX: ${p.digitableLine}`
                                    : `Copiar Linha Digitável: ${p.digitableLine}`
                                }
                              >
                                <Copy size={12} />
                              </button>
                            )}
                            {!p.boletoUrl && !p.digitableLine && <span style={{ color: '#cbd5e1' }}>-</span>}
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {p.boletoUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewBoletoItem(p)}
                                style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem', backgroundColor: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd', borderRadius: '4px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}
                                title="Visualizar Boleto"
                              >
                                <FileText size={12} /> Boleto
                              </button>
                            )}
                            {p.digitableLine && (
                              <button
                                type="button"
                                onClick={() => {
                                  const isEmv = isPixCopyPaste(p.digitableLine);
                                  const isKey = isPixKeyCode(p.digitableLine);
                                  navigator.clipboard?.writeText(p.digitableLine);
                                  setCopiedToast(
                                    isEmv ? `PIX Copia e Cola copiado (${p.supplier})`
                                      : isKey ? `Chave PIX copiada (${p.supplier})`
                                      : `Código copiado (${p.supplier})`
                                  );
                                  setTimeout(() => setCopiedToast(''), 3000);
                                }}
                                style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem', backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', borderRadius: '4px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}
                                title={
                                  isPixCopyPaste(p.digitableLine) ? 'Copiar PIX Copia e Cola'
                                    : isPixKeyCode(p.digitableLine) ? `Copiar Chave PIX: ${p.digitableLine}`
                                    : `Copiar Linha Digitável: ${p.digitableLine}`
                                }
                              >
                                <Copy size={12} /> Copiar
                              </button>
                            )}
                            {!p.boletoUrl && !p.digitableLine && <span style={{ color: '#cbd5e1', fontSize: '0.75rem' }}>-</span>}
                          </div>
                        )}
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap', textAlign: isCompact ? 'center' : 'left', width: isCompact ? '1%' : 'auto' }}>
                        <span style={{ fontSize: isCompact ? '0.68rem' : '0.75rem', padding: isCompact ? '0.04rem 0.28rem' : '0.15rem 0.45rem', borderRadius: '4px', backgroundColor: '#f1f5f9', fontWeight: '700', color: '#334155' }} title={`Parcela ${p.installmentInfo || '1'}`}>
                          {p.installmentInfo || '1'}
                        </span>
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap' }}>
                        {isCompact ? (
                          <span
                            style={{ fontWeight: '700', color: '#047857', display: 'inline-block', maxWidth: '135px', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'middle' }}
                            title={cc ? `${cc.code} - ${cc.name}` : (p.category || 'Insumo Clínico')}
                          >
                            {cc ? `${cc.code} - ${cc.name}` : p.category || 'Insumo Clínico'}
                          </span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#047857' }}>
                              {cc ? `${cc.code} - ${cc.name}` : p.category || 'Insumo Clínico'}
                            </span>
                            {p.modality && <span style={{ fontSize: '0.68rem', color: '#64748b' }}>Mod: {p.modality}</span>}
                          </div>
                        )}
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', width: isCompact ? '1%' : 'auto' }} title={fullDueDateBr}>
                        {isCompact ? shortDueDateBr : fullDueDateBr}
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, fontWeight: '700', whiteSpace: 'nowrap', textAlign: isCompact ? 'right' : 'left', fontVariantNumeric: 'tabular-nums', width: isCompact ? '1%' : 'auto', minWidth: isCompact ? 'auto' : '95px' }}>
                        {isCompact ? amt.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : `R$ ${amt.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                      </td>
                      <td
                        style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap', textAlign: isCompact ? 'right' : 'left', fontVariantNumeric: 'tabular-nums', width: isCompact ? '1%' : 'auto', minWidth: isCompact ? 'auto' : '100px' }}
                        title={`Pago: R$ ${paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | Saldo: R$ ${dueBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                      >
                        {isCompact ? (
                          paid > 0 ? (
                            <span style={{ color: isPaid ? '#10b981' : '#d97706', fontWeight: '700' }}>
                              {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>—</span>
                          )
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.75rem', color: paid > 0 ? '#10b981' : '#94a3b8', fontWeight: '700' }}>
                              Pago: R$ {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                            {dueBalance > 0 && (
                              <span style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: '700' }}>
                                Saldo: R$ {dueBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap', textAlign: isCompact ? 'center' : 'left', width: isCompact ? '1%' : 'auto' }}>
                        <span
                          title={statusTooltip}
                          style={{ ...styles.statusBadge, backgroundColor: statusBg, color: statusColor, padding: isCompact ? '0.06rem 0.35rem' : '0.2rem 0.5rem', fontSize: isCompact ? '0.65rem' : '0.75rem', textTransform: isCompact ? 'none' : 'uppercase' }}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td style={{ ...styles.td, padding: cellPadding, fontSize: cellFontSize, whiteSpace: 'nowrap', width: isCompact ? '1%' : 'auto', position: 'sticky', right: 0, backgroundColor: 'var(--bg-card)', zIndex: 3, boxShadow: '-3px 0 6px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', gap: isCompact ? '0.2rem' : '0.25rem', alignItems: 'center', justifyContent: isCompact ? 'flex-end' : 'flex-start' }}>
                          {!isPaid && dueBalance > 0 && (
                            <button 
                              onClick={() => {
                                openPartialPaymentModal(p, dueBalance > 0 ? dueBalance : amt);
                              }}
                              style={{ 
                                padding: isCompact ? '0.14rem 0.3rem' : '0.3rem 0.55rem', 
                                borderRadius: '4px', 
                                backgroundColor: '#ecfdf5', 
                                border: '1px solid #a7f3d0', 
                                color: '#047857', 
                                fontSize: isCompact ? '0.68rem' : '0.72rem', 
                                fontWeight: '700', 
                                cursor: 'pointer', 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '0.15rem' 
                              }}
                              title={paid > 0 ? `Baixar saldo restante de R$ ${dueBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : "Dar baixa neste título"}
                            >
                              {!isCompact && <DollarSign size={12} />}
                              <span>{paid > 0 ? (isCompact ? 'Saldo' : 'Baixar Saldo') : 'Baixar'}</span>
                            </button>
                          )}
                          <button 
                            onClick={() => {
                              setEditingPayable({ ...p, amount: String(p.amount) });
                              setShowAddPayable(false);
                            }}
                            style={{ ...styles.actionBtnCheck, padding: isCompact ? '0.18rem' : '0.35rem', backgroundColor: '#f1f5f9', color: '#334155' }} 
                            title="Editar Lançamento"
                          >
                            <Edit size={isCompact ? 12 : 13} />
                          </button>
                          <button onClick={() => handleDeletePayable(p.id)} style={{ ...styles.actionBtnDelete, padding: isCompact ? '0.18rem' : '0.35rem' }} title="Excluir">
                            <Trash2 size={isCompact ? 12 : 13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredPayables.length === 0 && (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                      <AlertCircle size={28} style={{ margin: '0 auto 0.5rem auto', color: '#94a3b8', display: 'block' }} />
                      <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-primary)' }}>Nenhum título encontrado</strong>
                      <span style={{ fontSize: '0.825rem' }}>Nenhuma conta a pagar corresponde aos filtros selecionados.</span>
                      {(payableSearchText || payableStartDate || payableEndDate || payableMonthFilter || payableFilter !== 'Todos') && (
                        <div style={{ marginTop: '0.75rem' }}>
                          <button 
                            type="button" 
                            onClick={handleClearPayableFilters}
                            style={{ ...styles.btnSecondary, fontSize: '0.8rem', padding: '0.35rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                          >
                            <RotateCcw size={13} />
                            <span>Limpar</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}


      {/* Accounts Receivable (Contas a Receber) View */}
      {activeTab === 'receivable' && (
        <div style={styles.tabContent}>
          <div style={styles.actionsBar}>
            <div style={styles.filtersGroup}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginRight: '0.5rem' }}>Filtro:</span>
              <button 
                onClick={() => setReceivableFilter('Todos')}
                style={{ ...styles.filterBadge, ...(receivableFilter === 'Todos' ? styles.filterBadgeActive : {}) }}
              >
                Todos
              </button>
              <button 
                onClick={() => setReceivableFilter('Pendente')}
                style={{ ...styles.filterBadge, ...(receivableFilter === 'Pendente' ? styles.filterBadgeActive : {}) }}
              >
                Pendente
              </button>
              <button 
                onClick={() => setReceivableFilter('Pago')}
                style={{ ...styles.filterBadge, ...(receivableFilter === 'Pago' ? styles.filterBadgeActive : {}) }}
              >
                Pago
              </button>
            </div>

            <button 
              onClick={() => {
                setEditingReceivable(null);
                setShowAddReceivable(!showAddReceivable);
              }} 
              style={styles.btnPrimary}
            >
              <Plus size={14} />
              <span>Receita</span>
            </button>
          </div>

          {/* Add / Edit Receivable Form */}
          {(showAddReceivable || editingReceivable) && (
            <form onSubmit={handleSaveReceivable} style={styles.formContainer}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>
                  {editingReceivable ? '✏️ Editar Recebimento - Contas a Receber' : '➕ Novo Recebimento - Contas a Receber'}
                </h4>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowAddReceivable(false);
                    setEditingReceivable(null);
                  }} 
                  style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                >
                  <X size={18} color="var(--text-secondary)" />
                </button>
              </div>

              <div style={styles.formGrid}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Cliente</label>
                  <input 
                    type="text" 
                    value={editingReceivable ? editingReceivable.client : newReceivable.client} 
                    onChange={e => {
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, client: e.target.value });
                      else setNewReceivable({ ...newReceivable, client: e.target.value });
                    }} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Valor</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={editingReceivable ? editingReceivable.amount : newReceivable.amount} 
                    onChange={e => {
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, amount: e.target.value });
                      else setNewReceivable({ ...newReceivable, amount: e.target.value });
                    }} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Vencimento</label>
                  <input 
                    type="date" 
                    value={editingReceivable ? editingReceivable.dueDate : newReceivable.dueDate} 
                    onChange={e => {
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, dueDate: e.target.value });
                      else setNewReceivable({ ...newReceivable, dueDate: e.target.value });
                    }} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Categoria</label>
                  <select 
                    value={editingReceivable ? editingReceivable.category : newReceivable.category} 
                    onChange={e => {
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, category: e.target.value });
                      else setNewReceivable({ ...newReceivable, category: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    <option value="SUS">Repasse SUS (APAC)</option>
                    <option value="Convênio">Convênio Privado</option>
                    <option value="Particular">Faturamento Particular</option>
                    <option value="Outros">Outras Receitas</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Documento</label>
                  <input 
                    type="text" 
                    value={editingReceivable ? (editingReceivable.invoiceNumber || '') : newReceivable.invoiceNumber} 
                    onChange={e => {
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, invoiceNumber: e.target.value });
                      else setNewReceivable({ ...newReceivable, invoiceNumber: e.target.value });
                    }} 
                    placeholder="Ex: LOTE-8842 / G-1249"
                    style={styles.input} 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Recebimento</label>
                  <select 
                    value={editingReceivable ? (editingReceivable.paymentMethod || 'PIX') : newReceivable.paymentMethod} 
                    onChange={e => {
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, paymentMethod: e.target.value });
                      else setNewReceivable({ ...newReceivable, paymentMethod: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    <option value="PIX">PIX</option>
                    <option value="Boleto Bancário">Boleto</option>
                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                    <option value="Cartão de Débito">Cartão de Débito</option>
                    <option value="Transferência">Transferência (TED)</option>
                    <option value="Dinheiro">Dinheiro</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Banco</label>
                  <select 
                    value={editingReceivable ? (editingReceivable.bankAccount || 'Sicoob') : newReceivable.bankAccount} 
                    onChange={e => {
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, bankAccount: e.target.value });
                      else setNewReceivable({ ...newReceivable, bankAccount: e.target.value });
                    }} 
                    style={styles.input}
                  >
                    {BANK_OPTIONS.map(b => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Unidade</label>
                  <select 
                    value={editingReceivable ? (editingReceivable.unitId || 'betim') : (newReceivable.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId))} 
                    onChange={e => {
                      const uId = e.target.value;
                      const uName = uId === 'taguatinga' ? 'Taguatinga' : 'Betim';
                      if (editingReceivable) setEditingReceivable({ ...editingReceivable, unitId: uId, unit: uName });
                      else setNewReceivable({ ...newReceivable, unitId: uId, unit: uName });
                    }} 
                    style={styles.input}
                  >
                    <option value="betim">🏢 Unidade Betim - MG</option>
                    <option value="taguatinga">🏢 Unidade Taguatinga - DF</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowAddReceivable(false);
                    setEditingReceivable(null);
                  }} 
                  style={styles.btnSecondary}
                >
                  Cancelar
                </button>
                <button type="submit" style={styles.btnSave}>
                  {editingReceivable ? 'Salvar' : 'Adicionar'}
                </button>
              </div>
            </form>
          )}

          {/* Table list */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {renderSortableHeader('Cliente', 'client', receivableSort, setReceivableSort)}
                  {renderSortableHeader('Categoria', 'category', receivableSort, setReceivableSort)}
                  {renderSortableHeader('Guia', 'invoiceNumber', receivableSort, setReceivableSort)}
                  {renderSortableHeader('Vencimento', 'dueDate', receivableSort, setReceivableSort)}
                  {renderSortableHeader('Valor', 'amount', receivableSort, setReceivableSort)}
                  {renderSortableHeader('Status', 'status', receivableSort, setReceivableSort)}
                  <th style={styles.th}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {sortList(
                  receivableList.filter(r => {
                    const matchUnit = matchItemUnit(r);
                    const matchFilter = receivableFilter === 'Todos' || r.status === receivableFilter;
                    return matchUnit && matchFilter;
                  }),
                  receivableSort
                ).map(r => (
                  <tr key={r.id} style={styles.tr}>
                    <td style={styles.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                        <strong>{r.client}</strong>
                        {/* Badge de Filial */}
                        <span style={{ 
                          fontSize: '0.62rem', 
                          padding: '0.05rem 0.35rem', 
                          borderRadius: '3px', 
                          backgroundColor: (r.unitId === 'taguatinga' || r.unit === 'Taguatinga') ? '#ecfdf5' : '#eef2ff', 
                          color: (r.unitId === 'taguatinga' || r.unit === 'Taguatinga') ? '#065f46' : '#4338ca', 
                          fontWeight: '700', 
                          border: `1px solid ${(r.unitId === 'taguatinga' || r.unit === 'Taguatinga') ? '#a7f3d0' : '#c7d2fe'}`, 
                          whiteSpace: 'nowrap' 
                        }}>
                          {(r.unitId === 'taguatinga' || r.unit === 'Taguatinga') ? 'Taguatinga' : 'Betim'}
                        </span>
                      </div>
                      {r.description && <div style={styles.subtext}>{r.description}</div>}
                    </td>
                    <td style={styles.td}>{r.category}</td>
                    <td style={styles.td}>{r.invoiceNumber || '-'}</td>
                    <td style={styles.td}>{r.dueDate ? r.dueDate.split('-').reverse().join('/') : '-'}</td>
                    <td style={{ ...styles.td, fontWeight: '700' }}>
                      R$ {(parseFloat(r.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={styles.td}>
                      <span 
                        onClick={() => handleToggleReceivableStatus(r)}
                        style={{
                          ...styles.statusBadge,
                          backgroundColor: r.status === 'Pago' ? '#d1fae5' : '#fee2e2',
                          color: r.status === 'Pago' ? '#065f46' : '#991b1b',
                          cursor: 'pointer'
                        }}
                        title="Clique para alternar entre Recebido / Pendente"
                      >
                        {r.status === 'Pago' ? '✓ Recebido' : '⏳ Pendente'}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button 
                          onClick={() => {
                            setEditingReceivable({ ...r, amount: String(r.amount) });
                            setShowAddReceivable(false);
                          }}
                          style={{ ...styles.actionBtnCheck, backgroundColor: '#f1f5f9', color: '#334155' }} 
                          title="Editar Recebimento"
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          onClick={() => handleToggleReceivableStatus(r)}
                          style={{
                            ...styles.actionBtnCheck,
                            backgroundColor: r.status === 'Pago' ? '#fef3c7' : '#d1fae5',
                            color: r.status === 'Pago' ? '#b45309' : '#065f46'
                          }} 
                          title={r.status === 'Pago' ? 'Estornar para Pendente' : 'Marcar como Recebido'}
                        >
                          <Check size={14} />
                        </button>
                        <button onClick={() => handleDeleteReceivable(r.id)} style={styles.actionBtnDelete} title="Excluir">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Installments & Debts View (Parcelamentos & Dívidas) */}
      {activeTab === 'installments' && (
        <div style={styles.tabContent}>
          <div style={styles.actionsBar}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>Contratos de Dívidas</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Ao cadastrar um parcelamento, o sistema gera automaticamente os lançamentos mês a mês no Contas a Pagar.
              </span>
            </div>

            <button onClick={() => setShowAddDebt(!showAddDebt)} style={styles.btnPrimary}>
              <Plus size={14} />
              <span>Novo Parcelamento</span>
            </button>
          </div>

          {/* Add New Debt / Installment Form */}
          {showAddDebt && (
            <form onSubmit={handleSaveDebt} style={styles.formContainer}>
              <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)' }}>Novo Parcelamento</h4>
              <div style={styles.formGrid}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Credor</label>
                  <input 
                    type="text" 
                    value={newDebt.creditor} 
                    onChange={e => setNewDebt({...newDebt, creditor: e.target.value})} 
                    placeholder="Ex: Fresenius Medical Care / Banco Itaú"
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>CNPJ</label>
                  <input 
                    type="text" 
                    value={newDebt.cnpj} 
                    onChange={e => setNewDebt({...newDebt, cnpj: e.target.value})} 
                    placeholder="00.000.000/0001-00"
                    style={styles.input} 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Total</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={newDebt.totalAmount} 
                    onChange={e => {
                      const total = parseFloat(e.target.value) || 0;
                      const count = parseInt(newDebt.installmentCount) || 1;
                      setNewDebt({
                        ...newDebt, 
                        totalAmount: e.target.value,
                        installmentAmount: (total / count).toFixed(2)
                      });
                    }} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Parcelas</label>
                  <input 
                    type="number" 
                    min="1"
                    max="120"
                    value={newDebt.installmentCount} 
                    onChange={e => {
                      const count = parseInt(e.target.value) || 1;
                      const total = parseFloat(newDebt.totalAmount) || 0;
                      setNewDebt({
                        ...newDebt, 
                        installmentCount: e.target.value,
                        installmentAmount: count > 0 ? (total / count).toFixed(2) : '0.00'
                      });
                    }} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Parcela</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={newDebt.installmentAmount} 
                    onChange={e => setNewDebt({...newDebt, installmentAmount: e.target.value})} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Vencimento</label>
                  <input 
                    type="date" 
                    value={newDebt.firstDueDate} 
                    onChange={e => setNewDebt({...newDebt, firstDueDate: e.target.value})} 
                    style={styles.input} 
                    required 
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Categoria</label>
                  <select 
                    value={newDebt.category} 
                    onChange={e => setNewDebt({...newDebt, category: e.target.value})} 
                    style={styles.input}
                  >
                    <option value="Equipamento">Equipamento</option>
                    <option value="Serviço/Utilidades">Financiamento</option>
                    <option value="Insumo Clínico">Insumo Clínico</option>
                    <option value="Outros">Outras Dívidas</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Observações</label>
                  <input 
                    type="text" 
                    value={newDebt.notes} 
                    onChange={e => setNewDebt({...newDebt, notes: e.target.value})} 
                    placeholder="Ex: Contrato de Financiamento #40291"
                    style={styles.input} 
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setShowAddDebt(false)} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" style={styles.btnSave}>Gerar Parcelamento</button>
              </div>
            </form>
          )}

          {/* Table of Debts */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {renderSortableHeader('Credor', 'creditor', debtSort, setDebtSort)}
                  {renderSortableHeader('Categoria', 'category', debtSort, setDebtSort)}
                  {renderSortableHeader('Total', 'totalAmount', debtSort, setDebtSort)}
                  {renderSortableHeader('Parcelas', 'installmentCount', debtSort, setDebtSort)}
                  {renderSortableHeader('Parcela', 'installmentAmount', debtSort, setDebtSort)}
                  {renderSortableHeader('Vencimento', 'firstDueDate', debtSort, setDebtSort)}
                  {renderSortableHeader('Status', 'status', debtSort, setDebtSort)}
                  <th style={styles.th}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {currentDebtsList.length === 0 ? (
                  <tr style={styles.tr}>
                    <td colSpan="8" style={{ ...styles.td, textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      Nenhum contrato de dívida ou parcelamento cadastrado. Clique no botão acima para adicionar.
                    </td>
                  </tr>
                ) : (
                  sortList(currentDebtsList, debtSort).map(debt => (
                    <tr key={debt.id} style={styles.tr}>
                      <td style={styles.td}>
                        <strong>{debt.creditor}</strong>
                        {debt.notes && <div style={styles.subtext}>{debt.notes}</div>}
                      </td>
                      <td style={styles.td}>{debt.category}</td>
                      <td style={{ ...styles.td, fontWeight: '700' }}>
                        R$ {(parseFloat(debt.totalAmount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={styles.td}>
                        <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: '700', fontSize: '0.8rem' }}>
                          {debt.installmentCount}x
                        </span>
                      </td>
                      <td style={styles.td}>
                        R$ {(parseFloat(debt.installmentAmount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={styles.td}>{debt.firstDueDate ? debt.firstDueDate.split('-').reverse().join('/') : '-'}</td>
                      <td style={styles.td}>
                        <span style={{ backgroundColor: '#d1fae5', color: '#065f46', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: '600', fontSize: '0.8rem' }}>
                          {debt.status || 'Ativo'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                          <button 
                            onClick={() => handleEditDebtClick(debt)} 
                            style={{ ...styles.actionBtnCheck, backgroundColor: '#f1f5f9', color: '#334155' }} 
                            title="Editar Contrato de Dívida"
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            onClick={() => setSelectedDebtDetail(selectedDebtDetail?.id === debt.id ? null : debt)} 
                            style={{ ...styles.actionBtnCheck, backgroundColor: '#e0f2fe', color: '#0369a1' }} 
                            title="Ver parcelas geradas em Contas a Pagar"
                          >
                            <FileText size={14} />
                          </button>
                          <button onClick={() => handleDeleteDebt(debt.id)} style={styles.actionBtnDelete} title="Excluir Dívida">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Expandable Installment Detail Drawer */}
          {selectedDebtDetail && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: 'var(--bg-card)', borderRadius: '10px', border: '1px solid #3b82f6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>
                  📋 Parcelas no Contas a Pagar - {selectedDebtDetail.creditor} ({selectedDebtDetail.installmentCount}x de R$ {selectedDebtDetail.installmentAmount?.toLocaleString?.('pt-BR') || selectedDebtDetail.installmentAmount})
                </h4>
                <button onClick={() => setSelectedDebtDetail(null)} style={styles.btnSecondary}>Fechar</button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.5rem' }}>
                {currentPayableList
                  .filter(p => p.debtId === selectedDebtDetail.id || p.description?.includes(selectedDebtDetail.creditor))
                  .map((p, idx) => (
                    <div key={p.id || idx} style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: p.status === 'Pago' ? '#f0fdf4' : '#fffbbd', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: '700' }}>
                        <span>{p.description}</span>
                        <span style={{ color: p.status === 'Pago' ? '#166534' : '#b45309' }}>{p.status}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vencimento: {p.dueDate?.split('-').reverse().join('/')}</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                        R$ {(parseFloat(p.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bank Reconciliation View (Conciliação Bancária) */}
      {activeTab === 'reconciliation' && (
        <div style={styles.tabContent}>
          {/* Summary Cards Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.25rem' }}>
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>🟢 Conciliados (Match)</span>
              <h3 style={{ margin: '0.35rem 0 0 0', color: '#10b981', fontSize: '1.2rem' }}>
                {currentBankStatements.filter(s => s.status === 'Conciliado').length} lançamentos
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Batimento com extrato</span>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>🟡 Divergências de Valor</span>
              <h3 style={{ margin: '0.35rem 0 0 0', color: '#f59e0b', fontSize: '1.2rem' }}>
                {currentBankStatements.filter(s => s.status === 'Divergente').length} divergência(s)
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Requer ajuste de tarifas/juros</span>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>🔴 Não Lançado no Financeiro</span>
              <h3 style={{ margin: '0.35rem 0 0 0', color: '#ef4444', fontSize: '1.2rem' }}>
                {currentBankStatements.filter(s => s.status === 'Divergente' && s.note?.includes('não registrada')).length} débito(s)
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tarifas/PIX pendentes de lançamento</span>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>🔵 Banco Integrado</span>
              <h3 style={{ margin: '0.35rem 0 0 0', color: '#3b82f6', fontSize: '1.2rem' }}>
                Itaú Unibanco (PJ)
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Extrato atualizado hoje</span>
            </div>
          </div>

          {/* Action Bar */}
          <div style={styles.actionsBar}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>Extrato Bancário vs. Sistema Financeiro</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Comparativo em tempo real entre o extrato da conta bancária e as contas lançadas na clínica.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={() => setShowAddManualStatement(!showAddManualStatement)} style={styles.btnPrimary}>
                <Plus size={14} /> Novo Lançamento
              </button>
              <input 
                type="file" 
                ref={ofxFileInputRef} 
                accept=".ofx,.csv,.txt" 
                onChange={handleOfxFileSelected} 
                style={{ display: 'none' }} 
              />
              <button 
                onClick={() => ofxFileInputRef.current?.click()} 
                disabled={isProcessingOfx} 
                style={styles.btnSecondary}
                title="Ler extrato bancário real nos formatos OFX ou CSV"
              >
                <Upload size={14} /> {isProcessingOfx ? 'Lendo...' : 'Importar Extrato'}
              </button>
            </div>
          </div>

          {/* Form Modal for Manual Bank Statement Entry */}
          {showAddManualStatement && (
            <form onSubmit={handleSaveManualStatement} style={{ ...styles.formContainer, border: '2px solid #3b82f6', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>Novo Lançamento</h4>
                <button type="button" onClick={() => setShowAddManualStatement(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>

              <div style={styles.formGrid}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Data</label>
                  <input 
                    type="date" 
                    value={newManualStatement.date} 
                    onChange={e => setNewManualStatement({ ...newManualStatement, date: e.target.value })}
                    style={styles.input}
                    required
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Banco</label>
                  <select 
                    value={newManualStatement.bankName} 
                    onChange={e => setNewManualStatement({ ...newManualStatement, bankName: e.target.value })}
                    style={styles.input}
                  >
                    {BANK_OPTIONS.map(b => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Descrição</label>
                  <input 
                    type="text" 
                    value={newManualStatement.description} 
                    onChange={e => setNewManualStatement({ ...newManualStatement, description: e.target.value })}
                    placeholder="Ex: Tarifa Manutenção Conta / PIX Recebido"
                    style={styles.input}
                    required
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Tipo</label>
                  <select 
                    value={newManualStatement.type} 
                    onChange={e => setNewManualStatement({ ...newManualStatement, type: e.target.value })}
                    style={styles.input}
                  >
                    <option value="Débito">Débito</option>
                    <option value="Crédito">Crédito</option>
                  </select>
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Valor</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={newManualStatement.amount} 
                    onChange={e => setNewManualStatement({ ...newManualStatement, amount: e.target.value })}
                    placeholder="Ex: 85.50"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setShowAddManualStatement(false)} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" style={styles.btnSave}>Salvar Lançamento</button>
              </div>
            </form>
          )}

          {/* Bank Statements Reconciliation Table */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {renderSortableHeader('Data', 'date', reconciliationSort, setReconciliationSort)}
                  {renderSortableHeader('Banco', 'bankName', reconciliationSort, setReconciliationSort)}
                  {renderSortableHeader('Descrição', 'description', reconciliationSort, setReconciliationSort)}
                  {renderSortableHeader('Tipo', 'type', reconciliationSort, setReconciliationSort)}
                  {renderSortableHeader('Valor', 'amount', reconciliationSort, setReconciliationSort)}
                  {renderSortableHeader('Status', 'status', reconciliationSort, setReconciliationSort)}
                  <th style={styles.th}>Diagnóstico</th>
                  <th style={styles.th}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {sortList(currentBankStatements, reconciliationSort).map(stmt => {
                  const isConciled = stmt.status === 'Conciliado';
                  return (
                    <tr key={stmt.id} style={styles.tr}>
                      <td style={styles.td}>{stmt.date ? String(stmt.date).split('-').reverse().join('/') : '-'}</td>
                      <td style={styles.td}><strong>{stmt.bankName}</strong></td>
                      <td style={styles.td}>
                        <strong>{stmt.description}</strong>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          backgroundColor: stmt.type === 'Crédito' ? '#d1fae5' : '#fee2e2',
                          color: stmt.type === 'Crédito' ? '#065f46' : '#991b1b',
                          padding: '0.15rem 0.4rem',
                          borderRadius: '4px',
                          fontWeight: '700',
                          fontSize: '0.75rem'
                        }}>
                          {stmt.type}
                        </span>
                      </td>
                      <td style={{ ...styles.td, fontWeight: '700', color: stmt.type === 'Crédito' ? '#10b981' : '#ef4444' }}>
                        {stmt.type === 'Crédito' ? '+' : '-'} R$ {Math.abs(parseFloat(stmt.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          backgroundColor: isConciled ? '#d1fae5' : '#fef3c7',
                          color: isConciled ? '#065f46' : '#b45309',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          fontWeight: '600',
                          fontSize: '0.8rem'
                        }}>
                          {isConciled ? '🟢 Conciliado' : '🟡 Divergência'}
                        </span>
                      </td>
                      <td style={{ ...styles.td, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {stmt.matchedTitleId ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ color: '#059669', fontWeight: '700', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={12} /> {stmt.matchedTitleDesc}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                              {stmt.matchReason || stmt.note}
                            </span>
                          </div>
                        ) : (
                          stmt.note || 'Lançamento conferido pelo operador.'
                        )}
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                          {!isConciled ? (
                            stmt.matchedTitleId ? (
                              <button 
                                onClick={() => handleReconcileWithMatch(stmt)} 
                                style={{ ...styles.actionBtnCheck, backgroundColor: '#059669', color: '#ffffff', border: 'none', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: '700' }}
                                title={`Baixar título "${stmt.matchedTitleDesc}" e conciliar lançamento`}
                              >
                                <Check size={12} /> Conciliar
                              </button>
                            ) : (
                              <button 
                                onClick={() => handleQuickReconcile(stmt)} 
                                style={{ ...styles.actionBtnCheck, backgroundColor: '#10b981', color: '#ffffff', border: 'none', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                                title="Criar lançamento automático no Financeiro e Conciliar"
                              >
                                <Check size={12} /> Conciliar
                              </button>
                            )
                          ) : (
                            <button 
                              onClick={() => handleUnreconcileStatement(stmt)}
                              style={{ ...styles.actionBtnCheck, backgroundColor: '#fef3c7', color: '#b45309', border: 'none', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem' }}
                              title="Desfazer conciliação e voltar para pendente"
                            >
                              Desfazer
                            </button>
                          )}
                          <button onClick={() => handleDeleteStatement(stmt.id)} style={styles.actionBtnDelete} title="Excluir">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* DRE Gerencial (Demonstração do Resultado do Exercício) View */}
      {activeTab === 'dre' && (() => {
        // Dynamic DRE Calculations
        const recListUnit = currentReceivableList;
        const payListUnit = currentPayableList;

        const receitaBruta = recListUnit.reduce((acc, r) => acc + (parseFloat(r.amount) || 0), 0);
        const impostosDeducoes = receitaBruta * 0.06; // 6% Impostos Médios de Serviços (ISS / PIS / COFINS)
        const receitaLiquida = Math.max(0, receitaBruta - impostosDeducoes);

        const custosVariaveis = payListUnit
          .filter(p => ['Insumo Clínico', 'Medicamento', 'Concentrado', 'Material Médico-Hospitalar (MatMed)'].includes(p.category) || p.natureType === 'Custo Variável / Operacional')
          .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);

        const margemContribui = receitaLiquida - custosVariaveis;
        const pctMargemContribui = receitaLiquida > 0 ? (margemContribui / receitaLiquida) * 100 : 0;

        const custosFixos = payListUnit
          .filter(p => (!['Insumo Clínico', 'Medicamento', 'Concentrado', 'Material Médico-Hospitalar (MatMed)'].includes(p.category)) || p.natureType === 'Custo Fixo Recorrente')
          .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);

        const ebitda = margemContribui - custosFixos;
        const pctEbitda = receitaLiquida > 0 ? (ebitda / receitaLiquida) * 100 : 0;

        const despesasFinanceiras = currentBankStatements
          .filter(s => s.type === 'Débito')
          .reduce((acc, s) => acc + Math.abs(parseFloat(s.amount) || 0), 0);

        const resultadoLiquido = ebitda - despesasFinanceiras;
        const pctResultadoLiquido = receitaLiquida > 0 ? (resultadoLiquido / receitaLiquida) * 100 : 0;

        return (
          <div style={styles.tabContent}>
            {/* Header Summary Cards Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>💵 Receita Líquida (RL)</span>
                  <DollarSign size={16} color="#2563eb" />
                </div>
                <h3 style={{ margin: '0.4rem 0 0 0', color: '#2563eb', fontSize: '1.3rem', fontWeight: '800' }}>
                  R$ {receitaLiquida.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </h3>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Faturamento Abatido Impostos ({selectedUnit})</span>
              </div>

              <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>📈 Margem de Contribuição</span>
                  <TrendingUp size={16} color="#059669" />
                </div>
                <h3 style={{ margin: '0.4rem 0 0 0', color: '#059669', fontSize: '1.3rem', fontWeight: '800' }}>
                  {pctMargemContribui.toFixed(1)}%
                </h3>
                <span style={{ fontSize: '0.72rem', color: '#047857' }}>R$ {margemContribui.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} pós custos variáveis</span>
              </div>

              <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>📊 EBITDA Operacional</span>
                  <Activity size={16} color={ebitda >= 0 ? '#10b981' : '#dc2626'} />
                </div>
                <h3 style={{ margin: '0.4rem 0 0 0', color: ebitda >= 0 ? '#10b981' : '#dc2626', fontSize: '1.3rem', fontWeight: '800' }}>
                  {pctEbitda.toFixed(1)}%
                </h3>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>R$ {ebitda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} antes de despesas financ.</span>
              </div>

              <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>🏆 Lucro Líquido do Exercício</span>
                  <PieChart size={16} color={resultadoLiquido >= 0 ? '#059669' : '#b91c1c'} />
                </div>
                <h3 style={{ margin: '0.4rem 0 0 0', color: resultadoLiquido >= 0 ? '#059669' : '#b91c1c', fontSize: '1.3rem', fontWeight: '800' }}>
                  R$ {resultadoLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </h3>
                <span style={{ fontSize: '0.72rem', color: resultadoLiquido >= 0 ? '#047857' : '#991b1b' }}>Margem Líquida: {pctResultadoLiquido.toFixed(1)}%</span>
              </div>
            </div>

            {/* DRE Structure Table */}
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>
                    <th style={{ ...styles.th, color: '#f8fafc', width: '45%' }}>Estrutura</th>
                    <th style={{ ...styles.th, color: '#f8fafc' }}>Realizado</th>
                    <th style={{ ...styles.th, color: '#f8fafc' }}>% Receita</th>
                    <th style={{ ...styles.th, color: '#f8fafc' }}>Análise</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ ...styles.tr, backgroundColor: 'var(--surface-muted, #f8fafc)', fontWeight: '800' }}>
                    <td style={{ ...styles.td, fontSize: '0.95rem', color: '#0f172a' }}>(+) RECEITA BRUTA OPERACIONAL</td>
                    <td style={{ ...styles.td, fontWeight: '800', color: '#2563eb' }}>
                      R$ {receitaBruta.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, fontWeight: '700' }}>-</td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: '#475569' }}>Total de Faturamento Bruto (Consultas + APAC + Convênios)</td>
                  </tr>

                  <tr style={styles.tr}>
                    <td style={{ ...styles.td, paddingLeft: '1.5rem', color: '#64748b' }}>(-) Impostos & Deduções Incidentes (ISS/PIS/COFINS ~6%)</td>
                    <td style={{ ...styles.td, color: '#dc2626', fontWeight: '600' }}>
                      -R$ {impostosDeducoes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, color: '#64748b' }}>6.0%</td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: '#94a3b8' }}>Deduções diretas da Nota Fiscal de Serviço</td>
                  </tr>

                  <tr style={{ ...styles.tr, backgroundColor: '#eff6ff', fontWeight: '800' }}>
                    <td style={{ ...styles.td, fontSize: '0.95rem', color: '#1e40af' }}>(=) RECEITA LÍQUIDA OPERACIONAL</td>
                    <td style={{ ...styles.td, fontWeight: '800', color: '#1e40af' }}>
                      R$ {receitaLiquida.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, fontWeight: '800', color: '#1e40af' }}>100.0%</td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: '#1e40af' }}>Base de cálculo para os indicadores de Margem da Clínica</td>
                  </tr>

                  <tr style={styles.tr}>
                    <td style={{ ...styles.td, paddingLeft: '1.5rem', color: '#475569' }}>(-) Custos Variáveis & Insumos Clínicos (Materiais, Medicamentos)</td>
                    <td style={{ ...styles.td, color: '#dc2626', fontWeight: '600' }}>
                      -R$ {custosVariaveis.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, color: '#64748b' }}>
                      {((custosVariaveis / receitaLiquida) * 100).toFixed(1)}%
                    </td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: '#64748b' }}>Custos diretos atrelados ao volume de atendimentos</td>
                  </tr>

                  <tr style={{ ...styles.tr, backgroundColor: '#ecfdf5', fontWeight: '800' }}>
                    <td style={{ ...styles.td, fontSize: '0.95rem', color: '#065f46' }}>(=) MARGEM DE CONTRIBUIÇÃO</td>
                    <td style={{ ...styles.td, fontWeight: '800', color: '#059669' }}>
                      R$ {margemContribui.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, fontWeight: '800', color: '#059669' }}>
                      {pctMargemContribui.toFixed(1)}%
                    </td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: '#047857' }}>
                      {pctMargemContribui > 50 ? '🟢 Margem de contribuição saudável' : '🟡 Recomenda-se rever custos com insumos'}
                    </td>
                  </tr>

                  <tr style={styles.tr}>
                    <td style={{ ...styles.td, paddingLeft: '1.5rem', color: '#475569' }}>(-) Custos Fixos & Despesas Operacionais (RH, Aluguel, Utilidades)</td>
                    <td style={{ ...styles.td, color: '#dc2626', fontWeight: '600' }}>
                      -R$ {custosFixos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, color: '#64748b' }}>
                      {((custosFixos / receitaLiquida) * 100).toFixed(1)}%
                    </td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: '#64748b' }}>Despesas fixas recorrentes para manter a clínica aberta</td>
                  </tr>

                  <tr style={{ ...styles.tr, backgroundColor: ebitda >= 0 ? '#f0fdf4' : '#fef2f2', fontWeight: '800' }}>
                    <td style={{ ...styles.td, fontSize: '0.95rem', color: ebitda >= 0 ? '#166534' : '#991b1b' }}>(=) EBITDA / RESULTADO OPERACIONAL</td>
                    <td style={{ ...styles.td, fontWeight: '800', color: ebitda >= 0 ? '#15803d' : '#b91c1c' }}>
                      R$ {ebitda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, fontWeight: '800', color: ebitda >= 0 ? '#15803d' : '#b91c1c' }}>
                      {pctEbitda.toFixed(1)}%
                    </td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: ebitda >= 0 ? '#166534' : '#991b1b' }}>
                      {ebitda >= 0 ? '🟢 Operação gerando caixa positivo' : '🔴 Operação em deficit pré-financeiro'}
                    </td>
                  </tr>

                  <tr style={styles.tr}>
                    <td style={{ ...styles.td, paddingLeft: '1.5rem', color: '#475569' }}>(-) Despesas Financeiras & Tarifas Bancárias</td>
                    <td style={{ ...styles.td, color: '#dc2626', fontWeight: '600' }}>
                      -R$ {despesasFinanceiras.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, color: '#64748b' }}>
                      {((despesasFinanceiras / receitaLiquida) * 100).toFixed(1)}%
                    </td>
                    <td style={{ ...styles.td, fontSize: '0.8rem', color: '#64748b' }}>Juros, taxas de cartão e tarifas bancárias acumuladas</td>
                  </tr>

                  <tr style={{ ...styles.tr, backgroundColor: resultadoLiquido >= 0 ? '#d1fae5' : '#fee2e2', fontWeight: '900' }}>
                    <td style={{ ...styles.td, fontSize: '1rem', color: resultadoLiquido >= 0 ? '#065f46' : '#991b1b' }}>
                      🏆 (=) LUCRO LÍQUIDO DO EXERCÍCIO
                    </td>
                    <td style={{ ...styles.td, fontSize: '1.05rem', fontWeight: '900', color: resultadoLiquido >= 0 ? '#047857' : '#991b1b' }}>
                      R$ {resultadoLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ ...styles.td, fontSize: '1rem', fontWeight: '900', color: resultadoLiquido >= 0 ? '#047857' : '#991b1b' }}>
                      {pctResultadoLiquido.toFixed(1)}%
                    </td>
                    <td style={{ ...styles.td, fontSize: '0.85rem', fontWeight: '800', color: resultadoLiquido >= 0 ? '#065f46' : '#991b1b' }}>
                      {resultadoLiquido >= 0 ? '✅ Resultado Líquido Positivo!' : '⚠️ Nec. de reestruturação de dívidas'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Orçamento X Realizado (Budget vs Actual) View */}
      {activeTab === 'budget' && (
        <div style={styles.tabContent}>
          {/* Header Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.25rem' }}>
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>🎯 Total Orçado (Meta)</span>
                <Target size={16} color="#3b82f6" />
              </div>
              <h3 style={{ margin: '0.4rem 0 0 0', color: '#1e293b', fontSize: '1.3rem', fontWeight: '800' }}>
                R$ {currentBudgetPlans.reduce((acc, b) => acc + (parseFloat(b.plannedAmount) || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Planejamento Julho/2026 ({selectedUnit})</span>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>💵 Realizado (Gasto Efetivo)</span>
                <DollarSign size={16} color="#10b981" />
              </div>
              <h3 style={{ margin: '0.4rem 0 0 0', color: '#10b981', fontSize: '1.3rem', fontWeight: '800' }}>
                R$ {currentPayableList
                  .filter(p => isItemPaid(p))
                  .reduce((acc, p) => acc + (parseFloat(p.amountPaid || p.amount) || 0), 0)
                  .toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#047857' }}>Baixado em Caixa no Mês</span>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>📊 Compromissos Devidos</span>
                <Clock size={16} color="#f59e0b" />
              </div>
              <h3 style={{ margin: '0.4rem 0 0 0', color: '#f59e0b', fontSize: '1.3rem', fontWeight: '800' }}>
                R$ {currentPayableList
                  .reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0)
                  .toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#b45309' }}>Total de Títulos Cadastrados</span>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>🛡️ Status da Variância</span>
                <ShieldCheck size={16} color="#059669" />
              </div>
              <h3 style={{ margin: '0.4rem 0 0 0', color: '#059669', fontSize: '1.2rem', fontWeight: '800' }}>
                🟢 Dentro do Orçamento
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Execução sob controle orçamentário</span>
            </div>
          </div>

          {/* Action Bar for Budget */}
          <div style={styles.actionsBar}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: '700' }}>
                Comparativo Orçamento X Realizado por Centro de Custos
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Exibindo planejamento e gastos executados da Unidade <strong>{selectedUnit}</strong>
              </span>
            </div>

            <button onClick={() => setShowAddBudget(true)} style={styles.btnPrimary}>
              <Plus size={14} />
              <span>Nova Meta</span>
            </button>
          </div>

          {/* Form Modal for Adding Budget Plan */}
          {showAddBudget && (
            <form onSubmit={handleSaveBudgetPlan} style={{ ...styles.formContainer, border: '2px solid #10b981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>Nova Meta ({selectedUnit})</h4>
                <button type="button" onClick={() => setShowAddBudget(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>

              <div style={styles.formGrid}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Centro</label>
                  <select 
                    value={newBudget.costCenterId} 
                    onChange={e => setNewBudget({ ...newBudget, costCenterId: e.target.value })}
                    style={styles.input}
                  >
                    {costCenters.map(cc => (
                      <option key={cc.id} value={cc.id}>{cc.code} - {cc.name}</option>
                    ))}
                  </select>
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.label}>Orçado</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={newBudget.plannedAmount} 
                    onChange={e => setNewBudget({ ...newBudget, plannedAmount: e.target.value })}
                    placeholder="Ex: 150000.00"
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.label}>Competência</label>
                  <input 
                    type="number" 
                    value={newBudget.month} 
                    onChange={e => setNewBudget({ ...newBudget, month: parseInt(e.target.value) })}
                    style={{ ...styles.input, width: '80px', display: 'inline-block', marginRight: '0.5rem' }}
                    min="1" max="12"
                  />
                  <input 
                    type="number" 
                    value={newBudget.year} 
                    onChange={e => setNewBudget({ ...newBudget, year: parseInt(e.target.value) })}
                    style={{ ...styles.input, width: '100px', display: 'inline-block' }}
                  />
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.label}>Observações</label>
                  <input 
                    type="text" 
                    value={newBudget.notes} 
                    onChange={e => setNewBudget({ ...newBudget, notes: e.target.value })}
                    placeholder="Base de cálculo ou observação estratégica"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setShowAddBudget(false)} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" style={styles.btnSave}>Salvar Meta</button>
              </div>
            </form>
          )}

          {/* Budget Matrix Table */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr style={{ backgroundColor: 'var(--surface-muted, #f8fafc)' }}>
                  {renderSortableHeader('Centro de Custo', 'code', budgetSort, setBudgetSort)}
                  {renderSortableHeader('Macroárea', 'parentName', budgetSort, setBudgetSort)}
                  {renderSortableHeader('Orçado', 'planned', budgetSort, setBudgetSort)}
                  {renderSortableHeader('Realizado', 'realized', budgetSort, setBudgetSort)}
                  {renderSortableHeader('Cadastrado', 'due', budgetSort, setBudgetSort)}
                  {renderSortableHeader('Desvio', 'devio', budgetSort, setBudgetSort)}
                  {renderSortableHeader('Execução', 'pctExecution', budgetSort, setBudgetSort)}
                  {renderSortableHeader('Status', 'statusText', budgetSort, setBudgetSort)}
                  <th style={styles.th}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {sortList(costCenters.map(cc => {
                  const bPlan = currentBudgetPlans.find(b => b.costCenterId === cc.id);
                  const planned = parseFloat(bPlan?.plannedAmount) || 0;

                  // Compute actual paid and due for this cost center
                  const payablesCC = currentPayableList.filter(p => p.costCenterId === cc.id);
                  const due = payablesCC.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
                  const realized = payablesCC
                    .filter(p => isItemPaid(p))
                    .reduce((acc, p) => acc + (parseFloat(p.amountPaid || p.amount) || 0), 0);

                  const devio = realized - planned;
                  const pctExecution = planned > 0 ? (realized / planned) * 100 : (realized > 0 ? 100 : 0);

                  let statusBg = '#d1fae5';
                  let statusColor = '#065f46';
                  let statusText = '🟢 Dentro da Meta';

                  if (planned > 0 && realized > planned * 1.1) {
                    statusBg = '#fee2e2';
                    statusColor = '#991b1b';
                    statusText = '🔴 Estouro Crítico (>10%)';
                  } else if (planned > 0 && realized > planned) {
                    statusBg = '#fef3c7';
                    statusColor = '#92400e';
                    statusText = '🟡 Atenção (Excedeu Meta)';
                  }

                  return {
                    ...cc,
                    bPlan,
                    planned,
                    realized,
                    due,
                    devio,
                    pctExecution,
                    statusBg,
                    statusColor,
                    statusText
                  };
                }), budgetSort).map(cc => {
                  const bPlan = cc.bPlan;
                  const planned = cc.planned;
                  const due = cc.due;
                  const realized = cc.realized;
                  const devio = cc.devio;
                  const pctExecution = cc.pctExecution;
                  const statusBg = cc.statusBg;
                  const statusColor = cc.statusColor;
                  const statusText = cc.statusText;

                  return (
                    <tr key={cc.id} style={styles.tr}>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: '800', backgroundColor: '#e2e8f0', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                            {cc.code}
                          </span>
                          <strong style={{ color: '#0f172a' }}>{cc.name}</strong>
                        </div>
                      </td>
                      <td style={{ ...styles.td, fontSize: '0.75rem', color: '#64748b' }}>{cc.parentName}</td>
                      <td style={{ ...styles.td, fontWeight: '700', color: '#2563eb' }}>
                        R$ {planned.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ ...styles.td, fontWeight: '700', color: '#059669' }}>
                        R$ {realized.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ ...styles.td, fontWeight: '600', color: '#475569' }}>
                        R$ {due.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ ...styles.td, fontWeight: '700', color: devio > 0 ? '#dc2626' : '#16a34a' }}>
                        {devio > 0 ? `+R$ ${devio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : `R$ ${devio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ flex: 1, height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(pctExecution, 100)}%`, height: '100%', backgroundColor: pctExecution > 100 ? '#ef4444' : '#10b981', transition: 'width 0.3s' }} />
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#334155' }}>
                            {pctExecution.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td style={styles.td}>
                        <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.2rem 0.55rem', borderRadius: '12px', backgroundColor: statusBg, color: statusColor }}>
                          {statusText}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button 
                            onClick={() => handleEditBudgetClick(bPlan, cc.id)} 
                            style={{ ...styles.actionBtnCheck, backgroundColor: '#f1f5f9', color: '#334155' }} 
                            title="Editar Meta Orçamentária"
                          >
                            <Edit size={14} />
                          </button>
                          {bPlan && (
                            <button onClick={() => handleDeleteBudgetPlan(bPlan.id)} style={styles.actionBtnDelete} title="Excluir Meta">
                              <Trash2 size={14} />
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
        </div>
      )}

      {/* Projeção de Saldo Fluxo (Cash Flow Projection) View */}
      {activeTab === 'cashflow_projection' && (() => {
        // Group transactions by month for the active unit
        const monthsMap = {};
        currentPayableList.forEach(p => {
          if (!p.dueDate) return;
          const ym = p.dueDate.substring(0, 7); // "YYYY-MM"
          if (!monthsMap[ym]) {
            monthsMap[ym] = { ym, devido: 0, pago: 0 };
          }
          const amt = parseFloat(p.amount) || 0;
          const paid = isItemPaid(p) ? (parseFloat(p.amountPaid || p.amount) || 0) : 0;
          monthsMap[ym].devido += amt;
          monthsMap[ym].pago += paid;
        });

        const sortedYMs = Object.keys(monthsMap).sort();
        let runningBalance = initialCashBalance;
        const monthNames = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

        const dynamicProjectionRows = sortedYMs.map((ym, index) => {
          const [y, m] = ym.split('-');
          const mName = monthNames[parseInt(m, 10) - 1] || m;
          const mData = monthsMap[ym];
          const saldo = mData.pago - mData.devido;
          runningBalance += saldo;

          const isPast = ym < todayStr.substring(0, 7);
          const isCurrent = ym === todayStr.substring(0, 7);
          const status = isPast ? 'ATRASADO' : (isCurrent ? 'MÊS CORRENTE' : 'A VENCER');

          return {
            monthIndex: index + 1,
            month: `${mName}/${y}`,
            status,
            devido: mData.devido,
            pago: mData.pago,
            saldo,
            fluxo: runningBalance
          };
        });

        const hasDeficit = dynamicProjectionRows.some(r => r.fluxo < 0 || r.saldo < 0);

        return (
          <div style={styles.tabContent}>
            {/* Executive Warning / Status Banner */}
            {hasDeficit ? (
              <div style={{ backgroundColor: '#fef2f2', border: '2px solid #fca5a5', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <AlertTriangle size={28} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h3 style={{ margin: 0, color: '#991b1b', fontSize: '1.1rem', fontWeight: '800' }}>
                    ⚠️ Projeção Executiva de Liquidez - Saldo Fluxo Acumulado ({selectedUnit})
                  </h3>
                  <p style={{ margin: '0.4rem 0 0 0', color: '#7f1d1d', fontSize: '0.875rem', lineHeight: '1.4' }}>
                    Existem compromissos pendentes ou passivos acumulados para esta unidade. Recomenda-se migrar passivos de fornecedores para a aba de <strong>Acordos & Renegociações</strong> para restaurar o fluxo positivo de caixa.
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <CheckCircle2 size={24} color="#16a34a" style={{ flexShrink: 0 }} />
                <div>
                  <h4 style={{ margin: 0, color: '#166534', fontSize: '1rem', fontWeight: '700' }}>
                    Situação Regular de Liquidez - Unidade {selectedUnit}
                  </h4>
                  <p style={{ margin: '0.2rem 0 0 0', color: '#15803d', fontSize: '0.825rem' }}>
                    Não foram identificados déficits projetados ou rombos de caixa acumulados para os períodos consultados.
                  </p>
                </div>
              </div>
            )}

            {/* Action Bar with Initial Cash Balance Adjustment */}
            <div style={{ ...styles.actionsBar, marginBottom: '1.25rem' }}>
              <div>
                <h4 style={{ margin: 0, color: 'var(--text-primary)', fontWeight: '700', fontSize: '0.95rem' }}>
                  💵 Saldo Inicial de Caixa Definido: <span style={{ color: '#059669', fontWeight: '800' }}>R$ {initialCashBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </h4>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Ponto de partida do saldo bancário para a projeção de liquidez da Unidade {selectedUnit}
                </span>
              </div>

              <button 
                onClick={() => {
                  setTempCashBalance(String(initialCashBalance));
                  setShowEditCashBalance(!showEditCashBalance);
                }} 
                style={styles.btnSecondary}
              >
                <Sliders size={14} />
                <span>Ajustar Saldo Inicial</span>
              </button>
            </div>

            {/* Modal to Adjust Initial Cash Balance */}
            {showEditCashBalance && (
              <form onSubmit={handleSaveInitialCashBalance} style={{ ...styles.formContainer, border: '2px solid #3b82f6', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>Ajustar Saldo Inicial</h4>
                  <button type="button" onClick={() => setShowEditCashBalance(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.label}>Saldo</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={tempCashBalance} 
                    onChange={e => setTempCashBalance(e.target.value)}
                    placeholder="Ex: 150000.00"
                    style={styles.input}
                    required
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                  <button type="button" onClick={() => setShowEditCashBalance(false)} style={styles.btnSecondary}>Cancelar</button>
                  <button type="submit" style={styles.btnSave}>Salvar Saldo</button>
                </div>
              </form>
            )}

            {/* Timeline Monthly Projections Table */}
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--surface-muted, #0f172a)', color: 'var(--text-primary, #ffffff)' }}>
                    {renderSortableHeader('Competência', 'monthIndex', projectionSort, setProjectionSort)}
                    {renderSortableHeader('Situação', 'status', projectionSort, setProjectionSort)}
                    {renderSortableHeader('Devido', 'devido', projectionSort, setProjectionSort)}
                    {renderSortableHeader('Pago', 'pago', projectionSort, setProjectionSort)}
                    {renderSortableHeader('Saldo', 'saldo', projectionSort, setProjectionSort)}
                    {renderSortableHeader('Acumulado', 'fluxo', projectionSort, setProjectionSort)}
                  </tr>
                </thead>
                <tbody>
                  {dynamicProjectionRows.length === 0 ? (
                    <tr style={styles.tr}>
                      <td colSpan="6" style={{ ...styles.td, textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                        Nenhum lançamento financeiro encontrado para projetar o fluxo desta unidade.
                      </td>
                    </tr>
                  ) : (
                    sortList(dynamicProjectionRows, projectionSort).map((row, i) => (
                      <tr key={i} style={{ ...styles.tr, backgroundColor: row.fluxo < 0 ? '#fff5f5' : '#ffffff' }}>
                        <td style={styles.td}><strong style={{ color: '#0f172a' }}>{row.month}</strong></td>
                        <td style={styles.td}>
                          <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: row.status.includes('VENCER') ? '#e0f2fe' : '#fee2e2', color: row.status.includes('VENCER') ? '#0369a1' : '#991b1b' }}>
                            {row.status}
                          </span>
                        </td>
                        <td style={{ ...styles.td, fontWeight: '700' }}>
                          R$ {row.devido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ ...styles.td, fontWeight: '700', color: '#059669' }}>
                          R$ {row.pago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ ...styles.td, fontWeight: '700', color: row.saldo < 0 ? '#dc2626' : '#059669' }}>
                          {row.saldo < 0 ? `-R$ ${Math.abs(row.saldo).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : `R$ ${row.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                        </td>
                        <td style={{ ...styles.td, fontWeight: '900', color: row.fluxo < 0 ? '#b91c1c' : '#059669', fontSize: '0.9rem' }}>
                          {row.fluxo < 0 ? `-R$ ${Math.abs(row.fluxo).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : `R$ ${row.fluxo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Acordos View */}
      {activeTab === 'agreements' && (
        <div style={styles.tabContent}>
          {/* Action Bar */}
          <div style={styles.actionsBar}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: '700' }}>
                Acordos ({selectedUnit})
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Parcelamentos de fornecedores sincronizados automaticamente com o Contas a Pagar.
              </span>
            </div>

            <button onClick={handleOpenNewAgreement} style={styles.btnPrimary}>
              <Plus size={14} />
              <span>Novo Acordo</span>
            </button>
          </div>

          {/* Form Modal for New/Edit Agreement */}
          {showAddAgreement && (() => {
            const isCustomMode = newAgreement.scheduleType === 'custom';
            const previewCount = Math.max(1, parseInt(newAgreement.installmentCount, 10) || 1);
            const previewEndDate = newAgreement.firstDueDate
              ? addMonthsClamped(newAgreement.firstDueDate, previewCount - 1)
              : '';
            const customRows = newAgreement.customSchedule || [];
            const customTotal = customRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
            const customPaidCount = customRows.filter(r => r.status === 'Pago').length;
            const customPendingCount = customRows.length - customPaidCount;

            return (
              <form onSubmit={handleSaveAgreement} style={{ ...styles.formContainer, border: '2px solid #8b5cf6', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>
                      {newAgreement.id ? 'Editar Acordo' : 'Novo Acordo'}
                    </h4>
                    <div style={{ display: 'inline-flex', backgroundColor: '#e2e8f0', borderRadius: '8px', padding: '2px' }}>
                      {[
                        { id: 'standard', label: 'Padrão' },
                        { id: 'custom', label: 'Personalizado' }
                      ].map(opt => {
                        const active = newAgreement.scheduleType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setNewAgreement(prev => ({ ...prev, scheduleType: opt.id }))}
                            style={{
                              border: 'none',
                              borderRadius: '6px',
                              padding: '0.28rem 0.7rem',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                              backgroundColor: active ? '#7c3aed' : 'transparent',
                              color: active ? '#ffffff' : '#475569'
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <button type="button" onClick={() => setShowAddAgreement(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>

                <div style={styles.formGrid}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>CNPJ</label>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <input
                        type="text"
                        value={newAgreement.cnpj}
                        onChange={e => {
                          const masked = formatCnpjMask(e.target.value);
                          setNewAgreement(prev => ({ ...prev, cnpj: masked }));
                          if (masked.replace(/\D/g, '').length === 14) {
                            handleAgreementCnpjLookup(masked);
                          }
                        }}
                        placeholder="00.000.000/0000-00"
                        style={{ ...styles.input, flex: 1 }}
                      />
                      <button
                        type="button"
                        onClick={() => handleAgreementCnpjLookup(newAgreement.cnpj, true)}
                        disabled={agreementCnpjSearching}
                        style={{ ...styles.btnSecondary, padding: '0 0.75rem', whiteSpace: 'nowrap' }}
                      >
                        {agreementCnpjSearching ? '...' : 'Buscar'}
                      </button>
                    </div>
                    {agreementCnpjStatus && (
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: '600',
                        color: agreementCnpjStatus.type === 'success' ? '#047857' : agreementCnpjStatus.type === 'error' ? '#dc2626' : '#64748b'
                      }}>
                        {agreementCnpjStatus.text}
                      </span>
                    )}
                  </div>

                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Fornecedor</label>
                    <input
                      type="text"
                      value={newAgreement.supplier}
                      onChange={e => setNewAgreement({ ...newAgreement, supplier: e.target.value })}
                      placeholder="Nome do fornecedor"
                      style={styles.input}
                      required
                    />
                  </div>

                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Centro</label>
                    <select
                      value={newAgreement.costCenterId || ''}
                      onChange={e => setNewAgreement({ ...newAgreement, costCenterId: e.target.value })}
                      style={styles.input}
                    >
                      <option value="">Sem centro</option>
                      {costCenters.map(cc => (
                        <option key={cc.id} value={cc.id}>{cc.id} - {cc.name}</option>
                      ))}
                    </select>
                  </div>

                  {!isCustomMode && (
                    <>
                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Parcelas</label>
                        <input
                          type="number"
                          min="1"
                          value={newAgreement.installmentCount}
                          onChange={e => {
                            const cStr = e.target.value;
                            const c = Math.max(1, parseInt(cStr, 10) || 1);
                            const inst = parseFloat(newAgreement.installmentAmount) || 0;
                            const tot = parseFloat(newAgreement.totalAmount) || 0;
                            setNewAgreement(prev => ({
                              ...prev,
                              installmentCount: cStr,
                              totalAmount: inst > 0 ? (inst * c).toFixed(2) : prev.totalAmount,
                              installmentAmount: inst === 0 && tot > 0 ? (tot / c).toFixed(2) : prev.installmentAmount
                            }));
                          }}
                          placeholder="Ex: 34"
                          style={styles.input}
                          required
                        />
                      </div>

                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Parcela</label>
                        <input
                          type="number"
                          step="0.01"
                          value={newAgreement.installmentAmount}
                          onChange={e => {
                            const valStr = e.target.value;
                            const val = parseFloat(valStr) || 0;
                            const c = Math.max(1, parseInt(newAgreement.installmentCount, 10) || 1);
                            setNewAgreement(prev => ({
                              ...prev,
                              installmentAmount: valStr,
                              totalAmount: val > 0 ? (val * c).toFixed(2) : prev.totalAmount
                            }));
                          }}
                          placeholder="Ex: 184728.89"
                          style={styles.input}
                        />
                      </div>

                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Total</label>
                        <input
                          type="number"
                          step="0.01"
                          value={newAgreement.totalAmount}
                          onChange={e => {
                            const totStr = e.target.value;
                            const tot = parseFloat(totStr) || 0;
                            const c = Math.max(1, parseInt(newAgreement.installmentCount, 10) || 1);
                            setNewAgreement(prev => ({
                              ...prev,
                              totalAmount: totStr,
                              installmentAmount: tot > 0 ? (tot / c).toFixed(2) : prev.installmentAmount
                            }));
                          }}
                          placeholder="Ex: 6280782.26"
                          style={styles.input}
                          required
                        />
                      </div>

                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Vencimento</label>
                        <input
                          type="date"
                          value={newAgreement.firstDueDate}
                          onChange={e => setNewAgreement({ ...newAgreement, firstDueDate: e.target.value })}
                          style={styles.input}
                          required
                        />
                        {previewEndDate && (
                          <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: '600' }}>
                            {previewCount}x até {previewEndDate.split('-').reverse().join('/')}
                          </span>
                        )}
                      </div>
                    </>
                  )}

                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Unidade</label>
                    <select
                      value={newAgreement.unit}
                      onChange={e => setNewAgreement({ ...newAgreement, unit: e.target.value })}
                      style={styles.input}
                    >
                      <option value="Betim">Betim</option>
                      <option value="Contagem">Contagem</option>
                      <option value="Taguatinga">Taguatinga</option>
                      <option value="Matriz">Matriz</option>
                    </select>
                  </div>

                  <div style={{ ...styles.inputGroup, gridColumn: 'span 2' }}>
                    <label style={styles.label}>Observações</label>
                    <input
                      type="text"
                      value={newAgreement.notes}
                      onChange={e => setNewAgreement({ ...newAgreement, notes: e.target.value })}
                      placeholder="Ex: Entrada + honorários + parcelas mensais"
                      style={styles.input}
                    />
                  </div>
                </div>

                {isCustomMode && (
                  <div style={{ marginTop: '1rem', border: '1px solid #cbd5e1', borderRadius: '10px', backgroundColor: '#f8fafc', padding: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.7rem' }}>
                      <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>Cronograma</strong>
                      <button
                        type="button"
                        onClick={handleAddCustomScheduleRow}
                        style={{ ...styles.btnSecondary, padding: '0.28rem 0.65rem', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                      >
                        <Plus size={13} />
                        <span>Lançamento</span>
                      </button>
                    </div>

                    {/* Gerador rápido opcional (Entrada + N parcelas) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '0.45rem', alignItems: 'end', padding: '0.6rem', backgroundColor: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: '8px', marginBottom: '0.75rem' }}>
                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Entrada</label>
                        <input
                          type="number"
                          step="0.01"
                          value={customQuickFill.entryAmount}
                          onChange={e => setCustomQuickFill(prev => ({ ...prev, entryAmount: e.target.value }))}
                          placeholder="0,00"
                          style={{ ...styles.input, padding: '0.32rem 0.45rem', fontSize: '0.76rem' }}
                        />
                      </div>
                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Data</label>
                        <input
                          type="date"
                          value={customQuickFill.entryDate}
                          onChange={e => setCustomQuickFill(prev => ({ ...prev, entryDate: e.target.value }))}
                          style={{ ...styles.input, padding: '0.32rem 0.45rem', fontSize: '0.76rem' }}
                        />
                      </div>
                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Parcelas</label>
                        <input
                          type="number"
                          min="0"
                          value={customQuickFill.installmentCount}
                          onChange={e => setCustomQuickFill(prev => ({ ...prev, installmentCount: e.target.value }))}
                          placeholder="4"
                          style={{ ...styles.input, padding: '0.32rem 0.45rem', fontSize: '0.76rem' }}
                        />
                      </div>
                      <div style={styles.inputGroup}>
                        <label style={styles.label}>Valor</label>
                        <input
                          type="number"
                          step="0.01"
                          value={customQuickFill.installmentAmount}
                          onChange={e => setCustomQuickFill(prev => ({ ...prev, installmentAmount: e.target.value }))}
                          placeholder="0,00"
                          style={{ ...styles.input, padding: '0.32rem 0.45rem', fontSize: '0.76rem' }}
                        />
                      </div>
                      <div style={styles.inputGroup}>
                        <label style={styles.label}>1ª Parcela</label>
                        <input
                          type="date"
                          value={customQuickFill.firstInstallmentDate}
                          onChange={e => setCustomQuickFill(prev => ({ ...prev, firstInstallmentDate: e.target.value }))}
                          style={{ ...styles.input, padding: '0.32rem 0.45rem', fontSize: '0.76rem' }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleQuickFillCustomSchedule}
                        style={{ ...styles.btnPrimary, padding: '0.38rem 0.65rem', fontSize: '0.75rem', justifyContent: 'center', height: '30px' }}
                      >
                        Gerar
                      </button>
                    </div>

                    <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#ffffff' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0' }}>Etiqueta</th>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0' }}>Beneficiário</th>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0' }}>Documento</th>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0' }}>Vencimento</th>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0' }}>Valor</th>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0' }}>Status</th>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0' }}>Dados</th>
                            <th style={{ padding: '0.4rem 0.35rem', borderBottom: '1px solid #e2e8f0', width: '32px' }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {customRows.length === 0 ? (
                            <tr>
                              <td colSpan="8" style={{ padding: '0.9rem', textAlign: 'center', color: '#64748b' }}>
                                Use o preenchimento rápido acima ou clique em <strong>Lançamento</strong> para adicionar entradas, honorários e parcelas.
                              </td>
                            </tr>
                          ) : customRows.map(row => (
                            <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '0.3rem 0.25rem' }}>
                                <input
                                  type="text"
                                  value={row.label || ''}
                                  onChange={e => handleUpdateCustomScheduleRow(row.id, 'label', e.target.value)}
                                  placeholder="Entrada"
                                  style={{ ...styles.input, padding: '0.28rem 0.4rem', fontSize: '0.73rem', width: '105px' }}
                                />
                              </td>
                              <td style={{ padding: '0.3rem 0.25rem' }}>
                                <input
                                  type="text"
                                  value={row.beneficiary || ''}
                                  onChange={e => handleUpdateCustomScheduleRow(row.id, 'beneficiary', e.target.value)}
                                  placeholder="Favorecido"
                                  style={{ ...styles.input, padding: '0.28rem 0.4rem', fontSize: '0.73rem', width: '150px' }}
                                />
                              </td>
                              <td style={{ padding: '0.3rem 0.25rem' }}>
                                <input
                                  type="text"
                                  value={row.beneficiaryDoc || ''}
                                  onChange={e => handleUpdateCustomScheduleRow(row.id, 'beneficiaryDoc', e.target.value)}
                                  placeholder="CNPJ/CPF"
                                  style={{ ...styles.input, padding: '0.28rem 0.4rem', fontSize: '0.73rem', width: '125px' }}
                                />
                              </td>
                              <td style={{ padding: '0.3rem 0.25rem' }}>
                                <input
                                  type="date"
                                  value={row.dueDate || ''}
                                  onChange={e => handleUpdateCustomScheduleRow(row.id, 'dueDate', e.target.value)}
                                  style={{ ...styles.input, padding: '0.28rem 0.35rem', fontSize: '0.73rem' }}
                                />
                              </td>
                              <td style={{ padding: '0.3rem 0.25rem' }}>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={row.amount || ''}
                                  onChange={e => handleUpdateCustomScheduleRow(row.id, 'amount', e.target.value)}
                                  placeholder="0,00"
                                  style={{ ...styles.input, padding: '0.28rem 0.4rem', fontSize: '0.73rem', width: '95px', fontWeight: '700' }}
                                />
                              </td>
                              <td style={{ padding: '0.3rem 0.25rem' }}>
                                <select
                                  value={row.status || 'Pendente'}
                                  onChange={e => handleUpdateCustomScheduleRow(row.id, 'status', e.target.value)}
                                  style={{ ...styles.input, padding: '0.28rem 0.35rem', fontSize: '0.73rem' }}
                                >
                                  <option value="Pendente">Pendente</option>
                                  <option value="Pago">Pago</option>
                                </select>
                              </td>
                              <td style={{ padding: '0.3rem 0.25rem' }}>
                                <input
                                  type="text"
                                  value={row.paymentDetails || ''}
                                  onChange={e => handleUpdateCustomScheduleRow(row.id, 'paymentDetails', e.target.value)}
                                  placeholder="Banco / PIX"
                                  style={{ ...styles.input, padding: '0.28rem 0.4rem', fontSize: '0.73rem', width: '160px' }}
                                />
                              </td>
                              <td style={{ padding: '0.3rem 0.25rem', textAlign: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomScheduleRow(row.id)}
                                  style={{ ...styles.actionBtnDelete, padding: '0.24rem' }}
                                  title="Remover"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.6rem', fontSize: '0.78rem', fontWeight: '700', color: '#334155' }}>
                      <span>Lançamentos: {customRows.length}</span>
                      <span style={{ color: '#059669' }}>Pagos: {customPaidCount}</span>
                      <span style={{ color: '#d97706' }}>Pendentes: {customPendingCount}</span>
                      <span style={{ color: '#0f172a' }}>Total: R$ {customTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                )}

                {!newAgreement.id && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.85rem', fontSize: '0.82rem', fontWeight: '600', color: 'var(--text-primary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newAgreement.generatePayables !== false}
                      onChange={e => setNewAgreement({ ...newAgreement, generatePayables: e.target.checked })}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span>Gerar lançamentos no Contas a Pagar</span>
                  </label>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                  <button type="button" onClick={() => setShowAddAgreement(false)} style={styles.btnSecondary}>Cancelar</button>
                  <button type="submit" style={styles.btnSave}>Salvar</button>
                </div>
              </form>
            );
          })()}

          {/* Agreements Table */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {renderSortableHeader('Fornecedor', 'supplier', agreementSort, setAgreementSort)}
                  {renderSortableHeader('Unidade', 'unit', agreementSort, setAgreementSort)}
                  {renderSortableHeader('Total', 'totalAmount', agreementSort, setAgreementSort)}
                  {renderSortableHeader('Parcelas', 'installmentCount', agreementSort, setAgreementSort)}
                  {renderSortableHeader('Parcela', 'installmentAmount', agreementSort, setAgreementSort)}
                  {renderSortableHeader('Progresso', 'paidInstallments', agreementSort, setAgreementSort)}
                  {renderSortableHeader('Status', 'status', agreementSort, setAgreementSort)}
                  <th style={styles.th}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {currentAgreementsList.length === 0 ? (
                  <tr style={styles.tr}>
                    <td colSpan="8" style={{ ...styles.td, textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      Nenhum acordo cadastrado para esta unidade.
                    </td>
                  </tr>
                ) : (
                  sortList(currentAgreementsList, agreementSort).map(agr => {
                    const linked = payableList.filter(p => p.agreementId === agr.id);
                    const linkedCount = linked.length;
                    const paidCount = linkedCount > 0 ? linked.filter(p => isItemPaid(p)).length : (agr.paidInstallments || 0);
                    const totalCount = Math.max(Number(agr.installmentCount) || 0, linkedCount);
                    const pct = totalCount > 0 ? Math.min(100, Math.round((paidCount / totalCount) * 100)) : 0;
                    const isQuitado = totalCount > 0 && paidCount >= totalCount;
                    const effectiveStatus = isQuitado ? 'Quitado' : (agr.status || 'Ativo');
                    const ccObj = costCenters.find(c => c.id === agr.costCenterId);

                    return (
                      <tr
                        key={agr.id}
                        onClick={() => setSelectedAgreementDetailId(agr.id)}
                        style={{ ...styles.tr, cursor: 'pointer' }}
                        title="Clique para ver todas as parcelas"
                      >
                        <td style={styles.td}>
                          <strong style={{ color: '#0f172a' }}>{agr.supplier}</strong>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', marginTop: '0.2rem' }}>
                            {agr.cnpj && (
                              <span style={{ fontSize: '0.7rem', color: '#64748b', fontFamily: 'monospace' }}>
                                {agr.cnpj}
                              </span>
                            )}
                            {ccObj && (
                              <span style={{ fontSize: '0.67rem', fontWeight: '700', padding: '0.08rem 0.4rem', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#475569' }}>
                                {ccObj.id}
                              </span>
                            )}
                            {agr.scheduleType === 'custom' && (
                              <span style={{ fontSize: '0.66rem', fontWeight: '700', padding: '0.08rem 0.4rem', borderRadius: '4px', backgroundColor: '#f3e8ff', color: '#7e22ce' }}>
                                Personalizado
                              </span>
                            )}
                          </div>
                          {agr.notes && <div style={styles.subtext}>{agr.notes}</div>}
                        </td>
                        <td style={styles.td}>{agr.unit || 'Betim'}</td>
                        <td style={{ ...styles.td, fontWeight: '700', color: '#1e293b', whiteSpace: 'nowrap' }}>
                          R$ {(parseFloat(agr.totalAmount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td style={styles.td}>
                          <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.15rem 0.45rem', borderRadius: '4px', backgroundColor: '#e0f2fe', color: '#0369a1' }}>
                            {agr.installmentCount}x
                          </span>
                        </td>
                        <td style={{ ...styles.td, fontWeight: '700', color: agr.scheduleType === 'custom' ? '#7e22ce' : '#059669', whiteSpace: 'nowrap' }}>
                          {agr.scheduleType === 'custom'
                            ? 'Variável'
                            : `R$ ${(parseFloat(agr.installmentAmount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: '125px' }}>
                            <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569' }}>
                              {paidCount} de {totalCount} pagas
                            </span>
                            <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', backgroundColor: isQuitado ? '#059669' : '#0284c7', transition: 'width 0.2s' }} />
                            </div>
                            {linkedCount === 0 && (
                              <span style={{ fontSize: '0.67rem', color: '#d97706', fontWeight: '700' }}>
                                Sem parcelas geradas
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            fontSize: '0.74rem',
                            fontWeight: '700',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '12px',
                            backgroundColor: isQuitado ? '#e0f2fe' : '#d1fae5',
                            color: isQuitado ? '#0369a1' : '#065f46'
                          }}>
                            {effectiveStatus}
                          </span>
                        </td>
                        <td style={styles.td} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', flexWrap: 'nowrap' }}>
                            {linkedCount === 0 && (
                              <button
                                onClick={() => handleGenerateAgreementInstallments(agr)}
                                disabled={generatingAgreementId === agr.id}
                                style={{
                                  padding: '0.28rem 0.5rem',
                                  borderRadius: '6px',
                                  border: '1px solid #a7f3d0',
                                  backgroundColor: '#ecfdf5',
                                  color: '#047857',
                                  fontSize: '0.7rem',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap'
                                }}
                                title="Gerar parcelas no Contas a Pagar"
                              >
                                {generatingAgreementId === agr.id ? '...' : 'Gerar'}
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedAgreementDetailId(agr.id)}
                              style={{ ...styles.actionBtnCheck, backgroundColor: '#f5f3ff', color: '#7c3aed' }}
                              title="Detalhes"
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              onClick={() => handleEditAgreementClick(agr)}
                              style={{ ...styles.actionBtnCheck, backgroundColor: '#f1f5f9', color: '#334155' }}
                              title="Editar"
                            >
                              <Edit size={14} />
                            </button>
                            <button onClick={() => handleDeleteAgreement(agr)} style={styles.actionBtnDelete} title="Excluir">
                              <Trash2 size={14} />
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
        </div>
      )}

      {/* Agreement Installments Detail Modal */}
      {selectedAgreementDetailId && (() => {
        const agr = agreementsList.find(a => a.id === selectedAgreementDetailId);
        if (!agr) return null;
        const linked = payableList
          .filter(p => p.agreementId === agr.id)
          .sort((a, b) => (Number(a.installmentNumber || a.installment || 0) - Number(b.installmentNumber || b.installment || 0)) || String(a.dueDate || '').localeCompare(String(b.dueDate || '')));
        const paidCount = linked.filter(p => isItemPaid(p)).length;
        const totalCount = Math.max(Number(agr.installmentCount) || 0, linked.length);
        const totalVal = linked.length > 0
          ? linked.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0)
          : (parseFloat(agr.totalAmount) || 0);
        const paidVal = linked.reduce((s, p) => s + (isItemPaid(p) ? (parseFloat(p.amount) || 0) : (parseFloat(p.amountPaid) || 0)), 0);
        const openVal = Math.max(0, totalVal - paidVal);
        const pct = totalCount > 0 ? Math.min(100, Math.round((paidCount / totalCount) * 100)) : 0;
        const isQuitado = totalCount > 0 && paidCount >= totalCount;
        const ccObj = costCenters.find(c => c.id === agr.costCenterId);

        return (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999, padding: '1rem' }}>
            <div style={{
              backgroundColor: 'var(--bg-card, #ffffff)',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '940px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border-color, #e2e8f0)',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', padding: '1.1rem 1.35rem', borderBottom: '1px solid var(--border-color, #e2e8f0)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                      {agr.supplier}
                    </h3>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: '700',
                      padding: '0.18rem 0.55rem',
                      borderRadius: '12px',
                      backgroundColor: isQuitado ? '#e0f2fe' : '#d1fae5',
                      color: isQuitado ? '#0369a1' : '#065f46'
                    }}>
                      {isQuitado ? 'Quitado' : 'Ativo'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {agr.cnpj && <span>CNPJ: <strong>{agr.cnpj}</strong></span>}
                    <span>Unidade: <strong>{agr.unit || 'Betim'}</strong></span>
                    {ccObj && <span>Centro: <strong>{ccObj.id} - {ccObj.name}</strong></span>}
                    {agr.firstDueDate && (
                      <span>
                        Período: <strong>{agr.firstDueDate.split('-').reverse().join('/')}</strong> até <strong>{(agr.lastDueDate || addMonthsClamped(agr.firstDueDate, Math.max(0, totalCount - 1))).split('-').reverse().join('/')}</strong>
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAgreementDetailId(null)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.2rem' }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', padding: '0.95rem 1.35rem', backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border-color, #e2e8f0)' }}>
                <div style={{ backgroundColor: '#ffffff', padding: '0.7rem 0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Total</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0f172a', marginTop: '0.15rem' }}>
                    R$ {totalVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div style={{ backgroundColor: '#ffffff', padding: '0.7rem 0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#059669', textTransform: 'uppercase' }}>Pago</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#047857', marginTop: '0.15rem' }}>
                    R$ {paidVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div style={{ backgroundColor: '#ffffff', padding: '0.7rem 0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#d97706', textTransform: 'uppercase' }}>Saldo</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#b45309', marginTop: '0.15rem' }}>
                    R$ {openVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div style={{ backgroundColor: '#ffffff', padding: '0.7rem 0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#0284c7', textTransform: 'uppercase' }}>Progresso</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: '800', color: '#0369a1', marginTop: '0.15rem' }}>
                    {paidCount} / {totalCount} ({pct}%)
                  </div>
                  <div style={{ width: '100%', height: '5px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden', marginTop: '0.3rem' }}>
                    <div style={{ width: `${pct}%`, height: '100%', backgroundColor: '#0284c7' }} />
                  </div>
                </div>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.35rem' }}>
                {linked.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px' }}>
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.88rem', color: '#92400e', fontWeight: '600' }}>
                      Nenhuma parcela deste acordo foi gerada ainda no Contas a Pagar.
                    </p>
                    <button
                      type="button"
                      disabled={generatingAgreementId === agr.id}
                      onClick={() => handleGenerateAgreementInstallments(agr)}
                      style={{ ...styles.btnPrimary, margin: '0 auto' }}
                    >
                      <Plus size={14} />
                      <span>{generatingAgreementId === agr.id ? 'Gerando...' : 'Gerar'}</span>
                    </button>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '8px' }}>
                    <table style={{ ...styles.table, fontSize: '0.8rem' }}>
                      <thead>
                        <tr>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem' }}>Parcela</th>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem' }}>Beneficiário</th>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem' }}>Vencimento</th>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem' }}>Competência</th>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem' }}>Valor</th>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem' }}>Status</th>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem' }}>Pagamento</th>
                          <th style={{ ...styles.th, padding: '0.55rem 0.65rem', textAlign: 'right' }}>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {linked.map(p => {
                          const paid = isItemPaid(p);
                          const padN = String(p.installmentNumber || p.installment || 1).padStart(2, '0');
                          const padT = String(totalCount || p.installmentCount || 1).padStart(2, '0');
                          const itemLabel = p.installmentLabel || p.installmentInfo || `${padN}/${padT}`;
                          return (
                            <tr key={p.id} style={styles.tr}>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem', fontWeight: '700', whiteSpace: 'nowrap' }}>
                                {itemLabel}
                              </td>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem' }}>
                                <div style={{ fontWeight: '600', color: '#0f172a' }}>{p.supplier || agr.supplier}</div>
                                {p.cnpj && <div style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'monospace' }}>{p.cnpj}</div>}
                                {p.notes && <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.1rem' }}>{p.notes}</div>}
                              </td>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem', whiteSpace: 'nowrap' }}>
                                {p.dueDate ? p.dueDate.split('-').reverse().join('/') : '-'}
                              </td>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem', color: '#64748b' }}>
                                {p.competence || (p.dueDate ? p.dueDate.substring(0, 7) : '-')}
                              </td>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem', fontWeight: '700', whiteSpace: 'nowrap' }}>
                                R$ {(parseFloat(p.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </td>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem' }}>
                                <span style={{
                                  fontSize: '0.7rem',
                                  fontWeight: '700',
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: '10px',
                                  backgroundColor: paid ? '#d1fae5' : (p.status === 'PAGO_PARCIAL' ? '#fef3c7' : '#f1f5f9'),
                                  color: paid ? '#065f46' : (p.status === 'PAGO_PARCIAL' ? '#92400e' : '#475569')
                                }}>
                                  {paid ? 'Pago' : (p.status === 'PAGO_PARCIAL' ? 'Parcial' : 'Pendente')}
                                </span>
                              </td>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                                {p.paymentDate ? p.paymentDate.split('-').reverse().join('/') : '—'}
                              </td>
                              <td style={{ ...styles.td, padding: '0.5rem 0.65rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', gap: '0.3rem' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePayableStatus(p)}
                                    style={{
                                      padding: '0.24rem 0.55rem',
                                      borderRadius: '6px',
                                      border: 'none',
                                      fontSize: '0.7rem',
                                      fontWeight: '700',
                                      cursor: 'pointer',
                                      backgroundColor: paid ? '#fee2e2' : '#d1fae5',
                                      color: paid ? '#991b1b' : '#065f46'
                                    }}
                                  >
                                    {paid ? 'Estornar' : 'Baixar'}
                                  </button>
                                  {!paid && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const remaining = Math.max(0, (parseFloat(p.amount) || 0) - (parseFloat(p.amountPaid) || 0));
                                        openPartialPaymentModal(p, remaining > 0 ? remaining : '');
                                      }}
                                      style={{
                                        padding: '0.24rem 0.55rem',
                                        borderRadius: '6px',
                                        border: '1px solid #fde68a',
                                        backgroundColor: '#fffbeb',
                                        color: '#92400e',
                                        fontSize: '0.7rem',
                                        fontWeight: '700',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Parcial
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
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', padding: '0.85rem 1.35rem', borderTop: '1px solid var(--border-color, #e2e8f0)', backgroundColor: '#f8fafc' }}>
                <button type="button" onClick={() => setSelectedAgreementDetailId(null)} style={styles.btnSecondary}>
                  Fechar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Partial Payment Modal */}
      {partialItem && (() => {
        const boletoDueDate = partialItem.digitableLine ? (extractDueDateFromDigitableLine(partialItem.digitableLine) || '') : '';
        const effectiveDueDate = partialItem.dueDate || boletoDueDate || '';
        const formatBrDate = (iso) => (iso ? String(iso).split('-').reverse().join('/') : '-');
        const isOverdue = Boolean(effectiveDueDate && effectiveDueDate < todayStr);
        const totalAmt = parseFloat(partialItem.amount) || 0;
        const prevPaid = parseFloat(partialItem.amountPaid) || 0;
        const remainingDue = Math.max(0, Number((totalAmt - prevPaid).toFixed(2)));
        const typedAmount = parseFloat(partialAmountPaid) || 0;
        const isPartialFlow = prevPaid > 0 || (typedAmount > 0 && typedAmount < remainingDue - 0.009);

        return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', borderRadius: '12px', padding: '1.5rem', width: '90%', maxWidth: '480px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', border: '1px solid var(--border-color, #e2e8f0)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary, #0f172a)', fontWeight: '800' }}>
                {isPartialFlow ? 'Baixa Parcial' : 'Baixa'}
              </h3>
              <button onClick={() => {
                setPartialItem(null);
                setPartialPaymentDate(new Date().toISOString().substring(0, 10));
              }} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ marginBottom: '1rem', backgroundColor: 'var(--surface-muted, #f8fafc)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #334155)' }}>Fornecedor: <strong>{partialItem.supplier}</strong></div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #334155)' }}>NF: <strong>{partialItem.invoiceNumber || '-'}</strong></div>
              <div style={{ fontSize: '0.85rem', color: isOverdue ? '#dc2626' : 'var(--text-secondary, #334155)', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span>Vencimento: <strong>{formatBrDate(effectiveDueDate)}</strong></span>
                {isOverdue && (
                  <span style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '0.08rem 0.45rem', borderRadius: '999px', fontSize: '0.7rem', fontWeight: '700' }}>
                    Vencido
                  </span>
                )}
              </div>
              {boletoDueDate && partialItem.dueDate && boletoDueDate !== partialItem.dueDate && (
                <div style={{ fontSize: '0.82rem', color: '#b45309', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '0.25rem 0.5rem', marginTop: '0.1rem' }}>
                  Boleto: <strong>{formatBrDate(boletoDueDate)}</strong>
                </div>
              )}
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #334155)' }}>Total: <strong>R$ {totalAmt.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
              {prevPaid > 0 && (
                <>
                  <div style={{ fontSize: '0.85rem', color: '#059669' }}>Pago: <strong>R$ {prevPaid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                  <div style={{ fontSize: '0.85rem', color: '#dc2626' }}>Saldo: <strong>R$ {remainingDue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                </>
              )}
            </div>

            <form onSubmit={handleConfirmPartialPayment}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Pagamento</label>
                <input 
                  type="date" 
                  value={partialPaymentDate} 
                  onChange={e => setPartialPaymentDate(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Valor</label>
                <input 
                  type="number" 
                  step="0.01" 
                  value={partialAmountPaid} 
                  onChange={e => setPartialAmountPaid(e.target.value)}
                  style={{ ...styles.input, fontSize: '1rem', fontWeight: '700', color: '#10b981' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" onClick={() => {
                  setPartialItem(null);
                  setPartialPaymentDate(new Date().toISOString().substring(0, 10));
                }} style={styles.btnSecondary}>Cancelar</button>
                <button type="submit" style={styles.btnSave}>Confirmar</button>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {/* Import Betim Spreadsheet Modal */}
      {showImportBetimModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', borderRadius: '14px', padding: '1.75rem', width: '90%', maxWidth: '600px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', border: '1px solid var(--border-color, #e2e8f0)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileSpreadsheet size={22} color="#059669" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary, #0f172a)', fontWeight: '800' }}>
                  Importar Planilha Betim
                </h3>
              </div>
              <button onClick={() => setShowImportBetimModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary, #475569)', lineHeight: '1.5' }}>
              O sistema identificou o arquivo do fluxo de caixa de <strong>Betim (2026)</strong>. Todos os 32 lançamentos (CEMIG, VFB Brasil, Farmarin, FGTS, PIS, Martins Costa, Copasa, DCTFWeb, Folha e Vantive) serão sincronizados e categorizados por Centro de Custos.
            </p>

            <div style={{ backgroundColor: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '8px', padding: '0.85rem', marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: '700', color: '#10b981', marginBottom: '0.3rem' }}>Resumo da Estrutura a Importar:</div>
              <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <li>Mapeamento automático de Mês de Competência (Jun/25 a Ago/26)</li>
                <li>Vincular Centros de Custo: Insumos (1.1), Equipamentos (1.2), Energia/Água (2.1), RH/Folha (3.1), Impostos (3.2)</li>
                <li>Preservar número das parcelas (ex: 02/14, 4-6) e pagamentos parciais executados</li>
              </ul>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button onClick={() => setShowImportBetimModal(false)} style={styles.btnSecondary}>Cancelar</button>
              <button onClick={handleImportBetimData} style={styles.btnPrimary}>
                <CheckCircle2 size={16} /> Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFX / CSV Statement Import Summary Modal */}
      {ofxSummaryModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: 'var(--bg-card, #ffffff)', borderRadius: '16px', padding: '1.75rem', width: '92%', maxWidth: '850px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', border: '1px solid var(--border-color, #e2e8f0)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary, #0f172a)', fontWeight: '800' }}>
                    Extrato Bancário
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {ofxSummaryModal.bankName} • {ofxSummaryModal.fileName}
                  </span>
                </div>
              </div>
              <button onClick={() => setOfxSummaryModal(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            {/* Quick Metrics Bar */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--surface-muted, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase' }}>Total de Lançamentos</span>
                <div style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-primary)' }}>{ofxSummaryModal.totalTransactions}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: '700', textTransform: 'uppercase' }}>Matches Encontrados</span>
                <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#059669' }}>{ofxSummaryModal.matchedCount}</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--surface-muted, #f8fafc)', border: '1px solid var(--border-color, #e2e8f0)' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase' }}>Status de Importação</span>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#10b981', marginTop: '0.2rem' }}>Salvo no Extrato</div>
              </div>
            </div>

            {/* Transactions Preview Table */}
            <div style={{ flex: 1, overflowY: 'auto', border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '8px', marginBottom: '1rem', minHeight: '180px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ position: 'sticky', top: 0, backgroundColor: 'var(--surface-muted, #f8fafc)', zIndex: 1 }}>
                    <th style={{ ...styles.th, padding: '0.5rem 0.75rem' }}>Data</th>
                    <th style={{ ...styles.th, padding: '0.5rem 0.75rem' }}>Descrição</th>
                    <th style={{ ...styles.th, padding: '0.5rem 0.75rem' }}>Tipo</th>
                    <th style={{ ...styles.th, padding: '0.5rem 0.75rem' }}>Valor</th>
                    <th style={{ ...styles.th, padding: '0.5rem 0.75rem' }}>Correspondência</th>
                  </tr>
                </thead>
                <tbody>
                  {ofxSummaryModal.transactions.map((t, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color, #f1f5f9)', fontSize: '0.8rem' }}>
                      <td style={{ padding: '0.5rem 0.75rem', whiteSpace: 'nowrap' }}>{t.date ? String(t.date).split('-').reverse().join('/') : '-'}</td>
                      <td style={{ padding: '0.5rem 0.75rem', fontWeight: '600' }}>{t.description}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        <span style={{
                          backgroundColor: t.type === 'Crédito' ? '#d1fae5' : '#fee2e2',
                          color: t.type === 'Crédito' ? '#065f46' : '#991b1b',
                          padding: '0.15rem 0.4rem',
                          borderRadius: '4px',
                          fontWeight: '700',
                          fontSize: '0.72rem'
                        }}>
                          {t.type}
                        </span>
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', fontWeight: '700', color: t.type === 'Crédito' ? '#10b981' : '#ef4444', whiteSpace: 'nowrap' }}>
                        {t.type === 'Crédito' ? '+' : '-'} R$ {Math.abs(parseFloat(t.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        {t.matchedTitleId ? (
                          <span style={{ color: '#059669', fontWeight: '700', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <CheckCircle2 size={13} /> {t.matchedTitleDesc}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Sem título correspondente</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button onClick={() => setOfxSummaryModal(null)} style={styles.btnSecondary}>
                Fechar
              </button>
              {ofxSummaryModal.matchedCount > 0 && (
                <button 
                  onClick={handleAutoReconcileAllMatches} 
                  style={{ ...styles.btnPrimary, backgroundColor: '#059669', borderColor: '#059669' }}
                >
                  <CheckCircle2 size={16} /> Conciliar ({ofxSummaryModal.matchedCount})
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reports Modal */}
      {isReportsOpen && (
        <FinanceReportsModal 
          onClose={() => setIsReportsOpen(false)}
          payableList={currentPayableList}
          receivableList={currentReceivableList}
          costCenters={costCenters}
          tenantSettings={tenantSettings || undefined}
        />
      )}

      {/* Sicoob CNAB 240 Remessa Modal */}
      {showCnabModal && (
        <CnabExportModal
          onClose={() => setShowCnabModal(false)}
          payableList={payableList}
          tenantSettings={tenantSettings}
          onSaveTenantSettings={setTenantSettings}
        />
      )}

      {/* Modal de Pré-visualização do Boleto */}
      {previewBoletoItem && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '840px', width: '92%', height: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-color)', backgroundColor: '#fff' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={20} color="#0284c7" />
                  Boleto — {previewBoletoItem.supplier}
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  NF #{previewBoletoItem.invoiceNumber || 'S/N'} • Vencimento: {previewBoletoItem.dueDate ? previewBoletoItem.dueDate.split('-').reverse().join('/') : '-'} • R$ {parseFloat(previewBoletoItem.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <button onClick={() => setPreviewBoletoItem(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} color="var(--text-secondary)" />
              </button>
            </div>

            {/* Linha digitável, PIX Copia e Cola ou Chave PIX com botão de cópia */}
            {previewBoletoItem.digitableLine && (
              <div style={{ padding: '0.75rem 1.25rem', backgroundColor: '#f0fdf4', borderBottom: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '240px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#166534', whiteSpace: 'nowrap' }}>
                    {isPixCopyPaste(previewBoletoItem.digitableLine)
                      ? 'PIX Copia e Cola:'
                      : isPixKeyCode(previewBoletoItem.digitableLine)
                        ? 'Chave PIX:'
                        : 'Linha Digitável:'}
                  </span>
                  <code style={{ fontSize: '0.85rem', color: '#14532d', backgroundColor: '#fff', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid #86efac', fontFamily: 'monospace', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {previewBoletoItem.digitableLine}
                  </code>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const isEmv = isPixCopyPaste(previewBoletoItem.digitableLine);
                      const isKey = isPixKeyCode(previewBoletoItem.digitableLine);
                      navigator.clipboard?.writeText(previewBoletoItem.digitableLine);
                      setCopiedToast(
                        isEmv ? 'PIX Copia e Cola copiado!'
                          : isKey ? 'Chave PIX copiada!'
                          : 'Linha digitável copiada!'
                      );
                      setTimeout(() => setCopiedToast(''), 3000);
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.35rem 0.75rem', backgroundColor: '#166534', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer' }}
                  >
                    <Copy size={14} /> Copiar
                  </button>
                  {previewBoletoItem.boletoUrl && (
                    <a
                      href={previewBoletoItem.boletoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.35rem 0.75rem', backgroundColor: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '600', textDecoration: 'none', cursor: 'pointer' }}
                    >
                      <ArrowUpRight size={14} /> Abrir
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Visualizador do Arquivo */}
            <div style={{ flex: 1, backgroundColor: '#f8fafc', overflow: 'hidden', display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
              {previewBoletoItem.boletoUrl ? (
                previewBoletoItem.boletoUrl.includes('image') || previewBoletoItem.boletoFileName?.match(/\.(png|jpg|jpeg|webp)$/i) ? (
                  <img
                    src={previewBoletoItem.boletoUrl}
                    alt="Boleto"
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <iframe
                    src={previewBoletoItem.boletoUrl}
                    title="Boleto PDF"
                    style={{ width: '100%', height: '100%', border: 'none' }}
                  />
                )
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  <FileText size={48} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                  <p>Arquivo do boleto não anexado ou indisponível.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cost Centers Management Modal */}
      {showCostCentersModal && (() => {
        const term = costCenterSearch.trim().toLowerCase();
        const sortedCenters = [...costCenters]
          .sort((a, b) => String(a.code || a.id).localeCompare(String(b.code || b.id), undefined, { numeric: true }))
          .filter(cc => {
            if (!term) return true;
            return `${cc.code || cc.id} ${cc.name || ''} ${cc.parentName || ''}`.toLowerCase().includes(term);
          });

        return (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999, padding: '1rem' }}>
            <div style={{
              backgroundColor: 'var(--bg-card, #ffffff)',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '820px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border-color, #e2e8f0)',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-color, #e2e8f0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Layers size={18} color="#10b981" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                    Centros de Custo
                  </h3>
                  <span style={{ fontSize: '0.72rem', fontWeight: '700', padding: '0.12rem 0.5rem', borderRadius: '999px', backgroundColor: '#ecfdf5', color: '#047857' }}>
                    {costCenters.length}
                  </span>
                </div>
                <button type="button" onClick={() => setShowCostCentersModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveCostCenter} style={{ padding: '0.95rem 1.25rem', backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border-color, #e2e8f0)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(190px, 1.4fr) 100px minmax(200px, 2fr) auto', gap: '0.6rem', alignItems: 'end' }}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Grupo</label>
                    <select
                      value={costCenterForm.parentId}
                      onChange={e => {
                        const pId = e.target.value;
                        setCostCenterForm(prev => ({
                          ...prev,
                          parentId: pId,
                          code: prev.id ? prev.code : computeNextCostCenterCode(pId, costCenters)
                        }));
                      }}
                      style={styles.input}
                    >
                      {COST_CENTER_GROUPS.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Código</label>
                    <input
                      type="text"
                      value={costCenterForm.code}
                      onChange={e => setCostCenterForm(prev => ({ ...prev, code: e.target.value }))}
                      placeholder="Ex: 5.6"
                      style={styles.input}
                      required
                    />
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Nome</label>
                    <input
                      type="text"
                      value={costCenterForm.name}
                      onChange={e => setCostCenterForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Ex: Empréstimo"
                      style={styles.input}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {costCenterForm.id && (
                      <button
                        type="button"
                        onClick={() => setCostCenterForm({ id: '', parentId: '5', code: computeNextCostCenterCode('5', costCenters), name: '' })}
                        style={{ ...styles.btnSecondary, padding: '0.45rem 0.7rem' }}
                      >
                        Cancelar
                      </button>
                    )}
                    <button type="submit" disabled={savingCostCenter} style={{ ...styles.btnSave, whiteSpace: 'nowrap' }}>
                      {savingCostCenter ? '...' : (costCenterForm.id ? 'Atualizar' : 'Adicionar')}
                    </button>
                  </div>
                </div>
              </form>

              <div style={{ padding: '0.75rem 1.25rem 0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '0.6rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="text"
                    value={costCenterSearch}
                    onChange={e => setCostCenterSearch(e.target.value)}
                    placeholder="Buscar centro..."
                    style={{ ...styles.input, width: '100%', paddingLeft: '1.9rem', boxSizing: 'border-box' }}
                  />
                </div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600' }}>
                  {sortedCenters.length} exibido(s)
                </span>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '0 1.25rem 1rem' }}>
                <div style={{ border: '1px solid var(--border-color, #e2e8f0)', borderRadius: '8px', overflow: 'hidden' }}>
                  <table style={{ ...styles.table, fontSize: '0.8rem' }}>
                    <thead>
                      <tr>
                        <th style={{ ...styles.th, padding: '0.5rem 0.65rem', width: '72px' }}>Código</th>
                        <th style={{ ...styles.th, padding: '0.5rem 0.65rem' }}>Nome</th>
                        <th style={{ ...styles.th, padding: '0.5rem 0.65rem' }}>Grupo</th>
                        <th style={{ ...styles.th, padding: '0.5rem 0.65rem', textAlign: 'center', width: '76px' }}>Vínculos</th>
                        <th style={{ ...styles.th, padding: '0.5rem 0.65rem', textAlign: 'right', width: '88px' }}>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedCenters.map(cc => {
                        const linkedCount = payableList.filter(p => p.costCenterId === cc.id).length;
                        return (
                          <tr key={cc.id} style={styles.tr}>
                            <td style={{ ...styles.td, padding: '0.45rem 0.65rem', fontWeight: '800', color: '#047857', whiteSpace: 'nowrap' }}>
                              {cc.code || cc.id}
                            </td>
                            <td style={{ ...styles.td, padding: '0.45rem 0.65rem', fontWeight: '600', color: '#0f172a' }}>
                              {cc.name}
                            </td>
                            <td style={{ ...styles.td, padding: '0.45rem 0.65rem', color: '#64748b', fontSize: '0.73rem' }}>
                              {cc.parentName || `Grupo ${cc.parentId || '-'}`}
                            </td>
                            <td style={{ ...styles.td, padding: '0.45rem 0.65rem', textAlign: 'center' }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: '700', padding: '0.1rem 0.45rem', borderRadius: '999px', backgroundColor: linkedCount > 0 ? '#e0f2fe' : '#f1f5f9', color: linkedCount > 0 ? '#0369a1' : '#64748b' }}>
                                {linkedCount}
                              </span>
                            </td>
                            <td style={{ ...styles.td, padding: '0.45rem 0.65rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                                <button
                                  type="button"
                                  onClick={() => handleEditCostCenter(cc)}
                                  style={{ ...styles.actionBtnCheck, padding: '0.25rem', backgroundColor: '#f1f5f9', color: '#334155' }}
                                  title="Editar"
                                >
                                  <Edit size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCostCenter(cc)}
                                  style={{ ...styles.actionBtnDelete, padding: '0.25rem' }}
                                  title="Excluir"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Floating Toast Notification for Copy */}
      {copiedToast && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          backgroundColor: '#065f46',
          color: '#fff',
          padding: '0.65rem 1.25rem',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.85rem',
          fontWeight: '600',
          zIndex: 9999
        }}>
          <Check size={16} />
          <span>{copiedToast}</span>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  tabsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color, #e2e8f0)',
    marginBottom: '0.5rem',
    overflowX: 'auto',
    gap: '0.5rem',
  },
  tabs: {
    display: 'flex',
    gap: '0.35rem',
    flexWrap: 'wrap',
  },
  tabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.65rem 1rem',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--text-secondary, #64748b)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    whiteSpace: 'nowrap',
    borderRadius: '6px 6px 0 0',
  },
  tabBtnActive: {
    color: '#10b981',
    borderBottom: '2px solid #10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  refreshBtn: {
    padding: '0.5rem',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-card, #fff)',
    border: '1px solid var(--border-color, #e2e8f0)',
    color: 'var(--text-secondary, #64748b)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  kpiCard: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '12px',
    padding: '1.25rem',
    boxShadow: 'var(--shadow-sm, 0 1px 3px 0 rgba(0, 0, 0, 0.05))',
  },
  kpiHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  kpiLabel: {
    fontSize: '0.775rem',
    color: 'var(--text-secondary, #64748b)',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--text-primary, #0f172a)',
    display: 'block',
    margin: '0.25rem 0',
  },
  kpiFooter: {
    fontSize: '0.75rem',
    color: 'var(--text-muted, #94a3b8)',
  },
  dashboardSplit: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
    gap: '1.5rem',
    marginTop: '1rem',
  },
  dashboardSection: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '12px',
    padding: '1.5rem',
    boxShadow: 'var(--shadow-sm, 0 1px 3px 0 rgba(0, 0, 0, 0.05))',
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '700',
    color: 'var(--text-primary, #0f172a)',
    marginBottom: '1.25rem',
  },
  chartBarWrapper: {
    marginBottom: '1.25rem',
  },
  chartBarLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    color: 'var(--text-secondary, #475569)',
    marginBottom: '0.5rem',
  },
  progressBarBg: {
    height: '10px',
    backgroundColor: 'var(--border-color, #e2e8f0)',
    borderRadius: '5px',
    overflow: 'hidden',
    marginBottom: '0.25rem',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: '5px',
  },
  barPercentage: {
    fontSize: '0.75rem',
    color: 'var(--text-muted, #94a3b8)',
  },
  costItem: {
    marginBottom: '0.75rem',
  },
  costInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
    color: 'var(--text-secondary, #475569)',
    marginBottom: '0.25rem',
  },
  costCatName: {
    fontWeight: '600',
  },
  costPerc: {
    fontWeight: '700',
    color: 'var(--text-secondary, #64748b)',
  },
  costBarBg: {
    height: '6px',
    backgroundColor: 'var(--surface-muted, #f1f5f9)',
    borderRadius: '3px',
    overflow: 'hidden',
    marginBottom: '0.25rem',
  },
  costBarFill: {
    height: '100%',
    borderRadius: '3px',
  },
  costValue: {
    fontSize: '0.75rem',
    color: 'var(--text-muted, #94a3b8)',
  },
  tabContent: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '12px',
    padding: '1.25rem',
    boxShadow: 'var(--shadow-sm, 0 1px 3px 0 rgba(0, 0, 0, 0.05))',
  },
  actionsBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
  filtersGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  filterBadge: {
    padding: '0.35rem 0.75rem',
    borderRadius: '16px',
    backgroundColor: 'var(--surface-muted, #f1f5f9)',
    border: '1px solid var(--border-color, #e2e8f0)',
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--text-secondary, #475569)',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  filterBadgeActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
    color: '#fff',
  },
  xmlBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.45rem 1rem',
    borderRadius: '8px',
    backgroundColor: '#ecfdf5',
    border: '1px solid #a7f3d0',
    color: '#047857',
    fontSize: '0.825rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  btnPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.45rem 1rem',
    borderRadius: '8px',
    backgroundColor: '#10b981',
    border: 'none',
    color: '#fff',
    fontSize: '0.825rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  tableWrapper: {
    overflowX: 'auto',
    overflowY: 'auto',
    maxHeight: 'calc(100vh - 270px)',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '10px',
    position: 'relative',
    backgroundColor: 'var(--bg-card, #ffffff)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    position: 'sticky',
    top: 0,
    backgroundColor: 'var(--surface-muted, #f8fafc)',
    zIndex: 2,
    textAlign: 'left',
    padding: '0.75rem 1rem',
    borderBottom: '1px solid var(--border-color, #e2e8f0)',
    color: 'var(--text-secondary, #475569)',
    fontSize: '0.78rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid var(--border-color, #f1f5f9)',
    transition: 'background-color 0.2s',
  },
  td: {
    padding: '0.75rem 1rem',
    fontSize: '0.85rem',
    color: 'var(--text-primary, #0f172a)',
    verticalAlign: 'middle',
  },
  subtext: {
    fontSize: '0.75rem',
    color: 'var(--text-muted, #94a3b8)',
    marginTop: '0.15rem',
  },
  statusBadge: {
    display: 'inline-flex',
    padding: '0.2rem 0.5rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    cursor: 'pointer',
  },
  actionBtnCheck: {
    padding: '0.35rem',
    borderRadius: '6px',
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    color: '#15803d',
    cursor: 'pointer',
  },
  actionBtnDelete: {
    padding: '0.35rem',
    borderRadius: '6px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#b91c1c',
    cursor: 'pointer',
  },
  formContainer: {
    backgroundColor: 'var(--surface-muted, #f8fafc)',
    border: '1px solid var(--border-color, #e2e8f0)',
    borderRadius: '10px',
    padding: '1.25rem',
    marginBottom: '1.25rem',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '1rem',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  label: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--text-secondary, #475569)',
  },
  input: {
    padding: '0.45rem',
    borderRadius: '6px',
    border: '1px solid var(--border-color, #cbd5e1)',
    backgroundColor: 'var(--bg-card, #ffffff)',
    color: 'var(--text-primary, #0f172a)',
    fontSize: '0.825rem',
    outline: 'none',
  },
  btnSecondary: {
    padding: '0.45rem 1rem',
    borderRadius: '6px',
    backgroundColor: 'var(--surface-muted, #e2e8f0)',
    border: '1px solid var(--border-color, #cbd5e1)',
    color: 'var(--text-secondary, #475569)',
    fontSize: '0.825rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  btnSave: {
    padding: '0.45rem 1rem',
    borderRadius: '6px',
    backgroundColor: '#10b981',
    border: 'none',
    color: '#fff',
    fontSize: '0.825rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  apacAlertBanner: {
    display: 'flex',
    alignItems: 'center',
    padding: '1rem',
    backgroundColor: '#fef3c7',
    border: '1px solid #fde68a',
    borderRadius: '8px',
    color: '#92400e',
    fontSize: '0.825rem',
    marginBottom: '1.25rem',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  modalCard: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    borderRadius: '16px',
    border: '1px solid var(--border-color, #e2e8f0)',
    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
    overflow: 'hidden',
  }
};
