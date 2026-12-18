import React, { useState, useMemo } from 'react';
import {
  ClipboardCheck, Camera, Search, Printer, Eye, Trash2, Play, ShieldAlert, CheckCircle2
} from 'lucide-react';
import {
  MAINTENANCE_CHECKLIST_TEMPLATE_LIST,
  resolveChecklistTemplateForEquipment,
  getChecklistTemplateById
} from '../../data/maintenanceChecklistTemplates';
import { printMaintenanceChecklistA4 } from '../../utils/maintenanceChecklistPrint';

export default function MaintenanceChecklistsTab({
  equipments = [],
  serviceOrders = [],
  checklists = [],
  onStartChecklist,
  onOpenChecklist,
  onDeleteChecklist
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [templateFilter, setTemplateFilter] = useState('all');
  const [resultFilter, setResultFilter] = useState('all');
  const [selectedEqByTemplate, setSelectedEqByTemplate] = useState({});

  const equipmentsByTemplate = useMemo(() => {
    const map = {};
    MAINTENANCE_CHECKLIST_TEMPLATE_LIST.forEach((t) => { map[t.id] = []; });
    equipments.forEach((eq) => {
      if (eq.excludeAutoPreventive) return;
      const tpl = resolveChecklistTemplateForEquipment(eq);
      if (tpl && map[tpl.id]) {
        map[tpl.id].push(eq);
      }
    });
    return map;
  }, [equipments]);

  const openPreventivesByTemplate = useMemo(() => {
    const map = {};
    MAINTENANCE_CHECKLIST_TEMPLATE_LIST.forEach((t) => { map[t.id] = 0; });
    serviceOrders.forEach((os) => {
      if (String(os.type || '').toLowerCase() !== 'preventiva') return;
      if (os.status === 'Concluída' || os.status === 'Encerrada' || os.status === 'Cancelada') return;
      const eq = equipments.find((e) => e.id === os.equipmentId);
      const tplId = os.checklistTemplateId || resolveChecklistTemplateForEquipment(eq)?.id;
      if (tplId && map[tplId] !== undefined) {
        map[tplId] += 1;
      }
    });
    return map;
  }, [serviceOrders, equipments]);

  const filteredChecklists = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return checklists.filter((chk) => {
      const matchSearch = !q ||
        String(chk.equipmentName || '').toLowerCase().includes(q) ||
        String(chk.equipmentCode || '').toLowerCase().includes(q) ||
        String(chk.serviceOrderCode || '').toLowerCase().includes(q) ||
        String(chk.technicianName || '').toLowerCase().includes(q);
      const matchTpl = templateFilter === 'all' || chk.templateId === templateFilter;
      const isBad = String(chk.finalResult || '').toLowerCase().includes('não liberado');
      const matchRes = resultFilter === 'all' ||
        (resultFilter === 'liberado' && !isBad) ||
        (resultFilter === 'bloqueado' && isBad);
      return matchSearch && matchTpl && matchRes;
    });
  }, [checklists, searchTerm, templateFilter, resultFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Cards dos 4 Modelos Oficiais */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
        {MAINTENANCE_CHECKLIST_TEMPLATE_LIST.map((tpl) => {
          const list = equipmentsByTemplate[tpl.id] || [];
          const chosenId = selectedEqByTemplate[tpl.id] || (list[0]?.id || '');
          const chosenEq = list.find((e) => e.id === chosenId) || null;
          const openCount = openPreventivesByTemplate[tpl.id] || 0;

          return (
            <div key={tpl.id} style={styles.modelCard}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={styles.periodBadge}>{tpl.periodicityLabel}</span>
                  {tpl.photoRequired && (
                    <span style={styles.photoBadge}>
                      <Camera size={11} /> Foto
                    </span>
                  )}
                </div>
                <h3 style={{ margin: '0.45rem 0 0.2rem 0', fontSize: '0.96rem', fontWeight: 800, color: '#0f172a' }}>
                  {tpl.shortTitle}
                </h3>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>
                  {list.length} ativo(s) • {openCount} OS aberta(s)
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginTop: '0.65rem' }}>
                <select
                  value={chosenId}
                  onChange={(e) => setSelectedEqByTemplate((prev) => ({ ...prev, [tpl.id]: e.target.value }))}
                  style={styles.eqSelect}
                >
                  {list.length === 0 ? (
                    <option value="">Sem equipamento</option>
                  ) : (
                    list.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.code || eq.serialNumber || eq.id} — {eq.name}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  disabled={!chosenEq}
                  onClick={() => chosenEq && onStartChecklist(chosenEq, tpl.id)}
                  style={{
                    ...styles.startBtn,
                    opacity: chosenEq ? 1 : 0.5,
                    cursor: chosenEq ? 'pointer' : 'not-allowed'
                  }}
                >
                  <Play size={13} /> Iniciar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filtros + Histórico */}
      <div style={styles.listBox}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ClipboardCheck size={18} color="#0891b2" />
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
              Registros ({filteredChecklists.length})
            </h3>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={styles.searchWrap}>
              <Search size={14} color="#94a3b8" />
              <input
                type="text"
                placeholder="Buscar equipamento, OS, técnico..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={styles.searchInput}
              />
            </div>

            <select value={templateFilter} onChange={(e) => setTemplateFilter(e.target.value)} style={styles.filterSelect}>
              <option value="all">Modelo</option>
              {MAINTENANCE_CHECKLIST_TEMPLATE_LIST.map((t) => (
                <option key={t.id} value={t.id}>{t.shortTitle}</option>
              ))}
            </select>

            <select value={resultFilter} onChange={(e) => setResultFilter(e.target.value)} style={styles.filterSelect}>
              <option value="all">Resultado</option>
              <option value="liberado">Liberado</option>
              <option value="bloqueado">Bloqueado</option>
            </select>
          </div>
        </div>

        {filteredChecklists.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8', fontSize: '0.86rem' }}>
            Nenhum checklist preventivo preenchido encontrado.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Data</th>
                  <th style={styles.th}>Modelo</th>
                  <th style={styles.th}>Equipamento</th>
                  <th style={styles.th}>OS</th>
                  <th style={styles.th}>Técnico</th>
                  <th style={styles.th}>Fotos</th>
                  <th style={styles.th}>Resultado</th>
                  <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredChecklists.map((chk) => {
                  const isBlocked = String(chk.finalResult || '').toLowerCase().includes('não liberado');
                  const tpl = getChecklistTemplateById(chk.templateId);
                  return (
                    <tr key={chk.id} style={styles.tr}>
                      <td style={styles.td}>
                        {chk.inspectionDate ? new Date(`${String(chk.inspectionDate).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-'}
                      </td>
                      <td style={styles.td}>{tpl?.shortTitle || chk.templateTitle || '-'}</td>
                      <td style={styles.td}>
                        <strong>{chk.equipmentName}</strong>
                        {chk.equipmentCode ? <span style={{ color: '#64748b', marginLeft: '0.35rem', fontSize: '0.74rem' }}>({chk.equipmentCode})</span> : null}
                      </td>
                      <td style={styles.td}>{chk.serviceOrderCode || 'Avulsa'}</td>
                      <td style={styles.td}>{chk.technicianName || '-'}</td>
                      <td style={styles.td}>{Array.isArray(chk.photos) ? chk.photos.length : 0}</td>
                      <td style={styles.td}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: '0.18rem 0.5rem',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          backgroundColor: isBlocked ? '#fee2e2' : '#dcfce7',
                          color: isBlocked ? '#991b1b' : '#166534'
                        }}>
                          {isBlocked ? <ShieldAlert size={12} /> : <CheckCircle2 size={12} />}
                          {chk.finalResult || 'Liberado'}
                        </span>
                      </td>
                      <td style={{ ...styles.td, textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '0.3rem' }}>
                          <button type="button" onClick={() => onOpenChecklist(chk)} style={styles.iconBtn} title="Abrir checklist">
                            <Eye size={14} color="#0891b2" />
                          </button>
                          <button type="button" onClick={() => printMaintenanceChecklistA4(chk, tpl)} style={styles.iconBtn} title="Gerar PDF">
                            <Printer size={14} color="#334155" />
                          </button>
                          {onDeleteChecklist && (
                            <button type="button" onClick={() => onDeleteChecklist(chk)} style={styles.iconBtn} title="Excluir">
                              <Trash2 size={14} color="#dc2626" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  modelCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderTop: '4px solid #0891b2',
    borderRadius: '10px',
    padding: '0.85rem',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between'
  },
  periodBadge: {
    backgroundColor: '#ecfeff',
    color: '#0e7490',
    fontSize: '0.7rem',
    fontWeight: 800,
    padding: '0.15rem 0.5rem',
    borderRadius: '999px'
  },
  photoBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.22rem',
    backgroundColor: '#fef2f2',
    color: '#dc2626',
    fontSize: '0.7rem',
    fontWeight: 800,
    padding: '0.15rem 0.45rem',
    borderRadius: '999px'
  },
  eqSelect: {
    flex: 1,
    minWidth: 0,
    padding: '0.4rem 0.5rem',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    fontSize: '0.78rem',
    color: '#0f172a'
  },
  startBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.28rem',
    padding: '0.42rem 0.7rem',
    borderRadius: '7px',
    border: 'none',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    fontSize: '0.78rem',
    fontWeight: 700,
    flexShrink: 0
  },
  listBox: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '1rem'
  },
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0.35rem 0.65rem',
    backgroundColor: '#f8fafc'
  },
  searchInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: '0.8rem',
    width: '200px'
  },
  filterSelect: {
    padding: '0.38rem 0.6rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.8rem',
    color: '#0f172a'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  th: {
    textAlign: 'left',
    padding: '0.55rem 0.65rem',
    fontSize: '0.76rem',
    fontWeight: 700,
    color: '#475569',
    borderBottom: '2px solid #e2e8f0',
    backgroundColor: '#f8fafc'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9'
  },
  td: {
    padding: '0.5rem 0.65rem',
    fontSize: '0.8rem',
    color: '#1e293b'
  },
  iconBtn: {
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    borderRadius: '6px',
    padding: '0.28rem 0.42rem',
    cursor: 'pointer'
  }
};
