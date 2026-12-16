import { app } from './config';
import { USE_MOCK, mockFirestore } from './mockDb';
import type { Employee } from '../../types/index';

const DEFAULT_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    name: 'Ana Carolina Cerqueira Gonzaga',
    email: 'anacg@nexa.com',
    role: 'Supervisora de Enfermagem',
    sector: 'rh',
    status: 'active',
    admissionDate: '2023-01-15',
    phone: '(31) 98765-4321',
    cpf: '123.456.789-00'
  },
  {
    id: 'emp-2',
    name: 'Dr. J. Soares',
    email: 'jsoares@nexa.com',
    role: 'Médico Nefrologista / RT',
    sector: 'medica',
    status: 'active',
    admissionDate: '2022-05-10',
    phone: '(31) 99876-5432',
    cpf: '987.654.321-11'
  },
  {
    id: 'emp-3',
    name: 'Administrador TechCosta',
    email: 'contato@techcosta.net',
    role: 'Gestor de TI & Sistemas',
    sector: 'rh',
    status: 'active',
    admissionDate: '2022-01-01',
    phone: '(31) 99999-8888',
    cpf: '000.111.222-33'
  },
  {
    id: 'emp-4',
    name: 'Maria Clara Santos',
    email: 'mclara@nexa.com',
    role: 'Técnica de Enfermagem',
    sector: 'enfermagem',
    status: 'active',
    admissionDate: '2023-06-20',
    phone: '(31) 97777-6666',
    cpf: '444.555.666-77'
  },
  {
    id: 'emp-5',
    name: 'João Almoxarife',
    email: 'joao.estoque@nexa.com',
    role: 'Gestor de Estoque',
    sector: 'estoque',
    status: 'active',
    admissionDate: '2023-03-01',
    phone: '(31) 96666-5555',
    cpf: '888.999.000-11'
  }
];

export const getEmployees = async (): Promise<Employee[]> => {
    if (USE_MOCK) return DEFAULT_EMPLOYEES;
    try {
      const { getFirestore, collection, getDocs, doc, setDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'employees'));
      if (snap.empty) {
        // Seed initial employees into Cloud Firestore
        for (const emp of DEFAULT_EMPLOYEES) {
          const { id, ...data } = emp;
          await setDoc(doc(db, 'employees', id), data);
        }
        return DEFAULT_EMPLOYEES;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Employee));
    } catch (err) {
      console.error("Erro ao buscar funcionários do Firestore:", err);
      return DEFAULT_EMPLOYEES;
    }
  };

export const createEmployee = async (employeeData: Omit<Employee, 'id'>): Promise<Employee> => {
    if (USE_MOCK) return mockFirestore.createEmployee(employeeData);
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'employees'), {
      ...employeeData,
      createdAt: new Date().toISOString()
    });
    return { id: docRef.id, ...employeeData } as Employee;
  };

export const updateEmployee = async (id: string, employeeData: Partial<Employee>): Promise<Partial<Employee> & { id: string }> => {
    if (USE_MOCK) return mockFirestore.updateEmployee(id, employeeData);
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await updateDoc(doc(db, 'employees', id), employeeData);
    return { id, ...employeeData };
  };

export const deleteEmployee = async (id: string): Promise<any> => {
    if (USE_MOCK) return mockFirestore.deleteEmployee(id);
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'employees', id));
  };

export const getShifts = async (): Promise<any[]> => {
    if (USE_MOCK) {
      return mockFirestore.getShifts();
    }
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'shifts'));
    if (snap.empty) {
      const { writeBatch, doc } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const defaults = [
        { id: 'shift_1', name: '1º Turno' },
        { id: 'shift_2', name: '2º Turno' },
        { id: 'shift_3', name: '3º Turno' }
      ];
      defaults.forEach(s => {
        batch.set(doc(db, 'shifts', s.id), s);
      });
      await batch.commit();
      return defaults;
    }
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const createShift = async (shiftData: any): Promise<any> => {
    if (USE_MOCK) {
      return mockFirestore.createShift(shiftData);
    }
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'shifts'), shiftData);
    return { id: docRef.id, ...shiftData };
  };

