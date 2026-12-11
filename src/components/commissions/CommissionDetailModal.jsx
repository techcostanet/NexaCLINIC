import React from 'react';
import { X, Edit2, Trash2, UserCheck, Calendar, Stethoscope, FileSpreadsheet } from 'lucide-react';

function formatBrDate(val) {
  if (!val) return '-';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  return s;
}

const DOMAIN_TITLES = {
  acesso: 'Acesso',
  infeccao: 'Infecção',
  precaucao: 'Precaução',
  hospitalizacao: 'Internação',
  obito: 'Óbito'
};

/**
 * Modal de inspeção detalhada (Read do CRUD) de qualquer registro de comissão
 */
export default function CommissionDetailModal({ record, onEdit, onDelete, onOpenPatient, onClose }) {
  if (!record) return null;

  const domainLabel = DOMAIN_TITLES[record.domain] || 'Registro';

  const Field = ({ label, value, full = false }) => (
    <div style={{ ...(full ? { gridColumn: '1 / -1' } : {}), backgroundColor: '#f8fafc', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
      <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.15rem' }}>
        {label}
      </span>
      <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)', whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
        {value === 0 ? '0' : (value || '-')}
      </div>
    </div>
  );

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: '800', padding: '0.15rem 0.55rem', borderRadius: '6px', backgroundColor: '#ffe4e6', color: '#be123c' }}>
                {domainLabel}
              </span>
              {record.accessCategory && (
                <span style={{ fontSize: '0.72rem', fontWeight: '800', padding: '0.15rem 0.55rem', borderRadius: '6px', backgroundColor: '#e0f2fe', color: '#0369a1' }}>
                  {record.accessCategory}
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                <Calendar size={13} /> {record.monthLabel || record.competence}
              </span>
            </div>
            <h3 style={{ margin: '0.35rem 0 0 0', fontSize: '1.08rem', color: 'var(--text-primary)' }}>
              {record.patientName}
            </h3>
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn}><X size={18} /></button>
        </div>

        <div style={styles.body}>
          <div style={styles.grid}>
            <Field label="Salão" value={record.room} />
            <Field label="Turno" value={record.shift} />
            {(record.doctor || record.doctorCrm) && (
              <Field label="Médico" value={record.doctor || record.doctorCrm} />
            )}

            {record.domain === 'acesso' && (
              <>
                <Field label="Tipo" value={record.accessCategory} />
                <Field label="Admissão" value={formatBrDate(record.admissionDate)} />
                <Field label="Implante" value={formatBrDate(record.implantDate)} />
                <Field label="Retirada" value={formatBrDate(record.removalInfo)} />
                <Field label="Motivo" value={record.reason} full />
                <Field label="Histórico" value={record.history} full />
                <Field label="Status" value={record.status} full />
              </>
            )}

            {record.domain === 'infeccao' && (
              <>
                <Field label="Visão" value={record.subType} />
                <Field label="Data" value={formatBrDate(record.eventDate)} />
                <Field label="Acesso" value={record.accessType} />
                <Field label="Hemocultura" value={record.bloodCultureCollected} />
                <Field label="Vancomicina" value={record.vancomycin} />
                <Field label="Período" value={record.antibioticPeriod} />
                <Field label="Motivo" value={record.reason} full />
                <Field label="Antibiótico" value={record.antibiotic} full />
                <Field label="Causa" value={record.causeAnalysis} full />
                <Field label="Resultado" value={record.cultureResult} full />
                <Field label="Conformidade" value={record.antibioticCompliance} />
                <Field label="Desfecho" value={record.hospitalizationOrDeath} />
                <Field label="Observações" value={record.observations} full />
              </>
            )}

            {record.domain === 'precaucao' && (
              <>
                <Field label="Isolamento" value={record.isolation} />
                <Field label="Coleta" value={formatBrDate(record.collectionDate)} />
                <Field label="Coletado" value={record.collectedFlag} />
                <Field label="Nasal" value={record.nasalSwab} />
                <Field label="Perianal" value={record.perianalSwab} />
                <Field label="Cultura" value={record.cultureOrReason} full />
                <Field label="Status" value={record.status} full />
                <Field label="Resultado" value={record.latestResult} full />
                <Field label="Conduta" value={record.latestConduct} full />
                {Array.isArray(record.recollections) && record.recollections.length > 0 && (
                  <div style={{ gridColumn: '1 / -1', backgroundColor: '#fffbeb', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid #fde68a' }}>
                    <span style={{ display: 'block', fontSize: '0.7rem', fontWeight: '800', color: '#b45309', marginBottom: '0.35rem' }}>
                      RECOLETAS
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
                      {record.recollections.map((rc, i) => (
                        <div key={i}>
                          <strong>{rc.label}:</strong> {rc.value}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {record.domain === 'hospitalizacao' && (
              <>
                <Field label="Internação" value={formatBrDate(record.admissionDate)} />
                <Field label="Alta" value={formatBrDate(record.dischargeDate)} />
                <Field label="Dias" value={record.daysCount} />
                <Field label="Local" value={record.hospital} />
                <Field label="Condução" value={record.transport} />
                <Field label="Diálise" value={record.dialysisRelated} />
                <Field label="Desfecho" value={record.outcome} />
                <Field label="Motivo" value={record.reason} full />
              </>
            )}

            {record.domain === 'obito' && (
              <>
                <Field label="Nascimento" value={formatBrDate(record.birthDate)} />
                <Field label="Tratamento" value={formatBrDate(record.treatmentStartDate)} />
                <Field label="Óbito" value={formatBrDate(record.deathDate)} />
                <Field label="Modalidade" value={record.prevalentOrIncident} />
                <Field label="Classificação" value={record.classification} />
                <Field label="Local" value={record.location} />
                <Field label="Diálise" value={record.dialysisRelated} />
                <Field label="D.O." value={record.deathCertificate} />
                <Field label="Causa" value={record.cause} full />
                <Field label="CRM" value={record.doctorCrm} full />
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.85rem' }}>
            {record.sourceFile && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <FileSpreadsheet size={12} /> Origem: {record.sourceFile} ({record.sourceSheet})
              </span>
            )}
            {record.recordedBy && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <Stethoscope size={12} /> Operador: {record.recordedBy}
              </span>
            )}
          </div>
        </div>

        <div style={styles.footer}>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPatient();
            }}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}
          >
            <UserCheck size={15} /> Prontuário
          </button>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(record);
              }}
              className="btn btn-secondary"
              style={{ color: '#dc2626', borderColor: '#fecaca', backgroundColor: '#fef2f2', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}
            >
              <Trash2 size={15} /> Excluir
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(record);
              }}
              className="btn btn-primary"
              style={{ backgroundColor: '#e11d48', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}
            >
              <Edit2 size={15} /> Editar
            </button>
          </div>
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
    zIndex: 1120,
    padding: '1rem'
  },
  modal: {
    backgroundColor: 'var(--card-bg, #fff)',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '760px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 24px 48px rgba(0,0,0,0.22)'
  },
  header: {
    padding: '1rem 1.35rem',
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
  body: {
    padding: '1.15rem 1.35rem',
    overflowY: 'auto',
    flex: 1
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '0.6rem'
  },
  footer: {
    padding: '0.9rem 1.35rem',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem',
    backgroundColor: '#f8fafc'
  }
};

