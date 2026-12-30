import React, { useState, useMemo } from 'react';
import {
  Zap,
  Cpu,
  Save,
  Printer,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  Mail,
  RotateCcw
} from 'lucide-react';
import { dbService } from '../../firebase';
import SignaturePad from './SignaturePad';
import NonConformityEvidenceBox, { normalizeEvidencePhotos } from './NonConformityEvidenceBox';
import {
  SUBSTATION_CHECKLIST_SECTIONS,
  GENERATOR_CHECKLIST_SECTIONS,
  DEFAULT_GENERATOR_SPECS,
  getSectorDefaultEmails
} from '../../data/sesmtConstants';

const CHECKLIST_PRESETS = {
  substation: {
    title: 'Subestação de Energia',
    subtitle: 'Checklist Semanal – Subestação de Energia',
    equipmentLabel: 'Subestação de Energia',
    periodLabel: 'Semanal',
    defaultTech: 'Felipe Hugo Henrique',
    sections: SUBSTATION_CHECKLIST_SECTIONS,
    hasGeneratorSpecs: false
  },
  generator: {
    title: 'Manutenção Preventiva dos Geradores',
    subtitle: 'Manutenção Preventiva Semanal – Geradores',
    equipmentLabel: 'GERADOR',
    periodLabel: 'Semanal',
    defaultTech: 'Felipe Hugo Henrique',
    sections: GENERATOR_CHECKLIST_SECTIONS,
    hasGeneratorSpecs: true
  }
};

function buildInitialEvaluations(sections) {
  const evals = {};
  sections.forEach(sec => {
    sec.items.forEach(it => {
      evals[it.id] = {
        status: '',
        observation: '',
        photo: '',
        photoSize: 0,
        photos: [],
        photoSizes: [],
        videoUrl: '',
        videoDuration: 0,
        videoSize: 0
      };
    });
  });
  return evals;
}

const hasItemEvidence = (ev) => normalizeEvidencePhotos(ev).length > 0 || !!ev?.videoUrl;