export const updateShift = async (id: string, shiftData: any): Promise<any> => {
    if (USE_MOCK) {
      return mockFirestore.updateShift(id, shiftData);
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return updateDoc(doc(db, 'shifts', id), shiftData);
  };

export const deleteShift = async (id: string): Promise<any> => {
    if (USE_MOCK) {
      return mockFirestore.deleteShift(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'shifts', id));
  };

export const getTransportVouchers = async (): Promise<any[]> => {
    if (USE_MOCK) return mockFirestore.getTransportVouchers();
    try {
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'transport_vouchers'));
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
      console.error('Erro Firestore export const getTransportVouchers =', e);
      return [];
    }
  };

export const createTransportVoucher = async (voucherData: any): Promise<any> => {
    if (USE_MOCK) return mockFirestore.createTransportVoucher(voucherData);
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'transport_vouchers'), {
      ...voucherData,
      createdAt: new Date().toISOString()
    });
    return { id: docRef.id, ...voucherData };
  };

export const updateTransportVoucher = async (id: string, voucherData: any): Promise<any> => {
    if (USE_MOCK) return mockFirestore.updateTransportVoucher(id, voucherData);
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await updateDoc(doc(db, 'transport_vouchers', id), {
      ...voucherData,
      updatedAt: new Date().toISOString()
    });
    return { id, ...voucherData };
  };

export const deleteTransportVoucher = async (id: string): Promise<any> => {
    if (USE_MOCK) return mockFirestore.deleteTransportVoucher(id);
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'transport_vouchers', id));
    return { success: true };
  };

export const importTransportVouchersBatch = async (period: string, vouchersList: any[]): Promise<any> => {
    if (USE_MOCK) return mockFirestore.importTransportVouchersBatch(period, vouchersList);
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const results = [];
    for (const item of vouchersList) {
      const docRef = await addDoc(collection(db, 'transport_vouchers'), {
        ...item,
        period,
        createdAt: new Date().toISOString()
      });
      results.push({ id: docRef.id, ...item, period });
    }
    return results;
  };

// ----------------------------------------------------
// Occupational Exams / ASO (Exames Ocupacionais & Periódicos)
// ----------------------------------------------------
export interface OccupationalExam {
  id?: string;
  employeeId: string;
  employeeName: string;
  cpf?: string;
  role?: string;
  contractType?: 'CLT' | 'PJ' | 'Estagiário' | 'Temporário';
  examType: 'Admissional' | 'Periódico' | 'Demissional' | 'Mudança de Função' | 'Retorno ao Trabalho';
  examDate: string; // YYYY-MM-DD
  nextDueDate?: string; // YYYY-MM-DD
  result?: 'Apto' | 'Inapto' | 'Apto com Restrições';
  doctorName?: string;
  clinicName?: string;
  docUrl?: string;
  fileName?: string;
  fileSize?: number;
  notes?: string;
  unitId?: string;
  unit?: string;
  units?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export const getOccupationalExams = async (): Promise<OccupationalExam[]> => {
  if (USE_MOCK) return [];
  try {
    const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'occupational_exams'), orderBy('examDate', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as OccupationalExam));
  } catch (e) {
    try {
      // Fallback without ordering if index is not ready
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'occupational_exams'));
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as OccupationalExam));
    } catch (err) {
      console.error('Erro ao buscar occupational_exams do Firestore:', err);
      return [];
    }
  }
};

export const createOccupationalExam = async (examData: Omit<OccupationalExam, 'id'>): Promise<OccupationalExam> => {
  const { getFirestore, collection, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const dataToSave = {
    ...examData,
    createdAt: new Date().toISOString()
  };
  const docRef = await addDoc(collection(db, 'occupational_exams'), dataToSave);
  return { id: docRef.id, ...dataToSave } as OccupationalExam;
};

export const updateOccupationalExam = async (id: string, examData: Partial<OccupationalExam>): Promise<Partial<OccupationalExam> & { id: string }> => {
  const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const dataToUpdate = {
    ...examData,
    updatedAt: new Date().toISOString()
  };
  await updateDoc(doc(db, 'occupational_exams', id), dataToUpdate);
  return { id, ...dataToUpdate };
};

export const deleteOccupationalExam = async (id: string): Promise<any> => {
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'occupational_exams', id));
  return { success: true };
};

// ----------------------------------------------------
// Gestão de Treinamentos, Pré/Pós-Testes e Certificados
// ----------------------------------------------------

export interface TrainingQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface VisualSlide {
  id: string;
  badge: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  points: { label: string; text: string }[];
  highlight?: string;
}

