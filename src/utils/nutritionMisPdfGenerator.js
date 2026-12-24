import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  MIS_COMPONENTS,
  MIS_CCM_NOTA,
  MIS_REFERENCIA,
  MIS_GUIA_GORDURA_SUBCUTANEA,
  MIS_GUIA_MASSA_MUSCULAR,
  calcularEscoreMis,
  calcularIdade,
  formatShortDateBr
} from './nutritionAnamnesisQuestions';

function runAutoTable(doc, options) {
  if (typeof doc.autoTable === 'function') {
    doc.autoTable(options);
  } else if (typeof autoTable === 'function') {
    autoTable(doc, options);
  }
}

export function generateNutritionMisPdf(record = {}, { openInNewTab = false } = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentW = pageWidth - margin * 2;

  const scores = record.misScores || {};
  const misInfo = calcularEscoreMis(scores);
  const idade = calcularIdade(record.dataNascimento);
  const dataRef = formatShortDateBr(record.updatedAt || record.createdAt || new Date().toISOString());
  const sexoShort = record.sexo === 'Feminino' ? '(X) F  ( ) M' : (record.sexo === 'Masculino' ? '( ) F  (X) M' : '( ) F  ( ) M');

  // Cabeçalho institucional verde-petróleo fiel ao modelo oficial MIS
  doc.setTextColor(15, 118, 110);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('FICHA DE AVALIAÇÃO NUTRICIONAL — ESCORE MIS', margin, 15);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(
    'Escore de Desnutrição e Inflamação (Malnutrition-Inflammation Score), baseado no protocolo de Kalantar-Zadeh et al. (2001)',
    margin,
    20
  );

  doc.setDrawColor(15, 118, 110);
  doc.setLineWidth(0.7);
  doc.line(margin, 22.5, pageWidth - margin, 22.5);

  // Tabela de Identificação do Paciente
  runAutoTable(doc, {
    startY: 25,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      textColor: [15, 23, 42]
    },
    body: [
      [
        { content: `Nome: ${record.nomeCompleto || ''}`, colSpan: 3, styles: { fontStyle: 'bold' } },
        { content: `Data: ${dataRef}`, styles: { fontStyle: 'bold' } }
      ],
      [
        { content: `Prontuário/CPF: ${record.patientChartNumber || record.cpf || ''}` },
        { content: `Idade: ${idade !== '' ? `${idade} anos` : ''}` },
        { content: `Sexo: ${sexoShort}` },
        { content: `Tempo diálise: ${record.tempoDialise || ''}` }
      ],
      [
        { content: `Peso seco: ${record.pesoSeco || ''}` },
        { content: `Estatura: ${record.altura || ''}` },
        { content: `IMC: ${record.imc ? `${record.imc} kg/m²` : ''}` },
        { content: `Avaliador: ${record.responsavelTecnico || ''}${record.crnResponsavel ? ` (${record.crnResponsavel})` : ''}` }
      ]
    ]
  });

  let y = doc.lastAutoTable.finalY + 4;

  // Instruções
  doc.setFillColor(240, 253, 250);
  doc.rect(margin, y, contentW, 6.2, 'F');
  doc.setFillColor(15, 118, 110);
  doc.rect(margin, y, 1.2, 6.2, 'F');
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(7.6);
  doc.setFont('helvetica', 'bold');
  doc.text('Instruções: Assinale um item por linha (0 a 3 pontos) e some os 10 componentes ao final.', margin + 3.2, y + 4.2);
  y += 9;

  // Agrupamento por seções A, B, C, D
  const sections = ['A', 'B', 'C', 'D'];
  for (const sec of sections) {
    const comps = MIS_COMPONENTS.filter(c => c.secao === sec);
    if (comps.length === 0) continue;

    if (y > pageHeight - 48) {
      doc.addPage();
      y = 14;
    }

    doc.setTextColor(15, 118, 110);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.text(comps[0].secaoTitulo, margin, y);
    y += 2;

    const bodyRows = comps.map(comp => {
      const selected = scores[comp.key];
      const hasVal = selected !== null && selected !== undefined && selected !== '' && Number.isFinite(Number(selected));
      const pts = hasVal ? Number(selected) : null;

      let extraLab = '';
      if (comp.key === 'item9' && record.misLabAlbumina) {
        extraLab = `\n(LIS: ${record.misLabAlbumina} g/dL${record.misLabAlbuminaData ? ` • ${formatShortDateBr(record.misLabAlbuminaData)}` : ''})`;
      } else if (comp.key === 'item10' && record.misLabTibc) {
        extraLab = `\n(LIS: ${record.misLabTibc} mg/dL${record.misLabTibcData ? ` • ${formatShortDateBr(record.misLabTibcData)}` : ''})`;
      } else if (comp.key === 'item8' && record.imc) {
        extraLab = `\n(IMC: ${record.imc} kg/m²)`;
      }

      const compLabel = `${comp.numero}. ${comp.titulo}${comp.subtitulo ? `\n${comp.subtitulo}` : ''}${extraLab}`;

      return [
        compLabel,
        ...comp.opcoes.map(op => {
          const isSel = pts === op.pontos;
          return {
            content: `${isSel ? '[X]' : '[ ]'} ${op.rotulo}`,
            styles: isSel
              ? { fillColor: [209, 250, 229], textColor: [6, 95, 70], fontStyle: 'bold' }
              : {}
          };
        }),
        {
          content: pts !== null ? String(pts) : '___',
          styles: { halign: 'center', fontStyle: 'bold', textColor: pts !== null ? [15, 23, 42] : [148, 163, 184] }
        }
      ];
    });

    runAutoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      tableWidth: contentW,
      theme: 'grid',
      head: [['Componente', '0 (Normal)', '1 (Leve)', '2 (Moderado)', '3 (Grave)', 'Pts']],
      body: bodyRows,
      styles: {
        fontSize: 6.9,
        cellPadding: 1.7,
        lineColor: [203, 213, 225],
        lineWidth: 0.18,
        valign: 'middle',
        textColor: [30, 41, 59]
      },
      headStyles: {
        fillColor: [15, 118, 110],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.2,
        halign: 'left'
      },
      columnStyles: {
        0: { cellWidth: 38, fontStyle: 'bold' },
        1: { cellWidth: 34 },
        2: { cellWidth: 34 },
        3: { cellWidth: 34 },
        4: { cellWidth: 34 },
        5: { cellWidth: 12, halign: 'center' }
      }
    });

    y = doc.lastAutoTable.finalY + 2;

    if (sec === 'A') {
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.6);
      const noteLines = doc.splitTextToSize(MIS_CCM_NOTA, contentW);
      doc.text(noteLines, margin, y + 2);
      y += noteLines.length * 3 + 2.5;
    } else {
      y += 2.5;
    }
  }

  // Caixa de Resultado Total MIS + Conduta
  if (y > pageHeight - 52) {
    doc.addPage();
    y = 14;
  }

  doc.setDrawColor(15, 118, 110);
  doc.setFillColor(240, 253, 250);
  doc.setLineWidth(0.45);
  doc.roundedRect(margin, y, contentW, 31, 2, 2, 'FD');

  doc.setTextColor(15, 118, 110);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  const totalStr = misInfo.total !== null ? `${misInfo.total} / 30 pontos` : '_____ / 30 pontos';
  doc.text(`ESCORE TOTAL MIS (soma dos itens 1 a 10):  ${totalStr}`, margin + 4, y + 6.5);

  doc.setFontSize(8.2);
  doc.setTextColor(
    misInfo.nivel === 'risco' ? 185 : misInfo.nivel === 'atencao' ? 180 : 6,
    misInfo.nivel === 'risco' ? 28 : misInfo.nivel === 'atencao' ? 83 : 95,
    misInfo.nivel === 'risco' ? 28 : misInfo.nivel === 'atencao' ? 9 : 70
  );
  doc.text(
    `Classificação: ${misInfo.rotulo}${misInfo.preenchidos > 0 && misInfo.preenchidos < 10 ? ` (parcial: ${misInfo.preenchidos}/10 itens preenchidos)` : ''}`,
    margin + 4,
    y + 11.2
  );

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text('Interpretação: 0 pts = Ausência de desnutrição/inflamação | > 5 pts = Risco nutricional (Kalantar-Zadeh / literatura brasileira) | 30 pts = Grave.', margin + 4, y + 15.2);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('Observações clínicas / Conduta:', margin + 4, y + 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  const condutaText = record.condutaNutricional || '____________________________________________________________________________________';
  const condLines = doc.splitTextToSize(condutaText, contentW - 8).slice(0, 3);
  doc.text(condLines, margin + 4, y + 24.5);

  y += 37;

  // Assinatura
  if (y > pageHeight - 25) {
    doc.addPage();
    y = 20;
  }
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(pageWidth / 2 - 42, y + 8, pageWidth / 2 + 42, y + 8);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(record.responsavelTecnico || 'Nutricionista Responsável', pageWidth / 2, y + 12, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(record.crnResponsavel || 'CRN', pageWidth / 2, y + 15.5, { align: 'center' });

  // Página 2: Guia Rápido de Inspeção e Palpação (Itens 6 e 7)
  doc.addPage();
  let gy = 16;
  doc.setTextColor(15, 118, 110);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('GUIA RÁPIDO — EXAME FÍSICO (ITENS 6 E 7 DO ESCORE MIS)', margin, gy);
  gy += 6;

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.text('Perda de Gordura Subcutânea (Item 6)', margin, gy);
  gy += 2;
  runAutoTable(doc, {
    startY: gy,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [['Região', 'Normal (0)', 'Leve a Moderada (1–2)', 'Grave (3)']],
    body: MIS_GUIA_GORDURA_SUBCUTANEA.map(r => [r.regiao, r.normal, r.leveModerada, r.grave]),
    styles: { fontSize: 7.8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
  });

  gy = doc.lastAutoTable.finalY + 8;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Perda de Massa Muscular (Item 7)', margin, gy);
  gy += 2;
  runAutoTable(doc, {
    startY: gy,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [['Região', 'Normal (0)', 'Leve a Moderada (1–2)', 'Grave (3)']],
    body: MIS_GUIA_MASSA_MUSCULAR.map(r => [r.regiao, r.normal, r.leveModerada, r.grave]),
    styles: { fontSize: 7.8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
  });

  gy = doc.lastAutoTable.finalY + 8;
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('Referência:', margin, gy);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  const refLines = doc.splitTextToSize(MIS_REFERENCIA, contentW);
  doc.text(refLines, margin, gy + 4.5);

  // Rodapés de página
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('Ficha de Avaliação Nutricional — Escore MIS • Nex-Ai CLINIC', margin, pageHeight - 6.2);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 6.2, { align: 'right' });
  }

  const safeName = String(record.nomeCompleto || 'Paciente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 35);
  const fileName = `Ficha_MIS_${safeName || 'Paciente'}_${new Date().toISOString().slice(0, 10)}.pdf`;

  if (openInNewTab) {
    const url = doc.output('bloburl');
    window.open(url, '_blank');
  } else {
    doc.save(fileName);
  }
  return fileName;
}
