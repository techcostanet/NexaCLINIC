import React, { useState, useMemo } from 'react';
import { X, Save, UserPlus, CheckCircle2 } from 'lucide-react';
import {
  normalizePatientKey,
  normalizeAccessCategory,
  accessCategoryToFullType
} from '../../services/firebase/commissionsService';

const MONTHS = [
  { competence: '2026-01', label: 'Janeiro' },
  { competence: '2026-02', label: 'Fevereiro' },
  { competence: '2026-03', label: 'Março' },
  { competence: '2026-04', label: 'Abril' },
  { competence: '2026-05', label: 'Maio' },
  { competence: '2026-06', label: 'Junho' },
  { competence: '2026-07', label: 'Julho' },
  { competence: '2026-08', label: 'Agosto' },
  { competence: '2026-09', label: 'Setembro' },
  { competence: '2026-10', label: 'Outubro' },
  { competence: '2026-11', label: 'Novembro' },
  { competence: '2026-12', label: 'Dezembro' },
  { competence: '2026-00', label: 'Consolidado' }
];

/**
 * Formulário unificado de criação/edição de registro de comissão com vínculo ao cadastro de pacientes
 */
export default function CommissionRecordModal({
  domain,
  initialRecord,
  patients,
  activeUnitId,
  onSave,
  onClose
}) {
  const isEditing = Boolean(initialRecord?.id || initialRecord?.patientName);
  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const defaultMonth = MONTHS.find(m => m.competence === currentMonth) || MONTHS[11];

  const [selectedDomain, setSelectedDomain] = useState(initialRecord?.domain || (domain && domain !== 'painel' ? domain : 'acesso'));
  const [patientQuery, setPatientQuery] = useState(initialRecord?.patientName || '');
  const [selectedPatientId, setSelectedPatientId] = useState(initialRecord?.patientId || '');
  const [showDropdown, setShowDropdown] = useState(false);

  const [competence, setCompetence] = useState(initialRecord?.competence || defaultMonth.competence);
  const [room, setRoom] = useState(initialRecord?.room || '');
  const [shift, setShift] = useState(initialRecord?.shift || '');
  const [doctor, setDoctor] = useState(initialRecord?.doctor || initialRecord?.doctorCrm || '');

  // Campos de Acesso (FAV / CDL / Permcath / Prótese)
  const initialAccCat = normalizeAccessCategory(initialRecord?.accessCategory || initialRecord?.accessType) || 'FAV';
  const [accessCategory, setAccessCategory] = useState(initialAccCat);
  const [needleSize, setNeedleSize] = useState(initialRecord?.needleSize || '16');
  const [admissionDate, setAdmissionDate] = useState(initialRecord?.admissionDate || '');
  const [implantDate, setImplantDate] = useState(initialRecord?.implantDate || '');
  const [removalInfo, setRemovalInfo] = useState(initialRecord?.removalInfo || '');
  const [reason, setReason] = useState(initialRecord?.reason || initialRecord?.cause || initialRecord?.cultureOrReason || '');
  const [history, setHistory] = useState(initialRecord?.history || '');
  const [status, setStatus] = useState(initialRecord?.status || '');

  // Campos de Infecção
  const [infSubType, setInfSubType] = useState(initialRecord?.subType || 'mensal');
  const [eventDate, setEventDate] = useState(initialRecord?.eventDate || '');
  const [accessType, setAccessType] = useState(initialRecord?.accessType || 'PERMCATH');
  const [bloodCultureCollected, setBloodCultureCollected] = useState(initialRecord?.bloodCultureCollected || 'SIM');
  const [antibiotic, setAntibiotic] = useState(initialRecord?.antibiotic || '');
  const [vancomycin, setVancomycin] = useState(initialRecord?.vancomycin || 'NÃO');
  const [antibioticPeriod, setAntibioticPeriod] = useState(initialRecord?.antibioticPeriod || '');
  const [causeAnalysis, setCauseAnalysis] = useState(initialRecord?.causeAnalysis || '');
  const [cultureResult, setCultureResult] = useState(initialRecord?.cultureResult || initialRecord?.latestResult || '');
  const [observations, setObservations] = useState(initialRecord?.observations || initialRecord?.latestConduct || '');
  const [antibioticCompliance, setAntibioticCompliance] = useState(initialRecord?.antibioticCompliance || '');
  const [hospitalizationOrDeath, setHospitalizationOrDeath] = useState(initialRecord?.hospitalizationOrDeath || '');

  // Campos de Precaução
  const [isolation, setIsolation] = useState(initialRecord?.isolation || 'SIM');
  const [collectionDate, setCollectionDate] = useState(initialRecord?.collectionDate || '');
  const [collectedFlag, setCollectedFlag] = useState(initialRecord?.collectedFlag || '');
  const [nasalSwab, setNasalSwab] = useState(initialRecord?.nasalSwab || '');
  const [perianalSwab, setPerianalSwab] = useState(initialRecord?.perianalSwab || '');
  const [recollections, setRecollections] = useState(Array.isArray(initialRecord?.recollections) ? initialRecord.recollections : []);

  // Campos de Hospitalização
  const [dischargeDate, setDischargeDate] = useState(initialRecord?.dischargeDate || '');
  const [daysCount, setDaysCount] = useState(initialRecord?.daysCount ?? '');
  const [hospital, setHospital] = useState(initialRecord?.hospital || 'HPRB');
  const [transport, setTransport] = useState(initialRecord?.transport || 'MEIOS PROPRIOS');
  const [dialysisRelated, setDialysisRelated] = useState(initialRecord?.dialysisRelated || 'SIM');
  const [outcome, setOutcome] = useState(initialRecord?.outcome || 'INTERNADO');

  // Campos de Óbito
  const [birthDate, setBirthDate] = useState(initialRecord?.birthDate || '');
  const [treatmentStartDate, setTreatmentStartDate] = useState(initialRecord?.treatmentStartDate || '');
  const [deathDate, setDeathDate] = useState(initialRecord?.deathDate || '');
  const [prevalentOrIncident, setPrevalentOrIncident] = useState(initialRecord?.prevalentOrIncident || 'PREVALENTE');
  const [classification, setClassification] = useState(initialRecord?.classification || 'ESCLARECIDA');
  const [location, setLocation] = useState(initialRecord?.location || 'HPRB');
  const [deathCertificate, setDeathCertificate] = useState(initialRecord?.deathCertificate || 'SIM');

  const [saving, setSaving] = useState(false);

  const filteredPatients = useMemo(() => {
    const baseList = (patients || []).filter(p => {
      if (!p || !p.name) return false;
      // Nas abas operacionais (exceto Óbitos), oculta pacientes já falecidos da busca
      if (selectedDomain !== 'obito' && p.treatmentStatus === 'Óbito') return false;
      return true;
    });

    const ordered = selectedDomain === 'obito'
      ? [...baseList].sort((a, b) => (a.treatmentStatus === 'Óbito' ? 1 : 0) - (b.treatmentStatus === 'Óbito' ? 1 : 0))
      : baseList;

    const rawTrim = (patientQuery || '').trim();
    const normTerm = normalizePatientKey(rawTrim);
    const digitsOnly = rawTrim.replace(/\D/g, '');
    const lowerTerm = rawTrim.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    if (!normTerm && !digitsOnly && !lowerTerm) {
      return ordered.slice(0, 20);
    }

    return ordered
      .filter(p => {
        const pName = normalizePatientKey(p.name);
        const pSocial = normalizePatientKey(p.socialName || '');
        const pCpf = String(p.cpf || '').replace(/\D/g, '');
        const pCns = String(p.cns || '').replace(/\D/g, '');
        const pChart = String(p.chartNumber || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const pRoom = String(p.room || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        return (
          (normTerm && (pName.includes(normTerm) || pSocial.includes(normTerm))) ||
          (digitsOnly && (pCpf.includes(digitsOnly) || pCns.includes(digitsOnly))) ||
          (lowerTerm && (pChart.includes(lowerTerm) || pRoom.includes(lowerTerm)))
        );
      })
      .slice(0, 25);
  }, [patientQuery, patients, selectedDomain]);

  const matchedExactPatient = useMemo(() => {
    const norm = normalizePatientKey(patientQuery);
    if (!norm) return null;
    return (patients || []).find(p => p.id === selectedPatientId || normalizePatientKey(p.name) === norm) || null;
  }, [patientQuery, selectedPatientId, patients]);

  const handleSelectPatient = (pat) => {
    setSelectedPatientId(pat.id);
    setPatientQuery(pat.name);
    if (!room && pat.room) setRoom(pat.room);
    if (!shift && pat.shift) setShift(pat.shift);
    if (!birthDate && pat.birthDate) setBirthDate(pat.birthDate);
    if (!treatmentStartDate && pat.treatmentStartDate) setTreatmentStartDate(pat.treatmentStartDate);
    if (selectedDomain === 'acesso' && pat.accessType && !initialRecord?.id) {
      const cat = normalizeAccessCategory(pat.accessType);
      if (cat) setAccessCategory(cat);
      if (pat.needleSize) setNeedleSize(pat.needleSize);
    }
    setShowDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patientQuery.trim()) return;
    setSaving(true);
    try {
      const unitId = initialRecord?.unitId || (activeUnitId === 'all' ? 'betim' : activeUnitId);

      // Remove campos derivados de consolidação antes de persistir no Firestore
      const sanitizedInitial = { ...(initialRecord || {}) };
      delete sanitizedInitial.historyRecords;
      delete sanitizedInitial.historyCount;
      delete sanitizedInitial.hasCommissionHistory;
      delete sanitizedInitial.hasAssistSlot;
      delete sanitizedInitial.patientObj;
      delete sanitizedInitial.rowKey;

      // Ao trocar o tipo de acesso (ex: CDL -> FAV) em um registro já existente, cria novo item histórico preservando o anterior
      const prevCat = normalizeAccessCategory(initialRecord?.accessCategory || initialRecord?.accessType);
      const isAccessTypeSwitch =
        selectedDomain === 'acesso' &&
        Boolean(initialRecord?.id) &&
        Boolean(prevCat) &&
        prevCat !== accessCategory;

      const effectiveComp = isAccessTypeSwitch ? currentMonth : competence;
      const monthInfo = MONTHS.find(m => m.competence === effectiveComp) || { label: effectiveComp };

      const base = {
        ...sanitizedInitial,
        ...(isAccessTypeSwitch ? { id: '', createdAt: '' } : {}),
        domain: selectedDomain,
        unitId,
        unit: unitId === 'taguatinga' ? 'Taguatinga' : 'Betim',
        competence: effectiveComp,
        monthLabel: monthInfo.label,
        year: Number(String(effectiveComp).split('-')[0]) || 2026,
        patientId: matchedExactPatient?.id || selectedPatientId || '',
        patientName: matchedExactPatient?.name || patientQuery.trim().toUpperCase(),
        room,
        shift
      };

      if (selectedDomain === 'acesso') {
        const autoSwitchNote = isAccessTypeSwitch
          ? `Acesso alterado em .COMMISSIONS: ${prevCat} → ${accessCategory}${accessCategory === 'FAV' ? ` Ag.${needleSize || '16'}` : ''}`
          : '';
        Object.assign(base, {
          accessCategory,
          accessType: accessCategoryToFullType(accessCategory),
          needleSize: accessCategory === 'FAV' ? (needleSize || '16') : '',
          doctor,
          admissionDate,
          implantDate,
          removalInfo,
          reason,
          history: isAccessTypeSwitch ? (history ? `${autoSwitchNote} — ${history}` : autoSwitchNote) : history,
          status: status || (accessCategory === 'FAV' || accessCategory === 'PRÓTESE' ? 'ACESSO DEFINITIVO ATIVO' : 'EM ACOMPANHAMENTO'),
          sourceModule: 'COMMISSIONS'
        });
      } else if (selectedDomain === 'infeccao') {
        Object.assign(base, {
          subType: infSubType || 'mensal',
          eventDate,
          accessType,
          doctor,
          reason,
          bloodCultureCollected,
          antibiotic,
          vancomycin,
          antibioticPeriod,
          causeAnalysis,
          cultureResult,
          antibioticCompliance,
          hospitalizationOrDeath,
          observations
        });
      } else if (selectedDomain === 'precaucao') {
        Object.assign(base, {
          isolation,
          collectionDate,
          collectedFlag,
          cultureOrReason: reason,
          nasalSwab,
          perianalSwab,
          status,
          latestResult: cultureResult,
          latestConduct: observations,
          recollections: recollections.filter(rc => rc.label || rc.value)
        });
      } else if (selectedDomain === 'hospitalizacao') {
        let computedDays = daysCount !== '' && daysCount !== null ? Number(daysCount) : null;
        if ((computedDays === null || isNaN(computedDays)) && admissionDate && dischargeDate) {
          const diff = Math.round((new Date(dischargeDate) - new Date(admissionDate)) / 86400000);
          if (!isNaN(diff) && diff >= 0) computedDays = diff;
        }
        Object.assign(base, {
          admissionDate,
          dischargeDate,
          reason,
          hospital,
          transport,
          dialysisRelated,
          daysCount: computedDays,
          outcome
        });
      } else if (selectedDomain === 'obito') {
        Object.assign(base, {
          birthDate,
          treatmentStartDate,
          deathDate,
          prevalentOrIncident,
          classification,
          location,
          cause: reason,
          dialysisRelated,
          deathCertificate,
          doctorCrm: doctor
        });
      }

      await onSave(base, !matchedExactPatient);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{isEditing ? 'Editar' : 'Novo'}</h3>
          <button type="button" onClick={onClose} style={styles.closeBtn}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.grid}>
            {!isEditing && (
              <div style={styles.field}>
                <label style={styles.label}>Comissão</label>
                <select value={selectedDomain} onChange={e => setSelectedDomain(e.target.value)} style={styles.input}>
                  <option value="acesso">Acesso</option>
                  <option value="infeccao">Infecções</option>
                  <option value="precaucao">Precauções</option>
                  <option value="hospitalizacao">Internações</option>
                  <option value="obito">Óbitos</option>
                </select>
              </div>
            )}

            <div style={styles.field}>
              <label style={styles.label}>Mês</label>
              <select value={competence} onChange={e => setCompetence(e.target.value)} style={styles.input}>
                {MONTHS.map(m => <option key={m.competence} value={m.competence}>{m.label}</option>)}
              </select>
            </div>

            <div style={{ ...styles.field, gridColumn: '1 / -1', position: 'relative' }}>
              <label style={styles.label}>Paciente</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type="text"
                  required
                  value={patientQuery}
                  onFocus={() => setShowDropdown(true)}
                  onChange={e => {
                    setPatientQuery(e.target.value);
                    setSelectedPatientId('');
                    setShowDropdown(true);
                  }}
                  placeholder="Buscar por nome, CPF, prontuário ou salão na base central..."
                  style={{ ...styles.input, paddingRight: patientQuery ? '2rem' : '0.65rem' }}
                />
                {patientQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setPatientQuery('');
                      setSelectedPatientId('');
                      setShowDropdown(true);
                    }}
                    title="Limpar seleção"
                    style={{
                      position: 'absolute',
                      right: '8px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#94a3b8',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
              {patientQuery.trim() && (
                <div style={{ marginTop: '0.25rem', fontSize: '0.73rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: matchedExactPatient ? '#166534' : '#b45309' }}>
                  {matchedExactPatient ? (
                    <><CheckCircle2 size={13} /> Cadastro central: {matchedExactPatient.name}{matchedExactPatient.cpf ? ` (${matchedExactPatient.cpf})` : ''}</>
                  ) : (
                    <><UserPlus size={13} /> Novo paciente será incluído no cadastro central ao salvar</>
                  )}
                </div>
              )}

              {showDropdown && filteredPatients.length > 0 && (
                <div style={styles.dropdown}>
                  {filteredPatients.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPatient(p)}
                      style={styles.dropdownItem}
                    >
                      <span style={{ fontWeight: '600' }}>{p.name}</span>
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        {[
                          p.cpf ? `CPF ${p.cpf}` : null,
                          p.chartNumber ? `Pront. ${p.chartNumber}` : null,
                          p.room,
                          p.shift,
                          p.treatmentStatus
                        ].filter(Boolean).join(' • ')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Salão</label>
              <input type="text" value={room} onChange={e => setRoom(e.target.value)} placeholder="Salão 01" style={styles.input} />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Turno</label>
              <input type="text" value={shift} onChange={e => setShift(e.target.value)} placeholder="1º SQS" style={styles.input} />
            </div>

            {selectedDomain === 'acesso' && (
              <>
                <div style={styles.field}>
                  <label style={styles.label}>Acesso</label>
                  <select value={accessCategory} onChange={e => setAccessCategory(e.target.value)} style={styles.input}>
                    <option value="FAV">Fístula (FAV)</option>
                    <option value="CDL">Cateter (CDL)</option>
                    <option value="PERMCATH">Permcath</option>
                    <option value="PRÓTESE">Prótese</option>
                  </select>
                </div>
                {accessCategory === 'FAV' && (
                  <div style={styles.field}>
                    <label style={styles.label}>Agulha</label>
                    <select value={needleSize || '16'} onChange={e => setNeedleSize(e.target.value)} style={styles.input}>
                      <option value="15">Agulha 15</option>
                      <option value="16">Agulha 16</option>
                      <option value="17">Agulha 17</option>
                    </select>
                  </div>
                )}
                <div style={styles.field}>
                  <label style={styles.label}>Médico</label>
                  <input type="text" value={doctor} onChange={e => setDoctor(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Admissão</label>
                  <input type="date" value={admissionDate} onChange={e => setAdmissionDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Implante</label>
                  <input type="date" value={implantDate} onChange={e => setImplantDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Retirada</label>
                  <input type="text" value={removalInfo} onChange={e => setRemovalInfo(e.target.value)} placeholder="Data ou status" style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Status</label>
                  <input type="text" value={status} onChange={e => setStatus(e.target.value)} placeholder="Aguardando maturação FAV..." style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Motivo</label>
                  <input type="text" value={reason} onChange={e => setReason(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Histórico</label>
                  <textarea rows={3} value={history} onChange={e => setHistory(e.target.value)} style={styles.input} />
                </div>
              </>
            )}

            {selectedDomain === 'infeccao' && (
              <>
                <div style={styles.field}>
                  <label style={styles.label}>Visão</label>
                  <select value={infSubType} onChange={e => setInfSubType(e.target.value)} style={styles.input}>
                    <option value="mensal">Mensal</option>
                    <option value="microrganismo">Microrganismos</option>
                    <option value="recorrente">Recorrentes</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Data</label>
                  <input type={/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || !eventDate ? 'date' : 'text'} value={eventDate} onChange={e => setEventDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Acesso</label>
                  <input type="text" value={accessType} onChange={e => setAccessType(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Médico</label>
                  <input type="text" value={doctor} onChange={e => setDoctor(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Hemocultura</label>
                  <select value={bloodCultureCollected} onChange={e => setBloodCultureCollected(e.target.value)} style={styles.input}>
                    <option value="SIM">Sim</option>
                    <option value="NÃO">Não</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Vancomicina</label>
                  <select value={vancomycin} onChange={e => setVancomycin(e.target.value)} style={styles.input}>
                    <option value="SIM">Sim</option>
                    <option value="NÃO">Não</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Período</label>
                  <input type="text" value={antibioticPeriod} onChange={e => setAntibioticPeriod(e.target.value)} placeholder="14 DIAS" style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Conformidade</label>
                  <input type="text" value={antibioticCompliance} onChange={e => setAntibioticCompliance(e.target.value)} placeholder="OK" style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Desfecho</label>
                  <input type="text" value={hospitalizationOrDeath} onChange={e => setHospitalizationOrDeath(e.target.value)} placeholder="Internação ou Óbito" style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Motivo</label>
                  <input type="text" value={reason} onChange={e => setReason(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Antibiótico</label>
                  <input type="text" value={antibiotic} onChange={e => setAntibiotic(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Causa</label>
                  <textarea rows={2} value={causeAnalysis} onChange={e => setCauseAnalysis(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Resultado</label>
                  <textarea rows={2} value={cultureResult} onChange={e => setCultureResult(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Observações</label>
                  <input type="text" value={observations} onChange={e => setObservations(e.target.value)} style={styles.input} />
                </div>
              </>
            )}

            {selectedDomain === 'precaucao' && (
              <>
                <div style={styles.field}>
                  <label style={styles.label}>Isolamento</label>
                  <select value={isolation} onChange={e => setIsolation(e.target.value)} style={styles.input}>
                    <option value="SIM">Sim</option>
                    <option value="NÃO">Não</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Coleta</label>
                  <input type={/^\d{4}-\d{2}-\d{2}$/.test(collectionDate) || !collectionDate ? 'date' : 'text'} value={collectionDate} onChange={e => setCollectionDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Coletado</label>
                  <input type="text" value={collectedFlag} onChange={e => setCollectedFlag(e.target.value)} placeholder="SIM" style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Nasal</label>
                  <input type="text" value={nasalSwab} onChange={e => setNasalSwab(e.target.value)} placeholder="X" style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Perianal</label>
                  <input type="text" value={perianalSwab} onChange={e => setPerianalSwab(e.target.value)} placeholder="X" style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Cultura</label>
                  <input type="text" value={reason} onChange={e => setReason(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Status</label>
                  <input type="text" value={status} onChange={e => setStatus(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Resultado</label>
                  <input type="text" value={cultureResult} onChange={e => setCultureResult(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Conduta</label>
                  <input type="text" value={observations} onChange={e => setObservations(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={styles.label}>Recoletas</label>
                    <button
                      type="button"
                      onClick={() => setRecollections(prev => [...prev, { label: 'DATA DA COLETA', value: '' }])}
                      style={{ background: 'none', border: '1px solid #cbd5e1', borderRadius: '5px', padding: '0.15rem 0.5rem', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                    >
                      + Recoleta
                    </button>
                  </div>
                  {recollections.map((rc, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '0.4rem', marginTop: '0.35rem' }}>
                      <input
                        type="text"
                        value={rc.label}
                        onChange={e => setRecollections(prev => prev.map((it, i) => i === idx ? { ...it, label: e.target.value } : it))}
                        placeholder="Campo"
                        style={styles.input}
                      />
                      <input
                        type="text"
                        value={rc.value}
                        onChange={e => setRecollections(prev => prev.map((it, i) => i === idx ? { ...it, value: e.target.value } : it))}
                        placeholder="Valor"
                        style={styles.input}
                      />
                      <button
                        type="button"
                        onClick={() => setRecollections(prev => prev.filter((_, i) => i !== idx))}
                        style={{ border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', borderRadius: '6px', padding: '0 0.5rem', cursor: 'pointer' }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {selectedDomain === 'hospitalizacao' && (
              <>
                <div style={styles.field}>
                  <label style={styles.label}>Internação</label>
                  <input type="date" value={admissionDate} onChange={e => setAdmissionDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Alta</label>
                  <input type="date" value={dischargeDate} onChange={e => setDischargeDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Dias</label>
                  <input type="number" min="0" value={daysCount} onChange={e => setDaysCount(e.target.value)} placeholder="Auto" style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Local</label>
                  <input type="text" value={hospital} onChange={e => setHospital(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Condução</label>
                  <input type="text" value={transport} onChange={e => setTransport(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Diálise</label>
                  <select value={dialysisRelated} onChange={e => setDialysisRelated(e.target.value)} style={styles.input}>
                    <option value="SIM">Sim</option>
                    <option value="NÃO">Não</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Desfecho</label>
                  <input type="text" value={outcome} onChange={e => setOutcome(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Motivo</label>
                  <input type="text" value={reason} onChange={e => setReason(e.target.value)} style={styles.input} />
                </div>
              </>
            )}

            {selectedDomain === 'obito' && (
              <>
                <div style={styles.field}>
                  <label style={styles.label}>Nascimento</label>
                  <input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Tratamento</label>
                  <input type="date" value={treatmentStartDate} onChange={e => setTreatmentStartDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Óbito</label>
                  <input type="date" value={deathDate} onChange={e => setDeathDate(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Modalidade</label>
                  <select value={prevalentOrIncident} onChange={e => setPrevalentOrIncident(e.target.value)} style={styles.input}>
                    <option value="PREVALENTE">Prevalente</option>
                    <option value="INCIDENTE">Incidente</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Classificação</label>
                  <select value={classification} onChange={e => setClassification(e.target.value)} style={styles.input}>
                    <option value="ESCLARECIDA">Esclarecida</option>
                    <option value="INCONCLUSIVO">Inconclusivo</option>
                    <option value="A ESCLARECER">A Esclarecer</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Local</label>
                  <input type="text" value={location} onChange={e => setLocation(e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Diálise</label>
                  <select value={dialysisRelated} onChange={e => setDialysisRelated(e.target.value)} style={styles.input}>
                    <option value="SIM">Sim</option>
                    <option value="NÃO">Não</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>D.O.</label>
                  <input type="text" value={deathCertificate} onChange={e => setDeathCertificate(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>Causa</label>
                  <textarea rows={2} value={reason} onChange={e => setReason(e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>CRM</label>
                  <input type="text" value={doctor} onChange={e => setDoctor(e.target.value)} style={styles.input} />
                </div>
              </>
            )}
          </div>

          <div style={styles.footer}>
            <button type="button" onClick={onClose} className="btn btn-secondary">Cancelar</button>
            <button type="submit" disabled={saving} className="btn btn-primary" style={{ backgroundColor: '#e11d48', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Save size={15} /> {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1100,
    padding: '1rem'
  },
  modal: {
    backgroundColor: 'var(--card-bg, #ffffff)',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '720px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 24px 48px rgba(0, 0, 0, 0.22)',
    overflow: 'hidden'
  },
  header: {
    padding: '1rem 1.35rem',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-muted)'
  },
  form: {
    padding: '1.25rem 1.35rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '0.85rem'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem'
  },
  label: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--text-secondary)'
  },
  input: {
    padding: '0.45rem 0.65rem',
    borderRadius: '7px',
    border: '1px solid var(--border-color)',
    fontSize: '0.84rem',
    width: '100%'
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: '#fff',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    boxShadow: '0 10px 24px rgba(0,0,0,0.12)',
    maxHeight: '210px',
    overflowY: 'auto'
  },
  dropdownItem: {
    width: '100%',
    textAlign: 'left',
    padding: '0.5rem 0.75rem',
    border: 'none',
    borderBottom: '1px solid #f1f5f9',
    backgroundColor: '#fff',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.8rem'
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.6rem',
    paddingTop: '0.5rem',
    borderTop: '1px solid var(--border-color)'
  }
};

