import React, { useState, useMemo, useEffect } from 'react';
import {
  Stethoscope,
  ShieldAlert,
  Clock,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Search,
  Plus,
  Edit2,
  Eye,
  Download,
  Trash2,
  X,
  UploadCloud,
  ArrowUp,
  ArrowDown,
  ArrowUpDown
} from 'lucide-react';
import { dbService } from '../../firebase';
import { normalizeSingleWord } from '../../data/hrConstants';

export const formatExamDateBR = (dateVal) => {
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

export const addOneYear = (dateStr) => {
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

export const calculateDaysRemaining = (dueDateStr) => {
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

/**
 * Remove campos financeiros/salariais dos colaboradores antes de expor ao SESMT.
 */
export const sanitizeEmployeesForExams = (employeesList = []) =>
  (employeesList || []).map(emp => ({
    id: emp.id,
    name: emp.name || '',
    cpf: emp.cpf || '',
    role: emp.role || '',
    sectorId: emp.sectorId || '',
    sector: emp.sector || '',
    contractType: emp.contractType || 'CLT',
    admissionDate: emp.admissionDate || '',
    unitId: emp.unitId || '',
    filial: emp.filial,
    branch: emp.branch,
    unidade: emp.unidade,
    unit: emp.unit,
    ...(Array.isArray(emp.units) && emp.units.length > 0 ? { units: emp.units } : {}),
    status: emp.status || 'Ativo',
    photo: emp.photo || ''
  }));

/**
 * Calcula visão consolidada de ASO por colaborador ativo e métricas de vencimento.
 */
export const computeEmployeesExamOverview = (employeesList = [], examsList = []) => {
  const activeEmps = (employeesList || []).filter(e => e.status !== 'Inativo');

  const overview = activeEmps.map(emp => {
    const empExams = (examsList || [])
      .filter(
        x => x.employeeId === emp.id || (x.cpf && emp.cpf && x.cpf.replace(/\D/g, '') === emp.cpf.replace(/\D/g, ''))
      )
      .sort((a, b) => new Date(b.examDate || b.createdAt || 0) - new Date(a.examDate || a.createdAt || 0));

    const lastExam = empExams.length > 0 ? empExams[0] : null;

    let nextDueDate = '';
    let isAutomaticFromAdmission = false;

    if (lastExam && lastExam.nextDueDate) {
      nextDueDate = lastExam.nextDueDate;
    } else if (lastExam && lastExam.examDate) {
      nextDueDate = addOneYear(lastExam.examDate);
    } else if (emp.admissionDate) {
      nextDueDate = addOneYear(emp.admissionDate);
      isAutomaticFromAdmission = true;
    }

    const daysRemaining = calculateDaysRemaining(nextDueDate);

    let urgencyLevel = 'none';
    let statusLabel = 'Sem Data';
    let statusColor = '#94a3b8';
    let badgeBg = '#f1f5f9';

    if (daysRemaining !== null) {
      if (daysRemaining < 0) {
        urgencyLevel = 'expired';
        statusLabel = `Vencido há ${Math.abs(daysRemaining)}d`;
        statusColor = '#ef4444';
        badgeBg = '#fee2e2';
      } else if (daysRemaining <= 7) {
        urgencyLevel = '7d';
        statusLabel = daysRemaining === 0 ? 'Vence Hoje' : `Vence em ${daysRemaining}d`;
        statusColor = '#dc2626';
        badgeBg = '#fecaca';
      } else if (daysRemaining <= 14) {
        urgencyLevel = '14d';
        statusLabel = `Vence em ${daysRemaining}d`;
        statusColor = '#ea580c';
        badgeBg = '#ffedd5';
      } else if (daysRemaining <= 30) {
        urgencyLevel = '30d';
        statusLabel = `Vence em ${daysRemaining}d`;
        statusColor = '#d97706';
        badgeBg = '#fef3c7';
      } else {
        urgencyLevel = 'ok';
        statusLabel = `Em dia (${daysRemaining}d)`;
        statusColor = '#10b981';
        badgeBg = '#d1fae5';
      }
    }

    return {
      employee: emp,
      employeeId: emp.id,
      employeeName: emp.name || '',
      cpf: emp.cpf || '',
      role: emp.role || '',
      sectorId: emp.sectorId || '',
      contractType: emp.contractType || 'CLT',
      admissionDate: emp.admissionDate || '',
      lastExam,
      lastExamDate: lastExam ? lastExam.examDate : (isAutomaticFromAdmission ? emp.admissionDate : ''),
      lastExamType: lastExam ? lastExam.examType : (isAutomaticFromAdmission ? 'Admissional (Estimado)' : 'Pendente'),
      lastExamResult: lastExam ? (lastExam.result || 'Apto') : (isAutomaticFromAdmission ? 'Pendente ASO' : '-'),
      nextDueDate,
      daysRemaining,
      urgencyLevel,
      statusLabel,
      statusColor,
      badgeBg,
      isAutomaticFromAdmission,
      examsCount: empExams.length,
      examsHistory: empExams
    };
  });

  let expired = 0;
  let upTo7 = 0;
  let upTo14 = 0;
  let upTo30 = 0;
  let upToDate = 0;

  overview.forEach(item => {
    if (item.urgencyLevel === 'expired') expired++;
    else if (item.urgencyLevel === '7d') upTo7++;
    else if (item.urgencyLevel === '14d') upTo14++;
    else if (item.urgencyLevel === '30d') upTo30++;
    else if (item.urgencyLevel === 'ok') upToDate++;
  });

  const urgentAlertsList = overview
    .filter(item => ['expired', '7d', '14d', '30d'].includes(item.urgencyLevel))
    .sort((a, b) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999));

  return {
    overview,
    metrics: {
      total: overview.length,
      expired,
      upTo7,
      upTo14,
      upTo30,
      upToDate,
      totalPendingOrAlert: expired + upTo7 + upTo14 + upTo30,
      urgentAlertsList
    }
  };
};

export default function OccupationalExamsTab({
  employees = [],
  occupationalExams = [],
  sectors = [],
  activeUnitId = 'betim',
  onRefreshExams,
  onOpenEmployee,
  onNotify,
  logAudit,
  pendingExamRequest = null,
  onConsumeExamRequest
}) {
  const [examSearchTerm, setExamSearchTerm] = useState('');
  const [examFilterContract, setExamFilterContract] = useState('all');
  const [examFilterType, setExamFilterType] = useState('all');
  const [examFilterStatus, setExamFilterStatus] = useState('all');
  const [examSortConfig, setExamSortConfig] = useState({ key: 'nextDueDate', direction: 'asc' });

  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [examFile, setExamFile] = useState(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [localFeedback, setLocalFeedback] = useState({ text: '', type: '' });

  const [examForm, setExamForm] = useState({
    employeeId: '',
    employeeName: '',
    cpf: '',
    role: '',
    contractType: 'CLT',
    examType: 'Periódico',
    examDate: '',
    nextDueDate: '',
    result: 'Apto',
    doctorName: '',
    clinicName: '',
    docUrl: '',
    fileName: '',
    fileSize: null,
    notes: ''
  });

  const notify = (msg, type = 'success') => {
    if (onNotify) {
      onNotify(msg, type);
    } else {
      setLocalFeedback({ text: msg, type });
      setTimeout(() => setLocalFeedback({ text: '', type: '' }), 4500);
    }
  };

  const { overview: employeesExamOverview, metrics: examAlertMetrics } = useMemo(
    () => computeEmployeesExamOverview(employees, occupationalExams),
    [employees, occupationalExams]
  );

  const filteredExamOverview = useMemo(() => {
    return employeesExamOverview
      .filter(item => {
        const matchesSearch =
          !examSearchTerm ||
          item.employeeName.toLowerCase().includes(examSearchTerm.toLowerCase()) ||
          item.cpf.includes(examSearchTerm) ||
          (item.role && item.role.toLowerCase().includes(examSearchTerm.toLowerCase())) ||
          (item.lastExam?.clinicName && item.lastExam.clinicName.toLowerCase().includes(examSearchTerm.toLowerCase())) ||
          (item.lastExam?.doctorName && item.lastExam.doctorName.toLowerCase().includes(examSearchTerm.toLowerCase()));

        const matchesContract = examFilterContract === 'all' || item.contractType === examFilterContract;
        const matchesType =
          examFilterType === 'all' ||
          item.lastExamType === examFilterType ||
          (item.lastExam && item.lastExam.examType === examFilterType);

        const matchesStatus =
          examFilterStatus === 'all' ||
          (examFilterStatus === 'expired' && item.urgencyLevel === 'expired') ||
          (examFilterStatus === '7d' && item.urgencyLevel === '7d') ||
          (examFilterStatus === '14d' && item.urgencyLevel === '14d') ||
          (examFilterStatus === '30d' && item.urgencyLevel === '30d') ||
          (examFilterStatus === 'urgent_all' && ['expired', '7d', '14d', '30d'].includes(item.urgencyLevel)) ||
          (examFilterStatus === 'ok' && item.urgencyLevel === 'ok');

        return matchesSearch && matchesContract && matchesType && matchesStatus;
      })
      .sort((a, b) => {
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
    const activeEmps = employees.filter(e => e.status !== 'Inativo');
    const targetEmp = empOrOverview?.employee || empOrOverview || activeEmps[0];
    const today = new Date().toISOString().substring(0, 10);

    setExamForm({
      employeeId: targetEmp ? targetEmp.id : '',
      employeeName: targetEmp ? targetEmp.name : '',
      cpf: targetEmp ? (targetEmp.cpf || '') : '',
      role: targetEmp ? (targetEmp.role || '') : '',
      contractType: targetEmp ? (targetEmp.contractType || 'CLT') : 'CLT',
      examType: 'Periódico',
      examDate: today,
      nextDueDate: addOneYear(today),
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

  useEffect(() => {
    if (pendingExamRequest) {
      handleOpenExamAdd(pendingExamRequest.employee || null);
      if (onConsumeExamRequest) onConsumeExamRequest();
    }
  }, [pendingExamRequest]);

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

  useEffect(() => {
    if (pendingExamRequest) {
      handleOpenExamAdd(pendingExamRequest.employee || null);
      if (onConsumeExamRequest) onConsumeExamRequest();
    }
  }, [pendingExamRequest]);

  const handleSaveExam = async (e) => {
    e.preventDefault();
    if (!examForm.employeeId) return notify('Selecione um colaborador.', 'warning');
    if (!examForm.examDate) return notify('Informe a data do exame.', 'warning');

    setActionLoading(true);
    try {
      const selectedEmp = employees.find(emp => emp.id === examForm.employeeId);
      let cloudDocUrl = examForm.docUrl || '';
      let cloudFileName = examForm.fileName || '';
      let cloudFileSize = examForm.fileSize || null;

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
          notify('Erro ao enviar arquivo para o Cloud Storage. Verifique a conexão.', 'danger');
          setActionLoading(false);
          setIsUploadingFile(false);
          return;
        }
      }

      const targetUnit = activeUnitId === 'all' ? (selectedEmp?.unitId || 'betim') : activeUnitId;
      const dataToSave = {
        ...examForm,
        docUrl: cloudDocUrl,
        fileName: cloudFileName,
        fileSize: cloudFileSize,
        employeeName: selectedEmp ? selectedEmp.name : examForm.employeeName,
        cpf: selectedEmp ? (selectedEmp.cpf || examForm.cpf) : examForm.cpf,
        role: selectedEmp ? (selectedEmp.role || examForm.role) : examForm.role,
        contractType: selectedEmp ? (selectedEmp.contractType || examForm.contractType) : examForm.contractType,
        unitId: targetUnit,
        unit: targetUnit === 'taguatinga' ? 'Taguatinga' : 'Betim',
        units: [targetUnit]
      };

      if (editingExam && editingExam.id) {
        await dbService.updateOccupationalExam(editingExam.id, dataToSave);
        notify('Exame ocupacional e documentos salvos com sucesso na nuvem!', 'success');
        if (logAudit) logAudit('Editar Exame ASO', `Atualizou ASO de ${dataToSave.employeeName} (${dataToSave.examType})`);
      } else {
        await dbService.createOccupationalExam(dataToSave);
        notify('Exame ocupacional e documentos salvos com sucesso na nuvem!', 'success');
        if (logAudit) logAudit('Cadastrar Exame ASO', `Registrou novo ASO para ${dataToSave.employeeName} (${dataToSave.examType})`);
      }

      setShowExamModal(false);
      setExamFile(null);
      if (onRefreshExams) await onRefreshExams();
    } catch (err) {
      console.error(err);
      notify('Erro ao salvar exame ocupacional.', 'danger');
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
      if (examToDelete && examToDelete.docUrl && examToDelete.docUrl.startsWith('http') && dbService.deleteFileFromStorage) {
        try {
          await dbService.deleteFileFromStorage(examToDelete.docUrl);
        } catch (delErr) {
          console.warn('Erro ao remover arquivo da nuvem:', delErr);
        }
      }
      await dbService.deleteOccupationalExam(examId);
      notify('Registro de exame excluído!', 'success');
      if (logAudit) logAudit('Excluir Exame ASO', `Excluiu exame ID ${examId}`);
      if (onRefreshExams) await onRefreshExams();
    } catch (err) {
      console.error(err);
      notify('Erro ao excluir registro de exame.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {localFeedback.text && (
        <div style={{
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          fontSize: '0.85rem',
          fontWeight: '600',
          backgroundColor: localFeedback.type === 'danger' ? '#fef2f2' : localFeedback.type === 'warning' ? '#fffbeb' : '#f0fdf4',
          color: localFeedback.type === 'danger' ? '#991b1b' : localFeedback.type === 'warning' ? '#92400e' : '#166534',
          border: `1px solid ${localFeedback.type === 'danger' ? '#fca5a5' : localFeedback.type === 'warning' ? '#fde68a' : '#bbf7d0'}`
        }}>
          {localFeedback.text}
        </div>
      )}

      {/* Top Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
        <div style={{ ...styles.kpiCard, borderLeft: '4px solid #0284c7', padding: '1rem' }}>
          <span style={styles.kpiLabel}>Total</span>
          <span style={{ ...styles.kpiVal, color: '#0284c7', fontSize: '1.6rem' }}>{examAlertMetrics.total}</span>
          <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.2rem' }}>CLT e PJ monitorados</span>
        </div>

        <div
          onClick={() => setExamFilterStatus(examFilterStatus === 'expired' ? 'all' : 'expired')}
          style={{ ...styles.kpiCard, borderLeft: '4px solid #ef4444', padding: '1rem', cursor: 'pointer', backgroundColor: examFilterStatus === 'expired' ? '#fee2e2' : '#fff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ ...styles.kpiLabel, color: '#ef4444' }}>Vencidos</span>
            <ShieldAlert size={16} color="#ef4444" />
          </div>
          <span style={{ ...styles.kpiVal, color: '#ef4444', fontSize: '1.6rem' }}>{examAlertMetrics.expired}</span>
          <span style={{ fontSize: '0.72rem', color: '#991b1b', marginTop: '0.2rem' }}>Exames expirados</span>
        </div>

        <div
          onClick={() => setExamFilterStatus(examFilterStatus === '7d' ? 'all' : '7d')}
          style={{ ...styles.kpiCard, borderLeft: '4px solid #dc2626', padding: '1rem', cursor: 'pointer', backgroundColor: examFilterStatus === '7d' ? '#fecaca' : '#fff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ ...styles.kpiLabel, color: '#dc2626' }}>7 Dias</span>
            <Clock size={16} color="#dc2626" />
          </div>
          <span style={{ ...styles.kpiVal, color: '#dc2626', fontSize: '1.6rem' }}>{examAlertMetrics.upTo7}</span>
          <span style={{ fontSize: '0.72rem', color: '#991b1b', marginTop: '0.2rem' }}>Vencem em até 7d</span>
        </div>

        <div
          onClick={() => setExamFilterStatus(examFilterStatus === '14d' ? 'all' : '14d')}
          style={{ ...styles.kpiCard, borderLeft: '4px solid #ea580c', padding: '1rem', cursor: 'pointer', backgroundColor: examFilterStatus === '14d' ? '#ffedd5' : '#fff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ ...styles.kpiLabel, color: '#ea580c' }}>14 Dias</span>
            <AlertTriangle size={16} color="#ea580c" />
          </div>
          <span style={{ ...styles.kpiVal, color: '#ea580c', fontSize: '1.6rem' }}>{examAlertMetrics.upTo14}</span>
          <span style={{ fontSize: '0.72rem', color: '#9a3412', marginTop: '0.2rem' }}>Vencem em até 14d</span>
        </div>

        <div
          onClick={() => setExamFilterStatus(examFilterStatus === '30d' ? 'all' : '30d')}
          style={{ ...styles.kpiCard, borderLeft: '4px solid #d97706', padding: '1rem', cursor: 'pointer', backgroundColor: examFilterStatus === '30d' ? '#fef3c7' : '#fff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ ...styles.kpiLabel, color: '#d97706' }}>30 Dias</span>
            <Calendar size={16} color="#d97706" />
          </div>
          <span style={{ ...styles.kpiVal, color: '#d97706', fontSize: '1.6rem' }}>{examAlertMetrics.upTo30}</span>
          <span style={{ fontSize: '0.72rem', color: '#92400e', marginTop: '0.2rem' }}>Vencem em até 30d</span>
        </div>

        <div
          onClick={() => setExamFilterStatus(examFilterStatus === 'ok' ? 'all' : 'ok')}
          style={{ ...styles.kpiCard, borderLeft: '4px solid #10b981', padding: '1rem', cursor: 'pointer', backgroundColor: examFilterStatus === 'ok' ? '#d1fae5' : '#fff' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ ...styles.kpiLabel, color: '#10b981' }}>Em Dia</span>
            <CheckCircle2 size={16} color="#10b981" />
          </div>
          <span style={{ ...styles.kpiVal, color: '#10b981', fontSize: '1.6rem' }}>{examAlertMetrics.upToDate}</span>
          <span style={{ fontSize: '0.72rem', color: '#065f46', marginTop: '0.2rem' }}>Conformes (&gt; 30d)</span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div style={styles.filtersBar}>
        <div style={styles.searchWrapper}>
          <Search size={18} style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Pesquisar por colaborador, CPF, cargo, clínica ou médico..."
            value={examSearchTerm}
            onChange={e => setExamSearchTerm(e.target.value)}
            style={styles.searchInput}
          />
        </div>

        <div style={styles.selectsWrapper}>
          <select value={examFilterContract} onChange={e => setExamFilterContract(e.target.value)} style={styles.filterSelect}>
            <option value="all">Vínculo: Todos</option>
            <option value="CLT">Apenas CLT</option>
            <option value="PJ">Apenas PJ</option>
          </select>

          <select value={examFilterType} onChange={e => setExamFilterType(e.target.value)} style={styles.filterSelect}>
            <option value="all">Exame: Todos</option>
            <option value="Admissional">Admissional</option>
            <option value="Periódico">Periódico</option>
            <option value="Demissional">Demissional</option>
            <option value="Mudança de Função">Mudança de Função</option>
            <option value="Retorno ao Trabalho">Retorno ao Trabalho</option>
          </select>

          <select value={examFilterStatus} onChange={e => setExamFilterStatus(e.target.value)} style={styles.filterSelect}>
            <option value="all">Status: Todos ({employeesExamOverview.length})</option>
            <option value="urgent_all">⚠️ Todos Alertas (Vencidos + &lt;30d)</option>
            <option value="expired">🚨 Vencidos ({examAlertMetrics.expired})</option>
            <option value="7d">🔴 7 Dias ({examAlertMetrics.upTo7})</option>
            <option value="14d">🟠 14 Dias ({examAlertMetrics.upTo14})</option>
            <option value="30d">🟡 30 Dias ({examAlertMetrics.upTo30})</option>
            <option value="ok">🟢 Em Dia ({examAlertMetrics.upToDate})</option>
          </select>

          <button
            type="button"
            onClick={() => handleOpenExamAdd()}
            style={styles.addBtn}
          >
            <Plus size={16} /> Lançar ASO
          </button>
        </div>
      </div>

      {/* Exams Table */}
      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.thSortable} onClick={() => handleExamSort('employeeName')}>
                <div style={styles.thInner}>Colaborador {renderExamSortIcon('employeeName')}</div>
              </th>
              <th style={styles.thSortable} onClick={() => handleExamSort('contractType')}>
                <div style={styles.thInner}>Vínculo {renderExamSortIcon('contractType')}</div>
              </th>
              <th style={styles.thSortable} onClick={() => handleExamSort('role')}>
                <div style={styles.thInner}>Cargo {renderExamSortIcon('role')}</div>
              </th>
              <th style={styles.thSortable} onClick={() => handleExamSort('lastExamDate')}>
                <div style={styles.thInner}>Exame {renderExamSortIcon('lastExamDate')}</div>
              </th>
              <th style={styles.thSortable} onClick={() => handleExamSort('nextDueDate')}>
                <div style={styles.thInner}>Vencimento {renderExamSortIcon('nextDueDate')}</div>
              </th>
              <th style={styles.th}>Resultado</th>
              <th style={styles.th}>Local</th>
              <th style={styles.th}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filteredExamOverview.length === 0 ? (
              <tr>
                <td colSpan="8" style={styles.noDataCell}>
                  Nenhum registro de exame ocupacional encontrado para os filtros selecionados.
                </td>
              </tr>
            ) : (
              filteredExamOverview.map(item => (
                <tr key={item.employeeId} style={styles.tr}>
                  <td style={styles.td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      {item.employee?.photo ? (
                        <img src={item.employee.photo} alt={item.employeeName} style={styles.tablePhoto} />
                      ) : (
                        <div style={styles.tablePhotoPlaceholder}>
                          {item.employeeName.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        {onOpenEmployee ? (
                          <strong
                            onClick={() => onOpenEmployee(item.employeeName)}
                            style={{ color: '#0284c7', cursor: 'pointer', textDecoration: 'underline' }}
                            title="Abrir ficha do colaborador"
                          >
                            {item.employeeName}
                          </strong>
                        ) : (
                          <strong style={{ color: '#0f172a' }}>{item.employeeName}</strong>
                        )}
                        <span style={styles.listSubText}>CPF: {item.cpf || '-'}</span>
                      </div>
                    </div>
                  </td>
                  <td style={styles.td}>
                    <span style={{
                      fontSize: '0.72rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '6px',
                      backgroundColor: item.contractType === 'PJ' ? '#ede9fe' : '#e0f2fe',
                      color: item.contractType === 'PJ' ? '#6d28d9' : '#0369a1',
                      fontWeight: '700'
                    }}>
                      {item.contractType}
                    </span>
                  </td>
                  <td style={{ ...styles.td, fontSize: '0.85rem' }}>
                    <div>{item.role || 'Geral'}</div>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      {(sectors || []).find(s => s.id === item.sectorId)?.name || item.employee?.sector || ''}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <div>
                      <strong style={{ fontSize: '0.85rem' }}>{item.lastExamType}</strong>
                    </div>
                    <span style={styles.listSubText}>
                      {item.lastExamDate ? formatExamDateBR(item.lastExamDate) : 'Não realizado'}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700' }}>
                        {item.nextDueDate ? formatExamDateBR(item.nextDueDate) : '-'}
                      </span>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        padding: '0.15rem 0.45rem',
                        borderRadius: '4px',
                        backgroundColor: item.badgeBg,
                        color: item.statusColor,
                        display: 'inline-block',
                        width: 'fit-content'
                      }}>
                        {item.statusLabel}
                      </span>
                    </div>
                  </td>
                  <td style={styles.td}>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      padding: '0.2rem 0.5rem',
                      borderRadius: '4px',
                      backgroundColor: item.lastExamResult === 'Inapto' ? '#fee2e2' : item.lastExamResult === 'Apto com Restrições' ? '#fef3c7' : '#d1fae5',
                      color: item.lastExamResult === 'Inapto' ? '#dc2626' : item.lastExamResult === 'Apto com Restrições' ? '#d97706' : '#059669'
                    }}>
                      {item.lastExamResult}
                    </span>
                  </td>
                  <td style={{ ...styles.td, fontSize: '0.8rem' }}>
                    <div>{item.lastExam?.clinicName || '-'}</div>
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {item.lastExam?.doctorName || ''}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenExamAdd(item)}
                        style={styles.renewBtn}
                        title="Lançar nova renovação de ASO"
                      >
                        Renovar
                      </button>

                      {item.lastExam && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenExamEdit(item.lastExam)}
                            style={styles.actionBtn}
                            title="Editar último ASO"
                          >
                            <Edit2 size={13} />
                          </button>

                          {item.lastExam.docUrl && (
                            <>
                              <a
                                href={item.lastExam.docUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ ...styles.actionBtn, color: '#0284c7' }}
                                title="Visualizar documento na nuvem"
                              >
                                <Eye size={13} />
                              </a>
                              <a
                                href={item.lastExam.docUrl}
                                download={item.lastExam.fileName || `ASO-${item.employeeName}-${item.lastExamDate}`}
                                style={{ ...styles.actionBtn, color: '#059669' }}
                                title="Baixar ASO"
                              >
                                <Download size={13} />
                              </a>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteExam(item.lastExam.id)}
                            style={{ ...styles.actionBtn, color: '#dc2626' }}
                            title="Excluir ASO"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Occupational Exam (ASO) Modal */}
      {showExamModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '1.1rem', color: '#0f172a' }}>
                <Stethoscope size={20} color="#0284c7" />
                {editingExam ? 'Editar Exame Ocupacional (ASO)' : 'Registrar Exame Ocupacional (ASO)'}
              </h2>
              <button type="button" onClick={() => setShowExamModal(false)} style={styles.modalCloseBtn}><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveExam} style={styles.modalForm}>
              <div style={{ maxHeight: '72vh', overflowY: 'auto', padding: '0.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={styles.fieldLabel}>Colaborador *</label>
                    <select
                      className="form-control"
                      required
                      value={examForm.employeeId}
                      onChange={e => {
                        const empId = e.target.value;
                        const emp = employees.find(x => x.id === empId);
                        setExamForm(prev => ({
                          ...prev,
                          employeeId: empId,
                          employeeName: emp ? emp.name : '',
                          cpf: emp ? (emp.cpf || '') : '',
                          role: emp ? (emp.role || '') : '',
                          contractType: emp ? (emp.contractType || 'CLT') : 'CLT'
                        }));
                      }}
                      style={styles.input}
                    >
                      <option value="">Selecione um colaborador...</option>
                      {employees
                        .filter(e => e.status !== 'Inativo')
                        .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'))
                        .map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({emp.contractType || 'CLT'} - {normalizeSingleWord(emp.role)})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label style={styles.fieldLabel}>Tipo *</label>
                    <select
                      className="form-control"
                      required
                      value={examForm.examType}
                      onChange={e => {
                        const val = e.target.value;
                        setExamForm(prev => ({
                          ...prev,
                          examType: val,
                          nextDueDate: ['Admissional', 'Periódico'].includes(val) ? addOneYear(prev.examDate) : ''
                        }));
                      }}
                      style={styles.input}
                    >
                      <option value="Admissional">Admissional</option>
                      <option value="Periódico">Periódico (Anual)</option>
                      <option value="Demissional">Demissional</option>
                      <option value="Mudança de Função">Mudança de Função</option>
                      <option value="Retorno ao Trabalho">Retorno ao Trabalho</option>
                    </select>
                  </div>

                  <div>
                    <label style={styles.fieldLabel}>Resultado *</label>
                    <select
                      className="form-control"
                      required
                      value={examForm.result}
                      onChange={e => setExamForm(prev => ({ ...prev, result: e.target.value }))}
                      style={styles.input}
                    >
                      <option value="Apto">Apto</option>
                      <option value="Inapto">Inapto</option>
                      <option value="Apto com Restrições">Apto com Restrições</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr 1.5fr', gap: '0.75rem' }}>
                  <div>
                    <label style={styles.fieldLabel}>Exame *</label>
                    <input
                      type="date"
                      className="form-control"
                      required
                      value={examForm.examDate}
                      onChange={e => {
                        const dt = e.target.value;
                        setExamForm(prev => ({
                          ...prev,
                          examDate: dt,
                          nextDueDate: ['Admissional', 'Periódico'].includes(prev.examType) ? addOneYear(dt) : prev.nextDueDate
                        }));
                      }}
                      style={styles.input}
                    />
                  </div>

                  <div>
                    <label style={styles.fieldLabel}>Vencimento</label>
                    <input
                      type="date"
                      className="form-control"
                      value={examForm.nextDueDate}
                      onChange={e => setExamForm(prev => ({ ...prev, nextDueDate: e.target.value }))}
                      style={styles.input}
                    />
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Preenchido com +1 ano.</span>
                  </div>

                  <div>
                    <label style={styles.fieldLabel}>Médico</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ex: Dr. Carlos - CRM/MG 12345"
                      value={examForm.doctorName}
                      onChange={e => setExamForm(prev => ({ ...prev, doctorName: e.target.value }))}
                      style={styles.input}
                    />
                  </div>

                  <div>
                    <label style={styles.fieldLabel}>Clínica</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ex: Climed Saúde Ocupacional"
                      value={examForm.clinicName}
                      onChange={e => setExamForm(prev => ({ ...prev, clinicName: e.target.value }))}
                      style={styles.input}
                    />
                  </div>
                </div>

                <div>
                  <label style={styles.fieldLabel}>Anexo (Nuvem)</label>
                  {examForm.docUrl && !examFile && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: 'rgba(2, 132, 199, 0.08)',
                      borderRadius: '8px',
                      border: '1px solid rgba(2, 132, 199, 0.25)',
                      marginBottom: '0.5rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                        <UploadCloud size={18} color="#0284c7" />
                        <div>
                          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0369a1', display: 'block' }}>
                            {examForm.fileName || 'Documento ASO na Nuvem'}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#0284c7' }}>Armazenado no Cloud Storage</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <a
                          href={examForm.docUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            backgroundColor: '#0284c7',
                            color: '#fff',
                            fontSize: '0.72rem',
                            padding: '0.25rem 0.55rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            textDecoration: 'none',
                            borderRadius: '4px',
                            fontWeight: '600'
                          }}
                        >
                          <Eye size={12} /> Visualizar
                        </a>
                        <button
                          type="button"
                          onClick={() => setExamForm(prev => ({ ...prev, docUrl: '', fileName: '', fileSize: null }))}
                          style={{
                            fontSize: '0.72rem',
                            padding: '0.25rem 0.45rem',
                            borderRadius: '4px',
                            color: '#dc2626',
                            backgroundColor: '#fee2e2',
                            border: '1px solid #fecaca',
                            cursor: 'pointer'
                          }}
                          title="Remover anexo"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  )}

                  {examFile ? (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#ecfdf5',
                      borderRadius: '8px',
                      border: '1px solid #10b981',
                      marginBottom: '0.5rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                        <CheckCircle2 size={18} color="#10b981" />
                        <div>
                          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#065f46', display: 'block', maxWidth: '280px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {examFile.name}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#047857' }}>
                            {(examFile.size / 1024).toFixed(1)} KB • Pronto para upload na nuvem
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExamFile(null)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '0.2rem' }}
                        title="Cancelar seleção deste arquivo"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div style={{
                      border: '2px dashed #cbd5e1',
                      borderRadius: '8px',
                      padding: '0.75rem',
                      textAlign: 'center',
                      backgroundColor: '#f8fafc',
                      cursor: 'pointer',
                      position: 'relative'
                    }}>
                      <input
                        type="file"
                        accept="application/pdf,image/*,.doc,.docx"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) setExamFile(file);
                        }}
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%',
                          opacity: 0,
                          cursor: 'pointer'
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', pointerEvents: 'none' }}>
                        <UploadCloud size={24} color="#0284c7" />
                        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: '#0f172a' }}>
                          {examForm.docUrl ? 'Clique para substituir o documento' : 'Clique ou arraste o comprovante / laudo (PDF ou Imagem)'}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          O arquivo será salvo automaticamente no Firebase Cloud Storage
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label style={styles.fieldLabel}>Observações</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    placeholder="Informações adicionais, orientações médicas ou restrições..."
                    value={examForm.notes}
                    onChange={e => setExamForm(prev => ({ ...prev, notes: e.target.value }))}
                    style={{ ...styles.input, minHeight: '72px' }}
                  />
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowExamModal(false)} style={styles.btnCancel}>
                  Cancelar
                </button>
                <button type="submit" disabled={actionLoading || isUploadingFile} style={styles.btnSave}>
                  {isUploadingFile ? 'Enviando para nuvem...' : actionLoading ? 'Salvando...' : 'Salvar ASO'}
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
  kpiCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
  },
  kpiLabel: {
    fontSize: '0.72rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    color: '#64748b'
  },
  kpiVal: {
    fontWeight: '800',
    lineHeight: 1.15
  },
  filtersBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
    backgroundColor: '#ffffff',
    padding: '0.9rem 1rem',
    borderRadius: '10px',
    border: '1px solid #e2e8f0'
  },
  searchWrapper: {
    position: 'relative',
    flex: '1 1 280px',
    minWidth: '240px'
  },
  searchIcon: {
    position: 'absolute',
    left: '0.75rem',
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#94a3b8'
  },
  searchInput: {
    width: '100%',
    padding: '0.55rem 0.75rem 0.55rem 2.25rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.85rem',
    outline: 'none',
    color: '#0f172a',
    boxSizing: 'border-box'
  },
  selectsWrapper: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
    alignItems: 'center'
  },
  filterSelect: {
    padding: '0.5rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
    backgroundColor: '#ffffff',
    color: '#0f172a'
  },
  addBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.55rem 1rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  tableWrapper: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    overflowX: 'auto',
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    minWidth: '900px'
  },
  th: {
    backgroundColor: '#f8fafc',
    padding: '0.75rem 0.9rem',
    textAlign: 'left',
    fontSize: '0.76rem',
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    borderBottom: '1px solid #e2e8f0'
  },
  thSortable: {
    backgroundColor: '#f8fafc',
    padding: '0.75rem 0.9rem',
    textAlign: 'left',
    fontSize: '0.76rem',
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    borderBottom: '1px solid #e2e8f0',
    cursor: 'pointer',
    userSelect: 'none'
  },
  thInner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9'
  },
  td: {
    padding: '0.7rem 0.9rem',
    fontSize: '0.84rem',
    color: '#334155',
    verticalAlign: 'middle'
  },
  noDataCell: {
    textAlign: 'center',
    padding: '2.5rem',
    color: '#94a3b8',
    fontSize: '0.9rem'
  },
  tablePhoto: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '1px solid #e2e8f0'
  },
  tablePhotoPlaceholder: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '0.78rem',
    backgroundColor: 'rgba(2,132,199,0.1)',
    color: '#0284c7',
    border: '1px solid rgba(2,132,199,0.2)',
    flexShrink: 0
  },
  listSubText: {
    display: 'block',
    fontSize: '0.74rem',
    color: '#64748b'
  },
  renewBtn: {
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    padding: '0.3rem 0.6rem',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  actionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.32rem 0.45rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#475569',
    cursor: 'pointer',
    textDecoration: 'none'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
    padding: '1rem'
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '900px',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  },
  modalHeader: {
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer'
  },
  modalForm: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  fieldLabel: {
    display: 'block',
    fontSize: '0.76rem',
    fontWeight: '700',
    color: '#475569',
    marginBottom: '0.25rem'
  },
  input: {
    width: '100%',
    padding: '0.5rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.85rem',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box'
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.6rem',
    paddingTop: '0.75rem',
    borderTop: '1px solid #e2e8f0'
  },
  btnCancel: {
    padding: '0.55rem 1rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  btnSave: {
    padding: '0.55rem 1.15rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontSize: '0.85rem',
    fontWeight: '700',
    cursor: 'pointer'
  }
};
