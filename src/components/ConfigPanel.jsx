import React, { useState, useEffect } from 'react';
import { usePersistedTab } from '../hooks/usePersistedTab';
import { dbService } from '../firebase';
import { 
  Settings, Users, Shield, Globe, Database, Key, Check, Plus, X, 
  Trash2, ShieldAlert, ShieldCheck, CheckCircle2, Copy, Download, Upload, Palette,
  ListFilter, Edit, Warehouse, KeyRound, RefreshCw, Clock, Mail, Activity, Calendar, Sparkles,
  DollarSign, AlertTriangle, AlertCircle, FileText, Sliders, ShoppingCart, LayoutGrid,
  List, LayoutList, Search, Ban, CheckCircle
} from 'lucide-react';
import EmailSettingsTab from './config/EmailSettingsTab';
import PurchasingSettingsTab from './config/PurchasingSettingsTab';
import FinanceBackupSettingsCard from './config/FinanceBackupSettingsCard';
import UserModuleOverridesGrid from './config/UserModuleOverridesGrid';
import { sanitizeModuleOverridesForProfile, summarizeUserModuleOverrides } from '../utils/moduleAccess';
import { getUserNotificationEmail } from '../services/firebase/authService';
import ThemeToggle from './common/ThemeToggle';
import { 
  PASSWORD_DIFFICULTY_LEVELS, 
  getEffectivePasswordPolicy, 
  validatePasswordAgainstPolicy 
} from '../utils/passwordPolicy';
import { financialService } from '../services/firebase/financialService';
import { 
  DEFAULT_FINANCE_TABS_CONFIG, 
  DEFAULT_FINANCE_BUTTONS_CONFIG, 
  DEFAULT_FINANCE_REPORTS_CONFIG 
} from './FinancePanel';
import { FINANCIAL_REPORTS_LIST } from './FinanceReportsModal';
import { DEFAULT_SESMT_TABS_CONFIG, SESMT_TABS_LIST } from '../data/sesmtConstants';

const FINANCE_TABS_LIST = [
  { id: 'dashboard', label: 'Dashboard', desc: 'Indicadores gerais e visão analítica' },
  { id: 'payable', label: 'Pagar', desc: 'Contas e títulos a pagar' },
  { id: 'receivable', label: 'Receber', desc: 'Faturas e receitas a receber' },
  { id: 'budget', label: 'Orçamento', desc: 'Planejamento orçamentário mensal' },
  { id: 'cashflow_projection', label: 'Projeção', desc: 'Fluxo de caixa projetado' },
  { id: 'agreements', label: 'Acordos', desc: 'Gestão de parcelamentos com credores' },
  { id: 'installments', label: 'Dívidas', desc: 'Controle de dívidas e financiamentos' },
  { id: 'reconciliation', label: 'Conciliação', desc: 'Conferência de extratos bancários' },
  { id: 'dre', label: 'DRE', desc: 'Demonstrativo de resultado do exercício' },
];

const FINANCE_BUTTONS_LIST = [
  { id: 'cnabHeader', label: 'CNAB', desc: 'Botão de exportação CNAB no cabeçalho do módulo' },
  { id: 'remessaPayable', label: 'Remessa', desc: 'Botão de remessa bancária no contas a pagar' },
  { id: 'syncStockPayable', label: 'Sincronizar', desc: 'Botão de sincronização com o estoque no contas a pagar' },
];

