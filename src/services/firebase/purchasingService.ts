import { app } from './config';
import { USE_MOCK } from './mockDb';
import { uploadFileToStorage } from './storageService';

export interface QuotedItem {
  id: string;
  productId?: string;
  productName: string;
  quantity: number;
  unit: string;
  specification?: string;
  lastPricePaid?: number;
}

export interface InvitedSupplier {
  supplierId?: string;
  name: string;
  tradeName?: string;
  cnpj?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  token: string;
  status: 'Pendente' | 'Visualizada' | 'Respondida' | 'Declinada';
  respondedAt?: string;
}

export interface PurchaseOrderItem {
  id?: string;
  itemId?: string;
  productId?: string;
  productName: string;
  specification?: string;
  brand?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  lastPricePaid?: number;
}

export interface PurchaseOrder {
  id?: string;
  code: string; // e.g. OC-2026-001
  quotationId?: string;
  quotationCode?: string;
  supplierId?: string;
  supplierName: string;
  tradeName?: string;
  cnpj?: string;
  supplierContact?: string;
  supplierPhone?: string;
  supplierEmail?: string;
  unitId: string;
  unit: string;
  buyerName: string;
  buyerEmail?: string;
  status: 'Emitido' | 'Aguardando Entrega' | 'Recebido Parcial' | 'Entregue' | 'Cancelado';
  freightType: 'CIF' | 'FOB';
  freightValue?: number;
  paymentTerm: string;
  leadTimeDays: number;
  estimatedDeliveryDate?: string;
  totalItemsAmount: number;
  totalGrandAmount: number;
  savingsAmount?: number;
  payableId?: string;
  observations?: string;
  items: PurchaseOrderItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface WebQuotation {
  id?: string;
  code: string;
  title: string;
  unitId: string;
  unit: string;
  buyerName: string;
  buyerEmail?: string;
  status: 'Aberta' | 'Em Análise' | 'Homologada' | 'Cancelada' | 'Expirada';
  deadline: string; // ISO string or YYYY-MM-DDTHH:mm
  notes?: string;
  items: QuotedItem[];
  suppliers: InvitedSupplier[];
  winningSupplierId?: string;
  winningSupplierName?: string;
  winningSplits?: Record<string, string>; // itemId -> supplierId
  purchaseOrders?: PurchaseOrder[];
  linkedPurchaseIds?: string[]; // Solicitações #SOL vinculadas a esta cotação
  totalSavingsAmount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupplierItemOffer {
  itemId: string;
  productName: string;
  available: boolean;
  brand?: string;
  packaging?: string;
  unitPrice: number;
  totalPrice: number;
  itemNotes?: string;
}

export interface QuoteResponse {
  id?: string;
  quotationId: string;
  quotationCode?: string;
  token: string;
  supplierId?: string;
  supplierName: string;
  cnpj?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  freightType: 'CIF' | 'FOB';
  freightValue?: number;
  minBillingValue?: number;
  paymentTerm: string;
  proposalValidityDays: number;
  leadTimeDays: number;
  proposalDocUrl?: string;
  proposalFileName?: string;
  observations?: string;
  items: SupplierItemOffer[];
  totalItemsAmount: number;
  totalGrandAmount: number;
  submittedAt: string;
}

// Generate random secure token
export const generateQuoteToken = (): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = 'tok_';
  for (let i = 0; i < 16; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
};

export interface PurchasingAccessLevel {
  isPurchasingAdmin: boolean;
  isPurchasingApprover: boolean;
  isRequesterOnly: boolean;
}

export const getPurchasingAccessLevel = (user: any): PurchasingAccessLevel => {
  if (!user) {
    return { isPurchasingAdmin: false, isPurchasingApprover: false, isRequesterOnly: true };
  }
  const email = (user.email || '').toLowerCase().trim();
  const role = (user.role || '').toLowerCase().trim();
  const sectors = (user.sectors || user.setores || []).map((s: any) => String(s).toLowerCase().trim());
  const jobTitle = (user.jobTitle || user.cargo || '').toLowerCase();

  const isPurchasingAdmin =
    email === 'contato@techcosta.net' ||
    role === 'admin' ||
    user.isAdmin === true ||
    ['purchasing', 'compras', 'suprimentos', 'almoxarifado'].includes(role) ||
    sectors.includes('compras') ||
    sectors.includes('suprimentos') ||
    jobTitle.includes('comprador') ||
    jobTitle.includes('compras') ||
    jobTitle.includes('suprimentos') ||
    jobTitle.includes('almoxarife');

  const isPurchasingApprover =
    isPurchasingAdmin ||
    ['manager', 'gestor', 'diretoria', 'director', 'coordenador', 'supervisor'].includes(role) ||
    jobTitle.includes('gerente') ||
    jobTitle.includes('gestor') ||
    jobTitle.includes('coordenador') ||
    jobTitle.includes('supervisor') ||
    jobTitle.includes('diretor') ||
    jobTitle.includes('responsavel tecnico');

  return {
    isPurchasingAdmin,
    isPurchasingApprover,
    isRequesterOnly: !isPurchasingAdmin && !isPurchasingApprover
  };
};

export const isOwnPurchaseRequest = (req: any, user: any): boolean => {
  if (!req || !user) return false;
  if (req.requesterUid && user.uid && String(req.requesterUid) === String(user.uid)) {
    return true;
  }
  const reqEmail = (req.requesterEmail || '').toLowerCase().trim();
  const userEmail = (user.email || '').toLowerCase().trim();
  if (reqEmail && userEmail && reqEmail === userEmail) {
    return true;
  }
  const reqName = (req.requesterName || '').toLowerCase().trim();
  const userName = (user.name || '').toLowerCase().trim();
  if (reqName && userName && reqName === userName) {
    return true;
  }
  return false;
};

export const filterScopedPurchasesForUser = (purchases: any[] = [], user: any): any[] => {
  const { isRequesterOnly } = getPurchasingAccessLevel(user);
  if (!isRequesterOnly) return purchases || [];
  return (purchases || []).filter(p => isOwnPurchaseRequest(p, user));
};

export interface PurchaseSectorCountItem {
  productId?: string;
  productName: string;
  unit: string;
  category?: string;
  sectorId?: string;
  sectorName?: string;
  countedQty: number;
  minStock?: number;
  idealStock?: number;
  requestedQty?: number;
  notes?: string;
}

export interface PurchaseSectorCount {
  id?: string;
  code: string; // e.g. CNT-2026-001
  userUid?: string;
  userEmail?: string;
  userName: string;
  unitId: string;
  unit: string;
  sectorFilter?: string;
  notes?: string;
  totalCounted: number;
  totalRequestedItems: number;
  linkedPurchaseId?: string;
  linkedPurchaseCode?: string;
  items: PurchaseSectorCountItem[];
  countedAt: string;
  createdAt?: string;
}

export const generateSectorCountCode = (existingCountOrList: number | PurchaseSectorCount[] = 0): string => {
  const year = new Date().getFullYear();
  let nextNum = 1;
  if (Array.isArray(existingCountOrList)) {
    const yearPrefix = `CNT-${year}-`;
    const maxExisting = existingCountOrList.reduce((max, item) => {
      const code = String(item?.code || '');
      if (code.startsWith(yearPrefix)) {
        const parsed = parseInt(code.slice(yearPrefix.length), 10);
        if (!Number.isNaN(parsed) && parsed > max) return parsed;
      }
      return max;
    }, existingCountOrList.length);
    nextNum = maxExisting + 1;
  } else {
    const n = Number(existingCountOrList);
    nextNum = (Number.isFinite(n) ? n : 0) + 1;
  }
  const seq = String(nextNum).padStart(3, '0');
  return `CNT-${year}-${seq}`;
};

export const getPurchaseSectorCounts = async (): Promise<PurchaseSectorCount[]> => {
  if (USE_MOCK) {
    const local = localStorage.getItem('nexa_purchase_sector_counts');
    return local ? JSON.parse(local) : [];
  }

  try {
    const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'purchase_sector_counts'), orderBy('countedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as PurchaseSectorCount));
  } catch (e) {
    try {
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'purchase_sector_counts'));
      return snap.docs
        .map(d => ({ id: d.id, ...d.data() } as PurchaseSectorCount))
        .sort((a, b) => (b.countedAt || '').localeCompare(a.countedAt || ''));
    } catch (err) {
      console.error('Erro ao buscar contagens de setor:', err);
      const local = localStorage.getItem('nexa_purchase_sector_counts');
      return local ? JSON.parse(local) : [];
    }
  }
};

