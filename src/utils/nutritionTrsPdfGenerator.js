import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TRS_REFEICOES_24H,
  TRS_METAS_REFERENCIA,
  normalizeTrsArray,
  normalizeRecordatorio24h,
  formatShortDateBr
} from './nutritionTrsQuestions';

function runAutoTable(doc, options) {
  if (typeof doc.autoTable === 'function') {
    doc.autoTable(options);
  } else if (typeof autoTable === 'function') {
    autoTable(doc, options);
  }
}

const chk = (active) => (active ? '[X]' : '[ ]');

export function generateNutritionTrsPdf(record = {}, { openInNewTab = false } = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentW = pageWidth - margin * 2;

  const dataBr = formatShortDateBr(record.dataAvaliacao || record.updatedAt || record.createdAt || new Date().toISOString());
  const sintomas = normalizeTrsArray(record.sintomasGi);
  const estado = normalizeTrsArray(record.estadoFisico);
  const comportamento = normalizeTrsArray(record.comportamento);
  const usoSal = normalizeTrsArray(record.usoSal);
  const rec = normalizeRecordatorio24h(record.recordatorio24h);

  // ================= PÁGINA 1 =================
  doc.setTextColor(14, 116, 144);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('Dialize — UNIDADE BETIM - MG', margin, 12);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.text('FICHA DE ANAMNESE NUTRICIONAL – TRS', pageWidth / 2, 20, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`DATA: ${dataBr || '___/___/______'}`, margin, 26);

  // 1. IDENTIFICAÇÃO
  let y = 29;
  runAutoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [[{ content: '1. IDENTIFICAÇÃO', colSpan: 3 }]],
    headStyles: { fillColor: [224, 242, 254], textColor: [12, 74, 110], fontSize: 8.2, fontStyle: 'bold' },
    styles: { fontSize: 7.7, cellPadding: 2, lineColor: [148, 163, 184], lineWidth: 0.2, textColor: [15, 23, 42] },
    body: [
      [
        { content: `Nome: ${record.nomeCompleto || ''}` },
        { content: `Idade: ${record.idade || ''}` },
        { content: `Sexo: ${chk(record.sexo === 'F')} F   ${chk(record.sexo === 'M')} M` }
      ],
      [
        { content: `Cidade: ${record.cidade || ''}` },
        { content: `TRS: ${chk(record.trsTipo === 'HD')} HD   ${chk(record.trsTipo === 'DP')} DP` },
        { content: `Turno: ${record.turno || ''}  Escala: ${record.escala || ''}  Salão: ${record.salao || ''}` }
      ],
      [
        { content: `Transferência (unidade anterior / tempo): ${record.transferencia || ''}`, colSpan: 2 },
        { content: `Comorbidades: ${chk(record.comorbidades === 'Não')} Não  ${chk(record.comorbidades === 'Sim')} Sim${record.comorbidadesQuais ? ` – ${record.comorbidadesQuais}` : ''}` }
      ]
    ]
  });

  // 2. TRIAGEM CLÍNICA, GASTROINTESTINAL E RENAL
  y = doc.lastAutoTable.finalY + 3;
  runAutoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [[{ content: '2. TRIAGEM CLÍNICA, GASTROINTESTINAL E RENAL', colSpan: 2 }]],
    headStyles: { fillColor: [224, 242, 254], textColor: [12, 74, 110], fontSize: 8.2, fontStyle: 'bold' },
    styles: { fontSize: 7.6, cellPadding: 2, lineColor: [148, 163, 184], lineWidth: 0.2, textColor: [15, 23, 42] },
    body: [
      [
        `Apetite: ${chk(record.apetite === 'Excelente')} Excelente  ${chk(record.apetite === 'Bom')} Bom  ${chk(record.apetite === 'Regular')} Regular  ${chk(record.apetite === 'Ruim')} Ruim`,
        `${chk(record.apetiteVariacao === 'Aumentou')} Aumentou  ${chk(record.apetiteVariacao === 'Diminuiu')} Diminuiu  Tempo/causa: ${record.apetiteTempoCausa || ''}`
      ],
      [
        `Distúrbios mastigação / deglutição: ${chk(record.disturbiosMastigacaoDegluticao === 'Não')} Não  ${chk(record.disturbiosMastigacaoDegluticao === 'Sim')} Sim`,
        `Sintomas GI: ${chk(sintomas.includes('Náuseas'))} Náuseas  ${chk(sintomas.includes('Vômitos'))} Vômitos  ${chk(sintomas.includes('Gastrite'))} Gastrite  ${chk(sintomas.includes('Pirose'))} Pirose`
      ],
      [
        `${chk(sintomas.includes('Plenitude gástrica'))} Plenitude gástrica  ${chk(sintomas.includes('Saciedade precoce'))} Saciedade precoce`,
        `Alergia / intolerância: ${chk(record.alergiaIntolerancia === 'Não')} Não  ${chk(record.alergiaIntolerancia === 'Sim')} Sim${record.alergiaQuais ? ` – ${record.alergiaQuais}` : ''}`
      ],
      [
        `Intestino: ${chk(record.intestino === 'Normal')} Normal  ${chk(record.intestino === 'Constipação')} Constipação  ${chk(record.intestino === 'Diarreia')} Diarreia  ${chk(record.intestino === 'Irregular')} Irregular`,
        `Diurese: ${chk(record.diurese === 'Anúria')} Anúria  ${chk(record.diurese === 'Oligúria')} Oligúria  ${chk(record.diurese === 'Normal')} Normal  24h: ${record.diurese24hMl || '____'} mL`
      ]
    ]
  });

  // 3. CONTEXTO SOCIAL, HÁBITOS E EXAME FÍSICO
  y = doc.lastAutoTable.finalY + 3;
  runAutoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [[{ content: '3. CONTEXTO SOCIAL, HÁBITOS E EXAME FÍSICO', colSpan: 3 }]],
    headStyles: { fillColor: [224, 242, 254], textColor: [12, 74, 110], fontSize: 8.2, fontStyle: 'bold' },
    styles: { fontSize: 7.6, cellPadding: 2, lineColor: [148, 163, 184], lineWidth: 0.2, textColor: [15, 23, 42] },
    body: [
      [
        `Mora com: ${record.moraCom || ''}`,
        `Prepara refeições: ${record.preparaRefeicoes || ''}`,
        `Come fora: ${chk(record.comeFora === 'Não')} Não  ${chk(record.comeFora === 'Sim')} Sim`
      ],
      [
        `Atividade física: ${chk(record.atividadeFisica === 'Não')} Não  ${chk(record.atividadeFisica === 'Sim')} Sim`,
        { content: `Tipo / frequência: ${record.atividadeTipoFreq || ''}`, colSpan: 2 }
      ],
      [
        `Tabagismo: ${chk(record.tabagismo === 'Não')} Não  ${chk(record.tabagismo === 'Sim')} Sim  Qtd.: ${record.tabagismoQtd || ''}`,
        { content: `Etilismo: ${chk(record.etilismo === 'Não')} Não  ${chk(record.etilismo === 'Sim')} Sim  Qual/freq.: ${record.etilismoQualFreq || ''}`, colSpan: 2 }
      ],
      [
        `Ingestão hídrica / dia: ${record.ingestaoHidricaDia || ''}`,
        { content: `Suplemento / módulo: ${chk(record.suplementoModulo === 'Não')} Não  ${chk(record.suplementoModulo === 'Sim')} Sim${record.suplementoQualQtd ? ` – ${record.suplementoQualQtd}` : ''}`, colSpan: 2 }
      ],
      [
        { content: `Estado: ${chk(estado.includes('Hidratado'))} Hidratado  ${chk(estado.includes('Desidratado'))} Desidratado  ${chk(estado.includes('Normocorado'))} Normocorado  ${chk(estado.includes('Hipocorado'))} Hipocorado`, colSpan: 3 }
      ],
      [
        `Edema: ${chk(record.edema === 'Sem')} Sem  ${chk(record.edema === 'Com')} Com${record.edemaLocal ? ` – Local: ${record.edemaLocal}` : ''}`,
        { content: `Lesões / úlceras: ${chk(record.lesoesUlceras === 'Não')} Não  ${chk(record.lesoesUlceras === 'Sim')} Sim${record.lesoesLocal ? ` – Local: ${record.lesoesLocal}` : ''}`, colSpan: 2 }
      ],
      [
        { content: `Comportamento: ${chk(comportamento.includes('Alerta'))} Alerta  ${chk(comportamento.includes('Sonolento'))} Sonolento  ${chk(comportamento.includes('Orientado'))} Orientado  ${chk(comportamento.includes('Desorientado T/E'))} Desorientado T/E`, colSpan: 3 }
      ],
      [
        `Mobilidade: ${chk(record.mobilidade === 'Deambula')} Deambula  ${chk(record.mobilidade === 'Cadeirante')} Cadeirante  ${chk(record.mobilidade === 'Acamado')} Acamado`,
        { content: `Observações: ${record.observacoesFisico || ''}`, colSpan: 2 }
      ]
    ]
  });

  // ================= PÁGINA 2 =================
  doc.addPage();
  doc.setTextColor(14, 116, 144);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('Dialize — UNIDADE BETIM - MG', margin, 12);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12.5);
  doc.text('FICHA DE ANAMNESE NUTRICIONAL – TRS (HD / DP)', pageWidth / 2, 19, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Paciente: ${record.nomeCompleto || ''}    |    Data: ${dataBr || '___/___/______'}`, pageWidth / 2, 24.5, { align: 'center' });

  // 4. RECORDATÓRIO 24H
  runAutoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [
      [{ content: '4. RECORDATÓRIO ALIMENTAR DE 24 HORAS E PADRÃO ALIMENTAR', colSpan: 3 }],
      ['Refeição', 'Alimento / preparação', 'Quantidade']
    ],
    headStyles: { fillColor: [224, 242, 254], textColor: [12, 74, 110], fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 7.7, cellPadding: 2.2, lineColor: [148, 163, 184], lineWidth: 0.2, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold' },
      1: { cellWidth: 112 },
      2: { cellWidth: contentW - 146 }
    },
    body: [
      ...TRS_REFEICOES_24H.map(m => [m.label, rec[m.key]?.alimento || '', rec[m.key]?.quantidade || '']),
      [{ content: `Fim de semana: ${record.fimDeSemana || ''}`, colSpan: 3 }],
      [{ content: `Preferências alimentares: ${record.preferenciasAlimentares || ''}`, colSpan: 3 }],
      [{ content: `Sal: ${chk(record.sal === 'Não')} Não  ${chk(record.sal === 'Sim')} Sim  Tipo: ${record.salTipo || ''}   Quantidade: ${chk(record.salQuantidade === 'Pouco')} Pouco  ${chk(record.salQuantidade === 'Normal')} Normal  ${chk(record.salQuantidade === 'Muito')} Muito`, colSpan: 3 }],
      [{ content: `Uso do sal: ${chk(usoSal.includes('Cocção'))} Cocção  ${chk(usoSal.includes('Mesa'))} Mesa   |   Temperos / ervas: ${chk(record.temperosErvas === 'Não')} Não  ${chk(record.temperosErvas === 'Sim')} Sim${record.temperosQuais ? ` – ${record.temperosQuais}` : ''}`, colSpan: 3 }]
    ]
  });

  // 5. ANTROPOMETRIA, NECESSIDADES E CONDUTA
  y = doc.lastAutoTable.finalY + 3.5;
  runAutoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [[{ content: '5. ANTROPOMETRIA, NECESSIDADES E CONDUTA', colSpan: 3 }]],
    headStyles: { fillColor: [224, 242, 254], textColor: [12, 74, 110], fontSize: 8.2, fontStyle: 'bold' },
    styles: { fontSize: 7.7, cellPadding: 2, lineColor: [148, 163, 184], lineWidth: 0.2, textColor: [15, 23, 42] },
    body: [
      [{ content: `Alteração de peso nos últimos 6 meses: ${chk(record.alteracaoPeso6m === 'Não')} Não  ${chk(record.alteracaoPeso6m === 'Sim')} Sim   Causa: ${record.alteracaoPesoCausa || ''}`, colSpan: 3 }],
      [`Peso seco: ${record.pesoSeco || '_____'} kg`, `Peso pré-HD: ${record.pesoPreHd || '_____'} kg`, `Peso pós-HD: ${record.pesoPosHd || '_____'} kg`],
      [`Altura: ${record.altura || '_____'} m`, `IMC: ${record.imc || '_____'} kg/m²`, `Peso ideal: ${record.pesoIdeal || '_____'} kg`],
      [`CB: ${record.cb || '_____'} cm`, `Ad: ${record.adPercentual || '_____'}%  Classif.: ${record.cbClassificacao || ''}`, `CP: ${record.cp || '_____'} cm`],
      [`GET: ${record.getKcalDia || '_____'} kcal/dia`, `PTN: ${record.ptnGDia || '_____'} g/dia`, `Status: ${record.statusAcompanhamento || 'Triagem'}`],
      [{ content: `Metas usuais de referência: ${TRS_METAS_REFERENCIA}`, colSpan: 3, styles: { fillColor: [248, 250, 252], fontStyle: 'bold' } }],
      [{ content: `DN: ${record.dn || ''}`, colSpan: 3 }],
      [{ content: `Dieta prévia: ${chk(record.dietaPrevia === 'Não')} Não  ${chk(record.dietaPrevia === 'Sim')} Sim${record.dietaPreviaQual ? ` – ${record.dietaPreviaQual}` : ''}`, colSpan: 3 }]
    ]
  });

  // CONDUTA / ASSINATURA
  y = doc.lastAutoTable.finalY + 4;
  runAutoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    theme: 'grid',
    head: [[{ content: 'CONDUTA / PLANO DE CUIDADO NUTRICIONAL', colSpan: 2 }]],
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontSize: 8.2, fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 3, lineColor: [148, 163, 184], lineWidth: 0.2, textColor: [15, 23, 42] },
    body: [
      [{ content: record.condutaNutricional || '\n\n\n', colSpan: 2, styles: { minCellHeight: 28 } }],
      [`Nutricionista: ${record.responsavelTecnico || ''}`, `CRN: ${record.crnResponsavel || ''}`],
      [{ content: `Data: ${dataBr || '___/___/______'}`, colSpan: 1 }, { content: 'Assinatura: ______________________________________', colSpan: 1 }]
    ]
  });

  // Rodapé nas 2 páginas
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('Ficha de Anamnese Nutricional – Terapia Renal Substitutiva (TRS) • Nex-Ai CLINIC', margin, pageHeight - 6);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 6, { align: 'right' });
  }

  const safeName = String(record.nomeCompleto || 'Paciente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 35);
  const fileName = `Ficha_Nutricional_TRS_${safeName || 'Paciente'}_${new Date().toISOString().slice(0, 10)}.pdf`;

  if (openInNewTab) {
    window.open(doc.output('bloburl'), '_blank');
  } else {
    doc.save(fileName);
  }
  return fileName;
}
