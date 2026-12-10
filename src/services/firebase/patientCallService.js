import { app } from './config';
import { USE_MOCK } from './mockDb';

const CALLS_COLLECTION = 'patient_calls';
const TV_SETTINGS_COLLECTION = 'tv_settings';
const STORAGE_KEY = 'sistema_pacientes_chamadas';
const TV_SETTINGS_STORAGE_KEY = 'sistema_tv_panel_settings';

const normalizeUnitId = (u) => {
  const val = String(u || 'all').trim().toLowerCase();
  if (!val || val === 'geral' || val === 'todas' || val === 'todos') return 'all';
  return val;
};

const matchesUnit = (item, targetUnitId) => {
  const target = normalizeUnitId(targetUnitId);
  if (target === 'all') return true;
  const itemUnit = normalizeUnitId(item?.unitId || item?.unit);
  return !itemUnit || itemUnit === 'all' || itemUnit === target;
};

const getStoredCalls = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Erro ao ler chamadas locais:', e);
    return [];
  }
};

const saveStoredCalls = (calls) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(calls));
    window.dispatchEvent(new CustomEvent('patient-call-updated', { detail: calls }));
  } catch (e) {
    console.error('Erro ao salvar chamadas locais:', e);
  }
};

/**
 * Emite uma nova chamada para a TV
 */
export const callPatient = async (callData) => {
  const payload = {
    patientName: (callData.patientName || 'Paciente').trim(),
    patientId: callData.patientId || null,
    appointmentId: callData.appointmentId || null,
    room: (callData.room || 'Consultório 1').trim(),
    doctorName: (callData.doctorName || '').trim(),
    unitId: normalizeUnitId(callData.unitId),
    unit: callData.unit || '',
    calledAt: new Date().toISOString(),
    status: 'active'
  };

  if (USE_MOCK) {
    const current = getStoredCalls();
    const existingCalls = current.filter(c =>
      c.patientName.toLowerCase() === payload.patientName.toLowerCase() &&
      c.room.toLowerCase() === payload.room.toLowerCase()
    );
    const callCount = existingCalls.length + 1;
    const newCall = {
      id: 'call_' + Math.random().toString(36).substring(2, 9),
      ...payload,
      callCount
    };

    const updated = [newCall, ...current].slice(0, 50);
    saveStoredCalls(updated);
    return newCall;
  }

  const { getFirestore, collection, addDoc, getDocs, query, where } = await import('firebase/firestore');
  const db = getFirestore(app);

  // Contagem não deve bloquear a gravação da chamada caso ocorra erro na query
  let callCount = 1;
  if (payload.appointmentId) {
    try {
      const prevQ = query(
        collection(db, CALLS_COLLECTION),
        where('appointmentId', '==', payload.appointmentId)
      );
      const prevSnap = await getDocs(prevQ);
      callCount = prevSnap.size + 1;
    } catch (countErr) {
      console.warn('Aviso ao contar chamadas prévias:', countErr);
    }
  }

  const docRef = await addDoc(collection(db, CALLS_COLLECTION), {
    ...payload,
    callCount,
    createdAt: new Date().toISOString()
  });

  const savedCall = {
    id: docRef.id,
    ...payload,
    callCount
  };

  // Atualiza cache local para histórico offline/rápido sem mascarar falhas reais do Firestore
  const current = getStoredCalls();
  saveStoredCalls([savedCall, ...current].slice(0, 50));
  return savedCall;
};

/**
 * Retorna as chamadas recentes
 */