export const createPurchaseSectorCount = async (
  countData: Omit<PurchaseSectorCount, 'id'>
): Promise<PurchaseSectorCount> => {
  const nowIso = new Date().toISOString();
  const payload = {
    ...countData,
    countedAt: countData.countedAt || nowIso,
    createdAt: nowIso
  };

  if (USE_MOCK) {
    const list = await getPurchaseSectorCounts();
    const created = { id: 'cnt_' + Date.now(), ...payload };
    list.unshift(created);
    localStorage.setItem('nexa_purchase_sector_counts', JSON.stringify(list));
    return created;
  }

  try {
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'purchase_sector_counts'), payload);
    const created = { id: docRef.id, ...payload };
    try {
      const local = JSON.parse(localStorage.getItem('nexa_purchase_sector_counts') || '[]');
      localStorage.setItem('nexa_purchase_sector_counts', JSON.stringify([created, ...local]));
    } catch (_) {}
    return created;
  } catch (err) {
    console.warn('Salvando contagem localmente (fallback):', err);
    const created = { id: 'cnt_' + Date.now(), ...payload };
    try {
      const local = JSON.parse(localStorage.getItem('nexa_purchase_sector_counts') || '[]');
      localStorage.setItem('nexa_purchase_sector_counts', JSON.stringify([created, ...local]));
    } catch (_) {}
    return created;
  }
};