export interface Training {
  id?: string;
  title: string;
  description: string;
  sector: string; // 'Geral' ou setor específico (ex: 'Enfermagem', 'Recepção')
  targetSectors?: string[];
  workloadHours: number; // Carga horária (ex: 2, 4)
  validityMonths: number; // Validade da reciclagem em meses (ex: 12 = anual)
  minPassingScore: number; // Nota mínima em % (ex: 70)
  minDurationMinutes: number; // Tempo mínimo no conteúdo (ex: 5)
  status: 'Ativo' | 'Rascunho' | 'Arquivado';
  contentType: 'video' | 'text' | 'document';
  videoUrl?: string;
  documentUrl?: string;
  textContent?: string;
  visualSlides?: VisualSlide[];
  preTestQuestions: TrainingQuestion[];
  postTestQuestions: TrainingQuestion[];
  instructorName?: string;
  instructorRole?: string;
  unitId?: string;
  portalVisible?: boolean; // Publicado no Portal da Empresa
  portalSectors?: string[]; // Setores habilitados ([] ou ['Todos'] = todos)
  portalAllowOutsourced?: boolean; // Permite acesso de colaboradores terceirizados
  portalDeadline?: string; // YYYY-MM-DD (Prazo limite opcional)
  createdAt?: string;
  updatedAt?: string;
}

export interface TrainingSubmission {
  id?: string;
  trainingId: string;
  trainingTitle: string;
  employeeId?: string;
  employeeName: string;
  cpf: string;
  role?: string;
  sector?: string;
  unitId?: string;
  unit?: string;
  isOutsourced?: boolean;
  origin?: 'portal' | 'link';
  preScore: number; // % (0 a 100)
  postScore: number; // % (0 a 100)
  gainEfficacy: number; // postScore - preScore
  passed: boolean;
  completedAt: string; // ISO
  expiresAt?: string; // ISO
  certificateId: string; // Ex: NEXA-TRN-2026-XXXX
  status: 'Aprovado' | 'Reprovado';
  timeSpentSeconds?: number;
  answers?: {
    preAnswers?: Record<string, number>;
    postAnswers?: Record<string, number>;
  };
  createdAt?: string;
}

const normalizeTrainingText = (val?: string): string =>
  (val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

export const normalizeTrainingCpf = (cpf?: string): string =>
  (cpf || '').replace(/\D/g, '');

export const isTrainingAvailableForEmployee = (
  training: Training,
  employee?: { sector?: string; isOutsourced?: boolean } | null
): boolean => {
  if (!training || training.status !== 'Ativo' || !training.portalVisible) {
    return false;
  }

  const configuredSectors = Array.isArray(training.portalSectors)
    ? training.portalSectors.filter(Boolean)
    : [];
  const normalizedConfigured = configuredSectors.map(normalizeTrainingText);
  const empSector = normalizeTrainingText(employee?.sector);
  const isOutsourced = Boolean(employee?.isOutsourced);

  if (isOutsourced) {
    const explicitlyAllowsOutsourced =
      training.portalAllowOutsourced === true ||
      normalizedConfigured.includes('terceirizado');
    if (!explicitlyAllowsOutsourced) {
      return false;
    }
    if (configuredSectors.length === 0 || normalizedConfigured.includes('todos') || normalizedConfigured.includes('geral')) {
      return true;
    }
    return normalizedConfigured.includes('terceirizado') || (empSector !== '' && normalizedConfigured.includes(empSector));
  }

  if (configuredSectors.length > 0) {
    if (normalizedConfigured.includes('todos') || normalizedConfigured.includes('geral')) {
      return true;
    }
    if (!empSector) return false;
    return normalizedConfigured.includes(empSector);
  }

  const baseSector = normalizeTrainingText(training.sector || 'Geral');
  if (!baseSector || baseSector === 'geral' || baseSector === 'todos') {
    return true;
  }
  return empSector === baseSector;
};

export const getEmployeeTrainingHistory = (
  employee: { id?: string; cpf?: string } | null | undefined,
  submissions: TrainingSubmission[] = []
): TrainingSubmission[] => {
  if (!employee) return [];
  const cleanCpf = normalizeTrainingCpf(employee.cpf);
  return (submissions || [])
    .filter(s => {
      if (employee.id && s.employeeId && s.employeeId === employee.id) return true;
      if (cleanCpf && normalizeTrainingCpf(s.cpf) === cleanCpf) return true;
      return false;
    })
    .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
};

export interface PortalTrainingStatus {
  latestSubmission: TrainingSubmission | null;
  approvedSubmission: TrainingSubmission | null;
  isCompleted: boolean;
  isExpired: boolean;
  isPending: boolean;
  isFailedRetry: boolean;
  statusLabel: 'Aprovado' | 'Reciclagem' | 'Reprovado' | 'Pendente';
}

export const getPortalTrainingStatus = (
  training: Training,
  employeeSubmissions: TrainingSubmission[] = [],
  now: Date = new Date()
): PortalTrainingStatus => {
  const attempts = (employeeSubmissions || [])
    .filter(s => s.trainingId === training.id)
    .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));

  const latestSubmission = attempts[0] || null;
  const approvedSubmission = attempts.find(s => s.passed || s.status === 'Aprovado') || null;

  if (approvedSubmission) {
    const isExpired = Boolean(
      approvedSubmission.expiresAt && new Date(approvedSubmission.expiresAt).getTime() < now.getTime()
    );
    if (!isExpired) {
      return {
        latestSubmission,
        approvedSubmission,
        isCompleted: true,
        isExpired: false,
        isPending: false,
        isFailedRetry: false,
        statusLabel: 'Aprovado'
      };
    }
    return {
      latestSubmission,
      approvedSubmission,
      isCompleted: false,
      isExpired: true,
      isPending: true,
      isFailedRetry: false,
      statusLabel: 'Reciclagem'
    };
  }

  if (latestSubmission) {
    return {
      latestSubmission,
      approvedSubmission: null,
      isCompleted: false,
      isExpired: false,
      isPending: true,
      isFailedRetry: true,
      statusLabel: 'Reprovado'
    };
  }

  return {
    latestSubmission: null,
    approvedSubmission: null,
    isCompleted: false,
    isExpired: false,
    isPending: true,
    isFailedRetry: false,
    statusLabel: 'Pendente'
  };
};