export const getRecentPatientCalls = async (unitId = 'all', maxResults = 20) => {
  if (USE_MOCK) {
    const calls = getStoredCalls();
    return calls.filter(c => matchesUnit(c, unitId)).slice(0, maxResults);
  }

  try {
    const { getFirestore, collection, query, orderBy, limit, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(
      collection(db, CALLS_COLLECTION),
      orderBy('calledAt', 'desc'),
      limit(Math.max(maxResults, 30))
    );
    const snap = await getDocs(q);
    const results = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return results.filter(c => matchesUnit(c, unitId)).slice(0, maxResults);
  } catch (error) {
    console.error('Erro ao buscar chamadas recentes:', error);
    const calls = getStoredCalls();
    return calls.filter(c => matchesUnit(c, unitId)).slice(0, maxResults);
  }
};

/**
 * Assina atualizações em tempo real das chamadas de pacientes com fallback automático via polling
 * (essencial para Smart TVs onde WebSockets/WebChannels podem oscilar)
 */
export const subscribeToPatientCalls = (unitId = 'all', callback) => {
  if (USE_MOCK) {
    const handleStorageUpdate = () => {
      const calls = getStoredCalls();
      callback(calls.filter(c => matchesUnit(c, unitId)));
    };

    handleStorageUpdate();
    window.addEventListener('patient-call-updated', handleStorageUpdate);
    window.addEventListener('storage', handleStorageUpdate);

    return () => {
      window.removeEventListener('patient-call-updated', handleStorageUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }

  let isDisposed = false;
  let unsubscribe = () => {};
  let lastSignature = '';

  const emitIfChanged = (items) => {
    if (isDisposed || !Array.isArray(items)) return;
    const filtered = items.filter(c => matchesUnit(c, unitId)).slice(0, 20);
    const sig = filtered.map(i => `${i.id}:${i.calledAt || ''}`).join('|');
    if (sig !== lastSignature) {
      lastSignature = sig;
      callback(filtered);
    }
  };

  // Carga imediata + polling de segurança a cada 5s caso onSnapshot suspenda na Smart TV
  getRecentPatientCalls(unitId, 20).then(emitIfChanged).catch(() => {});
  const pollInterval = setInterval(() => {
    if (!isDisposed) {
      getRecentPatientCalls(unitId, 20).then(emitIfChanged).catch(() => {});
    }
  }, 5000);

  import('firebase/firestore')
    .then(({ getFirestore, collection, query, orderBy, limit, onSnapshot }) => {
      if (isDisposed) return;
      const db = getFirestore(app);
      const q = query(
        collection(db, CALLS_COLLECTION),
        orderBy('calledAt', 'desc'),
        limit(30)
      );

      unsubscribe = onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          emitIfChanged(items);
        },
        (error) => {
          console.error('Erro no listener real-time de chamadas de pacientes:', error);
        }
      );
    })
    .catch((error) => {
      console.error('Erro ao inicializar listener de chamadas de pacientes:', error);
    });

  return () => {
    isDisposed = true;
    clearInterval(pollInterval);
    try {
      unsubscribe();
    } catch (e) {
      // noop
    }
  };
};

// ---------------------------------------------------------------------------
// CONFIGURAÇÕES DO PAINEL DA TV (Exibição de frases educativas, etc.)
// ---------------------------------------------------------------------------
const DEFAULT_TV_PANEL_SETTINGS = {
  showTips: false // Padrão limpo: exibe destaque de chamadas sem frases rotativas até ser ativado
};

export const getTvPanelSettings = async () => {
  try {
    const localRaw = localStorage.getItem(TV_SETTINGS_STORAGE_KEY);
    const localData = localRaw ? JSON.parse(localRaw) : null;

    if (USE_MOCK) {
      return { ...DEFAULT_TV_PANEL_SETTINGS, ...(localData || {}) };
    }

    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, TV_SETTINGS_COLLECTION, 'default'));
    if (snap.exists()) {
      const data = { ...DEFAULT_TV_PANEL_SETTINGS, ...snap.data() };
      localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(data));
      return data;
    }
    return { ...DEFAULT_TV_PANEL_SETTINGS, ...(localData || {}) };
  } catch {
    return { ...DEFAULT_TV_PANEL_SETTINGS };
  }
};

export const saveTvPanelSettings = async (settings) => {
  const payload = {
    ...DEFAULT_TV_PANEL_SETTINGS,
    ...settings,
    showTips: settings?.showTips === true,
    updatedAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('tv-panel-settings-updated', { detail: payload }));
  } catch (_) {}

  if (!USE_MOCK) {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, TV_SETTINGS_COLLECTION, 'default'), payload, { merge: true });
  }
  return payload;
};

export const subscribeToTvPanelSettings = (callback) => {
  let isDisposed = false;
  let remoteUnsub = () => {};

  const handleLocal = () => {
    try {
      const raw = localStorage.getItem(TV_SETTINGS_STORAGE_KEY);
      if (raw && !isDisposed) callback({ ...DEFAULT_TV_PANEL_SETTINGS, ...JSON.parse(raw) });
    } catch (_) {}
  };

  getTvPanelSettings().then((s) => {
    if (!isDisposed) callback(s);
  });

  window.addEventListener('tv-panel-settings-updated', handleLocal);
  window.addEventListener('storage', handleLocal);

  if (!USE_MOCK) {
    import('firebase/firestore')
      .then(({ getFirestore, doc, onSnapshot }) => {
        if (isDisposed) return;
        const db = getFirestore(app);
        remoteUnsub = onSnapshot(doc(db, TV_SETTINGS_COLLECTION, 'default'), (snap) => {
          if (snap.exists() && !isDisposed) {
            const data = { ...DEFAULT_TV_PANEL_SETTINGS, ...snap.data() };
            try {
              localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(data));
            } catch (_) {}
            callback(data);
          }
        }, () => {});
      })
      .catch(() => {});
  }

  return () => {
    isDisposed = true;
    window.removeEventListener('tv-panel-settings-updated', handleLocal);
    window.removeEventListener('storage', handleLocal);
    try {
      remoteUnsub();
    } catch (_) {}
  };
};
