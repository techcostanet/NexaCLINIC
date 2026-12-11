import { app } from './config';
import { USE_MOCK, mockFirestore } from './mockDb';
import allPatientLabExams from '../../data/allPatientLabExams.json';

const cleanPatientQuery = (str) => {
  if (!str) return '';
  let s = String(str);
  s = s.replace(/\bDN\b\s*[:;=]?\s*.*$/i, '');
  s = s.replace(/\bAD\b\s*[:;=]?\s*.*$/i, '');
  s = s.replace(/Admiss[ãa]o\s*.*$/i, '');
  s = s.replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b.*$/i, '');
  s = s.replace(/\b(FAV|CDL|CDLLP|PERMCATH|FISTULA|FÍSTULA|CATETER|USO\s*ÚNICO|USO\s*UNICO|UNICO|ÚNICO|ISOLAMENTO|HCV|HIV|AGULHA)\b.*$/i, '');
  s = s.replace(/\bAG\s*\.?\s*\d+.*$/i, '');
  s = s.replace(/\bAG\d+.*$/i, '');
  s = s.replace(/\(.*?\)/g, '');
  s = s.replace(/\s*-\s*Uso.*$/i, '');
  s = s.replace(/\s*-\s*$/i, '');
  s = s.replace(/[.]+$/g, '');
  return s.trim().replace(/\s+/g, ' ');
};

const normalizeText = (str) => {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
};

const ACTIVE_SYNC_MARKER_DOC_ID = 'patients_active_sync_2026_12_v1';
let inFlightActiveSyncPromise = null;

export const isActiveTreatmentPatient = (pat) => {
  if (!pat || !pat.name) return false;
  if (pat.ativo === false) return false;
  return String(pat.treatmentStatus || 'Ativo').trim() === 'Ativo';
};

export async function ensureActivePatientsSync202612(db) {
  if (!db) return;
  if (inFlightActiveSyncPromise) return inFlightActiveSyncPromise;

  inFlightActiveSyncPromise = (async () => {
    try {
      const { doc, getDoc, getDocs, collection, writeBatch, setDoc } = await import('firebase/firestore');
      const markerRef = doc(db, 'settings', ACTIVE_SYNC_MARKER_DOC_ID);
      const markerSnap = await getDoc(markerRef);
      if (markerSnap.exists() && markerSnap.data()?.completed === true) {
        return;
      }

      const seedModule = await import('../../data/allEnrichedPatients.json');
      const seedPatients = seedModule.default || seedModule || [];
      const activeList = seedPatients.filter(p => p && p.syncSource === 'SELECT_GERAL_2026_12');
      if (activeList.length === 0) return;

      const activeByCpf = new Map();
      const activeByName = new Map();
      for (const act of activeList) {
        const cpfClean = String(act.cpf || '').replace(/\D/g, '');
        if (cpfClean.length === 11 && !activeByCpf.has(cpfClean)) activeByCpf.set(cpfClean, act);
        const normName = normalizeText(act.name);
        if (normName && !activeByName.has(normName)) activeByName.set(normName, act);
      }

      const [patSnap, commSnap] = await Promise.all([
        getDocs(collection(db, 'patients')),
        getDocs(collection(db, 'nursing_commissions'))
      ]);

      const nowIso = new Date().toISOString();
      const matchedActiveIds = new Set();
      const canonicalByName = new Map();
      const ops = [];

      for (const docSnap of patSnap.docs) {
        const cur = docSnap.data() || {};
        const curUnit = String(cur.unitId || cur.filial || cur.branch || cur.unidade || cur.unit || 'betim').toLowerCase().trim();
        if (curUnit && curUnit !== 'betim' && curUnit !== 'btm') continue;

        const cpfClean = String(cur.cpf || '').replace(/\D/g, '');
        const normName = normalizeText(cleanPatientQuery(cur.name || ''));
        const act = (cpfClean.length === 11 ? activeByCpf.get(cpfClean) : null) || activeByName.get(normName) || null;

        if (act) {
          matchedActiveIds.add(act.id);
          canonicalByName.set(normalizeText(act.name), { id: docSnap.id, ...act });
          ops.push({
            col: 'patients',
            id: docSnap.id,
            data: {
              unitId: 'betim',
              unit: 'Betim',
              name: act.name,
              cpf: act.cpf || cur.cpf || '',
              birthDate: act.birthDate || cur.birthDate || '',
              gender: act.gender || cur.gender || 'Masculino',
              patientType: act.patientType || 'Crônico',
              city: act.city || cur.city || 'Betim',
              state: act.state || cur.state || 'MG',
              treatmentType: act.treatmentType || 'HD',
              ...(act.secondaryTreatmentType ? { secondaryTreatmentType: act.secondaryTreatmentType } : {}),
              ...(act.dryWeight !== null && act.dryWeight !== undefined ? { dryWeight: act.dryWeight } : {}),
              dialysisFrequency: act.dialysisFrequency || '',
              shift: act.shift || '',
              room: act.room || '',
              treatmentStatus: 'Ativo',
              ativo: true,
              syncSource: 'SELECT_GERAL_2026_12',
              updatedAt: nowIso
            }
          });
        } else {
          const existingStatus = String(cur.treatmentStatus || '').trim();
          const keepHistorical = ['Óbito', 'Transplantado', 'Transferido', 'Suspenso'].includes(existingStatus);
          ops.push({
            col: 'patients',
            id: docSnap.id,
            data: {
              treatmentStatus: keepHistorical ? existingStatus : 'Inativo',
              ativo: false,
              syncSource: 'SELECT_GERAL_2026_12_INACTIVE',
              updatedAt: nowIso
            }
          });
        }
      }

      for (const act of activeList) {
        if (!matchedActiveIds.has(act.id)) {
          canonicalByName.set(normalizeText(act.name), act);
          ops.push({
            col: 'patients',
            id: act.id,
            data: act
          });
        }
      }

      for (const docSnap of commSnap.docs) {
        const rec = docSnap.data() || {};
        const normRecName = normalizeText(cleanPatientQuery(rec.patientName || ''));
        const act = canonicalByName.get(normRecName) || activeByName.get(normRecName);
        if (!act) continue;
        ops.push({
          col: 'nursing_commissions',
          id: docSnap.id,
          data: {
            patientId: act.id,
            patientName: act.name,
            unitId: 'betim',
            unit: 'Betim',
            room: act.room || rec.room || '',
            shift: act.shift || rec.shift || ''
          }
        });
      }

      for (let i = 0; i < ops.length; i += 400) {
        const chunk = ops.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(op => {
          batch.set(doc(db, op.col, op.id), op.data, { merge: true });
        });
        await batch.commit();
      }

      await setDoc(markerRef, {
        completed: true,
        activePatientsCount: activeList.length,
        opsApplied: ops.length,
        syncedAt: nowIso
      }, { merge: true });
    } catch (err) {
      console.warn('Aviso ao sincronizar base ativa SELECT_GERAL (12/2026):', err);
    } finally {
      inFlightActiveSyncPromise = null;
    }
  })();

  return inFlightActiveSyncPromise;
}

