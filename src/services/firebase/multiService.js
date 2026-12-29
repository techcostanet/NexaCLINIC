// ============================================================
// Serviço de Dados do Módulo .MULTI (Equipe Multiprofissional)
// Gestão de Serviço Social, Psicologia e Nutrição
// ============================================================

import { app } from './config';
import { USE_MOCK, mockFirestore } from './mockDb';
import { getPatients as getClinicPatients } from './patientService';
import { cleanCpfDigits, formatCpf } from '../../utils/socialAnamnesisQuestions';
import {
  calcularAlertasNutricionais,
  calcularEscoreMis,
  extractLatestMisLabs,
  normalizeConsumoFrequente
} from '../../utils/nutritionAnamnesisQuestions';
import { calcularAlertasPsicologicos, normalizeMultiChoiceArray } from '../../utils/psychologyAnamnesisQuestions';
import {
  calcularAlertasTrs,
  normalizeRecordatorio24h,
  normalizeTrsArray,
  TRS_REFEICOES_24H
} from '../../utils/nutritionTrsQuestions';
import * as XLSX from 'xlsx';
import initialPhysiotherapyData from '../../data/initialPhysiotherapyData.json';

const STORAGE_KEY_SOCIAL = 'nexai_multi_social_anamneses';
const STORAGE_KEY_PSY = 'nexai_multi_psychology_records';
const STORAGE_KEY_PSY_ANAMNESE = 'nexai_multi_psychology_anamnesis';
const STORAGE_KEY_NUTRI = 'nexai_multi_nutrition_records';
const STORAGE_KEY_NUTRI_ANAMNESE = 'nexai_multi_nutrition_anamnesis';
const STORAGE_KEY_NUTRI_TRS = 'nexai_multi_nutrition_trs';
const STORAGE_KEY_FISIO = 'nexai_multi_physiotherapy_records';

// Base mock inicial realista para resiliência offline e demonstração clínica imediata
const MOCK_SOCIAL_ANAMNESIS_SEED = [
  {
    id: 'soc-anam-001',
    patientId: 'reu-pat-001',
    unitId: 'betim',
    nomeCompleto: 'JÉSIO DE JESUS RIBEIRO',
    dataNascimento: '1975-03-12',
    telefonePrincipal: '(31) 98844-1234',
    telefoneSecundario: '(31) 98765-4321',
    endereco: 'Rua das Palmeiras, 142',
    bairro: 'Jardim das Alterosas',
    cidade: 'Betim',
    ubsReferencia: 'UBS Alterosas 2',
    tipoTratamento: 'Hemodiálise – HD',
    escalaTurno: '1º turno – Segunda / Quarta / Sexta',
    salaTratamento: 'Sala 01',
    estadoCivil: 'Casado(a)',
    escolaridade: 'Ensino Médio completo',
    trabalhaAtualmente: 'Não',
    ajudaAtividades: 'Parcialmente',
    possuiCuidador: 'Sim',
    pessoaApoio: 'Cônjuge',
    pessoasResidencia: '3',
    rendaFamiliar: 'De R$ 1.621,01 a R$ 3.242,00',
    situacaoMoradia: 'Própria quitada',
    aguaEncanada: 'Sim',
    esgotamentoSanitario: 'Rede geral de esgoto',
    recebeBeneficio: 'Benefício por incapacidade',
    contribuiuInss: 'Sim',
    transporteTratamento: 'Transporte da Prefeitura',
    dificuldadeTransporte: 'Não',
    rendaSuficiente: 'Sim',
    dificuldadeAlimentos: 'Não',
    dificuldadeTratamento: 'Não',
    gostariaConversar: 'Não',
    situacaoImportante: 'Paciente bem adaptado à rotina de diálise. Apoio familiar presente.',
    parecerTecnico: 'Acompanhamento trimestral de rotina. Paciente com passe livre municipal ativo.',
    responsavelTecnico: 'Ana Paula Ferreira',
    cressResponsavel: 'CRESS/MG 14.892',
    statusAcompanhamento: 'Em Acompanhamento',
    origemPreenchimento: 'social',
    createdAt: '2026-09-10T14:30:00.000Z',
    updatedAt: '2026-09-10T14:30:00.000Z'
  },
  {
    id: 'soc-anam-002',
    patientId: 'reu-pat-002',
    unitId: 'betim',
    nomeCompleto: 'EDNALVA SILVA DAS FLORES',
    dataNascimento: '1982-08-25',
    telefonePrincipal: '(31) 99122-3344',
    telefoneSecundario: '(31) 98455-6677',
    endereco: 'Av. Amazonas, 850, Ap 201',
    bairro: 'Centro',
    cidade: 'Betim',
    ubsReferencia: 'UBS Centro',
    tipoTratamento: 'Hemodiálise – HD',
    escalaTurno: '1º turno – Segunda / Quarta / Sexta',
    salaTratamento: 'Sala 02',
    estadoCivil: 'Solteiro(a)',
    escolaridade: 'Ensino Fundamental incompleto',
    trabalhaAtualmente: 'Não',
    ajudaAtividades: 'Sim',
    possuiCuidador: 'Sim',
    pessoaApoio: 'Filho(a)',
    pessoasResidencia: '4',
    rendaFamiliar: 'Até R$ 405,25',
    situacaoMoradia: 'Alugada',
    aguaEncanada: 'Sim',
    esgotamentoSanitario: 'Rede geral de esgoto',
    recebeBeneficio: 'Bolsa Família ou outro programa de transferência de renda',
    contribuiuInss: 'Não',
    transporteTratamento: 'Ônibus',
    dificuldadeTransporte: 'Sim',
    rendaSuficiente: 'Não',
    dificuldadeAlimentos: 'Sim',
    dificuldadeTratamento: 'Sim',
    gostariaConversar: 'Sim',
    situacaoImportante: 'Dificuldade para pagar aluguel e comprar alimentos específicos da dieta renal.',
    parecerTecnico: 'Encaminhamento prioritário ao CRAS para inclusão na cesta de alimentos e orientação para requerimento de BPC/LOAS.',
    responsavelTecnico: 'Ana Paula Ferreira',
    cressResponsavel: 'CRESS/MG 14.892',
    statusAcompanhamento: 'Prioritário',
    origemPreenchimento: 'paciente',
    createdAt: '2026-09-22T10:15:00.000Z',
    updatedAt: '2026-09-23T11:00:00.000Z'
  },
  {
    id: 'soc-anam-003',
    patientId: 'reu-pat-003',
    unitId: 'betim',
    nomeCompleto: 'VILMA LÚCIA NEVES',
    dataNascimento: '1968-11-04',
    telefonePrincipal: '(31) 97321-9876',
    telefoneSecundario: '',
    endereco: 'Rua Bela Vista, 55',
    bairro: 'Vila Cristina',
    cidade: 'Betim',
    ubsReferencia: 'UBS Vila Cristina',
    tipoTratamento: 'Hemodiálise – HD',
    escalaTurno: '2º turno – Terça / Quinta / Sábado',
    salaTratamento: 'Sala 03',
    estadoCivil: 'Viúvo(a)',
    escolaridade: 'Ensino Fundamental completo',
    trabalhaAtualmente: 'Não',
    ajudaAtividades: 'Não',
    possuiCuidador: 'Não',
    pessoaApoio: 'Irmão(ã)',
    pessoasResidencia: '1',
    rendaFamiliar: 'De R$ 810,51 a R$ 1.621,00',
    situacaoMoradia: 'Própria quitada',
    aguaEncanada: 'Sim',
    esgotamentoSanitario: 'Rede geral de esgoto',
    recebeBeneficio: 'Pensão',
    contribuiuInss: 'Sim',
    transporteTratamento: 'Transporte da Prefeitura',
    dificuldadeTransporte: 'Às vezes',
    rendaSuficiente: 'Parcialmente',
    dificuldadeAlimentos: 'Não',
    dificuldadeTratamento: 'Prefiro conversar pessoalmente com o Serviço Social',
    gostariaConversar: 'Sim',
    situacaoImportante: 'Mora sozinha e às vezes tem tonturas após a diálise, receio de cair em casa.',
    parecerTecnico: 'Articulação com a irmã para suporte no pós-diálise imediato e encaminhamento para avaliação da Psicologia.',
    responsavelTecnico: 'Ana Paula Ferreira',
    cressResponsavel: 'CRESS/MG 14.892',
    statusAcompanhamento: 'Em Acompanhamento',
    origemPreenchimento: 'social',
    createdAt: '2026-09-28T16:00:00.000Z',
    updatedAt: '2026-09-28T16:00:00.000Z'
  }
];

