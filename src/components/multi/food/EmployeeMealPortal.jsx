import React, { useState, useEffect, useRef } from 'react';
import {
  Utensils,
  Sun,
  CheckCircle2,
  Clock,
  AlertTriangle,
  LogOut,
  User,
  UserPlus,
  Calendar,
  Lock,
  Eye,
  EyeOff,
  RefreshCw,
  FileText,
  DollarSign,
  ArrowRight,
  ArrowLeft,
  XCircle,
  HelpCircle,
  Smartphone,
  Share,
  PlusSquare,
  ChevronRight,
  Download,
  Ticket,
  PenTool,
  Building2,
  LayoutGrid,
  Eraser,
  Landmark,
  Save,
  GraduationCap,
  Award,
  ShieldCheck,
  BookOpen
} from 'lucide-react';
import {
  getMealSettings,
  employeeMealLogin,
  registerOutsourcedWorker,
  createMealOrder,
  getEmployeeOrders,
  getEmployeeMealPackages,
  acceptMealPackage,
  rejectMealPackage,
  cleanupMealTestOrdersPabloAdrianV1,
  isTimeCutoffPassed,
  getTodayDateStr,
  getTomorrowDateStr,
  getEmployeeBankUpdate,
  saveEmployeeBankUpdate,
  getPortalUpdateFieldsConfig
} from '../../../services/firebase/mealService';
import {
  DEFAULT_PORTAL_UPDATE_FIELDS,
  resolvePortalFieldsForUnit,
  formatMultiUnitBrandName
} from '../../../utils/portalUpdateFieldsConfig';
import { getTenantSettings } from '../../../services/firebase/systemService';
import { formatCurrency, formatDateBR } from '../../../services/firebase/foodWasteService';
import {
  getTrainings,
  getTrainingSubmissions,
  isTrainingAvailableForEmployee,
  getEmployeeTrainingHistory,
  getPortalTrainingStatus
} from '../../../services/firebase/hrService';
import EmployeeTrainingPortal from '../../training/EmployeeTrainingPortal';
import CertificateView from '../../training/CertificateView';
import {
  SICOOB_DOC_TYPES,
  SICOOB_ADDRESS_TYPES,
  SICOOB_STREET_TYPES,
  SICOOB_UFS,
  parseBrazilianAddress,
  splitPhoneDddAndMobile,
  formatCepDigits,
  formatSicoobOptionLabel
} from '../../../utils/sicoobSalaryAccountOptions';

