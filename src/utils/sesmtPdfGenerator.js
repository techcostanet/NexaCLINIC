import jsPDF from 'jspdf';

const EPI_LABELS = {
  uso_epi: 'Uso adequado do EPI',
  higienizacao: 'Higienização das mãos',
  descarte: 'Descarte de resíduos',
  conservacao: 'Conservação e armazenamento de EPI',
  limpeza_ralos: 'Condições e limpeza dos ralos',
  ausencia_adornos: 'Ausência de adornos durante as atividades',
  uso_cilios: 'Uso adequado de cílios, sem comprometer higiene e segurança',
  bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
  produtos_quimicos: 'Produtos químicos identificados e armazenados',
  fds_quimicos: 'FDS disponíveis para produtos químicos aplicáveis',
  condicoes_unhas: 'Condições e comprimento das unhas'
};

const COPA_LABELS = {
  uso_epi: 'Uso adequado do EPI',
  higienizacao: 'Higienização das mãos',
  descarte: 'Descarte de resíduos',
  conservacao: 'Conservação e armazenamento de EPI',
  ausencia_adornos: 'Ausência de adornos durante as atividades',
  bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
  condicoes_unhas: 'Condições e comprimento das unhas'
};

function imageUrlToDataUrl(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    if (url.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => resolve({ dataUrl: url, width: img.width || 800, height: img.height || 600 });
      img.onerror = () => resolve(null);
      img.src = url;
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 6000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width || 800;
        canvas.height = img.height || 600;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.8), width: canvas.width, height: canvas.height });
      } catch (_) {
        resolve(null);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function collectRecordEvidence(record) {
  const photos = [];
  const videos = [];
  const pushPhoto = (url, label) => {
    if (url && !photos.some(p => p.url === url)) {
      photos.push({ url, label });
    }
  };
  const pushVideo = (url, label, duration) => {
    if (url && !videos.some(v => v.url === url)) {
      videos.push({ url, label, duration });
    }
  };

  if (record.evaluations && typeof record.evaluations === 'object') {
    const labelsMap = record.recordType === 'COPA' ? COPA_LABELS : EPI_LABELS;
    Object.entries(record.evaluations).forEach(([k, ev]) => {
      if (!ev || typeof ev !== 'object') return;
      const lbl = labelsMap[k] || k;
      if (Array.isArray(ev.photos)) ev.photos.forEach(p => pushPhoto(typeof p === 'string' ? p : p?.url, lbl));
      if (ev.photo) pushPhoto(ev.photo, lbl);
      if (ev.videoUrl) pushVideo(ev.videoUrl, lbl, ev.videoDuration);
    });
  }

  if (Array.isArray(record.items)) {
    record.items.forEach(it => {
      if (!it || typeof it !== 'object') return;
      const lbl = it.label || it.code || 'Item';
      if (Array.isArray(it.photos)) it.photos.forEach(p => pushPhoto(typeof p === 'string' ? p : p?.url, lbl));
      if (it.photo) pushPhoto(it.photo, lbl);
      if (it.videoUrl) pushVideo(it.videoUrl, lbl, it.videoDuration);
    });
  }

  if (Array.isArray(record.photos)) {
    record.photos.forEach(p => pushPhoto(typeof p === 'string' ? p : p?.url, 'Evidência Geral'));
  }
  if (record.photo) pushPhoto(record.photo, 'Evidência Geral');
  if (record.videoUrl) pushVideo(record.videoUrl, 'Evidência Geral', record.videoDuration);

  return { photos, videos };
}

export async function generateSesmtHistoryPdf(record) {
  if (!record) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const maxWidth = pageWidth - margin * 2;
  let y = 15;

  const ensureSpace = (needed = 16) => {
    if (y + needed > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const formattedDate = record.displayDate ? record.displayDate.split('-').reverse().join('/') : '-';

  // Cabeçalho
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, maxWidth, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`NEX-AI CLINIC • SESMT — ${(record.typeLabel || 'INSPEÇÃO').toUpperCase()}`, margin + 4, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Data: ${formattedDate}  |  Horário: ${record.displayTime || '-'}  |  Turno: ${record.displayShift || '-'}`, margin + 4, y + 12.5);
  y += 21;

  // Metadados
  doc.setTextColor(15, 23, 42);
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, maxWidth, 15, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Setor / Escopo: ${record.displaySector || '-'}`, margin + 3, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Responsável: ${record.responsible || '-'}`, margin + 3, y + 11.5);
  y += 20;

  // Conteúdo específico por tipo
  if (record.recordType === 'EPI' || record.recordType === 'COPA') {
    const labels = record.recordType === 'COPA' ? COPA_LABELS : EPI_LABELS;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Itens Avaliados', margin, y);
    y += 5;

    Object.entries(record.evaluations || {}).forEach(([key, ev]) => {
      ensureSpace(12);
      const label = labels[key] || key;
      const status = ev?.status || 'NA';
      const obs = ev?.observation ? ` | Obs: ${ev.observation}` : '';
      doc.setFont('helvetica', status === 'NC' ? 'bold' : 'normal');
      doc.setTextColor(status === 'NC' ? 185 : 30, status === 'NC' ? 28 : 41, status === 'NC' ? 28 : 59);
      const lines = doc.splitTextToSize(`[${status}] ${label}${obs}`, maxWidth - 4);
      doc.setFontSize(8.8);
      doc.text(lines, margin + 2, y);
      y += lines.length * 4.4 + 1.5;
    });
    doc.setTextColor(15, 23, 42);
    y += 3;
  } else if (record.recordType === 'WASTE') {
    const isConform = record.status === 'CONFORME';
    doc.setFillColor(isConform ? 240 : 254, isConform ? 253 : 242, isConform ? 244 : 242);
    doc.setDrawColor(isConform ? 22 : 185, isConform ? 163 : 28, isConform ? 74 : 28);
    doc.rect(margin, y, maxWidth, 10, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(isConform ? 22 : 185, isConform ? 101 : 28, isConform ? 52 : 28);
    doc.text(`Resultado: ${isConform ? 'CONFORME (APROVADO)' : 'NÃO CONFORME (DESVIOS DETECTADOS)'}`, margin + 3, y + 6.5);
    y += 14;
    doc.setTextColor(15, 23, 42);

    if ((record.deviations || []).length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('Desvios Identificados:', margin, y);
      y += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      record.deviations.forEach(d => {
        ensureSpace(8);
        const lines = doc.splitTextToSize(`• ${d}`, maxWidth - 4);
        doc.text(lines, margin + 2, y);
        y += lines.length * 4.4 + 1;
      });
      y += 2;
    }

    if (record.immediateAction) {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('Ação Imediata Adotada:', margin, y);
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      const lines = doc.splitTextToSize(record.immediateAction, maxWidth - 4);
      doc.text(lines, margin + 2, y);
      y += lines.length * 4.4 + 3;
    }
  } else if (record.recordType === 'EXTINGUISHER' || record.recordType === 'HYDRANT') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(record.recordType === 'EXTINGUISHER' ? 'Extintores Inspecionados' : 'Hidrantes Inspecionados', margin, y);
    y += 5;

    (record.items || []).forEach((it, idx) => {
      ensureSpace(10);
      const evalPairs = Object.entries(it.evaluations || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ');
      const header = `${idx + 1}. ${it.code || it.extinguisherNum || it.hydrantNum || ''} — ${it.sector || '-'} (${it.type || '-'})`;
      const hasNc = Object.values(it.evaluations || {}).some(v => v === 'NC');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(hasNc ? 185 : 15, hasNc ? 28 : 23, hasNc ? 28 : 42);
      doc.text(header, margin + 2, y);
      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(71, 85, 105);
      const evalLines = doc.splitTextToSize(evalPairs || 'Conforme', maxWidth - 6);
      doc.text(evalLines, margin + 4, y);
      y += evalLines.length * 3.8 + 2;
    });
    doc.setTextColor(15, 23, 42);
  }

  // Evidências (Fotos e Links de Vídeos)
  const { photos, videos } = collectRecordEvidence(record);

  if (photos.length > 0) {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Evidências Fotográficas (${photos.length})`, margin, y);
    y += 5;

    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      const loaded = await imageUrlToDataUrl(p.url);
      if (loaded) {
        const targetW = Math.min(82, maxWidth);
        const ratio = (loaded.height || 600) / (loaded.width || 800);
        const targetH = Math.min(62, targetW * ratio);
        ensureSpace(targetH + 14);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(51, 65, 85);
        doc.text(`Foto ${i + 1} — ${p.label}`, margin, y);
        y += 3;
        doc.addImage(loaded.dataUrl, 'JPEG', margin, y, targetW, targetH);
        y += targetH + 3;
        if (p.url.startsWith('http')) {
          doc.setTextColor(2, 132, 199);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.textWithLink('Abrir / Baixar foto original', margin, y, { url: p.url });
          y += 5;
        }
      } else {
        ensureSpace(12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        doc.text(`Foto ${i + 1} — ${p.label}:`, margin, y);
        y += 4;
        if (p.url.startsWith('http')) {
          doc.setTextColor(2, 132, 199);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.textWithLink('Clique aqui para visualizar / baixar a foto', margin + 2, y, { url: p.url });
          y += 6;
        }
      }
    }
  }

  if (videos.length > 0) {
    ensureSpace(24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(91, 33, 182);
    doc.text(`Evidência em Vídeo (${videos.length})`, margin, y);
    y += 5;

    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      ensureSpace(20);
      doc.setFillColor(245, 243, 255);
      doc.setDrawColor(196, 181, 253);
      const urlLines = doc.splitTextToSize(v.url, maxWidth - 8);
      const boxH = 14 + urlLines.length * 3.8;
      doc.rect(margin, y, maxWidth, boxH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(91, 33, 182);
      doc.text(`Vídeo ${i + 1}${v.duration ? ` (${v.duration}s)` : ''} — ${v.label}`, margin + 3, y + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(2, 132, 199);
      doc.textWithLink('▶ Clique aqui para assistir ou baixar o vídeo', margin + 3, y + 10, { url: v.url });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(71, 85, 105);
      doc.text(urlLines, margin + 3, y + 14.5);
      y += boxH + 4;
    }
  }

  // Assinatura digital
  if (record.signature) {
    const sigLoaded = await imageUrlToDataUrl(record.signature);
    if (sigLoaded) {
      ensureSpace(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text('Assinatura Digital:', margin, y);
      y += 3;
      doc.addImage(sigLoaded.dataUrl, 'JPEG', margin, y, 52, 18);
      y += 22;
    }
  }

  const safeDate = (record.displayDate || new Date().toISOString().split('T')[0]).replace(/[^0-9-]/g, '');
  doc.save(`SESMT_${record.recordType || 'HISTORICO'}_${safeDate}.pdf`);
}