export const updatePurchaseSectorCount = async (
  id: string,
  updates: Partial<PurchaseSectorCount>
): Promise<void> => {
  const dataToUpdate = {
    ...updates,
    updatedAt: new Date().toISOString()
  };

  try {
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await updateDoc(doc(db, 'purchase_sector_counts', id), dataToUpdate);
  } catch (err) {
    console.warn('Aviso ao atualizar contagem no Firestore:', err);
  }

  try {
    const local = JSON.parse(localStorage.getItem('nexa_purchase_sector_counts') || '[]');
    const next = local.map((c: PurchaseSectorCount) => (c.id === id ? { ...c, ...dataToUpdate } : c));
    localStorage.setItem('nexa_purchase_sector_counts', JSON.stringify(next));
  } catch (_) {}
};

export const isOwnSectorCount = (count: any, user: any): boolean => {
  if (!count || !user) return false;
  if (count.userUid && user.uid && String(count.userUid) === String(user.uid)) return true;
  const countEmail = (count.userEmail || '').toLowerCase().trim();
  const userEmail = (user.email || '').toLowerCase().trim();
  if (countEmail && userEmail && countEmail === userEmail) return true;
  const countName = (count.userName || '').toLowerCase().trim();
  const userName = (user.name || '').toLowerCase().trim();
  if (countName && userName && countName === userName) return true;
  return false;
};

export const filterScopedCountsForUser = (
  counts: PurchaseSectorCount[] = [],
  user: any
): PurchaseSectorCount[] => {
  const { isRequesterOnly } = getPurchasingAccessLevel(user);
  if (!isRequesterOnly) return counts || [];
  return (counts || []).filter(c => isOwnSectorCount(c, user));
};

export interface LatestProductCountSnapshot {
  countedQty: number;
  countedAt: string;
  countId?: string;
  countCode?: string;
  sectorName?: string;
}

const normalizeCountKey = (str?: string): string =>
  (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const getLatestUserProductCountsMap = (
  counts: PurchaseSectorCount[] = [],
  user: any
): { byProductId: Map<string, LatestProductCountSnapshot>; byProductName: Map<string, LatestProductCountSnapshot> } => {
  const byProductId = new Map<string, LatestProductCountSnapshot>();
  const byProductName = new Map<string, LatestProductCountSnapshot>();
  if (!user) return { byProductId, byProductName };

  const userCounts = (counts || [])
    .filter(c => isOwnSectorCount(c, user))
    .sort((a, b) => (b.countedAt || '').localeCompare(a.countedAt || ''));

  for (const cnt of userCounts) {
    for (const item of cnt.items || []) {
      const snap: LatestProductCountSnapshot = {
        countedQty: Number(item.countedQty) || 0,
        countedAt: cnt.countedAt || cnt.createdAt || '',
        countId: cnt.id,
        countCode: cnt.code,
        sectorName: item.sectorName || ''
      };
      if (item.productId && !item.productId.startsWith('avulso_') && !byProductId.has(item.productId)) {
        byProductId.set(item.productId, snap);
      }
      const normName = normalizeCountKey(item.productName);
      if (normName && !byProductName.has(normName)) {
        byProductName.set(normName, snap);
      }
    }
  }

  return { byProductId, byProductName };
};

// Generate friendly quotation code (e.g. COT-2026-001)
export const generateQuotationCode = (existingCount: number = 0): string => {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(3, '0');
  return `COT-${year}-${seq}`;
};

// Generate friendly Purchase Order code (e.g. OC-2026-001)
export const generatePurchaseOrderCode = (existingCount: number = 0): string => {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(3, '0');
  return `OC-${year}-${seq}`;
};

/**
 * Busca todas as cotações web cadastradas
 */
export const getWebQuotations = async (): Promise<WebQuotation[]> => {
  if (USE_MOCK) {
    const local = localStorage.getItem('nexa_web_quotations');
    return local ? JSON.parse(local) : [];
  }

  try {
    const { getFirestore, collection, getDocs, orderBy, query } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'web_quotations'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as WebQuotation));
  } catch (e) {
    try {
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'web_quotations'));
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as WebQuotation));
    } catch (err) {
      console.error('Erro ao buscar cotações web:', err);
      const local = localStorage.getItem('nexa_web_quotations');
      return local ? JSON.parse(local) : [];
    }
  }
};

