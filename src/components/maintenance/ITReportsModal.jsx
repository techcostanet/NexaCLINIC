import React, { useState, useEffect, useMemo } from 'react';
import {
  X, BarChart3, FileSpreadsheet, FileText, Star, AlertTriangle
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { dbService } from '../../firebase';

const runAutoTable = (doc, opts) => {
  if (typeof doc.autoTable === 'function') return doc.autoTable(opts);
  return autoTable(doc, opts);
};

const currentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const formatCurrency = (val) =>
  Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function ITReportsModal({ isOpen, onClose, orders = [], assets = [] }) {
  const [month, setMonth] = useState(currentMonthKey());
  const [deflections, setDeflections] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    dbService.getITWikiDeflections?.()
      .then(items => setDeflections(items || []))
      .catch(() => {});
  }, [isOpen]);

  const monthOptions = useMemo(() => {
    const set = new Set([currentMonthKey()]);
    orders.forEach(o => {
      const d = String(o.openDate || o.createdAt || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(d)) set.add(d);
    });
    deflections.forEach(df => {
      const d = String(df.createdAt || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(d)) set.add(d);
    });
    return Array.from(set).sort().reverse();
  }, [orders, deflections]);

  const scopedOrders = useMemo(() => {
    if (month === 'all') return orders;
    return orders.filter(o => String(o.openDate || o.createdAt || '').slice(0, 7) === month);
  }, [orders, month]);

  const scopedDeflections = useMemo(() => {
    if (month === 'all') return deflections;
    return deflections.filter(df => String(df.createdAt || '').slice(0, 7) === month);
  }, [deflections, month]);

  const report = useMemo(() => {
    const total = scopedOrders.length;
    const resolved = scopedOrders.filter(o => ['Resolvida', 'Concluída'].includes(o.status));
    let metSla = 0;
    let totalHours = 0;
    let costTotal = 0;
    const csatList = [];

    const bySectorMap = {};
    const byCategoryMap = {};
    const byAssetMap = {};

    scopedOrders.forEach(o => {
      const cost = Number(o.totalCost || 0);
      costTotal += cost;

      const sec = o.sector || 'Geral';
      bySectorMap[sec] = (bySectorMap[sec] || 0) + 1;

      const cat = o.category || 'Outros';
      byCategoryMap[cat] = (byCategoryMap[cat] || 0) + 1;

      if (o.assetCode || o.assetId) {
        const key = o.assetCode || o.assetId;
        if (!byAssetMap[key]) {
          const found = assets.find(a => a.id === o.assetId || a.code === o.assetCode);
          byAssetMap[key] = {
            code: o.assetCode || found?.code || key,
            name: o.assetName || found?.name || 'Ativo',
            sector: found?.sector || o.sector || '—',
            count: 0,
            cost: 0
          };
        }
        byAssetMap[key].count += 1;
        byAssetMap[key].cost += cost;
      }

      if (o.csatRating) {
        csatList.push({
          code: o.code,
          title: o.title,
          requester: o.requesterName || '—',
          rating: Number(o.csatRating),
          comment: o.csatComment || '',
          date: o.csatRatedAt || o.completionDate || o.openDate
        });
      }
    });

    resolved.forEach(o => {
      const start = new Date(o.openDate || o.createdAt || Date.now()).getTime();
      const end = new Date(o.completionDate || o.updatedAt || Date.now()).getTime();
      const hours = Math.max(0, (end - start) / 3600000);
      totalHours += hours;
      const limit = o.slaDeadline ? new Date(o.slaDeadline).getTime() : start + (Number(o.slaHours || 24) * 3600000);
      if (end <= limit) metSla += 1;
    });

    const slaPct = resolved.length > 0 ? Math.round((metSla / resolved.length) * 100) : 100;
    const mttr = resolved.length > 0 ? (totalHours / resolved.length).toFixed(1) : '0.0';
    const csatAvg = csatList.length > 0
      ? (csatList.reduce((acc, c) => acc + c.rating, 0) / csatList.length).toFixed(1)
      : '—';

    const bySector = Object.entries(bySectorMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const byCategory = Object.entries(byCategoryMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const topAssets = Object.values(byAssetMap)
      .sort((a, b) => b.count - a.count || b.cost - a.cost)
      .slice(0, 10);

    return {
      total,
      resolvedCount: resolved.length,
      slaPct,
      mttr,
      csatAvg,
      csatCount: csatList.length,
      csatList,
      deflectionsCount: scopedDeflections.length,
      costTotal,
      bySector,
      byCategory,
      topAssets
    };
  }, [scopedOrders, scopedDeflections, assets]);

  if (!isOpen) return null;

  const periodLabel = month === 'all' ? 'Todos' : month;

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    const resumoRows = [
      { Indicador: 'Competência', Valor: periodLabel },
      { Indicador: 'Chamados', Valor: report.total },
      { Indicador: 'Resolvidos', Valor: report.resolvedCount },
      { Indicador: 'SLA (%)', Valor: `${report.slaPct}%` },
      { Indicador: 'TMR (h)', Valor: report.mttr },
      { Indicador: 'CSAT Médio', Valor: report.csatAvg },
      { Indicador: 'Avaliações', Valor: report.csatCount },
      { Indicador: 'Deflexões Wiki', Valor: report.deflectionsCount },
      { Indicador: 'Custo Total', Valor: report.costTotal }
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(resumoRows), 'Resumo');

    const ticketRows = scopedOrders.map(o => ({
      Codigo: o.code || '',
      Origem: o.origin || 'user',
      Titulo: o.title || '',
      Setor: o.sector || '',
      Categoria: o.category || '',
      Prioridade: o.priority || '',
      Status: o.status || '',
      Ativo: o.assetCode || '',
      Solicitante: o.requesterName || '',
      Tecnico: o.assignedTechnician || '',
      Abertura: o.openDate ? new Date(o.openDate).toLocaleString('pt-BR') : '',
      Conclusao: o.completionDate ? new Date(o.completionDate).toLocaleString('pt-BR') : '',
      Custo: Number(o.totalCost || 0),
      CSAT: o.csatRating || ''
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ticketRows), 'Chamados');

    const assetRows = report.topAssets.map(a => ({
      Codigo: a.code,
      Equipamento: a.name,
      Setor: a.sector,
      Chamados: a.count,
      Custo: a.cost,
      Vilao: a.count >= 3 ? 'Sim' : 'Não'
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(assetRows), 'Ativos');

    const csatRows = report.csatList.map(c => ({
      Protocolo: c.code,
      Assunto: c.title,
      Solicitante: c.requester,
      Nota: c.rating,
      Comentario: c.comment,
      Data: c.date ? new Date(c.date).toLocaleString('pt-BR') : ''
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(csatRows), 'CSAT');

    XLSX.writeFile(wb, `Relatorio_TI_${periodLabel}.xlsx`);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.setFillColor(49, 46, 129);
    doc.rect(0, 0, 210, 26, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('Nex-Ai CLINIC — Relatório Executivo de T.I.', 14, 12);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Competência: ${periodLabel}  |  Emissão: ${new Date().toLocaleString('pt-BR')}`, 14, 19);

    let y = 34;
    runAutoTable(doc, {
      startY: y,
      head: [['Chamados', 'Resolvidos', 'SLA', 'TMR', 'CSAT', 'Deflexões', 'Custo']],
      body: [[
        String(report.total),
        String(report.resolvedCount),
        `${report.slaPct}%`,
        `${report.mttr}h`,
        report.csatAvg === '—' ? '—' : `${report.csatAvg}/5 (${report.csatCount})`,
        String(report.deflectionsCount),
        formatCurrency(report.costTotal)
      ]],
      headStyles: { fillColor: [79, 70, 229], fontSize: 9 },
      styles: { fontSize: 9, halign: 'center' }
    });

    y = (doc.lastAutoTable?.finalY || y) + 10;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Chamados por Setor', 14, y);
    runAutoTable(doc, {
      startY: y + 3,
      head: [['Setor', 'Quantidade']],
      body: report.bySector.length ? report.bySector.map(s => [s.name, String(s.count)]) : [['Sem dados', '0']],
      headStyles: { fillColor: [51, 65, 85], fontSize: 9 },
      styles: { fontSize: 8.5 }
    });

    y = (doc.lastAutoTable?.finalY || y) + 10;
    doc.text('Chamados por Categoria', 14, y);
    runAutoTable(doc, {
      startY: y + 3,
      head: [['Categoria', 'Quantidade']],
      body: report.byCategory.length ? report.byCategory.map(c => [c.name, String(c.count)]) : [['Sem dados', '0']],
      headStyles: { fillColor: [51, 65, 85], fontSize: 9 },
      styles: { fontSize: 8.5 }
    });

    y = (doc.lastAutoTable?.finalY || y) + 10;
    if (report.topAssets.length > 0) {
      doc.text('Ativos com Mais Ocorrências', 14, y);
      runAutoTable(doc, {
        startY: y + 3,
        head: [['Código', 'Equipamento', 'Setor', 'Chamados', 'Custo']],
        body: report.topAssets.map(a => [a.code, a.name, a.sector, String(a.count), formatCurrency(a.cost)]),
        headStyles: { fillColor: [185, 28, 28], fontSize: 9 },
        styles: { fontSize: 8 }
      });
    }

    doc.save(`Relatorio_TI_${periodLabel}.pdf`);
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.iconBox}>
              <BarChart3 size={22} color="#0369a1" />
            </div>
            <div>
              <h2 style={styles.title}>Relatórios</h2>
              <p style={styles.subtitle}>Resumo executivo mensal de SLA, TMR, CSAT, deflexões e ativos</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <select value={month} onChange={(e) => setMonth(e.target.value)} style={styles.select}>
              <option value="all">Todos</option>
              {monthOptions.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <button type="button" onClick={handleExportExcel} style={styles.btnGreen}>
              <FileSpreadsheet size={15} /> Excel
            </button>
            <button type="button" onClick={handleExportPdf} style={styles.btnPrimary}>
              <FileText size={15} /> PDF
            </button>
            <button type="button" onClick={onClose} style={styles.closeBtn}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div style={styles.kpiGrid}>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Chamados</span>
            <span style={{ ...styles.kpiVal, color: '#4f46e5' }}>{report.total}</span>
            <span style={styles.kpiSub}>{report.resolvedCount} resolvidos</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>SLA</span>
            <span style={{ ...styles.kpiVal, color: '#10b981' }}>{report.slaPct}%</span>
            <span style={styles.kpiSub}>no prazo</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>TMR</span>
            <span style={{ ...styles.kpiVal, color: '#0284c7' }}>{report.mttr}h</span>
            <span style={styles.kpiSub}>tempo médio</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>CSAT</span>
            <span style={{ ...styles.kpiVal, color: '#d97706' }}>{report.csatAvg}</span>
            <span style={styles.kpiSub}>{report.csatCount} avaliações</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Deflexões</span>
            <span style={{ ...styles.kpiVal, color: '#059669' }}>{report.deflectionsCount}</span>
            <span style={styles.kpiSub}>via Wiki</span>
          </div>
          <div style={styles.kpiCard}>
            <span style={styles.kpiLabel}>Custo</span>
            <span style={{ ...styles.kpiVal, color: '#0f172a', fontSize: '18px' }}>{formatCurrency(report.costTotal)}</span>
            <span style={styles.kpiSub}>acumulado</span>
          </div>
        </div>

        {/* Breakdown grids */}
        <div style={styles.gridTwo}>
          <div style={styles.sectionCard}>
            <div style={styles.sectionTitle}>Setor</div>
            {report.bySector.length === 0 ? (
              <div style={styles.empty}>Sem registros.</div>
            ) : (
              report.bySector.map(s => (
                <div key={s.name} style={styles.barRow}>
                  <span style={styles.barLabel}>{s.name}</span>
                  <div style={styles.barTrack}>
                    <div style={{ ...styles.barFill, width: `${Math.round((s.count / Math.max(1, report.total)) * 100)}%` }} />
                  </div>
                  <span style={styles.barVal}>{s.count}</span>
                </div>
              ))
            )}
          </div>

          <div style={styles.sectionCard}>
            <div style={styles.sectionTitle}>Categoria</div>
            {report.byCategory.length === 0 ? (
              <div style={styles.empty}>Sem registros.</div>
            ) : (
              report.byCategory.map(c => (
                <div key={c.name} style={styles.barRow}>
                  <span style={styles.barLabel}>{c.name}</span>
                  <div style={styles.barTrack}>
                    <div style={{ ...styles.barFill, background: '#0284c7', width: `${Math.round((c.count / Math.max(1, report.total)) * 100)}%` }} />
                  </div>
                  <span style={styles.barVal}>{c.count}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Failing Assets */}
        <div style={styles.sectionCard}>
          <div style={{ ...styles.sectionTitle, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertTriangle size={14} color="#b91c1c" /> Ativos
          </div>
          {report.topAssets.length === 0 ? (
            <div style={styles.empty}>Nenhum chamado vinculado a ativos neste período.</div>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Patrimônio</th>
                  <th style={styles.th}>Equipamento</th>
                  <th style={styles.th}>Setor</th>
                  <th style={styles.th}>Chamados</th>
                  <th style={styles.th}>Custo</th>
                </tr>
              </thead>
              <tbody>
                {report.topAssets.map(a => (
                  <tr key={a.code}>
                    <td style={styles.td}><strong>{a.code}</strong></td>
                    <td style={styles.td}>
                      {a.name}{' '}
                      {a.count >= 3 && <span style={styles.villainBadge}>Vilão</span>}
                    </td>
                    <td style={styles.td}>{a.sector}</td>
                    <td style={styles.td}><strong>{a.count}</strong></td>
                    <td style={styles.td}>{formatCurrency(a.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* CSAT Comments */}
        {report.csatList.length > 0 && (
          <div style={styles.sectionCard}>
            <div style={{ ...styles.sectionTitle, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Star size={14} color="#d97706" /> Avaliações
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {report.csatList.slice(0, 8).map(c => (
                <div key={c.code} style={{ fontSize: '12px', color: '#334155', background: '#f8fafc', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <strong>{c.code}</strong> • <span style={{ color: '#d97706', fontWeight: 700 }}>⭐ {c.rating}/5</span> • {c.requester}
                  {c.comment ? <div style={{ color: '#475569', marginTop: '2px', fontStyle: 'italic' }}>"{c.comment}"</div> : null}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '16px'
  },
  modal: {
    background: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '940px',
    maxHeight: '90vh',
    overflowY: 'auto',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    borderBottom: '1px solid #f1f5f9',
    paddingBottom: '12px',
    flexWrap: 'wrap'
  },
  iconBox: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    background: '#e0f2fe',
    border: '1px solid #bae6fd',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' },
  subtitle: { margin: 0, fontSize: '12px', color: '#64748b' },
  closeBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' },
  select: {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '13px',
    background: '#ffffff'
  },
  btnGreen: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: '#059669',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
    gap: '10px'
  },
  kpiCard: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  kpiLabel: { fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' },
  kpiVal: { fontSize: '22px', fontWeight: 800 },
  kpiSub: { fontSize: '11px', color: '#94a3b8' },
  gridTwo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '12px'
  },
  sectionCard: {
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '12px 14px',
    background: '#ffffff'
  },
  sectionTitle: {
    fontSize: '12px',
    fontWeight: 800,
    color: '#1e293b',
    textTransform: 'uppercase',
    marginBottom: '10px',
    letterSpacing: '0.4px'
  },
  barRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '6px',
    fontSize: '12px'
  },
  barLabel: { width: '130px', color: '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  barTrack: { flex: 1, height: '8px', background: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' },
  barFill: { height: '100%', background: '#4f46e5', borderRadius: '999px' },
  barVal: { width: '28px', textAlign: 'right', fontWeight: 700, color: '#0f172a' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' },
  th: { textAlign: 'left', padding: '7px 8px', background: '#f8fafc', color: '#475569', borderBottom: '1px solid #e2e8f0' },
  td: { padding: '7px 8px', borderBottom: '1px solid #f1f5f9', color: '#334155' },
  villainBadge: {
    display: 'inline-block',
    background: '#fee2e2',
    color: '#b91c1c',
    border: '1px solid #fca5a5',
    borderRadius: '4px',
    padding: '1px 5px',
    fontSize: '10px',
    fontWeight: 800
  },
  empty: { fontSize: '12px', color: '#94a3b8', padding: '6px 0' }
};
