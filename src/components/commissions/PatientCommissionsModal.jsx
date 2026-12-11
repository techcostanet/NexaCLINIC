import React from 'react';
import { X, UserCheck } from 'lucide-react';
import PatientCommissionsSummary from './PatientCommissionsSummary';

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

        <div style={styles.body}>
          <PatientCommissionsSummary
            patientId={patientObj?.id}
            patientName={patientName}
            preloadedRecords={allRecords}
          />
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
  body: {
    padding: '1.1rem 1.35rem',
    overflowY: 'auto',
    flex: 1
  }
};
