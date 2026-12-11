import { app } from './config';
import { USE_MOCK } from './mockDb';

const SEED_MARKER_DOC_ID = 'commissions_seed_v1';
const COLLECTION_NAME = 'nursing_commissions';
const LOCAL_CACHE_KEY = 'nexa_nursing_commissions_v1';

let inMemoryMockRecords = null;
let inFlightSeedPromise = null;
let firestoreRecordsCache = null;

function stripAccents(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizePatientKey(str) {
  return stripAccents(String(str || '').replace(/\*.*$/, '').replace(/\([^)]*\)/g, ''))
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function stripConnectors(norm) {
  return norm.split(' ').filter(t => t && !['DE', 'DA', 'DO', 'DOS', 'DAS', 'E'].includes(t)).join(' ');
}

function buildLivePatientMatcher(patientsList) {
  const byExact = new Map();
  const byCompact = new Map();
  const entries = [];

  for (const p of patientsList || []) {
    if (!p || !p.name) continue;
    const norm = normalizePatientKey(p.name);
    const compact = stripConnectors(norm);
    if (!norm) continue;
    if (!byExact.has(norm)) byExact.set(norm, p);
    if (!byCompact.has(compact)) byCompact.set(compact, p);
    entries.push({ norm, compact, tokens: compact.split(' '), patient: p });
  }

  return (name) => {
    const norm = normalizePatientKey(name);
    const compact = stripConnectors(norm);
    if (!norm) return null;
    if (byExact.has(norm)) return byExact.get(norm);
    if (byCompact.has(compact)) return byCompact.get(compact);

    const tokens = compact.split(' ').filter(Boolean);
    if (tokens.length >= 2) {
      const candidates = entries.filter(e => e.tokens.length >= tokens.length && tokens.every((t, i) => e.tokens[i] === t));
      if (candidates.length === 1) return candidates[0].patient;
    }
    return null;
  };
}

async function ensureCommissionsSeededInFirestore(db) {
  if (inFlightSeedPromise) return inFlightSeedPromise;

  inFlightSeedPromise = (async () => {
    try {
      const { doc, getDoc, getDocs, collection, writeBatch, setDoc } = await import('firebase/firestore');
      const markerRef = doc(db, 'settings', SEED_MARKER_DOC_ID);
      const markerSnap = await getDoc(markerRef);
      if (markerSnap.exists() && (markerSnap.data()?.totalRecords || 0) >= 3500) {
        return;
      }

      const seedModule = await import('../../data/initialCommissionsData.json');
      const seed = seedModule.default || seedModule;
      const missingPatients = seed.missingPatients || [];
      const records = seed.records || [];

      // Busca pacientes atuais do Firestore para vincular aos existentes sem duplicar
      const patientsSnap = await getDocs(collection(db, 'patients'));
      const livePatients = patientsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const findLivePatient = buildLivePatientMatcher(livePatients);

      const idRemap = new Map();
      const newPatientsToWrite = [];

      for (const mp of missingPatients) {
        const liveMatch = findLivePatient(mp.name);
        if (liveMatch) {
          idRemap.set(mp.id, { id: liveMatch.id, name: liveMatch.name });
        } else {
          newPatientsToWrite.push({
            ...mp,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        }
      }

      // Garante criação dos pacientes que não existiam ainda (lotes de 400)
      for (let i = 0; i < newPatientsToWrite.length; i += 400) {
        const chunk = newPatientsToWrite.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(pat => {
          batch.set(doc(db, 'patients', pat.id), pat, { merge: true });
        });
        await batch.commit();
      }

      // Garante vínculo dinâmico também para registros cujo paciente já existia na clínica
      const resolvedRecords = records.map(rec => {
        const remapped = idRemap.get(rec.patientId);
        if (remapped) {
          return { ...rec, patientId: remapped.id, patientName: remapped.name };
        }
        const liveDirect = findLivePatient(rec.patientName);
        if (liveDirect) {
          return { ...rec, patientId: liveDirect.id, patientName: liveDirect.name };
        }
        return rec;
      });

      for (let i = 0; i < resolvedRecords.length; i += 400) {
        const chunk = resolvedRecords.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(rec => {
          batch.set(doc(db, COLLECTION_NAME, rec.id), rec, { merge: true });
        });
        await batch.commit();
      }

      await setDoc(markerRef, {
        version: seed.version || '2026-comissao-seed-v1',
        totalRecords: resolvedRecords.length,
        createdPatientsCount: newPatientsToWrite.length,
        seededAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.error('Erro ao sincronizar base inicial das comissões no Firestore:', err);
      throw err;
    } finally {
      inFlightSeedPromise = null;
    }
  })();

  return inFlightSeedPromise;
}

export const getCommissionRecords = async ({ unitId = 'all', domain = 'all' } = {}) => {
  if (USE_MOCK) {
    if (!inMemoryMockRecords) {
      const saved = localStorage.getItem(LOCAL_CACHE_KEY);
      if (saved) {
        try {
          inMemoryMockRecords = JSON.parse(saved);
        } catch {
          inMemoryMockRecords = null;
        }
      }
      if (!inMemoryMockRecords) {
        const seedModule = await import('../../data/initialCommissionsData.json');
        inMemoryMockRecords = (seedModule.default || seedModule).records || [];
      }
    }
    return inMemoryMockRecords.filter(r => {
      if (unitId && unitId !== 'all' && (r.unitId || 'betim').toLowerCase() !== unitId.toLowerCase()) return false;
      if (domain && domain !== 'all' && r.domain !== domain) return false;
      return true;
    });
  }

  const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
  const db = getFirestore(app);
  await ensureCommissionsSeededInFirestore(db);

  let snap;
  if (domain && domain !== 'all') {
    snap = await getDocs(query(collection(db, COLLECTION_NAME), where('domain', '==', domain)));
  } else {
    snap = await getDocs(collection(db, COLLECTION_NAME));
  }

  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (!domain || domain === 'all') {
    firestoreRecordsCache = list;
  }
  return list.filter(r => {
    if (unitId && unitId !== 'all' && (r.unitId || 'betim').toLowerCase() !== unitId.toLowerCase()) return false;
    return true;
  });
};

/**
 * Retorna todos os registros de comissões vinculados a um paciente específico (por ID ou nome normalizado)
 */
export const getPatientCommissionsHistory = async (patientId, patientName) => {
  const normTarget = normalizePatientKey(patientName);
  if (!patientId && !normTarget) return [];

  const all = (!USE_MOCK && firestoreRecordsCache)
    ? firestoreRecordsCache
    : await getCommissionRecords({ unitId: 'all', domain: 'all' });

  return (all || []).filter(r =>
    (patientId && r.patientId === patientId) ||
    (normTarget && normalizePatientKey(r.patientName) === normTarget)
  );
};

export const saveCommissionRecord = async (recordData) => {
  const payload = {
    ...recordData,
    unitId: recordData.unitId || 'betim',
    unit: recordData.unit || (recordData.unitId === 'taguatinga' ? 'Taguatinga' : 'Betim'),
    updatedAt: new Date().toISOString()
  };

  if (USE_MOCK) {
    const list = await getCommissionRecords();
    const id = payload.id || `com-${payload.domain || 'reg'}-${Date.now()}`;
    const item = { ...payload, id, createdAt: payload.createdAt || new Date().toISOString() };
    const idx = list.findIndex(r => r.id === id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    inMemoryMockRecords = list;
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(list.slice(0, 500)));
    } catch {}
    return item;
  }

  const { getFirestore, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const id = payload.id || `com-${payload.domain || 'reg'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const finalItem = {
    ...payload,
    id,
    createdAt: payload.createdAt || new Date().toISOString()
  };
  await setDoc(doc(db, COLLECTION_NAME, id), finalItem, { merge: true });
  firestoreRecordsCache = null;
  return finalItem;
};

export const deleteCommissionRecord = async (id) => {
  if (!id) return;
  if (USE_MOCK) {
    const list = await getCommissionRecords();
    inMemoryMockRecords = list.filter(r => r.id !== id);
    return;
  }
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, COLLECTION_NAME, id));
  firestoreRecordsCache = null;
};

export const getCommissionMissingPatientsSeed = async () => {
  const seedModule = await import('../../data/initialCommissionsData.json');
  return (seedModule.default || seedModule).missingPatients || [];
};