function getLocalSocialAnamneses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SOCIAL);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Erro ao ler anamneses locais:', e);
  }
  localStorage.setItem(STORAGE_KEY_SOCIAL, JSON.stringify(MOCK_SOCIAL_ANAMNESIS_SEED));
  return [...MOCK_SOCIAL_ANAMNESIS_SEED];
}

function setLocalSocialAnamneses(data) {
  try {
    localStorage.setItem(STORAGE_KEY_SOCIAL, JSON.stringify(data));
  } catch (e) {
    console.warn('Erro ao salvar anamneses locais:', e);
  }
}

// -------------------------------------------------------------
// SERVIÇO SOCIAL: ANAMNESES E ATENDIMENTOS
// -------------------------------------------------------------

export async function lookupPatientByCpfPublic(cpf) {
  const digits = cleanCpfDigits(cpf);
  if (digits.length !== 11) {
    return { found: false, patient: null, existingAnamnese: null };
  }

  if (USE_MOCK) {
    try {
      const mod = await import('../../data/allEnrichedPatients.json');
      const list = mod.default || mod || [];
      const found = list.find(p => cleanCpfDigits(p.cpf) === digits);
      if (!found) return { found: false, patient: null, existingAnamnese: null };
      const localList = getLocalSocialAnamneses();
      const existing = localList.find(a => a.patientId === found.id || cleanCpfDigits(a.cpf) === digits) || null;
      return {
        found: true,
        patient: {
          id: found.id,
          name: found.name || '',
          cpf: formatCpf(digits),
          chartNumber: found.chartNumber || '',
          unitId: found.unitId || 'betim',
          birthDate: found.birthDate || '',
          phone: found.phone || '',
          phoneSecondary: found.phoneSecondary || '',
          address: found.address || '',
          neighborhood: found.neighborhood || '',
          city: found.city || '',
          ubs: found.ubs || '',
          room: found.room || '',
          shift: found.shift || ''
        },
        existingAnamnese: existing
      };
    } catch {
      return { found: false, patient: null, existingAnamnese: null };
    }
  }

  const res = await fetch('https://us-central1-nexa-index.cloudfunctions.net/lookupPatientByCpfForSocial', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { cpf: digits } })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `HTTP ${res.status}`);
  }
  return json?.result || { found: false, patient: null, existingAnamnese: null };
}

export async function getSocialAnamneses(unitId = null) {
  if (USE_MOCK) {
    const all = getLocalSocialAnamneses();
    if (unitId && unitId !== 'all') {
      return all.filter(item => !item.unitId || item.unitId === unitId);
    }
    return all;
  }

  try {
    const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
    const db = getFirestore(app);
    let q = collection(db, 'multi_social_anamnesis');
    if (unitId && unitId !== 'all') {
      q = query(q, where('unitId', '==', unitId));
    }
    const snap = await getDocs(q);
    const docs = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    setLocalSocialAnamneses(docs);
    return docs;
  } catch (err) {
    console.warn('Firestore offline, utilizando cache local de anamneses sociais:', err);
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SOCIAL);
      const local = raw ? JSON.parse(raw) : [];
      return unitId && unitId !== 'all' ? local.filter(i => !i.unitId || i.unitId === unitId) : local;
    } catch {
      return [];
    }
  }
}

export async function getSocialAnamneseById(id) {
  if (!id) return null;
  const list = await getSocialAnamneses();
  return list.find(item => item.id === id) || null;
}

export async function getSocialAnamneseByPatientId(patientId) {
  if (!patientId) return null;
  const list = await getSocialAnamneses();
  return list.find(item => item.patientId === patientId) || null;
}

export async function saveSocialAnamnese(anamneseData, currentUser = null) {
  const now = new Date().toISOString();
  const cpfDigits = cleanCpfDigits(anamneseData.cpf || anamneseData.cpfDigits || '');
  const cpfFormatted = cpfDigits ? formatCpf(cpfDigits) : '';
  const linkedPatientId = String(anamneseData.patientId || '').trim();
  const id = anamneseData.id || (linkedPatientId ? `soc-pat-${linkedPatientId}` : `soc-anam-${Date.now()}`);

  const record = {
    ...anamneseData,
    id,
    cpf: cpfFormatted,
    cpfDigits,
    patientId: linkedPatientId,
    patientLinked: Boolean(anamneseData.patientLinked || linkedPatientId),
    unitId: anamneseData.unitId || 'betim',
    updatedAt: now,
    updatedBy: currentUser?.name || currentUser?.email || (anamneseData.origemPreenchimento === 'paciente' ? 'Portal Público (/social)' : 'Sistema')
  };

  if (!anamneseData.createdAt) {
    record.createdAt = now;
  }

  if (!USE_MOCK) {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, 'multi_social_anamnesis', id), record, { merge: true });
  }

  // Atualiza cache local para leitura rápida
  const raw = localStorage.getItem(STORAGE_KEY_SOCIAL);
  const localList = raw ? JSON.parse(raw) : [];
  const existingIdx = localList.findIndex(x => x.id === id);
  if (existingIdx >= 0) {
    localList[existingIdx] = record;
  } else {
    localList.unshift(record);
  }
  setLocalSocialAnamneses(localList);

  return record;
}

