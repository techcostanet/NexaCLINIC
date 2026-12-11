import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, Clock, User, HeartPulse, Building2, Plus, 
  ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle, MessageSquare, Check, X,
  Search, RefreshCw, Phone, Edit2, Trash2, ArrowRight, UserCheck, ShieldAlert, Sparkles,
  Send, Users, Eye, Filter, Zap, Cake, HelpCircle, Lock, Award, Sliders, ExternalLink,
  Tv, Radio, Volume2, Copy, XCircle, Ban, Play
} from 'lucide-react';
import { dbService } from '../firebase';
import { isBrazilianHoliday, getBrazilianHolidays } from '../utils/brazilHolidays';
import DoctorScheduleModal from './calendar/DoctorScheduleModal';
import ScheduleBlockModal from './calendar/ScheduleBlockModal';
import CalendarReportsModal from './CalendarReportsModal';
import TvTipsManagerModal from './tv/TvTipsManagerModal';
import QRCode from 'qrcode';
import { formatDoctorDisplayName, sortDoctorsByName } from '../utils/doctorFormatters';
import { getDoctorColor } from '../utils/doctorColors';
import { 
  AVAILABLE_ROOMS,
  toLocalDateStr,
  generateDoctorTimeSlots, 
  isDoctorAttendingOnDate, 
  getDoctorDayShiftSummary, 
  findNextAttendingDate, 
  WEEKDAY_NAMES, 
  getDayOfWeekFromDate 
} from '../utils/scheduleSlots';
import { useUnit } from '../contexts/UnitContext';
import ModuleHeader from './common/ModuleHeader';

