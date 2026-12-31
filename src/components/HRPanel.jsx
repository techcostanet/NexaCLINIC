import React, { useState, useEffect } from 'react';
import { dbService, authService } from '../firebase';
import { 
  Users, UserPlus, Shield, Lock, Unlock, Edit2, Trash2, Plus, X, 
  Search, FileText, UploadCloud, Download, Calendar, ShieldAlert,
  CheckCircle2, AlertTriangle, Eye, Award, Check, UserCheck, HelpCircle,
  Gift, Bus, ArrowUp, ArrowDown, ArrowUpDown, Move, Settings, Save, 
  RotateCcw, ChevronLeft, ChevronRight, Maximize2, Minimize2, Trophy, Printer, Clock,
  AlignJustify, Table, LayoutGrid, Phone, Mail, ExternalLink, Stethoscope, Activity, FileCheck,
  GraduationCap, Car, Sparkles, MessageCircle, FileSpreadsheet, Utensils, SlidersHorizontal
} from 'lucide-react';

import { useHRLogic, DEFAULT_DASHBOARD_LAYOUT } from './HR/hooks/useHRLogic';
import AwardReportModal from './HR/AwardReportModal';
import BirthdayMuralModal from './HR/BirthdayMuralModal';
import PayslipsTab from './HR/PayslipsTab';
import HRReportsModal from './HRReportsModal';
import TrainingsTab from './HR/TrainingsTab';
import MealDeductionsTab from './HR/MealDeductionsTab';
import PortalFieldsSelectorModal from './HR/PortalFieldsSelectorModal';
import OccupationalExamsTab from './common/OccupationalExamsTab';
import { STANDARD_ROLES, STANDARD_SECTORS, normalizeSingleWord, normalizeSectorName } from '../data/hrConstants';
import { getEmployeeTrainingHistory } from '../services/firebase/hrService';
import { getPortalUpdateFieldsConfig } from '../services/firebase/mealService';
import { DEFAULT_PORTAL_UPDATE_FIELDS, resolvePortalFieldsForUnit } from '../utils/portalUpdateFieldsConfig';
import CertificateView from './training/CertificateView';
import ModuleHeader from './common/ModuleHeader';
import {
  SICOOB_DOC_TYPES,
  SICOOB_ADDRESS_TYPES,
  SICOOB_STREET_TYPES,
  SICOOB_UFS,
  formatSicoobOptionLabel
} from '../utils/sicoobSalaryAccountOptions';

export const formatDateBR = (dateVal) => {
  if (!dateVal) return '-';
  if (typeof dateVal === 'string') {
    const cleanStr = dateVal.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(cleanStr)) {
      const [year, month, day] = cleanStr.substring(0, 10).split('-');
      return `${day}/${month}/${year}`;
    }
  }
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('pt-BR');
};

export const formatCurrencyBR = (val) => {
  if (val === null || val === undefined || val === '') return 'R$ 0,00';
  const num = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^\d.-]/g, '').replace(',', '.')) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

export const formatNumberBR = (val, decimals = 2) => {
  if (val === null || val === undefined || val === '') return '0,00';
  const num = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^\d.-]/g, '').replace(',', '.')) || 0;
  return num.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