/**
 * Busca cotação específica por ID
 */
export const getWebQuotationById = async (id: string): Promise<WebQuotation | null> => {
  if (USE_MOCK) {
    const list = await getWebQuotations();
    return list.find(q => q.id === id) || null;
  }

  try {
    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'web_quotations', id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as WebQuotation;
    }
    return null;
  } catch (err) {
    console.error('Erro ao buscar cotação por ID:', err);
    return null;
  }
};

/**
 * Busca cotação por token do fornecedor (Acesso Público)
 */
export const getWebQuotationByToken = async (token: string): Promise<{ quotation: WebQuotation; supplier: InvitedSupplier } | null> => {
  if (!token) return null;

  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'web_quotations'));
    
    for (const d of snap.docs) {
      const qData = { id: d.id, ...d.data() } as WebQuotation;
      if (qData.suppliers && Array.isArray(qData.suppliers)) {
        const foundSupplier = qData.suppliers.find(s => s.token === token);
        if (foundSupplier) {
          return { quotation: qData, supplier: foundSupplier };
        }
      }
    }

    // Fallback local
    const local = localStorage.getItem('nexa_web_quotations');
    if (local) {
      const list = JSON.parse(local) as WebQuotation[];
      for (const qData of list) {
        const foundSupplier = qData.suppliers?.find(s => s.token === token);
        if (foundSupplier) {
          return { quotation: qData, supplier: foundSupplier };
        }
      }
    }

    return null;
  } catch (err) {
    console.error('Erro ao buscar cotação por token:', err);
    return null;
  }
};

/**
 * Cria nova cotação web
 */
export const createWebQuotation = async (quoteData: Omit<WebQuotation, 'id'>): Promise<WebQuotation> => {
  const dataToSave = {
    ...quoteData,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (USE_MOCK) {
    const list = await getWebQuotations();
    const newQuote = { id: 'quote_' + Date.now(), ...dataToSave };
    list.unshift(newQuote);
    localStorage.setItem('nexa_web_quotations', JSON.stringify(list));
    return newQuote;
  }

  try {
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'web_quotations'), dataToSave);
    return { id: docRef.id, ...dataToSave };
  } catch (err) {
    console.error('Erro ao criar cotação no Firestore, salvando localmente:', err);
    const list = await getWebQuotations();
    const newQuote = { id: 'quote_' + Date.now(), ...dataToSave };
    list.unshift(newQuote);
    localStorage.setItem('nexa_web_quotations', JSON.stringify(list));
    return newQuote;
  }
};

/**
 * Atualiza cotação web
 */
export const updateWebQuotation = async (id: string, quoteData: Partial<WebQuotation>): Promise<void> => {
  const dataToUpdate = {
    ...quoteData,
    updatedAt: new Date().toISOString()
  };

  try {
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await updateDoc(doc(db, 'web_quotations', id), dataToUpdate);
  } catch (err) {
    console.error('Erro ao atualizar cotação no Firestore:', err);
  }

  // Sincroniza localmente
  const list = await getWebQuotations();
  const idx = list.findIndex(q => q.id === id);
  if (idx !== -1) {
    list[idx] = { ...list[idx], ...dataToUpdate };
    localStorage.setItem('nexa_web_quotations', JSON.stringify(list));
  }
};

/**
 * Exclui cotação web do Firestore e localmente
 */
export const deleteWebQuotation = async (id: string): Promise<void> => {
  if (USE_MOCK) {
    const list = await getWebQuotations();
    const filtered = list.filter(q => q.id !== id);
    localStorage.setItem('nexa_web_quotations', JSON.stringify(filtered));
    return;
  }

  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'web_quotations', id));
  } catch (err) {
    console.error('Erro ao excluir cotação no Firestore:', err);
  }

  // Sincroniza localmente
  const list = await getWebQuotations();
  const filtered = list.filter(q => q.id !== id);
  localStorage.setItem('nexa_web_quotations', JSON.stringify(filtered));
};

/**
 * Concede mais prazo para a cotação (estende data limite e reativa se expirada)
 */