export default function CalendarPanel({ currentUser, isReportsOpen, setIsReportsOpen }) {
  const { activeUnitId, filterByActiveUnit, matchItemUnit } = useUnit();

  // Navigation & View Mode
  const [viewMode, setViewMode] = useState('day'); // 'day' | 'rooms' | 'week' | 'month'
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Data States
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [scheduleBlocks, setScheduleBlocks] = useState([]);
  const [tenantSettings, setTenantSettings] = useState({ name: 'Nexa Clínica', cnpj: '00.000.000/0001-00', logo: '' });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Filter States
  const [selectedDoctorId, setSelectedDoctorId] = useState('all');
  const [selectedRoom, setSelectedRoom] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [showDoctorScheduleModal, setShowDoctorScheduleModal] = useState(false);
  const [showScheduleBlockModal, setShowScheduleBlockModal] = useState(false);
  const [showTvModal, setShowTvModal] = useState(false);
  const [showTvTipsModal, setShowTvTipsModal] = useState(false);
  const [calledApts, setCalledApts] = useState({});
  const [copiedTvLink, setCopiedTvLink] = useState(false);
  const [tvShowTips, setTvShowTips] = useState(false);
  const [sendingTvTest, setSendingTvTest] = useState(false);
  const [showLegendPopover, setShowLegendPopover] = useState(false);
  const [tvQrDataUrl, setTvQrDataUrl] = useState('');
  const [editingApt, setEditingApt] = useState(null);
  const [patientSearchInModal, setPatientSearchInModal] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  
  const [aptForm, setAptForm] = useState({
    patientId: '',
    patientName: '',
    patientPhone: '',
    patientCpf: '',
    patientBirthDate: '',
    doctorId: '',
    date: toLocalDateStr(new Date()),
    time: '09:00',
    endTime: '09:30',
    type: 'Primeira Consulta',
    room: 'Consultório 1',
    status: 'Agendado',
    isEncaixe: false,
    notes: ''
  });

  const defaultTimeSlots = [
    '07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'
  ];

  const availableRooms = AVAILABLE_ROOMS;

  // Helper to calculate age from birthDate (YYYY-MM-DD)
  const calculateAge = (birthDateStr) => {
    if (!birthDateStr) return null;
    const parts = birthDateStr.split('-');
    if (parts.length !== 3) return null;
    const birth = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age >= 0 ? `${age} anos` : null;
  };

  // Helper to add minutes to HH:mm string
  const addMinutesToTime = (timeStr, mins = 30) => {
    if (!timeStr || !timeStr.includes(':')) return '';
    const [h, m] = timeStr.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return '';
    const totalMins = h * 60 + m + mins;
    const newH = Math.floor(totalMins / 60) % 24;
    const newM = totalMins % 60;
    return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
  };

  useEffect(() => {
    fetchData();

    // Listener em tempo real para sincronização de chamadas e configurações da TV
    const unsub = dbService.subscribeToPatientCalls ? dbService.subscribeToPatientCalls(activeUnitId, (callList) => {
      const callMap = {};
      (callList || []).forEach(c => {
        if (c.appointmentId) {
          callMap[c.appointmentId] = Math.max(callMap[c.appointmentId] || 0, c.callCount || 1);
        }
      });
      setCalledApts(callMap);
    }) : () => {};

    const unsubTvCfg = dbService.subscribeToTvPanelSettings ? dbService.subscribeToTvPanelSettings((cfg) => {
      setTvShowTips(cfg?.showTips === true);
    }) : () => {};

    return () => {
      if (typeof unsub === 'function') unsub();
      if (typeof unsubTvCfg === 'function') unsubTvCfg();
    };
  }, [activeUnitId]);

  useEffect(() => {
    if (showTvModal) {
      const tvUrl = `${window.location.origin}/tv${activeUnitId && activeUnitId !== 'all' ? `/${activeUnitId}` : ''}`;
      QRCode.toDataURL(tvUrl, { width: 140, margin: 1, color: { dark: '#0284c7', light: '#ffffff' } })
        .then(url => setTvQrDataUrl(url))
        .catch(err => console.error('Erro ao gerar QR Code TV:', err));
    }
  }, [showTvModal, activeUnitId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (dbService.syncFullProfessionalResetV3) {
        await dbService.syncFullProfessionalResetV3();
      }
      if (dbService.syncCalendarExactGradesV4) {
        await dbService.syncCalendarExactGradesV4();
      }

      const [aptList, patList, userList, schedList, blockList, tenantData, recentCalls] = await Promise.all([
        dbService.getAppointments(),
        dbService.getPatients(),
        dbService.getUsers(),
        dbService.getDoctorSchedules(),
        dbService.getScheduleBlocks(),
        dbService.getTenantSettings ? dbService.getTenantSettings().catch(() => null) : Promise.resolve(null),
        dbService.getRecentPatientCalls ? dbService.getRecentPatientCalls(activeUnitId).catch(() => []) : Promise.resolve([])
      ]);

      setAppointments(aptList || []);
      setPatients(patList || []);
      setDoctorSchedules(schedList || []);
      setScheduleBlocks(blockList || []);
      if (tenantData && tenantData.name) {
        setTenantSettings(tenantData);
      }
      if (recentCalls && Array.isArray(recentCalls)) {
        const callMap = {};
        recentCalls.forEach(c => {
          if (c.appointmentId) {
            callMap[c.appointmentId] = Math.max(callMap[c.appointmentId] || 0, c.callCount || 1);
          }
        });
        setCalledApts(callMap);
      }

      // Filter active clinical professionals / doctors (exclude admin@clinica.com and inactive users)
      const isUserActive = (u) => u.status !== 'inactive' && u.status !== 'Inativo';
      const docList = (userList || []).filter(u => {
        if (!isUserActive(u)) return false;
        const email = (u.email || '').toLowerCase().trim();
        if (email === 'admin@clinica.com') return false;
        return (
          u.role === 'professional' ||
          u.role === 'doctor' ||
          u.role === 'clinical' ||
          (u.allowedSectors && (u.allowedSectors.includes('medica') || u.allowedSectors.includes('consultorio') || u.allowedSectors.includes('psicologia')))
        );
      });
      const fallbackDocs = (userList || []).filter(u => isUserActive(u) && (u.email || '').toLowerCase().trim() !== 'admin@clinica.com');
      const finalDocs = sortDoctorsByName(docList.length > 0 ? docList : fallbackDocs);
      setDoctors(finalDocs);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao carregar dados da agenda em tempo real.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4500);
  };

  // Filtragem de Dados pela Unidade Ativa
  const currentAppointments = useMemo(() => filterByActiveUnit(appointments), [appointments, activeUnitId, filterByActiveUnit]);
  const currentPatients = useMemo(
    () => filterByActiveUnit(patients).filter(p => p.treatmentStatus !== 'Óbito'),
    [patients, activeUnitId, filterByActiveUnit]
  );
  const currentDoctorSchedules = useMemo(() => filterByActiveUnit(doctorSchedules), [doctorSchedules, activeUnitId, filterByActiveUnit]);
  const currentScheduleBlocks = useMemo(() => filterByActiveUnit(scheduleBlocks), [scheduleBlocks, activeUnitId, filterByActiveUnit]);

  // Date Navigation
  const handleNavigateDate = (direction) => {
    const next = new Date(currentDate);
    if (viewMode === 'day' || viewMode === 'rooms') {
      next.setDate(next.getDate() + direction);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + direction * 7);
    } else if (viewMode === 'month') {
      next.setMonth(next.getMonth() + direction);
    }
    setCurrentDate(next);
  };

  const handleGoToToday = () => {
    setCurrentDate(new Date());
  };

  // Helper to get doctor schedule duration
  const getDoctorDuration = (docId) => {
    const s = currentDoctorSchedules.find(sc => sc.doctorId === docId) || doctorSchedules.find(sc => sc.doctorId === docId);
    return s?.slotDuration || 30;
  };

  // Open Add Modal
  const handleOpenAddModal = (initialSlot = null) => {
    setEditingApt(null);
    setPatientSearchInModal('');
    setShowPatientDropdown(false);
    const todayStr = toLocalDateStr(currentDate);
    const initialDocId = initialSlot?.doctorId || (selectedDoctorId !== 'all' ? selectedDoctorId : doctors[0]?.uid || '');
    const duration = getDoctorDuration(initialDocId);
    const initialTime = initialSlot?.time || '09:00';

    setAptForm({
      patientId: '',
      patientName: '',
      patientPhone: '',
      patientCpf: '',
      patientBirthDate: '',
      doctorId: initialDocId,
      date: initialSlot?.date || todayStr,
      time: initialTime,
      endTime: initialSlot?.endTime || addMinutesToTime(initialTime, duration),
      type: 'Primeira Consulta',
      room: initialSlot?.room || 'Consultório 1',
      status: 'Agendado',
      isEncaixe: Boolean(initialSlot?.isEncaixe),
      notes: ''
    });
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (apt) => {
    setEditingApt(apt);
    setPatientSearchInModal(apt.patientName || '');
    setShowPatientDropdown(false);
    const duration = getDoctorDuration(apt.doctorId);

    setAptForm({
      patientId: apt.patientId || '',
      patientName: apt.patientName || '',
      patientPhone: apt.patientPhone || '',
      patientCpf: apt.patientCpf || '',
      patientBirthDate: apt.patientBirthDate || '',
      doctorId: apt.doctorId || '',
      date: apt.date || '',
      time: apt.time || '09:00',
      endTime: apt.endTime || addMinutesToTime(apt.time || '09:00', duration),
      type: apt.type || 'Primeira Consulta',
      room: apt.room || 'Consultório 1',
      status: apt.status || 'Agendado',
      isEncaixe: Boolean(apt.isEncaixe),
      notes: apt.notes || ''
    });
    setShowModal(true);
  };

  // Conflict / Multiple Patients Check in real time
  const conflictingAppointments = useMemo(() => {
    if (!aptForm.doctorId || !aptForm.date || !aptForm.time) return [];
    return currentAppointments.filter(apt => 
      apt.id !== editingApt?.id &&
      apt.doctorId === aptForm.doctorId && 
      apt.date === aptForm.date && 
      apt.time === aptForm.time &&
      apt.status !== 'Cancelado'
    );
  }, [currentAppointments, editingApt, aptForm.doctorId, aptForm.date, aptForm.time]);

  // Check if chosen modal date is holiday
  const modalDateHoliday = useMemo(() => {
    return isBrazilianHoliday(aptForm.date);
  }, [aptForm.date]);

  // Check if chosen doctor is blocked on modal date
  const modalDoctorBlock = useMemo(() => {
    if (!aptForm.doctorId || !aptForm.date) return null;
    return currentScheduleBlocks.find(b => 
      (b.doctorId === 'all' || b.doctorId === aptForm.doctorId) &&
      aptForm.date >= b.startDate && aptForm.date <= b.endDate
    );
  }, [currentScheduleBlocks, aptForm.doctorId, aptForm.date]);

  // Check if doctor attends on that day of the week
  const modalDoctorDayConfig = useMemo(() => {
    if (!aptForm.doctorId || !aptForm.date) return null;
    const sched = currentDoctorSchedules.find(s => s.doctorId === aptForm.doctorId) || doctorSchedules.find(s => s.doctorId === aptForm.doctorId);
    if (!sched) return null;

    const parts = aptForm.date.split('-');
    if (parts.length !== 3) return null;
    const dayOfWeek = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getDay();
    const isDayActive = (sched.availableDays || []).includes(dayOfWeek);

    return {
      isDayActive,
      dayOfWeek,
      schedule: sched
    };
  }, [currentDoctorSchedules, doctorSchedules, aptForm.doctorId, aptForm.date]);

  // Check doctor's monthly / annual quotas
  const modalDoctorQuotaCheck = useMemo(() => {
    if (!aptForm.doctorId || !aptForm.date) return null;
    const sched = currentDoctorSchedules.find(s => s.doctorId === aptForm.doctorId) || doctorSchedules.find(s => s.doctorId === aptForm.doctorId);
    const monthPrefix = aptForm.date.substring(0, 7); // YYYY-MM
    const [yearKey, monthKey] = monthPrefix.split('-');

    const docMonthApts = currentAppointments.filter(a => 
      a.id !== editingApt?.id &&
      a.doctorId === aptForm.doctorId && 
      a.date && a.date.startsWith(monthPrefix) &&
      a.status !== 'Cancelado'
    );

    const isFirstConsult = (aptForm.type || '').toLowerCase().includes('primeira');
    const isReturn = (aptForm.type || '').toLowerCase().includes('retorno');

    const firstCount = docMonthApts.filter(a => (a.type || '').toLowerCase().includes('primeira')).length;
    const returnCount = docMonthApts.filter(a => (a.type || '').toLowerCase().includes('retorno')).length;

    // Check if custom quota exists in yearlyConfigs for this year and month
    const customMonthCfg = sched?.yearlyConfigs?.[yearKey]?.months?.[monthKey];
    const firstLimit = customMonthCfg?.monthlyFirstConsultLimit ?? (sched?.monthlyFirstConsultLimit ?? 30);
    const returnLimit = customMonthCfg?.monthlyReturnLimit ?? (sched?.monthlyReturnLimit ?? 50);

    return {
      firstCount,
      firstLimit,
      firstExceeded: isFirstConsult && firstCount >= firstLimit,
      returnCount,
      returnLimit,
      returnExceeded: isReturn && returnCount >= returnLimit
    };
  }, [currentDoctorSchedules, doctorSchedules, currentAppointments, editingApt, aptForm.doctorId, aptForm.date, aptForm.type]);

  // Save Appointment (Create or Edit)
  const handleSaveAppointment = async (e) => {
    e.preventDefault();
    if (!aptForm.patientId && !aptForm.patientName.trim()) {
      return showAlert('Selecione um paciente cadastrado ou digite o nome.', 'danger');
    }

    if (!aptForm.doctorId) {
      return showAlert('Selecione o profissional de saúde responsável.', 'danger');
    }

    const docFound = doctors.find(d => d.uid === aptForm.doctorId);
    const docName = docFound ? formatDoctorDisplayName(docFound.name) : 'Profissional Clínico';

    let patName = aptForm.patientName;
    let patPhone = aptForm.patientPhone;
    let patCpf = aptForm.patientCpf;
    let patBirthDate = aptForm.patientBirthDate;

    if (aptForm.patientId) {
      const p = currentPatients.find(pat => pat.id === aptForm.patientId) || patients.find(pat => pat.id === aptForm.patientId);
      if (p) {
        patName = p.name;
        patPhone = p.phone || patPhone;
        patCpf = p.cpf || patCpf;
        patBirthDate = p.birthDate || patBirthDate;
      }
    }

    const finalIsEncaixe = Boolean(aptForm.isEncaixe || conflictingAppointments.length > 0);
    const targetUnitId = editingApt?.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId);
    const targetUnit = editingApt?.unit || (targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim');

    const appointmentPayload = {
      patientId: aptForm.patientId || 'avulso',
      patientName: patName,
      patientPhone: patPhone,
      patientCpf: patCpf,
      patientBirthDate: patBirthDate || '',
      doctorId: aptForm.doctorId,
      doctorName: docName,
      date: aptForm.date,
      time: aptForm.time,
      endTime: aptForm.endTime || addMinutesToTime(aptForm.time, getDoctorDuration(aptForm.doctorId)),
      type: aptForm.type,
      room: aptForm.room || 'Consultório 1',
      status: aptForm.status || 'Agendado',
      isEncaixe: finalIsEncaixe,
      whatsappStatus: editingApt?.whatsappStatus || 'Pendente',
      notes: aptForm.notes || '',
      unitId: targetUnitId,
      unit: targetUnit,
      updatedAt: new Date().toISOString()
    };

    setActionLoading(true);
    try {
      if (editingApt) {
        setAppointments(prev => prev.map(a => a.id === editingApt.id ? { ...a, ...appointmentPayload } : a));
        await dbService.updateAppointment(editingApt.id, appointmentPayload);
        showAlert(`Agendamento de "${patName}" atualizado com sucesso!`);
      } else {
        const created = await dbService.createAppointment(appointmentPayload);
        setAppointments(prev => [...prev, created]);
        const encaixeText = finalIsEncaixe ? ' (Encaixe registrado)' : '';
        showAlert(`Consulta de "${patName}" agendada com sucesso para ${aptForm.date.split('-').reverse().join('/')} às ${aptForm.time}${encaixeText}!`);
      }
      setShowModal(false);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao gravar agendamento na nuvem.', 'danger');
      fetchData();
    } finally {
      setActionLoading(false);
    }
  };

  // Quick Status Update
  const handleUpdateStatus = async (aptId, newStatus) => {
    const now = new Date();
    const nowHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const nowIso = now.toISOString();

    const extraTimestamps = {};
    if (newStatus === 'Aguardando') {
      extraTimestamps.checkInTime = nowHHmm;
      extraTimestamps.arrivedAt = nowIso;
    } else if (newStatus === 'Em Consulta') {
      extraTimestamps.serviceStartTime = nowHHmm;
      extraTimestamps.startedAt = nowIso;
    } else if (newStatus === 'Finalizado') {
      extraTimestamps.finishedTime = nowHHmm;
      extraTimestamps.finishedAt = nowIso;
    }

    const updatePayload = { status: newStatus, ...extraTimestamps };
    setAppointments(prev => prev.map(a => a.id === aptId ? { ...a, ...updatePayload } : a));
    try {
      await dbService.updateAppointment(aptId, updatePayload);
      if (newStatus === 'Aguardando') {
        showAlert('Paciente registrado na Recepção!', 'success');
      } else if (newStatus === 'Em Consulta') {
        showAlert('Atendimento clínico iniciado!', 'success');
      } else if (newStatus === 'Finalizado') {
        showAlert('Atendimento finalizado com sucesso!', 'success');
      } else if (newStatus === 'Faltou') {
        showAlert('Falta (No-Show) registrada com sucesso.', 'warning');
      } else {
        showAlert(`Status atualizado para: ${newStatus}`, 'success');
      }
    } catch (err) {
      console.error(err);
      showAlert('Erro ao atualizar status na nuvem.', 'danger');
      fetchData();
    }
  };

  // Chamar Paciente no Painel da TV
  const handleCallPatient = async (apt) => {
    if (!apt) return;
    try {
      const roomName = apt.room && apt.room !== 'Nenhum' ? apt.room : 'Consultório 1';
      const targetUnitId = apt.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId);
      const targetUnit = apt.unit || (targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim');

      if (dbService.callPatient) {
        await dbService.callPatient({
          patientName: apt.patientName,
          patientId: apt.patientId,
          appointmentId: apt.id,
          room: roomName,
          doctorName: apt.doctorName || 'Médico Responsável',
          unitId: targetUnitId,
          unit: targetUnit
        });
      }

      setCalledApts(prev => ({
        ...prev,
        [apt.id]: (prev[apt.id] || 0) + 1
      }));

      showAlert(`Chamando "${apt.patientName}" no Painel da TV (${roomName})!`, 'success');
    } catch (err) {
      console.error('Erro ao emitir chamada para a TV:', err);
      showAlert('Erro ao emitir chamada para o Painel da TV.', 'danger');
    }
  };

  // WhatsApp Sender
  const handleSendWhatsApp = async (apt) => {
    const rawPhone = (apt.patientPhone || '').replace(/\D/g, '');
    const dateFormatted = apt.date ? apt.date.split('-').reverse().join('/') : '';
    const roomInfo = apt.room && apt.room !== 'Nenhum' ? ` no local *${apt.room}*` : '';
    const timeRange = apt.endTime ? `${apt.time} às ${apt.endTime}` : apt.time;
    const encaixeText = apt.isEncaixe ? ' *(Encaixe)*' : '';
    const clinicName = tenantSettings?.name || 'Clínica';
    const textMsg = `Olá *${apt.patientName}*! 👋\nConfirmamos seu agendamento${encaixeText} de *${apt.type}* com *${apt.doctorName}* na clínica *${clinicName}* para o dia *${dateFormatted}* das *${timeRange}*${roomInfo}.\n\nPor favor, responda *SIM* para confirmar ou nos avise se precisar reagendar.`;
    
    const waUrl = rawPhone.length >= 10 
      ? `https://wa.me/55${rawPhone}?text=${encodeURIComponent(textMsg)}`
      : `https://wa.me/?text=${encodeURIComponent(textMsg)}`;
    
    window.open(waUrl, '_blank');

    try {
      await dbService.updateAppointment(apt.id, { whatsappStatus: 'Enviado' });
      setAppointments(prev => prev.map(a => a.id === apt.id ? { ...a, whatsappStatus: 'Enviado' } : a));
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Appointment
  const handleDeleteAppointment = async (apt) => {
    if (!window.confirm(`Deseja realmente excluir o agendamento de "${apt.patientName}" marcado para ${apt.date.split('-').reverse().join('/')} às ${apt.time}?`)) {
      return;
    }
    setAppointments(prev => prev.filter(a => a.id !== apt.id));
    try {
      await dbService.deleteAppointment(apt.id);
      showAlert(`Agendamento de "${apt.patientName}" removido com sucesso.`);
    } catch (err) {
      console.error(err);
      showAlert('Erro ao excluir agendamento na nuvem.', 'danger');
      fetchData();
    }
  };

  // Navigation helpers for Global Search results
  const handleJumpToAppointmentDate = (dateStr) => {
    if (!dateStr) return;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
      setCurrentDate(new Date(y, m - 1, d));
      setViewMode('day');
      setSearchTerm('');
    }
  };

  // Formatted Current Date (em tempo local sem discrepâncias de fuso)
  const formattedCurrentDate = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = String(currentDate.getMonth() + 1).padStart(2, '0');
    const d = String(currentDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [currentDate]);

  // Brazilian holiday for current date
  const currentHoliday = useMemo(() => {
    return isBrazilianHoliday(formattedCurrentDate);
  }, [formattedCurrentDate]);

  // Active blocks for current date and current doctor filter
  const currentDayBlocks = useMemo(() => {
    return currentScheduleBlocks.filter(b => 
      formattedCurrentDate >= b.startDate && 
      formattedCurrentDate <= b.endDate &&
      (selectedDoctorId === 'all' || b.doctorId === 'all' || b.doctorId === selectedDoctorId)
    );
  }, [currentScheduleBlocks, formattedCurrentDate, selectedDoctorId]);

  // Selected Doctor Object & Schedule Hooks
  const selectedDoctorObj = useMemo(() => {
    if (selectedDoctorId === 'all') return null;
    return doctors.find(d => d.uid === selectedDoctorId) || null;
  }, [doctors, selectedDoctorId]);

  const selectedDoctorSched = useMemo(() => {
    if (selectedDoctorId === 'all') return null;
    return currentDoctorSchedules.find(s => s.doctorId === selectedDoctorId) || 
           doctorSchedules.find(s => s.doctorId === selectedDoctorId) || null;
  }, [currentDoctorSchedules, doctorSchedules, selectedDoctorId]);

  const getResolvedDoctorColor = (docId, docName) => {
    const sched = currentDoctorSchedules.find(s => s.doctorId === docId) ||
                  doctorSchedules.find(s => s.doctorId === docId);
    return getDoctorColor(docId || docName, sched?.colorId || null);
  };

  const selectedDocColor = useMemo(() => {
    if (!selectedDoctorObj) return getDoctorColor('clinica');
    return getDoctorColor(selectedDoctorObj.uid || selectedDoctorObj.name, selectedDoctorSched?.colorId || null);
  }, [selectedDoctorObj, selectedDoctorSched]);

  const isDoctorWorkingToday = useMemo(() => {
    if (!selectedDoctorSched) return false;
    return isDoctorAttendingOnDate(selectedDoctorSched, formattedCurrentDate);
  }, [selectedDoctorSched, formattedCurrentDate]);

  const selectedDoctorDaySummary = useMemo(() => {
    if (!selectedDoctorSched) return null;
    return getDoctorDayShiftSummary(selectedDoctorSched, formattedCurrentDate);
  }, [selectedDoctorSched, formattedCurrentDate]);

  const doctorSlotsForDate = useMemo(() => {
    if (!selectedDoctorSched || !isDoctorWorkingToday) return [];
    return generateDoctorTimeSlots(selectedDoctorSched, formattedCurrentDate);
  }, [selectedDoctorSched, isDoctorWorkingToday, formattedCurrentDate]);

  const nextWorkingDate = useMemo(() => {
    if (selectedDoctorId !== 'all' && selectedDoctorSched && !isDoctorWorkingToday) {
      return findNextAttendingDate(selectedDoctorSched, formattedCurrentDate);
    }
    return null;
  }, [selectedDoctorId, selectedDoctorSched, isDoctorWorkingToday, formattedCurrentDate]);

  // 🔍 GLOBAL SEARCH RESULTS (Searches across ALL days, ALL months, ALL years)
  const globalSearchResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const term = searchTerm.toLowerCase().trim();

    return currentAppointments.filter(apt => {
      // Doctor filter if selected
      if (selectedDoctorId !== 'all' && apt.doctorId !== selectedDoctorId) return false;
      // Room filter if selected
      if (selectedRoom !== 'all' && (apt.room || 'Nenhum') !== selectedRoom) return false;
      // Status filter if selected
      if (selectedStatusFilter !== 'all') {
        if (selectedStatusFilter === 'Encaixe') {
          if (!apt.isEncaixe) return false;
        } else if (apt.status !== selectedStatusFilter) {
          return false;
        }
      }

      // Deep search matching across all fields:
      const nameMatch = (apt.patientName || '').toLowerCase().includes(term);
      const cpfMatch = (apt.patientCpf || '').replace(/\D/g, '').includes(term.replace(/\D/g, '')) || (apt.patientCpf || '').toLowerCase().includes(term);
      const phoneMatch = (apt.patientPhone || '').replace(/\D/g, '').includes(term.replace(/\D/g, '')) || (apt.patientPhone || '').toLowerCase().includes(term);
      const docMatch = (apt.doctorName || '').toLowerCase().includes(term);
      const notesMatch = (apt.notes || '').toLowerCase().includes(term);
      const typeMatch = (apt.type || '').toLowerCase().includes(term);
      const roomMatch = (apt.room || '').toLowerCase().includes(term);
      const statusMatch = (apt.status || '').toLowerCase().includes(term);
      const timeMatch = (apt.time || '').toLowerCase().includes(term);

      // Date matching in multiple formats: '2026-08-24', '24/08/2026', '24/08', '2026', month name
      let dateMatch = false;
      if (apt.date) {
        const dateIso = apt.date; // YYYY-MM-DD
        const dateBr = apt.date.split('-').reverse().join('/'); // DD/MM/YYYY
        const dateBrShort = apt.date.split('-').slice(1).reverse().join('/'); // DD/MM
        const yearStr = apt.date.split('-')[0];
        
        dateMatch = dateIso.includes(term) || dateBr.includes(term) || dateBrShort.includes(term) || yearStr.includes(term);
      }

      return nameMatch || cpfMatch || phoneMatch || docMatch || notesMatch || typeMatch || roomMatch || statusMatch || timeMatch || dateMatch;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.time || '').localeCompare(b.time || ''));
  }, [currentAppointments, searchTerm, selectedDoctorId, selectedRoom, selectedStatusFilter]);

  // Standard Filtered Appointments (for calendar view modes)
  const filteredAppointments = useMemo(() => {
    return currentAppointments.filter(apt => {
      if (selectedDoctorId !== 'all' && apt.doctorId !== selectedDoctorId) return false;
      if (selectedRoom !== 'all' && (apt.room || 'Nenhum') !== selectedRoom) return false;
      if (selectedStatusFilter !== 'all') {
        if (selectedStatusFilter === 'Encaixe') {
          if (!apt.isEncaixe) return false;
        } else if (apt.status !== selectedStatusFilter) {
          return false;
        }
      }
      return true;
    });
  }, [currentAppointments, selectedDoctorId, selectedRoom, selectedStatusFilter]);

  // Current Day KPIs (computed before status filter so clicking a KPI filter never zeros sibling KPIs)
  const dayAppointmentsAllStatus = useMemo(() => {
    return currentAppointments.filter(apt => {
      if (apt.date !== formattedCurrentDate) return false;
      if (selectedDoctorId !== 'all' && apt.doctorId !== selectedDoctorId) return false;
      if (selectedRoom !== 'all' && (apt.room || 'Nenhum') !== selectedRoom) return false;
      return true;
    });
  }, [currentAppointments, formattedCurrentDate, selectedDoctorId, selectedRoom]);

  const dayAppointments = useMemo(() => {
    return filteredAppointments.filter(apt => apt.date === formattedCurrentDate);
  }, [filteredAppointments, formattedCurrentDate]);

  const kpis = useMemo(() => {
    const total = dayAppointmentsAllStatus.length;
    const waiting = dayAppointmentsAllStatus.filter(a => a.status === 'Aguardando').length;
    const inProgress = dayAppointmentsAllStatus.filter(a => a.status === 'Em Consulta').length;
    const finished = dayAppointmentsAllStatus.filter(a => a.status === 'Finalizado').length;
    const confirmed = dayAppointmentsAllStatus.filter(a => a.status === 'Confirmado').length;
    const encaixes = dayAppointmentsAllStatus.filter(a => a.isEncaixe).length;
    return { total, waiting, inProgress, finished, confirmed, encaixes };
  }, [dayAppointmentsAllStatus]);

  // Dynamic Time Slots for Day View
  const dynamicTimeSlots = useMemo(() => {
    const aptTimes = dayAppointments.map(a => a.time).filter(Boolean);

    // Quando um médico específico está selecionado
    if (selectedDoctorId !== 'all') {
      if (selectedDoctorSched) {
        if (isDoctorWorkingToday) {
          const gridTimes = doctorSlotsForDate.map(s => s.time);
          return Array.from(new Set([...gridTimes, ...aptTimes])).sort();
        } else {
          // Dia sem atendimento regular: exibe apenas os horários com agendamentos já existentes (ex: encaixes)
          return Array.from(new Set(aptTimes)).sort();
        }
      } else {
        // Médico sem grade configurada ainda: régua padrão + consultas
        return Array.from(new Set([...defaultTimeSlots, ...aptTimes])).sort();
      }
    }

    // Visão Geral (Todos os Médicos): horários padrão + consultas existentes
    return Array.from(new Set([...defaultTimeSlots, ...aptTimes])).sort();
  }, [dayAppointments, defaultTimeSlots, selectedDoctorId, selectedDoctorSched, isDoctorWorkingToday, doctorSlotsForDate]);

  // Filtered patients for autocomplete modal
  const modalFilteredPatients = useMemo(() => {
    if (!patientSearchInModal.trim()) return [];
    const term = patientSearchInModal.toLowerCase();
    return currentPatients.filter(p => 
      (p.name || '').toLowerCase().includes(term) || 
      (p.cpf || '').includes(term) ||
      (p.phone || '').includes(term)
    ).slice(0, 6);
  }, [currentPatients, patientSearchInModal]);

  const currentModalPatientAge = useMemo(() => {
    return calculateAge(aptForm.patientBirthDate);
  }, [aptForm.patientBirthDate]);

  // =========================================================================
  // VIEW RENDERERS
  // =========================================================================

  const renderStatusIcon = (status, small = false) => {
    const s = status || 'Agendado';
    const iconSize = small ? 13 : 15;
    let IconComp = CalendarIcon;
    let iconColor = '#475569';

    if (s === 'Confirmado') {
      IconComp = CheckCircle2;
      iconColor = '#0284c7';
    } else if (s === 'Aguardando') {
      IconComp = Clock;
      iconColor = '#d97706';
    } else if (s === 'Em Consulta') {
      IconComp = HeartPulse;
      iconColor = '#7c3aed';
    } else if (s === 'Finalizado') {
      IconComp = UserCheck;
      iconColor = '#16a34a';
    } else if (s === 'Faltou') {
      IconComp = XCircle;
      iconColor = '#dc2626';
    } else if (s === 'Cancelado') {
      IconComp = Ban;
      iconColor = '#64748b';
    }

    return (
      <span
        title={`Status: ${s}`}
        aria-label={s}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: small ? '22px' : '28px',
          height: small ? '22px' : '28px',
          borderRadius: small ? '6px' : '8px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          flexShrink: 0
        }}
      >
        <IconComp size={iconSize} color={iconColor} />
      </span>
    );
  };

  const renderAppointmentActions = (apt, { compact = false, showJumpDay = false, includeWhatsApp = false } = {}) => {
    const isTerminal = apt.status === 'Finalizado' || apt.status === 'Cancelado' || apt.status === 'Faltou';
    const baseBtnStyle = compact
      ? {
          padding: '0.24rem',
          borderRadius: '5px',
          border: 'none',
          color: '#ffffff',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        }
      : styles.statusBtn;

    return (
      <div
        onClick={e => e.stopPropagation()}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: compact ? 'flex-start' : 'center',
          gap: compact ? '0.22rem' : '0.3rem',
          flexWrap: 'wrap'
        }}
      >
        {showJumpDay && (
          <button
            type="button"
            onClick={() => handleJumpToAppointmentDate(apt.date)}
            style={styles.jumpDateBtn}
            title="Ir para esta data na grade do dia"
          >
            <ExternalLink size={12} /> {!compact && <span>Ver</span>}
          </button>
        )}

        {!isTerminal && (
          <>
            <button
              type="button"
              onClick={() => handleCallPatient(apt)}
              style={{
                ...baseBtnStyle,
                backgroundColor: calledApts[apt.id] ? '#7c3aed' : '#0284c7',
                boxShadow: calledApts[apt.id] ? '0 0 6px rgba(124, 58, 237, 0.35)' : 'none'
              }}
              title={calledApts[apt.id] ? `Rechamar na TV (${calledApts[apt.id]}x chamado)` : 'Chamar na TV'}
            >
              <Radio size={12} />
              {!compact && <span>{calledApts[apt.id] ? `Rechamar (${calledApts[apt.id]})` : 'Chamar'}</span>}
            </button>

            {apt.status === 'Agendado' && (
              <button
                type="button"
                onClick={() => handleUpdateStatus(apt.id, 'Confirmado')}
                style={{ ...baseBtnStyle, backgroundColor: '#0284c7' }}
                title="Confirmar"
              >
                <Check size={12} />
                {!compact && <span>Confirmar</span>}
              </button>
            )}

            {(apt.status === 'Agendado' || apt.status === 'Confirmado') && (
              <button
                type="button"
                onClick={() => handleUpdateStatus(apt.id, 'Aguardando')}
                style={{ ...baseBtnStyle, backgroundColor: '#d97706' }}
                title="Chegou"
              >
                <UserCheck size={12} />
                {!compact && <span>Chegou</span>}
              </button>
            )}

            {apt.status === 'Aguardando' && (
              <button
                type="button"
                onClick={() => handleUpdateStatus(apt.id, 'Em Consulta')}
                style={{ ...baseBtnStyle, backgroundColor: '#7c3aed' }}
                title="Iniciar"
              >
                <Play size={12} />
                {!compact && <span>Iniciar</span>}
              </button>
            )}

            {apt.status === 'Em Consulta' && (
              <button
                type="button"
                onClick={() => handleUpdateStatus(apt.id, 'Finalizado')}
                style={{ ...baseBtnStyle, backgroundColor: '#16a34a' }}
                title="Finalizar"
              >
                <CheckCircle2 size={12} />
                {!compact && <span>Finalizar</span>}
              </button>
            )}

            {(apt.status === 'Agendado' || apt.status === 'Confirmado' || apt.status === 'Aguardando') && (
              <button
                type="button"
                onClick={() => handleUpdateStatus(apt.id, 'Faltou')}
                style={{ ...baseBtnStyle, backgroundColor: '#dc2626' }}
                title="Faltou"
              >
                <XCircle size={12} />
                {!compact && <span>Faltou</span>}
              </button>
            )}
          </>
        )}

        {(apt.status === 'Faltou' || apt.status === 'Cancelado') && (
          <button
            type="button"
            onClick={() => handleUpdateStatus(apt.id, 'Confirmado')}
            style={{ ...baseBtnStyle, backgroundColor: '#0284c7' }}
            title="Reagendar"
          >
            <RefreshCw size={12} />
            {!compact && <span>Reagendar</span>}
          </button>
        )}

        {includeWhatsApp && (
          <button
            type="button"
            onClick={() => handleSendWhatsApp(apt)}
            style={compact ? { ...styles.iconBtn, padding: '0.24rem', backgroundColor: '#dcfce7', borderColor: '#86efac' } : styles.waActionBtn}
            title="WhatsApp"
          >
            <Send size={12} color="#166534" />
            {!compact && <span>WhatsApp</span>}
          </button>
        )}

        <button
          type="button"
          onClick={() => handleOpenEditModal(apt)}
          style={compact ? { ...styles.iconBtn, padding: '0.24rem' } : styles.iconBtn}
          title="Editar"
        >
          <Edit2 size={12} color="#0891b2" />
        </button>

        <button
          type="button"
          onClick={() => handleDeleteAppointment(apt)}
          style={compact ? { ...styles.iconBtn, padding: '0.24rem', backgroundColor: '#fee2e2', borderColor: '#fca5a5' } : { ...styles.iconBtn, backgroundColor: '#fee2e2' }}
          title="Excluir"
        >
          <Trash2 size={12} color="#dc2626" />
        </button>
      </div>
    );
  };

  // 0. Global Search Results View (Displays when search term is active)
  const renderGlobalSearchView = () => {
    return (
      <div style={styles.searchResultsContainer}>
        <div style={styles.searchResultsHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Search size={18} color="#0891b2" />
            <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>
              Busca Global — {globalSearchResults.length} agendamento(s) encontrado(s) em todos os anos e meses
            </strong>
          </div>
          <button 
            type="button" 
            onClick={() => setSearchTerm('')} 
            style={styles.clearSearchBadgeBtn}
          >
            Limpar Busca
          </button>
        </div>

        {globalSearchResults.length === 0 ? (
          <div style={styles.emptyGlobalSearch}>
            <Search size={32} color="#cbd5e1" />
            <strong style={{ color: '#475569', fontSize: '0.95rem' }}>Nenhum agendamento encontrado</strong>
            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
              Não encontramos resultados para "{searchTerm}" em nenhuma data, mês ou ano.
            </span>
            <button onClick={() => setSearchTerm('')} style={styles.btnSecondarySmall}>
              Limpar Pesquisa
            </button>
          </div>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Data</th>
                  <th style={{ ...styles.th, width: '90px', textAlign: 'center' }}>Horário</th>
                  <th style={styles.th}>Paciente</th>
                  <th style={styles.th}>Médico</th>
                  <th style={styles.th}>WhatsApp</th>
                  <th style={styles.th}>Status</th>
                  <th style={{ ...styles.th, width: '220px', textAlign: 'center' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {globalSearchResults.map(apt => {
                  const patAge = apt.patientBirthDate ? calculateAge(apt.patientBirthDate) : null;
                  const dateFormatted = apt.date ? apt.date.split('-').reverse().join('/') : '-';
                  const dateObj = apt.date ? new Date(apt.date + 'T12:00:00') : null;
                  const weekdayStr = dateObj ? dateObj.toLocaleDateString('pt-BR', { weekday: 'short' }) : '';
                  const aptDocColor = getResolvedDoctorColor(apt.doctorId, apt.doctorName);

                  return (
                    <tr key={apt.id} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: apt.isEncaixe ? '#fffbeb' : '#ffffff', borderLeft: `4px solid ${aptDocColor.primary}` }}>
                      {/* Data */}
                      <td style={{ padding: '0.65rem 0.85rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>{dateFormatted}</strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'capitalize' }}>{weekdayStr}</span>
                        </div>
                      </td>

                      {/* Horário */}
                      <td style={{ padding: '0.65rem 0.85rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <strong style={{ fontSize: '0.88rem', color: '#0891b2' }}>{apt.time}</strong>
                          {apt.endTime && <span style={{ fontSize: '0.68rem', color: '#64748b' }}>{apt.endTime}</span>}
                        </div>
                      </td>

                      {/* Paciente */}
                      <td style={{ padding: '0.65rem 0.85rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>{apt.patientName}</strong>
                            {apt.isEncaixe && (
                              <span style={styles.encaixeBadge}>
                                <Zap size={11} /> ENCAIXE
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', color: '#64748b' }}>
                            <span style={{ fontWeight: '700', color: apt.type?.includes('Primeira') ? '#0891b2' : '#10b981' }}>{apt.type}</span>
                            {patAge && <span>• 🎂 {patAge}</span>}
                            {apt.patientPhone && <span>• 📞 {apt.patientPhone}</span>}
                          </div>
                        </div>
                      </td>

                      {/* Médico & Sala */}
                      <td style={{ padding: '0.65rem 0.85rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <span style={{
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            color: aptDocColor.text,
                            backgroundColor: aptDocColor.badgeBg,
                            padding: '0.12rem 0.45rem',
                            borderRadius: '4px',
                            display: 'inline-block',
                            width: 'fit-content'
                          }}>
                            {apt.doctorName}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{apt.room}</span>
                        </div>
                      </td>

                      {/* WhatsApp */}
                      <td style={{ padding: '0.65rem 0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <span style={{
                            padding: '0.15rem 0.4rem',
                            borderRadius: '4px',
                            fontSize: '0.68rem',
                            fontWeight: '700',
                            backgroundColor: apt.whatsappStatus === 'Confirmado' ? '#dcfce7' : apt.whatsappStatus === 'Recusado' ? '#fee2e2' : '#fef3c7',
                            color: apt.whatsappStatus === 'Confirmado' ? '#166534' : apt.whatsappStatus === 'Recusado' ? '#991b1b' : '#b45309'
                          }}>
                            💬 {apt.whatsappStatus || 'Pendente'}
                          </span>
                          <button onClick={() => handleSendWhatsApp(apt)} style={styles.waActionBtn} title="WhatsApp">
                            <Send size={10} />
                          </button>
                        </div>
                      </td>

                      {/* Status (apenas ícone) */}
                      <td style={{ padding: '0.65rem 0.85rem', textAlign: 'center' }}>
                        {renderStatusIcon(apt.status)}
                      </td>

                      {/* Ações */}
                      <td style={{ padding: '0.65rem 0.85rem', textAlign: 'center' }}>
                        {renderAppointmentActions(apt, { compact: true, showJumpDay: true, includeWhatsApp: false })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  // 1. Day View (Timeline Table)
  const renderDayView = () => {
    // Caso especial: Médico selecionado, possui grade, mas não atende hoje e não há agendamentos extraordinários
    if (selectedDoctorId !== 'all' && selectedDoctorSched && !isDoctorWorkingToday && dayAppointments.length === 0) {
      return (
        <div style={styles.noScheduleDayCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexDirection: 'column' }}>
            <div style={{ ...styles.docAvatarCircle, backgroundColor: selectedDocColor.badgeBg, color: selectedDocColor.text }}>
              <User size={28} />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '1.1rem', color: '#0f172a' }}>
                  {formatDoctorDisplayName(selectedDoctorObj?.name)}
                </strong>
                <span style={{ fontSize: '0.72rem', fontWeight: '700', padding: '0.15rem 0.5rem', borderRadius: '9999px', backgroundColor: '#f1f5f9', color: '#64748b' }}>
                  Sem Atendimento
                </span>
              </div>
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.85rem', color: '#64748b', maxWidth: '480px' }}>
                Este profissional não possui grade de atendimento configurada para <strong>{WEEKDAY_NAMES[getDayOfWeekFromDate(formattedCurrentDate)]}s</strong> ({formattedCurrentDate.split('-').reverse().join('/')}).
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
            {nextWorkingDate && (
              <button
                type="button"
                onClick={() => setCurrentDate(nextWorkingDate.dateObj)}
                style={{ ...styles.btnPrimarySmall, backgroundColor: selectedDocColor.primary }}
              >
                <CalendarIcon size={14} />
                Próximo ({nextWorkingDate.dayName}, {nextWorkingDate.dateStr.split('-').reverse().slice(0, 2).join('/')})
              </button>
            )}
            <button
              type="button"
              onClick={() => handleOpenAddModal({ 
                date: formattedCurrentDate, 
                isEncaixe: true, 
                doctorId: selectedDoctorId, 
                room: selectedDoctorSched?.defaultRoom || 'Consultório 1' 
              })}
              style={styles.btnSecondarySmall}
            >
              <Zap size={14} color="#f59e0b" />
              Encaixe
            </button>
            <button
              type="button"
              onClick={() => setShowDoctorScheduleModal(true)}
              style={styles.btnOutlineSmall}
            >
              <Sliders size={14} />
              Grade
            </button>
          </div>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {/* Banner: Grade Ativa do Médico Selecionado */}
        {selectedDoctorId !== 'all' && selectedDoctorSched && isDoctorWorkingToday && (
          <div style={{
            ...styles.activeDoctorHeaderBanner,
            backgroundColor: selectedDocColor.bg,
            borderColor: selectedDocColor.border,
            color: selectedDocColor.text
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: selectedDocColor.primary }} />
              <strong style={{ fontSize: '0.88rem' }}>Grade • {formatDoctorDisplayName(selectedDoctorObj?.name)}</strong>
              <span style={{ fontSize: '0.78rem', opacity: 0.9 }}>
                • {selectedDoctorDaySummary?.text} ({selectedDoctorSched.defaultRoom || 'Consultório 1'} • {selectedDoctorSched.slotDuration || 30} min)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDoctorScheduleModal(true)}
              style={{ ...styles.manageBlockSmallBtn, backgroundColor: '#ffffff', color: selectedDocColor.primary, borderColor: selectedDocColor.border }}
            >
              Grade
            </button>
          </div>
        )}

        {/* Banner: Dia sem atendimento regular com agendamento extraordinário */}
        {selectedDoctorId !== 'all' && selectedDoctorSched && !isDoctorWorkingToday && dayAppointments.length > 0 && (
          <div style={styles.offScheduleBanner}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <AlertTriangle size={15} color="#d97706" />
              <span>
                Dia sem atendimento regular na grade de <strong>{formatDoctorDisplayName(selectedDoctorObj?.name)}</strong>. Exibindo {dayAppointments.length} agendamento(s) extraordinário(s).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDoctorScheduleModal(true)}
              style={{ ...styles.manageBlockSmallBtn, backgroundColor: '#ffffff', color: '#b45309', borderColor: '#fde68a' }}
            >
              Grade
            </button>
          </div>
        )}

        {/* Banner: Médico sem grade configurada */}
        {selectedDoctorId !== 'all' && !selectedDoctorSched && (
          <div style={styles.noScheduleConfiguredBanner}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Sparkles size={15} color="#2563eb" />
              <span>
                <strong>{formatDoctorDisplayName(selectedDoctorObj?.name)}</strong> ainda não possui grade de atendimento configurada.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDoctorScheduleModal(true)}
              style={{ ...styles.manageBlockSmallBtn, backgroundColor: '#ffffff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
            >
              Configurar
            </button>
          </div>
        )}

        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={{ ...styles.th, width: '130px', textAlign: 'center' }}>Horário</th>
                <th style={styles.th}>Paciente</th>
                <th style={styles.th}>Médico</th>
                <th style={styles.th}>WhatsApp</th>
                <th style={{ ...styles.th, width: '64px', textAlign: 'center' }}>Status</th>
                <th style={{ ...styles.th, width: '210px', textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {dynamicTimeSlots.map(time => {
                const aptsAtThisTime = dayAppointments.filter(a => a.time === time);
                
                const isSlotBlocked = currentDayBlocks.some(b => {
                  if (selectedDoctorId === 'all' && b.doctorId !== 'all') return false;
                  if (b.period === 'Dia Inteiro') return true;
                  if (b.period === 'Manhã') return time < '12:00';
                  if (b.period === 'Tarde') return time >= '12:00';
                  if (b.period === 'Horário') return time >= (b.startTime || '00:00') && time <= (b.endTime || '23:59');
                  return false;
                });

                if (aptsAtThisTime.length === 0) {
                  const gridSlot = doctorSlotsForDate.find(s => s.time === time);
                  const slotDuration = gridSlot?.duration || selectedDoctorSched?.slotDuration || 30;
                  const slotEndTime = gridSlot?.endTime || addMinutesToTime(time, slotDuration);
                  const slotRoom = gridSlot?.room || selectedDoctorSched?.defaultRoom || 'Consultório 1';
                  const isDocGridActive = selectedDoctorId !== 'all' && isDoctorWorkingToday;

                  return (
                    <tr 
                      key={time} 
                      style={{ 
                        ...styles.trEmpty, 
                        backgroundColor: isSlotBlocked ? '#fef2f2' : (isDocGridActive ? selectedDocColor.bg : '#ffffff'),
                        borderLeft: isDocGridActive ? `4px solid ${selectedDocColor.primary}` : 'none'
                      }}
                    >
                      <td style={{ ...styles.tdTime, backgroundColor: isDocGridActive ? selectedDocColor.bg : '#fafbfc' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.2rem' }}>
                          <Clock size={13} color={isSlotBlocked ? '#dc2626' : (isDocGridActive ? selectedDocColor.primary : '#94a3b8')} />
                          <span style={{ fontWeight: '700', fontSize: '0.88rem', color: isSlotBlocked ? '#dc2626' : (isDocGridActive ? selectedDocColor.text : '#64748b') }}>{time}</span>
                        </div>
                      </td>
                      <td colSpan={5} style={styles.tdEmptySlot}>
                        {isSlotBlocked ? (
                          <div style={styles.blockedSlotBanner}>
                            <Lock size={13} color="#dc2626" />
                            <span>Horário Bloqueado</span>
                            <button 
                              type="button" 
                              onClick={() => setShowScheduleBlockModal(true)} 
                              style={styles.manageBlockSmallBtn}
                            >
                              Gerenciar
                            </button>
                          </div>
                        ) : isDocGridActive ? (
                          <button 
                            onClick={() => handleOpenAddModal({ 
                              time, 
                              endTime: slotEndTime, 
                              date: formattedCurrentDate, 
                              doctorId: selectedDoctorId, 
                              room: slotRoom 
                            })} 
                            style={{
                              ...styles.emptySlotBtn,
                              borderColor: selectedDocColor.border,
                              backgroundColor: '#ffffff'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '0 0.25rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <Plus size={13} color={selectedDocColor.primary} />
                                <span style={{ color: selectedDocColor.text }}>
                                  <strong>Livre</strong> • {formatDoctorDisplayName(selectedDoctorObj?.name)}
                                </span>
                                <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                                  ({slotRoom} • {slotDuration} min)
                                </span>
                              </div>
                              <span style={{
                                fontSize: '0.68rem',
                                fontWeight: '700',
                                padding: '0.12rem 0.45rem',
                                borderRadius: '4px',
                                backgroundColor: selectedDocColor.badgeBg,
                                color: selectedDocColor.text
                              }}>
                                Oficial
                              </span>
                            </div>
                          </button>
                        ) : (
                          <button 
                            onClick={() => handleOpenAddModal({ time, date: formattedCurrentDate })} 
                            style={styles.emptySlotBtn}
                          >
                            <Plus size={13} /> Horário Livre — Clique para Agendar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                }

                return (
                  <React.Fragment key={time}>
                    {aptsAtThisTime.map((apt, idx) => {
                      const patAge = apt.patientBirthDate ? calculateAge(apt.patientBirthDate) : null;
                      const isMultiple = aptsAtThisTime.length > 1;
                      const aptDocColor = getResolvedDoctorColor(apt.doctorId, apt.doctorName);

                      return (
                        <tr 
                          key={apt.id} 
                          style={{ 
                            borderBottom: idx === aptsAtThisTime.length - 1 ? '2px solid #e2e8f0' : '1px dashed #e2e8f0',
                            backgroundColor: apt.isEncaixe ? '#fffbeb' : '#ffffff',
                            borderLeft: `4px solid ${aptDocColor.primary}`
                          }}
                        >
                          {idx === 0 ? (
                            <td 
                              rowSpan={aptsAtThisTime.length}
                              style={{ 
                                fontWeight: '800', 
                                color: '#0891b2', 
                                textAlign: 'center', 
                                backgroundColor: '#fafbfc',
                                borderRight: '1px solid #e2e8f0',
                                verticalAlign: 'top',
                                paddingTop: '0.75rem'
                              }}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                  <Clock size={14} />
                                  <span style={{ fontSize: '0.95rem' }}>{time}</span>
                                </div>
                                {apt.endTime && (
                                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>até {apt.endTime}</span>
                                )}
                                {isMultiple && (
                                  <span style={styles.multipleBadge}>
                                    {aptsAtThisTime.length} pacientes
                                  </span>
                                )}
                                <button 
                                  onClick={() => handleOpenAddModal({ time, date: formattedCurrentDate, isEncaixe: true, doctorId: apt.doctorId, room: apt.room })}
                                  style={{ ...styles.addEncaixeBtn, marginTop: '0.4rem' }}
                                  title="Adicionar Encaixe neste horário"
                                >
                                  <Zap size={10} /> + Encaixe
                                </button>
                              </div>
                            </td>
                          ) : null}

                          {/* Paciente Info */}
                          <td style={{ padding: '0.6rem 0.75rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>{apt.patientName}</strong>
                                {apt.isEncaixe && (
                                  <span style={styles.encaixeBadge}>
                                    <Zap size={11} /> ENCAIXE
                                  </span>
                                )}
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#64748b', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: '700', color: apt.type?.includes('Primeira') ? '#0891b2' : '#10b981' }}>
                                  {apt.type}
                                </span>
                                {patAge && (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: '#475569', backgroundColor: '#f1f5f9', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>
                                    <Cake size={11} color="#64748b" /> {patAge}
                                  </span>
                                )}
                                {apt.patientPhone && <span>• 📞 {apt.patientPhone}</span>}
                              </div>
                              
                              {apt.notes && (
                                <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontStyle: 'italic' }}>
                                  Obs: {apt.notes}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Médico & Sala */}
                          <td style={{ padding: '0.6rem 0.75rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                              <span style={{
                                fontWeight: '700',
                                fontSize: '0.8rem',
                                color: aptDocColor.text,
                                backgroundColor: aptDocColor.badgeBg,
                                padding: '0.15rem 0.45rem',
                                borderRadius: '4px',
                                display: 'inline-block',
                                width: 'fit-content'
                              }}>
                                {apt.doctorName}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: apt.room === 'Nenhum' ? '#94a3b8' : '#64748b', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                <Building2 size={12} /> {apt.room}
                              </span>
                            </div>
                          </td>

                        {/* WhatsApp */}
                        <td style={{ padding: '0.6rem 0.75rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <span style={{
                              padding: '0.2rem 0.45rem',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              backgroundColor: apt.whatsappStatus === 'Confirmado' ? '#dcfce7' : apt.whatsappStatus === 'Recusado' ? '#fee2e2' : '#fef3c7',
                              color: apt.whatsappStatus === 'Confirmado' ? '#166534' : apt.whatsappStatus === 'Recusado' ? '#991b1b' : '#b45309'
                            }}>
                              💬 {apt.whatsappStatus || 'Pendente'}
                            </span>
                            <button 
                              onClick={() => handleSendWhatsApp(apt)} 
                              style={styles.waActionBtn}
                              title="Enviar WhatsApp"
                            >
                              <Send size={11} /> Lembrete
                            </button>
                          </div>
                        </td>

                        {/* Status (apenas ícone) */}
                        <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                          {renderStatusIcon(apt.status)}
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                          {renderAppointmentActions(apt, { compact: false, includeWhatsApp: false })}
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

  // 2. Multi-Room Grid View
  const renderRoomsView = () => {
    const extraRooms = Array.from(new Set(
      dayAppointments
        .map(a => a.room || 'Consultório 1')
        .filter(r => !availableRooms.includes(r))
    ));
    const displayRooms = [...availableRooms, ...extraRooms];

    return (
      <div style={styles.roomsContainer}>
        {displayRooms.map(roomName => {
          const roomApts = dayAppointments.filter(a => (a.room || 'Consultório 1') === roomName).sort((a,b) => a.time.localeCompare(b.time));
          return (
            <div key={roomName} style={styles.roomCard}>
              <div style={styles.roomCardHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Building2 size={16} color="#0891b2" />
                  <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>{roomName}</strong>
                </div>
                <span style={styles.roomCountBadge}>{roomApts.length}</span>
              </div>

              <div style={styles.roomCardBody}>
                {roomApts.length === 0 ? (
                  <div style={styles.emptyRoomState}>
                    <span>Nenhum atendimento nesta sala hoje.</span>
                    <button 
                      onClick={() => handleOpenAddModal({ room: roomName, date: formattedCurrentDate })} 
                      style={styles.addSmallBtn}
                    >
                      <Plus size={12} /> Agendar
                    </button>
                  </div>
                ) : (
                  roomApts.map(apt => {
                    const docColor = getResolvedDoctorColor(apt.doctorId, apt.doctorName);
                    return (
                      <div 
                        key={apt.id} 
                        style={{ 
                          ...styles.roomAptItem, 
                          borderLeft: `4px solid ${docColor.primary}`,
                          backgroundColor: apt.isEncaixe ? '#fffbeb' : docColor.bg
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <strong style={{ color: '#0891b2', fontSize: '0.85rem' }}>{apt.time}{apt.endTime ? ` - ${apt.endTime}` : ''}</strong>
                            {apt.isEncaixe && <span style={styles.encaixeBadgeSmall}>⚡ Encaixe</span>}
                          </div>
                          {renderStatusIcon(apt.status, true)}
                        </div>
                        <span style={{ fontWeight: '700', fontSize: '0.85rem', color: '#1e293b' }}>{apt.patientName}</span>
                        <span style={{
                          fontSize: '0.74rem',
                          color: docColor.text,
                          backgroundColor: docColor.badgeBg,
                          padding: '0.1rem 0.4rem',
                          borderRadius: '4px',
                          fontWeight: '700',
                          width: 'fit-content'
                        }}>
                          {apt.doctorName}
                        </span>
                        <div style={{ marginTop: '0.35rem', paddingTop: '0.35rem', borderTop: '1px dashed rgba(148,163,184,0.35)' }}>
                          {renderAppointmentActions(apt, { compact: true, includeWhatsApp: true })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // 3. Weekly Grid View
  const renderWeekView = () => {
    const startOfWeek = new Date(currentDate);
    const dayIndex = startOfWeek.getDay();
    startOfWeek.setDate(startOfWeek.getDate() - dayIndex);

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      weekDays.push(d);
    }

    return (
      <div style={styles.weekContainer}>
        {weekDays.map(dayObj => {
          const formatted = toLocalDateStr(dayObj);
          const dayApts = filteredAppointments.filter(a => a.date === formatted).sort((a,b) => a.time.localeCompare(b.time));
          const isToday = new Date().toDateString() === dayObj.toDateString();
          const dayHoliday = isBrazilianHoliday(formatted);

          return (
            <div key={formatted} style={{ ...styles.weekColumn, backgroundColor: isToday ? '#f0fdfa' : '#ffffff', borderColor: isToday ? '#0891b2' : '#e2e8f0' }}>
              <div style={{ ...styles.weekColHeader, backgroundColor: isToday ? '#e0f2fe' : '#f8fafc' }}>
                <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>
                  {dayObj.toLocaleDateString('pt-BR', { weekday: 'short' })}
                </strong>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700' }}>
                  {dayObj.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                </span>
                {dayHoliday.isHoliday && (
                  <span style={styles.holidayBadgeMini} title={`Feriado: ${dayHoliday.name}`}>
                    🇧🇷 {dayHoliday.name}
                  </span>
                )}
                <span style={styles.weekCountBadge}>{dayApts.length}</span>
              </div>

              <div style={styles.weekColBody}>
                {dayApts.length === 0 ? (
                  <div style={styles.emptyWeekState}>
                    <button onClick={() => handleOpenAddModal({ date: formatted })} style={styles.addSmallBtn}>
                      <Plus size={11} /> Agendar
                    </button>
                  </div>
                ) : (
                  dayApts.map(apt => {
                    const docColor = getResolvedDoctorColor(apt.doctorId, apt.doctorName);
                    return (
                      <div 
                        key={apt.id} 
                        onClick={() => handleOpenEditModal(apt)}
                        style={{ 
                          ...styles.weekAptCard, 
                          borderLeft: `4px solid ${docColor.primary}`,
                          backgroundColor: apt.isEncaixe ? '#fffbeb' : docColor.bg
                        }} 
                        title="Clique para editar ou use os atalhos abaixo"
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#0891b2' }}>{apt.time}</span>
                            {apt.isEncaixe && <span style={styles.encaixeBadgeSmall}>⚡</span>}
                          </div>
                          {renderStatusIcon(apt.status, true)}
                        </div>
                        <div style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', margin: '0.12rem 0' }}>{apt.patientName}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.68rem', color: docColor.text, backgroundColor: docColor.badgeBg, padding: '0.06rem 0.35rem', borderRadius: '4px', fontWeight: '700' }}>
                            {apt.doctorName}
                          </span>
                          <span style={{ fontSize: '0.64rem', fontWeight: '600', color: '#64748b' }}>{apt.room}</span>
                        </div>
                        <div style={{ marginTop: '0.35rem', paddingTop: '0.3rem', borderTop: '1px dashed rgba(148,163,184,0.35)' }}>
                          {renderAppointmentActions(apt, { compact: true, includeWhatsApp: true })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // 4. Monthly Grid View
  const renderMonthView = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDayIndex; i++) cells.push(null);
    for (let i = 1; i <= totalDays; i++) cells.push(new Date(year, month, i));

    return (
      <div style={styles.monthCalendarGrid}>
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(w => (
          <div key={w} style={styles.monthDayName}>{w}</div>
        ))}
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} style={styles.monthCellEmpty}></div>;

          const formatted = toLocalDateStr(cell);
          const dayApts = filteredAppointments.filter(a => a.date === formatted);
          const encaixesCount = dayApts.filter(a => a.isEncaixe).length;
          const isToday = new Date().toDateString() === cell.toDateString();
          const dayHoliday = isBrazilianHoliday(formatted);
          const dayDocs = Array.from(new Map(
            dayApts.map(a => [a.doctorId || a.doctorName, { id: a.doctorId, name: a.doctorName }])
          ).values());

          return (
            <div 
              key={formatted} 
              onClick={() => {
                setCurrentDate(cell);
                setViewMode('day');
              }}
              style={{ 
                ...styles.monthCell, 
                backgroundColor: isToday ? '#f0fdfa' : dayHoliday.isHoliday ? '#fefce8' : '#ffffff', 
                borderColor: isToday ? '#0891b2' : dayHoliday.isHoliday ? '#fef08a' : '#e2e8f0' 
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: '800', color: isToday ? '#0891b2' : '#334155' }}>
                  {cell.getDate()}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                  {dayDocs.slice(0, 4).map((doc, dIdx) => {
                    const dc = getResolvedDoctorColor(doc.id, doc.name);
                    return (
                      <span
                        key={doc.id || dIdx}
                        title={doc.name}
                        style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: dc.primary, display: 'inline-block' }}
                      />
                    );
                  })}
                  {dayHoliday.isHoliday && (
                    <span style={styles.holidayBadgeMicro} title={dayHoliday.name}>
                      🇧🇷
                    </span>
                  )}
                </div>
              </div>

              {dayHoliday.isHoliday && (
                <div style={styles.monthHolidayName} title={dayHoliday.name}>
                  {dayHoliday.name}
                </div>
              )}

              {dayApts.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', marginTop: '0.25rem' }}>
                  <div style={styles.monthAptBadge}>
                    {dayApts.length} {dayApts.length === 1 ? 'consulta' : 'consultas'}
                  </div>
                  {encaixesCount > 0 && (
                    <div style={{ ...styles.monthAptBadge, backgroundColor: '#ffedd5', color: '#c2410c' }}>
                      ⚡ {encaixesCount} encaixe{encaixesCount > 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div style={styles.container}>
      {/* Header Oficial Padronizado */}
      <ModuleHeader
        icon={CalendarIcon}
        title=".CALENDAR"
        subtitle="Agenda multissala, bloqueios e controle de atendimento."
        gradient="linear-gradient(135deg, #06b6d4, #0891b2)"
        dotColor="#0891b2"
        style={{ marginBottom: 0 }}
        actions={
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button 
              type="button"
              onClick={() => setShowDoctorScheduleModal(true)} 
              className="btn btn-secondary" 
              style={styles.configBtn} 
              title="Configurar cotas anuais e grade de cada médico"
            >
              <Sliders size={14} />
              <span>Grade</span>
            </button>
            <button 
              type="button"
              onClick={() => setShowScheduleBlockModal(true)} 
              className="btn btn-secondary" 
              style={styles.blockBtn} 
              title="Bloquear dias ou períodos para ausências ou congressos"
            >
              <Lock size={14} />
              <span>Bloquear</span>
            </button>
            <button 
              type="button"
              onClick={() => setShowTvModal(true)} 
              className="btn btn-secondary" 
              style={{
                ...styles.configBtn,
                backgroundColor: '#f0f9ff',
                borderColor: '#bae6fd',
                color: '#0284c7'
              }} 
              title="Abrir ou copiar o link do Painel da TV"
            >
              <Tv size={14} />
              <span>Painel</span>
            </button>
            <button 
              type="button"
              onClick={fetchData} 
              className="btn btn-secondary" 
              style={styles.refreshBtn} 
              title="Atualizar"
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              <span>Atualizar</span>
            </button>
            <button 
              type="button"
              onClick={() => handleOpenAddModal()} 
              className="btn btn-primary" 
              style={styles.newAptBtn}
            >
              <Plus size={15} />
              <span>Agendar</span>
            </button>
          </div>
        }
      />

      {/* Alert Notification */}
      {message.text && (
        <div style={{
          ...styles.alert,
          backgroundColor: message.type === 'danger' ? '#fef2f2' : '#f0fdf4',
          color: message.type === 'danger' ? '#991b1b' : '#166534',
          borderColor: message.type === 'danger' ? '#fca5a5' : '#bbf7d0'
        }}>
          {message.type === 'danger' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* 🇧🇷 BANNER DE FERIADO NACIONAL (se o dia atual for feriado) */}
      {currentHoliday.isHoliday && (
        <div style={styles.holidayBanner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.3rem' }}>🇧🇷</span>
            <div>
              <strong style={{ fontSize: '0.9rem', color: '#854d0e' }}>
                Feriado Nacional: {currentHoliday.name}
              </strong>
              <span style={{ fontSize: '0.75rem', color: '#a16207', marginLeft: '0.5rem' }}>
                ({currentHoliday.type})
              </span>
            </div>
          </div>
          <span style={styles.holidayTag}>Feriado</span>
        </div>
      )}

      {/* 🔒 BANNER DE BLOQUEIO DE MÉDICO (se houver bloqueio no dia selecionado) */}
      {currentDayBlocks.length > 0 && (
        <div style={styles.doctorBlockBanner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={18} color="#dc2626" />
            <div>
              <strong style={{ fontSize: '0.88rem', color: '#991b1b' }}>
                Bloqueios ({currentDayBlocks.length}):
              </strong>
              <span style={{ fontSize: '0.78rem', color: '#7f1d1d', marginLeft: '0.4rem' }}>
                {currentDayBlocks.map(b => `${b.doctorName} (${b.reason} - ${b.period})`).join(' | ')}
              </span>
            </div>
          </div>
          <button 
            onClick={() => setShowScheduleBlockModal(true)} 
            style={styles.manageBlockBtn}
          >
            Bloqueios
          </button>
        </div>
      )}

      {/* Bloco Compacto Superior: Pílulas de KPI + Popover Legenda + Barra Unificada de Controles */}
      <div style={styles.topWorkspaceSection}>
        {/* KPIs Compactos em Linha Única + ? Legenda */}
        <div style={styles.kpiRow}>
          <div style={styles.kpiGrid}>
            <button
              type="button"
              onClick={() => setSelectedStatusFilter('all')}
              style={{
                ...styles.kpiCard,
                borderColor: selectedStatusFilter === 'all' ? '#0891b2' : '#e2e8f0',
                backgroundColor: selectedStatusFilter === 'all' ? '#ecfeff' : '#ffffff'
              }}
            >
              <span style={styles.kpiLeft}>
                <Users size={15} color="#0891b2" />
                <span style={styles.kpiLabel}>Total</span>
              </span>
              <span style={styles.kpiValue}>{kpis.total}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatusFilter(prev => prev === 'Confirmado' ? 'all' : 'Confirmado')}
              style={{
                ...styles.kpiCard,
                borderColor: selectedStatusFilter === 'Confirmado' ? '#0284c7' : '#e2e8f0',
                backgroundColor: selectedStatusFilter === 'Confirmado' ? '#f0f9ff' : '#ffffff'
              }}
            >
              <span style={styles.kpiLeft}>
                <CheckCircle2 size={15} color="#0284c7" />
                <span style={styles.kpiLabel}>Confirmados</span>
              </span>
              <span style={{ ...styles.kpiValue, color: '#0284c7' }}>{kpis.confirmed}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatusFilter(prev => prev === 'Aguardando' ? 'all' : 'Aguardando')}
              style={{
                ...styles.kpiCard,
                borderColor: selectedStatusFilter === 'Aguardando' ? '#d97706' : '#e2e8f0',
                backgroundColor: selectedStatusFilter === 'Aguardando' ? '#fffbeb' : '#ffffff'
              }}
            >
              <span style={styles.kpiLeft}>
                <Clock size={15} color="#d97706" />
                <span style={styles.kpiLabel}>Aguardando</span>
              </span>
              <span style={{ ...styles.kpiValue, color: '#d97706' }}>{kpis.waiting}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatusFilter(prev => prev === 'Em Consulta' ? 'all' : 'Em Consulta')}
              style={{
                ...styles.kpiCard,
                borderColor: selectedStatusFilter === 'Em Consulta' ? '#7c3aed' : '#e2e8f0',
                backgroundColor: selectedStatusFilter === 'Em Consulta' ? '#f5f3ff' : '#ffffff'
              }}
            >
              <span style={styles.kpiLeft}>
                <HeartPulse size={15} color="#7c3aed" />
                <span style={styles.kpiLabel}>Atendimento</span>
              </span>
              <span style={{ ...styles.kpiValue, color: '#7c3aed' }}>{kpis.inProgress}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatusFilter(prev => prev === 'Encaixe' ? 'all' : 'Encaixe')}
              style={{
                ...styles.kpiCard,
                borderColor: selectedStatusFilter === 'Encaixe' ? '#ea580c' : '#fed7aa',
                backgroundColor: '#fff7ed'
              }}
            >
              <span style={styles.kpiLeft}>
                <Zap size={15} color="#ea580c" />
                <span style={{ ...styles.kpiLabel, color: '#c2410c' }}>Encaixes</span>
              </span>
              <span style={{ ...styles.kpiValue, color: '#ea580c' }}>{kpis.encaixes}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatusFilter(prev => prev === 'Finalizado' ? 'all' : 'Finalizado')}
              style={{
                ...styles.kpiCard,
                borderColor: selectedStatusFilter === 'Finalizado' ? '#16a34a' : '#e2e8f0',
                backgroundColor: selectedStatusFilter === 'Finalizado' ? '#f0fdf4' : '#ffffff'
              }}
            >
              <span style={styles.kpiLeft}>
                <UserCheck size={15} color="#16a34a" />
                <span style={styles.kpiLabel}>Concluídos</span>
              </span>
              <span style={{ ...styles.kpiValue, color: '#16a34a' }}>{kpis.finished}</span>
            </button>
          </div>

          {/* Botão Compacto de Legenda (Popover ao clicar ou passar o mouse) */}
          <div
            style={styles.legendPopoverWrapper}
            onMouseEnter={() => setShowLegendPopover(true)}
            onMouseLeave={() => setShowLegendPopover(false)}
          >
            <button
              type="button"
              onClick={() => setShowLegendPopover(prev => !prev)}
              style={{
                ...styles.legendToggleBtn,
                borderColor: showLegendPopover ? '#0891b2' : '#cbd5e1',
                color: showLegendPopover ? '#0891b2' : '#475569'
              }}
              title="Ver legenda de cores dos status"
            >
              <HelpCircle size={14} />
              <span>Legenda</span>
            </button>

            {showLegendPopover && (
              <div style={styles.legendPopoverCard}>
                <div style={styles.legendPopoverTitle}>
                  <Filter size={12} color="#0891b2" />
                  <span>Status da Agenda</span>
                </div>
                <div style={styles.legendPopoverGrid}>
                  <div style={styles.legendItem}>
                    {renderStatusIcon('Agendado', true)}
                    <span>Agendado</span>
                  </div>
                  <div style={styles.legendItem}>
                    {renderStatusIcon('Confirmado', true)}
                    <span>Confirmado</span>
                  </div>
                  <div style={styles.legendItem}>
                    {renderStatusIcon('Aguardando', true)}
                    <span>Aguardando</span>
                  </div>
                  <div style={styles.legendItem}>
                    {renderStatusIcon('Em Consulta', true)}
                    <span>Em Consulta</span>
                  </div>
                  <div style={styles.legendItem}>
                    {renderStatusIcon('Finalizado', true)}
                    <span>Finalizado</span>
                  </div>
                  <div style={styles.legendItem}>
                    {renderStatusIcon('Faltou', true)}
                    <span>Faltou</span>
                  </div>
                  <div style={styles.legendItem}>
                    {renderStatusIcon('Cancelado', true)}
                    <span>Cancelado</span>
                  </div>
                  <div style={{ ...styles.legendItem, backgroundColor: '#ffedd5', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                    <span style={{ fontWeight: '800', color: '#c2410c' }}>⚡ Encaixe</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Barra Unificada: Navegação + Busca + Filtros */}
        <div style={styles.controlsCard}>
          {/* Linha 1: Visualização, Data e Busca */}
          <div style={styles.toolbar}>
            <div style={styles.viewModeGroup}>
              <button onClick={() => setViewMode('day')} style={{ ...styles.viewBtn, ...(viewMode === 'day' ? styles.viewBtnActive : {}) }}>Horários</button>
              <button onClick={() => setViewMode('rooms')} style={{ ...styles.viewBtn, ...(viewMode === 'rooms' ? styles.viewBtnActive : {}) }}>Salas</button>
              <button onClick={() => setViewMode('week')} style={{ ...styles.viewBtn, ...(viewMode === 'week' ? styles.viewBtnActive : {}) }}>Semanal</button>
              <button onClick={() => setViewMode('month')} style={{ ...styles.viewBtn, ...(viewMode === 'month' ? styles.viewBtnActive : {}) }}>Mensal</button>
            </div>

            <div style={styles.dateNavigator}>
              <button onClick={() => handleNavigateDate(-1)} style={styles.navArrowBtn}><ChevronLeft size={15} /></button>
              <button onClick={handleGoToToday} style={styles.todayBtn}>Hoje</button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <strong style={styles.currentDateLabel}>
                  {viewMode === 'day' || viewMode === 'rooms' 
                    ? currentDate.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' })
                    : viewMode === 'week'
                    ? `Semana de ${currentDate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`
                    : currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                </strong>
                {currentHoliday.isHoliday && (
                  <span style={styles.holidayBadgeInline} title={currentHoliday.name}>
                    🇧🇷 Feriado
                  </span>
                )}
              </div>
              <button onClick={() => handleNavigateDate(1)} style={styles.navArrowBtn}><ChevronRight size={15} /></button>
            </div>

            {/* Global Universal Search Bar (Searches across all years, months, and days) */}
            <div style={styles.searchBox}>
              <Search size={15} color="#0891b2" />
              <input 
                type="text" 
                placeholder="Pesquisar..." 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)}
                style={styles.searchInput}
                title="Pesquise por nome, CPF, telefone, médico, data ou procedimento em todos os anos e meses"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} style={styles.clearSearchBtn} title="Limpar"><X size={14} /></button>
              )}
            </div>
          </div>

          {/* Linha 2: Filtros Compactos Integrados */}
          <div style={styles.filterBar}>
            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Médico</label>
              <select value={selectedDoctorId} onChange={e => setSelectedDoctorId(e.target.value)} style={styles.selectFilter}>
                <option value="all">Todos</option>
                {sortDoctorsByName(doctors).map(d => (
                  <option key={d.uid} value={d.uid}>{formatDoctorDisplayName(d.name)}</option>
                ))}
              </select>
            </div>

            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Sala</label>
              <select value={selectedRoom} onChange={e => setSelectedRoom(e.target.value)} style={styles.selectFilter}>
                <option value="all">Todas</option>
                {availableRooms.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Status</label>
              <select value={selectedStatusFilter} onChange={e => setSelectedStatusFilter(e.target.value)} style={styles.selectFilter}>
                <option value="all">Todos</option>
                <option value="Agendado">Agendado</option>
                <option value="Confirmado">Confirmado</option>
                <option value="Aguardando">Aguardando</option>
                <option value="Em Consulta">Em Consulta</option>
                <option value="Encaixe">Encaixes</option>
                <option value="Finalizado">Finalizado</option>
                <option value="Faltou">Faltou</option>
                <option value="Cancelado">Cancelado</option>
              </select>
            </div>

            {(selectedDoctorId !== 'all' || selectedRoom !== 'all' || selectedStatusFilter !== 'all' || searchTerm) && (
              <button 
                onClick={() => {
                  setSelectedDoctorId('all');
                  setSelectedRoom('all');
                  setSelectedStatusFilter('all');
                  setSearchTerm('');
                }}
                style={styles.clearFiltersBtn}
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* View Content */}
      <div>
        {loading ? (
          <div style={styles.loadingBox}>
            <RefreshCw size={24} className="spin" color="#0891b2" />
            <span>Sincronizando agenda com a nuvem...</span>
          </div>
        ) : searchTerm.trim() ? (
          /* Render Global Search Results whenever a search term is present */
          renderGlobalSearchView()
        ) : (
          <>
            {viewMode === 'day' && renderDayView()}
            {viewMode === 'rooms' && renderRoomsView()}
            {viewMode === 'week' && renderWeekView()}
            {viewMode === 'month' && renderMonthView()}
          </>
        )}
      </div>

      {/* MODAL: CONFIGURAÇÃO DE GRADE & COTAS POR MÉDICO */}
      <DoctorScheduleModal
        isOpen={showDoctorScheduleModal}
        onClose={() => setShowDoctorScheduleModal(false)}
        doctors={doctors}
        selectedDoctorId={selectedDoctorId !== 'all' ? selectedDoctorId : doctors[0]?.uid}
        appointments={currentAppointments}
        onSaved={() => {
          fetchData();
          showAlert('Agenda atualizada com sucesso!');
        }}
      />

      {/* MODAL: BLOQUEIO DE DIAS & AUSÊNCIAS */}
      <ScheduleBlockModal
        isOpen={showScheduleBlockModal}
        onClose={() => setShowScheduleBlockModal(false)}
        doctors={doctors}
        appointments={currentAppointments}
        existingBlocks={currentScheduleBlocks}
        activeUnitId={activeUnitId}
        onBlockSaved={() => {
          fetchData();
          showAlert('Bloqueio criado com sucesso!');
        }}
        onBlockDeleted={() => {
          fetchData();
          showAlert('Bloqueio removido com sucesso!');
        }}
      />

      {/* MODAL: NOVO / EDITAR AGENDAMENTO */}
      {showModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            {/* Modal Header */}
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CalendarIcon size={20} color="#0891b2" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: '800' }}>
                  {editingApt ? 'Editar' : 'Agendamento'}
                </h3>
              </div>
              <button onClick={() => setShowModal(false)} style={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveAppointment} style={styles.modalBody}>
              
              {/* 🇧🇷 ALERTA DE FERIADO NO AGENDAMENTO */}
              {modalDateHoliday.isHoliday && (
                <div style={styles.modalHolidayAlert}>
                  <span style={{ fontSize: '1.1rem' }}>🇧🇷</span>
                  <div style={{ fontSize: '0.8rem', color: '#854d0e', fontWeight: '700' }}>
                    Atenção: A data selecionada ({aptForm.date.split('-').reverse().join('/')}) é Feriado Nacional ({modalDateHoliday.name}).
                  </div>
                </div>
              )}

              {/* 🔒 ALERTA DE BLOQUEIO DE MÉDICO */}
              {modalDoctorBlock && (
                <div style={styles.modalBlockAlert}>
                  <Lock size={16} color="#dc2626" />
                  <div style={{ fontSize: '0.8rem', color: '#991b1b', fontWeight: '700' }}>
                    Aviso: O profissional possui bloqueio nesta data ({modalDoctorBlock.reason} - {modalDoctorBlock.period}).
                  </div>
                </div>
              )}

              {/* ⚠️ ALERTA DE DIA DE ATENDIMENTO NÃO CONFIGURADO */}
              {modalDoctorDayConfig && !modalDoctorDayConfig.isDayActive && (
                <div style={styles.modalDayAlert}>
                  <AlertTriangle size={16} color="#d97706" />
                  <div style={{ fontSize: '0.8rem', color: '#92400e', fontWeight: '700' }}>
                    Aviso: O médico não possui atendimento previsto para este dia da semana na grade.
                  </div>
                </div>
              )}

              {/* 📊 AVISO DE COTA ATINGIDA */}
              {modalDoctorQuotaCheck && (modalDoctorQuotaCheck.firstExceeded || modalDoctorQuotaCheck.returnExceeded) && (
                <div style={styles.modalQuotaAlert}>
                  <Award size={16} color="#c2410c" />
                  <div style={{ fontSize: '0.8rem', color: '#9a3412', fontWeight: '700' }}>
                    {modalDoctorQuotaCheck.firstExceeded && `Cota de Primeira Consulta atingida (${modalDoctorQuotaCheck.firstCount}/${modalDoctorQuotaCheck.firstLimit} no mês)!`}
                    {modalDoctorQuotaCheck.returnExceeded && `Cota de Retorno atingida (${modalDoctorQuotaCheck.returnCount}/${modalDoctorQuotaCheck.returnLimit} no mês)!`}
                  </div>
                </div>
              )}

              {/* Paciente Autocomplete / Nome */}
              <div style={{ position: 'relative' }}>
                <label style={styles.inputLabel}>Paciente *</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type="text" 
                    className="form-control" 
                    required 
                    placeholder="Buscar paciente por nome ou CPF..."
                    value={patientSearchInModal || aptForm.patientName} 
                    onFocus={() => {
                      if (!aptForm.patientId && (patientSearchInModal || '').trim()) {
                        setShowPatientDropdown(true);
                      }
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowPatientDropdown(false), 160);
                    }}
                    onChange={e => {
                      const val = e.target.value;
                      setPatientSearchInModal(val);
                      setAptForm(f => ({ ...f, patientName: val, patientId: '' }));
                      setShowPatientDropdown(Boolean(val.trim()));
                    }} 
                    style={{ ...styles.textInput, paddingRight: (patientSearchInModal || aptForm.patientName) ? '2rem' : undefined }}
                  />
                  {(patientSearchInModal || aptForm.patientName) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPatientSearchInModal('');
                        setAptForm(f => ({
                          ...f,
                          patientId: '',
                          patientName: '',
                          patientPhone: '',
                          patientCpf: '',
                          patientBirthDate: ''
                        }));
                        setShowPatientDropdown(false);
                      }}
                      style={{
                        position: 'absolute',
                        right: '0.5rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#94a3b8',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      title="Limpar paciente"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {/* Dropdown Autocomplete */}
                {showPatientDropdown && !aptForm.patientId && modalFilteredPatients.length > 0 && (
                  <div style={styles.autocompleteDropdown}>
                    {modalFilteredPatients.map(p => (
                      <div 
                        key={p.id} 
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setAptForm(f => ({
                            ...f,
                            patientId: p.id,
                            patientName: p.name,
                            patientPhone: p.phone || '',
                            patientCpf: p.cpf || '',
                            patientBirthDate: p.birthDate || ''
                          }));
                          setPatientSearchInModal(p.name);
                          setShowPatientDropdown(false);
                        }}
                        style={styles.autocompleteItem}
                      >
                        <strong style={{ color: '#0f172a' }}>{p.name}</strong>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>CPF: {p.cpf || 'Não informado'} | Tel: {p.phone || 'S/ Tel'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Data de Nascimento */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={styles.inputLabel}>
                    Nascimento {currentModalPatientAge && <span style={styles.ageBadge}>({currentModalPatientAge})</span>}
                  </label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={aptForm.patientBirthDate} 
                    onChange={e => setAptForm({ ...aptForm, patientBirthDate: e.target.value })} 
                    style={styles.textInput}
                  />
                </div>
                <div>
                  <label style={styles.inputLabel}>Telefone</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="(31) 98888-7777"
                    value={aptForm.patientPhone} 
                    onChange={e => setAptForm({ ...aptForm, patientPhone: e.target.value })} 
                    style={styles.textInput}
                  />
                </div>
              </div>

              {/* Médico e Tipo */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={styles.inputLabel}>Médico *</label>
                  <select 
                    className="form-control" 
                    required 
                    value={aptForm.doctorId} 
                    onChange={e => {
                      const newDocId = e.target.value;
                      const duration = getDoctorDuration(newDocId);
                      setAptForm(f => ({
                        ...f,
                        doctorId: newDocId,
                        endTime: addMinutesToTime(f.time, duration)
                      }));
                    }}
                    style={styles.textInput}
                  >
                    <option value="">Selecione o Médico</option>
                    {sortDoctorsByName(doctors).map(d => (
                      <option key={d.uid} value={d.uid}>{formatDoctorDisplayName(d.name)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={styles.inputLabel}>Tipo</label>
                  <select 
                    className="form-control" 
                    value={aptForm.type} 
                    onChange={e => setAptForm({ ...aptForm, type: e.target.value })}
                    style={styles.textInput}
                  >
                    <option value="Primeira Consulta">Primeira Consulta (Cota)</option>
                    <option value="Retorno">Retorno (Cota)</option>
                    <option value="Consulta Nefrologia">Consulta Nefrologia</option>
                    <option value="Avaliação Nutricional">Nutrição</option>
                    <option value="Acompanhamento Psicológico">Psicologia</option>
                    <option value="Procedimento Clínico">Procedimento</option>
                    <option value="Sessão de Diálise">Diálise</option>
                    <option value="Exame Ultrassom">Ultrassom</option>
                  </select>
                </div>
              </div>

              {/* Data, Horário Inicial, Horário Final e Sala */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1.2fr', gap: '0.75rem' }}>
                <div>
                  <label style={styles.inputLabel}>Data *</label>
                  <input 
                    type="date" 
                    required 
                    className="form-control" 
                    value={aptForm.date} 
                    onChange={e => setAptForm({ ...aptForm, date: e.target.value })} 
                    style={styles.textInput}
                  />
                </div>
                <div>
                  <label style={styles.inputLabel}>Início *</label>
                  <input 
                    type="time" 
                    required 
                    className="form-control" 
                    value={aptForm.time} 
                    onChange={e => {
                      const newTime = e.target.value;
                      const duration = getDoctorDuration(aptForm.doctorId);
                      setAptForm(f => ({
                        ...f,
                        time: newTime,
                        endTime: addMinutesToTime(newTime, duration)
                      }));
                    }}
                    style={styles.textInput}
                  />
                </div>
                <div>
                  <label style={styles.inputLabel}>Fim</label>
                  <input 
                    type="time" 
                    className="form-control" 
                    value={aptForm.endTime} 
                    onChange={e => setAptForm({ ...aptForm, endTime: e.target.value })} 
                    style={styles.textInput}
                  />
                </div>
                <div>
                  <label style={styles.inputLabel}>Consultório</label>
                  <select 
                    className="form-control" 
                    value={aptForm.room} 
                    onChange={e => setAptForm({ ...aptForm, room: e.target.value })}
                    style={styles.textInput}
                  >
                    {availableRooms.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ⚠️ ALERTA DE HORÁRIO CONFLITANTE / ENCAIXE */}
              {conflictingAppointments.length > 0 && (
                <div style={styles.conflictBox}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#c2410c', fontWeight: '700', fontSize: '0.85rem' }}>
                    <AlertTriangle size={17} color="#ea580c" />
                    <span>Atenção: Horário já possui {conflictingAppointments.length} agendamento(s) com este profissional!</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#7c2d12', marginTop: '0.25rem', paddingLeft: '1.4rem' }}>
                    <strong>Paciente(s) neste horário:</strong> {conflictingAppointments.map(c => `${c.patientName} (${c.type})`).join(', ')}
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', fontWeight: '700', color: '#9a3412' }}>
                    <input 
                      type="checkbox" 
                      checked={aptForm.isEncaixe} 
                      onChange={e => setAptForm(f => ({ ...f, isEncaixe: e.target.checked }))}
                      style={{ width: '16px', height: '16px', accentColor: '#ea580c' }}
                    />
                    <span>⚡ Confirmar como ENCAIXE</span>
                  </label>
                </div>
              )}

              {/* Flag de Encaixe manual */}
              {conflictingAppointments.length === 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.6rem', backgroundColor: '#fffbeb', borderRadius: '6px', border: '1px solid #fef3c7' }}>
                  <input 
                    type="checkbox" 
                    id="isEncaixeCheckbox"
                    checked={aptForm.isEncaixe} 
                    onChange={e => setAptForm(f => ({ ...f, isEncaixe: e.target.checked }))}
                    style={{ width: '16px', height: '16px', accentColor: '#ea580c' }}
                  />
                  <label htmlFor="isEncaixeCheckbox" style={{ fontSize: '0.8rem', fontWeight: '700', color: '#b45309', cursor: 'pointer', margin: 0 }}>
                    ⚡ Marcar como Encaixe
                  </label>
                </div>
              )}

              {/* Status e Observações */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '0.75rem' }}>
                <div>
                  <label style={styles.inputLabel}>Status</label>
                  <select 
                    className="form-control" 
                    value={aptForm.status} 
                    onChange={e => setAptForm({ ...aptForm, status: e.target.value })}
                    style={styles.textInput}
                  >
                    <option value="Agendado">Agendado</option>
                    <option value="Confirmado">Confirmado</option>
                    <option value="Aguardando">Aguardando</option>
                    <option value="Em Consulta">Em Consulta</option>
                    <option value="Finalizado">Finalizado</option>
                    <option value="Faltou">Faltou</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                </div>
                <div>
                  <label style={styles.inputLabel}>Observações</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ex: Jejum 8h, trazer exames..." 
                    value={aptForm.notes} 
                    onChange={e => setAptForm({ ...aptForm, notes: e.target.value })} 
                    style={styles.textInput}
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowModal(false)} style={styles.cancelBtn}>
                  Cancelar
                </button>
                <button type="submit" disabled={actionLoading} style={styles.confirmSaveBtn}>
                  {actionLoading ? 'Salvando...' : editingApt ? 'Salvar' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAINEL DA SMART TV */}
      {showTvModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalContent, maxWidth: '620px' }}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Tv size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: '800' }}>
                  Painel
                </h3>
              </div>
              <button onClick={() => setShowTvModal(false)} style={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
                  Abra este link no aplicativo <strong>Samsung Internet</strong> ou navegador da Smart TV na sala de espera para exibir e vocalizar as chamadas de pacientes em tempo real.
                </p>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '0.6rem 0.85rem'
                }}>
                  <input
                    readOnly
                    value={`${window.location.origin}/tv${activeUnitId && activeUnitId !== 'all' ? `/${activeUnitId}` : ''}`}
                    style={{
                      flex: 1,
                      border: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.95rem',
                      color: '#0369a1',
                      fontWeight: '700',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const link = `${window.location.origin}/tv${activeUnitId && activeUnitId !== 'all' ? `/${activeUnitId}` : ''}`;
                      navigator.clipboard.writeText(link);
                      setCopiedTvLink(true);
                      setTimeout(() => setCopiedTvLink(false), 2500);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.45rem 0.85rem',
                      borderRadius: '6px',
                      backgroundColor: copiedTvLink ? '#16a34a' : '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {copiedTvLink ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedTvLink ? 'Copiado' : 'Copiar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const link = `${window.location.origin}/tv${activeUnitId && activeUnitId !== 'all' ? `/${activeUnitId}` : ''}`;
                      window.open(link, '_blank');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.45rem 0.85rem',
                      borderRadius: '6px',
                      backgroundColor: '#f1f5f9',
                      color: '#334155',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    <ExternalLink size={14} />
                    <span>Abrir</span>
                  </button>
                </div>
              </div>

              {/* Bloco com QR Code + Instruções Diretas */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: tvQrDataUrl ? '130px 1fr' : '1fr',
                gap: '1rem',
                alignItems: 'center',
                backgroundColor: '#f0f9ff',
                border: '1px solid #bae6fd',
                borderRadius: '12px',
                padding: '1rem'
              }}>
                {tvQrDataUrl && (
                  <div style={{ textAlign: 'center' }}>
                    <img 
                      src={tvQrDataUrl} 
                      alt="QR Code TV" 
                      style={{ width: '120px', height: '120px', borderRadius: '8px', border: '1px solid #93c5fd', backgroundColor: '#fff', padding: '4px' }} 
                    />
                    <span style={{ fontSize: '0.725rem', color: '#0369a1', display: 'block', marginTop: '4px', fontWeight: '700' }}>
                      QR Code
                    </span>
                  </div>
                )}
                <div style={{ fontSize: '0.85rem', color: '#0369a1', lineHeight: 1.6 }}>
                  <strong style={{ display: 'block', marginBottom: '0.35rem', color: '#0284c7' }}>
                    📺 Instruções para Samsung Internet / Smart TV:
                  </strong>
                  1. No controle da TV, abra o app <strong>Samsung Internet</strong>.<br />
                  2. Digite <strong>{window.location.host}/tv{activeUnitId && activeUnitId !== 'all' ? `/${activeUnitId}` : ''}</strong> e tecle OK.<br />
                  3. Pressione qualquer botão no controle ou toque no botão <strong>Ativar / Testar</strong> para liberar som e voz.<br />
                  4. Clique no botão <strong>Tela</strong> para expandir em tela cheia.
                </div>
              </div>

              {/* Opção para exibir ou ocultar frases educativas na TV */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                flexWrap: 'wrap'
              }}>
                <div>
                  <strong style={{ fontSize: '0.86rem', color: '#0f172a', display: 'block' }}>
                    Frases educativas na TV
                  </strong>
                  <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                    {tvShowTips
                      ? 'Exibindo dicas de saúde entre as chamadas.'
                      : 'Desativadas — a TV mostra somente as chamadas de pacientes.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const nextVal = !tvShowTips;
                    setTvShowTips(nextVal);
                    if (dbService.saveTvPanelSettings) {
                      await dbService.saveTvPanelSettings({ showTips: nextVal });
                      showAlert(nextVal ? 'Frases educativas ativadas no Painel da TV.' : 'Frases educativas ocultadas do Painel da TV.');
                    }
                  }}
                  style={{
                    padding: '0.45rem 0.9rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: tvShowTips ? '#16a34a' : '#64748b',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {tvShowTips ? 'Ativas' : 'Ocultas'}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={sendingTvTest}
                    onClick={async () => {
                      if (!dbService.callPatient) return;
                      setSendingTvTest(true);
                      try {
                        const targetUnitId = activeUnitId === 'all' ? 'betim' : activeUnitId;
                        await dbService.callPatient({
                          patientName: 'Paciente Teste',
                          room: 'Consultório 1',
                          doctorName: 'Teste do Painel',
                          unitId: targetUnitId,
                          unit: targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim'
                        });
                        showAlert('Chamada de teste enviada para o Painel da TV!', 'success');
                      } catch (err) {
                        console.error(err);
                        showAlert('Erro ao enviar chamada de teste para a TV.', 'danger');
                      } finally {
                        setSendingTvTest(false);
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.9rem',
                      borderRadius: '8px',
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      cursor: sendingTvTest ? 'wait' : 'pointer'
                    }}
                    title="Enviar uma chamada de teste agora para verificar na TV"
                  >
                    <Radio size={16} />
                    <span>{sendingTvTest ? 'Enviando...' : 'Testar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTvTipsModal(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.9rem',
                      borderRadius: '8px',
                      backgroundColor: '#f0fdf4',
                      color: '#166534',
                      border: '1px solid #bbf7d0',
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                    title="Gerenciar e personalizar as 70 dicas educativas da TV"
                  >
                    <Sparkles size={16} color="#16a34a" />
                    <span>Dicas</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowTvModal(false)}
                  style={styles.cancelBtn}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: GERENCIAMENTO DE DICAS EDUCATIVAS DA TV */}
      <TvTipsManagerModal
        isOpen={showTvTipsModal}
        onClose={() => setShowTvTipsModal(false)}
      />

      {/* Calendar Reports Modal (NexaCAL) */}
      {isReportsOpen && (
        <CalendarReportsModal
          onClose={() => setIsReportsOpen && setIsReportsOpen(false)}
          appointments={appointments}
          patients={patients}
          doctors={doctors}
          doctorSchedules={doctorSchedules}
          scheduleBlocks={scheduleBlocks}
          tenantSettings={tenantSettings}
        />
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
    flexWrap: 'wrap',
    gap: '1rem'
  },
  headerTitleBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  headerIcon: {
    width: '46px',
    height: '46px',
    borderRadius: '12px',
    backgroundColor: '#0891b2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px rgba(8, 145, 178, 0.25)'
  },
  title: {
    fontSize: '1.45rem',
    fontWeight: '800',
    color: '#0f172a',
    margin: 0
  },
  subtitle: {
    fontSize: '0.85rem',
    color: '#64748b',
    margin: 0
  },
  configBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.42rem 0.72rem',
    borderRadius: '8px',
    backgroundColor: '#ecfdf5',
    color: '#065f46',
    border: '1px solid #a7f3d0',
    fontWeight: '700',
    fontSize: '0.78rem',
    cursor: 'pointer'
  },
  blockBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.42rem 0.72rem',
    borderRadius: '8px',
    backgroundColor: '#fef2f2',
    color: '#991b1b',
    border: '1px solid #fecaca',
    fontWeight: '700',
    fontSize: '0.78rem',
    cursor: 'pointer'
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.42rem 0.72rem',
    borderRadius: '8px',
    backgroundColor: '#f1f5f9',
    color: '#334155',
    border: '1px solid #cbd5e1',
    fontWeight: '600',
    fontSize: '0.78rem',
    cursor: 'pointer'
  },
  newAptBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.42rem 0.85rem',
    borderRadius: '8px',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    border: 'none',
    fontWeight: '700',
    fontSize: '0.78rem',
    boxShadow: '0 2px 6px rgba(8, 145, 178, 0.3)',
    cursor: 'pointer'
  },
  alert: {
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    border: '1px solid',
    marginBottom: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    fontWeight: '600'
  },
  holidayBanner: {
    backgroundColor: '#fefce8',
    border: '1px solid #fef08a',
    borderRadius: '10px',
    padding: '0.65rem 1rem',
    marginBottom: '1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  holidayTag: {
    backgroundColor: '#fef08a',
    color: '#713f12',
    fontSize: '0.72rem',
    fontWeight: '800',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px'
  },
  doctorBlockBanner: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '10px',
    padding: '0.65rem 1rem',
    marginBottom: '1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  manageBlockBtn: {
    backgroundColor: '#fee2e2',
    border: '1px solid #fca5a5',
    color: '#991b1b',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.3rem 0.6rem',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  topWorkspaceSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  kpiRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap'
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '0.45rem',
    flex: 1
  },
  kpiCard: {
    backgroundColor: '#ffffff',
    padding: '0.42rem 0.65rem',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
    transition: 'all 0.15s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.4rem',
    cursor: 'pointer'
  },
  kpiLeft: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    minWidth: 0
  },
  kpiLabel: {
    fontSize: '0.74rem',
    fontWeight: '700',
    color: '#475569',
    whiteSpace: 'nowrap'
  },
  kpiValue: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 1
  },
  legendPopoverWrapper: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0
  },
  legendToggleBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.42rem 0.65rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  legendPopoverCard: {
    position: 'absolute',
    right: 0,
    top: 'calc(100% + 6px)',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '10px',
    padding: '0.65rem 0.85rem',
    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.12)',
    zIndex: 60,
    minWidth: '230px'
  },
  legendPopoverTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.74rem',
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: '0.45rem',
    paddingBottom: '0.35rem',
    borderBottom: '1px solid #f1f5f9'
  },
  legendPopoverGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.4rem 0.75rem'
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.74rem',
    color: '#475569',
    fontWeight: '600',
    whiteSpace: 'nowrap'
  },
  legendDot: {
    width: '9px',
    height: '9px',
    borderRadius: '9999px',
    display: 'inline-block',
    flexShrink: 0
  },
  controlsCard: {
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    padding: '0.5rem 0.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem',
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.6rem',
    flexWrap: 'wrap'
  },
  viewModeGroup: {
    display: 'flex',
    gap: '0.25rem',
    backgroundColor: '#f1f5f9',
    padding: '3px',
    borderRadius: '8px'
  },
  viewBtn: {
    padding: '0.4rem 0.75rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748b',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  viewBtnActive: {
    backgroundColor: '#ffffff',
    color: '#0891b2',
    fontWeight: '800',
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)'
  },
  dateNavigator: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  navArrowBtn: {
    background: 'none',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.35rem',
    cursor: 'pointer',
    color: '#334155',
    display: 'flex',
    alignItems: 'center'
  },
  todayBtn: {
    backgroundColor: '#f1f5f9',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.35rem 0.7rem',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer',
    color: '#334155'
  },
  currentDateLabel: {
    fontSize: '0.92rem',
    color: '#0f172a',
    textTransform: 'capitalize'
  },
  holidayBadgeInline: {
    fontSize: '0.68rem',
    fontWeight: '800',
    backgroundColor: '#fef08a',
    color: '#854d0e',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px'
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #0891b2',
    borderRadius: '8px',
    padding: '0.35rem 0.65rem'
  },
  searchInput: {
    border: 'none',
    backgroundColor: 'transparent',
    outline: 'none',
    fontSize: '0.82rem',
    color: '#0f172a',
    width: '200px'
  },
  clearSearchBtn: {
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    color: '#94a3b8',
    padding: 0
  },
  filterBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    borderTop: '1px solid #f1f5f9',
    paddingTop: '0.45rem',
    flexWrap: 'wrap'
  },
  filterGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem'
  },
  filterLabel: {
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#475569'
  },
  selectFilter: {
    padding: '0.35rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.8rem',
    color: '#0f172a',
    backgroundColor: '#ffffff'
  },
  clearFiltersBtn: {
    backgroundColor: '#fee2e2',
    border: 'none',
    color: '#991b1b',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.35rem 0.65rem',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  searchResultsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  searchResultsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ecfeff',
    border: '1px solid #a5f3fc',
    padding: '0.65rem 1rem',
    borderRadius: '8px'
  },
  clearSearchBadgeBtn: {
    backgroundColor: '#ffffff',
    border: '1px solid #0891b2',
    color: '#0891b2',
    borderRadius: '6px',
    padding: '0.25rem 0.6rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  emptyGlobalSearch: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '3rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    textAlign: 'center'
  },
  jumpDateBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    border: '1px solid #bae6fd',
    borderRadius: '5px',
    padding: '0.25rem 0.5rem',
    fontSize: '0.7rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  btnSecondarySmall: {
    backgroundColor: '#f1f5f9',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.4rem 0.8rem',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#334155',
    cursor: 'pointer',
    marginTop: '0.5rem'
  },
  loadingBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
    padding: '4rem',
    color: '#64748b',
    fontSize: '0.9rem'
  },
  tableWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  th: {
    backgroundColor: '#f8fafc',
    padding: '0.65rem 0.85rem',
    fontSize: '0.75rem',
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid #e2e8f0'
  },
  trEmpty: {
    borderBottom: '1px solid #f1f5f9'
  },
  tdTime: {
    padding: '0.6rem 0.75rem',
    textAlign: 'center',
    backgroundColor: '#fafbfc',
    borderRight: '1px solid #e2e8f0'
  },
  tdEmptySlot: {
    padding: '0.4rem 0.75rem'
  },
  emptySlotBtn: {
    width: '100%',
    padding: '0.45rem',
    borderRadius: '6px',
    border: '1px dashed #cbd5e1',
    backgroundColor: 'transparent',
    color: '#94a3b8',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.3rem',
    transition: 'all 0.15s ease'
  },
  blockedSlotBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.45rem',
    borderRadius: '6px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    fontSize: '0.78rem',
    fontWeight: '700'
  },
  manageBlockSmallBtn: {
    backgroundColor: '#fee2e2',
    border: '1px solid #fca5a5',
    color: '#991b1b',
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '0.15rem 0.45rem',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  activeDoctorHeaderBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    padding: '0.55rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid',
    marginBottom: '0.75rem',
    flexWrap: 'wrap',
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
  },
  noScheduleDayCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '3rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    gap: '1rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  docAvatarCircle: {
    width: '54px',
    height: '54px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  btnPrimarySmall: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    borderRadius: '6px',
    border: 'none',
    color: '#ffffff',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
  },
  btnOutlineSmall: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  offScheduleBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    backgroundColor: '#fffbeb',
    border: '1px solid #fef3c7',
    color: '#b45309',
    padding: '0.55rem 0.85rem',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: '600',
    marginBottom: '0.75rem'
  },
  noScheduleConfiguredBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    backgroundColor: '#eff6ff',
    border: '1px solid #dbeafe',
    color: '#1d4ed8',
    padding: '0.55rem 0.85rem',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: '600',
    marginBottom: '0.75rem'
  },
  multipleBadge: {
    fontSize: '0.65rem',
    backgroundColor: '#ea580c',
    color: '#ffffff',
    padding: '0.1rem 0.4rem',
    borderRadius: '9999px',
    fontWeight: '800',
    marginTop: '0.2rem'
  },
  addEncaixeBtn: {
    border: '1px solid #fed7aa',
    backgroundColor: '#fff7ed',
    color: '#c2410c',
    fontSize: '0.68rem',
    fontWeight: '800',
    padding: '0.15rem 0.45rem',
    borderRadius: '4px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.2rem'
  },
  encaixeBadge: {
    fontSize: '0.65rem',
    fontWeight: '800',
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.2rem'
  },
  encaixeBadgeSmall: {
    fontSize: '0.65rem',
    fontWeight: '800',
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    padding: '0.05rem 0.35rem',
    borderRadius: '3px'
  },
  waActionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    backgroundColor: '#dcfce7',
    color: '#166534',
    border: '1px solid #86efac',
    borderRadius: '5px',
    padding: '0.2rem 0.45rem',
    fontSize: '0.7rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  statusBtn: {
    padding: '0.25rem 0.5rem',
    borderRadius: '5px',
    border: 'none',
    color: '#ffffff',
    fontSize: '0.7rem',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.2rem'
  },
  iconBtn: {
    padding: '0.3rem',
    borderRadius: '5px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  roomsContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '1rem'
  },
  roomCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
  },
  roomCardHeader: {
    backgroundColor: '#f8fafc',
    padding: '0.75rem 1rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  roomCountBadge: {
    fontSize: '0.75rem',
    fontWeight: '800',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    padding: '0.15rem 0.5rem',
    borderRadius: '9999px'
  },
  roomCardBody: {
    padding: '0.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    minHeight: '200px'
  },
  emptyRoomState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '2rem',
    color: '#94a3b8',
    fontSize: '0.8rem',
    textAlign: 'center',
    flex: 1
  },
  addSmallBtn: {
    backgroundColor: '#f1f5f9',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.25rem 0.6rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#334155',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.2rem'
  },
  roomAptItem: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.6rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem'
  },
  weekContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '0.5rem',
    minHeight: '500px'
  },
  weekColumn: {
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  weekColHeader: {
    padding: '0.5rem',
    textAlign: 'center',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem'
  },
  holidayBadgeMini: {
    fontSize: '0.62rem',
    fontWeight: '800',
    backgroundColor: '#fef08a',
    color: '#854d0e',
    padding: '0.05rem 0.25rem',
    borderRadius: '3px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  holidayBadgeMicro: {
    fontSize: '0.7rem'
  },
  monthHolidayName: {
    fontSize: '0.62rem',
    fontWeight: '800',
    color: '#854d0e',
    backgroundColor: '#fef08a',
    padding: '0.05rem 0.25rem',
    borderRadius: '3px',
    marginTop: '0.15rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  weekCountBadge: {
    fontSize: '0.68rem',
    fontWeight: '800',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    padding: '0.05rem 0.35rem',
    borderRadius: '9999px',
    alignSelf: 'center',
    marginTop: '0.2rem'
  },
  weekColBody: {
    padding: '0.4rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    flex: 1,
    overflowY: 'auto'
  },
  emptyWeekState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    padding: '1rem'
  },
  weekAptCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    padding: '0.4rem',
    cursor: 'pointer',
    boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
  },
  monthCalendarGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '0.4rem'
  },
  monthDayName: {
    textAlign: 'center',
    padding: '0.5rem',
    fontSize: '0.75rem',
    fontWeight: '800',
    color: '#64748b',
    backgroundColor: '#f8fafc',
    borderRadius: '6px'
  },
  monthCellEmpty: {
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
    opacity: 0.5,
    minHeight: '85px'
  },
  monthCell: {
    border: '1px solid',
    borderRadius: '8px',
    padding: '0.4rem',
    minHeight: '85px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    transition: 'all 0.15s ease'
  },
  monthAptBadge: {
    fontSize: '0.68rem',
    fontWeight: '700',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px',
    textAlign: 'center'
  },
  modalOverlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    zIndex: 99999, padding: '1rem'
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '100%', maxWidth: '700px',
    maxHeight: '90vh',
    display: 'flex', flexDirection: 'column',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
    overflow: 'hidden'
  },
  modalHeader: {
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  closeBtn: {
    background: 'none', border: 'none', cursor: 'pointer', color: '#64748b'
  },
  modalBody: {
    padding: '1.25rem',
    display: 'flex', flexDirection: 'column', gap: '0.85rem',
    overflowY: 'auto'
  },
  modalHolidayAlert: {
    backgroundColor: '#fefce8', border: '1px solid #fef08a', borderRadius: '8px',
    padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem'
  },
  modalBlockAlert: {
    backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px',
    padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem'
  },
  modalDayAlert: {
    backgroundColor: '#fffbeb', border: '1px solid #fef3c7', borderRadius: '8px',
    padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem'
  },
  modalQuotaAlert: {
    backgroundColor: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px',
    padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem'
  },
  inputLabel: {
    fontSize: '0.75rem', fontWeight: '700', color: '#475569', marginBottom: '0.25rem', display: 'block'
  },
  textInput: {
    padding: '0.5rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1',
    fontSize: '0.85rem', color: '#0f172a', width: '100%', outline: 'none'
  },
  ageBadge: {
    fontSize: '0.7rem', color: '#0891b2', fontWeight: '800'
  },
  autocompleteDropdown: {
    position: 'absolute', top: '100%', left: 0, right: 0,
    backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px',
    marginTop: '2px', zIndex: 100, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
    maxHeight: '180px', overflowY: 'auto'
  },
  autocompleteItem: {
    padding: '0.5rem 0.75rem', borderBottom: '1px solid #f1f5f9', cursor: 'pointer',
    display: 'flex', flexDirection: 'column'
  },
  conflictBox: {
    backgroundColor: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px',
    padding: '0.65rem', display: 'flex', flexDirection: 'column'
  },
  modalFooter: {
    display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem'
  },
  cancelBtn: {
    padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff', color: '#475569', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer'
  },
  confirmSaveBtn: {
    padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none',
    backgroundColor: '#0891b2', color: '#ffffff', fontSize: '0.85rem', fontWeight: '800', cursor: 'pointer'
  }
};
