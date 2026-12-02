import { app } from './config';
import { USE_MOCK, mockFirestore } from './mockDb';
import { getUsers } from './authService';

export const FALLBACK_DOCTORS = [
  {
    id: 'doc-lucas-uid',
    name: 'Lucas Mendes',
    crm: '45892/MG',
    specialty: 'Nefrologia',
    email: 'lucas.mendes@nexa.com',
    phone: '(31) 98765-4321',
    contractType: 'PJ',
    pixKey: '45892000182@pix.bcb.gov.br',
    bank: 'Banco do Brasil (001) Ag 1234-5 CC 45892-1',
    active: true
  },
  {
    id: 'doc-mariana-uid',
    name: 'Mariana Ribeiro',
    crm: '51204/MG',
    specialty: 'Nefrologia',
    email: 'mariana.ribeiro@nexa.com',
    phone: '(31) 99123-4567',
    contractType: 'PJ',
    pixKey: 'mariana.med@gmail.com',
    bank: 'Itaú (341) Ag 0891 CC 32104-9',
    active: true
  },
  {
    id: 'doc-roberto-uid',
    name: 'Roberto Carvalho',
    crm: '39812/MG',
    specialty: 'Nefrologia',
    email: 'roberto.carvalho@nexa.com',
    phone: '(31) 98456-7890',
    contractType: 'PJ',
    pixKey: '39812984000192',
    bank: 'Santander (033) Ag 2201 CC 98120-4',
    active: true
  },
  {
    id: 'doc-camila-uid',
    name: 'Camila Albuquerque',
    crm: '48920/MG',
    specialty: 'Nefrologia',
    email: 'camila.albuquerque@nexa.com',
    phone: '(31) 99345-6781',
    contractType: 'CLT',
    pixKey: 'camila.albuquerque@pix.com',
    bank: 'Bradesco (237) Ag 1402 CC 89201-3',
    active: true
  },
  {
    id: 'doc-fernando-uid',
    name: 'Fernando Vasconcelos',
    crm: '55431/MG',
    specialty: 'Nefrologia',
    email: 'fernando.vasconcelos@nexa.com',
    phone: '(31) 98877-6655',
    contractType: 'PJ',
    pixKey: '5543189000109',
    bank: 'Sicoob (756) Ag 4120 CC 55431-0',
    active: true
  },
  {
    id: 'doc-jsoares-uid',
    name: 'Dr. J. Soares',
    crm: '34102/MG',
    specialty: 'Nefrologia',
    email: 'jsoares@nexa.com',
    phone: '(31) 99876-5432',
    contractType: 'PJ',
    pixKey: 'jsoares@pix.bcb.gov.br',
    bank: 'Caixa (104) Ag 0122 CC 34102-8',
    active: true
  },
  {
    id: 'doc-georgia-uid',
    name: 'Georgia Abaurre Dutra de Rezende',
    crm: '82485/MG',
    specialty: 'Nefrologia',
    email: 'georgiaar@nexa.com',
    phone: '(31) 98711-2233',
    contractType: 'PJ',
    pixKey: 'georgiaar@nexa.com',
    bank: 'Banco do Brasil (001) Ag 3201 CC 82485-9',
    active: true
  },
  {
    id: 'doc-moises-uid',
    name: 'Moisés Arantes Diniz',
    crm: '61245/MG',
    specialty: 'Cirurgia Vascular',
    email: 'moises.diniz@nexa.com',
    phone: '(31) 98822-3344',
    contractType: 'PJ',
    pixKey: '61245000100',
    bank: 'Unicred (136) Ag 3302 CC 61245-8',
    active: true
  },
  {
    id: 'doc-alexandre-uid',
    name: 'Alexandre Jesus',
    crm: '58932/MG',
    specialty: 'Cirurgia Vascular',
    email: 'alexandre.jesus@nexa.com',
    phone: '(31) 98733-4455',
    contractType: 'PJ',
    pixKey: 'alexandre.jesus@pix.com',
    bank: 'Sicoob (756) Ag 2101 CC 58932-3',
    active: true
  }
];

