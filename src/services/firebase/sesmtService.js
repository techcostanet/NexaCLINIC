import { app } from './config';
import { USE_MOCK, mockFirestore } from './mockDb';

const CACHE_KEY_EPI = 'nexai_sesmt_epi_cache';
const CACHE_KEY_WASTE = 'nexai_sesmt_waste_cache';

// Helper de sanitização para evitar falhas com 'undefined' no Firestore
function sanitizeForFirestore(obj) {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeForFirestore);
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = (v && typeof v === 'object' && !(v instanceof Date)) ? sanitizeForFirestore(v) : v;
    }
  }
  return clean;
}

// Helpers de cache local leve no navegador para histórico imediato sem estourar quota do localStorage
function stripHeavyPhotosForCache(item, keepPhotos = false) {
  if (!item || typeof item !== 'object') return item;
  if (keepPhotos) return item;
  const isHeavy = (v) => typeof v === 'string' && v.length > 2000;
  const cleanPhotoArray = (arr) => Array.isArray(arr) ? arr.map(v => (isHeavy(v) ? '' : v)).filter(Boolean) : arr;
  const copy = { ...item };
  if (isHeavy(copy.photo)) {
    copy.photo = '';
  }
  if (Array.isArray(copy.photos)) {
    copy.photos = cleanPhotoArray(copy.photos);
  }
  if (copy.evaluations && typeof copy.evaluations === 'object') {
    const cleanEvals = {};
    for (const [k, ev] of Object.entries(copy.evaluations)) {
      if (ev && typeof ev === 'object') {
        cleanEvals[k] = {
          ...ev,
          photo: isHeavy(ev.photo) ? '' : ev.photo,
          photos: cleanPhotoArray(ev.photos)
        };
      } else {
        cleanEvals[k] = ev;
      }
    }
    copy.evaluations = cleanEvals;
  }
  if (Array.isArray(copy.items)) {
    copy.items = copy.items.map(it => (
      it && typeof it === 'object'
        ? {
            ...it,
            photo: isHeavy(it.photo) ? '' : it.photo,
            photos: cleanPhotoArray(it.photos)
          }
        : it
    ));
  }
  return copy;
}

function getLocalCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function updateLocalCache(key, item) {
  try {
    const list = getLocalCache(key);
    const idx = list.findIndex(i => i.id === item.id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...item };
    } else {
      list.unshift(item);
    }
    const trimmed = list.slice(0, 60).map((it, i) => stripHeavyPhotosForCache(it, i < 3));
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch (err) {
    console.warn('Erro ao atualizar cache local:', err);
  }
}