export function printTechnicalChecklistSheet(record, type = 'substation') {
  const preset = CHECKLIST_PRESETS[type] || CHECKLIST_PRESETS.substation;
  const win = window.open('', '_blank', 'width=960,height=900');
  if (!win) {
    alert('Por favor, permita pop-ups no navegador para imprimir a ficha.');
    return;
  }

  const formattedDate = record.date ? record.date.split('-').reverse().join('/') : '___/___/_____';
  const evaluations = record.evaluations || {};

  const sectionsHtml = preset.sections.map(sec => {
    const rowsHtml = sec.items.map(it => {
      const ev = evaluations[it.id] || { status: '', observation: '' };
      const isC = ev.status === 'C';
      const isNC = ev.status === 'NC';
      return `
        <tr>
          <td style="padding: 5px 8px; border: 1px solid #334155;">${it.label}</td>
          <td style="padding: 5px 8px; border: 1px solid #334155; text-align:center; font-weight:700; color:#15803d;">${isC ? 'X' : ''}</td>
          <td style="padding: 5px 8px; border: 1px solid #334155; text-align:center; font-weight:700; color:#b91c1c;">${isNC ? 'X' : ''}</td>
          <td style="padding: 5px 8px; border: 1px solid #334155;">${ev.observation || ''}</td>
        </tr>
      `;
    }).join('');

    return `
      <tr style="background:#e2e8f0;">
        <td colspan="4" style="padding: 6px 8px; border: 1px solid #334155; font-weight:800; font-size:11px; text-transform:uppercase;">${sec.title}</td>
      </tr>
      <tr style="background:#f8fafc;">
        <th style="padding: 4px 8px; border: 1px solid #334155; text-align:left; font-size:10px; width:46%;">Tipos de verificação</th>
        <th style="padding: 4px 8px; border: 1px solid #334155; text-align:center; font-size:10px; width:10%;">Conforme</th>
        <th style="padding: 4px 8px; border: 1px solid #334155; text-align:center; font-size:10px; width:8%;">N/C</th>
        <th style="padding: 4px 8px; border: 1px solid #334155; text-align:left; font-size:10px; width:36%;">Observações</th>
      </tr>
      ${rowsHtml}
    `;
  }).join('');

  const generatorSpecHtml = preset.hasGeneratorSpecs ? `
    <table style="width:100%; border-collapse:collapse; margin-bottom:10px; font-size:11px;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #334155; padding:4px 6px;">Equipamento</th>
          <th style="border:1px solid #334155; padding:4px 6px;">Modelo</th>
          <th style="border:1px solid #334155; padding:4px 6px;">KVA</th>
          <th style="border:1px solid #334155; padding:4px 6px;">Litros</th>
          <th style="border:1px solid #334155; padding:4px 6px;">Diesel/Consumo</th>
          <th style="border:1px solid #334155; padding:4px 6px;">Horímetro Inicial</th>
          <th style="border:1px solid #334155; padding:4px 6px;">Horímetro Final</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="border:1px solid #334155; padding:5px 6px; font-weight:600;">${record.equipmentCode || DEFAULT_GENERATOR_SPECS.equipmentCode}</td>
          <td style="border:1px solid #334155; padding:5px 6px;">${record.model || DEFAULT_GENERATOR_SPECS.model}</td>
          <td style="border:1px solid #334155; padding:5px 6px;">${record.kva || DEFAULT_GENERATOR_SPECS.kva}</td>
          <td style="border:1px solid #334155; padding:5px 6px;">${record.liters || DEFAULT_GENERATOR_SPECS.liters}</td>
          <td style="border:1px solid #334155; padding:5px 6px;">${record.autonomy || DEFAULT_GENERATOR_SPECS.autonomy}</td>
          <td style="border:1px solid #334155; padding:5px 6px; text-align:center; font-weight:700;">${record.hourmeterInitial || '—'}</td>
          <td style="border:1px solid #334155; padding:5px 6px; text-align:center; font-weight:700;">${record.hourmeterFinal || '—'}</td>
        </tr>
      </tbody>
    </table>
  ` : '';

  win.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8" />
      <title>${preset.subtitle} - ${formattedDate}</title>
      <style>
        @page { size: A4 portrait; margin: 10mm 12mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 8px; font-size: 11px; }
        .header-box { border: 2px solid #0f172a; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
        .brand { font-size: 16px; font-weight: 800; color: #0d9488; }
        .doc-title { font-size: 14px; font-weight: 800; text-transform: uppercase; text-align: right; }
        .note-bar { border: 1px solid #334155; background: #f8fafc; padding: 5px 8px; margin-bottom: 8px; font-size: 10px; }
        .meta-grid { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 11px; }
        .meta-grid td { border: 1px solid #334155; padding: 5px 8px; }
        .checklist-table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
        .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 24px; }
        .sig-box { border-top: 1px solid #0f172a; padding-top: 5px; text-align: center; font-size: 10px; }
      </style>
    </head>
    <body>
      <div class="header-box">
        <div class="brand">Dialize <span style="font-size:10px; display:block; color:#475569; font-weight:600;">Nex-Ai CLINIC • SESMT</span></div>
        <div class="doc-title">${preset.subtitle}</div>
      </div>

      <div class="note-bar">
        Nos itens abaixo: Colocar <strong>CONFORME</strong> se funcionando e <strong>NÃO CONFORME</strong> registrar as correções no campo de observação.
      </div>

      <table class="meta-grid">
        <tr>
          <td><strong>Data:</strong> ${formattedDate}</td>
          <td><strong>Período:</strong> ${record.period || preset.periodLabel}</td>
          <td><strong>Equipamento:</strong> ${record.equipment || preset.equipmentLabel}</td>
        </tr>
        <tr>
          <td><strong>Hora de início:</strong> ${record.startTime || '____:____'}</td>
          <td><strong>Hora de término:</strong> ${record.endTime || '____:____'}</td>
          <td><strong>Responsável:</strong> ${record.responsible || '-'} • <strong>Técnico:</strong> ${record.technician || preset.defaultTech}</td>
        </tr>
      </table>

      ${generatorSpecHtml}

      <table class="checklist-table">
        <tbody>
          ${sectionsHtml}
        </tbody>
      </table>

      ${record.signature ? `
        <div style="margin-bottom: 10px; text-align: right;">
          <div style="font-size:10px; color:#475569;">Assinatura digital registrada:</div>
          <img src="${record.signature}" alt="Assinatura" style="max-height:48px; border:1px solid #cbd5e1; padding:2px;" />
        </div>
      ` : ''}

      <div class="signatures">
        <div class="sig-box">Encarregado de Manutenção</div>
        <div class="sig-box">Gerente Administrativo</div>
        <div class="sig-box">Técnico em Segurança do Trabalho</div>
      </div>

      <script>
        window.onload = function() { window.print(); };
      </script>
    </body>
    </html>
  `);
  win.document.close();
}

export default function WeeklyTechnicalChecklist({ type = 'substation', onSuccess }) {
  const preset = CHECKLIST_PRESETS[type] || CHECKLIST_PRESETS.substation;
  const Icon = type === 'generator' ? Cpu : Zap;
  const sectorEmailKey = type === 'generator' ? 'geradores' : 'subestação';
  const initialEmails = getSectorDefaultEmails(sectorEmailKey);

  const [formData, setFormData] = useState(() => ({
    date: new Date().toISOString().split('T')[0],
    period: preset.periodLabel,
    equipment: preset.equipmentLabel,
    responsible: '',
    technician: preset.defaultTech,
    startTime: new Date().toTimeString().substring(0, 5),
    endTime: '',
    equipmentCode: DEFAULT_GENERATOR_SPECS.equipmentCode,
    model: DEFAULT_GENERATOR_SPECS.model,
    kva: DEFAULT_GENERATOR_SPECS.kva,
    liters: DEFAULT_GENERATOR_SPECS.liters,
    autonomy: DEFAULT_GENERATOR_SPECS.autonomy,
    hourmeterInitial: '',
    hourmeterFinal: '',
    email1: initialEmails.email1 || '',
    email2: initialEmails.email2 || '',
    sendEmailAlert: true,
    signature: '',
    evaluations: buildInitialEvaluations(preset.sections)
  }));

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [emailFallbackUrl, setEmailFallbackUrl] = useState('');

  const summary = useMemo(() => {
    const values = Object.values(formData.evaluations || {});
    const total = values.length;
    const cCount = values.filter(v => v?.status === 'C').length;
    const ncCount = values.filter(v => v?.status === 'NC').length;
    const pendingCount = values.filter(v => !v?.status).length;
    return { total, cCount, ncCount, pendingCount };
  }, [formData.evaluations]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleResetEmails = () => {
    const defEmails = getSectorDefaultEmails(sectorEmailKey);
    setFormData(prev => ({
      ...prev,
      email1: defEmails.email1 || '',
      email2: defEmails.email2 || ''
    }));
  };

  const handleEvalChange = (itemId, field, value) => {
    setFormData(prev => {
      const current = prev.evaluations[itemId] || {
        status: '',
        observation: '',
        photo: '',
        photoSize: 0,
        photos: [],
        photoSizes: [],
        videoUrl: '',
        videoDuration: 0,
        videoSize: 0
      };
      const clearedEvidence = (field === 'status' && value !== 'NC')
        ? { photo: '', photoSize: 0, photos: [], photoSizes: [], videoUrl: '', videoDuration: 0, videoSize: 0 }
        : {};
      return {
        ...prev,
        evaluations: {
          ...prev.evaluations,
          [itemId]: {
            ...current,
            [field]: value,
            ...clearedEvidence
          }
        }
      };
    });
  };

  const handleItemEvidenceChange = (itemId, evidencePayload) => {
    setFormData(prev => ({
      ...prev,
      evaluations: {
        ...prev.evaluations,
        [itemId]: {
          ...(prev.evaluations[itemId] || {}),
          ...evidencePayload
        }
      }
    }));
  };

  const handleMarkAllConform = () => {
    setFormData(prev => {
      const updated = { ...prev.evaluations };
      Object.keys(updated).forEach(k => {
        updated[k] = {
          ...updated[k],
          status: 'C',
          photo: '',
          photoSize: 0,
          photos: [],
          photoSizes: [],
          videoUrl: '',
          videoDuration: 0,
          videoSize: 0
        };
      });
      return { ...prev, evaluations: updated };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    const allItems = preset.sections.flatMap(sec => sec.items);
    if (summary.pendingCount > 0) {
      setMessage({
        type: 'error',
        text: `Marque todos os itens (Conforme ou N/C) antes de salvar. Pendentes: ${summary.pendingCount}.`
      });
      return;
    }
    const pendingEvidenceItems = allItems.filter(it => {
      const ev = formData.evaluations[it.id];
      return ev?.status === 'NC' && !hasItemEvidence(ev);
    });

    if (pendingEvidenceItems.length > 0) {
      const names = pendingEvidenceItems.map(it => `"${it.label}"`).join(', ');
      setMessage({
        type: 'error',
        text: `Evidência obrigatória pendente nos itens não conformes: ${names}. Anexe ao menos 1 foto (até 5) ou 1 vídeo (até 15s) para cada item marcado como N/C.`
      });
      return;
    }

    setLoading(true);
    setEmailFallbackUrl('');

    try {
      const ncEvalValues = Object.values(formData.evaluations || {}).filter(ev => ev?.status === 'NC');
      const allNcPhotos = ncEvalValues.flatMap(ev => normalizeEvidencePhotos(ev).map(p => p.url));
      const firstNcPhoto = allNcPhotos[0] || '';
      const firstNcVideo = ncEvalValues.find(ev => ev.videoUrl)?.videoUrl || '';

      const payload = {
        ...formData,
        photo: firstNcPhoto,
        photos: allNcPhotos.slice(0, 5),
        videoUrl: firstNcVideo,
        checklistType: type,
        status: summary.ncCount > 0 ? 'NAO_CONFORME' : 'CONFORME',
        nonConformCount: summary.ncCount,
        createdAt: new Date().toISOString()
      };

      const res = type === 'generator'
        ? await dbService.saveGeneratorInspection(payload)
        : await dbService.saveSubstationInspection(payload);

      let timeoutMs = 5000;
      if (res?.emailSent && res?.emailRecipients?.length > 0) {
        setMessage({
          type: 'success',
          text: `${preset.subtitle} salvo com sucesso! Alerta de Não Conformidade enviado por e-mail para: ${res.emailRecipients.join(', ')}.`
        });
      } else if (res?.emailQueuedPending || res?.emailError) {
        const recipientsStr = (res.emailRecipients || []).join(', ');
        if (res.emailMailto?.to?.length > 0) {
          const mailto = `mailto:${res.emailMailto.to.join(',')}?subject=${encodeURIComponent(res.emailMailto.subject)}&body=${encodeURIComponent(res.emailMailto.body)}`;
          setEmailFallbackUrl(mailto);
        }
        setMessage({
          type: 'warning',
          text: res.emailError
            ? `${preset.subtitle} salvo com sucesso! Porém houve falha ao enviar e-mail (${res.emailError}). Destinatários: ${recipientsStr}.`
            : `${preset.subtitle} salvo com sucesso! O alerta foi enfileirado na nuvem para envio (${recipientsStr}).`
        });
        timeoutMs = 12000;
      } else {
        setMessage({
          type: 'success',
          text: `${preset.subtitle} salvo com sucesso!`
        });
      }
      setFormData(prev => ({
        ...prev,
        signature: '',
        evaluations: buildInitialEvaluations(preset.sections)
      }));
      if (onSuccess) onSuccess();
      setTimeout(() => { setMessage(null); setEmailFallbackUrl(''); }, timeoutMs);
    } catch (err) {
      console.error('Erro ao salvar checklist técnico:', err);
      setMessage({ type: 'error', text: 'Erro ao salvar checklist.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.card}>
      {/* Cabeçalho */}
      <div style={styles.header}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Icon size={20} color={type === 'generator' ? '#ea580c' : '#0284c7'} />
            <h2 style={styles.title}>{preset.subtitle}</h2>
          </div>
          <p style={styles.subtitle}>
            Colocar CONFORME se funcionando e N/C registrando as correções no campo de observação.
          </p>
        </div>

        <div style={styles.headerActions}>
          <button
            type="button"
            onClick={handleMarkAllConform}
            style={styles.outlineBtn}
            title="Marcar todos os itens como Conforme"
          >
            <CheckCheck size={15} />
            Conformidade
          </button>
          <button
            type="button"
            onClick={() => printTechnicalChecklistSheet(formData, type)}
            style={styles.outlineBtn}
            title="Imprimir ficha oficial A4"
          >
            <Printer size={15} />
            Imprimir
          </button>
        </div>
      </div>

      {message && (
        <div style={{
          ...styles.alert,
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          backgroundColor: message.type === 'success' ? '#f0fdf4' : message.type === 'warning' ? '#fffbeb' : '#fef2f2',
          color: message.type === 'success' ? '#166534' : message.type === 'warning' ? '#92400e' : '#991b1b',
          borderColor: message.type === 'success' ? '#86efac' : message.type === 'warning' ? '#fbbf24' : '#fca5a5'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
            {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{message.text}</span>
          </div>
          {emailFallbackUrl && (
            <a
              href={emailFallbackUrl}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '6px',
                backgroundColor: '#b45309',
                color: '#ffffff',
                fontSize: '0.8rem',
                fontWeight: '700',
                textDecoration: 'none'
              }}
            >
              <Mail size={14} /> E-mail
            </a>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} style={styles.form}>
        {/* Metadados principais */}
        <div style={styles.metaGrid}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Data</label>
            <input type="date" name="date" value={formData.date} onChange={handleFieldChange} required style={styles.input} />
          </div>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Período</label>
            <input type="text" name="period" value={formData.period} onChange={handleFieldChange} style={styles.input} />
          </div>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Equipamento</label>
            <input type="text" name="equipment" value={formData.equipment} onChange={handleFieldChange} style={styles.input} />
          </div>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Início</label>
            <input type="time" name="startTime" value={formData.startTime} onChange={handleFieldChange} style={styles.input} />
          </div>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Término</label>
            <input type="time" name="endTime" value={formData.endTime} onChange={handleFieldChange} style={styles.input} />
          </div>
        </div>

        {/* Especificações do Gerador e Horímetro */}
        {preset.hasGeneratorSpecs && (
          <div style={styles.specsBox}>
            <div style={styles.specsTitle}>Especificações</div>
            <div style={styles.specsGrid}>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Unidade</label>
                <input type="text" name="equipmentCode" value={formData.equipmentCode} onChange={handleFieldChange} style={styles.input} />
              </div>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Modelo</label>
                <input type="text" name="model" value={formData.model} onChange={handleFieldChange} style={styles.input} />
              </div>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Potência</label>
                <input type="text" name="kva" value={formData.kva} onChange={handleFieldChange} style={styles.input} />
              </div>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Tanque</label>
                <input type="text" name="liters" value={formData.liters} onChange={handleFieldChange} style={styles.input} />
              </div>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Autonomia</label>
                <input type="text" name="autonomy" value={formData.autonomy} onChange={handleFieldChange} style={styles.input} />
              </div>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Inicial</label>
                <input type="text" name="hourmeterInitial" value={formData.hourmeterInitial} onChange={handleFieldChange} placeholder="Horímetro inicial" style={styles.input} />
              </div>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Final</label>
                <input type="text" name="hourmeterFinal" value={formData.hourmeterFinal} onChange={handleFieldChange} placeholder="Horímetro final" style={styles.input} />
              </div>
            </div>
          </div>
        )}

        {/* Seções de Verificação */}
        <div style={styles.sectionsList}>
          {preset.sections.map(sec => (
            <div key={sec.id} style={styles.sectionCard}>
              <div style={styles.sectionHeader}>{sec.title}</div>
              <div style={{ overflowX: 'auto' }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={{ ...styles.th, width: '46%' }}>Verificação</th>
                      <th style={{ ...styles.th, textAlign: 'center', width: '10%' }}>Conforme</th>
                      <th style={{ ...styles.th, textAlign: 'center', width: '8%' }}>N/C</th>
                      <th style={{ ...styles.th, width: '36%' }}>Observação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sec.items.map(it => {
                      const ev = formData.evaluations[it.id] || { status: '', observation: '' };
                      const isNC = ev.status === 'NC';
                      const evDone = hasItemEvidence(ev);
                      return (
                        <tr key={it.id} style={{ ...styles.tr, backgroundColor: isNC ? '#fef2f2' : '#ffffff' }}>
                          <td style={{ ...styles.td, fontWeight: 500 }}>
                            <div>{it.label}</div>
                            {isNC && (
                              <span style={{
                                display: 'inline-block',
                                marginTop: '4px',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: '4px',
                                backgroundColor: evDone ? '#dcfce7' : '#fee2e2',
                                color: evDone ? '#15803d' : '#b91c1c'
                              }}>
                                {evDone ? '✓ Evidência OK' : '⚠️ Foto ou vídeo obrigatório'}
                              </span>
                            )}
                          </td>
                          <td style={{ ...styles.td, textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleEvalChange(it.id, 'status', 'C')}
                              style={{
                                ...styles.statusToggleBtn,
                                backgroundColor: ev.status === 'C' ? '#10b981' : '#f1f5f9',
                                color: ev.status === 'C' ? '#ffffff' : '#64748b'
                              }}
                            >
                              C
                            </button>
                          </td>
                          <td style={{ ...styles.td, textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleEvalChange(it.id, 'status', 'NC')}
                              style={{
                                ...styles.statusToggleBtn,
                                backgroundColor: ev.status === 'NC' ? '#ef4444' : '#f1f5f9',
                                color: ev.status === 'NC' ? '#ffffff' : '#64748b'
                              }}
                            >
                              N/C
                            </button>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                              <input
                                type="text"
                                value={ev.observation || ''}
                                onChange={(e) => handleEvalChange(it.id, 'observation', e.target.value)}
                                placeholder={isNC ? 'Descreva a correção / desvio...' : 'Opcional...'}
                                required={isNC}
                                style={{
                                  ...styles.obsInput,
                                  borderColor: isNC ? '#fca5a5' : '#cbd5e1'
                                }}
                              />
                              {isNC && (
                                <NonConformityEvidenceBox
                                  photos={ev.photos}
                                  photo={ev.photo}
                                  photoSize={ev.photoSize}
                                  videoUrl={ev.videoUrl}
                                  videoDuration={ev.videoDuration}
                                  videoSize={ev.videoSize}
                                  inspectionType={type}
                                  compact
                                  onChange={(payload) => handleItemEvidenceChange(it.id, payload)}
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Bloco de Notificação por E-mail (Exibido se houver ao menos 1 item N/C) */}
        {summary.ncCount > 0 && (
          <div style={styles.emailContainer}>
            <div style={styles.emailBox}>
              <div style={styles.emailHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Mail size={18} color="#0284c7" />
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>Notificação por E-mail</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetEmails}
                  style={styles.resetEmailBtn}
                  title="Restaurar e-mails sugeridos"
                >
                  <RotateCcw size={13} />
                  <span>Restaurar</span>
                </button>
              </div>
              <span style={styles.emailSubtext}>
                Ao salvar com N/C, o alerta com evidências será enviado automaticamente para os e-mails abaixo:
              </span>
              <div style={styles.grid2}>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>E-mail 1</label>
                  <input
                    type="email"
                    name="email1"
                    placeholder="ex.: manutencao@dialize.com.br"
                    value={formData.email1 || ''}
                    onChange={handleFieldChange}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>E-mail 2</label>
                  <input
                    type="email"
                    name="email2"
                    placeholder="ex.: sesmtbetim@dialize.com.br"
                    value={formData.email2 || ''}
                    onChange={handleFieldChange}
                    style={styles.input}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Resumo, Identificação (Responsável e Técnico) e Assinatura */}
        <div style={styles.summaryBox}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Resumo</div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.4rem', fontSize: '0.9rem', fontWeight: 700, flexWrap: 'wrap' }}>
            <span style={{ color: '#059669' }}>Conformes: {summary.cCount}</span>
            <span style={{ color: summary.ncCount > 0 ? '#dc2626' : '#64748b' }}>N/C: {summary.ncCount}</span>
            {summary.pendingCount > 0 && (
              <span style={{ color: '#d97706' }}>Pendentes: {summary.pendingCount}</span>
            )}
          </div>
        </div>

        <div style={styles.signaturesSection}>
          <div style={styles.grid2}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Responsável</label>
              <input
                type="text"
                name="responsible"
                value={formData.responsible || ''}
                onChange={handleFieldChange}
                placeholder="Nome do responsável"
                required
                style={styles.input}
              />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Técnico</label>
              <input
                type="text"
                name="technician"
                value={formData.technician || ''}
                onChange={handleFieldChange}
                placeholder="Nome do técnico"
                required
                style={styles.input}
              />
            </div>
          </div>

          <SignaturePad
            label="Assinatura"
            value={formData.signature}
            onChange={(sig) => setFormData(prev => ({ ...prev, signature: sig }))}
            placeholder="Assine com o dedo ou caneta touch no celular ou tablet"
          />
        </div>

        <div style={styles.submitRow}>
          <button type="submit" disabled={loading} style={styles.submitBtn}>
            <Save size={16} />
            {loading ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}

const styles = {
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    border: '1px solid #e2e8f0',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    borderBottom: '1px solid #e2e8f0',
    paddingBottom: '0.85rem'
  },
  title: {
    margin: 0,
    fontSize: '1.15rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  subtitle: {
    margin: '0.25rem 0 0',
    fontSize: '0.82rem',
    color: '#64748b'
  },
  headerActions: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap'
  },
  outlineBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 0.9rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  alert: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '0.85rem',
    fontWeight: 600
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.1rem'
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
    gap: '0.85rem',
    backgroundColor: '#f8fafc',
    padding: '0.9rem',
    borderRadius: '10px',
    border: '1px solid #e2e8f0'
  },
  specsBox: {
    backgroundColor: '#fff7ed',
    border: '1px solid #fed7aa',
    borderRadius: '10px',
    padding: '0.9rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  specsTitle: {
    fontSize: '0.78rem',
    fontWeight: 800,
    color: '#9a3412',
    textTransform: 'uppercase'
  },
  specsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '0.75rem'
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem'
  },
  label: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#334155',
    textTransform: 'uppercase'
  },
  input: {
    padding: '0.5rem 0.7rem',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    fontSize: '0.85rem',
    outline: 'none',
    backgroundColor: '#ffffff'
  },
  sectionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  sectionCard: {
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    overflow: 'hidden'
  },
  sectionHeader: {
    backgroundColor: '#f1f5f9',
    padding: '0.6rem 0.9rem',
    fontSize: '0.82rem',
    fontWeight: 800,
    color: '#0f172a',
    borderBottom: '1px solid #e2e8f0',
    letterSpacing: '0.03em'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.85rem'
  },
  th: {
    textAlign: 'left',
    padding: '0.55rem 0.8rem',
    backgroundColor: '#f8fafc',
    color: '#475569',
    fontSize: '0.75rem',
    fontWeight: 700,
    borderBottom: '1px solid #e2e8f0',
    textTransform: 'uppercase'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9'
  },
  td: {
    padding: '0.6rem 0.8rem',
    color: '#1e293b',
    verticalAlign: 'middle'
  },
  statusToggleBtn: {
    padding: '0.32rem 0.7rem',
    borderRadius: '6px',
    border: 'none',
    fontSize: '0.75rem',
    fontWeight: 800,
    cursor: 'pointer',
    minWidth: '42px'
  },
  obsInput: {
    width: '100%',
    padding: '0.42rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
    outline: 'none'
  },
  signaturesSection: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.85rem'
  },
  summaryBox: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '0.8rem 1rem'
  },
  emailContainer: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '10px',
    padding: '0.9rem'
  },
  emailBox: {
    padding: '0.9rem',
    borderRadius: '8px',
    backgroundColor: '#ffffff',
    border: '1px solid #bae6fd',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem'
  },
  emailHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  resetEmailBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.25rem 0.55rem',
    borderRadius: '4px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#475569',
    fontSize: '0.75rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  emailSubtext: {
    fontSize: '0.76rem',
    color: '#64748b'
  },
  submitRow: {
    display: 'flex',
    justifyContent: 'flex-end',
    paddingTop: '0.5rem',
    borderTop: '1px solid #e2e8f0'
  },
  submitBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.65rem 1.4rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontSize: '0.9rem',
    fontWeight: 700,
    cursor: 'pointer'
  }
};

