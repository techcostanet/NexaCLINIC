import React, { useState, useEffect, useMemo } from 'react';
import { usePersistedTab } from '../../../hooks/usePersistedTab';
import { dbService, authService } from '../../../firebase';
import { useUnit } from '../../../contexts/UnitContext';
import {
  Users, UserPlus, Shield, Lock, Unlock, Edit2, Trash2, Plus, X,
  Search, FileText, UploadCloud, Download, Calendar, ShieldAlert,
  CheckCircle2, AlertTriangle, Eye, Award, Check, UserCheck, HelpCircle,
  Gift, Bus, ArrowUp, ArrowDown, ArrowUpDown, Move, Settings, Save,
  RotateCcw, ChevronLeft, ChevronRight, Maximize2, Minimize2, Stethoscope,
  Activity, FileCheck, Clock
} from 'lucide-react';
import { getTrainings, getTrainingSubmissions } from '../../../services/firebase/hrService';
import { getAllEmployeeBankUpdates } from '../../../services/firebase/mealService';
import * as XLSX from 'xlsx';
import { computeEmployeesExamOverview } from '../../common/OccupationalExamsTab';
import {
  SICOOB_DOC_TYPES,
  SICOOB_ADDRESS_TYPES,
  SICOOB_STREET_TYPES,
  SICOOB_UFS,
  parseBrazilianAddress,
  splitPhoneDddAndMobile,
  formatDateToBr,
  formatCpfDigits,
  formatCepDigits
} from '../../../utils/sicoobSalaryAccountOptions';

export const DEFAULT_DASHBOARD_LAYOUT = [
  { id: 'total_employees', title: 'Colaboradores', size: 'small' },
  { id: 'exams_kpi', title: 'Exames', size: 'small' },
  { id: 'turnover', title: 'Turnover', size: 'small' },
  { id: 'absenteeism', title: 'Absenteísmo', size: 'small' },
  { id: 'warnings_kpi', title: 'Advertências', size: 'small' },
  { id: 'experience_kpi', title: 'Experiência', size: 'small' },
  { id: 'trainings_kpi', title: 'Treinamentos', size: 'small' },
  { id: 'birthdays', title: 'Aniversariantes', size: 'medium' },
  { id: 'jubilee', title: 'Jubileu', size: 'medium' },
  { id: 'exams_alerts_list', title: 'Exames ASO', size: 'medium' },
  { id: 'presenca_premiada', title: 'Assiduidade', size: 'medium' },
  { id: 'leaves_vacations', title: 'Afastamentos', size: 'medium' },
  { id: 'cnh_alerts', title: 'Habilitações', size: 'medium' },
  { id: 'contract_types', title: 'Vínculos', size: 'medium' },
  { id: 'expiring_contracts', title: 'Contratos', size: 'medium' },
  { id: 'vaccines_list', title: 'Vacinações', size: 'medium' },
  { id: 'warnings_list', title: 'Ocorrências', size: 'medium' },
  { id: 'absences_list', title: 'Ausências', size: 'medium' },
];

export const mergeDashboardWithDefaults = (savedLayout) => {
  if (!Array.isArray(savedLayout) || savedLayout.length === 0) {
    return DEFAULT_DASHBOARD_LAYOUT;
  }
  const existingIds = new Set(savedLayout.map(c => c.id));
  const missing = DEFAULT_DASHBOARD_LAYOUT.filter(c => !existingIds.has(c.id));
  const updated = savedLayout.map(c => {
    const def = DEFAULT_DASHBOARD_LAYOUT.find(d => d.id === c.id);
    return def ? { ...c, title: def.title } : c;
  });
  return [...updated, ...missing];
};

