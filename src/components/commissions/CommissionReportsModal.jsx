import React, { useState } from 'react';
import { X, FileText, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

/**
 * Central de Relatórios do Módulo .COMMISSIONS (PDF paisagem e Excel)
 */
export default function CommissionReportsModal({ isOpen, onClose, records, consolidatedAccessRows, competenceFilter }) {
  const [selectedDomain, setSelectedDomain] = useState('acesso');
  const [selectedCompetence, setSelectedCompetence] = useState(competenceFilter || 'all');

  if (!isOpen) return null;

  const filtered = selectedDomain === 'acesso' && Array.isArray(consolidatedAccessRows) && consolidatedAccessRows.length > 0
    ? consolidatedAccessRows
    : (records || []).filter(r => {
        if (selectedDomain !== 'all' && r.domain !== selectedDomain) return false;
        if (selectedCompetence !== 'all' && r.competence !== selectedCompetence) return false;
        return true;
      });

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text(`Nex-Ai .COMMISSIONS — Relatório (${selectedDomain.toUpperCase()})`, 14, 15);
    doc.setFontSize(9);
    doc.text(`Registros: ${filtered.length} | Competência: ${selectedCompetence === 'all' ? 'Todas' : selectedCompetence}`, 14, 21);

    let head = [];
    let body = [];

    if (selectedDomain === 'acesso') {
      head = [['Paciente', 'Acesso', 'Salão', 'Turno', 'Médico', 'Implante', 'Histórico', 'Status']];
      body = filtered.map(r => [
        r.patientName,
        `${r.accessCategory || '-'}${r.accessCategory === 'FAV' && r.needleSize ? ` Ag.${r.needleSize}` : ''}`,
        r.room || '-',
        r.shift || '-',
        r.doctor || '-',
        r.implantDate || '-',
        (r.history || '').slice(0, 45),
        (r.status || '').slice(0, 40)
      ]);
    } else if (selectedDomain === 'infeccao') {
      head = [['Paciente', 'Mês', 'Data', 'Acesso', 'Motivo', 'Antibiótico', 'Vancomicina', 'Observações']];
      body = filtered.map(r => [r.patientName, r.monthLabel || '-', r.eventDate || '-', r.accessType || '-', (r.reason || '').slice(0, 40), (r.antibiotic || '').slice(0, 40), r.vancomycin || '-', (r.observations || '').slice(0, 40)]);
    } else if (selectedDomain === 'precaucao') {
      head = [['Paciente', 'Mês', 'Salão', 'Isolamento', 'Coleta', 'Cultura', 'Status', 'Conduta']];
      body = filtered.map(r => [r.patientName, r.monthLabel || '-', r.room || '-', r.isolation || '-', r.collectionDate || '-', (r.cultureOrReason || '').slice(0, 40), (r.status || '').slice(0, 35), (r.latestConduct || '').slice(0, 40)]);
    } else if (selectedDomain === 'hospitalizacao') {
      head = [['Paciente', 'Mês', 'Internação', 'Alta', 'Dias', 'Local', 'Motivo', 'Desfecho']];
      body = filtered.map(r => [r.patientName, r.monthLabel || '-', r.admissionDate || '-', r.dischargeDate || '-', r.daysCount ?? '-', r.hospital || '-', (r.reason || '').slice(0, 45), r.outcome || '-']);
    } else {
      head = [['Paciente', 'Mês', 'Óbito', 'Modalidade', 'Classificação', 'Local', 'Diálise', 'Causa']];
      body = filtered.map(r => [r.patientName, r.monthLabel || '-', r.deathDate || '-', r.prevalentOrIncident || '-', r.classification || '-', r.location || '-', r.dialysisRelated || '-', (r.cause || '').slice(0, 50)]);
    }

    autoTable(doc, {
      startY: 26,
      head,
      body: body.slice(0, 500),
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [225, 29, 72] }
    });

    doc.save(`comissoes_${selectedDomain}_${selectedCompetence}.pdf`);
  };

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, selectedDomain);
    XLSX.writeFile(wb, `comissoes_${selectedDomain}_${selectedCompetence}.xlsx`);
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} color="#e11d48" />
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Relatórios</h3>
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn}><X size={18} /></button>
        </div>

        <div style={styles.body}>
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

          <div style={styles.field}>
            <label style={styles.label}>Mês</label>
            <select value={selectedCompetence} onChange={e => setSelectedCompetence(e.target.value)} style={styles.input}>
              <option value="all">Todos</option>
              <option value="2026-01">Janeiro</option>
              <option value="2026-02">Fevereiro</option>
              <option value="2026-03">Março</option>
              <option value="2026-04">Abril</option>
              <option value="2026-05">Maio</option>
              <option value="2026-06">Junho</option>
              <option value="2026-07">Julho</option>
              <option value="2026-08">Agosto</option>
              <option value="2026-09">Setembro</option>
              <option value="2026-10">Outubro</option>
              <option value="2026-11">Novembro</option>
              <option value="2026-12">Dezembro</option>
            </select>
          </div>

          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
            Total filtrado: <strong>{filtered.length} registros</strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" onClick={handleExportExcel} className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Download size={15} /> Excel
            </button>
            <button type="button" onClick={handleExportPdf} className="btn btn-primary" style={{ backgroundColor: '#e11d48', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <FileText size={15} /> PDF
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
    zIndex: 1100,
    padding: '1rem'
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '460px',
    boxShadow: '0 24px 48px rgba(0,0,0,0.2)',
    overflow: 'hidden'
  },
  header: {
    padding: '1rem 1.25rem',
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
  body: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem'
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
    fontSize: '0.85rem'
  }
};

