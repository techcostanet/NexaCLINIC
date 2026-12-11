import React, { useMemo, useState } from 'react';
import { X, Syringe, ShieldAlert, Building2, HeartCrack, Activity, UserCheck, Calendar, Stethoscope } from 'lucide-react';

const DOMAIN_TABS = [
  { id: 'acesso', label: 'Acesso', icon: Syringe, color: '#0284c7' },
  { id: 'infeccao', label: 'Infecções', icon: Activity, color: '#dc2626' },
  { id: 'precaucao', label: 'Precauções', icon: ShieldAlert, color: '#d97706' },
  { id: 'hospitalizacao', label: 'Internações', icon: Building2, color: '#7c3aed' },
  { id: 'obito', label: 'Óbitos', icon: HeartCrack, color: '#475569' }
];

function formatBrDate(val) {
  if (!val) return '-';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  return s;
}

/**
 * Modal consolidado 360° com todo o histórico do paciente nas 5 comissões de enfermagem
 */
export default function PatientCommissionsModal({ patientName, patientObj, allRecords, onClose }) {
  const grouped = useMemo(() => {
    const pId = patientObj?.id;
    const pNorm = String(patientName || '').trim().toUpperCase();
    const list = (allRecords || []).filter(r =>
      (pId && r.patientId === pId) ||
      String(r.patientName || '').trim().toUpperCase() === pNorm
    );

    const byDomain = {
      acesso: [],
      infeccao: [],
      precaucao: [],
      hospitalizacao: [],
      obito: []
    };

    list.forEach(item => {
      if (byDomain[item.domain]) byDomain[item.domain].push(item);
    });

    Object.keys(byDomain).forEach(k => {
      byDomain[k].sort((a, b) => String(b.competence || '').localeCompare(String(a.competence || '')));
    });

    return byDomain;
  }, [patientName, patientObj, allRecords]);

  const firstWithData = DOMAIN_TABS.find(t => grouped[t.id].length > 0)?.id || 'acesso';
  const [activeDomain, setActiveDomain] = useState(firstWithData);

  const items = grouped[activeDomain] || [];

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <UserCheck size={20} color="#e11d48" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{patientName}</h3>
              {patientObj ? (
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: '700',
                  padding: '0.15rem 0.55rem',
                  borderRadius: '999px',
                  backgroundColor: patientObj.treatmentStatus === 'Óbito' ? '#e2e8f0' : '#dcfce7',
                  color: patientObj.treatmentStatus === 'Óbito' ? '#334155' : '#166534'
                }}>
                  {patientObj.treatmentStatus || 'Ativo'}
                </span>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.4rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {patientObj?.room && <span>Salão: <strong>{patientObj.room}</strong></span>}
              {patientObj?.shift && <span>Turno: <strong>{patientObj.shift}</strong></span>}
              {patientObj?.accessType && <span>Acesso: <strong>{patientObj.accessType}</strong></span>}
              {patientObj?.birthDate && <span>Nascimento: <strong>{formatBrDate(patientObj.birthDate)}</strong></span>}
              {patientObj?.treatmentStartDate && <span>Início: <strong>{formatBrDate(patientObj.treatmentStartDate)}</strong></span>}
              {patientObj?.attendingDoctor && <span>Médico: <strong>{patientObj.attendingDoctor}</strong></span>}
            </div>
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn}><X size={18} /></button>
        </div>

        <div style={styles.tabsBar}>
          {DOMAIN_TABS.map(tab => {
            const Icon = tab.icon;
            const count = grouped[tab.id].length;
            const active = activeDomain === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveDomain(tab.id)}
                style={{
                  ...styles.tabBtn,
                  borderBottomColor: active ? tab.color : 'transparent',
                  color: active ? tab.color : 'var(--text-secondary)',
                  backgroundColor: active ? '#fff' : 'transparent'
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: '700',
                  padding: '0.05rem 0.4rem',
                  borderRadius: '999px',
                  backgroundColor: active ? `${tab.color}18` : '#e2e8f0',
                  color: active ? tab.color : '#475569'
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div style={styles.body}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Nenhum registro nesta comissão para este paciente.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {items.map(rec => (
                <div key={rec.id} style={styles.card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      <Calendar size={14} color="#64748b" />
                      <span>{rec.monthLabel || rec.competence || '2026'}</span>
                      {rec.accessCategory && (
                        <span style={{ padding: '0.1rem 0.45rem', borderRadius: '4px', fontSize: '0.7rem', backgroundColor: rec.accessCategory === 'CDL' ? '#e0f2fe' : '#f3e8ff', color: rec.accessCategory === 'CDL' ? '#0369a1' : '#7e22ce' }}>
                          {rec.accessCategory}
                        </span>
                      )}
                      {rec.room && <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>• {rec.room}</span>}
                      {rec.shift && <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>• {rec.shift}</span>}
                    </div>
                    {rec.doctor && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        <Stethoscope size={13} /> {rec.doctor}
                      </span>
                    )}
                  </div>

                  {activeDomain === 'acesso' && (
                    <div style={styles.metaGrid}>
                      <div><span style={styles.lbl}>Implante:</span> {formatBrDate(rec.implantDate)}</div>
                      <div><span style={styles.lbl}>Admissão:</span> {formatBrDate(rec.admissionDate)}</div>
                      {rec.removalInfo && <div><span style={styles.lbl}>Retirada:</span> {formatBrDate(rec.removalInfo)}</div>}
                      {rec.motivo || rec.reason ? <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Motivo:</span> {rec.reason}</div> : null}
                      {rec.history && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Histórico:</span> {rec.history}</div>}
                      {rec.status && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Status:</span> <strong>{rec.status}</strong></div>}
                    </div>
                  )}

                  {activeDomain === 'infeccao' && (
                    <div style={styles.metaGrid}>
                      <div><span style={styles.lbl}>Data:</span> {formatBrDate(rec.eventDate)}</div>
                      <div><span style={styles.lbl}>Acesso:</span> {rec.accessType || '-'}</div>
                      <div><span style={styles.lbl}>Vancomicina:</span> {rec.vancomycin || '-'}</div>
                      {rec.reason && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Motivo:</span> {rec.reason}</div>}
                      {rec.antibiotic && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Antibiótico:</span> {rec.antibiotic} {rec.antibioticPeriod ? `(${rec.antibioticPeriod})` : ''}</div>}
                      {rec.cultureResult && <div style={{ gridColumn: '1 / -1', whiteSpace: 'pre-line' }}><span style={styles.lbl}>Hemocultura:</span> {rec.cultureResult}</div>}
                      {rec.causeAnalysis && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Causa:</span> {rec.causeAnalysis}</div>}
                      {rec.observations && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Observações:</span> {rec.observations}</div>}
                    </div>
                  )}

                  {activeDomain === 'precaucao' && (
                    <div style={styles.metaGrid}>
                      <div><span style={styles.lbl}>Isolamento:</span> {rec.isolation || '-'}</div>
                      <div><span style={styles.lbl}>Coleta:</span> {formatBrDate(rec.collectionDate)}</div>
                      <div><span style={styles.lbl}>Nasal:</span> {rec.nasalSwab || '-'} &nbsp;|&nbsp; <span style={styles.lbl}>Perianal:</span> {rec.perianalSwab || '-'}</div>
                      {rec.cultureOrReason && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Cultura:</span> {rec.cultureOrReason}</div>}
                      {rec.status && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Status:</span> <strong>{rec.status}</strong></div>}
                      {rec.latestResult && <div style={{ gridColumn: '1 / -1', whiteSpace: 'pre-line' }}><span style={styles.lbl}>Resultado:</span> {rec.latestResult}</div>}
                      {rec.latestConduct && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Conduta:</span> {rec.latestConduct}</div>}
                    </div>
                  )}

                  {activeDomain === 'hospitalizacao' && (
                    <div style={styles.metaGrid}>
                      <div><span style={styles.lbl}>Internação:</span> {formatBrDate(rec.admissionDate)}</div>
                      <div><span style={styles.lbl}>Alta:</span> {formatBrDate(rec.dischargeDate)}</div>
                      <div><span style={styles.lbl}>Dias:</span> {rec.daysCount ?? '-'} &nbsp;|&nbsp; <span style={styles.lbl}>Desfecho:</span> <strong>{rec.outcome || '-'}</strong></div>
                      <div><span style={styles.lbl}>Local:</span> {rec.hospital || '-'}</div>
                      <div><span style={styles.lbl}>Condução:</span> {rec.transport || '-'}</div>
                      <div><span style={styles.lbl}>Diálise:</span> {rec.dialysisRelated || '-'}</div>
                      {rec.reason && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Motivo:</span> {rec.reason}</div>}
                    </div>
                  )}

                  {activeDomain === 'obito' && (
                    <div style={styles.metaGrid}>
                      <div><span style={styles.lbl}>Óbito:</span> {formatBrDate(rec.deathDate)}</div>
                      <div><span style={styles.lbl}>Local:</span> {rec.location || '-'}</div>
                      <div><span style={styles.lbl}>Modalidade:</span> {rec.prevalentOrIncident || '-'}</div>
                      <div><span style={styles.lbl}>Classificação:</span> {rec.classification || '-'}</div>
                      <div><span style={styles.lbl}>Diálise:</span> {rec.dialysisRelated || '-'}</div>
                      <div><span style={styles.lbl}>D.O.:</span> {rec.deathCertificate || '-'}</div>
                      {rec.cause && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>Causa:</span> {rec.cause}</div>}
                      {rec.doctorCrm && <div style={{ gridColumn: '1 / -1' }}><span style={styles.lbl}>CRM:</span> {rec.doctorCrm}</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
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
    maxWidth: '880px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 24px 48px rgba(0, 0, 0, 0.22)',
    overflow: 'hidden'
  },
  header: {
    padding: '1.1rem 1.4rem',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '1rem',
    backgroundColor: '#fff1f2'
  },
  closeBtn: {
    background: '#fff',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: 'var(--text-secondary)'
  },
  tabsBar: {
    display: 'flex',
    gap: '0.25rem',
    padding: '0 1rem',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: '#f8fafc',
    overflowX: 'auto'
  },
  tabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.7rem 0.9rem',
    border: 'none',
    borderBottom: '2px solid transparent',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  body: {
    padding: '1.15rem 1.4rem',
    overflowY: 'auto',
    flex: 1
  },
  card: {
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '0.85rem 1rem',
    backgroundColor: '#fafafa'
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '0.45rem 0.75rem',
    fontSize: '0.8rem',
    color: 'var(--text-primary)'
  },
  lbl: {
    fontWeight: '700',
    color: 'var(--text-secondary)'
  }
};