export const extendWebQuotationDeadline = async (
  id: string,
  newDeadline: string,
  extensionNotes?: string
): Promise<void> => {
  const quote = await getWebQuotationById(id);
  const currentStatus = quote?.status;

  // Se a cotação estava Expirada, ao estender o prazo reativa para Aberta ou Em Análise
  let nextStatus = currentStatus;
  if (currentStatus === 'Expirada') {
    const hasResponses = (quote?.suppliers || []).some(s => s.status === 'Respondida');
    nextStatus = hasResponses ? 'Em Análise' : 'Aberta';
  }

  const updates: Partial<WebQuotation> = {
    deadline: newDeadline,
    status: nextStatus,
    updatedAt: new Date().toISOString()
  };

  if (extensionNotes && extensionNotes.trim()) {
    const formattedDate = new Date(newDeadline).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const noteEntry = `[Prazo prorrogado até ${formattedDate}]: ${extensionNotes.trim()}`;
    updates.notes = quote?.notes ? `${quote.notes}\n${noteEntry}` : noteEntry;
  }

  await updateWebQuotation(id, updates);
};

/**
 * Duplica uma cotação antiga gerando nova rodada limpa
 */
export const duplicateWebQuotation = async (
  sourceQuotation: WebQuotation,
  newTitle?: string,
  newDeadline?: string
): Promise<WebQuotation> => {
  const all = await getWebQuotations();
  const newCode = generateQuotationCode(all.length);

  // Clona fornecedores com novos tokens e status Pendente
  const clonedSuppliers: InvitedSupplier[] = (sourceQuotation.suppliers || []).map(s => ({
    supplierId: s.supplierId,
    name: s.name,
    tradeName: s.tradeName || s.name,
    cnpj: s.cnpj || '',
    contactPerson: s.contactPerson || '',
    phone: s.phone || '',
    email: s.email || '',
    token: generateQuoteToken(),
    status: 'Pendente'
  }));

  // Clona itens com novos IDs únicos
  const clonedItems: QuotedItem[] = (sourceQuotation.items || []).map(i => ({
    id: 'item_' + Date.now() + Math.random().toString(36).substring(2, 6),
    productId: i.productId,
    productName: i.productName,
    quantity: i.quantity || 1,
    unit: i.unit || 'un',
    specification: i.specification || '',
    lastPricePaid: i.lastPricePaid || 0
  }));

  const defaultDeadline = newDeadline || (() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    d.setHours(18, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  })();

  const payload: Omit<WebQuotation, 'id'> = {
    code: newCode,
    title: newTitle || `${sourceQuotation.title} (Cópia)`,
    unitId: sourceQuotation.unitId || 'geral',
    unit: sourceQuotation.unit || 'Geral',
    buyerName: sourceQuotation.buyerName || 'Comprador Nex-Ai CLINIC',
    buyerEmail: sourceQuotation.buyerEmail || '',
    status: 'Aberta',
    deadline: defaultDeadline,
    notes: sourceQuotation.notes ? `[Cópia de ${sourceQuotation.code}] ${sourceQuotation.notes}` : `Cópia baseada na cotação ${sourceQuotation.code}`,
    items: clonedItems,
    suppliers: clonedSuppliers
  };

  return createWebQuotation(payload);
};

/**
 * Salva a proposta comercial do fornecedor (Acesso Público via Portal)
 */
export const submitSupplierQuote = async (
  token: string,
  quotationId: string,
  supplierOffer: Omit<QuoteResponse, 'id' | 'submittedAt'>
): Promise<QuoteResponse> => {
  const responseData: QuoteResponse = {
    ...supplierOffer,
    quotationId,
    token,
    submittedAt: new Date().toISOString()
  };

  try {
    const { getFirestore, collection, addDoc, doc, updateDoc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);

    // 1. Grava a resposta na coleção quote_responses
    const docRef = await addDoc(collection(db, 'quote_responses'), responseData);
    responseData.id = docRef.id;

    // 2. Atualiza o status do fornecedor dentro da cotação
    const quoteSnap = await getDoc(doc(db, 'web_quotations', quotationId));
    if (quoteSnap.exists()) {
      const q = quoteSnap.data() as WebQuotation;
      const updatedSuppliers = (q.suppliers || []).map(s => {
        if (s.token === token) {
          return {
            ...s,
            status: 'Respondida' as const,
            respondedAt: new Date().toISOString()
          };
        }
        return s;
      });

      // Se houver status Aberta e receber resposta, passa para Em Análise
      const newStatus = q.status === 'Aberta' ? 'Em Análise' : q.status;

      await updateDoc(doc(db, 'web_quotations', quotationId), {
        suppliers: updatedSuppliers,
        status: newStatus,
        updatedAt: new Date().toISOString()
      });
    }
  } catch (err) {
    console.error('Erro ao salvar proposta no Firestore, salvando localmente:', err);
    const localResp = localStorage.getItem('nexa_quote_responses') || '[]';
    const parsedResp = JSON.parse(localResp);
    responseData.id = 'resp_' + Date.now();
    parsedResp.push(responseData);
    localStorage.setItem('nexa_quote_responses', JSON.stringify(parsedResp));
  }

  return responseData;
};