export async function deleteSocialAnamnese(id, currentUser = null) {
  if (!id) return false;
  const localList = getLocalSocialAnamneses().filter(x => x.id !== id);
  setLocalSocialAnamneses(localList);

  if (!USE_MOCK) {
    try {
      const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await deleteDoc(doc(db, 'multi_social_anamnesis', id));
    } catch (err) {
      console.warn('Erro ao remover no Firestore:', err);
    }
  }
  return true;
}

// -------------------------------------------------------------
// PSICOLOGIA & NUTRIÇÃO (ESTRUTURA BASE COMPARTILHADA)
// -------------------------------------------------------------

export async function getPsychologyRecords(unitId = null) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PSY);
    const list = raw ? JSON.parse(raw) : [];
    if (unitId && unitId !== 'all') {
      return list.filter(x => !x.unitId || x.unitId === unitId);
    }
    return list;
  } catch (e) {
    return [];
  }
}

export async function savePsychologyRecord(data, currentUser = null) {
  const now = new Date().toISOString();
  const id = data.id || `psy-rec-${Date.now()}`;
  const record = {
    ...data,
    id,
    updatedAt: now,
    author: currentUser?.name || 'Psicologia'
  };
  const list = await getPsychologyRecords();
  const idx = list.findIndex(x => x.id === id);
  if (idx >= 0) list[idx] = record;
  else list.unshift(record);
  localStorage.setItem(STORAGE_KEY_PSY, JSON.stringify(list));
  return record;
}

export async function getNutritionRecords(unitId = null) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NUTRI);
    const list = raw ? JSON.parse(raw) : [];
    if (unitId && unitId !== 'all') {
      return list.filter(x => !x.unitId || x.unitId === unitId);
    }
    return list;
  } catch (e) {
    return [];
  }
}

export async function saveNutritionRecord(data, currentUser = null) {
  const now = new Date().toISOString();
  const id = data.id || `nut-rec-${Date.now()}`;
  const record = {
    ...data,
    id,
    updatedAt: now,
    author: currentUser?.name || 'Nutrição'
  };
  const list = await getNutritionRecords();
  const idx = list.findIndex(x => x.id === id);
  if (idx >= 0) list[idx] = record;
  else list.unshift(record);
  localStorage.setItem(STORAGE_KEY_NUTRI, JSON.stringify(list));
  return record;
}

// -------------------------------------------------------------
// NUTRIÇÃO: AVALIAÇÃO E CONDUTA NUTRICIONAL (/nutricao)
// -------------------------------------------------------------

function getLocalNutritionAnamneses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NUTRI_ANAMNESE);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Erro ao ler anamneses nutricionais locais:', e);
  }
  return [];
}

function setLocalNutritionAnamneses(data) {
  try {
    localStorage.setItem(STORAGE_KEY_NUTRI_ANAMNESE, JSON.stringify(data));
  } catch (e) {
    console.warn('Erro ao salvar anamneses nutricionais locais:', e);
  }
}

export async function lookupPatientByCpfNutritionPublic(cpf) {
  const digits = cleanCpfDigits(cpf);
  if (digits.length !== 11) {
    return { found: false, patient: null, existingAnamnese: null, latestLab: null };
  }

  if (USE_MOCK) {
    try {
      const [patMod, labMod] = await Promise.all([
        import('../../data/allEnrichedPatients.json'),
        import('../../data/allPatientLabExams.json').catch(() => ({ default: [] }))
      ]);
      const list = patMod.default || patMod || [];
      const found = list.find(p => cleanCpfDigits(p.cpf) === digits);
      if (!found) return { found: false, patient: null, existingAnamnese: null, latestLab: null };
      const localList = getLocalNutritionAnamneses();
      const existing = localList.find(a => a.patientId === found.id || cleanCpfDigits(a.cpf) === digits) || null;
      const labs = (labMod.default || labMod || []).filter(e =>
        e.patientId === found.id || cleanCpfDigits(e.cpf) === digits
      );
      const misLabs = extractLatestMisLabs(labs);
      const latestLab = (misLabs.albumin !== null || misLabs.ironBindingCapacity !== null) ? misLabs : null;
      return {
        found: true,
        patient: {
          id: found.id,
          name: found.name || '',
          cpf: formatCpf(digits),
          chartNumber: found.chartNumber || '',
          unitId: found.unitId || 'betim',
          birthDate: found.birthDate || '',
          gender: found.gender || found.sexo || '',
          admissionDate: found.admissionDate || '',
          dialysisFrequency: found.dialysisFrequency || '',
          phone: found.phone || '',
          phoneSecondary: found.phoneSecondary || '',
          address: found.address || '',
          neighborhood: found.neighborhood || '',
          city: found.city || '',
          ubs: found.ubs || '',
          room: found.room || '',
          shift: found.shift || '',
          dryWeight: found.dryWeight || found.pesoSeco || '',
          treatmentType: found.treatmentType || found.tipoTratamento || ''
        },
        existingAnamnese: existing,
        latestLab
      };
    } catch {
      return { found: false, patient: null, existingAnamnese: null, latestLab: null };
    }
  }

  const res = await fetch('https://us-central1-nexa-index.cloudfunctions.net/lookupPatientByCpfForNutrition', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { cpf: digits } })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `HTTP ${res.status}`);
  }
  return json?.result || { found: false, patient: null, existingAnamnese: null, latestLab: null };
}

export async function getNutritionAnamneses(unitId = null) {
  if (USE_MOCK) {
    const all = getLocalNutritionAnamneses();
    if (unitId && unitId !== 'all') {
      return all.filter(item => !item.unitId || item.unitId === unitId);
    }
    return all;
  }

  try {
    const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
    const db = getFirestore(app);
    let q = collection(db, 'multi_nutrition_anamnesis');
    if (unitId && unitId !== 'all') {
      q = query(q, where('unitId', '==', unitId));
    }
    const snap = await getDocs(q);
    const docs = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    setLocalNutritionAnamneses(docs);
    return docs;
  } catch (err) {
    console.warn('Firestore offline, utilizando cache local de anamneses nutricionais:', err);
    const local = getLocalNutritionAnamneses();
    return unitId && unitId !== 'all' ? local.filter(i => !i.unitId || i.unitId === unitId) : local;
  }
}

export async function getNutritionAnamneseByPatientId(patientId) {
  if (!patientId) return null;
  const list = await getNutritionAnamneses();
  return list.find(item => item.patientId === patientId) || null;
}