export const getPatients = async (unitId = null) => {
    if (USE_MOCK) {
      return mockFirestore.getPatients(unitId);
    }
    try {
      const { getFirestore, collection, getDocs, writeBatch, doc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await ensureActivePatientsSync202612(db);
      
      // Sempre carrega a coleção central completa para evitar corte de registros legados sem campo unitId
      const snap = await getDocs(collection(db, 'patients'));
      
      // Seed default patients if Firestore is empty
      if (snap.empty) {
        const patientsList = await mockFirestore.getPatients();
        const chunkSize = 400;
        for (let i = 0; i < patientsList.length; i += chunkSize) {
          const chunk = patientsList.slice(i, i + chunkSize);
          const batch = writeBatch(db);
          chunk.forEach(pat => {
            batch.set(doc(db, 'patients', pat.id), pat);
          });
          await batch.commit();
        }
        return patientsList;
      }

      const rawList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (rawList.length === 0) {
        const fallbackList = await mockFirestore.getPatients(unitId);
        if (fallbackList && fallbackList.length > 0) return fallbackList;
        return mockFirestore.getPatients();
      }

      // Se filtrou por unidade específica, aplicar filtro com retrocompatibilidade
      let candidateList = rawList;
      if (unitId && unitId !== 'all') {
        const uTarget = String(unitId).toLowerCase().trim();
        const matched = rawList.filter(pat => {
          const b = String(pat.unitId || pat.filial || pat.branch || pat.unidade || pat.unit || '').toLowerCase().trim();
          if (b) return b === uTarget || b === 'all' || b === '*';
          // Registros sem unidade são tratados por padrão como Betim (retrocompatibilidade)
          return uTarget === 'betim' || uTarget === 'btm';
        });
        if (matched.length > 0) {
          candidateList = matched;
        }
      }

      // Ordena priorizando cadastro central completo e pacientes ativos antes de deduplicar
      const richnessScore = (p) => {
        let score = 0;
        if (p.syncSource === 'SELECT_GERAL_2026_12') score += 20;
        if (isActiveTreatmentPatient(p)) score += 8;
        if (p.cpf && String(p.cpf).replace(/\D/g, '').length === 11) score += 10;
        if (p.chartNumber) score += 5;
        if (p.cns) score += 3;
        if (p.source !== 'COMISSAO_EXCEL' && !String(p.id || '').startsWith('pat-com-')) score += 4;
        return score;
      };
      const orderedCandidates = [...candidateList].sort((a, b) => richnessScore(b) - richnessScore(a));

      // Deduplicate by clean CPF (11 digits) and normalized name
      const seenCpf = new Set();
      const seenName = new Set();
      const deduplicated = [];
      for (const pat of orderedCandidates) {
        if (!pat || !pat.name) continue;
        pat.name = pat.name.trim().toUpperCase();
        const cleanCpf = pat.cpf ? String(pat.cpf).replace(/\D/g, '') : '';
        const normName = normalizeText(pat.name);
        if (cleanCpf && cleanCpf.length === 11 && seenCpf.has(cleanCpf)) continue;
        if (normName && seenName.has(normName)) continue;
        if (cleanCpf && cleanCpf.length === 11) seenCpf.add(cleanCpf);
        if (normName) seenName.add(normName);
        deduplicated.push(pat);
      }

      // Sort alphabetically by patient name (ignoring accents and case)
      deduplicated.sort((a, b) => {
        const nameA = (a.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const nameB = (b.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return nameA.localeCompare(nameB, 'pt-BR', { sensitivity: 'base' });
      });

      return deduplicated;
    } catch (err) {
      console.warn('Erro ao consultar Firestore patients, utilizando base mestre local:', err);
      const fallbackList = await mockFirestore.getPatients(unitId);
      return fallbackList.map(p => ({ ...p, name: (p.name || '').trim().toUpperCase() }));
    }
  };

export const getPatientById = async (id) => {
    if (!id) return null;
    if (USE_MOCK) {
      return mockFirestore.getPatientById(id);
    }
    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'patients', id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() };
    }
    return null;
  };

export const searchPatients = async (term = '', unitId = null) => {
    if (USE_MOCK) {
      return mockFirestore.searchPatients(term, unitId);
    }
    const all = await getPatients(unitId);
    if (!term || !term.trim()) return all;
    const clean = term.toLowerCase().trim();
    return all.filter(p => 
      (p.name && p.name.toLowerCase().includes(clean)) ||
      (p.cpf && p.cpf.replace(/\D/g, '').includes(clean.replace(/\D/g, ''))) ||
      (p.chartNumber && p.chartNumber.toLowerCase().includes(clean)) ||
      (p.cns && p.cns.includes(clean))
    );
  };

export const createPatient = async (patientData) => {
    if (USE_MOCK) {
      return mockFirestore.createPatient(patientData);
    }
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'patients'), {
      ...patientData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return { id: docRef.id, ...patientData };
  };

export const updatePatient = async (id, patientData) => {
    if (USE_MOCK) {
      return mockFirestore.updatePatient(id, patientData);
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return updateDoc(doc(db, 'patients', id), {
      ...patientData,
      updatedAt: new Date().toISOString()
    });
  };

export const deletePatient = async (id) => {
    if (USE_MOCK) {
      return mockFirestore.deletePatient(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'patients', id));
  };

export const bulkSyncPatients = async (patientsList) => {
    if (USE_MOCK) {
      return mockFirestore.bulkSyncPatients(patientsList);
    }
    try {
      const { getFirestore, writeBatch, doc } = await import('firebase/firestore');
      const db = getFirestore(app);
      const chunkSize = 400;
      for (let i = 0; i < patientsList.length; i += chunkSize) {
        const chunk = patientsList.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        chunk.forEach(pat => {
          batch.set(doc(db, 'patients', pat.id), { ...pat, updatedAt: new Date().toISOString() }, { merge: true });
        });
        await batch.commit();
      }
      return { count: patientsList.length };
    } catch (err) {
      console.warn('Erro no bulkSync Firestore, utilizando mock:', err);
      return mockFirestore.bulkSyncPatients(patientsList);
    }
  };

export const getPrescriptions = async () => {
    if (USE_MOCK) return mockFirestore.getPrescriptions();
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'prescriptions'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const savePrescription = async (prescData) => {
    if (USE_MOCK) return mockFirestore.savePrescription(prescData);
    const { getFirestore, collection, addDoc, query, where, getDocs, updateDoc, doc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'prescriptions'), where('patientId', '==', prescData.patientId));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docId = snap.docs[0].id;
      await updateDoc(doc(db, 'prescriptions', docId), { ...prescData, updatedAt: new Date().toISOString() });
      return { id: docId, ...prescData };
    } else {
      const docRef = await addDoc(collection(db, 'prescriptions'), { ...prescData, updatedAt: new Date().toISOString() });
      return { id: docRef.id, ...prescData };
    }
  };

export const getSessionsLogs = async () => {
    if (USE_MOCK) return mockFirestore.getSessionsLogs();
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'sessions_logs'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const saveSessionLog = async (logData) => {
    if (USE_MOCK) return mockFirestore.saveSessionLog(logData);
    const { getFirestore, collection, addDoc, query, where, getDocs, updateDoc, doc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'sessions_logs'), where('patientId', '==', logData.patientId), where('date', '==', logData.date));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docId = snap.docs[0].id;
      await updateDoc(doc(db, 'sessions_logs', docId), { ...logData, updatedAt: new Date().toISOString() });
      return { id: docId, ...logData };
    } else {
      const docRef = await addDoc(collection(db, 'sessions_logs'), { ...logData, updatedAt: new Date().toISOString() });
      return { id: docRef.id, ...logData };
    }
  };

