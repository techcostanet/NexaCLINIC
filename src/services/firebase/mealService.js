import { app } from './config';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';

import {
  DEFAULT_PORTAL_UPDATE_FIELDS,
  sanitizePortalFieldIds
} from '../../utils/portalUpdateFieldsConfig';

const db = getFirestore(app);

const SETTINGS_DOC_ID = 'default';
const SETTINGS_COL = 'meal_settings';
const ORDERS_COL = 'meal_orders';
const PACKAGES_COL = 'meal_packages';
const EMPLOYEES_COL = 'employees';
const OUTSOURCED_COL = 'meal_outsourced';
const BANK_UPDATES_COL = 'employee_bank_updates';
const PORTAL_FIELDS_DOC = 'portal_update_fields';

export const MEAL_PACKAGE_SIZES = [15, 22, 26];

export const DEFAULT_MEAL_SETTINGS = {
  lunchCutoff: '09:30',          // Horário limite para pedir para HOJE (usado apenas se allowSameDay = true)
  advanceCutoff: '16:00',        // Horário limite na véspera para reservar AMANHÃ (padrão 16:00)
  allowSameDay: false,           // Padrão false: colaborador só pode pedir até as 16h para o próximo dia
  chargeMode: 'coparticipation', // 'coparticipation' | 'integral'
  employeeCost: 5.00,
  supplierCost: 18.00,
  packageMealPrice: 2.00,        // Valor unitário da refeição nos pacotes de vale refeição (R$ 2,00)
  requirePackage: true,          // Exige saldo de pacote liberado pelo RH para pedir almoço
  updatedAt: new Date().toISOString()
};

// ---------------------------------------------------------------------------
// CONFIGURAÇÕES DE REFEIÇÃO / MARMITAS
// ---------------------------------------------------------------------------
export async function getMealSettings() {
  try {
    const docRef = doc(db, SETTINGS_COL, SETTINGS_DOC_ID);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { ...DEFAULT_MEAL_SETTINGS, ...snap.data() };
    }
    // Inicializa configurações padrão se ainda não existirem
    await setDoc(docRef, DEFAULT_MEAL_SETTINGS);
    return DEFAULT_MEAL_SETTINGS;
  } catch (err) {
    console.warn('Erro ao carregar meal_settings do Firestore:', err);
    return DEFAULT_MEAL_SETTINGS;
  }
}

export async function updateMealSettings(newSettings) {
  const docRef = doc(db, SETTINGS_COL, SETTINGS_DOC_ID);
  const current = await getMealSettings();
  const data = {
    ...DEFAULT_MEAL_SETTINGS,
    ...current,
    ...newSettings,
    lunchCutoff: String(newSettings.lunchCutoff ?? current.lunchCutoff ?? '09:30').trim(),
    advanceCutoff: String(newSettings.advanceCutoff ?? current.advanceCutoff ?? '16:00').trim(),
    allowSameDay: typeof newSettings.allowSameDay === 'boolean'
      ? newSettings.allowSameDay
      : (current.allowSameDay === true),
    chargeMode: (newSettings.chargeMode ?? current.chargeMode) === 'integral' ? 'integral' : 'coparticipation',
    employeeCost: Number(newSettings.employeeCost ?? current.employeeCost ?? 5.00) || 0,
    supplierCost: Number(newSettings.supplierCost ?? current.supplierCost ?? 18.00) || 0,
    packageMealPrice: Number(newSettings.packageMealPrice ?? current.packageMealPrice ?? 2.00) || 0,
    requirePackage: typeof newSettings.requirePackage === 'boolean'
      ? newSettings.requirePackage
      : (current.requirePackage !== false),
    updatedAt: new Date().toISOString()
  };
  await setDoc(docRef, data, { merge: true });
  return data;
}

// ---------------------------------------------------------------------------
// CADASTRO E GESTÃO DE TERCEIRIZADOS (PORTAL E RH)
// ---------------------------------------------------------------------------
export async function registerOutsourcedWorker({ cpf, name, company = 'Terceirizado', unitId = 'all' }) {
  const cleanCpf = String(cpf || '').replace(/\D/g, '');
  if (!cleanCpf || cleanCpf.length !== 11) {
    throw new Error('CPF inválido. Informe os 11 dígitos do documento.');
  }
  const cleanName = String(name || '').trim();
  if (cleanName.length < 3) {
    throw new Error('Informe o nome completo.');
  }

  // Verifica se já existe no quadro de funcionários do RH
  const empSnap = await getDocs(collection(db, EMPLOYEES_COL));
  let existsInEmployees = false;
  empSnap.forEach((d) => {
    const empCpf = String(d.data().cpf || '').replace(/\D/g, '');
    if (empCpf === cleanCpf) existsInEmployees = true;
  });
  if (existsInEmployees) {
    throw new Error('Este CPF já possui cadastro de funcionário no RH. Acesse normalmente usando CPF e senha.');
  }

  // Verifica se já existe na coleção de terceirizados
  const outSnap = await getDocs(collection(db, OUTSOURCED_COL));
  let existsInOutsourced = false;
  outSnap.forEach((d) => {
    const outCpf = String(d.data().cpf || '').replace(/\D/g, '');
    if (outCpf === cleanCpf) existsInOutsourced = true;
  });
  if (existsInOutsourced) {
    throw new Error('Este CPF já está cadastrado como terceirizado. Faça login com seu CPF e os 4 primeiros dígitos como senha.');
  }

  const workerId = `out-${cleanCpf}`;
  const formattedCpf = `${cleanCpf.slice(0, 3)}.${cleanCpf.slice(3, 6)}.${cleanCpf.slice(6, 9)}-${cleanCpf.slice(9, 11)}`;
  const workerData = {
    id: workerId,
    name: cleanName.toUpperCase(),
    cpf: formattedCpf,
    cleanCpf,
    sector: String(company || 'Terceirizado').trim() || 'Terceirizado',
    role: 'Terceirizado',
    isOutsourced: true,
    status: 'Ativo',
    unitId: unitId || 'all',
    mealPassword: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await setDoc(doc(db, OUTSOURCED_COL, workerId), workerData);
  return workerData;
}

export async function getOutsourcedWorkers() {
  try {
    const snap = await getDocs(collection(db, OUTSOURCED_COL));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data(), isOutsourced: true }));
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  } catch (err) {
    console.error('Erro ao buscar terceirizados:', err);
    return [];
  }
}