export async function saveNutritionAnamnese(anamneseData, currentUser = null) {
  const now = new Date().toISOString();
  const cpfDigits = cleanCpfDigits(anamneseData.cpf || anamneseData.cpfDigits || '');
  const cpfFormatted = cpfDigits ? formatCpf(cpfDigits) : '';
  const linkedPatientId = String(anamneseData.patientId || '').trim();
  const id = anamneseData.id || (linkedPatientId ? `nut-pat-${linkedPatientId}` : `nut-anam-${Date.now()}`);

  const misInfo = calcularEscoreMis(anamneseData.misScores || {});
  const record = {
    ...anamneseData,
    id,
    cpf: cpfFormatted,
    cpfDigits,
    consumoFrequente: normalizeConsumoFrequente(anamneseData.consumoFrequente),
    misScores: anamneseData.misScores || {},
    misTotal: misInfo.total,
    misPreenchidos: misInfo.preenchidos,
    misClassificacao: misInfo.rotulo,
    patientId: linkedPatientId,
    patientLinked: Boolean(anamneseData.patientLinked || linkedPatientId),
    unitId: anamneseData.unitId || 'betim',
    updatedAt: now,
    updatedBy: currentUser?.name || currentUser?.email || (anamneseData.origemPreenchimento === 'paciente' ? 'Portal Público (/nutricao)' : 'Sistema')
  };

  if (!anamneseData.createdAt) {
    record.createdAt = now;
  }

  if (!USE_MOCK) {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, 'multi_nutrition_anamnesis', id), record, { merge: true });
  }

  const localList = getLocalNutritionAnamneses();
  const existingIdx = localList.findIndex(x => x.id === id);
  if (existingIdx >= 0) {
    localList[existingIdx] = record;
  } else {
    localList.unshift(record);
  }
  setLocalNutritionAnamneses(localList);

  // Sincronização automática e não bloqueante dos indicadores MIS no .BI
  if (currentUser && misInfo.total !== null) {
    import('./clinicalService')
      .then(m => m.syncNutritionMisIndicatorsToBI?.(currentUser?.uid || currentUser?.name || 'system-nutrition-mis-auto'))
      .catch(() => {});
  }

  return record;
}

export async function deleteNutritionAnamnese(id, currentUser = null) {
  if (!id) return false;
  const localList = getLocalNutritionAnamneses().filter(x => x.id !== id);
  setLocalNutritionAnamneses(localList);

  if (!USE_MOCK) {
    try {
      const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await deleteDoc(doc(db, 'multi_nutrition_anamnesis', id));
    } catch (err) {
      console.warn('Erro ao remover anamnese nutricional no Firestore:', err);
    }
  }

  if (currentUser) {
    import('./clinicalService')
      .then(m => m.syncNutritionMisIndicatorsToBI?.(currentUser?.uid || currentUser?.name || 'system-nutrition-mis-auto'))
      .catch(() => {});
  }
  return true;
}

