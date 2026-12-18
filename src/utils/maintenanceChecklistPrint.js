import { MAINTENANCE_CLINIC_INFO, getChecklistTemplateById } from '../data/maintenanceChecklistTemplates';

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Abre janela A4 formatada no padrão institucional DIALIZE para impressão/PDF do Checklist Preventivo.
 */
export const printMaintenanceChecklistA4 = (record, explicitTemplate = null) => {
  if (!record) return false;
  const tpl = explicitTemplate || getChecklistTemplateById(record.templateId);
  if (!tpl) return false;

  const printWindow = window.open('', '_blank', 'width=940,height=920');
  if (!printWindow) {
    alert('Por favor, habilite os pop-ups do navegador para gerar o PDF do checklist.');
    return false;
  }

  const answersMap = new Map();
  (record.answers || []).forEach((a) => {
    if (a?.itemId) answersMap.set(a.itemId, a);
  });

  const sectionsHtml = (tpl.sections || []).map((sec) => {
    const rowsHtml = (sec.items || []).map((it) => {
      const ans = answersMap.get(it.id) || {};
      const st = ans.status || '';
      const obs = ans.obs || '';
      const box = (checked) => `<span class="chk-box">${checked ? 'X' : '&nbsp;'}</span>`;
      return `
        <tr>
          <td class="col-item">${escapeHtml(it.label)}</td>
          <td class="col-chk">${box(st === 'C')}</td>
          <td class="col-chk">${box(st === 'NC')}</td>
          ${tpl.allowNA ? `<td class="col-chk">${box(st === 'NA')}</td>` : ''}
          <td class="col-obs">${escapeHtml(obs)}</td>
        </tr>
      `;
    }).join('');

    return `
      <div class="section-block">
        <div class="section-bar">${escapeHtml(sec.title)}</div>
        <table class="chk-table">
          <thead>
            <tr>
              <th style="text-align: left;">Verificação</th>
              <th style="width: 34px; text-align: center;">C</th>
              <th style="width: 34px; text-align: center;">NC</th>
              ${tpl.allowNA ? '<th style="width: 34px; text-align: center;">NA</th>' : ''}
              <th style="width: 32%; text-align: left;">Observação / registro</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }).join('');

  const photos = Array.isArray(record.photos) ? record.photos : [];
  const photosHtml = photos.length > 0 ? `
    <div class="photos-block">
      <div class="section-bar" style="margin-bottom: 8px;">Evidências Fotográficas (${photos.length})</div>
      <div class="photos-grid">
        ${photos.map((p, idx) => `
          <div class="photo-card">
            <img src="${escapeHtml(p.url)}" alt="Evidência ${idx + 1}" />
            <div class="photo-cap">Foto ${idx + 1}${p.name ? ` — ${escapeHtml(p.name)}` : ''}</div>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  const isReleased = record.finalResult && !String(record.finalResult).toLowerCase().includes('não liberado');
  const isNotReleased = record.finalResult && String(record.finalResult).toLowerCase().includes('não liberado');
  const optReleased = tpl.resultOptions?.[0] || 'Liberado';
  const optBlocked = tpl.resultOptions?.[1] || 'Não liberado';

  const dateFmt = record.inspectionDate
    ? new Date(`${String(record.inspectionDate).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR')
    : '-';
  const nextDateFmt = record.nextPreventiveDate
    ? new Date(`${String(record.nextPreventiveDate).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR')
    : '-';

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8" />
      <title>${escapeHtml(tpl.title)} — ${escapeHtml(record.equipmentName || tpl.equipmentLabel)}</title>
      <style>
        @page { size: A4; margin: 12mm 12mm 14mm 12mm; }
        body {
          font-family: Arial, Helvetica, sans-serif;
          color: #1e293b;
          font-size: 10.5px;
          margin: 0;
          padding: 0;
          background: #ffffff;
        }
        .no-print {
          background: #f1f5f9;
          border-bottom: 1px solid #cbd5e1;
          padding: 10px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .no-print button {
          background: #2c7a88;
          color: #ffffff;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: bold;
          cursor: pointer;
          font-size: 12px;
        }
        .page-wrap { padding: 0 4px; }
        .doc-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #2c7a88;
          padding-bottom: 8px;
          margin-bottom: 10px;
        }
        .brand {
          font-size: 22px;
          font-weight: 800;
          color: #2c7a88;
          letter-spacing: 0.5px;
        }
        .title-block h1 {
          margin: 0;
          font-size: 16px;
          color: #0f172a;
        }
        .title-block p {
          margin: 2px 0 0 0;
          font-size: 11px;
          color: #475569;
        }
        .meta-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px 10px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 8px 10px;
          margin-bottom: 10px;
        }
        .meta-item { font-size: 10px; }
        .meta-label { color: #64748b; font-weight: bold; display: block; font-size: 8.5px; text-transform: uppercase; }
        .meta-val { color: #0f172a; font-weight: 700; }
        .section-block { margin-bottom: 10px; page-break-inside: avoid; }
        .section-bar {
          background: #2c7a88;
          color: #ffffff;
          font-weight: bold;
          font-size: 11px;
          padding: 5px 8px;
          border-radius: 4px 4px 0 0;
        }
        .chk-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #cbd5e1;
        }
        .chk-table th {
          background: #f1f5f9;
          color: #334155;
          font-size: 9.5px;
          padding: 4px 6px;
          border: 1px solid #cbd5e1;
        }
        .chk-table td {
          padding: 4px 6px;
          border: 1px solid #e2e8f0;
          vertical-align: middle;
        }
        .col-chk { text-align: center; }
        .chk-box {
          display: inline-block;
          width: 13px;
          height: 13px;
          line-height: 13px;
          border: 1px solid #475569;
          text-align: center;
          font-weight: bold;
          font-size: 10px;
          border-radius: 2px;
        }
        .col-obs { color: #334155; font-size: 9.5px; }
        .photos-block { margin-top: 10px; page-break-inside: avoid; }
        .photos-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .photo-card {
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 4px;
          text-align: center;
          background: #f8fafc;
        }
        .photo-card img {
          width: 100%;
          height: 120px;
          object-fit: cover;
          border-radius: 4px;
        }
        .photo-cap { font-size: 8.5px; color: #475569; margin-top: 3px; }
        .footer-box {
          margin-top: 12px;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 8px 10px;
          page-break-inside: avoid;
        }
        .conclusions-box {
          min-height: 44px;
          border: 1px solid #cbd5e1;
          border-radius: 4px;
          padding: 6px 8px;
          margin: 6px 0 10px 0;
          background: #ffffff;
          white-space: pre-wrap;
        }
        .result-row {
          display: flex;
          gap: 20px;
          align-items: center;
          margin-bottom: 12px;
          font-weight: bold;
        }
        .sig-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 28px;
          margin-top: 10px;
          text-align: center;
        }
        .sig-img-wrap {
          height: 54px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }
        .sig-img { max-height: 50px; max-width: 220px; object-fit: contain; }
        .sig-line {
          border-top: 1px solid #334155;
          padding-top: 4px;
          font-size: 10px;
          font-weight: bold;
          color: #1e293b;
        }
        .note-foot {
          margin-top: 8px;
          font-size: 9px;
          color: #475569;
          border-top: 1px dashed #cbd5e1;
          padding-top: 6px;
        }
        @media print {
          .no-print { display: none !important; }
          body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      </style>
    </head>
    <body>
      <div class="no-print">
        <strong>Pré-visualização A4 — ${escapeHtml(record.equipmentName || tpl.equipmentLabel)}</strong>
        <button onclick="window.print()">Imprimir / Salvar PDF</button>
      </div>
      <div class="page-wrap">
        <div class="doc-header">
          <div style="display: flex; align-items: center; gap: 16px;">
            <div class="brand">${escapeHtml(MAINTENANCE_CLINIC_INFO.institution)}</div>
            <div class="title-block">
              <h1>${escapeHtml(tpl.title)}</h1>
              <p>${escapeHtml(tpl.subtitle)}</p>
            </div>
          </div>
          <div style="text-align: right; font-size: 10px;">
            <div><strong>Nº O.S.:</strong> ${escapeHtml(record.serviceOrderCode || 'Avulsa')}</div>
            <div><strong>Periodicidade:</strong> ${escapeHtml(tpl.periodicityLabel)}</div>
          </div>
        </div>

        <div class="meta-grid">
          <div class="meta-item" style="grid-column: span 2;">
            <span class="meta-label">Equipamento</span>
            <span class="meta-val">${escapeHtml(record.equipmentName || tpl.equipmentLabel)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Unidade</span>
            <span class="meta-val">${escapeHtml(record.unit || MAINTENANCE_CLINIC_INFO.unit)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Cidade/UF</span>
            <span class="meta-val">${escapeHtml(MAINTENANCE_CLINIC_INFO.cityUf)}</span>
          </div>
          <div class="meta-item" style="grid-column: span 2;">
            <span class="meta-label">Endereço</span>
            <span class="meta-val">${escapeHtml(MAINTENANCE_CLINIC_INFO.address)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Fabricante / Marca</span>
            <span class="meta-val">${escapeHtml(record.brand || tpl.defaultBrand || '-')}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Modelo</span>
            <span class="meta-val">${escapeHtml(record.model || tpl.defaultModel || '-')}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Patrimônio</span>
            <span class="meta-val">${escapeHtml(record.equipmentCode || '-')}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Nº Série</span>
            <span class="meta-val">${escapeHtml(record.serialNumber || '-')}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Setor</span>
            <span class="meta-val">${escapeHtml(record.sector || tpl.defaultSector || '-')}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Localização / Sub-setor</span>
            <span class="meta-val">${escapeHtml(record.location || '-')}</span>
          </div>
        </div>

        ${sectionsHtml}
        ${photosHtml}

        <div class="footer-box">
          <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 6px;">
            <span><strong>Data e hora:</strong> ${escapeHtml(dateFmt)} ${escapeHtml(record.inspectionTime || '')}</span>
            <span><strong>Próxima manutenção:</strong> ${escapeHtml(nextDateFmt)}</span>
            <span><strong>Legenda:</strong> C = Conforme | NC = Não conforme${tpl.allowNA ? ' | NA = Não aplicável' : ''}</span>
          </div>

          <div style="font-size: 10px; font-weight: bold;">Conclusões finais / não conformidades / providências / peças:</div>
          <div class="conclusions-box">${escapeHtml(record.conclusions || '')}</div>

          <div class="result-row">
            <span>Situação final:</span>
            <span><span class="chk-box">${isReleased ? 'X' : '&nbsp;'}</span> ${escapeHtml(optReleased)}</span>
            <span style="color: ${isNotReleased ? '#dc2626' : '#1e293b'};"><span class="chk-box">${isNotReleased ? 'X' : '&nbsp;'}</span> ${escapeHtml(optBlocked)}</span>
          </div>

          <div class="sig-grid">
            <div>
              <div class="sig-img-wrap">
                ${record.technicianSignature ? `<img src="${record.technicianSignature}" class="sig-img" alt="Assinatura Técnico" />` : ''}
              </div>
              <div class="sig-line">Técnico Executor: ${escapeHtml(record.technicianName || '________________________')}</div>
            </div>
            <div>
              <div class="sig-img-wrap">
                ${record.responsibleSignature ? `<img src="${record.responsibleSignature}" class="sig-img" alt="Assinatura Responsável" />` : ''}
              </div>
              <div class="sig-line">Responsável: ${escapeHtml(record.responsibleName || '________________________')}</div>
            </div>
          </div>

          <div class="note-foot">${escapeHtml(tpl.footerNote || '')}</div>
        </div>
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 350);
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