/**
 * Busca todas as propostas recebidas para uma cotação específica
 */
export const getQuoteResponses = async (quotationId: string): Promise<QuoteResponse[]> => {
  try {
    const { getFirestore, collection, getDocs, query, where } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'quote_responses'), where('quotationId', '==', quotationId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as QuoteResponse));
  } catch (e) {
    try {
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'quote_responses'));
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as QuoteResponse));
      return all.filter(r => r.quotationId === quotationId);
    } catch (err) {
      console.error('Erro ao buscar propostas do Firestore:', err);
      const local = localStorage.getItem('nexa_quote_responses') || '[]';
      const list = JSON.parse(local) as QuoteResponse[];
      return list.filter(r => r.quotationId === quotationId);
    }
  }
};

/**
 * Upload de anexo de proposta formal de fornecedor (PDF / Catálogo)
 */
export const uploadSupplierProposalDoc = async (
  file: File,
  quotationCode: string,
  supplierName: string
): Promise<string> => {
  const cleanCode = (quotationCode || 'cotacao').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanSupplier = (supplierName || 'fornecedor').replace(/[^a-zA-Z0-9_-]/g, '_');
  const timestamp = Date.now();
  const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `quotation_proposals/${cleanCode}/${cleanSupplier}_${timestamp}_${cleanFileName}`;

  return uploadFileToStorage(file, path);
};

export const extractMaxPurchaseSequence = (list: any[] = [], year: number = new Date().getFullYear()): number => {
  const prefix = `SOL-${year}-`;
  return (list || []).reduce((max, item) => {
    const code = String(item?.code || '').trim();
    if (code.startsWith(prefix)) {
      const parsed = parseInt(code.slice(prefix.length), 10);
      if (!Number.isNaN(parsed) && parsed > max) return parsed;
    }
    return max;
  }, 0);
};

/**
 * Gera código único monotônico para Pedido de Compra (#SOL-YYYY-XXX),
 * resistente a exclusões anteriores e envios simultâneos via transação no Firestore.
 */
export const getNextUniquePurchaseCode = async (existingList: any[] = []): Promise<string> => {
  const year = new Date().getFullYear();
  let maxFromList = extractMaxPurchaseSequence(existingList, year);

  if (USE_MOCK) {
    try {
      const localPurchases = JSON.parse(localStorage.getItem('sistema_indicadores_purchases') || '[]');
      maxFromList = Math.max(maxFromList, extractMaxPurchaseSequence(localPurchases, year));
      const seqKey = `nexa_purchase_seq_${year}`;
      const storedSeq = parseInt(localStorage.getItem(seqKey) || '0', 10) || 0;
      const nextSeq = Math.max(maxFromList, storedSeq) + 1;
      localStorage.setItem(seqKey, String(nextSeq));
      return `SOL-${year}-${String(nextSeq).padStart(3, '0')}`;
    } catch {
      return `SOL-${year}-${String(maxFromList + 1).padStart(3, '0')}`;
    }
  }

  try {
    const { getFirestore, collection, getDocs, doc, runTransaction } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snapAll = await getDocs(collection(db, 'purchases'));
    const allPurchases = snapAll.docs.map(d => d.data());
    const maxFromDb = Math.max(maxFromList, extractMaxPurchaseSequence(allPurchases, year));

    const counterRef = doc(db, 'purchase_counters', `purchases_${year}`);
    const allocatedSeq = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const storedSeq = counterSnap.exists() ? (Number(counterSnap.data()?.lastSeq) || 0) : 0;
      const nextSeq = Math.max(storedSeq, maxFromDb) + 1;
      tx.set(counterRef, { lastSeq: nextSeq, year, updatedAt: new Date().toISOString() }, { merge: true });
      return nextSeq;
    });

    return `SOL-${year}-${String(allocatedSeq).padStart(3, '0')}`;
  } catch (err) {
    console.warn('Fallback na geração atômica de código do pedido:', err);
    return `SOL-${year}-${String(maxFromList + 1).padStart(3, '0')}`;
  }
};

export interface PurchaseAdjustmentLog {
  date: string;
  actorUid?: string;
  actorName: string;
  actorEmail?: string;
  reason: string;
  changes: string[];
  previousItems: any[];
  newItems: any[];
}