export function exportNutritionAnamnesesToExcel(list, filename = 'Avaliacao_Nutricional_Pacientes.xlsx') {
  if (!list || list.length === 0) return;

  const rows = list.map((a, idx) => {
    const alertas = calcularAlertasNutricionais(a).map(al => al.rotulo).join('; ');
    const consumoArr = normalizeConsumoFrequente(a.consumoFrequente);
    const consumoStr = consumoArr.join(', ') + (a.consumoFrequenteOutro ? ` (${a.consumoFrequenteOutro})` : '');
    const intStr = (a.funcionamentoIntestinal || '') + (a.funcionamentoIntestinalOutro ? ` (${a.funcionamentoIntestinalOutro})` : '');

    const misInfo = calcularEscoreMis(a.misScores || {});
    const misScoreVal = misInfo.total !== null ? misInfo.total : (a.misTotal ?? '');
    return {
      'Nº': idx + 1,
      'Paciente': a.nomeCompleto || 'NÃO INFORMADO',
      'CPF': a.cpf || '',
      'Vínculo': (a.patientLinked || a.patientId) ? 'Vinculado' : 'Pendente',
      'Nascimento': a.dataNascimento || '',
      'Sexo': a.sexo || '',
      'Tempo Diálise': a.tempoDialise || '',
      'Telefone Principal': a.telefonePrincipal || '',
      'Telefone Secundário': a.telefoneSecundario || '',
      'Tratamento': a.tipoTratamento || '',
      'Turno': a.escalaTurno || '',
      'Sala': a.salaTratamento || '',
      'Peso Seco': a.pesoSeco || '',
      'Alteração Peso 3-6m': a.alteracaoPeso3a6m || '',
      'Peso Pré HD': a.pesoPreHd || '',
      'Peso Pós HD': a.pesoPosHd || '',
      'Altura': a.altura || '',
      'IMC': a.imc || '',
      'Classificação IMC': a.classificacaoImc || '',
      'Apetite': a.apetite || '',
      'Capacidade Funcional': a.capacidadeFuncional || '',
      'Mastigação': a.mastigacao || '',
      'Deglutição': a.degluticao || '',
      'Intestino': intStr,
      'Náuseas': a.nauseasVomitos || '',
      'Lesões': a.feridasLesoesPele || '',
      'Preparo Alimentação': a.responsavelPreparo || '',
      'Refeições Dia': a.numeroRefeicoesDia || '',
      'Bebidas Habituais': a.bebidasHabituais || '',
      'Líquidos mL Dia': a.consumoLiquidosMlDia || '',
      'Hábitos Relevantes': a.habitosAlimentaresRelevantes || '',
      'Consumo Frequente': consumoStr,
      'Albumina LIS': a.misLabAlbumina !== '' && a.misLabAlbumina !== undefined ? a.misLabAlbumina : '',
      'TIBC/CTLF LIS': a.misLabTibc !== '' && a.misLabTibc !== undefined ? a.misLabTibc : '',
      'MIS 1 (Peso)': a.misScores?.item1 ?? '',
      'MIS 2 (Ingestão)': a.misScores?.item2 ?? '',
      'MIS 3 (GI)': a.misScores?.item3 ?? '',
      'MIS 4 (Funcional)': a.misScores?.item4 ?? '',
      'MIS 5 (Comorbidades)': a.misScores?.item5 ?? '',
      'MIS 6 (Gordura)': a.misScores?.item6 ?? '',
      'MIS 7 (Muscular)': a.misScores?.item7 ?? '',
      'MIS 8 (IMC)': a.misScores?.item8 ?? '',
      'MIS 9 (Albumina)': a.misScores?.item9 ?? '',
      'MIS 10 (TIBC)': a.misScores?.item10 ?? '',
      'Escore MIS': misScoreVal,
      'Classificação MIS': misInfo.rotulo,
      'Alertas': alertas,
      'Conduta': a.condutaNutricional || '',
      'Responsável': `${a.responsavelTecnico || ''} ${a.crnResponsavel || ''}`.trim(),
      'Status': a.statusAcompanhamento || 'Triagem',
      'Origem': a.origemPreenchimento === 'paciente' ? 'Link Paciente' : 'Nutrição',
      'Data Registro': a.createdAt ? new Date(a.createdAt).toLocaleString('pt-BR') : ''
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Avaliação Nutricional');
  XLSX.writeFile(workbook, filename);
}

// -------------------------------------------------------------
// NUTRIÇÃO: FICHA DE ANAMNESE NUTRICIONAL – TRS (/trs)
// -------------------------------------------------------------

function getLocalNutritionTrsList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NUTRI_TRS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Erro ao ler fichas TRS locais:', e);
  }
  return [];
}

function setLocalNutritionTrsList(data) {
  try {
    localStorage.setItem(STORAGE_KEY_NUTRI_TRS, JSON.stringify(data));
  } catch (e) {
    console.warn('Erro ao salvar fichas TRS locais:', e);
  }
}

export async function lookupPatientByCpfNutritionTrsPublic(cpf) {
  const digits = cleanCpfDigits(cpf);
  if (digits.length !== 11) {
    return { found: false, patient: null, existingAnamnese: null, latestLab: null };
  }

  if (USE_MOCK) {
    try {
      const [patMod, labMod] = await Promise.all([
        import('../../data/allEnrichedPatients.json'),
        import('../../data/allPatientLabExams.json').catch(() => ({ default: [] }))
      ]);
      const list = patMod.default || patMod || [];
      const found = list.find(p => cleanCpfDigits(p.cpf) === digits);
      if (!found) return { found: false, patient: null, existingAnamnese: null, latestLab: null };
      const localList = getLocalNutritionTrsList();
      const existing = localList.find(a => a.patientId === found.id || cleanCpfDigits(a.cpf) === digits) || null;
      const labs = (labMod.default || labMod || []).filter(e =>
        e.patientId === found.id || cleanCpfDigits(e.cpf) === digits
      );
      const misLabs = extractLatestMisLabs(labs);
      const latestLab = (misLabs.albumin !== null || misLabs.ironBindingCapacity !== null) ? misLabs : null;
      return {
        found: true,
        patient: {
          id: found.id,
          name: found.name || '',
          cpf: formatCpf(digits),
          chartNumber: found.chartNumber || '',
          unitId: found.unitId || 'betim',
          birthDate: found.birthDate || '',
          gender: found.gender || found.sexo || '',
          admissionDate: found.admissionDate || '',
          dialysisFrequency: found.dialysisFrequency || '',
          phone: found.phone || '',
          phoneSecondary: found.phoneSecondary || '',
          address: found.address || '',
          neighborhood: found.neighborhood || '',
          city: found.city || '',
          room: found.room || '',
          shift: found.shift || '',
          dryWeight: found.dryWeight || found.pesoSeco || '',
          treatmentType: found.treatmentType || found.tipoTratamento || ''
        },
        existingAnamnese: existing,
        latestLab
      };
    } catch {
      return { found: false, patient: null, existingAnamnese: null, latestLab: null };
    }
  }

  const res = await fetch('https://us-central1-nexa-index.cloudfunctions.net/lookupPatientByCpfForNutritionTrs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { cpf: digits } })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `HTTP ${res.status}`);
  }
  return json?.result || { found: false, patient: null, existingAnamnese: null, latestLab: null };
}

export async function getNutritionTrsList(unitId = null) {
  if (USE_MOCK) {
    const all = getLocalNutritionTrsList();
    if (unitId && unitId !== 'all') {
      return all.filter(item => !item.unitId || item.unitId === unitId);
    }
    return all;
  }

  try {
    const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
    const db = getFirestore(app);
    let q = collection(db, 'multi_nutrition_trs');
    if (unitId && unitId !== 'all') {
      q = query(q, where('unitId', '==', unitId));
    }
    const snap = await getDocs(q);
    const docs = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    setLocalNutritionTrsList(docs);
    return docs;
  } catch (err) {
    console.warn('Firestore offline, utilizando cache local de fichas TRS:', err);
    const local = getLocalNutritionTrsList();
    return unitId && unitId !== 'all' ? local.filter(i => !i.unitId || i.unitId === unitId) : local;
  }
}

export async function getNutritionTrsByPatientId(patientId) {
  if (!patientId) return null;
  const list = await getNutritionTrsList();
  return list.find(item => item.patientId === patientId) || null;
}

export async function saveNutritionTrs(trsData, currentUser = null) {
  const now = new Date().toISOString();
  const cpfDigits = cleanCpfDigits(trsData.cpf || trsData.cpfDigits || '');
  const cpfFormatted = cpfDigits ? formatCpf(cpfDigits) : '';
  const linkedPatientId = String(trsData.patientId || '').trim();
  const id = trsData.id || (linkedPatientId ? `nut-trs-pat-${linkedPatientId}` : `nut-trs-${Date.now()}`);

  const record = {
    ...trsData,
    id,
    cpf: cpfFormatted,
    cpfDigits,
    sintomasGi: normalizeTrsArray(trsData.sintomasGi),
    estadoFisico: normalizeTrsArray(trsData.estadoFisico),
    comportamento: normalizeTrsArray(trsData.comportamento),
    usoSal: normalizeTrsArray(trsData.usoSal),
    recordatorio24h: normalizeRecordatorio24h(trsData.recordatorio24h),
    patientId: linkedPatientId,
    patientLinked: Boolean(trsData.patientLinked || linkedPatientId),
    unitId: trsData.unitId || 'betim',
    dataAvaliacao: trsData.dataAvaliacao || now.slice(0, 10),
    updatedAt: now,
    updatedBy: currentUser?.name || currentUser?.email || (trsData.origemPreenchimento === 'paciente' ? 'Portal Público (/trs)' : 'Sistema')
  };

  if (!trsData.createdAt) {
    record.createdAt = now;
  }

  if (!USE_MOCK) {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, 'multi_nutrition_trs', id), record, { merge: true });
  }

  const localList = getLocalNutritionTrsList();
  const existingIdx = localList.findIndex(x => x.id === id);
  if (existingIdx >= 0) {
    localList[existingIdx] = record;
  } else {
    localList.unshift(record);
  }
  setLocalNutritionTrsList(localList);

  return record;
}

export async function deleteNutritionTrs(id, currentUser = null) {
  if (!id) return false;
  const localList = getLocalNutritionTrsList().filter(x => x.id !== id);
  setLocalNutritionTrsList(localList);

  if (!USE_MOCK) {
    try {
      const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await deleteDoc(doc(db, 'multi_nutrition_trs', id));
    } catch (err) {
      console.warn('Erro ao remover ficha TRS no Firestore:', err);
    }
  }
  return true;
}