import { NEPHROLOGY_TRAININGS } from '../../data/nephrologyTrainingsData';

export const DEFAULT_TRAININGS: Training[] = NEPHROLOGY_TRAININGS as unknown as Training[];

export const syncNephrologyTrainings = async (): Promise<{ count: number }> => {
  const { getFirestore, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  let count = 0;
  for (const t of NEPHROLOGY_TRAININGS) {
    const { id, ...data } = t;
    await setDoc(doc(db, 'hr_trainings', id!), {
      ...data,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    count++;
  }
  try {
    localStorage.setItem('nexa_trainings_cache', JSON.stringify(NEPHROLOGY_TRAININGS));
  } catch (_) {}
  return { count };
};

export const getTrainings = async (): Promise<Training[]> => {
  try {
    const { getFirestore, collection, getDocs, setDoc, doc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'hr_trainings'));
    
    if (snap.empty) {
      // Seed todos os treinamentos oficiais no Firestore
      for (const t of DEFAULT_TRAININGS) {
        const { id, ...data } = t;
        await setDoc(doc(db, 'hr_trainings', id!), {
          ...data,
          createdAt: new Date().toISOString()
        });
      }
      return DEFAULT_TRAININGS;
    }

    // Auto-seed: se algum dos treinamentos oficiais ainda não estiver no Firestore, adiciona
    const existingIds = new Set(snap.docs.map(d => d.id));
    const missingDefaults = DEFAULT_TRAININGS.filter(t => t.id && !existingIds.has(t.id));
    if (missingDefaults.length > 0) {
      for (const t of missingDefaults) {
        const { id, ...data } = t;
        await setDoc(doc(db, 'hr_trainings', id!), {
          ...data,
          createdAt: new Date().toISOString()
        });
      }
      const refreshedSnap = await getDocs(collection(db, 'hr_trainings'));
      return refreshedSnap.docs.map(d => ({ id: d.id, ...d.data() } as Training));
    }

    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Training));
  } catch (err) {
    console.warn('Fallback para DEFAULT_TRAININGS:', err);
    try {
      const local = localStorage.getItem('nexa_trainings_cache');
      if (local) return JSON.parse(local);
    } catch (_) {}
    return DEFAULT_TRAININGS;
  }
};

