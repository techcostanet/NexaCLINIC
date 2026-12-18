import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const LAB_SUMMARY_EXAM_CATALOG = [
  { key: 'hemoglobin', header: 'Hb' },
  { key: 'hematocrit', header: 'Ht' },
  { key: 'ureaPre', header: 'Ur Pré' },
  { key: 'ureaPost', header: 'Ur Pós' },
  { key: 'ktv', header: 'Kt/V' },
  { key: 'urr', header: 'URR' },
  { key: 'potassium', header: 'K' },
  { key: 'sodium', header: 'Na' },
  { key: 'calcium', header: 'Ca' },
  { key: 'phosphorus', header: 'P' },
  { key: 'creatinine', header: 'Cr' },
  { key: 'glucose', header: 'Gli' },
  { key: 'hba1c', header: 'A1c' },
  { key: 'tgp', header: 'TGP' },
  { key: 'ferritin', header: 'Ferr' },
  { key: 'transferrinSat', header: 'SAT' },
  { key: 'serumIron', header: 'Fe' },
  { key: 'ironBindingCapacity', header: 'CTLF' },
  { key: 'pth', header: 'PTH' },
  { key: 'albumin', header: 'Alb' },
  { key: 'alkalinePhosphatase', header: 'FA' },
  { key: 'leukocytes', header: 'Leuc' },
  { key: 'platelets', header: 'Plaq' }
];

const normalizeStr = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();

export const normalizeClinicRoom = (room) => {
  const raw = String(room || '').trim();
  if (!raw) return 'Salão 1';
  const low = normalizeStr(raw);
  if (low.includes('ISOL')) return 'Isolamento';
  if (/SALAO\s*0?1\b/.test(low)) return 'Salão 1';
  if (/SALAO\s*0?2\b/.test(low)) return 'Salão 2';
  if (/SALAO\s*0?3\b/.test(low)) return 'Salão 3';
  return raw;
};

export const normalizeClinicShift = (shift) => {
  const raw = String(shift || '').trim();
  if (!raw) return '1º Turno';
  const low = normalizeStr(raw);
  if (low.includes('1')) return '1º Turno';
  if (low.includes('2')) return '2º Turno';
  if (low.includes('3')) return '3º Turno';
  return raw;
};

export const compactRoomShift = (room, shift) => {
  const r = normalizeClinicRoom(room);
  const s = normalizeClinicShift(shift);
  const rTag = r === 'Isolamento' ? 'ISO' : (r.match(/(\d+)/) ? `S${r.match(/(\d+)/)[1]}` : r.slice(0, 3).toUpperCase());
  const sTag = s.match(/(\d+)/) ? `${s.match(/(\d+)/)[1]}T` : s.slice(0, 2).toUpperCase();
  return `${rTag}/${sTag}`;
};

export const isLabValueAlert = (key, rawVal) => {
  if (rawVal === null || rawVal === undefined || rawVal === '') return null;
  const num = Number(String(rawVal).replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return null;

  switch (key) {
    case 'hemoglobin':
      return num < 10 ? 'low' : null;
    case 'potassium':
      return num > 5.5 ? 'high' : null;
    case 'phosphorus':
      return num > 5.5 ? 'high' : null;
    case 'ktv':
      return num < 1.2 ? 'low' : null;
    case 'calcium':
      if (num < 8.5) return 'low';
      if (num > 10.2) return 'high';
      return null;
    case 'ferritin':
      return num < 200 ? 'low' : null;
    case 'transferrinSat':
      return num < 20 ? 'low' : null;
    case 'pth':
      return num > 600 ? 'high' : null;
    case 'albumin':
      return num < 3.5 ? 'low' : null;
    default:
      return null;
  }
};

export const getAvailableExamMonths = (labExams = []) => {
  const set = new Set();
  (labExams || []).forEach((e) => {
    const m = e.month || String(e.collectionDate || e.date || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(m)) set.add(m);
  });
  return Array.from(set).sort((a, b) => b.localeCompare(a));
};

export const formatMonthLabelBR = (monthKey) => {
  if (!monthKey || monthKey === 'LATEST') return 'Último por paciente';
  const [y, m] = String(monthKey).split('-');
  const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const idx = Number(m) - 1;
  return names[idx] ? `${names[idx]}/${y}` : monthKey;
};

const formatCompactDate = (dateStr) => {
  if (!dateStr) return '-';
  const iso = String(dateStr).slice(0, 10);
  const parts = iso.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return iso;
};

const formatCompactNumber = (key, val) => {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  if (!Number.isFinite(num)) return String(val);
  if (key === 'platelets' || key === 'leukocytes' || key === 'glucose' || key === 'ureaPre' || key === 'ureaPost' || key === 'ferritin' || key === 'pth' || key === 'sodium' || key === 'serumIron' || key === 'ironBindingCapacity' || key === 'tgp' || key === 'alkalinePhosphatase') {
    return String(Math.round(num));
  }
  return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)));
};