export const DEFAULT_MEDICAL_SETTINGS = {
  shiftFee: 726.0,
  shiftFees: {
    '1º Turno': 726.0,
    '2º Turno': 726.0,
    '3º Turno': 825.0,
    'Manhã': 726.0,
    'Tarde': 726.0,
    'Noite': 825.0
  },
  consultationFee: 100.0,
  consultationFees: {
    'Ambulatorial': 100.0,
    'Peritonial': 160.0
  },
  procedureFees: {
    'AVALIAÇÃO/CONSULTA - POR MÉDICO CIRURGIÃO': 55.0,
    'CONFECÇÃO DE FAV COM PRÓTESE - PTFE': 891.0,
    'CONFECÇÃO DE FAV SIMPLES': 668.25,
    'COORDENAÇÃO DP': 2800.0,
    'COORDENAÇÃO GERAL': 28000.0,
    'DUPLEX SCAN VENOSO OU ARTERIAL – DSV/DAS': 119.79,
    'IMPLANTE DE CATETER DE HEMODIÁLISE - CDL': 270.0,
    'IMPLANTE DE CATETER DE LONGA PERMCATH': 668.25,
    'INTERVENÇÃO DE FAV': 668.25,
    'LIGADURA FAV': 668.25,
    'RETIRADA DE CATETER PERMCATH': 400.0,
    'SUPERFI. BASÍLICA, LUNAR, SAFENA, CEFALICA': 1217.70
  },
  procedureStatus: {
    'AVALIAÇÃO/CONSULTA - POR MÉDICO CIRURGIÃO': true,
    'CONFECÇÃO DE FAV COM PRÓTESE - PTFE': true,
    'CONFECÇÃO DE FAV SIMPLES': true,
    'COORDENAÇÃO DP': true,
    'COORDENAÇÃO GERAL': true,
    'DUPLEX SCAN VENOSO OU ARTERIAL – DSV/DAS': true,
    'IMPLANTE DE CATETER DE HEMODIÁLISE - CDL': true,
    'IMPLANTE DE CATETER DE LONGA PERMCATH': true,
    'INTERVENÇÃO DE FAV': true,
    'LIGADURA FAV': true,
    'RETIRADA DE CATETER PERMCATH': true,
    'SUPERFI. BASÍLICA, LUNAR, SAFENA, CEFALICA': true
  },
  additionalEmail: ''
};

const normalizeDoctorKey = (name) =>
  String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^(dr\.?|dra\.?|psi\.?|psicolog[oa]\.?|prof\.?)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

const digitsOnly = (v) => String(v || '').replace(/\D/g, '');

const isPlaceholder = (field, val) => {
  const s = String(val || '').trim();
  if (!s) return true;
  if (field === 'crm' && (s === 'CRM Ativo' || s === 'Pendente')) return true;
  if (field === 'bank' && s === 'Banco Principal') return true;
  if (field === 'name' && (s === 'Médico' || s === 'Profissional')) return true;
  return false;
};

const mergeDoctorFields = (base = {}, incoming = {}) => {
  const pick = (field, fallbackVal = '') => {
    const a = base[field];
    const b = incoming[field];
    if (!isPlaceholder(field, b) && isPlaceholder(field, a)) return b;
    if (!isPlaceholder(field, a)) return a;
    if (!isPlaceholder(field, b)) return b;
    return a || b || fallbackVal;
  };
  return {
    ...base,
    ...incoming,
    id: base.id || incoming.id,
    name: pick('name', 'Médico'),
    crm: pick('crm', ''),
    specialty: pick('specialty', 'Nefrologia'),
    cpf: pick('cpf', ''),
    susCard: pick('susCard', ''),
    email: pick('email', ''),
    phone: pick('phone', '') || base.mobile || incoming.mobile || '',
    contractType: pick('contractType', 'PJ'),
    pixKey: pick('pixKey', ''),
    bank: pick('bank', ''),
    active: incoming.active !== undefined ? incoming.active : (base.active !== false)
  };
};

const findMatchingDoctorIndex = (list, candidate) => {
  const cId = candidate.id || candidate.uid;
  const cEmail = String(candidate.email || '').trim().toLowerCase();
  const cCpf = digitsOnly(candidate.cpf);
  const cKey = normalizeDoctorKey(candidate.name);

  return list.findIndex(m => {
    if (cId && (m.id === cId || m.uid === cId)) return true;
    if (cCpf.length >= 11 && digitsOnly(m.cpf) === cCpf) return true;
    if (cEmail && m.email && m.email.trim().toLowerCase() === cEmail) return true;
    const mKey = normalizeDoctorKey(m.name);
    if (cKey && mKey && cKey === mKey) return true;
    return false;
  });
};