const normalizeKeyPart = (val: any): string =>
  String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Calcula diferenças detalhadas item a item entre a versão anterior e a nova versão de um Pedido.
 */
export const computePurchaseItemChanges = (previousItems: any[] = [], nextItems: any[] = []): string[] => {
  const prevList = Array.isArray(previousItems) ? previousItems : [];
  const nextList = Array.isArray(nextItems) ? nextItems : [];
  const changes: string[] = [];

  const matchedNextIdx = new Set<number>();

  prevList.forEach((p, idx) => {
    // 1. Tenta casar pelo mesmo ID de item
    let nIdx = p?.id ? nextList.findIndex((n, i) => !matchedNextIdx.has(i) && n?.id === p.id) : -1;
    // 2. Caso contrário tenta pelo mesmo produto (productId ou nome normalizado)
    if (nIdx === -1) {
      nIdx = nextList.findIndex((n, i) => {
        if (matchedNextIdx.has(i)) return false;
        const sameId = p?.productId && p.productId !== 'novo-item' && n?.productId === p.productId;
        const sameName = normalizeKeyPart(p?.productName) === normalizeKeyPart(n?.productName);
        return sameId || sameName;
      });
    }

    if (nIdx !== -1) {
      matchedNextIdx.add(nIdx);
      const n = nextList[nIdx];
      if (normalizeKeyPart(p?.productName) !== normalizeKeyPart(n?.productName)) {
        changes.push(`Substituído item: "${p.productName}" → "${n.productName}" (${n.quantity} ${n.unit || 'un'})`);
      } else {
        const subDiffs: string[] = [];
        if (Number(p?.quantity) !== Number(n?.quantity)) {
          subDiffs.push(`qtd: ${p.quantity} → ${n.quantity}`);
        }
        if (normalizeKeyPart(p?.unit) !== normalizeKeyPart(n?.unit)) {
          subDiffs.push(`unid: ${p.unit || 'un'} → ${n.unit || 'un'}`);
        }
        if (String(p?.specification || '').trim() !== String(n?.specification || '').trim()) {
          subDiffs.push(`especificação atualizada`);
        }
        if (subDiffs.length > 0) {
          changes.push(`Ajustado "${n.productName}": ${subDiffs.join(', ')}`);
        }
      }
    } else if (idx < nextList.length && !matchedNextIdx.has(idx)) {
      // Substituição direta na mesma posição caso o comprador tenha trocado o produto errado pelo correto
      matchedNextIdx.add(idx);
      const n = nextList[idx];
      changes.push(`Substituído: "${p.productName}" (${p.quantity} ${p.unit || 'un'}) → "${n.productName}" (${n.quantity} ${n.unit || 'un'})`);
    } else {
      changes.push(`Removido: "${p.productName}" (${p.quantity} ${p.unit || 'un'})`);
    }
  });

  nextList.forEach((n, idx) => {
    if (!matchedNextIdx.has(idx)) {
      changes.push(`Adicionado: "${n.productName}" (${n.quantity} ${n.unit || 'un'})`);
    }
  });

  return changes;
};

/**
 * Consolida múltiplos pedidos aprovados em uma única cesta de cotação,
 * somando itens idênticos e preservando os IDs de origem para encerramento em lote.
 */
export const consolidateApprovedPurchaseItems = (selectedRequests: any[] = []) => {
  const requests = Array.isArray(selectedRequests) ? selectedRequests.filter(Boolean) : [];
  const mergedMap = new Map<string, any>();

  requests.forEach((req, rIdx) => {
    const reqLabel = `#${req.code || req.id?.substring(0, 6) || rIdx + 1}`;
    const reqItems = (req.items && Array.isArray(req.items) && req.items.length > 0)
      ? req.items
      : [{
          id: `cons_legacy_${rIdx}`,
          productId: req.productId || 'livre',
          productName: req.productName || 'Insumo',
          quantity: req.quantity || 1,
          unit: req.unit || 'un',
          specification: req.justification || ''
        }];

    (reqItems as any[]).forEach((it: any, iIdx: number) => {
      const pid = String(it.productId || '').trim();
      const genericIds = new Set(['', 'novo-item', 'multiplo', 'livre', 'lote-critico']);
      const usePid = !genericIds.has(pid) && !pid.startsWith('custom_');
      const unitKey = normalizeKeyPart(it.unit || 'un');
      const itemKey = usePid
        ? `pid:${pid}|${unitKey}`
        : `name:${normalizeKeyPart(it.productName)}|${unitKey}`;

      const qty = parseFloat(it.quantity) || 1;
      const originSpec = `${reqLabel} (${qty}${it.unit ? ` ${it.unit}` : ''}${req.sector ? ` • ${req.sector}` : ''}${it.specification ? `: ${it.specification}` : ''})`;

      if (mergedMap.has(itemKey)) {
        const existing = mergedMap.get(itemKey);
        existing.quantity = Number((existing.quantity + qty).toFixed(2));
        existing.originSpecs.push(originSpec);
        existing.specification = existing.originSpecs.join(' | ');
      } else {
        mergedMap.set(itemKey, {
          id: `cons_${Date.now()}_${rIdx}_${iIdx}`,
          productId: usePid ? pid : `custom_${Date.now()}_${iIdx}`,
          productName: it.productName,
          quantity: qty,
          unit: it.unit || 'un',
          originSpecs: [originSpec],
          specification: originSpec,
          lastPricePaid: parseFloat(it.lastPricePaid) || 0
        });
      }
    });
  });

  const items = Array.from(mergedMap.values()).map(({ originSpecs: _omit, ...rest }) => rest);
  const linkedPurchaseIds = Array.from(new Set(requests.map(r => r.id).filter(Boolean)));
  const codes = requests.map(r => `#${r.code || r.id?.substring(0, 6)}`).filter(Boolean);

  return { items, linkedPurchaseIds, codes };
};