export default function EmployeeMealPortal({ onExitPortal }) {
  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem('nexai_meal_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Dados da Empresa (Logomarca, Nome Multi-Unidade e Modo do Portal do .CONFIG)
  const [tenantSettings, setTenantSettings] = useState({ name: '', logo: '' });
  const [portalMode, setPortalMode] = useState('bank_data'); // 'bank_data' | 'meals'
  const [portalFieldsConfig, setPortalFieldsConfig] = useState({
    defaultFields: DEFAULT_PORTAL_UPDATE_FIELDS,
    byUnit: {}
  });

  // Dados Cadastrais & Bancários (Modo 'bank_data' — campos dinâmicos controlados pelo RH)
  const [bankForm, setBankForm] = useState({
    birthDate: '',
    gender: '',
    motherName: '',
    cns: '',
    docType: '1-CARTEIRA DE IDENTIDADE',
    rg: '',
    rgIssuer: '',
    rgUf: '',
    rgIssueDate: '',
    addressType: '0-RESIDENCIAL',
    cep: '',
    streetType: '33-RUA',
    address: '',
    addressNumber: '',
    addressComplement: '',
    neighborhood: '',
    city: '',
    state: '',
    phoneDdd: '',
    phoneMobile: '',
    email: '',
    bankAccountType: '',
    bankName: '',
    bankAgency: '',
    bankAccount: '',
    pixKey: ''
  });
  const [bankUpdatedAt, setBankUpdatedAt] = useState('');
  const [bankSaving, setBankSaving] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [isSalaryComplete, setIsSalaryComplete] = useState(false);

  // Login / Cadastro de Terceirizado state
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register_outsourced'
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [outsourcedName, setOutsourcedName] = useState('');
  const [outsourcedCompany, setOutsourcedCompany] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Navegação modular do Portal da Empresa ('home' | 'refeicao' | 'treinamentos')
  const [activeModule, setActiveModule] = useState('home');

  // Portal dashboard state
  const [settings, setSettings] = useState(null);
  const [orders, setOrders] = useState([]);
  const [packages, setPackages] = useState([]);
  const [portalTrainings, setPortalTrainings] = useState([]);
  const [employeeTrainingSubmissions, setEmployeeTrainingSubmissions] = useState([]);
  const [trainingTab, setTrainingTab] = useState('pendentes'); // 'pendentes' | 'concluidos'
  const [activeTrainingId, setActiveTrainingId] = useState(null);
  const [viewingCertificate, setViewingCertificate] = useState(null);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // Modal de Conferência e Assinatura Digital no Celular
  const [signingPackage, setSigningPackage] = useState(null);
  const [hasSigned, setHasSigned] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signSubmitting, setSignSubmitting] = useState(false);
  const canvasRef = useRef(null);

  // Seleção de data do pedido: 'hoje' | 'amanha' (inicia em 'amanha' para reserva antecipada)
  const [targetTab, setTargetTab] = useState('amanha');

  // PWA / Instalação no Celular
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIosInstallModal, setShowIosInstallModal] = useState(false);
  const [showInstallBanner, setShowInstallBanner] = useState(true);

  useEffect(() => {
    document.title = 'Portal da Empresa';

    // Carrega logomarca, nome multi-unidade, modo do Portal e campos configurados pelo RH
    getTenantSettings()
      .then((ts) => {
        if (ts) {
          setTenantSettings({
            name: formatMultiUnitBrandName(ts.name || ''),
            logo: ts.logo || ''
          });
          setPortalMode(ts.portalMode === 'meals' ? 'meals' : 'bank_data');
        }
      })
      .catch(() => {});

    getPortalUpdateFieldsConfig()
      .then((cfg) => {
        if (cfg) setPortalFieldsConfig(cfg);
      })
      .catch(() => {});

    // Detecta modo Standalone (já instalado como App)
    const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(isStandaloneMode);

    // Detecta iOS (iPhone / iPad / iPod)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent) && !window.MSStream;
    setIsIos(isIosDevice);

    // Captura evento de instalação PWA do Chrome / Android
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallApp = async () => {
    if (isIos) {
      setShowIosInstallModal(true);
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowInstallBanner(false);
      }
      setDeferredPrompt(null);
    } else {
      setShowIosInstallModal(true);
    }
  };

  // Máscara de CPF automática
  const maskCpf = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
  };

  const handleCpfChange = (e) => {
    setCpf(maskCpf(e.target.value));
    setLoginError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await employeeMealLogin(cpf, password, {
        allowOutsourced: portalMode === 'meals'
      });
      if (!res.success) {
        setLoginError(res.error || 'Credenciais inválidas.');
        setLoginLoading(false);
        return;
      }

      setSession(res.employee);
      setActiveModule('home');
      try {
        localStorage.setItem('nexai_meal_session', JSON.stringify(res.employee));
      } catch (_) {}
    } catch (err) {
      setLoginError('Falha ao autenticar. Verifique sua conexão e tente novamente.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterOutsourced = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const worker = await registerOutsourcedWorker({
        cpf,
        name: outsourcedName,
        company: outsourcedCompany || 'Terceirizado'
      });

      const userSession = {
        id: worker.id,
        name: worker.name,
        cpf: worker.cpf,
        sector: worker.sector || 'Terceirizado',
        role: 'Terceirizado',
        unitId: worker.unitId || 'all',
        isOutsourced: true
      };

      setSession(userSession);
      setActiveModule('home');
      setFeedbackMsg({
        type: 'success',
        text: `Cadastro realizado com sucesso! Nos próximos acessos, sua senha inicial são os 4 primeiros dígitos do CPF.`
      });
      try {
        localStorage.setItem('nexai_meal_session', JSON.stringify(userSession));
      } catch (_) {}
    } catch (err) {
      setLoginError(err.message || 'Erro ao realizar cadastro de terceirizado.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setSession(null);
    setPassword('');
    setActiveModule('home');
    setActiveTrainingId(null);
    setViewingCertificate(null);
    try {
      localStorage.removeItem('nexai_meal_session');
    } catch (_) {}
  };

  const loadTrainingsData = async () => {
    try {
      const [allTrns, allSubs] = await Promise.all([
        getTrainings(),
        getTrainingSubmissions()
      ]);
      setPortalTrainings(allTrns || []);
      setEmployeeTrainingSubmissions(allSubs || []);
    } catch (err) {
      console.warn('Erro ao carregar treinamentos no portal:', err);
    }
  };

  const loadData = async () => {
    if (!session?.id) return;
    setLoadingOrders(true);
    try {
      if (portalMode === 'bank_data') {
        const upd = await getEmployeeBankUpdate(session.id);
        const rawAddr = upd?.address || session.address || session.rawAddress || '';
        const parsedAddr = parseBrazilianAddress(rawAddr);
        const hasStructured = Boolean(upd?.addressNumber || upd?.neighborhood || session.addressNumber || session.neighborhood);
        const phoneSplit = splitPhoneDddAndMobile(upd?.phone || session.phone || '');
        const resolvedRg = upd?.rg || session.rg || session.cnhNumber || '';
        const resolvedDocType = upd?.docType || session.docType || (session.cnhNumber && !session.rg ? '5-CARTEIRA NACIONAL DE HABILITAÇÃO CNH' : '1-CARTEIRA DE IDENTIDADE');
        const resolvedCep = formatCepDigits(upd?.cep || session.cep || '');

        const defaultUnitUf = String(session.unitId || '').toLowerCase() === 'taguatinga' ? 'DF' : (String(session.unitId || '').toLowerCase() === 'betim' ? 'MG' : '');
        const nextForm = {
          birthDate: upd?.birthDate || session.birthDate || '',
          gender: upd?.gender || session.gender || '',
          motherName: upd?.motherName || session.motherName || '',
          cns: upd?.cns || session.cns || '',
          docType: resolvedDocType,
          rg: resolvedRg,
          rgIssuer: upd?.rgIssuer || session.rgIssuer || '',
          rgUf: upd?.rgUf || session.rgUf || session.state || defaultUnitUf,
          rgIssueDate: upd?.rgIssueDate || session.rgIssueDate || '',
          addressType: upd?.addressType || session.addressType || '0-RESIDENCIAL',
          cep: resolvedCep.replace(/\D/g, ''),
          streetType: upd?.streetType || session.streetType || parsedAddr.streetType || '33-RUA',
          address: hasStructured ? (upd?.address || session.address || '') : (parsedAddr.street || rawAddr),
          addressNumber: upd?.addressNumber || session.addressNumber || parsedAddr.number || '',
          addressComplement: upd?.addressComplement ?? session.addressComplement ?? parsedAddr.complement ?? '',
          neighborhood: upd?.neighborhood || session.neighborhood || parsedAddr.neighborhood || '',
          city: upd?.city || session.city || '',
          state: upd?.state || session.state || defaultUnitUf,
          phoneDdd: upd?.phoneDdd || phoneSplit.ddd || '',
          phoneMobile: upd?.phoneMobile || phoneSplit.mobile || '',
          email: upd?.email || session.email || '',
          bankAccountType: upd?.bankAccountType || session.bankAccountType || '',
          bankName: upd?.bankName || session.bankName || '',
          bankAgency: upd?.bankAgency || session.bankAgency || '',
          bankAccount: upd?.bankAccount || session.bankAccount || '',
          pixKey: upd?.pixKey ?? session.pixKey ?? ''
        };
        setBankForm(nextForm);
        setBankUpdatedAt(upd?.salaryAccountUpdatedAt || upd?.updatedAt || session.salaryAccountUpdatedAt || '');
        setIsSalaryComplete(Boolean(upd?.salaryAccountConfirmed || session.salaryAccountConfirmed));
        return;
      }

      await cleanupMealTestOrdersPabloAdrianV1();
      const [sets, ords, pkgs, allTrns, allSubs] = await Promise.all([
        getMealSettings(),
        getEmployeeOrders(session.id),
        getEmployeeMealPackages(session.id),
        getTrainings(),
        getTrainingSubmissions()
      ]);
      setSettings(sets);
      setOrders(ords);
      setPackages(pkgs || []);
      setPortalTrainings(allTrns || []);
      setEmployeeTrainingSubmissions(allSubs || []);
    } catch (err) {
      console.error('Erro ao carregar dados do portal:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (session?.id) {
      if (portalMode === 'bank_data' && session.isOutsourced) {
        handleLogout();
        return;
      }
      loadData();
    }
  }, [session?.id, portalMode]);

  const handlePortalCepChange = async (rawVal) => {
    const digits = String(rawVal || '').replace(/\D/g, '').slice(0, 8);
    setBankForm(prev => ({ ...prev, cep: digits }));
    if (digits.length === 8) {
      setCepLoading(true);
      try {
        const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
        if (res.ok) {
          const data = await res.json();
          if (data && !data.erro && data.logradouro) {
            const parsed = parseBrazilianAddress(data.logradouro);
            setBankForm(prev => ({
              ...prev,
              streetType: parsed.streetType || prev.streetType || '33-RUA',
              address: parsed.street || data.logradouro || prev.address,
              neighborhood: data.bairro || prev.neighborhood,
              city: data.localidade || prev.city,
              state: data.uf || prev.state
            }));
          }
        }
      } catch (_) {
        // Silencioso: usuário pode preencher manualmente caso ViaCEP esteja indisponível
      } finally {
        setCepLoading(false);
      }
    }
  };

  const activeUpdateFields = resolvePortalFieldsForUnit(portalFieldsConfig, session?.unitId);
  const showField = (id) => activeUpdateFields.includes(id);
  const showGroup = (ids) => ids.some(id => activeUpdateFields.includes(id));

  const handleSaveBankData = async (e) => {
    e.preventDefault();
    if (!session?.id) return;
    setBankSaving(true);
    setFeedbackMsg(null);
    try {
      const result = await saveEmployeeBankUpdate({
        employeeId: session.id,
        employeeName: session.name,
        cpf: session.cpf,
        sector: session.sector,
        unitId: session.unitId,
        unit: session.unit,
        enabledFields: activeUpdateFields,
        birthDate: bankForm.birthDate,
        gender: bankForm.gender,
        motherName: bankForm.motherName,
        cns: bankForm.cns,
        docType: bankForm.docType,
        rg: bankForm.rg,
        rgIssuer: bankForm.rgIssuer,
        rgUf: bankForm.rgUf,
        rgIssueDate: bankForm.rgIssueDate,
        addressType: bankForm.addressType,
        cep: bankForm.cep,
        streetType: bankForm.streetType,
        address: bankForm.address,
        addressNumber: bankForm.addressNumber,
        addressComplement: bankForm.addressComplement,
        neighborhood: bankForm.neighborhood,
        city: bankForm.city,
        state: bankForm.state,
        phoneDdd: bankForm.phoneDdd,
        phoneMobile: bankForm.phoneMobile,
        email: bankForm.email,
        bankAccountType: bankForm.bankAccountType,
        bankName: bankForm.bankName,
        bankAgency: bankForm.bankAgency,
        bankAccount: bankForm.bankAccount,
        pixKey: bankForm.pixKey
      });

      const d = result.data;
      const updatedSession = {
        ...session,
        ...(d.birthDate !== undefined ? { birthDate: d.birthDate } : {}),
        ...(d.gender !== undefined ? { gender: d.gender } : {}),
        ...(d.motherName !== undefined ? { motherName: d.motherName } : {}),
        ...(d.cns !== undefined ? { cns: d.cns } : {}),
        ...(d.docType !== undefined ? { docType: d.docType } : {}),
        ...(d.rg !== undefined ? { rg: d.rg } : {}),
        ...(d.rgIssuer !== undefined ? { rgIssuer: d.rgIssuer } : {}),
        ...(d.rgUf !== undefined ? { rgUf: d.rgUf } : {}),
        ...(d.rgIssueDate !== undefined ? { rgIssueDate: d.rgIssueDate } : {}),
        ...(d.addressType !== undefined ? { addressType: d.addressType } : {}),
        ...(d.cep !== undefined ? { cep: d.cep } : {}),
        ...(d.streetType !== undefined ? { streetType: d.streetType } : {}),
        ...(d.address !== undefined ? { address: d.address } : {}),
        ...(d.addressNumber !== undefined ? { addressNumber: d.addressNumber } : {}),
        ...(d.addressComplement !== undefined ? { addressComplement: d.addressComplement } : {}),
        ...(d.neighborhood !== undefined ? { neighborhood: d.neighborhood } : {}),
        ...(d.city !== undefined ? { city: d.city } : {}),
        ...(d.state !== undefined ? { state: d.state } : {}),
        ...(d.phone !== undefined ? { phone: d.phone } : {}),
        ...(d.email !== undefined ? { email: d.email } : {}),
        ...(d.bankAccountType !== undefined ? { bankAccountType: d.bankAccountType } : {}),
        ...(d.bankName !== undefined ? { bankName: d.bankName } : {}),
        ...(d.bankAgency !== undefined ? { bankAgency: d.bankAgency } : {}),
        ...(d.bankAccount !== undefined ? { bankAccount: d.bankAccount } : {}),
        ...(d.pixKey !== undefined ? { pixKey: d.pixKey } : {}),
        bankUpdatedAt: d.updatedAt,
        salaryAccountConfirmed: true,
        salaryAccountUpdatedAt: d.salaryAccountUpdatedAt || d.updatedAt
      };
      setSession(updatedSession);
      setBankUpdatedAt(d.salaryAccountUpdatedAt || d.updatedAt);
      setIsSalaryComplete(true);
      try {
        localStorage.setItem('nexai_meal_session', JSON.stringify(updatedSession));
      } catch (_) {}

      setFeedbackMsg({
        type: 'success',
        text: 'Dados atualizados com sucesso! O RH já recebeu sua atualização.'
      });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Erro ao salvar os dados. Verifique os campos e tente novamente.'
      });
    } finally {
      setBankSaving(false);
    }
  };

  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();

  // Pedidos ativos
  const todayOrder = orders.find(o => o.date === todayStr && o.status !== 'cancelado');
  const tomorrowOrder = orders.find(o => o.date === tomorrowStr && o.status !== 'cancelado');

  // Cálculos do mês atual e saldo de pacotes
  const currentYearMonth = todayStr.slice(0, 7);
  const currentMonthOrders = orders.filter(o => o.status !== 'cancelado' && String(o.date || '').startsWith(currentYearMonth));
  const currentMonthPackages = packages.filter(p => String(p.referenceMonth || String(p.createdAt || '').slice(0, 7)) === currentYearMonth);
  const totalMonthDiscount =
    currentMonthOrders.reduce((sum, o) => sum + (Number(o.discountValue) || 0), 0) +
    currentMonthPackages.reduce((sum, p) => sum + (Number(p.totalValue) || 0), 0);

  const pendingAcceptancePackages = packages.filter(
    p => p.status === 'ativo' && p.acceptanceStatus === 'pendente'
  );
  const activePackages = packages.filter(
    p => p.status === 'ativo' && (Number(p.remainingMeals) || 0) > 0 && (!p.acceptanceStatus || p.acceptanceStatus === 'aceito')
  );
  const remainingMeals = activePackages.reduce((sum, p) => sum + (Number(p.remainingMeals) || 0), 0);
  const requirePackage = settings ? settings.requirePackage !== false : true;
  const blockedByNoPackage = requirePackage && remainingMeals <= 0;

  // Helpers da Assinatura Digital na Tela (Touch & Mouse)
  const getCanvasPoint = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const startDrawing = (e) => {
    if (e.cancelable) e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCanvasPoint(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    setIsDrawing(true);
    setHasSigned(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    if (e.cancelable) e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCanvasPoint(e, canvas);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  const openSignModal = (pkg) => {
    setSigningPackage(pkg);
    setHasSigned(false);
    setTimeout(() => {
      clearSignature();
    }, 50);
  };

  const handleConfirmAcceptance = async () => {
    if (!signingPackage || !canvasRef.current) return;
    if (!hasSigned) {
      setFeedbackMsg({ type: 'error', text: 'Por favor, assine no quadro branco antes de confirmar o aceite.' });
      return;
    }

    setSignSubmitting(true);
    try {
      const signatureDataUrl = canvasRef.current.toDataURL('image/png');
      await acceptMealPackage(signingPackage.id, signatureDataUrl);
      setSigningPackage(null);
      setHasSigned(false);
      setFeedbackMsg({
        type: 'success',
        text: `Aceite e assinatura confirmados para o pacote de ${signingPackage.quantity} refeições!`
      });
      await loadData();
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Erro ao confirmar assinatura.' });
    } finally {
      setSignSubmitting(false);
    }
  };

  const handleRejectPackage = async () => {
    if (!signingPackage) return;
    const reason = window.prompt('Informe o motivo da divergência (ex: quantidade errada):', 'Divergência nos dados do pacote');
    if (reason === null) return;

    setSignSubmitting(true);
    try {
      await rejectMealPackage(signingPackage.id, reason);
      setSigningPackage(null);
      setFeedbackMsg({
        type: 'info',
        text: 'Divergência registrada. Procure o RH para corrigir a liberação do pacote.'
      });
      await loadData();
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Erro ao registrar divergência.' });
    } finally {
      setSignSubmitting(false);
    }
  };

  // Validação de horário de corte
  const allowSameDay = settings?.allowSameDay === true;
  const isTodayCutoff = !allowSameDay || isTimeCutoffPassed(settings?.lunchCutoff || '09:30');
  const isAdvanceCutoff = isTimeCutoffPassed(settings?.advanceCutoff || '16:00');

  const handleOrderMeal = async (targetDate) => {
    if (!session || !settings) return;
    setActionLoading(`order_${targetDate}`);
    setFeedbackMsg(null);

    try {
      await createMealOrder({
        employee: session,
        targetDate
      });
      const dayLabel = targetDate === todayStr ? 'hoje' : 'amanhã';
      setFeedbackMsg({ type: 'success', text: `Almoço de ${dayLabel} confirmado com sucesso!` });
      await loadData();
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Erro ao registrar pedido.' });
    } finally {
      setActionLoading('');
    }
  };

  // Se não estiver logado, exibe tela de login mobile-first
  if (!session) {
    return (
      <div style={styles.loginContainer}>
        {/* BANNER DE INSTALAÇÃO NO CELULAR */}
        {!isStandalone && showInstallBanner && (
          <div style={styles.topInstallBar}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Smartphone size={18} color="#0284c7" />
              <span style={{ fontSize: '0.8rem', color: '#0f172a', fontWeight: 600 }}>
                {isIos ? 'Instalar no iPhone' : 'Instalar no Celular'}
              </span>
            </div>
            <button onClick={handleInstallApp} style={styles.installMiniBtn}>
              Instalar
            </button>
          </div>
        )}

        <div style={styles.loginCard}>
          <div style={styles.brandHeader}>
            {tenantSettings.logo ? (
              <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'center' }}>
                <img
                  src={tenantSettings.logo}
                  alt={tenantSettings.name || 'Logomarca da Empresa'}
                  style={{ maxHeight: '68px', maxWidth: '200px', objectFit: 'contain', borderRadius: '8px' }}
                />
              </div>
            ) : (
              <div style={styles.brandIcon}>
                <Building2 size={30} color="#fff" />
              </div>
            )}
            <h1 style={styles.brandTitle}>Portal da <span style={{ color: '#0ea5e9' }}>Empresa</span></h1>
            <p style={styles.brandSubtitle}>
              {tenantSettings.name
                ? tenantSettings.name
                : (portalMode === 'bank_data' ? 'Atualização Cadastral' : 'Acesso para Colaboradores e Terceirizados')}
            </p>
          </div>

          {/* SELETOR: ENTRAR vs CADASTRO DE TERCEIRIZADO (apenas modo Marmitas) */}
          {portalMode === 'meals' && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
              backgroundColor: '#f1f5f9',
              padding: '4px',
              borderRadius: '10px',
              marginBottom: '1.25rem'
            }}>
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setLoginError(''); }}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  backgroundColor: authMode === 'login' ? '#ffffff' : 'transparent',
                  color: authMode === 'login' ? '#0284c7' : '#64748b',
                  boxShadow: authMode === 'login' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                }}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register_outsourced'); setLoginError(''); }}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  backgroundColor: authMode === 'register_outsourced' ? '#ffffff' : 'transparent',
                  color: authMode === 'register_outsourced' ? '#059669' : '#64748b',
                  boxShadow: authMode === 'register_outsourced' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                }}
              >
                Terceirizado
              </button>
            </div>
          )}

          {(authMode === 'login' || portalMode === 'bank_data') ? (
            <form onSubmit={handleLogin} style={styles.form}>
              {loginError && (
                <div style={styles.alertError}>
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <span>{loginError}</span>
                </div>
              )}

              <div style={styles.formGroup}>
                <label style={styles.label}>CPF</label>
                <div style={styles.inputWrapper}>
                  <User size={18} style={styles.inputIcon} />
                  <input
                    type="text"
                    value={cpf}
                    onChange={handleCpfChange}
                    placeholder="000.000.000-00"
                    required
                    autoFocus
                    inputMode="numeric"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Senha</label>
                <div style={styles.inputWrapper}>
                  <Lock size={18} style={styles.inputIcon} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="4 primeiros dígitos do CPF"
                    required
                    style={{ ...styles.input, paddingRight: '42px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={styles.showPassBtn}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <span style={styles.helpText}>
                  <HelpCircle size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  Senha padrão: primeiros 4 dígitos do seu CPF. Para resetar, contate o RH.
                </span>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                style={{ ...styles.submitBtn, opacity: loginLoading ? 0.7 : 1 }}
              >
                {loginLoading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" style={{ marginRight: '8px' }} />
                    Entrando...
                  </>
                ) : (
                  <>
                    Entrar
                    <ArrowRight size={18} style={{ marginLeft: '8px' }} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterOutsourced} style={styles.form}>
              {loginError && (
                <div style={styles.alertError}>
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <span>{loginError}</span>
                </div>
              )}

              <div style={{
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '10px',
                padding: '10px 12px',
                fontSize: '0.8rem',
                color: '#166534'
              }}>
                Cadastro rápido para prestadores e terceirizados da clínica. Após cadastrar, o RH liberará seu pacote de refeições.
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>CPF</label>
                <div style={styles.inputWrapper}>
                  <User size={18} style={styles.inputIcon} />
                  <input
                    type="text"
                    value={cpf}
                    onChange={handleCpfChange}
                    placeholder="000.000.000-00"
                    required
                    inputMode="numeric"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Nome</label>
                <div style={styles.inputWrapper}>
                  <UserPlus size={18} style={styles.inputIcon} />
                  <input
                    type="text"
                    value={outsourcedName}
                    onChange={(e) => { setOutsourcedName(e.target.value); setLoginError(''); }}
                    placeholder="Nome completo"
                    required
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Empresa</label>
                <div style={styles.inputWrapper}>
                  <Building2 size={18} style={styles.inputIcon} />
                  <input
                    type="text"
                    value={outsourcedCompany}
                    onChange={(e) => setOutsourcedCompany(e.target.value)}
                    placeholder="Empresa ou função (opcional)"
                    style={styles.input}
                  />
                </div>
                <span style={styles.helpText}>
                  Sua senha inicial será automaticamente os 4 primeiros dígitos do seu CPF.
                </span>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                style={{
                  ...styles.submitBtn,
                  background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  opacity: loginLoading ? 0.7 : 1
                }}
              >
                {loginLoading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" style={{ marginRight: '8px' }} />
                    Cadastrando...
                  </>
                ) : (
                  <>
                    Cadastrar e Entrar
                    <ArrowRight size={18} style={{ marginLeft: '8px' }} />
                  </>
                )}
              </button>
            </form>
          )}

          {onExitPortal && (
            <button onClick={onExitPortal} style={styles.exitBtn}>
              Voltar ao sistema
            </button>
          )}
        </div>

        {/* MODAL DE INSTRUÇÃO PARA IPHONE */}
        {showIosInstallModal && (
          <div style={styles.modalOverlay}>
            <div style={styles.modalCard}>
              <div style={styles.modalHeader}>
                <h3 style={styles.modalTitle}>Instalar no iPhone</h3>
                <button onClick={() => setShowIosInstallModal(false)} style={styles.modalCloseBtn}>×</button>
              </div>
              <div style={styles.modalBody}>
                <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#475569' }}>
                  Para ter o aplicativo direto na tela de início do seu iPhone:
                </p>
                <div style={styles.stepItem}>
                  <div style={styles.stepNum}>1</div>
                  <div style={{ flex: 1, fontSize: '0.85rem' }}>
                    No navegador <strong>Safari</strong>, toque no ícone <strong>Compartilhar</strong> (quadrado com seta para cima <Share size={15} style={{ verticalAlign: 'middle' }} />) na barra inferior.
                  </div>
                </div>
                <div style={styles.stepItem}>
                  <div style={styles.stepNum}>2</div>
                  <div style={{ flex: 1, fontSize: '0.85rem' }}>
                    Role as opções para baixo e selecione <strong>"Adicionar à Tela de Início"</strong> (<PlusSquare size={15} style={{ verticalAlign: 'middle' }} />).
                  </div>
                </div>
                <div style={styles.stepItem}>
                  <div style={styles.stepNum}>3</div>
                  <div style={{ flex: 1, fontSize: '0.85rem' }}>
                    Toque em <strong>"Adicionar"</strong> no canto superior direito.
                  </div>
                </div>
              </div>
              <div style={styles.modalFooter}>
                <button onClick={() => setShowIosInstallModal(false)} style={styles.btnPrimary}>
                  Entendido
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // DASHBOARD PRINCIPAL DO COLABORADOR
  return (
    <div style={styles.dashboardContainer}>
      {/* BANNER INSTALAR APP SE NÃO ESTIVER EM MODO APP */}
      {!isStandalone && showInstallBanner && (
        <div style={styles.topInstallBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={18} color="#0284c7" />
            <span style={{ fontSize: '0.8rem', color: '#0f172a', fontWeight: 600 }}>
              Instale este portal como aplicativo no seu celular
            </span>
          </div>
          <button onClick={handleInstallApp} style={styles.installMiniBtn}>
            Instalar
          </button>
        </div>
      )}

      {/* HEADER DO PORTAL DA EMPRESA */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.headerLeft}>
            {tenantSettings.logo ? (
              <img
                src={tenantSettings.logo}
                alt="Logo"
                style={{ height: '38px', maxWidth: '90px', objectFit: 'contain', borderRadius: '8px' }}
              />
            ) : (
              <div style={styles.smallBrandIcon}>
                <Building2 size={20} color="#fff" />
              </div>
            )}
            <div>
              <h2 style={styles.headerTitle}>Portal da Empresa</h2>
              <div style={styles.headerUser}>
                <strong>{session.name}</strong> •{' '}
                <span style={{
                  color: session.isOutsourced ? '#059669' : '#0284c7',
                  fontWeight: 600
                }}>
                  {session.isOutsourced ? 'Terceirizado' : session.sector}
                </span>
                {session.unit ? (
                  <span style={{ color: '#64748b', fontWeight: 600 }}> • {session.unit}</span>
                ) : null}
              </div>
            </div>
          </div>
          <div style={styles.headerRight}>
            <button onClick={loadData} title="Atualizar" style={styles.refreshBtn}>
              <RefreshCw size={16} className={loadingOrders ? 'animate-spin' : ''} />
            </button>
            <button onClick={handleLogout} style={styles.logoutBtn}>
              <LogOut size={16} />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main style={styles.mainContent}>
        {feedbackMsg && (
          <div style={{
            ...styles.alertBanner,
            backgroundColor: feedbackMsg.type === 'success' ? '#dcfce7' : feedbackMsg.type === 'error' ? '#fee2e2' : '#e0f2fe',
            color: feedbackMsg.type === 'success' ? '#166534' : feedbackMsg.type === 'error' ? '#991b1b' : '#075985',
            borderColor: feedbackMsg.type === 'success' ? '#86efac' : feedbackMsg.type === 'error' ? '#fca5a5' : '#7dd3fc'
          }}>
            {feedbackMsg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            <span style={{ flex: 1, fontSize: '0.9rem' }}>{feedbackMsg.text}</span>
            <button onClick={() => setFeedbackMsg(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem' }}>×</button>
          </div>
        )}

        {/* MODO DADOS BANCÁRIOS: ATUALIZAÇÃO CADASTRAL COMPLETA CONTA SALÁRIO + PIX */}
        {portalMode === 'bank_data' && (
          <section style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '20px',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Landmark size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  Cadastro
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Confira e atualize os dados solicitados pelo RH.
                </p>
              </div>
            </div>

            <div style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                Colaborador
              </span>
              <strong style={{ fontSize: '1rem', color: '#0f172a' }}>
                {session.name}
              </strong>
              <span style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
                CPF: {session.cpf}{session.unit ? ` • ${session.unit}` : ''}
              </span>
              {isSalaryComplete ? (
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', marginTop: '2px' }}>
                  ✓ Cadastro completo{bankUpdatedAt ? ` • Atualizado em ${formatDateBR(bankUpdatedAt)}` : ''}
                </span>
              ) : (
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#b45309', marginTop: '2px' }}>
                  ⚠ Confira seus dados, preencha os campos obrigatórios (*) e clique em Salvar.
                </span>
              )}
            </div>

            {activeUpdateFields.length === 0 ? (
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px dashed #cbd5e1',
                borderRadius: '12px',
                padding: '24px 16px',
                textAlign: 'center',
                color: '#475569',
                fontSize: '0.9rem',
                fontWeight: 600
              }}>
                Nenhum campo de atualização está habilitado no momento. Procure o RH.
              </div>
            ) : (
            <form onSubmit={handleSaveBankData} style={styles.form}>
              {/* 0. PESSOAIS */}
              {showGroup(['birthDate', 'gender', 'motherName', 'cns']) && (
              <div style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                backgroundColor: '#f8fafc'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', color: '#0369a1', letterSpacing: '0.03em' }}>
                  Pessoais
                </div>

                {(showField('birthDate') || showField('gender')) && (
                <div style={{ display: 'grid', gridTemplateColumns: showField('birthDate') && showField('gender') ? '1fr 1fr' : '1fr', gap: '12px' }}>
                  {showField('birthDate') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Nascimento *</label>
                    <input
                      type="date"
                      value={bankForm.birthDate}
                      onChange={e => setBankForm(prev => ({ ...prev, birthDate: e.target.value }))}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                  {showField('gender') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Gênero *</label>
                    <select
                      value={bankForm.gender}
                      onChange={e => setBankForm(prev => ({ ...prev, gender: e.target.value }))}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    >
                      <option value="">Selecione</option>
                      <option value="Feminino">Feminino</option>
                      <option value="Masculino">Masculino</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>
                  )}
                </div>
                )}

                {showField('motherName') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Mãe *</label>
                  <input
                    type="text"
                    value={bankForm.motherName}
                    onChange={e => setBankForm(prev => ({ ...prev, motherName: e.target.value }))}
                    placeholder="Nome completo da mãe"
                    required
                    style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                  />
                </div>
                )}

                {showField('cns') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>CNS *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={bankForm.cns}
                    onChange={e => setBankForm(prev => ({ ...prev, cns: e.target.value.replace(/\D/g, '').slice(0, 15) }))}
                    placeholder="Número do Cartão SUS"
                    maxLength={15}
                    required
                    style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                  />
                </div>
                )}
              </div>
              )}

              {/* 1. DOCUMENTO */}
              {showGroup(['docType', 'rg', 'rgIssuer', 'rgUf', 'rgIssueDate']) && (
              <div style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                backgroundColor: '#f8fafc'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', color: '#0369a1', letterSpacing: '0.03em' }}>
                  Documento
                </div>

                {showField('docType') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Documento *</label>
                  <select
                    value={bankForm.docType}
                    onChange={e => setBankForm(prev => ({ ...prev, docType: e.target.value }))}
                    required
                    style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                  >
                    {SICOOB_DOC_TYPES.map(dt => (
                      <option key={dt} value={dt}>{formatSicoobOptionLabel(dt)}</option>
                    ))}
                  </select>
                </div>
                )}

                {(showField('rg') || showField('rgIssuer')) && (
                <div style={{ display: 'grid', gridTemplateColumns: showField('rg') && showField('rgIssuer') ? '1fr 1fr' : '1fr', gap: '12px' }}>
                  {showField('rg') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Número *</label>
                    <input
                      type="text"
                      value={bankForm.rg}
                      onChange={e => setBankForm(prev => ({ ...prev, rg: e.target.value }))}
                      placeholder="Ex: 12345678"
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                  {showField('rgIssuer') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Órgão *</label>
                    <input
                      type="text"
                      value={bankForm.rgIssuer}
                      onChange={e => setBankForm(prev => ({ ...prev, rgIssuer: e.target.value.toUpperCase() }))}
                      placeholder="Ex: SSP"
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                </div>
                )}

                {(showField('rgUf') || showField('rgIssueDate')) && (
                <div style={{ display: 'grid', gridTemplateColumns: showField('rgUf') && showField('rgIssueDate') ? '1fr 1fr' : '1fr', gap: '12px' }}>
                  {showField('rgUf') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>UF *</label>
                    <select
                      value={bankForm.rgUf}
                      onChange={e => setBankForm(prev => ({ ...prev, rgUf: e.target.value }))}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    >
                      <option value="">UF</option>
                      {SICOOB_UFS.map(uf => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                  </div>
                  )}
                  {showField('rgIssueDate') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Emissão *</label>
                    <input
                      type="date"
                      value={bankForm.rgIssueDate}
                      onChange={e => setBankForm(prev => ({ ...prev, rgIssueDate: e.target.value }))}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                </div>
                )}
              </div>
              )}

              {/* 2. ENDEREÇO */}
              {showGroup(['addressType', 'cep', 'streetType', 'address', 'addressNumber', 'addressComplement', 'neighborhood', 'city', 'state']) && (
              <div style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                backgroundColor: '#f8fafc'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', color: '#0369a1', letterSpacing: '0.03em' }}>
                  Endereço
                </div>

                {(showField('addressType') || showField('cep')) && (
                <div style={{ display: 'grid', gridTemplateColumns: showField('addressType') && showField('cep') ? '1fr 1fr' : '1fr', gap: '12px' }}>
                  {showField('addressType') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Tipo *</label>
                    <select
                      value={bankForm.addressType}
                      onChange={e => setBankForm(prev => ({ ...prev, addressType: e.target.value }))}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    >
                      {SICOOB_ADDRESS_TYPES.map(t => (
                        <option key={t} value={t}>{formatSicoobOptionLabel(t)}</option>
                      ))}
                    </select>
                  </div>
                  )}
                  {showField('cep') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>CEP * {cepLoading ? '(...)' : ''}</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={bankForm.cep}
                      onChange={e => handlePortalCepChange(e.target.value)}
                      placeholder="00000000"
                      maxLength={8}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                </div>
                )}

                {showField('streetType') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Logradouro *</label>
                  <select
                    value={bankForm.streetType}
                    onChange={e => setBankForm(prev => ({ ...prev, streetType: e.target.value }))}
                    required
                    style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                  >
                    {SICOOB_STREET_TYPES.map(st => (
                      <option key={st} value={st}>{formatSicoobOptionLabel(st)}</option>
                    ))}
                  </select>
                </div>
                )}

                {showField('address') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Endereço *</label>
                  <input
                    type="text"
                    value={bankForm.address}
                    onChange={e => setBankForm(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="Nome da rua, avenida, quadra..."
                    required
                    style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                  />
                </div>
                )}

                {(showField('addressNumber') || showField('addressComplement')) && (
                <div style={{ display: 'grid', gridTemplateColumns: showField('addressNumber') && showField('addressComplement') ? '1fr 1fr' : '1fr', gap: '12px' }}>
                  {showField('addressNumber') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Número *</label>
                    <input
                      type="text"
                      value={bankForm.addressNumber}
                      onChange={e => setBankForm(prev => ({ ...prev, addressNumber: e.target.value }))}
                      placeholder="Ex: 123"
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                  {showField('addressComplement') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Complemento *</label>
                    <input
                      type="text"
                      value={bankForm.addressComplement}
                      onChange={e => setBankForm(prev => ({ ...prev, addressComplement: e.target.value }))}
                      placeholder="Ex: Casa, Apto ou Sem complemento"
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                </div>
                )}

                {showField('neighborhood') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Bairro *</label>
                  <input
                    type="text"
                    value={bankForm.neighborhood}
                    onChange={e => setBankForm(prev => ({ ...prev, neighborhood: e.target.value }))}
                    placeholder="Ex: Centro"
                    required
                    style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                  />
                </div>
                )}

                {(showField('city') || showField('state')) && (
                <div style={{ display: 'grid', gridTemplateColumns: showField('city') && showField('state') ? '1.6fr 0.8fr' : '1fr', gap: '12px' }}>
                  {showField('city') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Cidade *</label>
                    <input
                      type="text"
                      value={bankForm.city}
                      onChange={e => setBankForm(prev => ({ ...prev, city: e.target.value }))}
                      placeholder="Nome da cidade"
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                  {showField('state') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Estado *</label>
                    <select
                      value={bankForm.state}
                      onChange={e => setBankForm(prev => ({ ...prev, state: e.target.value }))}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    >
                      <option value="">UF</option>
                      {SICOOB_UFS.map(uf => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                  </div>
                  )}
                </div>
                )}
              </div>
              )}

              {/* 3. CONTATO */}
              {showGroup(['phone', 'email']) && (
              <div style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                backgroundColor: '#f8fafc'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', color: '#0369a1', letterSpacing: '0.03em' }}>
                  Contato
                </div>

                {showField('phone') && (
                <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: '12px' }}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>DDD *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={bankForm.phoneDdd}
                      onChange={e => setBankForm(prev => ({ ...prev, phoneDdd: e.target.value.replace(/\D/g, '').slice(0, 2) }))}
                      placeholder="DDD"
                      maxLength={2}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Celular *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={bankForm.phoneMobile}
                      onChange={e => setBankForm(prev => ({ ...prev, phoneMobile: e.target.value.replace(/\D/g, '').slice(0, 9) }))}
                      placeholder="999999999"
                      maxLength={9}
                      required
                      style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                </div>
                )}

                {showField('email') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>E-mail *</label>
                  <input
                    type="email"
                    value={bankForm.email}
                    onChange={e => setBankForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="seuemail@provedor.com"
                    required
                    style={{ ...styles.input, paddingLeft: '12px', backgroundColor: '#ffffff' }}
                  />
                </div>
                )}
              </div>
              )}

              {/* 4. DADOS BANCÁRIOS */}
              {showGroup(['bankAccountType', 'bankName', 'bankAgency', 'bankAccount', 'pixKey']) && (
              <div style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                backgroundColor: '#f8fafc'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', color: '#0369a1', letterSpacing: '0.03em' }}>
                  Bancários
                </div>

                {showField('bankAccountType') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Tipo *</label>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px'
                  }}>
                    {['Corrente', 'Poupança'].map((accType) => {
                      const isActive = bankForm.bankAccountType === accType;
                      return (
                        <label
                          key={accType}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '12px 14px',
                            borderRadius: '10px',
                            border: isActive ? '2px solid #0284c7' : '1px solid #cbd5e1',
                            backgroundColor: isActive ? '#e0f2fe' : '#ffffff',
                            color: isActive ? '#0369a1' : '#334155',
                            fontWeight: 700,
                            fontSize: '0.92rem',
                            cursor: 'pointer'
                          }}
                        >
                          <input
                            type="radio"
                            name="portalBankAccountType"
                            value={accType}
                            checked={isActive}
                            onChange={() => setBankForm(prev => ({ ...prev, bankAccountType: accType }))}
                            required
                            style={{
                              width: '18px',
                              height: '18px',
                              margin: 0,
                              accentColor: '#0284c7',
                              cursor: 'pointer'
                            }}
                          />
                          <span>{accType}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                )}

                {showField('bankName') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Banco *</label>
                  <input
                    type="text"
                    list="portal-brazilian-banks"
                    value={bankForm.bankName}
                    onChange={e => setBankForm(prev => ({ ...prev, bankName: e.target.value }))}
                    placeholder="Ex: Itaú, Bradesco, Nubank, Caixa..."
                    required
                    style={{ ...styles.input, paddingLeft: '14px', backgroundColor: '#ffffff' }}
                  />
                  <datalist id="portal-brazilian-banks">
                    <option value="Banco do Brasil" />
                    <option value="Bradesco" />
                    <option value="Caixa Econômica Federal" />
                    <option value="Itaú" />
                    <option value="Santander" />
                    <option value="Nubank" />
                    <option value="Inter" />
                    <option value="C6 Bank" />
                    <option value="Sicoob" />
                    <option value="Sicredi" />
                    <option value="BTG Pactual" />
                    <option value="PagBank" />
                    <option value="Mercado Pago" />
                  </datalist>
                </div>
                )}

                {(showField('bankAgency') || showField('bankAccount')) && (
                <div style={{ display: 'grid', gridTemplateColumns: showField('bankAgency') && showField('bankAccount') ? '1fr 1fr' : '1fr', gap: '12px' }}>
                  {showField('bankAgency') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Agência *</label>
                    <input
                      type="text"
                      value={bankForm.bankAgency}
                      onChange={e => setBankForm(prev => ({ ...prev, bankAgency: e.target.value }))}
                      placeholder="Ex: 1234"
                      required
                      style={{ ...styles.input, paddingLeft: '14px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}

                  {showField('bankAccount') && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Conta *</label>
                    <input
                      type="text"
                      value={bankForm.bankAccount}
                      onChange={e => setBankForm(prev => ({ ...prev, bankAccount: e.target.value }))}
                      placeholder="Ex: 12345-6"
                      required
                      style={{ ...styles.input, paddingLeft: '14px', backgroundColor: '#ffffff' }}
                    />
                  </div>
                  )}
                </div>
                )}

                {showField('pixKey') && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>PIX *</label>
                  <input
                    type="text"
                    value={bankForm.pixKey}
                    onChange={e => setBankForm(prev => ({ ...prev, pixKey: e.target.value }))}
                    placeholder="CPF, celular, e-mail ou chave aleatória"
                    required
                    style={{ ...styles.input, paddingLeft: '14px', backgroundColor: '#ffffff' }}
                  />
                </div>
                )}
              </div>
              )}

              <button
                type="submit"
                disabled={bankSaving}
                style={{
                  ...styles.submitBtn,
                  backgroundColor: '#059669',
                  opacity: bankSaving ? 0.7 : 1,
                  marginTop: '4px'
                }}
              >
                {bankSaving ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" style={{ marginRight: '8px' }} />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save size={18} style={{ marginRight: '8px' }} />
                    Salvar
                  </>
                )}
              </button>
            </form>
            )}
          </section>
        )}

        {/* BANNER DE PACOTES AGUARDANDO CONFERÊNCIA E ASSINATURA DIGITAL */}
        {portalMode === 'meals' && pendingAcceptancePackages.length > 0 && (
          <section style={{
            backgroundColor: '#fffbeb',
            border: '2px solid #f59e0b',
            borderRadius: '14px',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            boxShadow: '0 4px 12px rgba(245, 158, 11, 0.15)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: '#fef3c7',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <PenTool size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#b45309' }}>
                  Aceite Pendente ({pendingAcceptancePackages.length})
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
                  O RH liberou um pacote de refeições para você conferir e assinar
                </div>
              </div>
            </div>

            {pendingAcceptancePackages.map((pkg) => (
              <div key={pkg.id} style={{
                backgroundColor: '#ffffff',
                border: '1px solid #fde68a',
                borderRadius: '10px',
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap'
              }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>
                    Pacote de {pkg.quantity} Refeições
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    Valor: <strong>{formatCurrency(pkg.totalValue)}</strong> ({formatCurrency(pkg.unitPrice)}/ref) • Comp. {pkg.referenceMonth}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openSignModal(pkg)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#d97706',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  <PenTool size={15} />
                  <span>Conferir e Assinar</span>
                </button>
              </div>
            ))}
          </section>
        )}

        {/* VISÃO HUB DE MÓDULOS DO PORTAL DA EMPRESA */}
        {portalMode === 'meals' && activeModule === 'home' && (() => {
          const myHistory = getEmployeeTrainingHistory(session, employeeTrainingSubmissions);
          const availablePortalTrainings = portalTrainings.filter(t => isTrainingAvailableForEmployee(t, session));
          const pendingPortalCount = availablePortalTrainings.filter(t => getPortalTrainingStatus(t, myHistory).isPending).length;
          const approvedHistoryCount = myHistory.filter(s => s.passed || s.status === 'Aprovado').length;

          return (
          <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <LayoutGrid size={18} color="#0284c7" />
                Módulos Disponíveis
              </h3>
              {tenantSettings.name && (
                <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                  {tenantSettings.name}
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setActiveModule('refeicao')}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '16px',
                  padding: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxShadow: '0 4px 10px rgba(15, 23, 42, 0.04)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Utensils size={26} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                      Refeição
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>
                      Solicitar almoço, conferir pacotes e assinar aceite
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: remainingMeals > 0 ? '#dcfce7' : '#f1f5f9',
                        color: remainingMeals > 0 ? '#166534' : '#64748b'
                      }}>
                        Saldo: {remainingMeals} ref.
                      </span>
                      {pendingAcceptancePackages.length > 0 && (
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: '#fef3c7',
                          color: '#b45309'
                        }}>
                          {pendingAcceptancePackages.length} aceite pendente
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight size={22} color="#94a3b8" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTrainingId(null);
                  setTrainingTab('pendentes');
                  setActiveModule('treinamentos');
                }}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '16px',
                  padding: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxShadow: '0 4px 10px rgba(15, 23, 42, 0.04)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <GraduationCap size={26} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                      Treinamentos
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>
                      Capacitações, notas de avaliação e certificados
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: pendingPortalCount > 0 ? '#fef3c7' : '#dcfce7',
                        color: pendingPortalCount > 0 ? '#b45309' : '#166534'
                      }}>
                        {pendingPortalCount > 0 ? `${pendingPortalCount} pendente${pendingPortalCount > 1 ? 's' : ''}` : 'Em dia'}
                      </span>
                      {approvedHistoryCount > 0 && (
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: '#e0e7ff',
                          color: '#3730a3'
                        }}>
                          {approvedHistoryCount} certificado{approvedHistoryCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight size={22} color="#94a3b8" />
              </button>
            </div>
          </section>
          );
        })()}

        {/* MÓDULO TREINAMENTOS */}
        {portalMode === 'meals' && activeModule === 'treinamentos' && (() => {
          if (activeTrainingId) {
            return (
              <EmployeeTrainingPortal
                trainingId={activeTrainingId}
                initialEmployee={session}
                embedded={true}
                onCompleted={(newSub) => {
                  setEmployeeTrainingSubmissions(prev => [newSub, ...prev]);
                }}
                onExitPortal={() => {
                  setActiveTrainingId(null);
                  loadTrainingsData();
                }}
              />
            );
          }

          const myHistory = getEmployeeTrainingHistory(session, employeeTrainingSubmissions);
          const availablePortalTrainings = portalTrainings
            .filter(t => isTrainingAvailableForEmployee(t, session))
            .map(t => ({
              training: t,
              status: getPortalTrainingStatus(t, myHistory)
            }));

          const pendingItems = availablePortalTrainings
            .filter(item => item.status.isPending)
            .sort((a, b) => (a.training.portalDeadline || '9999-12-31').localeCompare(b.training.portalDeadline || '9999-12-31'));

          return (
            <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button
                  type="button"
                  onClick={() => setActiveModule('home')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  <ArrowLeft size={15} />
                  <span>Módulos</span>
                </button>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#4338ca' }}>
                  Treinamentos
                </span>
              </div>

              {/* Sub-abas Pendentes / Concluídos */}
              <div style={styles.daySelectorContainer}>
                <button
                  type="button"
                  onClick={() => setTrainingTab('pendentes')}
                  style={{
                    ...styles.dayTabBtn,
                    backgroundColor: trainingTab === 'pendentes' ? '#4f46e5' : '#ffffff',
                    color: trainingTab === 'pendentes' ? '#ffffff' : '#475569',
                    borderColor: trainingTab === 'pendentes' ? '#4f46e5' : '#cbd5e1'
                  }}
                >
                  <BookOpen size={15} />
                  <span>Pendentes ({pendingItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTrainingTab('concluidos')}
                  style={{
                    ...styles.dayTabBtn,
                    backgroundColor: trainingTab === 'concluidos' ? '#4f46e5' : '#ffffff',
                    color: trainingTab === 'concluidos' ? '#ffffff' : '#475569',
                    borderColor: trainingTab === 'concluidos' ? '#4f46e5' : '#cbd5e1'
                  }}
                >
                  <Award size={15} />
                  <span>Concluídos ({myHistory.length})</span>
                </button>
              </div>

              {trainingTab === 'pendentes' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {pendingItems.length === 0 ? (
                    <div style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '28px 18px',
                      textAlign: 'center',
                      color: '#64748b'
                    }}>
                      <CheckCircle2 size={36} color="#10b981" style={{ marginBottom: '8px' }} />
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>
                        Tudo em dia!
                      </div>
                      <div style={{ fontSize: '0.82rem', marginTop: '4px' }}>
                        Não há treinamentos pendentes para você no momento.
                      </div>
                    </div>
                  ) : (
                    pendingItems.map(({ training: t, status }) => {
                      const isOverdue = Boolean(t.portalDeadline && t.portalDeadline < getTodayDateStr());
                      return (
                        <div
                          key={t.id}
                          style={{
                            backgroundColor: '#ffffff',
                            border: '1.5px solid #e2e8f0',
                            borderRadius: '14px',
                            padding: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              padding: '3px 8px',
                              borderRadius: '999px',
                              backgroundColor: '#eef2ff',
                              color: '#4338ca',
                              textTransform: 'uppercase'
                            }}>
                              {t.sector || 'Geral'}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {status.statusLabel !== 'Pendente' && (
                                <span style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  borderRadius: '999px',
                                  backgroundColor: status.statusLabel === 'Reprovado' ? '#fee2e2' : '#fef3c7',
                                  color: status.statusLabel === 'Reprovado' ? '#b91c1c' : '#b45309'
                                }}>
                                  {status.statusLabel}
                                </span>
                              )}
                              {t.portalDeadline && (
                                <span style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  borderRadius: '999px',
                                  backgroundColor: isOverdue ? '#fee2e2' : '#fffbeb',
                                  color: isOverdue ? '#b91c1c' : '#b45309'
                                }}>
                                  Prazo: {formatDateBR(t.portalDeadline)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div>
                            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                              {t.title}
                            </div>
                            {t.description && (
                              <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                                {t.description}
                              </div>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', paddingTop: '4px', borderTop: '1px solid #f1f5f9' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={13} /> {t.workloadHours || 2}h
                              </span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <ShieldCheck size={13} /> Mín: {t.minPassingScore || 70}%
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTrainingId(t.id)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '9px 16px',
                                borderRadius: '10px',
                                border: 'none',
                                backgroundColor: '#4f46e5',
                                color: '#ffffff',
                                fontWeight: 700,
                                fontSize: '0.85rem',
                                cursor: 'pointer'
                              }}
                            >
                              <span>{status.isFailedRetry || status.isExpired ? 'Refazer' : 'Iniciar'}</span>
                              <ArrowRight size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {trainingTab === 'concluidos' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {myHistory.length === 0 ? (
                    <div style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '28px 18px',
                      textAlign: 'center',
                      color: '#64748b',
                      fontSize: '0.88rem'
                    }}>
                      Você ainda não concluiu nenhum treinamento pelo Portal.
                    </div>
                  ) : (
                    myHistory.map((sub, idx) => {
                      const isApproved = Boolean(sub.passed || sub.status === 'Aprovado');
                      const matchedTraining = portalTrainings.find(t => t.id === sub.trainingId) || {
                        id: sub.trainingId,
                        title: sub.trainingTitle,
                        workloadHours: 2
                      };

                      return (
                        <div
                          key={sub.id || idx}
                          style={{
                            backgroundColor: '#ffffff',
                            border: '1.5px solid #e2e8f0',
                            borderRadius: '14px',
                            padding: '14px 16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a' }}>
                              {sub.trainingTitle}
                            </span>
                            <span style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: '999px',
                              backgroundColor: isApproved ? '#dcfce7' : '#fee2e2',
                              color: isApproved ? '#166534' : '#b91c1c'
                            }}>
                              {isApproved ? 'Aprovado' : 'Reprovado'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.78rem', color: '#475569' }}>
                            <span>Pré: <strong>{sub.preScore ?? 0}%</strong></span>
                            <span>Pós: <strong style={{ color: isApproved ? '#15803d' : '#b91c1c' }}>{sub.postScore ?? 0}%</strong></span>
                            <span>Ganho: <strong style={{ color: '#0d9488' }}>{(sub.gainEfficacy || 0) >= 0 ? `+${sub.gainEfficacy || 0}` : sub.gainEfficacy}%</strong></span>
                            <span>Data: <strong>{formatDateBR(sub.completedAt)}</strong></span>
                            {sub.expiresAt && (
                              <span>Validade: <strong>{formatDateBR(sub.expiresAt)}</strong></span>
                            )}
                          </div>

                          {isApproved && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '4px', borderTop: '1px solid #f1f5f9' }}>
                              <button
                                type="button"
                                onClick={() => setViewingCertificate({ submission: sub, training: matchedTraining })}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '7px 14px',
                                  borderRadius: '8px',
                                  border: '1px solid #6366f1',
                                  backgroundColor: '#eef2ff',
                                  color: '#4338ca',
                                  fontWeight: 700,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer'
                                }}
                              >
                                <Award size={15} />
                                <span>Certificado</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </section>
          );
        })()}

        {/* MÓDULO REFEIÇÃO */}
        {portalMode === 'meals' && activeModule === 'refeicao' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                type="button"
                onClick={() => setActiveModule('home')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={15} />
                <span>Módulos</span>
              </button>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0284c7' }}>
                Módulo Refeição
              </span>
            </div>

        {/* CARD DE SALDO DO PACOTE DE VALE REFEIÇÃO */}
        <section style={{
          backgroundColor: remainingMeals > 0 ? '#f0fdf4' : '#fffbeb',
          border: `1.5px solid ${remainingMeals > 0 ? '#86efac' : '#fde68a'}`,
          borderRadius: '12px',
          padding: '10px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '9px',
              backgroundColor: remainingMeals > 0 ? '#dcfce7' : '#fef3c7',
              color: remainingMeals > 0 ? '#059669' : '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Ticket size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: remainingMeals > 0 ? '#166534' : '#92400e' }}>
                {remainingMeals > 0 ? 'Saldo do Pacote' : 'Sem Saldo'}
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                {remainingMeals > 0
                  ? `${remainingMeals} ${remainingMeals === 1 ? 'refeição disponível' : 'refeições disponíveis'}`
                  : 'Nenhuma refeição disponível'}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {remainingMeals > 0
                  ? activePackages.map(p => `Pacote ${p.quantity} (${p.remainingMeals}/${p.quantity})`).join(' • ')
                  : 'Procure o RH para adquirir um pacote.'}
              </div>
            </div>
          </div>
          <div style={{
            fontSize: '1.35rem',
            fontWeight: 800,
            color: remainingMeals > 0 ? '#059669' : '#d97706',
            flexShrink: 0
          }}>
            {remainingMeals}
          </div>
        </section>

        {/* NAVEGAÇÃO DE DIAS: HOJE vs AMANHÃ (RESERVA ANTECIPADA) */}
        <div style={styles.daySelectorContainer}>
          <button
            type="button"
            onClick={() => setTargetTab('hoje')}
            style={{
              ...styles.dayTabBtn,
              backgroundColor: targetTab === 'hoje' ? '#0284c7' : '#ffffff',
              color: targetTab === 'hoje' ? '#ffffff' : '#475569',
              borderColor: targetTab === 'hoje' ? '#0284c7' : '#cbd5e1'
            }}
          >
            <Calendar size={15} />
            <span>Hoje ({formatDateBR(todayStr).slice(0, 5)})</span>
            {todayOrder && (
              <span style={{
                ...styles.miniBadge,
                backgroundColor: targetTab === 'hoje' ? '#ffffff' : '#10b981',
                color: targetTab === 'hoje' ? '#0284c7' : '#ffffff'
              }}>
                ✓
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTargetTab('amanha')}
            style={{
              ...styles.dayTabBtn,
              backgroundColor: targetTab === 'amanha' ? '#0284c7' : '#ffffff',
              color: targetTab === 'amanha' ? '#ffffff' : '#475569',
              borderColor: targetTab === 'amanha' ? '#0284c7' : '#cbd5e1'
            }}
          >
            <Clock size={15} />
            <span>Amanhã ({formatDateBR(tomorrowStr).slice(0, 5)})</span>
            {tomorrowOrder && (
              <span style={{
                ...styles.miniBadge,
                backgroundColor: targetTab === 'amanha' ? '#ffffff' : '#10b981',
                color: targetTab === 'amanha' ? '#0284c7' : '#ffffff'
              }}>
                ✓
              </span>
            )}
          </button>
        </div>

        {/* CONTEÚDO: PEDIDO DE HOJE */}
        {targetTab === 'hoje' && (
          <section style={{
            ...styles.mealCard,
            borderColor: todayOrder ? '#10b981' : '#e2e8f0',
            backgroundColor: todayOrder ? '#f0fdf4' : '#ffffff'
          }}>
            <div style={styles.mealCardHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{ ...styles.mealIconBox, backgroundColor: '#fef3c7', color: '#d97706', flexShrink: 0 }}>
                  <Sun size={22} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3 style={styles.mealTitle}>Almoço de Hoje</h3>
                  <span style={styles.mealCutoff}>
                    <Clock size={12} style={{ marginRight: '4px', flexShrink: 0 }} />
                    <span>
                      {allowSameDay
                        ? `Limite até ${settings?.lunchCutoff || '09:30'}`
                        : `Encerrou ontem às ${settings?.advanceCutoff || '16:00'}`}
                    </span>
                  </span>
                </div>
              </div>

              {todayOrder ? (
                <span style={{
                  ...styles.badge,
                  backgroundColor: todayOrder.status === 'entregue' ? '#dcfce7' : '#e0f2fe',
                  color: todayOrder.status === 'entregue' ? '#166534' : '#0369a1'
                }}>
                  {todayOrder.status === 'entregue' ? 'Entregue' : 'Confirmado'}
                </span>
              ) : isTodayCutoff ? (
                <span style={{ ...styles.badge, backgroundColor: '#f1f5f9', color: '#64748b' }}>
                  Encerrado
                </span>
              ) : (
                <span style={{ ...styles.badge, backgroundColor: '#ecfdf5', color: '#047857' }}>
                  Disponível
                </span>
              )}
            </div>

            <div style={styles.mealCardBody}>
              {todayOrder ? (
                <div style={styles.confirmedBox}>
                  <CheckCircle2 size={22} color="#10b981" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 700, color: '#065f46', fontSize: '0.92rem' }}>Almoço Confirmado</div>
                    <div style={{ fontSize: '0.78rem', color: '#047857' }}>
                      {todayOrder.status === 'entregue'
                        ? 'Refeição entregue na cozinha.'
                        : 'Aguardando entrega na cozinha no horário de almoço.'}
                    </div>
                  </div>
                </div>
              ) : !allowSameDay ? (
                <p style={styles.mealDesc}>
                  Solicitações para hoje encerraram ontem às <strong>{settings?.advanceCutoff || '16:00'}</strong>. Use a aba <strong>Amanhã</strong> para reservar.
                </p>
              ) : (
                <p style={styles.mealDesc}>
                  Solicite sua marmita para o almoço de hoje.
                </p>
              )}
            </div>

            <div style={styles.mealCardFooter}>
              {todayOrder ? (
                <div style={styles.noCancelNotice}>
                  Não é possível cancelar depois de confirmada a reserva.
                </div>
              ) : !allowSameDay ? (
                <button
                  type="button"
                  onClick={() => setTargetTab('amanha')}
                  style={{
                    ...styles.orderBtn,
                    backgroundColor: '#0284c7',
                    cursor: 'pointer'
                  }}
                >
                  Reservar para Amanhã
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOrderMeal(todayStr)}
                  disabled={isTodayCutoff || blockedByNoPackage || actionLoading === `order_${todayStr}`}
                  style={{
                    ...styles.orderBtn,
                    backgroundColor: (isTodayCutoff || blockedByNoPackage) ? '#94a3b8' : '#0284c7',
                    cursor: (isTodayCutoff || blockedByNoPackage) ? 'not-allowed' : 'pointer'
                  }}
                >
                  {actionLoading === `order_${todayStr}` ? (
                    'Confirmando...'
                  ) : isTodayCutoff ? (
                    `Encerrado às ${settings?.lunchCutoff || '09:30'}`
                  ) : blockedByNoPackage ? (
                    'Sem saldo de pacote'
                  ) : (
                    'Confirmar Marmita de Hoje'
                  )}
                </button>
              )}
            </div>
          </section>
        )}

        {/* CONTEÚDO: RESERVA DE AMANHÃ */}
        {targetTab === 'amanha' && (
          <section style={{
            ...styles.mealCard,
            borderColor: tomorrowOrder ? '#10b981' : '#e2e8f0',
            backgroundColor: tomorrowOrder ? '#f0fdf4' : '#ffffff'
          }}>
            <div style={styles.mealCardHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{ ...styles.mealIconBox, backgroundColor: '#e0f2fe', color: '#0284c7', flexShrink: 0 }}>
                  <Calendar size={22} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3 style={styles.mealTitle}>Almoço de Amanhã</h3>
                  <span style={styles.mealCutoff}>
                    <Clock size={12} style={{ marginRight: '4px', flexShrink: 0 }} />
                    <span>Reserva até as {settings?.advanceCutoff || '16:00'} de hoje</span>
                  </span>
                </div>
              </div>

              {tomorrowOrder ? (
                <span style={{ ...styles.badge, backgroundColor: '#dcfce7', color: '#166534' }}>
                  Confirmado
                </span>
              ) : isAdvanceCutoff ? (
                <span style={{ ...styles.badge, backgroundColor: '#f1f5f9', color: '#64748b' }}>
                  Encerrado
                </span>
              ) : (
                <span style={{ ...styles.badge, backgroundColor: '#ecfdf5', color: '#047857' }}>
                  Disponível
                </span>
              )}
            </div>

            <div style={styles.mealCardBody}>
              {tomorrowOrder ? (
                <div style={styles.confirmedBox}>
                  <CheckCircle2 size={22} color="#10b981" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 700, color: '#065f46', fontSize: '0.92rem' }}>Reserva Confirmada</div>
                    <div style={{ fontSize: '0.78rem', color: '#047857' }}>
                      Sua marmita já está garantida para amanhã ({formatDateBR(tomorrowStr).slice(0, 5)}).
                    </div>
                  </div>
                </div>
              ) : (
                <p style={styles.mealDesc}>
                  Confirme sua marmita para amanhã ({formatDateBR(tomorrowStr).slice(0, 5)}) antes das {settings?.advanceCutoff || '16:00'} de hoje.
                </p>
              )}
            </div>

            <div style={styles.mealCardFooter}>
              {tomorrowOrder ? (
                <div style={styles.noCancelNotice}>
                  Não é possível cancelar depois de confirmada a reserva.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOrderMeal(tomorrowStr)}
                  disabled={isAdvanceCutoff || blockedByNoPackage || actionLoading === `order_${tomorrowStr}`}
                  style={{
                    ...styles.orderBtn,
                    backgroundColor: (isAdvanceCutoff || blockedByNoPackage) ? '#94a3b8' : '#059669',
                    cursor: (isAdvanceCutoff || blockedByNoPackage) ? 'not-allowed' : 'pointer'
                  }}
                >
                  {actionLoading === `order_${tomorrowStr}` ? (
                    'Confirmando...'
                  ) : isAdvanceCutoff ? (
                    `Encerrado às ${settings?.advanceCutoff || '16:00'}`
                  ) : blockedByNoPackage ? (
                    'Sem saldo de pacote'
                  ) : (
                    'Confirmar Marmita de Amanhã'
                  )}
                </button>
              )}
            </div>
          </section>
        )}

        {/* RESUMO MENSAL DO COLABORADOR */}
        <section style={styles.summarySection}>
          <div style={styles.summaryGrid}>
            <div style={styles.summaryCard}>
              <span style={styles.summaryLabel}>Saldo</span>
              <strong style={{ ...styles.summaryValue, color: '#059669' }}>{remainingMeals}</strong>
              <span style={styles.summarySub}>refeições no pacote</span>
            </div>
            <div style={styles.summaryCard}>
              <span style={styles.summaryLabel}>Consumo</span>
              <strong style={styles.summaryValue}>{currentMonthOrders.length}</strong>
              <span style={styles.summarySub}>almoços no mês</span>
            </div>
            <div style={styles.summaryCard}>
              <span style={styles.summaryLabel}>Desconto</span>
              <strong style={{ ...styles.summaryValue, color: '#dc2626' }}>
                {formatCurrency(totalMonthDiscount)}
              </strong>
              <span style={styles.summarySub}>a lançar em folha</span>
            </div>
          </div>
        </section>

        {/* HISTÓRICO DE PEDIDOS */}
        <section style={styles.historySection}>
          <h3 style={styles.sectionTitle}>
            <FileText size={18} />
            Histórico Recente
          </h3>

          {orders.length === 0 ? (
            <div style={styles.emptyHistory}>
              <Utensils size={32} color="#cbd5e1" style={{ marginBottom: '8px' }} />
              <p>Nenhum pedido de marmita encontrado.</p>
            </div>
          ) : (
            <div style={styles.historyList}>
              {orders.slice(0, 15).map(o => (
                <div key={o.id} style={styles.historyItem}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={styles.historyIconBox}>
                      <Sun size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                        Almoço • {formatDateBR(o.date)}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Solicitado às {new Date(o.requestedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: o.paymentSource === 'pacote' ? '#059669' : '#334155' }}>
                      {o.paymentSource === 'pacote' ? 'Pacote' : formatCurrency(o.discountValue)}
                    </span>
                    <span style={{
                      ...styles.badge,
                      backgroundColor: o.status === 'cancelado' ? '#fee2e2' : o.status === 'entregue' ? '#dcfce7' : '#e0f2fe',
                      color: o.status === 'cancelado' ? '#991b1b' : o.status === 'entregue' ? '#166534' : '#0369a1'
                    }}>
                      {o.status === 'cancelado' ? 'Cancelado' : o.status === 'entregue' ? 'Entregue' : 'Solicitado'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
          </>
        )}
      </main>

      {/* MODAL DE CONFERÊNCIA E ASSINATURA DIGITAL NA TELA DO CELULAR */}
      {signingPackage && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '460px' }}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Conferência e Aceite</h3>
              <button onClick={() => setSigningPackage(null)} style={styles.modalCloseBtn}>×</button>
            </div>
            <div style={styles.modalBody}>
              <div style={{
                backgroundColor: '#f0f9ff',
                border: '1px solid #bae6fd',
                borderRadius: '10px',
                padding: '12px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                fontSize: '0.82rem'
              }}>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Titular</span>
                  <strong style={{ color: '#0f172a' }}>{signingPackage.employeeName}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>CPF</span>
                  <strong style={{ color: '#0f172a' }}>{signingPackage.employeeCpf || session.cpf}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Pacote Liberado</span>
                  <strong style={{ color: '#0284c7', fontSize: '0.95rem' }}>{signingPackage.quantity} Refeições</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Competência</span>
                  <strong style={{ color: '#0f172a' }}>{signingPackage.referenceMonth}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Valor Unitário</span>
                  <strong style={{ color: '#0f172a' }}>{formatCurrency(signingPackage.unitPrice)}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Total a Pagar/Descontar</span>
                  <strong style={{ color: '#dc2626', fontSize: '0.95rem' }}>{formatCurrency(signingPackage.totalValue)}</strong>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', lineHeight: 1.4 }}>
                Confiro os dados acima referentes ao pacote de refeições liberado pelo RH e assino abaixo como aceite digital.
              </p>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>
                    Assine com o dedo na área abaixo:
                  </label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      color: '#475569',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <Eraser size={13} />
                    Limpar
                  </button>
                </div>

                <div style={{
                  border: '2px dashed #94a3b8',
                  borderRadius: '12px',
                  backgroundColor: '#ffffff',
                  overflow: 'hidden',
                  touchAction: 'none'
                }}>
                  <canvas
                    ref={canvasRef}
                    width={380}
                    height={130}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    style={{
                      width: '100%',
                      height: '120px',
                      display: 'block',
                      cursor: 'crosshair',
                      touchAction: 'none'
                    }}
                  />
                </div>
              </div>
            </div>
            <div style={{ ...styles.modalFooter, justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleRejectPackage}
                disabled={signSubmitting}
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid #fca5a5',
                  backgroundColor: '#ffffff',
                  color: '#dc2626',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Recusar
              </button>
              <button
                type="button"
                onClick={handleConfirmAcceptance}
                disabled={signSubmitting || !hasSigned}
                style={{
                  ...styles.btnPrimary,
                  backgroundColor: (!hasSigned || signSubmitting) ? '#94a3b8' : '#059669',
                  cursor: (!hasSigned || signSubmitting) ? 'not-allowed' : 'pointer',
                  flex: 1
                }}
              >
                {signSubmitting ? 'Salvando...' : 'Confirmar Aceite'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE INSTRUÇÃO PARA IPHONE */}
      {showIosInstallModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Instalar no iPhone</h3>
              <button onClick={() => setShowIosInstallModal(false)} style={styles.modalCloseBtn}>×</button>
            </div>
            <div style={styles.modalBody}>
              <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#475569' }}>
                Para ter o aplicativo direto na tela de início do seu iPhone:
              </p>
              <div style={styles.stepItem}>
                <div style={styles.stepNum}>1</div>
                <div style={{ flex: 1, fontSize: '0.85rem' }}>
                  No navegador <strong>Safari</strong>, toque no ícone <strong>Compartilhar</strong> (quadrado com seta para cima <Share size={15} style={{ verticalAlign: 'middle' }} />) na barra inferior.
                </div>
              </div>
              <div style={styles.stepItem}>
                <div style={styles.stepNum}>2</div>
                <div style={{ flex: 1, fontSize: '0.85rem' }}>
                  Role as opções para baixo e selecione <strong>"Adicionar à Tela de Início"</strong> (<PlusSquare size={15} style={{ verticalAlign: 'middle' }} />).
                </div>
              </div>
              <div style={styles.stepItem}>
                <div style={styles.stepNum}>3</div>
                <div style={{ flex: 1, fontSize: '0.85rem' }}>
                  Toque em <strong>"Adicionar"</strong> no canto superior direito.
                </div>
              </div>
            </div>
            <div style={styles.modalFooter}>
              <button onClick={() => setShowIosInstallModal(false)} style={styles.btnPrimary}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CERTIFICADO DE TREINAMENTO */}
      {viewingCertificate && (
        <CertificateView
          submission={viewingCertificate.submission}
          training={viewingCertificate.training}
          onClose={() => setViewingCertificate(null)}
        />
      )}
    </div>
  );
}

const styles = {
  loginContainer: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
    padding: '1rem',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    boxSizing: 'border-box'
  },
  topInstallBar: {
    width: '100%',
    maxWidth: '420px',
    backgroundColor: '#f0f9ff',
    border: '1px solid #bae6fd',
    borderRadius: '12px',
    padding: '10px 14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '1rem',
    boxSizing: 'border-box'
  },
  installMiniBtn: {
    padding: '6px 12px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.75rem',
    cursor: 'pointer'
  },
  loginCard: {
    backgroundColor: '#ffffff',
    borderRadius: '18px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
    padding: '2rem 1.5rem',
    maxWidth: '420px',
    width: '100%',
    boxSizing: 'border-box'
  },
  brandHeader: {
    textAlign: 'center',
    marginBottom: '1.75rem'
  },
  brandIcon: {
    width: '56px',
    height: '56px',
    borderRadius: '14px',
    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 10px',
    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)'
  },
  brandTitle: {
    fontSize: '1.45rem',
    fontWeight: 800,
    color: '#0f172a',
    margin: 0,
    letterSpacing: '-0.02em'
  },
  brandSubtitle: {
    fontSize: '0.85rem',
    color: '#64748b',
    marginTop: '4px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.15rem'
  },
  alertError: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '0.85rem',
    border: '1px solid #fca5a5'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px'
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#334155'
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    color: '#94a3b8'
  },
  input: {
    width: '100%',
    minHeight: '44px',
    padding: '10px 12px 10px 38px',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    fontSize: '1rem',
    outline: 'none',
    boxSizing: 'border-box'
  },
  showPassBtn: {
    position: 'absolute',
    right: '8px',
    background: 'none',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    padding: '6px'
  },
  helpText: {
    fontSize: '0.75rem',
    color: '#64748b',
    marginTop: '2px',
    lineHeight: '1.3'
  },
  submitBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '48px',
    padding: '12px',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    color: '#fff',
    fontWeight: 700,
    fontSize: '1rem',
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(2, 132, 199, 0.3)',
    marginTop: '0.25rem'
  },
  exitBtn: {
    width: '100%',
    padding: '10px',
    background: 'none',
    border: 'none',
    color: '#64748b',
    fontSize: '0.85rem',
    cursor: 'pointer',
    marginTop: '1rem',
    textDecoration: 'underline'
  },

  // Dashboard styles
  dashboardContainer: {
    minHeight: '100dvh',
    width: '100%',
    maxWidth: '100vw',
    overflowX: 'hidden',
    boxSizing: 'border-box',
    backgroundColor: '#f8fafc',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    paddingBottom: 'env(safe-area-inset-bottom, 2rem)'
  },
  header: {
    backgroundColor: '#ffffff',
    borderBottom: '1px solid #e2e8f0',
    padding: '0.6rem 0.75rem',
    position: 'sticky',
    top: 0,
    zIndex: 20
  },
  headerContent: {
    maxWidth: '700px',
    margin: '0 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px'
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    minWidth: 0
  },
  smallBrandIcon: {
    width: '34px',
    height: '34px',
    borderRadius: '9px',
    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  headerTitle: {
    margin: 0,
    fontSize: '0.95rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  headerUser: {
    fontSize: '0.72rem',
    color: '#64748b',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0
  },
  refreshBtn: {
    padding: '7px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#fff',
    color: '#475569',
    cursor: 'pointer'
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '7px 10px',
    borderRadius: '8px',
    border: '1px solid #fee2e2',
    backgroundColor: '#fff',
    color: '#dc2626',
    fontWeight: 600,
    fontSize: '0.8rem',
    cursor: 'pointer'
  },
  mainContent: {
    width: '100%',
    maxWidth: '700px',
    boxSizing: 'border-box',
    margin: '0 auto',
    padding: '0.75rem 0.75rem 2.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  alertBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid'
  },
  daySelectorContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
    width: '100%'
  },
  dayTabBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    minHeight: '42px',
    padding: '8px 6px',
    borderRadius: '10px',
    border: '1.5px solid',
    fontSize: '0.82rem',
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s'
  },
  miniBadge: {
    padding: '2px 6px',
    borderRadius: '999px',
    fontSize: '0.7rem',
    fontWeight: 800
  },
  mealCard: {
    borderRadius: '14px',
    border: '1.5px solid #e2e8f0',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.8rem',
    boxSizing: 'border-box',
    width: '100%',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)'
  },
  mealCardHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '8px'
  },
  mealIconBox: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  mealTitle: {
    margin: 0,
    fontSize: '1.08rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  mealCutoff: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '0.74rem',
    color: '#64748b',
    marginTop: '2px'
  },
  badge: {
    padding: '3px 9px',
    borderRadius: '999px',
    fontSize: '0.7rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    flexShrink: 0
  },
  mealCardBody: {
    flex: 1
  },
  confirmedBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    backgroundColor: '#ecfdf5',
    borderRadius: '10px',
    border: '1px solid #a7f3d0'
  },
  mealDesc: {
    margin: 0,
    fontSize: '0.86rem',
    color: '#475569',
    lineHeight: '1.35'
  },
  mealCardFooter: {
    marginTop: '0.15rem',
    width: '100%'
  },
  orderBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    minHeight: '48px',
    padding: '12px',
    borderRadius: '10px',
    border: 'none',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.98rem',
    boxSizing: 'border-box',
    boxShadow: '0 4px 10px rgba(0,0,0,0.12)'
  },
  noCancelNotice: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '10px 12px',
    borderRadius: '9px',
    backgroundColor: '#fefce8',
    border: '1px solid #fde68a',
    color: '#854d0e',
    fontSize: '0.8rem',
    fontWeight: 600,
    textAlign: 'center',
    lineHeight: 1.35
  },
  summarySection: {
    marginTop: '0.25rem'
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '8px'
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    padding: '0.75rem 0.65rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0
  },
  summaryLabel: {
    fontSize: '0.68rem',
    fontWeight: 700,
    color: '#64748b',
    textTransform: 'uppercase'
  },
  summaryValue: {
    fontSize: '1.25rem',
    fontWeight: 800,
    color: '#0f172a',
    lineHeight: 1.15
  },
  summarySub: {
    fontSize: '0.75rem',
    color: '#94a3b8'
  },
  historySection: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    border: '1px solid #e2e8f0',
    padding: '1.25rem'
  },
  sectionTitle: {
    margin: '0 0 1rem 0',
    fontSize: '1rem',
    fontWeight: 700,
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  emptyHistory: {
    textAlign: 'center',
    padding: '2.5rem 1rem',
    color: '#94a3b8',
    fontSize: '0.9rem'
  },
  historyList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  historyItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '10px',
    backgroundColor: '#f8fafc',
    border: '1px solid #f1f5f9'
  },
  historyIconBox: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#fef3c7',
    color: '#d97706',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  // Modal
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: '0.75rem',
    overflowY: 'auto'
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '420px',
    maxHeight: '92dvh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)'
  },
  modalHeader: {
    padding: '12px 16px',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    flexShrink: 0
  },
  modalTitle: {
    margin: 0,
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#0f172a'
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.4rem',
    color: '#64748b',
    cursor: 'pointer'
  },
  modalBody: {
    padding: '14px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    overflowY: 'auto',
    flex: 1,
    WebkitOverflowScrolling: 'touch'
  },
  stepItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    backgroundColor: '#f8fafc',
    padding: '10px',
    borderRadius: '10px',
    border: '1px solid #e2e8f0'
  },
  stepNum: {
    width: '24px',
    height: '24px',
    borderRadius: '999px',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: 800,
    flexShrink: 0
  },
  modalFooter: {
    padding: '12px 18px',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'flex-end',
    backgroundColor: '#f8fafc'
  },
  btnPrimary: {
    padding: '8px 18px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.9rem',
    cursor: 'pointer'
  }
};
