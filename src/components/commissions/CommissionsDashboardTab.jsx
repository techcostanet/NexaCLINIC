import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Building2,
  Syringe,
  ShieldAlert,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  AreaChart,
  Area,
  Bar,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { normalizePatientKey, isActiveTreatmentPatient } from '../../services/firebase/commissionsService';
import { dbService } from '../../firebase';
import { COMMISSION_INDICATOR_IDS, COMMISSION_INDICATORS_DEFS } from '../../data/commissionIndicatorsSeed';
import { buildCommissionBiSummary } from '../../services/firebase/commissionIndicatorCalculator';

const CHART_MONTHS = [
  { competence: '2026-01', name: 'Jan', label: 'Janeiro' },
  { competence: '2026-02', name: 'Fev', label: 'Fevereiro' },
  { competence: '2026-03', name: 'Mar', label: 'Março' },
  { competence: '2026-04', name: 'Abr', label: 'Abril' },
  { competence: '2026-05', name: 'Mai', label: 'Maio' },
  { competence: '2026-06', name: 'Jun', label: 'Junho' },
  { competence: '2026-07', name: 'Jul', label: 'Julho' },
  { competence: '2026-08', name: 'Ago', label: 'Agosto' },
  { competence: '2026-09', name: 'Set', label: 'Setembro' },
  { competence: '2026-10', name: 'Out', label: 'Outubro' },
  { competence: '2026-11', name: 'Nov', label: 'Novembro' },
  { competence: '2026-12', name: 'Dez', label: 'Dezembro' }
];

const PIE_COLORS = ['#8b5cf6', '#0284c7', '#10b981', '#f59e0b', '#64748b'];

function formatBrDate(val) {
  if (!val) return '-';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  return s;
}

function normalizePathogenName(raw) {
  if (!raw) return '';
  const firstLine = String(raw).split(/\r?\n/)[0].trim();
  const norm = firstLine
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  if (
    !firstLine ||
    /NAO HOUVE|N\.H\.C|NAO REALIZ|SEM CRESC|EM ANDAMENTO|AGUA|HEMOCULTURA DO|CONFORME|NEGATIVE|NEGATIVO/.test(norm)
  ) {
    return '';
  }
  const clean = firstLine
    .replace(/\s+(SENS[IÍ]VEL|RESISTENTE|INTERMEDI[ÁA]RIO|I:|R:|S:).*/i, '')
    .replace(/\*.*$/, '')
    .trim();
  if (clean.length < 4 || clean.length > 48) return clean.slice(0, 42);
  // Title case elegante para unificar grafias (STAPHYLOCOCCUS -> Staphylococcus)
  const words = clean.toLowerCase().split(/\s+/);
  return words
    .map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ')
    .replace(/Syaphylococcus/i, 'Staphylococcus');
}