export default function HRPanel({ currentUser, isReportsOpen, setIsReportsOpen }) {
  const logic = useHRLogic(currentUser);
  const [vtEmpSearch, setVtEmpSearch] = useState('');
  const [empViewingCert, setEmpViewingCert] = useState(null);
  const {
    activeTab,
    setActiveTab,
    employees,
    setEmployees,
    usersList,
    setUsersList,
    sectors,
    setSectors,
    auditLogs,
    setAuditLogs,
    trainingsList,
    trainingSubmissionsList,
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
    transportVouchers,
    setTransportVouchers,
    selectedVtPeriod,
    setSelectedVtPeriod,
    handleSimulateNextMonthVT,
    handleExportVTReport,
    showVoucherModal,
    setShowVoucherModal,
    editingVoucher,
    setEditingVoucher,
    voucherForm,
    setVoucherForm,
    awardValue,
    setAwardValue,
    awardPeriod,
    setAwardPeriod,
    showAwardReportModal,
    setShowAwardReportModal,
    handleExportAwardReportCSV,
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
    getBirthdaysThisMonth,
    birthdaysThisMonth,
    todaysBirthdays,
    jubileeEmployees,
    leavesAndVacations,
    cnhAlertEmployees,
    contractTypeBreakdown,
    trainingMetrics,
    filteredEmployees,
    recentWarnings,
    upcomingVaccines,
    expiringContracts,
    presencaPremiada,
    turnover,
    absenteeism,
    recentAbsences,
    // Occupational Exams
    activeUnitId,
    currentEmployees,
    currentOccupationalExams,
    occupationalExams,
    setOccupationalExams,
    examAlertMetrics,
    addOneYear,
    calculateDaysRemaining
  } = logic;

  // View Mode: 'compact' (Padrão) | 'normal' | 'cards'
  const [employeeViewMode, setEmployeeViewMode] = useState('compact');
  const [showBirthdayMuralModal, setShowBirthdayMuralModal] = useState(false);
  const [showPendingBankModal, setShowPendingBankModal] = useState(false);
  const [showPortalFieldsModal, setShowPortalFieldsModal] = useState(false);
  const [portalFieldsConfig, setPortalFieldsConfig] = useState({
    defaultFields: DEFAULT_PORTAL_UPDATE_FIELDS,
    byUnit: {}
  });
  const [pendingBankSearch, setPendingBankSearch] = useState('');
  const [pendingBankSector, setPendingBankSector] = useState('');
  const [copiedPendingList, setCopiedPendingList] = useState(false);
  const [pendingExamAdd, setPendingExamAdd] = useState(null);

  useEffect(() => {
    getPortalUpdateFieldsConfig()
      .then((cfg) => {
        if (cfg) setPortalFieldsConfig(cfg);
      })
      .catch(() => {});
  }, []);

  const activePortalFieldsCount = resolvePortalFieldsForUnit(portalFieldsConfig, activeUnitId).length;
  const triggerOpenExamAdd = (target = null) => {
    setActiveTab('exams');
    setPendingExamAdd({ employee: target, nonce: Date.now() });
  };

  return (
    <div style={styles.container}>
      {/* Header Oficial Padronizado */}
      <ModuleHeader
        icon={Users}
        title=".HR"
        subtitle="Gestão estratégica de pessoas, controle de vale-transporte, exames ocupacionais, treinamentos e conformidade trabalhista."
        gradient="linear-gradient(135deg, #6366f1, #4f46e5)"
        dotColor="#6366f1"
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button 
              type="button"
              onClick={handleOpenEmpAdd}
              style={styles.primaryHeroBtn}
            >
              <UserPlus size={16} />
              <span>Colaborador</span>
            </button>
          </div>
        }
      />

      {/* Primary Tabs */}
      <div style={styles.tabsWrapper}>
        <button onClick={() => setActiveTab('dashboard')} style={{ ...styles.tabBtn, ...(activeTab === 'dashboard' ? styles.tabBtnActive : {}) }}>
          Painel de Controle
        </button>
        <button onClick={() => setActiveTab('employees')} style={{ ...styles.tabBtn, ...(activeTab === 'employees' ? styles.tabBtnActive : {}) }}>
          <Users size={16} /> Funcionários ({employees.filter(e => e.status !== 'Inativo').length})
        </button>
        <button onClick={() => setActiveTab('payroll')} style={{ ...styles.tabBtn, ...(activeTab === 'payroll' ? styles.tabBtnActive : {}) }}>
          <FileSpreadsheet size={16} /> Folha
        </button>
        <button onClick={() => setActiveTab('exams')} style={{ ...styles.tabBtn, ...(activeTab === 'exams' ? styles.tabBtnActive : {}) }}>
          <Stethoscope size={16} /> Exames
          {examAlertMetrics.totalPendingOrAlert > 0 && (
            <span style={{ 
              backgroundColor: examAlertMetrics.expired > 0 ? '#ef4444' : '#f59e0b', 
              color: '#fff', 
              fontSize: '0.7rem', 
              padding: '0.1rem 0.45rem', 
              borderRadius: '10px', 
              fontWeight: '700',
              marginLeft: '0.35rem'
            }}>
              {examAlertMetrics.totalPendingOrAlert}
            </span>
          )}
        </button>
        <button onClick={() => setActiveTab('trainings')} style={{ ...styles.tabBtn, ...(activeTab === 'trainings' ? styles.tabBtnActive : {}) }}>
          <GraduationCap size={16} /> Treinamentos
        </button>
        <button onClick={() => setActiveTab('transport')} style={{ ...styles.tabBtn, ...(activeTab === 'transport' ? styles.tabBtnActive : {}) }}>
          <Bus size={16} /> Vale-Transporte
        </button>
        <button onClick={() => setActiveTab('meals')} style={{ ...styles.tabBtn, ...(activeTab === 'meals' ? styles.tabBtnActive : {}) }}>
          <Utensils size={16} /> Marmitas
        </button>
        <button onClick={() => setActiveTab('audit')} style={{ ...styles.tabBtn, ...(activeTab === 'audit' ? styles.tabBtnActive : {}) }}>
          Auditoria
        </button>
      </div>

      {/* Message feedback */}
      {message.text && (
        <div style={{ ...styles.alert, backgroundColor: `var(--${message.type}-light)`, border: `1px solid var(--${message.type}-color)` }}>
          <ShieldAlert size={18} color={`var(--${message.type}-color)`} />
          <span style={{ color: `var(--${message.type}-color)`, fontWeight: '600' }}>{message.text}</span>
        </div>
      )}

      {loading ? (
        <div style={styles.loadingBox}>Carregando módulo de RH...</div>
      ) : (
        <>
          {/* TAB 1: Dashboard / KPIs */}
          {activeTab === 'dashboard' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Header Bar with Layout Customization Controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.75rem 1rem', borderRadius: '8px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
                <div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    📊 Painel de Controle Operacional
                  </h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>
                    Reorganize e altere o tamanho das caixas conforme sua necessidade de gestão. Padrão inicial em tamanho pequeno.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                    onClick={() => setIsCustomizingDashboard(!isCustomizingDashboard)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.45rem 0.85rem',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      backgroundColor: isCustomizingDashboard ? '#ec4899' : 'var(--bg-body)',
                      color: isCustomizingDashboard ? '#fff' : 'var(--text-primary)',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <Settings size={15} /> {isCustomizingDashboard ? 'Concluir Organização' : '⚙️ Organizar Caixas'}
                  </button>
                  {isCustomizingDashboard && (
                    <>
                      <button 
                        onClick={() => handleSaveDashboardLayout(dashboardLayout)}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.45rem 0.85rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '600', backgroundColor: '#10b981', color: '#fff', border: 'none', cursor: 'pointer' }}
                      >
                        <Save size={15} /> Salvar Layout
                      </button>
                      <button 
                        onClick={handleResetDashboardLayout}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.45rem 0.85rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '600', backgroundColor: 'var(--bg-body)', color: '#ef4444', border: '1px solid var(--border-color)', cursor: 'pointer' }}
                      >
                        <RotateCcw size={15} /> Restaurar Padrão
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Banner Comemorativo de Aniversariantes do Dia */}
              {todaysBirthdays && todaysBirthdays.length > 0 && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.9rem 1.25rem',
                  borderRadius: '12px',
                  background: 'linear-gradient(90deg, #fdf2f8 0%, #fce7f3 100%)',
                  border: '1px solid #fbcfe8',
                  boxShadow: '0 4px 12px rgba(236, 72, 153, 0.12)',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: '#ec4899',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 8px rgba(236, 72, 153, 0.3)'
                    }}>
                      <Gift size={22} />
                    </div>
                    <div>
                      <strong style={{ color: '#9d174d', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        🎉 {todaysBirthdays.length === 1 ? 'Aniversariante do Dia!' : `${todaysBirthdays.length} Aniversariantes do Dia!`}
                      </strong>
                      <div style={{ fontSize: '0.82rem', color: '#be185d', marginTop: '0.15rem' }}>
                        Hoje é dia de festa para <strong>{todaysBirthdays.map(b => b.name).join(', ')}</strong>! Deseje felicitações e celebre com a equipe!
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      onClick={() => setShowBirthdayMuralModal(true)}
                      style={{
                        padding: '0.45rem 0.9rem',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        borderRadius: '8px',
                        backgroundColor: '#ec4899',
                        color: '#ffffff',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        boxShadow: '0 2px 6px rgba(236, 72, 153, 0.25)'
                      }}
                    >
                      <Sparkles size={14} /> Ver Mural Completo
                    </button>
                  </div>
                </div>
              )}

              {/* Dynamic Grid Container */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '1.25rem',
                alignItems: 'stretch'
              }}>
                {dashboardLayout.map((card, index) => {
                  const getSpanStyle = (sz) => {
                    if (sz === 'full') return { gridColumn: '1 / -1' };
                    if (sz === 'large') return { gridColumn: 'span 3' };
                    if (sz === 'medium') return { gridColumn: 'span 2' };
                    if (sz === 'compact') return { gridColumn: 'span 1', minHeight: '110px' };
                    return { gridColumn: 'span 1' }; // default small
                  };

                  return (
                    <div 
                      key={card.id} 
                      style={{
                        ...getSpanStyle(card.size),
                        position: 'relative',
                        borderRadius: '12px',
                        backgroundColor: 'var(--bg-card)',
                        border: isCustomizingDashboard ? '2px dashed #ec4899' : '1px solid var(--border-color)',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                        padding: '1.15rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {/* Controls overlay in customizing mode */}
                      {isCustomizingDashboard && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(236,72,153,0.08)', padding: '0.4rem 0.6rem', borderRadius: '8px', marginBottom: '0.75rem', fontSize: '0.75rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <button disabled={index === 0} onClick={() => handleMoveCard(index, -1)} style={{ border: 'none', background: 'none', cursor: 'pointer', opacity: index === 0 ? 0.3 : 1 }} title="Mover para esquerda/cima"><ChevronLeft size={16} /></button>
                            <button disabled={index === dashboardLayout.length - 1} onClick={() => handleMoveCard(index, 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', opacity: index === dashboardLayout.length - 1 ? 0.3 : 1 }} title="Mover para direita/baixo"><ChevronRight size={16} /></button>
                            <span style={{ fontWeight: '700', color: '#ec4899' }}>Pos. {index + 1}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span style={{ fontWeight: '600' }}>Tamanho:</span>
                            <select value={card.size || 'small'} onChange={e => handleChangeCardSize(card.id, e.target.value)} style={{ fontSize: '0.75rem', padding: '0.2rem 0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: '#fff', fontWeight: '600' }}>
                              <option value="compact">Compacto (1 Col Métrico)</option>
                              <option value="small">Pequeno (1 Col Padrão)</option>
                              <option value="medium">Médio (2 Colunas)</option>
                              <option value="large">Grande (3 Colunas)</option>
                              <option value="full">Largura Total (Linha Inteira)</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {/* Card Content Renderers */}
                      {card.id === 'total_employees' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={styles.kpiLabel}>Colaboradores</span>
                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(236,72,153,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Users size={17} color="#ec4899" />
                            </div>
                          </div>
                          <div>
                            <span style={{ ...styles.kpiVal, color: '#ec4899' }}>{employees.filter(e => e.status !== 'Inativo').length}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.2rem' }}>
                              Colaboradores ativos ({employees.length} no banco)
                            </span>
                          </div>
                        </div>
                      )}

                      {card.id === 'turnover' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={styles.kpiLabel}>Turnover</span>
                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <RotateCcw size={17} color="#10b981" />
                            </div>
                          </div>
                          <div>
                            <span style={{ ...styles.kpiVal, color: '#10b981' }}>{formatNumberBR(turnover)}%</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.2rem' }}>
                              Rotatividade mensal de equipe
                            </span>
                          </div>
                        </div>
                      )}

                      {card.id === 'absenteeism' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={styles.kpiLabel}>Absenteísmo</span>
                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Clock size={17} color="#3b82f6" />
                            </div>
                          </div>
                          <div>
                            <span style={{ ...styles.kpiVal, color: '#3b82f6' }}>{formatNumberBR(absenteeism)}%</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.2rem' }}>
                              Taxa de faltas e ausências
                            </span>
                          </div>
                        </div>
                      )}

                      {card.id === 'exams_kpi' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={styles.kpiLabel}>Exames</span>
                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(2,132,199,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Stethoscope size={17} color="#0284c7" />
                            </div>
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                              <span style={{ ...styles.kpiVal, color: '#0284c7' }}>{examAlertMetrics.total}</span>
                              {examAlertMetrics.expired > 0 && (
                                <span style={{ fontSize: '0.8rem', color: '#ef4444', fontWeight: '700' }}>
                                  ({examAlertMetrics.expired} vencidos)
                                </span>
                              )}
                            </div>
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: '#fef3c7', color: '#d97706', fontWeight: '700' }}>
                                30d: {examAlertMetrics.upTo30}
                              </span>
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: '#ffedd5', color: '#ea580c', fontWeight: '700' }}>
                                14d: {examAlertMetrics.upTo14}
                              </span>
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: '#fecaca', color: '#dc2626', fontWeight: '700' }}>
                                7d: {examAlertMetrics.upTo7}
                              </span>
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: '#d1fae5', color: '#10b981', fontWeight: '700' }}>
                                Em dia: {examAlertMetrics.upToDate}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {card.id === 'warnings_kpi' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={styles.kpiLabel}>Advertências</span>
                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <ShieldAlert size={17} color="#ef4444" />
                            </div>
                          </div>
                          <div>
                            <span style={{ ...styles.kpiVal, color: '#ef4444' }}>{recentWarnings.length}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.2rem' }}>
                              Ocorrências registradas
                            </span>
                          </div>
                        </div>
                      )}

                      {card.id === 'experience_kpi' && (() => {
                        const baseList = currentEmployees && currentEmployees.length > 0 ? currentEmployees : employees;
                        const nowMs = Date.now();
                        const probationList = (baseList || [])
                          .filter(e => isEmployeeInProbation(e))
                          .map(e => {
                            let daysElapsed = null;
                            if (e.admissionDate) {
                              const adm = new Date(e.admissionDate);
                              if (!isNaN(adm.getTime())) {
                                daysElapsed = Math.max(0, Math.floor((nowMs - adm.getTime()) / (1000 * 60 * 60 * 24)));
                              }
                            }
                            const daysRemaining = daysElapsed !== null ? 90 - daysElapsed : null;
                            return { ...e, daysElapsed, daysRemaining };
                          })
                          .sort((a, b) => {
                            if (a.daysElapsed === null && b.daysElapsed === null) return (a.name || '').localeCompare(b.name || '');
                            if (a.daysElapsed === null) return 1;
                            if (b.daysElapsed === null) return -1;
                            return b.daysElapsed - a.daysElapsed;
                          });

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '0.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                                <span style={styles.kpiLabel}>Experiência</span>
                                <span style={{ fontSize: '1.15rem', fontWeight: '800', color: '#f59e0b' }}>
                                  ({probationList.length})
                                </span>
                              </div>
                              <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <UserCheck size={17} color="#f59e0b" />
                              </div>
                            </div>

                            <div style={{ ...styles.listWrapper, maxHeight: '190px', overflowY: 'auto', paddingRight: '4px' }}>
                              {probationList.length === 0 ? (
                                <p style={styles.noDataMini}>Nenhum colaborador em período de experiência.</p>
                              ) : (
                                probationList.map((emp, idx) => {
                                  const isUrgent = emp.daysRemaining !== null && emp.daysRemaining <= 15;
                                  return (
                                    <div key={emp.id || idx} style={styles.listItem}>
                                      <div style={{ minWidth: 0, flex: 1 }}>
                                        <strong
                                          onClick={() => handleOpenEmpEdit(emp)}
                                          style={{ color: '#ec4899', cursor: 'pointer', textDecoration: 'underline', display: 'block', fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                          title={`Abrir ficha de ${emp.name}`}
                                        >
                                          {emp.name}
                                        </strong>
                                        <span style={styles.listSubText}>
                                          {emp.role || 'Colaborador'}
                                          {emp.admissionDate ? ` • Adm: ${formatDateBR(emp.admissionDate)}` : ''}
                                        </span>
                                      </div>
                                      <span
                                        style={{
                                          ...styles.listBadge,
                                          backgroundColor: isUrgent ? '#fee2e2' : '#fef3c7',
                                          color: isUrgent ? '#b91c1c' : '#b45309',
                                          whiteSpace: 'nowrap'
                                        }}
                                        title={emp.daysRemaining !== null
                                          ? (emp.daysRemaining >= 0 ? `Faltam ${emp.daysRemaining} dia(s) para 90d` : `Passou ${Math.abs(emp.daysRemaining)} dia(s) de 90d`)
                                          : 'Contrato de Experiência'}
                                      >
                                        {emp.daysElapsed !== null ? `${emp.daysElapsed} dias` : 'Experiência'}
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {card.id === 'trainings_kpi' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={styles.kpiLabel}>Treinamentos</span>
                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <GraduationCap size={17} color="#6366f1" />
                            </div>
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
                              <span style={{ ...styles.kpiVal, color: '#6366f1' }}>{trainingMetrics?.complianceRate || 0}%</span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>conformidade</span>
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.2rem' }}>
                              {trainingMetrics?.certifiedCount || 0} de {trainingMetrics?.totalActiveEmps || 0} colaboradores capacitados
                            </span>
                          </div>
                          <button
                            onClick={() => setActiveTab('trainings')}
                            style={{
                              marginTop: '0.35rem',
                              border: 'none',
                              background: 'none',
                              color: '#6366f1',
                              fontSize: '0.72rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              padding: 0
                            }}
                          >
                            Catálogo de NRs <ExternalLink size={11} />
                          </button>
                        </div>
                      )}

                      {card.id === 'birthdays' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 0.5rem 0' }}>
                              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#db2777', fontSize: '0.9rem', margin: 0, fontWeight: '800' }}>
                                <Gift size={16} /> 🎂 Aniversariantes ({birthdaysThisMonth.length})
                              </h3>
                              <button
                                onClick={() => setShowBirthdayMuralModal(true)}
                                style={{
                                  border: 'none',
                                  background: 'none',
                                  color: '#db2777',
                                  fontSize: '0.75rem',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.2rem'
                                }}
                                title="Abrir Mural Festivo de Aniversários"
                              >
                                Mural <ExternalLink size={12} />
                              </button>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '270px', overflowY: 'auto', paddingRight: '4px' }}>
                              {birthdaysThisMonth.length === 0 ? (
                                <p style={styles.noDataMini}>Sem aniversariantes este mês.</p>
                              ) : (
                                birthdaysThisMonth.map((b, idx) => (
                                  <div 
                                    key={b.id || idx} 
                                    onClick={() => handleOpenEmpByName(b.id || b.name)} 
                                    style={{ 
                                      display: 'flex', 
                                      alignItems: 'center', 
                                      justifyContent: 'space-between',
                                      padding: '0.4rem 0.55rem', 
                                      borderRadius: '8px', 
                                      backgroundColor: b.isToday ? 'rgba(253, 242, 248, 0.9)' : 'var(--bg-body)', 
                                      cursor: 'pointer', 
                                      border: b.isToday ? '2px solid #ec4899' : '1px solid var(--border-color)',
                                      boxShadow: b.isToday ? '0 2px 8px rgba(236,72,153,0.15)' : 'none',
                                      transition: 'all 0.15s ease'
                                    }} 
                                    title={`Clique para abrir a ficha de ${b.name}`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: 1 }}>
                                      <div style={{ 
                                        width: '32px', 
                                        height: '32px', 
                                        borderRadius: '50%', 
                                        backgroundColor: b.isToday ? '#ec4899' : '#fdf2f8', 
                                        color: b.isToday ? '#ffffff' : '#db2777',
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center', 
                                        fontWeight: '800', 
                                        fontSize: '0.75rem', 
                                        overflow: 'hidden',
                                        flexShrink: 0,
                                        boxShadow: b.isToday ? '0 2px 6px rgba(236,72,153,0.3)' : 'none'
                                      }}>
                                        {b.photo ? <img src={b.photo} alt={b.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : b.name.substring(0, 2).toUpperCase()}
                                      </div>
                                      <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                          <span style={{ fontWeight: '700', fontSize: '0.82rem', color: b.isToday ? '#be185d' : '#db2777', textDecoration: 'underline', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {b.name}
                                          </span>
                                          {b.isToday && (
                                            <span style={{ fontSize: '0.68rem', backgroundColor: '#ec4899', color: '#fff', padding: '0.1rem 0.35rem', borderRadius: '8px', fontWeight: '800' }}>
                                              🎉 Hoje!
                                            </span>
                                          )}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          Dia {b.day} • {b.role || 'Geral'}
                                        </div>
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginLeft: '0.5rem', flexShrink: 0 }}>
                                      {b.phone && (
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const cleanPhone = b.phone.replace(/\D/g, '');
                                            const fullPhone = cleanPhone.length === 10 || cleanPhone.length === 11 ? `55${cleanPhone}` : cleanPhone;
                                            const msg = `Olá ${b.name}! 🎉 Em nome de toda a equipe da clínica, desejamos a você um Feliz Aniversário! Muita saúde, paz e realizações neste novo ciclo! 🎂✨`;
                                            window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`, '_blank');
                                          }}
                                          style={{
                                            border: 'none',
                                            backgroundColor: '#25D366',
                                            color: '#ffffff',
                                            borderRadius: '6px',
                                            padding: '0.2rem 0.45rem',
                                            fontSize: '0.68rem',
                                            fontWeight: '700',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.2rem',
                                            boxShadow: '0 2px 4px rgba(37,211,102,0.2)'
                                          }}
                                          title="Felicitar no WhatsApp"
                                        >
                                          <MessageCircle size={12} /> WhatsApp
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.4rem' }}>
                            <button
                              onClick={() => setShowBirthdayMuralModal(true)}
                              style={{
                                padding: '0.3rem 0.65rem',
                                fontSize: '0.75rem',
                                fontWeight: '700',
                                backgroundColor: '#fdf2f8',
                                color: '#db2777',
                                border: '1px solid #fbcfe8',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.3rem'
                              }}
                            >
                              <Gift size={13} /> Mural Festivo ({birthdaysThisMonth.length})
                            </button>
                          </div>
                        </div>
                      )}

                      {card.id === 'jubilee' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 0.5rem 0' }}>
                              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#b45309', fontSize: '0.9rem', margin: 0, fontWeight: '800' }}>
                                <Award size={16} /> 🎖️ Jubileu ({jubileeEmployees?.length || 0})
                              </h3>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Tempo de Casa</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '270px', overflowY: 'auto', paddingRight: '4px' }}>
                              {!jubileeEmployees || jubileeEmployees.length === 0 ? (
                                <p style={styles.noDataMini}>Nenhum colaborador completando ano de casa neste mês.</p>
                              ) : (
                                jubileeEmployees.map((j, idx) => (
                                  <div 
                                    key={j.id || idx} 
                                    onClick={() => handleOpenEmpByName(j.id || j.name)} 
                                    style={{ 
                                      display: 'flex', 
                                      alignItems: 'center', 
                                      justifyContent: 'space-between',
                                      padding: '0.4rem 0.55rem', 
                                      borderRadius: '8px', 
                                      backgroundColor: 'var(--bg-body)', 
                                      cursor: 'pointer', 
                                      border: '1px solid var(--border-color)' 
                                    }} 
                                    title={`Clique para abrir a ficha de ${j.name}`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: 1 }}>
                                      <div style={{ 
                                        width: '32px', 
                                        height: '32px', 
                                        borderRadius: '50%', 
                                        backgroundColor: '#fef3c7', 
                                        color: '#b45309',
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center', 
                                        fontWeight: '800', 
                                        fontSize: '0.75rem', 
                                        overflow: 'hidden',
                                        flexShrink: 0 
                                      }}>
                                        {j.photo ? <img src={j.photo} alt={j.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : j.name.substring(0, 2).toUpperCase()}
                                      </div>
                                      <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ fontWeight: '700', fontSize: '0.82rem', color: '#b45309', textDecoration: 'underline', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {j.name}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          Admissão: {formatDateBR(j.admissionDate)} • {j.role || 'Geral'}
                                        </div>
                                      </div>
                                    </div>
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '8px', backgroundColor: '#fef3c7', color: '#92400e', fontWeight: '800', fontSize: '0.75rem', whiteSpace: 'nowrap', border: '1px solid #fde68a' }}>
                                      🏅 {j.years} {j.years === 1 ? 'Ano' : 'Anos'}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {card.id === 'warnings_list' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <h3 style={{ fontSize: '0.9rem', margin: '0 0 0.5rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '800' }}>
                            <ShieldAlert size={16} color="#ef4444" /> ⚠️ Advertências ({recentWarnings.length})
                          </h3>
                          <div style={{ ...styles.listWrapper, maxHeight: '250px', overflowY: 'auto', paddingRight: '4px', marginTop: '0.2rem' }}>
                            {recentWarnings.length === 0 ? (
                              <p style={styles.noDataMini}>Nenhuma advertência recente.</p>
                            ) : (
                              recentWarnings.map((w, idx) => (
                                <div key={idx} style={styles.listItem}>
                                  <div>
                                    <strong onClick={() => handleOpenEmpByName(w.empName)} style={{ color: '#ec4899', cursor: 'pointer', textDecoration: 'underline' }} title={`Abrir ficha de ${w.empName}`}>{w.empName}</strong> - {w.motive}
                                    <span style={styles.listSubText}>{w.text}</span>
                                  </div>
                                  <span style={styles.listBadge}>{formatDateBR(w.date)}</span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}

                      {card.id === 'exams_alerts_list' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                              <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '700' }}>
                                <Stethoscope size={16} color="#0284c7" /> 🩺 Exames ASO
                              </h3>
                              <button 
                                onClick={() => setActiveTab('exams')}
                                style={{ border: 'none', background: 'none', color: '#0284c7', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                              >
                                Ver todos <ExternalLink size={12} />
                              </button>
                            </div>

                            {/* Alert status ribbon */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.35rem', marginBottom: '0.5rem' }}>
                              <div style={{ backgroundColor: '#fee2e2', padding: '0.35rem 0.45rem', borderRadius: '6px', textAlign: 'center' }}>
                                <span style={{ fontSize: '0.68rem', color: '#991b1b', fontWeight: '700', display: 'block' }}>Vencidos</span>
                                <span style={{ fontSize: '0.95rem', color: '#ef4444', fontWeight: '800' }}>{examAlertMetrics.expired}</span>
                              </div>
                              <div style={{ backgroundColor: '#fecaca', padding: '0.35rem 0.45rem', borderRadius: '6px', textAlign: 'center' }}>
                                <span style={{ fontSize: '0.68rem', color: '#991b1b', fontWeight: '700', display: 'block' }}>7 Dias</span>
                                <span style={{ fontSize: '0.95rem', color: '#dc2626', fontWeight: '800' }}>{examAlertMetrics.upTo7}</span>
                              </div>
                              <div style={{ backgroundColor: '#ffedd5', padding: '0.35rem 0.45rem', borderRadius: '6px', textAlign: 'center' }}>
                                <span style={{ fontSize: '0.68rem', color: '#9a3412', fontWeight: '700', display: 'block' }}>14 Dias</span>
                                <span style={{ fontSize: '0.95rem', color: '#ea580c', fontWeight: '800' }}>{examAlertMetrics.upTo14}</span>
                              </div>
                              <div style={{ backgroundColor: '#fef3c7', padding: '0.35rem 0.45rem', borderRadius: '6px', textAlign: 'center' }}>
                                <span style={{ fontSize: '0.68rem', color: '#92400e', fontWeight: '700', display: 'block' }}>30 Dias</span>
                                <span style={{ fontSize: '0.95rem', color: '#d97706', fontWeight: '800' }}>{examAlertMetrics.upTo30}</span>
                              </div>
                            </div>

                            <div style={{ ...styles.listWrapper, maxHeight: '230px', overflowY: 'auto', paddingRight: '4px' }}>
                              {examAlertMetrics.urgentAlertsList.length === 0 ? (
                                <p style={styles.noDataMini}>Nenhum exame ASO vencido ou a vencer nos próximos 30 dias. Todos em dia!</p>
                              ) : (
                                examAlertMetrics.urgentAlertsList.map((item, idx) => (
                                  <div key={idx} style={{ ...styles.listItem, padding: '0.45rem 0.6rem' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                        <strong onClick={() => triggerOpenExamAdd(item)} style={{ color: '#0284c7', cursor: 'pointer', fontSize: '0.82rem' }} title="Clique para lançar novo ASO">{item.employeeName}</strong>
                                        <span style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem', borderRadius: '4px', backgroundColor: item.contractType === 'PJ' ? '#ede9fe' : '#e0f2fe', color: item.contractType === 'PJ' ? '#6d28d9' : '#0369a1', fontWeight: '700' }}>
                                          {item.contractType}
                                        </span>
                                      </div>
                                      <span style={styles.listSubText}>
                                        {item.role || 'Geral'} • Último: {item.lastExamDate ? formatDateBR(item.lastExamDate) : 'Sem ASO prévio'}
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                      <span style={{ ...styles.listBadge, backgroundColor: item.badgeBg, color: item.statusColor, fontWeight: '700' }}>
                                        {item.statusLabel}
                                      </span>
                                      <button 
                                        onClick={() => triggerOpenExamAdd(item)}
                                        style={{ border: 'none', backgroundColor: '#0284c7', color: '#fff', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                                        title="Registrar Renovação de ASO"
                                      >
                                        Lançar
                                      </button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                            <button
                              onClick={() => triggerOpenExamAdd(null)}
                              style={{
                                padding: '0.35rem 0.75rem',
                                fontSize: '0.75rem',
                                fontWeight: '700',
                                backgroundColor: '#0284c7',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem'
                              }}
                            >
                              <Plus size={13} /> Novo Exame ASO
                            </button>
                          </div>
                        </div>
                      )}

                      {card.id === 'vaccines_list' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <h3 style={{ fontSize: '0.9rem', margin: '0 0 0.5rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '800' }}>
                            💉 Vacinações ({upcomingVaccines.length})
                          </h3>
                          <div style={{ ...styles.listWrapper, maxHeight: '250px', overflowY: 'auto', paddingRight: '4px', marginTop: '0.2rem' }}>
                            {upcomingVaccines.length === 0 ? (
                              <p style={styles.noDataMini}>Sem vacinas com validade próxima.</p>
                            ) : (
                              upcomingVaccines.map((v, idx) => (
                                <div key={idx} style={styles.listItem}>
                                  <div>
                                    <strong onClick={() => handleOpenEmpByName(v.empName)} style={{ color: '#ec4899', cursor: 'pointer', textDecoration: 'underline' }} title={`Abrir ficha de ${v.empName}`}>{v.empName}</strong> - {v.name}
                                    <span style={styles.listSubText}>Lote: {v.lot || '-'}</span>
                                  </div>
                                  <span style={{ ...styles.listBadge, backgroundColor: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                                    Vence: {formatDateBR(v.expiryDate)}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}

                      {card.id === 'absences_list' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <h3 style={{ fontSize: '0.9rem', margin: '0 0 0.5rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '800' }}>
                            <Calendar size={16} /> 📅 Ausências ({recentAbsences.length})
                          </h3>
                          <div style={{ ...styles.listWrapper, maxHeight: '250px', overflowY: 'auto', paddingRight: '4px', marginTop: '0.2rem' }}>
                            {recentAbsences.length === 0 ? (
                              <p style={styles.noDataMini}>Nenhuma ausência registrada.</p>
                            ) : (
                              recentAbsences.map((abs, idx) => (
                                <div key={idx} style={styles.listItem}>
                                  <div>
                                    <strong onClick={() => handleOpenEmpByName(abs.empName)} style={{ color: '#ec4899', cursor: 'pointer', textDecoration: 'underline' }} title={`Abrir ficha de ${abs.empName}`}>{abs.empName}</strong> - {abs.type} ({abs.days !== undefined ? `${abs.days} dia(s)` : `${abs.hours}h`})
                                    <span style={styles.listSubText}>{abs.motive || 'Sem observação'}</span>
                                  </div>
                                  <span style={{ 
                                    ...styles.listBadge, 
                                    backgroundColor: abs.type === 'Falta Injustificada' ? '#fee2e2' : '#f1f5f9',
                                    color: abs.type === 'Falta Injustificada' ? '#991b1b' : '#475569' 
                                  }}>
                                    {formatDateBR(abs.date)}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}

                      {card.id === 'expiring_contracts' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <h3 style={{ fontSize: '0.9rem', margin: '0 0 0.5rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '800' }}>
                            <Clock size={16} /> ⏳ Contratos ({expiringContracts.length})
                          </h3>
                          <div style={{ ...styles.listWrapper, maxHeight: '250px', overflowY: 'auto', paddingRight: '4px', marginTop: '0.2rem' }}>
                            {expiringContracts.length === 0 ? (
                              <p style={styles.noDataMini}>Nenhum contrato em experiência no período.</p>
                            ) : (
                              expiringContracts.map((e, idx) => {
                                const target = e.expTargetDate ? e.expTargetDate : new Date(new Date(e.admissionDate).getTime() + 90 * 24 * 60 * 60 * 1000);
                                const daysElapsed = e.admissionDate ? Math.max(0, Math.floor((Date.now() - new Date(e.admissionDate).getTime()) / (1000 * 60 * 60 * 24))) : null;
                                return (
                                  <div key={idx} style={styles.listItem}>
                                    <div>
                                      <strong onClick={() => handleOpenEmpEdit(e)} style={{ color: '#ec4899', cursor: 'pointer', textDecoration: 'underline' }} title={`Abrir ficha de ${e.name}`}>{e.name}</strong>
                                      <span style={styles.listSubText}>{e.role} {e.expStageLabel ? `• ${e.expStageLabel}` : ''}</span>
                                    </div>
                                    <span style={{ ...styles.listBadge, backgroundColor: '#fef3c7', color: '#d97706' }}>
                                      {daysElapsed !== null ? `${daysElapsed}d • ` : ''}Vence: {formatDateBR(target)}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}

                      {card.id === 'presenca_premiada' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.25rem' }}>
                              <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '700' }}>
                                <Trophy size={16} color="#10b981" /> 🏆 Assiduidade
                              </h3>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                <span style={{ fontSize: '0.7rem', fontWeight: '600' }}>Prêmio: R$</span>
                                <input 
                                  type="number" 
                                  value={awardValue} 
                                  onChange={e => setAwardValue(Math.max(0, parseFloat(e.target.value) || 0))}
                                  style={{ width: '55px', padding: '0.1rem 0.2rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                />
                              </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', backgroundColor: '#f8fafc', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
                              <span style={{ color: '#10b981', fontWeight: '700' }}>🏆 Ganhadores: {presencaPremiada.eligible.length}</span>
                              <span style={{ color: '#ef4444', fontWeight: '700' }}>🚫 Excluídos: {presencaPremiada.disqualified.length}</span>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: '100px', overflowY: 'auto' }}>
                              {presencaPremiada.eligible.length === 0 ? (
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '0.5rem 0' }}>
                                  Nenhum colaborador elegível (&gt;90d CLT sem faltas).
                                </div>
                              ) : (
                                presencaPremiada.eligible.map(emp => (
                                  <div key={emp.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', padding: '0.2rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(16,185,129,0.06)' }}>
                                    <span onClick={() => handleOpenEmpEdit(emp)} style={{ fontWeight: '600', color: 'var(--text-primary)', cursor: 'pointer' }}>
                                      {emp.name}
                                    </span>
                                    <span style={{ fontWeight: '700', color: '#10b981' }}>+{formatCurrencyBR(awardValue)}</span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => setShowAwardReportModal(true)}
                            style={{
                              marginTop: '0.5rem',
                              padding: '0.35rem 0.6rem',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              backgroundColor: '#10b981',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.35rem',
                              transition: 'filter 0.15s ease'
                            }}
                          >
                            <Printer size={13} /> Relatório & Impressão de Ganhadores
                          </button>
                        </div>
                      )}

                      {card.id === 'leaves_vacations' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 0.5rem 0' }}>
                              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#0369a1', fontSize: '0.9rem', margin: 0, fontWeight: '800' }}>
                                <Calendar size={16} /> 🏖️ Afastamentos ({leavesAndVacations?.length || 0})
                              </h3>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Férias e Licenças</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '270px', overflowY: 'auto', paddingRight: '4px' }}>
                              {!leavesAndVacations || leavesAndVacations.length === 0 ? (
                                <p style={styles.noDataMini}>Nenhum colaborador em férias ou afastamento no momento.</p>
                              ) : (
                                leavesAndVacations.map((lv, idx) => (
                                  <div 
                                    key={lv.id || idx} 
                                    onClick={() => handleOpenEmpByName(lv.id || lv.name)} 
                                    style={{ 
                                      display: 'flex', 
                                      alignItems: 'center', 
                                      justifyContent: 'space-between',
                                      padding: '0.4rem 0.55rem', 
                                      borderRadius: '8px', 
                                      backgroundColor: 'var(--bg-body)', 
                                      cursor: 'pointer', 
                                      border: '1px solid var(--border-color)' 
                                    }} 
                                    title={`Clique para abrir a ficha de ${lv.name}`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: 1 }}>
                                      <div style={{ 
                                        width: '32px', 
                                        height: '32px', 
                                        borderRadius: '50%', 
                                        backgroundColor: lv.status === 'Férias' ? '#dcfce7' : '#ffedd5', 
                                        color: lv.status === 'Férias' ? '#15803d' : '#c2410c',
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center', 
                                        fontWeight: '800', 
                                        fontSize: '0.75rem', 
                                        overflow: 'hidden',
                                        flexShrink: 0 
                                      }}>
                                        {lv.photo ? <img src={lv.photo} alt={lv.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : lv.name.substring(0, 2).toUpperCase()}
                                      </div>
                                      <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ fontWeight: '700', fontSize: '0.82rem', color: 'var(--text-primary)', textDecoration: 'underline', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {lv.name}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {lv.role || 'Geral'} • {lv.detail || lv.status}
                                        </div>
                                      </div>
                                    </div>
                                    <span style={{ 
                                      padding: '0.2rem 0.55rem', 
                                      borderRadius: '6px', 
                                      backgroundColor: lv.status === 'Férias' ? '#dcfce7' : '#ffedd5', 
                                      color: lv.status === 'Férias' ? '#15803d' : '#c2410c', 
                                      fontWeight: '700', 
                                      fontSize: '0.72rem',
                                      whiteSpace: 'nowrap'
                                    }}>
                                      {lv.status}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {card.id === 'cnh_alerts' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 0.5rem 0' }}>
                              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#c2410c', fontSize: '0.9rem', margin: 0, fontWeight: '800' }}>
                                <Car size={16} /> 🚗 Habilitações ({cnhAlertEmployees?.length || 0})
                              </h3>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Condutores</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '270px', overflowY: 'auto', paddingRight: '4px' }}>
                              {!cnhAlertEmployees || cnhAlertEmployees.length === 0 ? (
                                <p style={styles.noDataMini}>Todas as habilitações cadastradas estão em dia.</p>
                              ) : (
                                cnhAlertEmployees.map((cnh, idx) => (
                                  <div 
                                    key={cnh.id || idx} 
                                    onClick={() => handleOpenEmpByName(cnh.id || cnh.name)} 
                                    style={{ 
                                      display: 'flex', 
                                      alignItems: 'center', 
                                      justifyContent: 'space-between',
                                      padding: '0.4rem 0.55rem', 
                                      borderRadius: '8px', 
                                      backgroundColor: 'var(--bg-body)', 
                                      cursor: 'pointer', 
                                      border: '1px solid var(--border-color)' 
                                    }} 
                                    title={`Clique para abrir a ficha de ${cnh.name}`}
                                  >
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                      <div style={{ fontWeight: '700', fontSize: '0.82rem', color: 'var(--text-primary)', textDecoration: 'underline', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {cnh.name}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {cnh.role || 'Motorista'} • CNH: {cnh.cnhNumber}
                                      </div>
                                    </div>
                                    <span style={{ 
                                      padding: '0.2rem 0.55rem', 
                                      borderRadius: '6px', 
                                      backgroundColor: cnh.statusBg, 
                                      color: cnh.statusColor, 
                                      fontWeight: '700', 
                                      fontSize: '0.72rem',
                                      whiteSpace: 'nowrap'
                                    }}>
                                      {cnh.statusLabel}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {card.id === 'contract_types' && (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 0.5rem 0' }}>
                              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#4f46e5', fontSize: '0.9rem', margin: 0, fontWeight: '800' }}>
                                <Users size={16} /> 👥 Vínculos ({contractTypeBreakdown?.total || 0})
                              </h3>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Regimes Contratuais</span>
                            </div>

                            {/* Barra de distribuição proporcional */}
                            <div style={{ width: '100%', height: '8px', borderRadius: '4px', backgroundColor: '#e2e8f0', display: 'flex', overflow: 'hidden', margin: '0.4rem 0 0.65rem 0' }}>
                              <div style={{ width: `${contractTypeBreakdown?.clt?.percent || 0}%`, backgroundColor: '#3b82f6' }} title={`CLT: ${contractTypeBreakdown?.clt?.count || 0}`} />
                              <div style={{ width: `${contractTypeBreakdown?.pj?.percent || 0}%`, backgroundColor: '#8b5cf6' }} title={`PJ: ${contractTypeBreakdown?.pj?.count || 0}`} />
                              <div style={{ width: `${contractTypeBreakdown?.estagio?.percent || 0}%`, backgroundColor: '#f59e0b' }} title={`Estágio: ${contractTypeBreakdown?.estagio?.count || 0}`} />
                              <div style={{ width: `${contractTypeBreakdown?.outros?.percent || 0}%`, backgroundColor: '#10b981' }} title={`Outros: ${contractTypeBreakdown?.outros?.count || 0}`} />
                            </div>

                            {/* Mini cards de regimes */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.4rem' }}>
                              <div style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#1d4ed8' }}>CLT</span>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#1d4ed8' }}>{contractTypeBreakdown?.clt?.percent || 0}%</span>
                                </div>
                                <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#1e40af' }}>{contractTypeBreakdown?.clt?.count || 0}</span>
                              </div>

                              <div style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#6d28d9' }}>PJ</span>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#6d28d9' }}>{contractTypeBreakdown?.pj?.percent || 0}%</span>
                                </div>
                                <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#5b21b6' }}>{contractTypeBreakdown?.pj?.count || 0}</span>
                              </div>

                              <div style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', backgroundColor: '#fffbeb', border: '1px solid #fde68a' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#b45309' }}>Estágio</span>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#b45309' }}>{contractTypeBreakdown?.estagio?.percent || 0}%</span>
                                </div>
                                <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#92400e' }}>{contractTypeBreakdown?.estagio?.count || 0}</span>
                              </div>

                              <div style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#047857' }}>Outros</span>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#047857' }}>{contractTypeBreakdown?.outros?.percent || 0}%</span>
                                </div>
                                <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#065f46' }}>{contractTypeBreakdown?.outros?.count || 0}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: Vale-Transporte */}
          {activeTab === 'transport' && (() => {
            const currentVtList = transportVouchers.filter(v => (v.period || '2026-08') === (selectedVtPeriod || '2026-08'));
            const totalPrevisto = currentVtList.reduce((acc, curr) => acc + (parseFloat(curr.expectedValue || curr.totalValue || ((curr.dailyCost || 0) * (curr.daysCount || 22))) || 0), 0);
            const totalSaldo = currentVtList.reduce((acc, curr) => acc + (parseFloat(curr.currentBalance) || 0), 0);
            const totalRecarga = currentVtList.reduce((acc, curr) => acc + (parseFloat(curr.rechargeNeeded) > 0 ? parseFloat(curr.rechargeNeeded) : 0), 0);
            const totalDescontoFolha = currentVtList.reduce((acc, curr) => {
              const emp = employees.find(e => e.id === curr.employeeId || (e.name && e.name.trim().toLowerCase() === (curr.employeeName || '').trim().toLowerCase()));
              const sal = emp ? parseFloat(emp.salary) || 2500 : 2500;
              const maxDiscount = sal * 0.06;
              const cost = parseFloat(curr.expectedValue || curr.totalValue) || 0;
              return acc + Math.min(maxDiscount, cost);
            }, 0);

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Bus size={20} style={{ color: '#ec4899' }} /> Gestão de Vale-Transporte
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Controle de itinerários, recargas por período, regras de cartão e folha de pagamento.</p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {/* Period Selector */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--bg-card)', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>Período:</label>
                      <select
                        value={selectedVtPeriod || '2026-08'}
                        onChange={(e) => setSelectedVtPeriod(e.target.value)}
                        style={{ border: 'none', background: 'transparent', fontWeight: '700', color: 'var(--text-color)', cursor: 'pointer', outline: 'none' }}
                      >
                        {Array.from({ length: 24 }).map((_, i) => {
                          const d = new Date(2026, 0); // Start from Jan 2026
                          d.setMonth(d.getMonth() + i);
                          const val = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
                          const label = d.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
                          return <option key={val} value={val}>{label.charAt(0).toUpperCase() + label.slice(1)}</option>;
                        })}
                      </select>
                    </div>

                    <button
                      onClick={() => {
                        const [y, m] = (selectedVtPeriod || '2026-08').split('-');
                        let nextM = parseInt(m, 10) + 1;
                        let nextY = parseInt(y, 10);
                        if (nextM > 12) { nextM = 1; nextY++; }
                        handleSimulateNextMonthVT(`${nextY}-${nextM.toString().padStart(2, '0')}`);
                      }}
                      className="btn"
                      style={{ backgroundColor: '#8b5cf6', color: '#fff', fontSize: '0.85rem', padding: '0.5rem 0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem', borderRadius: '6px', fontWeight: '600' }}
                      title="Projetar recargas para o próximo mês com base no período selecionado"
                    >
                      ⚡ Projeção Próximo Mês
                    </button>

                    <button
                      onClick={handleExportVTReport}
                      className="btn"
                      style={{ backgroundColor: '#10b981', color: '#fff', fontSize: '0.85rem', padding: '0.5rem 0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem', borderRadius: '6px', fontWeight: '600' }}
                    >
                      <Download size={15} /> Exportar Relatório VT
                    </button>

                    <button onClick={handleOpenVoucherAdd} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', backgroundColor: '#ec4899' }}>
                      <Plus size={16} /> Novo Vale-Transporte
                    </button>
                  </div>
                </div>

                {/* VT Summary Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                  <div style={{ ...styles.kpiCard, borderLeftColor: '#ec4899', display: 'flex', flexDirection: 'column' }}>
                    <span style={styles.kpiLabel}>Beneficiários</span>
                    <span style={styles.kpiVal}>{currentVtList.length}</span>
                  </div>
                  <div style={{ ...styles.kpiCard, borderLeftColor: '#3b82f6', display: 'flex', flexDirection: 'column' }}>
                    <span style={styles.kpiLabel}>Previsto</span>
                    <span style={styles.kpiVal}>{formatCurrencyBR(totalPrevisto)}</span>
                  </div>
                  <div style={{ ...styles.kpiCard, borderLeftColor: '#10b981', display: 'flex', flexDirection: 'column' }}>
                    <span style={styles.kpiLabel}>Saldo</span>
                    <span style={styles.kpiVal}>{formatCurrencyBR(totalSaldo)}</span>
                  </div>
                  <div style={{ ...styles.kpiCard, borderLeftColor: '#ef4444', display: 'flex', flexDirection: 'column' }}>
                    <span style={styles.kpiLabel}>Recarga</span>
                    <span style={styles.kpiVal}>{formatCurrencyBR(totalRecarga)}</span>
                  </div>
                  <div style={{ ...styles.kpiCard, borderLeftColor: '#f59e0b', display: 'flex', flexDirection: 'column' }}>
                    <span style={styles.kpiLabel}>Desconto</span>
                    <span style={styles.kpiVal}>{formatCurrencyBR(totalDescontoFolha)}</span>
                  </div>
                </div>

                {/* Table Container */}
                <div style={{
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                  overflowX: 'auto'
                }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th>Colaborador</th>
                        <th>Cargo</th>
                        <th>Escala</th>
                        <th>Tarifa</th>
                        <th>Previsto</th>
                        <th>Saldo</th>
                        <th>Recarga</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentVtList.length === 0 ? (
                        <tr><td colSpan="9" style={styles.noDataCell}>Nenhum vale-transporte encontrado para {selectedVtPeriod}.</td></tr>
                      ) : (
                        currentVtList.map((v) => {
                          const emp = employees.find(e => e.id === v.employeeId || (e.name && e.name.trim().toLowerCase() === (v.employeeName || '').trim().toLowerCase()));
                          const empName = v.employeeName || (emp ? emp.name : 'Desconhecido');
                          const empRole = emp ? emp.role : 'Colaborador CLT';
                          const empSector = emp ? (sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId) : 'RH';
                          
                          const ida = parseFloat(v.idaCost) || 0;
                          const volta = parseFloat(v.voltaCost) || 0;
                          const daily = parseFloat(v.dailyCost) || (ida + volta);
                          const expected = parseFloat(v.expectedValue || v.totalValue || (daily * (v.daysCount || 22))) || 0;
                          const currentBal = parseFloat(v.currentBalance || 0);
                          const recharge = parseFloat(v.rechargeNeeded || 0);
                          const rawRecharge = v.rawRechargeNeeded !== undefined ? parseFloat(v.rawRechargeNeeded) : recharge;

                          // Highlight rules matching PDF
                          let highlightStyle = {};
                          let highlightBadge = null;

                          if (v.highlightType === 'orange' || (v.balancePrevious === 0 && currentBal === 0 && expected > 0)) {
                            highlightStyle = { backgroundColor: '#fff7ed' };
                            highlightBadge = (
                              <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.2rem 0.5rem', borderRadius: '12px', backgroundColor: '#ffedd5', color: '#c2410c', border: '1px solid #fed7aa' }}>
                                🟠 Rota Especial / Sem Saldo
                              </span>
                            );
                          } else if (v.highlightType === 'yellow' || rawRecharge < 0) {
                            highlightStyle = { backgroundColor: '#fefce8' };
                            highlightBadge = (
                              <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.2rem 0.5rem', borderRadius: '12px', backgroundColor: '#fef9c3', color: '#a16207', border: '1px solid #fef08a' }}>
                                🟡 Saldo Sobrando (Excedente)
                              </span>
                            );
                          } else if (v.highlightType === 'red' || currentBal < 0) {
                            highlightStyle = { backgroundColor: '#fef2f2' };
                            highlightBadge = (
                              <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.2rem 0.5rem', borderRadius: '12px', backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}>
                                🔴 Saldo Negativo / Ajustar
                              </span>
                            );
                          } else {
                            highlightBadge = (
                              <span style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.2rem 0.5rem', borderRadius: '12px', backgroundColor: '#f0fdf4', color: '#15803d' }}>
                                🟢 Recarga Normal
                              </span>
                            );
                          }

                          return (
                            <tr key={v.id} style={highlightStyle}>
                              <td style={{ fontWeight: '600', color: 'var(--text-color)' }}>
                                {empName}
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.route || 'Linha Urbana'}</div>
                              </td>
                              <td style={{ fontSize: '0.85rem' }}>{empRole} <span style={{ color: 'var(--text-muted)' }}>({empSector})</span></td>
                              <td style={{ fontWeight: '700', fontSize: '0.85rem' }}>{v.workSchedule || 'SEGUNDA A SÁBADO'}</td>
                              <td style={{ fontSize: '0.85rem' }}>
                                <div>Total: <strong>{formatCurrencyBR(daily)}</strong></div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ida: {formatCurrencyBR(ida)} | Volta: {formatCurrencyBR(volta)}</span>
                              </td>
                              <td style={{ color: '#3b82f6', fontWeight: '700' }}>{formatCurrencyBR(expected)}</td>
                              <td style={{ color: currentBal < 0 ? '#ef4444' : '#10b981', fontWeight: '700' }}>
                                {formatCurrencyBR(currentBal)}
                              </td>
                              <td style={{ color: recharge > 0 ? '#ef4444' : '#6b7280', fontWeight: '800', fontSize: '0.95rem' }}>
                                {formatCurrencyBR(recharge)}
                              </td>
                              <td>{highlightBadge}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                  <button onClick={() => handleOpenVoucherEdit(v)} style={styles.actionEditBtn}>
                                    Editar
                                  </button>
                                  <button onClick={() => handleDeleteVoucher(v.id)} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)' }}>
                                    Excluir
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
            );
          })()}

          {/* TAB 2: Employees Directory */}
          {activeTab === 'employees' && (() => {
            const getEmployeeTenure = (admissionDate) => {
              if (!admissionDate) return '';
              const start = new Date(admissionDate);
              if (isNaN(start.getTime())) return '';
              const now = new Date();
              const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
              if (diffMonths < 1) return '< 1m';
              if (diffMonths < 12) return `${diffMonths}m`;
              const years = Math.floor(diffMonths / 12);
              const remMonths = diffMonths % 12;
              return remMonths > 0 ? `${years}a ${remMonths}m` : `${years}a`;
            };

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={styles.filtersBar}>
                  <div style={styles.searchWrapper}>
                    <Search size={18} style={styles.searchIcon} />
                    <input 
                      type="text" 
                      placeholder="Pesquisar funcionário por nome ou CPF..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      style={styles.searchInput}
                    />
                  </div>

                  <div style={{ ...styles.selectsWrapper, display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={styles.filterSelect}>
                      <option value="active">Apenas Ativos ({employees.filter(e => e.status !== 'Inativo').length})</option>
                      <option value="inactive">Inativos / Demitidos ({employees.filter(e => e.status === 'Inativo').length})</option>
                      <option value="all">Todos os Registros ({employees.length})</option>
                    </select>

                    <select value={filterSector} onChange={e => setFilterSector(e.target.value)} style={styles.filterSelect}>
                      <option value="">Todos os Setores</option>
                      {(sectors && sectors.length > 0 ? sectors : STANDARD_SECTORS)
                        .map(s => ({ ...s, name: normalizeSectorName(s.name) }))
                        .filter((s, idx, arr) => arr.findIndex(x => x.name === s.name) === idx)
                        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                        .map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>

                    {/* View Mode Segmented Selector */}
                    <div style={{ display: 'inline-flex', alignItems: 'center', backgroundColor: 'var(--bg-body)', padding: '0.2rem', borderRadius: '8px', border: '1px solid var(--border-color)', gap: '0.2rem' }}>
                      <button 
                        type="button"
                        onClick={() => setEmployeeViewMode('compact')} 
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.35rem 0.65rem',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: '600',
                          border: 'none',
                          cursor: 'pointer',
                          backgroundColor: employeeViewMode === 'compact' ? '#ec4899' : 'transparent',
                          color: employeeViewMode === 'compact' ? '#fff' : 'var(--text-secondary)',
                          transition: 'all 0.15s ease'
                        }}
                        title="Visualização Compacta (Padrão)"
                      >
                        <AlignJustify size={14} /> Compacta
                      </button>
                      <button 
                        type="button"
                        onClick={() => setEmployeeViewMode('normal')} 
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.35rem 0.65rem',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: '600',
                          border: 'none',
                          cursor: 'pointer',
                          backgroundColor: employeeViewMode === 'normal' ? '#ec4899' : 'transparent',
                          color: employeeViewMode === 'normal' ? '#fff' : 'var(--text-secondary)',
                          transition: 'all 0.15s ease'
                        }}
                        title="Visualização Normal / Detalhada"
                      >
                        <Table size={14} /> Normal
                      </button>
                      <button 
                        type="button"
                        onClick={() => setEmployeeViewMode('cards')} 
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.35rem 0.65rem',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: '600',
                          border: 'none',
                          cursor: 'pointer',
                          backgroundColor: employeeViewMode === 'cards' ? '#ec4899' : 'transparent',
                          color: employeeViewMode === 'cards' ? '#fff' : 'var(--text-secondary)',
                          transition: 'all 0.15s ease'
                        }}
                        title="Visualização em Grade de Cards"
                      >
                        <LayoutGrid size={14} /> Cards
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setShowPendingBankModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.55rem 0.9rem',
                        borderRadius: '8px',
                        border: bankDataSummary.pending > 0 ? '1px solid #fcd34d' : '1px solid #86efac',
                        backgroundColor: bankDataSummary.pending > 0 ? '#fffbeb' : '#f0fdf4',
                        color: bankDataSummary.pending > 0 ? '#b45309' : '#15803d',
                        fontWeight: '700',
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                      title="Ver lista rápida de colaboradores que ainda não atualizaram os dados bancários"
                    >
                      <AlertTriangle size={15} /> Pendentes ({bankDataSummary.pending})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportBankDataXlsx(null)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.55rem 0.9rem',
                        borderRadius: '8px',
                        border: '1px solid #86efac',
                        backgroundColor: '#f0fdf4',
                        color: '#15803d',
                        fontWeight: '700',
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                      title={`Exportar planilha Sicoob Conta Salário Massiva + Dados Bancários em Excel (${bankDataSummary.updated}/${bankDataSummary.total} bancários preenchidos)`}
                    >
                      <FileSpreadsheet size={16} /> Bancários ({bankDataSummary.updated}/{bankDataSummary.total})
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPortalFieldsModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.55rem 0.9rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                        color: '#ffffff',
                        fontWeight: '700',
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(79, 70, 229, 0.22)'
                      }}
                      title="Escolher quais campos serão solicitados para atualização no Portal da Empresa"
                    >
                      <SlidersHorizontal size={15} /> Campos ({activePortalFieldsCount})
                    </button>
                  </div>
                </div>

                {/* 1. VIEW MODE: COMPACTA (PADRÃO) */}
                {employeeViewMode === 'compact' && (
                  <div style={styles.tableWrapper}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Nome">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Funcionário {renderSortIcon('name')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('cpf')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por CPF">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              CPF {renderSortIcon('cpf')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('role')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Cargo">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Cargo {renderSortIcon('role')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('contractType')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Contrato">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Contrato {renderSortIcon('contractType')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('admissionDate')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Admissão">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Admissão {renderSortIcon('admissionDate')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('warnings')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Pendências">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Pendências {renderSortIcon('warnings')}
                            </div>
                          </th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEmployees.length === 0 ? (
                          <tr>
                            <td colSpan="7" style={styles.noDataCell}>Nenhum funcionário cadastrado ou encontrado.</td>
                          </tr>
                        ) : (
                          filteredEmployees.map(emp => {
                            const warnCount = emp.warnings?.length || 0;
                            const docCount = emp.documents?.length || 0;
                            return (
                              <tr key={emp.id} style={{ height: '36px' }}>
                                <td onClick={() => handleOpenEmpEdit(emp)} style={{ cursor: 'pointer', padding: '0.35rem 0.5rem' }} title={`Clique para abrir a ficha de ${emp.name}`}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{ width: '26px', height: '26px', borderRadius: '50%', backgroundColor: '#fdf2f8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#db2777', overflow: 'hidden', fontSize: '0.65rem', flexShrink: 0 }}>
                                      {emp.photo ? (
                                        <img src={emp.photo} alt={emp.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                      ) : (
                                        emp.name.substring(0, 2).toUpperCase()
                                      )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                      <span style={{ fontWeight: '700', fontSize: '0.85rem', color: emp.status === 'Inativo' ? 'var(--text-muted)' : '#ec4899', textDecoration: 'underline' }}>{emp.name}</span>
                                      {emp.status === 'Inativo' && (
                                        <span style={{ fontSize: '0.6rem', padding: '0.05rem 0.3rem', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#dc2626', fontWeight: '700' }}>Inativo</span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem' }}>{emp.cpf}</td>
                                <td style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem' }}>
                                  <span style={{ fontWeight: '600' }}>{normalizeSingleWord(emp.role)}</span>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.35rem' }}>({normalizeSectorName(sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId)})</span>
                                </td>
                                <td style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem' }}>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '700', padding: '0.1rem 0.35rem', borderRadius: '4px', backgroundColor: emp.contractType === 'PJ' ? '#e0e7ff' : '#f1f5f9', color: emp.contractType === 'PJ' ? '#4338ca' : '#334155' }}>
                                    {emp.contractType || 'CLT'}
                                  </span>
                                </td>
                                <td style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem' }}>{formatDateBR(emp.admissionDate)}</td>
                                <td style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem' }}>
                                  {warnCount > 0 && <span style={{ ...styles.badgeCritical, marginRight: '0.25rem', fontSize: '0.65rem', padding: '0.1rem 0.3rem' }}>{warnCount} Adv</span>}
                                  {docCount > 0 && <span style={{ ...styles.badgeNormal, fontSize: '0.65rem', padding: '0.1rem 0.3rem' }}>{docCount} Docs</span>}
                                  {warnCount === 0 && docCount === 0 && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>-</span>}
                                </td>
                                <td style={{ padding: '0.35rem 0.5rem' }}>
                                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                                    <button onClick={() => handleOpenEmpEdit(emp)} style={{ ...styles.actionEditBtn, padding: '0.2rem 0.45rem', fontSize: '0.75rem' }} title="Abrir Ficha">Ficha</button>
                                    {emp.status !== 'Inativo' && (
                                      <button onClick={() => handleDismissEmployee(emp)} style={{ ...styles.actionEditBtn, padding: '0.2rem 0.45rem', fontSize: '0.75rem', color: '#d97706', borderColor: 'rgba(217,119,6,0.2)' }} title="Registrar Demissão">Demitir</button>
                                    )}
                                    <button onClick={() => handleDeleteEmployee(emp)} style={{ ...styles.actionEditBtn, padding: '0.2rem 0.45rem', fontSize: '0.75rem', color: 'var(--danger-color)', borderColor: 'rgba(239,68,68,0.2)' }} title="Excluir">Excluir</button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 2. VIEW MODE: NORMAL (DETALHADA) */}
                {employeeViewMode === 'normal' && (
                  <div style={styles.tableWrapper}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Nome">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Colaborador {renderSortIcon('name')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('cpf')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por CPF">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              CPF {renderSortIcon('cpf')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('role')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Cargo">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Cargo {renderSortIcon('role')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('salary')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Salário">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Salário {renderSortIcon('salary')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('admissionDate')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Admissão">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Admissão {renderSortIcon('admissionDate')}
                            </div>
                          </th>
                          <th onClick={() => handleSort('warnings')} style={{ cursor: 'pointer', userSelect: 'none' }} title="Clique para ordenar por Pendências">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              Conformidade {renderSortIcon('warnings')}
                            </div>
                          </th>
                          <th>Status</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEmployees.length === 0 ? (
                          <tr>
                            <td colSpan="8" style={styles.noDataCell}>Nenhum funcionário cadastrado ou encontrado.</td>
                          </tr>
                        ) : (
                          filteredEmployees.map(emp => {
                            const warnCount = emp.warnings?.length || 0;
                            const docCount = emp.documents?.length || 0;
                            const tenure = getEmployeeTenure(emp.admissionDate);

                            return (
                              <tr key={emp.id}>
                                <td onClick={() => handleOpenEmpEdit(emp)} style={{ cursor: 'pointer' }} title={`Clique para abrir a ficha de ${emp.name}`}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.4rem 0' }}>
                                    {emp.photo ? (
                                      <img src={emp.photo} alt={emp.name} style={styles.tablePhoto} />
                                    ) : (
                                      <div style={styles.tablePhotoPlaceholder}>{emp.name.charAt(0)}</div>
                                    )}
                                    <div>
                                      <div style={{ fontWeight: '700', color: emp.status === 'Inativo' ? 'var(--text-muted)' : '#ec4899', textDecoration: 'underline' }}>{emp.name}</div>
                                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{emp.email || emp.phone || 'Sem contato'}</div>
                                    </div>
                                  </div>
                                </td>
                                <td>{emp.cpf}</td>
                                <td>
                                  <div style={{ fontWeight: '600' }}>{normalizeSingleWord(emp.role)}</div>
                                  <span style={styles.categoryBadge}>{normalizeSectorName(sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId)}</span>
                                </td>
                                <td>
                                  <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{formatCurrencyBR(emp.salary)}</div>
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{emp.contractType || 'CLT'}</span>
                                </td>
                                <td>
                                  <div>{formatDateBR(emp.admissionDate)}</div>
                                  {tenure && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>({tenure})</span>}
                                </td>
                                <td>
                                  {warnCount > 0 && <span style={{ ...styles.badgeCritical, marginRight: '0.25rem' }}>{warnCount} Adv.</span>}
                                  {docCount > 0 && <span style={styles.badgeNormal}>{docCount} Docs</span>}
                                  {warnCount === 0 && docCount === 0 && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>OK</span>}
                                </td>
                                <td>
                                  <span style={{
                                    fontSize: '0.75rem',
                                    fontWeight: '700',
                                    padding: '0.2rem 0.5rem',
                                    borderRadius: '12px',
                                    backgroundColor: emp.status === 'Inativo' ? '#fee2e2' : '#f0fdf4',
                                    color: emp.status === 'Inativo' ? '#dc2626' : '#16a34a'
                                  }}>
                                    {emp.status === 'Inativo' ? 'Inativo' : 'Ativo'}
                                  </span>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                                    <button onClick={() => handleOpenEmpEdit(emp)} style={styles.actionEditBtn} title="Abrir Ficha">Ficha</button>
                                    {emp.status !== 'Inativo' && (
                                      <button onClick={() => handleDismissEmployee(emp)} style={{ ...styles.actionEditBtn, color: '#d97706', borderColor: 'rgba(217,119,6,0.2)' }} title="Registrar Demissão">Demitir</button>
                                    )}
                                    <button onClick={() => handleDeleteEmployee(emp)} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)', borderColor: 'rgba(239,68,68,0.2)' }} title="Excluir">Excluir</button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 3. VIEW MODE: CARDS (GRADE VISUAL) */}
                {employeeViewMode === 'cards' && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                    gap: '1.25rem'
                  }}>
                    {filteredEmployees.length === 0 ? (
                      <div style={{ ...styles.noDataCell, gridColumn: '1 / -1', padding: '2rem', textAlign: 'center' }}>
                        Nenhum funcionário cadastrado ou encontrado.
                      </div>
                    ) : (
                      filteredEmployees.map(emp => {
                        const warnCount = emp.warnings?.length || 0;
                        const docCount = emp.documents?.length || 0;
                        const vacCount = emp.vaccinations?.length || 0;
                        const tenure = getEmployeeTenure(emp.admissionDate);

                        return (
                          <div 
                            key={emp.id}
                            style={{
                              borderRadius: '12px',
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                              padding: '1.1rem',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              gap: '0.75rem',
                              transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                            }}
                          >
                            {/* Card Top: Badges */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: '700',
                                padding: '0.15rem 0.45rem',
                                borderRadius: '12px',
                                backgroundColor: emp.status === 'Inativo' ? '#fee2e2' : '#f0fdf4',
                                color: emp.status === 'Inativo' ? '#dc2626' : '#16a34a'
                              }}>
                                • {emp.status === 'Inativo' ? 'Inativo' : 'Ativo'}
                              </span>

                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: '700',
                                padding: '0.15rem 0.45rem',
                                borderRadius: '6px',
                                backgroundColor: emp.contractType === 'PJ' ? '#e0e7ff' : '#f1f5f9',
                                color: emp.contractType === 'PJ' ? '#4338ca' : '#475569'
                              }}>
                                {emp.contractType || 'CLT'}
                              </span>
                            </div>

                            {/* Card Center: Avatar & Info */}
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.4rem' }}>
                              <div style={{
                                width: '54px',
                                height: '54px',
                                borderRadius: '50%',
                                backgroundColor: '#fdf2f8',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 'bold',
                                color: '#db2777',
                                overflow: 'hidden',
                                fontSize: '1.2rem',
                                border: '2px solid #fbcfe8'
                              }}>
                                {emp.photo ? (
                                  <img src={emp.photo} alt={emp.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  emp.name.substring(0, 2).toUpperCase()
                                )}
                              </div>

                              <div>
                                <h3 
                                  onClick={() => handleOpenEmpEdit(emp)}
                                  style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700', color: '#ec4899', cursor: 'pointer', textDecoration: 'underline' }}
                                  title="Clique para abrir ficha"
                                >
                                  {emp.name}
                                </h3>
                                <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                                  {normalizeSingleWord(emp.role)}
                                </div>
                                <span style={{ ...styles.categoryBadge, marginTop: '0.25rem', display: 'inline-block' }}>
                                  {normalizeSectorName(sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId)}
                                </span>
                              </div>
                            </div>

                            {/* Card Key Metrics Grid */}
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: '0.4rem',
                              backgroundColor: 'var(--bg-body)',
                              padding: '0.5rem 0.6rem',
                              borderRadius: '8px',
                              fontSize: '0.75rem'
                            }}>
                              <div>
                                <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.68rem' }}>CPF</span>
                                <strong>{emp.cpf || '-'}</strong>
                              </div>
                              <div>
                                <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.68rem' }}>Salário</span>
                                <strong style={{ color: '#10b981' }}>{formatCurrencyBR(emp.salary)}</strong>
                              </div>
                              <div>
                                <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.68rem' }}>Admissão</span>
                                <strong>{formatDateBR(emp.admissionDate)}</strong>
                              </div>
                              <div>
                                <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.68rem' }}>Contato</span>
                                {emp.phone ? (
                                  <a href={`https://wa.me/55${emp.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" style={{ color: '#10b981', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                    <Phone size={11} /> {emp.phone}
                                  </a>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)' }}>-</span>
                                )}
                              </div>
                            </div>

                            {/* Badges / Pendências */}
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', minHeight: '22px' }}>
                              {warnCount > 0 && (
                                <span style={{ ...styles.badgeCritical, fontSize: '0.7rem', padding: '0.15rem 0.4rem' }}>
                                  ⚠️ {warnCount} Adv.
                                </span>
                              )}
                              {docCount > 0 && (
                                <span style={{ ...styles.badgeNormal, fontSize: '0.7rem', padding: '0.15rem 0.4rem' }}>
                                  📄 {docCount} Docs
                                </span>
                              )}
                              {vacCount > 0 && (
                                <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: '#e0f2fe', color: '#0369a1', fontWeight: '600' }}>
                                  💉 {vacCount} Vacinas
                                </span>
                              )}
                            </div>

                            {/* Card Footer Actions */}
                            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem' }}>
                              <button
                                onClick={() => handleOpenEmpEdit(emp)}
                                style={{
                                  flex: 1,
                                  padding: '0.4rem',
                                  fontSize: '0.8rem',
                                  fontWeight: '700',
                                  backgroundColor: '#ec4899',
                                  color: '#fff',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer'
                                }}
                              >
                                Ficha Completa
                              </button>
                              {emp.status !== 'Inativo' && (
                                <button
                                  onClick={() => handleDismissEmployee(emp)}
                                  style={{
                                    padding: '0.4rem 0.6rem',
                                    fontSize: '0.75rem',
                                    fontWeight: '600',
                                    backgroundColor: 'transparent',
                                    color: '#d97706',
                                    border: '1px solid rgba(217,119,6,0.3)',
                                    borderRadius: '6px',
                                    cursor: 'pointer'
                                  }}
                                  title="Demitir"
                                >
                                  Demitir
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteEmployee(emp)}
                                style={{
                                  padding: '0.4rem 0.6rem',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  backgroundColor: 'transparent',
                                  color: 'var(--danger-color)',
                                  border: '1px solid rgba(239,68,68,0.3)',
                                  borderRadius: '6px',
                                  cursor: 'pointer'
                                }}
                                title="Excluir"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB 3: Occupational Exams (ASO) */}
          {activeTab === 'exams' && (
            <OccupationalExamsTab
              employees={currentEmployees || employees}
              occupationalExams={currentOccupationalExams || occupationalExams}
              sectors={sectors}
              activeUnitId={activeUnitId || 'betim'}
              onRefreshExams={async () => {
                const updatedExams = await dbService.getOccupationalExams();
                setOccupationalExams(updatedExams || []);
              }}
              onOpenEmployee={handleOpenEmpByName}
              onNotify={showAlert}
              logAudit={logAuditAction}
              pendingExamRequest={pendingExamAdd}
              onConsumeExamRequest={() => setPendingExamAdd(null)}
            />
          )}

          {/* TAB: Folha de Pagamento / Youk */}
          {activeTab === 'payroll' && (
            <PayslipsTab employees={employees} currentUser={currentUser} />
          )}

          {/* TAB: Treinamentos */}
          {activeTab === 'trainings' && (
            <TrainingsTab currentUser={currentUser} />
          )}

          {/* TAB: Marmitas & Descontos em Folha */}
          {activeTab === 'meals' && (
            <MealDeductionsTab employees={employees} currentUser={currentUser} />
          )}

          {/* TAB 4: Audit Logs */}
          {activeTab === 'audit' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontWeight: '700' }}>Log de Auditoria de Governança</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Registra automaticamente alterações cruciais (LGPD / Segurança)</span>
              </div>

              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Operador</th>
                      <th>Ação</th>
                      <th>Histórico</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs
                      .sort((a, b) => new Date(b.date) - new Date(a.date))
                      .map(log => (
                        <tr key={log.id}>
                          <td>{new Date(log.date).toLocaleString('pt-BR')}</td>
                          <td style={{ fontWeight: '600' }}>
                            {log.operator === 'rh@clinica.com' ? 'Ana Carolina Cerqueira Gonzaga' : log.operator}
                          </td>
                          <td><span style={styles.categoryBadge}>{log.action}</span></td>
                          <td style={{ fontSize: '0.8rem', fontFamily: 'monospace', maxWidth: '350px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                            {log.details}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Employee Modal (Ficha Completa) */}
      {showEmpModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '850px', width: '95%' }}>
            <div style={styles.modalHeader}>
              <h2>{editingEmp ? `Ficha: ${empForm.name}` : 'Cadastrar Funcionário'}</h2>
              <button onClick={() => setShowEmpModal(false)} style={styles.modalCloseBtn}><X size={20} /></button>
            </div>
            
            {/* Modal Internal Tabs */}
            <div style={styles.wizardStepsBar}>
              <div onClick={() => setEmpActiveTab('pessoais')} style={{ ...styles.wizardStep, ...(empActiveTab === 'pessoais' ? styles.wizardStepActive : {}) }}>1. Pessoais</div>
              <div onClick={() => setEmpActiveTab('contato')} style={{ ...styles.wizardStep, ...(empActiveTab === 'contato' ? styles.wizardStepActive : {}) }}>2. Contato</div>
              <div onClick={() => setEmpActiveTab('profissionais')} style={{ ...styles.wizardStep, ...(empActiveTab === 'profissionais' ? styles.wizardStepActive : {}) }}>3. Contratos</div>
              <div onClick={() => setEmpActiveTab('bancarios')} style={{ ...styles.wizardStep, ...(empActiveTab === 'bancarios' ? styles.wizardStepActive : {}) }}>4. Bancários</div>
              <div onClick={() => setEmpActiveTab('dependentes')} style={{ ...styles.wizardStep, ...(empActiveTab === 'dependentes' ? styles.wizardStepActive : {}) }}>5. Dependentes ({empForm.dependents.length})</div>
              <div onClick={() => setEmpActiveTab('warnings')} style={{ ...styles.wizardStep, ...(empActiveTab === 'warnings' ? styles.wizardStepActive : {}) }}>6. Adv. ({empForm.warnings.length})</div>
              <div onClick={() => setEmpActiveTab('vaccines')} style={{ ...styles.wizardStep, ...(empActiveTab === 'vaccines' ? styles.wizardStepActive : {}) }}>7. Vacinas ({empForm.vaccinations.length})</div>
              <div onClick={() => setEmpActiveTab('documents')} style={{ ...styles.wizardStep, ...(empActiveTab === 'documents' ? styles.wizardStepActive : {}) }}>8. Arquivos ({empForm.documents.length})</div>
              <div onClick={() => setEmpActiveTab('absences')} style={{ ...styles.wizardStep, ...(empActiveTab === 'absences' ? styles.wizardStepActive : {}) }}>9. Ausências ({empForm.absences ? empForm.absences.length : 0})</div>
              <div onClick={() => setEmpActiveTab('trainings')} style={{ ...styles.wizardStep, ...(empActiveTab === 'trainings' ? styles.wizardStepActive : {}) }}>
                10. Treinamentos ({getEmployeeTrainingHistory(editingEmp || empForm, trainingSubmissionsList).length})
              </div>
            </div>

            <form onSubmit={handleSaveEmployee} style={styles.modalForm}>
              <div style={{ maxHeight: '55vh', overflowY: 'auto', padding: '0.25rem' }}>
                
                {/* SUBTAB 1: Pessoais */}
                {empActiveTab === 'pessoais' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {/* Photo Upload area */}
                    <div style={styles.photoUploadContainer}>
                      <div style={styles.photoPreviewWrapper}>
                        {empForm.photo ? (
                          <img src={empForm.photo} alt="Foto" style={styles.photoPreview} />
                        ) : (
                          <div style={styles.photoPlaceholder}><Users size={32} color="var(--text-muted)" /></div>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Foto de Crachá</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} id="emp-photo-upload" style={{ display: 'none' }} />
                        <label htmlFor="emp-photo-upload" className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', cursor: 'pointer', display: 'inline-block' }}>Carregar Imagem</label>
                        {empForm.photo && <button type="button" onClick={() => setEmpForm(f => ({ ...f, photo: '' }))} className="btn btn-danger" style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}>Remover</button>}
                      </div>
                    </div>

                    <div style={styles.formGrid}>
                      <div className="form-group">
                        <label>Nome *</label>
                        <input type="text" className="form-control" required value={empForm.name} onChange={e => setEmpForm({ ...empForm, name: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Matrícula</label>
                        <input type="text" className="form-control" placeholder="Ex: 5" value={empForm.registration || ''} onChange={e => setEmpForm({ ...empForm, registration: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>CPF *</label>
                        <input type="text" className="form-control" required value={empForm.cpf} onChange={e => setEmpForm({ ...empForm, cpf: formatCpf(e.target.value) })} />
                      </div>
                      <div className="form-group">
                        <label>Nascimento *</label>
                        <input type="date" className="form-control" required value={empForm.birthDate} onChange={e => setEmpForm({ ...empForm, birthDate: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Gênero</label>
                        <select className="form-control" value={empForm.gender} onChange={e => setEmpForm({ ...empForm, gender: e.target.value })}>
                          <option value="Feminino">Feminino</option>
                          <option value="Masculino">Masculino</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Documento</label>
                        <select className="form-control" value={empForm.docType || '1-CARTEIRA DE IDENTIDADE'} onChange={e => setEmpForm({ ...empForm, docType: e.target.value })}>
                          {SICOOB_DOC_TYPES.map(dt => (
                            <option key={dt} value={dt}>{formatSicoobOptionLabel(dt)}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>RG</label>
                        <input type="text" className="form-control" value={empForm.rg} onChange={e => setEmpForm({ ...empForm, rg: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Órgão</label>
                        <input type="text" className="form-control" placeholder="Ex: SSP" value={empForm.rgIssuer || ''} onChange={e => setEmpForm({ ...empForm, rgIssuer: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>UF</label>
                        <select className="form-control" value={empForm.rgUf || 'MG'} onChange={e => setEmpForm({ ...empForm, rgUf: e.target.value })}>
                          {SICOOB_UFS.map(uf => (
                            <option key={uf} value={uf}>{uf}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Emissão</label>
                        <input type="date" className="form-control" value={empForm.rgIssueDate || ''} onChange={e => setEmpForm({ ...empForm, rgIssueDate: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Mãe</label>
                        <input type="text" className="form-control" value={empForm.motherName} onChange={e => setEmpForm({ ...empForm, motherName: e.target.value })} />
                      </div>
                    </div>
                  </div>
                )}

                {/* SUBTAB 2: Contato */}
                {empActiveTab === 'contato' && (
                  <div style={styles.formGrid}>
                    <div className="form-group">
                      <label>Telefone</label>
                      <input type="text" className="form-control" placeholder="(00) 00000-0000" value={empForm.phone} onChange={e => setEmpForm({ ...empForm, phone: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>E-mail</label>
                      <input type="email" className="form-control" placeholder="nome@provedor.com" value={empForm.email} onChange={e => setEmpForm({ ...empForm, email: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>CEP</label>
                      <input type="text" className="form-control" placeholder="00000000" value={empForm.cep} onChange={e => setEmpForm({ ...empForm, cep: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Tipo</label>
                      <select className="form-control" value={empForm.addressType || '0-RESIDENCIAL'} onChange={e => setEmpForm({ ...empForm, addressType: e.target.value })}>
                        {SICOOB_ADDRESS_TYPES.map(t => (
                          <option key={t} value={t}>{formatSicoobOptionLabel(t)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Logradouro</label>
                      <select className="form-control" value={empForm.streetType || '33-RUA'} onChange={e => setEmpForm({ ...empForm, streetType: e.target.value })}>
                        {SICOOB_STREET_TYPES.map(st => (
                          <option key={st} value={st}>{formatSicoobOptionLabel(st)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <label>Endereço</label>
                      <input type="text" className="form-control" placeholder="Nome da rua, avenida..." value={empForm.address} onChange={e => setEmpForm({ ...empForm, address: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Número</label>
                      <input type="text" className="form-control" placeholder="Ex: 123" value={empForm.addressNumber || ''} onChange={e => setEmpForm({ ...empForm, addressNumber: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Complemento</label>
                      <input type="text" className="form-control" placeholder="Apto, bloco, casa..." value={empForm.addressComplement || ''} onChange={e => setEmpForm({ ...empForm, addressComplement: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Bairro</label>
                      <input type="text" className="form-control" placeholder="Ex: Centro" value={empForm.neighborhood || ''} onChange={e => setEmpForm({ ...empForm, neighborhood: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Cidade</label>
                      <input type="text" className="form-control" value={empForm.city} onChange={e => setEmpForm({ ...empForm, city: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>UF</label>
                      <select className="form-control" value={empForm.state || 'MG'} onChange={e => setEmpForm({ ...empForm, state: e.target.value })}>
                        {SICOOB_UFS.map(uf => (
                          <option key={uf} value={uf}>{uf}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* SUBTAB 3: Profissionais */}
                {empActiveTab === 'profissionais' && (
                  <div style={styles.formGrid}>
                    <div className="form-group">
                      <label>Cargo *</label>
                      <select 
                        className="form-control" 
                        required 
                        value={empForm.role ? normalizeSingleWord(empForm.role) : ''} 
                        onChange={e => setEmpForm({ ...empForm, role: e.target.value })}
                      >
                        <option value="">Selecione o cargo...</option>
                        {STANDARD_ROLES.map(r => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                        {empForm.role && !STANDARD_ROLES.includes(normalizeSingleWord(empForm.role)) && (
                          <option value={normalizeSingleWord(empForm.role)}>{normalizeSingleWord(empForm.role)}</option>
                        )}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Setor *</label>
                      <select 
                        className="form-control" 
                        required
                        value={(() => {
                          if (!empForm.sectorId) return '';
                          const activeList = (sectors && sectors.length > 0 ? sectors : STANDARD_SECTORS);
                          const matched = activeList.find(s => s.id === empForm.sectorId || s.name.toLowerCase() === empForm.sectorId.toLowerCase());
                          return matched ? matched.id : empForm.sectorId;
                        })()} 
                        onChange={e => setEmpForm({ ...empForm, sectorId: e.target.value })}
                      >
                        <option value="">Selecione o setor...</option>
                        {(sectors && sectors.length > 0 ? sectors : STANDARD_SECTORS)
                          .map(s => ({ ...s, name: normalizeSectorName(s.name) }))
                          .filter((s, idx, arr) => arr.findIndex(x => x.name === s.name) === idx)
                          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                          .map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        {empForm.sectorId && !(sectors || STANDARD_SECTORS).some(s => s.id === empForm.sectorId || s.name.toLowerCase() === empForm.sectorId.toLowerCase()) && (
                          <option value={empForm.sectorId}>{normalizeSectorName(empForm.sectorId)}</option>
                        )}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Admissão *</label>
                      <input type="date" className="form-control" required value={empForm.admissionDate} onChange={e => setEmpForm({ ...empForm, admissionDate: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Contrato</label>
                      <select className="form-control" value={empForm.contractType} onChange={e => setEmpForm({ ...empForm, contractType: e.target.value })}>
                        <option value="CLT">CLT</option>
                        <option value="PJ">PJ</option>
                        <option value="Experiência">Experiência (90 dias)</option>
                        <option value="Temporário">Temporário</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Status</label>
                      <select className="form-control" value={empForm.status || 'Ativo'} onChange={e => setEmpForm({ ...empForm, status: e.target.value })}>
                        <option value="Ativo">🟢 Ativo (Trabalhando)</option>
                        <option value="Afastado">🟡 Afastado</option>
                        <option value="Aguardando Ativação">🔵 Aguardando Ativação</option>
                        <option value="Inativo">🔴 Inativo / Demitido</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Departamento</label>
                      <input type="text" className="form-control" placeholder="Ex: Enfermagem" value={empForm.department || ''} onChange={e => setEmpForm({ ...empForm, department: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Empresa</label>
                      <input type="text" className="form-control" placeholder="Ex: DIALIZE BETIM SOLUCOES MEDICAS LTDA" value={empForm.company || ''} onChange={e => setEmpForm({ ...empForm, company: e.target.value })} />
                    </div>
                    {empForm.status === 'Inativo' && (
                      <div className="form-group">
                        <label>Desligamento</label>
                        <input type="date" className="form-control" value={empForm.terminationDate || ''} onChange={e => setEmpForm({ ...empForm, terminationDate: e.target.value })} />
                      </div>
                    )}
                    <div className="form-group">
                      <label>Salário</label>
                      <input type="number" className="form-control" value={empForm.salary} onChange={e => setEmpForm({ ...empForm, salary: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>CNH</label>
                      <input type="text" className="form-control" value={empForm.cnhNumber} onChange={e => setEmpForm({ ...empForm, cnhNumber: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Vencimento</label>
                      <input type="date" className="form-control" value={empForm.cnhExpiry} onChange={e => setEmpForm({ ...empForm, cnhExpiry: e.target.value })} />
                    </div>
                  </div>
                )}

                {/* SUBTAB 4: Bancários */}
                {empActiveTab === 'bancarios' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      padding: '0.75rem 1rem',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid var(--border-color)'
                    }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                          Consolidado Bancário ({bankDataSummary.updated} de {bankDataSummary.total} preenchidos)
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {empForm.salaryAccountUpdatedAt
                            ? `Confirmado pelo portal em ${formatDateBR(empForm.salaryAccountUpdatedAt)}`
                            : 'Aguardando confirmação pelo colaborador no portal.'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setShowPendingBankModal(true)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.5rem 0.85rem',
                            borderRadius: '8px',
                            border: bankDataSummary.pending > 0 ? '1px solid #fcd34d' : '1px solid #86efac',
                            backgroundColor: bankDataSummary.pending > 0 ? '#fffbeb' : '#f0fdf4',
                            color: bankDataSummary.pending > 0 ? '#b45309' : '#15803d',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            cursor: 'pointer'
                          }}
                          title="Listar rapidamente quem ainda não preencheu os dados bancários"
                        >
                          <AlertTriangle size={14} /> Pendentes ({bankDataSummary.pending})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportBankDataXlsx(null)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.5rem 0.9rem',
                            borderRadius: '8px',
                            border: '1px solid #86efac',
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            cursor: 'pointer'
                          }}
                          title="Exportar planilha Sicoob Conta Salário Massiva + Dados Bancários (.xlsx)"
                        >
                          <FileSpreadsheet size={15} /> Exportar
                        </button>
                      </div>
                    </div>

                    <div style={styles.formGrid}>
                      <div className="form-group">
                        <label>Tipo *</label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.2rem' }}>
                          {['Corrente', 'Poupança'].map((accType) => {
                            const isChecked = (empForm.bankAccountType || 'Corrente') === accType;
                            return (
                              <label
                                key={accType}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.45rem',
                                  padding: '0.55rem 0.75rem',
                                  borderRadius: '8px',
                                  border: isChecked ? '1.5px solid #ec4899' : '1px solid var(--border-color)',
                                  backgroundColor: isChecked ? 'rgba(236, 72, 153, 0.08)' : '#ffffff',
                                  fontWeight: '600',
                                  fontSize: '0.85rem',
                                  cursor: 'pointer',
                                  margin: 0
                                }}
                              >
                                <input
                                  type="radio"
                                  name="hrBankAccountType"
                                  value={accType}
                                  checked={isChecked}
                                  onChange={() => setEmpForm({ ...empForm, bankAccountType: accType })}
                                  style={{ width: '16px', height: '16px', margin: 0, accentColor: '#ec4899', cursor: 'pointer' }}
                                />
                                <span>{accType}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Banco *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ex: Itaú, Bradesco, Nubank"
                          value={empForm.bankName}
                          onChange={e => setEmpForm({ ...empForm, bankName: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Agência *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ex: 1234"
                          value={empForm.bankAgency}
                          onChange={e => setEmpForm({ ...empForm, bankAgency: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Conta *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ex: 12345-6"
                          value={empForm.bankAccount}
                          onChange={e => setEmpForm({ ...empForm, bankAccount: e.target.value })}
                        />
                      </div>
                      <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                        <label>PIX *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="CPF, telefone, e-mail ou chave aleatória"
                          value={empForm.pixKey || ''}
                          onChange={e => setEmpForm({ ...empForm, pixKey: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* SUBTAB 5: Dependentes */}
                {empActiveTab === 'dependentes' && (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr auto', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                      <div className="form-group">
                        <label>Dependente</label>
                        <input type="text" className="form-control" value={newDep.name} onChange={e => setNewDep({ ...newDep, name: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Parentesco</label>
                        <select className="form-control" value={newDep.relationship} onChange={e => setNewDep({ ...newDep, relationship: e.target.value })}>
                          <option value="Filho(a)">Filho(a)</option>
                          <option value="Cônjuge">Cônjuge</option>
                          <option value="Pai/Mãe">Pai/Mãe</option>
                          <option value="Outros">Outros</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Nascimento</label>
                        <input type="date" className="form-control" value={newDep.birthDate} onChange={e => setNewDep({ ...newDep, birthDate: e.target.value })} />
                      </div>
                      <button type="button" onClick={handleAddDependent} className="btn btn-primary" style={{ height: '38px', marginTop: '20px', backgroundColor: '#ec4899' }}>Adicionar</button>
                    </div>

                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th>Nome</th>
                          <th>Grau Parentesco</th>
                          <th>Nascimento</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {empForm.dependents.length === 0 ? (
                          <tr><td colSpan="4" style={styles.noDataCell}>Nenhum dependente cadastrado.</td></tr>
                        ) : (
                          empForm.dependents.map((dep, idx) => (
                            <tr key={idx}>
                              <td style={{ fontWeight: '600' }}>{dep.name}</td>
                              <td>{dep.relationship}</td>
                              <td>{formatDateBR(dep.birthDate)}</td>
                              <td>
                                <button type="button" onClick={() => setEmpForm(f => ({ ...f, dependents: f.dependents.filter((_, i) => i !== idx) }))} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)' }}>
                                  Remover
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
                {/* SUBTAB 9: Ausências */}
                {empActiveTab === 'absences' && (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.5fr 1fr 2fr auto', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                      <div className="form-group">
                        <label>Data *</label>
                        <input type="date" className="form-control" value={newAbsence.date} onChange={e => setNewAbsence({ ...newAbsence, date: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Ausência</label>
                        <select className="form-control" value={newAbsence.type} onChange={e => setNewAbsence({ ...newAbsence, type: e.target.value })}>
                          <option value="Falta Injustificada">Falta Injustificada</option>
                          <option value="Falta Justificada">Falta Justificada</option>
                          <option value="Atraso">Atraso</option>
                          <option value="Licença Médica">Licença Médica</option>
                          <option value="Folga">Folga</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Dias</label>
                        <input type="number" step="0.5" min="0.5" className="form-control" placeholder="1" value={newAbsence.days !== undefined ? newAbsence.days : (newAbsence.hours ? parseFloat(newAbsence.hours) / 8 : '1')} onChange={e => setNewAbsence({ ...newAbsence, days: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Motivo</label>
                        <input type="text" className="form-control" placeholder="Atestado, problemas pessoais..." value={newAbsence.motive} onChange={e => setNewAbsence({ ...newAbsence, motive: e.target.value })} />
                      </div>
                      <button type="button" onClick={handleAddAbsence} className="btn btn-primary" style={{ height: '38px', marginTop: '20px', backgroundColor: '#ec4899' }}>Registrar</button>
                    </div>

                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th>Data</th>
                          <th>Tipo</th>
                          <th>Dias</th>
                          <th>Motivo</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!empForm.absences || empForm.absences.length === 0 ? (
                          <tr><td colSpan="5" style={styles.noDataCell}>Nenhuma ausência registrada.</td></tr>
                        ) : (
                          empForm.absences.map((abs, idx) => (
                            <tr key={idx}>
                              <td>{formatDateBR(abs.date)}</td>
                              <td>
                                <span style={{
                                  padding: '0.2rem 0.5rem',
                                  borderRadius: '12px',
                                  fontSize: '0.75rem',
                                  fontWeight: '700',
                                  textTransform: 'uppercase',
                                  backgroundColor: abs.type === 'Falta Injustificada' ? '#fee2e2' : '#f1f5f9',
                                  color: abs.type === 'Falta Injustificada' ? '#991b1b' : '#475569'
                                }}>
                                  {abs.type}
                                </span>
                              </td>
                              <td style={{ fontWeight: '600' }}>
                                {abs.days !== undefined ? `${abs.days} dia(s)` : (abs.hours ? `${parseFloat(abs.hours) / 8} dia(s)` : '-')}
                              </td>
                              <td>{abs.motive || '-'}</td>
                              <td>
                                <button type="button" onClick={() => setEmpForm(f => ({ ...f, absences: f.absences.filter((_, i) => i !== idx) }))} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)' }}>
                                  Remover
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SUBTAB 6: Advertências */}
                {empActiveTab === 'warnings' && (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1.5fr 2fr 1fr auto', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                      <div className="form-group">
                        <label>Data</label>
                        <input type="date" className="form-control" value={newWarning.date} onChange={e => setNewWarning({ ...newWarning, date: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Motivo</label>
                        <select className="form-control" value={newWarning.motive} onChange={e => setNewWarning({ ...newWarning, motive: e.target.value })}>
                          <option value="Atraso Injustificado">Atraso Injustificado</option>
                          <option value="Falta Injustificada">Falta Injustificada</option>
                          <option value="Insubordinação">Insubordinação</option>
                          <option value="Desídia">Desídia</option>
                          <option value="Indisciplina">Indisciplina</option>
                          <option value="Uso Inadequado de EPI">Uso Inadequado de EPI</option>
                          <option value="Outros">Outros</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Descrição</label>
                        <input type="text" className="form-control" value={newWarning.text} onChange={e => setNewWarning({ ...newWarning, text: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Anexo</label>
                        <input type="file" onChange={e => handleDocBase64Upload(e, 'warning')} style={{ fontSize: '0.75rem' }} />
                      </div>
                      <button type="button" onClick={handleAddWarning} className="btn btn-primary" style={{ height: '38px', marginTop: '20px', backgroundColor: '#ec4899' }}>Registrar</button>
                    </div>

                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th>Data</th>
                          <th>Motivo</th>
                          <th>Descrição</th>
                          <th>Anexo</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {empForm.warnings.length === 0 ? (
                          <tr><td colSpan="5" style={styles.noDataCell}>Nenhuma advertência registrada.</td></tr>
                        ) : (
                          empForm.warnings.map((w, idx) => (
                            <tr key={idx}>
                              <td>{formatDateBR(w.date)}</td>
                              <td style={{ fontWeight: '600' }}>{w.motive}</td>
                              <td>{w.text}</td>
                              <td>
                                {w.docUrl ? (
                                  <a href={w.docUrl} download={`advertencia-${empForm.name}-${w.date}.png`} style={{ color: '#ec4899', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    <Download size={14} /> Baixar
                                  </a>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)' }}>Sem anexo</span>
                                )}
                              </td>
                              <td>
                                <button type="button" onClick={() => setEmpForm(f => ({ ...f, warnings: f.warnings.filter((_, i) => i !== idx) }))} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)' }}>
                                  Excluir
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SUBTAB 7: Vacinas */}
                {empActiveTab === 'vaccines' && (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr auto', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                      <div className="form-group">
                        <label>Vacina</label>
                        <select className="form-control" value={newVaccine.name} onChange={e => setNewVaccine({ ...newVaccine, name: e.target.value })}>
                          <option value="Hepatite B">Hepatite B</option>
                          <option value="Dupla Adulto (dT - Tétano/Difteria)">Dupla Adulto (dT - Tétano/Difteria)</option>
                          <option value="Tríplice Viral (Sarampo/Caxumba/Rubéola)">Tríplice Viral (Sarampo/Caxumba/Rubéola)</option>
                          <option value="Influenza (Gripe)">Influenza (Gripe)</option>
                          <option value="COVID-19 Bivalente">COVID-19 Bivalente</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Dose</label>
                        <input type="text" className="form-control" placeholder="1ª Dose, Reforço" value={newVaccine.dose} onChange={e => setNewVaccine({ ...newVaccine, dose: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Aplicação</label>
                        <input type="date" className="form-control" value={newVaccine.date} onChange={e => setNewVaccine({ ...newVaccine, date: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Próxima</label>
                        <input type="date" className="form-control" value={newVaccine.expiryDate} onChange={e => setNewVaccine({ ...newVaccine, expiryDate: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Lote</label>
                        <input type="text" className="form-control" placeholder="Lote" value={newVaccine.lot} onChange={e => setNewVaccine({ ...newVaccine, lot: e.target.value })} />
                      </div>
                      <button type="button" onClick={handleAddVaccine} className="btn btn-primary" style={{ height: '38px', marginTop: '20px', backgroundColor: '#ec4899' }}>Registrar</button>
                    </div>

                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th>Vacina</th>
                          <th>Dose</th>
                          <th>Aplicação</th>
                          <th>Lote</th>
                          <th>Próxima</th>
                          <th>Validade</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {empForm.vaccinations.length === 0 ? (
                          <tr><td colSpan="7" style={styles.noDataCell}>Nenhuma vacina registrada.</td></tr>
                        ) : (
                          empForm.vaccinations.map((vac, idx) => {
                            const valInfo = getExpiryStatus(vac.expiryDate);
                            return (
                              <tr key={idx}>
                                <td style={{ fontWeight: '600' }}>{vac.name}</td>
                                <td>{vac.dose}</td>
                                <td>{formatDateBR(vac.date)}</td>
                                <td>{vac.lot || '-'}</td>
                                <td>{formatDateBR(vac.expiryDate)}</td>
                                <td>
                                  {vac.expiryDate ? (
                                    <span style={{ fontWeight: '700', color: valInfo.color }}>{valInfo.text}</span>
                                  ) : (
                                    <span style={{ color: 'var(--text-muted)' }}>Definitiva</span>
                                  )}
                                </td>
                                <td>
                                  <button type="button" onClick={() => setEmpForm(f => ({ ...f, vaccinations: f.vaccinations.filter((_, i) => i !== idx) }))} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)' }}>
                                    Remover
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SUBTAB 8: Central de Documentos */}
                {empActiveTab === 'documents' && (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 1fr auto', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                      <div className="form-group">
                        <label>Arquivo *</label>
                        <input type="text" className="form-control" placeholder="Ex: CPF Assinado, Diploma" value={newDoc.name} onChange={e => setNewDoc({ ...newDoc, name: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Categoria</label>
                        <select className="form-control" value={newDoc.category} onChange={e => setNewDoc({ ...newDoc, category: e.target.value })}>
                          <option value="Identidade (RG)">Identidade (RG)</option>
                          <option value="CPF">CPF</option>
                          <option value="Diploma">Diploma</option>
                          <option value="ASO (Admissional)">ASO (Admissional)</option>
                          <option value="ASO (Periódico)">ASO (Periódico)</option>
                          <option value="Carteira Profissional">Carteira Profissional</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Vencimento</label>
                        <input type="date" className="form-control" value={newDoc.expiryDate} onChange={e => setNewDoc({ ...newDoc, expiryDate: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Anexo</label>
                        <input type="file" onChange={e => handleDocBase64Upload(e, 'doc')} style={{ fontSize: '0.75rem' }} />
                      </div>
                      <button type="button" onClick={handleAddDocument} className="btn btn-primary" style={{ height: '38px', marginTop: '20px', backgroundColor: '#ec4899' }}>Registrar</button>
                    </div>

                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th>Documento</th>
                          <th>Categoria</th>
                          <th>Validade</th>
                          <th>Download</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {empForm.documents.length === 0 ? (
                          <tr><td colSpan="5" style={styles.noDataCell}>Nenhum documento arquivado.</td></tr>
                        ) : (
                          empForm.documents.map((docItem, idx) => {
                            const valInfo = getExpiryStatus(docItem.expiryDate);
                            return (
                              <tr key={idx}>
                                <td style={{ fontWeight: '600' }}>{docItem.name}</td>
                                <td>{docItem.category}</td>
                                <td>
                                  {docItem.expiryDate ? (
                                    <span style={{ fontWeight: '700', color: valInfo.color }}>
                                      {formatDateBR(docItem.expiryDate)} ({valInfo.text})
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--text-muted)' }}>Vitalício</span>
                                  )}
                                </td>
                                <td>
                                  {docItem.fileUrl ? (
                                    <a href={docItem.fileUrl} download={`${empForm.name}-${docItem.name}.png`} style={{ color: '#ec4899', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                      <Download size={14} /> Baixar
                                    </a>
                                  ) : (
                                    <span style={{ color: 'var(--text-muted)' }}>Sem arquivo</span>
                                  )}
                                </td>
                                <td>
                                  <button type="button" onClick={() => setEmpForm(f => ({ ...f, documents: f.documents.filter((_, i) => i !== idx) }))} style={{ ...styles.actionEditBtn, color: 'var(--danger-color)' }}>
                                    Excluir
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SUBTAB 10: Treinamentos & Certificados */}
                {empActiveTab === 'trainings' && (() => {
                  const empHistory = getEmployeeTrainingHistory(editingEmp || empForm, trainingSubmissionsList);
                  const approvedCount = empHistory.filter(s => s.passed || s.status === 'Aprovado').length;
                  return (
                    <div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        marginBottom: '1rem',
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <GraduationCap size={18} color="#4f46e5" />
                          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
                            Histórico de Capacitações
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', fontWeight: 700 }}>
                          <span style={{ color: '#475569' }}>Registros: {empHistory.length}</span>
                          <span style={{ color: '#15803d' }}>Certificados: {approvedCount}</span>
                        </div>
                      </div>

                      <table style={styles.table}>
                        <thead>
                          <tr>
                            <th>Treinamento</th>
                            <th>Pré</th>
                            <th>Pós</th>
                            <th>Ganho</th>
                            <th>Data</th>
                            <th>Validade</th>
                            <th>Status</th>
                            <th>Certificado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {empHistory.length === 0 ? (
                            <tr>
                              <td colSpan="8" style={styles.noDataCell}>
                                Nenhum treinamento concluído para este colaborador.
                              </td>
                            </tr>
                          ) : (
                            empHistory.map((sub, idx) => {
                              const isApproved = Boolean(sub.passed || sub.status === 'Aprovado');
                              const matchedTraining = (trainingsList || []).find(t => t.id === sub.trainingId) || {
                                id: sub.trainingId,
                                title: sub.trainingTitle,
                                workloadHours: 2
                              };
                              return (
                                <tr key={sub.id || idx}>
                                  <td style={{ fontWeight: '600' }}>{sub.trainingTitle}</td>
                                  <td>{sub.preScore ?? 0}%</td>
                                  <td style={{ fontWeight: '700', color: isApproved ? '#15803d' : '#dc2626' }}>
                                    {sub.postScore ?? 0}%
                                  </td>
                                  <td style={{ color: '#0d9488', fontWeight: '600' }}>
                                    {(sub.gainEfficacy || 0) >= 0 ? `+${sub.gainEfficacy || 0}%` : `${sub.gainEfficacy}%`}
                                  </td>
                                  <td>{formatDateBR(sub.completedAt)}</td>
                                  <td>{sub.expiresAt ? formatDateBR(sub.expiresAt) : 'Vitalício'}</td>
                                  <td>
                                    <span style={{
                                      padding: '0.2rem 0.5rem',
                                      borderRadius: '12px',
                                      fontSize: '0.72rem',
                                      fontWeight: '700',
                                      backgroundColor: isApproved ? '#dcfce7' : '#fee2e2',
                                      color: isApproved ? '#166534' : '#991b1b'
                                    }}>
                                      {isApproved ? 'Aprovado' : 'Reprovado'}
                                    </span>
                                  </td>
                                  <td>
                                    {isApproved ? (
                                      <button
                                        type="button"
                                        onClick={() => setEmpViewingCert({ submission: sub, training: matchedTraining })}
                                        style={{
                                          ...styles.actionEditBtn,
                                          color: '#4f46e5',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.25rem'
                                        }}
                                      >
                                        <Award size={14} /> Abrir
                                      </button>
                                    ) : (
                                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>-</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}

              </div>
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowEmpModal(false)} className="btn btn-secondary">Cancelar</button>
                <button type="submit" disabled={actionLoading} className="btn btn-primary" style={{ backgroundColor: '#ec4899' }}>
                  {actionLoading ? 'Salvando...' : 'Salvar Dados do Funcionário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {empViewingCert && (
        <CertificateView
          submission={empViewingCert.submission}
          training={empViewingCert.training}
          onClose={() => setEmpViewingCert(null)}
        />
      )}

      {/* Vale-Transporte Modal */}
      {showVoucherModal && (() => {
        const sortedActiveEmployees = (employees || [])
          .filter(emp => emp.status !== 'Inativo')
          .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));

        const filteredVtEmployees = sortedActiveEmployees.filter(emp => {
          if (!vtEmpSearch) return true;
          const term = vtEmpSearch.toLowerCase();
          return (emp.name || '').toLowerCase().includes(term) ||
                 (emp.role || '').toLowerCase().includes(term) ||
                 (emp.cpf || '').includes(term);
        });

        return (
          <div style={styles.modalOverlay}>
            <div style={styles.modalCard}>
              <div style={styles.modalHeader}>
                <h2>{editingVoucher ? 'Editar Vale-Transporte' : 'Novo Vale-Transporte'}</h2>
                <button onClick={() => { setShowVoucherModal(false); setVtEmpSearch(''); }} style={styles.modalCloseBtn}><X size={20} /></button>
              </div>
              <form onSubmit={handleSaveVoucher} style={{ ...styles.modalForm, maxHeight: '80vh', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label>Funcionário *</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div style={{ position: 'relative' }}>
                        <Search size={14} style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Digitar para buscar funcionário..."
                          value={vtEmpSearch}
                          onChange={e => {
                            const val = e.target.value;
                            setVtEmpSearch(val);
                            const matches = sortedActiveEmployees.filter(emp =>
                              (emp.name || '').toLowerCase().includes(val.toLowerCase()) ||
                              (emp.role || '').toLowerCase().includes(val.toLowerCase())
                            );
                            if (matches.length > 0 && !matches.some(m => m.id === voucherForm.employeeId)) {
                              setVoucherForm(prev => ({ ...prev, employeeId: matches[0].id }));
                            }
                          }}
                          style={{ paddingLeft: '2rem', fontSize: '0.82rem' }}
                        />
                      </div>
                      <select 
                        className="form-control" 
                        required 
                        value={voucherForm.employeeId} 
                        onChange={e => setVoucherForm({ ...voucherForm, employeeId: e.target.value })}
                      >
                        {filteredVtEmployees.length === 0 ? (
                          <option value="">Nenhum funcionário encontrado</option>
                        ) : (
                          filteredVtEmployees.map(emp => (
                            <option key={emp.id} value={emp.id}>{emp.name} ({normalizeSingleWord(emp.role)})</option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Período *</label>
                    <select
                      className="form-control"
                      required
                      value={voucherForm.period || selectedVtPeriod || '2026-08'}
                      onChange={e => setVoucherForm({ ...voucherForm, period: e.target.value })}
                      style={{ marginTop: '2.15rem' }}
                    >
                      {Array.from({ length: 24 }).map((_, i) => {
                        const d = new Date(2026, 0);
                        d.setMonth(d.getMonth() + i);
                        const val = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
                        const label = d.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
                        return <option key={val} value={val}>{label.charAt(0).toUpperCase() + label.slice(1)}</option>;
                      })}
                    </select>
                  </div>
                </div>

              <div className="form-group">
                <label>Itinerário</label>
                <input type="text" className="form-control" required placeholder="Ex: Linha Urbana - Betim / BH" value={voucherForm.route} onChange={e => setVoucherForm({ ...voucherForm, route: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label>Ida</label>
                  <input type="number" step="0.05" className="form-control" value={voucherForm.idaCost} onChange={e => {
                    const ida = parseFloat(e.target.value) || 0;
                    const volta = parseFloat(voucherForm.voltaCost) || 0;
                    setVoucherForm({ ...voucherForm, idaCost: e.target.value, dailyCost: (ida + volta).toFixed(2) });
                  }} />
                </div>
                <div className="form-group">
                  <label>Volta</label>
                  <input type="number" step="0.05" className="form-control" value={voucherForm.voltaCost} onChange={e => {
                    const ida = parseFloat(voucherForm.idaCost) || 0;
                    const volta = parseFloat(e.target.value) || 0;
                    setVoucherForm({ ...voucherForm, voltaCost: e.target.value, dailyCost: (ida + volta).toFixed(2) });
                  }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label>Escala</label>
                  <input type="text" className="form-control" required placeholder="Ex: SEGUNDA A SÁBADO" value={voucherForm.workSchedule} onChange={e => setVoucherForm({ ...voucherForm, workSchedule: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Diária</label>
                  <input type="number" step="0.05" className="form-control" required value={voucherForm.dailyCost} onChange={e => setVoucherForm({ ...voucherForm, dailyCost: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label>Dias</label>
                  <input type="number" className="form-control" required value={voucherForm.daysCount} onChange={e => setVoucherForm({ ...voucherForm, daysCount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Saldo</label>
                  <input type="number" step="0.05" className="form-control" value={voucherForm.currentBalance} onChange={e => setVoucherForm({ ...voucherForm, currentBalance: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label>Cartão</label>
                  <select className="form-control" value={voucherForm.cardType} onChange={e => setVoucherForm({ ...voucherForm, cardType: e.target.value })}>
                    <option value="BetimCARD">BetimCARD</option>
                    <option value="BHBus">BHBus</option>
                    <option value="Ótimo">Ótimo</option>
                    <option value="Transcon">Transcon</option>
                    <option value="Vale-Pedágio">Vale-Pedágio</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Número</label>
                  <input type="text" className="form-control" placeholder="00012345" value={voucherForm.cardNumber} onChange={e => setVoucherForm({ ...voucherForm, cardNumber: e.target.value })} />
                </div>
              </div>

              <div className="form-group">
                <label>Desconto</label>
                <input type="number" className="form-control" value={voucherForm.discountPercent} onChange={e => setVoucherForm({ ...voucherForm, discountPercent: e.target.value })} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Desconto padrão de 6% sobre o salário base.</span>
              </div>

              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-body)', border: '1px solid var(--border-color)', margin: '1rem 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                  <span>Valor Total Previsto:</span>
                  <strong style={{ color: '#3b82f6' }}>
                    {formatCurrencyBR((parseFloat(voucherForm.dailyCost) || 0) * (parseInt(voucherForm.daysCount) || 0))}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span>Recarga Necessária (Previsto - Saldo):</span>
                  <strong style={{ color: '#ef4444' }}>
                    {formatCurrencyBR(Math.max(0, ((parseFloat(voucherForm.dailyCost) || 0) * (parseInt(voucherForm.daysCount) || 0)) - (parseFloat(voucherForm.currentBalance) || 0)))}
                  </strong>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => { setShowVoucherModal(false); setVtEmpSearch(''); }} className="btn btn-secondary">Cancelar</button>
                <button type="submit" disabled={actionLoading} className="btn btn-primary" style={{ backgroundColor: '#ec4899' }}>
                  {actionLoading ? 'Salvando...' : 'Salvar Vale-Transporte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )})()}

      {/* Award Report Modal (Presença Premiada) */}
      <AwardReportModal
        isOpen={showAwardReportModal}
        onClose={() => setShowAwardReportModal(false)}
        awardData={presencaPremiada}
        awardPeriod={awardPeriod}
        setAwardPeriod={setAwardPeriod}
        awardValue={awardValue}
        setAwardValue={setAwardValue}
        sectors={sectors}
        currentUser={currentUser}
        onExportCSV={handleExportAwardReportCSV}
      />

      {/* Birthday Mural Modal */}
      <BirthdayMuralModal
        isOpen={showBirthdayMuralModal}
        onClose={() => setShowBirthdayMuralModal(false)}
        birthdays={birthdaysThisMonth}
        employees={employees}
        sectors={sectors}
        onOpenEmployee={handleOpenEmpByName}
      />



      {/* Modal Rápido: Pendentes de Atualização Bancária */}
      {showPendingBankModal && (() => {
        const filteredPending = pendingBankEmployees.filter(emp => {
          const secName = normalizeSectorName(sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId || '');
          const matchesSearch = !pendingBankSearch ||
            (emp.name || '').toLowerCase().includes(pendingBankSearch.toLowerCase()) ||
            (emp.cpf || '').includes(pendingBankSearch) ||
            secName.toLowerCase().includes(pendingBankSearch.toLowerCase());
          const matchesSector = !pendingBankSector || emp.sectorId === pendingBankSector || secName === pendingBankSector;
          return matchesSearch && matchesSector;
        });

        const handleCopyPendingList = async () => {
          const lines = filteredPending.map((emp, idx) => {
            const secName = normalizeSectorName(sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId || '-');
            return `${idx + 1}. ${emp.name} (${secName})`;
          });
          const text = `Pendentes — Dados Bancários (${filteredPending.length}):\n${lines.join('\n')}`;
          try {
            await navigator.clipboard.writeText(text);
            setCopiedPendingList(true);
            setTimeout(() => setCopiedPendingList(false), 2500);
          } catch (_) {}
        };

        return (
          <div style={styles.modalOverlay}>
            <div style={{ ...styles.modalCard, maxWidth: '760px', width: '95%' }}>
              <div style={styles.modalHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <AlertTriangle size={20} color="#d97706" />
                  <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
                    Pendentes ({filteredPending.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPendingBankModal(false)}
                  style={styles.closeBtn}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', padding: '0.5rem 0' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  backgroundColor: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '8px',
                  padding: '0.65rem 0.85rem',
                  fontSize: '0.82rem',
                  color: '#92400e'
                }}>
                  <span>
                    <strong>{bankDataSummary.pending}</strong> de <strong>{bankDataSummary.total}</strong> colaboradores ativos ainda precisam completar os dados de Conta Salário (Documento, Endereço, Contato e Bancários).
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div style={{ ...styles.searchWrapper, flex: 1, minWidth: '200px' }}>
                    <Search size={16} style={styles.searchIcon} />
                    <input
                      type="text"
                      placeholder="Pesquisar colaborador, CPF ou setor..."
                      value={pendingBankSearch}
                      onChange={e => setPendingBankSearch(e.target.value)}
                      style={styles.searchInput}
                    />
                  </div>
                  <select
                    value={pendingBankSector}
                    onChange={e => setPendingBankSector(e.target.value)}
                    style={styles.filterSelect}
                  >
                    <option value="">Todos os Setores</option>
                    {(sectors && sectors.length > 0 ? sectors : STANDARD_SECTORS)
                      .map(s => ({ ...s, name: normalizeSectorName(s.name) }))
                      .filter((s, idx, arr) => arr.findIndex(x => x.name === s.name) === idx)
                      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                      .map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>

                <div style={{ maxHeight: '50vh', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th>Colaborador</th>
                        <th>Setor</th>
                        <th>Pendência</th>
                        <th>Telefone</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPending.length === 0 ? (
                        <tr>
                          <td colSpan="5" style={styles.noDataCell}>
                            {bankDataSummary.pending === 0
                              ? 'Todos os colaboradores ativos já completaram todos os dados cadastrais e bancários!'
                              : 'Nenhum pendente encontrado para o filtro aplicado.'}
                          </td>
                        </tr>
                      ) : (
                        filteredPending.map(emp => {
                          const secName = normalizeSectorName(sectors.find(s => s.id === emp.sectorId)?.name || emp.sectorId || '-');
                          const missingFields = getMissingSalaryFields ? getMissingSalaryFields(emp) : [];
                          const cleanPhone = String(emp.phone || '').replace(/\D/g, '');
                          const portalLink = `${window.location.origin}/marmitas`;
                          const waMsg = encodeURIComponent(
                            `Olá ${emp.name.split(' ')[0]}, por favor acesse o Portal da Empresa (${portalLink}) usando seu CPF e os 4 primeiros dígitos do CPF para atualizar seus dados cadastrais (documento, endereço, contato) e dados bancários/PIX para abertura da conta salário.`
                          );
                          const waUrl = cleanPhone ? `https://wa.me/55${cleanPhone}?text=${waMsg}` : '';

                          return (
                            <tr key={emp.id}>
                              <td style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                                {emp.name}
                                <div style={{ fontSize: '0.72rem', fontWeight: '400', color: 'var(--text-muted)' }}>
                                  {emp.cpf}
                                </div>
                              </td>
                              <td style={{ fontSize: '0.82rem' }}>{secName}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                                  {missingFields.length > 0 ? (
                                    missingFields.map(mf => (
                                      <span
                                        key={mf}
                                        style={{
                                          fontSize: '0.68rem',
                                          fontWeight: '700',
                                          padding: '0.12rem 0.45rem',
                                          borderRadius: '999px',
                                          backgroundColor: '#fef3c7',
                                          color: '#92400e',
                                          border: '1px solid #fde68a'
                                        }}
                                      >
                                        {mf}
                                      </span>
                                    ))
                                  ) : (
                                    <span
                                      style={{
                                        fontSize: '0.68rem',
                                        fontWeight: '700',
                                        padding: '0.12rem 0.45rem',
                                        borderRadius: '999px',
                                        backgroundColor: '#e0f2fe',
                                        color: '#0369a1',
                                        border: '1px solid #bae6fd'
                                      }}
                                    >
                                      Aguardando Portal
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td style={{ fontSize: '0.82rem' }}>{emp.phone || '-'}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                  {waUrl && (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                        padding: '0.25rem 0.55rem',
                                        borderRadius: '6px',
                                        backgroundColor: '#16a34a',
                                        color: '#ffffff',
                                        fontSize: '0.75rem',
                                        fontWeight: '700',
                                        textDecoration: 'none'
                                      }}
                                      title="Enviar cobrança direta pelo WhatsApp"
                                    >
                                      <MessageCircle size={13} /> WhatsApp
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowPendingBankModal(false);
                                      handleOpenEmpEdit(emp);
                                      setEmpActiveTab('bancarios');
                                    }}
                                    style={{ ...styles.actionEditBtn, padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                                    title="Abrir aba Bancários na ficha do colaborador"
                                  >
                                    Ficha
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

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={handleCopyPendingList}
                    disabled={filteredPending.length === 0}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.9rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: copiedPendingList ? '#dcfce7' : '#ffffff',
                      color: copiedPendingList ? '#15803d' : 'var(--text-primary)',
                      fontWeight: '700',
                      fontSize: '0.82rem',
                      cursor: filteredPending.length === 0 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <FileText size={15} /> {copiedPendingList ? 'Copiado' : 'Copiar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPendingBankModal(false)}
                    className="btn btn-secondary"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Seletor de Campos do Portal da Empresa */}
      <PortalFieldsSelectorModal
        isOpen={showPortalFieldsModal}
        onClose={() => setShowPortalFieldsModal(false)}
        config={portalFieldsConfig}
        initialUnitId={activeUnitId}
        currentUser={currentUser}
        onSaved={(saved) => {
          setPortalFieldsConfig(saved);
          showAlert('Campos do Portal da Empresa atualizados!', 'success');
        }}
      />

      {/* 15 HR Reports Modal */}
      {isReportsOpen && (
        <HRReportsModal
          onClose={() => setIsReportsOpen && setIsReportsOpen(false)}
          employees={employees}
          sectors={sectors}
          transportVouchers={transportVouchers}
          auditLogs={auditLogs}
          awardValue={awardValue}
          selectedVtPeriod={selectedVtPeriod}
        />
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
  heroSection: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1.5rem',
    backgroundColor: '#fff',
    padding: '1.5rem 2rem',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    border: '1px solid var(--border-color)',
    marginBottom: '0.5rem'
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
    background: 'linear-gradient(135deg, #ec4899 0%, #a855f7 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 16px rgba(236, 72, 153, 0.25)',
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
    maxWidth: '550px'
  },
  heroActions: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'center',
    flexWrap: 'wrap'
  },
  primaryHeroBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#ec4899',
    color: '#fff',
    border: 'none',
    padding: '0.75rem 1.25rem',
    borderRadius: '10px',
    fontWeight: '600',
    fontSize: '0.9rem',
    cursor: 'pointer',
    boxShadow: '0 4px 10px rgba(236, 72, 153, 0.2)'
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
    transition: 'all 0.15s ease',
  },
  tabBtnActive: {
    color: '#ec4899',
    borderBottomColor: '#ec4899',
  },
  alert: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem',
    borderRadius: 'var(--border-radius-sm)',
    fontSize: '0.9rem',
  },
  warningBanner: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    backgroundColor: 'var(--danger-light)',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--border-radius-sm)',
    color: 'var(--danger-color)',
    fontSize: '0.875rem',
    borderLeft: '4px solid var(--danger-color)',
    fontWeight: '600',
  },
  filtersBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  searchWrapper: {
    position: 'relative',
    flex: '1 1 300px',
    display: 'flex',
    alignItems: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: '0.75rem',
    color: 'var(--text-muted)',
  },
  searchInput: {
    width: '100%',
    padding: '0.625rem 0.625rem 0.625rem 2.5rem',
    borderRadius: 'var(--border-radius-sm)',
    border: '1px solid var(--border-color)',
    fontSize: '0.875rem',
  },
  selectsWrapper: {
    display: 'flex',
    gap: '0.5rem',
  },
  filterSelect: {
    padding: '0.625rem 1.75rem 0.625rem 0.75rem',
    borderRadius: 'var(--border-radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: '#fff',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  txBtn: {
    padding: '0.625rem 1.25rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    backgroundColor: '#fff',
    border: '1px solid #ec4899',
    color: '#ec4899',
    borderRadius: 'var(--border-radius-sm)',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  addBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.625rem 1.25rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    backgroundColor: '#ec4899',
    color: '#fff',
    border: 'none',
    borderRadius: 'var(--border-radius-sm)',
    cursor: 'pointer',
    transition: 'filter 0.15s ease',
  },
  loadingBox: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--text-muted)',
    fontSize: '1rem',
  },
  tableWrapper: {
    backgroundColor: '#fff',
    borderRadius: 'var(--border-radius-md)',
    border: '1px solid var(--border-color)',
    overflowX: 'auto',
    boxShadow: 'var(--shadow-sm)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    fontSize: '0.875rem',
  },
  noDataCell: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--text-muted)',
  },
  categoryBadge: {
    fontSize: '0.725rem',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    backgroundColor: '#f1f5f9',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  badgeCritical: {
    fontSize: '0.75rem',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    backgroundColor: 'var(--danger-light)',
    color: 'var(--danger-color)',
    fontWeight: '700',
  },
  badgeNormal: {
    fontSize: '0.75rem',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    backgroundColor: 'var(--success-light)',
    color: 'var(--success-color)',
    fontWeight: '700',
  },
  actionEditBtn: {
    background: 'none',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '0.35rem 0.6rem',
    cursor: 'pointer',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  tablePhoto: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '1.5px solid var(--border-color)',
    flexShrink: 0,
  },
  tablePhotoPlaceholder: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: 'rgba(236, 72, 153, 0.08)',
    color: '#ec4899',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '0.9rem',
    border: '1.5px solid rgba(236, 72, 153, 0.1)',
    flexShrink: 0,
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: '1rem',
    backdropFilter: 'blur(4px)',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 'var(--border-radius-lg)',
    width: '100%',
    maxWidth: '480px',
    boxShadow: 'var(--shadow-lg)',
    display: 'flex',
    flexDirection: 'column',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid var(--border-color)',
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
  },
  modalForm: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.5rem',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '1.25rem',
    marginTop: '1rem',
  },
  wizardStepsBar: {
    display: 'flex',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: '#f8fafc',
    flexWrap: 'wrap',
  },
  wizardStep: {
    flex: '1 1 auto',
    textAlign: 'center',
    padding: '0.75rem 0.5rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: 'var(--text-muted)',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
  },
  wizardStepActive: {
    color: '#ec4899',
    borderBottomColor: '#ec4899',
  },
  photoUploadContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    backgroundColor: '#f8fafc',
    padding: '1rem',
    borderRadius: 'var(--border-radius-md)',
    border: '1px solid var(--border-color)',
  },
  photoPreviewWrapper: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    overflow: 'hidden',
    border: '2px solid var(--border-color)',
    backgroundColor: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  photoPlaceholder: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
  },
  // Dashboard elements
  dashboardContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
  },
  kpiCard: {
    backgroundColor: '#fff',
    border: '1px solid var(--border-color)',
    borderLeft: '4px solid #ec4899',
    borderRadius: 'var(--border-radius-sm)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: 'var(--shadow-sm)',
  },
  kpiLabel: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  kpiVal: {
    fontSize: '1.75rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginTop: '0.25rem',
  },
  dashboardSplitGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1.5rem',
  },
  kpiSection: {
    backgroundColor: '#fff',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--border-radius-md)',
    padding: '1.25rem',
    boxShadow: 'var(--shadow-sm)',
  },
  listWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginTop: '1rem',
  },
  listItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #f1f5f9',
    paddingBottom: '0.5rem',
    fontSize: '0.85rem',
  },
  listSubText: {
    display: 'block',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '0.15rem',
  },
  listBadge: {
    fontSize: '0.75rem',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    backgroundColor: '#f1f5f9',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  noDataMini: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: '1rem 0',
  },
  // Reports
  reportsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '1.5rem',
  },
  downloadReportBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--border-radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: '#fff',
    fontWeight: '600',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    textAlign: 'left',
  },
  expiryLabel: {
    fontSize: '0.8rem',
  }
};

// Expiry checker
const getExpiryStatus = (expiryDate) => {
  if (!expiryDate) return { text: 'N/A', color: 'var(--text-muted)' };
  const expiry = new Date(expiryDate);
  const today = new Date();
  const diffTime = expiry - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: 'Expirado', color: '#ef4444' };
  }
  if (diffDays <= 60) {
    return { text: `Vence em ${diffDays}d`, color: '#f59e0b' };
  }
  return { text: `Válido (${diffDays}d)`, color: 'var(--success-color)' };
};