export function exportNutritionTrsToExcel(list, filename = 'Anamnese_Nutricional_TRS.xlsx') {
  if (!list || list.length === 0) return;

  const rows = list.map((a, idx) => {
    const alertas = calcularAlertasTrs(a).map(al => al.rotulo).join('; ');
    const rec = normalizeRecordatorio24h(a.recordatorio24h);
    const mealCols = {};
    for (const m of TRS_REFEICOES_24H) {
      const parts = [rec[m.key]?.alimento, rec[m.key]?.quantidade].filter(Boolean);
      mealCols[m.label] = parts.join(' — ');
    }

    return {
      'Nº': idx + 1,
      'Data': a.dataAvaliacao || '',
      'Paciente': a.nomeCompleto || 'NÃO INFORMADO',
      'CPF': a.cpf || '',
      'Vínculo': (a.patientLinked || a.patientId) ? 'Vinculado' : 'Pendente',
      'Idade': a.idade || '',
      'Sexo': a.sexo || '',
      'Cidade': a.cidade || '',
      'TRS': a.trsTipo || '',
      'Turno': a.turno || '',
      'Escala': a.escala || '',
      'Salão': a.salao || '',
      'Transferência': a.transferencia || '',
      'Comorbidades': a.comorbidades === 'Sim' ? `Sim (${a.comorbidadesQuais || ''})` : (a.comorbidades || ''),
      'Apetite': a.apetite || '',
      'Variação Apetite': a.apetiteVariacao || '',
      'Tempo / Causa': a.apetiteTempoCausa || '',
      'Mastigação/Deglutição': a.disturbiosMastigacaoDegluticao || '',
      'Sintomas GI': normalizeTrsArray(a.sintomasGi).join(', '),
      'Alergia': a.alergiaIntolerancia === 'Sim' ? `Sim (${a.alergiaQuais || ''})` : (a.alergiaIntolerancia || ''),
      'Intestino': a.intestino || '',
      'Diurese': a.diurese === 'Normal' && a.diurese24hMl ? `Normal (${a.diurese24hMl} mL)` : (a.diurese || ''),
      'Mora com': a.moraCom || '',
      'Prepara refeições': a.preparaRefeicoes || '',
      'Come fora': a.comeFora || '',
      'Atividade física': a.atividadeFisica === 'Sim' ? `Sim (${a.atividadeTipoFreq || ''})` : (a.atividadeFisica || ''),
      'Tabagismo': a.tabagismo === 'Sim' ? `Sim (${a.tabagismoQtd || ''})` : (a.tabagismo || ''),
      'Etilismo': a.etilismo === 'Sim' ? `Sim (${a.etilismoQualFreq || ''})` : (a.etilismo || ''),
      'Ingestão hídrica/dia': a.ingestaoHidricaDia || '',
      'Suplemento': a.suplementoModulo === 'Sim' ? `Sim (${a.suplementoQualQtd || ''})` : (a.suplementoModulo || ''),
      'Estado físico': normalizeTrsArray(a.estadoFisico).join(', '),
      'Edema': a.edema === 'Com' ? `Com (${a.edemaLocal || ''})` : (a.edema || ''),
      'Lesões/úlceras': a.lesoesUlceras === 'Sim' ? `Sim (${a.lesoesLocal || ''})` : (a.lesoesUlceras || ''),
      'Comportamento': normalizeTrsArray(a.comportamento).join(', '),
      'Mobilidade': a.mobilidade || '',
      'Observações físicas': a.observacoesFisico || '',
      ...mealCols,
      'Fim de semana': a.fimDeSemana || '',
      'Preferências': a.preferenciasAlimentares || '',
      'Sal': a.sal === 'Sim' ? `Sim (${a.salTipo || ''} / ${a.salQuantidade || ''})` : (a.sal || ''),
      'Uso do sal': normalizeTrsArray(a.usoSal).join(', '),
      'Temperos/ervas': a.temperosErvas === 'Sim' ? `Sim (${a.temperosQuais || ''})` : (a.temperosErvas || ''),
      'Alteração peso 6m': a.alteracaoPeso6m === 'Sim' ? `Sim (${a.alteracaoPesoCausa || ''})` : (a.alteracaoPeso6m || ''),
      'Peso seco': a.pesoSeco || '',
      'Peso pré-HD': a.pesoPreHd || '',
      'Peso pós-HD': a.pesoPosHd || '',
      'Altura': a.altura || '',
      'IMC': a.imc || '',
      'Classificação IMC': a.classificacaoImc || '',
      'Peso ideal': a.pesoIdeal || '',
      'CB': a.cb || '',
      'Ad%': a.adPercentual || '',
      'Classificação CB': a.cbClassificacao || '',
      'CP': a.cp || '',
      'GET (kcal/dia)': a.getKcalDia || '',
      'PTN (g/dia)': a.ptnGDia || '',
      'DN': a.dn || '',
      'Dieta prévia': a.dietaPrevia === 'Sim' ? `Sim (${a.dietaPreviaQual || ''})` : (a.dietaPrevia || ''),
      'Alertas': alertas,
      'Conduta': a.condutaNutricional || '',
      'Responsável': `${a.responsavelTecnico || ''} ${a.crnResponsavel || ''}`.trim(),
      'Status': a.statusAcompanhamento || 'Triagem',
      'Origem': a.origemPreenchimento === 'paciente' ? 'Link Paciente (/trs)' : 'Nutrição'
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Anamnese TRS');
  XLSX.writeFile(workbook, filename);
}

// -------------------------------------------------------------
// EXPORTAÇÃO EXCEL NATIVA (.xlsx)
// -------------------------------------------------------------

export function exportSocialAnamnesesToExcel(list, filename = 'Anamnese_Social_Pacientes.xlsx') {
  if (!list || list.length === 0) return;

  const rows = list.map((a, idx) => ({
    'Nº': idx + 1,
    'Paciente': a.nomeCompleto || 'NÃO INFORMADO',
    'CPF': a.cpf || '',
    'Vínculo': (a.patientLinked || a.patientId) ? 'Vinculado' : 'Pendente',
    'Nascimento': a.dataNascimento ? new Date(a.dataNascimento).toLocaleDateString('pt-BR') : '',
    'Telefone Principal': a.telefonePrincipal || '',
    'Telefone Secundário': a.telefoneSecundario || '',
    'Endereço': a.endereco || '',
    'Bairro': a.bairro || '',
    'Cidade': a.cidade || '',
    'UBS Referência': a.ubsReferencia || '',
    'Tratamento': a.tipoTratamento || '',
    'Escala e Turno': a.escalaTurno || '',
    'Sala': a.salaTratamento || '',
    'Estado Civil': a.estadoCivil || '',
    'Escolaridade': a.escolaridade || '',
    'Trabalha': a.trabalhaAtualmente || '',
    'Ajuda no Dia a Dia': a.ajudaAtividades || '',
    'Possui Cuidador': a.possuiCuidador || '',
    'Pessoa Apoio': a.pessoaApoio || '',
    'Moradores': a.pessoasResidencia || '',
    'Renda Familiar': a.rendaFamiliar || '',
    'Situação Moradia': a.situacaoMoradia || '',
    'Água Encanada': a.aguaEncanada || '',
    'Esgotamento Sanitário': a.esgotamentoSanitario || '',
    'Benefício Social': a.recebeBeneficio || '',
    'Contribuição INSS': a.contribuiuInss || '',
    'Meio Transporte': a.transporteTratamento || '',
    'Dificuldade Transporte': a.dificuldadeTransporte || '',
    'Renda Suficiente': a.rendaSuficiente || '',
    'Dificuldade Alimentos': a.dificuldadeAlimentos || '',
    'Risco Continuidade': a.dificuldadeTratamento || '',
    'Solicita Conversa': a.gostariaConversar || '',
    'Situação Importante': a.situacaoImportante || '',
    'Parecer Técnico': a.parecerTecnico || '',
    'Responsável CRESS': `${a.responsavelTecnico || ''} ${a.cressResponsavel || ''}`.trim(),
    'Status': a.statusAcompanhamento || 'Triagem',
    'Origem': a.origemPreenchimento === 'paciente' ? 'Link Paciente' : 'Serviço Social',
    'Data Registro': a.createdAt ? new Date(a.createdAt).toLocaleString('pt-BR') : ''
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Anamnese Social');
  XLSX.writeFile(workbook, filename);
}

// -------------------------------------------------------------
// FISIOTERAPIA (REABILITAÇÃO & MOTRICIDADE)
// -------------------------------------------------------------

export async function getPhysiotherapyRecords(unitId = null, period = null) {
  if (USE_MOCK && mockFirestore?.getPhysiotherapyRecords) {
    return mockFirestore.getPhysiotherapyRecords(unitId, period);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FISIO);
    let list = raw ? JSON.parse(raw) : (initialPhysiotherapyData || []);
    if (!raw || (Array.isArray(list) && (list.length === 787 || list.length !== (initialPhysiotherapyData?.length || 0)))) {
      list = initialPhysiotherapyData || [];
      localStorage.setItem(STORAGE_KEY_FISIO, JSON.stringify(initialPhysiotherapyData));
    }
    if (unitId && unitId !== 'all') {
      list = list.filter(x => !x.unitId || x.unitId === unitId);
    }
    if (period && period !== 'all') {
      list = list.filter(x => x.period === period);
    }
    return list;
  } catch (e) {
    console.warn('Erro ao carregar registros de fisioterapia:', e);
    return initialPhysiotherapyData || [];
  }
}

export async function savePhysiotherapyRecord(data, currentUser = null) {
  if (USE_MOCK && mockFirestore?.savePhysiotherapyRecord) {
    return mockFirestore.savePhysiotherapyRecord(data, currentUser);
  }
  const now = new Date().toISOString();
  const id = data.id || `fisio-${data.period || 'current'}-${Date.now()}`;
  const record = {
    ...data,
    id,
    updatedAt: now,
    profissionalResponsavel: data.profissionalResponsavel || currentUser?.name || 'CAMILA'
  };
  const list = await getPhysiotherapyRecords();
  const idx = list.findIndex(x => x.id === id);
  if (idx >= 0) list[idx] = record;
  else list.unshift(record);
  localStorage.setItem(STORAGE_KEY_FISIO, JSON.stringify(list));
  return record;
}

export async function deletePhysiotherapyRecord(id, currentUser = null) {
  if (USE_MOCK && mockFirestore?.deletePhysiotherapyRecord) {
    return mockFirestore.deletePhysiotherapyRecord(id);
  }
  const list = await getPhysiotherapyRecords();
  const filtered = list.filter(x => x.id !== id);
  localStorage.setItem(STORAGE_KEY_FISIO, JSON.stringify(filtered));
  return { success: true };
}

export function exportPhysiotherapyToExcel(list, filename = 'Quadro_Indicadores_Fisioterapia.xlsx') {
  if (!list || list.length === 0) return;

  const rows = list.map((r, idx) => ({
    'Nº': r.numero || idx + 1,
    'Tratamentos': r.tratamento || 'HD',
    'Paciente': r.patientName || 'NÃO INFORMADO',
    'Gênero': r.genero || 'M',
    'Sessões': r.sessoes ?? 0,
    'Turno': r.turno || '',
    'Salão': r.salao || '1',
    'BOM': r.estadoGeral === 'Bom' ? 'X' : '',
    'REGULAR': r.estadoGeral === 'Regular' ? 'X' : '',
    'Não aderente': r.aderente === false ? 'X' : '',
    'Aderente': r.aderente === true ? 'X' : '',
    'DOR': r.demandas?.dor ? 'X' : '',
    'MOBILIDADE': r.demandas?.mobilidade ? 'X' : '',
    'FRAQUEZA': r.demandas?.fraqueza ? 'X' : '',
    'INCAPACIDADE': r.demandas?.incapacidade ? 'X' : '',
    'Outros': r.demandas?.outros ? 'X' : '',
    'Busca ativa': r.buscaAtiva ? 'X' : '',
    'Demanda espontânea': r.demandaEspontanea ? 'X' : '',
    'Profissional': r.profissionalResponsavel || 'CAMILA',
    'Período': r.period || '',
    'Mês': r.monthName || ''
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Fisioterapia');
  XLSX.writeFile(workbook, filename);
}

// -------------------------------------------------------------
// PSICOLOGIA: AVALIAÇÃO E CONDUTA PSICOLÓGICA (/psicologia)
// -------------------------------------------------------------

function getLocalPsychologyAnamneses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PSY_ANAMNESE);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Erro ao ler anamneses psicológicas locais:', e);
  }
  return [];
}

function setLocalPsychologyAnamneses(data) {
  try {
    localStorage.setItem(STORAGE_KEY_PSY_ANAMNESE, JSON.stringify(data));
  } catch (e) {
    console.warn('Erro ao salvar anamneses psicológicas locais:', e);
  }
}

export async function lookupPatientByCpfPsychologyPublic(cpf) {
  const digits = cleanCpfDigits(cpf);
  if (digits.length !== 11) {
    return { found: false, patient: null, existingAnamnese: null };
  }

  if (USE_MOCK) {
    try {
      const mod = await import('../../data/allEnrichedPatients.json');
      const list = mod.default || mod || [];
      const found = list.find(p => cleanCpfDigits(p.cpf) === digits);
      if (!found) return { found: false, patient: null, existingAnamnese: null };
      const localList = getLocalPsychologyAnamneses();
      const existing = localList.find(a => a.patientId === found.id || cleanCpfDigits(a.cpf) === digits) || null;
      return {
        found: true,
        patient: {
          id: found.id,
          name: found.name || '',
          cpf: formatCpf(digits),
          chartNumber: found.chartNumber || '',
          unitId: found.unitId || 'betim',
          birthDate: found.birthDate || '',
          phone: found.phone || '',
          phoneSecondary: found.phoneSecondary || '',
          room: found.room || '',
          shift: found.shift || '',
          treatmentType: found.treatmentType || found.tipoTratamento || ''
        },
        existingAnamnese: existing
      };
    } catch {
      return { found: false, patient: null, existingAnamnese: null };
    }
  }

  const res = await fetch('https://us-central1-nexa-index.cloudfunctions.net/lookupPatientByCpfForPsychology', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { cpf: digits } })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `HTTP ${res.status}`);
  }
  return json?.result || { found: false, patient: null, existingAnamnese: null };
}

export async function getPsychologyAnamneses(unitId = null) {
  if (USE_MOCK) {
    const all = getLocalPsychologyAnamneses();
    if (unitId && unitId !== 'all') {
      return all.filter(item => !item.unitId || item.unitId === unitId);
    }
    return all;
  }

  try {
    const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
    const db = getFirestore(app);
    let q = collection(db, 'multi_psychology_anamnesis');
    if (unitId && unitId !== 'all') {
      q = query(q, where('unitId', '==', unitId));
    }
    const snap = await getDocs(q);
    const docs = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    setLocalPsychologyAnamneses(docs);
    return docs;
  } catch (err) {
    console.warn('Firestore offline, utilizando cache local de anamneses psicológicas:', err);
    const local = getLocalPsychologyAnamneses();
    return unitId && unitId !== 'all' ? local.filter(i => !i.unitId || i.unitId === unitId) : local;
  }
}

export async function getPsychologyAnamneseByPatientId(patientId) {
  if (!patientId) return null;
  const list = await getPsychologyAnamneses();
  return list.find(item => item.patientId === patientId) || null;
}

export async function savePsychologyAnamnese(anamneseData, currentUser = null) {
  const now = new Date().toISOString();
  const cpfDigits = cleanCpfDigits(anamneseData.cpf || anamneseData.cpfDigits || '');
  const cpfFormatted = cpfDigits ? formatCpf(cpfDigits) : '';
  const linkedPatientId = String(anamneseData.patientId || '').trim();
  const id = anamneseData.id || (linkedPatientId ? `psy-pat-${linkedPatientId}` : `psy-anam-${Date.now()}`);

  const record = {
    ...anamneseData,
    id,
    cpf: cpfFormatted,
    cpfDigits,
    significadoHemodialise: normalizeMultiChoiceArray(anamneseData.significadoHemodialise),
    dificuldadesTratamento: normalizeMultiChoiceArray(anamneseData.dificuldadesTratamento),
    patientId: linkedPatientId,
    patientLinked: Boolean(anamneseData.patientLinked || linkedPatientId),
    unitId: anamneseData.unitId || 'betim',
    updatedAt: now,
    updatedBy: currentUser?.name || currentUser?.email || (anamneseData.origemPreenchimento === 'paciente' ? 'Portal Público (/psicologia)' : 'Sistema')
  };

  if (!anamneseData.createdAt) {
    record.createdAt = now;
  }

  if (!USE_MOCK) {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, 'multi_psychology_anamnesis', id), record, { merge: true });
  }

  const localList = getLocalPsychologyAnamneses();
  const existingIdx = localList.findIndex(x => x.id === id);
  if (existingIdx >= 0) {
    localList[existingIdx] = record;
  } else {
    localList.unshift(record);
  }
  setLocalPsychologyAnamneses(localList);

  return record;
}