export default function CommissionsDashboardTab({
  records,
  patients,
  consolidatedAccessRows = [],
  onSelectTab,
  onInspectPatient
}) {
  const [selectedPeriod, setSelectedPeriod] = useState('all'); // 'all' ou '2026-12' ...
  const [biSummary, setBiSummary] = useState([]);
  const [biSyncing, setBiSyncing] = useState(false);
  const [biSyncMsg, setBiSyncMsg] = useState('');

  const loadBiSummary = useCallback(async () => {
    try {
      const [allInds, indData] = await Promise.all([
        dbService.getIndicators(),
        dbService.getIndicatorData(['commissions', 'enfermagem', 'medica', 'qualidade'], false)
      ]);
      const commInds = (allInds || []).filter(i => COMMISSION_INDICATOR_IDS.includes(i.id));
      const baseInds = commInds.length > 0 ? commInds : COMMISSION_INDICATORS_DEFS;
      setBiSummary(buildCommissionBiSummary(baseInds, indData || []));
    } catch (err) {
      console.warn('Falha ao carregar resumo BI das Comissões:', err);
    }
  }, []);

  useEffect(() => {
    loadBiSummary();
  }, [loadBiSummary, records?.length]);

  const handleSyncBi = async () => {
    setBiSyncing(true);
    setBiSyncMsg('');
    try {
      const res = await dbService.syncCommissionIndicatorsToBI('commissions-manual-sync');
      await loadBiSummary();
      setBiSyncMsg(`${res?.syncedCount || 0} competências sincronizadas`);
    } catch {
      setBiSyncMsg('Falha na sincronização');
    } finally {
      setBiSyncing(false);
    }
  };

  const activePatients = useMemo(
    () => (patients || []).filter(isActiveTreatmentPatient),
    [patients]
  );

  const activePatientLookup = useMemo(() => {
    const ids = new Set();
    const keys = new Set();
    for (const p of activePatients) {
      if (p.id) ids.add(p.id);
      const k = normalizePatientKey(p.name);
      if (k) keys.add(k);
    }
    return { ids, keys };
  }, [activePatients]);

  const activeRecords = useMemo(() => {
    if (activePatients.length === 0) return [];
    return (records || []).filter(r => {
      if (r.patientId && activePatientLookup.ids.has(r.patientId)) return true;
      const k = normalizePatientKey(r.patientName);
      return Boolean(k && activePatientLookup.keys.has(k));
    });
  }, [records, activePatients.length, activePatientLookup]);

  const scopedRecords = useMemo(() => {
    if (selectedPeriod === 'all') return activeRecords;
    return activeRecords.filter(r => r.competence === selectedPeriod);
  }, [activeRecords, selectedPeriod]);

  const scopedAllRecords = useMemo(() => {
    if (selectedPeriod === 'all') return records;
    return records.filter(r => r.competence === selectedPeriod);
  }, [records, selectedPeriod]);

  // Calcula competência de referência para comparação mês a mês
  const { currentComp, prevComp } = useMemo(() => {
    const cur = selectedPeriod !== 'all' ? selectedPeriod : '2026-12';
    const idx = CHART_MONTHS.findIndex(m => m.competence === cur);
    const prev = idx > 0 ? CHART_MONTHS[idx - 1].competence : null;
    return { currentComp: cur, prevComp: prev };
  }, [selectedPeriod]);

  const analytics = useMemo(() => {
    const acessoAll = activeRecords.filter(r => r.domain === 'acesso');
    const acessoCur = acessoAll.filter(r => r.competence === currentComp);
    const acessoPrev = prevComp ? acessoAll.filter(r => r.competence === prevComp) : [];

    const curCdl = acessoCur.filter(r => r.accessCategory === 'CDL').length;
    const curPerm = acessoCur.filter(r => r.accessCategory === 'PERMCATH').length;
    const curAcesso = curCdl + curPerm;
    const prevAcesso = acessoPrev.length;

    const infScope = scopedRecords.filter(r => r.domain === 'infeccao' && r.subType === 'mensal');
    const infCur = activeRecords.filter(r => r.domain === 'infeccao' && r.subType === 'mensal' && r.competence === currentComp).length;
    const infPrev = prevComp ? activeRecords.filter(r => r.domain === 'infeccao' && r.subType === 'mensal' && r.competence === prevComp).length : 0;
    const vancoCount = infScope.filter(r => String(r.vancomycin).toUpperCase() === 'SIM').length;
    const vancoPct = infScope.length > 0 ? Math.round((vancoCount / infScope.length) * 100) : 0;

    // Infecções por tipo de acesso e salão
    const infByAccessMap = {};
    const infByRoomMap = {};
    const pathogenCounts = {};
    infScope.forEach(x => {
      const a = String(x.accessType || 'Outro').toUpperCase();
      const key = a.includes('PERMCATH') ? 'Permcath' : a.includes('CDL') ? 'CDL' : a.includes('FAV') ? 'FAV' : a.includes('DP') || a.includes('TENCK') ? 'DP' : 'Outro';
      infByAccessMap[key] = (infByAccessMap[key] || 0) + 1;

      if (x.room) infByRoomMap[x.room] = (infByRoomMap[x.room] || 0) + 1;

      const bug = normalizePathogenName(x.cultureResult);
      if (bug) pathogenCounts[bug] = (pathogenCounts[bug] || 0) + 1;
    });

    const infByAccessData = Object.entries(infByAccessMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const infByRoomData = Object.entries(infByRoomMap)
      .filter(([name]) => /Salão/i.test(name))
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const topPathogens = Object.entries(pathogenCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);

    // Precauções (somente pacientes ativos)
    const precScope = scopedRecords.filter(r => r.domain === 'precaucao');
    const precCurActive = activeRecords.filter(r => r.domain === 'precaucao' && r.competence === currentComp && String(r.isolation).toUpperCase() === 'SIM').length;
    const precPrevActive = prevComp ? activeRecords.filter(r => r.domain === 'precaucao' && r.competence === prevComp && String(r.isolation).toUpperCase() === 'SIM').length : 0;
    const postHospPrec = precScope.filter(r => String(r.cultureOrReason || '').toUpperCase().includes('INTERNA')).length;
    const postHospPct = precScope.length > 0 ? Math.round((postHospPrec / precScope.length) * 100) : 0;

    // Funil FAV (Acesso do mês atual)
    const favStatusCounts = {
      'Maturação FAV': 0,
      'Risco Cirúrgico': 0,
      'AngioTC / Angioplastia': 0,
      'Duplex / Doppler': 0,
      'Acesso Definitivo': 0,
      'Outros / Em avaliação': 0
    };
    acessoCur.forEach(x => {
      const s = String(x.status || x.history || '').toUpperCase();
      if (s.includes('MATURA')) favStatusCounts['Maturação FAV']++;
      else if (s.includes('RISCO')) favStatusCounts['Risco Cirúrgico']++;
      else if (s.includes('ANGIO')) favStatusCounts['AngioTC / Angioplastia']++;
      else if (s.includes('DOPPLER') || s.includes('DUPLEX')) favStatusCounts['Duplex / Doppler']++;
      else if (s.includes('DEFINITIVO') || s.includes('FALENCIA TOTAL')) favStatusCounts['Acesso Definitivo']++;
      else favStatusCounts['Outros / Em avaliação']++;
    });

    // Hospitalizações
    const hospScope = scopedRecords.filter(r => r.domain === 'hospitalizacao');
    const hospDays = hospScope.map(r => r.daysCount).filter(n => typeof n === 'number' && n >= 0);
    const avgStayDays = hospDays.length > 0 ? (hospDays.reduce((a, b) => a + b, 0) / hospDays.length).toFixed(1) : '0.0';
    const hospDialysisCount = hospScope.filter(r => String(r.dialysisRelated).toUpperCase().includes('SIM')).length;
    const hospDialysisPct = hospScope.length > 0 ? Math.round((hospDialysisCount / hospScope.length) * 100) : 0;
    const hprbCount = hospScope.filter(r => String(r.hospital || '').toUpperCase().includes('HPRB')).length;
    const hprbPct = hospScope.length > 0 ? Math.round((hprbCount / hospScope.length) * 100) : 0;

    const hospOutcomes = {};
    const activeHospitalized = [];
    hospScope.forEach(x => {
      const o = String(x.outcome || 'OUTRO').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const key = o.includes('OBITO') ? 'Óbito' : o.includes('EVAS') || o.includes('EVAZ') ? 'Evasão' : o.includes('INTERN') ? 'Internado' : 'Alta';
      hospOutcomes[key] = (hospOutcomes[key] || 0) + 1;
      if (key === 'Internado') activeHospitalized.push(x);
    });

    // Óbitos (histórico do período)
    const obitoScope = scopedAllRecords.filter(r => r.domain === 'obito');
    const obitoDialysisCount = obitoScope.filter(r => String(r.dialysisRelated).toUpperCase().includes('SIM')).length;
    const obitoDialysisPct = obitoScope.length > 0 ? Math.round((obitoDialysisCount / obitoScope.length) * 100) : 0;
    const obitoPrevalenteCount = obitoScope.filter(r => String(r.prevalentOrIncident).toUpperCase().includes('PREVAL')).length;

    const uniquePatients = new Set(scopedRecords.map(r => normalizePatientKey(r.patientName)).filter(Boolean)).size;

    // Distribuição completa de Acessos Vasculares (Pacientes únicos de .ASSIST + .COMMISSIONS)
    const favPatients = consolidatedAccessRows.filter(r => r.accessCategory === 'FAV');
    const cdlPatients = consolidatedAccessRows.filter(r => r.accessCategory === 'CDL');
    const permPatients = consolidatedAccessRows.filter(r => r.accessCategory === 'PERMCATH');
    const protPatients = consolidatedAccessRows.filter(r => r.accessCategory === 'PRÓTESE' || r.accessCategory === 'PROTESE');
    const totalAccessPatients = consolidatedAccessRows.length;
    const definitiveCount = favPatients.length + protPatients.length;
    const definitivePct = totalAccessPatients > 0 ? Math.round((definitiveCount / totalAccessPatients) * 100) : 0;

    const accessPieData = [
      { name: 'Fístula (FAV)', value: favPatients.length, color: '#10b981' },
      { name: 'Cateter (CDL)', value: cdlPatients.length, color: '#0284c7' },
      { name: 'Permcath', value: permPatients.length, color: '#8b5cf6' },
      { name: 'Prótese', value: protPatients.length, color: '#14b8a6' }
    ].filter(x => x.value > 0);

    const needleCounts = { '15': 0, '16': 0, '17': 0 };
    favPatients.forEach(p => {
      const sz = String(p.needleSize || '16').trim();
      if (needleCounts[sz] !== undefined) needleCounts[sz]++;
    });

    const accessRoomMap = {};
    consolidatedAccessRows.forEach(r => {
      const rawRoom = String(r.room || '').trim();
      const roomKey = /Sal[ãa]o\s*0?1/i.test(rawRoom)
        ? 'Salão 01'
        : /Sal[ãa]o\s*0?2/i.test(rawRoom)
          ? 'Salão 02'
          : /Sal[ãa]o\s*0?3/i.test(rawRoom)
            ? 'Salão 03'
            : 'Outros';
      if (!accessRoomMap[roomKey]) {
        accessRoomMap[roomKey] = { name: roomKey, FAV: 0, CDL: 0, Permcath: 0, 'Prótese': 0 };
      }
      if (r.accessCategory === 'FAV') accessRoomMap[roomKey].FAV++;
      else if (r.accessCategory === 'CDL') accessRoomMap[roomKey].CDL++;
      else if (r.accessCategory === 'PERMCATH') accessRoomMap[roomKey].Permcath++;
      else if (r.accessCategory === 'PRÓTESE' || r.accessCategory === 'PROTESE') accessRoomMap[roomKey]['Prótese']++;
    });
    const accessByRoomData = ['Salão 01', 'Salão 02', 'Salão 03', 'Outros']
      .map(k => accessRoomMap[k])
      .filter(Boolean);

    const pctDelta = (cur, prev) => {
      if (!prev || prev <= 0) return null;
      return Math.round(((cur - prev) / prev) * 100);
    };

    return {
      curCdl,
      curPerm,
      curAcesso,
      acessoDelta: pctDelta(curAcesso, prevAcesso),
      totalAccessPatients,
      favCount: favPatients.length,
      cdlCount: cdlPatients.length,
      permCount: permPatients.length,
      protCount: protPatients.length,
      definitivePct,
      needleCounts,
      accessPieData,
      accessByRoomData,
      infCount: infScope.length,
      infDelta: pctDelta(infCur, infPrev),
      vancoCount,
      vancoPct,
      infByAccessData,
      infByRoomData,
      topPathogens,
      precTotal: precScope.length,
      precCurActive,
      precDelta: pctDelta(precCurActive, precPrevActive),
      postHospPct,
      favStatusList: Object.entries(favStatusCounts).map(([label, count]) => ({ label, count })),
      hospTotal: hospScope.length,
      avgStayDays,
      hospDialysisPct,
      hprbPct,
      hospOutcomesData: Object.entries(hospOutcomes).map(([name, value]) => ({ name, value })),
      activeHospitalized: activeHospitalized.sort((a, b) => String(b.admissionDate || '').localeCompare(String(a.admissionDate || ''))).slice(0, 8),
      obitoTotal: obitoScope.length,
      obitoDialysisPct,
      obitoPrevalenteCount,
      uniquePatients
    };
  }, [activeRecords, scopedRecords, scopedAllRecords, consolidatedAccessRows, currentComp, prevComp]);

  const monthlyTimelineData = useMemo(() => {
    return CHART_MONTHS.map(m => {
      const mActiveRecs = activeRecords.filter(r => r.competence === m.competence);
      const mAllRecs = records.filter(r => r.competence === m.competence);
      return {
        name: m.name,
        Infecções: mActiveRecs.filter(r => r.domain === 'infeccao' && r.subType === 'mensal').length,
        Precauções: mActiveRecs.filter(r => r.domain === 'precaucao').length,
        Internações: mActiveRecs.filter(r => r.domain === 'hospitalizacao').length,
        Óbitos: mAllRecs.filter(r => r.domain === 'obito').length
      };
    });
  }, [activeRecords, records]);

  const accessTimelineData = useMemo(() => {
    return CHART_MONTHS.map(m => {
      const mAcc = activeRecords.filter(r => r.domain === 'acesso' && r.competence === m.competence);
      return {
        name: m.name,
        CDL: mAcc.filter(r => r.accessCategory === 'CDL').length,
        Permcath: mAcc.filter(r => r.accessCategory === 'PERMCATH').length,
        FAV: mAcc.filter(r => r.accessCategory === 'FAV').length,
        'Prótese': mAcc.filter(r => r.accessCategory === 'PRÓTESE' || r.accessCategory === 'PROTESE').length
      };
    });
  }, [activeRecords]);

  const recurrentInfectionPatients = useMemo(() => {
    const counts = new Map();
    for (const r of scopedRecords) {
      if (r.domain !== 'infeccao' || r.subType !== 'mensal') continue;
      const key = normalizePatientKey(r.patientName);
      if (!key) continue;
      const cur = counts.get(key) || { patientName: r.patientName, patientId: r.patientId, count: 0, lastDate: '', accessType: r.accessType };
      cur.count += 1;
      if (r.eventDate && r.eventDate > cur.lastDate) cur.lastDate = r.eventDate;
      counts.set(key, cur);
    }
    return [...counts.values()].filter(x => x.count >= 2).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [scopedRecords]);

  const renderDeltaBadge = (delta, invertGood = true) => {
    if (delta === null || delta === undefined) return null;
    const isUp = delta > 0;
    const isZero = delta === 0;
    const good = isZero ? true : (invertGood ? !isUp : isUp);
    const color = isZero ? '#64748b' : (good ? '#15803d' : '#b91c1c');
    const bg = isZero ? '#f1f5f9' : (good ? '#dcfce7' : '#fee2e2');
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '0.68rem', fontWeight: '800', padding: '0.1rem 0.38rem', borderRadius: '999px', backgroundColor: bg, color }}>
        {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
        {delta > 0 ? `+${delta}%` : `${delta}%`}
      </span>
    );
  };

  const pendingFavWaitingCount = analytics.favStatusList
    .filter(x => !x.label.includes('Definitivo') && !x.label.includes('Outros'))
    .reduce((acc, x) => acc + x.count, 0);

  const topAccessInfection = analytics.infByAccessData[0];
  const topBug = analytics.topPathogens[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Seletor de Período no Painel */}
      <div style={styles.periodStrip}>
        <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Competência:</span>
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedPeriod('all')}
            style={{
              ...styles.periodBtn,
              ...(selectedPeriod === 'all' ? styles.periodBtnActive : {})
            }}
          >
            Anual (2026)
          </button>
          {CHART_MONTHS.slice().reverse().map(m => (
            <button
              key={m.competence}
              type="button"
              onClick={() => setSelectedPeriod(m.competence)}
              style={{
                ...styles.periodBtn,
                ...(selectedPeriod === m.competence ? styles.periodBtnActive : {})
              }}
            >
              {m.name}
            </button>
          ))}
        </div>
        <span style={{ ...styles.pillSuccess, marginLeft: 'auto' }}>
          Ativos: {activePatients.length}
        </span>
      </div>

      {/* KPIs Executivos com Tendência */}
      <div style={styles.kpiGrid}>
        <div style={styles.kpiCard} onClick={() => onSelectTab('acesso')}>
          <div style={styles.kpiTop}>
            <span style={styles.kpiLabel}>Acessos (Pacientes)</span>
            <span style={styles.pillSuccess}>{analytics.definitivePct}% FAV/Prót.</span>
          </div>
          <strong style={{ ...styles.kpiValue, color: '#0284c7' }}>{analytics.totalAccessPatients}</strong>
          <span style={styles.kpiSub}>
            FAV: {analytics.favCount} • CDL: {analytics.cdlCount} • Perm: {analytics.permCount} • Prót: {analytics.protCount}
          </span>
        </div>

        <div style={styles.kpiCard} onClick={() => onSelectTab('infeccao')}>
          <div style={styles.kpiTop}>
            <span style={styles.kpiLabel}>Infecções</span>
            {renderDeltaBadge(analytics.infDelta, true)}
          </div>
          <strong style={{ ...styles.kpiValue, color: '#dc2626' }}>{analytics.infCount}</strong>
          <span style={styles.kpiSub}>Vancomicina em {analytics.vancoPct}% ({analytics.vancoCount} eps.)</span>
        </div>

        <div style={styles.kpiCard} onClick={() => onSelectTab('precaucao')}>
          <div style={styles.kpiTop}>
            <span style={styles.kpiLabel}>Precauções</span>
            {renderDeltaBadge(analytics.precDelta, true)}
          </div>
          <strong style={{ ...styles.kpiValue, color: '#d97706' }}>{analytics.precCurActive}</strong>
          <span style={styles.kpiSub}>Ativos ({CHART_MONTHS.find(m => m.competence === currentComp)?.name}) • {analytics.postHospPct}% pós-internação</span>
        </div>

        <div style={styles.kpiCard} onClick={() => onSelectTab('hospitalizacao')}>
          <div style={styles.kpiTop}>
            <span style={styles.kpiLabel}>Internações</span>
            <span style={styles.pillInfo}>{analytics.avgStayDays}d média</span>
          </div>
          <strong style={{ ...styles.kpiValue, color: '#7c3aed' }}>{analytics.hospTotal}</strong>
          <span style={styles.kpiSub}>{analytics.hospDialysisPct}% relac. diálise • HPRB {analytics.hprbPct}%</span>
        </div>

        <div style={styles.kpiCard} onClick={() => onSelectTab('obito')}>
          <div style={styles.kpiTop}>
            <span style={styles.kpiLabel}>Óbitos</span>
            <span style={styles.pillMuted}>{analytics.obitoDialysisPct}% diálise</span>
          </div>
          <strong style={{ ...styles.kpiValue, color: '#334155' }}>{analytics.obitoTotal}</strong>
          <span style={styles.kpiSub}>Prevalentes: {analytics.obitoPrevalenteCount} de {analytics.obitoTotal}</span>
        </div>

        <div style={styles.kpiCard}>
          <div style={styles.kpiTop}>
            <span style={styles.kpiLabel}>Pacientes</span>
            <span style={styles.pillSuccess}>Ativos</span>
          </div>
          <strong style={{ ...styles.kpiValue, color: '#059669' }}>{analytics.uniquePatients}</strong>
          <span style={styles.kpiSub}>Em acompanhamento de {activePatients.length}</span>
        </div>
      </div>

      {/* Nova Visão Consolidada: Todos os Acessos Vasculares do Sistema (.ASSIST + .COMMISSIONS) */}
      <div style={styles.accessCardsGrid}>
        {[
          {
            label: 'Fístula (FAV)',
            count: analytics.favCount,
            color: '#15803d',
            bg: '#f0fdf4',
            border: '#bbf7d0',
            sub: `Ag.15: ${analytics.needleCounts['15']} • Ag.16: ${analytics.needleCounts['16']} • Ag.17: ${analytics.needleCounts['17']}`
          },
          {
            label: 'Cateter (CDL)',
            count: analytics.cdlCount,
            color: '#0369a1',
            bg: '#f0f9ff',
            border: '#bae6fd',
            sub: 'Acesso temporário em acompanhamento'
          },
          {
            label: 'Permcath',
            count: analytics.permCount,
            color: '#7e22ce',
            bg: '#faf5ff',
            border: '#e9d5ff',
            sub: 'Cateter de longa permanência'
          },
          {
            label: 'Prótese',
            count: analytics.protCount,
            color: '#0f766e',
            bg: '#f0fdfa',
            border: '#99f6e4',
            sub: 'Prótese vascular definitiva'
          }
        ].map(card => {
          const pct = analytics.totalAccessPatients > 0
            ? Math.round((card.count / analytics.totalAccessPatients) * 100)
            : 0;
          return (
            <div
              key={card.label}
              onClick={() => onSelectTab('acesso')}
              style={{ ...styles.accessTypeCard, backgroundColor: card.bg, borderColor: card.border }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '800', color: card.color }}>{card.label}</span>
                <span style={{ fontSize: '0.7rem', fontWeight: '800', color: card.color, backgroundColor: '#fff', padding: '0.08rem 0.4rem', borderRadius: '999px', border: `1px solid ${card.border}` }}>
                  {pct}%
                </span>
              </div>
              <strong style={{ fontSize: '1.45rem', fontWeight: '800', color: card.color, lineHeight: 1.1 }}>{card.count}</strong>
              <span style={{ fontSize: '0.7rem', color: '#475569' }}>{card.sub}</span>
            </div>
          );
        })}
      </div>

      {/* Diagnósticos e Insights Automáticos */}
      <div style={styles.insightsGrid}>
        <div style={{ ...styles.insightCard, borderLeft: '4px solid #0284c7' }}>
          <div style={styles.insightTitleRow}>
            <Syringe size={16} color="#0284c7" />
            <span>Pendências de FAV</span>
          </div>
          <p style={styles.insightText}>
            <strong>{pendingFavWaitingCount} pacientes</strong> em cateter aguardam etapa de FAV ({analytics.favStatusList[0]?.count || 0} em maturação, {analytics.favStatusList[1]?.count || 0} em risco cirúrgico e {(analytics.favStatusList[2]?.count || 0) + (analytics.favStatusList[3]?.count || 0)} exames/angio).
          </p>
          <button type="button" onClick={() => onSelectTab('acesso')} style={styles.insightAction}>
            Abrir Acesso <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ ...styles.insightCard, borderLeft: '4px solid #dc2626' }}>
          <div style={styles.insightTitleRow}>
            <Activity size={16} color="#dc2626" />
            <span>Foco Infeccioso</span>
          </div>
          <p style={styles.insightText}>
            {topAccessInfection ? (
              <>
                <strong>{topAccessInfection.name}</strong> lidera com <strong>{Math.round((topAccessInfection.value / Math.max(1, analytics.infCount)) * 100)}%</strong> das infecções{topBug ? `; agente mais isolado: ${topBug.name} (${topBug.count}x)` : ''}.
              </>
            ) : 'Sem infecções registradas no período selecionado.'}
          </p>
          <button type="button" onClick={() => onSelectTab('infeccao')} style={styles.insightAction}>
            Abrir Infecções <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ ...styles.insightCard, borderLeft: '4px solid #d97706' }}>
          <div style={styles.insightTitleRow}>
            <ShieldAlert size={16} color="#d97706" />
            <span>Pressão Hospitalar</span>
          </div>
          <p style={styles.insightText}>
            <strong>{analytics.postHospPct}%</strong> das precauções de contato decorrem de internação &gt; 7 dias; o <strong>HPRB</strong> concentra <strong>{analytics.hprbPct}%</strong> das internações (média de <strong>{analytics.avgStayDays} dias</strong>).
          </p>
          <button type="button" onClick={() => onSelectTab('precaucao')} style={styles.insightAction}>
            Abrir Precauções <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ ...styles.insightCard, borderLeft: '4px solid #7c3aed' }}>
          <div style={styles.insightTitleRow}>
            <Building2 size={16} color="#7c3aed" />
            <span>Internados Ativos</span>
          </div>
          <p style={styles.insightText}>
            <strong>{analytics.activeHospitalized.length}</strong> internações registradas ainda sem data de alta no período selecionado, exigindo acompanhamento de retorno e swab.
          </p>
          <button type="button" onClick={() => onSelectTab('hospitalizacao')} style={styles.insightAction}>
            Abrir Internações <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Gráficos de Evolução e Tendências */}
      <div style={styles.chartsGrid}>
        <div style={styles.chartCard}>
          <h4 style={styles.chartTitle}>Vigilância Mensal (2026)</h4>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <ComposedChart data={monthlyTimelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Infecções" fill="#dc2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Precauções" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Internações" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="Óbitos" stroke="#0f172a" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={styles.chartCard}>
          <h4 style={styles.chartTitle}>Acessos por Tipo & Salão (Pacientes)</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ width: '100%', height: 245 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={analytics.accessPieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {analytics.accessPieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ width: '100%', height: 245 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.accessByRoomData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="FAV" stackId="a" fill="#10b981" />
                  <Bar dataKey="CDL" stackId="a" fill="#0284c7" />
                  <Bar dataKey="Permcath" stackId="a" fill="#8b5cf6" />
                  <Bar dataKey="Prótese" stackId="a" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div style={styles.chartCard}>
          <h4 style={styles.chartTitle}>Evolução de Acessos (FAV, Prótese, CDL & Permcath)</h4>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <AreaChart data={accessTimelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="Permcath" stackId="1" stroke="#8b5cf6" fill="#ddd6fe" />
                <Area type="monotone" dataKey="CDL" stackId="1" stroke="#0284c7" fill="#bae6fd" />
                <Area type="monotone" dataKey="FAV" stackId="1" stroke="#10b981" fill="#bbf7d0" />
                <Area type="monotone" dataKey="Prótese" stackId="1" stroke="#14b8a6" fill="#99f6e4" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={styles.chartCard}>
          <h4 style={styles.chartTitle}>Infecções por Acesso & Salão</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={analytics.infByAccessData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {analytics.infByAccessData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.infByRoomData} layout="vertical" margin={{ left: 10, right: 15 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" fontSize={11} />
                  <YAxis type="category" dataKey="name" fontSize={11} width={65} />
                  <Tooltip />
                  <Bar dataKey="value" name="Episódios" fill="#e11d48" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div style={styles.chartCard}>
          <h4 style={styles.chartTitle}>Principais Microrganismos & Funil FAV</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                MICRORGANISMOS MAIS ISOLADOS
              </div>
              {analytics.topPathogens.length === 0 ? (
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Sem isolamentos no período.</span>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {analytics.topPathogens.map(bug => {
                    const max = analytics.topPathogens[0]?.count || 1;
                    return (
                      <div key={bug.name} style={{ fontSize: '0.76rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                          <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{bug.name}</span>
                          <strong>{bug.count}</strong>
                        </div>
                        <div style={{ height: '6px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.round((bug.count / max) * 100)}%`, height: '100%', backgroundColor: '#dc2626', borderRadius: '999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                STATUS DE ACESSO ({CHART_MONTHS.find(m => m.competence === currentComp)?.name.toUpperCase()})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {analytics.favStatusList.map(st => {
                  const total = Math.max(1, analytics.curAcesso);
                  return (
                    <div key={st.label} style={{ fontSize: '0.76rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{st.label}</span>
                        <strong>{st.count}</strong>
                      </div>
                      <div style={{ height: '6px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.round((st.count / total) * 100)}%`, height: '100%', backgroundColor: '#0284c7', borderRadius: '999px' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Listas de Ação Rápida */}
      <div style={styles.chartsGrid}>
        <div style={styles.chartCard}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h4 style={{ ...styles.chartTitle, margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <AlertTriangle size={16} color="#dc2626" /> Recorrência (Infecções)
            </h4>
            <button type="button" onClick={() => onSelectTab('infeccao')} style={styles.linkMoreBtn}>Ver todos</button>
          </div>
          {recurrentInfectionPatients.length === 0 ? (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Nenhuma recorrência múltipla neste recorte.</span>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '0.55rem' }}>
              {recurrentInfectionPatients.map(item => (
                <button
                  key={item.patientName}
                  type="button"
                  onClick={() => onInspectPatient(item)}
                  style={styles.recurrentCard}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: '700', fontSize: '0.8rem', color: 'var(--text-primary)' }}>{item.patientName}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {item.accessType || 'Acesso N/I'} • {formatBrDate(item.lastDate)}
                    </div>
                  </div>
                  <span style={{ backgroundColor: '#fee2e2', color: '#b91c1c', fontWeight: '800', fontSize: '0.76rem', padding: '0.18rem 0.5rem', borderRadius: '999px' }}>
                    {item.count}x
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={styles.chartCard}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h4 style={{ ...styles.chartTitle, margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Building2 size={16} color="#7c3aed" /> Internados (Sem Alta)
            </h4>
            <button type="button" onClick={() => onSelectTab('hospitalizacao')} style={styles.linkMoreBtn}>Ver todos</button>
          </div>
          {analytics.activeHospitalized.length === 0 ? (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Nenhum paciente sem alta registrada neste recorte.</span>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '0.55rem' }}>
              {analytics.activeHospitalized.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onInspectPatient(item)}
                  style={styles.recurrentCard}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: '700', fontSize: '0.8rem', color: 'var(--text-primary)' }}>{item.patientName}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {item.hospital || 'Hospital'} • {formatBrDate(item.admissionDate)}
                    </div>
                  </div>
                  <span style={{ backgroundColor: '#fef3c7', color: '#b45309', fontWeight: '800', fontSize: '0.7rem', padding: '0.18rem 0.45rem', borderRadius: '999px' }}>
                    Internado
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Indicadores Oficiais Integrados ao BI (.INDEX) */}
      <div style={styles.chartCard}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
          <div>
            <h4 style={{ ...styles.chartTitle, margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <BarChart3 size={16} color="#0284c7" /> Indicadores BI (.INDEX)
            </h4>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Série histórica 2026 e geração automática das competências em aberto a partir dos registros ativos
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {biSyncMsg && (
              <span style={{ ...styles.pillSuccess, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={12} /> {biSyncMsg}
              </span>
            )}
            <button
              type="button"
              onClick={handleSyncBi}
              disabled={biSyncing}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.38rem 0.78rem',
                borderRadius: '8px',
                border: '1px solid #bae6fd',
                backgroundColor: '#f0f9ff',
                color: '#0284c7',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: biSyncing ? 'wait' : 'pointer'
              }}
              title="Recalcular e sincronizar indicadores automáticos com o módulo .INDEX"
            >
              <RefreshCw size={13} />
              <span>{biSyncing ? 'Sincronizando' : 'Sincronizar'}</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          {biSummary.map(ind => {
            const pt =
              selectedPeriod !== 'all'
                ? ind.history?.find(h => h.period === selectedPeriod) || ind.latest
                : ind.latest;
            const ok =
              pt && ind.target !== null && ind.target !== undefined
                ? ind.lowerIsBetter
                  ? pt.value <= ind.target
                  : pt.value >= ind.target
                : null;
            return (
              <div
                key={ind.id}
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '0.8rem 0.9rem',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <span style={ind.autoFromCommissions ? styles.pillPurple : styles.pillMuted}>
                    {ind.autoFromCommissions ? 'Automático' : 'Importado'}
                  </span>
                  {ok !== null && (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: '700',
                        padding: '0.1rem 0.42rem',
                        borderRadius: '999px',
                        backgroundColor: ok ? '#dcfce7' : '#fee2e2',
                        color: ok ? '#15803d' : '#b91c1c'
                      }}
                    >
                      {ok ? 'Conforme' : 'Desvio'}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)', lineHeight: 1.3 }}>
                  {ind.name}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.2rem' }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: '800', color: ok === false ? '#b91c1c' : '#0f172a' }}>
                    {pt ? `${pt.value}%` : '-'}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                    Meta {ind.targetOperator || (ind.lowerIsBetter ? '≤' : '≥')} {ind.target}%
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  <span>{pt ? `Ref: ${pt.period}` : 'Sem dados'}</span>
                  <span>
                    {pt?.numerator !== undefined && pt?.denominator > 0 ? `Base: ${pt.numerator}/${pt.denominator}` : `${ind.historyCount || 0} meses`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const styles = {
  periodStrip: {
    backgroundColor: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '0.65rem 1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap'
  },
  periodBtn: {
    padding: '0.28rem 0.65rem',
    borderRadius: '7px',
    border: '1px solid var(--border-color)',
    backgroundColor: '#f8fafc',
    color: 'var(--text-secondary)',
    fontSize: '0.76rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  periodBtnActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
    color: '#fff'
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
    gap: '0.85rem'
  },
  kpiCard: {
    backgroundColor: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '0.95rem 1.1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    cursor: 'pointer'
  },
  accessCardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
    gap: '0.85rem'
  },
  accessTypeCard: {
    border: '1px solid',
    borderRadius: '12px',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    cursor: 'pointer'
  },
  kpiTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.35rem'
  },
  kpiLabel: {
    fontSize: '0.72rem',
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
    fontSize: '0.73rem',
    color: 'var(--text-secondary)'
  },
  pillInfo: {
    fontSize: '0.68rem',
    fontWeight: '700',
    padding: '0.1rem 0.42rem',
    borderRadius: '999px',
    backgroundColor: '#f3e8ff',
    color: '#7c3aed'
  },
  pillMuted: {
    fontSize: '0.68rem',
    fontWeight: '700',
    padding: '0.1rem 0.42rem',
    borderRadius: '999px',
    backgroundColor: '#f1f5f9',
    color: '#475569'
  },
  pillSuccess: {
    fontSize: '0.68rem',
    fontWeight: '700',
    padding: '0.1rem 0.42rem',
    borderRadius: '999px',
    backgroundColor: '#dcfce7',
    color: '#15803d'
  },
  insightsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))',
    gap: '0.85rem'
  },
  insightCard: {
    backgroundColor: 'var(--card-bg, #fff)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem'
  },
  insightTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.82rem',
    fontWeight: '800',
    color: 'var(--text-primary)'
  },
  insightText: {
    margin: 0,
    fontSize: '0.78rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.45,
    flex: 1
  },
  insightAction: {
    alignSelf: 'flex-start',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    background: 'none',
    border: 'none',
    padding: 0,
    fontSize: '0.76rem',
    fontWeight: '700',
    color: '#e11d48',
    cursor: 'pointer'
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
    fontSize: '0.93rem',
    fontWeight: '700',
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
    padding: '0.6rem 0.8rem',
    backgroundColor: '#fafafa',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer'
  }
};