export async function updateOutsourcedWorkerStatus(workerId, status) {
  await updateDoc(doc(db, OUTSOURCED_COL, workerId), {
    status,
    updatedAt: new Date().toISOString()
  });
  return { success: true };
}

export async function deleteOutsourcedWorker(workerId) {
  await deleteDoc(doc(db, OUTSOURCED_COL, workerId));
  return { success: true };
}

// ---------------------------------------------------------------------------
// AUTENTICAÇÃO E CONTROLE DE SENHA DO COLABORADOR / TERCEIRIZADO
// ---------------------------------------------------------------------------
export async function employeeMealLogin(rawCpf, password, options = {}) {
  const allowOutsourced = options?.allowOutsourced !== false;
  const rawDigits = String(rawCpf || '').replace(/\D/g, '');
  if (!rawDigits || rawDigits.length < 9 || rawDigits.length > 11) {
    return { success: false, error: 'CPF inválido. Digite os 11 números do documento.' };
  }
  const cleanCpf = rawDigits.padStart(11, '0');

  const cleanPass = String(password || '').trim();
  if (!cleanPass) {
    return { success: false, error: 'Digite sua senha de acesso.' };
  }

  try {
    const snap = await getDocs(collection(db, EMPLOYEES_COL));
    let matchedUser = null;
    let isOutsourced = false;

    snap.forEach((d) => {
      const data = d.data();
      const empDigits = String(data.cpf || '').replace(/\D/g, '');
      if (!empDigits) return;
      const empCpfClean = empDigits.length >= 9 && empDigits.length <= 11 ? empDigits.padStart(11, '0') : empDigits;
      if (empCpfClean === cleanCpf) {
        const candidate = { id: d.id, ...data };
        const candActive = candidate.status !== 'Inativo' && candidate.status !== 'inactive';
        const curActive = matchedUser && matchedUser.status !== 'Inativo' && matchedUser.status !== 'inactive';
        if (!matchedUser || (candActive && !curActive)) {
          matchedUser = candidate;
        }
      }
    });

    // Se não achou nos funcionários, busca nos terceirizados (quando permitido)
    if (!matchedUser && allowOutsourced) {
      const outSnap = await getDocs(collection(db, OUTSOURCED_COL));
      outSnap.forEach((d) => {
        const data = d.data();
        const outCpfClean = String(data.cleanCpf || data.cpf || '').replace(/\D/g, '');
        if (outCpfClean === cleanCpf) {
          matchedUser = { id: d.id, ...data };
          isOutsourced = true;
        }
      });
    }

    if (!matchedUser) {
      return {
        success: false,
        error: allowOutsourced
          ? 'Cadastro não encontrado. Se você é terceirizado, toque em "Cadastrar Terceirizado" para criar seu acesso.'
          : 'CPF não encontrado no cadastro de colaboradores ativos. Procure o RH.'
      };
    }

    if (matchedUser.status === 'Inativo' || matchedUser.status === 'inactive') {
      return { success: false, error: 'Cadastro inativo no RH. Procure o setor de Recursos Humanos.' };
    }

    // Regra de Senha:
    // Se possui mealPassword salvo, compara diretamente.
    // Se não possui, a senha padrão são os primeiros 4 dígitos do CPF!
    const expectedPassword = matchedUser.mealPassword
      ? String(matchedUser.mealPassword).trim()
      : cleanCpf.slice(0, 4);

    if (cleanPass !== expectedPassword) {
      return {
        success: false,
        error: 'Senha incorreta. A senha inicial padrão corresponde aos 4 primeiros dígitos do seu CPF.'
      };
    }

    const resolvedUnitId = String(matchedUser.unitId || '').trim().toLowerCase() || 'all';
    const resolvedUnit = matchedUser.unit || (resolvedUnitId === 'taguatinga' ? 'Taguatinga' : resolvedUnitId === 'betim' ? 'Betim' : '');
    const defaultUf = resolvedUnitId === 'taguatinga' ? 'DF' : (resolvedUnitId === 'betim' ? 'MG' : '');

    return {
      success: true,
      employee: {
        id: matchedUser.id,
        name: matchedUser.name,
        cpf: matchedUser.cpf || cleanCpf,
        sector: matchedUser.department || matchedUser.sector || (isOutsourced ? 'Terceirizado' : matchedUser.role || 'Geral'),
        role: matchedUser.role || (isOutsourced ? 'Terceirizado' : 'Colaborador'),
        unitId: resolvedUnitId,
        unit: resolvedUnit,
        isOutsourced,
        birthDate: matchedUser.birthDate || '',
        gender: matchedUser.gender || '',
        motherName: matchedUser.motherName || '',
        cns: matchedUser.cns || matchedUser.susCard || '',
        docType: matchedUser.docType || '',
        rg: matchedUser.rg || '',
        rgIssuer: matchedUser.rgIssuer || '',
        rgUf: matchedUser.rgUf || matchedUser.state || defaultUf,
        rgIssueDate: matchedUser.rgIssueDate || '',
        addressType: matchedUser.addressType || '0-RESIDENCIAL',
        cep: matchedUser.cep || '',
        streetType: matchedUser.streetType || '',
        address: matchedUser.address || '',
        rawAddress: matchedUser.rawAddress || '',
        addressNumber: matchedUser.addressNumber || '',
        addressComplement: matchedUser.addressComplement || '',
        neighborhood: matchedUser.neighborhood || '',
        city: matchedUser.city || '',
        state: matchedUser.state || defaultUf,
        phone: matchedUser.phone || '',
        email: matchedUser.email || '',
        cnhNumber: matchedUser.cnhNumber || '',
        bankAccountType: matchedUser.bankAccountType || '',
        bankName: matchedUser.bankName || '',
        bankAgency: matchedUser.bankAgency || '',
        bankAccount: matchedUser.bankAccount || '',
        pixKey: matchedUser.pixKey || '',
        bankUpdatedAt: matchedUser.bankUpdatedAt || '',
        salaryAccountConfirmed: Boolean(matchedUser.salaryAccountConfirmed),
        salaryAccountUpdatedAt: matchedUser.salaryAccountUpdatedAt || ''
      }
    };
  } catch (err) {
    console.error('Erro no login do Portal da Empresa:', err);
    return { success: false, error: 'Erro ao conectar ao servidor. Tente novamente.' };
  }
}