/**
 * Unifica contagens salvas na aba Contagem (purchase_sector_counts) com contagens
 * informadas diretamente nos itens de pedidos (lastCountedQty), evitando duplicidade
 * quando o pedido já está vinculado a uma contagem de origem.
 */
export const mergeSectorCountsWithPurchaseCounts = (
  sectorCounts: PurchaseSectorCount[] = [],
  purchases: any[] = []
): PurchaseSectorCount[] => {
  const baseList = Array.isArray(sectorCounts) ? [...sectorCounts] : [];
  const linkedIds = new Set<string>();
  const linkedCodes = new Set<string>();

  for (const cnt of baseList) {
    if (cnt?.linkedPurchaseId) linkedIds.add(String(cnt.linkedPurchaseId));
    if (cnt?.linkedPurchaseCode) linkedCodes.add(String(cnt.linkedPurchaseCode).trim().toUpperCase());
  }

  const synthesized: PurchaseSectorCount[] = [];
  for (const req of Array.isArray(purchases) ? purchases : []) {
    if (!req) continue;
    const reqId = String(req.id || '');
    const reqCode = String(req.code || '').trim().toUpperCase();
    if ((reqId && linkedIds.has(reqId)) || (reqCode && linkedCodes.has(reqCode))) {
      continue;
    }

    const reqItems = Array.isArray(req.items) && req.items.length > 0
      ? req.items
      : [{
          productId: req.productId || '',
          productName: req.productName || 'Insumo',
          unit: req.unit || 'un',
          quantity: req.quantity || 1,
          lastCountedQty: req.lastCountedQty,
          lastCountedAt: req.lastCountedAt
        }];

    const countedItems = reqItems.filter((it: any) =>
      it && it.lastCountedQty !== null && it.lastCountedQty !== undefined && String(it.lastCountedQty).trim() !== ''
    );

    if (countedItems.length === 0) continue;

    synthesized.push({
      id: `from_purchase_${req.id || req.code || Math.random().toString(36).slice(2, 8)}`,
      code: req.code || String(req.id || '').slice(0, 8),
      sourceType: 'pedido',
      userUid: req.requesterUid || '',
      userEmail: req.requesterEmail || '',
      userName: req.requesterName || 'Solicitante',
      unitId: req.unitId || 'betim',
      unit: req.unit || 'Betim',
      sectorFilter: req.sector || 'Geral',
      notes: req.justification || '',
      totalCounted: countedItems.length,
      totalRequestedItems: countedItems.length,
      linkedPurchaseId: req.id || '',
      linkedPurchaseCode: req.code || '',
      countedAt: countedItems[0]?.lastCountedAt || req.createdAt || '',
      createdAt: req.createdAt || '',
      items: countedItems.map((it: any) => ({
        productId: it.productId || '',
        productName: it.productName || 'Insumo',
        unit: it.unit || 'un',
        category: it.category || '',
        sectorId: req.sector || '',
        sectorName: req.sector || 'Geral',
        countedQty: Number(it.lastCountedQty) || 0,
        requestedQty: Number(it.quantity) || 0,
        notes: it.specification || ''
      }))
    } as PurchaseSectorCount);
  }

  return [...baseList, ...synthesized].sort((a, b) =>
    String(b.countedAt || b.createdAt || '').localeCompare(String(a.countedAt || a.createdAt || ''))
  );
};

