import React, { useState, useEffect } from 'react';
import { dbService } from '../../firebase';
import { 
  ClipboardList, 
  Search, 
  Eye, 
  Trash2, 
  X, 
  AlertTriangle, 
  Check, 
  AlertCircle,
  LayoutGrid,
  Table,
  Printer,
  RefreshCw,
  FileText,
  ExternalLink,
  Download
} from 'lucide-react';
import { generateSesmtHistoryPdf } from '../../utils/sesmtPdfGenerator';
import { normalizeEvidencePhotos } from './NonConformityEvidenceBox';
import { printTechnicalChecklistSheet } from './WeeklyTechnicalChecklist';
import { SUBSTATION_CHECKLIST_SECTIONS, GENERATOR_CHECKLIST_SECTIONS } from '../../data/sesmtConstants';

export default function SesmtHistory({
  epiData = [],
  copaData = [],
  wasteData = [],
  extinguisherData = [],
  hydrantData = [],
  substationData = [],
  generatorData = [],
  equipmentData = [],
  visibleTabs = null,
  onRefresh
}) {
  const [selectedType, setSelectedType] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedShift, setSelectedShift] = useState('ALL');
  const [selectedItem, setSelectedItem] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [generatingPdfId, setGeneratingPdfId] = useState(null);
  const [viewMode, setViewMode] = useState('cards');

  const handleGeneratePdf = async (record) => {
    if (!record) return;
    setGeneratingPdfId(record.id);
    try {
      await generateSesmtHistoryPdf(record);
    } catch (err) {
      console.error('Erro ao gerar PDF:', err);
      alert('Falha ao gerar PDF deste registro.');
    } finally {
      setGeneratingPdfId(null);
    }
  };

  useEffect(() => {
    if (window.innerWidth >= 1024) {
      setViewMode('table');
    } else {
      setViewMode('cards');
    }
    if (onRefresh) {
      onRefresh();
    }
  }, []);

  const activeExtinguishersCount = equipmentData.filter(e => (e.category || 'EXTINGUISHER') === 'EXTINGUISHER' && e.status === 'ATIVO').length;
  const activeHydrantsCount = equipmentData.filter(e => e.category === 'HYDRANT' && e.status === 'ATIVO').length;

  // Normalizar registros para listagem unificada
  const normalizedRecords = [
    ...wasteData.map(item => ({
      ...item,
      recordType: 'WASTE',
      typeLabel: 'Vistoria Resíduos',
      displayDate: item.date || '',
      displayTime: item.time || '',
      displaySector: item.sector || '-',
      displayShift: item.shift || '-',
      responsible: item.auditor || '-'
    })),
    ...epiData.map(item => ({
      ...item,
      recordType: 'EPI',
      typeLabel: 'Checklist Diário EPI',
      displayDate: item.date || '',
      displayTime: item.time || '',
      displaySector: item.sector || '-',
      displayShift: item.shift || '-',
      responsible: item.enfermeiro || item.tecnicoSeguranca || '-'
    })),
    ...copaData.map(item => ({
      ...item,
      recordType: 'COPA',
      typeLabel: 'Checklist Copa',
      displayDate: item.date || '',
      displayTime: item.time || '',
      displaySector: 'Copa',
      displayShift: item.shift || '-',
      responsible: item.nutricionista || item.tecnicoSeguranca || '-'
    })),
    ...extinguisherData.map(item => {
      const extCount = Array.isArray(item.items) && item.items.length > 0 ? item.items.length : activeExtinguishersCount;
      return {
        ...item,
        recordType: 'EXTINGUISHER',
        typeLabel: 'Inspeção Extintores',
        displayDate: item.date || '',
        displayTime: '-',
        displaySector: `Geral (${extCount} ${extCount === 1 ? 'Extintor' : 'Extintores'})`,
        displayShift: '-',
        responsible: item.inspectorName || '-'
      };
    }),
    ...hydrantData.map(item => {
      const hydCount = Array.isArray(item.items) && item.items.length > 0 ? item.items.length : activeHydrantsCount;
      return {
        ...item,
        recordType: 'HYDRANT',
        typeLabel: 'Inspeção Hidrantes',
        displayDate: item.date || '',
        displayTime: '-',
        displaySector: `Geral (${hydCount} ${hydCount === 1 ? 'Hidrante' : 'Hidrantes'})`,
        displayShift: '-',
        responsible: item.inspectorName || '-'
      };
    }),
    ...substationData.map(item => ({
      ...item,
      recordType: 'SUBSTATION',
      typeLabel: 'Subestação',
      displayDate: item.date || '',
      displayTime: item.startTime || '-',
      displaySector: item.equipment || 'Subestação de Energia',
      displayShift: item.period || 'Semanal',
      responsible: item.responsible || item.technician || '-'
    })),
    ...generatorData.map(item => ({
      ...item,
      recordType: 'GENERATOR',
      typeLabel: 'Geradores',
      displayDate: item.date || '',
      displayTime: item.startTime || '-',
      displaySector: item.equipmentCode || 'Gerador CNVN',
      displayShift: item.period || 'Semanal',
      responsible: item.responsible || item.technician || '-'
    }))
  ].sort((a, b) => {
    const keyA = (a.displayDate || '') + ' ' + (a.displayTime && a.displayTime !== '-' ? a.displayTime : '');
    const keyB = (b.displayDate || '') + ' ' + (b.displayTime && b.displayTime !== '-' ? b.displayTime : '');
    return keyB.localeCompare(keyA);
  });

  // Filtragem dos registros
  const filteredRecords = normalizedRecords.filter(item => {
    // Filtro por tipo
    if (selectedType !== 'ALL' && item.recordType !== selectedType) return false;

    // Filtro por turno
    if (selectedShift !== 'ALL' && item.displayShift && item.displayShift !== '-' && item.displayShift !== selectedShift) return false;

    // Filtro por data
    if (startDate && item.displayDate < startDate) return false;
    if (endDate && item.displayDate > endDate) return false;

    // Filtro por termo de busca
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchSector = (item.displaySector || '').toLowerCase().includes(term);
      const matchResp = (item.responsible || '').toLowerCase().includes(term);
      const matchType = (item.typeLabel || '').toLowerCase().includes(term);
      const matchDate = (item.displayDate || '').includes(term);
      if (!matchSector && !matchResp && !matchType && !matchDate) return false;
    }

    return true;
  });

  const handleDelete = async (record) => {
    if (!window.confirm(`Deseja realmente excluir este registro de ${record.typeLabel} do dia ${record.displayDate}?`)) {
      return;
    }
    setDeletingId(record.id);
    try {
      if (record.recordType === 'EPI') {
        await dbService.deleteEpiInspection(record.id);
      } else if (record.recordType === 'COPA') {
        await dbService.deleteCopaInspection(record.id);
      } else if (record.recordType === 'WASTE') {
        await dbService.deleteWasteInspection(record.id);
      } else if (record.recordType === 'EXTINGUISHER') {
        await dbService.deleteFireExtinguisherInspection(record.id);
      } else if (record.recordType === 'HYDRANT') {
        await dbService.deleteFireHydrantInspection(record.id);
      } else if (record.recordType === 'SUBSTATION') {
        await dbService.deleteSubstationInspection(record.id);
      } else if (record.recordType === 'GENERATOR') {
        await dbService.deleteGeneratorInspection(record.id);
      }
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Erro ao excluir registro:', err);
      alert('Erro ao excluir registro.');
    } finally {
      setDeletingId(null);
    }
  };

  const getTypeBadgeStyle = (type) => {
    switch (type) {
      case 'WASTE':
        return { backgroundColor: '#ecfdf5', color: '#059669', borderColor: '#a7f3d0' };
      case 'EPI':
        return { backgroundColor: '#ecfeff', color: '#0891b2', borderColor: '#a5f3fc' };
      case 'COPA':
        return { backgroundColor: '#fef3c7', color: '#b45309', borderColor: '#fde68a' };
      case 'EXTINGUISHER':
        return { backgroundColor: '#fffbeb', color: '#b45309', borderColor: '#fde68a' };
      case 'HYDRANT':
        return { backgroundColor: '#f0fdf4', color: '#15803d', borderColor: '#bbf7d0' };
      case 'SUBSTATION':
        return { backgroundColor: '#e0f2fe', color: '#0369a1', borderColor: '#bae6fd' };
      case 'GENERATOR':
        return { backgroundColor: '#ffedd5', color: '#c2410c', borderColor: '#fed7aa' };
      default:
        return { backgroundColor: '#f1f5f9', color: '#475569', borderColor: '#cbd5e1' };
    }
  };

  const handlePrintOfficialSheet = (record) => {
    if (!record) return;
    if (record.recordType === 'SUBSTATION') {
      printTechnicalChecklistSheet(record, 'substation');
      return;
    }
    if (record.recordType === 'GENERATOR') {
      printTechnicalChecklistSheet(record, 'generator');
      return;
    }
    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (!printWindow) {
      alert('Por favor, permita popups para imprimir o formulário oficial.');
      return;
    }

    if (record.recordType === 'WASTE') {
      const formattedDate = record.displayDate ? record.displayDate.split('-').reverse().join('/') : '-';
      const isConform = record.status === 'CONFORME';
      const statusLabel = isConform ? 'CONFORME (APROVADO)' : 'NÃO CONFORME (DESVIOS IDENTIFICADOS)';
      const deviationsList = (record.deviations || []).map(d => `<li style="margin-bottom: 4px;">${d}</li>`).join('') || '<li>Nenhum desvio registrado</li>';

      const wasteHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Vistoria de Resíduos - ${formattedDate}</title>
          <style>
            @page { size: A4 portrait; margin: 12mm 15mm; }
            body { font-family: Arial, Helvetica, sans-serif; color: #000; margin: 0; padding: 10px; }
            .header-box { text-align: center; border: 2px solid #000; padding: 10px; margin-bottom: 12px; }
            .header-title { font-size: 14px; font-weight: bold; text-transform: uppercase; margin: 0; }
            .meta-box { border: 1px solid #000; padding: 8px 12px; margin-bottom: 12px; font-size: 11px; line-height: 1.6; }
            .meta-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
            .result-box { border: 2px solid ${isConform ? '#166534' : '#991b1b'}; background-color: ${isConform ? '#f0fdf4' : '#fef2f2'}; padding: 10px 14px; margin-bottom: 12px; font-size: 12px; }
            .section-box { border: 1px solid #000; padding: 10px; margin-bottom: 12px; }
            .section-title { font-size: 11px; font-weight: bold; text-transform: uppercase; margin-bottom: 6px; }
            .evidence-img { max-width: 100%; max-height: 280px; border: 1px solid #999; margin-top: 6px; display: block; }
            .resp-box { border: 1px solid #000; padding: 10px; margin-top: 10px; }
            .sig-img { max-height: 50px; object-fit: contain; margin-top: 4px; }
          </style>
        </head>
        <body>
          <div class="header-box">
            <div class="header-title">VISTORIA TÉCNICA DE RESÍDUOS INFECTANTES (PGRSS / RDC 222)</div>
            <div style="font-size: 11px; margin-top: 4px; color: #333;">NEX-AI CLINIC • MÓDULO SESMT</div>
          </div>

          <div class="meta-box">
            <div class="meta-row">
              <div><strong>DATA:</strong> ${formattedDate}</div>
              <div><strong>HORÁRIO:</strong> ${record.displayTime || '-'}</div>
              <div><strong>TURNO:</strong> ${record.displayShift || '-'}</div>
            </div>
            <div style="margin-top: 4px;">
              <strong>SETOR:</strong> ${record.displaySector || '-'}
            </div>
          </div>

          <div class="result-box">
            <strong>RESULTADO DA INSPEÇÃO:</strong> ${statusLabel}
          </div>

          ${!isConform ? `
            <div class="section-box">
              <div class="section-title">Desvios Identificados (RDC 222 / NR-32)</div>
              <ul style="margin: 0; padding-left: 18px; font-size: 11px;">
                ${deviationsList}
              </ul>
            </div>
            ${record.immediateAction ? `
              <div class="section-box">
                <div class="section-title">Ação Imediata Adotada</div>
                <div style="font-size: 11px;">${record.immediateAction}</div>
              </div>
            ` : ''}
            ${(() => {
              const ncItemsWithPhoto = (record.items || []).filter(it => it.photo);
              if (ncItemsWithPhoto.length > 0) {
                return `
                  <div class="section-box">
                    <div class="section-title">Evidências Fotográficas por Item Reprovado</div>
                    <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px;">
                      ${ncItemsWithPhoto.map(it => `
                        <div style="flex: 1; min-width: 180px; border: 1px solid #ddd; padding: 6px; border-radius: 4px; background: #fff;">
                          <div style="font-size: 10px; font-weight: bold; color: #b91c1c; margin-bottom: 4px;">❌ ${it.label}</div>
                          <img src="${it.photo}" class="evidence-img" alt="${it.label}" style="max-height: 160px; object-fit: contain;" />
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
              } else if (record.photo) {
                return `
                  <div class="section-box">
                    <div class="section-title">Evidência Fotográfica Registrada no Tablet</div>
                    <img src="${record.photo}" class="evidence-img" alt="Evidência Fotográfica" />
                  </div>
                `;
              }
              return '';
            })()}
            ${(record.email1 || record.email2) ? `
              <div class="section-box">
                <div class="section-title">Notificações Emitidas por E-mail</div>
                <div style="font-size: 11px;">${[record.email1, record.email2].filter(Boolean).join('; ')}</div>
              </div>
            ` : ''}
          ` : ''}

          <div class="resp-box">
            <div style="font-size: 10px; color: #333;">Auditor / Técnico de Segurança:</div>
            <div style="font-size: 12px; font-weight: bold; margin-top: 2px;">${record.responsible || '-'}</div>
            ${record.signature ? `<img src="${record.signature}" class="sig-img" alt="Assinatura" />` : ''}
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 300);
            };
          </script>
        </body>
        </html>
      `;

      printWindow.document.open();
      printWindow.document.write(wasteHtml);
      printWindow.document.close();
      return;
    }

    const isCopa = record.recordType === 'COPA';
    const isEpi = record.recordType === 'EPI';

    const epiLabels = {
      uso_epi: 'Uso adequado do EPI',
      higienizacao: 'Higienização das mãos',
      descarte: 'Descarte de resíduos',
      conservacao: 'Conservação e armazenamento de EPI',
      limpeza_ralos: 'Condições e limpeza dos ralos',
      ausencia_adornos: 'Ausência de adornos durante as atividades',
      uso_cilios: 'Uso adequado de cílios, sem comprometer as condições de higiene e segurança',
      bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
      produtos_quimicos: 'Produtos químicos identificados e armazenados corretamente',
      fds_quimicos: 'FDS disponíveis para os produtos químicos aplicáveis',
      condicoes_unhas: 'Condições e comprimento das unhas, conforme os requisitos de higiene'
    };

    const copaLabels = {
      uso_epi: 'Uso adequado do EPI',
      higienizacao: 'Higienização das mãos',
      descarte: 'Descarte de resíduos',
      conservacao: 'Conservação e armazenamento de EPI',
      ausencia_adornos: 'Ausência de adornos durante as atividades',
      bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
      condicoes_unhas: 'Condições e comprimento das unhas, conforme os requisitos de higiene'
    };

    const activeLabels = isCopa ? copaLabels : epiLabels;
    const formattedDate = record.displayDate ? record.displayDate.split('-').reverse().join('/') : '-';

    let tableRows = '';
    if (isEpi || isCopa) {
      Object.keys(activeLabels).forEach(key => {
        const item = (record.evaluations && record.evaluations[key]) || { status: 'NA', observation: '' };
        const isC = item.status === 'C' ? 'X' : '';
        const isNC = item.status === 'NC' ? 'X' : '';
        const isNA = item.status === 'NA' ? 'X' : '';
        tableRows += `
          <tr>
            <td style="padding: 6px 10px; border: 1px solid #000; font-size: 11px;">${activeLabels[key]}</td>
            <td style="padding: 6px 4px; border: 1px solid #000; text-align: center; font-weight: bold; width: 35px; font-size: 12px;">${isC}</td>
            <td style="padding: 6px 4px; border: 1px solid #000; text-align: center; font-weight: bold; width: 35px; font-size: 12px;">${isNC}</td>
            <td style="padding: 6px 4px; border: 1px solid #000; text-align: center; font-weight: bold; width: 35px; font-size: 12px;">${isNA}</td>
            <td style="padding: 6px 10px; border: 1px solid #000; font-size: 11px;">${item.observation || ''}</td>
          </tr>
        `;
      });
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${isCopa ? 'Checklist Copa' : 'Checklist EPI'} - ${formattedDate}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm 15mm; }
          body { font-family: Arial, Helvetica, sans-serif; color: #000; margin: 0; padding: 10px; }
          .header-box { text-align: center; border: 2px solid #000; padding: 10px; margin-bottom: 12px; }
          .header-title { font-size: 14px; font-weight: bold; text-transform: uppercase; margin: 0; }
          .meta-box { border: 1px solid #000; padding: 8px 12px; margin-bottom: 12px; font-size: 11px; line-height: 1.6; }
          .meta-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
          th { background-color: #f2f2f2; border: 1px solid #000; padding: 6px 8px; font-size: 11px; text-align: left; }
          .resp-box { border: 1px solid #000; padding: 10px; margin-top: 10px; }
          .resp-title { font-size: 11px; font-weight: bold; margin-bottom: 8px; text-transform: uppercase; }
          .resp-grid { display: flex; gap: 20px; justify-content: space-between; }
          .resp-col { flex: 1; border: 1px dashed #999; padding: 8px; min-height: 70px; display: flex; flex-direction: column; justify-content: space-between; }
          .resp-label { font-size: 10px; color: #333; }
          .resp-val { font-size: 11px; font-weight: bold; margin-top: 2px; }
          .sig-img { max-height: 50px; object-fit: contain; margin-top: 4px; }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="header-title">CHECKLIST DE VERIFICAÇÃO DIÁRIA DE EPI E SEGURANÇA</div>
          <div style="font-size: 11px; margin-top: 4px; color: #333;">NEX-AI CLINIC • MÓDULO SESMT</div>
        </div>

        <div class="meta-box">
          <div class="meta-row">
            <div><strong>DATA:</strong> ${formattedDate}</div>
            <div><strong>Horário:</strong> ${record.displayTime || '-'}</div>
            <div><strong>Turno:</strong> ${record.displayShift || '-'}</div>
          </div>
          <div style="margin-top: 4px;">
            <strong>SETOR:</strong> ${record.displaySector || (isCopa ? 'Copa' : '-')}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>DESCRIÇÃO</th>
              <th style="text-align: center; width: 35px;">C</th>
              <th style="text-align: center; width: 35px;">NC</th>
              <th style="text-align: center; width: 35px;">NA</th>
              <th>OBSERVAÇÕES</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>

        <div class="resp-box">
          <div class="resp-title">RESPONSÁVEIS</div>
          <div class="resp-grid">
            <div class="resp-col">
              <div>
                <div class="resp-label">${isCopa ? 'Nutricionista Responsável:' : 'Enfermeiro(a) Responsável:'}</div>
                <div class="resp-val">${(isCopa ? record.nutricionista : record.enfermeiro) || '-'}</div>
              </div>
            </div>
            <div class="resp-col">
              <div>
                <div class="resp-label">Técnica de Segurança do Trabalho:</div>
                <div class="resp-val">${record.tecnicoSeguranca || '-'}</div>
              </div>
              ${record.signature ? `<img src="${record.signature}" class="sig-img" alt="Assinatura Digital" />` : ''}
            </div>
          </div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <div>
          <h2 style={styles.cardTitle}>Histórico de Registros e Auditorias</h2>
          <p style={styles.cardSubtitle}>Consulte, visualize detalhes e gerencie todas as inspeções salvas no sistema</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={styles.viewToggleGroup}>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              style={{ ...styles.viewToggleBtn, ...(viewMode === 'cards' ? styles.viewToggleBtnActive : {}) }}
              title="Modo Cartões (ideal para celular e tablet)"
            >
              <LayoutGrid size={15} /> Cartões
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{ ...styles.viewToggleBtn, ...(viewMode === 'table' ? styles.viewToggleBtnActive : {}) }}
              title="Modo Tabela (ideal para computador)"
            >
              <Table size={15} /> Tabela
            </button>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                fontSize: '0.8rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
              title="Recarregar registros"
            >
              <RefreshCw size={14} color="#0891b2" /> Atualizar
            </button>
          )}

          <div style={styles.recordCounter}>
            <ClipboardList size={18} color="#0891b2" />
            <span>{filteredRecords.length} registro(s)</span>
          </div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div style={styles.filterBar}>
        <div style={styles.typeTabs}>
          <button 
            style={{ ...styles.typeTab, ...(selectedType === 'ALL' ? styles.typeTabActive : {}) }}
            onClick={() => setSelectedType('ALL')}
          >
            Todos ({normalizedRecords.length})
          </button>
          <button 
            style={{ ...styles.typeTab, ...(selectedType === 'EPI' ? styles.typeTabActive : {}) }}
            onClick={() => setSelectedType('EPI')}
          >
            EPI ({epiData.length})
          </button>
          {(!visibleTabs || visibleTabs.copa !== false) && (
            <button 
              style={{ ...styles.typeTab, ...(selectedType === 'COPA' ? styles.typeTabActive : {}) }}
              onClick={() => setSelectedType('COPA')}
            >
              Copa ({copaData.length})
            </button>
          )}
          <button 
            style={{ ...styles.typeTab, ...(selectedType === 'WASTE' ? styles.typeTabActive : {}) }}
            onClick={() => setSelectedType('WASTE')}
          >
            Resíduos ({wasteData.length})
          </button>
          <button 
            style={{ ...styles.typeTab, ...(selectedType === 'EXTINGUISHER' ? styles.typeTabActive : {}) }}
            onClick={() => setSelectedType('EXTINGUISHER')}
          >
            Extintores ({extinguisherData.length})
          </button>
          <button 
            style={{ ...styles.typeTab, ...(selectedType === 'HYDRANT' ? styles.typeTabActive : {}) }}
            onClick={() => setSelectedType('HYDRANT')}
          >
            Hidrantes ({hydrantData.length})
          </button>
          <button 
            style={{ ...styles.typeTab, ...(selectedType === 'SUBSTATION' ? styles.typeTabActive : {}) }}
            onClick={() => setSelectedType('SUBSTATION')}
          >
            Subestação ({substationData.length})
          </button>
          <button 
            style={{ ...styles.typeTab, ...(selectedType === 'GENERATOR' ? styles.typeTabActive : {}) }}
            onClick={() => setSelectedType('GENERATOR')}
          >
            Geradores ({generatorData.length})
          </button>
        </div>

        <div style={styles.filterInputs}>
          <div style={styles.searchBox}>
            <Search size={16} color="#94a3b8" />
            <input 
              type="text" 
              placeholder="Buscar por setor, responsável..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
          </div>

          <div style={styles.dateInputs}>
            <div style={styles.dateField}>
              <span style={styles.dateLabel}>De:</span>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={styles.dateInput}
              />
            </div>
            <div style={styles.dateField}>
              <span style={styles.dateLabel}>Até:</span>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={styles.dateInput}
              />
            </div>
          </div>

          {selectedType === 'EPI' && (
            <select 
              value={selectedShift}
              onChange={(e) => setSelectedShift(e.target.value)}
              style={styles.selectFilter}
            >
              <option value="ALL">Todos os Turnos</option>
              <option value="1º Turno (Manhã)">1º Turno (Manhã)</option>
              <option value="2º Turno (Tarde)">2º Turno (Tarde)</option>
              <option value="3º Turno (Noite)">3º Turno (Noite)</option>
            </select>
          )}

          {(searchTerm || startDate || endDate || selectedShift !== 'ALL') && (
            <button 
              onClick={() => { setSearchTerm(''); setStartDate(''); setEndDate(''); setSelectedShift('ALL'); }}
              style={styles.clearBtn}
              title="Limpar filtros"
            >
              <X size={14} /> Limpar
            </button>
          )}
        </div>
      </div>

      {/* 1. Modo Cartões (Otimizado para Celular e Tablet) */}
      {viewMode === 'cards' && (
        <div style={styles.historyCardsGrid}>
          {filteredRecords.length === 0 ? (
            <div style={styles.emptyCardBox}>
              <AlertCircle size={32} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
              <p style={{ margin: 0, fontWeight: '600', color: '#64748b' }}>Nenhum registro encontrado</p>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Tente alterar os filtros ou preencha um formulário para começar.</span>
            </div>
          ) : (
            filteredRecords.map((record) => {
              const badgeStyle = getTypeBadgeStyle(record.recordType);

              let summaryElement = null;
              if (record.recordType === 'EPI' || record.recordType === 'COPA') {
                const evals = Object.values(record.evaluations || {});
                const ncCount = evals.filter(e => e?.status === 'NC').length;
                summaryElement = ncCount === 0 ? (
                  <span style={styles.conformBadge}><Check size={12} /> 100% Conforme</span>
                ) : (
                  <span style={styles.ncBadge}><AlertTriangle size={12} /> {ncCount} Não Conforme(s)</span>
                );
              } else if (record.recordType === 'WASTE') {
                summaryElement = record.status === 'CONFORME' ? (
                  <span style={styles.conformBadge}><Check size={12} /> Conforme</span>
                ) : (
                  <span style={styles.ncBadge}><AlertTriangle size={12} /> {(record.deviations || []).length || 1} Desvio(s)</span>
                );
              } else if (record.recordType === 'EXTINGUISHER') {
                const items = record.items || [];
                let ncCount = 0;
                items.forEach(it => {
                  Object.values(it.evaluations || {}).forEach(v => {
                    if (v === 'NC') ncCount++;
                  });
                });
                summaryElement = ncCount === 0 ? (
                  <span style={styles.conformBadge}><Check size={12} /> {items.length} Conformes</span>
                ) : (
                  <span style={styles.ncBadge}><AlertTriangle size={12} /> {ncCount} NC ({items.length} Extintores)</span>
                );
              } else if (record.recordType === 'HYDRANT') {
                const total = (record.items || []).length;
                summaryElement = <span style={styles.neutralBadge}>{total} Hidrantes Inspecionados</span>;
              } else if (record.recordType === 'SUBSTATION' || record.recordType === 'GENERATOR') {
                const evals = Object.values(record.evaluations || {});
                const ncCount = evals.filter(e => e?.status === 'NC').length;
                summaryElement = ncCount === 0 ? (
                  <span style={styles.conformBadge}><Check size={12} /> 100% Conforme</span>
                ) : (
                  <span style={styles.ncBadge}><AlertTriangle size={12} /> {ncCount} N/C</span>
                );
              }

              return (
                <div key={record.id} style={styles.historyCard}>
                  <div style={styles.historyCardTop}>
                    <span style={{ ...styles.badge, ...badgeStyle }}>
                      {record.typeLabel}
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#0f172a' }}>
                      {record.displayDate ? record.displayDate.split('-').reverse().join('/') : '-'}
                      {record.displayTime && record.displayTime !== '-' && ` às ${record.displayTime}`}
                    </span>
                  </div>

                  <div style={styles.historyCardInfo}>
                    <div style={styles.infoRow}>
                      <span style={styles.infoKey}>Setor:</span>
                      <span style={styles.infoVal}>{record.displaySector}</span>
                    </div>
                    {record.displayShift && record.displayShift !== '-' && (
                      <div style={styles.infoRow}>
                        <span style={styles.infoKey}>Turno:</span>
                        <span style={styles.infoVal}>{record.displayShift}</span>
                      </div>
                    )}
                    <div style={styles.infoRow}>
                      <span style={styles.infoKey}>Responsável:</span>
                      <span style={styles.infoVal}>{record.responsible}</span>
                    </div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoKey}>Status:</span>
                      <div>{summaryElement}</div>
                    </div>
                  </div>

                  <div style={styles.historyCardActions}>
                    <button 
                      style={styles.iconBtnPrimary} 
                      onClick={() => setSelectedItem(record)}
                      title="Detalhes"
                      aria-label="Detalhes"
                    >
                      <Eye size={15} />
                    </button>
                    <button 
                      style={styles.iconBtnPdf} 
                      onClick={() => handleGeneratePdf(record)}
                      disabled={generatingPdfId === record.id}
                      title="PDF"
                      aria-label="PDF"
                    >
                      <FileText size={15} />
                    </button>
                    {(record.recordType === 'EPI' || record.recordType === 'COPA' || record.recordType === 'SUBSTATION' || record.recordType === 'GENERATOR') && (
                      <button 
                        style={styles.iconBtnPrint} 
                        onClick={() => handlePrintOfficialSheet(record)}
                        title="Imprimir"
                        aria-label="Imprimir"
                      >
                        <Printer size={15} />
                      </button>
                    )}
                    <button 
                      style={styles.iconBtnDelete}
                      disabled={deletingId === record.id}
                      onClick={() => handleDelete(record)}
                      title="Excluir"
                      aria-label="Excluir"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 2. Modo Tabela Clássica (Desktop) */}
      {viewMode === 'table' && (
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead style={styles.tableHead}>
              <tr>
                <th style={styles.th}>Data</th>
                <th style={styles.th}>Tipo</th>
                <th style={styles.th}>Setor</th>
                <th style={styles.th}>Turno</th>
                <th style={styles.th}>Responsável</th>
                <th style={styles.th}>Status</th>
                <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} style={styles.emptyTd}>
                    <AlertCircle size={32} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
                    <p style={{ margin: 0, fontWeight: '600', color: '#64748b' }}>Nenhum registro encontrado</p>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Tente alterar os filtros ou preencha um formulário para começar.</span>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => {
                  const badgeStyle = getTypeBadgeStyle(record.recordType);

                  let summaryElement = null;
                  if (record.recordType === 'EPI' || record.recordType === 'COPA') {
                    const evals = Object.values(record.evaluations || {});
                    const ncCount = evals.filter(e => e?.status === 'NC').length;
                    summaryElement = ncCount === 0 ? (
                      <span style={styles.conformBadge}><Check size={12} /> 100% Conforme</span>
                    ) : (
                      <span style={styles.ncBadge}><AlertTriangle size={12} /> {ncCount} Não Conforme(s)</span>
                    );
                  } else if (record.recordType === 'WASTE') {
                    summaryElement = record.status === 'CONFORME' ? (
                      <span style={styles.conformBadge}><Check size={12} /> Conforme</span>
                    ) : (
                      <span style={styles.ncBadge}><AlertTriangle size={12} /> {(record.deviations || []).length || 1} Desvio(s)</span>
                    );
                  } else if (record.recordType === 'EXTINGUISHER') {
                    const items = record.items || [];
                    let ncCount = 0;
                    items.forEach(it => {
                      Object.values(it.evaluations || {}).forEach(v => {
                        if (v === 'NC') ncCount++;
                      });
                    });
                    summaryElement = ncCount === 0 ? (
                      <span style={styles.conformBadge}><Check size={12} /> {items.length} Conformes</span>
                    ) : (
                      <span style={styles.ncBadge}><AlertTriangle size={12} /> {ncCount} NC ({items.length} Extintores)</span>
                    );
                  } else if (record.recordType === 'HYDRANT') {
                    const total = (record.items || []).length;
                    summaryElement = <span style={styles.neutralBadge}>{total} Hidrantes Inspecionados</span>;
                  } else if (record.recordType === 'SUBSTATION' || record.recordType === 'GENERATOR') {
                    const evals = Object.values(record.evaluations || {});
                    const ncCount = evals.filter(e => e?.status === 'NC').length;
                    summaryElement = ncCount === 0 ? (
                      <span style={styles.conformBadge}><Check size={12} /> 100% Conforme</span>
                    ) : (
                      <span style={styles.ncBadge}><AlertTriangle size={12} /> {ncCount} N/C</span>
                    );
                  }

                  return (
                    <tr key={record.id} style={styles.tr}>
                      <td style={{ ...styles.td, fontWeight: '600' }}>
                        {record.displayDate ? record.displayDate.split('-').reverse().join('/') : '-'}
                        {record.displayTime && record.displayTime !== '-' && (
                          <span style={styles.timeTag}> {record.displayTime}</span>
                        )}
                      </td>
                      <td style={styles.td}>
                        <span style={{ ...styles.badge, ...badgeStyle }}>
                          {record.typeLabel}
                        </span>
                      </td>
                      <td style={{ ...styles.td, fontWeight: '500' }}>{record.displaySector}</td>
                      <td style={styles.td}>{record.displayShift}</td>
                      <td style={styles.td}>{record.responsible}</td>
                      <td style={styles.td}>{summaryElement}</td>
                      <td style={{ ...styles.td, textAlign: 'center' }}>
                        <div style={styles.actionsBox}>
                          <button 
                            style={styles.iconBtnPrimary} 
                            onClick={() => setSelectedItem(record)}
                            title="Detalhes"
                            aria-label="Detalhes"
                          >
                            <Eye size={15} />
                          </button>
                          <button 
                            style={styles.iconBtnPdf} 
                            onClick={() => handleGeneratePdf(record)}
                            disabled={generatingPdfId === record.id}
                            title="PDF"
                            aria-label="PDF"
                          >
                            <FileText size={15} />
                          </button>
                          {(record.recordType === 'EPI' || record.recordType === 'COPA' || record.recordType === 'SUBSTATION' || record.recordType === 'GENERATOR') && (
                            <button 
                              style={styles.iconBtnPrint} 
                              onClick={() => handlePrintOfficialSheet(record)}
                              title="Imprimir"
                              aria-label="Imprimir"
                            >
                              <Printer size={15} />
                            </button>
                          )}
                          <button 
                            style={styles.iconBtnDelete}
                            disabled={deletingId === record.id}
                            onClick={() => handleDelete(record)}
                            title="Excluir"
                            aria-label="Excluir"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de Detalhes da Inspeção */}
      {selectedItem && (
        <div style={styles.modalOverlay} onClick={() => setSelectedItem(null)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ ...styles.headerIcon, ...getTypeBadgeStyle(selectedItem.recordType) }}>
                  <ClipboardList size={22} />
                </div>
                <div>
                  <h3 style={styles.modalTitle}>Detalhes da Inspeção - {selectedItem.typeLabel}</h3>
                  <p style={styles.modalSubtitle}>Data: {selectedItem.displayDate.split('-').reverse().join('/')} {selectedItem.displayTime !== '-' ? `às ${selectedItem.displayTime}` : ''}</p>
                </div>
              </div>
              <button style={styles.closeBtn} onClick={() => setSelectedItem(null)}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.modalBody}>
              {/* Meta Info Grid */}
              <div style={styles.metaGrid}>
                <div style={styles.metaItem}>
                  <span style={styles.metaLabel}>Data</span>
                  <span style={styles.metaVal}>{selectedItem.displayDate.split('-').reverse().join('/')}</span>
                </div>
                {selectedItem.recordType === 'EPI' && (
                  <>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Horário</span>
                      <span style={styles.metaVal}>{selectedItem.displayTime || '-'}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Turno</span>
                      <span style={styles.metaVal}>{selectedItem.displayShift || '-'}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Setor</span>
                      <span style={styles.metaVal}>{selectedItem.displaySector || '-'}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Enfermeiro</span>
                      <span style={styles.metaVal}>{selectedItem.enfermeiro || '-'}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Técnico</span>
                      <span style={styles.metaVal}>{selectedItem.tecnicoSeguranca || '-'}</span>
                    </div>
                  </>
                )}
                {selectedItem.recordType === 'COPA' && (
                  <>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Horário</span>
                      <span style={styles.metaVal}>{selectedItem.displayTime || '-'}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Turno</span>
                      <span style={styles.metaVal}>{selectedItem.displayShift || '-'}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Setor</span>
                      <span style={styles.metaVal}>Copa</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Nutricionista</span>
                      <span style={styles.metaVal}>{selectedItem.nutricionista || '-'}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>Técnico</span>
                      <span style={styles.metaVal}>{selectedItem.tecnicoSeguranca || '-'}</span>
                    </div>
                  </>
                )}
                {(selectedItem.recordType === 'EXTINGUISHER' || selectedItem.recordType === 'HYDRANT') && (
                  <div style={styles.metaItem}>
                    <span style={styles.metaLabel}>Inspetor</span>
                    <span style={styles.metaVal}>{selectedItem.inspectorName || '-'}</span>
                  </div>
                )}
              </div>

              {/* Conteúdo de EPI */}
              {selectedItem.recordType === 'EPI' && (
                <div style={{ marginTop: '1.5rem' }}>
                  <h4 style={styles.sectionTitle}>Avaliações dos Itens de EPI e Segurança</h4>
                  <table style={styles.innerTable}>
                    <thead>
                      <tr>
                        <th style={styles.innerTh}>Item de Verificação</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center', width: '150px' }}>Status</th>
                        <th style={styles.innerTh}>Observações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(selectedItem.evaluations || {}).map(([key, item]) => {
                        const labels = {
                          uso_epi: 'Uso adequado do EPI',
                          higienizacao: 'Higienização das mãos',
                          descarte: 'Descarte de resíduos',
                          conservacao: 'Conservação e armazenamento de EPI',
                          limpeza_ralos: 'Condições e limpeza dos ralos',
                          ausencia_adornos: 'Ausência de adornos durante as atividades',
                          uso_cilios: 'Uso adequado de cílios, sem comprometer as condições de higiene e segurança',
                          bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
                          produtos_quimicos: 'Produtos químicos identificados e armazenados corretamente',
                          fds_quimicos: 'FDS disponíveis para os produtos químicos aplicáveis',
                          condicoes_unhas: 'Condições e comprimento das unhas, conforme os requisitos de higiene'
                        };
                        const statusColors = {
                          C: { bg: '#f0fdf4', color: '#166534', label: 'Conforme (C)' },
                          NC: { bg: '#fef2f2', color: '#991b1b', label: 'Não Conforme (NC)' },
                          NA: { bg: '#f1f5f9', color: '#475569', label: 'Não Avaliado (NA)' }
                        };
                        const s = statusColors[item.status] || statusColors.NA;
                        return (
                          <tr key={key} style={styles.innerTr}>
                            <td style={styles.innerTd}><strong>{labels[key] || key}</strong></td>
                            <td style={{ ...styles.innerTd, textAlign: 'center' }}>
                              <span style={{ ...styles.statusBadge, backgroundColor: s.bg, color: s.color }}>
                                {s.label}
                              </span>
                            </td>
                            <td style={styles.innerTd}>{item.observation || <span style={{ color: '#94a3b8' }}>-</span>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Evidências (até 5 fotos + vídeo) por Item de EPI */}
                  {(() => {
                    const epiItemLabels = {
                      uso_epi: 'Uso adequado do EPI',
                      higienizacao: 'Higienização das mãos',
                      descarte: 'Descarte de resíduos',
                      conservacao: 'Conservação e armazenamento de EPI',
                      limpeza_ralos: 'Condições e limpeza dos ralos',
                      ausencia_adornos: 'Ausência de adornos durante as atividades',
                      uso_cilios: 'Uso adequado de cílios, sem comprometer as condições de higiene e segurança',
                      bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
                      produtos_quimicos: 'Produtos químicos identificados e armazenados corretamente',
                      fds_quimicos: 'FDS disponíveis para os produtos químicos aplicáveis',
                      condicoes_unhas: 'Condições e comprimento das unhas, conforme os requisitos de higiene'
                    };
                    const ncWithEvidence = Object.entries(selectedItem.evaluations || {})
                      .filter(([_, ev]) => ev?.status === 'NC' && (normalizeEvidencePhotos(ev).length > 0 || ev?.videoUrl));

                    if (ncWithEvidence.length > 0) {
                      return (
                        <div style={{ marginTop: '1.25rem' }}>
                          <h5 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.75rem' }}>
                            Evidências por Item Reprovado:
                          </h5>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1rem' }}>
                            {ncWithEvidence.map(([k, ev]) => {
                              const evPhotos = normalizeEvidencePhotos(ev);
                              return (
                                <div key={k} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                  <strong style={{ fontSize: '0.8rem', color: '#b91c1c' }}>
                                    ❌ {epiItemLabels[k] || k}
                                  </strong>
                                  {evPhotos.length > 0 && (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '0.4rem' }}>
                                      {evPhotos.map((p, pIdx) => (
                                        <div key={pIdx}>
                                          <img
                                            src={p.url}
                                            alt={`${epiItemLabels[k] || k} ${pIdx + 1}`}
                                            style={{ width: '100%', height: '85px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e2e8f0', cursor: 'pointer' }}
                                            onClick={() => window.open(p.url, '_blank')}
                                            title="Clique para ampliar"
                                          />
                                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px', fontSize: '0.7rem' }}>
                                            <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>Ver</a>
                                            <a href={p.url} download={`epi_${k}_${pIdx + 1}.jpg`} target="_blank" rel="noopener noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>Baixar</a>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {ev.videoUrl && (
                                    <div style={{ padding: '0.5rem', borderRadius: '6px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                                      <video src={ev.videoUrl} controls playsInline style={{ width: '100%', maxHeight: '150px', borderRadius: '4px', backgroundColor: '#000' }} />
                                      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.35rem', fontSize: '0.75rem' }}>
                                        <a href={ev.videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                          <ExternalLink size={12} /> Ver
                                        </a>
                                        <a href={ev.videoUrl} download={`epi_${k}.mp4`} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                          <Download size={12} /> Baixar
                                        </a>
                                      </div>
                                    </div>
                                  )}
                                  {ev.observation && (
                                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                      {ev.observation}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (selectedItem.photo || selectedItem.videoUrl) {
                      return (
                        <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {selectedItem.photo && (
                            <div>
                              <h5 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.5rem' }}>Evidência Fotográfica de EPI</h5>
                              <img 
                                src={selectedItem.photo} 
                                alt="Evidência Fotográfica EPI" 
                                style={{ maxWidth: '100%', maxHeight: '240px', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                                onClick={() => window.open(selectedItem.photo, '_blank')}
                                title="Clique para ampliar"
                              />
                            </div>
                          )}
                          {selectedItem.videoUrl && (
                            <div style={{ padding: '0.6rem', borderRadius: '8px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                              <video src={selectedItem.videoUrl} controls playsInline style={{ maxWidth: '100%', maxHeight: '220px', borderRadius: '6px', backgroundColor: '#000' }} />
                              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem', fontSize: '0.78rem' }}>
                                <a href={selectedItem.videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none' }}>Ver vídeo</a>
                                <a href={selectedItem.videoUrl} download target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none' }}>Baixar vídeo</a>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return null;
                  })()}

                  {(selectedItem.email1 || selectedItem.email2) && (
                    <div style={{ padding: '0.85rem', borderRadius: '6px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', marginTop: '1rem' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0369a1', display: 'block', marginBottom: '0.25rem' }}>Notificações Enviadas por E-mail:</strong>
                      <span style={{ fontSize: '0.85rem', color: '#0c4a6e' }}>
                        {[selectedItem.email1, selectedItem.email2].filter(Boolean).join(' • ')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Conteúdo da Copa */}
              {selectedItem.recordType === 'COPA' && (
                <div style={{ marginTop: '1.5rem' }}>
                  <h4 style={styles.sectionTitle}>Avaliações dos Itens de Segurança da Copa</h4>
                  <table style={styles.innerTable}>
                    <thead>
                      <tr>
                        <th style={styles.innerTh}>Item de Verificação</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center', width: '150px' }}>Status</th>
                        <th style={styles.innerTh}>Observações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(selectedItem.evaluations || {}).map(([key, item]) => {
                        const copaLabels = {
                          uso_epi: 'Uso adequado do EPI',
                          higienizacao: 'Higienização das mãos',
                          descarte: 'Descarte de resíduos',
                          conservacao: 'Conservação e armazenamento de EPI',
                          ausencia_adornos: 'Ausência de adornos durante as atividades',
                          bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
                          condicoes_unhas: 'Condições e comprimento das unhas, conforme os requisitos de higiene'
                        };
                        const statusColors = {
                          C: { bg: '#f0fdf4', color: '#166534', label: 'Conforme (C)' },
                          NC: { bg: '#fef2f2', color: '#991b1b', label: 'Não Conforme (NC)' },
                          NA: { bg: '#f1f5f9', color: '#475569', label: 'Não Avaliado (NA)' }
                        };
                        const s = statusColors[item.status] || statusColors.NA;
                        return (
                          <tr key={key} style={styles.innerTr}>
                            <td style={styles.innerTd}><strong>{copaLabels[key] || key}</strong></td>
                            <td style={{ ...styles.innerTd, textAlign: 'center' }}>
                              <span style={{ ...styles.statusBadge, backgroundColor: s.bg, color: s.color }}>
                                {s.label}
                              </span>
                            </td>
                            <td style={styles.innerTd}>{item.observation || <span style={{ color: '#94a3b8' }}>-</span>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Evidências (até 5 fotos + vídeo) por Item da Copa */}
                  {(() => {
                    const copaItemLabels = {
                      uso_epi: 'Uso adequado do EPI',
                      higienizacao: 'Higienização das mãos',
                      descarte: 'Descarte de resíduos',
                      conservacao: 'Conservação e armazenamento de EPI',
                      ausencia_adornos: 'Ausência de adornos durante as atividades',
                      bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
                      condicoes_unhas: 'Condições e comprimento das unhas, conforme os requisitos de higiene'
                    };
                    const ncWithEvidence = Object.entries(selectedItem.evaluations || {})
                      .filter(([_, ev]) => ev?.status === 'NC' && (normalizeEvidencePhotos(ev).length > 0 || ev?.videoUrl));

                    if (ncWithEvidence.length > 0) {
                      return (
                        <div style={{ marginTop: '1.25rem' }}>
                          <h5 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.75rem' }}>
                            Evidências por Item Reprovado:
                          </h5>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1rem' }}>
                            {ncWithEvidence.map(([k, ev]) => {
                              const evPhotos = normalizeEvidencePhotos(ev);
                              return (
                                <div key={k} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                  <strong style={{ fontSize: '0.8rem', color: '#b91c1c' }}>
                                    ❌ {copaItemLabels[k] || k}
                                  </strong>
                                  {evPhotos.length > 0 && (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '0.4rem' }}>
                                      {evPhotos.map((p, pIdx) => (
                                        <div key={pIdx}>
                                          <img
                                            src={p.url}
                                            alt={`${copaItemLabels[k] || k} ${pIdx + 1}`}
                                            style={{ width: '100%', height: '85px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e2e8f0', cursor: 'pointer' }}
                                            onClick={() => window.open(p.url, '_blank')}
                                            title="Clique para ampliar"
                                          />
                                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px', fontSize: '0.7rem' }}>
                                            <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>Ver</a>
                                            <a href={p.url} download={`copa_${k}_${pIdx + 1}.jpg`} target="_blank" rel="noopener noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>Baixar</a>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {ev.videoUrl && (
                                    <div style={{ padding: '0.5rem', borderRadius: '6px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                                      <video src={ev.videoUrl} controls playsInline style={{ width: '100%', maxHeight: '150px', borderRadius: '4px', backgroundColor: '#000' }} />
                                      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.35rem', fontSize: '0.75rem' }}>
                                        <a href={ev.videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                          <ExternalLink size={12} /> Ver
                                        </a>
                                        <a href={ev.videoUrl} download={`copa_${k}.mp4`} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                          <Download size={12} /> Baixar
                                        </a>
                                      </div>
                                    </div>
                                  )}
                                  {ev.observation && (
                                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                      {ev.observation}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (selectedItem.photo || selectedItem.videoUrl) {
                      return (
                        <div style={{ marginTop: '1.25rem' }}>
                          {selectedItem.photo && (
                            <img 
                              src={selectedItem.photo} 
                              alt="Evidência Copa" 
                              style={{ maxWidth: '100%', maxHeight: '240px', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                              onClick={() => window.open(selectedItem.photo, '_blank')}
                            />
                          )}
                          {selectedItem.videoUrl && (
                            <div style={{ marginTop: '0.75rem', padding: '0.6rem', borderRadius: '8px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                              <video src={selectedItem.videoUrl} controls playsInline style={{ maxWidth: '100%', maxHeight: '220px', borderRadius: '6px', backgroundColor: '#000' }} />
                              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem', fontSize: '0.78rem' }}>
                                <a href={selectedItem.videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none' }}>Ver vídeo</a>
                                <a href={selectedItem.videoUrl} download target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none' }}>Baixar vídeo</a>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return null;
                  })()}

                  {(selectedItem.email1 || selectedItem.email2) && (
                    <div style={{ padding: '0.85rem', borderRadius: '6px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', marginTop: '1rem' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0369a1', display: 'block', marginBottom: '0.25rem' }}>Notificações Enviadas por E-mail:</strong>
                      <span style={{ fontSize: '0.85rem', color: '#0c4a6e' }}>
                        {[selectedItem.email1, selectedItem.email2].filter(Boolean).join(' • ')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Conteúdo de Extintores */}
              {selectedItem.recordType === 'EXTINGUISHER' && (() => {
                const isNewCriteria = (selectedItem.items || []).some(
                  it => it.evaluations?.mangueira_difusor !== undefined || it.evaluations?.manometro !== undefined || it.evaluations?.suporte !== undefined
                );

                return (
                  <div style={{ marginTop: '1.5rem', overflowX: 'auto' }}>
                    <h4 style={styles.sectionTitle}>Inspeção de Extintores</h4>
                    <table style={styles.innerTable}>
                      <thead>
                        {isNewCriteria ? (
                          <tr>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Código</th>
                            <th style={styles.innerTh}>Setor</th>
                            <th style={styles.innerTh}>Tipo</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Mangueira</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Lacre</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Manômetro</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Suporte</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Sinalização</th>
                          </tr>
                        ) : (
                          <tr>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Código</th>
                            <th style={styles.innerTh}>Setor</th>
                            <th style={styles.innerTh}>Tipo</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Acesso</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Sinaliz.</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Pino</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Lacre</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Pressão</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Mangueira</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Bico</th>
                            <th style={{ ...styles.innerTh, textAlign: 'center' }}>Estado</th>
                          </tr>
                        )}
                      </thead>
                      <tbody>
                        {(selectedItem.items || []).map((item, idx) => (
                          <tr key={item.code || item.extinguisherNum || idx} style={styles.innerTr}>
                            <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: 'bold' }}>{item.code || item.extinguisherNum}</td>
                            <td style={styles.innerTd}>{item.sector || '-'}</td>
                            <td style={styles.innerTd}>{item.type || '-'}</td>
                            {isNewCriteria ? (
                              <>
                                <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: item.evaluations?.mangueira_difusor === 'NC' ? 'bold' : 'normal', color: item.evaluations?.mangueira_difusor === 'NC' ? '#dc2626' : 'inherit' }}>
                                  {item.evaluations?.mangueira_difusor || item.evaluations?.mangueira || 'C'}
                                </td>
                                <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: item.evaluations?.lacre === 'NC' ? 'bold' : 'normal', color: item.evaluations?.lacre === 'NC' ? '#dc2626' : 'inherit' }}>
                                  {item.evaluations?.lacre || 'C'}
                                </td>
                                <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: item.evaluations?.manometro === 'NC' ? 'bold' : 'normal', color: item.evaluations?.manometro === 'NC' ? '#dc2626' : 'inherit' }}>
                                  {item.evaluations?.manometro || item.evaluations?.pressurizacao || 'C'}
                                </td>
                                <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: item.evaluations?.suporte === 'NC' ? 'bold' : 'normal', color: item.evaluations?.suporte === 'NC' ? '#dc2626' : 'inherit' }}>
                                  {item.evaluations?.suporte || item.evaluations?.acesso || 'C'}
                                </td>
                                <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: item.evaluations?.sinalizacao === 'NC' ? 'bold' : 'normal', color: item.evaluations?.sinalizacao === 'NC' ? '#dc2626' : 'inherit' }}>
                                  {item.evaluations?.sinalizacao || 'C'}
                                </td>
                              </>
                            ) : (
                              <>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.acesso || 'C'}</td>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.sinalizacao || 'C'}</td>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.pino || 'C'}</td>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.lacre || 'C'}</td>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.pressurizacao || 'C'}</td>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.mangueira || 'C'}</td>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.bico || 'C'}</td>
                                <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.estado_fisico || 'C'}</td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* Conteúdo de Hidrantes */}
              {selectedItem.recordType === 'HYDRANT' && (
                <div style={{ marginTop: '1.5rem', overflowX: 'auto' }}>
                  <h4 style={styles.sectionTitle}>Inspeção de Hidrantes de Incêndio</h4>
                  <table style={styles.innerTable}>
                    <thead>
                      <tr>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Código</th>
                        <th style={styles.innerTh}>Setor</th>
                        <th style={styles.innerTh}>Tipo</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Acesso</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Sinaliz.</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Caixa</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Mangueira</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Esguicho</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Chave</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Registro</th>
                        <th style={{ ...styles.innerTh, textAlign: 'center' }}>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedItem.items || []).map((item, idx) => (
                        <tr key={item.code || item.hydrantNum || idx} style={styles.innerTr}>
                          <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: 'bold' }}>{item.code || item.hydrantNum}</td>
                          <td style={styles.innerTd}>{item.sector || '-'}</td>
                          <td style={styles.innerTd}>{item.type || '-'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.acesso || item.evaluations?.mangueira || 'C'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.sinalizacao || 'C'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.caixa || 'C'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.mangueira || 'C'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.esguicho || item.evaluations?.bicos || 'C'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.chave || item.evaluations?.chaves || 'C'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.registro || 'C'}</td>
                          <td style={{ ...styles.innerTd, textAlign: 'center' }}>{item.evaluations?.estado_fisico || 'C'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Conteúdo Técnico: Subestação ou Geradores */}
              {(selectedItem.recordType === 'SUBSTATION' || selectedItem.recordType === 'GENERATOR') && (() => {
                const sections = selectedItem.recordType === 'GENERATOR'
                  ? GENERATOR_CHECKLIST_SECTIONS
                  : SUBSTATION_CHECKLIST_SECTIONS;
                const evals = selectedItem.evaluations || {};
                return (
                  <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ padding: '0.7rem 1rem', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.82rem', display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
                      <span><strong>Responsável:</strong> {selectedItem.responsible || '-'}</span>
                      <span><strong>Técnico:</strong> {selectedItem.technician || '-'}</span>
                    </div>
                    {selectedItem.recordType === 'GENERATOR' && (
                      <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px', fontSize: '0.82rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <span><strong>Modelo:</strong> {selectedItem.model || '-'}</span>
                        <span><strong>Potência:</strong> {selectedItem.kva || '-'}</span>
                        <span><strong>Horímetro Inicial:</strong> {selectedItem.hourmeterInitial || '-'}</span>
                        <span><strong>Horímetro Final:</strong> {selectedItem.hourmeterFinal || '-'}</span>
                      </div>
                    )}
                    {sections.map(sec => (
                      <div key={sec.id}>
                        <h4 style={styles.sectionTitle}>{sec.title}</h4>
                        <table style={styles.innerTable}>
                          <thead>
                            <tr>
                              <th style={styles.innerTh}>Verificação</th>
                              <th style={{ ...styles.innerTh, width: '90px', textAlign: 'center' }}>Status</th>
                              <th style={styles.innerTh}>Observação</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sec.items.map(it => {
                              const ev = evals[it.id] || { status: 'C', observation: '' };
                              const isNC = ev.status === 'NC';
                              const photos = isNC ? normalizeEvidencePhotos(ev) : [];
                              return (
                                <tr key={it.id} style={styles.innerTr}>
                                  <td style={styles.innerTd}>{it.label}</td>
                                  <td style={{ ...styles.innerTd, textAlign: 'center', fontWeight: 700, color: isNC ? '#dc2626' : '#059669' }}>
                                    {isNC ? 'N/C' : 'Conforme'}
                                  </td>
                                  <td style={styles.innerTd}>
                                    <div>{ev.observation || '—'}</div>
                                    {(photos.length > 0 || ev.videoUrl) && (
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                                        {photos.map((p, pIdx) => (
                                          <a key={pIdx} href={p.url} target="_blank" rel="noopener noreferrer">
                                            <img src={p.url} alt={`${it.label} ${pIdx + 1}`} style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
                                          </a>
                                        ))}
                                        {ev.videoUrl && (
                                          <a href={ev.videoUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', backgroundColor: '#f5f3ff', color: '#6d28d9', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, textDecoration: 'none', border: '1px solid #ddd6fe' }}>
                                            🎬 Vídeo ({ev.videoDuration || 0}s)
                                          </a>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Conteúdo de Resíduos Infectantes (PGRSS / RDC 222) */}
              {selectedItem.recordType === 'WASTE' && (
                <div style={{ marginTop: '1.5rem' }}>
                  <h4 style={styles.sectionTitle}>Vistoria de Resíduos Infectantes (PGRSS / RDC 222)</h4>
                  <div style={{ 
                    padding: '1.25rem', 
                    borderRadius: '8px', 
                    backgroundColor: selectedItem.status === 'CONFORME' ? '#ecfdf5' : '#fef2f2',
                    border: `1px solid ${selectedItem.status === 'CONFORME' ? '#a7f3d0' : '#fecaca'}`,
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {selectedItem.status === 'CONFORME' ? (
                        <Check size={24} color="#10b981" />
                      ) : (
                        <AlertTriangle size={24} color="#ef4444" />
                      )}
                      <div>
                        <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: selectedItem.status === 'CONFORME' ? '#065f46' : '#991b1b' }}>Resultado</span>
                        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: selectedItem.status === 'CONFORME' ? '#065f46' : '#991b1b' }}>
                          {selectedItem.status === 'CONFORME' ? 'Conforme (Aprovado)' : 'Não Conforme (Desvios Detectados)'}
                        </h4>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Local: <strong>{selectedItem.sector}</strong> | Turno: <strong>{selectedItem.shift}</strong></span>
                  </div>

                  {selectedItem.deviations && selectedItem.deviations.length > 0 && (
                    <div style={{ marginBottom: '1.25rem' }}>
                      <h5 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#991b1b', marginBottom: '0.5rem' }}>Desvios Apontados:</h5>
                      <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#334155', fontSize: '0.85rem' }}>
                        {selectedItem.deviations.map((dev, idx) => (
                          <li key={idx} style={{ marginBottom: '0.25rem' }}>{dev}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedItem.immediateAction && (
                    <div style={{ padding: '0.85rem', borderRadius: '6px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', marginBottom: '1.25rem' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#92400e', display: 'block', marginBottom: '0.25rem' }}>Ação Imediata Adotada:</strong>
                      <span style={{ fontSize: '0.85rem', color: '#78350f' }}>{selectedItem.immediateAction}</span>
                    </div>
                  )}

                  {/* Evidências (até 5 fotos + vídeo) por Item de Resíduos */}
                  {(() => {
                    const ncItemsWithEvidence = (selectedItem.items || []).filter(
                      it => it.status === 'NC' && (normalizeEvidencePhotos(it).length > 0 || it.videoUrl)
                    );

                    if (ncItemsWithEvidence.length > 0) {
                      return (
                        <div style={{ marginBottom: '1.25rem' }}>
                          <h5 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.75rem' }}>
                            Evidências por Item Reprovado:
                          </h5>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1rem' }}>
                            {ncItemsWithEvidence.map(it => {
                              const itPhotos = normalizeEvidencePhotos(it);
                              return (
                                <div key={it.id || it.label} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                  <strong style={{ fontSize: '0.8rem', color: '#b91c1c' }}>
                                    ❌ {it.label}
                                  </strong>
                                  {itPhotos.length > 0 && (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '0.4rem' }}>
                                      {itPhotos.map((p, pIdx) => (
                                        <div key={pIdx}>
                                          <img
                                            src={p.url}
                                            alt={`${it.label} ${pIdx + 1}`}
                                            style={{ width: '100%', height: '85px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e2e8f0', cursor: 'pointer' }}
                                            onClick={() => window.open(p.url, '_blank')}
                                            title="Clique para ampliar"
                                          />
                                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px', fontSize: '0.7rem' }}>
                                            <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>Ver</a>
                                            <a href={p.url} download={`residuo_${pIdx + 1}.jpg`} target="_blank" rel="noopener noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>Baixar</a>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {it.videoUrl && (
                                    <div style={{ padding: '0.5rem', borderRadius: '6px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                                      <video src={it.videoUrl} controls playsInline style={{ width: '100%', maxHeight: '150px', borderRadius: '4px', backgroundColor: '#000' }} />
                                      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.35rem', fontSize: '0.75rem' }}>
                                        <a href={it.videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                          <ExternalLink size={12} /> Ver
                                        </a>
                                        <a href={it.videoUrl} download={`residuo_${it.id || 'video'}.mp4`} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                          <Download size={12} /> Baixar
                                        </a>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (selectedItem.photo || selectedItem.videoUrl) {
                      return (
                        <div style={{ marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {selectedItem.photo && (
                            <div>
                              <h5 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.5rem' }}>Evidência Fotográfica</h5>
                              <img 
                                src={selectedItem.photo} 
                                alt="Evidência Fotográfica" 
                                style={{ maxWidth: '100%', maxHeight: '240px', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                                onClick={() => window.open(selectedItem.photo, '_blank')}
                                title="Clique para ampliar"
                              />
                            </div>
                          )}
                          {selectedItem.videoUrl && (
                            <div style={{ padding: '0.6rem', borderRadius: '8px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                              <video src={selectedItem.videoUrl} controls playsInline style={{ maxWidth: '100%', maxHeight: '220px', borderRadius: '6px', backgroundColor: '#000' }} />
                              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem', fontSize: '0.78rem' }}>
                                <a href={selectedItem.videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none' }}>Ver vídeo</a>
                                <a href={selectedItem.videoUrl} download target="_blank" rel="noopener noreferrer" style={{ color: '#6d28d9', fontWeight: '700', textDecoration: 'none' }}>Baixar vídeo</a>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return null;
                  })()}

                  {(selectedItem.email1 || selectedItem.email2) && (
                    <div style={{ padding: '0.85rem', borderRadius: '6px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', marginBottom: '1.25rem' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0369a1', display: 'block', marginBottom: '0.25rem' }}>Notificações Enviadas por E-mail:</strong>
                      <span style={{ fontSize: '0.85rem', color: '#0c4a6e' }}>
                        {[selectedItem.email1, selectedItem.email2].filter(Boolean).join(' • ')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Assinatura Digital */}
              {selectedItem.signature && (
                <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <h4 style={{ ...styles.sectionTitle, marginBottom: '0.5rem' }}>Assinatura Digital</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.35rem' }}>
                    <img 
                      src={selectedItem.signature} 
                      alt="Assinatura Digital" 
                      style={{ maxHeight: '90px', border: '1px dashed #cbd5e1', borderRadius: '6px', backgroundColor: '#ffffff', padding: '4px' }} 
                    />
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Assinatura colhida digitalmente via dispositivo portátil</span>
                  </div>
                </div>
              )}
            </div>

            <div style={{ ...styles.modalFooter, gap: '0.75rem', alignItems: 'center' }}>
              <button 
                style={styles.btnPdfPrimary} 
                onClick={() => handleGeneratePdf(selectedItem)}
                disabled={generatingPdfId === selectedItem.id}
                title="Gerar PDF com fotos e link do vídeo"
              >
                <FileText size={16} /> {generatingPdfId === selectedItem.id ? 'Gerando...' : 'PDF'}
              </button>
              {(selectedItem.recordType === 'EPI' || selectedItem.recordType === 'COPA' || selectedItem.recordType === 'SUBSTATION' || selectedItem.recordType === 'GENERATOR') && (
                <button 
                  style={styles.btnPrintPrimary} 
                  onClick={() => handlePrintOfficialSheet(selectedItem)}
                  title="Imprimir Ficha Oficial"
                >
                  <Printer size={16} /> Imprimir
                </button>
              )}
              <button style={styles.btnSecondary} onClick={() => setSelectedItem(null)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  card: {
    backgroundColor: '#ffffff',
    padding: '1.5rem',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    border: '1px solid #e2e8f0',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1.25rem',
    flexWrap: 'wrap',
    gap: '1rem'
  },
  cardTitle: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#0f172a',
    margin: 0,
  },
  cardSubtitle: {
    fontSize: '0.85rem',
    color: '#64748b',
    marginTop: '0.25rem'
  },
  recordCounter: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.4rem 0.75rem',
    backgroundColor: '#f8fafc',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#334155'
  },
  filterBar: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginBottom: '1.5rem',
    padding: '1rem',
    backgroundColor: '#f8fafc',
    borderRadius: '10px',
    border: '1px solid #e2e8f0'
  },
  typeTabs: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap'
  },
  typeTab: {
    padding: '0.4rem 0.85rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: '600',
    color: '#475569',
    cursor: 'pointer',
    transition: 'all 0.15s'
  },
  typeTabActive: {
    backgroundColor: '#0891b2',
    color: '#ffffff',
    borderColor: '#0891b2'
  },
  filterInputs: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap'
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.4rem 0.75rem',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    flex: '1',
    minWidth: '220px'
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    width: '100%',
    fontSize: '0.85rem',
    color: '#0f172a'
  },
  dateInputs: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap'
  },
  dateField: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem'
  },
  dateLabel: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#64748b'
  },
  dateInput: {
    padding: '0.4rem 0.5rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.8rem',
    color: '#0f172a',
    backgroundColor: '#ffffff'
  },
  selectFilter: {
    padding: '0.4rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
    color: '#0f172a',
    backgroundColor: '#ffffff'
  },
  clearBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.4rem 0.75rem',
    borderRadius: '6px',
    border: '1px solid #fecaca',
    backgroundColor: '#fef2f2',
    color: '#dc2626',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  tableContainer: {
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    minWidth: '750px'
  },
  tableHead: {
    backgroundColor: '#0f172a',
  },
  th: {
    backgroundColor: '#0f172a',
    padding: '0.75rem 1rem',
    textAlign: 'left',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#ffffff',
    borderBottom: '1px solid #334155',
    whiteSpace: 'nowrap'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9',
    transition: 'background-color 0.15s'
  },
  td: {
    padding: '0.75rem 1rem',
    fontSize: '0.85rem',
    color: '#334155',
    verticalAlign: 'middle'
  },
  emptyTd: {
    padding: '3rem 1rem',
    textAlign: 'center'
  },
  timeTag: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: 'normal'
  },
  badge: {
    display: 'inline-block',
    padding: '0.2rem 0.5rem',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: '600',
    border: '1px solid transparent',
    whiteSpace: 'nowrap'
  },
  conformBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    backgroundColor: '#f0fdf4',
    color: '#15803d',
    fontSize: '0.75rem',
    fontWeight: '600',
    border: '1px solid #bbf7d0'
  },
  ncBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    fontSize: '0.75rem',
    fontWeight: '600',
    border: '1px solid #fecaca'
  },
  neutralBadge: {
    display: 'inline-block',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    backgroundColor: '#f8fafc',
    color: '#475569',
    fontSize: '0.75rem',
    fontWeight: '500',
    border: '1px solid #e2e8f0'
  },
  actionsBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  viewBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.35rem 0.7rem',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    borderRadius: '6px',
    border: 'none',
    fontSize: '0.78rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  deleteBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.35rem 0.5rem',
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    borderRadius: '6px',
    border: '1px solid #fca5a5',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '1rem'
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    width: '100%',
    maxWidth: '850px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  modalHeader: {
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  headerIcon: {
    width: '42px',
    height: '42px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalTitle: {
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#0f172a',
    margin: 0
  },
  modalSubtitle: {
    fontSize: '0.8rem',
    color: '#64748b',
    margin: 0
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#64748b',
    padding: '0.25rem'
  },
  modalBody: {
    padding: '1.5rem',
    overflowY: 'auto',
    flex: 1
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '1rem',
    backgroundColor: '#f8fafc',
    padding: '1rem',
    borderRadius: '8px',
    border: '1px solid #e2e8f0'
  },
  metaItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem'
  },
  metaLabel: {
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase'
  },
  metaVal: {
    fontSize: '0.9rem',
    fontWeight: '600',
    color: '#0f172a'
  },
  sectionTitle: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: '0.75rem'
  },
  innerTable: {
    width: '100%',
    borderCollapse: 'collapse',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '0.85rem'
  },
  innerTh: {
    backgroundColor: '#f1f5f9',
    padding: '0.6rem 0.75rem',
    textAlign: 'left',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#475569',
    borderBottom: '1px solid #cbd5e1'
  },
  innerTr: {
    borderBottom: '1px solid #f1f5f9'
  },
  innerTd: {
    padding: '0.6rem 0.75rem',
    color: '#334155'
  },
  statusBadge: {
    display: 'inline-block',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '700'
  },
  modalFooter: {
    padding: '1rem 1.5rem',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'flex-end',
    backgroundColor: '#f8fafc'
  },
  btnSecondary: {
    padding: '0.5rem 1.25rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontWeight: '600',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  btnPrintPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 1.25rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    fontWeight: '600',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  printBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.35rem 0.65rem',
    backgroundColor: '#ecfeff',
    color: '#0891b2',
    border: '1px solid #a5f3fc',
    borderRadius: '6px',
    fontSize: '0.78rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  viewToggleGroup: {
    display: 'inline-flex',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
    padding: '2px',
    gap: '2px'
  },
  viewToggleBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.65rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748b',
    fontSize: '0.78rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.15s'
  },
  viewToggleBtnActive: {
    backgroundColor: '#ffffff',
    color: '#0891b2',
    boxShadow: '0 1px 2px rgba(0,0,0,0.06)'
  },
  historyCardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '1rem'
  },
  emptyCardBox: {
    gridColumn: '1 / -1',
    padding: '3rem 1rem',
    textAlign: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: '10px',
    border: '1px dashed #cbd5e1'
  },
  historyCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
  },
  historyCardTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid #f1f5f9'
  },
  historyCardInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
    fontSize: '0.82rem'
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem'
  },
  infoKey: {
    color: '#64748b',
    fontWeight: '500'
  },
  infoVal: {
    color: '#0f172a',
    fontWeight: '600',
    textAlign: 'right'
  },
  historyCardActions: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '0.45rem',
    paddingTop: '0.5rem',
    borderTop: '1px solid #f1f5f9'
  },
  iconBtnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    padding: 0,
    backgroundColor: '#0891b2',
    color: '#ffffff',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  iconBtnPdf: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    padding: 0,
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    borderRadius: '6px',
    border: '1px solid #bfdbfe',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  iconBtnPrint: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    padding: 0,
    backgroundColor: '#ecfeff',
    color: '#0891b2',
    borderRadius: '6px',
    border: '1px solid #a5f3fc',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  iconBtnDelete: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    padding: 0,
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    borderRadius: '6px',
    border: '1px solid #fca5a5',
    cursor: 'pointer',
    transition: 'opacity 0.15s'
  },
  viewCardBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    borderRadius: '6px',
    border: 'none',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
    flex: 1,
    justifyContent: 'center'
  },
  pdfBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.45rem 0.75rem',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    borderRadius: '6px',
    border: '1px solid #bfdbfe',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  btnPdfPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1.05rem',
    backgroundColor: '#1d4ed8',
    color: '#ffffff',
    borderRadius: '8px',
    border: 'none',
    fontSize: '0.85rem',
    fontWeight: '700',
    cursor: 'pointer'
  }
};