function setLocalCacheList(key, list) {
  try {
    const trimmed = (list || []).slice(0, 60).map((it, i) => stripHeavyPhotosForCache(it, i < 3));
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch {}
}

export const getEpiInspections = async () => {
    if (USE_MOCK && mockFirestore.getEpiInspections) return mockFirestore.getEpiInspections();
    try {
      const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
      const db = getFirestore(app);
      let docs = [];
      try {
        const q = query(collection(db, 'sesmt_epi_inspections'), orderBy('date', 'desc'));
        const snap = await getDocs(q);
        docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      } catch (qErr) {
        console.warn('Fallback query simples sem orderBy em sesmt_epi_inspections:', qErr.message);
        const snap = await getDocs(collection(db, 'sesmt_epi_inspections'));
        docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      }

      // Mescla eventuais registros locais ainda não sincronizados
      const cached = getLocalCache(CACHE_KEY_EPI);
      const existingIds = new Set(docs.map(d => d.id));
      const localOnly = cached.filter(c => c && c.id && !existingIds.has(c.id) && String(c.id).startsWith('epi_'));
      const merged = [...localOnly, ...docs];

      merged.sort((a, b) => ((b.date || '') + ' ' + (b.time || '')).localeCompare((a.date || '') + ' ' + (a.time || '')));

      if (docs.length > 0) {
        setLocalCacheList(CACHE_KEY_EPI, merged);
        return merged;
      }

      return cached.length > 0 ? cached : merged;
    } catch (e) {
      console.error('Erro Firestore getEpiInspections, usando cache local:', e);
      return getLocalCache(CACHE_KEY_EPI);
    }
};

export const normalizeSesmtRecipients = (...emails) => {
    const legacyAliases = {
        'sesmt@dialize.com.br': 'sesmtbetim@dialize.com.br',
        'enfermagem@dialize.com.br': 'coordenfermagembetim@dialize.com.br'
    };
    const unique = new Set();
    emails.forEach(raw => {
        const clean = (raw || '').trim().toLowerCase();
        if (clean.length > 0 && clean.includes('@')) {
            unique.add(legacyAliases[clean] || clean);
        }
    });
    return Array.from(unique);
};

export const saveEpiInspection = async (item) => {
    if (USE_MOCK && mockFirestore.saveEpiInspection) return mockFirestore.saveEpiInspection(item);
    const dataToSave = sanitizeForFirestore({ ...item });
    let savedResult;
    try {
        const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        if (dataToSave.id) {
            const id = dataToSave.id;
            delete dataToSave.id;
            const docRef = doc(db, 'sesmt_epi_inspections', id);
            await updateDoc(docRef, dataToSave);
            savedResult = { id, ...dataToSave };
        } else {
            delete dataToSave.id;
            const docRef = await addDoc(collection(db, 'sesmt_epi_inspections'), {
                ...dataToSave,
                createdAt: dataToSave.createdAt || new Date().toISOString()
            });
            savedResult = { id: docRef.id, ...dataToSave };
        }
    } catch (dbErr) {
        console.warn('Erro ao salvar no Firestore sesmt_epi_inspections, gravando em cache local:', dbErr);
        const fallbackId = dataToSave.id || `epi_${Date.now()}`;
        savedResult = { id: fallbackId, ...dataToSave };
    }

    // Atualiza imediatamente o cache local para histórico instantâneo
    updateLocalCache(CACHE_KEY_EPI, savedResult);

    // Disparo de E-mail de Alerta se houver Não Conformidade em EPI
    const emailRecipients = normalizeSesmtRecipients(item.email1, item.email2);

    const hasNC = Object.values(item.evaluations || {}).some(ev => ev.status === 'NC');
    savedResult.emailSent = false;
    savedResult.emailRecipients = [];

    if (hasNC && emailRecipients.length > 0) {
        try {
            const { sendSystemEmail } = await import('./systemService');
            const EPI_LABELS = {
                uso_epi: 'Uso adequado do EPI',
                higienizacao: 'Higienização das mãos',
                descarte: 'Descarte de resíduos',
                conservacao: 'Conservação e armazenamento de EPI',
                limpeza_ralos: 'Condições e limpeza dos ralos',
                ausencia_adornos: 'Ausência de adornos durante as atividades',
                uso_cilios: 'Uso adequado de cílios',
                bancadas_superficies: 'Bancadas e superfícies limpas e organizadas',
                produtos_quimicos: 'Produtos químicos identificados e armazenados',
                fds_quimicos: 'FDS disponíveis para os produtos químicos aplicáveis',
                condicoes_unhas: 'Condições e comprimento das unhas'
            };

            const ncEntries = Object.entries(item.evaluations || {}).filter(([_, ev]) => ev.status === 'NC');
            const ncItemsHtml = ncEntries.map(([k, ev]) => {
                const label = EPI_LABELS[k] || k;
                const photoList = Array.isArray(ev.photos) && ev.photos.length > 0
                  ? ev.photos
                  : (ev.photo ? [ev.photo] : (ncEntries.length === 1 && item.photo ? [item.photo] : []));
                const photosHtml = photoList.map((pUrl, idx) => `
                  <div style="margin-top: 6px;">
                    <img src="${pUrl}" alt="${label} ${idx + 1}" style="max-width: 100%; max-height: 280px; border-radius: 6px; border: 1px solid #cbd5e1; display: block;" />
                    ${pUrl.startsWith('http') ? `<a href="${pUrl}" target="_blank" style="font-size: 0.75rem; color: #0284c7;">Abrir / Baixar Foto ${idx + 1}</a>` : ''}
                  </div>
                `).join('');
                const videoHtml = ev.videoUrl ? `
                  <div style="margin-top: 8px; padding: 8px 10px; background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 6px;">
                    <a href="${ev.videoUrl}" target="_blank" style="font-weight: 700; color: #6d28d9; text-decoration: none; font-size: 0.82rem;">🎬 Assistir / Baixar Vídeo da Evidência${ev.videoDuration ? ` (${ev.videoDuration}s)` : ''}</a>
                  </div>
                ` : '';
                return `
                  <div style="margin-bottom: 14px; padding: 12px; background-color: #ffffff; border-radius: 8px; border: 1px solid #fca5a5;">
                    <div style="font-weight: 700; color: #b91c1c; font-size: 0.9rem; margin-bottom: 4px;">
                      ❌ ${label}
                    </div>
                    ${ev.observation ? `<div style="font-size: 0.85rem; color: #7f1d1d; margin-bottom: 8px;"><strong>Obs:</strong> ${ev.observation}</div>` : ''}
                    ${photosHtml}
                    ${videoHtml}
                  </div>
                `;
            }).join('');

            const htmlContent = `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; border: 1px solid #fecaca; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
                <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 18px 22px; border-radius: 8px; color: #ffffff;">
                  <h2 style="margin: 0; font-size: 1.25rem; font-weight: 700;">🚨 Alerta de Não Conformidade — SESMT (EPI)</h2>
                  <p style="margin: 4px 0 0; font-size: 0.85rem; opacity: 0.95;">Checklist Diário de EPI (NR-32) • Nex-Ai CLINIC</p>
                </div>
                <div style="margin-top: 20px; font-size: 0.9rem; line-height: 1.6;">
                  <p>Foi registrada uma <strong>Não Conformidade de EPI</strong> no setor <strong>${item.sector}</strong>.</p>
                  <table style="width: 100%; border-collapse: collapse; margin-top: 12px; margin-bottom: 16px;">
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Data/Hora:</td><td style="padding: 8px 0; font-weight: 700;">${item.date ? item.date.split('-').reverse().join('/') : '-'} às ${item.time || '-'}</td></tr>
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Setor:</td><td style="padding: 8px 0; font-weight: 700; color: #b91c1c;">${item.sector}</td></tr>
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Turno:</td><td style="padding: 8px 0; font-weight: 700;">${item.shift || '-'}</td></tr>
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Responsável:</td><td style="padding: 8px 0; font-weight: 700;">${item.enfermeiro || item.tecnicoSeguranca || '-'}</td></tr>
                  </table>
                  <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 4px; margin-bottom: 16px;">
                    <strong style="color: #991b1b; display: block; margin-bottom: 10px;">Itens Reprovados (${ncEntries.length}):</strong>
                    ${ncItemsHtml}
                  </div>
                  <p style="font-size: 0.8rem; color: #94a3b8; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                    Mensagem automática gerada pelo módulo SESMT do sistema Nex-Ai CLINIC.
                  </p>
                </div>
              </div>
            `;

            const plainSubject = `🚨 [SESMT Não Conformidade EPI] ${item.sector} — ${item.date || ''} ${item.time || ''}`;
            const plainBody = `Alerta SESMT Não Conformidade EPI em ${item.sector}\nData: ${item.date} ${item.time}\nTurno: ${item.shift || '-'}\nResponsável: ${item.enfermeiro || item.tecnicoSeguranca || '-'}\nItens reprovados:\n${ncEntries.map(([k, ev]) => `- ${EPI_LABELS[k] || k}${ev.observation ? ': ' + ev.observation : ''}`).join('\n')}`;

            const emailRes = await sendSystemEmail({
                to: emailRecipients,
                subject: plainSubject,
                body: plainBody,
                html: htmlContent,
                moduleSource: 'SESMT'
            });
            savedResult.emailSent = !!emailRes?.delivered;
            savedResult.emailQueuedPending = !!emailRes?.queuedPending;
            savedResult.emailError = emailRes?.error || '';
            savedResult.emailRecipients = emailRecipients;
            savedResult.emailMailto = { to: emailRecipients, subject: plainSubject, body: plainBody };
        } catch (emailErr) {
            console.warn('Erro ao enviar e-mail de alerta EPI do SESMT:', emailErr);
            savedResult.emailError = emailErr.message || 'Falha ao enviar e-mail';
            savedResult.emailRecipients = emailRecipients;
        }
    }

    return savedResult;
};

export const getCopaInspections = async () => {
    if (USE_MOCK && mockFirestore.getCopaInspections) return mockFirestore.getCopaInspections();
    try {
      const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
      const db = getFirestore(app);
      const q = query(collection(db, 'sesmt_copa_inspections'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
      console.error('Erro Firestore getCopaInspections =', e);
      return [];
    }
};

export const saveCopaInspection = async (item) => {
    if (USE_MOCK && mockFirestore.saveCopaInspection) return mockFirestore.saveCopaInspection(item);
    try {
        const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        const dataToSave = { ...item };
        if (dataToSave.id) {
            const id = dataToSave.id;
            delete dataToSave.id;
            const docRef = doc(db, 'sesmt_copa_inspections', id);
            await updateDoc(docRef, dataToSave);
            return { id, ...dataToSave };
        } else {
            delete dataToSave.id;
            const docRef = await addDoc(collection(db, 'sesmt_copa_inspections'), dataToSave);
            return { id: docRef.id, ...dataToSave };
        }
    } catch (e) {
        console.error('Erro Firestore saveCopaInspection =', e);
        throw e;
    }
};

export const getFireExtinguisherInspections = async () => {
    if (USE_MOCK && mockFirestore.getFireExtinguisherInspections) return mockFirestore.getFireExtinguisherInspections();
    try {
      const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
      const db = getFirestore(app);
      const q = query(collection(db, 'sesmt_extinguisher_inspections'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
      console.error('Erro Firestore getFireExtinguisherInspections =', e);
      return [];
    }
};

export const saveFireExtinguisherInspection = async (item) => {
    if (USE_MOCK && mockFirestore.saveFireExtinguisherInspection) return mockFirestore.saveFireExtinguisherInspection(item);
    try {
        const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        if (item.id) {
            const docRef = doc(db, 'sesmt_extinguisher_inspections', item.id);
            await updateDoc(docRef, item);
            return item;
        } else {
            const docRef = await addDoc(collection(db, 'sesmt_extinguisher_inspections'), item);
            return { id: docRef.id, ...item };
        }
    } catch (e) {
        console.error('Erro Firestore saveFireExtinguisherInspection =', e);
        throw e;
    }
};

export const getFireHydrantInspections = async () => {
    if (USE_MOCK && mockFirestore.getFireHydrantInspections) return mockFirestore.getFireHydrantInspections();
    try {
      const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
      const db = getFirestore(app);
      const q = query(collection(db, 'sesmt_hydrant_inspections'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
      console.error('Erro Firestore getFireHydrantInspections =', e);
      return [];
    }
};

export const saveFireHydrantInspection = async (item) => {
    if (USE_MOCK && mockFirestore.saveFireHydrantInspection) return mockFirestore.saveFireHydrantInspection(item);
    try {
        const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        if (item.id) {
            const docRef = doc(db, 'sesmt_hydrant_inspections', item.id);
            await updateDoc(docRef, item);
            return item;
        } else {
            const docRef = await addDoc(collection(db, 'sesmt_hydrant_inspections'), item);
            return { id: docRef.id, ...item };
        }
    } catch (e) {
        console.error('Erro Firestore saveFireHydrantInspection =', e);
        throw e;
    }
};

export const deleteEpiInspection = async (id) => {
    if (USE_MOCK && mockFirestore.deleteEpiInspection) return mockFirestore.deleteEpiInspection(id);
    try {
        if (!String(id).startsWith('epi_')) {
            const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
            const db = getFirestore(app);
            await deleteDoc(doc(db, 'sesmt_epi_inspections', id));
        }
        try {
            const list = getLocalCache(CACHE_KEY_EPI);
            setLocalCacheList(CACHE_KEY_EPI, list.filter(i => i.id !== id));
        } catch {}
        return true;
    } catch (e) {
        console.error('Erro Firestore deleteEpiInspection =', e);
        throw e;
    }
};

export const deleteCopaInspection = async (id) => {
    if (USE_MOCK && mockFirestore.deleteCopaInspection) return mockFirestore.deleteCopaInspection(id);
    try {
        const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        await deleteDoc(doc(db, 'sesmt_copa_inspections', id));
        return true;
    } catch (e) {
        console.error('Erro Firestore deleteCopaInspection =', e);
        throw e;
    }
};

export const deleteFireExtinguisherInspection = async (id) => {
    if (USE_MOCK && mockFirestore.deleteFireExtinguisherInspection) return mockFirestore.deleteFireExtinguisherInspection(id);
    try {
        const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        await deleteDoc(doc(db, 'sesmt_extinguisher_inspections', id));
        return true;
    } catch (e) {
        console.error('Erro Firestore deleteFireExtinguisherInspection =', e);
        throw e;
    }
};

export const deleteFireHydrantInspection = async (id) => {
    if (USE_MOCK && mockFirestore.deleteFireHydrantInspection) return mockFirestore.deleteFireHydrantInspection(id);
    try {
        const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        await deleteDoc(doc(db, 'sesmt_hydrant_inspections', id));
        return true;
    } catch (e) {
        console.error('Erro Firestore deleteFireHydrantInspection =', e);
        throw e;
    }
};

// ==========================================
// CADASTRO DE EQUIPAMENTOS (Extintores / Hidrantes)
// ==========================================

export const DEFAULT_SESMT_EQUIPMENT = [
    { id: 'ext-01', code: 'EXT-01', category: 'EXTINGUISHER', type: 'CO₂', sector: 'Bloco Cirúrgico', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-02', code: 'EXT-02', category: 'EXTINGUISHER', type: 'ABC', sector: 'Bloco Cirúrgico', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-03', code: 'EXT-03', category: 'EXTINGUISHER', type: 'ABC', sector: 'Salão-1', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-04', code: 'EXT-04', category: 'EXTINGUISHER', type: 'ABC', sector: 'Salão-1', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-05', code: 'EXT-05', category: 'EXTINGUISHER', type: 'ABC', sector: 'Salão-2', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-06', code: 'EXT-06', category: 'EXTINGUISHER', type: 'ABC', sector: 'Salão-2', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-07', code: 'EXT-07', category: 'EXTINGUISHER', type: 'ABC', sector: 'Salão-3', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-08', code: 'EXT-08', category: 'EXTINGUISHER', type: 'ABC', sector: 'Salão-3', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-09', code: 'EXT-09', category: 'EXTINGUISHER', type: 'ABC', sector: 'Diálise Peritoneal', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-10', code: 'EXT-10', category: 'EXTINGUISHER', type: 'ABC', sector: 'Hemodiálise Externa', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-11', code: 'EXT-11', category: 'EXTINGUISHER', type: 'ABC', sector: 'Reuso', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-12', code: 'EXT-12', category: 'EXTINGUISHER', type: 'ABC', sector: 'Reuso', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-13', code: 'EXT-13', category: 'EXTINGUISHER', type: 'ABC', sector: 'Sala Amarela', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-14', code: 'EXT-14', category: 'EXTINGUISHER', type: 'ABC', sector: 'Recepção Principal', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-15', code: 'EXT-15', category: 'EXTINGUISHER', type: 'ABC', sector: 'Recepção Principal', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-16', code: 'EXT-16', category: 'EXTINGUISHER', type: 'ABC', sector: 'Corredor Central', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-17', code: 'EXT-17', category: 'EXTINGUISHER', type: 'ABC', sector: 'Farmácia', capacity: '4 kg', status: 'ATIVO' },
    { id: 'ext-18', code: 'EXT-18', category: 'EXTINGUISHER', type: 'CO₂', sector: 'CPD', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-19', code: 'EXT-19', category: 'EXTINGUISHER', type: 'CO₂', sector: 'Sala de Máquinas', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-20', code: 'EXT-20', category: 'EXTINGUISHER', type: 'ABC', sector: 'DML', capacity: '6 kg', status: 'ATIVO' },
    { id: 'ext-21', code: 'EXT-21', category: 'EXTINGUISHER', type: 'ABC', sector: 'Copa', capacity: '4 kg', status: 'ATIVO' },
    { id: 'hid-01', code: 'HID-01', category: 'HYDRANT', type: 'Hidrante de Parede', sector: 'Salão-1', capacity: 'Mangueira 30m', status: 'ATIVO' },
    { id: 'hid-02', code: 'HID-02', category: 'HYDRANT', type: 'Hidrante de Parede', sector: 'Bloco Cirúrgico', capacity: 'Mangueira 30m', status: 'ATIVO' },
    { id: 'hid-03', code: 'HID-03', category: 'HYDRANT', type: 'Hidrante de Parede', sector: 'Recepção Principal', capacity: 'Mangueira 30m', status: 'ATIVO' },
    { id: 'hid-04', code: 'HID-04', category: 'HYDRANT', type: 'Hidrante de Parede', sector: 'Reuso', capacity: 'Mangueira 30m', status: 'ATIVO' },
    { id: 'hid-05', code: 'HID-05', category: 'HYDRANT', type: 'Hidrante Externo', sector: 'Acesso Externo', capacity: 'Mangueira 30m', status: 'ATIVO' },
    { id: 'hid-06', code: 'HID-06', category: 'HYDRANT', type: 'Hidrante de Parede', sector: 'Sala de Máquinas', capacity: 'Mangueira 30m', status: 'ATIVO' }
].map(item => {
    const today = new Date().toISOString().split('T')[0];
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const defVal = nextYear.toISOString().split('T')[0];
    const hydroDate = new Date();
    hydroDate.setFullYear(hydroDate.getFullYear() + 5);
    const defHydro = hydroDate.toISOString().split('T')[0];
    return {
        ...item,
        rechargeDate: today,
        validityDate: defVal,
        hydrostaticTestDate: defHydro,
        createdAt: today
    };
});

const sortEquipmentList = (list) => {
    return [...list].sort((a, b) => {
        const catA = a.category || 'EXTINGUISHER';
        const catB = b.category || 'EXTINGUISHER';
        if (catA !== catB) {
            return catA === 'EXTINGUISHER' ? -1 : 1;
        }
        const numA = parseInt((a.code || '').replace(/\D/g, '') || '0', 10);
        const numB = parseInt((b.code || '').replace(/\D/g, '') || '0', 10);
        if (numA !== numB) return numA - numB;
        return (a.code || '').localeCompare(b.code || '');
    });
};

export const getSesmtEquipment = async (category = null) => {
    if (USE_MOCK && mockFirestore.getEquipment) return mockFirestore.getEquipment(category);
    try {
        const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
        const db = getFirestore(app);
        
        let q;
        if (category && category !== 'ALL') {
            q = query(collection(db, 'sesmt_equipment'), where('category', '==', category));
        } else {
            q = collection(db, 'sesmt_equipment');
        }
        
        const snap = await getDocs(q);
        let list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // Se a coleção estiver vazia, aciona o seed e tenta carregar novamente
        if (list.length === 0) {
            await seedDefaultEquipmentIfEmpty();
            const snap2 = await getDocs(q);
            list = snap2.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        }

        // Se ainda assim for vazio (ex: offline), usa DEFAULT_SESMT_EQUIPMENT
        if (list.length === 0) {
            const cached = typeof localStorage !== 'undefined' ? localStorage.getItem('nexa_sesmt_equipment_cache') : null;
            if (cached) {
                try {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        list = parsed;
                    }
                } catch (e) {}
            }
            if (list.length === 0) {
                list = category && category !== 'ALL' 
                    ? DEFAULT_SESMT_EQUIPMENT.filter(i => i.category === category)
                    : DEFAULT_SESMT_EQUIPMENT;
            }
        } else {
            // Salva cache local para resiliência instantânea
            if (typeof localStorage !== 'undefined' && (!category || category === 'ALL')) {
                try {
                    localStorage.setItem('nexa_sesmt_equipment_cache', JSON.stringify(list));
                } catch (e) {}
            }
        }

        return sortEquipmentList(list);
    } catch (e) {
        console.error('Erro Firestore getSesmtEquipment, usando cache/fallback:', e);
        if (typeof localStorage !== 'undefined') {
            try {
                const cached = localStorage.getItem('nexa_sesmt_equipment_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        const filtered = category && category !== 'ALL' 
                            ? parsed.filter(i => i.category === category)
                            : parsed;
                        return sortEquipmentList(filtered);
                    }
                }
            } catch (errCache) {}
        }
        const fallback = category && category !== 'ALL'
            ? DEFAULT_SESMT_EQUIPMENT.filter(i => i.category === category)
            : DEFAULT_SESMT_EQUIPMENT;
        return sortEquipmentList(fallback);
    }
};

export const getEquipment = getSesmtEquipment;

export const saveSesmtEquipment = async (item) => {
    if (USE_MOCK && mockFirestore.saveEquipment) return mockFirestore.saveEquipment(item);
    try {
        const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        
        const dataToSave = {
            ...item,
            updatedAt: new Date().toISOString()
        };

        let saved;
        if (item.id) {
            const docRef = doc(db, 'sesmt_equipment', item.id);
            await updateDoc(docRef, dataToSave);
            saved = { ...dataToSave };
        } else {
            dataToSave.createdAt = new Date().toISOString();
            dataToSave.status = dataToSave.status || 'ATIVO';
            const docRef = await addDoc(collection(db, 'sesmt_equipment'), dataToSave);
            saved = { id: docRef.id, ...dataToSave };
        }

        // Atualiza cache local
        if (typeof localStorage !== 'undefined') {
            try {
                const cached = localStorage.getItem('nexa_sesmt_equipment_cache');
                let list = cached ? JSON.parse(cached) : [];
                if (!Array.isArray(list)) list = [];
                const idx = list.findIndex(e => e.id === saved.id || (e.code && e.code === saved.code));
                if (idx >= 0) {
                    list[idx] = saved;
                } else {
                    list.push(saved);
                }
                localStorage.setItem('nexa_sesmt_equipment_cache', JSON.stringify(list));
            } catch (errCache) {}
        }

        return saved;
    } catch (e) {
        console.error('Erro Firestore saveSesmtEquipment =', e);
        throw e;
    }
};

export const saveEquipment = saveSesmtEquipment;

export const deleteSesmtEquipment = async (id) => {
    if (USE_MOCK && mockFirestore.deleteEquipment) return mockFirestore.deleteEquipment(id);
    try {
        const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        await deleteDoc(doc(db, 'sesmt_equipment', id));

        // Atualiza cache local
        if (typeof localStorage !== 'undefined') {
            try {
                const cached = localStorage.getItem('nexa_sesmt_equipment_cache');
                if (cached) {
                    const list = JSON.parse(cached);
                    if (Array.isArray(list)) {
                        const updated = list.filter(e => e.id !== id);
                        localStorage.setItem('nexa_sesmt_equipment_cache', JSON.stringify(updated));
                    }
                }
            } catch (errCache) {}
        }

        return true;
    } catch (e) {
        console.error('Erro Firestore deleteSesmtEquipment =', e);
        throw e;
    }
};

export const deleteEquipment = deleteSesmtEquipment;

export const seedDefaultEquipmentIfEmpty = async () => {
    try {
        const { getFirestore, collection, getDocs, addDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        const snap = await getDocs(collection(db, 'sesmt_equipment'));
        if (!snap.empty) return; // Já existem equipamentos cadastrados

        const nextYear = new Date();
        nextYear.setFullYear(nextYear.getFullYear() + 1);
        const defaultValidity = nextYear.toISOString().split('T')[0];

        const hydroDate = new Date();
        hydroDate.setFullYear(hydroDate.getFullYear() + 5);
        const defaultHydro = hydroDate.toISOString().split('T')[0];

        const defaultExtinguishers = [
            { code: 'EXT-01', type: 'CO₂', sector: 'Bloco Cirúrgico', capacity: '6 kg' },
            { code: 'EXT-02', type: 'ABC', sector: 'Bloco Cirúrgico', capacity: '6 kg' },
            { code: 'EXT-03', type: 'ABC', sector: 'Salão-1', capacity: '4 kg' },
            { code: 'EXT-04', type: 'ABC', sector: 'Salão-1', capacity: '6 kg' },
            { code: 'EXT-05', type: 'ABC', sector: 'Salão-2', capacity: '4 kg' },
            { code: 'EXT-06', type: 'ABC', sector: 'Salão-2', capacity: '6 kg' },
            { code: 'EXT-07', type: 'ABC', sector: 'Salão-3', capacity: '4 kg' },
            { code: 'EXT-08', type: 'ABC', sector: 'Salão-3', capacity: '6 kg' },
            { code: 'EXT-09', type: 'ABC', sector: 'Diálise Peritoneal', capacity: '4 kg' },
            { code: 'EXT-10', type: 'ABC', sector: 'Hemodiálise Externa', capacity: '4 kg' },
            { code: 'EXT-11', type: 'ABC', sector: 'Reuso', capacity: '6 kg' },
            { code: 'EXT-12', type: 'ABC', sector: 'Reuso', capacity: '4 kg' },
            { code: 'EXT-13', type: 'ABC', sector: 'Sala Amarela', capacity: '4 kg' },
            { code: 'EXT-14', type: 'ABC', sector: 'Recepção Principal', capacity: '6 kg' },
            { code: 'EXT-15', type: 'ABC', sector: 'Recepção Principal', capacity: '4 kg' },
            { code: 'EXT-16', type: 'ABC', sector: 'Corredor Central', capacity: '6 kg' },
            { code: 'EXT-17', type: 'ABC', sector: 'Farmácia', capacity: '4 kg' },
            { code: 'EXT-18', type: 'CO₂', sector: 'CPD', capacity: '6 kg' },
            { code: 'EXT-19', type: 'CO₂', sector: 'Sala de Máquinas', capacity: '6 kg' },
            { code: 'EXT-20', type: 'ABC', sector: 'DML', capacity: '6 kg' },
            { code: 'EXT-21', type: 'ABC', sector: 'Copa', capacity: '4 kg' }
        ];

        const defaultHydrants = [
            { code: 'HID-01', type: 'Hidrante de Parede', sector: 'Salão-1', capacity: 'Mangueira 30m' },
            { code: 'HID-02', type: 'Hidrante de Parede', sector: 'Bloco Cirúrgico', capacity: 'Mangueira 30m' },
            { code: 'HID-03', type: 'Hidrante de Parede', sector: 'Recepção Principal', capacity: 'Mangueira 30m' },
            { code: 'HID-04', type: 'Hidrante de Parede', sector: 'Reuso', capacity: 'Mangueira 30m' },
            { code: 'HID-05', type: 'Hidrante Externo', sector: 'Acesso Externo', capacity: 'Mangueira 30m' },
            { code: 'HID-06', type: 'Hidrante de Parede', sector: 'Sala de Máquinas', capacity: 'Mangueira 30m' }
        ];

        const colRef = collection(db, 'sesmt_equipment');

        for (const ext of defaultExtinguishers) {
            await addDoc(colRef, {
                category: 'EXTINGUISHER',
                code: ext.code,
                type: ext.type,
                sector: ext.sector,
                capacity: ext.capacity,
                rechargeDate: new Date().toISOString().split('T')[0],
                validityDate: defaultValidity,
                hydrostaticTestDate: defaultHydro,
                status: 'ATIVO',
                createdAt: new Date().toISOString()
            });
        }

        for (const hyd of defaultHydrants) {
            await addDoc(colRef, {
                category: 'HYDRANT',
                code: hyd.code,
                type: hyd.type,
                sector: hyd.sector,
                capacity: hyd.capacity,
                rechargeDate: new Date().toISOString().split('T')[0],
                validityDate: defaultValidity,
                hydrostaticTestDate: defaultHydro,
                status: 'ATIVO',
                createdAt: new Date().toISOString()
            });
        }
    } catch (e) {
        console.error('Erro ao popular equipamentos padrão =', e);
    }
};

// ----------------------------------------------------
// VISTORIAS DE DESCARTE DE RESÍDUOS INFECTANTES (PGRSS / RDC 222)
// ----------------------------------------------------

export const getWasteInspections = async () => {
    if (USE_MOCK && mockFirestore.getWasteInspections) return mockFirestore.getWasteInspections();
    try {
        const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
        const db = getFirestore(app);
        let docs = [];
        try {
            const q = query(collection(db, 'sesmt_waste_inspections'), orderBy('date', 'desc'));
            const snap = await getDocs(q);
            docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        } catch (qErr) {
            console.warn('Fallback query simples sem orderBy em sesmt_waste_inspections:', qErr.message);
            const snap = await getDocs(collection(db, 'sesmt_waste_inspections'));
            docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        }

        const cached = getLocalCache(CACHE_KEY_WASTE);
        const existingIds = new Set(docs.map(d => d.id));
        const localOnly = cached.filter(c => c && c.id && !existingIds.has(c.id) && String(c.id).startsWith('waste_'));
        const merged = [...localOnly, ...docs];

        merged.sort((a, b) => ((b.date || '') + ' ' + (b.time || '')).localeCompare((a.date || '') + ' ' + (a.time || '')));

        if (docs.length > 0) {
            setLocalCacheList(CACHE_KEY_WASTE, merged);
            return merged;
        }

        return cached.length > 0 ? cached : merged;
    } catch (e) {
        console.error('Erro Firestore getWasteInspections, usando cache local:', e);
        return getLocalCache(CACHE_KEY_WASTE);
    }
};

export const saveWasteInspection = async (item) => {
    if (USE_MOCK && mockFirestore.saveWasteInspection) {
        return mockFirestore.saveWasteInspection(item);
    }
    
    // Remove payload duplicado para manter documento leve (< 1MB Firestore limit)
    const rawToSave = { ...item };
    delete rawToSave.itemPhotos;
    const dataToSave = sanitizeForFirestore(rawToSave);
    let savedResult;

    try {
        const { getFirestore, collection, addDoc, doc, updateDoc, getDocs, query } = await import('firebase/firestore');
        const db = getFirestore(app);

        if (dataToSave.id) {
            const id = dataToSave.id;
            delete dataToSave.id;
            const docRef = doc(db, 'sesmt_waste_inspections', id);
            await updateDoc(docRef, dataToSave);
            savedResult = { id, ...dataToSave };
        } else {
            delete dataToSave.id;
            const docRef = await addDoc(collection(db, 'sesmt_waste_inspections'), {
                ...dataToSave,
                createdAt: dataToSave.createdAt || new Date().toISOString()
            });
            savedResult = { id: docRef.id, ...dataToSave };
        }

        // Também sincroniza com mockFirestore para manter cache local atualizado
        if (mockFirestore.saveWasteInspection) {
            mockFirestore.saveWasteInspection(savedResult).catch(() => {});
        }

        // Recalcular indicadores de BI para o período (mês YYYY-MM)
        const period = (savedResult.date || new Date().toISOString()).substring(0, 7);
        try {
            const qMonth = query(collection(db, 'sesmt_waste_inspections'));
            const snapMonth = await getDocs(qMonth);
            const monthDocs = snapMonth.docs
                .map(d => d.data())
                .filter(d => (d.date || '').startsWith(period));

            const total = monthDocs.length;
            if (total > 0) {
                const conformes = monthDocs.filter(d => d.status === 'CONFORME').length;
                const naoConformes = total - conformes;
                const percConforme = Number(((conformes / total) * 100).toFixed(2));
                const percNaoConforme = Number(((naoConformes / total) * 100).toFixed(2));

                const { saveSingleIndicatorRecord } = await import('./clinicalService');
                await Promise.all([
                    saveSingleIndicatorRecord({ indicatorId: 'sesmt_descarte_infectante_conformidade', sectorId: 'sesmt', value: percConforme, period }, savedResult.auditor),
                    saveSingleIndicatorRecord({ indicatorId: 'sesmt_descarte_infectante_nao_conformidade', sectorId: 'sesmt', value: percNaoConforme, period }, savedResult.auditor),
                    saveSingleIndicatorRecord({ indicatorId: 'sesmt_vistorias_residuos_total', sectorId: 'sesmt', value: total, period }, savedResult.auditor)
                ]);
            }
        } catch (indErr) {
            console.warn('Erro ao atualizar indicadores de BI após salvar vistoria:', indErr);
        }
    } catch (e) {
        console.warn('Erro Firestore saveWasteInspection, gravando no cache local:', e);
        const fallbackId = dataToSave.id || `waste_${Date.now()}`;
        savedResult = { id: fallbackId, ...dataToSave };
    }

    // Atualiza imediatamente o cache local para histórico instantâneo
    updateLocalCache(CACHE_KEY_WASTE, savedResult);

    // SM-016: Disparo de Alerta no Feed Assistencial (.ASSIST) se Não Conforme
    if (item.notifyAssist && item.status === 'NAO_CONFORME') {
        try {
            const { createAssistPost } = await import('./assistService');
            await createAssistPost({
                title: `Alerta SESMT: Descarte Irregular em ${item.sector}`,
                content: `Detectada não conformidade no descarte de resíduos infectantes durante vistoria técnica no setor ${item.sector} (${item.shift || 'Geral'}).\n` +
                         `Desvios apontados: ${(item.deviations || []).join(', ') || 'Segregação inadequada'}.\n` +
                         `Ação imediata recomendada: ${item.immediateAction || 'Adequação imediata conforme RDC 222/2018 e NR-32'}.`,
                category: 'alert',
                priority: 'high',
                author: item.auditor || 'SESMT Segurança',
                room: item.sector,
                shift: item.shift || 'Geral',
                unitId: item.unitId || 'betim'
            });
        } catch (assistErr) {
            console.warn('Erro ao enviar comunicado de alerta no .ASSIST:', assistErr);
        }
    }

    // Disparo de E-mail de Alerta para os Destinatários Informados
    const emailRecipients = normalizeSesmtRecipients(item.email1, item.email2);

    savedResult.emailSent = false;
    savedResult.emailRecipients = [];

    if (item.status === 'NAO_CONFORME' && emailRecipients.length > 0) {
        try {
            const { sendSystemEmail } = await import('./systemService');
            
            // Mapeia cada item de desvio com sua respectiva foto
            let ncWasteList = [];
            if (item.items && Array.isArray(item.items)) {
                ncWasteList = item.items.filter(it => it.status === 'NC');
            } else if (item.deviations && Array.isArray(item.deviations)) {
                ncWasteList = item.deviations.map(d => ({
                    label: d,
                    photo: (item.itemPhotos && item.itemPhotos[d]?.photo) || item.photo || ''
                }));
            }

            const ncItemsHtml = ncWasteList.map(it => {
              const photoList = Array.isArray(it.photos) && it.photos.length > 0 ? it.photos : (it.photo ? [it.photo] : []);
              const photosHtml = photoList.map((pUrl, idx) => `
                <div style="margin-top: 6px;">
                  <img src="${pUrl}" alt="${it.label} ${idx + 1}" style="max-width: 100%; max-height: 280px; border-radius: 6px; border: 1px solid #cbd5e1; display: block;" />
                  ${pUrl.startsWith('http') ? `<a href="${pUrl}" target="_blank" style="font-size: 0.75rem; color: #0284c7;">Abrir / Baixar Foto ${idx + 1}</a>` : ''}
                </div>
              `).join('');
              const videoHtml = it.videoUrl ? `
                <div style="margin-top: 8px; padding: 8px 10px; background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 6px;">
                  <a href="${it.videoUrl}" target="_blank" style="font-weight: 700; color: #6d28d9; text-decoration: none; font-size: 0.82rem;">🎬 Assistir / Baixar Vídeo da Evidência${it.videoDuration ? ` (${it.videoDuration}s)` : ''}</a>
                </div>
              ` : '';
              return `
                <div style="margin-bottom: 14px; padding: 12px; background-color: #ffffff; border-radius: 8px; border: 1px solid #fca5a5;">
                  <div style="font-weight: 700; color: #b91c1c; font-size: 0.9rem; margin-bottom: 6px;">
                    ❌ ${it.label}
                  </div>
                  ${photosHtml}
                  ${videoHtml}
                </div>
              `;
            }).join('');

            const devsSummary = ncWasteList.map(it => `• ${it.label}`).join('<br>') || (item.deviations || []).map(d => `• ${d}`).join('<br>');

            const htmlContent = `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; border: 1px solid #fecaca; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
                <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 18px 22px; border-radius: 8px; color: #ffffff;">
                  <h2 style="margin: 0; font-size: 1.25rem; font-weight: 700;">🚨 Alerta de Não Conformidade — SESMT</h2>
                  <p style="margin: 4px 0 0; font-size: 0.85rem; opacity: 0.95;">Vistoria de Resíduos Infectantes (RDC 222 / NR-32) • Nex-Ai CLINIC</p>
                </div>
                <div style="margin-top: 20px; font-size: 0.9rem; line-height: 1.6;">
                  <p>Foi registrada uma <strong>Não Conformidade</strong> durante a inspeção presencial no setor <strong>${item.sector}</strong>.</p>
                  <table style="width: 100%; border-collapse: collapse; margin-top: 12px; margin-bottom: 16px;">
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Data/Hora:</td><td style="padding: 8px 0; font-weight: 700;">${item.date ? item.date.split('-').reverse().join('/') : '-'} às ${item.time || '-'}</td></tr>
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Setor:</td><td style="padding: 8px 0; font-weight: 700; color: #b91c1c;">${item.sector}</td></tr>
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Turno:</td><td style="padding: 8px 0; font-weight: 700;">${item.shift || '-'}</td></tr>
                    <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Auditor:</td><td style="padding: 8px 0; font-weight: 700;">${item.auditor || 'Técnico de Segurança'}</td></tr>
                  </table>
                  <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 4px; margin-bottom: 16px;">
                    <strong style="color: #991b1b; display: block; margin-bottom: 10px;">Desvios Identificados (${ncWasteList.length || (item.deviations || []).length}):</strong>
                    ${ncItemsHtml || `<div style="color: #7f1d1d; font-size: 0.85rem;">${devsSummary}</div>`}
                  </div>
                  ${item.immediateAction ? `
                    <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 4px; margin-bottom: 16px;">
                      <strong style="color: #92400e; display: block; margin-bottom: 4px;">Ação Imediata Adotada:</strong>
                      <span style="color: #78350f; font-size: 0.85rem;">${item.immediateAction}</span>
                    </div>
                  ` : ''}
                  ${(!ncItemsHtml && item.photo) ? `
                    <div style="margin-top: 16px; margin-bottom: 16px;">
                      <strong style="color: #0f172a; display: block; margin-bottom: 8px;">Evidência Fotográfica Anexada:</strong>
                      <img src="${item.photo}" alt="Foto da Evidência" style="max-width: 100%; max-height: 380px; border-radius: 8px; border: 1px solid #cbd5e1; display: block;" />
                    </div>
                  ` : ''}
                  <p style="font-size: 0.8rem; color: #94a3b8; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                    Mensagem automática gerada pelo módulo SESMT do sistema Nex-Ai CLINIC.
                  </p>
                </div>
              </div>
            `;

            const plainSubject = `🚨 [SESMT Não Conformidade] ${item.sector} — ${item.date || ''} ${item.time || ''}`;
            const plainBody = `Alerta SESMT Não Conformidade em ${item.sector}\nData: ${item.date} ${item.time}\nAuditor: ${item.auditor}\nDesvios: ${(item.deviations || []).join(', ')}\nAção: ${item.immediateAction || '-'}`;

            const emailRes = await sendSystemEmail({
                to: emailRecipients,
                subject: plainSubject,
                body: plainBody,
                html: htmlContent,
                moduleSource: 'SESMT'
            });
            savedResult.emailSent = !!emailRes?.delivered;
            savedResult.emailQueuedPending = !!emailRes?.queuedPending;
            savedResult.emailError = emailRes?.error || '';
            savedResult.emailRecipients = emailRecipients;
            savedResult.emailMailto = { to: emailRecipients, subject: plainSubject, body: plainBody };
        } catch (emailErr) {
            console.warn('Erro ao enviar e-mail de alerta do SESMT:', emailErr);
            savedResult.emailError = emailErr.message || 'Falha ao enviar e-mail';
            savedResult.emailRecipients = emailRecipients;
        }
    }

    return savedResult;
};

export const deleteWasteInspection = async (id) => {
    if (USE_MOCK && mockFirestore.deleteWasteInspection) return mockFirestore.deleteWasteInspection(id);
    try {
        const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
        const db = getFirestore(app);
        await deleteDoc(doc(db, 'sesmt_waste_inspections', id));
        if (mockFirestore.deleteWasteInspection) {
            mockFirestore.deleteWasteInspection(id).catch(() => {});
        }
        try {
            const list = getLocalCache(CACHE_KEY_WASTE);
            setLocalCacheList(CACHE_KEY_WASTE, list.filter(i => i.id !== id));
        } catch {}
        return true;
    } catch (e) {
        console.error('Erro Firestore deleteWasteInspection:', e);
        try {
            const list = getLocalCache(CACHE_KEY_WASTE);
            setLocalCacheList(CACHE_KEY_WASTE, list.filter(i => i.id !== id));
        } catch {}
        if (mockFirestore.deleteWasteInspection) {
            return mockFirestore.deleteWasteInspection(id);
        }
        throw e;
    }
};

// ==========================================
// CHECKLISTS TÉCNICOS SEMANAIS (SUBESTAÇÃO E GERADORES)
// ==========================================

async function sendTechnicalInspectionAlertEmail(savedResult, item, type) {
  const emailRecipients = normalizeSesmtRecipients(item.email1, item.email2);

  const ncEntries = Object.entries(item.evaluations || {}).filter(([_, ev]) => ev?.status === 'NC');
  savedResult.emailSent = false;
  savedResult.emailRecipients = [];

  if (ncEntries.length === 0 || emailRecipients.length === 0) {
    return;
  }

  try {
    const { sendSystemEmail } = await import('./systemService');
    const { SUBSTATION_CHECKLIST_SECTIONS, GENERATOR_CHECKLIST_SECTIONS } = await import('../../data/sesmtConstants');
    const sections = type === 'generator' ? GENERATOR_CHECKLIST_SECTIONS : SUBSTATION_CHECKLIST_SECTIONS;
    const labelMap = {};
    sections.forEach(sec => {
      sec.items.forEach(it => { labelMap[it.id] = `${sec.title} • ${it.label}`; });
    });

    const titleLabel = type === 'generator' ? 'Geradores' : 'Subestação de Energia';
    const ncItemsHtml = ncEntries.map(([k, ev]) => {
      const label = labelMap[k] || k;
      const photoList = Array.isArray(ev.photos) && ev.photos.length > 0
        ? ev.photos
        : (ev.photo ? [ev.photo] : []);
      const photosHtml = photoList.map((pUrl, idx) => `
        <div style="margin-top: 6px;">
          <img src="${pUrl}" alt="${label} ${idx + 1}" style="max-width: 100%; max-height: 280px; border-radius: 6px; border: 1px solid #cbd5e1; display: block;" />
          ${pUrl.startsWith('http') ? `<a href="${pUrl}" target="_blank" style="font-size: 0.75rem; color: #0284c7;">Abrir / Baixar Foto ${idx + 1}</a>` : ''}
        </div>
      `).join('');
      const videoHtml = ev.videoUrl ? `
        <div style="margin-top: 8px; padding: 8px 10px; background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 6px;">
          <a href="${ev.videoUrl}" target="_blank" style="font-weight: 700; color: #6d28d9; text-decoration: none; font-size: 0.82rem;">🎬 Assistir / Baixar Vídeo da Evidência${ev.videoDuration ? ` (${ev.videoDuration}s)` : ''}</a>
        </div>
      ` : '';
      return `
        <div style="margin-bottom: 14px; padding: 12px; background-color: #ffffff; border-radius: 8px; border: 1px solid #fca5a5;">
          <div style="font-weight: 700; color: #b91c1c; font-size: 0.9rem; margin-bottom: 4px;">
            ❌ ${label}
          </div>
          ${ev.observation ? `<div style="font-size: 0.85rem; color: #7f1d1d; margin-bottom: 8px;"><strong>Obs:</strong> ${ev.observation}</div>` : ''}
          ${photosHtml}
          ${videoHtml}
        </div>
      `;
    }).join('');

    const formattedDate = item.date ? item.date.split('-').reverse().join('/') : '-';
    const horimetroRow = type === 'generator'
      ? `<tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Horímetro:</td><td style="padding: 8px 0; font-weight: 700;">Inicial: ${item.hourmeterInitial || '-'} | Final: ${item.hourmeterFinal || '-'}</td></tr>`
      : '';

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; border: 1px solid #fecaca; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
        <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 18px 22px; border-radius: 8px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 1.25rem; font-weight: 700;">🚨 Alerta de Não Conformidade — SESMT (${titleLabel})</h2>
          <p style="margin: 4px 0 0; font-size: 0.85rem; opacity: 0.95;">Inspeção Semanal Técnica • Nex-Ai CLINIC</p>
        </div>
        <div style="margin-top: 20px; font-size: 0.9rem; line-height: 1.6;">
          <p>Foi registrada uma <strong>Não Conformidade</strong> durante a inspeção de <strong>${titleLabel}</strong>.</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 12px; margin-bottom: 16px;">
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Data/Horário:</td><td style="padding: 8px 0; font-weight: 700;">${formattedDate} (${item.startTime || '-'} às ${item.endTime || '-'})</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Equipamento:</td><td style="padding: 8px 0; font-weight: 700; color: #b91c1c;">${item.equipmentCode || item.equipment || titleLabel}</td></tr>
            ${horimetroRow}
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Responsável:</td><td style="padding: 8px 0; font-weight: 700;">${item.responsible || '-'}</td></tr>
            <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b; font-weight: 600;">Técnico:</td><td style="padding: 8px 0; font-weight: 700;">${item.technician || '-'}</td></tr>
          </table>
          <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 4px; margin-bottom: 16px;">
            <strong style="color: #991b1b; display: block; margin-bottom: 10px;">Itens Reprovados (${ncEntries.length}):</strong>
            ${ncItemsHtml}
          </div>
          <p style="font-size: 0.8rem; color: #94a3b8; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
            Mensagem automática gerada pelo módulo SESMT do sistema Nex-Ai CLINIC.
          </p>
        </div>
      </div>
    `;

    const plainSubject = `🚨 [SESMT Não Conformidade ${titleLabel}] ${formattedDate}`;
    const plainBody = `Alerta SESMT Não Conformidade — ${titleLabel}\nData: ${formattedDate} (${item.startTime || '-'} às ${item.endTime || '-'})\nResponsável: ${item.responsible || '-'}\nTécnico: ${item.technician || '-'}\nItens reprovados:\n${ncEntries.map(([k, ev]) => `- ${labelMap[k] || k}${ev.observation ? ': ' + ev.observation : ''}`).join('\n')}`;

    const emailRes = await sendSystemEmail({
      to: emailRecipients,
      subject: plainSubject,
      body: plainBody,
      html: htmlContent,
      moduleSource: 'SESMT'
    });
    savedResult.emailSent = !!emailRes?.delivered;
    savedResult.emailQueuedPending = !!emailRes?.queuedPending;
    savedResult.emailError = emailRes?.error || '';
    savedResult.emailRecipients = emailRecipients;
    savedResult.emailMailto = { to: emailRecipients, subject: plainSubject, body: plainBody };
  } catch (emailErr) {
    console.warn(`Erro ao enviar e-mail de alerta (${titleLabel}):`, emailErr);
    savedResult.emailError = emailErr.message || 'Falha ao enviar e-mail';
    savedResult.emailRecipients = emailRecipients;
  }
}

const createTechnicalInspectionCrud = (collectionName, cacheKey, prefix, type) => ({
  getAll: async () => {
    try {
      const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
      const db = getFirestore(app);
      let docs = [];
      try {
        const q = query(collection(db, collectionName), orderBy('date', 'desc'));
        const snap = await getDocs(q);
        docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      } catch (qErr) {
        const snap = await getDocs(collection(db, collectionName));
        docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      }

      const cached = getLocalCache(cacheKey);
      const existingIds = new Set(docs.map(d => d.id));
      const localOnly = cached.filter(c => c && c.id && !existingIds.has(c.id) && String(c.id).startsWith(prefix));
      const merged = [...localOnly, ...docs];
      merged.sort((a, b) => ((b.date || '') + ' ' + (b.startTime || '')).localeCompare((a.date || '') + ' ' + (a.startTime || '')));

      if (docs.length > 0) {
        setLocalCacheList(cacheKey, merged);
        return merged;
      }
      return cached.length > 0 ? cached : merged;
    } catch (e) {
      console.error(`Erro Firestore ${collectionName}, usando cache local:`, e);
      return getLocalCache(cacheKey);
    }
  },
  save: async (item) => {
    const dataToSave = sanitizeForFirestore({ ...item });
    let savedResult;
    try {
      const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      if (dataToSave.id) {
        const id = dataToSave.id;
        delete dataToSave.id;
        await updateDoc(doc(db, collectionName, id), dataToSave);
        savedResult = { id, ...dataToSave };
      } else {
        delete dataToSave.id;
        const docRef = await addDoc(collection(db, collectionName), {
          ...dataToSave,
          createdAt: dataToSave.createdAt || new Date().toISOString()
        });
        savedResult = { id: docRef.id, ...dataToSave };
      }
    } catch (dbErr) {
      console.warn(`Erro ao salvar em ${collectionName}, gravando em cache local:`, dbErr);
      const fallbackId = dataToSave.id || `${prefix}${Date.now()}`;
      savedResult = { id: fallbackId, ...dataToSave };
    }
    updateLocalCache(cacheKey, savedResult);
    await sendTechnicalInspectionAlertEmail(savedResult, item, type);
    return savedResult;
  },
  remove: async (id) => {
    try {
      const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await deleteDoc(doc(db, collectionName, id));
      try {
        const list = getLocalCache(cacheKey);
        setLocalCacheList(cacheKey, list.filter(i => i.id !== id));
      } catch {}
      return true;
    } catch (e) {
      console.error(`Erro ao excluir em ${collectionName}:`, e);
      try {
        const list = getLocalCache(cacheKey);
        setLocalCacheList(cacheKey, list.filter(i => i.id !== id));
      } catch {}
      throw e;
    }
  }
});

const substationCrud = createTechnicalInspectionCrud('sesmt_substation_inspections', 'nexai_sesmt_substation_cache', 'sub_', 'substation');
const generatorCrud = createTechnicalInspectionCrud('sesmt_generator_inspections', 'nexai_sesmt_generator_cache', 'gen_', 'generator');

export const getSubstationInspections = substationCrud.getAll;
export const saveSubstationInspection = substationCrud.save;
export const deleteSubstationInspection = substationCrud.remove;

export const getGeneratorInspections = generatorCrud.getAll;
export const saveGeneratorInspection = generatorCrud.save;
export const deleteGeneratorInspection = generatorCrud.remove;


