import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { usePersistedTab } from '../../hooks/usePersistedTab';
import {
  ClipboardCheck,
  BarChart3,
  Syringe,
  Activity,
  ShieldAlert,
  Building2,
  HeartCrack,
  Plus,
  Download,
  Search,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  List,
  LayoutList,
  LayoutGrid
} from 'lucide-react';
import * as XLSX from 'xlsx';
import ModuleHeader from '../common/ModuleHeader';
import { useUnit } from '../../contexts/UnitContext';
import { dbService } from '../../firebase';
import { normalizePatientKey, buildConsolidatedAccessRows, isActiveTreatmentPatient } from '../../services/firebase/commissionsService';
import CommissionsDashboardTab from './CommissionsDashboardTab';
import PatientCommissionsModal from './PatientCommissionsModal';
import CommissionRecordModal from './CommissionRecordModal';
import CommissionDetailModal from './CommissionDetailModal';
import CommissionReportsModal from './CommissionReportsModal';

const TABS = [
  { id: 'painel', label: 'Painel', icon: BarChart3 },
  { id: 'acesso', label: 'Acesso', icon: Syringe },
  { id: 'infeccao', label: 'Infecções', icon: Activity },
  { id: 'precaucao', label: 'Precauções', icon: ShieldAlert },
  { id: 'hospitalizacao', label: 'Internações', icon: Building2 },
  { id: 'obito', label: 'Óbitos', icon: HeartCrack }
];

const MONTHS_OPTIONS = [
  { value: 'all', label: 'Todos' },
  { value: '2026-12', label: 'Dezembro' },
  { value: '2026-11', label: 'Novembro' },
  { value: '2026-10', label: 'Outubro' },
  { value: '2026-09', label: 'Setembro' },
  { value: '2026-08', label: 'Agosto' },
  { value: '2026-07', label: 'Julho' },
  { value: '2026-06', label: 'Junho' },
  { value: '2026-05', label: 'Maio' },
  { value: '2026-04', label: 'Abril' },
  { value: '2026-03', label: 'Março' },
  { value: '2026-02', label: 'Fevereiro' },
  { value: '2026-01', label: 'Janeiro' },
  { value: '2026-00', label: 'Consolidado' }
];

const SORT_COLUMNS_BY_TAB = {
  acesso: [
    { key: 'patientName', label: 'Paciente' },
    { key: 'accessCategory', label: 'Acesso' },
    { key: 'room', label: 'Salão' },
    { key: 'shift', label: 'Turno' },
    { key: 'doctor', label: 'Médico' },
    { key: 'implantDate', label: 'Implante' },
    { key: 'reason', label: 'Motivo' },
    { key: 'history', label: 'Histórico' },
    { key: 'status', label: 'Status' }
  ],
  infeccao: [
    { key: 'patientName', label: 'Paciente' },
    { key: 'competence', label: 'Mês' },
    { key: 'eventDate', label: 'Data' },
    { key: 'accessType', label: 'Acesso' },
    { key: 'room', label: 'Salão' },
    { key: 'reason', label: 'Motivo' },
    { key: 'doctor', label: 'Médico' },
    { key: 'antibiotic', label: 'Antibiótico' },
    { key: 'vancomycin', label: 'Vancomicina' },
    { key: 'cultureResult', label: 'Hemocultura' },
    { key: 'observations', label: 'Observações' }
  ],
  precaucao: [
    { key: 'patientName', label: 'Paciente' },
    { key: 'competence', label: 'Mês' },
    { key: 'room', label: 'Salão' },
    { key: 'shift', label: 'Turno' },
    { key: 'isolation', label: 'Isolamento' },
    { key: 'collectionDate', label: 'Coleta' },
    { key: 'cultureOrReason', label: 'Cultura' },
    { key: 'nasalSwab', label: 'Nasal' },
    { key: 'perianalSwab', label: 'Perianal' },
    { key: 'status', label: 'Status' },
    { key: 'latestConduct', label: 'Conduta' }
  ],
  hospitalizacao: [
    { key: 'patientName', label: 'Paciente' },
    { key: 'competence', label: 'Mês' },
    { key: 'room', label: 'Salão' },
    { key: 'shift', label: 'Turno' },
    { key: 'admissionDate', label: 'Internação' },
    { key: 'dischargeDate', label: 'Alta' },
    { key: 'daysCount', label: 'Dias' },
    { key: 'reason', label: 'Motivo' },
    { key: 'hospital', label: 'Local' },
    { key: 'transport', label: 'Condução' },
    { key: 'dialysisRelated', label: 'Diálise' },
    { key: 'outcome', label: 'Desfecho' }
  ],
  obito: [
    { key: 'patientName', label: 'Paciente' },
    { key: 'competence', label: 'Mês' },
    { key: 'room', label: 'Salão' },
    { key: 'shift', label: 'Turno' },
    { key: 'birthDate', label: 'Nascimento' },
    { key: 'deathDate', label: 'Óbito' },
    { key: 'prevalentOrIncident', label: 'Modalidade' },
    { key: 'classification', label: 'Classificação' },
    { key: 'location', label: 'Local' },
    { key: 'cause', label: 'Causa' },
    { key: 'dialysisRelated', label: 'Diálise' },
    { key: 'doctorCrm', label: 'CRM' }
  ]
};

const PAGE_SIZE = 50;

function formatBrDate(val) {
  if (!val) return '-';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  return s;
}

function isEmptySortVal(v) {
  return v === null || v === undefined || String(v).trim() === '' || String(v).trim() === '-';
}

function compareCommissionFields(recA, recB, sortConfig) {
  const key = sortConfig?.key || 'competence';
  const dir = sortConfig?.direction === 'asc' ? 1 : -1;

  const aRaw = recA?.[key];
  const bRaw = recB?.[key];
  const aEmpty = isEmptySortVal(aRaw);
  const bEmpty = isEmptySortVal(bRaw);

  // Mantém campos vazios sempre ao final
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  if (typeof aRaw === 'number' && typeof bRaw === 'number') {
    return (aRaw - bRaw) * dir;
  }

  const aStr = String(aRaw).trim();
  const bStr = String(bRaw).trim();
  return aStr.localeCompare(bStr, 'pt-BR', { sensitivity: 'base', numeric: true }) * dir;
}