export const getTrainingById = async (id: string): Promise<Training | null> => {
  try {
    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'hr_trainings', id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as Training;
    }
  } catch (e) {
    console.warn('Erro ao buscar treinamento no Firestore:', e);
  }
  const defaults = DEFAULT_TRAININGS.find(t => t.id === id);
  if (defaults) return defaults;
  try {
    const local = localStorage.getItem('nexa_trainings_cache');
    if (local) {
      const parsed: Training[] = JSON.parse(local);
      const found = parsed.find(t => t.id === id);
      if (found) return found;
    }
  } catch (_) {}
  return null;
};

export const createTraining = async (trainingData: Omit<Training, 'id'>): Promise<Training> => {
  try {
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const dataToSave = {
      ...trainingData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const docRef = await addDoc(collection(db, 'hr_trainings'), dataToSave);
    const newTraining = { id: docRef.id, ...dataToSave } as Training;
    
    try {
      const current = await getTrainings();
      localStorage.setItem('nexa_trainings_cache', JSON.stringify([newTraining, ...current]));
    } catch (_) {}
    
    return newTraining;
  } catch (err) {
    const fallbackId = 'trn-' + Date.now();
    const fallback = { id: fallbackId, ...trainingData, createdAt: new Date().toISOString() } as Training;
    try {
      const local = JSON.parse(localStorage.getItem('nexa_trainings_cache') || '[]');
      localStorage.setItem('nexa_trainings_cache', JSON.stringify([fallback, ...local]));
    } catch (_) {}
    return fallback;
  }
};

export const updateTraining = async (id: string, trainingData: Partial<Training>): Promise<Training> => {
  const dataToUpdate = {
    ...trainingData,
    updatedAt: new Date().toISOString()
  };
  try {
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await updateDoc(doc(db, 'hr_trainings', id), dataToUpdate);
  } catch (e) {
    console.warn('Erro ao atualizar treinamento no Firestore:', e);
  }
  try {
    const local = localStorage.getItem('nexa_trainings_cache');
    if (local) {
      const parsed: Training[] = JSON.parse(local);
      const updatedCache = parsed.map(t => (t.id === id ? { ...t, ...dataToUpdate } : t));
      localStorage.setItem('nexa_trainings_cache', JSON.stringify(updatedCache));
    }
  } catch (_) {}
  return { id, ...dataToUpdate } as Training;
};

export const deleteTraining = async (id: string): Promise<boolean> => {
  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'hr_trainings', id));
  } catch (e) {
    console.warn('Erro ao deletar treinamento no Firestore:', e);
  }
  return true;
};

let _pabloTrainingCleanupPromise: Promise<void> | null = null;

export const cleanupTestTrainingSubmissionsPabloV1 = async (): Promise<void> => {
  if (_pabloTrainingCleanupPromise) return _pabloTrainingCleanupPromise;

  _pabloTrainingCleanupPromise = (async () => {
    const isPabloTest = (name?: string) => {
      const norm = String(name || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
      return norm.includes('pablo clemente');
    };

    try {
      const localRaw = localStorage.getItem('nexa_training_submissions');
      if (localRaw) {
        const parsed = JSON.parse(localRaw);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(item => !isPabloTest(item?.employeeName));
          if (cleaned.length !== parsed.length) {
            localStorage.setItem('nexa_training_submissions', JSON.stringify(cleaned));
          }
        }
      }
    } catch (_) {}

    try {
      const { getFirestore, doc, getDoc, getDocs, collection, deleteDoc, setDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      const sentinelRef = doc(db, 'settings', 'hr_training_cleanup_pablo_v1');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists()) return;

      const snap = await getDocs(collection(db, 'hr_training_submissions'));
      const targets = snap.docs.filter(d => isPabloTest(d.data()?.employeeName));
      await Promise.all(targets.map(d => deleteDoc(doc(db, 'hr_training_submissions', d.id))));

      await setDoc(sentinelRef, {
        cleanedAt: new Date().toISOString(),
        deletedCount: targets.length
      }, { merge: true });
    } catch (err) {
      console.warn('Aviso ao limpar submissão de teste do Pablo em hr_training_submissions:', err);
    }
  })();

  return _pabloTrainingCleanupPromise;
};