export const getMedicalDoctors = async () => {
  if (USE_MOCK) {
    try {
      const mockList = await mockFirestore.getMedicalDoctors();
      if (mockList && mockList.length > 0) return mockList;
    } catch (e) {
      console.warn('Fallback mock getMedicalDoctors:', e);
    }
    return FALLBACK_DOCTORS;
  }

  const merged = FALLBACK_DOCTORS.map(d => ({ ...d }));

  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);

    // 1. Check dedicated medical_doctors collection
    try {
      const medSnap = await getDocs(collection(db, 'medical_doctors'));
      if (!medSnap.empty) {
        medSnap.docs.forEach(docSnap => {
          const dData = docSnap.data();
          const docId = docSnap.id;
          const fullDoc = {
            id: docId,
            name: dData.name || 'Médico',
            crm: dData.crm || '',
            specialty: dData.specialty || 'Nefrologia',
            cpf: dData.cpf || '',
            susCard: dData.susCard || '',
            email: dData.email || '',
            phone: dData.phone || dData.mobile || '',
            contractType: dData.contractType || 'PJ',
            pixKey: dData.pixKey || '',
            bank: dData.bank || '',
            active: dData.active !== false
          };

          const exIdx = findMatchingDoctorIndex(merged, fullDoc);
          if (exIdx >= 0) {
            merged[exIdx] = mergeDoctorFields(merged[exIdx], fullDoc);
          } else {
            merged.push(fullDoc);
          }
        });
      }
    } catch (e) {
      console.warn('Erro ao consultar medical_doctors no Firestore:', e);
    }

    // 2. Discover doctors from users collection
    try {
      const userList = await getUsers();
      if (userList && userList.length > 0) {
        userList.forEach(u => {
          const uEmail = (u.email || '').trim().toLowerCase();
          if (uEmail === 'admin@clinica.com') return;

          const uId = u.uid || u.id;
          const isDoc = u.role === 'doctor' || 
            u.role === 'professional' || 
            u.role === 'clinical' || 
            (u.allowedSectors && u.allowedSectors.includes('medica')) ||
            (u.name && (u.name.toLowerCase().includes('dr') || u.name.toLowerCase().includes('médic') || u.name.toLowerCase().includes('nefro')));

          const candidate = {
            id: uId,
            name: u.name || 'Profissional',
            crm: u.crm || (u.name?.includes('Dr') ? '45892/MG' : 'CRM Ativo'),
            specialty: u.specialty || 'Nefrologia',
            cpf: u.cpf || '',
            susCard: u.susCard || '',
            email: u.email || '',
            phone: u.phone || u.mobile || '',
            contractType: u.contractType || 'PJ',
            pixKey: u.pixKey || u.email || '',
            bank: u.bank || 'Banco Principal',
            active: u.status ? u.status === 'active' : true
          };

          const exIdx = findMatchingDoctorIndex(merged, candidate);
          if (exIdx >= 0) {
            merged[exIdx] = mergeDoctorFields(merged[exIdx], candidate);
          } else if (isDoc) {
            merged.push(candidate);
          }
        });
      }
    } catch (e) {
      console.warn('Erro ao consultar users no Firestore para médicos:', e);
    }
  } catch (err) {
    console.warn('Erro geral ao buscar médicos:', err);
  }

  return merged;
};