export async function deletePsychologyAnamnese(id, currentUser = null) {
  if (!id) return false;
  const localList = getLocalPsychologyAnamneses().filter(x => x.id !== id);
  setLocalPsychologyAnamneses(localList);

  if (!USE_MOCK) {
    try {
      const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await deleteDoc(doc(db, 'multi_psychology_anamnesis', id));
    } catch (err) {
      console.warn('Erro ao remover anamnese psicológica no Firestore:', err);
    }
  }
  return true;
}

export function exportPsychologyAnamnesesToExcel(list, filename = 'Avaliacao_Psicologica_Pacientes.xlsx') {
  if (!list || list.length === 0) return;

  const rows = list.map((a, idx) => {
    const alertas = calcularAlertasPsicologicos(a).map(al => al.rotulo).join('; ');
    const sigStr = normalizeMultiChoiceArray(a.significadoHemodialise).join(', ');
    const difStr = normalizeMultiChoiceArray(a.dificuldadesTratamento).join(', ');

    return {
      'Nº': idx + 1,
      'Paciente': a.nomeCompleto || 'NÃO INFORMADO',
      'CPF': a.cpf || '',
      'Vínculo': (a.patientLinked || a.patientId) ? 'Vinculado' : 'Pendente',
      'Nascimento': a.dataNascimento || '',
      'Telefone': a.telefonePrincipal || '',
      'Tratamento': a.tipoTratamento || '',
      'Turno': a.escalaTurno || '',
      'Últimas 2 Semanas': a.comoTemSeSentido || '',
      'Estado Emocional': a.estadoEmocionalAtual || '',
      'Sono': a.sono || '',
      'Afetou Autoestima': a.afetouAutoestima || '',
      'Ansiedade': a.ansiedadeFrequencia || '',
      'Significado HD': sigStr,
      'Mais Difícil': difStr,
      'Apoio Dia a Dia': a.apoioDiaADia || '',
      'Falta Apoio': a.faltaApoio || '',
      'Psicólogo Anterior': a.acompanhamentoPsicologoAnterior || '',
      'Psiquiatra Anterior': a.acompanhamentoPsiquiatraAnterior || '',
      'Medicações Humor/Sono': a.usaMedicacoesHumorSonoAnsiedade || '',
      'Álcool': a.usoBebidaAlcoolica || '',
      'Tabagismo': a.fuma || '',
      'Substância Ilícita': a.usoSubstanciaIlicita || '',
      'Solicitou Psicóloga': a.gostariaConversarPsicologa || '',
      'Assunto': a.assuntoConversaPsicologa || '',
      'Alertas': alertas,
      'Conduta': a.condutaPsicologica || '',
      'Responsável': `${a.responsavelTecnico || ''} ${a.crpResponsavel || ''}`.trim(),
      'Status': a.statusAcompanhamento || 'Triagem',
      'Origem': a.origemPreenchimento === 'paciente' ? 'Link Paciente' : 'Psicologia',
      'Data Registro': a.createdAt ? new Date(a.createdAt).toLocaleString('pt-BR') : ''
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Avaliação Psicológica');
  XLSX.writeFile(workbook, filename);
}

