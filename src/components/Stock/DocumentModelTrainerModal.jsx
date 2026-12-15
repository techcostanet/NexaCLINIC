import React, { useState } from 'react';
import {
  X, UploadCloud, Sparkles, CheckCircle2, FileText, CreditCard,
  Trash2, Eye, BookOpen, Play, RefreshCw, Edit3
} from 'lucide-react';
import { parseDanfePdf } from '../../utils/danfePdfParser';
import { parseBoletoPdf, parseBoletoImage, formatDigitableLine } from '../../utils/boletoParser';
import { renderPdfPreviewDataUrl } from '../../utils/pdfVisualExtractor';
import { buildLearnedModelPayload, cleanDigitsOnly } from '../../utils/documentModelsEngine';

function formatCnpjDisplay(val) {
  const d = cleanDigitsOnly(val);
  if (d.length !== 14) return val || '';
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`;
}

const EMPTY_INVOICE_FIELDS = {
  modelName: '',
  invoiceType: 'service',
  number: '',
  series: '',
  dpsNumber: '',
  competence: '',
  issueDate: '',
  grossValue: '',
  totalRetentions: '',
  totalValue: '',
  irrfValue: '',
  csrfValue: '',
  inssValue: '',
  issqnValue: '',
  ibsCbsTotal: '',
  accessKey: '',
  supplierName: '',
  supplierCnpj: '',
  supplierPhone: '',
  supplierEmail: '',
  supplierAddress: '',
  supplierCity: '',
  serviceCategory: 'Serviços Terceirizados',
  serviceDescription: '',
  notes: ''
};

const EMPTY_BOLETO_FIELDS = {
  modelName: '',
  bankName: '',
  bankCode: '',
  digitableLine: '',
  barcode: '',
  barcodeAccountSignature: '',
  beneficiaryName: '',
  beneficiaryCnpj: '',
  agencyCode: '',
  wallet: '',
  especieDoc: 'DM',
  documentNumber: '',
  nossoNumero: '',
  documentDate: '',
  dueDate: '',
  amount: '',
  instructions: ''
};

export default function DocumentModelTrainerModal({
  isOpen,
  onClose,
  models = [],
  onSaveModel,
  onDeleteModel,
  onImportInvoice
}) {
  const [subTab, setSubTab] = useState('learn'); // 'learn' | 'catalog'
  const [docCategory, setDocCategory] = useState('invoice'); // 'invoice' | 'boleto'
  const [editingModelId, setEditingModelId] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [rawLines, setRawLines] = useState([]);
  const [rawText, setRawText] = useState('');
  const [showRawText, setShowRawText] = useState(false);
  const [usedOcr, setUsedOcr] = useState(false);
  const [matchedBadge, setMatchedBadge] = useState('');

  const [invoiceFields, setInvoiceFields] = useState(EMPTY_INVOICE_FIELDS);
  const [boletoFields, setBoletoFields] = useState(EMPTY_BOLETO_FIELDS);

  if (!isOpen) return null;

  const resetForm = (nextCategory = docCategory) => {
    setEditingModelId('');
    setPreviewUrl('');
    setUploadedFileName('');
    setRawLines([]);
    setRawText('');
    setUsedOcr(false);
    setMatchedBadge('');
    setFeedback(null);
    setStatusMsg('');
    if (nextCategory === 'invoice') {
      setInvoiceFields(EMPTY_INVOICE_FIELDS);
    } else {
      setBoletoFields(EMPTY_BOLETO_FIELDS);
    }
  };

  const handleFileSelect = async (file) => {
    if (!file) return;
    setLoading(true);
    setFeedback(null);
    setUploadedFileName(file.name);
    setStatusMsg('Extraindo camadas do documento, QR Code / Código de Barras e OCR visual...');

    try {
      const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';

      if (docCategory === 'invoice') {
        const buffer = await file.arrayBuffer();
        const preview = isPdf ? await renderPdfPreviewDataUrl(buffer.slice(0), 1.35) : '';
        setPreviewUrl(preview);

        const parsed = await parseDanfePdf(buffer, file.name);
        setRawLines(parsed.rawLines || []);
        setRawText(parsed.rawText || '');
        setUsedOcr(Boolean(parsed.usedOcr));
        setMatchedBadge(parsed.matchedModelName || '');

        const cleanSupName = (parsed.supplierName || '').includes('Identificado via PDF')
          ? ''
          : (parsed.supplierName || '');

        setInvoiceFields({
          modelName: cleanSupName
            ? `${parsed.invoiceType === 'service' ? 'NFS-e / DANFSe' : 'DANFE NF-e'} — ${cleanSupName}`
            : `Modelo Nota — ${file.name.replace(/\.pdf$/i, '')}`,
          invoiceType: parsed.invoiceType || 'service',
          number: parsed.isFallbackNumber ? '' : (parsed.number || ''),
          series: parsed.series || '',
          dpsNumber: parsed.dpsNumber || '',
          competence: parsed.competence || '',
          issueDate: parsed.issueDate || '',
          grossValue: parsed.grossValue > 0 ? String(parsed.grossValue) : '',
          totalRetentions: parsed.totalRetentions > 0 ? String(parsed.totalRetentions) : '',
          totalValue: parsed.totalValue > 0 ? String(parsed.totalValue) : '',
          irrfValue: parsed.taxes?.irrfValue > 0 ? String(parsed.taxes.irrfValue) : '',
          csrfValue: parsed.taxes?.csrfValue > 0 ? String(parsed.taxes.csrfValue) : '',
          inssValue: parsed.taxes?.inssValue > 0 ? String(parsed.taxes.inssValue) : '',
          issqnValue: parsed.taxes?.issqnValue > 0 ? String(parsed.taxes.issqnValue) : '',
          ibsCbsTotal: parsed.taxes?.ibsCbsTotal > 0 ? String(parsed.taxes.ibsCbsTotal) : '',
          accessKey: parsed.accessKey || '',
          supplierName: cleanSupName,
          supplierCnpj: formatCnpjDisplay(parsed.supplierCnpj || ''),
          supplierPhone: parsed.supplierPhone || '',
          supplierEmail: parsed.supplierEmail || '',
          supplierAddress: parsed.supplierAddress || '',
          supplierCity: parsed.supplierCity || '',
          serviceCategory: parsed.serviceCategory || 'Serviços Terceirizados',
          serviceDescription: parsed.isFallbackDescription ? '' : (parsed.serviceDescription || ''),
          notes: parsed.notes || ''
        });

        setFeedback({
          type: 'success',
          text: `Leitura concluída${parsed.usedOcr ? ' com OCR Visual de alta definição' : ''}! Confira ou ajuste os campos ao lado e clique em "Gravar" para o sistema aprender definitivamente este modelo.`
        });
      } else {
        let parsed;
        if (isPdf) {
          const buffer = await file.arrayBuffer();
          const preview = await renderPdfPreviewDataUrl(buffer.slice(0), 1.35);
          setPreviewUrl(preview);
          parsed = await parseBoletoPdf(buffer);
        } else {
          setPreviewUrl(URL.createObjectURL(file));
          parsed = await parseBoletoImage(file);
        }

        setRawLines(parsed.rawLines || []);
        setRawText(parsed.rawText || '');
        setUsedOcr(Boolean(parsed.usedOcr));
        setMatchedBadge(parsed.matchedModelName || '');

        setBoletoFields({
          modelName: `Boleto ${parsed.bankName || 'Bancário'} — ${parsed.beneficiaryName || file.name.replace(/\.(pdf|png|jpe?g)$/i, '')}`,
          bankName: parsed.bankName || '',
          bankCode: parsed.bankCode || '',
          digitableLine: parsed.formattedLine || formatDigitableLine(parsed.digitableLine || ''),
          barcode: parsed.barcode || '',
          barcodeAccountSignature: parsed.barcodeAccountSignature || '',
          beneficiaryName: parsed.beneficiaryName || '',
          beneficiaryCnpj: formatCnpjDisplay(parsed.beneficiaryCnpj || ''),
          agencyCode: parsed.agencyCode || '',
          wallet: parsed.wallet || '',
          especieDoc: parsed.especieDoc || 'DM',
          documentNumber: parsed.documentNumber || '',
          nossoNumero: parsed.nossoNumero || '',
          documentDate: parsed.documentDate || '',
          dueDate: parsed.dueDate || '',
          amount: parsed.amount ? String(parsed.amount) : '',
          instructions: parsed.instructions || ''
        });

        setFeedback({
          type: 'success',
          text: `Boleto analisado${parsed.usedOcr ? ' (Código de Barras + OCR Visual)' : ''}! Confira todos os campos e observações/instruções e clique em "Gravar".`
        });
      }
    } catch (err) {
      console.error('Erro ao analisar documento no aprendizado:', err);
      setFeedback({
        type: 'error',
        text: err.message || 'Não foi possível analisar o arquivo enviado.'
      });
    } finally {
      setLoading(false);
      setStatusMsg('');
    }
  };

  const handleSaveClick = async (alsoImport = false) => {
    const activeFields = docCategory === 'invoice' ? invoiceFields : boletoFields;
    if (docCategory === 'invoice' && !activeFields.supplierName && !cleanDigitsOnly(activeFields.supplierCnpj)) {
      setFeedback({ type: 'error', text: 'Informe ao menos o Fornecedor ou CNPJ para gravar o modelo da nota.' });
      return;
    }
    if (docCategory === 'boleto' && !activeFields.beneficiaryName && !cleanDigitsOnly(activeFields.beneficiaryCnpj) && !activeFields.barcodeAccountSignature) {
      setFeedback({ type: 'error', text: 'Informe o Beneficiário, CNPJ ou leia um código de barras válido para gravar o modelo do boleto.' });
      return;
    }

    setLoading(true);
    try {
      const payload = buildLearnedModelPayload({
        existingId: editingModelId,
        docCategory,
        modelName: activeFields.modelName,
        rawLines,
        fullText: rawText,
        fields: activeFields,
        barcode44: docCategory === 'boleto' ? boletoFields.barcode : ''
      });

      if (onSaveModel) {
        await onSaveModel(payload, activeFields);
      }

      if (alsoImport && docCategory === 'invoice' && onImportInvoice) {
        onImportInvoice(invoiceFields, payload);
        onClose();
        return;
      }

      setFeedback({
        type: 'success',
        text: `Modelo "${payload.modelName}" gravado com sucesso! Todas as próximas notas/boletos deste padrão serão preenchidos integralmente.`
      });
    } catch (err) {
      console.error('Erro ao gravar modelo:', err);
      setFeedback({ type: 'error', text: 'Falha ao gravar modelo: ' + (err.message || 'Erro desconhecido') });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadModelToEdit = (m) => {
    setEditingModelId(m.id);
    setPreviewUrl('');
    setUploadedFileName('');
    setRawLines([]);
    setRawText('');
    setMatchedBadge(m.modelName);

    if (m.docCategory === 'boleto') {
      setDocCategory('boleto');
      setBoletoFields({
        modelName: m.modelName || '',
        bankName: m.bankName || '',
        bankCode: m.bankCode || '',
        digitableLine: '',
        barcode: '',
        barcodeAccountSignature: m.barcodeAccountSignature || '',
        beneficiaryName: m.beneficiaryName || '',
        beneficiaryCnpj: formatCnpjDisplay(m.beneficiaryCnpj || ''),
        agencyCode: m.agencyCode || '',
        wallet: m.wallet || '',
        especieDoc: m.especieDoc || 'DM',
        documentNumber: m.sampleDocumentNumber || '',
        nossoNumero: '',
        documentDate: '',
        dueDate: '',
        amount: m.sampleValue ? String(m.sampleValue) : '',
        instructions: m.defaultInstructions || ''
      });
    } else {
      setDocCategory('invoice');
      setInvoiceFields({
        modelName: m.modelName || '',
        invoiceType: m.invoiceType || 'service',
        number: m.sampleNumber || '',
        series: '',
        dpsNumber: '',
        competence: '',
        issueDate: '',
        grossValue: m.sampleGrossValue ? String(m.sampleGrossValue) : '',
        totalRetentions: m.sampleRetentions ? String(m.sampleRetentions) : '',
        totalValue: m.sampleValue ? String(m.sampleValue) : '',
        irrfValue: '',
        csrfValue: '',
        inssValue: '',
        issqnValue: '',
        ibsCbsTotal: '',
        accessKey: '',
        supplierName: m.supplierName || '',
        supplierCnpj: formatCnpjDisplay(m.supplierCnpj || ''),
        supplierPhone: m.supplierPhone || '',
        supplierEmail: m.supplierEmail || '',
        supplierAddress: m.supplierAddress || '',
        supplierCity: m.supplierCity || '',
        serviceCategory: m.defaultCategory || 'Serviços Terceirizados',
        serviceDescription: m.defaultServiceDescription || '',
        notes: m.defaultNotes || ''
      });
    }
    setSubTab('learn');
  };

  const invoiceModelsCount = models.filter(m => m.docCategory === 'invoice').length;
  const boletoModelsCount = models.filter(m => m.docCategory === 'boleto').length;

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={styles.iconBox}>
              <Sparkles size={20} color="#fff" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                Modelos
              </h2>
              <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                Aprendizado inteligente de Notas Fiscais em PDF e Boletos Bancários ({invoiceModelsCount} notas • {boletoModelsCount} boletos)
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={styles.tabGroup}>
              <button
                type="button"
                onClick={() => setSubTab('learn')}
                style={{ ...styles.tabBtn, ...(subTab === 'learn' ? styles.tabBtnActive : {}) }}
              >
                <Sparkles size={14} /> Aprender
              </button>
              <button
                type="button"
                onClick={() => setSubTab('catalog')}
                style={{ ...styles.tabBtn, ...(subTab === 'catalog' ? styles.tabBtnActive : {}) }}
              >
                <BookOpen size={14} /> Catálogo ({models.length})
              </button>
            </div>

            <button type="button" onClick={onClose} style={styles.closeBtn} title="Fechar">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={styles.body}>
          {feedback && (
            <div style={{
              ...styles.feedbackBanner,
              backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
              borderColor: feedback.type === 'error' ? '#fecaca' : '#bbf7d0',
              color: feedback.type === 'error' ? '#991b1b' : '#166534'
            }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{feedback.text}</span>
              <button type="button" onClick={() => setFeedback(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
                <X size={14} />
              </button>
            </div>
          )}

          {subTab === 'catalog' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '0.85rem' }}>
                {models.map(m => {
                  const isBoleto = m.docCategory === 'boleto';
                  return (
                    <div key={m.id} style={styles.modelCard}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <span style={{
                          ...styles.typeBadge,
                          backgroundColor: isBoleto ? '#e0f2fe' : '#fef3c7',
                          color: isBoleto ? '#0369a1' : '#b45309'
                        }}>
                          {isBoleto ? <CreditCard size={12} /> : <FileText size={12} />}
                          {isBoleto ? 'Boleto' : 'Nota'}
                        </span>
                        <div style={{ display: 'flex', gap: '0.3rem' }}>
                          <button
                            type="button"
                            onClick={() => handleLoadModelToEdit(m)}
                            style={styles.smallActionBtn}
                            title="Editar"
                          >
                            <Edit3 size={13} /> Editar
                          </button>
                          {!m.isBuiltIn && onDeleteModel && (
                            <button
                              type="button"
                              onClick={() => onDeleteModel(m.id)}
                              style={{ ...styles.smallActionBtn, color: '#dc2626', borderColor: '#fecaca', backgroundColor: '#fef2f2' }}
                              title="Excluir"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      <h4 style={{ margin: '0.5rem 0 0.25rem 0', fontSize: '0.92rem', color: '#0f172a' }}>
                        {m.modelName}
                      </h4>

                      <div style={{ fontSize: '0.78rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                        <div>
                          <strong>Fornecedor:</strong> {isBoleto ? (m.beneficiaryName || '-') : (m.supplierName || '-')}
                        </div>
                        <div>
                          <strong>CNPJ:</strong> {formatCnpjDisplay(isBoleto ? m.beneficiaryCnpj : m.supplierCnpj) || '-'}
                        </div>
                        {isBoleto && (
                          <div>
                            <strong>Banco:</strong> {m.bankName || m.bankCode || '-'} {m.agencyCode ? `• Ag/Conta: ${m.agencyCode}` : ''} {m.wallet ? `• Cart. ${m.wallet}` : ''}
                          </div>
                        )}
                        {!isBoleto && m.defaultServiceDescription && (
                          <div style={{ color: '#64748b', fontSize: '0.74rem', marginTop: '0.2rem' }}>
                            <strong>Serviço:</strong> {m.defaultServiceDescription.slice(0, 110)}{m.defaultServiceDescription.length > 110 ? '...' : ''}
                          </div>
                        )}
                        {(m.defaultNotes || m.defaultInstructions) && (
                          <div style={{ backgroundColor: '#f8fafc', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.72rem', color: '#334155', marginTop: '0.3rem' }}>
                            <strong>Observações:</strong> {(m.defaultNotes || m.defaultInstructions).slice(0, 130)}{(m.defaultNotes || m.defaultInstructions).length > 130 ? '...' : ''}
                          </div>
                        )}
                      </div>

                      <div style={{ marginTop: '0.6rem', paddingTop: '0.45rem', borderTop: '1px dashed #e2e8f0', display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b' }}>
                        <span>Âncoras: <strong>{Array.isArray(m.anchors) ? m.anchors.length : 0}</strong></span>
                        <span>{m.isBuiltIn ? 'Modelo Nativo Homologado' : 'Aprendido pelo Usuário'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Seletor de Tipo: Nota Fiscal vs Boleto */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => { setDocCategory('invoice'); resetForm('invoice'); }}
                    style={{
                      ...styles.docKindBtn,
                      ...(docCategory === 'invoice' ? styles.docKindBtnInvoiceActive : {})
                    }}
                  >
                    <FileText size={16} /> Nota
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDocCategory('boleto'); resetForm('boleto'); }}
                    style={{
                      ...styles.docKindBtn,
                      ...(docCategory === 'boleto' ? styles.docKindBtnBoletoActive : {})
                    }}
                  >
                    <CreditCard size={16} /> Boleto
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {usedOcr && (
                    <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem', borderRadius: '999px', backgroundColor: '#ede9fe', color: '#6d28d9', fontWeight: 700 }}>
                      OCR Visual Ativo
                    </span>
                  )}
                  {matchedBadge && (
                    <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 700 }}>
                      ✓ Reconhecido: {matchedBadge}
                    </span>
                  )}
                  <button type="button" onClick={() => resetForm(docCategory)} style={styles.smallActionBtn}>
                    <RefreshCw size={13} /> Limpar
                  </button>
                </div>
              </div>

              {/* Grid Principal: Esquerda (Upload + Preview + Texto OCR) | Direita (Todos os Campos do Modelo) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.15rem', alignItems: 'start' }}>
                {/* Coluna Esquerda: Upload & Preview */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <label style={styles.dropArea}>
                    <input
                      type="file"
                      accept={docCategory === 'invoice' ? '.pdf,application/pdf' : '.pdf,application/pdf,image/*'}
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileSelect(f);
                        e.target.value = '';
                      }}
                    />
                    <UploadCloud size={34} color={docCategory === 'invoice' ? '#f59e0b' : '#0284c7'} />
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', marginTop: '0.35rem' }}>
                      {loading
                        ? 'Analisando documento...'
                        : (uploadedFileName || (docCategory === 'invoice' ? 'Clique para enviar o PDF da Nota Fiscal' : 'Clique para enviar o PDF ou Imagem do Boleto'))}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                      {statusMsg || 'Extrai texto nativo, QR Code fiscal, código de barras ITF-25 e OCR visual (mesmo em PDFs sem texto selecionável)'}
                    </div>
                  </label>

                  {previewUrl && (
                    <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#f8fafc' }}>
                      <div style={{ padding: '0.4rem 0.75rem', backgroundColor: '#e2e8f0', fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Visualização</span>
                        {rawLines.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowRawText(v => !v)}
                            style={{ background: 'none', border: 'none', color: '#0369a1', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                          >
                            <Eye size={13} /> {showRawText ? 'Ocultar' : `Texto (${rawLines.length})`}
                          </button>
                        )}
                      </div>
                      <div style={{ maxHeight: '420px', overflowY: 'auto', padding: '0.5rem', textAlign: 'center' }}>
                        <img src={previewUrl} alt="Preview do documento" style={{ maxWidth: '100%', height: 'auto', borderRadius: '4px', boxShadow: '0 1px 4px rgba(0,0,0,0.12)' }} />
                      </div>
                    </div>
                  )}

                  {showRawText && rawLines.length > 0 && (
                    <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.65rem', backgroundColor: '#0f172a', color: '#e2e8f0', maxHeight: '220px', overflowY: 'auto', fontSize: '0.72rem', fontFamily: 'monospace' }}>
                      {rawLines.map((ln, idx) => (
                        <div key={idx} style={{ padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                          <span style={{ color: '#64748b', marginRight: '6px' }}>{idx + 1}.</span>
                          {ln}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Coluna Direita: Todos os Campos Editáveis para Aprendizado */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {docCategory === 'invoice' ? (
                    <>
                      <div style={styles.grid2}>
                        <div className="form-group">
                          <label style={styles.label}>Modelo *</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.modelName}
                            onChange={e => setInvoiceFields(p => ({ ...p, modelName: e.target.value }))}
                            placeholder="Ex: DANFSe Nacional — Fornecedor"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Tipo</label>
                          <select
                            className="form-control"
                            value={invoiceFields.invoiceType}
                            onChange={e => setInvoiceFields(p => ({ ...p, invoiceType: e.target.value }))}
                          >
                            <option value="service">Serviço (NFS-e / DANFSe)</option>
                            <option value="product">Produto (NF-e / DANFE)</option>
                          </select>
                        </div>
                      </div>

                      <div style={styles.grid4}>
                        <div className="form-group">
                          <label style={styles.label}>Nota</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.number}
                            onChange={e => setInvoiceFields(p => ({ ...p, number: e.target.value }))}
                            placeholder="Nº NF"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Série</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.series}
                            onChange={e => setInvoiceFields(p => ({ ...p, series: e.target.value }))}
                            placeholder="100"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>DPS</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.dpsNumber}
                            onChange={e => setInvoiceFields(p => ({ ...p, dpsNumber: e.target.value }))}
                            placeholder="Nº DPS"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Competência</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.competence}
                            onChange={e => setInvoiceFields(p => ({ ...p, competence: e.target.value }))}
                            placeholder="MM/AAAA"
                          />
                        </div>
                      </div>

                      <div style={styles.grid3}>
                        <div className="form-group">
                          <label style={styles.label}>Emissão</label>
                          <input
                            type="date"
                            className="form-control"
                            value={invoiceFields.issueDate}
                            onChange={e => setInvoiceFields(p => ({ ...p, issueDate: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Líquido</label>
                          <input
                            type="number"
                            step="0.01"
                            className="form-control"
                            style={{ fontWeight: 700, color: '#0369a1' }}
                            value={invoiceFields.totalValue}
                            onChange={e => setInvoiceFields(p => ({ ...p, totalValue: e.target.value }))}
                            placeholder="0.00"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Categoria</label>
                          <select
                            className="form-control"
                            value={invoiceFields.serviceCategory}
                            onChange={e => setInvoiceFields(p => ({ ...p, serviceCategory: e.target.value }))}
                          >
                            <option value="Serviços Terceirizados">Serviços Terceirizados</option>
                            <option value="Manutenção e Calibração">Manutenção e Calibração</option>
                            <option value="Serviços Médicos e Laboratoriais">Serviços Médicos e Laboratoriais</option>
                            <option value="Limpeza e Destinação de Resíduos">Limpeza e Destinação de Resíduos</option>
                            <option value="Tecnologia da Informação">Tecnologia da Informação</option>
                            <option value="TI, Telecom & Softwares de Saúde">Telecom e TI</option>
                            <option value="Consultoria e Assessoria">Consultoria e Assessoria</option>
                            <option value="Utilidades Hospitalares">Utilidades Hospitalares</option>
                            <option value="Outros Serviços">Outros Serviços</option>
                          </select>
                        </div>
                      </div>

                      <div style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', marginBottom: '0.55rem' }}>
                        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#334155', marginBottom: '0.45rem' }}>
                          Impostos e Retenções (NFS-e)
                        </div>
                        <div style={styles.grid3}>
                          <div className="form-group" style={{ marginBottom: '0.35rem' }}>
                            <label style={styles.label}>Bruto</label>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control"
                              value={invoiceFields.grossValue}
                              onChange={e => setInvoiceFields(p => ({ ...p, grossValue: e.target.value }))}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: '0.35rem' }}>
                            <label style={styles.label}>Retenções</label>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control"
                              value={invoiceFields.totalRetentions}
                              onChange={e => setInvoiceFields(p => ({ ...p, totalRetentions: e.target.value }))}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: '0.35rem' }}>
                            <label style={styles.label}>IRRF</label>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control"
                              value={invoiceFields.irrfValue}
                              onChange={e => setInvoiceFields(p => ({ ...p, irrfValue: e.target.value }))}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <div style={styles.grid3}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={styles.label}>CSRF</label>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control"
                              value={invoiceFields.csrfValue}
                              onChange={e => setInvoiceFields(p => ({ ...p, csrfValue: e.target.value }))}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={styles.label}>ISSQN</label>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control"
                              value={invoiceFields.issqnValue}
                              onChange={e => setInvoiceFields(p => ({ ...p, issqnValue: e.target.value }))}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={styles.label}>IBS/CBS</label>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control"
                              value={invoiceFields.ibsCbsTotal}
                              onChange={e => setInvoiceFields(p => ({ ...p, ibsCbsTotal: e.target.value }))}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="form-group">
                        <label style={styles.label}>Chave</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}
                          value={invoiceFields.accessKey}
                          onChange={e => setInvoiceFields(p => ({ ...p, accessKey: e.target.value }))}
                          placeholder="Chave de 50 dígitos (NFS-e), 44 dígitos (NF-e) ou código"
                        />
                      </div>

                      <div style={styles.grid2}>
                        <div className="form-group">
                          <label style={styles.label}>Fornecedor *</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.supplierName}
                            onChange={e => setInvoiceFields(p => ({ ...p, supplierName: e.target.value }))}
                            placeholder="Razão Social do Emitente"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>CNPJ *</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.supplierCnpj}
                            onChange={e => setInvoiceFields(p => ({ ...p, supplierCnpj: e.target.value }))}
                            placeholder="00.000.000/0001-00"
                          />
                        </div>
                      </div>

                      <div style={styles.grid2}>
                        <div className="form-group">
                          <label style={styles.label}>Telefone</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.supplierPhone}
                            onChange={e => setInvoiceFields(p => ({ ...p, supplierPhone: e.target.value }))}
                            placeholder="(31) 0000-0000"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>E-mail</label>
                          <input
                            type="email"
                            className="form-control"
                            value={invoiceFields.supplierEmail}
                            onChange={e => setInvoiceFields(p => ({ ...p, supplierEmail: e.target.value }))}
                            placeholder="financeiro@fornecedor.com.br"
                          />
                        </div>
                      </div>

                      <div style={styles.grid2}>
                        <div className="form-group">
                          <label style={styles.label}>Endereço</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.supplierAddress}
                            onChange={e => setInvoiceFields(p => ({ ...p, supplierAddress: e.target.value }))}
                            placeholder="Logradouro, número, bairro"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Cidade</label>
                          <input
                            type="text"
                            className="form-control"
                            value={invoiceFields.supplierCity}
                            onChange={e => setInvoiceFields(p => ({ ...p, supplierCity: e.target.value }))}
                            placeholder="Betim / MG"
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label style={styles.label}>Serviço</label>
                        <textarea
                          rows={2}
                          className="form-control"
                          value={invoiceFields.serviceDescription}
                          onChange={e => setInvoiceFields(p => ({ ...p, serviceDescription: e.target.value }))}
                          placeholder="Descrição detalhada do serviço ou resumo dos itens"
                        />
                      </div>

                      <div className="form-group">
                        <label style={styles.label}>Observações</label>
                        <textarea
                          rows={3}
                          className="form-control"
                          value={invoiceFields.notes}
                          onChange={e => setInvoiceFields(p => ({ ...p, notes: e.target.value }))}
                          placeholder="Informações complementares, retenções, imunidade tributária, observações da nota..."
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={styles.grid2}>
                        <div className="form-group">
                          <label style={styles.label}>Modelo *</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.modelName}
                            onChange={e => setBoletoFields(p => ({ ...p, modelName: e.target.value }))}
                            placeholder="Ex: Boleto Itaú — Beneficiário"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Banco</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.bankName}
                            onChange={e => setBoletoFields(p => ({ ...p, bankName: e.target.value }))}
                            placeholder="Ex: Banco Itaú S.A."
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label style={styles.label}>Linha</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                          value={boletoFields.digitableLine}
                          onChange={e => setBoletoFields(p => ({ ...p, digitableLine: e.target.value }))}
                          placeholder="00000.00000 00000.000000 00000.000000 0 00000000000000"
                        />
                      </div>

                      <div style={styles.grid2}>
                        <div className="form-group">
                          <label style={styles.label}>Fornecedor *</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.beneficiaryName}
                            onChange={e => setBoletoFields(p => ({ ...p, beneficiaryName: e.target.value }))}
                            placeholder="Nome do Beneficiário / Cedente"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>CNPJ *</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.beneficiaryCnpj}
                            onChange={e => setBoletoFields(p => ({ ...p, beneficiaryCnpj: e.target.value }))}
                            placeholder="00.000.000/0001-00"
                          />
                        </div>
                      </div>

                      <div style={styles.grid4}>
                        <div className="form-group">
                          <label style={styles.label}>Agência</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.agencyCode}
                            onChange={e => setBoletoFields(p => ({ ...p, agencyCode: e.target.value }))}
                            placeholder="6505/15142-0"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Carteira</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.wallet}
                            onChange={e => setBoletoFields(p => ({ ...p, wallet: e.target.value }))}
                            placeholder="109"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Documento</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.documentNumber}
                            onChange={e => setBoletoFields(p => ({ ...p, documentNumber: e.target.value }))}
                            placeholder="63547"
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>NossoNº</label>
                          <input
                            type="text"
                            className="form-control"
                            value={boletoFields.nossoNumero}
                            onChange={e => setBoletoFields(p => ({ ...p, nossoNumero: e.target.value }))}
                            placeholder="00063547"
                          />
                        </div>
                      </div>

                      <div style={styles.grid3}>
                        <div className="form-group">
                          <label style={styles.label}>Emissão</label>
                          <input
                            type="date"
                            className="form-control"
                            value={boletoFields.documentDate}
                            onChange={e => setBoletoFields(p => ({ ...p, documentDate: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Vencimento</label>
                          <input
                            type="date"
                            className="form-control"
                            value={boletoFields.dueDate}
                            onChange={e => setBoletoFields(p => ({ ...p, dueDate: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label style={styles.label}>Valor</label>
                          <input
                            type="number"
                            step="0.01"
                            className="form-control"
                            style={{ fontWeight: 700, color: '#0369a1' }}
                            value={boletoFields.amount}
                            onChange={e => setBoletoFields(p => ({ ...p, amount: e.target.value }))}
                            placeholder="0.00"
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label style={styles.label}>Instruções</label>
                        <textarea
                          rows={3}
                          className="form-control"
                          value={boletoFields.instructions}
                          onChange={e => setBoletoFields(p => ({ ...p, instructions: e.target.value }))}
                          placeholder="Observações e instruções do boleto (ex: juros ao dia, multa, descontos...)"
                        />
                      </div>
                    </>
                  )}

                  {/* Rodapé de Ação do Formulário */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleSaveClick(false)}
                      style={styles.saveBtn}
                    >
                      <Sparkles size={15} /> Gravar
                    </button>
                    {docCategory === 'invoice' && onImportInvoice && (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSaveClick(true)}
                        style={styles.importNowBtn}
                        title="Gravar este modelo e já abrir o assistente de Entrada preenchido com esta nota"
                      >
                        <Play size={15} /> Importar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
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
    zIndex: 1300,
    padding: '1rem'
  },
  modal: {
    backgroundColor: '#f8fafc',
    borderRadius: '14px',
    width: '96%',
    maxWidth: '1160px',
    maxHeight: '92vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
    overflow: 'hidden'
  },
  header: {
    padding: '0.9rem 1.25rem',
    backgroundColor: '#ffffff',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem'
  },
  iconBox: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  tabGroup: {
    display: 'inline-flex',
    backgroundColor: '#f1f5f9',
    padding: '3px',
    borderRadius: '8px',
    gap: '2px'
  },
  tabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.4rem 0.85rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '0.8rem',
    fontWeight: 700,
    color: '#64748b',
    cursor: 'pointer'
  },
  tabBtnActive: {
    backgroundColor: '#ffffff',
    color: '#0f172a',
    boxShadow: '0 1px 2px rgba(0,0,0,0.08)'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    padding: '0.3rem',
    display: 'flex',
    alignItems: 'center'
  },
  body: {
    padding: '1.15rem 1.25rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.9rem'
  },
  feedbackBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.65rem 0.9rem',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '0.82rem',
    fontWeight: 600
  },
  docKindBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontWeight: 700,
    fontSize: '0.84rem',
    cursor: 'pointer'
  },
  docKindBtnInvoiceActive: {
    backgroundColor: '#fffbeb',
    borderColor: '#f59e0b',
    color: '#b45309'
  },
  docKindBtnBoletoActive: {
    backgroundColor: '#f0f9ff',
    borderColor: '#0284c7',
    color: '#0369a1'
  },
  dropArea: {
    border: '2px dashed #cbd5e1',
    borderRadius: '10px',
    padding: '1.25rem 1rem',
    backgroundColor: '#ffffff',
    textAlign: 'center',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  },
  label: {
    fontSize: '0.74rem',
    fontWeight: 700,
    color: '#334155',
    marginBottom: '0.2rem',
    display: 'block'
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '0.65rem'
  },
  grid3: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
    gap: '0.65rem'
  },
  grid4: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
    gap: '0.6rem'
  },
  saveBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1.15rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#059669',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.84rem',
    cursor: 'pointer'
  },
  importNowBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1.15rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#f59e0b',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.84rem',
    cursor: 'pointer'
  },
  modelCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '0.9rem'
  },
  typeBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.18rem 0.55rem',
    borderRadius: '999px',
    fontSize: '0.72rem',
    fontWeight: 800
  },
  smallActionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.25rem 0.55rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.74rem',
    fontWeight: 600,
    cursor: 'pointer'
  }
};