export const deleteTrainingSubmission = async (id: string): Promise<boolean> => {
  if (!id) return false;
  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'hr_training_submissions', id));
  } catch (e) {
    console.warn('Erro ao excluir submissão de treinamento no Firestore:', e);
  }
  try {
    const localRaw = localStorage.getItem('nexa_training_submissions');
    if (localRaw) {
      const parsed = JSON.parse(localRaw);
      if (Array.isArray(parsed)) {
        localStorage.setItem(
          'nexa_training_submissions',
          JSON.stringify(parsed.filter((item: any) => item.id !== id))
        );
      }
    }
  } catch (_) {}
  return true;
};

export const getTrainingSubmissions = async (trainingId?: string): Promise<TrainingSubmission[]> => {
  try {
    await cleanupTestTrainingSubmissionsPabloV1();
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    let q = collection(db, 'hr_training_submissions');
    const snap = await getDocs(q);
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as TrainingSubmission));
    if (trainingId) {
      list = list.filter(item => item.trainingId === trainingId);
    }
    return list.sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
  } catch (e) {
    console.warn('Recuperando submissões do cache local:', e);
    try {
      const local = localStorage.getItem('nexa_training_submissions');
      if (local) {
        let parsed: TrainingSubmission[] = JSON.parse(local);
        if (trainingId) parsed = parsed.filter(s => s.trainingId === trainingId);
        return parsed;
      }
    } catch (_) {}
    return [];
  }
};

export const createTrainingSubmission = async (data: Omit<TrainingSubmission, 'id'>): Promise<TrainingSubmission> => {
  const payload = {
    ...data,
    createdAt: new Date().toISOString()
  };
  try {
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'hr_training_submissions'), payload);
    const created = { id: docRef.id, ...payload };
    
    try {
      const local = JSON.parse(localStorage.getItem('nexa_training_submissions') || '[]');
      localStorage.setItem('nexa_training_submissions', JSON.stringify([created, ...local]));
    } catch (_) {}
    
    return created;
  } catch (err) {
    console.warn('Salvando submissão em cache local offline:', err);
    const fallbackId = 'sub-' + Date.now();
    const created = { id: fallbackId, ...payload };
    try {
      const local = JSON.parse(localStorage.getItem('nexa_training_submissions') || '[]');
      localStorage.setItem('nexa_training_submissions', JSON.stringify([created, ...local]));
    } catch (_) {}
    return created;
  }
};

export const getTrainingSubmissionByCertificateId = async (certId: string): Promise<TrainingSubmission | null> => {
  try {
    const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'hr_training_submissions'), where('certificateId', '==', certId));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const doc = snap.docs[0];
      return { id: doc.id, ...doc.data() } as TrainingSubmission;
    }
  } catch (e) {
    console.warn('Erro ao buscar certificado no Firestore:', e);
  }
  try {
    const local = localStorage.getItem('nexa_training_submissions');
    if (local) {
      const list: TrainingSubmission[] = JSON.parse(local);
      const found = list.find(s => s.certificateId === certId);
      if (found) return found;
    }
  } catch (_) {}
  return null;
};

export const validateEmployeeCpf = async (rawCpf: string): Promise<{ found: boolean; employee?: any }> => {
  const cleanCpf = (rawCpf || '').replace(/\D/g, '');
  if (!cleanCpf || cleanCpf.length !== 11) {
    return { found: false };
  }
  try {
    const employees = await getEmployees();
    const match = employees.find(e => {
      const empCpfClean = (e.cpf || '').replace(/\D/g, '');
      return empCpfClean === cleanCpf;
    });
    if (match) {
      return { found: true, employee: match };
    }
  } catch (e) {
    console.warn('Erro ao validar CPF de funcionário:', e);
  }
  return { found: false };
};

export const getPayrollBatches = async (): Promise<any[]> => {
  try {
    const local = localStorage.getItem('nexa_payroll_batches');
    if (local) {
      return JSON.parse(local);
    }
  } catch (_) {}
  return [];
};

export const createPayrollBatch = async (batchData: any): Promise<any> => {
  const newBatch = {
    id: 'batch-' + Math.random().toString(36).substr(2, 9),
    createdAt: new Date().toISOString(),
    ...batchData
  };
  try {
    const list = await getPayrollBatches();
    list.unshift(newBatch);
    localStorage.setItem('nexa_payroll_batches', JSON.stringify(list));
  } catch (e) {
    console.warn('Erro ao salvar lote de folha:', e);
  }
  return newBatch;
};