export default function ConfigPanel({ currentUser }) {
  const [activeTab, setActiveTab] = usePersistedTab('config', 'branding'); // 'branding' | 'profiles' | 'users' | 'passwords' | 'locations' | 'categories' | 'email' | 'integrations' | 'logs' | 'schedules'
  
  // Data States
  const [tenantSettings, setTenantSettings] = useState({ name: '', cnpj: '', logo: '', themeColor: '#ec4899' });
  const [passwordPolicyForm, setPasswordPolicyForm] = useState(getEffectivePasswordPolicy());
  const [passwordTesterInput, setPasswordTesterInput] = useState('');
  const [profiles, setProfiles] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [stockLocations, setStockLocations] = useState([]);

  // Finance Tabs Configuration & Wipe State
  const [financeTabsConfig, setFinanceTabsConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('nexa_finance_tabs_config');
      return saved ? { ...DEFAULT_FINANCE_TABS_CONFIG, ...JSON.parse(saved) } : { ...DEFAULT_FINANCE_TABS_CONFIG };
    } catch {
      return { ...DEFAULT_FINANCE_TABS_CONFIG };
    }
  });

  // SESMT Tabs Visibility Configuration
  const [sesmtTabsConfig, setSesmtTabsConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('nexa_sesmt_tabs_config');
      return saved ? { ...DEFAULT_SESMT_TABS_CONFIG, ...JSON.parse(saved) } : { ...DEFAULT_SESMT_TABS_CONFIG };
    } catch {
      return { ...DEFAULT_SESMT_TABS_CONFIG };
    }
  });

  // Finance Buttons Configuration State
  const [financeButtonsConfig, setFinanceButtonsConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('nexa_finance_buttons_config');
      return saved ? { ...DEFAULT_FINANCE_BUTTONS_CONFIG, ...JSON.parse(saved) } : { ...DEFAULT_FINANCE_BUTTONS_CONFIG };
    } catch {
      return { ...DEFAULT_FINANCE_BUTTONS_CONFIG };
    }
  });

  // Finance Reports Configuration State
  const [financeReportsConfig, setFinanceReportsConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('nexa_finance_reports_config');
      return saved ? { ...DEFAULT_FINANCE_REPORTS_CONFIG, ...JSON.parse(saved) } : { ...DEFAULT_FINANCE_REPORTS_CONFIG };
    } catch {
      return { ...DEFAULT_FINANCE_REPORTS_CONFIG };
    }
  });
  const [showClearFinanceModal, setShowClearFinanceModal] = useState(false);
  const [clearFinanceConfirmText, setClearFinanceConfirmText] = useState('');
  const [isClearingFinance, setIsClearingFinance] = useState(false);
  const [testingPurchasingAlert, setTestingPurchasingAlert] = useState(false);

  // Esquemas de Dias de Sessão (Módulo T.I Centralizado)
  const [dialysisSchedulesList, setDialysisSchedulesList] = useState([]);
  const [scheduleSearch, setScheduleSearch] = useState('');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    name: '',
    days: [],
    weeklyCount: 3,
    order: 1,
    active: true,
    description: ''
  });

  // Catálogo Central de Procedimentos (Módulo T.I)
  const [proceduresList, setProceduresList] = useState([]);
  const [procedureSearch, setProcedureSearch] = useState('');
  const [procedureModuleFilter, setProcedureModuleFilter] = useState('all'); // 'all' | 'assist' | 'medical' | 'clinical' | 'apac'
  const [showProcedureModal, setShowProcedureModal] = useState(false);
  const [editingProcedure, setEditingProcedure] = useState(null);
  const [procedureForm, setProcedureForm] = useState({
    name: '',
    code: '',
    value: '',
    active: true,
    modules: {
      assist: true,
      medical: true,
      clinical: true,
      apac: false
    }
  });

  // Email Server State (Módulo T.I)
  const [emailSettings, setEmailSettings] = useState({
    enabled: true,
    senderName: 'Nex-Ai CLINIC — Notificações Automáticas',
    senderEmail: 'notificacoes@clinica.med.br',
    replyToEmail: 'contato@clinica.med.br',
    provider: 'smtp',
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    encryption: 'TLS',
    smtpUser: 'notificacoes@clinica.med.br',
    smtpPassword: '',
    bccAudit: 'ti.auditoria@clinica.med.br',
    footerSignature: 'Nex-Ai CLINIC — Ecossistema Inteligente de Gestão em Saúde\nEsta é uma notificação automática gerada pelo sistema. Por favor, não responda diretamente a este e-mail.',
    muralForwardingEnabled: false,
    muralRecipientEmail: '',
    muralNursingOnly: true,
    muralEmailImportEnabled: true,
    notifications: {
      medicalSwaps: true,
      serviceOrders: true,
      hrAdmissions: true,
      purchasingQuotes: true,
      calendarReminders: true,
      assistAlerts: true,
      securityAlerts: true
    }
  });
  const [testingEmail, setTestingEmail] = useState(false);
  const [sendingFinanceBackup, setSendingFinanceBackup] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [emailLogsList, setEmailLogsList] = useState([]);
  
  // Actions loading
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Stock Locations Form State (Módulo T.I)
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);
  const [locationForm, setLocationForm] = useState({
    name: '',
    description: '',
    responsible: '',
    status: 'Ativo'
  });

  // Categories Form State (Módulo T.I)
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    module: 'Estoque',
    description: ''
  });
  
  // User Form
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userModalError, setUserModalError] = useState('');
  const [tempPasswordMessage, setTempPasswordMessage] = useState('');
  const [generatedTempPass, setGeneratedTempPass] = useState('');
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    notificationEmail: '',
    password: '',
    role: 'reception', // profileId
    employeeId: '',
    status: 'active',
    moduleOverrides: {}
  });
  const [showUserModulesModal, setShowUserModulesModal] = useState(false);
  const [modulesModalUser, setModulesModalUser] = useState(null);
  const [modulesModalOverrides, setModulesModalOverrides] = useState({});
  const [usersViewMode, setUsersViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem('nexa_config_users_view_mode');
      return saved === 'normal' || saved === 'cards' || saved === 'compact' ? saved : 'compact';
    } catch {
      return 'compact';
    }
  });
  const [usersSearch, setUsersSearch] = useState('');

  const handleChangeUsersViewMode = (mode) => {
    setUsersViewMode(mode);
    try {
      localStorage.setItem('nexa_config_users_view_mode', mode);
    } catch (_) {}
  };

  // Integration simulated keys
  const [apiKeys, setApiKeys] = useState([
    { id: 'key-1', name: 'Gateway WhatsApp Reminders', token: 'nx_live_51MzkxNDIyODk0...', createdAt: '2026-07-01' },
    { id: 'key-2', name: 'Faturamento SUS - APAC Transmit', token: 'nx_live_9921aHjK112a...', createdAt: '2026-07-10' }
  ]);
  const [newKeyName, setNewKeyName] = useState('');

  // Backup files
  const [backupString, setBackupString] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (dbService.syncFullProfessionalResetV3) {
        await dbService.syncFullProfessionalResetV3();
      }
      const [settings, profileList, users, empList, logs, catList, locList, emailConf, emailLogs, procList, schedList] = await Promise.all([
        dbService.getTenantSettings(),
        dbService.getUserProfiles(),
        dbService.getUsers(),
        dbService.getEmployees(),
        dbService.getAuditLogs(),
        dbService.getProductCategories ? dbService.getProductCategories() : [],
        dbService.getStockLocations ? dbService.getStockLocations() : [],
        dbService.getEmailSettings ? dbService.getEmailSettings() : null,
        dbService.getEmailLogs ? dbService.getEmailLogs() : [],
        dbService.getProcedures ? dbService.getProcedures() : [],
        dbService.getDialysisFrequencies ? dbService.getDialysisFrequencies() : []
      ]);
      setTenantSettings(settings);
      if (settings) {
        setPasswordPolicyForm(getEffectivePasswordPolicy(settings));
        if (settings.financeVisibleTabs) {
          setFinanceTabsConfig(prev => ({ ...prev, ...settings.financeVisibleTabs }));
        }
        if (settings.financeVisibleButtons) {
          setFinanceButtonsConfig(prev => ({ ...prev, ...settings.financeVisibleButtons }));
        }
        if (settings.financeVisibleReports) {
          setFinanceReportsConfig(prev => ({ ...prev, ...settings.financeVisibleReports }));
        }
        if (settings.sesmtVisibleTabs) {
          setSesmtTabsConfig(prev => ({ ...prev, ...settings.sesmtVisibleTabs }));
        }
      }
      setProfiles(profileList);
      setUsersList(users);
      const sortedEmployees = (empList || []).slice().sort((a, b) => 
        (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' })
      );
      setEmployees(sortedEmployees);
      setAuditLogs(logs);
      setCategoriesList(catList);
      setStockLocations(locList);
      setProceduresList(procList || []);
      setDialysisSchedulesList(schedList || []);
      if (emailConf) setEmailSettings(emailConf);
      if (emailLogs) setEmailLogsList(emailLogs);

      // Apply theme color immediately
      if (settings.themeColor) {
        document.documentElement.style.setProperty('--primary-color', settings.themeColor);
      }
    } catch (err) {
      console.error(err);
      showAlert('Erro ao carregar configurações do sistema.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const logAudit = async (action, details) => {
    try {
      await dbService.createAuditLog({
        operator: 'ti@clinica.com',
        action,
        details
      });
    } catch (e) {
      console.error(e);
    }
  };

  // ----------------------------------------------------
  // Tenant Settings (SaaS & Theme)
  // ----------------------------------------------------
  const handleSaveTenantSettings = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const payload = {
        ...tenantSettings,
        passwordPolicy: passwordPolicyForm
      };
      await dbService.saveTenantSettings(payload);
      setTenantSettings(payload);
      document.documentElement.style.setProperty('--primary-color', tenantSettings.themeColor);
      showAlert('Configurações da clínica e tema visual salvos!', 'success');
      logAudit('Customização SaaS', `Configurações de marca e cor tema (${tenantSettings.themeColor}) atualizadas.`);
      // Reload branding dynamically
      window.dispatchEvent(new Event('tenant-branding-changed'));
    } catch (err) {
      showAlert('Erro ao gravar configurações da clínica.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 500 * 1024) return showAlert('A logomarca deve ter no máximo 500KB.', 'warning');
      const reader = new FileReader();
      reader.onloadend = () => {
        setTenantSettings(s => ({ ...s, logo: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // ----------------------------------------------------
  // Finance Module Configuration & Wipe Handlers
  // ----------------------------------------------------
  const handleToggleFinanceTab = (tabId) => {
    setFinanceTabsConfig(prev => ({
      ...prev,
      [tabId]: !prev[tabId]
    }));
  };

  const handleApplyFinancePreset = (preset) => {
    if (preset === 'default') {
      setFinanceTabsConfig({ ...DEFAULT_FINANCE_TABS_CONFIG });
    } else if (preset === 'all') {
      const allActive = {};
      FINANCE_TABS_LIST.forEach(t => { allActive[t.id] = true; });
      setFinanceTabsConfig(allActive);
    } else if (preset === 'minimal') {
      const minimal = {};
      FINANCE_TABS_LIST.forEach(t => { minimal[t.id] = false; });
      minimal.payable = true;
      minimal.receivable = true;
      setFinanceTabsConfig(minimal);
    }
  };

  const handleSaveFinanceTabs = async () => {
    setActionLoading(true);
    try {
      const payload = {
        ...(tenantSettings || {}),
        financeVisibleTabs: financeTabsConfig
      };
      await dbService.saveTenantSettings(payload);
      setTenantSettings(payload);
      localStorage.setItem('nexa_finance_tabs_config', JSON.stringify(financeTabsConfig));
      window.dispatchEvent(new CustomEvent('finance-tabs-changed', { detail: financeTabsConfig }));
      showAlert('Configuração de abas salva com sucesso!', 'success');
      logAudit('Financeiro', 'Configuração de abas atualizada no tenant.');
    } catch (err) {
      console.warn('Erro ao salvar no tenant Firestore, usando armazenamento local:', err);
      localStorage.setItem('nexa_finance_tabs_config', JSON.stringify(financeTabsConfig));
      window.dispatchEvent(new CustomEvent('finance-tabs-changed', { detail: financeTabsConfig }));
      showAlert('Configuração salva com sucesso neste dispositivo!', 'warning');
    } finally {
      setActionLoading(false);
    }
  };

  // SESMT Tabs Configuration Handlers
  const handleToggleSesmtTab = (tabId) => {
    setSesmtTabsConfig(prev => ({
      ...prev,
      [tabId]: !prev[tabId]
    }));
  };

  const handleApplySesmtPreset = (preset) => {
    if (preset === 'default') {
      setSesmtTabsConfig({ ...DEFAULT_SESMT_TABS_CONFIG });
    } else if (preset === 'all') {
      const allActive = {};
      SESMT_TABS_LIST.forEach(t => { allActive[t.id] = true; });
      setSesmtTabsConfig(allActive);
    } else if (preset === 'minimal') {
      const minimal = {};
      SESMT_TABS_LIST.forEach(t => { minimal[t.id] = false; });
      minimal.dashboard = true;
      minimal.historico = true;
      setSesmtTabsConfig(minimal);
    }
  };

  const handleSaveSesmtTabs = async () => {
    setActionLoading(true);
    try {
      const payload = {
        ...(tenantSettings || {}),
        sesmtVisibleTabs: sesmtTabsConfig
      };
      await dbService.saveTenantSettings(payload);
      setTenantSettings(payload);
      localStorage.setItem('nexa_sesmt_tabs_config', JSON.stringify(sesmtTabsConfig));
      window.dispatchEvent(new CustomEvent('sesmt-tabs-changed', { detail: sesmtTabsConfig }));
      showAlert('Configuração de abas do SESMT salva com sucesso!', 'success');
      logAudit('SESMT', 'Configuração de visibilidade de abas do SESMT atualizada no tenant.');
    } catch (err) {
      console.warn('Erro ao salvar abas do SESMT no Firestore, usando armazenamento local:', err);
      localStorage.setItem('nexa_sesmt_tabs_config', JSON.stringify(sesmtTabsConfig));
      window.dispatchEvent(new CustomEvent('sesmt-tabs-changed', { detail: sesmtTabsConfig }));
      showAlert('Configuração do SESMT salva neste dispositivo!', 'warning');
    } finally {
      setActionLoading(false);
    }
  };

  // Button Visibility Handlers
  const handleToggleFinanceButton = (btnId) => {
    setFinanceButtonsConfig(prev => ({
      ...prev,
      [btnId]: !prev[btnId]
    }));
  };

  const handleApplyFinanceButtonsPreset = (preset) => {
    if (preset === 'default' || preset === 'minimal') {
      setFinanceButtonsConfig({ ...DEFAULT_FINANCE_BUTTONS_CONFIG });
    } else if (preset === 'all') {
      const allActive = {};
      FINANCE_BUTTONS_LIST.forEach(b => { allActive[b.id] = true; });
      setFinanceButtonsConfig(allActive);
    }
  };

  const handleSaveFinanceButtons = async () => {
    setActionLoading(true);
    try {
      const payload = {
        ...(tenantSettings || {}),
        financeVisibleButtons: financeButtonsConfig
      };
      await dbService.saveTenantSettings(payload);
      setTenantSettings(payload);
      localStorage.setItem('nexa_finance_buttons_config', JSON.stringify(financeButtonsConfig));
      window.dispatchEvent(new CustomEvent('finance-buttons-changed', { detail: financeButtonsConfig }));
      showAlert('Configuração de botões salva com sucesso!', 'success');
      logAudit('Financeiro', 'Configuração de botões auxiliares atualizada no tenant.');
    } catch (err) {
      console.warn('Erro ao salvar no tenant Firestore, usando armazenamento local:', err);
      localStorage.setItem('nexa_finance_buttons_config', JSON.stringify(financeButtonsConfig));
      window.dispatchEvent(new CustomEvent('finance-buttons-changed', { detail: financeButtonsConfig }));
      showAlert('Configuração de botões salva localmente!', 'warning');
    } finally {
      setActionLoading(false);
    }
  };

  // Report Visibility Handlers
  const handleToggleFinanceReport = (reportId) => {
    setFinanceReportsConfig(prev => ({
      ...prev,
      [reportId]: !prev[reportId]
    }));
  };

  const handleApplyFinanceReportsPreset = (preset) => {
    if (preset === 'default') {
      setFinanceReportsConfig({ ...DEFAULT_FINANCE_REPORTS_CONFIG });
    } else if (preset === 'all') {
      const allActive = {};
      FINANCIAL_REPORTS_LIST.forEach(r => { allActive[r.id] = true; });
      setFinanceReportsConfig(allActive);
    } else if (preset === 'minimal') {
      const noneActive = {};
      FINANCIAL_REPORTS_LIST.forEach(r => { noneActive[r.id] = false; });
      setFinanceReportsConfig(noneActive);
    }
  };

  const handleSaveFinanceReports = async () => {
    setActionLoading(true);
    try {
      const payload = {
        ...(tenantSettings || {}),
        financeVisibleReports: financeReportsConfig
      };
      await dbService.saveTenantSettings(payload);
      setTenantSettings(payload);
      localStorage.setItem('nexa_finance_reports_config', JSON.stringify(financeReportsConfig));
      window.dispatchEvent(new CustomEvent('finance-reports-changed', { detail: financeReportsConfig }));
      showAlert('Configuração de relatórios salva com sucesso!', 'success');
      logAudit('Financeiro', 'Configuração de visibilidade de relatórios atualizada no tenant.');
    } catch (err) {
      console.warn('Erro ao salvar no tenant Firestore, usando armazenamento local:', err);
      localStorage.setItem('nexa_finance_reports_config', JSON.stringify(financeReportsConfig));
      window.dispatchEvent(new CustomEvent('finance-reports-changed', { detail: financeReportsConfig }));
      showAlert('Configuração de relatórios salva localmente!', 'warning');
    } finally {
      setActionLoading(false);
    }
  };

  const handleClearAllFinanceData = async () => {
    if (clearFinanceConfirmText !== 'CONFIRMAR LIMPEZA') {
      showAlert('Digite exatamente CONFIRMAR LIMPEZA para autorizar.', 'warning');
      return;
    }
    setIsClearingFinance(true);
    try {
      await financialService.clearAllFinanceData();
      window.dispatchEvent(new Event('finance-data-cleared'));
      setShowClearFinanceModal(false);
      setClearFinanceConfirmText('');
      showAlert('Dados financeiros excluídos com sucesso!', 'success');
      logAudit('Financeiro', 'Limpeza completa de registros financeiros executada.');
    } catch (err) {
      console.error('Erro na limpeza financeira:', err);
      showAlert('Erro ao executar limpeza financeira.', 'danger');
    } finally {
      setIsClearingFinance(false);
    }
  };

  // ----------------------------------------------------
  // Password Complexity Policy (SaaS)
  // ----------------------------------------------------
  const handleSelectDifficultyLevel = (levelId) => {
    const preset = PASSWORD_DIFFICULTY_LEVELS[levelId];
    if (preset) {
      setPasswordPolicyForm(prev => ({
        ...preset,
        level: levelId,
        forceChangeOnFirstLogin: prev.forceChangeOnFirstLogin || false,
        isExpirationActive: prev.isExpirationActive || false,
        expirationDays: prev.expirationDays || 90
      }));
    }
  };

  const handleSavePasswordPolicy = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setActionLoading(true);
    try {
      const updatedTenant = {
        ...tenantSettings,
        passwordPolicy: passwordPolicyForm
      };
      await dbService.saveTenantSettings(updatedTenant);
      setTenantSettings(updatedTenant);
      showAlert(`Política de senhas da clínica atualizada para "${passwordPolicyForm.name}"!`, 'success');
      logAudit('Política de Senhas', `Nível de complexidade definido como "${passwordPolicyForm.name}" (Mínimo: ${passwordPolicyForm.minLength} caracteres, Maiúsculas: ${passwordPolicyForm.requireUppercase ? 'Sim' : 'Não'}, Símbolos: ${passwordPolicyForm.requireSpecialChars ? 'Sim' : 'Não'}).`);
      window.dispatchEvent(new Event('tenant-branding-changed'));
    } catch (err) {
      console.error(err);
      showAlert('Erro ao gravar política de senhas.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Profiles Matrix (RBAC)
  // ----------------------------------------------------
  const handlePermissionChange = async (profileId, moduleKey, val) => {
    const updatedProfiles = [...profiles];
    const pIdx = updatedProfiles.findIndex(p => p.id === profileId);
    if (pIdx > -1) {
      updatedProfiles[pIdx] = {
        ...updatedProfiles[pIdx],
        permissions: {
          ...(updatedProfiles[pIdx].permissions || {}),
          [moduleKey]: val
        }
      };
      setProfiles(updatedProfiles);
      try {
        await dbService.saveUserProfile(updatedProfiles[pIdx]);
        logAudit('Atualização de Permissão', `Perfil "${updatedProfiles[pIdx].name}" - Módulo ${moduleKey} definido como ${val}.`);
      } catch (err) {
        showAlert('Erro ao atualizar permissão no banco.', 'danger');
      }
    }
  };

  // ----------------------------------------------------
  // User Management
  // ----------------------------------------------------
  const handleOpenUserAdd = () => {
    setEditingUser(null);
    setUserModalError('');
    setTempPasswordMessage('');
    setUserForm({
      name: '',
      email: '',
      notificationEmail: '',
      password: '',
      role: profiles[0]?.id || 'reception',
      employeeId: employees[0]?.id || '',
      primaryUnit: 'betim',
      allowedUnits: ['betim'],
      status: 'active',
      mustChangePassword: passwordPolicyForm.forceChangeOnFirstLogin || false,
      moduleOverrides: {}
    });
    setShowUserModal(true);
  };

  const handleOpenUserEdit = (user) => {
    setEditingUser(user);
    setUserModalError('');
    setTempPasswordMessage('');
    const rawRole = user.role === 'rh' ? 'hr' : (user.role === 'professional' ? 'doctor' : (user.role || 'reception'));
    const matchedRole = profiles.some(p => p.id === rawRole) ? rawRole : (rawRole || profiles[0]?.id || 'reception');
    const uUnit = user.primaryUnit || (user.allowedUnits && user.allowedUnits.includes('taguatinga') && !user.allowedUnits.includes('betim') ? 'taguatinga' : (user.allowedUnits && user.allowedUnits.includes('all') ? 'all' : 'betim'));
    setUserForm({
      name: user.name || '',
      email: user.email || '',
      notificationEmail: user.notificationEmail || '',
      password: '',
      role: matchedRole,
      employeeId: user.employeeId || '',
      primaryUnit: uUnit,
      allowedUnits: user.allowedUnits || (uUnit === 'all' ? ['all', 'betim', 'taguatinga'] : [uUnit]),
      status: user.status || 'active',
      mustChangePassword: !!user.mustChangePassword,
      moduleOverrides: user.moduleOverrides && typeof user.moduleOverrides === 'object' ? { ...user.moduleOverrides } : {}
    });
    setShowUserModal(true);
  };

  const handleOpenUserModules = (user) => {
    setModulesModalUser(user);
    setModulesModalOverrides(user?.moduleOverrides && typeof user.moduleOverrides === 'object' ? { ...user.moduleOverrides } : {});
    setShowUserModulesModal(true);
  };

  const handleSaveUserModules = async () => {
    if (!modulesModalUser) return;
    setActionLoading(true);
    try {
      const targetUid = modulesModalUser.id || modulesModalUser.uid;
      const cleanOverrides = sanitizeModuleOverridesForProfile(modulesModalOverrides, modulesModalUser, profiles);
      await dbService.updateUser(targetUid, { moduleOverrides: cleanOverrides });

      setUsersList(prev => prev.map(u => ((u.id || u.uid) === targetUid ? { ...u, moduleOverrides: cleanOverrides } : u)));

      const summary = summarizeUserModuleOverrides({ ...modulesModalUser, moduleOverrides: cleanOverrides }, profiles);
      logAudit(
        'Personalização de Módulos',
        `Usuário ${modulesModalUser.email}: ${summary.added.length} extra(s) [${summary.added.map(m => m.label).join(', ')}], ${summary.removed.length} removido(s) [${summary.removed.map(m => m.label).join(', ')}].`
      );

      if (currentUser && ((currentUser.uid && currentUser.uid === targetUid) || (currentUser.email && modulesModalUser.email && currentUser.email.toLowerCase() === modulesModalUser.email.toLowerCase()))) {
        window.dispatchEvent(new CustomEvent('user-profile-updated', {
          detail: { uid: targetUid, email: modulesModalUser.email, moduleOverrides: cleanOverrides }
        }));
      }

      showAlert(`Módulos de "${modulesModalUser.name}" atualizados!`, 'success');
      setShowUserModulesModal(false);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao salvar módulos do usuário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerateTempPassword = async (user) => {
    const targetUser = user || editingUser;
    if (!targetUser) return;
    setActionLoading(true);
    try {
      const identifier = targetUser.email || targetUser.uid;
      const tempPass = await dbService.generateTempPassword(identifier);
      if (dbService.updateUser && (targetUser.uid || targetUser.id)) {
        await dbService.updateUser(targetUser.uid || targetUser.id, {
          mustChangePassword: true,
          passwordUpdatedAt: null
        });
      }
      setGeneratedTempPass(tempPass);
      showAlert(`Senha temporária gerada e salva na nuvem para ${targetUser.name || targetUser.email}!`, 'success');
      logAudit('Senha Temporária Gerada', `Gerada nova senha temporária para o usuário ${targetUser.email}.`);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao gerar senha temporária.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setUserModalError('');
    if (!userForm.name?.trim() || !userForm.email?.trim()) {
      setUserModalError('Preencha os campos obrigatórios (Nome e E-mail).');
      return showAlert('Preencha os campos obrigatórios (Nome e E-mail).', 'warning');
    }
    if (userForm.password) {
      const validation = validatePasswordAgainstPolicy(userForm.password, passwordPolicyForm);
      if (!validation.isValid) {
        setUserModalError(validation.error || 'A senha não atende aos requisitos da política da clínica.');
        return showAlert(validation.error || 'A senha não atende aos requisitos da política da clínica.', 'warning');
      }
    }
    setActionLoading(true);
    try {
      const cleanEmail = userForm.email.trim().toLowerCase();
      const cleanNotificationEmail = (userForm.notificationEmail || '').trim().toLowerCase();
      const allowedUnitsToSave = userForm.primaryUnit === 'all' ? ['all', 'betim', 'taguatinga'] : [userForm.primaryUnit || 'betim'];
      if (editingUser) {
        const targetUid = editingUser.id || editingUser.uid;
        const duplicateEmail = (usersList || []).some(u => (u.id || u.uid) !== targetUid && (u.email || '').trim().toLowerCase() === cleanEmail);
        if (duplicateEmail) {
          setUserModalError(`Já existe outro usuário cadastrado com o e-mail "${cleanEmail}".`);
          showAlert(`Já existe outro usuário cadastrado com o e-mail "${cleanEmail}".`, 'danger');
          setActionLoading(false);
          return;
        }
        const cleanOverrides = sanitizeModuleOverridesForProfile(
          userForm.moduleOverrides || {},
          { ...editingUser, role: userForm.role, moduleOverrides: {} },
          profiles
        );
        const updatePayload = {
          name: userForm.name.trim(),
          email: cleanEmail,
          notificationEmail: cleanNotificationEmail,
          role: userForm.role,
          employeeId: userForm.employeeId || '',
          primaryUnit: userForm.primaryUnit || 'betim',
          allowedUnits: allowedUnitsToSave,
          status: userForm.status || 'active',
          mustChangePassword: !!userForm.mustChangePassword,
          moduleOverrides: cleanOverrides
        };
        await dbService.updateUser(targetUid, updatePayload);
        if (currentUser && ((currentUser.uid && currentUser.uid === targetUid) || (currentUser.email && currentUser.email.toLowerCase() === cleanEmail))) {
          window.dispatchEvent(new CustomEvent('user-profile-updated', {
            detail: { uid: targetUid, ...updatePayload }
          }));
        }
        if (userForm.password) {
          const identifier = targetUid || cleanEmail;
          await dbService.updateUserPassword(identifier, userForm.password);
        }
        showAlert(`Acesso de "${userForm.name}" gravado com sucesso!`, 'success');
        logAudit('Modificação de Usuário', `Usuário ${cleanEmail} editado. Status: ${userForm.status}, Perfil: ${userForm.role}, Filial: ${userForm.primaryUnit}`);
        setShowUserModal(false);
      } else {
        const tempPass = userForm.password || Math.random().toString(36).substring(2, 10);
        const cleanOverrides = sanitizeModuleOverridesForProfile(
          userForm.moduleOverrides || {},
          { role: userForm.role },
          profiles
        );
        const res = await dbService.createUser(
          userForm.email,
          userForm.name,
          userForm.role,
          [],
          userForm.primaryUnit || 'betim',
          allowedUnitsToSave,
          {
            notificationEmail: cleanNotificationEmail,
            employeeId: userForm.employeeId || '',
            status: userForm.status || 'active',
            password: tempPass,
            moduleOverrides: cleanOverrides,
            mustChangePassword: userForm.mustChangePassword !== undefined
              ? !!userForm.mustChangePassword
              : (passwordPolicyForm.forceChangeOnFirstLogin || false)
          }
        );
        const msg = res?.isExisting
          ? `O e-mail "${userForm.email}" já possuía cadastro. O perfil e acesso de "${userForm.name}" foram sincronizados!`
          : `Usuário "${userForm.name}" criado com sucesso! Senha inicial: ${tempPass}`;
        showAlert(msg, 'success');
        setGeneratedTempPass(tempPass);
        logAudit('Criação de Usuário', `Usuário de login ${userForm.email} salvo sob perfil ${userForm.role} na filial ${userForm.primaryUnit}.`);
        setShowUserModal(false);
      }
      await fetchData();
    } catch (err) {
      console.error(err);
      setUserModalError(err.message || 'Erro ao gravar usuário.');
      showAlert(err.message || 'Erro ao gravar usuário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleUserStatus = async (user) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    setActionLoading(true);
    try {
      await dbService.updateUser(user.uid, { ...user, status: newStatus });
      showAlert(`Status do usuário "${user.name}" alterado para ${newStatus === 'active' ? 'Ativo' : 'Bloqueado'}.`, 'success');
      logAudit('Bloqueio/Ativação de Usuário', `Usuário ${user.email} alterado para ${newStatus}.`);
      fetchData();
    } catch (err) {
      showAlert('Erro ao alterar status de segurança.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Categories Management Methods (T.I)
  // ----------------------------------------------------
  const handleOpenCategoryAdd = () => {
    setEditingCategory(null);
    setCategoryForm({ name: '', module: 'Estoque', description: '' });
    setShowCategoryModal(true);
  };

  const handleOpenCategoryEdit = (cat) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      module: cat.module || 'Estoque',
      description: cat.description || ''
    });
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!categoryForm.name) return showAlert('Nome da categoria é obrigatório.', 'warning');

    setActionLoading(true);
    try {
      const payload = {
        ...categoryForm,
        ...(editingCategory ? { id: editingCategory.id } : {})
      };
      await dbService.saveProductCategory(payload);
      showAlert(editingCategory ? 'Categoria atualizada!' : 'Categoria cadastrada com sucesso!', 'success');
      logAudit('Cadastro/Edição de Categoria', `Categoria "${categoryForm.name}" salva para o módulo ${categoryForm.module}.`);
      setShowCategoryModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao salvar categoria.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir esta categoria do sistema?')) return;
    setActionLoading(true);
    try {
      await dbService.deleteProductCategory(id);
      showAlert('Categoria excluída com sucesso.', 'success');
      logAudit('Exclusão de Categoria', `Categoria ID ${id} excluída do sistema.`);
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir categoria.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Esquemas de Dias de Sessão (Módulo T.I)
  // ----------------------------------------------------
  const handleOpenScheduleAdd = () => {
    setEditingSchedule(null);
    setScheduleForm({
      name: '',
      days: ['Segunda', 'Quarta', 'Sexta'],
      weeklyCount: 3,
      order: dialysisSchedulesList.length + 1,
      active: true,
      description: ''
    });
    setShowScheduleModal(true);
  };

  const handleOpenScheduleEdit = (sched) => {
    setEditingSchedule(sched);
    setScheduleForm({
      name: sched.name || '',
      days: Array.isArray(sched.days) ? sched.days : [],
      weeklyCount: sched.weeklyCount || 3,
      order: sched.order !== undefined ? sched.order : 1,
      active: sched.active !== false,
      description: sched.description || ''
    });
    setShowScheduleModal(true);
  };

  const handleToggleDaySelection = (day) => {
    const currentDays = scheduleForm.days || [];
    const exists = currentDays.includes(day);
    const newDays = exists ? currentDays.filter(d => d !== day) : [...currentDays, day];
    
    // Sort days in natural week order
    const dayOrder = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    newDays.sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b));

    // Auto-generate a friendly name if name is empty or matched previous auto format
    let newName = scheduleForm.name;
    if (!newName || newName === currentDays.join(', ')) {
      newName = newDays.join(', ');
    }

    setScheduleForm({
      ...scheduleForm,
      days: newDays,
      weeklyCount: newDays.length,
      name: newName
    });
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!scheduleForm.name.trim()) return showAlert('Informe a denominação do esquema.', 'warning');
    if (!scheduleForm.days || scheduleForm.days.length === 0) return showAlert('Selecione pelo menos um dia da semana.', 'warning');

    setActionLoading(true);
    try {
      const payload = {
        ...scheduleForm,
        name: scheduleForm.name.trim(),
        order: Number(scheduleForm.order) || 1,
        weeklyCount: Number(scheduleForm.weeklyCount) || scheduleForm.days.length,
        ...(editingSchedule ? { id: editingSchedule.id } : {})
      };
      await dbService.saveDialysisFrequency(payload);
      showAlert(editingSchedule ? 'Esquema atualizado!' : 'Esquema cadastrado com sucesso!', 'success');
      logAudit('Cadastro/Edição de Esquema', `Esquema "${payload.name}" salvo com ${payload.days.length} dias.`);
      setShowScheduleModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao salvar esquema.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleScheduleActive = async (sched) => {
    setActionLoading(true);
    try {
      const updated = { ...sched, active: !sched.active };
      await dbService.saveDialysisFrequency(updated);
      showAlert(`Esquema ${updated.active ? 'ativado' : 'desativado'} com sucesso.`, 'success');
      logAudit('Alteração de Status de Esquema', `Esquema "${sched.name}" marcado como ${updated.active ? 'ativo' : 'inativo'}.`);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao alterar status do esquema.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSchedule = async (id, name) => {
    if (!window.confirm(`Tem certeza que deseja excluir o esquema "${name}"? Esta ação removerá a opção para novos agendamentos.`)) return;
    setActionLoading(true);
    try {
      await dbService.deleteDialysisFrequency(id);
      showAlert('Esquema excluído com sucesso.', 'success');
      logAudit('Exclusão de Esquema', `Esquema "${name}" (ID ${id}) excluído do sistema.`);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao excluir esquema.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Integrations & Backups
  // ----------------------------------------------------
  const handleGenerateApiKey = () => {
    if (!newKeyName) return showAlert('Dê um nome para a chave de API.', 'warning');
    const token = 'nx_live_' + Math.random().toString(36).substr(2, 9) + Math.random().toString(36).substr(2, 9);
    const newKey = {
      id: 'key-' + Math.random().toString(36).substr(2, 5),
      name: newKeyName,
      token,
      createdAt: new Date().toISOString().substring(0, 10)
    };
    setApiKeys([...apiKeys, newKey]);
    setNewKeyName('');
    showAlert('Nova chave de API gerada com sucesso!', 'success');
    logAudit('Geração de API Key', `Chave "${newKey.name}" gerada.`);
  };

  const handleExportBackup = async () => {
    try {
      const dataStr = await dbService.exportBackup();
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `nexa-backup-${new Date().toISOString().substring(0,10)}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      showAlert('Backup do sistema gerado e baixado!', 'success');
      logAudit('Backup exportado', 'Cópia de segurança completa do banco de dados local exportada pelo administrador.');
    } catch (err) {
      showAlert('Erro ao exportar dados.', 'danger');
    }
  };

  const handleImportBackup = async () => {
    if (!backupString) return showAlert('Cole o JSON de backup ou insira o conteúdo correspondente.', 'warning');
    if (!window.confirm('ATENÇÃO: A restauração de backup substituirá todos os dados correntes! Deseja continuar?')) return;
    setActionLoading(true);
    try {
      await dbService.importBackup(backupString);
      showAlert('Backup restaurado com sucesso! O sistema será recarregado.', 'success');
      logAudit('Backup restaurado', 'Banco de dados local sobrescrito via importação de backup.');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Stock Locations (Locais de Estoque - Módulo T.I)
  // ----------------------------------------------------
  const handleOpenLocationAdd = () => {
    setEditingLocation(null);
    setLocationForm({ name: '', description: '', responsible: '', status: 'Ativo' });
    setShowLocationModal(true);
  };

  const handleOpenLocationEdit = (loc) => {
    setEditingLocation(loc);
    setLocationForm({
      name: loc.name || '',
      description: loc.description || '',
      responsible: loc.responsible || '',
      status: loc.status || 'Ativo'
    });
    setShowLocationModal(true);
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (editingLocation) {
        await dbService.saveStockLocation({ id: editingLocation.id, ...locationForm });
        showAlert(`Local de estoque "${locationForm.name}" atualizado!`, 'success');
      } else {
        await dbService.saveStockLocation(locationForm);
        showAlert(`Local de estoque "${locationForm.name}" criado!`, 'success');
      }
      setShowLocationModal(false);
      const updated = await dbService.getStockLocations();
      setStockLocations(updated);
      logAudit('Gestão de Locais de Estoque', `Local "${locationForm.name}" ${editingLocation ? 'editado' : 'criado'}.`);
    } catch (err) {
      showAlert('Erro ao salvar local de estoque.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteLocation = async (id, name) => {
    if (!window.confirm(`Deseja realmente remover o local de estoque "${name}"?`)) return;
    setActionLoading(true);
    try {
      await dbService.deleteStockLocation(id);
      showAlert(`Local "${name}" removido!`, 'success');
      const updated = await dbService.getStockLocations();
      setStockLocations(updated);
      logAudit('Exclusão de Local de Estoque', `Local "${name}" removido.`);
    } catch (err) {
      showAlert('Erro ao remover local de estoque.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Central Procedures Catalog Methods (Módulo T.I)
  // ----------------------------------------------------
  const handleOpenProcedureAdd = () => {
    setEditingProcedure(null);
    setProcedureForm({
      name: '',
      code: '',
      value: '',
      active: true,
      modules: {
        assist: true,
        medical: true,
        clinical: true,
        apac: false
      }
    });
    setShowProcedureModal(true);
  };

  const handleOpenProcedureEdit = (proc) => {
    setEditingProcedure(proc);
    setProcedureForm({
      name: proc.name || '',
      code: proc.code || '',
      value: proc.value !== undefined ? proc.value : '',
      active: proc.active !== false,
      modules: {
        assist: !!proc.modules?.assist,
        medical: !!proc.modules?.medical,
        clinical: !!proc.modules?.clinical,
        apac: !!proc.modules?.apac
      }
    });
    setShowProcedureModal(true);
  };

  const handleSaveProcedure = async (e) => {
    e.preventDefault();
    if (!procedureForm.name.trim()) return showAlert('Nome do procedimento é obrigatório.', 'warning');
    if (procedureForm.value === '' || isNaN(parseFloat(procedureForm.value))) {
      return showAlert('Valor do procedimento deve ser numérico.', 'warning');
    }

    setActionLoading(true);
    try {
      const payload = {
        ...(editingProcedure ? { id: editingProcedure.id } : {}),
        name: procedureForm.name.trim().toUpperCase(),
        code: procedureForm.code.trim(),
        value: parseFloat(procedureForm.value) || 0,
        active: procedureForm.active !== false,
        modules: procedureForm.modules
      };
      await dbService.saveProcedure(payload);
      showAlert(editingProcedure ? 'Procedimento atualizado!' : 'Procedimento cadastrado com sucesso!', 'success');
      logAudit('Cadastro de Procedimento', `Procedimento "${payload.name}" cadastrado/atualizado no T.I. com valor R$ ${payload.value}.`);
      setShowProcedureModal(false);
      const updated = await dbService.getProcedures();
      setProceduresList(updated || []);
    } catch (err) {
      showAlert('Erro ao salvar procedimento.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteProcedure = async (id, name) => {
    if (!window.confirm(`Deseja realmente remover o procedimento "${name}" do catálogo do sistema?`)) return;
    setActionLoading(true);
    try {
      await dbService.deleteProcedure(id);
      showAlert(`Procedimento "${name}" excluído!`, 'success');
      logAudit('Exclusão de Procedimento', `Procedimento "${name}" excluído pelo T.I.`);
      const updated = await dbService.getProcedures();
      setProceduresList(updated || []);
    } catch (err) {
      showAlert('Erro ao excluir procedimento.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleProcedureActive = async (proc) => {
    setActionLoading(true);
    try {
      const updatedItem = {
        ...proc,
        active: proc.active === false ? true : false
      };
      await dbService.saveProcedure(updatedItem);
      showAlert(`Procedimento "${proc.name}" ${updatedItem.active ? 'ativado' : 'desativado'}!`, 'success');
      logAudit('Alteração de Procedimento', `Procedimento "${proc.name}" alterado para ${updatedItem.active ? 'Ativo' : 'Inativo'}.`);
      const updated = await dbService.getProcedures();
      setProceduresList(updated || []);
    } catch (err) {
      showAlert('Erro ao alterar situação do procedimento.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // Email Server Configuration (Módulo T.I)
  // ----------------------------------------------------
  const handleSaveEmailSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setActionLoading(true);
    try {
      await dbService.saveEmailSettings({
        ...emailSettings,
        muralEmailImportEnabled: emailSettings.muralEmailImportEnabled !== false
      });
      if (dbService.saveTenantSettings) {
        await dbService.saveTenantSettings({
          ...tenantSettings,
          muralNursingOnly: !!emailSettings.muralNursingOnly,
          muralForwardingEnabled: !!emailSettings.muralForwardingEnabled,
          muralRecipientEmail: emailSettings.muralRecipientEmail || '',
          muralEmailImportEnabled: emailSettings.muralEmailImportEnabled !== false
        });
      }
      showAlert('Configurações do servidor e do Mural salvas!', 'success');
      logAudit('Configuração de E-mail', `Servidor SMTP e parâmetros do Mural (.ASSIST) atualizados. Encaminhamento: ${emailSettings.muralForwardingEnabled ? 'Ativo (' + emailSettings.muralRecipientEmail + ')' : 'Inativo'}. Restrição Enfermagem: ${emailSettings.muralNursingOnly ? 'Ativa' : 'Inativa'}. Importação Titan: ${emailSettings.muralEmailImportEnabled !== false ? 'Ativa' : 'Inativa'}.`);
      if (dbService.getEmailLogs) {
        const logs = await dbService.getEmailLogs();
        setEmailLogsList(logs);
      }
    } catch (err) {
      showAlert('Erro ao salvar configurações do servidor de e-mail.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTestMuralEmail = async (targetRecipient) => {
    const target = targetRecipient || emailSettings.muralRecipientEmail || emailSettings.senderEmail;
    if (dbService.testMuralEmailForwarding) {
      await dbService.testMuralEmailForwarding(target, emailSettings);
    }
    if (dbService.getEmailLogs) {
      const logs = await dbService.getEmailLogs();
      setEmailLogsList(logs);
    }
    logAudit('Teste do Mural', `Teste de encaminhamento do Mural para ${target} disparado.`);
  };

  const handleTestEmail = async (targetRecipient) => {
    setTestingEmail(true);
    setTestResult(null);
    try {
      await dbService.testEmailConnection(targetRecipient, emailSettings);
      setTestResult({
        success: true,
        message: `Disparo concluído com sucesso para ${targetRecipient}!`,
        timestamp: new Date().toLocaleTimeString('pt-BR')
      });
      showAlert(`Disparo de teste concluído com sucesso para ${targetRecipient}!`, 'success');
      logAudit('Teste de E-mail', `Disparo de teste de e-mail executado para ${targetRecipient}.`);
      if (dbService.getEmailLogs) {
        const logs = await dbService.getEmailLogs();
        setEmailLogsList(logs);
      }
    } catch (err) {
      setTestResult({
        success: false,
        message: 'Falha no teste: ' + (err.message || 'Verifique as credenciais SMTP.'),
        timestamp: new Date().toLocaleTimeString('pt-BR')
      });
      showAlert('Falha no envio de teste de e-mail.', 'danger');
    } finally {
      setTestingEmail(false);
    }
  };

  // ----------------------------------------------------
  // Compras Configuration (.CONFIG > Compras)
  // ----------------------------------------------------
  const handleSavePurchasingStockConnected = async (connectedFlag, label) => {
    setActionLoading(true);
    try {
      const nextPayload = {
        ...tenantSettings,
        passwordPolicy: passwordPolicyForm,
        purchasingStockConnected: connectedFlag
      };
      setTenantSettings(nextPayload);
      await dbService.saveTenantSettings(nextPayload);
      showAlert(`Compras configurado como "${label}"!`, 'success');
      logAudit('Integração Compras', `Modo alterado para "${label}".`);
    } catch {
      showAlert('Erro ao atualizar integração de Compras.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSavePurchasingDirectorApproval = async (requireFlag, label) => {
    setActionLoading(true);
    try {
      const nextPayload = {
        ...tenantSettings,
        passwordPolicy: passwordPolicyForm,
        purchasingRequireDirectorApproval: requireFlag
      };
      setTenantSettings(nextPayload);
      await dbService.saveTenantSettings(nextPayload);
      showAlert(`Aprovação de Compras definida como "${label}"!`, 'success');
      logAudit('Aprovação Compras', `Alçada configurada para "${label}".`);
    } catch {
      showAlert('Erro ao atualizar alçada de aprovação de Compras.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSavePurchasingDeadlineAlerts = async (deadlineConfig) => {
    setActionLoading(true);
    try {
      const nextPayload = {
        ...tenantSettings,
        passwordPolicy: passwordPolicyForm,
        purchasingDeadlineAlerts: deadlineConfig
      };
      setTenantSettings(nextPayload);
      await dbService.saveTenantSettings(nextPayload);
      showAlert('Configurações de alertas de Compras salvas na nuvem!', 'success');
      logAudit(
        'Configuração Compras',
        `Alertas de prazo (${deadlineConfig.enabled ? 'Ativos' : 'Inativos'}): 1º aviso dia ${deadlineConfig.firstNoticeDay}, último dia ${deadlineConfig.lastNoticeDay}, ${deadlineConfig.recipientUserIds?.length || 0} usuário(s).`
      );
    } catch (err) {
      console.error(err);
      showAlert('Erro ao salvar configurações de Compras.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTriggerPurchasingAlerts = async ({ noticeType, testRecipientEmail, isTest, configOverride }) => {
    setTestingPurchasingAlert(true);
    try {
      const result = await dbService.triggerPurchasingDeadlineAlerts({
        noticeType,
        testRecipientEmail,
        isTest,
        configOverride
      });
      if (result?.skippedReason === 'no_recipients') {
        showAlert('Nenhum destinatário com e-mail válido encontrado para envio.', 'warning');
      } else {
        const sentCount = result?.sentCount ?? 0;
        const sender = result?.senderEmail || emailSettings?.senderEmail || 'integracao@dialize.com.br';
        showAlert(`Disparo concluído via ${sender}: ${sentCount} e-mail(s) enviado(s)!`, 'success');
        logAudit('Alerta de Compras', `Disparo (${isTest ? 'Teste' : 'Real'} - ${noticeType}) via ${sender}: ${sentCount} enviado(s).`);
      }
      if (dbService.getEmailLogs) {
        const logs = await dbService.getEmailLogs();
        setEmailLogsList(logs);
      }
    } catch (err) {
      showAlert(`Falha no disparo de aviso de compras: ${err.message || 'Erro desconhecido.'}`, 'danger');
    } finally {
      setTestingPurchasingAlert(false);
    }
  };

  const handleSaveFinanceWeeklyBackup = async (backupConfig) => {
    setActionLoading(true);
    try {
      const nextPayload = {
        ...tenantSettings,
        passwordPolicy: passwordPolicyForm,
        financeWeeklyBackup: backupConfig
      };
      setTenantSettings(nextPayload);
      await dbService.saveTenantSettings(nextPayload);
      showAlert('Configurações de backup semanal financeiro salvas na nuvem!', 'success');
      logAudit(
        'Configuração Financeiro',
        `Backup semanal (${backupConfig.enabled !== false ? 'Ativo' : 'Pausado'}): dia ${backupConfig.dayOfWeek} às ${String(backupConfig.sendHour).padStart(2, '0')}:00, escopo ${backupConfig.scope}, destino ${backupConfig.recipients}.`
      );
    } catch (err) {
      console.error(err);
      showAlert('Erro ao salvar configurações de backup financeiro.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTriggerFinanceWeeklyBackup = async ({ testRecipientEmail, isTest, configOverride }) => {
    setSendingFinanceBackup(true);
    try {
      const result = await dbService.triggerFinanceWeeklyBackup({
        testRecipientEmail,
        isTest,
        configOverride
      });
      const filesSummary = (result?.files || []).map(f => `${f.filename} (${f.rows})`).join(', ');
      const sender = result?.senderEmail || emailSettings?.senderEmail || 'integracao@dialize.com.br';
      showAlert(
        `${isTest ? 'Teste enviado' : 'Backup enviado'} via ${sender}: ${filesSummary || 'planilhas anexadas'}.`,
        'success'
      );
      logAudit('Backup Financeiro', `Disparo (${isTest ? 'Teste' : 'Manual'}) via ${sender} para ${(result?.recipients || []).join(', ')}: ${filesSummary}.`);
      const [logs, updatedSettings] = await Promise.all([
        dbService.getEmailLogs ? dbService.getEmailLogs() : Promise.resolve(null),
        dbService.getTenantSettings ? dbService.getTenantSettings() : Promise.resolve(null)
      ]);
      if (logs) setEmailLogsList(logs);
      if (updatedSettings) setTenantSettings(prev => ({ ...prev, ...updatedSettings }));
    } catch (err) {
      showAlert(`Falha no envio do backup financeiro: ${err.message || 'Erro desconhecido.'}`, 'danger');
    } finally {
      setSendingFinanceBackup(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.cardHeader}>
        <div>
          <h1 style={styles.title}>NexaCONFIG — Administração & T.I.</h1>
          <p style={styles.subtitle}>Gerenciamento de marcas da clínica (SaaS), controle de acesso por perfis de segurança (RBAC), servidor de e-mails, integrações e logs.</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabsWrapper}>
        <button onClick={() => setActiveTab('branding')} style={{ ...styles.tabBtn, ...(activeTab === 'branding' ? styles.tabBtnActive : {}) }}>
          <Palette size={16} /> Branding
        </button>
        <button onClick={() => setActiveTab('profiles')} style={{ ...styles.tabBtn, ...(activeTab === 'profiles' ? styles.tabBtnActive : {}) }}>
          <Shield size={16} /> Perfis
        </button>
        <button onClick={() => setActiveTab('users')} style={{ ...styles.tabBtn, ...(activeTab === 'users' ? styles.tabBtnActive : {}) }}>
          <Users size={16} /> Usuários ({usersList.length})
        </button>
        <button onClick={() => setActiveTab('passwords')} style={{ ...styles.tabBtn, ...(activeTab === 'passwords' ? styles.tabBtnActive : {}) }}>
          <KeyRound size={16} /> Senhas
        </button>
        <button onClick={() => setActiveTab('locations')} style={{ ...styles.tabBtn, ...(activeTab === 'locations' ? styles.tabBtnActive : {}) }}>
          <Warehouse size={16} /> Almoxarifados ({stockLocations.length})
        </button>
        <button onClick={() => setActiveTab('categories')} style={{ ...styles.tabBtn, ...(activeTab === 'categories' ? styles.tabBtnActive : {}) }}>
          <ListFilter size={16} /> Categorias ({categoriesList.length})
        </button>
        <button onClick={() => setActiveTab('procedures')} style={{ ...styles.tabBtn, ...(activeTab === 'procedures' ? styles.tabBtnActive : {}) }}>
          <Activity size={16} /> Procedimentos ({proceduresList.length})
        </button>
        <button onClick={() => setActiveTab('schedules')} style={{ ...styles.tabBtn, ...(activeTab === 'schedules' ? styles.tabBtnActive : {}) }}>
          <Calendar size={16} /> Esquemas ({dialysisSchedulesList.length})
        </button>
        <button onClick={() => setActiveTab('email')} style={{ ...styles.tabBtn, ...(activeTab === 'email' ? styles.tabBtnActive : {}) }}>
          <Mail size={16} /> E-mail
        </button>
        <button onClick={() => setActiveTab('integrations')} style={{ ...styles.tabBtn, ...(activeTab === 'integrations' ? styles.tabBtnActive : {}) }}>
          <Key size={16} /> Integrações
        </button>
        <button onClick={() => setActiveTab('logs')} style={{ ...styles.tabBtn, ...(activeTab === 'logs' ? styles.tabBtnActive : {}) }}>
          <ShieldAlert size={16} /> Logs ({auditLogs.length})
        </button>
        <button onClick={() => setActiveTab('finance')} style={{ ...styles.tabBtn, ...(activeTab === 'finance' ? styles.tabBtnActive : {}) }}>
          <DollarSign size={16} /> Financeiro
        </button>
        <button onClick={() => setActiveTab('sesmt')} style={{ ...styles.tabBtn, ...(activeTab === 'sesmt' ? styles.tabBtnActive : {}) }}>
          <ShieldCheck size={16} /> SESMT
        </button>
        <button onClick={() => setActiveTab('purchasing')} style={{ ...styles.tabBtn, ...(activeTab === 'purchasing' ? styles.tabBtnActive : {}) }}>
          <ShoppingCart size={16} /> Compras
        </button>
      </div>

      {/* Messages */}
      {message.text && (
        <div style={{ ...styles.alert, backgroundColor: `var(--${message.type}-light)`, border: `1px solid var(--${message.type}-color)` }}>
          <ShieldAlert size={18} color={`var(--${message.type}-color)`} />
          <span style={{ color: `var(--${message.type}-color)`, fontWeight: '600' }}>{message.text}</span>
        </div>
      )}

      {loading ? (
        <div style={styles.loadingBox}>Carregando painel de T.I...</div>
      ) : (
        <>
          {/* TAB 1: Branding */}
          {activeTab === 'branding' && (
            <div style={styles.panelGrid}>
              <form onSubmit={handleSaveTenantSettings} style={{ ...styles.settingsCard, gridColumn: 'span 2' }}>
                <h3>🏢 Configurações do Tenant (Clínica)</h3>
                <div style={styles.formRow}>
                  <div className="form-group" style={{ flex: 2 }}>
                    <label>Nome Fantasia da Clínica *</label>
                    <input type="text" className="form-control" required value={tenantSettings.name} onChange={e => setTenantSettings({ ...tenantSettings, name: e.target.value })} />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>CNPJ da Clínica *</label>
                    <input type="text" className="form-control" required value={tenantSettings.cnpj} onChange={e => setTenantSettings({ ...tenantSettings, cnpj: e.target.value })} />
                  </div>
                </div>

                <div style={styles.formRow}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Cor Primária do Sistema (Branding)</label>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                      {['#ec4899', '#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444'].map(color => (
                        <div 
                          key={color} 
                          onClick={() => setTenantSettings({ ...tenantSettings, themeColor: color })}
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: color,
                            cursor: 'pointer',
                            border: tenantSettings.themeColor === color ? '3px solid #000' : '1px solid #ccc',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                          }} 
                        />
                      ))}
                    </div>
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Tema do Sistema (Modo Visual)</label>
                    <div style={{ marginTop: '0.4rem' }}>
                      <ThemeToggle variant="segmented" />
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Escolha entre Claro (Padrão), Noturno Suave (Nível 1) ou Preto OLED (Nível 2).
                    </span>
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Logomarca (Upload de Arquivo)</label>
                    <input type="file" className="form-control" onChange={handleLogoUpload} style={{ fontSize: '0.8rem', padding: '0.2rem' }} />
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Formatos suportados: PNG, JPG. Máx: 500KB.</span>
                  </div>
                </div>

                <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '0.75rem', color: 'var(--text-color)' }}>
                    ⚙️ Regras de Negócio & Estoque (Parâmetros de T.I.)
                  </h4>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input 
                      type="checkbox" 
                      id="blockReqZeroStock"
                      checked={!!tenantSettings.blockRequisitionZeroStock}
                      onChange={e => setTenantSettings({ ...tenantSettings, blockRequisitionZeroStock: e.target.checked })}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <label htmlFor="blockReqZeroStock" style={{ margin: 0, fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem' }}>
                      Bloquear requisição de materiais/medicamentos sem estoque disponível (Estoque Zerado)
                    </label>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '1.75rem', marginTop: '0.2rem' }}>
                    Quando ativado, as técnicas no salão de hemodiálise serão impedidas de solicitar produtos cujo saldo seja zero ou insuficiente.
                  </p>

                  <div style={{ marginTop: '1.25rem', padding: '1rem', backgroundColor: 'var(--bg-body)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div style={{ flex: '1 1 300px' }}>
                        <label style={{ margin: 0, fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Clock size={16} color="var(--primary-color)" /> Tempo de Vida das Requisições (TTL por Turno)
                        </label>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                          Tempo limite para que requisições pendentes/parciais expirem automaticamente, liberando o estoque reservado de volta para o saldo disponível de compra e novos turnos.
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="number"
                          min="0.25"
                          max="72"
                          step="0.5"
                          className="form-control"
                          value={tenantSettings.requisitionTTLHours !== undefined ? tenantSettings.requisitionTTLHours : 1}
                          onChange={e => setTenantSettings({ ...tenantSettings, requisitionTTLHours: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                          style={{ width: '85px', textAlign: 'center', fontWeight: '700', padding: '0.4rem' }}
                        />
                        <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)' }}>hora(s)</span>
                      </div>
                    </div>

                    {/* Presets rápidos */}
                    <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.85rem', flexWrap: 'wrap' }}>
                      {[
                        { label: '1 hora (Inicial)', hours: 1 },
                        { label: '2 horas', hours: 2 },
                        { label: '4 horas', hours: 4 },
                        { label: '8 horas (1 Turno)', hours: 8 },
                        { label: '12 horas', hours: 12 },
                        { label: '24 horas (1 Dia)', hours: 24 }
                      ].map(preset => {
                        const isSelected = (parseFloat(tenantSettings.requisitionTTLHours) || 1) === preset.hours;
                        return (
                          <button
                            key={preset.hours}
                            type="button"
                            onClick={() => setTenantSettings({ ...tenantSettings, requisitionTTLHours: preset.hours })}
                            style={{
                              padding: '0.35rem 0.65rem',
                              borderRadius: '6px',
                              border: isSelected ? '1.5px solid var(--primary-color)' : '1px solid var(--border-color)',
                              backgroundColor: isSelected ? 'rgba(236, 72, 153, 0.12)' : '#ffffff',
                              color: isSelected ? 'var(--primary-color)' : 'var(--text-secondary)',
                              fontSize: '0.78rem',
                              fontWeight: isSelected ? '700' : '500',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Política de Senhas (Resumo SaaS) */}
                  <div style={{ marginTop: '1.25rem', padding: '1rem', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '700', fontSize: '0.9rem', color: '#0369a1' }}>
                        <KeyRound size={16} /> Complexidade de Senhas
                      </div>
                      <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: '#0284c7' }}>
                        Nível ativo: <strong>{passwordPolicyForm.name}</strong> ({passwordPolicyForm.badge} — {passwordPolicyForm.minLength}+ caracteres). Ajuste o nível para cada cliente.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('passwords')}
                      style={{
                        padding: '0.4rem 0.85rem',
                        borderRadius: '6px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      Configurar
                    </button>
                  </div>

                  {/* Modo do Portal da Empresa (/marmitas) */}
                  <div style={{ marginTop: '1.25rem', padding: '1rem', backgroundColor: 'var(--bg-body)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                      🌐 Portal
                    </div>
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Define qual rotina aparece aos colaboradores ao acessar o link do Portal da Empresa.
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
                      {[
                        { id: 'bank_data', label: 'Bancários', desc: 'Exibe apenas nome e formulário de conta/PIX' },
                        { id: 'meals', label: 'Marmitas', desc: 'Libera pacotes, pedidos de almoço e terceirizados' }
                      ].map((modeOpt) => {
                        const currentMode = tenantSettings.portalMode === 'meals' ? 'meals' : 'bank_data';
                        const isSelected = currentMode === modeOpt.id;
                        return (
                          <button
                            key={modeOpt.id}
                            type="button"
                            onClick={async () => {
                              const nextPayload = {
                                ...tenantSettings,
                                passwordPolicy: passwordPolicyForm,
                                portalMode: modeOpt.id
                              };
                              setTenantSettings(nextPayload);
                              try {
                                await dbService.saveTenantSettings(nextPayload);
                                showAlert(`Portal configurado para modo "${modeOpt.label}"!`, 'success');
                                logAudit('Portal da Empresa', `Modo do Portal alterado para "${modeOpt.label}".`);
                              } catch {
                                showAlert('Erro ao atualizar modo do Portal.', 'danger');
                              }
                            }}
                            style={{
                              padding: '0.75rem 0.9rem',
                              borderRadius: '8px',
                              border: isSelected ? '2px solid var(--primary-color, #ec4899)' : '1px solid var(--border-color)',
                              backgroundColor: isSelected ? 'rgba(236, 72, 153, 0.08)' : '#ffffff',
                              textAlign: 'left',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ fontWeight: '700', fontSize: '0.88rem', color: isSelected ? 'var(--primary-color, #ec4899)' : 'var(--text-primary)' }}>
                              {modeOpt.label}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                              {modeOpt.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed var(--border-color)' }}>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: '700', fontSize: '0.88rem' }}>
                        Integração de Compras
                      </label>
                      <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Define se o módulo Compras opera autônomo ou conectado ao Estoque da Farmácia.
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
                        {[
                          { id: false, label: 'Autônomo', desc: 'Desconectado do Estoque (solicitações livres, aprovações e compra direta)' },
                          { id: true, label: 'Estoque', desc: 'Conectado ao Estoque da Farmácia (reposição crítica e entrada automática)' }
                        ].map((modeOpt) => {
                          const currentConnected = Boolean(tenantSettings.purchasingStockConnected);
                          const isSelected = currentConnected === modeOpt.id;
                          return (
                            <button
                              key={String(modeOpt.id)}
                              type="button"
                              onClick={async () => {
                                const nextPayload = {
                                  ...tenantSettings,
                                  passwordPolicy: passwordPolicyForm,
                                  purchasingStockConnected: modeOpt.id
                                };
                                setTenantSettings(nextPayload);
                                try {
                                  await dbService.saveTenantSettings(nextPayload);
                                  showAlert(`Compras configurado como "${modeOpt.label}"!`, 'success');
                                  logAudit('Integração Compras', `Modo alterado para "${modeOpt.label}".`);
                                } catch {
                                  showAlert('Erro ao atualizar integração de Compras.', 'danger');
                                }
                              }}
                              style={{
                                padding: '0.75rem 0.9rem',
                                borderRadius: '8px',
                                border: isSelected ? '2px solid #0891b2' : '1px solid var(--border-color)',
                                backgroundColor: isSelected ? 'rgba(8, 145, 178, 0.08)' : '#ffffff',
                                textAlign: 'left',
                                cursor: 'pointer'
                              }}
                            >
                              <div style={{ fontWeight: '700', fontSize: '0.88rem', color: isSelected ? '#0891b2' : 'var(--text-primary)' }}>
                                {modeOpt.label}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                {modeOpt.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={actionLoading} className="btn btn-primary" style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', alignSelf: 'flex-start', marginTop: '1rem' }}>
                  {actionLoading ? 'Salvando...' : 'Salvar'}
                </button>
              </form>

              <div style={styles.settingsCard}>
                <h3>👁️ Pré-visualização da Marca</h3>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-body)' }}>
                  {tenantSettings.logo ? (
                    <img src={tenantSettings.logo} alt="Logo" style={{ maxHeight: '80px', maxWidth: '100%', objectFit: 'contain' }} />
                  ) : (
                    <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: tenantSettings.themeColor || '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {tenantSettings.name ? tenantSettings.name.substring(0,2).toUpperCase() : 'NX'}
                    </div>
                  )}
                  <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{tenantSettings.name || 'Nome da Clínica'}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>CNPJ: {tenantSettings.cnpj || '00.000.000/0001-00'}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RBAC Matrix */}
          {activeTab === 'profiles' && (() => {
            const rbacModules = [
              { key: 'assist', label: 'Assistencial' },
              { key: 'medical', label: 'Médico' },
              { key: 'index', label: 'Qualidade' },
              { key: 'reception', label: 'Recepção' },
              { key: 'clinical', label: 'Clínico' },
              { key: 'multi', label: 'Multidisciplinar' },
              { key: 'calendar', label: 'Agenda' },
              { key: 'stock', label: 'Estoque' },
              { key: 'maintenance', label: 'Manutenção' },
              { key: 'purchasing', label: 'Compras' },
              { key: 'requisitions', label: 'Enfermagem' },
              { key: 'reuse', label: 'Reuso' },
              { key: 'commissions', label: 'Comissões' },
              { key: 'apac', label: 'Faturamento' },
              { key: 'finance', label: 'Financeiro' },
              { key: 'hr', label: 'RH' },
              { key: 'sesmt', label: 'SESMT' },
              { key: 'config', label: 'Configurações' }
            ];

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  overflowX: 'auto',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ minWidth: '180px' }}>Perfil</th>
                        {rbacModules.map(m => (
                          <th key={m.key} style={{ minWidth: '130px', textAlign: 'center' }}>{m.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {profiles.map(p => (
                        <tr key={p.id}>
                          <td style={{ fontWeight: '700', whiteSpace: 'nowrap' }}>{p.name}</td>
                          {rbacModules.map(mod => {
                            const modKey = mod.key;
                            const currentPerm = p.permissions?.[modKey] || 'none';
                            return (
                              <td key={modKey} style={{ textAlign: 'center' }}>
                                <select 
                                  className="form-control"
                                  value={currentPerm}
                                  onChange={e => handlePermissionChange(p.id, modKey, e.target.value)}
                                  style={{ 
                                    fontSize: '0.8rem', 
                                    padding: '0.2rem 0.5rem', 
                                    border: '1px solid var(--border-color)',
                                    backgroundColor: currentPerm === 'write' ? 'rgba(16,185,129,0.05)' : currentPerm === 'read' ? 'rgba(59,130,246,0.05)' : 'transparent',
                                    color: currentPerm === 'write' ? '#10b981' : currentPerm === 'read' ? '#3b82f6' : 'var(--text-muted)',
                                    fontWeight: currentPerm !== 'none' ? '700' : 'normal'
                                  }}
                                >
                                  <option value="none">Bloqueado</option>
                                  <option value="read">Leitura</option>
                                  <option value="write">Escrita</option>
                                </select>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {/* TAB 3: Users */}
          {activeTab === 'users' && (() => {
            const searchClean = usersSearch.trim().toLowerCase();
            const enrichedUsers = usersList
              .map((user) => {
                const emp = employees.find(e => e.id === user.employeeId);
                const userRoleKey = (user.role === 'rh') ? 'hr' : user.role;
                const profile = profiles.find(p => p.id === user.role || p.id === userRoleKey || (user.role === 'hr' && p.id === 'rh'));
                const uUnit = user.primaryUnit || (user.allowedUnits && user.allowedUnits.includes('taguatinga') && !user.allowedUnits.includes('betim') ? 'taguatinga' : (user.allowedUnits && user.allowedUnits.includes('all') ? 'all' : 'betim'));
                const resolvedNotifEmail = getUserNotificationEmail(user);
                const modSummary = summarizeUserModuleOverrides(user, profiles);
                const profileLabel = profile
                  ? profile.name
                  : (user.role === 'rh' || user.role === 'hr'
                    ? 'RH'
                    : user.role === 'commission'
                    ? 'Comissão'
                    : user.role === 'nursing'
                    ? 'Enfermagem'
                    : user.role === 'secretary'
                    ? 'Secretaria'
                    : user.role);
                const unitLabel = uUnit === 'taguatinga' ? 'Taguatinga' : uUnit === 'all' ? 'Todas' : 'Betim';
                return { user, emp, profileLabel, uUnit, unitLabel, resolvedNotifEmail, modSummary };
              })
              .filter(({ user, emp, profileLabel, resolvedNotifEmail }) => {
                if (!searchClean) return true;
                return (
                  (user.name || '').toLowerCase().includes(searchClean) ||
                  (user.email || '').toLowerCase().includes(searchClean) ||
                  (resolvedNotifEmail || '').toLowerCase().includes(searchClean) ||
                  (emp?.name || '').toLowerCase().includes(searchClean) ||
                  (profileLabel || '').toLowerCase().includes(searchClean)
                );
              });

            const isCompactUsers = usersViewMode === 'compact';
            const thPad = isCompactUsers ? '0.5rem 0.55rem' : '0.7rem 0.75rem';
            const tdPad = isCompactUsers ? '0.42rem 0.55rem' : '0.65rem 0.75rem';
            const thStyle = { padding: thPad, fontSize: isCompactUsers ? '0.72rem' : '0.78rem', whiteSpace: 'nowrap' };
            const tdStyle = { padding: tdPad, fontSize: isCompactUsers ? '0.78rem' : '0.83rem', verticalAlign: 'middle' };

            const renderUnitBadge = (uUnit, unitLabel) => (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: isCompactUsers ? '0.12rem 0.4rem' : '0.2rem 0.5rem',
                borderRadius: '6px',
                fontSize: isCompactUsers ? '0.69rem' : '0.72rem',
                fontWeight: '700',
                whiteSpace: 'nowrap',
                backgroundColor: uUnit === 'taguatinga' ? '#ecfdf5' : uUnit === 'all' ? '#f5f3ff' : '#eff6ff',
                color: uUnit === 'taguatinga' ? '#065f46' : uUnit === 'all' ? '#6b21a8' : '#1e40af',
                border: `1px solid ${uUnit === 'taguatinga' ? '#a7f3d0' : uUnit === 'all' ? '#ddd6fe' : '#bfdbfe'}`
              }}>
                {unitLabel}
              </span>
            );

            const renderProfileBadge = (user, profileLabel) => (
              <span
                title={profileLabel}
                style={{
                  display: 'inline-block',
                  maxWidth: isCompactUsers ? '145px' : '180px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  padding: isCompactUsers ? '0.14rem 0.45rem' : '0.2rem 0.5rem',
                  borderRadius: '12px',
                  fontSize: isCompactUsers ? '0.7rem' : '0.74rem',
                  fontWeight: '700',
                  verticalAlign: 'middle',
                  backgroundColor: user.role === 'admin' ? '#fee2e2' : user.role === 'commission' ? '#ffe4e6' : user.role === 'nursing' ? '#e0f2fe' : '#f1f5f9',
                  color: user.role === 'admin' ? '#991b1b' : user.role === 'commission' ? '#be123c' : user.role === 'nursing' ? '#0369a1' : '#475569'
                }}
              >
                {profileLabel}
              </span>
            );

            const renderModulesBadge = (user, modSummary) => (
              <div
                onClick={() => handleOpenUserModules(user)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer', flexWrap: 'nowrap', whiteSpace: 'nowrap' }}
                title="Clique para ajustar módulos individuais"
              >
                {modSummary.added.length === 0 && modSummary.removed.length === 0 ? (
                  <span style={{
                    padding: isCompactUsers ? '0.12rem 0.45rem' : '0.18rem 0.5rem',
                    borderRadius: '12px',
                    fontSize: isCompactUsers ? '0.69rem' : '0.72rem',
                    fontWeight: '600',
                    backgroundColor: '#f1f5f9',
                    color: '#64748b',
                    border: '1px solid #e2e8f0'
                  }}>
                    Padrão
                  </span>
                ) : (
                  <>
                    {modSummary.added.length > 0 && (
                      <span
                        title={`Extras: ${modSummary.added.map(m => m.label).join(', ')}`}
                        style={{
                          padding: isCompactUsers ? '0.12rem 0.4rem' : '0.18rem 0.45rem',
                          borderRadius: '12px',
                          fontSize: isCompactUsers ? '0.69rem' : '0.72rem',
                          fontWeight: '700',
                          backgroundColor: '#ecfdf5',
                          color: '#047857',
                          border: '1px solid #a7f3d0'
                        }}
                      >
                        +{modSummary.added.length}
                      </span>
                    )}
                    {modSummary.removed.length > 0 && (
                      <span
                        title={`Removidos: ${modSummary.removed.map(m => m.label).join(', ')}`}
                        style={{
                          padding: isCompactUsers ? '0.12rem 0.4rem' : '0.18rem 0.45rem',
                          borderRadius: '12px',
                          fontSize: isCompactUsers ? '0.69rem' : '0.72rem',
                          fontWeight: '700',
                          backgroundColor: '#fff1f2',
                          color: '#be123c',
                          border: '1px solid #fecdd3'
                        }}
                      >
                        -{modSummary.removed.length}
                      </span>
                    )}
                  </>
                )}
              </div>
            );

            const renderStatusBadge = (user) => (
              <span style={{
                display: 'inline-block',
                whiteSpace: 'nowrap',
                padding: isCompactUsers ? '0.12rem 0.45rem' : '0.2rem 0.5rem',
                borderRadius: '12px',
                fontSize: isCompactUsers ? '0.69rem' : '0.74rem',
                fontWeight: '700',
                backgroundColor: user.status === 'active' ? '#d1fae5' : '#f3f4f6',
                color: user.status === 'active' ? '#065f46' : '#374151'
              }}>
                {user.status === 'active' ? 'Liberado' : 'Bloqueado'}
              </span>
            );

            const compactIconBtnStyle = (color, borderColor = 'var(--border-color)') => ({
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '26px',
              height: '26px',
              borderRadius: '6px',
              border: `1px solid ${borderColor}`,
              backgroundColor: '#ffffff',
              color,
              cursor: 'pointer',
              padding: 0,
              flexShrink: 0
            });

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Toolbar: Busca + Visualização + Novo */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: '1 1 240px', maxWidth: '420px' }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      flex: 1,
                      backgroundColor: '#f8fafc',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      padding: '0.35rem 0.65rem'
                    }}>
                      <Search size={15} color="var(--text-muted)" />
                      <input
                        type="text"
                        placeholder="Buscar usuário, login ou e-mail..."
                        value={usersSearch}
                        onChange={(e) => setUsersSearch(e.target.value)}
                        style={{
                          border: 'none',
                          outline: 'none',
                          backgroundColor: 'transparent',
                          fontSize: '0.82rem',
                          width: '100%',
                          color: 'var(--text-primary)'
                        }}
                      />
                    </div>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: '700',
                      color: 'var(--text-secondary)',
                      backgroundColor: '#f1f5f9',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '999px',
                      whiteSpace: 'nowrap'
                    }}>
                      {enrichedUsers.length}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      backgroundColor: '#f1f5f9',
                      padding: '3px',
                      borderRadius: '8px',
                      gap: '2px',
                      border: '1px solid var(--border-color)'
                    }}>
                      {[
                        { id: 'compact', label: 'Compacto', icon: List },
                        { id: 'normal', label: 'Normal', icon: LayoutList },
                        { id: 'cards', label: 'Cards', icon: LayoutGrid }
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = usersViewMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleChangeUsersViewMode(opt.id)}
                            title={opt.label}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              padding: '0.32rem 0.65rem',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '0.74rem',
                              fontWeight: active ? '700' : '600',
                              cursor: 'pointer',
                              backgroundColor: active ? '#ffffff' : 'transparent',
                              color: active ? 'var(--primary-color)' : '#64748b',
                              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
                            }}
                          >
                            <Icon size={14} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button onClick={handleOpenUserAdd} style={styles.addBtn}>
                      <Plus size={16} /> Novo
                    </button>
                  </div>
                </div>

                {/* VIEW 3: CARDS */}
                {usersViewMode === 'cards' ? (
                  enrichedUsers.length === 0 ? (
                    <div style={{ ...styles.tableCard, padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      Nenhum usuário encontrado.
                    </div>
                  ) : (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                      gap: '0.85rem'
                    }}>
                      {enrichedUsers.map(({ user, emp, profileLabel, uUnit, unitLabel, resolvedNotifEmail, modSummary }) => (
                        <div
                          key={user.uid}
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '10px',
                            padding: '0.95rem 1rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.65rem',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={user.name}>
                                {user.name}
                              </div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={user.email}>
                                {user.email}
                              </div>
                            </div>
                            {renderStatusBadge(user)}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                            {renderUnitBadge(uUnit, unitLabel)}
                            {renderProfileBadge(user, profileLabel)}
                            {renderModulesBadge(user, modSummary)}
                          </div>

                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.25rem',
                            padding: '0.5rem 0.65rem',
                            backgroundColor: '#f8fafc',
                            borderRadius: '8px',
                            fontSize: '0.75rem'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                              <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>E-mail</span>
                              <span style={{
                                fontWeight: resolvedNotifEmail ? '600' : '400',
                                color: resolvedNotifEmail ? '#047857' : '#b45309',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}>
                                {resolvedNotifEmail || 'Não informado'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                              <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Funcionário</span>
                              <span style={{
                                color: emp ? 'var(--text-primary)' : 'var(--text-muted)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }} title={emp?.name}>
                                {emp ? emp.name : 'Nenhum'}
                              </span>
                            </div>
                          </div>

                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            flexWrap: 'wrap',
                            borderTop: '1px solid var(--border-color)',
                            paddingTop: '0.6rem',
                            marginTop: 'auto'
                          }}>
                            <button onClick={() => handleOpenUserModules(user)} style={{ ...styles.actionEditBtn, color: '#7c3aed', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.25rem 0.5rem', borderRadius: '6px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                              <LayoutGrid size={12} /> Módulos
                            </button>
                            <button onClick={() => handleOpenUserEdit(user)} style={{ ...styles.actionEditBtn, padding: '0.25rem 0.45rem' }}>
                              Editar
                            </button>
                            <button onClick={() => handleOpenUserEdit(user)} style={{ ...styles.actionEditBtn, color: 'var(--primary-color)', padding: '0.25rem 0.45rem' }}>
                              Senha
                            </button>
                            <button onClick={() => handleGenerateTempPassword(user)} style={{ ...styles.actionEditBtn, color: '#d97706', padding: '0.25rem 0.45rem' }}>
                              Temporária
                            </button>
                            <button onClick={() => handleToggleUserStatus(user)} style={{ ...styles.actionEditBtn, color: user.status === 'active' ? 'var(--danger-color)' : '#10b981', marginLeft: 'auto', padding: '0.25rem 0.45rem' }}>
                              {user.status === 'active' ? 'Bloquear' : 'Ativar'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  /* VIEW 1 & 2: COMPACTO (padrão) / NORMAL */
                  <div style={{ ...styles.tableCard, overflowX: 'auto' }}>
                    <table style={{ ...styles.table, fontSize: isCompactUsers ? '0.78rem' : '0.83rem' }}>
                      <thead>
                        <tr>
                          <th style={thStyle}>Usuário</th>
                          <th style={thStyle}>Login</th>
                          <th style={thStyle}>E-mail</th>
                          <th style={thStyle}>Filial</th>
                          <th style={thStyle}>Perfil</th>
                          <th style={thStyle}>Módulos</th>
                          {!isCompactUsers && <th style={thStyle}>Funcionário</th>}
                          <th style={{ ...thStyle, textAlign: 'center' }}>Status</th>
                          <th style={{ ...thStyle, textAlign: 'right' }}>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enrichedUsers.length === 0 ? (
                          <tr>
                            <td colSpan={isCompactUsers ? 8 : 9} style={styles.noDataCell}>
                              Nenhum usuário encontrado.
                            </td>
                          </tr>
                        ) : (
                          enrichedUsers.map(({ user, emp, profileLabel, uUnit, unitLabel, resolvedNotifEmail, modSummary }) => (
                            <tr key={user.uid}>
                              <td style={{ ...tdStyle, fontWeight: '600' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', maxWidth: isCompactUsers ? '210px' : '220px' }}>
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={user.name}>
                                    {user.name}
                                  </span>
                                  {isCompactUsers && emp && (
                                    <span
                                      title={`Vinculado: ${emp.name}`}
                                      style={{
                                        fontSize: '0.62rem',
                                        fontWeight: '700',
                                        padding: '0.08rem 0.3rem',
                                        borderRadius: '4px',
                                        backgroundColor: '#ecfdf5',
                                        color: '#047857',
                                        border: '1px solid #a7f3d0',
                                        flexShrink: 0
                                      }}
                                    >
                                      RH
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td style={{ ...tdStyle, color: 'var(--text-secondary)', maxWidth: isCompactUsers ? '185px' : '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={user.email}>
                                {user.email}
                              </td>
                              <td style={{ ...tdStyle, maxWidth: isCompactUsers ? '170px' : '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={resolvedNotifEmail || 'E-mail não informado'}>
                                {resolvedNotifEmail ? (
                                  <span style={{ fontWeight: '600', color: '#047857' }}>
                                    {resolvedNotifEmail}
                                  </span>
                                ) : (
                                  <span style={{ color: isCompactUsers ? '#94a3b8' : '#b45309', fontSize: isCompactUsers ? '0.75rem' : '0.78rem' }}>
                                    {isCompactUsers ? '—' : 'Não informado'}
                                  </span>
                                )}
                              </td>
                              <td style={tdStyle}>{renderUnitBadge(uUnit, unitLabel)}</td>
                              <td style={tdStyle}>{renderProfileBadge(user, profileLabel)}</td>
                              <td style={tdStyle}>{renderModulesBadge(user, modSummary)}</td>
                              {!isCompactUsers && (
                                <td style={{ ...tdStyle, maxWidth: '175px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={emp?.name || ''}>
                                  {emp ? emp.name : <span style={{ color: 'var(--text-muted)' }}>Nenhum</span>}
                                </td>
                              )}
                              <td style={{ ...tdStyle, textAlign: 'center' }}>{renderStatusBadge(user)}</td>
                              <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                                {isCompactUsers ? (
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'nowrap' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenUserModules(user)}
                                      title="Módulos"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.2rem',
                                        height: '26px',
                                        padding: '0 0.45rem',
                                        borderRadius: '6px',
                                        border: '1px solid #ddd6fe',
                                        backgroundColor: '#f5f3ff',
                                        color: '#7c3aed',
                                        fontSize: '0.7rem',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap'
                                      }}
                                    >
                                      <LayoutGrid size={12} /> Módulos
                                    </button>
                                    <button type="button" onClick={() => handleOpenUserEdit(user)} title="Editar" style={compactIconBtnStyle('#475569')}>
                                      <Edit size={13} />
                                    </button>
                                    <button type="button" onClick={() => handleOpenUserEdit(user)} title="Senha" style={compactIconBtnStyle('var(--primary-color)')}>
                                      <KeyRound size={13} />
                                    </button>
                                    <button type="button" onClick={() => handleGenerateTempPassword(user)} title="Temporária" style={compactIconBtnStyle('#d97706', '#fde68a')}>
                                      <RefreshCw size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleUserStatus(user)}
                                      title={user.status === 'active' ? 'Bloquear' : 'Ativar'}
                                      style={compactIconBtnStyle(user.status === 'active' ? '#dc2626' : '#059669', user.status === 'active' ? '#fecaca' : '#a7f3d0')}
                                    >
                                      {user.status === 'active' ? <Ban size={13} /> : <CheckCircle size={13} />}
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ display: 'inline-flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                    <button onClick={() => handleOpenUserEdit(user)} style={styles.actionEditBtn}>
                                      Editar
                                    </button>
                                    <button onClick={() => handleOpenUserModules(user)} style={{ ...styles.actionEditBtn, color: '#7c3aed', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                      <LayoutGrid size={13} /> Módulos
                                    </button>
                                    <button onClick={() => handleOpenUserEdit(user)} style={{ ...styles.actionEditBtn, color: 'var(--primary-color)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                      <KeyRound size={13} /> Senha
                                    </button>
                                    <button onClick={() => handleGenerateTempPassword(user)} style={{ ...styles.actionEditBtn, color: '#d97706', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                      <RefreshCw size={13} /> Temporária
                                    </button>
                                    <button onClick={() => handleToggleUserStatus(user)} style={{ ...styles.actionEditBtn, color: user.status === 'active' ? 'var(--danger-color)' : '#10b981' }}>
                                      {user.status === 'active' ? 'Bloquear' : 'Ativar'}
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB: Password Complexity Policy */}
          {activeTab === 'passwords' && (
            <div style={styles.panelGrid}>
              <div style={{ ...styles.settingsCard, gridColumn: 'span 2' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <h3 style={{ margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <KeyRound size={20} color={passwordPolicyForm.color || '#0284c7'} /> Complexidade
                    </h3>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      Defina o nível de exigência de segurança para as senhas de acesso de cada cliente e instituição.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Nível:</span>
                    <span style={{
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      backgroundColor: `${passwordPolicyForm.color || '#0284c7'}15`,
                      color: passwordPolicyForm.color || '#0284c7',
                      border: `1px solid ${passwordPolicyForm.color || '#0284c7'}40`
                    }}>
                      {passwordPolicyForm.name} ({passwordPolicyForm.badge})
                    </span>
                  </div>
                </div>

                {/* Preset Levels Cards */}
                <label style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'block' }}>
                  Níveis Pré-Configurados
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  {Object.values(PASSWORD_DIFFICULTY_LEVELS).map((lvl) => {
                    const isSelected = passwordPolicyForm.level === lvl.id;
                    return (
                      <div
                        key={lvl.id}
                        onClick={() => handleSelectDifficultyLevel(lvl.id)}
                        style={{
                          padding: '1.15rem',
                          borderRadius: '12px',
                          border: isSelected ? `2px solid ${lvl.color}` : '1px solid var(--border-color, #e2e8f0)',
                          backgroundColor: isSelected ? `${lvl.color}08` : '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          boxShadow: isSelected ? `0 4px 12px ${lvl.color}25` : 'var(--shadow-sm, 0 1px 3px rgba(0,0,0,0.05))',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          position: 'relative'
                        }}
                      >
                        {isSelected && (
                          <div style={{
                            position: 'absolute',
                            top: '0.65rem',
                            right: '0.65rem',
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            backgroundColor: lvl.color,
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem'
                          }}>
                            ✓
                          </div>
                        )}
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                            <span style={{ fontSize: '1rem', fontWeight: '700', color: isSelected ? lvl.color : 'var(--text-primary)' }}>
                              {lvl.name}
                            </span>
                            <span style={{
                              fontSize: '0.65rem',
                              fontWeight: '700',
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              backgroundColor: `${lvl.color}20`,
                              color: lvl.color
                            }}>
                              {lvl.badge}
                            </span>
                          </div>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0 0 0.75rem 0', lineHeight: '1.35' }}>
                            {lvl.description}
                          </p>
                        </div>
                        <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '0.6rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Exemplo: <code style={{ color: lvl.color, fontWeight: '600' }}>{lvl.example}</code>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Fine-Tuning Parameters */}
                <div style={{ backgroundColor: 'var(--bg-body, #f8fafc)', borderRadius: '12px', padding: '1.25rem', border: '1px solid var(--border-color, #e2e8f0)', marginBottom: '1.5rem' }}>
                  <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                    ⚙️ Regras Específicas
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'center' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Comprimento
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="number"
                          min="4"
                          max="32"
                          className="form-control"
                          value={passwordPolicyForm.minLength}
                          onChange={(e) => setPasswordPolicyForm({
                            ...passwordPolicyForm,
                            minLength: Math.max(4, parseInt(e.target.value, 10) || 4)
                          })}
                          style={{ width: '80px', textAlign: 'center', fontWeight: '700' }}
                        />
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>dígitos</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.825rem', fontWeight: '600' }}>
                        <input
                          type="checkbox"
                          checked={passwordPolicyForm.requireNumbers}
                          onChange={(e) => setPasswordPolicyForm({ ...passwordPolicyForm, requireNumbers: e.target.checked })}
                          style={{ width: '16px', height: '16px' }}
                        />
                        Números (0-9)
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.825rem', fontWeight: '600' }}>
                        <input
                          type="checkbox"
                          checked={passwordPolicyForm.requireLetters}
                          onChange={(e) => setPasswordPolicyForm({ ...passwordPolicyForm, requireLetters: e.target.checked })}
                          style={{ width: '16px', height: '16px' }}
                        />
                        Letras (a-z)
                      </label>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.825rem', fontWeight: '600' }}>
                        <input
                          type="checkbox"
                          checked={passwordPolicyForm.requireUppercase}
                          onChange={(e) => setPasswordPolicyForm({ ...passwordPolicyForm, requireUppercase: e.target.checked })}
                          style={{ width: '16px', height: '16px' }}
                        />
                        Maiúsculas (A-Z)
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.825rem', fontWeight: '600' }}>
                        <input
                          type="checkbox"
                          checked={passwordPolicyForm.requireSpecialChars}
                          onChange={(e) => setPasswordPolicyForm({ ...passwordPolicyForm, requireSpecialChars: e.target.checked })}
                          style={{ width: '16px', height: '16px' }}
                        />
                        Símbolos (!@#$%)
                      </label>
                    </div>
                  </div>
                </div>

                {/* Additional Security Policies / Controles de Acesso */}
                <div style={{ backgroundColor: 'var(--bg-body, #f8fafc)', borderRadius: '12px', padding: '1.25rem', border: '1px solid var(--border-color, #e2e8f0)', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <Shield size={16} color={passwordPolicyForm.color || 'var(--primary-color, #ec4899)'} />
                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Controles
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      (Diretrizes complementares de governança e ciclo de credenciais)
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                    {/* Item 1: Forçar troca de senha no primeiro acesso */}
                    <div style={{
                      backgroundColor: '#ffffff',
                      border: passwordPolicyForm.forceChangeOnFirstLogin ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: passwordPolicyForm.forceChangeOnFirstLogin ? '0 2px 8px rgba(37,99,235,0.1)' : 'none',
                      transition: 'all 0.2s'
                    }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <ShieldCheck size={18} color={passwordPolicyForm.forceChangeOnFirstLogin ? '#2563eb' : '#64748b'} />
                            <strong style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>Primeiro Acesso</strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPasswordPolicyForm({
                              ...passwordPolicyForm,
                              forceChangeOnFirstLogin: !passwordPolicyForm.forceChangeOnFirstLogin
                            })}
                            style={{
                              padding: '0.2rem 0.65rem',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              border: 'none',
                              cursor: 'pointer',
                              backgroundColor: passwordPolicyForm.forceChangeOnFirstLogin ? '#dbeafe' : '#f1f5f9',
                              color: passwordPolicyForm.forceChangeOnFirstLogin ? '#1e40af' : '#64748b',
                              transition: 'all 0.2s'
                            }}
                          >
                            {passwordPolicyForm.forceChangeOnFirstLogin ? 'Ativo' : 'Inativo'}
                          </button>
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.4' }}>
                          Obriga o colaborador a definir uma nova senha no primeiro login ou após redefinição administrativa.
                        </p>
                      </div>
                      <div style={{ marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px dashed #f1f5f9', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Padrão do sistema: <strong>Desativado</strong>
                      </div>
                    </div>

                    {/* Item 2: Expiração periódica de senhas */}
                    <div style={{
                      backgroundColor: '#ffffff',
                      border: passwordPolicyForm.isExpirationActive ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: passwordPolicyForm.isExpirationActive ? '0 2px 8px rgba(245,158,11,0.1)' : 'none',
                      transition: 'all 0.2s'
                    }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Clock size={18} color={passwordPolicyForm.isExpirationActive ? '#f59e0b' : '#64748b'} />
                            <strong style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>Expiração</strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPasswordPolicyForm({
                              ...passwordPolicyForm,
                              isExpirationActive: !passwordPolicyForm.isExpirationActive,
                              expirationDays: passwordPolicyForm.expirationDays || 90
                            })}
                            style={{
                              padding: '0.2rem 0.65rem',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              border: 'none',
                              cursor: 'pointer',
                              backgroundColor: passwordPolicyForm.isExpirationActive ? '#fef3c7' : '#f1f5f9',
                              color: passwordPolicyForm.isExpirationActive ? '#92400e' : '#64748b',
                              transition: 'all 0.2s'
                            }}
                          >
                            {passwordPolicyForm.isExpirationActive ? 'Ativo' : 'Inativo'}
                          </button>
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0 0 0.5rem 0', lineHeight: '1.4' }}>
                          Exige a renovação periódica de credenciais para prevenir acessos obsoletos.
                        </p>

                        {passwordPolicyForm.isExpirationActive && (
                          <div style={{ marginTop: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Validade:</span>
                            {[
                              { days: 30, label: '30d (Mensal)' },
                              { days: 60, label: '60d (Bimestral)' },
                              { days: 90, label: '90d (Trimestral)' },
                              { days: 180, label: '180d (Semestral)' }
                            ].map(opt => (
                              <button
                                key={opt.days}
                                type="button"
                                onClick={() => setPasswordPolicyForm({ ...passwordPolicyForm, expirationDays: opt.days })}
                                style={{
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: '6px',
                                  fontSize: '0.72rem',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  border: (passwordPolicyForm.expirationDays || 90) === opt.days ? '1px solid #f59e0b' : '1px solid #cbd5e1',
                                  backgroundColor: (passwordPolicyForm.expirationDays || 90) === opt.days ? '#fef3c7' : '#ffffff',
                                  color: (passwordPolicyForm.expirationDays || 90) === opt.days ? '#92400e' : '#64748b'
                                }}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div style={{ marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px dashed #f1f5f9', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {passwordPolicyForm.isExpirationActive
                          ? `Aviso preventivo automático emitido 7 dias antes do término.`
                          : `Padrão do sistema: Desativado`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Real-time Simulator / Tester for Admin */}
                <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <Sparkles size={16} color={passwordPolicyForm.color || 'var(--primary-color, #ec4899)'} />
                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Simulador
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      (Digite para testar a reação às senhas digitadas pelos colaboradores)
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <div style={{ flex: '1 1 280px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Digite uma senha para simular..."
                        value={passwordTesterInput}
                        onChange={(e) => setPasswordTesterInput(e.target.value)}
                        style={{ width: '100%', padding: '0.55rem 0.85rem', fontSize: '0.875rem' }}
                      />
                      {passwordTesterInput.length > 0 && (() => {
                        const testValidation = validatePasswordAgainstPolicy(passwordTesterInput, passwordPolicyForm);
                        return (
                          <div style={{ marginTop: '0.5rem' }}>
                            <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{ width: `${testValidation.score}%`, height: '100%', backgroundColor: testValidation.strengthColor, transition: 'all 0.3s' }} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                              <span style={{ color: testValidation.strengthColor, fontWeight: '700' }}>
                                Força: {testValidation.strengthLabel} ({testValidation.score}%)
                              </span>
                              <span style={{ fontWeight: '700', color: testValidation.isValid ? '#059669' : '#dc2626' }}>
                                {testValidation.isValid ? '✅ Atende à Política' : '❌ Não Atende'}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div style={{ flex: '1 1 280px', display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {(() => {
                        const testValidation = validatePasswordAgainstPolicy(passwordTesterInput, passwordPolicyForm);
                        return testValidation.checks.map(chk => (
                          <span
                            key={chk.id}
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              padding: '0.25rem 0.5rem',
                              borderRadius: '6px',
                              backgroundColor: chk.met ? '#ecfdf5' : '#fef2f2',
                              color: chk.met ? '#059669' : '#991b1b',
                              border: `1px solid ${chk.met ? '#a7f3d0' : '#fecaca'}`,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem'
                            }}
                          >
                            {chk.met ? '✓' : '✗'} {chk.label}
                          </span>
                        ));
                      })()}
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button
                    onClick={handleSavePasswordPolicy}
                    disabled={actionLoading}
                    className="btn btn-primary"
                    style={{
                      backgroundColor: passwordPolicyForm.color || 'var(--primary-color, #ec4899)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.65rem 1.5rem',
                      fontWeight: '700'
                    }}
                  >
                    <CheckCircle2 size={16} />
                    {actionLoading ? 'Salvando...' : 'Salvar'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Stock Locations (Almoxarifados) */}
          {activeTab === 'locations' && (
            <div style={styles.tableCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>🏬 Almoxarifados</h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Almoxarifados, farmácias satélites e locais padrão de armazenamento para o módulo de estoque.
                  </span>
                </div>
                <button onClick={handleOpenLocationAdd} className="btn btn-primary" style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Plus size={16} /> Novo Almoxarifado
                </button>
              </div>

              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Almoxarifado</th>
                    <th>Descrição</th>
                    <th>Responsável</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {stockLocations.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        Nenhum almoxarifado cadastrado. Clique em "Novo Almoxarifado" para adicionar.
                      </td>
                    </tr>
                  ) : (
                    stockLocations.map(loc => (
                      <tr key={loc.id}>
                        <td style={{ fontWeight: '600' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Warehouse size={16} color="var(--primary-color)" />
                            {loc.name}
                          </div>
                        </td>
                        <td>{loc.description || '-'}</td>
                        <td>{loc.responsible || '-'}</td>
                        <td>
                          <span style={{
                            padding: '0.2rem 0.5rem',
                            borderRadius: '12px',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            backgroundColor: loc.status === 'Ativo' ? '#dcfce7' : '#fee2e2',
                            color: loc.status === 'Ativo' ? '#166534' : '#991b1b'
                          }}>
                            {loc.status || 'Ativo'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button onClick={() => handleOpenLocationEdit(loc)} style={styles.actionEditBtn}>
                              <Edit size={14} /> Editar
                            </button>
                            <button onClick={() => handleDeleteLocation(loc.id, loc.name)} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)' }}>
                              <Trash2 size={14} /> Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB: Categories Management (Módulo T.I Centralizado) */}
          {activeTab === 'categories' && (
            <div style={styles.tableCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>🏷️ Categorias</h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Gerencie centralizadamente as categorias dos produtos de Estoque, Financeiro e RH.
                  </span>
                </div>
                <button onClick={handleOpenCategoryAdd} className="btn btn-primary" style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Plus size={16} /> Nova Categoria
                </button>
              </div>

              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Categoria</th>
                    <th>Módulo</th>
                    <th>Descrição</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {categoriesList.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        Nenhuma categoria cadastrada. Clique em "Nova Categoria" para adicionar.
                      </td>
                    </tr>
                  ) : (
                    categoriesList.map(cat => (
                      <tr key={cat.id}>
                        <td style={{ fontWeight: '600' }}>{cat.name}</td>
                        <td>
                          <span style={{
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                            fontWeight: '700',
                            fontSize: '0.75rem',
                            backgroundColor: '#e0f2fe',
                            color: '#0369a1'
                          }}>
                            {cat.module || 'Estoque'}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{cat.description || 'Sem descrição'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <button 
                              onClick={() => handleOpenCategoryEdit(cat)} 
                              className="btn btn-secondary" 
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                              title="Editar Categoria"
                            >
                              <Edit size={13} /> Editar
                            </button>
                            <button 
                              onClick={() => handleDeleteCategory(cat.id)} 
                              className="btn btn-secondary" 
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', backgroundColor: '#fee2e2', color: '#991b1b', border: 'none' }}
                              title="Excluir Categoria"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB: Email Server Configuration (Módulo T.I) */}
          {activeTab === 'email' && (
            <EmailSettingsTab
              emailSettings={emailSettings}
              setEmailSettings={setEmailSettings}
              onSave={handleSaveEmailSettings}
              onTest={handleTestEmail}
              onTestMural={handleTestMuralEmail}
              testing={testingEmail}
              testResult={testResult}
              actionLoading={actionLoading}
              emailLogs={emailLogsList}
              themeColor={tenantSettings.themeColor || '#8b5cf6'}
            />
          )}

          {/* TAB: Procedures Catalog (Módulo T.I Centralizado) */}
          {activeTab === 'procedures' && (
            <div style={styles.tableCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>📋 Procedimentos</h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Catálogo centralizado com parametrização de valores e visibilidade por módulo.
                  </span>
                </div>
                <button 
                  onClick={handleOpenProcedureAdd} 
                  className="btn btn-primary" 
                  style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Plus size={16} /> Novo
                </button>
              </div>

              {/* Filtros e Busca */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1', minWidth: '260px' }}>
                  <input
                    type="text"
                    placeholder="Buscar por nome ou código..."
                    className="form-control"
                    value={procedureSearch}
                    onChange={e => setProcedureSearch(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem 0.85rem', fontSize: '0.86rem' }}
                  />
                </div>

                {/* Filtros Rápidos por Módulo (Aprovado) */}
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: 'Todos', count: proceduresList.length },
                    { id: 'assist', label: 'Cirurgias', count: proceduresList.filter(p => p.modules?.assist).length },
                    { id: 'medical', label: 'Médico', count: proceduresList.filter(p => p.modules?.medical).length },
                    { id: 'clinical', label: 'Prontuário', count: proceduresList.filter(p => p.modules?.clinical).length },
                    { id: 'apac', label: 'APAC', count: proceduresList.filter(p => p.modules?.apac).length }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setProcedureModuleFilter(f.id)}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        border: procedureModuleFilter === f.id ? '1px solid #0284c7' : '1px solid #cbd5e1',
                        backgroundColor: procedureModuleFilter === f.id ? '#0284c7' : '#ffffff',
                        color: procedureModuleFilter === f.id ? '#ffffff' : '#475569',
                        transition: 'all 0.15s'
                      }}
                    >
                      {f.label} ({f.count})
                    </button>
                  ))}
                </div>
              </div>

              {/* Tabela de Procedimentos */}
              <div style={{ overflowX: 'auto' }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>Procedimento</th>
                      <th>Código</th>
                      <th>Módulos</th>
                      <th>Valor</th>
                      <th>Situação</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filtered = proceduresList.filter(p => {
                        if (procedureModuleFilter === 'assist' && !p.modules?.assist) return false;
                        if (procedureModuleFilter === 'medical' && !p.modules?.medical) return false;
                        if (procedureModuleFilter === 'clinical' && !p.modules?.clinical) return false;
                        if (procedureModuleFilter === 'apac' && !p.modules?.apac) return false;

                        if (procedureSearch.trim()) {
                          const term = procedureSearch.trim().toLowerCase();
                          const matchName = (p.name || '').toLowerCase().includes(term);
                          const matchCode = (p.code || '').toLowerCase().includes(term);
                          if (!matchName && !matchCode) return false;
                        }
                        return true;
                      });

                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                              Nenhum procedimento encontrado para os filtros selecionados.
                            </td>
                          </tr>
                        );
                      }

                      return filtered.map(proc => (
                        <tr key={proc.id}>
                          <td style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                            {proc.name}
                          </td>
                          <td>
                            {proc.code ? (
                              <span style={{
                                padding: '0.15rem 0.45rem',
                                borderRadius: '4px',
                                fontSize: '0.74rem',
                                fontFamily: 'monospace',
                                backgroundColor: '#f1f5f9',
                                color: '#475569'
                              }}>
                                {proc.code}
                              </span>
                            ) : (
                              <span style={{ color: '#94a3b8', fontSize: '0.76rem' }}>—</span>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                              {proc.modules?.assist && (
                                <span style={{ padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: '700', fontSize: '0.7rem', backgroundColor: '#e0f2fe', color: '#0369a1' }}>
                                  Cirurgias
                                </span>
                              )}
                              {proc.modules?.medical && (
                                <span style={{ padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: '700', fontSize: '0.7rem', backgroundColor: '#f3e8ff', color: '#7e22ce' }}>
                                  Médico
                                </span>
                              )}
                              {proc.modules?.clinical && (
                                <span style={{ padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: '700', fontSize: '0.7rem', backgroundColor: '#dcfce7', color: '#15803d' }}>
                                  Prontuário
                                </span>
                              )}
                              {proc.modules?.apac && (
                                <span style={{ padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: '700', fontSize: '0.7rem', backgroundColor: '#fef3c7', color: '#b45309' }}>
                                  APAC
                                </span>
                              )}
                              {!proc.modules?.assist && !proc.modules?.medical && !proc.modules?.clinical && !proc.modules?.apac && (
                                <span style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Oculto</span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontWeight: '800', color: '#059669', whiteSpace: 'nowrap' }}>
                            R$ {(parseFloat(proc.value) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => handleToggleProcedureActive(proc)}
                              style={{
                                border: 'none',
                                background: 'none',
                                cursor: 'pointer',
                                padding: 0
                              }}
                              title={proc.active !== false ? 'Clique para desativar' : 'Clique para ativar'}
                            >
                              <span style={{
                                padding: '0.2rem 0.55rem',
                                borderRadius: '12px',
                                fontWeight: '700',
                                fontSize: '0.74rem',
                                backgroundColor: proc.active !== false ? '#dcfce7' : '#f1f5f9',
                                color: proc.active !== false ? '#15803d' : '#64748b'
                              }}>
                                {proc.active !== false ? 'Ativo' : 'Inativo'}
                              </span>
                            </button>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.35rem' }}>
                              <button 
                                onClick={() => handleOpenProcedureEdit(proc)} 
                                className="btn btn-secondary" 
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                                title="Editar Procedimento"
                              >
                                <Edit size={13} /> Editar
                              </button>
                              <button 
                                onClick={() => handleDeleteProcedure(proc.id, proc.name)} 
                                className="btn btn-secondary" 
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', backgroundColor: '#fee2e2', color: '#991b1b', border: 'none' }}
                                title="Excluir Procedimento"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: Dialysis Session Schedules Management (Módulo T.I Centralizado) */}
          {activeTab === 'schedules' && (
            <div style={styles.tableCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>📅 Esquemas de Sessão</h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Gerencie os dias e frequências de sessões de hemodiálise ofertados na clínica.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Pesquisar..."
                    value={scheduleSearch}
                    onChange={(e) => setScheduleSearch(e.target.value)}
                    style={{
                      padding: '0.45rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.85rem',
                      width: '200px'
                    }}
                  />
                  <button 
                    onClick={handleOpenScheduleAdd} 
                    className="btn btn-primary" 
                    style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    <Plus size={16} /> Novo
                  </button>
                </div>
              </div>

              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>Ordem</th>
                    <th>Esquema</th>
                    <th>Dias</th>
                    <th style={{ textAlign: 'center' }}>Frequência</th>
                    <th style={{ textAlign: 'center' }}>Situação</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {dialysisSchedulesList
                    .filter(s => !scheduleSearch || (s.name || '').toLowerCase().includes(scheduleSearch.toLowerCase()))
                    .length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                        Nenhum esquema cadastrado. Clique em "Novo" para adicionar.
                      </td>
                    </tr>
                  ) : (
                    dialysisSchedulesList
                      .filter(s => !scheduleSearch || (s.name || '').toLowerCase().includes(scheduleSearch.toLowerCase()))
                      .map(sched => (
                        <tr key={sched.id}>
                          <td style={{ fontWeight: '700', color: 'var(--text-secondary)' }}>
                            #{sched.order || '-'}
                          </td>
                          <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                            {sched.name}
                            {sched.description && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>
                                {sched.description}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                              {(sched.days || []).map((d, i) => (
                                <span key={i} style={{
                                  padding: '0.15rem 0.5rem',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                  color: '#2563eb'
                                }}>
                                  {d}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{
                              padding: '0.2rem 0.6rem',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              backgroundColor: '#f1f5f9',
                              color: '#475569'
                            }}>
                              {sched.weeklyCount || (sched.days ? sched.days.length : 0)}x / sem
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              onClick={() => handleToggleScheduleActive(sched)}
                              style={{
                                cursor: 'pointer',
                                border: 'none',
                                padding: '0.2rem 0.6rem',
                                borderRadius: '12px',
                                fontSize: '0.75rem',
                                fontWeight: '700',
                                backgroundColor: sched.active !== false ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                                color: sched.active !== false ? '#15803d' : '#b91c1c',
                                transition: 'all 0.2s'
                              }}
                              title="Alternar ativação"
                            >
                              {sched.active !== false ? 'Ativo' : 'Inativo'}
                            </button>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                              <button 
                                onClick={() => handleOpenScheduleEdit(sched)} 
                                className="btn btn-secondary" 
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                                title="Editar Esquema"
                              >
                                <Edit size={13} /> Editar
                              </button>
                              <button 
                                onClick={() => handleDeleteSchedule(sched.id, sched.name)} 
                                className="btn btn-secondary" 
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', backgroundColor: '#fee2e2', color: '#991b1b', border: 'none' }}
                                title="Excluir Esquema"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: Integrations & Backup */}
          {activeTab === 'integrations' && (
            <div style={styles.panelGrid}>
              <div style={styles.settingsCard}>
                <h3>🔑 Chaves de Acesso de APIs (Simuladas)</h3>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                  <input type="text" className="form-control" placeholder="Nome do serviço parceiro (ex: SMS)" value={newKeyName} onChange={e => setNewKeyName(e.target.value)} />
                  <button onClick={handleGenerateApiKey} className="btn btn-primary" style={{ backgroundColor: tenantSettings.themeColor || '#ec4899' }}>Gerar Token</button>
                </div>

                <div style={styles.listWrapper}>
                  {apiKeys.map(key => (
                    <div key={key.id} style={styles.listItem}>
                      <div>
                        <strong>{key.name}</strong>
                        <span style={styles.listSubText}>Token: <code>{key.token}</code></span>
                      </div>
                      <span style={styles.listBadge}>Gerada: {key.createdAt}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={styles.settingsCard}>
                <h3>💾 Backup & Recuperação</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <button onClick={handleExportBackup} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backgroundColor: '#10b981' }}>
                    <Download size={18} /> Exportar Banco (Download JSON)
                  </button>
                  
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1rem 0' }} />

                  <label style={{ fontWeight: '700' }}>Importar/Restaurar Backup</label>
                  <textarea 
                    className="form-control"
                    placeholder="Cole aqui o conteúdo JSON exportado para restaurar os dados do sistema..."
                    rows={4}
                    value={backupString}
                    onChange={e => setBackupString(e.target.value)}
                    style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                  />
                  <button onClick={handleImportBackup} disabled={actionLoading} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backgroundColor: '#ef4444' }}>
                    <Upload size={18} /> {actionLoading ? 'Restaurando...' : 'Restaurar Dados (Sobrescrever local)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Logs */}
          {activeTab === 'logs' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Operador</th>
                    <th>Ação</th>
                    <th>Detalhes</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.slice().reverse().map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{new Date(log.date).toLocaleString('pt-BR')}</td>
                      <td style={{ fontWeight: '600' }}>{log.operator}</td>
                      <td>
                        <span style={{ 
                          padding: '0.2rem 0.5rem', 
                          borderRadius: '4px', 
                          fontSize: '0.7rem', 
                          fontWeight: '700', 
                          backgroundColor: '#f1f5f9', 
                          color: '#475569' 
                        }}>{log.action}</span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB: Financeiro (Visibilidade & Limpeza) */}
          {activeTab === 'finance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Card 1: Visibilidade de Abas */}
              <div style={{ ...styles.settingsCard, backgroundColor: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <DollarSign size={20} color="var(--primary-color)" />
                      Visibilidade
                    </h3>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Selecione quais abas do módulo financeiro ficam ativas para a equipe da clínica.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleApplyFinancePreset('default')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Padrão
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFinancePreset('all')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Exibir
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFinancePreset('minimal')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Ocultar
                    </button>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1rem',
                  marginTop: '0.5rem'
                }}>
                  {FINANCE_TABS_LIST.map((tab) => {
                    const isChecked = !!financeTabsConfig[tab.id];
                    return (
                      <div
                        key={tab.id}
                        onClick={() => handleToggleFinanceTab(tab.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.85rem 1rem',
                          borderRadius: '8px',
                          border: `1px solid ${isChecked ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          backgroundColor: isChecked ? 'rgba(236, 72, 153, 0.05)' : 'var(--bg-card)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                            {tab.label}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {tab.desc}
                          </div>
                        </div>
                        <div style={{
                          width: '42px',
                          height: '24px',
                          borderRadius: '12px',
                          backgroundColor: isChecked ? 'var(--primary-color, #ec4899)' : '#cbd5e1',
                          position: 'relative',
                          transition: 'background-color 0.2s',
                          flexShrink: 0
                        }}>
                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            backgroundColor: '#ffffff',
                            position: 'absolute',
                            top: '3px',
                            left: isChecked ? '21px' : '3px',
                            transition: 'left 0.2s'
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleSaveFinanceTabs}
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1.25rem' }}
                  >
                    <Check size={16} />
                    <span>Salvar</span>
                  </button>
                </div>
              </div>

              {/* Card 2: Visibilidade de Botões */}
              <div style={{ ...styles.settingsCard, backgroundColor: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Sliders size={20} color="var(--primary-color)" />
                      Botões
                    </h3>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Controle a exibição de botões auxiliares (CNAB, Remessa e Sincronização de Estoque).
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleApplyFinanceButtonsPreset('default')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Padrão
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFinanceButtonsPreset('all')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Exibir
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFinanceButtonsPreset('minimal')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Ocultar
                    </button>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1rem',
                  marginTop: '0.5rem'
                }}>
                  {FINANCE_BUTTONS_LIST.map((btn) => {
                    const isChecked = !!financeButtonsConfig[btn.id];
                    return (
                      <div
                        key={btn.id}
                        onClick={() => handleToggleFinanceButton(btn.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.85rem 1rem',
                          borderRadius: '8px',
                          border: `1px solid ${isChecked ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          backgroundColor: isChecked ? 'rgba(236, 72, 153, 0.05)' : 'var(--bg-card)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                            {btn.label}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {btn.desc}
                          </div>
                        </div>
                        <div style={{
                          width: '42px',
                          height: '24px',
                          borderRadius: '12px',
                          backgroundColor: isChecked ? 'var(--primary-color, #ec4899)' : '#cbd5e1',
                          position: 'relative',
                          transition: 'background-color 0.2s',
                          flexShrink: 0
                        }}>
                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            backgroundColor: '#ffffff',
                            position: 'absolute',
                            top: '3px',
                            left: isChecked ? '21px' : '3px',
                            transition: 'left 0.2s'
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleSaveFinanceButtons}
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1.25rem' }}
                  >
                    <Check size={16} />
                    <span>Salvar</span>
                  </button>
                </div>
              </div>

              {/* Card 3: Visibilidade de Relatórios */}
              <div style={{ ...styles.settingsCard, backgroundColor: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <FileText size={20} color="var(--primary-color)" />
                      Relatórios
                    </h3>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Selecione quais relatórios financeiros ficam visíveis (padrão: 2 e 3 ativos).
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleApplyFinanceReportsPreset('default')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Padrão
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFinanceReportsPreset('all')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyFinanceReportsPreset('minimal')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Ocultar
                    </button>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '0.75rem',
                  marginTop: '0.5rem'
                }}>
                  {FINANCIAL_REPORTS_LIST.map((rep) => {
                    const isChecked = !!financeReportsConfig[rep.id];
                    return (
                      <div
                        key={rep.id}
                        onClick={() => handleToggleFinanceReport(rep.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.75rem 1rem',
                          borderRadius: '8px',
                          border: `1px solid ${isChecked ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          backgroundColor: isChecked ? 'rgba(236, 72, 153, 0.05)' : 'var(--bg-card)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                            {rep.name}
                          </div>
                        </div>
                        <div style={{
                          width: '42px',
                          height: '24px',
                          borderRadius: '12px',
                          backgroundColor: isChecked ? 'var(--primary-color, #ec4899)' : '#cbd5e1',
                          position: 'relative',
                          transition: 'background-color 0.2s',
                          flexShrink: 0
                        }}>
                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            backgroundColor: '#ffffff',
                            position: 'absolute',
                            top: '3px',
                            left: isChecked ? '21px' : '3px',
                            transition: 'left 0.2s'
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleSaveFinanceReports}
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1.25rem' }}
                  >
                    <Check size={16} />
                    <span>Salvar</span>
                  </button>
                </div>
              </div>

              {/* Card 4: Limpeza de Registros */}
              <div style={{
                ...styles.settingsCard,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid #fecaca'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ flex: '1 1 300px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <AlertTriangle size={20} color="#dc2626" />
                      Limpeza
                    </h3>
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Limpeza profunda de todos os registros e títulos do financeiro (pagar, receber, dívidas e extratos em nuvem).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setClearFinanceConfirmText('');
                      setShowClearFinanceModal(true);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.5rem 1.25rem',
                      borderRadius: '6px',
                      backgroundColor: '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: '600',
                      fontSize: '0.85rem',
                      cursor: 'pointer'
                    }}
                  >
                    <Trash2 size={16} />
                    <span>Limpar</span>
                  </button>
                </div>
              </div>

              {/* Card: Backup Semanal Automático por E-mail */}
              <FinanceBackupSettingsCard
                tenantSettings={tenantSettings}
                setTenantSettings={setTenantSettings}
                usersList={usersList}
                emailSettings={emailSettings}
                emailLogs={emailLogsList}
                actionLoading={actionLoading}
                sendingBackup={sendingFinanceBackup}
                onSaveConfig={handleSaveFinanceWeeklyBackup}
                onTriggerBackup={handleTriggerFinanceWeeklyBackup}
              />
            </div>
          )}

          {/* TAB: SESMT (Visibilidade de Abas) */}
          {activeTab === 'sesmt' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ ...styles.settingsCard, backgroundColor: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ShieldCheck size={20} color="var(--primary-color)" />
                      Visibilidade
                    </h3>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Ative ou desative as abas do módulo .SESMT para esta clínica (Copa e Exames iniciam desativadas por padrão).
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleApplySesmtPreset('default')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Padrão
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplySesmtPreset('all')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Exibir
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplySesmtPreset('minimal')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        backgroundColor: 'var(--surface-muted, #f1f5f9)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer'
                      }}
                    >
                      Ocultar
                    </button>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1rem',
                  marginTop: '0.5rem'
                }}>
                  {SESMT_TABS_LIST.map((tab) => {
                    const isChecked = sesmtTabsConfig[tab.id] !== false;
                    return (
                      <div
                        key={tab.id}
                        onClick={() => handleToggleSesmtTab(tab.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.85rem 1rem',
                          borderRadius: '8px',
                          border: `1px solid ${isChecked ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          backgroundColor: isChecked ? 'rgba(236, 72, 153, 0.05)' : 'var(--bg-card)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                            {tab.label}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {tab.desc}
                          </div>
                        </div>
                        <div style={{
                          width: '42px',
                          height: '24px',
                          borderRadius: '12px',
                          backgroundColor: isChecked ? 'var(--primary-color, #ec4899)' : '#cbd5e1',
                          position: 'relative',
                          transition: 'background-color 0.2s',
                          flexShrink: 0
                        }}>
                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            backgroundColor: '#ffffff',
                            position: 'absolute',
                            top: '3px',
                            left: isChecked ? '21px' : '3px',
                            transition: 'left 0.2s'
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleSaveSesmtTabs}
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1.25rem' }}
                  >
                    <Check size={16} />
                    <span>Salvar</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* TAB: Compras (Integração + Alertas de Prazo) */}
          {activeTab === 'purchasing' && (
            <PurchasingSettingsTab
              tenantSettings={tenantSettings}
              setTenantSettings={setTenantSettings}
              usersList={usersList}
              profiles={profiles}
              emailSettings={emailSettings}
              emailLogs={emailLogsList}
              actionLoading={actionLoading}
              testingAlert={testingPurchasingAlert}
              themeColor={tenantSettings.themeColor || '#0891b2'}
              onSaveStockConnected={handleSavePurchasingStockConnected}
              onSaveRequireDirectorApproval={handleSavePurchasingDirectorApproval}
              onSaveDeadlineAlerts={handleSavePurchasingDeadlineAlerts}
              onTriggerAlert={handleTriggerPurchasingAlerts}
              onQuickEditUser={handleOpenUserEdit}
            />
          )}
        </>
      )}

      {/* User administration Modal */}
      {showUserModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '660px' }}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(236, 72, 153, 0.1)',
                  color: tenantSettings.themeColor || '#ec4899',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Shield size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
                    {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
                  </h2>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                    {editingUser ? 'Atualize os dados e privilégios de acesso ao sistema' : 'Cadastre uma nova credencial de operador'}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowUserModal(false)} style={styles.modalCloseBtn}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSaveUser} noValidate style={styles.modalForm}>
              {userModalError && (
                <div style={{ ...styles.alert, backgroundColor: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5', marginBottom: '0.75rem' }}>
                  <AlertCircle size={16} />
                  <span>{userModalError}</span>
                </div>
              )}
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Nome *</label>
                <input type="text" className="form-control" required placeholder="Nome e Sobrenome" value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} />
              </div>
              
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Login *</label>
                <input type="email" className="form-control" required placeholder="usuario@nexa.com" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} />
              </div>

              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>E-mail</label>
                <input type="email" className="form-control" placeholder="nome@dialize.com.br (recebimento de alertas)" value={userForm.notificationEmail || ''} onChange={e => setUserForm({ ...userForm, notificationEmail: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem', display: 'block' }}>
                  Endereço real usado pelo sistema para enviar avisos, alertas de compras e notificações.
                </span>
              </div>
              
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Funcionário</label>
                <select className="form-control" value={userForm.employeeId} onChange={e => setUserForm({ ...userForm, employeeId: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }}>
                  <option value="">Não vincular a funcionário</option>
                  {employees
                    .slice()
                    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }))
                    .map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name}</option>
                    ))}
                </select>
              </div>
              
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Perfil *</label>
                <select className="form-control" required value={userForm.role} onChange={e => {
                  const nextRole = e.target.value;
                  const sanitized = sanitizeModuleOverridesForProfile(
                    userForm.moduleOverrides || {},
                    editingUser ? { ...editingUser, role: nextRole, moduleOverrides: {} } : { role: nextRole },
                    profiles
                  );
                  setUserForm({ ...userForm, role: nextRole, moduleOverrides: sanitized });
                }} style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }}>
                  {!profiles.some(p => p.id === userForm.role) && userForm.role && (
                    <option value={userForm.role}>{userForm.role}</option>
                  )}
                  {profiles.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Filial *</label>
                <select 
                  className="form-control" 
                  required 
                  value={userForm.primaryUnit || 'betim'} 
                  onChange={e => {
                    const u = e.target.value;
                    setUserForm({ 
                      ...userForm, 
                      primaryUnit: u,
                      allowedUnits: u === 'all' ? ['all', 'betim', 'taguatinga'] : [u]
                    });
                  }} 
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  <option value="betim">🏢 Unidade Betim - MG</option>
                  <option value="taguatinga">🏢 Unidade Taguatinga - DF</option>
                  <option value="all">🌐 Todas as Unidades (Acesso Global)</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>
                  Módulos
                </label>
                <UserModuleOverridesGrid
                  compact
                  userRole={userForm.role}
                  userBase={editingUser ? { ...editingUser, role: userForm.role, moduleOverrides: {} } : { role: userForm.role }}
                  profiles={profiles}
                  overrides={userForm.moduleOverrides || {}}
                  onChange={(nextOverrides) => setUserForm({ ...userForm, moduleOverrides: nextOverrides })}
                  isEditingSelf={Boolean(
                    editingUser && currentUser && (
                      (currentUser.uid && currentUser.uid === (editingUser.id || editingUser.uid)) ||
                      (currentUser.email && editingUser.email && currentUser.email.toLowerCase() === editingUser.email.toLowerCase())
                    )
                  )}
                  themeColor={tenantSettings.themeColor || '#8b5cf6'}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>
                  Senha
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder={editingUser ? "Digite a nova senha de login" : "Ex: MinhaSenha123"} 
                    value={userForm.password} 
                    onChange={e => setUserForm({ ...userForm, password: e.target.value })} 
                    style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                  />
                  {editingUser && (
                    <button 
                      type="button" 
                      onClick={() => handleGenerateTempPassword(editingUser)}
                      disabled={actionLoading}
                      className="btn btn-outline"
                      title="Gerar Senha Temporária"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: '600', color: '#f59e0b', borderColor: '#f59e0b', cursor: 'pointer', whiteSpace: 'nowrap' }}
                    >
                      <RefreshCw size={14} /> Temporária
                    </button>
                  )}
                </div>
                {userForm.password && (() => {
                  const val = validatePasswordAgainstPolicy(userForm.password, passwordPolicyForm);
                  return (
                    <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: val.isValid ? '#059669' : '#dc2626' }}>
                      {val.isValid ? <CheckCircle2 size={13} /> : <ShieldAlert size={13} />}
                      <span>{val.isValid ? `Atende à política (${passwordPolicyForm.name})` : val.error}</span>
                    </div>
                  );
                })()}
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem', display: 'block' }}>
                  Regra da clínica: <strong>{passwordPolicyForm.name}</strong> (mínimo de {passwordPolicyForm.minLength} caracteres)
                </span>
              </div>

              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={userForm.mustChangePassword || false}
                    onChange={e => setUserForm({ ...userForm, mustChangePassword: e.target.checked })}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span>Exigir troca no próximo login</span>
                </label>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '1.5rem', display: 'block' }}>
                  {passwordPolicyForm.forceChangeOnFirstLogin
                    ? 'Ativado automaticamente pela política da clínica.'
                    : 'Obriga o colaborador a definir uma nova senha pessoal ao acessar.'}
                </span>
              </div>

              {generatedTempPass && (
                <div style={{ ...styles.alert, backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #f59e0b', marginBottom: '0.75rem' }}>
                  <KeyRound size={16} />
                  <span>Senha Temporária Salva na Nuvem: <strong>{generatedTempPass}</strong></span>
                </div>
              )}
              
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Status</label>
                <select className="form-control" value={userForm.status} onChange={e => setUserForm({ ...userForm, status: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }}>
                  <option value="active">Ativo (Permitir Login)</option>
                  <option value="inactive">Inativo (Bloquear Login)</option>
                </select>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowUserModal(false)} className="btn btn-secondary" style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={actionLoading} className="btn btn-primary" style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', color: '#ffffff', padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}>
                  {actionLoading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Per-User Modules Modal */}
      {showUserModulesModal && modulesModalUser && (() => {
        const targetRoleKey = modulesModalUser.role === 'rh' ? 'hr' : modulesModalUser.role;
        const targetProfile = profiles.find(p => p.id === modulesModalUser.role || p.id === targetRoleKey || (modulesModalUser.role === 'hr' && p.id === 'rh'));
        const isSelf = Boolean(
          currentUser && (
            (currentUser.uid && currentUser.uid === (modulesModalUser.id || modulesModalUser.uid)) ||
            (currentUser.email && modulesModalUser.email && currentUser.email.toLowerCase() === modulesModalUser.email.toLowerCase())
          )
        );
        return (
          <div style={styles.modalOverlay}>
            <div style={{ ...styles.modalCard, maxWidth: '720px' }}>
              <div style={styles.modalHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(124, 58, 237, 0.12)',
                    color: '#7c3aed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <LayoutGrid size={20} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
                      Módulos
                    </h2>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                      {modulesModalUser.name} • {targetProfile ? targetProfile.name : modulesModalUser.role}
                    </p>
                  </div>
                </div>
                <button onClick={() => setShowUserModulesModal(false)} style={styles.modalCloseBtn}><X size={20} /></button>
              </div>

              <div style={{ padding: '1.25rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Libere módulos extras além do perfil ou desmarque módulos herdados apenas para este usuário.
                </p>
                <UserModuleOverridesGrid
                  userRole={modulesModalUser.role}
                  userBase={{ ...modulesModalUser, moduleOverrides: {} }}
                  profiles={profiles}
                  overrides={modulesModalOverrides}
                  onChange={setModulesModalOverrides}
                  isEditingSelf={isSelf}
                  themeColor={tenantSettings.themeColor || '#7c3aed'}
                />
              </div>

              <div style={{ ...styles.modalFooter, padding: '1rem 1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setShowUserModulesModal(false)}
                  className="btn btn-secondary"
                  style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleSaveUserModules}
                  className="btn btn-primary"
                  style={{ backgroundColor: tenantSettings.themeColor || '#7c3aed', color: '#ffffff', padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}
                >
                  {actionLoading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Stock Location Modal (Módulo T.I) */}
      {showLocationModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '500px' }}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{editingLocation ? 'Editar Almoxarifado' : 'Novo Almoxarifado'}</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Almoxarifados, farmácias satélites e pontos de consumo.</span>
              </div>
              <button onClick={() => setShowLocationModal(false)} style={styles.modalCloseBtn}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSaveLocation} style={styles.modalForm}>
              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Almoxarifado *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ex: Almoxarifado Central, Farmácia da Diálise, Posto de Enfermagem" 
                  value={locationForm.name} 
                  onChange={e => setLocationForm({ ...locationForm, name: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Responsável</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Ex: Dra. Maria (Farmacêutica)" 
                  value={locationForm.responsible} 
                  onChange={e => setLocationForm({ ...locationForm, responsible: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Status</label>
                <select 
                  className="form-control" 
                  value={locationForm.status} 
                  onChange={e => setLocationForm({ ...locationForm, status: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  <option value="Ativo">Ativo</option>
                  <option value="Inativo">Inativo</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Descrição</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Ex: Depósito de medicamentos controlados e insumos da hemodiálise" 
                  value={locationForm.description} 
                  onChange={e => setLocationForm({ ...locationForm, description: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowLocationModal(false)} className="btn btn-secondary" style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={actionLoading} className="btn btn-primary" style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', color: '#ffffff', padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}>
                  {actionLoading ? 'Salvando...' : (editingLocation ? 'Salvar' : 'Cadastrar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal (Módulo T.I) */}
      {showCategoryModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '500px' }}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{editingCategory ? 'Editar Categoria' : 'Nova Categoria'}</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Defina o nome e o módulo de aplicação da categoria.</span>
              </div>
              <button onClick={() => setShowCategoryModal(false)} style={styles.modalCloseBtn}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSaveCategory} style={styles.modalForm}>
              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Categoria *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ex: Dialisadores, Medicamentos, Informática" 
                  value={categoryForm.name} 
                  onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Módulo *</label>
                <select 
                  className="form-control" 
                  required 
                  value={categoryForm.module} 
                  onChange={e => setCategoryForm({ ...categoryForm, module: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  <option value="Estoque">Estoque</option>
                  <option value="Financeiro">Financeiro</option>
                  <option value="RH">RH</option>
                  <option value="T.I">TI</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Descrição</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Ex: Produtos consumíveis da sala de hemodiálise" 
                  value={categoryForm.description} 
                  onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowCategoryModal(false)} className="btn btn-secondary" style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={actionLoading} className="btn btn-primary" style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', color: '#ffffff', padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}>
                  {actionLoading ? 'Salvando...' : (editingCategory ? 'Salvar' : 'Cadastrar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Cadastro e Edição de Procedimentos (Módulo T.I) */}
      {showProcedureModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '520px' }}>
            <div style={styles.modalHeader}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                {editingProcedure ? 'Editar Procedimento' : 'Novo Procedimento'}
              </h3>
              <button onClick={() => setShowProcedureModal(false)} style={styles.modalCloseBtn}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveProcedure} style={styles.modalForm}>
              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>
                  Nome *
                </label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ex: CONFECÇÃO DE FAV SIMPLES" 
                  value={procedureForm.name} 
                  onChange={e => setProcedureForm({ ...procedureForm, name: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>
                    Código
                  </label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ex: 04.06.01.001-5" 
                    value={procedureForm.code} 
                    onChange={e => setProcedureForm({ ...procedureForm, code: e.target.value })} 
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                  />
                </div>

                <div className="form-group">
                  <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>
                    Valor *
                  </label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0" 
                    required 
                    placeholder="0,00" 
                    value={procedureForm.value} 
                    onChange={e => setProcedureForm({ ...procedureForm, value: e.target.value })} 
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>
                  Situação
                </label>
                <select 
                  className="form-control" 
                  value={procedureForm.active ? 'active' : 'inactive'} 
                  onChange={e => setProcedureForm({ ...procedureForm, active: e.target.value === 'active' })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  <option value="active">Ativo</option>
                  <option value="inactive">Inativo</option>
                </select>
              </div>

              {/* Marcação de Onde Deve Aparecer (Módulos) */}
              <div style={{ backgroundColor: '#f8fafc', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1e293b', marginBottom: '8px', display: 'block' }}>
                  Onde deve aparecer:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={procedureForm.modules?.assist} 
                      onChange={e => setProcedureForm({
                        ...procedureForm,
                        modules: { ...procedureForm.modules, assist: e.target.checked }
                      })}
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>Cirurgias (NexaASSIST)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={procedureForm.modules?.medical} 
                      onChange={e => setProcedureForm({
                        ...procedureForm,
                        modules: { ...procedureForm.modules, medical: e.target.checked }
                      })}
                      style={{ accentColor: '#7e22ce' }}
                    />
                    <span>Médico (NexaMED)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={procedureForm.modules?.clinical} 
                      onChange={e => setProcedureForm({
                        ...procedureForm,
                        modules: { ...procedureForm.modules, clinical: e.target.checked }
                      })}
                      style={{ accentColor: '#15803d' }}
                    />
                    <span>Prontuário (NexaCLINIC)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={procedureForm.modules?.apac} 
                      onChange={e => setProcedureForm({
                        ...procedureForm,
                        modules: { ...procedureForm.modules, apac: e.target.checked }
                      })}
                      style={{ accentColor: '#b45309' }}
                    />
                    <span>APAC (Faturamento)</span>
                  </label>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button 
                  type="button" 
                  onClick={() => setShowProcedureModal(false)} 
                  className="btn btn-secondary" 
                  style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={actionLoading} 
                  className="btn btn-primary" 
                  style={{ backgroundColor: tenantSettings.themeColor || '#ec4899', color: '#ffffff', padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '600', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}
                >
                  {actionLoading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Esquema de Dias de Sessão (Módulo T.I) */}
      {showScheduleModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '560px' }}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{editingSchedule ? 'Editar Esquema' : 'Cadastrar Esquema'}</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Configure a denominação e os dias da semana para o esquema de sessão.</span>
              </div>
              <button onClick={() => setShowScheduleModal(false)} style={styles.modalCloseBtn}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSaveSchedule} style={styles.modalForm}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Esquema *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ex: Segunda, quarta e sexta" 
                  value={scheduleForm.name} 
                  onChange={e => setScheduleForm({ ...scheduleForm, name: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.45rem', display: 'block', color: 'var(--text-primary)' }}>Dias da Semana *</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                  {['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'].map(day => {
                    const isSelected = (scheduleForm.days || []).includes(day);
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => handleToggleDaySelection(day)}
                        style={{
                          padding: '0.5rem 0.4rem',
                          borderRadius: '6px',
                          border: isSelected ? '1.5px solid #2563eb' : '1px solid var(--border-color)',
                          backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.08)' : '#ffffff',
                          color: isSelected ? '#1d4ed8' : 'var(--text-primary)',
                          fontWeight: isSelected ? '700' : '500',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          transition: 'all 0.15s'
                        }}
                      >
                        {isSelected && <Check size={13} />} {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Frequência Semanal</label>
                  <input 
                    type="number" 
                    min="1"
                    max="7"
                    className="form-control" 
                    value={scheduleForm.weeklyCount} 
                    onChange={e => setScheduleForm({ ...scheduleForm, weeklyCount: parseInt(e.target.value) || 1 })} 
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Ordem de Exibição</label>
                  <input 
                    type="number" 
                    min="1"
                    className="form-control" 
                    value={scheduleForm.order} 
                    onChange={e => setScheduleForm({ ...scheduleForm, order: parseInt(e.target.value) || 1 })} 
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.35rem', display: 'block', color: 'var(--text-primary)' }}>Descrição</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Ex: Padrão para pacientes crônicos tri-semanais" 
                  value={scheduleForm.description} 
                  onChange={e => setScheduleForm({ ...scheduleForm, description: e.target.value })} 
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: '#ffffff', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="checkbox" 
                  id="scheduleActiveCheck"
                  checked={scheduleForm.active} 
                  onChange={e => setScheduleForm({ ...scheduleForm, active: e.target.checked })} 
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="scheduleActiveCheck" style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)', cursor: 'pointer', margin: 0 }}>
                  Esquema ativo para novas admissões e agendamentos
                </label>
              </div>

              <div style={styles.modalFooter}>
                <button 
                  type="button" 
                  onClick={() => setShowScheduleModal(false)} 
                  className="btn btn-secondary"
                  disabled={actionLoading}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ backgroundColor: tenantSettings.themeColor || '#ec4899' }}
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Salvando...' : (editingSchedule ? 'Salvar Alterações' : 'Cadastrar Esquema')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Limpeza Financeira */}
      {showClearFinanceModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '480px' }}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: '#fee2e2',
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: '#b91c1c' }}>
                    Confirmar
                  </h2>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                    Exclusão permanente de registros financeiros
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowClearFinanceModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: 0, lineHeight: '1.5' }}>
                Esta ação excluirá permanentemente todos os lançamentos financeiros da nuvem. Digite <strong>CONFIRMAR LIMPEZA</strong> para autorizar:
              </p>
              <input
                type="text"
                className="form-control"
                placeholder="CONFIRMAR LIMPEZA"
                value={clearFinanceConfirmText}
                onChange={(e) => setClearFinanceConfirmText(e.target.value)}
                style={{ padding: '0.6rem 0.75rem', fontWeight: '600' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1rem 1.25rem', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--surface-muted, #f8fafc)' }}>
              <button
                type="button"
                onClick={() => setShowClearFinanceModal(false)}
                className="btn btn-secondary"
                style={{ padding: '0.45rem 1rem' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={clearFinanceConfirmText !== 'CONFIRMAR LIMPEZA' || isClearingFinance}
                onClick={handleClearAllFinanceData}
                style={{
                  padding: '0.45rem 1.25rem',
                  borderRadius: '6px',
                  backgroundColor: clearFinanceConfirmText === 'CONFIRMAR LIMPEZA' ? '#dc2626' : '#cbd5e1',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: '600',
                  cursor: clearFinanceConfirmText === 'CONFIRMAR LIMPEZA' ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                {isClearingFinance ? <RefreshCw size={14} className="spin" /> : <Trash2 size={14} />}
                <span>Confirmar</span>
              </button>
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
    gap: '1.5rem',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '1rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginBottom: '0.25rem',
  },
  subtitle: {
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
  },
  tabsWrapper: {
    display: 'flex',
    gap: '0.25rem',
    borderBottom: '2px solid var(--border-color)',
    paddingBottom: '2px',
    flexWrap: 'wrap',
  },
  tabBtn: {
    background: 'none',
    border: 'none',
    padding: '0.75rem 1.25rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    marginBottom: '-2px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    transition: 'all 0.2s',
  },
  tabBtnActive: {
    color: 'var(--primary-color)',
    borderBottomColor: 'var(--primary-color)',
  },
  alert: {
    padding: '0.75rem 1rem',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.875rem',
  },
  loadingBox: {
    padding: '3rem',
    textAlign: 'center',
    color: 'var(--text-secondary)',
    fontSize: '1.1rem',
  },
  panelGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '1.5rem',
  },
  settingsCard: {
    backgroundColor: 'var(--bg-card)',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
  },
  formRow: {
    display: 'flex',
    gap: '1rem',
  },
  tableCard: {
    backgroundColor: 'var(--bg-card)',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.875rem',
  },
  noDataCell: {
    padding: '2rem',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  actionEditBtn: {
    background: 'none',
    border: 'none',
    color: '#8b5cf6',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '0.8rem',
  },
  kpiCard: {
    backgroundColor: 'var(--bg-card)',
    padding: '1.25rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    borderLeftWidth: '5px',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
  },
  kpiLabel: {
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    color: 'var(--text-secondary)',
    fontWeight: '700',
    letterSpacing: '0.05em',
  },
  kpiVal: {
    fontSize: '1.75rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
    marginTop: '0.25rem',
  },
  addBtn: {
    backgroundColor: 'var(--primary-color)',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '0.5rem 1rem',
    fontWeight: '600',
    fontSize: '0.875rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  listWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  listItem: {
    backgroundColor: 'var(--bg-body)',
    borderRadius: '6px',
    padding: '0.75rem',
    border: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listSubText: {
    display: 'block',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    marginTop: '0.25rem',
  },
  listBadge: {
    fontSize: '0.7rem',
    padding: '0.25rem 0.5rem',
    borderRadius: '4px',
    backgroundColor: 'rgba(236,72,153,0.1)',
    color: '#ec4899',
    fontWeight: '700',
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
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    padding: '1rem',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '520px',
    maxHeight: '92vh',
    overflow: 'hidden',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
    border: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
  },
  modalHeader: {
    padding: '1.15rem 1.35rem',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: '#ffffff',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0,
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px',
    borderRadius: '50%',
  },
  modalForm: {
    padding: '1.25rem 1.35rem',
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflowY: 'auto',
    minHeight: 0,
    backgroundColor: '#ffffff',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.75rem',
    marginTop: '0.75rem',
    paddingTop: '0.85rem',
    borderTop: '1px solid var(--border-color)',
    position: 'sticky',
    bottom: 0,
    backgroundColor: '#ffffff',
    zIndex: 5,
    flexShrink: 0,
  }
};