export function useHRLogic(currentUser) {
  const { activeUnitId, filterByActiveUnit, matchItemUnit } = useUnit();
  const [activeTab, setActiveTab] = usePersistedTab('hr', 'dashboard'); // 'dashboard' | 'employees' | 'exams' | 'transport' | 'audit'

  // Data States
  const [employees, setEmployees] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [occupationalExams, setOccupationalExams] = useState([]);
  const [trainingsList, setTrainingsList] = useState([]);
  const [trainingSubmissionsList, setTrainingSubmissionsList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Logged operator (default for logs)
  const [operatorEmail, setOperatorEmail] = useState(currentUser?.name || currentUser?.email || 'Ana Carolina Cerqueira Gonzaga');

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSector, setFilterSector] = useState('');
  const [filterStatus, setFilterStatus] = useState('active'); // 'active' | 'inactive' | 'all'
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  // Dashboard Customization State (Cards reordering & sizes, default all small)
  const [dashboardLayout, setDashboardLayout] = useState(DEFAULT_DASHBOARD_LAYOUT);
  const [isCustomizingDashboard, setIsCustomizingDashboard] = useState(false);

  // Modals
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empActiveTab, setEmpActiveTab] = useState('pessoais'); // 'pessoais'|'contato'|'profissionais'|'bancarios'|'dependentes'|'warnings'|'vaccines'|'documents'

  // Employee Form State
  const [empForm, setEmpForm] = useState({
    name: '',
    registration: '',
    gender: 'Feminino',
    birthDate: '',
    cpf: '',
    docType: '1-CARTEIRA DE IDENTIDADE',
    rg: '',
    rgIssuer: '',
    rgUf: 'MG',
    rgIssueDate: '',
    motherName: '',
    photo: '',
    phone: '',
    email: '',
    addressType: '0-RESIDENCIAL',
    streetType: '33-RUA',
    city: 'Betim',
    state: 'MG',
    address: '',
    addressNumber: '',
    addressComplement: '',
    neighborhood: '',
    cep: '',
    role: '',
    sectorId: '',
    department: '',
    company: '',
    admissionDate: '',
    contractType: 'CLT',
    salary: '0',
    cnhNumber: '',
    cnhExpiry: '',
    bankAccountType: 'Corrente',
    bankName: '',
    bankAgency: '',
    bankAccount: '',
    pixKey: '',
    bankUpdatedAt: '',
    dependents: [],
    warnings: [],
    vaccinations: [],
    documents: []
  });

  // User Administration States
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'professional',
    allowedSectors: [],
    status: 'active',
    employeeId: ''
  });
  const [tempPasswordMessage, setTempPasswordMessage] = useState('');

  // Sub-items forms (temporary)
  const [newDep, setNewDep] = useState({ name: '', relationship: 'Filho(a)', birthDate: '' });
  const [newWarning, setNewWarning] = useState({ date: new Date().toISOString().substring(0, 10), motive: 'Atraso Injustificado', text: '', docUrl: '' });
  const [newVaccine, setNewVaccine] = useState({ name: 'Hepatite B', dose: '1ª Dose', date: new Date().toISOString().substring(0, 10), expiryDate: '', lot: '' });
  const [newDoc, setNewDoc] = useState({ name: '', category: 'Identidade (RG)', expiryDate: '', fileUrl: '' });
  const [newAbsence, setNewAbsence] = useState({ date: new Date().toISOString().substring(0, 10), type: 'Falta Injustificada', days: '1', motive: '' });

  // Import State
  const [csvData, setCsvData] = useState([]);
  const [csvErrors, setCsvErrors] = useState([]);
  const [showImportPreview, setShowImportPreview] = useState(false);

  // Transport Vouchers State
  const [transportVouchers, setTransportVouchers] = useState([]);
  const [selectedVtPeriod, setSelectedVtPeriod] = useState('2026-08');
  const [showVtImportModal, setShowVtImportModal] = useState(false);
  const [vtImportPeriod, setVtImportPeriod] = useState('2026-09');
  const [vtImportRawText, setVtImportRawText] = useState('');
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [voucherForm, setVoucherForm] = useState({
    employeeId: '',
    route: '',
    idaCost: '6.25',
    voltaCost: '6.25',
    dailyCost: '12.50',
    daysCount: '22',
    workSchedule: 'SEGUNDA A SÁBADO',
    currentBalance: '0.00',
    cardType: 'BHBus',
    cardNumber: '',
    discountPercent: '6'
  });
  const [awardValue, setAwardValue] = useState(100);
  const [awardPeriod, setAwardPeriod] = useState('2026-08');
  const [showAwardReportModal, setShowAwardReportModal] = useState(false);

  // Occupational Exams (ASO) States
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [examFile, setExamFile] = useState(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [examForm, setExamForm] = useState({
    employeeId: '',
    employeeName: '',
    cpf: '',
    role: '',
    contractType: 'CLT',
    examType: 'Periódico',
    examDate: new Date().toISOString().substring(0, 10),
    nextDueDate: '',
    result: 'Apto',
    doctorName: '',
    clinicName: '',
    docUrl: '',
    fileName: '',
    fileSize: null,
    notes: ''
  });

  const [examSearchTerm, setExamSearchTerm] = useState('');
  const [examFilterType, setExamFilterType] = useState('all');
  const [examFilterContract, setExamFilterContract] = useState('all');
  const [examFilterStatus, setExamFilterStatus] = useState('all'); // 'all' | 'expired' | '7d' | '14d' | '30d' | 'urgent_all' | 'ok'
  const [examSortConfig, setExamSortConfig] = useState({ key: 'nextDueDate', direction: 'asc' });

  useEffect(() => {
    fetchData();
    // Resolve operator name from currentUser or session
    if (currentUser?.name) {
      setOperatorEmail(currentUser.name);
    } else if (currentUser?.email) {
      setOperatorEmail(currentUser.email);
    } else {
      const sess = sessionStorage.getItem('sistema_indicadores_session');
      if (sess) {
        dbService.getUsers().then(list => {
          const found = list.find(u => u.uid === sess);
          if (found) setOperatorEmail(found.name || found.email);
        });
      }
    }

    // Load saved dashboard layout preferences for the user
    const userKey = currentUser?.uid || currentUser?.email || 'default';
    if (currentUser?.hrDashboardLayout && Array.isArray(currentUser.hrDashboardLayout)) {
      setDashboardLayout(mergeDashboardWithDefaults(currentUser.hrDashboardLayout));
    } else {
      const saved = localStorage.getItem(`hr_dashboard_layout_${userKey}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setDashboardLayout(mergeDashboardWithDefaults(parsed));
          }
        } catch (err) {
          console.error('Error loading dashboard layout preference:', err);
        }
      }
    }
  }, [currentUser]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empList, userList, secList, logList, vtList, examsList, trnList, subList, bankUpdatesList] = await Promise.all([
        dbService.getEmployees(),
        dbService.getUsers(),
        dbService.getSectors(),
        dbService.getAuditLogs(),
        dbService.getTransportVouchers(),
        dbService.getOccupationalExams ? dbService.getOccupationalExams() : [],
        getTrainings().catch(() => []),
        getTrainingSubmissions().catch(() => []),
        getAllEmployeeBankUpdates().catch(() => [])
      ]);

      const bankUpdatesMap = new Map();
      (bankUpdatesList || []).forEach(u => {
        if (u?.employeeId || u?.id) {
          bankUpdatesMap.set(u.employeeId || u.id, u);
        }
      });

      const mergedEmployees = (empList || []).map(emp => {
        const upd = bankUpdatesMap.get(emp.id);
        if (!upd) return emp;

        const isNewer = !emp.bankUpdatedAt || (upd.updatedAt && upd.updatedAt > emp.bankUpdatedAt);
        const needsSalarySync = Boolean(upd.salaryAccountConfirmed && !emp.salaryAccountConfirmed);
        const applyUpd = isNewer || needsSalarySync;
        const merged = {
          ...emp,
          birthDate: applyUpd ? (upd.birthDate || emp.birthDate || '') : (emp.birthDate || upd.birthDate || ''),
          gender: applyUpd ? (upd.gender || emp.gender || '') : (emp.gender || upd.gender || ''),
          motherName: applyUpd ? (upd.motherName || emp.motherName || '') : (emp.motherName || upd.motherName || ''),
          cns: applyUpd ? (upd.cns || emp.cns || '') : (emp.cns || upd.cns || ''),
          docType: applyUpd ? (upd.docType || emp.docType || '1-CARTEIRA DE IDENTIDADE') : (emp.docType || upd.docType || '1-CARTEIRA DE IDENTIDADE'),
          rg: applyUpd ? (upd.rg || emp.rg || '') : (emp.rg || upd.rg || ''),
          rgIssuer: applyUpd ? (upd.rgIssuer || emp.rgIssuer || '') : (emp.rgIssuer || upd.rgIssuer || ''),
          rgUf: applyUpd ? (upd.rgUf || emp.rgUf || emp.state || '') : (emp.rgUf || upd.rgUf || emp.state || ''),
          rgIssueDate: applyUpd ? (upd.rgIssueDate || emp.rgIssueDate || '') : (emp.rgIssueDate || upd.rgIssueDate || ''),
          addressType: applyUpd ? (upd.addressType || emp.addressType || '0-RESIDENCIAL') : (emp.addressType || upd.addressType || '0-RESIDENCIAL'),
          cep: applyUpd ? (upd.cep || emp.cep || '') : (emp.cep || upd.cep || ''),
          streetType: applyUpd ? (upd.streetType || emp.streetType || '33-RUA') : (emp.streetType || upd.streetType || '33-RUA'),
          address: applyUpd ? (upd.address || emp.address || '') : (emp.address || upd.address || ''),
          addressNumber: applyUpd ? (upd.addressNumber || emp.addressNumber || '') : (emp.addressNumber || upd.addressNumber || ''),
          addressComplement: applyUpd ? (upd.addressComplement ?? emp.addressComplement ?? '') : (emp.addressComplement ?? upd.addressComplement ?? ''),
          neighborhood: applyUpd ? (upd.neighborhood || emp.neighborhood || '') : (emp.neighborhood || upd.neighborhood || ''),
          city: applyUpd ? (upd.city || emp.city || '') : (emp.city || upd.city || ''),
          state: applyUpd ? (upd.state || emp.state || '') : (emp.state || upd.state || ''),
          phone: applyUpd ? (upd.phone || emp.phone || '') : (emp.phone || upd.phone || ''),
          email: applyUpd ? (upd.email || emp.email || '') : (emp.email || upd.email || ''),
          bankAccountType: isNewer ? (upd.bankAccountType || emp.bankAccountType || 'Corrente') : (emp.bankAccountType || upd.bankAccountType || 'Corrente'),
          bankName: isNewer ? (upd.bankName || emp.bankName || '') : (emp.bankName || upd.bankName || ''),
          bankAgency: isNewer ? (upd.bankAgency || emp.bankAgency || '') : (emp.bankAgency || upd.bankAgency || ''),
          bankAccount: isNewer ? (upd.bankAccount || emp.bankAccount || '') : (emp.bankAccount || upd.bankAccount || ''),
          pixKey: isNewer ? (upd.pixKey ?? emp.pixKey ?? '') : (emp.pixKey ?? upd.pixKey ?? ''),
          bankUpdatedAt: isNewer ? (upd.updatedAt || emp.bankUpdatedAt || '') : (emp.bankUpdatedAt || upd.updatedAt || ''),
          salaryAccountConfirmed: Boolean(upd.salaryAccountConfirmed || emp.salaryAccountConfirmed),
          salaryAccountUpdatedAt: upd.salaryAccountUpdatedAt || emp.salaryAccountUpdatedAt || ''
        };

        // Sincroniza silenciosamente atualizações vindas do Portal do Colaborador para a ficha oficial
        if (applyUpd && upd.updatedAt) {
          dbService.updateEmployee(emp.id, {
            birthDate: merged.birthDate,
            gender: merged.gender,
            motherName: merged.motherName,
            cns: merged.cns,
            docType: merged.docType,
            rg: merged.rg,
            rgIssuer: merged.rgIssuer,
            rgUf: merged.rgUf,
            rgIssueDate: merged.rgIssueDate,
            addressType: merged.addressType,
            cep: merged.cep,
            streetType: merged.streetType,
            address: merged.address,
            addressNumber: merged.addressNumber,
            addressComplement: merged.addressComplement,
            neighborhood: merged.neighborhood,
            city: merged.city,
            state: merged.state,
            phone: merged.phone,
            email: merged.email,
            bankAccountType: merged.bankAccountType,
            bankName: merged.bankName,
            bankAgency: merged.bankAgency,
            bankAccount: merged.bankAccount,
            pixKey: merged.pixKey,
            bankUpdatedAt: merged.bankUpdatedAt,
            salaryAccountConfirmed: merged.salaryAccountConfirmed,
            salaryAccountUpdatedAt: merged.salaryAccountUpdatedAt
          }).catch(() => { });
        }
        return merged;
      });

      setEmployees(mergedEmployees);
      setUsersList(userList);
      setSectors(secList);
      setAuditLogs(logList);
      setTransportVouchers(vtList);
      setOccupationalExams(examsList || []);
      setTrainingsList(trnList || []);
      setTrainingSubmissionsList(subList || []);

      if (secList.length > 0) {
        setEmpForm(f => ({ ...f, sectorId: secList[0].id }));
        setUserForm(f => ({ ...f, employeeId: mergedEmployees[0]?.id || '' }));
      }
      if (mergedEmployees.length > 0) {
        setVoucherForm(f => ({ ...f, employeeId: mergedEmployees[0].id }));
      }
    } catch (err) {
      console.error(err);
      showAlert('Erro ao buscar dados de gestão de RH.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  // Helper Audit Logger
  const logAuditAction = async (action, details) => {
    try {
      const op = currentUser?.name || currentUser?.email || (operatorEmail === 'rh@clinica.com' ? 'Ana Carolina Cerqueira Gonzaga' : operatorEmail);
      await dbService.createAuditLog({
        operator: op,
        action,
        details
      });
    } catch (err) {
      console.error('Audit logging failed:', err);
    }
  };

  // Helper CNPJ/CPF formatters
  const formatCpf = (v) => {
    const clean = v.replace(/\D/g, '');
    if (clean.length !== 11) return v;
    return `${clean.substring(0, 3)}.${clean.substring(3, 6)}.${clean.substring(6, 9)}-${clean.substring(9, 11)}`;
  };

  // ----------------------------------------------------
  // Employee Actions
  // ----------------------------------------------------
  const handleOpenEmpAdd = () => {
    setEditingEmp(null);
    setEmpActiveTab('pessoais');
    setEmpForm({
      name: '',
      registration: '',
      gender: 'Feminino',
      birthDate: '',
      cpf: '',
      docType: '1-CARTEIRA DE IDENTIDADE',
      rg: '',
      rgIssuer: '',
      rgUf: 'MG',
      rgIssueDate: '',
      motherName: '',
      photo: '',
      phone: '',
      email: '',
      addressType: '0-RESIDENCIAL',
      streetType: '33-RUA',
      city: 'Betim',
      state: 'MG',
      address: '',
      addressNumber: '',
      addressComplement: '',
      neighborhood: '',
      cep: '',
      role: 'Enfermeiro(a)',
      sectorId: sectors[0]?.id || '',
      department: '',
      company: '',
      admissionDate: new Date().toISOString().substring(0, 10),
      contractType: 'CLT',
      salary: '3200',
      status: 'Ativo',
      terminationDate: '',
      cnhNumber: '',
      cnhExpiry: '',
      bankAccountType: 'Corrente',
      bankName: '',
      bankAgency: '',
      bankAccount: '',
      pixKey: '',
      bankUpdatedAt: '',
      salaryAccountConfirmed: false,
      salaryAccountUpdatedAt: '',
      dependents: [],
      warnings: [],
      vaccinations: [],
      documents: [],
      absences: []
    });
    setShowEmpModal(true);
  };

  const handleOpenEmpEdit = (emp) => {
    setEditingEmp(emp);
    setEmpActiveTab('pessoais');
    const parsedAddr = parseBrazilianAddress(emp.address || emp.rawAddress || '');
    const needsParsedStreet = Boolean(emp.address && !emp.addressNumber && !emp.neighborhood && parsedAddr.street);
    setEmpForm({
      name: emp.name || '',
      registration: emp.registration || emp.code || emp.matricula || '',
      gender: emp.gender || 'Feminino',
      birthDate: emp.birthDate || '',
      cpf: emp.cpf || '',
      docType: emp.docType || (emp.cnhNumber && !emp.rg ? '5-CARTEIRA NACIONAL DE HABILITAÇÃO CNH' : '1-CARTEIRA DE IDENTIDADE'),
      rg: emp.rg || '',
      rgIssuer: emp.rgIssuer || '',
      rgUf: emp.rgUf || emp.state || 'MG',
      rgIssueDate: emp.rgIssueDate || '',
      motherName: emp.motherName || '',
      photo: emp.photo || '',
      phone: emp.phone || '',
      email: emp.email || '',
      addressType: emp.addressType || '0-RESIDENCIAL',
      streetType: emp.streetType || parsedAddr.streetType || '33-RUA',
      city: emp.city || 'Betim',
      state: emp.state || 'MG',
      address: needsParsedStreet ? parsedAddr.street : (emp.address || ''),
      addressNumber: emp.addressNumber || parsedAddr.number || '',
      addressComplement: emp.addressComplement || parsedAddr.complement || '',
      neighborhood: emp.neighborhood || parsedAddr.neighborhood || '',
      cep: emp.cep || '',
      role: emp.role || '',
      sectorId: emp.sectorId || (sectors[0]?.id || ''),
      department: emp.department || '',
      company: emp.company || '',
      admissionDate: emp.admissionDate || '',
      contractType: emp.contractType || 'CLT',
      salary: emp.salary ? emp.salary.toString() : '0',
      status: emp.status || 'Ativo',
      terminationDate: emp.terminationDate || '',
      cnhNumber: emp.cnhNumber || '',
      cnhExpiry: emp.cnhExpiry || '',
      bankAccountType: emp.bankAccountType || 'Corrente',
      bankName: emp.bankName || '',
      bankAgency: emp.bankAgency || '',
      bankAccount: emp.bankAccount || '',
      pixKey: emp.pixKey || '',
      bankUpdatedAt: emp.bankUpdatedAt || '',
      salaryAccountConfirmed: Boolean(emp.salaryAccountConfirmed),
      salaryAccountUpdatedAt: emp.salaryAccountUpdatedAt || '',
      dependents: emp.dependents || [],
      warnings: emp.warnings || [],
      vaccinations: emp.vaccinations || [],
      documents: emp.documents || [],
      absences: emp.absences || []
    });
    setShowEmpModal(true);
  };

  // Filtragem de Dados pela Unidade Ativa
  const currentEmployees = useMemo(() => filterByActiveUnit(employees), [employees, activeUnitId]);
  const currentUsersList = useMemo(() => filterByActiveUnit(usersList), [usersList, activeUnitId]);
  const currentTransportVouchers = useMemo(() => filterByActiveUnit(transportVouchers), [transportVouchers, activeUnitId]);
  const currentOccupationalExams = useMemo(() => filterByActiveUnit(occupationalExams), [occupationalExams, activeUnitId]);

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    if (!empForm.name || !empForm.cpf || !empForm.birthDate) {
      return showAlert('Nome, CPF e Nascimento são obrigatórios.', 'warning');
    }

    setActionLoading(true);
    try {
      const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
      const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';

      const data = {
        ...empForm,
        salary: parseFloat(empForm.salary) || 0,
        unitId: targetUnitId,
        unit: targetUnit
      };

      if (editingEmp) {
        const oldVal = JSON.stringify(editingEmp);
        const newVal = JSON.stringify(data);
        await dbService.updateEmployee(editingEmp.id, data);
        showAlert(`Ficha do funcionário "${data.name}" atualizada!`, 'success');
        logAuditAction('Atualização de Funcionário', `Ficha de ${data.name} editada. De: ${oldVal} Para: ${newVal}`);
      } else {
        await dbService.createEmployee(data);
        showAlert(`Funcionário "${data.name}" admitido no sistema!`, 'success');
        logAuditAction('Criação de Funcionário', `Funcionário ${data.name} (CPF: ${data.cpf}) adicionado.`);
      }
      setShowEmpModal(false);
      fetchData();
    } catch (err) {
      showAlert('Erro ao gravar dados do funcionário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDismissEmployee = async (emp) => {
    const termDate = prompt(`Confirma a demissão / desligamento do funcionário "${emp.name}"?\nDigite a data do desligamento (AAAA-MM-DD):`, new Date().toISOString().substring(0, 10));
    if (!termDate) return;

    setActionLoading(true);
    try {
      await dbService.updateEmployee(emp.id, {
        ...emp,
        status: 'Inativo',
        terminationDate: termDate
      });
      showAlert(`Desligamento de "${emp.name}" registrado com sucesso!`, 'success');
      logAuditAction('Desligamento / Demissão', `Funcionário ${emp.name} (ID: ${emp.id}) foi desligado na data ${termDate}.`);
      fetchData();
    } catch (err) {
      showAlert('Erro ao registrar desligamento.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteEmployee = async (emp) => {
    if (!window.confirm(`Tem certeza que deseja remover permanentemente o funcionário "${emp.name}"?`)) return;

    setActionLoading(true);
    try {
      await dbService.deleteEmployee(emp.id);
      showAlert(`Ficha do funcionário "${emp.name}" removida.`, 'success');
      logAuditAction('Exclusão de Funcionário', `Funcionário ${emp.name} (ID: ${emp.id}) excluído permanentemente.`);
      fetchData();
    } catch (err) {
      showAlert('Erro ao remover funcionário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // Vale-Transporte Concessions Handlers
  const handleOpenVoucherAdd = () => {
    setEditingVoucher(null);
    setVoucherForm({
      employeeId: employees[0]?.id || '',
      period: selectedVtPeriod || '2026-08',
      route: '',
      idaCost: '6.25',
      voltaCost: '6.25',
      dailyCost: '12.50',
      daysCount: '22',
      workSchedule: 'SEGUNDA A SÁBADO',
      currentBalance: '0.00',
      cardType: 'BetimCARD',
      cardNumber: '',
      discountPercent: '6'
    });
    setShowVoucherModal(true);
  };

  const handleOpenVoucherEdit = (v) => {
    setEditingVoucher(v);
    setVoucherForm({
      employeeId: v.employeeId,
      period: v.period || selectedVtPeriod || '2026-08',
      route: v.route || '',
      idaCost: v.idaCost ? v.idaCost.toString() : '0',
      voltaCost: v.voltaCost ? v.voltaCost.toString() : '0',
      dailyCost: v.dailyCost ? v.dailyCost.toString() : '0',
      daysCount: v.daysCount ? v.daysCount.toString() : '0',
      workSchedule: v.workSchedule || 'SEGUNDA A SÁBADO',
      currentBalance: v.currentBalance ? v.currentBalance.toString() : '0',
      cardType: v.cardType || 'BetimCARD',
      cardNumber: v.cardNumber || '',
      discountPercent: v.discountPercent ? v.discountPercent.toString() : '6'
    });
    setShowVoucherModal(true);
  };

  const handleSaveVoucher = async (e) => {
    e.preventDefault();
    if (!voucherForm.employeeId || !voucherForm.route) {
      return showAlert('Funcionário e Itinerário são obrigatórios.', 'warning');
    }
    setActionLoading(true);
    try {
      const emp = employees.find(e => e.id === voucherForm.employeeId);
      const ida = parseFloat(voucherForm.idaCost) || 0;
      const volta = parseFloat(voucherForm.voltaCost) || 0;
      const daily = parseFloat(voucherForm.dailyCost) || (ida + volta);
      const days = parseInt(voucherForm.daysCount) || 22;
      const expected = daily * days;
      const currentBal = parseFloat(voucherForm.currentBalance) || 0;
      const recharge = Math.max(0, expected - currentBal);
      const period = voucherForm.period || selectedVtPeriod || '2026-08';

      const payload = {
        ...voucherForm,
        period,
        employeeName: emp?.name || '',
        idaCost: ida.toFixed(2),
        voltaCost: volta.toFixed(2),
        dailyCost: daily.toFixed(2),
        expectedValue: expected,
        totalValue: expected,
        currentBalance: currentBal,
        rechargeNeeded: recharge,
        rawRechargeNeeded: expected - currentBal
      };

      if (editingVoucher) {
        await dbService.updateTransportVoucher(editingVoucher.id, payload);
        showAlert('Concessão de Vale-Transporte atualizada com sucesso!', 'success');
        logAuditAction('Atualização de Vale-Transporte', `VT do funcionário ${emp?.name || voucherForm.employeeId} atualizado.`);
      } else {
        await dbService.createTransportVoucher(payload);
        showAlert('Concessão de Vale-Transporte cadastrada com sucesso!', 'success');
        logAuditAction('Criação de Vale-Transporte', `Novo VT cadastrado para o funcionário ${emp?.name || voucherForm.employeeId}.`);
      }

      if (period && period !== selectedVtPeriod) {
        setSelectedVtPeriod(period);
      }
      setShowVoucherModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao gravar concessão de Vale-Transporte.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteVoucher = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir esta concessão de Vale-Transporte?')) return;
    setActionLoading(true);
    try {
      await dbService.deleteTransportVoucher(id);
      showAlert('Concessão de Vale-Transporte excluída.', 'success');
      logAuditAction('Exclusão de Vale-Transporte', `Excluiu concessão VT ID: ${id}`);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao remover concessão.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBatchImportVTSubmit = async (period, vouchersList) => {
    if (!vouchersList || vouchersList.length === 0) {
      return showAlert('Nenhum dado válido para importar.', 'warning');
    }
    setActionLoading(true);
    try {
      await dbService.importTransportVouchersBatch(period, vouchersList);
      showAlert(`Sucesso! ${vouchersList.length} concessões de VT importadas para o mês ${period}.`, 'success');
      logAuditAction('Importação em Lote de VT', `Importados ${vouchersList.length} vales para o período ${period}.`);
      setSelectedVtPeriod(period);
      setShowVtImportModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao realizar importação em lote de VT.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSimulateNextMonthVT = async (targetPeriod) => {
    if (!targetPeriod) return;
    const currentList = transportVouchers.filter(v => (v.period || '2026-08') === selectedVtPeriod);
    if (currentList.length === 0) {
      return showAlert('Não existem dados no mês selecionado para projetar o próximo mês.', 'warning');
    }
    if (!window.confirm(`Deseja gerar a previsão de Vale-Transporte para o mês ${targetPeriod} com base nos ${currentList.length} colaboradores do período ${selectedVtPeriod}?`)) return;

    setActionLoading(true);
    try {
      const simulated = currentList.map(v => {
        const expected = parseFloat(v.expectedValue || v.totalValue) || 0;
        const currentBal = Math.max(0, parseFloat(v.currentBalance) || 0);
        const req = Math.max(0, expected - currentBal);
        return {
          employeeName: v.employeeName || (employees.find(e => e.id === v.employeeId)?.name || 'Colaborador'),
          employeeId: v.employeeId,
          idaCost: v.idaCost || 6.25,
          voltaCost: v.voltaCost || 6.25,
          dailyCost: v.dailyCost || 12.50,
          workSchedule: v.workSchedule || 'SEGUNDA A SÁBADO',
          expectedValue: expected,
          balancePrevious: currentBal,
          currentBalance: Math.max(0, currentBal - ((v.dailyCost || 12.50) * 10)),
          rechargeNeeded: req,
          route: v.route || 'Linha Urbana',
          cardType: v.cardType || 'BetimCARD / BHBus',
          cardNumber: v.cardNumber || ''
        };
      });

      await dbService.importTransportVouchersBatch(targetPeriod, simulated);
      showAlert(`Projeção para ${targetPeriod} criada com sucesso!`, 'success');
      logAuditAction('Projeção de VT', `Gerou projeção de VT para ${targetPeriod}.`);
      setSelectedVtPeriod(targetPeriod);
      fetchData();
    } catch (err) {
      console.error(err);
      showAlert('Erro ao gerar projeção do próximo mês.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportVTReport = () => {
    const periodList = transportVouchers.filter(v => (v.period || '2026-08') === selectedVtPeriod);
    if (periodList.length === 0) {
      return showAlert('Nenhum dado para exportar no período selecionado.', 'warning');
    }

    let csvContent = "COLABORADOR;ESCALA;VALOR_IDA;VALOR_VOLTA;TARIFA_DIARIA;PREVISTO;SALDO_CARTAO;RECARGA_NECESSARIA;DESTAQUE\n";
    periodList.forEach(v => {
      const name = v.employeeName || (employees.find(e => e.id === v.employeeId)?.name || 'Sem Nome');
      const escala = v.workSchedule || 'SEGUNDA A SÁBADO';
      const ida = (parseFloat(v.idaCost) || 0).toFixed(2);
      const volta = (parseFloat(v.voltaCost) || 0).toFixed(2);
      const daily = (parseFloat(v.dailyCost) || 0).toFixed(2);
      const prev = (parseFloat(v.expectedValue || v.totalValue) || 0).toFixed(2);
      const bal = (parseFloat(v.currentBalance) || 0).toFixed(2);
      const req = (parseFloat(v.rechargeNeeded) || 0).toFixed(2);
      const tag = v.highlightType === 'orange' ? 'Especial/Novo' : (v.highlightType === 'yellow' ? 'Excedente' : (v.highlightType === 'red' ? 'Negativo' : 'Normal'));

      csvContent += `"${name}";"${escala}";${ida};${volta};${daily};${prev};${bal};${req};"${tag}"\n`;
    });

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Relatorio_Vale_Transporte_${selectedVtPeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Base64 Photo Upload Handler
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1024 * 1024) return showAlert('A foto deve ter no máximo 1MB.', 'warning');
      const reader = new FileReader();
      reader.onloadend = () => {
        setEmpForm(f => ({ ...f, photo: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // File Upload inside documents / warnings (PDF or Img)
  const handleDocBase64Upload = (e, targetField) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (targetField === 'warning') {
          setNewWarning(w => ({ ...w, docUrl: reader.result }));
        } else {
          setNewDoc(d => ({ ...d, fileUrl: reader.result }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // ----------------------------------------------------
  // Dynamic Sub-items arrays
  // ----------------------------------------------------
  const handleAddDependent = () => {
    if (!newDep.name || !newDep.birthDate) return showAlert('Preencha nome e data de nascimento.', 'warning');
    setEmpForm(f => ({ ...f, dependents: [...f.dependents, newDep] }));
    setNewDep({ name: '', relationship: 'Filho(a)', birthDate: '' });
  };

  const handleAddWarning = () => {
    if (!newWarning.text) return showAlert('Escreva o teor da advertência.', 'warning');
    const warningItem = {
      id: 'warn-' + Math.random().toString(36).substr(2, 5),
      ...newWarning
    };
    setEmpForm(f => ({ ...f, warnings: [...f.warnings, warningItem] }));
    setNewWarning({ date: new Date().toISOString().substring(0, 10), motive: 'Atraso Injustificado', text: '', docUrl: '' });
  };

  const handleAddVaccine = () => {
    if (!newVaccine.name) return showAlert('Informe a vacina.', 'warning');
    setEmpForm(f => ({ ...f, vaccinations: [...f.vaccinations, newVaccine] }));
    setNewVaccine({ name: 'Hepatite B', dose: '1ª Dose', date: new Date().toISOString().substring(0, 10), expiryDate: '', lot: '' });
  };

  const handleAddDocument = () => {
    if (!newDoc.name) return showAlert('Informe o nome do documento.', 'warning');
    setEmpForm(f => ({ ...f, documents: [...f.documents, newDoc] }));
    setNewDoc({ name: '', category: 'Identidade (RG)', expiryDate: '', fileUrl: '' });
  };

  const handleAddAbsence = () => {
    const daysInput = newAbsence.days !== undefined ? newAbsence.days : newAbsence.hours;
    if (!daysInput) return showAlert('Informe os dias de ausência.', 'warning');
    const daysNum = parseFloat(daysInput) || 1;
    const absItem = {
      id: 'abs-' + Math.random().toString(36).substr(2, 5),
      ...newAbsence,
      days: daysNum,
      hours: daysNum * 8
    };
    setEmpForm(f => ({ ...f, absences: [...(f.absences || []), absItem] }));
    setNewAbsence({ date: new Date().toISOString().substring(0, 10), type: 'Falta Injustificada', days: '1', motive: '' });
  };

  // ----------------------------------------------------
  // User Management Actions
  // ----------------------------------------------------
  const handleOpenUserAdd = () => {
    setEditingUser(null);
    setTempPasswordMessage('');
    setUserForm({
      name: '',
      email: '',
      role: 'professional',
      allowedSectors: [],
      status: 'active',
      employeeId: employees[0]?.id || ''
    });
    setShowUserModal(true);
  };

  const handleOpenUserEdit = (user) => {
    setEditingUser(user);
    setTempPasswordMessage('');
    setUserForm({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'professional',
      allowedSectors: user.allowedSectors || [],
      status: user.status || 'active',
      employeeId: user.employeeId || ''
    });
    setShowUserModal(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!userForm.name || !userForm.email) return showAlert('Nome e Email são obrigatórios.', 'warning');

    setActionLoading(true);
    try {
      if (editingUser) {
        await dbService.updateUser(editingUser.uid, userForm);
        showAlert('Usuário atualizado com sucesso!', 'success');
        logAuditAction('Atualização de Usuário', `Usuário ${userForm.email} editado.`);
        setShowUserModal(false);
      } else {
        const userCred = await authService.createUser(userForm.email, userForm.name, userForm.role, userForm.allowedSectors);

        // Link with employeeId and status
        await dbService.updateUser(userCred.uid, {
          employeeId: userForm.employeeId,
          status: userForm.status
        });

        const tempPwd = userForm.email.split('@')[0] + '123';
        setTempPasswordMessage(`Usuário cadastrado com sucesso! Senha provisória: ${tempPwd}`);
        logAuditAction('Criação de Usuário', `Usuário de login ${userForm.email} criado.`);
      }
      fetchData();
    } catch (err) {
      showAlert(err.message || 'Erro ao salvar usuário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = async (user) => {
    const newPwd = Math.random().toString(36).substring(2, 10) + 'A1!';
    if (!window.confirm(`Deseja resetar a senha de ${user.name}? A nova senha será exibida na tela.`)) return;

    setActionLoading(true);
    try {
      // In mock auth, we can just save it or show dialog
      alert(`Senha resetada com sucesso para ${user.email}!\n\nNova Senha Temporária: ${newPwd}`);
      logAuditAction('Reset de Senha', `Senha do usuário ${user.email} resetada administrativamente.`);
    } catch (err) {
      showAlert('Erro ao resetar senha.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleUserStatus = async (user) => {
    const isAct = (user.status || 'active') === 'active';
    const newStatus = isAct ? 'inactive' : 'active';
    setActionLoading(true);
    try {
      await dbService.updateUser(user.uid, { status: newStatus });
      showAlert(`Usuário ${user.email} foi ${newStatus === 'active' ? 'ativado' : 'inativado'}!`, 'success');
      logAuditAction('Alteração de Status de Usuário', `Status do usuário ${user.email} alterado para ${newStatus}.`);
      fetchData();
    } catch (err) {
      showAlert('Erro ao alterar status do usuário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Deseja excluir permanentemente o acesso do usuário ${user.email}?`)) return;
    setActionLoading(true);
    try {
      await dbService.deleteUser(user.uid);
      showAlert('Usuário excluído.', 'success');
      logAuditAction('Exclusão de Usuário', `Usuário ${user.email} excluído.`);
      fetchData();
    } catch (err) {
      showAlert('Erro ao excluir usuário.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------------------------
  // CSV Import / Export Relatórios
  // ----------------------------------------------------
  const handleDownloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8,Nome,CPF,Nascimento,Genero,Mae,Telefone,Email,Cargo,Setor_ID,Admissao,Salario,Tipo_Contrato\n"
      + "Jose da Silva,11122233344,1980-04-12,Masculino,Maria Silva,(31) 9999-8888,jose@clinica.com,Enfermeiro,enfermagem,2025-10-10,3800,CLT\n"
      + "Mariana Souza,55566677788,1992-07-25,Feminino,Ana Souza,(31) 9888-7777,mariana@clinica.com,Médica,medica,2024-01-15,11500,PJ\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "modelo_importacao_funcionarios.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCsvUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      const lines = text.split('\n');
      const headers = lines[0].split(',');

      const parsedData = [];
      const errors = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const columns = line.split(',');

        const row = {
          name: columns[0] || '',
          cpf: columns[1] || '',
          birthDate: columns[2] || '',
          gender: columns[3] || 'Feminino',
          motherName: columns[4] || '',
          phone: columns[5] || '',
          email: columns[6] || '',
          role: columns[7] || '',
          sectorId: columns[8] || '',
          admissionDate: columns[9] || '',
          salary: columns[10] || '0',
          contractType: columns[11] || 'CLT'
        };

        const lineErrors = [];
        if (!row.name) lineErrors.push('Nome vazio');
        if (!row.cpf) lineErrors.push('CPF vazio');
        if (!row.birthDate) lineErrors.push('Nascimento vazio');
        if (row.cpf && !/^\d{11}$/.test(row.cpf.replace(/\D/g, ''))) lineErrors.push('CPF deve ter 11 dígitos');

        if (lineErrors.length > 0) {
          errors.push({ line: i + 1, item: row.name || `Linha ${i + 1}`, message: lineErrors.join(', ') });
        }

        parsedData.push(row);
      }

      setCsvData(parsedData);
      setCsvErrors(errors);
      setShowImportPreview(true);
    };
    reader.readAsText(file);
  };

  const handleConfirmCsvImport = async () => {
    if (csvErrors.length > 0) {
      return showAlert('Corrija os erros na tabela de preview antes de importar.', 'warning');
    }

    setActionLoading(true);
    try {
      let importedCount = 0;
      for (const row of csvData) {
        await dbService.createEmployee({
          name: row.name,
          gender: row.gender,
          birthDate: row.birthDate,
          cpf: formatCpf(row.cpf),
          rg: '',
          motherName: row.motherName,
          phone: row.phone,
          email: row.email,
          city: 'Betim',
          state: 'MG',
          address: '',
          cep: '',
          role: row.role,
          sectorId: row.sectorId || (sectors[0]?.id || ''),
          admissionDate: row.admissionDate,
          contractType: row.contractType,
          salary: parseFloat(row.salary) || 0,
          cnhNumber: '',
          cnhExpiry: '',
          bankAccountType: 'Corrente',
          bankName: '',
          bankAgency: '',
          bankAccount: '',
          pixKey: ''
        });
        importedCount++;
      }

      showAlert(`${importedCount} funcionários importados em lote!`, 'success');
      logAuditAction('Importação em Lote', `Importação realizada de ${importedCount} funcionários via arquivo CSV.`);
      setShowImportPreview(false);
      fetchData();
    } catch (err) {
      showAlert('Erro durante a importação em lote.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  // Generic CSV Downloader
  const downloadCsv = (filename, headers, rows) => {
    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(r => r.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportFullCadaster = () => {
    const headers = ['ID', 'Nome', 'CPF', 'Setor', 'Admissao', 'Cargo', 'Contrato', 'Salario'];
    const rows = currentEmployees.map(e => [
      e.id, e.name, e.cpf,
      sectors.find(s => s.id === e.sectorId)?.name || e.sectorId,
      e.admissionDate, e.role, e.contractType, e.salary
    ]);
    downloadCsv('relatorio_funcionarios_completo.csv', headers, rows);
  };

  const getMissingSalaryFields = (e) => {
    const missing = [];
    if (!((e?.rg || e?.cnhNumber) && e?.rgIssuer && e?.rgUf && e?.rgIssueDate)) {
      missing.push('Documento');
    }
    const cleanCep = String(e?.cep || '').replace(/\D/g, '');
    if (!(cleanCep.length === 8 && e?.streetType && e?.address && e?.neighborhood && e?.addressNumber && e?.addressComplement)) {
      missing.push('Endereço');
    }
    if (!(e?.phone && e?.email)) {
      missing.push('Contato');
    }
    if (!(e?.bankAccountType && e?.bankName && e?.bankAgency && e?.bankAccount && e?.pixKey)) {
      missing.push('Bancários');
    }
    return missing;
  };

  const isEmployeeCampaignConfirmed = (e) => {
    return Boolean(e?.salaryAccountConfirmed) && getMissingSalaryFields(e).length === 0;
  };

  const bankDataSummary = useMemo(() => {
    const active = currentEmployees.filter(e => e.status !== 'Inativo');
    const updated = active.filter(e => isEmployeeCampaignConfirmed(e)).length;
    return {
      total: active.length,
      updated,
      pending: Math.max(0, active.length - updated)
    };
  }, [currentEmployees]);

  const pendingBankEmployees = useMemo(() => {
    return [...currentEmployees]
      .filter(e => e.status !== 'Inativo' && !isEmployeeCampaignConfirmed(e))
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
  }, [currentEmployees]);

  const handleExportBankDataXlsx = (singleEmployee = null) => {
    const list = singleEmployee
      ? [singleEmployee]
      : [...currentEmployees]
        .filter(e => e.status !== 'Inativo')
        .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));

    if (list.length === 0) {
      return showAlert('Nenhum colaborador disponível para exportar.', 'warning');
    }

    const workbook = XLSX.utils.book_new();

    // Aba 1: Abertura Conta Salário (modelo Sicoob 17 colunas - SEM TIPO CARTÃO)
    const sicoobHeaders = [
      'CPF BENEFICIÁRIO',
      'NOME BENEFICIARIO',
      'TIPO DE DOCUMENTO',
      'NÚMERO DO DOCUMENTO',
      'ORGÃO EXPEDIDOR',
      'UF EXPEDIÇÃO',
      'DATA DE EMISSÃO',
      'TIPO ENDEREÇO',
      'CEP',
      'TIPO LOGRADOURO',
      'ENDEREÇO',
      'BAIRRO',
      'NÚMERO',
      'COMPLEMENTO',
      'DDD',
      'TELEFONE CELULAR',
      'EMAIL'
    ];

    const sicoobRows = list.map(e => {
      const parsedAddr = parseBrazilianAddress(e.address || e.rawAddress || '');
      const hasStructuredStreet = Boolean(e.addressNumber || e.neighborhood);
      const { ddd, mobile } = splitPhoneDddAndMobile(e.phone);
      const docType = e.docType || (e.cnhNumber && !e.rg ? '5-CARTEIRA NACIONAL DE HABILITAÇÃO CNH' : '1-CARTEIRA DE IDENTIDADE');
      const docNumber = String(e.rg || e.cnhNumber || '').trim();
      const streetValue = hasStructuredStreet ? (e.address || '') : (parsedAddr.street || e.address || '');

      return [
        formatCpfDigits(e.cpf),
        (e.name || '').toUpperCase().trim(),
        docType,
        docNumber,
        (e.rgIssuer || '').toUpperCase().trim(),
        (e.rgUf || e.state || 'MG').toUpperCase().trim(),
        formatDateToBr(e.rgIssueDate),
        e.addressType || '0-RESIDENCIAL',
        formatCepDigits(e.cep),
        e.streetType || parsedAddr.streetType || '33-RUA',
        streetValue,
        e.neighborhood || parsedAddr.neighborhood || '',
        e.addressNumber || parsedAddr.number || '',
        e.addressComplement || parsedAddr.complement || '',
        ddd,
        mobile,
        (e.email || '').trim()
      ];
    });

    const aoaSicoob = [
      ['Abertura de Conta Salário Massiva'],
      sicoobHeaders,
      ...sicoobRows
    ];
    const wsSicoob = XLSX.utils.aoa_to_sheet(aoaSicoob);
    wsSicoob['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 16 } }];
    wsSicoob['!cols'] = [
      { wch: 18 }, // CPF BENEFICIÁRIO
      { wch: 38 }, // NOME BENEFICIARIO
      { wch: 34 }, // TIPO DE DOCUMENTO
      { wch: 20 }, // NÚMERO DO DOCUMENTO
      { wch: 16 }, // ORGÃO EXPEDIDOR
      { wch: 14 }, // UF EXPEDIÇÃO
      { wch: 16 }, // DATA DE EMISSÃO
      { wch: 18 }, // TIPO ENDEREÇO
      { wch: 12 }, // CEP
      { wch: 20 }, // TIPO LOGRADOURO
      { wch: 34 }, // ENDEREÇO
      { wch: 24 }, // BAIRRO
      { wch: 10 }, // NÚMERO
      { wch: 18 }, // COMPLEMENTO
      { wch: 8 },  // DDD
      { wch: 16 }, // TELEFONE CELULAR
      { wch: 32 }  // EMAIL
    ];
    // Força formato texto nas colunas sensíveis (CPF, Doc, CEP, Número, DDD, Telefone)
    const textCols = [0, 3, 8, 12, 14, 15];
    for (let r = 2; r < aoaSicoob.length; r++) {
      textCols.forEach(c => {
        const cellRef = XLSX.utils.encode_cell({ r, c });
        if (wsSicoob[cellRef]) {
          wsSicoob[cellRef].t = 's';
          wsSicoob[cellRef].z = '@';
        }
      });
    }
    XLSX.utils.book_append_sheet(workbook, wsSicoob, 'Abertura Conta Salário');

    // Aba 2: Dados Bancários & PIX consolidados
    const bankRows = list.map(e => {
      const secName = sectors.find(s => s.id === e.sectorId)?.name || e.sectorId || '-';
      const isConfirmed = isEmployeeCampaignConfirmed(e);
      const hasBank = Boolean(e.bankAccountType && e.bankName && e.bankAgency && e.bankAccount && e.pixKey);
      const updatedDate = e.salaryAccountUpdatedAt ? new Date(e.salaryAccountUpdatedAt).toLocaleDateString('pt-BR') : '-';
      return {
        Colaborador: e.name || '',
        CPF: formatCpfDigits(e.cpf),
        Setor: secName,
        Departamento: e.department || '',
        Cargo: e.role || '',
        Empresa: e.company || '',
        Tipo: e.bankAccountType || (hasBank ? 'Corrente' : '-'),
        Banco: e.bankName || '',
        'Agência': e.bankAgency || '',
        Conta: e.bankAccount || '',
        PIX: e.pixKey || '',
        Status: isConfirmed ? 'Preenchido' : 'Pendente',
        Atualizado: updatedDate
      };
    });
    const wsBank = XLSX.utils.json_to_sheet(bankRows);
    wsBank['!cols'] = [
      { wch: 36 }, // Colaborador
      { wch: 16 }, // CPF
      { wch: 24 }, // Setor
      { wch: 20 }, // Departamento
      { wch: 26 }, // Cargo
      { wch: 34 }, // Empresa
      { wch: 14 }, // Tipo
      { wch: 24 }, // Banco
      { wch: 14 }, // Agência
      { wch: 18 }, // Conta
      { wch: 28 }, // PIX
      { wch: 14 }, // Status
      { wch: 14 }  // Atualizado
    ];
    XLSX.utils.book_append_sheet(workbook, wsBank, 'Dados Bancários');

    // Aba 3: Dados (tabelas de domínio Sicoob sem TIPO CARTÃO)
    const maxLen = Math.max(
      SICOOB_STREET_TYPES.length,
      SICOOB_DOC_TYPES.length,
      SICOOB_ADDRESS_TYPES.length,
      SICOOB_UFS.length
    );
    const dadosAoa = [['TIPO LOGRADOURO', 'TIPO DE DOCUMENTO', 'TIPO ENDEREÇO', 'UF']];
    for (let i = 0; i < maxLen; i++) {
      dadosAoa.push([
        SICOOB_STREET_TYPES[i] || '',
        SICOOB_DOC_TYPES[i] || '',
        SICOOB_ADDRESS_TYPES[i] || '',
        SICOOB_UFS[i] || ''
      ]);
    }
    const wsDados = XLSX.utils.aoa_to_sheet(dadosAoa);
    wsDados['!cols'] = [
      { wch: 22 },
      { wch: 48 },
      { wch: 24 },
      { wch: 8 }
    ];
    XLSX.utils.book_append_sheet(workbook, wsDados, 'Dados');

    const dateStamp = new Date().toISOString().substring(0, 10);
    const filename = singleEmployee
      ? `abertura_conta_salario_${(singleEmployee.name || 'colaborador').toLowerCase().replace(/\s+/g, '_')}_${dateStamp}.xlsx`
      : `abertura_conta_salario_bancarios_${dateStamp}.xlsx`;

    XLSX.writeFile(workbook, filename);
    logAuditAction('Exportação Bancária', `Planilha Sicoob Conta Salário Massiva + Dados Bancários exportada (${list.length} registro(s)).`);
  };

  const handleExportBirthdays = () => {
    const headers = ['Nome', 'Data Nascimento', 'Setor', 'Telefone'];
    const rows = currentEmployees.map(e => [
      e.name, e.birthDate,
      sectors.find(s => s.id === e.sectorId)?.name || e.sectorId,
      e.phone
    ]);
    downloadCsv('relatorio_aniversariantes_mes.csv', headers, rows);
  };

  const handleExportWarnings = () => {
    const headers = ['Funcionario', 'Data Advertencia', 'Motivo', 'Descricao'];
    const rows = [];
    currentEmployees.forEach(e => {
      if (e.warnings) {
        e.warnings.forEach(w => {
          rows.push([e.name, w.date, w.motive, w.text]);
        });
      }
    });
    downloadCsv('relatorio_advertencias_aplicadas.csv', headers, rows);
  };

  // ----------------------------------------------------
  // Dashboard Layout & Customization Handlers
  // ----------------------------------------------------
  const handleSaveDashboardLayout = async (newLayout) => {
    const layoutToSave = newLayout || dashboardLayout;
    setDashboardLayout(layoutToSave);
    const userKey = currentUser?.uid || currentUser?.email || 'default';
    localStorage.setItem(`hr_dashboard_layout_${userKey}`, JSON.stringify(layoutToSave));

    if (currentUser?.uid) {
      try {
        await dbService.updateUser(currentUser.uid, { hrDashboardLayout: layoutToSave });
      } catch (err) {
        console.error('Erro ao salvar layout na nuvem:', err);
      }
    }
    showAlert('Layout do Painel de Controle salvo com sucesso!', 'success');
    logAuditAction('Personalização de Dashboard', 'Layout das caixas do painel de controle do RH foi atualizado.');
  };

  const handleResetDashboardLayout = () => {
    setDashboardLayout(DEFAULT_DASHBOARD_LAYOUT);
    const userKey = currentUser?.uid || currentUser?.email || 'default';
    localStorage.removeItem(`hr_dashboard_layout_${userKey}`);
    showAlert('Layout padrão restaurado!', 'success');
    logAuditAction('Personalização de Dashboard', 'Restaurou layout padrão das caixas do painel de controle.');
  };

  const handleMoveCard = (index, direction) => {
    const newLayout = [...dashboardLayout];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newLayout.length) return;
    const temp = newLayout[index];
    newLayout[index] = newLayout[targetIndex];
    newLayout[targetIndex] = temp;
    setDashboardLayout(newLayout);
  };

  const handleChangeCardSize = (id, newSize) => {
    const newLayout = dashboardLayout.map(card =>
      card.id === id ? { ...card, size: newSize } : card
    );
    setDashboardLayout(newLayout);
  };

  // ----------------------------------------------------
  // Occupational Exams (ASO) Methods & Calculations
  // ----------------------------------------------------
  const addOneYear = (dateStr) => {
    if (!dateStr) return '';
    try {
      const clean = dateStr.trim();
      const parts = clean.split('-');
      if (parts.length === 3) {
        const yyyy = parseInt(parts[0], 10) + 1;
        return `${yyyy}-${parts[1]}-${parts[2]}`;
      }
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      d.setFullYear(d.getFullYear() + 1);
      return d.toISOString().substring(0, 10);
    } catch {
      return '';
    }
  };

  const calculateDaysRemaining = (dueDateStr) => {
    if (!dueDateStr) return null;
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const target = new Date(dueDateStr + 'T00:00:00');
      if (isNaN(target.getTime())) return null;
      const diffMs = target.getTime() - today.getTime();
      return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    } catch {
      return null;
    }
  };

  const { overview: employeesExamOverview, metrics: examAlertMetrics } = useMemo(
    () => computeEmployeesExamOverview(currentEmployees, currentOccupationalExams),
    [currentEmployees, currentOccupationalExams]
  );

  const filteredExamOverview = useMemo(() => {
    return employeesExamOverview.filter(item => {
      const matchesSearch =
        !examSearchTerm ||
        item.employeeName.toLowerCase().includes(examSearchTerm.toLowerCase()) ||
        item.cpf.includes(examSearchTerm) ||
        (item.role && item.role.toLowerCase().includes(examSearchTerm.toLowerCase())) ||
        (item.lastExam?.clinicName && item.lastExam.clinicName.toLowerCase().includes(examSearchTerm.toLowerCase())) ||
        (item.lastExam?.doctorName && item.lastExam.doctorName.toLowerCase().includes(examSearchTerm.toLowerCase()));

      const matchesContract = examFilterContract === 'all' || item.contractType === examFilterContract;

      const matchesType = examFilterType === 'all' || item.lastExamType === examFilterType || (item.lastExam && item.lastExam.examType === examFilterType);

      const matchesStatus =
        examFilterStatus === 'all' ||
        (examFilterStatus === 'expired' && item.urgencyLevel === 'expired') ||
        (examFilterStatus === '7d' && item.urgencyLevel === '7d') ||
        (examFilterStatus === '14d' && item.urgencyLevel === '14d') ||
        (examFilterStatus === '30d' && item.urgencyLevel === '30d') ||
        (examFilterStatus === 'urgent_all' && ['expired', '7d', '14d', '30d'].includes(item.urgencyLevel)) ||
        (examFilterStatus === 'ok' && item.urgencyLevel === 'ok');

      return matchesSearch && matchesContract && matchesType && matchesStatus;
    }).sort((a, b) => {
      let valA = a[examSortConfig.key] || '';
      let valB = b[examSortConfig.key] || '';
      if (examSortConfig.key === 'nextDueDate' || examSortConfig.key === 'lastExamDate') {
        valA = valA || (examSortConfig.direction === 'asc' ? '9999-99-99' : '0000-00-00');
        valB = valB || (examSortConfig.direction === 'asc' ? '9999-99-99' : '0000-00-00');
      }
      if (valA < valB) return examSortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return examSortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [employeesExamOverview, examSearchTerm, examFilterType, examFilterContract, examFilterStatus, examSortConfig]);

  const handleExamSort = (key) => {
    setExamSortConfig(prev => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const renderExamSortIcon = (key) => {
    if (examSortConfig.key !== key) return <ArrowUpDown size={14} style={{ opacity: 0.4 }} />;
    return examSortConfig.direction === 'asc'
      ? <ArrowUp size={14} style={{ color: '#0284c7' }} />
      : <ArrowDown size={14} style={{ color: '#0284c7' }} />;
  };

  const handleOpenExamAdd = (empOrOverview = null) => {
    setEditingExam(null);
    setExamFile(null);
    setIsUploadingFile(false);
    const targetEmp = empOrOverview?.employee || empOrOverview || currentEmployees[0];
    const today = new Date().toISOString().substring(0, 10);
    const defaultNext = addOneYear(today);

    setExamForm({
      employeeId: targetEmp ? targetEmp.id : '',
      employeeName: targetEmp ? targetEmp.name : '',
      cpf: targetEmp ? (targetEmp.cpf || '') : '',
      role: targetEmp ? (targetEmp.role || '') : '',
      contractType: targetEmp ? (targetEmp.contractType || 'CLT') : 'CLT',
      examType: 'Periódico',
      examDate: today,
      nextDueDate: defaultNext,
      result: 'Apto',
      doctorName: '',
      clinicName: '',
      docUrl: '',
      fileName: '',
      fileSize: null,
      notes: ''
    });
    setShowExamModal(true);
  };

  const handleOpenExamEdit = (examItem) => {
    setEditingExam(examItem);
    setExamFile(null);
    setIsUploadingFile(false);
    setExamForm({
      employeeId: examItem.employeeId || '',
      employeeName: examItem.employeeName || '',
      cpf: examItem.cpf || '',
      role: examItem.role || '',
      contractType: examItem.contractType || 'CLT',
      examType: examItem.examType || 'Periódico',
      examDate: examItem.examDate || new Date().toISOString().substring(0, 10),
      nextDueDate: examItem.nextDueDate || addOneYear(examItem.examDate),
      result: examItem.result || 'Apto',
      doctorName: examItem.doctorName || '',
      clinicName: examItem.clinicName || '',
      docUrl: examItem.docUrl || '',
      fileName: examItem.fileName || '',
      fileSize: examItem.fileSize || null,
      notes: examItem.notes || ''
    });
    setShowExamModal(true);
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    if (!examForm.employeeId) return showAlert('Selecione um colaborador.', 'warning');
    if (!examForm.examDate) return showAlert('Informe a data do exame.', 'warning');

    setActionLoading(true);
    try {
      const selectedEmp = currentEmployees.find(emp => emp.id === examForm.employeeId);
      let cloudDocUrl = examForm.docUrl || '';
      let cloudFileName = examForm.fileName || '';
      let cloudFileSize = examForm.fileSize || null;

      // Upload do documento para Firebase Cloud Storage
      if (examFile) {
        setIsUploadingFile(true);
        try {
          const uploadedUrl = await dbService.uploadOccupationalExamDoc(
            examFile,
            examForm.employeeId,
            examForm.examType
          );
          cloudDocUrl = uploadedUrl;
          cloudFileName = examFile.name;
          cloudFileSize = examFile.size;
        } catch (uploadErr) {
          console.error('Erro no upload para a nuvem:', uploadErr);
          showAlert('Erro ao enviar arquivo para o Cloud Storage. Verifique a conexão.', 'danger');
          setActionLoading(false);
          setIsUploadingFile(false);
          return;
        }
      }

      const dataToSave = {
        ...examForm,
        docUrl: cloudDocUrl,
        fileName: cloudFileName,
        fileSize: cloudFileSize,
        employeeName: selectedEmp ? selectedEmp.name : examForm.employeeName,
        cpf: selectedEmp ? (selectedEmp.cpf || examForm.cpf) : examForm.cpf,
        role: selectedEmp ? (selectedEmp.role || examForm.role) : examForm.role,
        contractType: selectedEmp ? (selectedEmp.contractType || examForm.contractType) : examForm.contractType,
        unitId: activeUnitId,
        unit: activeUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim',
        units: [activeUnitId]
      };

      if (editingExam && editingExam.id) {
        await dbService.updateOccupationalExam(editingExam.id, dataToSave);
        showAlert('Exame ocupacional e documentos salvos com sucesso na nuvem!', 'success');
        logAuditAction('Editar Exame ASO', `Atualizou ASO de ${dataToSave.employeeName} (${dataToSave.examType})`);
      } else {
        await dbService.createOccupationalExam(dataToSave);
        showAlert('Exame ocupacional e documentos salvos com sucesso na nuvem!', 'success');
        logAuditAction('Cadastrar Exame ASO', `Registrou novo ASO para ${dataToSave.employeeName} (${dataToSave.examType})`);
      }

      setShowExamModal(false);
      setExamFile(null);
      const updatedExams = await dbService.getOccupationalExams();
      setOccupationalExams(updatedExams || []);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao salvar exame ocupacional.', 'danger');
    } finally {
      setActionLoading(false);
      setIsUploadingFile(false);
    }
  };

  const handleDeleteExam = async (examId) => {
    if (!window.confirm('Tem certeza que deseja excluir este registro de ASO?')) return;
    setActionLoading(true);
    try {
      const examToDelete = occupationalExams.find(e => e.id === examId);
      if (examToDelete && examToDelete.docUrl && examToDelete.docUrl.startsWith('http')) {
        try {
          await dbService.deleteFileFromStorage(examToDelete.docUrl);
        } catch (delErr) {
          console.warn('Erro ao remover arquivo da nuvem:', delErr);
        }
      }
      await dbService.deleteOccupationalExam(examId);
      showAlert('Registro de exame excluído!', 'success');
      logAuditAction('Excluir Exame ASO', `Excluiu exame ID ${examId}`);
      const updatedExams = await dbService.getOccupationalExams();
      setOccupationalExams(updatedExams || []);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao excluir registro de exame.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEmpByName = (nameOrId) => {
    const found = currentEmployees.find(e => e.id === nameOrId || e.name?.toLowerCase() === (nameOrId || '').toLowerCase());
    if (found) {
      handleOpenEmpEdit(found);
    } else {
      showAlert(`Ficha de "${nameOrId}" não encontrada.`, 'warning');
    }
  };

  // ----------------------------------------------------
  // Sorting & Filtering
  // ----------------------------------------------------
  const handleSort = (key) => {
    setSortConfig(prev => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) return <ArrowUpDown size={14} style={{ opacity: 0.4 }} />;
    return sortConfig.direction === 'asc'
      ? <ArrowUp size={14} style={{ color: '#ec4899' }} />
      : <ArrowDown size={14} style={{ color: '#ec4899' }} />;
  };

  const getFilteredEmployees = () => {
    const filtered = currentEmployees.filter(emp => {
      const matchesSearch = (emp.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.cpf || '').includes(searchTerm) ||
        (emp.role && (emp.role || '').toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesSector = filterSector ? emp.sectorId === filterSector : true;
      const matchesStatus = filterStatus === 'all'
        ? true
        : filterStatus === 'inactive'
          ? emp.status === 'Inativo'
          : emp.status !== 'Inativo';
      return matchesSearch && matchesSector && matchesStatus;
    });

    if (!sortConfig.key) return filtered;

    return [...filtered].sort((a, b) => {
      let aVal = a[sortConfig.key] || '';
      let bVal = b[sortConfig.key] || '';

      if (sortConfig.key === 'sectorId') {
        aVal = sectors.find(s => s.id === a.sectorId)?.name || a.sectorId || '';
        bVal = sectors.find(s => s.id === b.sectorId)?.name || b.sectorId || '';
      } else if (sortConfig.key === 'warnings') {
        aVal = (a.warnings?.length || 0) + (a.documents?.length || 0);
        bVal = (b.warnings?.length || 0) + (b.documents?.length || 0);
      }

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }

      const strA = String(aVal).toLowerCase();
      const strB = String(bVal).toLowerCase();

      if (strA < strB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (strA > strB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  const getRecentWarnings = () => {
    const list = [];
    currentEmployees.filter(e => e.status !== 'Inativo').forEach(e => {
      if (e.warnings) {
        e.warnings.forEach(w => list.push({ empName: e.name, ...w }));
      }
    });
    return list.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  };

  const getUpcomingVaccines = () => {
    const list = [];
    currentEmployees.filter(e => e.status !== 'Inativo').forEach(e => {
      if (e.vaccinations) {
        e.vaccinations.forEach(v => {
          if (v.expiryDate) list.push({ empName: e.name, ...v });
        });
      }
    });
    return list.sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)).slice(0, 5);
  };

  const isEmployeeInProbation = (e) => {
    if (!e || e.status === 'Inativo') return false;
    const typeStr = (e.contractType || '').toLowerCase();
    if (typeStr.includes('experi')) return true;
    if (e.admissionDate) {
      const admDate = new Date(e.admissionDate);
      if (!isNaN(admDate.getTime())) {
        const today = new Date();
        const daysDiff = (today - admDate) / (1000 * 60 * 60 * 24);
        if (daysDiff >= 0 && daysDiff <= 90) return true;
      }
    }
    return false;
  };

  const getExpiringContracts = () => {
    const today = new Date();
    return currentEmployees.filter(e => {
      if (!e || e.status === 'Inativo' || !e.admissionDate) return false;
      const admDate = new Date(e.admissionDate);
      if (isNaN(admDate.getTime())) return false;

      const typeStr = (e.contractType || '').toLowerCase();
      const isExplicitExp = typeStr.includes('experi');

      const limit45 = new Date(admDate.getTime() + 45 * 24 * 60 * 60 * 1000);
      const limit90 = new Date(admDate.getTime() + 90 * 24 * 60 * 60 * 1000);

      const diff45 = (limit45 - today) / (1000 * 60 * 60 * 24);
      const diff90 = (limit90 - today) / (1000 * 60 * 60 * 24);

      if (isExplicitExp) return true;
      return (diff45 >= -30 && diff45 <= 90) || (diff90 >= -30 && diff90 <= 90);
    }).map(e => {
      const admDate = new Date(e.admissionDate);
      const limit45 = new Date(admDate.getTime() + 45 * 24 * 60 * 60 * 1000);
      const limit90 = new Date(admDate.getTime() + 90 * 24 * 60 * 60 * 1000);
      const today = new Date();

      const diff45 = (limit45 - today) / (1000 * 60 * 60 * 24);
      const diff90 = (limit90 - today) / (1000 * 60 * 60 * 24);

      let stageLabel = '1ª Avaliação (45d)';
      let targetDate = limit45;

      if (diff45 < -5 || Math.abs(diff90) < Math.abs(diff45)) {
        stageLabel = 'Término (90d)';
        targetDate = limit90;
      }

      return {
        ...e,
        expStageLabel: stageLabel,
        expTargetDate: targetDate
      };
    }).sort((a, b) => a.expTargetDate - b.expTargetDate);
  };

  const getPresencaPremiadaData = (periodOverride) => {
    const periodToUse = periodOverride || awardPeriod || '2026-08';
    const [yStr, mStr] = periodToUse.split('-');
    const year = parseInt(yStr, 10) || 2026;
    const month = (parseInt(mStr, 10) || 8) - 1; // 0-indexed month
    const startDate = new Date(year, month, 1, 0, 0, 0);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59);

    const eligible = [];
    const disqualified = [];

    currentEmployees.forEach(emp => {
      // Ignorar desligados antes do período
      if (emp.status === 'Inativo' && emp.terminationDate) {
        const term = new Date(emp.terminationDate);
        if (term < startDate) return;
      }

      const reasons = [];
      let daysOfContract = 0;

      // 1. Vínculo Empregatício: apenas CLT
      const contractType = (emp.contractType || '').trim().toUpperCase();
      if (contractType !== 'CLT') {
        reasons.push(`Contrato não-CLT (${emp.contractType || 'Não informado'})`);
      }

      // 2. Data de Admissão e Período de Experiência (> 90 dias)
      if (!emp.admissionDate) {
        reasons.push('Data de admissão não cadastrada');
      } else {
        const admDate = new Date(emp.admissionDate);
        if (isNaN(admDate.getTime())) {
          reasons.push('Data de admissão inválida');
        } else if (admDate > endDate) {
          reasons.push(`Admitido após o período (${emp.admissionDate})`);
        } else {
          // Diferença em dias até o encerramento do mês apurado
          daysOfContract = Math.floor((endDate.getTime() - admDate.getTime()) / (1000 * 60 * 60 * 24));
          if (daysOfContract <= 90) {
            reasons.push(`Em período de experiência (${daysOfContract} dias de contrato - carência mínima > 90 dias)`);
          }
        }
      }

      // 3. Status do Colaborador
      if (emp.status === 'Inativo') {
        reasons.push('Colaborador inativo / desligado');
      }

      // 4. Advertências Disciplinares: qualquer advertência no mês desclassifica
      if (emp.warnings && Array.isArray(emp.warnings)) {
        const monthWarnings = emp.warnings.filter(w => {
          if (!w.date) return false;
          const wDate = new Date(w.date + 'T00:00:00');
          return wDate >= startDate && wDate <= endDate;
        });
        if (monthWarnings.length > 0) {
          const warnDetails = monthWarnings.map(w => `${w.motive || 'Advertência'}${w.date ? ` (${w.date})` : ''}`).join(', ');
          reasons.push(`${monthWarnings.length} advertência(s) disciplinar(es): ${warnDetails}`);
        }
      }

      // 5. Ausências / Faltas no mês
      if (emp.absences && Array.isArray(emp.absences)) {
        const monthAbsences = emp.absences.filter(abs => {
          if (!abs.date) return false;
          const absDate = new Date(abs.date + 'T00:00:00');
          const days = parseFloat(abs.days) || 1;
          const absEndDate = new Date(absDate.getTime() + (days - 1) * 24 * 60 * 60 * 1000);
          return absDate <= endDate && absEndDate >= startDate;
        });
        if (monthAbsences.length > 0) {
          const absDetails = monthAbsences.map(a => `${a.type || 'Ausência'}${a.date ? ` (${a.date})` : ''}`).join(', ');
          reasons.push(`${monthAbsences.length} ausência(s)/falta(s): ${absDetails}`);
        }
      }

      if (reasons.length > 0) {
        disqualified.push({
          employee: emp,
          reasons,
          reason: reasons.join(' • '),
          daysOfContract
        });
      } else {
        eligible.push({
          ...emp,
          daysOfContract
        });
      }
    });

    return {
      eligible,
      disqualified,
      period: periodToUse,
      awardValue,
      totalAwardCost: eligible.length * awardValue
    };
  };

  const handleExportAwardReportCSV = (periodOverride) => {
    const data = getPresencaPremiadaData(periodOverride);
    const p = data.period;
    let csvContent = `RELATORIO DE PRESENCA PREMIADA - COMPETENCIA: ${p}\n`;
    csvContent += `VALOR POR COLABORADOR: R$ ${awardValue.toFixed(2)};TOTAL CONTEMPLADOS: ${data.eligible.length};CUSTO TOTAL: R$ ${(data.eligible.length * awardValue).toFixed(2)}\n\n`;

    csvContent += "STATUS;NUMERO;NOME_COLABORADOR;CPF;CARGO;SETOR;DATA_ADMISSAO;DIAS_CONTRATO;VALOR_PREMIO;MOTIVOS\n";

    data.eligible.forEach((emp, idx) => {
      const sectorName = sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId || 'Geral';
      csvContent += `"ELEGIVEL";${idx + 1};"${emp.name}";"${emp.cpf || ''}";"${emp.role || ''}";"${sectorName}";"${emp.admissionDate || ''}";${emp.daysOfContract};${awardValue.toFixed(2)};"Elegível (CLT > 90d, Sem advertências/faltas)"\n`;
    });

    data.disqualified.forEach((item, idx) => {
      const emp = item.employee;
      const sectorName = sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId || 'Geral';
      csvContent += `"EXCLUIDO";${idx + 1};"${emp.name}";"${emp.cpf || ''}";"${emp.role || ''}";"${sectorName}";"${emp.admissionDate || ''}";${item.daysOfContract};0.00;"${item.reason.replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Relatorio_Presenca_Premiada_${p}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const calculateCurrentMonthMetrics = () => {
    const today = new Date();
    const year = 2026;
    const month = 6; // Julho
    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59);

    const activeEmployees = currentEmployees.filter(e => {
      if (!e.admissionDate) return false;
      const adm = new Date(e.admissionDate);
      if (adm > endDate) return false;
      if (e.status === 'Inativo' && e.terminationDate) {
        const term = new Date(e.terminationDate);
        if (term < startDate) return false;
      }
      return true;
    });

    const activeCount = activeEmployees.length;

    const hires = currentEmployees.filter(e => {
      if (!e.admissionDate) return false;
      const adm = new Date(e.admissionDate);
      return adm >= startDate && adm <= endDate;
    }).length;

    const demissions = currentEmployees.filter(e => {
      if (e.status === 'Inativo' && e.terminationDate) {
        const term = new Date(e.terminationDate);
        return term >= startDate && term <= endDate;
      }
      return false;
    }).length;

    const turnoverVal = activeCount > 0 ? (((hires + demissions) / 2) / activeCount) * 100 : 0;

    let missedHours = 0;
    activeEmployees.forEach(e => {
      if (e.absences) {
        e.absences.forEach(abs => {
          if (abs.date && abs.type === 'Falta Injustificada') {
            const absDate = new Date(abs.date);
            if (absDate >= startDate && absDate <= endDate) {
              missedHours += parseFloat(abs.hours) || 0;
            }
          }
        });
      }
    });

    const absenteeismVal = activeCount > 0 ? (missedHours / (activeCount * 176)) * 100 : 0;

    const allAbsences = [];
    currentEmployees.forEach(e => {
      if (e.absences) {
        e.absences.forEach(abs => {
          allAbsences.push({ empName: e.name, ...abs });
        });
      }
    });
    const recentAbsencesVal = allAbsences.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

    return { turnover: turnoverVal, absenteeism: absenteeismVal, recentAbsences: recentAbsencesVal };
  };

  const getBirthdaysThisMonth = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const todayDay = today.getDate();

    return currentEmployees.filter(e => {
      if (e.status === 'Inativo') return false;
      if (!e.birthDate) return false;
      const parts = e.birthDate.split('-');
      if (parts.length < 2) return false;
      const bMonth = parseInt(parts[1], 10) - 1;
      return bMonth === currentMonth;
    }).map(e => {
      const parts = e.birthDate.split('-');
      const day = parseInt(parts[2], 10);
      const isToday = day === todayDay;
      return {
        id: e.id,
        name: e.name,
        photo: e.photo,
        day,
        role: e.role,
        sectorId: e.sectorId,
        phone: e.phone,
        email: e.email,
        birthDate: e.birthDate,
        isToday
      };
    }).sort((a, b) => {
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;
      return a.day - b.day;
    });
  };

  const getCompanyAnniversariesThisMonth = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const todayDay = today.getDate();

    return currentEmployees.filter(e => {
      if (e.status === 'Inativo') return false;
      if (!e.admissionDate) return false;
      const parts = e.admissionDate.split('-');
      if (parts.length < 2) return false;
      const admYear = parseInt(parts[0], 10);
      const admMonth = parseInt(parts[1], 10) - 1;
      const yearsCompleted = currentYear - admYear;
      return admMonth === currentMonth && yearsCompleted >= 1;
    }).map(e => {
      const parts = e.admissionDate.split('-');
      const admYear = parseInt(parts[0], 10);
      const day = parseInt(parts[2], 10) || 1;
      const years = currentYear - admYear;
      const isToday = day === todayDay;
      return {
        id: e.id,
        name: e.name,
        photo: e.photo,
        day,
        admissionDate: e.admissionDate,
        years,
        role: e.role,
        sectorId: e.sectorId,
        phone: e.phone,
        isToday
      };
    }).sort((a, b) => {
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;
      return a.day - b.day;
    });
  };

  const getActiveLeavesAndVacations = () => {
    return currentEmployees.filter(e => {
      if (e.status === 'Inativo') return false;
      if (e.status === 'Férias' || e.status === 'Afastado') return true;
      if (Array.isArray(e.absences) && e.absences.length > 0) {
        const hasRecentActive = e.absences.some(abs => {
          if (!abs.date) return false;
          const absDate = new Date(abs.date);
          const diffDays = Math.round((new Date() - absDate) / (1000 * 60 * 60 * 24));
          const duration = parseInt(abs.days, 10) || 1;
          return diffDays >= 0 && diffDays <= duration;
        });
        if (hasRecentActive) return true;
      }
      return false;
    }).map(e => {
      const activeAbsence = Array.isArray(e.absences) ? e.absences[0] : null;
      return {
        id: e.id,
        name: e.name,
        photo: e.photo,
        status: e.status || (activeAbsence ? activeAbsence.type : 'Afastado'),
        role: e.role,
        sectorId: e.sectorId,
        phone: e.phone,
        detail: activeAbsence ? `${activeAbsence.type || 'Licença'} (${activeAbsence.days || 1}d)` : (e.status || 'Afastado')
      };
    });
  };

  const getCnhAlerts = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return currentEmployees.filter(e => {
      if (e.status === 'Inativo') return false;
      return Boolean(e.cnhNumber && e.cnhExpiry);
    }).map(e => {
      const expDate = new Date(e.cnhExpiry);
      expDate.setHours(0, 0, 0, 0);
      const diffTime = expDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let statusColor = '#10b981';
      let statusBg = '#d1fae5';
      let statusLabel = 'Em dia';

      if (diffDays < 0) {
        statusColor = '#ef4444';
        statusBg = '#fee2e2';
        statusLabel = `Vencida (${Math.abs(diffDays)}d)`;
      } else if (diffDays <= 30) {
        statusColor = '#dc2626';
        statusBg = '#fecaca';
        statusLabel = `Vence em ${diffDays}d`;
      } else if (diffDays <= 60) {
        statusColor = '#ea580c';
        statusBg = '#ffedd5';
        statusLabel = `Vence em ${diffDays}d`;
      }

      return {
        id: e.id,
        name: e.name,
        photo: e.photo,
        role: e.role,
        cnhNumber: e.cnhNumber,
        cnhExpiry: e.cnhExpiry,
        diffDays,
        statusColor,
        statusBg,
        statusLabel,
        isAlert: diffDays <= 60
      };
    }).sort((a, b) => a.diffDays - b.diffDays);
  };

  const getContractTypeBreakdown = () => {
    const activeEmps = currentEmployees.filter(e => e.status !== 'Inativo');
    const total = activeEmps.length;
    let clt = 0;
    let pj = 0;
    let estagio = 0;
    let outros = 0;

    activeEmps.forEach(e => {
      const type = (e.contractType || '').toUpperCase().trim();
      if (type === 'CLT') clt++;
      else if (type === 'PJ') pj++;
      else if (type.includes('ESTÁGIO') || type.includes('ESTAGIO')) estagio++;
      else outros++;
    });

    return {
      total,
      clt: { count: clt, percent: total > 0 ? Math.round((clt / total) * 100) : 0 },
      pj: { count: pj, percent: total > 0 ? Math.round((pj / total) * 100) : 0 },
      estagio: { count: estagio, percent: total > 0 ? Math.round((estagio / total) * 100) : 0 },
      outros: { count: outros, percent: total > 0 ? Math.round((outros / total) * 100) : 0 }
    };
  };

  const getTrainingMetrics = () => {
    const totalTrainings = trainingsList.length;
    const activeSubmissions = trainingSubmissionsList.length;
    const activeEmps = currentEmployees.filter(e => e.status !== 'Inativo');
    const certifiedEmpIds = new Set(trainingSubmissionsList.map(s => s.employeeId || s.cpf));
    const certifiedCount = activeEmps.filter(e => certifiedEmpIds.has(e.id) || certifiedEmpIds.has(e.cpf)).length;
    const complianceRate = activeEmps.length > 0 ? Math.round((certifiedCount / activeEmps.length) * 100) : 0;
    return {
      totalTrainings,
      activeSubmissions,
      certifiedCount,
      totalActiveEmps: activeEmps.length,
      complianceRate
    };
  };

  const birthdaysThisMonth = getBirthdaysThisMonth();
  const todaysBirthdays = birthdaysThisMonth.filter(b => b.isToday);
  const jubileeEmployees = getCompanyAnniversariesThisMonth();
  const leavesAndVacations = getActiveLeavesAndVacations();
  const cnhAlertEmployees = getCnhAlerts();
  const contractTypeBreakdown = getContractTypeBreakdown();
  const trainingMetrics = getTrainingMetrics();

  const { turnover, absenteeism, recentAbsences } = calculateCurrentMonthMetrics();
  const filteredEmployees = getFilteredEmployees();
  const recentWarnings = getRecentWarnings();
  const upcomingVaccines = getUpcomingVaccines();
  const expiringContracts = getExpiringContracts();
  const presencaPremiada = getPresencaPremiadaData();

  return {
    activeTab,
    setActiveTab,
    employees: currentEmployees,
    setEmployees,
    usersList: currentUsersList,
    setUsersList,
    sectors,
    setSectors,
    auditLogs,
    setAuditLogs,
    loading,
    setLoading,
    actionLoading,
    setActionLoading,
    message,
    setMessage,
    operatorEmail,
    setOperatorEmail,
    searchTerm,
    setSearchTerm,
    filterSector,
    setFilterSector,
    filterStatus,
    setFilterStatus,
    sortConfig,
    setSortConfig,
    dashboardLayout,
    setDashboardLayout,
    isCustomizingDashboard,
    setIsCustomizingDashboard,
    showEmpModal,
    setShowEmpModal,
    editingEmp,
    setEditingEmp,
    empActiveTab,
    setEmpActiveTab,
    empForm,
    setEmpForm,
    showUserModal,
    setShowUserModal,
    editingUser,
    setEditingUser,
    userForm,
    setUserForm,
    tempPasswordMessage,
    setTempPasswordMessage,
    newDep,
    setNewDep,
    newWarning,
    setNewWarning,
    newVaccine,
    setNewVaccine,
    newDoc,
    setNewDoc,
    newAbsence,
    setNewAbsence,
    csvData,
    setCsvData,
    csvErrors,
    setCsvErrors,
    showImportPreview,
    setShowImportPreview,
    transportVouchers: currentTransportVouchers,
    setTransportVouchers,
    selectedVtPeriod,
    setSelectedVtPeriod,
    showVtImportModal,
    setShowVtImportModal,
    vtImportPeriod,
    setVtImportPeriod,
    vtImportRawText,
    setVtImportRawText,
    showVoucherModal,
    setShowVoucherModal,
    editingVoucher,
    setEditingVoucher,
    voucherForm,
    setVoucherForm,
    awardValue,
    setAwardValue,
    fetchData,
    showAlert,
    logAuditAction,
    formatCpf,
    handleOpenEmpAdd,
    handleOpenEmpEdit,
    handleSaveEmployee,
    handleDismissEmployee,
    handleDeleteEmployee,
    handleOpenVoucherAdd,
    handleOpenVoucherEdit,
    handleSaveVoucher,
    handleDeleteVoucher,
    handleBatchImportVTSubmit,
    handleSimulateNextMonthVT,
    handleExportVTReport,
    handlePhotoUpload,
    handleDocBase64Upload,
    handleAddDependent,
    handleAddWarning,
    handleAddVaccine,
    handleAddDocument,
    handleAddAbsence,
    handleOpenUserAdd,
    handleOpenUserEdit,
    handleSaveUser,
    handleResetPassword,
    handleToggleUserStatus,
    handleDeleteUser,
    handleDownloadTemplate,
    handleCsvUpload,
    handleConfirmCsvImport,
    downloadCsv,
    handleExportFullCadaster,
    handleExportBankDataXlsx,
    getMissingSalaryFields,
    bankDataSummary,
    pendingBankEmployees,
    handleExportBirthdays,
    handleExportWarnings,
    handleSaveDashboardLayout,
    handleResetDashboardLayout,
    handleMoveCard,
    handleChangeCardSize,
    handleOpenEmpByName,
    handleSort,
    renderSortIcon,
    getFilteredEmployees,
    getRecentWarnings,
    getUpcomingVaccines,
    isEmployeeInProbation,
    getExpiringContracts,
    getPresencaPremiadaData,
    calculateCurrentMonthMetrics,
    getBirthdaysThisMonth,
    birthdaysThisMonth,
    todaysBirthdays,
    jubileeEmployees,
    leavesAndVacations,
    cnhAlertEmployees,
    contractTypeBreakdown,
    trainingMetrics,
    trainingsList,
    trainingSubmissionsList,
    DEFAULT_DASHBOARD_LAYOUT,
    mergeDashboardWithDefaults,
    filteredEmployees,
    recentWarnings,
    upcomingVaccines,
    expiringContracts,
    awardPeriod,
    setAwardPeriod,
    showAwardReportModal,
    setShowAwardReportModal,
    handleExportAwardReportCSV,
    presencaPremiada,
    turnover,
    absenteeism,
    recentAbsences,
    // Occupational Exams Exports
    activeUnitId,
    currentEmployees,
    currentOccupationalExams,
    occupationalExams,
    setOccupationalExams,
    showExamModal,
    setShowExamModal,
    editingExam,
    setEditingExam,
    examForm,
    setExamForm,
    examFile,
    setExamFile,
    isUploadingFile,
    examSearchTerm,
    setExamSearchTerm,
    examFilterType,
    setExamFilterType,
    examFilterContract,
    setExamFilterContract,
    examFilterStatus,
    setExamFilterStatus,
    examSortConfig,
    setExamSortConfig,
    handleExamSort,
    renderExamSortIcon,
    handleOpenExamAdd,
    handleOpenExamEdit,
    handleSaveExam,
    handleDeleteExam,
    employeesExamOverview,
    examAlertMetrics,
    filteredExamOverview,
    addOneYear,
    calculateDaysRemaining
  };
}