export const syncMedicalDoctorsDedupV1 = async () => {
  if (USE_MOCK) return { alreadySynced: true };
  try {
    const { getFirestore, collection, getDocs, doc, getDoc, setDoc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const sentinelRef = doc(db, 'settings', 'medical_doctors_dedup_v1');
    const sentinelSnap = await getDoc(sentinelRef);
    if (sentinelSnap.exists()) return { alreadySynced: true };

    const [medSnap, userList] = await Promise.all([
      getDocs(collection(db, 'medical_doctors')),
      getUsers().catch(() => [])
    ]);

    const groups = [];
    medSnap.docs.forEach(d => {
      const item = { id: d.id, ...d.data() };
      const idx = findMatchingDoctorIndex(groups.map(g => g[0]), item);
      if (idx >= 0) {
        groups[idx].push(item);
      } else {
        groups.push([item]);
      }
    });

    let mergedCount = 0;
    let deletedCount = 0;

    for (const group of groups) {
      // Também verificar se existe usuário correspondente em users
      const matchedUser = (userList || []).find(u => {
        if ((u.email || '').trim().toLowerCase() === 'admin@clinica.com') return false;
        return findMatchingDoctorIndex(group, u) >= 0;
      });

      if (group.length <= 1 && !matchedUser) continue;

      // Preferir registro cujo id não seja gerado (doc-surgeon-*) ou que bata com matchedUser.uid
      const sortedGroup = [...group].sort((a, b) => {
        const aIsUser = matchedUser && (a.id === matchedUser.uid || a.id === matchedUser.id) ? 1 : 0;
        const bIsUser = matchedUser && (b.id === matchedUser.uid || b.id === matchedUser.id) ? 1 : 0;
        if (aIsUser !== bIsUser) return bIsUser - aIsUser;
        const aGen = String(a.id).startsWith('doc-surgeon-') ? 1 : 0;
        const bGen = String(b.id).startsWith('doc-surgeon-') ? 1 : 0;
        return aGen - bGen;
      });

      const canonicalId = (matchedUser && (matchedUser.uid || matchedUser.id)) || sortedGroup[0].id;
      let combined = matchedUser ? {
        id: canonicalId,
        name: matchedUser.name || '',
        crm: matchedUser.crm || '',
        specialty: matchedUser.specialty || '',
        cpf: matchedUser.cpf || '',
        susCard: matchedUser.susCard || '',
        email: matchedUser.email || '',
        phone: matchedUser.phone || matchedUser.mobile || '',
        contractType: matchedUser.contractType || '',
        pixKey: matchedUser.pixKey || '',
        bank: matchedUser.bank || '',
        active: matchedUser.status ? matchedUser.status === 'active' : true
      } : {};

      for (const rec of sortedGroup) {
        combined = mergeDoctorFields(combined, rec);
      }

      if (group.length > 1 || sortedGroup[0].id !== canonicalId) {
        const { id: _ignoreId, ...payload } = combined;
        await setDoc(doc(db, 'medical_doctors', canonicalId), {
          ...payload,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        mergedCount++;

        for (const rec of group) {
          if (rec.id !== canonicalId) {
            await deleteDoc(doc(db, 'medical_doctors', rec.id));
            deletedCount++;
          }
        }
      }
    }

    await setDoc(sentinelRef, {
      completedAt: new Date().toISOString(),
      mergedCount,
      deletedCount
    });

    return { alreadySynced: false, mergedCount, deletedCount };
  } catch (err) {
    console.warn('Erro na deduplicação de medical_doctors:', err);
    return { error: err.message };
  }
};

export const saveMedicalDoctor = async (doctorId, doctorData) => {
  if (USE_MOCK) return mockFirestore.saveMedicalDoctor(doctorId, doctorData);
  const { getFirestore, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await setDoc(doc(db, 'medical_doctors', doctorId), {
    ...doctorData,
    updatedAt: new Date().toISOString()
  }, { merge: true });
  return { id: doctorId, ...doctorData };
};

export const getMedicalSettings = async () => {
  if (USE_MOCK) return mockFirestore.getMedicalSettings();
  try {
    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'settings', 'medical'));
    if (snap.exists()) {
      const data = snap.data();
      return {
        ...DEFAULT_MEDICAL_SETTINGS,
        ...data,
        shiftFees: { ...DEFAULT_MEDICAL_SETTINGS.shiftFees, ...(data.shiftFees || {}) },
        consultationFees: { ...DEFAULT_MEDICAL_SETTINGS.consultationFees, ...(data.consultationFees || {}) },
        procedureFees: { ...DEFAULT_MEDICAL_SETTINGS.procedureFees, ...(data.procedureFees || {}) },
        procedureStatus: { ...DEFAULT_MEDICAL_SETTINGS.procedureStatus, ...(data.procedureStatus || {}) }
      };
    }
    return DEFAULT_MEDICAL_SETTINGS;
  } catch (err) {
    console.warn('Erro ao carregar medical settings do Firestore:', err);
    return DEFAULT_MEDICAL_SETTINGS;
  }
};

export const saveMedicalSettings = async (settingsData) => {
  if (USE_MOCK) return mockFirestore.saveMedicalSettings(settingsData);
  const { getFirestore, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await setDoc(doc(db, 'settings', 'medical'), settingsData, { merge: true });
  return settingsData;
};

export const getMedicalSchedules = async (month) => {
  if (USE_MOCK) return mockFirestore.getMedicalSchedules(month);
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'medical_schedules'));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return all.filter(s => !month || s.month === month);
  } catch (err) {
    console.warn('Erro ao ler medical_schedules do Firestore:', err);
    return [];
  }
};