// Reseta a senha para o padrão (4 primeiros dígitos do CPF)
export async function resetEmployeeMealPassword(userId, isOutsourced = false) {
  try {
    const col = (isOutsourced || String(userId).startsWith('out-')) ? OUTSOURCED_COL : EMPLOYEES_COL;
    const docRef = doc(db, col, userId);
    await updateDoc(docRef, {
      mealPassword: null,
      mealPasswordResetAt: new Date().toISOString()
    });
    return { success: true };
  } catch (err) {
    console.error('Erro ao resetar senha:', err);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// GESTÃO DE PEDIDOS E RESERVAS DE MARMITAS (EXCLUSIVO ALMOÇO)
// ---------------------------------------------------------------------------

// Verifica se o horário atual ultrapassou o horário limite (HH:mm)
export function isTimeCutoffPassed(cutoffTimeStr) {
  if (!cutoffTimeStr) return false;
  const now = new Date();
  const [cutHours, cutMinutes] = cutoffTimeStr.split(':').map(v => parseInt(v, 10));
  if (isNaN(cutHours) || isNaN(cutMinutes)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const limitMinutes = cutHours * 60 + cutMinutes;

  return currentMinutes > limitMinutes;
}

export async function createMealOrder({ employee, targetDate }) {
  const settings = await getMealSettings();
  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();
  const orderDate = targetDate || todayStr;

  if (orderDate < todayStr) {
    throw new Error('Não é possível solicitar refeições para datas passadas.');
  }

  // Se o pedido for para hoje, valida se pedidos no próprio dia estão liberados e o horário de corte
  if (orderDate === todayStr) {
    if (!settings.allowSameDay) {
      throw new Error(`Pedidos para o próprio dia estão desativados. A reserva para o dia seguinte deve ser feita até as ${settings.advanceCutoff || '16:00'} da véspera.`);
    }
    if (isTimeCutoffPassed(settings.lunchCutoff || '09:30')) {
      throw new Error(`Horário limite para solicitar almoço para hoje encerrou às ${settings.lunchCutoff || '09:30'}.`);
    }
  }

  // Se o pedido for reserva para amanhã, valida o horário de corte da véspera (padrão 16:00)
  if (orderDate === tomorrowStr) {
    if (isTimeCutoffPassed(settings.advanceCutoff || '16:00')) {
      throw new Error(`Horário limite para reservar o almoço de amanhã encerrou hoje às ${settings.advanceCutoff || '16:00'}.`);
    }
  }

  // Verifica se já existe pedido ativo para o mesmo funcionário na mesma data
  const q = query(
    collection(db, ORDERS_COL),
    where('employeeId', '==', employee.id),
    where('date', '==', orderDate)
  );

  const existingSnap = await getDocs(q);
  const activeExisting = existingSnap.docs
    .map(d => d.data())
    .find(o => o.status !== 'cancelado');

  if (activeExisting) {
    throw new Error(`Você já possui um pedido de almoço registrado para esta data.`);
  }

  // Verifica saldo de pacote de vale refeição aceito do usuário
  const empPackages = await getEmployeeMealPackages(employee.id);
  const activePkg = empPackages
    .filter(p => p.status === 'ativo' && (Number(p.remainingMeals) || 0) > 0 && (!p.acceptanceStatus || p.acceptanceStatus === 'aceito'))
    .sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime())[0];

  if (!activePkg && settings.requirePackage !== false) {
    const hasPendingAcceptance = empPackages.some(p => p.status === 'ativo' && p.acceptanceStatus === 'pendente');
    if (hasPendingAcceptance) {
      throw new Error('Você possui um pacote liberado pelo RH aguardando sua conferência e assinatura digital. Assine o aceite antes de pedir o almoço.');
    }
    throw new Error('Você não possui saldo de refeições disponível. Procure o RH para liberar um pacote de vale refeição.');
  }

  // Define os valores conforme o modo de cobrança configurado
  const supplierCost = Number(settings.supplierCost) || 0;
  let discountValue = settings.chargeMode === 'integral'
    ? supplierCost
    : (Number(settings.employeeCost) || 0);
  let paymentSource = 'avulso';
  let packageId = null;
  let packageUnitPrice = null;

  if (activePkg) {
    paymentSource = 'pacote';
    packageId = activePkg.id;
    packageUnitPrice = Number(activePkg.unitPrice) || 0;
    discountValue = 0; // Já cobrado na liberação do pacote em folha

    const newUsed = (Number(activePkg.usedMeals) || 0) + 1;
    const newRemaining = Math.max(0, (Number(activePkg.remainingMeals) || 0) - 1);
    await updateDoc(doc(db, PACKAGES_COL, activePkg.id), {
      usedMeals: newUsed,
      remainingMeals: newRemaining,
      status: newRemaining === 0 ? 'concluido' : 'ativo',
      updatedAt: new Date().toISOString()
    });
  }

  const orderId = `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const orderData = {
    id: orderId,
    employeeId: employee.id,
    employeeName: employee.name,
    employeeCpf: employee.cpf || '',
    sector: employee.sector || 'Geral',
    unitId: employee.unitId || 'all',
    isOutsourced: Boolean(employee.isOutsourced || String(employee.id).startsWith('out-')),
    date: orderDate,
    mealType: 'almoco',
    status: 'solicitado', // 'solicitado' | 'entregue' | 'cancelado'
    price: supplierCost,
    discountValue,
    paymentSource,
    packageId,
    packageUnitPrice,
    chargeMode: settings.chargeMode,
    requestedAt: new Date().toISOString()
  };

  await setDoc(doc(db, ORDERS_COL, orderId), orderData);
  return orderData;
}

export async function cancelMealOrder(orderId, employeeId) {
  const orderRef = doc(db, ORDERS_COL, orderId);
  const snap = await getDoc(orderRef);
  if (!snap.exists()) {
    throw new Error('Pedido não localizado.');
  }

  const order = snap.data();
  if (employeeId) {
    throw new Error('Não é possível cancelar depois de confirmada a reserva.');
  }

  const settings = await getMealSettings();
  const todayStr = getTodayDateStr();
  const tomorrowStr = getTomorrowDateStr();

  if (order.date === todayStr) {
    if (!settings.allowSameDay) {
      throw new Error(`Cancelamentos para hoje encerraram às ${settings.advanceCutoff || '16:00'} de ontem.`);
    }
    if (isTimeCutoffPassed(settings.lunchCutoff || '09:30')) {
      throw new Error(`Cancelamento encerrado para o almoço de hoje após o horário de corte (${settings.lunchCutoff || '09:30'}).`);
    }
  } else if (order.date === tomorrowStr) {
    if (isTimeCutoffPassed(settings.advanceCutoff || '16:00')) {
      throw new Error(`Cancelamento da reserva de amanhã encerrado após as ${settings.advanceCutoff || '16:00'}.`);
    }
  }

  if (order.status === 'entregue') {
    throw new Error('Não é possível cancelar uma refeição que já foi entregue.');
  }

  if (order.status === 'cancelado') {
    throw new Error('Este pedido já foi cancelado.');
  }

  // Estorna 1 refeição para o pacote caso o pedido tenha utilizado saldo de pacote
  if (order.paymentSource === 'pacote' && order.packageId) {
    try {
      const pkgRef = doc(db, PACKAGES_COL, order.packageId);
      const pkgSnap = await getDoc(pkgRef);
      if (pkgSnap.exists()) {
        const pkg = pkgSnap.data();
        if (pkg.status !== 'cancelado') {
          const newUsed = Math.max(0, (Number(pkg.usedMeals) || 0) - 1);
          const newRemaining = Math.min(Number(pkg.quantity) || 999, (Number(pkg.remainingMeals) || 0) + 1);
          await updateDoc(pkgRef, {
            usedMeals: newUsed,
            remainingMeals: newRemaining,
            status: newRemaining > 0 ? 'ativo' : 'concluido',
            updatedAt: new Date().toISOString()
          });
        }
      }
    } catch (pkgErr) {
      console.warn('Erro ao estornar refeição para o pacote:', pkgErr);
    }
  }

  await updateDoc(orderRef, {
    status: 'cancelado',
    cancelledAt: new Date().toISOString()
  });

  return { success: true };
}

export async function updateMealOrderStatus(orderId, newStatus) {
  const orderRef = doc(db, ORDERS_COL, orderId);
  const updatePayload = {
    status: newStatus,
    updatedAt: new Date().toISOString()
  };
  if (newStatus === 'entregue') {
    updatePayload.deliveredAt = new Date().toISOString();
  }
  await updateDoc(orderRef, updatePayload);
  return { success: true };
}

export async function deleteMealOrder(orderId) {
  await deleteDoc(doc(db, ORDERS_COL, orderId));
  return { success: true };
}

// Histórico de pedidos do colaborador logado
export async function getEmployeeOrders(employeeId) {
  try {
    const q = query(
      collection(db, ORDERS_COL),
      where('employeeId', '==', employeeId)
    );
    const snap = await getDocs(q);
    const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return orders.sort((a, b) => new Date(b.date || b.requestedAt).getTime() - new Date(a.date || a.requestedAt).getTime());
  } catch (err) {
    console.error('Erro ao buscar pedidos do funcionário:', err);
    return [];
  }
}

// Inscrição em tempo real para os pedidos de uma data específica (Painel da Nutrição)
export function subscribeDateMealOrders(dateStr, callback) {
  const q = query(
    collection(db, ORDERS_COL),
    where('date', '==', dateStr)
  );

  return onSnapshot(q, (snap) => {
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (a.employeeName || '').localeCompare(b.employeeName || ''));
    callback(list);
  }, (err) => {
    console.error('Erro no listener de pedidos de marmitas:', err);
    callback([]);
  });
}

// ---------------------------------------------------------------------------
// PACOTES DE VALE REFEIÇÃO (LIBERAÇÃO PELO RH / DESCONTO EM FOLHA)
// ---------------------------------------------------------------------------
export async function createMealPackage({ employee, quantity, referenceMonth, createdBy, notes = '' }) {
  if (!employee || !employee.id) {
    throw new Error('Selecione um colaborador válido.');
  }
  const qty = Number(quantity);
  if (!qty || qty <= 0) {
    throw new Error('Selecione um pacote de refeições válido.');
  }

  const settings = await getMealSettings();
  const unitPrice = Number(settings.packageMealPrice ?? 2.00);
  const totalValue = Number((qty * unitPrice).toFixed(2));
  const refMonth = referenceMonth || getTodayDateStr().slice(0, 7);

  const pkgId = `pkg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const isOutsourced = Boolean(employee.isOutsourced || String(employee.id).startsWith('out-'));
  const pkgData = {
    id: pkgId,
    employeeId: employee.id,
    employeeName: employee.name || 'Colaborador',
    employeeCpf: employee.cpf || '',
    sector: employee.sector || employee.role || 'Geral',
    unitId: employee.unitId || 'all',
    isOutsourced,
    employeeType: isOutsourced ? 'Terceirizado' : 'Funcionário',
    quantity: qty,
    usedMeals: 0,
    remainingMeals: qty,
    unitPrice,
    totalValue,
    referenceMonth: refMonth,
    status: 'ativo', // 'ativo' | 'concluido' | 'cancelado'
    acceptanceStatus: 'pendente', // 'pendente' | 'aceito' | 'recusado'
    acceptedAt: null,
    signatureDataUrl: null,
    rejectionReason: null,
    createdBy: createdBy || 'RH',
    notes: String(notes || '').trim(),
    createdAt: new Date().toISOString()
  };

  await setDoc(doc(db, PACKAGES_COL, pkgId), pkgData);
  return pkgData;
}

export async function acceptMealPackage(packageId, signatureDataUrl) {
  if (!packageId) throw new Error('Pacote não informado.');
  if (!signatureDataUrl) throw new Error('Assinatura obrigatória para confirmar o aceite.');

  const pkgRef = doc(db, PACKAGES_COL, packageId);
  const snap = await getDoc(pkgRef);
  if (!snap.exists()) throw new Error('Pacote não localizado.');

  const nowIso = new Date().toISOString();
  await updateDoc(pkgRef, {
    acceptanceStatus: 'aceito',
    acceptedAt: nowIso,
    signatureDataUrl,
    rejectionReason: null,
    updatedAt: nowIso
  });

  return { success: true, acceptedAt: nowIso };
}

export async function rejectMealPackage(packageId, reason = '') {
  if (!packageId) throw new Error('Pacote não informado.');
  const pkgRef = doc(db, PACKAGES_COL, packageId);
  const nowIso = new Date().toISOString();
  await updateDoc(pkgRef, {
    acceptanceStatus: 'recusado',
    rejectedAt: nowIso,
    rejectionReason: String(reason || '').trim() || 'Divergência reportada pelo usuário no portal',
    updatedAt: nowIso
  });
  return { success: true };
}

export async function getMealPackages(yearMonthStr = null) {
  try {
    const snap = await getDocs(collection(db, PACKAGES_COL));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (yearMonthStr && yearMonthStr !== 'all') {
      list = list.filter(p => String(p.referenceMonth || String(p.createdAt || '').slice(0, 7)) === yearMonthStr);
    }
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  } catch (err) {
    console.error('Erro ao buscar pacotes de vale refeição:', err);
    return [];
  }
}

export async function getEmployeeMealPackages(employeeId) {
  if (!employeeId) return [];
  try {
    const q = query(
      collection(db, PACKAGES_COL),
      where('employeeId', '==', employeeId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.status !== 'cancelado')
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  } catch (err) {
    console.error('Erro ao buscar pacotes do colaborador:', err);
    return [];
  }
}

export async function cancelMealPackage(packageId) {
  const pkgRef = doc(db, PACKAGES_COL, packageId);
  const snap = await getDoc(pkgRef);
  if (!snap.exists()) {
    throw new Error('Pacote não encontrado.');
  }
  const pkg = snap.data();
  if ((Number(pkg.usedMeals) || 0) > 0) {
    throw new Error('Não é possível cancelar um pacote que já possui refeições consumidas.');
  }
  await updateDoc(pkgRef, {
    status: 'cancelado',
    cancelledAt: new Date().toISOString()
  });
  return { success: true };
}

// Relatório mensal consolidado para o RH (Desconto em Folha: Pacotes + Avulsos)
export async function getMonthlyMealSummary(yearMonthStr) {
  try {
    const [ordersSnap, packagesList] = await Promise.all([
      getDocs(collection(db, ORDERS_COL)),
      getMealPackages(yearMonthStr)
    ]);

    const allOrders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const filteredOrders = allOrders.filter(o => {
      if (o.status === 'cancelado') return false;
      const orderDate = String(o.date || '');
      return orderDate.startsWith(yearMonthStr);
    });

    const activePackages = packagesList.filter(p => p.status !== 'cancelado');

    // Agrupamento por Colaborador
    const map = {};
    const ensureEntry = (item) => {
      const empId = item.employeeId || item.employeeCpf || 'desconhecido';
      const isOutsourced = Boolean(item.isOutsourced || String(empId).startsWith('out-'));
      if (!map[empId]) {
        map[empId] = {
          employeeId: item.employeeId,
          employeeName: item.employeeName || 'Colaborador',
          employeeCpf: item.employeeCpf || '',
          sector: item.sector || (isOutsourced ? 'Terceirizado' : 'Geral'),
          unitId: item.unitId || 'all',
          isOutsourced,
          employeeType: isOutsourced ? 'Terceirizado' : 'Funcionário',
          totalOrders: 0,
          totalDiscount: 0,
          totalCost: 0,
          totalPackages: 0,
          packageMealsBought: 0,
          packageDiscount: 0,
          orders: [],
          packages: []
        };
      }
      return map[empId];
    };

    filteredOrders.forEach(o => {
      const entry = ensureEntry(o);
      entry.totalOrders += 1;
      entry.totalDiscount += Number(o.discountValue) || 0;
      entry.totalCost += Number(o.price) || 0;
      entry.orders.push(o);
    });

    activePackages.forEach(p => {
      const entry = ensureEntry(p);
      entry.totalPackages += 1;
      entry.packageMealsBought += Number(p.quantity) || 0;
      entry.packageDiscount += Number(p.totalValue) || 0;
      entry.totalDiscount += Number(p.totalValue) || 0;
      entry.packages.push(p);
    });

    return Object.values(map).sort((a, b) => a.employeeName.localeCompare(b.employeeName));
  } catch (err) {
    console.error('Erro ao gerar resumo mensal de marmitas para o RH:', err);
    return [];
  }
}

export function getTodayDateStr() {
  const d = new Date();
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTomorrowDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

let _pabloAdrianMealCleanupPromise = null;

/**
 * Limpeza idempotente única dos testes de marmita (pedidos e pacotes) de Pablo e Adrian
 * tanto para o módulo .MULTI (Nutrição > Marmitas) quanto para o .RH (Descontos/Pacotes).
 */
export async function cleanupMealTestOrdersPabloAdrianV1() {
  if (_pabloAdrianMealCleanupPromise) return _pabloAdrianMealCleanupPromise;

  _pabloAdrianMealCleanupPromise = (async () => {
    try {
      const sentinelRef = doc(db, 'settings', 'meal_cleanup_pablo_adrian_v1');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists()) {
        return { alreadySynced: true };
      }

      const norm = (v) =>
        String(v || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim();

      const isTargetTestPerson = (name) => {
        const n = norm(name);
        if (!n) return false;
        return /\bpablo\b/.test(n) || /\badrian\b/.test(n);
      };

      let deletedOrders = 0;
      let deletedPackages = 0;

      const ordersSnap = await getDocs(collection(db, ORDERS_COL));
      for (const oDoc of ordersSnap.docs) {
        const data = oDoc.data();
        if (isTargetTestPerson(data?.employeeName)) {
          await deleteDoc(doc(db, ORDERS_COL, oDoc.id));
          deletedOrders++;
        }
      }

      const pkgsSnap = await getDocs(collection(db, PACKAGES_COL));
      for (const pDoc of pkgsSnap.docs) {
        const data = pDoc.data();
        if (isTargetTestPerson(data?.employeeName)) {
          await deleteDoc(doc(db, PACKAGES_COL, pDoc.id));
          deletedPackages++;
        }
      }

      await setDoc(sentinelRef, {
        completedAt: new Date().toISOString(),
        deletedOrders,
        deletedPackages
      });

      return { alreadySynced: false, deletedOrders, deletedPackages };
    } catch (err) {
      console.warn('Erro na limpeza de testes de marmita (Pablo e Adrian):', err);
      return { error: err.message };
    } finally {
      _pabloAdrianMealCleanupPromise = null;
    }
  })();

  return _pabloAdrianMealCleanupPromise;
}

// ---------------------------------------------------------------------------
// ATUALIZAÇÃO CADASTRAL DE DADOS BANCÁRIOS VIA PORTAL DA EMPRESA
// ---------------------------------------------------------------------------
export async function getEmployeeBankUpdate(employeeId) {
  if (!employeeId) return null;
  try {
    const snap = await getDoc(doc(db, BANK_UPDATES_COL, employeeId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    console.warn('Erro ao buscar dados bancários atualizados:', err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// CONFIGURAÇÃO DE CAMPOS DE ATUALIZAÇÃO DO PORTAL (MULTI-UNIDADE)
// ---------------------------------------------------------------------------
export async function getPortalUpdateFieldsConfig() {
  try {
    const snap = await getDoc(doc(db, 'settings', PORTAL_FIELDS_DOC));
    if (!snap.exists()) {
      return { defaultFields: [...DEFAULT_PORTAL_UPDATE_FIELDS], byUnit: {} };
    }
    const data = snap.data() || {};
    const byUnit = {};
    if (data.byUnit && typeof data.byUnit === 'object') {
      Object.entries(data.byUnit).forEach(([k, v]) => {
        if (Array.isArray(v)) byUnit[String(k).toLowerCase()] = sanitizePortalFieldIds(v);
      });
    }
    return {
      defaultFields: Array.isArray(data.defaultFields)
        ? sanitizePortalFieldIds(data.defaultFields)
        : [...DEFAULT_PORTAL_UPDATE_FIELDS],
      byUnit,
      updatedAt: data.updatedAt || '',
      updatedBy: data.updatedBy || ''
    };
  } catch (err) {
    console.warn('Erro ao buscar configuração de campos do portal:', err);
    return { defaultFields: [...DEFAULT_PORTAL_UPDATE_FIELDS], byUnit: {} };
  }
}

export async function savePortalUpdateFieldsConfig({ defaultFields, byUnit = {}, updatedBy = 'RH' }) {
  const cleanByUnit = {};
  if (byUnit && typeof byUnit === 'object') {
    Object.entries(byUnit).forEach(([k, v]) => {
      if (Array.isArray(v)) cleanByUnit[String(k).toLowerCase()] = sanitizePortalFieldIds(v);
    });
  }
  const payload = {
    defaultFields: sanitizePortalFieldIds(defaultFields),
    byUnit: cleanByUnit,
    updatedBy: String(updatedBy || 'RH').trim(),
    updatedAt: new Date().toISOString()
  };
  await setDoc(doc(db, 'settings', PORTAL_FIELDS_DOC), payload);
  return payload;
}

export async function saveEmployeeBankUpdate({
  employeeId,
  employeeName,
  cpf,
  sector,
  unitId,
  unit,
  enabledFields,
  birthDate,
  gender,
  motherName,
  cns,
  docType,
  rg,
  rgIssuer,
  rgUf,
  rgIssueDate,
  addressType,
  cep,
  streetType,
  address,
  addressNumber,
  addressComplement,
  neighborhood,
  city,
  state,
  phoneDdd,
  phoneMobile,
  email,
  bankAccountType,
  bankName,
  bankAgency,
  bankAccount,
  pixKey
}) {
  if (!employeeId) {
    throw new Error('Colaborador não identificado.');
  }

  const activeList = Array.isArray(enabledFields)
    ? sanitizePortalFieldIds(enabledFields)
    : [...DEFAULT_PORTAL_UPDATE_FIELDS];
  const has = (fieldId) => activeList.includes(fieldId);

  if (activeList.length === 0) {
    throw new Error('Nenhum campo de atualização está habilitado no momento.');
  }

  const nowIso = new Date().toISOString();
  const payload = {
    employeeId,
    employeeName: String(employeeName || '').trim(),
    cpf: String(cpf || '').trim(),
    sector: String(sector || '').trim(),
    ...(unitId ? { unitId: String(unitId).trim().toLowerCase() } : {}),
    ...(unit ? { unit: String(unit).trim() } : {}),
    updatedFields: activeList,
    salaryAccountComplete: true,
    salaryAccountConfirmed: true,
    salaryAccountUpdatedAt: nowIso,
    updatedAt: nowIso
  };

  // Pessoais
  if (has('birthDate')) {
    const cleanBirth = String(birthDate || '').trim();
    if (!cleanBirth) throw new Error('Informe a data de nascimento.');
    payload.birthDate = cleanBirth;
  }
  if (has('gender')) {
    const cleanGender = String(gender || '').trim();
    if (!cleanGender) throw new Error('Selecione o gênero.');
    payload.gender = cleanGender;
  }
  if (has('motherName')) {
    const cleanMother = String(motherName || '').trim();
    if (!cleanMother) throw new Error('Informe o nome da mãe.');
    payload.motherName = cleanMother;
  }
  if (has('cns')) {
    const cleanCns = String(cns || '').replace(/\D/g, '').slice(0, 15);
    if (!cleanCns) throw new Error('Informe o número do CNS.');
    payload.cns = cleanCns;
  }

  // Documento
  if (has('docType')) {
    payload.docType = String(docType || '1-CARTEIRA DE IDENTIDADE').trim();
  }
  if (has('rg')) {
    const cleanRg = String(rg || '').trim();
    if (!cleanRg) throw new Error('Informe o número do documento.');
    payload.rg = cleanRg;
  }
  if (has('rgIssuer')) {
    const cleanRgIssuer = String(rgIssuer || '').toUpperCase().trim();
    if (!cleanRgIssuer) throw new Error('Informe o órgão expedidor.');
    payload.rgIssuer = cleanRgIssuer;
  }
  if (has('rgUf')) {
    const cleanRgUf = String(rgUf || '').toUpperCase().trim().slice(0, 2);
    if (cleanRgUf.length !== 2) throw new Error('Selecione a UF de expedição do documento.');
    payload.rgUf = cleanRgUf;
  }
  if (has('rgIssueDate')) {
    const cleanRgIssueDate = String(rgIssueDate || '').trim();
    if (!cleanRgIssueDate) throw new Error('Informe a data de emissão do documento.');
    payload.rgIssueDate = cleanRgIssueDate;
  }

  // Endereço
  if (has('addressType')) {
    payload.addressType = String(addressType || '0-RESIDENCIAL').trim();
  }
  if (has('cep')) {
    const cleanCep = String(cep || '').replace(/\D/g, '').slice(0, 8);
    if (cleanCep.length !== 8) throw new Error('Informe um CEP válido com 8 dígitos.');
    payload.cep = cleanCep;
  }
  if (has('streetType')) {
    const cleanStreetType = String(streetType || '').trim();
    if (!cleanStreetType) throw new Error('Selecione o tipo de logradouro.');
    payload.streetType = cleanStreetType;
  }
  if (has('address')) {
    const cleanAddress = String(address || '').trim();
    if (!cleanAddress) throw new Error('Informe o endereço.');
    payload.address = cleanAddress;
  }
  if (has('addressNumber')) {
    const cleanAddressNumber = String(addressNumber || '').trim();
    if (!cleanAddressNumber) throw new Error('Informe o número do endereço.');
    payload.addressNumber = cleanAddressNumber;
  }
  if (has('addressComplement')) {
    const cleanAddressComplement = String(addressComplement || '').trim();
    if (!cleanAddressComplement) throw new Error('Informe o complemento (ex: Casa, Apto ou Sem complemento).');
    payload.addressComplement = cleanAddressComplement;
  }
  if (has('neighborhood')) {
    const cleanNeighborhood = String(neighborhood || '').trim();
    if (!cleanNeighborhood) throw new Error('Informe o bairro.');
    payload.neighborhood = cleanNeighborhood;
  }
  if (has('city')) {
    const cleanCity = String(city || '').trim();
    if (!cleanCity) throw new Error('Informe a cidade.');
    payload.city = cleanCity;
  }
  if (has('state')) {
    const cleanState = String(state || '').toUpperCase().trim().slice(0, 2);
    if (cleanState.length !== 2) throw new Error('Selecione o estado.');
    payload.state = cleanState;
  }

  // Contato
  if (has('phone')) {
    const cleanDdd = String(phoneDdd || '').replace(/\D/g, '').slice(0, 2);
    const cleanMobile = String(phoneMobile || '').replace(/\D/g, '').slice(0, 9);
    if (cleanDdd.length !== 2) throw new Error('Informe o DDD com 2 dígitos.');
    if (cleanMobile.length < 8 || cleanMobile.length > 9) throw new Error('Informe o celular com 8 ou 9 dígitos.');
    payload.phoneDdd = cleanDdd;
    payload.phoneMobile = cleanMobile;
    payload.phone = `(${cleanDdd}) ${cleanMobile}`;
  }
  if (has('email')) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) throw new Error('Informe um e-mail válido.');
    payload.email = cleanEmail;
  }

  // Bancários
  if (has('bankAccountType')) {
    if (bankAccountType !== 'Corrente' && bankAccountType !== 'Poupança') {
      throw new Error('Selecione o tipo de conta (Corrente ou Poupança).');
    }
    payload.bankAccountType = bankAccountType;
  }
  if (has('bankName')) {
    const cleanBank = String(bankName || '').trim();
    if (!cleanBank) throw new Error('Informe o banco.');
    payload.bankName = cleanBank;
  }
  if (has('bankAgency')) {
    const cleanAgency = String(bankAgency || '').trim();
    if (!cleanAgency) throw new Error('Informe a agência.');
    payload.bankAgency = cleanAgency;
  }
  if (has('bankAccount')) {
    const cleanAccount = String(bankAccount || '').trim();
    if (!cleanAccount) throw new Error('Informe o número da conta.');
    payload.bankAccount = cleanAccount;
  }
  if (has('pixKey')) {
    const cleanPix = String(pixKey || '').trim();
    if (!cleanPix) throw new Error('Informe a chave PIX.');
    payload.pixKey = cleanPix;
  }

  await setDoc(doc(db, BANK_UPDATES_COL, employeeId), payload, { merge: true });
  return { success: true, data: payload };
}

export async function getAllEmployeeBankUpdates() {
  try {
    const snap = await getDocs(collection(db, BANK_UPDATES_COL));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('Erro ao listar atualizações bancárias do portal:', err);
    return [];
  }
}