/**
 * Monta matriz de alta densidade (pacientes nas linhas, exames nas colunas).
 */
export const buildLabSummaryMatrix = ({
  patients = [],
  labExams = [],
  monthFilter = '',
  roomFilter = 'Todos',
  shiftFilter = 'Todos',
  statusFilter = 'Todos',
  searchFilter = '',
  onlyPopulatedCols = true
}) => {
  const byId = new Map();
  const byCpf = new Map();
  const byName = new Map();

  (patients || []).forEach((p) => {
    if (p.id) byId.set(p.id, p);
    const cpfDigits = String(p.cpf || '').replace(/\D/g, '');
    if (cpfDigits.length === 11) byCpf.set(cpfDigits, p);
    const norm = normalizeStr(p.name);
    if (norm) byName.set(norm, p);
  });

  const resolvedMonth = monthFilter || getAvailableExamMonths(labExams)[0] || 'LATEST';
  const perPatientMap = new Map();

  (labExams || []).forEach((exam) => {
    const examMonth = exam.month || String(exam.collectionDate || exam.date || '').slice(0, 7);
    if (resolvedMonth !== 'LATEST' && examMonth !== resolvedMonth) return;

    const cpfDigits = String(exam.patientCpf || '').replace(/\D/g, '');
    const pat =
      (exam.patientId && byId.get(exam.patientId)) ||
      (cpfDigits.length === 11 && byCpf.get(cpfDigits)) ||
      (exam.patientName && byName.get(normalizeStr(exam.patientName))) ||
      null;

    const patRoom = normalizeClinicRoom(pat?.room || exam.room);
    const patShift = normalizeClinicShift(pat?.shift || exam.shift);
    const patStatus = pat?.treatmentStatus || 'Ativo';
    const patName = pat?.name || exam.patientName || 'Paciente';

    if (roomFilter !== 'Todos' && patRoom !== normalizeClinicRoom(roomFilter)) return;
    if (shiftFilter !== 'Todos' && patShift !== normalizeClinicShift(shiftFilter)) return;
    if (statusFilter !== 'Todos' && patStatus !== statusFilter) return;

    if (searchFilter && searchFilter.trim()) {
      const q = normalizeStr(searchFilter);
      const qDigits = searchFilter.replace(/\D/g, '');
      const pDigits = String(pat?.cpf || exam.patientCpf || '').replace(/\D/g, '');
      if (!normalizeStr(patName).includes(q) && !(qDigits && pDigits.includes(qDigits))) {
        return;
      }
    }

    const dedupeKey = pat?.id || exam.patientId || (cpfDigits.length === 11 ? cpfDigits : normalizeStr(patName));
    const examDate = String(exam.collectionDate || exam.date || '');
    const prev = perPatientMap.get(dedupeKey);
    if (!prev || examDate >= prev.date) {
      perPatientMap.set(dedupeKey, {
        key: dedupeKey,
        name: patName,
        roomShift: compactRoomShift(patRoom, patShift),
        date: examDate,
        exam
      });
    }
  });

  const sortedEntries = Array.from(perPatientMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
  );

  // Determina colunas de exames preenchidas
  const activeExamDefs = onlyPopulatedCols
    ? LAB_SUMMARY_EXAM_CATALOG.filter((def) =>
        sortedEntries.some((entry) => {
          const v = entry.exam?.[def.key];
          return v !== null && v !== undefined && v !== '';
        })
      )
    : LAB_SUMMARY_EXAM_CATALOG;

  const cols = [
    { header: '#', key: 'idx' },
    { header: 'Paciente', key: 'name' },
    { header: 'S/T', key: 'roomShift' },
    { header: 'Data', key: 'date' },
    ...activeExamDefs.map((d) => ({ header: d.header, key: d.key }))
  ];

  const alertMap = {};
  let totalAlerts = 0;

  const rows = sortedEntries.map((entry, idx) => {
    const rowAlerts = {};
    const row = {
      _rowId: entry.key,
      idx: idx + 1,
      name: entry.name,
      roomShift: entry.roomShift,
      date: formatCompactDate(entry.date)
    };

    activeExamDefs.forEach((def) => {
      const raw = entry.exam?.[def.key];
      row[def.key] = formatCompactNumber(def.key, raw);
      const alertType = isLabValueAlert(def.key, raw);
      if (alertType) {
        rowAlerts[def.key] = alertType;
        totalAlerts += 1;
      }
    });

    alertMap[idx] = rowAlerts;
    return row;
  });

  return {
    rows,
    cols,
    examColsCount: activeExamDefs.length,
    alertMap,
    totalAlerts,
    resolvedMonth
  };
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/**
 * Impressão direta A4 Paisagem de altíssima densidade aproveitando 100% da folha.
 */
export const printClinicalLabSummaryLandscape = ({
  rows = [],
  cols = [],
  alertMap = {},
  monthLabel = '',
  tenantName = 'NexaCLINIC • Centro Nefrológico Especializado',
  userName = 'Clínico',
  totalAlerts = 0
}) => {
  const printWindow = window.open('', '_blank', 'width=1200,height=850');
  if (!printWindow) {
    alert('Habilite os pop-ups do navegador para imprimir o Mapa Resumo.');
    return false;
  }

  const headHtml = cols
    .map((c, idx) => {
      const align = idx === 1 ? 'left' : 'center';
      return `<th style="text-align:${align}">${escapeHtml(c.header)}</th>`;
    })
    .join('');

  const bodyHtml = rows
    .map((row, rIdx) => {
      const rAlerts = alertMap[rIdx] || {};
      const cellsHtml = cols
        .map((c, cIdx) => {
          const val = row[c.key] ?? '-';
          const isAlert = Boolean(rAlerts[c.key]);
          const align = cIdx === 1 ? 'left' : 'center';
          const cls = isAlert ? 'cell-alert' : (cIdx === 1 ? 'cell-name' : 'cell-num');
          return `<td class="${cls}" style="text-align:${align}">${escapeHtml(val)}</td>`;
        })
        .join('');
      return `<tr>${cellsHtml}</tr>`;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8" />
      <title>Mapa Resumo de Exames — ${escapeHtml(monthLabel)}</title>
      <style>
        @page { size: A4 landscape; margin: 5mm 5mm 6mm 5mm; }
        body {
          font-family: Arial, Helvetica, sans-serif;
          color: #0f172a;
          margin: 0;
          padding: 0;
          background: #ffffff;
        }
        .no-print {
          background: #faf5ff;
          border-bottom: 1px solid #e9d5ff;
          padding: 8px 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 6px;
        }
        .no-print button {
          background: #7c3aed;
          color: #ffffff;
          border: none;
          padding: 6px 14px;
          border-radius: 6px;
          font-weight: bold;
          cursor: pointer;
          font-size: 12px;
        }
        .top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1.5px solid #581c87;
          padding-bottom: 3px;
          margin-bottom: 4px;
          font-size: 9px;
        }
        .top-title {
          font-size: 10.5px;
          font-weight: 800;
          color: #581c87;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: auto;
        }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th {
          background: #581c87;
          color: #ffffff;
          font-size: 7.8px;
          font-weight: 700;
          padding: 2.5px 3px;
          border: 0.5px solid #7e22ce;
          white-space: nowrap;
        }
        td {
          font-size: 7.8px;
          padding: 1.8px 3px;
          border: 0.5px solid #cbd5e1;
          white-space: nowrap;
        }
        tbody tr:nth-child(even) { background: #f8fafc; }
        .cell-name {
          font-weight: 700;
          color: #0f172a;
          max-width: 175px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .cell-num { color: #1e293b; }
        .cell-alert {
          background: #fee2e2 !important;
          color: #991b1b !important;
          font-weight: 800;
        }
        .legend-foot {
          margin-top: 4px;
          font-size: 7.5px;
          color: #475569;
          display: flex;
          justify-content: space-between;
        }
        @media print {
          .no-print { display: none !important; }
          body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      </style>
    </head>
    <body>
      <div class="no-print">
        <strong>Mapa Resumo de Exames (Paisagem) — ${rows.length} paciente(s) • ${escapeHtml(monthLabel)}</strong>
        <button onclick="window.print()">Imprimir Folha A4 Paisagem</button>
      </div>
      <div class="top-bar">
        <span class="top-title">${escapeHtml(tenantName)} — MAPA RESUMO DE EXAMES (${escapeHtml(monthLabel)})</span>
        <span>Pacientes: <strong>${rows.length}</strong> | Alertas SBN: <strong>${totalAlerts}</strong> | Emissão: ${escapeHtml(new Date().toLocaleDateString('pt-BR'))} (${escapeHtml(userName)})</span>
      </div>
      <table>
        <thead><tr>${headHtml}</tr></thead>
        <tbody>${bodyHtml}</tbody>
      </table>
      <div class="legend-foot">
        <span>Células em vermelho: fora da meta SBN (Hb &lt; 10, K &gt; 5,5, P &gt; 5,5, Kt/V &lt; 1,2, Ca &lt; 8,5 ou &gt; 10,2, Ferr &lt; 200, SAT &lt; 20%, PTH &gt; 600, Alb &lt; 3,5).</span>
        <span>${rows.length} registro(s)</span>
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 250);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return true;
};

/**
 * Exporta PDF A4 Paisagem de alta densidade usando jsPDF + autoTable ocupando toda a largura útil.
 */
export const exportClinicalLabSummaryPdf = ({
  rows = [],
  cols = [],
  alertMap = {},
  monthLabel = '',
  tenantName = 'NexaCLINIC • Centro Nefrológico Especializado',
  userName = 'Clínico',
  totalAlerts = 0,
  fileName = ''
}) => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFontSize(9.5);
  doc.setTextColor(88, 28, 135);
  doc.text(`${String(tenantName || '').toUpperCase()} — MAPA RESUMO DE EXAMES (${monthLabel})`, 4.5, 7.5);

  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Pacientes: ${rows.length} | Alertas SBN: ${totalAlerts} | Emitido: ${new Date().toLocaleDateString('pt-BR')} | ${userName}`,
    pageWidth - 4.5,
    7.5,
    { align: 'right' }
  );

  const head = [cols.map((c) => c.header)];
  const body = rows.map((row) => cols.map((c) => String(row[c.key] ?? '-')));

  doc.autoTable({
    head,
    body,
    startY: 10.5,
    margin: { top: 10.5, left: 4.5, right: 4.5, bottom: 7 },
    tableWidth: pageWidth - 9,
    styles: {
      fontSize: 6.6,
      cellPadding: { top: 0.95, right: 1.0, bottom: 0.95, left: 1.0 },
      lineWidth: 0.12,
      lineColor: [203, 213, 225],
      textColor: [15, 23, 42],
      halign: 'center',
      valign: 'middle',
      overflow: 'ellipsize'
    },
    headStyles: {
      fillColor: [88, 28, 135],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.6,
      halign: 'center'
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 7, halign: 'center' },
      1: { cellWidth: 44, halign: 'left', fontStyle: 'bold' },
      2: { cellWidth: 11, halign: 'center' },
      3: { cellWidth: 11, halign: 'center' }
    },
    didParseCell: (data) => {
      if (data.section === 'body') {
        const colDef = cols[data.column.index];
        const rAlerts = alertMap[data.row.index];
        if (colDef && rAlerts && rAlerts[colDef.key]) {
          data.cell.styles.fillColor = [254, 226, 226];
          data.cell.styles.textColor = [153, 27, 27];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    didDrawPage: (hookData) => {
      const pageCount = doc.internal.getNumberOfPages();
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        'Metas SBN (vermelho = fora): Hb <10 | K >5.5 | P >5.5 | Kt/V <1.2 | Ca <8.5 ou >10.2 | Ferr <200 | SAT <20% | PTH >600 | Alb <3.5',
        4.5,
        pageHeight - 3
      );
      doc.text(`Página ${hookData.pageNumber} de ${pageCount}`, pageWidth - 4.5, pageHeight - 3, { align: 'right' });
    }
  });

  doc.save(fileName || `Mapa_Resumo_Exames_${monthLabel || 'Geral'}.pdf`);
};