export const saveMedicalSchedule = async (shiftData) => {
  if (USE_MOCK) return mockFirestore.saveMedicalSchedule(shiftData);
  const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (shiftData.id) {
    await updateDoc(doc(db, 'medical_schedules', shiftData.id), { ...shiftData, updatedAt: new Date().toISOString() });
    return shiftData;
  } else {
    const docRef = await addDoc(collection(db, 'medical_schedules'), { ...shiftData, createdAt: new Date().toISOString() });
    return { id: docRef.id, ...shiftData };
  }
};

export const deleteMedicalSchedule = async (id) => {
  if (USE_MOCK) return mockFirestore.deleteMedicalSchedule(id);
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  return deleteDoc(doc(db, 'medical_schedules', id));
};

export const saveMedicalSchedulesBatch = async (shiftsList) => {
  if (!Array.isArray(shiftsList) || shiftsList.length === 0) return [];
  if (USE_MOCK) {
    return mockFirestore.saveMedicalSchedulesBatch 
      ? mockFirestore.saveMedicalSchedulesBatch(shiftsList) 
      : Promise.all(shiftsList.map(s => mockFirestore.saveMedicalSchedule(s)));
  }

  const { getFirestore, collection, doc, writeBatch } = await import('firebase/firestore');
  const db = getFirestore(app);
  
  const batchSize = 400;
  const results = [];

  for (let i = 0; i < shiftsList.length; i += batchSize) {
    const chunk = shiftsList.slice(i, i + batchSize);
    const batch = writeBatch(db);

    for (const item of chunk) {
      if (item.id) {
        const docRef = doc(db, 'medical_schedules', item.id);
        batch.update(docRef, { ...item, updatedAt: new Date().toISOString() });
        results.push(item);
      } else {
        const colRef = collection(db, 'medical_schedules');
        const docRef = doc(colRef);
        batch.set(docRef, { ...item, id: docRef.id, createdAt: new Date().toISOString() });
        results.push({ ...item, id: docRef.id });
      }
    }

    await batch.commit();
  }

  return results;
};

export const clearMedicalSchedulesMonth = async (month) => {
  if (!month) return;
  if (USE_MOCK) {
    return mockFirestore.clearMedicalSchedulesMonth 
      ? mockFirestore.clearMedicalSchedulesMonth(month)
      : null;
  }
  const { getFirestore, collection, getDocs, query, where, doc, writeBatch } = await import('firebase/firestore');
  const db = getFirestore(app);
  const q = query(collection(db, 'medical_schedules'), where('month', '==', month));
  const snap = await getDocs(q);
  if (snap.empty) return;

  const batch = writeBatch(db);
  snap.docs.forEach(d => {
    batch.delete(doc(db, 'medical_schedules', d.id));
  });
  await batch.commit();
};

export const recordMedicalCheckin = async (scheduleId, checkinStatus, checkedBy, notes = '') => {
  if (USE_MOCK) return mockFirestore.recordMedicalCheckin(scheduleId, checkinStatus, checkedBy, notes);
  const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const updateData = {
    checkinStatus,
    checkinTime: checkinStatus === 'Presente' || checkinStatus === 'Atraso' ? now : null,
    checkedBy: checkedBy || 'Recepção Central',
    notes,
    updatedAt: new Date().toISOString()
  };
  await updateDoc(doc(db, 'medical_schedules', scheduleId), updateData);
  return { id: scheduleId, ...updateData };
};

export const getMedicalSwaps = async () => {
  if (USE_MOCK) return mockFirestore.getMedicalSwaps();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'medical_swaps'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('Erro ao ler medical_swaps do Firestore:', err);
    return [];
  }
};

