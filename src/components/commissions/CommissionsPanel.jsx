import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  AlertTriangle
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import * as XLSX from 'xlsx';
import ModuleHeader from '../common/ModuleHeader';
import { useUnit } from '../../contexts/UnitContext';
import { dbService } from '../../firebase';
import { normalizePatientKey } from '../../services/firebase/commissionsService';
import PatientCommissionsModal from './PatientCommissionsModal';
import CommissionRecordModal from './CommissionRecordModal';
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

const CHART_MONTHS = [
  { competence: '2026-01', name: 'Jan' },
  { competence: '2026-02', name: 'Fev' },
  { competence: '2026-03', name: 'Mar' },
  { competence: '2026-04', name: 'Abr' },
  { competence: '2026-05', name: 'Mai' },
  { competence: '2026-06', name: 'Jun' },
  { competence: '2026-07', name: 'Jul' },
  { competence: '2026-08', name: 'Ago' },
  { competence: '2026-09', name: 'Set' },
  { competence: '2026-10', name: 'Out' },
  { competence: '2026-11', name: 'Nov' },
  { competence: '2026-12', name: 'Dez' }
];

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

export default function CommissionsPanel({ currentUser, isReportsOpen, setIsReportsOpen }) {
  const { activeUnitId } = useUnit();

  const [activeTab, setActiveTab] = useState('painel');
  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [competenceFilter, setCompetenceFilter] = useState('all');
  const [accessCategoryFilter, setAccessCategoryFilter] = useState('all');
  const [infectionSubTypeFilter, setInfectionSubTypeFilter] = useState('all');
  const [vancomycinFilter, setVancomycinFilter] = useState('all');
  const [isolationFilter, setIsolationFilter] = useState('all');
  const [dialysisFilter, setDialysisFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Modais
  const [inspectPatient, setInspectPatient] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [showRecordModal, setShowRecordModal] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [commList, patList] = await Promise.all([
        dbService.getCommissionRecords({ unitId: activeUnitId }),
        dbService.getPatients(activeUnitId)
      ]);
      setRecords(commList || []);
      setPatients(patList || []);
    } catch (err) {
      console.error('Erro ao carregar Comissões de Enfermagem:', err);
      showToast('Erro ao carregar dados das comissões.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeUnitId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, searchTerm, competenceFilter, accessCategoryFilter, infectionSubTypeFilter, vancomycinFilter, isolationFilter, dialysisFilter]);

  const patientLookup = useMemo(() => {
    const byId = new Map();
    const byName = new Map();
    for (const p of patients) {
      if (p.id) byId.set(p.id, p);
      if (p.name) byName.set(normalizePatientKey(p.name), p);
    }
    return { byId, byName };
  }, [patients]);

  const findLinkedPatient = (rec) => {
    if (rec?.patientId && patientLookup.byId.has(rec.patientId)) {
      return patientLookup.byId.get(rec.patientId);
    }
    const norm = normalizePatientKey(rec?.patientName);
    return norm ? (patientLookup.byName.get(norm) || null) : null;
  };

  const kpis = useMemo(() => {
    const acessoList = records.filter(r => r.domain === 'acesso');
    const infList = records.filter(r => r.domain === 'infeccao');
    const precList = records.filter(r => r.domain === 'precaucao');
    const hospList = records.filter(r => r.domain === 'hospitalizacao');
    const obitoList = records.filter(r => r.domain === 'obito');

    const latestAcessoMonth = '2026-12';
    const decCdl = acessoList.filter(r => r.competence === latestAcessoMonth && r.accessCategory === 'CDL').length;
    const decPermcath = acessoList.filter(r => r.competence === latestAcessoMonth && r.accessCategory === 'PERMCATH').length;
    const activePrecautionDec = precList.filter(r => r.competence === '2026-12' && String(r.isolation).toUpperCase() === 'SIM').length;
    const uniquePatients = new Set(records.map(r => normalizePatientKey(r.patientName)).filter(Boolean)).size;

    return {
      acessoTotal: acessoList.length,
      decCdl,
      decPermcath,
      infeccaoTotal: infList.filter(r => r.subType !== 'microrganismo' && r.subType !== 'recorrente').length,
      vancoCount: infList.filter(r => String(r.vancomycin).toUpperCase() === 'SIM').length,
      precaucaoTotal: precList.length,
      activePrecautionDec,
      hospTotal: hospList.length,
      obitoTotal: obitoList.length,
      uniquePatients
    };
  }, [records]);

  const monthlyChartData = useMemo(() => {
    return CHART_MONTHS.map(m => {
      const mRecs = records.filter(r => r.competence === m.competence);
      return {
        name: m.name,
        Infecções: mRecs.filter(r => r.domain === 'infeccao' && r.subType === 'mensal').length,
        Precauções: mRecs.filter(r => r.domain === 'precaucao').length,
        Internações: mRecs.filter(r => r.domain === 'hospitalizacao').length,
        Óbitos: mRecs.filter(r => r.domain === 'obito').length
      };
    });
  }, [records]);

  const accessMonthlyChartData = useMemo(() => {
    return CHART_MONTHS.map(m => {
      const mAcc = records.filter(r => r.domain === 'acesso' && r.competence === m.competence);
      return {
        name: m.name,
        CDL: mAcc.filter(r => r.accessCategory === 'CDL').length,
        Permcath: mAcc.filter(r => r.accessCategory === 'PERMCATH').length
      };
    });
  }, [records]);

  const recurrentInfectionPatients = useMemo(() => {
    const counts = new Map();
    for (const r of records) {
      if (r.domain !== 'infeccao' || r.subType !== 'mensal') continue;
      const key = normalizePatientKey(r.patientName);
      if (!key) continue;
      const cur = counts.get(key) || { patientName: r.patientName, patientId: r.patientId, count: 0, lastDate: '' };
      cur.count += 1;
      if (r.eventDate && r.eventDate > cur.lastDate) cur.lastDate = r.eventDate;
      counts.set(key, cur);
    }
    return [...counts.values()].filter(x => x.count >= 2).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (activeTab === 'painel') return [];
    const term = searchTerm.trim().toLowerCase();

    return records
      .filter(r => {
        if (r.domain !== activeTab) return false;
        if (competenceFilter !== 'all' && r.competence !== competenceFilter) return false;

        if (activeTab === 'acesso' && accessCategoryFilter !== 'all' && r.accessCategory !== accessCategoryFilter) {
          return false;
        }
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
      .sort((a, b) => String(b.competence || '').localeCompare(String(a.competence || '')));
  }, [
    records,
    activeTab,
    competenceFilter,
    accessCategoryFilter,
    infectionSubTypeFilter,
    vancomycinFilter,
    isolationFilter,
    dialysisFilter,
    searchTerm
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
    setRecords(prev => {
      const idx = prev.findIndex(r => r.id === saved.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [saved, ...prev];
    });
    showToast('Registro salvo e vinculado ao paciente com sucesso!');
  };

  const handleDeleteRecord = async (rec) => {
    if (!window.confirm(`Excluir registro de ${rec.patientName} (${rec.monthLabel || rec.competence})?`)) return;
    await dbService.deleteCommissionRecord(rec.id);
    setRecords(prev => prev.filter(r => r.id !== rec.id));
    showToast('Registro removido.');
  };

  const handleExportCurrentExcel = () => {
    const dataToExport = activeTab === 'painel' ? records : filteredRecords;
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, activeTab || 'comissoes');
    XLSX.writeFile(wb, `comissoes_enfermagem_${activeTab}.xlsx`);
  };

  const renderPatientCell = (rec) => {
    const linked = findLinkedPatient(rec);
    return (
      <div>
        <button
          type="button"
          onClick={() => setInspectPatient({ name: rec.patientName, patientObj: linked })}
          style={styles.patientLinkBtn}
          title="Abrir prontuário consolidado nas comissões"
        >
          {rec.patientName}
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.15rem', flexWrap: 'wrap' }}>
          {linked ? (
            <span style={{ fontSize: '0.66rem', color: '#166534', backgroundColor: '#dcfce7', padding: '0.05rem 0.35rem', borderRadius: '4px', fontWeight: '700' }}>
              Vinculado
            </span>
          ) : (
            <span style={{ fontSize: '0.66rem', color: '#9a3412', backgroundColor: '#ffedd5', padding: '0.05rem 0.35rem', borderRadius: '4px', fontWeight: '700' }}>
              Importado
            </span>
          )}
          {rec.patientRawNote && (
            <span style={{ fontSize: '0.66rem', color: '#64748b' }}>{rec.patientRawNote}</span>
          )}
        </div>
      </div>
    );
  };

  const renderActionsCell = (rec) => (
    <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
      <button
        type="button"
        onClick={() => setInspectPatient({ name: rec.patientName, patientObj: findLinkedPatient(rec) })}
        style={styles.iconActionBtn}
        title="Visualizar paciente"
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
      <button
        type="button"
        onClick={() => handleDeleteRecord(rec)}
        style={{ ...styles.iconActionBtn, color: '#dc2626' }}
        title="Excluir"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );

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
          const count = tab.id === 'painel' ? records.length : records.filter(r => r.domain === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* KPIs */}
          <div style={styles.kpiGrid}>
            <div style={styles.kpiCard} onClick={() => setActiveTab('acesso')}>
              <span style={styles.kpiLabel}>Acesso (Dez)</span>
              <strong style={{ ...styles.kpiValue, color: '#0284c7' }}>{kpis.decCdl + kpis.decPermcath}</strong>
              <span style={styles.kpiSub}>CDL: {kpis.decCdl} • Permcath: {kpis.decPermcath} ({kpis.acessoTotal} hist.)</span>
            </div>
            <div style={styles.kpiCard} onClick={() => setActiveTab('infeccao')}>
              <span style={styles.kpiLabel}>Infecções</span>
              <strong style={{ ...styles.kpiValue, color: '#dc2626' }}>{kpis.infeccaoTotal}</strong>
              <span style={styles.kpiSub}>Uso de Vancomicina: {kpis.vancoCount}</span>
            </div>
            <div style={styles.kpiCard} onClick={() => setActiveTab('precaucao')}>
              <span style={styles.kpiLabel}>Precauções</span>
              <strong style={{ ...styles.kpiValue, color: '#d97706' }}>{kpis.activePrecautionDec}</strong>
              <span style={styles.kpiSub}>Isolamento ativo Dez ({kpis.precaucaoTotal} regs.)</span>
            </div>
            <div style={styles.kpiCard} onClick={() => setActiveTab('hospitalizacao')}>
              <span style={styles.kpiLabel}>Internações</span>
              <strong style={{ ...styles.kpiValue, color: '#7c3aed' }}>{kpis.hospTotal}</strong>
              <span style={styles.kpiSub}>Setembro a Dezembro 2026</span>
            </div>
            <div style={styles.kpiCard} onClick={() => setActiveTab('obito')}>
              <span style={styles.kpiLabel}>Óbitos</span>
              <strong style={{ ...styles.kpiValue, color: '#334155' }}>{kpis.obitoTotal}</strong>
              <span style={styles.kpiSub}>Janeiro a Dezembro 2026</span>
            </div>
            <div style={styles.kpiCard}>
              <span style={styles.kpiLabel}>Pacientes</span>
              <strong style={{ ...styles.kpiValue, color: '#059669' }}>{kpis.uniquePatients}</strong>
              <span style={styles.kpiSub}>Vinculados ao cadastro ({patients.length} base)</span>
            </div>
          </div>

          {/* Gráficos */}
          <div style={styles.chartsGrid}>
            <div style={styles.chartCard}>
              <h4 style={styles.chartTitle}>Vigilância Mensal (2026)</h4>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer>
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Infecções" fill="#dc2626" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Precauções" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Internações" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Óbitos" fill="#475569" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={styles.chartCard}>
              <h4 style={styles.chartTitle}>Acesso Vascular (CDL vs Permcath)</h4>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer>
                  <BarChart data={accessMonthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="CDL" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Permcath" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Infecções recorrentes */}
          {recurrentInfectionPatients.length > 0 && (
            <div style={styles.chartCard}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <h4 style={{ ...styles.chartTitle, margin: 0 }}>Recorrência (Infecções 2026)</h4>
                <button type="button" onClick={() => setActiveTab('infeccao')} style={styles.linkMoreBtn}>Ver todos</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.65rem' }}>
                {recurrentInfectionPatients.map(item => (
                  <button
                    key={item.patientName}
                    type="button"
                    onClick={() => setInspectPatient({ name: item.patientName, patientObj: findLinkedPatient(item) })}
                    style={styles.recurrentCard}
                  >
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: '700', fontSize: '0.82rem', color: 'var(--text-primary)' }}>{item.patientName}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Último: {formatBrDate(item.lastDate)}</div>
                    </div>
                    <span style={{ backgroundColor: '#fee2e2', color: '#b91c1c', fontWeight: '800', fontSize: '0.78rem', padding: '0.2rem 0.55rem', borderRadius: '999px' }}>
                      {item.count}x
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Listagens operacionais das 5 comissões */
        <div style={styles.tableCard}>
          <div style={styles.filtersBar}>
            <div style={{ position: 'relative', flex: '1 1 250px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Pesquisar paciente, motivo, antibiótico, hospital..."
                style={{ ...styles.filterInput, paddingLeft: '2rem', width: '100%' }}
              />
            </div>

            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Mês</label>
              <select value={competenceFilter} onChange={e => setCompetenceFilter(e.target.value)} style={styles.filterInput}>
                {MONTHS_OPTIONS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>

            {activeTab === 'acesso' && (
              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>Tipo</label>
                <select value={accessCategoryFilter} onChange={e => setAccessCategoryFilter(e.target.value)} style={styles.filterInput}>
                  <option value="all">Todos</option>
                  <option value="CDL">CDL</option>
                  <option value="PERMCATH">Permcath</option>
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
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                {activeTab === 'acesso' && (
                  <tr>
                    <th>Paciente</th>
                    <th>Tipo</th>
                    <th>Mês</th>
                    <th>Salão</th>
                    <th>Turno</th>
                    <th>Implante</th>
                    <th>Motivo</th>
                    <th>Histórico</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Ações</th>
                  </tr>
                )}
                {activeTab === 'infeccao' && (
                  <tr>
                    <th>Paciente</th>
                    <th>Mês</th>
                    <th>Data</th>
                    <th>Acesso</th>
                    <th>Motivo</th>
                    <th>Médico</th>
                    <th>Antibiótico</th>
                    <th>Vancomicina</th>
                    <th>Hemocultura</th>
                    <th>Observações</th>
                    <th style={{ textAlign: 'center' }}>Ações</th>
                  </tr>
                )}
                {activeTab === 'precaucao' && (
                  <tr>
                    <th>Paciente</th>
                    <th>Mês</th>
                    <th>Salão</th>
                    <th>Turno</th>
                    <th>Isolamento</th>
                    <th>Coleta</th>
                    <th>Cultura</th>
                    <th>Nasal</th>
                    <th>Perianal</th>
                    <th>Status</th>
                    <th>Conduta</th>
                    <th style={{ textAlign: 'center' }}>Ações</th>
                  </tr>
                )}
                {activeTab === 'hospitalizacao' && (
                  <tr>
                    <th>Paciente</th>
                    <th>Mês</th>
                    <th>Salão</th>
                    <th>Turno</th>
                    <th>Internação</th>
                    <th>Alta</th>
                    <th>Dias</th>
                    <th>Motivo</th>
                    <th>Local</th>
                    <th>Condução</th>
                    <th>Diálise</th>
                    <th>Desfecho</th>
                    <th style={{ textAlign: 'center' }}>Ações</th>
                  </tr>
                )}
                {activeTab === 'obito' && (
                  <tr>
                    <th>Paciente</th>
                    <th>Mês</th>
                    <th>Salão</th>
                    <th>Óbito</th>
                    <th>Modalidade</th>
                    <th>Classificação</th>
                    <th>Local</th>
                    <th>Causa</th>
                    <th>Diálise</th>
                    <th>CRM</th>
                    <th style={{ textAlign: 'center' }}>Ações</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={13} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      Nenhum registro encontrado para os filtros atuais.
                    </td>
                  </tr>
                ) : paginatedRecords.map(rec => {
                  if (activeTab === 'acesso') {
                    return (
                      <tr key={rec.id}>
                        <td>{renderPatientCell(rec)}</td>
                        <td>
                          <span style={{
                            padding: '0.15rem 0.45rem',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            backgroundColor: rec.accessCategory === 'CDL' ? '#e0f2fe' : '#f3e8ff',
                            color: rec.accessCategory === 'CDL' ? '#0369a1' : '#7e22ce'
                          }}>
                            {rec.accessCategory}
                          </span>
                        </td>
                        <td>{rec.monthLabel}</td>
                        <td>{rec.room || '-'}</td>
                        <td>{rec.shift || '-'}</td>
                        <td>{formatBrDate(rec.implantDate)}</td>
                        <td style={styles.wrapCol}>{rec.reason || '-'}</td>
                        <td style={styles.wrapCol}>{rec.history || '-'}</td>
                        <td style={styles.wrapCol}>{rec.status || '-'}</td>
                        <td>{renderActionsCell(rec)}</td>
                      </tr>
                    );
                  }
                  if (activeTab === 'infeccao') {
                    return (
                      <tr key={rec.id}>
                        <td>{renderPatientCell(rec)}</td>
                        <td>{rec.monthLabel}</td>
                        <td>{formatBrDate(rec.eventDate)}</td>
                        <td>{rec.accessType || '-'}</td>
                        <td style={styles.wrapCol}>{rec.reason || '-'}</td>
                        <td>{rec.doctor || '-'}</td>
                        <td style={styles.wrapCol}>{rec.antibiotic || '-'}</td>
                        <td>
                          <span style={{
                            padding: '0.12rem 0.45rem',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            backgroundColor: String(rec.vancomycin).toUpperCase() === 'SIM' ? '#fee2e2' : '#f1f5f9',
                            color: String(rec.vancomycin).toUpperCase() === 'SIM' ? '#b91c1c' : '#475569'
                          }}>
                            {rec.vancomycin || '-'}
                          </span>
                        </td>
                        <td style={styles.wrapCol}>{rec.cultureResult || rec.bloodCultureCollected || '-'}</td>
                        <td style={styles.wrapCol}>{rec.observations || '-'}</td>
                        <td>{renderActionsCell(rec)}</td>
                      </tr>
                    );
                  }
                  if (activeTab === 'precaucao') {
                    return (
                      <tr key={rec.id}>
                        <td>{renderPatientCell(rec)}</td>
                        <td>{rec.monthLabel}</td>
                        <td>{rec.room || '-'}</td>
                        <td>{rec.shift || '-'}</td>
                        <td>
                          <span style={{
                            padding: '0.12rem 0.45rem',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            backgroundColor: String(rec.isolation).toUpperCase() === 'SIM' ? '#fef3c7' : '#dcfce7',
                            color: String(rec.isolation).toUpperCase() === 'SIM' ? '#b45309' : '#166534'
                          }}>
                            {rec.isolation || '-'}
                          </span>
                        </td>
                        <td>{formatBrDate(rec.collectionDate)}</td>
                        <td style={styles.wrapCol}>{rec.cultureOrReason || '-'}</td>
                        <td style={{ textAlign: 'center' }}>{rec.nasalSwab || '-'}</td>
                        <td style={{ textAlign: 'center' }}>{rec.perianalSwab || '-'}</td>
                        <td style={styles.wrapCol}>{rec.status || '-'}</td>
                        <td style={styles.wrapCol}>{rec.latestConduct || rec.latestResult || '-'}</td>
                        <td>{renderActionsCell(rec)}</td>
                      </tr>
                    );
                  }
                  if (activeTab === 'hospitalizacao') {
                    return (
                      <tr key={rec.id}>
                        <td>{renderPatientCell(rec)}</td>
                        <td>{rec.monthLabel}</td>
                        <td>{rec.room || '-'}</td>
                        <td>{rec.shift || '-'}</td>
                        <td>{formatBrDate(rec.admissionDate)}</td>
                        <td>{formatBrDate(rec.dischargeDate)}</td>
                        <td style={{ fontWeight: '700' }}>{rec.daysCount ?? '-'}</td>
                        <td style={styles.wrapCol}>{rec.reason || '-'}</td>
                        <td>{rec.hospital || '-'}</td>
                        <td>{rec.transport || '-'}</td>
                        <td>{rec.dialysisRelated || '-'}</td>
                        <td>
                          <span style={{
                            padding: '0.12rem 0.45rem',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            backgroundColor: String(rec.outcome).includes('ÓBITO') ? '#e2e8f0' : (rec.outcome === 'INTERNADO' ? '#fef3c7' : '#dcfce7'),
                            color: String(rec.outcome).includes('ÓBITO') ? '#334155' : (rec.outcome === 'INTERNADO' ? '#b45309' : '#166534')
                          }}>
                            {rec.outcome || '-'}
                          </span>
                        </td>
                        <td>{renderActionsCell(rec)}</td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={rec.id}>
                      <td>{renderPatientCell(rec)}</td>
                      <td>{rec.monthLabel}</td>
                      <td>{rec.room || '-'}</td>
                      <td>{formatBrDate(rec.deathDate)}</td>
                      <td>{rec.prevalentOrIncident || '-'}</td>
                      <td>{rec.classification || '-'}</td>
                      <td>{rec.location || '-'}</td>
                      <td style={styles.wrapCol}>{rec.cause || '-'}</td>
                      <td>{rec.dialysisRelated || '-'}</td>
                      <td style={styles.wrapCol}>{rec.doctorCrm || '-'}</td>
                      <td>{renderActionsCell(rec)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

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

      <CommissionReportsModal
        isOpen={Boolean(isReportsOpen)}
        onClose={() => setIsReportsOpen && setIsReportsOpen(false)}
        records={records}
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
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '0.9rem'
  },
  kpiCard: {
    backgroundColor: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '1rem 1.15rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    cursor: 'pointer'
  },
  kpiLabel: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--text-muted)',
    textTransform: 'uppercase'
  },
  kpiValue: {
    fontSize: '1.65rem',
    fontWeight: '800',
    lineHeight: 1.15
  },
  kpiSub: {
    fontSize: '0.74rem',
    color: 'var(--text-secondary)'
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
    gap: '1rem'
  },
  chartCard: {
    backgroundColor: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '1.1rem 1.25rem'
  },
  chartTitle: {
    margin: '0 0 0.85rem 0',
    fontSize: '0.95rem',
    color: 'var(--text-primary)'
  },
  linkMoreBtn: {
    background: 'none',
    border: 'none',
    color: '#e11d48',
    fontWeight: '700',
    fontSize: '0.8rem',
    cursor: 'pointer'
  },
  recurrentCard: {
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '0.65rem 0.85rem',
    backgroundColor: '#fafafa',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    cursor: 'pointer'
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
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.8rem'
  },
  wrapCol: {
    maxWidth: '240px',
    whiteSpace: 'pre-line',
    wordBreak: 'break-word'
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
    padding: '0.28rem',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    display: 'inline-flex',
    alignItems: 'center'
  },
  paginationBar: {
    padding: '0.8rem 1.1rem',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem'
  }
};

