import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Check, AlertTriangle, Camera, Trash2, Printer, Save,
  CheckCircle2, ShieldAlert, ClipboardCheck, Loader
} from 'lucide-react';
import {
  getChecklistTemplateById,
  resolveChecklistTemplateForEquipment,
  computeNextPreventiveDate
} from '../../data/maintenanceChecklistTemplates';
import { dbService, storageService } from '../../firebase';
import SignaturePad from '../sesmt/SignaturePad';
import { printMaintenanceChecklistA4 } from '../../utils/maintenanceChecklistPrint';

export default function MaintenanceChecklistModal({
  isOpen,
  onClose,
  equipment = null,
  serviceOrder = null,
  existingChecklist = null,
  templateId = '',
  currentUser = null,
  onSaved = null
}) {
  const template = useMemo(() => {
    const id = existingChecklist?.templateId || templateId || serviceOrder?.checklistTemplateId;
    if (id && getChecklistTemplateById(id)) return getChecklistTemplateById(id);
    if (equipment) return resolveChecklistTemplateForEquipment(equipment);
    return null;
  }, [existingChecklist, templateId, serviceOrder, equipment]);

  const [answersMap, setAnswersMap] = useState({});
  const [photos, setPhotos] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [inspectionDate, setInspectionDate] = useState('');
  const [inspectionTime, setInspectionTime] = useState('');
  const [nextPreventiveDate, setNextPreventiveDate] = useState('');
  const [locationField, setLocationField] = useState('');
  const [serialField, setSerialField] = useState('');
  const [codeField, setCodeField] = useState('');
  const [sectorField, setSectorField] = useState('');
  const [conclusions, setConclusions] = useState('');
  const [finalResult, setFinalResult] = useState('');
  const [technicianName, setTechnicianName] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [technicianSignature, setTechnicianSignature] = useState('');
  const [responsibleSignature, setResponsibleSignature] = useState('');
  const [concludeOrder, setConcludeOrder] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen || !template) return;

    const now = new Date();
    const todayIso = now.toISOString().split('T')[0];
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const initDate = existingChecklist?.inspectionDate || todayIso;

    const initMap = {};
    if (Array.isArray(existingChecklist?.answers)) {
      existingChecklist.answers.forEach((a) => {
        if (a?.itemId) {
          initMap[a.itemId] = { status: a.status || '', obs: a.obs || '' };
        }
      });
    }
    setAnswersMap(initMap);
    setPhotos(Array.isArray(existingChecklist?.photos) ? existingChecklist.photos : []);
    setInspectionDate(initDate);
    setInspectionTime(existingChecklist?.inspectionTime || timeStr);
    const interval = Number(equipment?.preventiveIntervalDays || template.intervalDays || 30);
    setNextPreventiveDate(existingChecklist?.nextPreventiveDate || computeNextPreventiveDate(initDate, interval));
    setLocationField(existingChecklist?.location || equipment?.location || equipment?.sector || template.defaultSector || '');
    setSerialField(existingChecklist?.serialNumber || equipment?.serialNumber || '');
    setCodeField(existingChecklist?.equipmentCode || equipment?.code || '');
    setSectorField(existingChecklist?.sector || equipment?.sector || template.defaultSector || '');
    setConclusions(existingChecklist?.conclusions || '');
    setFinalResult(existingChecklist?.finalResult || template.resultOptions?.[0] || 'Liberado');
    setTechnicianName(existingChecklist?.technicianName || serviceOrder?.assignedTechnician || currentUser?.name || '');
    setResponsibleName(existingChecklist?.responsibleName || '');
    setTechnicianSignature(existingChecklist?.technicianSignature || '');
    setResponsibleSignature(existingChecklist?.responsibleSignature || '');
    setConcludeOrder(Boolean(serviceOrder && serviceOrder.status !== 'Concluída' && serviceOrder.status !== 'Encerrada'));
    setErrorMsg('');
  }, [isOpen, template, existingChecklist, equipment, serviceOrder, currentUser]);

  if (!isOpen || !template) return null;

  const allItems = (template.sections || []).flatMap((sec) =>
    (sec.items || []).map((it) => ({ ...it, sectionTitle: sec.title }))
  );

  const answeredCount = allItems.filter((it) => Boolean(answersMap[it.id]?.status)).length;
  const ncCount = allItems.filter((it) => answersMap[it.id]?.status === 'NC').length;
  const isNotReleased = String(finalResult || '').toLowerCase().includes('não liberado');

  const setItemAnswer = (itemId, field, value) => {
    setAnswersMap((prev) => ({
      ...prev,
      [itemId]: {
        status: prev[itemId]?.status || '',
        obs: prev[itemId]?.obs || '',
        [field]: value
      }
    }));
  };

  const handleMarkAllConforme = () => {
    setAnswersMap((prev) => {
      const next = { ...prev };
      allItems.forEach((it) => {
        if (!next[it.id]?.status) {
          next[it.id] = { status: 'C', obs: next[it.id]?.obs || '' };
        }
      });
      return next;
    });
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const uploaded = [];
      for (const f of files) {
        const res = await storageService.uploadMaintenanceChecklistPhoto(f, template.id);
        uploaded.push(res);
      }
      setPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setErrorMsg(`Falha ao enviar foto: ${err.message || 'tente novamente.'}`);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const buildPayload = () => ({
    id: existingChecklist?.id || undefined,
    createdAt: existingChecklist?.createdAt || undefined,
    templateId: template.id,
    templateTitle: template.shortTitle,
    templateSubtitle: template.subtitle,
    intervalDays: Number(equipment?.preventiveIntervalDays || template.intervalDays || 30),
    photoRequired: Boolean(template.photoRequired),
    equipmentId: equipment?.id || existingChecklist?.equipmentId || serviceOrder?.equipmentId || '',
    equipmentName: equipment?.name || existingChecklist?.equipmentName || serviceOrder?.equipmentName || template.equipmentLabel,
    equipmentCode: codeField.trim(),
    brand: equipment?.brand || existingChecklist?.brand || template.defaultBrand || '',
    model: equipment?.model || existingChecklist?.model || template.defaultModel || '',
    serialNumber: serialField.trim(),
    sector: sectorField.trim(),
    location: locationField.trim(),
    unitId: equipment?.unitId || serviceOrder?.unitId || existingChecklist?.unitId || 'betim',
    unit: equipment?.unit || serviceOrder?.unit || existingChecklist?.unit || 'Betim',
    serviceOrderId: serviceOrder?.id || existingChecklist?.serviceOrderId || '',
    serviceOrderCode: serviceOrder?.code || existingChecklist?.serviceOrderCode || '',
    inspectionDate,
    inspectionTime,
    nextPreventiveDate,
    answers: allItems.map((it) => ({
      itemId: it.id,
      sectionTitle: it.sectionTitle,
      label: it.label,
      status: answersMap[it.id]?.status || '',
      obs: answersMap[it.id]?.obs || ''
    })),
    photos,
    conclusions: conclusions.trim(),
    finalResult,
    technicianName: technicianName.trim(),
    responsibleName: responsibleName.trim(),
    technicianSignature,
    responsibleSignature,
    concludeOrder: Boolean(concludeOrder && !isNotReleased)
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const unanswered = allItems.filter((it) => !answersMap[it.id]?.status);
    if (unanswered.length > 0) {
      setErrorMsg(`Preencha todos os itens do checklist (faltam ${unanswered.length} item(ns)).`);
      return;
    }

    if (template.photoRequired && photos.length === 0) {
      setErrorMsg('A foto é indispensável para este equipamento (Osmose Reversa). Anexe ao menos 1 foto.');
      return;
    }

    if (!technicianName.trim()) {
      setErrorMsg('Informe o nome do Técnico Executor.');
      return;
    }

    setSaving(true);
    try {
      const saved = await dbService.saveMaintenanceChecklist(buildPayload());
      if (typeof onSaved === 'function') {
        onSaved(saved);
      }
      onClose();
    } catch (err) {
      setErrorMsg(`Erro ao salvar checklist: ${err.message || 'tente novamente.'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={styles.headerIcon}>
              <ClipboardCheck size={20} color="#ffffff" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                {template.title} — {template.shortTitle}
              </h2>
              <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.78rem', color: '#475569' }}>
                {template.subtitle} • {template.periodicityLabel} • {answeredCount}/{allItems.length} itens
                {template.photoRequired ? ' • Foto Obrigatória' : ''}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <button
              type="button"
              onClick={handleMarkAllConforme}
              style={styles.btnQuickC}
              title="Marcar itens restantes como Conforme"
            >
              <Check size={14} /> Tudo C
            </button>
            <button
              type="button"
              onClick={() => printMaintenanceChecklistA4(buildPayload(), template)}
              style={styles.btnPrint}
              title="Gerar PDF A4"
            >
              <Printer size={14} /> Imprimir
            </button>
            <button type="button" onClick={onClose} style={styles.closeBtn} title="Fechar">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} style={styles.body}>
          {errorMsg && (
            <div style={styles.errorBanner}>
              <AlertTriangle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Metadados do Equipamento */}
          <div style={styles.metaGrid}>
            <div style={styles.field}>
              <label style={styles.label}>Equipamento</label>
              <input
                type="text"
                value={equipment?.name || existingChecklist?.equipmentName || template.equipmentLabel}
                readOnly
                style={{ ...styles.input, backgroundColor: '#f1f5f9', fontWeight: 700 }}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>OS</label>
              <input
                type="text"
                value={serviceOrder?.code || existingChecklist?.serviceOrderCode || 'Avulsa'}
                readOnly
                style={{ ...styles.input, backgroundColor: '#f1f5f9', fontWeight: 700, color: '#0891b2' }}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Patrimônio</label>
              <input type="text" value={codeField} onChange={(e) => setCodeField(e.target.value)} style={styles.input} />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Série</label>
              <input type="text" value={serialField} onChange={(e) => setSerialField(e.target.value)} style={styles.input} />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Setor</label>
              <input type="text" value={sectorField} onChange={(e) => setSectorField(e.target.value)} style={styles.input} />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Localização</label>
              <input type="text" value={locationField} onChange={(e) => setLocationField(e.target.value)} style={styles.input} />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Data</label>
              <input
                type="date"
                value={inspectionDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setInspectionDate(val);
                  const interval = Number(equipment?.preventiveIntervalDays || template.intervalDays || 30);
                  setNextPreventiveDate(computeNextPreventiveDate(val, interval));
                }}
                style={styles.input}
                required
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Próxima</label>
              <input type="date" value={nextPreventiveDate} onChange={(e) => setNextPreventiveDate(e.target.value)} style={styles.input} />
            </div>
          </div>

          {/* Seções de Itens */}
          {template.sections.map((sec) => (
            <div key={sec.id} style={styles.sectionBox}>
              <div style={styles.sectionHeader}>{sec.title}</div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {sec.items.map((it, idx) => {
                  const cur = answersMap[it.id] || { status: '', obs: '' };
                  return (
                    <div
                      key={it.id}
                      style={{
                        ...styles.itemRow,
                        backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                        borderLeft: cur.status === 'NC' ? '4px solid #dc2626' : (cur.status === 'C' ? '4px solid #10b981' : '4px solid transparent')
                      }}
                    >
                      <div style={{ flex: 1, fontSize: '0.84rem', color: '#1e293b', fontWeight: 500 }}>
                        {it.label}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => setItemAnswer(it.id, 'status', 'C')}
                          style={{
                            ...styles.statusBtn,
                            backgroundColor: cur.status === 'C' ? '#16a34a' : '#f1f5f9',
                            color: cur.status === 'C' ? '#ffffff' : '#475569',
                            borderColor: cur.status === 'C' ? '#16a34a' : '#cbd5e1'
                          }}
                        >
                          C
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemAnswer(it.id, 'status', 'NC')}
                          style={{
                            ...styles.statusBtn,
                            backgroundColor: cur.status === 'NC' ? '#dc2626' : '#f1f5f9',
                            color: cur.status === 'NC' ? '#ffffff' : '#475569',
                            borderColor: cur.status === 'NC' ? '#dc2626' : '#cbd5e1'
                          }}
                        >
                          NC
                        </button>
                        {template.allowNA && (
                          <button
                            type="button"
                            onClick={() => setItemAnswer(it.id, 'status', 'NA')}
                            style={{
                              ...styles.statusBtn,
                              backgroundColor: cur.status === 'NA' ? '#64748b' : '#f1f5f9',
                              color: cur.status === 'NA' ? '#ffffff' : '#475569',
                              borderColor: cur.status === 'NA' ? '#64748b' : '#cbd5e1'
                            }}
                          >
                            NA
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        placeholder="Observação / valor medido..."
                        value={cur.obs}
                        onChange={(e) => setItemAnswer(it.id, 'obs', e.target.value)}
                        style={styles.obsInput}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Evidência Fotográfica */}
          <div style={{
            ...styles.photoPanel,
            borderColor: template.photoRequired && photos.length === 0 ? '#fca5a5' : '#cbd5e1',
            backgroundColor: template.photoRequired && photos.length === 0 ? '#fef2f2' : '#f8fafc'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Camera size={18} color={template.photoRequired ? '#dc2626' : '#0891b2'} />
                <label style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Fotos</label>
                {template.photoRequired && (
                  <span style={styles.requiredBadge}>Obrigatória</span>
                )}
              </div>

              <label style={styles.uploadLabel}>
                {uploadingPhoto ? <Loader size={14} className="spin" /> : <Camera size={14} />}
                <span>{uploadingPhoto ? 'Enviando...' : 'Anexar'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  onChange={handlePhotoUpload}
                  style={{ display: 'none' }}
                  disabled={uploadingPhoto}
                />
              </label>
            </div>

            {photos.length > 0 && (
              <div style={styles.photoGrid}>
                {photos.map((p, idx) => (
                  <div key={`${p.url}_${idx}`} style={styles.photoThumb}>
                    <img src={p.url} alt={`Foto ${idx + 1}`} style={{ width: '100%', height: '90px', objectFit: 'cover', borderRadius: '6px' }} />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      style={styles.removePhotoBtn}
                      title="Remover foto"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conclusões, Resultado Final e Assinaturas */}
          <div style={styles.sectionBox}>
            <div style={styles.sectionHeader}>Fechamento</div>
            <div style={{ padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={styles.field}>
                <label style={styles.label}>Conclusões</label>
                <textarea
                  rows={3}
                  placeholder="Conclusões finais, não conformidades encontradas, providências e peças substituídas..."
                  value={conclusions}
                  onChange={(e) => setConclusions(e.target.value)}
                  style={styles.textarea}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <div style={styles.field}>
                  <label style={styles.label}>Resultado</label>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {(template.resultOptions || ['Liberado', 'Não liberado']).map((opt) => {
                      const active = finalResult === opt;
                      const isBad = String(opt).toLowerCase().includes('não liberado');
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setFinalResult(opt)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '8px',
                            border: '2px solid',
                            borderColor: active ? (isBad ? '#dc2626' : '#16a34a') : '#cbd5e1',
                            backgroundColor: active ? (isBad ? '#fef2f2' : '#f0fdf4') : '#ffffff',
                            color: active ? (isBad ? '#b91c1c' : '#15803d') : '#475569',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            cursor: 'pointer'
                          }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Hora</label>
                  <input type="time" value={inspectionTime} onChange={(e) => setInspectionTime(e.target.value)} style={styles.input} />
                </div>
              </div>

              {isNotReleased && (
                <div style={styles.blockAlert}>
                  <ShieldAlert size={18} color="#dc2626" style={{ flexShrink: 0 }} />
                  <span>
                    <strong>Bloqueio Automático:</strong> Ao salvar como <em>{finalResult}</em>, o equipamento mudará automaticamente para <strong>Em Manutenção</strong> e a equipe assistencial/SESMT/manutenção será notificada por e-mail ({ncCount} item(ns) NC).
                  </span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={styles.field}>
                    <label style={styles.label}>Técnico *</label>
                    <input
                      type="text"
                      value={technicianName}
                      onChange={(e) => setTechnicianName(e.target.value)}
                      placeholder="Nome completo do técnico executor"
                      style={styles.input}
                      required
                    />
                  </div>
                  <SignaturePad
                    label="Assinatura Técnico"
                    value={technicianSignature}
                    onChange={setTechnicianSignature}
                    placeholder="Assine com o dedo ou mouse"
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={styles.field}>
                    <label style={styles.label}>Responsável</label>
                    <input
                      type="text"
                      value={responsibleName}
                      onChange={(e) => setResponsibleName(e.target.value)}
                      placeholder="Nome do responsável do setor"
                      style={styles.input}
                    />
                  </div>
                  <SignaturePad
                    label="Assinatura Responsável"
                    value={responsibleSignature}
                    onChange={setResponsibleSignature}
                    placeholder="Assine com o dedo ou mouse"
                  />
                </div>
              </div>

              {serviceOrder && !isNotReleased && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, color: '#0891b2', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={concludeOrder}
                    onChange={(e) => setConcludeOrder(e.target.checked)}
                  />
                  <span>Concluir automaticamente a OS {serviceOrder.code} ao salvar</span>
                </label>
              )}
            </div>
          </div>

          {/* Footer */}
          <div style={styles.footer}>
            <button type="button" onClick={onClose} style={styles.btnSecondary}>
              Fechar
            </button>
            <button type="submit" disabled={saving || uploadingPhoto} style={styles.btnPrimary}>
              <Save size={15} />
              <span>{saving ? 'Salvando...' : 'Salvar'}</span>
            </button>
          </div>
        </form>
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
    padding: '1rem',
    zIndex: 1200
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '980px',
    maxHeight: '92vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 24px 48px rgba(15, 23, 42, 0.28)'
  },
  header: {
    padding: '0.9rem 1.25rem',
    borderBottom: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap'
  },
  headerIcon: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, #2c7a88, #0891b2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  body: {
    padding: '1rem 1.25rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    fontWeight: 700,
    fontSize: '0.84rem'
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
    gap: '0.65rem',
    backgroundColor: '#f8fafc',
    padding: '0.85rem',
    borderRadius: '10px',
    border: '1px solid #e2e8f0'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem'
  },
  label: {
    fontSize: '0.74rem',
    fontWeight: 700,
    color: '#475569'
  },
  input: {
    padding: '0.45rem 0.65rem',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    fontSize: '0.83rem',
    color: '#0f172a',
    backgroundColor: '#ffffff'
  },
  textarea: {
    padding: '0.55rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.84rem',
    color: '#0f172a',
    resize: 'vertical'
  },
  sectionBox: {
    border: '1px solid #cbd5e1',
    borderRadius: '10px',
    overflow: 'hidden'
  },
  sectionHeader: {
    backgroundColor: '#2c7a88',
    color: '#ffffff',
    padding: '0.55rem 0.9rem',
    fontWeight: 700,
    fontSize: '0.88rem'
  },
  itemRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    padding: '0.55rem 0.8rem',
    borderBottom: '1px solid #e2e8f0',
    flexWrap: 'wrap'
  },
  statusBtn: {
    minWidth: '38px',
    height: '32px',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    fontWeight: 800,
    fontSize: '0.78rem',
    cursor: 'pointer'
  },
  obsInput: {
    width: '220px',
    maxWidth: '100%',
    padding: '0.38rem 0.55rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.78rem'
  },
  photoPanel: {
    padding: '0.85rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem'
  },
  requiredBadge: {
    backgroundColor: '#dc2626',
    color: '#ffffff',
    fontSize: '0.7rem',
    fontWeight: 800,
    padding: '0.15rem 0.45rem',
    borderRadius: '999px'
  },
  uploadLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.42rem 0.85rem',
    borderRadius: '8px',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    fontSize: '0.8rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  photoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))',
    gap: '0.6rem'
  },
  photoThumb: {
    position: 'relative',
    borderRadius: '6px',
    overflow: 'hidden',
    border: '1px solid #cbd5e1'
  },
  removePhotoBtn: {
    position: 'absolute',
    top: '4px',
    right: '4px',
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '50%',
    width: '22px',
    height: '22px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer'
  },
  blockAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    padding: '0.7rem 0.9rem',
    borderRadius: '8px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fca5a5',
    color: '#991b1b',
    fontSize: '0.8rem'
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.65rem',
    paddingTop: '0.75rem',
    borderTop: '1px solid #e2e8f0'
  },
  btnQuickC: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.38rem 0.7rem',
    borderRadius: '7px',
    border: '1px solid #bbf7d0',
    backgroundColor: '#f0fdf4',
    color: '#15803d',
    fontSize: '0.78rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  btnPrint: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.38rem 0.7rem',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.78rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  closeBtn: {
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    cursor: 'pointer',
    padding: '0.25rem'
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1.2rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0891b2',
    color: '#ffffff',
    fontSize: '0.85rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  btnSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1.1rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.85rem',
    fontWeight: 700,
    cursor: 'pointer'
  }
};