export const createMedicalSwap = async (swapData) => {
  if (USE_MOCK) return mockFirestore.createMedicalSwap(swapData);
  const { getFirestore, collection, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const docRef = await addDoc(collection(db, 'medical_swaps'), {
    ...swapData,
    status: 'Pendente',
    requestedAt: new Date().toISOString()
  });
  return { id: docRef.id, ...swapData, status: 'Pendente' };
};

export const requestMedicalSwap = createMedicalSwap;

export const respondMedicalSwap = async (swapId, accepted) => {
  if (USE_MOCK) return mockFirestore.respondMedicalSwap(swapId, accepted);
  const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const newStatus = accepted ? 'Aceito' : 'Recusado';
  await updateDoc(doc(db, 'medical_swaps', swapId), {
    status: newStatus,
    respondedAt: new Date().toISOString()
  });
  return { id: swapId, status: newStatus };
};

export const homologateMedicalSwap = async (swapId, approved, homologatedBy) => {
  if (USE_MOCK) return mockFirestore.homologateMedicalSwap(swapId, approved, homologatedBy);
  const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const newStatus = approved ? 'Homologado' : 'Cancelado';
  await updateDoc(doc(db, 'medical_swaps', swapId), {
    status: newStatus,
    homologatedAt: new Date().toISOString(),
    homologatedBy: homologatedBy || 'Coordenação Médica'
  });
  return { id: swapId, status: newStatus };
};

export const getMedicalProcedures = async (doctorId) => {
  if (USE_MOCK) return mockFirestore.getMedicalProcedures(doctorId);
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'medical_procedures'));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return all.filter(p => !doctorId || p.doctorId === doctorId);
  } catch (err) {
    console.warn('Erro ao ler medical_procedures do Firestore:', err);
    return [];
  }
};

export const saveMedicalProcedure = async (procData) => {
  if (USE_MOCK) return mockFirestore.saveMedicalProcedure(procData);
  const { getFirestore, collection, addDoc, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (procData.id) {
    await updateDoc(doc(db, 'medical_procedures', procData.id), { ...procData, updatedAt: new Date().toISOString() });
    return procData;
  } else {
    const docRef = await addDoc(collection(db, 'medical_procedures'), { ...procData, createdAt: new Date().toISOString() });
    return { id: docRef.id, ...procData };
  }
};

export const deleteMedicalProcedure = async (id) => {
  if (USE_MOCK) return mockFirestore.deleteMedicalProcedure(id);
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  return deleteDoc(doc(db, 'medical_procedures', id));
};

export const getMedicalProductions = async (month) => {
  if (USE_MOCK) return mockFirestore.getMedicalProductions(month);
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'medical_productions'));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return all.filter(p => !month || p.month === month);
  } catch (err) {
    console.warn('Erro ao ler medical_productions do Firestore:', err);
    return [];
  }
};

export const homologateMedicalProduction = async (productionData) => {
  if (USE_MOCK) return mockFirestore.homologateMedicalProduction(productionData);
  const { getFirestore, collection, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);

  // 1. Inserir no Contas a Pagar (NexaFINANCE)
  let payableId = null;
  try {
    const payableRef = await addDoc(collection(db, 'accounts_payable'), {
      supplierName: productionData.doctorName,
      cnpj: productionData.doctorCrm || 'CRM ' + productionData.doctorName,
      category: 'Honorários Médicos',
      costCenter: 'Corpo Clínico & Nefrologia',
      description: `Repasse Honorários ${productionData.month} - ${productionData.shiftsCount} Plantões, ${productionData.consultationsCount} Consultas, ${productionData.proceduresCount} Procedimentos${productionData.adjustmentReason ? ` (${productionData.adjustmentReason})` : ''}`,
      amount: parseFloat(productionData.netTotal || productionData.grossTotal),
      dueDate: productionData.dueDate || `${productionData.month}-30`,
      status: 'pending',
      paymentMethod: 'PIX',
      pixKey: productionData.pixKey || '',
      createdAt: new Date().toISOString()
    });
    payableId = payableRef.id;
  } catch (e) {
    console.warn('Erro ao criar título no Contas a Pagar:', e);
  }

  // 2. Registrar produção médica homologada
  const docRef = await addDoc(collection(db, 'medical_productions'), {
    ...productionData,
    status: 'Homologado',
    payableId: payableId,
    homologatedAt: new Date().toISOString()
  });

  return { id: docRef.id, ...productionData, status: 'Homologado', payableId };
};

export const cancelMedicalProductionHomologation = async (productionId, payableId) => {
  if (USE_MOCK) return mockFirestore.cancelMedicalProductionHomologation(productionId, payableId);
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (payableId) {
    try {
      await deleteDoc(doc(db, 'accounts_payable', payableId));
    } catch (e) {
      console.warn('Erro ao remover título do Contas a Pagar:', e);
    }
  }
  if (productionId) {
    try {
      await deleteDoc(doc(db, 'medical_productions', productionId));
    } catch (e) {
      console.warn('Erro ao remover produção médica:', e);
    }
  }
  return { success: true };
};