export default function CommissionsPanel({ currentUser, isReportsOpen, setIsReportsOpen }) {
  const { activeUnitId, filterByActiveUnit } = useUnit();

  const [activeTab, setActiveTab] = usePersistedTab('commissions', 'painel');
  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [dialysisSchedules, setDialysisSchedules] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Visão dos dados (Compacto | Normal | Cards)
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('nexai_commissions_view_mode') || 'compact';
    } catch {
      return 'compact';
    }
  });

  // Ordenação dinâmica por aba/coluna
  const [sortConfig, setSortConfig] = useState({ key: 'competence', direction: 'desc' });

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [competenceFilter, setCompetenceFilter] = useState('all');
  const [accessCategoryFilter, setAccessCategoryFilter] = useState('all');
  const [infectionSubTypeFilter, setInfectionSubTypeFilter] = useState('all');
  const [vancomycinFilter, setVancomycinFilter] = useState('all');
  const [isolationFilter, setIsolationFilter] = useState('all');
  const [dialysisFilter, setDialysisFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Modais CRUD
  const [inspectPatient, setInspectPatient] = useState(null);
  const [detailRecord, setDetailRecord] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [confirmDeleteRecord, setConfirmDeleteRecord] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleChangeViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('nexai_commissions_view_mode', mode);
    } catch {}
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [commList, patList, schedData] = await Promise.all([
        dbService.getCommissionRecords({ unitId: activeUnitId }),
        dbService.getPatients(),
        dbService.getAllDialysisSchedules ? dbService.getAllDialysisSchedules().catch(() => null) : Promise.resolve(null)
      ]);
      const scopedPatients = typeof filterByActiveUnit === 'function' ? filterByActiveUnit(patList || []) : (patList || []);
      setRecords(commList || []);
      setPatients(scopedPatients.length > 0 ? scopedPatients : (patList || []));
      setDialysisSchedules(schedData || null);
    } catch (err) {
      console.error('Erro ao carregar Comissões de Enfermagem:', err);
      showToast('Erro ao carregar dados das comissões.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeUnitId, filterByActiveUnit]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setPage(1);
  }, [
    activeTab,
    searchTerm,
    competenceFilter,
    accessCategoryFilter,
    infectionSubTypeFilter,
    vancomycinFilter,
    isolationFilter,
    dialysisFilter,
    sortConfig
  ]);

  const patientLookup = useMemo(() => {
    const byId = new Map();
    const byName = new Map();
    // Prioriza pacientes ativos em caso de homônimos no histórico
    const ordered = [...(patients || [])].sort((a, b) => (isActiveTreatmentPatient(b) ? 1 : 0) - (isActiveTreatmentPatient(a) ? 1 : 0));
    for (const p of ordered) {
      if (p.id && !byId.has(p.id)) byId.set(p.id, p);
      const k = normalizePatientKey(p.name);
      if (k && !byName.has(k)) byName.set(k, p);
    }
    return { byId, byName };
  }, [patients]);

  const activePatientLookup = useMemo(() => {
    const ids = new Set();
    const keys = new Set();
    for (const p of patients || []) {
      if (!isActiveTreatmentPatient(p)) continue;
      if (p.id) ids.add(p.id);
      const k = normalizePatientKey(p.name);
      if (k) keys.add(k);
    }
    return { ids, keys };
  }, [patients]);

  const activeRecordsCount = useMemo(() => {
    if (activePatientLookup.keys.size === 0) return 0;
    return (records || []).filter(r => {
      if (r.patientId && activePatientLookup.ids.has(r.patientId)) return true;
      const k = normalizePatientKey(r.patientName);
      return Boolean(k && activePatientLookup.keys.has(k));
    }).length;
  }, [records, activePatientLookup]);

  const findLinkedPatient = useCallback((rec) => {
    if (rec?.patientId && patientLookup.byId.has(rec.patientId)) {
      return patientLookup.byId.get(rec.patientId);
    }
    const norm = normalizePatientKey(rec?.patientName);
    return norm ? (patientLookup.byName.get(norm) || null) : null;
  }, [patientLookup]);

  const consolidatedAccessRows = useMemo(
    () => buildConsolidatedAccessRows({ records, patients, dialysisSchedules }),
    [records, patients, dialysisSchedules]
  );

  const filteredRecords = useMemo(() => {
    if (activeTab === 'painel') return [];
    const term = searchTerm.trim().toLowerCase();

    if (activeTab === 'acesso') {
      return consolidatedAccessRows
        .filter(r => {
          if (accessCategoryFilter !== 'all' && r.accessCategory !== accessCategoryFilter) {
            return false;
          }
          if (term) {
            const blob = [
              r.patientName,
              r.cpf,
              r.accessCategory,
              r.accessType,
              r.room,
              r.shift,
              r.doctor,
              r.reason,
              r.history,
              r.status
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            if (!blob.includes(term)) return false;
          }
          return true;
        })
        .sort((a, b) => compareCommissionFields(a, b, sortConfig));
    }

    return records
      .filter(r => {
        if (r.domain !== activeTab) return false;
        if (competenceFilter !== 'all' && r.competence !== competenceFilter) return false;

        if (activeTab === 'infeccao') {
          if (infectionSubTypeFilter !== 'all' && r.subType !== infectionSubTypeFilter) return false;
          if (vancomycinFilter !== 'all') {
            const isSim = String(r.vancomycin || '').toUpperCase().includes('SIM');
            if (vancomycinFilter === 'SIM' && !isSim) return false;
            if (vancomycinFilter === 'NAO' && isSim) return false;
          }
        }
        if (activeTab === 'precaucao' && isolationFilter !== 'all') {
          const isSim = String(r.isolation || '').toUpperCase() === 'SIM';
          if (isolationFilter === 'SIM' && !isSim) return false;
          if (isolationFilter === 'NAO' && isSim) return false;
        }
        if ((activeTab === 'hospitalizacao' || activeTab === 'obito') && dialysisFilter !== 'all') {
          const isSim = String(r.dialysisRelated || '').toUpperCase().includes('SIM');
          if (dialysisFilter === 'SIM' && !isSim) return false;
          if (dialysisFilter === 'NAO' && isSim) return false;
        }

        if (term) {
          const blob = Object.values(r)
            .filter(v => typeof v === 'string' || typeof v === 'number')
            .join(' ')
            .toLowerCase();
          if (!blob.includes(term)) return false;
        }
        return true;
      })
      .sort((a, b) => compareCommissionFields(a, b, sortConfig));
  }, [
    records,
    consolidatedAccessRows,
    activeTab,
    competenceFilter,
    accessCategoryFilter,
    infectionSubTypeFilter,
    vancomycinFilter,
    isolationFilter,
    dialysisFilter,
    searchTerm,
    sortConfig
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, page]);

  const handleSaveRecord = async (payload, shouldCreatePatient) => {
    let finalPayload = {
      ...payload,
      recordedBy: payload.recordedBy || currentUser?.name || currentUser?.email || 'Enfermagem'
    };

    if (shouldCreatePatient && finalPayload.patientName) {
      const existingByName = patients.find(p => normalizePatientKey(p.name) === normalizePatientKey(finalPayload.patientName));
      if (existingByName) {
        finalPayload.patientId = existingByName.id;
        finalPayload.patientName = existingByName.name;
      } else {
        const createdPat = await dbService.createPatient({
          unitId: finalPayload.unitId || 'betim',
          unit: finalPayload.unit || 'Betim',
          name: finalPayload.patientName,
          room: finalPayload.room || '',
          shift: finalPayload.shift || '',
          birthDate: finalPayload.birthDate || '',
          treatmentStartDate: finalPayload.treatmentStartDate || '',
          accessType: finalPayload.accessCategory || finalPayload.accessType || '',
          treatmentStatus: finalPayload.domain === 'obito' ? 'Óbito' : 'Ativo',
          source: 'COMISSAO_MANUAL'
        });
        finalPayload.patientId = createdPat.id;
        setPatients(prev => [...prev, createdPat]);
      }
    }

    const saved = await dbService.saveCommissionRecord(finalPayload);
    const { _autoPrecaution, _deathCascade, ...cleanSaved } = saved || {};

    if (_deathCascade) {
      await loadAll();
      const modulesTxt = _deathCascade.cleanedModules?.length
        ? ` Sincronizado em: ${_deathCascade.cleanedModules.join(', ')}.`
        : '';
      showToast(`Óbito registrado e paciente removido das rotinas ativas.${modulesTxt}`);
      return;
    }

    if (finalPayload.domain === 'acesso') {
      await loadAll();
      showToast('Acesso salvo e sincronizado entre .COMMISSIONS e .ASSIST!');
      return;
    }

    setRecords(prev => {
      let next = [...prev];
      const idx = next.findIndex(r => r.id === cleanSaved.id);
      if (idx >= 0) next[idx] = cleanSaved;
      else next = [cleanSaved, ...next];

      if (_autoPrecaution) {
        const pIdx = next.findIndex(r => r.id === _autoPrecaution.id);
        if (pIdx >= 0) next[pIdx] = _autoPrecaution;
        else next = [_autoPrecaution, ...next];
      }
      return next;
    });

    if (_autoPrecaution) {
      showToast('Registro salvo! Restrição de contato gerada automaticamente em Precauções (> 7 dias).');
    } else {
      showToast('Registro salvo com sucesso!');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteRecord) return;
    setDeleting(true);
    try {
      await dbService.deleteCommissionRecord(confirmDeleteRecord.id);
      if (confirmDeleteRecord.domain === 'acesso') {
        await loadAll();
      } else {
        setRecords(prev => prev.filter(r => r.id !== confirmDeleteRecord.id));
      }
      setConfirmDeleteRecord(null);
      showToast('Registro excluído com sucesso.');
    } catch (err) {
      console.error('Erro ao excluir registro:', err);
      showToast('Falha ao excluir registro.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCurrentExcel = () => {
    const dataToExport = activeTab === 'painel' ? records : filteredRecords;
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, activeTab || 'comissoes');
    XLSX.writeFile(wb, `comissoes_enfermagem_${activeTab}.xlsx`);
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'acesso') {
      setSortConfig({ key: 'patientName', direction: 'asc' });
      return;
    }
    const validCols = SORT_COLUMNS_BY_TAB[tabId] || [];
    if (validCols.length > 0 && !validCols.some(c => c.key === sortConfig.key)) {
      setSortConfig({ key: 'competence', direction: 'desc' });
    }
  };

  const handleToggleSort = (fieldKey) => {
    setSortConfig(prev => ({
      key: fieldKey,
      direction: prev.key === fieldKey && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const isCompact = viewMode === 'compact';
  const cellPadStyle = isCompact
    ? { padding: '0.35rem 0.5rem', fontSize: '0.73rem' }
    : { padding: '0.68rem 0.85rem', fontSize: '0.8rem' };

  const renderSortableHeader = (label, fieldKey, alignCenter = false) => {
    const isActive = sortConfig.key === fieldKey;
    return (
      <th
        key={fieldKey}
        onClick={() => handleToggleSort(fieldKey)}
        title={`Clique para ordenar por ${label}`}
        style={{
          padding: isCompact ? '0.45rem 0.5rem' : '0.75rem 0.85rem',
          fontSize: isCompact ? '0.72rem' : '0.78rem',
          cursor: 'pointer',
          userSelect: 'none',
          whiteSpace: 'nowrap',
          textAlign: alignCenter ? 'center' : 'left'
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span>{label}</span>
          {isActive ? (
            sortConfig.direction === 'asc' ? <ArrowUp size={13} color="#e11d48" /> : <ArrowDown size={13} color="#e11d48" />
          ) : (
            <ArrowUpDown size={12} color="#94a3b8" />
          )}
        </div>
      </th>
    );
  };

  const renderAccessBadge = (rec) => {
    const cat = String(rec?.accessCategory || '').toUpperCase();
    const stylesByCat = cat === 'FAV'
      ? { backgroundColor: '#dcfce7', color: '#15803d' }
      : cat === 'PRÓTESE' || cat === 'PROTESE'
        ? { backgroundColor: '#ccfbf1', color: '#0f766e' }
        : cat === 'CDL'
          ? { backgroundColor: '#e0f2fe', color: '#0369a1' }
          : { backgroundColor: '#f3e8ff', color: '#7e22ce' };
    return (
      <span style={{
        padding: '0.12rem 0.42rem',
        borderRadius: '4px',
        fontSize: '0.7rem',
        fontWeight: '700',
        whiteSpace: 'nowrap',
        ...stylesByCat
      }}>
        {cat || 'N/I'}{cat === 'FAV' && rec?.needleSize ? ` Ag.${rec.needleSize}` : ''}
      </span>
    );
  };

  const getPatientModalTarget = (rec) => {
    const linked = findLinkedPatient(rec) || rec?.patientObj || {
      id: rec?.patientId || '',
      name: rec?.patientName,
      room: rec?.room || '',
      shift: rec?.shift || '',
      accessType: rec?.accessType || rec?.accessCategory || ''
    };
    return { name: rec?.patientName, patientObj: linked };
  };

  const renderPatientCell = (rec) => {
    return (
      <div>
        <button
          type="button"
          onClick={() => setInspectPatient(getPatientModalTarget(rec))}
          style={{ ...styles.patientLinkBtn, fontSize: isCompact ? '0.76rem' : '0.82rem' }}
          title="Abrir histórico completo do paciente"
        >
          {rec.patientName}
        </button>
        {!isCompact && (rec.patientRawNote || (activeTab === 'acesso' && rec.historyCount > 0)) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.15rem', flexWrap: 'wrap' }}>
            {activeTab === 'acesso' && rec.historyCount > 0 && (
              <span style={{ fontSize: '0.65rem', color: '#0369a1', backgroundColor: '#f0f9ff', padding: '0.05rem 0.35rem', borderRadius: '4px', fontWeight: '700' }}>
                {rec.historyCount} {rec.historyCount === 1 ? 'registro' : 'registros'}
              </span>
            )}
            {rec.patientRawNote && (
              <span style={{ fontSize: '0.66rem', color: '#64748b' }}>{rec.patientRawNote}</span>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderActionsCell = (rec) => (
    <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
      <button
        type="button"
        onClick={() => {
          if (activeTab === 'acesso') {
            setInspectPatient(getPatientModalTarget(rec));
          } else {
            setDetailRecord(rec);
          }
        }}
        style={styles.iconActionBtn}
        title={activeTab === 'acesso' ? 'Histórico completo do paciente' : 'Visualizar detalhes'}
      >
        <Eye size={14} />
      </button>
      <button
        type="button"
        onClick={() => {
          setEditingRecord(rec);
          setShowRecordModal(true);
        }}
        style={styles.iconActionBtn}
        title="Editar"
      >
        <Edit2 size={14} />
      </button>
      {rec.id && (
        <button
          type="button"
          onClick={() => setConfirmDeleteRecord(rec)}
          style={{ ...styles.iconActionBtn, color: '#dc2626' }}
          title="Excluir"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );

  const renderCardsView = () => {
    if (paginatedRecords.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
          Nenhum registro encontrado para os filtros atuais.
        </div>
      );
    }

    const accentByDomain = {
      acesso: '#0284c7',
      infeccao: '#dc2626',
      precaucao: '#d97706',
      hospitalizacao: '#7c3aed',
      obito: '#475569'
    };

    const accent = accentByDomain[activeTab] || '#e11d48';

    return (
      <div style={styles.cardsGrid}>
        {paginatedRecords.map(rec => {
          const linked = findLinkedPatient(rec);
          return (
            <div key={rec.id} style={{ ...styles.recordCard, borderTop: `3px solid ${accent}` }}>
              <div style={styles.recordCardHeader}>
                <div style={{ flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => setInspectPatient({ name: rec.patientName, patientObj: linked })}
                    style={styles.patientLinkBtn}
                    title="Abrir prontuário 360° do paciente"
                  >
                    {rec.patientName}
                  </button>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    {activeTab === 'acesso'
                      ? [rec.room, rec.shift, rec.historyCount > 0 ? `${rec.historyCount} ${rec.historyCount === 1 ? 'registro' : 'registros'}` : null].filter(Boolean).join(' • ')
                      : [rec.monthLabel, rec.room, rec.shift].filter(Boolean).join(' • ')}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.2rem' }}>
                  {rec.accessCategory && renderAccessBadge(rec)}
                  {activeTab === 'infeccao' && rec.vancomycin && (
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: '800',
                      padding: '0.1rem 0.42rem',
                      borderRadius: '4px',
                      backgroundColor: String(rec.vancomycin).toUpperCase() === 'SIM' ? '#fee2e2' : '#f1f5f9',
                      color: String(rec.vancomycin).toUpperCase() === 'SIM' ? '#b91c1c' : '#475569'
                    }}>
                      Vanco: {rec.vancomycin}
                    </span>
                  )}
                  {activeTab === 'precaucao' && rec.isolation && (
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: '800',
                      padding: '0.1rem 0.42rem',
                      borderRadius: '4px',
                      backgroundColor: String(rec.isolation).toUpperCase() === 'SIM' ? '#fef3c7' : '#dcfce7',
                      color: String(rec.isolation).toUpperCase() === 'SIM' ? '#b45309' : '#166534'
                    }}>
                      Isol: {rec.isolation}
                    </span>
                  )}
                  {activeTab === 'hospitalizacao' && rec.outcome && (
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: '800',
                      padding: '0.1rem 0.42rem',
                      borderRadius: '4px',
                      backgroundColor: String(rec.outcome).includes('ÓBITO') ? '#e2e8f0' : (rec.outcome === 'INTERNADO' ? '#fef3c7' : '#dcfce7'),
                      color: String(rec.outcome).includes('ÓBITO') ? '#334155' : (rec.outcome === 'INTERNADO' ? '#b45309' : '#166534')
                    }}>
                      {rec.outcome}
                    </span>
                  )}
                </div>
              </div>

              <div style={styles.recordCardBody}>
                {activeTab === 'acesso' && (
                  <>
                    <div><strong>Implante:</strong> {formatBrDate(rec.implantDate)} &nbsp;|&nbsp; <strong>Médico:</strong> {rec.doctor || '-'}</div>
                    {rec.reason && <div><strong>Motivo:</strong> {rec.reason}</div>}
                    {rec.history && <div style={styles.cardClamp}><strong>Histórico:</strong> {rec.history}</div>}
                    {rec.status && <div><strong>Status:</strong> {rec.status}</div>}
                  </>
                )}
                {activeTab === 'infeccao' && (
                  <>
                    <div><strong>Data:</strong> {formatBrDate(rec.eventDate)} &nbsp;|&nbsp; <strong>Acesso:</strong> {rec.accessType || '-'} &nbsp;|&nbsp; <strong>Médico:</strong> {rec.doctor || '-'}</div>
                    {rec.reason && <div><strong>Motivo:</strong> {rec.reason}</div>}
                    {rec.antibiotic && <div><strong>Antibiótico:</strong> {rec.antibiotic}</div>}
                    {rec.cultureResult && <div style={styles.cardClamp}><strong>Hemocultura:</strong> {rec.cultureResult}</div>}
                  </>
                )}
                {activeTab === 'precaucao' && (
                  <>
                    <div><strong>Coleta:</strong> {formatBrDate(rec.collectionDate)} &nbsp;|&nbsp; <strong>Nasal:</strong> {rec.nasalSwab || '-'} &nbsp;|&nbsp; <strong>Perianal:</strong> {rec.perianalSwab || '-'}</div>
                    {rec.cultureOrReason && <div><strong>Cultura:</strong> {rec.cultureOrReason}</div>}
                    {rec.status && <div><strong>Status:</strong> {rec.status}</div>}
                    {rec.latestConduct && <div style={styles.cardClamp}><strong>Conduta:</strong> {rec.latestConduct}</div>}
                  </>
                )}
                {activeTab === 'hospitalizacao' && (
                  <>
                    <div><strong>Internação:</strong> {formatBrDate(rec.admissionDate)} &nbsp;|&nbsp; <strong>Alta:</strong> {formatBrDate(rec.dischargeDate)} &nbsp;|&nbsp; <strong>Dias:</strong> {rec.daysCount ?? '-'}</div>
                    <div><strong>Local:</strong> {rec.hospital || '-'} &nbsp;|&nbsp; <strong>Diálise:</strong> {rec.dialysisRelated || '-'}</div>
                    {rec.reason && <div style={styles.cardClamp}><strong>Motivo:</strong> {rec.reason}</div>}
                  </>
                )}
                {activeTab === 'obito' && (
                  <>
                    <div><strong>Óbito:</strong> {formatBrDate(rec.deathDate)} &nbsp;|&nbsp; <strong>Local:</strong> {rec.location || '-'} &nbsp;|&nbsp; <strong>Diálise:</strong> {rec.dialysisRelated || '-'}</div>
                    <div><strong>Modalidade:</strong> {rec.prevalentOrIncident || '-'} &nbsp;|&nbsp; <strong>Classificação:</strong> {rec.classification || '-'}</div>
                    {rec.cause && <div style={styles.cardClamp}><strong>Causa:</strong> {rec.cause}</div>}
                  </>
                )}
              </div>

              <div style={{ ...styles.recordCardFooter, justifyContent: 'flex-end' }}>
                {renderActionsCell(rec)}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const tabSortOptions = SORT_COLUMNS_BY_TAB[activeTab] || [];

  return (
    <div style={styles.container}>
      <ModuleHeader
        icon={ClipboardCheck}
        title=".COMMISSIONS"
        subtitle="Vigilância clínica e comissões de enfermagem integradas ao cadastro de pacientes."
        gradient="linear-gradient(135deg, #e11d48, #be123c)"
        dotColor="#e11d48"
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleExportCurrentExcel}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}
            >
              <Download size={15} /> Exportar
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setShowRecordModal(true);
              }}
              className="btn btn-primary"
              style={{ backgroundColor: '#e11d48', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', fontWeight: '700' }}
            >
              <Plus size={16} /> Novo
            </button>
          </div>
        }
      />

      {toast && (
        <div style={{
          ...styles.toast,
          backgroundColor: toast.type === 'error' ? '#fef2f2' : '#f0fdf4',
          borderColor: toast.type === 'error' ? '#fca5a5' : '#86efac',
          color: toast.type === 'error' ? '#991b1b' : '#166534'
        }}>
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Abas principais (1 palavra cada) */}
      <div style={styles.tabsRow}>
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const count = tab.id === 'painel'
            ? activeRecordsCount
            : tab.id === 'acesso'
              ? consolidatedAccessRows.length
              : records.filter(r => r.domain === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              style={{
                ...styles.tabButton,
                backgroundColor: active ? '#e11d48' : 'var(--card-bg, #fff)',
                color: active ? '#fff' : 'var(--text-secondary)',
                borderColor: active ? '#e11d48' : 'var(--border-color)'
              }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: '700',
                padding: '0.05rem 0.42rem',
                borderRadius: '999px',
                backgroundColor: active ? 'rgba(255,255,255,0.22)' : '#f1f5f9',
                color: active ? '#fff' : '#475569'
              }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div style={styles.loadingCard}>
          <div style={styles.spinner} />
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: '600' }}>
            Sincronizando comissões de enfermagem e vínculos de pacientes...
          </p>
        </div>
      ) : activeTab === 'painel' ? (
        <CommissionsDashboardTab
          records={records}
          patients={patients}
          consolidatedAccessRows={consolidatedAccessRows}
          onSelectTab={(tab) => handleSelectTab(tab)}
          onInspectPatient={(item) => setInspectPatient({ name: item.patientName, patientObj: findLinkedPatient(item) })}
        />
      ) : (
        <div style={styles.tableCard}>
          {/* Filtros + Ordenação + Seletor de 3 Modos de Visualização */}
          <div style={styles.filtersBar}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Pesquisar paciente, motivo, antibiótico, hospital..."
                style={{ ...styles.filterInput, paddingLeft: '2rem', width: '100%' }}
              />
            </div>

            {activeTab !== 'acesso' && (
              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>Mês</label>
                <select value={competenceFilter} onChange={e => setCompetenceFilter(e.target.value)} style={styles.filterInput}>
                  {MONTHS_OPTIONS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
            )}

            {activeTab === 'acesso' && (
              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>Acesso</label>
                <select value={accessCategoryFilter} onChange={e => setAccessCategoryFilter(e.target.value)} style={styles.filterInput}>
                  <option value="all">Todos</option>
                  <option value="FAV">Fístula (FAV)</option>
                  <option value="CDL">Cateter (CDL)</option>
                  <option value="PERMCATH">Permcath</option>
                  <option value="PRÓTESE">Prótese</option>
                </select>
              </div>
            )}

            {activeTab === 'infeccao' && (
              <>
                <div style={styles.filterGroup}>
                  <label style={styles.filterLabel}>Visão</label>
                  <select value={infectionSubTypeFilter} onChange={e => setInfectionSubTypeFilter(e.target.value)} style={styles.filterInput}>
                    <option value="all">Todas</option>
                    <option value="mensal">Mensal</option>
                    <option value="microrganismo">Microrganismos</option>
                    <option value="recorrente">Recorrentes</option>
                  </select>
                </div>
                <div style={styles.filterGroup}>
                  <label style={styles.filterLabel}>Vancomicina</label>
                  <select value={vancomycinFilter} onChange={e => setVancomycinFilter(e.target.value)} style={styles.filterInput}>
                    <option value="all">Todas</option>
                    <option value="SIM">Sim</option>
                    <option value="NAO">Não</option>
                  </select>
                </div>
              </>
            )}

            {activeTab === 'precaucao' && (
              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>Isolamento</label>
                <select value={isolationFilter} onChange={e => setIsolationFilter(e.target.value)} style={styles.filterInput}>
                  <option value="all">Todos</option>
                  <option value="SIM">Sim</option>
                  <option value="NAO">Não</option>
                </select>
              </div>
            )}

            {(activeTab === 'hospitalizacao' || activeTab === 'obito') && (
              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>Diálise</label>
                <select value={dialysisFilter} onChange={e => setDialysisFilter(e.target.value)} style={styles.filterInput}>
                  <option value="all">Todos</option>
                  <option value="SIM">Sim</option>
                  <option value="NAO">Não</option>
                </select>
              </div>
            )}

            {/* Controle de Ordenação sincronizado */}
            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Ordenar</label>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <select
                  value={sortConfig.key}
                  onChange={e => setSortConfig(prev => ({ ...prev, key: e.target.value }))}
                  style={styles.filterInput}
                >
                  {tabSortOptions.map(opt => (
                    <option key={opt.key} value={opt.key}>{opt.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSortConfig(prev => ({ ...prev, direction: prev.direction === 'asc' ? 'desc' : 'asc' }))}
                  style={styles.sortDirBtn}
                  title={sortConfig.direction === 'asc' ? 'Ordem Crescente' : 'Ordem Decrescente'}
                >
                  {sortConfig.direction === 'asc' ? <ArrowUp size={14} color="#e11d48" /> : <ArrowDown size={14} color="#e11d48" />}
                </button>
              </div>
            </div>

            {/* Seletor de Visualização: Compacto / Normal / Cards */}
            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Visualização</label>
              <div style={styles.viewToggleGroup}>
                <button
                  type="button"
                  onClick={() => handleChangeViewMode('compact')}
                  style={{ ...styles.viewToggleBtn, ...(viewMode === 'compact' ? styles.viewToggleBtnActive : {}) }}
                  title="Compacto"
                >
                  <List size={14} /> <span>Compacto</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeViewMode('normal')}
                  style={{ ...styles.viewToggleBtn, ...(viewMode === 'normal' ? styles.viewToggleBtnActive : {}) }}
                  title="Normal"
                >
                  <LayoutList size={14} /> <span>Normal</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeViewMode('cards')}
                  style={{ ...styles.viewToggleBtn, ...(viewMode === 'cards' ? styles.viewToggleBtnActive : {}) }}
                  title="Cards"
                >
                  <LayoutGrid size={14} /> <span>Cards</span>
                </button>
              </div>
            </div>
          </div>

          {viewMode === 'cards' ? (
            renderCardsView()
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  {activeTab === 'acesso' && (
                    <tr>
                      {renderSortableHeader('Paciente', 'patientName')}
                      {renderSortableHeader('Acesso', 'accessCategory')}
                      {renderSortableHeader('Salão', 'room')}
                      {renderSortableHeader('Turno', 'shift')}
                      {renderSortableHeader('Médico', 'doctor')}
                      {renderSortableHeader('Implante', 'implantDate')}
                      {renderSortableHeader('Motivo', 'reason')}
                      {renderSortableHeader('Histórico', 'history')}
                      {renderSortableHeader('Status', 'status')}
                      <th style={{ padding: isCompact ? '0.45rem 0.5rem' : '0.75rem 0.85rem', textAlign: 'center', fontSize: isCompact ? '0.72rem' : '0.78rem' }}>Ações</th>
                    </tr>
                  )}
                  {activeTab === 'infeccao' && (
                    <tr>
                      {renderSortableHeader('Paciente', 'patientName')}
                      {renderSortableHeader('Mês', 'competence')}
                      {renderSortableHeader('Data', 'eventDate')}
                      {renderSortableHeader('Acesso', 'accessType')}
                      {renderSortableHeader('Salão', 'room')}
                      {renderSortableHeader('Motivo', 'reason')}
                      {renderSortableHeader('Médico', 'doctor')}
                      {renderSortableHeader('Antibiótico', 'antibiotic')}
                      {renderSortableHeader('Vancomicina', 'vancomycin')}
                      {renderSortableHeader('Hemocultura', 'cultureResult')}
                      {renderSortableHeader('Observações', 'observations')}
                      <th style={{ padding: isCompact ? '0.45rem 0.5rem' : '0.75rem 0.85rem', textAlign: 'center', fontSize: isCompact ? '0.72rem' : '0.78rem' }}>Ações</th>
                    </tr>
                  )}
                  {activeTab === 'precaucao' && (
                    <tr>
                      {renderSortableHeader('Paciente', 'patientName')}
                      {renderSortableHeader('Mês', 'competence')}
                      {renderSortableHeader('Salão', 'room')}
                      {renderSortableHeader('Turno', 'shift')}
                      {renderSortableHeader('Isolamento', 'isolation')}
                      {renderSortableHeader('Coleta', 'collectionDate')}
                      {renderSortableHeader('Cultura', 'cultureOrReason')}
                      {renderSortableHeader('Nasal', 'nasalSwab', true)}
                      {renderSortableHeader('Perianal', 'perianalSwab', true)}
                      {renderSortableHeader('Status', 'status')}
                      {renderSortableHeader('Conduta', 'latestConduct')}
                      <th style={{ padding: isCompact ? '0.45rem 0.5rem' : '0.75rem 0.85rem', textAlign: 'center', fontSize: isCompact ? '0.72rem' : '0.78rem' }}>Ações</th>
                    </tr>
                  )}
                  {activeTab === 'hospitalizacao' && (
                    <tr>
                      {renderSortableHeader('Paciente', 'patientName')}
                      {renderSortableHeader('Mês', 'competence')}
                      {renderSortableHeader('Salão', 'room')}
                      {renderSortableHeader('Turno', 'shift')}
                      {renderSortableHeader('Internação', 'admissionDate')}
                      {renderSortableHeader('Alta', 'dischargeDate')}
                      {renderSortableHeader('Dias', 'daysCount')}
                      {renderSortableHeader('Motivo', 'reason')}
                      {renderSortableHeader('Local', 'hospital')}
                      {renderSortableHeader('Condução', 'transport')}
                      {renderSortableHeader('Diálise', 'dialysisRelated')}
                      {renderSortableHeader('Desfecho', 'outcome')}
                      <th style={{ padding: isCompact ? '0.45rem 0.5rem' : '0.75rem 0.85rem', textAlign: 'center', fontSize: isCompact ? '0.72rem' : '0.78rem' }}>Ações</th>
                    </tr>
                  )}
                  {activeTab === 'obito' && (
                    <tr>
                      {renderSortableHeader('Paciente', 'patientName')}
                      {renderSortableHeader('Mês', 'competence')}
                      {renderSortableHeader('Salão', 'room')}
                      {renderSortableHeader('Turno', 'shift')}
                      {renderSortableHeader('Nascimento', 'birthDate')}
                      {renderSortableHeader('Óbito', 'deathDate')}
                      {renderSortableHeader('Modalidade', 'prevalentOrIncident')}
                      {renderSortableHeader('Classificação', 'classification')}
                      {renderSortableHeader('Local', 'location')}
                      {renderSortableHeader('Causa', 'cause')}
                      {renderSortableHeader('Diálise', 'dialysisRelated')}
                      {renderSortableHeader('CRM', 'doctorCrm')}
                      <th style={{ padding: isCompact ? '0.45rem 0.5rem' : '0.75rem 0.85rem', textAlign: 'center', fontSize: isCompact ? '0.72rem' : '0.78rem' }}>Ações</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {paginatedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={14} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        Nenhum registro encontrado para os filtros atuais.
                      </td>
                    </tr>
                  ) : paginatedRecords.map(rec => {
                    const textStyle = isCompact
                      ? { ...cellPadStyle, ...styles.compactClampCol }
                      : { ...cellPadStyle, ...styles.wrapCol };

                    if (activeTab === 'acesso') {
                      return (
                        <tr key={rec.rowKey || rec.id || rec.patientName}>
                          <td style={cellPadStyle}>{renderPatientCell(rec)}</td>
                          <td style={cellPadStyle}>{renderAccessBadge(rec)}</td>
                          <td style={cellPadStyle}>{rec.room || '-'}</td>
                          <td style={cellPadStyle}>{rec.shift || '-'}</td>
                          <td style={cellPadStyle}>{rec.doctor || '-'}</td>
                          <td style={cellPadStyle}>{formatBrDate(rec.implantDate)}</td>
                          <td style={textStyle} title={rec.reason || ''}>{rec.reason || '-'}</td>
                          <td style={textStyle} title={rec.history || ''}>{rec.history || '-'}</td>
                          <td style={textStyle} title={rec.status || ''}>{rec.status || '-'}</td>
                          <td style={cellPadStyle}>{renderActionsCell(rec)}</td>
                        </tr>
                      );
                    }
                    if (activeTab === 'infeccao') {
                      return (
                        <tr key={rec.id}>
                          <td style={cellPadStyle}>{renderPatientCell(rec)}</td>
                          <td style={cellPadStyle}>{rec.monthLabel}</td>
                          <td style={cellPadStyle}>{formatBrDate(rec.eventDate)}</td>
                          <td style={cellPadStyle}>{rec.accessType || '-'}</td>
                          <td style={cellPadStyle}>{rec.room || '-'}</td>
                          <td style={textStyle} title={rec.reason || ''}>{rec.reason || '-'}</td>
                          <td style={cellPadStyle}>{rec.doctor || '-'}</td>
                          <td style={textStyle} title={rec.antibiotic || ''}>{rec.antibiotic || '-'}</td>
                          <td style={cellPadStyle}>
                            <span style={{
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              backgroundColor: String(rec.vancomycin).toUpperCase() === 'SIM' ? '#fee2e2' : '#f1f5f9',
                              color: String(rec.vancomycin).toUpperCase() === 'SIM' ? '#b91c1c' : '#475569'
                            }}>
                              {rec.vancomycin || '-'}
                            </span>
                          </td>
                          <td style={textStyle} title={rec.cultureResult || ''}>{rec.cultureResult || rec.bloodCultureCollected || '-'}</td>
                          <td style={textStyle} title={rec.observations || ''}>{rec.observations || '-'}</td>
                          <td style={cellPadStyle}>{renderActionsCell(rec)}</td>
                        </tr>
                      );
                    }
                    if (activeTab === 'precaucao') {
                      return (
                        <tr key={rec.id}>
                          <td style={cellPadStyle}>{renderPatientCell(rec)}</td>
                          <td style={cellPadStyle}>{rec.monthLabel}</td>
                          <td style={cellPadStyle}>{rec.room || '-'}</td>
                          <td style={cellPadStyle}>{rec.shift || '-'}</td>
                          <td style={cellPadStyle}>
                            <span style={{
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              backgroundColor: String(rec.isolation).toUpperCase() === 'SIM' ? '#fef3c7' : '#dcfce7',
                              color: String(rec.isolation).toUpperCase() === 'SIM' ? '#b45309' : '#166534'
                            }}>
                              {rec.isolation || '-'}
                            </span>
                          </td>
                          <td style={cellPadStyle}>{formatBrDate(rec.collectionDate)}</td>
                          <td style={textStyle} title={rec.cultureOrReason || ''}>{rec.cultureOrReason || '-'}</td>
                          <td style={{ ...cellPadStyle, textAlign: 'center' }}>{rec.nasalSwab || '-'}</td>
                          <td style={{ ...cellPadStyle, textAlign: 'center' }}>{rec.perianalSwab || '-'}</td>
                          <td style={textStyle} title={rec.status || ''}>{rec.status || '-'}</td>
                          <td style={textStyle} title={rec.latestConduct || rec.latestResult || ''}>{rec.latestConduct || rec.latestResult || '-'}</td>
                          <td style={cellPadStyle}>{renderActionsCell(rec)}</td>
                        </tr>
                      );
                    }
                    if (activeTab === 'hospitalizacao') {
                      return (
                        <tr key={rec.id}>
                          <td style={cellPadStyle}>{renderPatientCell(rec)}</td>
                          <td style={cellPadStyle}>{rec.monthLabel}</td>
                          <td style={cellPadStyle}>{rec.room || '-'}</td>
                          <td style={cellPadStyle}>{rec.shift || '-'}</td>
                          <td style={cellPadStyle}>{formatBrDate(rec.admissionDate)}</td>
                          <td style={cellPadStyle}>{formatBrDate(rec.dischargeDate)}</td>
                          <td style={{ ...cellPadStyle, fontWeight: '700' }}>{rec.daysCount ?? '-'}</td>
                          <td style={textStyle} title={rec.reason || ''}>{rec.reason || '-'}</td>
                          <td style={cellPadStyle}>{rec.hospital || '-'}</td>
                          <td style={cellPadStyle}>{rec.transport || '-'}</td>
                          <td style={cellPadStyle}>{rec.dialysisRelated || '-'}</td>
                          <td style={cellPadStyle}>
                            <span style={{
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              backgroundColor: String(rec.outcome).includes('ÓBITO') ? '#e2e8f0' : (rec.outcome === 'INTERNADO' ? '#fef3c7' : '#dcfce7'),
                              color: String(rec.outcome).includes('ÓBITO') ? '#334155' : (rec.outcome === 'INTERNADO' ? '#b45309' : '#166534')
                            }}>
                              {rec.outcome || '-'}
                            </span>
                          </td>
                          <td style={cellPadStyle}>{renderActionsCell(rec)}</td>
                        </tr>
                      );
                    }
                    return (
                      <tr key={rec.id}>
                        <td style={cellPadStyle}>{renderPatientCell(rec)}</td>
                        <td style={cellPadStyle}>{rec.monthLabel}</td>
                        <td style={cellPadStyle}>{rec.room || '-'}</td>
                        <td style={cellPadStyle}>{rec.shift || '-'}</td>
                        <td style={cellPadStyle}>{formatBrDate(rec.birthDate)}</td>
                        <td style={cellPadStyle}>{formatBrDate(rec.deathDate)}</td>
                        <td style={cellPadStyle}>{rec.prevalentOrIncident || '-'}</td>
                        <td style={cellPadStyle}>{rec.classification || '-'}</td>
                        <td style={cellPadStyle}>{rec.location || '-'}</td>
                        <td style={textStyle} title={rec.cause || ''}>{rec.cause || '-'}</td>
                        <td style={cellPadStyle}>{rec.dialysisRelated || '-'}</td>
                        <td style={textStyle} title={rec.doctorCrm || ''}>{rec.doctorCrm || '-'}</td>
                        <td style={cellPadStyle}>{renderActionsCell(rec)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div style={styles.paginationBar}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Exibindo {paginatedRecords.length} de {filteredRecords.length} registros (Página {page} de {totalPages})
            </span>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
              >
                Próxima
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectPatient && (
        <PatientCommissionsModal
          patientName={inspectPatient.name}
          patientObj={inspectPatient.patientObj}
          allRecords={records}
          onClose={() => setInspectPatient(null)}
        />
      )}

      {detailRecord && (
        <CommissionDetailModal
          record={detailRecord}
          onClose={() => setDetailRecord(null)}
          onOpenPatient={() => setInspectPatient({ name: detailRecord.patientName, patientObj: findLinkedPatient(detailRecord) })}
          onEdit={(rec) => {
            setEditingRecord(rec);
            setShowRecordModal(true);
          }}
          onDelete={(rec) => setConfirmDeleteRecord(rec)}
        />
      )}

      {showRecordModal && (
        <CommissionRecordModal
          domain={activeTab}
          initialRecord={editingRecord}
          patients={patients}
          activeUnitId={activeUnitId}
          onSave={handleSaveRecord}
          onClose={() => {
            setShowRecordModal(false);
            setEditingRecord(null);
          }}
        />
      )}

      {confirmDeleteRecord && (
        <div style={styles.confirmOverlay}>
          <div style={styles.confirmBox}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#dc2626', marginBottom: '0.5rem' }}>
              <AlertTriangle size={20} />
              <h4 style={{ margin: 0, fontSize: '1rem' }}>Excluir</h4>
            </div>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Confirma a exclusão do registro de <strong>{confirmDeleteRecord.patientName}</strong> ({confirmDeleteRecord.monthLabel || confirmDeleteRecord.competence})?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" disabled={deleting} onClick={() => setConfirmDeleteRecord(null)} className="btn btn-secondary">
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="btn btn-primary"
                style={{ backgroundColor: '#dc2626' }}
              >
                {deleting ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CommissionReportsModal
        isOpen={Boolean(isReportsOpen)}
        onClose={() => setIsReportsOpen && setIsReportsOpen(false)}
        records={records}
        consolidatedAccessRows={consolidatedAccessRows}
        competenceFilter={competenceFilter}
      />
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem'
  },
  toast: {
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    border: '1px solid',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    fontWeight: '600'
  },
  tabsRow: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap'
  },
  tabButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.55rem 0.9rem',
    borderRadius: '10px',
    border: '1px solid',
    fontSize: '0.84rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  loadingCard: {
    backgroundColor: 'var(--card-bg, #fff)',
    borderRadius: '12px',
    border: '1px solid var(--border-color)',
    padding: '3rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.85rem'
  },
  spinner: {
    width: '34px',
    height: '34px',
    border: '3px solid var(--border-color)',
    borderTopColor: '#e11d48',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  tableCard: {
    backgroundColor: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    overflow: 'hidden'
  },
  filtersBar: {
    padding: '0.9rem 1.1rem',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: '#f8fafc',
    display: 'flex',
    gap: '0.75rem',
    flexWrap: 'wrap',
    alignItems: 'flex-end'
  },
  filterGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem'
  },
  filterLabel: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: 'var(--text-secondary)'
  },
  filterInput: {
    padding: '0.4rem 0.65rem',
    borderRadius: '7px',
    border: '1px solid var(--border-color)',
    fontSize: '0.82rem',
    backgroundColor: '#fff'
  },
  sortDirBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0 0.55rem',
    borderRadius: '7px',
    border: '1px solid var(--border-color)',
    backgroundColor: '#fff',
    cursor: 'pointer'
  },
  viewToggleGroup: {
    display: 'inline-flex',
    borderRadius: '7px',
    border: '1px solid var(--border-color)',
    overflow: 'hidden',
    backgroundColor: '#fff'
  },
  viewToggleBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.38rem 0.6rem',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    fontSize: '0.76rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  viewToggleBtnActive: {
    backgroundColor: '#ffe4e6',
    color: '#be123c'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  wrapCol: {
    maxWidth: '240px',
    whiteSpace: 'pre-line',
    wordBreak: 'break-word'
  },
  compactClampCol: {
    maxWidth: '170px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  patientLinkBtn: {
    background: 'none',
    border: 'none',
    padding: 0,
    textAlign: 'left',
    fontWeight: '700',
    fontSize: '0.82rem',
    color: '#be123c',
    cursor: 'pointer'
  },
  iconActionBtn: {
    background: '#f8fafc',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    padding: '0.26rem',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    display: 'inline-flex',
    alignItems: 'center'
  },
  cardsGrid: {
    padding: '1rem',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
    gap: '0.85rem'
  },
  recordCard: {
    backgroundColor: '#fff',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '0.85rem 0.95rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  recordCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '0.5rem',
    paddingBottom: '0.45rem',
    borderBottom: '1px solid #f1f5f9'
  },
  recordCardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
    fontSize: '0.78rem',
    color: 'var(--text-primary)',
    flex: 1
  },
  cardClamp: {
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden'
  },
  recordCardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '0.45rem',
    borderTop: '1px solid #f1f5f9'
  },
  paginationBar: {
    padding: '0.8rem 1.1rem',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  confirmOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1150,
    padding: '1rem'
  },
  confirmBox: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '1.25rem',
    maxWidth: '420px',
    width: '100%',
    boxShadow: '0 20px 40px rgba(0,0,0,0.22)'
  }
};