export const getClinicalNotes = async () => {
    if (USE_MOCK) return mockFirestore.getClinicalNotes();
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'clinical_notes'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const createClinicalNote = async (noteData) => {
    if (USE_MOCK) return mockFirestore.createClinicalNote(noteData);
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'clinical_notes'), {
      ...noteData,
      date: new Date().toISOString().substring(0, 10)
    });
    return { id: docRef.id, ...noteData, date: new Date().toISOString().substring(0, 10) };
  };

export const deleteClinicalNote = async (id) => {
    if (USE_MOCK) return mockFirestore.deleteClinicalNote(id);
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'clinical_notes', id));
  };

export const getCheckins = async () => {
    if (USE_MOCK) {
      return mockFirestore.getCheckins();
    }
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'checkins'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const saveCheckin = async (checkinData) => {
    if (USE_MOCK) {
      return mockFirestore.saveCheckin(checkinData);
    }
    const { getFirestore, collection, addDoc, query, where, getDocs, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    
    // Clear duplicates in Firestore for same patient and same day
    const q = query(
      collection(db, 'checkins'),
      where('patientId', '==', checkinData.patientId),
      where('date', '==', checkinData.date)
    );
    const snap = await getDocs(q);
    const deletePromises = snap.docs.map(d => deleteDoc(d.ref));
    await Promise.all(deletePromises);

    const docRef = await addDoc(collection(db, 'checkins'), {
      ...checkinData,
      timestamp: new Date().toISOString()
    });
    return { id: docRef.id, ...checkinData };
  };

export const deleteCheckin = async (id) => {
    if (USE_MOCK) {
      return mockFirestore.deleteCheckin(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'checkins', id));
  };

// Patient Medications (Intradialytic & Continuous)
export const getPatientMedications = async (patientId) => {
  if (USE_MOCK) return mockFirestore.getPatientMedications(patientId);
  const { getFirestore, collection, getDocs } = await import('firebase/firestore');
  const db = getFirestore(app);
  const snap = await getDocs(collection(db, 'patient_medications'));
  const all = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  return all.filter(m => !patientId || m.patientId === patientId);
};

export const savePatientMedication = async (medData) => {
  if (USE_MOCK) return mockFirestore.savePatientMedication(medData);
  const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (medData.id) {
    const docRef = doc(db, 'patient_medications', medData.id);
    await updateDoc(docRef, { ...medData, updatedAt: new Date().toISOString() });
    return medData;
  } else {
    const docRef = await addDoc(collection(db, 'patient_medications'), { ...medData, createdAt: new Date().toISOString() });
    return { id: docRef.id, ...medData };
  }
};

export const deletePatientMedication = async (id) => {
  if (USE_MOCK) return mockFirestore.deletePatientMedication(id);
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  return deleteDoc(doc(db, 'patient_medications', id));
};

// Patient Lab Exams
export const getPatientLabExams = async (patientIdOrName) => {
  let list = allPatientLabExams || [];
  if (!USE_MOCK) {
    try {
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'patient_lab_exams'));
      if (!snap.empty) {
        const firestoreExams = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const idMap = new Map();
        list.forEach(item => idMap.set(item.id, item));
        firestoreExams.forEach(item => idMap.set(item.id, item));
        list = Array.from(idMap.values());
      }
    } catch (err) {
      console.warn('Fallback to in-memory lab exams:', err);
    }
  }

  if (!patientIdOrName) {
    return [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }

  const query = String(patientIdOrName).trim();
  const cleanCpf = query.replace(/\D/g, '');
  const cleanQuery = cleanPatientQuery(query);
  const normQuery = normalizeText(cleanQuery);
  const queryTokens = normQuery.split(' ').filter(Boolean);

  return list.filter(e => {
    // 1. Direct patientId match
    if (e.patientId && (e.patientId === query || e.patientId.toLowerCase() === normQuery.toLowerCase())) return true;
    // 2. CPF match
    if (cleanCpf && cleanCpf.length === 11 && e.patientCpf) {
      if (String(e.patientCpf).replace(/\D/g, '') === cleanCpf) return true;
    }
    // 3. Name match
    if (e.patientName) {
      const normName = normalizeText(e.patientName);
      if (normName === normQuery || normName.includes(normQuery) || normQuery.includes(normName)) return true;
      // 4. Token overlap (first name + last name)
      if (queryTokens.length >= 2) {
        const eTokens = normName.split(' ').filter(Boolean);
        if (eTokens.length >= 2 && queryTokens[0] === eTokens[0] && queryTokens[queryTokens.length - 1] === eTokens[eTokens.length - 1]) {
          return true;
        }
      }
    }
    return false;
  }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
};

export const savePatientLabExam = async (examData) => {
  if (USE_MOCK) return mockFirestore.savePatientLabExam(examData);
  const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (examData.id) {
    const docRef = doc(db, 'patient_lab_exams', examData.id);
    await updateDoc(docRef, { ...examData, updatedAt: new Date().toISOString() });
    return examData;
  } else {
    const docRef = await addDoc(collection(db, 'patient_lab_exams'), { ...examData, createdAt: new Date().toISOString() });
    return { id: docRef.id, ...examData };
  }
};

export const deletePatientLabExam = async (id) => {
  if (USE_MOCK) return mockFirestore.deletePatientLabExam(id);
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  return deleteDoc(doc(db, 'patient_lab_exams', id));
};

// Patient APAC Records
export const getPatientApacRecords = async (patientId) => {
  if (USE_MOCK) return mockFirestore.getPatientApacRecords(patientId);
  const { getFirestore, collection, getDocs } = await import('firebase/firestore');
  const db = getFirestore(app);
  const snap = await getDocs(collection(db, 'patient_apac_records'));
  const all = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  return all.filter(a => !patientId || a.patientId === patientId);
};

export const savePatientApacRecord = async (apacData) => {
  if (USE_MOCK) return mockFirestore.savePatientApacRecord(apacData);
  const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (apacData.id) {
    const docRef = doc(db, 'patient_apac_records', apacData.id);
    await updateDoc(docRef, { ...apacData, updatedAt: new Date().toISOString() });
    return apacData;
  } else {
    const docRef = await addDoc(collection(db, 'patient_apac_records'), { ...apacData, createdAt: new Date().toISOString() });
    return { id: docRef.id, ...apacData };
  }
};

/**
 * Propaga o lançamento de óbito para o cadastro central, cria/atualiza registro em Comissões
 * e remove o paciente de todas as rotinas ativas dos módulos (Escala HD, Reuso, Agenda, Check-ins,
 * Cirurgias pendentes, Equipe Multi e Precauções ativas).
 */
export const propagatePatientDeath = async (deathInfo = {}) => {
  const {
    patientId = '',
    patientName = '',
    cpf = '',
    unitId = 'betim',
    unit = '',
    room = '',
    shift = '',
    deathDate = '',
    cause = '',
    doctorCrm = '',
    birthDate = '',
    treatmentStartDate = '',
    prevalentOrIncident = 'PREVALENTE',
    classification = 'ESCLARECIDA',
    location = 'HOSPITALAR',
    dialysisRelated = 'NÃO',
    deathCertificate = 'SIM',
    skipPatientUpdate = false,
    skipCommissionObito = false
  } = deathInfo;

  const finalDeathDate = deathDate || new Date().toISOString().split('T')[0];
  const cleanTargetCpf = String(cpf || '').replace(/\D/g, '');
  const normTargetName = normalizeText(cleanPatientQuery(patientName || '') || patientName);
  const nowIso = new Date().toISOString();

  if (!patientId && !normTargetName && cleanTargetCpf.length !== 11) {
    return { updatedPatientId: '', cleanedModules: [] };
  }

  let resolvedPatientId = patientId || '';
  let resolvedPatientData = null;

  const matchesTarget = (obj) => {
    if (!obj) return false;
    const objIds = [obj.patientId, obj.id, obj.patientRefId].filter(Boolean);
    if (resolvedPatientId && objIds.includes(resolvedPatientId)) return true;
    const objCpf = String(obj.cpf || '').replace(/\D/g, '');
    if (cleanTargetCpf.length === 11 && objCpf === cleanTargetCpf) return true;
    const candidateNames = [
      obj.patientName,
      obj.name,
      obj.nome,
      obj.nomeCompleto,
      obj.nomePaciente,
      obj.officialName
    ].filter(Boolean);
    return normTargetName && candidateNames.some(n => {
      const nk = normalizeText(cleanPatientQuery(n) || n);
      return nk === normTargetName;
    });
  };

  const cleanedModules = [];

  // 1. Atualiza o Cadastro Central de Pacientes (patients)
  if (USE_MOCK) {
    try {
      const mockPats = await mockFirestore.getPatients();
      const hit = mockPats.find(matchesTarget);
      if (hit) {
        resolvedPatientId = hit.id;
        resolvedPatientData = hit;
        if (!skipPatientUpdate) {
          await mockFirestore.updatePatient(hit.id, {
            treatmentStatus: 'Óbito',
            ativo: false,
            deathDate: finalDeathDate,
            ...(cause ? { deathCause: cause } : {}),
            contactPrecaution: false
          });
        }
        cleanedModules.push('Cadastro Central');
      }
    } catch (e) {
      console.warn('Falha ao atualizar óbito no mockDb patients:', e);
    }
  } else {
    try {
      const { getFirestore, collection, getDocs, doc, updateDoc, deleteDoc, setDoc } = await import('firebase/firestore');
      const db = getFirestore(app);

      // 1A. Cadastro central (patients)
      const patSnap = await getDocs(collection(db, 'patients'));
      const matchedPatDocs = patSnap.docs.filter(d => matchesTarget({ id: d.id, ...d.data() }));
      if (matchedPatDocs.length > 0) {
        resolvedPatientId = resolvedPatientId || matchedPatDocs[0].id;
        resolvedPatientData = { id: matchedPatDocs[0].id, ...matchedPatDocs[0].data() };
        if (!skipPatientUpdate) {
          await Promise.all(matchedPatDocs.map(d => updateDoc(doc(db, 'patients', d.id), {
            treatmentStatus: 'Óbito',
            ativo: false,
            deathDate: finalDeathDate,
            ...(cause ? { deathCause: cause } : {}),
            contactPrecaution: false,
            updatedAt: nowIso
          })));
        }
        cleanedModules.push('Cadastro Central');
      }

      // 2. Escala de Diálise (dialysis_schedules)
      try {
        const schedSnap = await getDocs(collection(db, 'dialysis_schedules'));
        for (const sDoc of schedSnap.docs) {
          const data = sDoc.data();
          if (!Array.isArray(data?.points)) continue;
          let changed = false;
          const updatedPoints = data.points.map(pt => {
            const copy = { ...pt };
            ['sqs', 'tqs'].forEach(cad => {
              if (!copy[cad]) return;
              const slotCopy = { ...copy[cad] };
              ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'mainPatient'].forEach(k => {
                if (slotCopy[k] && matchesTarget(slotCopy[k])) {
                  slotCopy[k] = null;
                  changed = true;
                }
              });
              if (!slotCopy.mainPatient) {
                const days = cad === 'sqs' ? ['segunda', 'quarta', 'sexta'] : ['terca', 'quinta', 'sabado'];
                slotCopy.mainPatient = days.map(d => slotCopy[d]).find(Boolean) || null;
              }
              copy[cad] = slotCopy;
            });
            return copy;
          });
          if (changed) {
            await setDoc(doc(db, 'dialysis_schedules', sDoc.id), { ...data, points: updatedPoints, updatedAt: nowIso });
            if (!cleanedModules.includes('Escala HD')) cleanedModules.push('Escala HD');
          }
        }
      } catch (e) {
        console.warn('Falha ao limpar paciente da escala HD (Firestore):', e);
      }

      // 3. Reuso de Dialisadores (reuse_patients)
      try {
        const reuseSnap = await getDocs(collection(db, 'reuse_patients'));
        const toDeleteReuse = reuseSnap.docs.filter(d => matchesTarget({ id: d.id, ...d.data() }));
        if (toDeleteReuse.length > 0) {
          await Promise.all(toDeleteReuse.map(d => deleteDoc(doc(db, 'reuse_patients', d.id))));
          cleanedModules.push('Reuso');
        }
      } catch (e) {
        console.warn('Falha ao remover paciente do Reuso (Firestore):', e);
      }

      // 4. Agenda / Calendário (appointments - pendentes ou a partir da data do óbito)
      try {
        const aptSnap = await getDocs(collection(db, 'appointments'));
        const toDeleteApts = aptSnap.docs.filter(d => {
          const data = d.data();
          if (!matchesTarget(data)) return false;
          const isCompleted = data.status === 'Concluído' || data.status === 'Realizado';
          const isFutureOrSameDay = data.date && data.date >= finalDeathDate;
          return !isCompleted || isFutureOrSameDay;
        });
        if (toDeleteApts.length > 0) {
          await Promise.all(toDeleteApts.map(d => deleteDoc(doc(db, 'appointments', d.id))));
          cleanedModules.push('Agenda');
        }
      } catch (e) {
        console.warn('Falha ao limpar agenda do paciente (Firestore):', e);
      }

      // 5. Recepção / Check-ins ativos (checkins)
      try {
        const chkSnap = await getDocs(collection(db, 'checkins'));
        const toDeleteChk = chkSnap.docs.filter(d => matchesTarget(d.data()));
        if (toDeleteChk.length > 0) {
          await Promise.all(toDeleteChk.map(d => deleteDoc(doc(db, 'checkins', d.id))));
          cleanedModules.push('Check-ins');
        }
      } catch (e) {
        console.warn('Falha ao limpar check-ins do paciente:', e);
      }

      // 6. Cirurgias agendadas / pendentes (surgeries + mural vinculado)
      try {
        const surgSnap = await getDocs(collection(db, 'surgeries'));
        const toDeleteSurg = surgSnap.docs.filter(d => {
          const data = d.data();
          return matchesTarget(data) && data.status !== 'Realizada';
        });
        if (toDeleteSurg.length > 0) {
          await Promise.all(toDeleteSurg.map(async (d) => {
            const data = d.data();
            await deleteDoc(doc(db, 'surgeries', d.id));
            if (data?.muralPostId) {
              await deleteDoc(doc(db, 'assist_posts', data.muralPostId)).catch(() => {});
            }
          }));
          cleanedModules.push('Cirurgias');
        }
      } catch (e) {
        console.warn('Falha ao limpar cirurgias pendentes do paciente:', e);
      }

      // 7. Serviço Social / Multi (multi_social_anamnesis)
      try {
        const socSnap = await getDocs(collection(db, 'multi_social_anamnesis'));
        const toDeleteSoc = socSnap.docs.filter(d => matchesTarget(d.data()));
        if (toDeleteSoc.length > 0) {
          await Promise.all(toDeleteSoc.map(d => deleteDoc(doc(db, 'multi_social_anamnesis', d.id))));
          cleanedModules.push('Multi Social');
        }
      } catch (e) {
        console.warn('Falha ao limpar anamnese social do paciente:', e);
      }

      // 8. Comissões (nursing_commissions): cria/vincula Óbito, encerra Precauções e Internações em aberto
      try {
        const commSnap = await getDocs(collection(db, 'nursing_commissions'));
        const existingObitoDoc = commSnap.docs.find(d => {
          const data = d.data();
          return data.domain === 'obito' && matchesTarget(data);
        });

        // Fecha precauções ativas e internações em aberto do paciente
        const updates = [];
        for (const cDoc of commSnap.docs) {
          const data = cDoc.data();
          if (!matchesTarget(data)) continue;
          if (data.domain === 'precaucao' && String(data.isolation || '').toUpperCase() === 'SIM') {
            updates.push(updateDoc(doc(db, 'nursing_commissions', cDoc.id), {
              isolation: 'NÃO',
              status: 'ENCERRADO POR ÓBITO',
              updatedAt: nowIso
            }));
          } else if (data.domain === 'hospitalizacao' && String(data.outcome || '').toUpperCase() === 'INTERNADO') {
            updates.push(updateDoc(doc(db, 'nursing_commissions', cDoc.id), {
              outcome: 'ÓBITO',
              dischargeDate: data.dischargeDate || finalDeathDate,
              updatedAt: nowIso
            }));
          }
        }
        if (updates.length > 0) {
          await Promise.all(updates);
          cleanedModules.push('Comissões (Precauções/Internações)');
        }

        // Garante registro na aba Óbitos caso o óbito tenha vindo de Recepção / Pacientes / Assist / Internação
        if (!skipCommissionObito && !existingObitoDoc) {
          const comp = /^\d{4}-\d{2}/.test(finalDeathDate)
            ? finalDeathDate.slice(0, 7)
            : `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
          const monthNames = ['Consolidado', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
          const mNum = Number(comp.split('-')[1]) || 0;
          const obitoId = `com-obito-sys-${resolvedPatientId || normTargetName.replace(/\s+/g, '-').toLowerCase()}`;
          const uId = unitId || resolvedPatientData?.unitId || 'betim';
          await setDoc(doc(db, 'nursing_commissions', obitoId), {
            id: obitoId,
            domain: 'obito',
            unitId: uId,
            unit: unit || (uId === 'taguatinga' ? 'Taguatinga' : 'Betim'),
            competence: comp,
            monthLabel: monthNames[mNum] || comp,
            year: Number(comp.split('-')[0]) || 2026,
            patientId: resolvedPatientId || '',
            patientName: (resolvedPatientData?.name || patientName || '').trim().toUpperCase(),
            room: room || resolvedPatientData?.room || '',
            shift: shift || resolvedPatientData?.shift || '',
            birthDate: birthDate || resolvedPatientData?.birthDate || '',
            treatmentStartDate: treatmentStartDate || resolvedPatientData?.treatmentStartDate || '',
            deathDate: finalDeathDate,
            prevalentOrIncident,
            classification,
            location,
            cause: cause || 'Óbito registrado no sistema',
            dialysisRelated,
            deathCertificate,
            doctorCrm: doctorCrm || resolvedPatientData?.attendingDoctor || '',
            autoGenerated: true,
            createdAt: nowIso,
            updatedAt: nowIso
          }, { merge: true });
          cleanedModules.push('Comissões (Óbitos)');
        }

        // Invalida cache em memória do commissionsService se estiver carregado
        try {
          const { invalidateCommissionsCache } = await import('./commissionsService');
          if (typeof invalidateCommissionsCache === 'function') invalidateCommissionsCache();
        } catch {}
      } catch (e) {
        console.warn('Falha ao atualizar comissões no óbito:', e);
      }
    } catch (err) {
      console.warn('Erro durante propagação de óbito no Firestore:', err);
    }
  }

  // 9. Limpeza sincronizada nos caches locais (Escala HD, Reuso e Equipe Multi)
  try {
    const rawSched = localStorage.getItem('nexa_dialysis_schedules');
    if (rawSched) {
      const parsed = JSON.parse(rawSched);
      let changedLocal = false;
      for (const sal of Object.keys(parsed || {})) {
        for (const tur of Object.keys(parsed[sal] || {})) {
          const obj = parsed[sal][tur];
          if (!Array.isArray(obj?.points)) continue;
          obj.points = obj.points.map(pt => {
            const copy = { ...pt };
            ['sqs', 'tqs'].forEach(cad => {
              if (!copy[cad]) return;
              const slotCopy = { ...copy[cad] };
              ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'mainPatient'].forEach(k => {
                if (slotCopy[k] && matchesTarget(slotCopy[k])) {
                  slotCopy[k] = null;
                  changedLocal = true;
                }
              });
              if (!slotCopy.mainPatient) {
                const days = cad === 'sqs' ? ['segunda', 'quarta', 'sexta'] : ['terca', 'quinta', 'sabado'];
                slotCopy.mainPatient = days.map(d => slotCopy[d]).find(Boolean) || null;
              }
              copy[cad] = slotCopy;
            });
            return copy;
          });
        }
      }
      if (changedLocal) {
        localStorage.setItem('nexa_dialysis_schedules', JSON.stringify(parsed));
      }
    }
  } catch {}

  try {
    const rawReuse = localStorage.getItem('nexai_reuse_patients');
    if (rawReuse) {
      const parsedReuse = JSON.parse(rawReuse);
      if (Array.isArray(parsedReuse)) {
        const filteredReuse = parsedReuse.filter(p => !matchesTarget(p));
        if (filteredReuse.length !== parsedReuse.length) {
          localStorage.setItem('nexai_reuse_patients', JSON.stringify(filteredReuse));
          if (!cleanedModules.includes('Reuso')) cleanedModules.push('Reuso');
        }
      }
    }
  } catch {}

  try {
    ['nexai_multi_social_anamneses', 'nexai_multi_psychology_records', 'nexai_multi_nutrition_records', 'nexai_multi_physiotherapy_records'].forEach(lsKey => {
      const raw = localStorage.getItem(lsKey);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        const nextArr = arr.filter(item => !matchesTarget(item));
        if (nextArr.length !== arr.length) {
          localStorage.setItem(lsKey, JSON.stringify(nextArr));
        }
      }
    });
  } catch {}

  return {
    updatedPatientId: resolvedPatientId,
    cleanedModules
  };
};


