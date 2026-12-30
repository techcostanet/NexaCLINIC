import { app } from './config';
import { USE_MOCK, mockFirestore } from './mockDb';

export const getAccountsPayable = async () => {
  if (USE_MOCK) return mockFirestore.getAccountsPayable();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    await ensureNfcom23583Fixed(db);
    const snap = await getDocs(collection(db, 'accounts_payable'));
    const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    if (typeof localStorage !== 'undefined' && list.length > 0) {
      try {
        localStorage.setItem('nexa_accounts_payable_cache', JSON.stringify(list));
      } catch (e) {}
    }
    return list;
  } catch (e) {
    console.error('Erro Firestore export const getAccountsPayable =', e);
    if (typeof localStorage !== 'undefined') {
      try {
        const cached = localStorage.getItem('nexa_accounts_payable_cache');
        if (cached) return JSON.parse(cached);
      } catch (errCache) {}
    }
    return [];
  }
};

export const saveAccountsPayable = async (item) => {
  if (USE_MOCK) return mockFirestore.saveAccountsPayable(item);
  try {
    const { getFirestore, collection, addDoc, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    let saved;
    if (item.id) {
      await setDoc(doc(db, 'accounts_payable', item.id), item, { merge: true });
      saved = item;
    } else {
      const ref = await addDoc(collection(db, 'accounts_payable'), { ...item, createdAt: new Date().toISOString() });
      saved = { id: ref.id, ...item };
    }

    if (typeof localStorage !== 'undefined') {
      try {
        const cached = localStorage.getItem('nexa_accounts_payable_cache');
        let list = cached ? JSON.parse(cached) : [];
        if (!Array.isArray(list)) list = [];
        const idx = list.findIndex(p => p.id === saved.id);
        if (idx >= 0) list[idx] = saved;
        else list.unshift(saved);
        localStorage.setItem('nexa_accounts_payable_cache', JSON.stringify(list));
      } catch (errCache) {}
    }

    return saved;
  } catch (e) {
    console.error('Erro Firestore saveAccountsPayable =', e);
    throw e;
  }
};

export const deleteAccountsPayable = async (id) => {
  if (USE_MOCK) return mockFirestore.deleteAccountsPayable(id);
  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'accounts_payable', id));

    if (typeof localStorage !== 'undefined') {
      try {
        const cached = localStorage.getItem('nexa_accounts_payable_cache');
        if (cached) {
          const list = JSON.parse(cached);
          if (Array.isArray(list)) {
            const updated = list.filter(p => p.id !== id);
            localStorage.setItem('nexa_accounts_payable_cache', JSON.stringify(updated));
          }
        }
      } catch (errCache) {}
    }

    return { success: true };
  } catch (e) {
    console.error('Erro Firestore deleteAccountsPayable =', e);
    throw e;
  }
};

export const getAccountsReceivable = async () => {
  if (USE_MOCK) return mockFirestore.getAccountsReceivable();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'accounts_receivable'));
    const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    if (typeof localStorage !== 'undefined' && list.length > 0) {
      try {
        localStorage.setItem('nexa_accounts_receivable_cache', JSON.stringify(list));
      } catch (e) {}
    }
    return list;
  } catch (e) {
    console.error('Erro Firestore export const getAccountsReceivable =', e);
    if (typeof localStorage !== 'undefined') {
      try {
        const cached = localStorage.getItem('nexa_accounts_receivable_cache');
        if (cached) return JSON.parse(cached);
      } catch (errCache) {}
    }
    return [];
  }
};

export const saveAccountsReceivable = async (item) => {
  if (USE_MOCK) return mockFirestore.saveAccountsReceivable(item);
  try {
    const { getFirestore, collection, addDoc, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    let saved;
    if (item.id) {
      await setDoc(doc(db, 'accounts_receivable', item.id), item, { merge: true });
      saved = item;
    } else {
      const ref = await addDoc(collection(db, 'accounts_receivable'), { ...item, createdAt: new Date().toISOString() });
      saved = { id: ref.id, ...item };
    }

    if (typeof localStorage !== 'undefined') {
      try {
        const cached = localStorage.getItem('nexa_accounts_receivable_cache');
        let list = cached ? JSON.parse(cached) : [];
        if (!Array.isArray(list)) list = [];
        const idx = list.findIndex(r => r.id === saved.id);
        if (idx >= 0) list[idx] = saved;
        else list.unshift(saved);
        localStorage.setItem('nexa_accounts_receivable_cache', JSON.stringify(list));
      } catch (errCache) {}
    }

    return saved;
  } catch (e) {
    console.error('Erro Firestore saveAccountsReceivable =', e);
    throw e;
  }
};

export const deleteAccountsReceivable = async (id) => {
  if (USE_MOCK) return mockFirestore.deleteAccountsReceivable(id);
  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'accounts_receivable', id));

    if (typeof localStorage !== 'undefined') {
      try {
        const cached = localStorage.getItem('nexa_accounts_receivable_cache');
        if (cached) {
          const list = JSON.parse(cached);
          if (Array.isArray(list)) {
            const updated = list.filter(r => r.id !== id);
            localStorage.setItem('nexa_accounts_receivable_cache', JSON.stringify(updated));
          }
        }
      } catch (errCache) {}
    }

    return { success: true };
  } catch (e) {
    console.error('Erro Firestore deleteAccountsReceivable =', e);
    throw e;
  }
};

export const getBankStatements = async () => {
  if (USE_MOCK) return mockFirestore.getBankStatements();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'bank_statements'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error('Erro Firestore export const getBankStatements =', e);
    return [];
  }
};

export const saveBankStatement = async (statementData) => {
  if (USE_MOCK) return mockFirestore.saveBankStatement(statementData);
  const { getFirestore, collection, addDoc, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (statementData.id) {
    await setDoc(doc(db, 'bank_statements', statementData.id), statementData, { merge: true });
    return statementData;
  }
  const ref = await addDoc(collection(db, 'bank_statements'), { ...statementData, createdAt: new Date().toISOString() });
  return { id: ref.id, ...statementData };
};

export const getDebts = async () => {
  if (USE_MOCK) return mockFirestore.getDebts();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'debts'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error('Erro Firestore export const getDebts =', e);
    return [];
  }
};

export const saveDebt = async (debtData) => {
  if (USE_MOCK) return mockFirestore.saveDebt(debtData);
  const { getFirestore, collection, addDoc, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (debtData.id) {
    await setDoc(doc(db, 'debts', debtData.id), debtData, { merge: true });
    return debtData;
  }
  const ref = await addDoc(collection(db, 'debts'), { ...debtData, createdAt: new Date().toISOString() });
  return { id: ref.id, ...debtData };
};

export const deleteDebt = async (id) => {
  if (USE_MOCK) return mockFirestore.deleteDebt(id);
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'debts', id));
  return { success: true };
};

export const getPurchases = async () => {
  if (USE_MOCK) {
    const data = localStorage.getItem('sistema_indicadores_purchases');
    return data ? JSON.parse(data) : [];
  }
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'purchases'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error("Erro ao ler purchases do Firestore:", e);
    return [];
  }
};

export const createPurchase = async (purchaseData) => {
  if (USE_MOCK) {
    const data = localStorage.getItem('sistema_indicadores_purchases');
    const list = data ? JSON.parse(data) : [];
    const newPurchase = { id: 'pur_' + Math.random().toString(36).substr(2, 9), ...purchaseData, createdAt: new Date().toISOString() };
    list.push(newPurchase);
    localStorage.setItem('sistema_indicadores_purchases', JSON.stringify(list));
    return newPurchase;
  }
  const { getFirestore, collection, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const docRef = await addDoc(collection(db, 'purchases'), {
    ...purchaseData,
    createdAt: new Date().toISOString()
  });
  return { id: docRef.id, ...purchaseData };
};

export const updatePurchase = async (id, purchaseData) => {
  if (USE_MOCK) {
    const data = localStorage.getItem('sistema_indicadores_purchases');
    let list = data ? JSON.parse(data) : [];
    list = list.map(item => item.id === id ? { ...item, ...purchaseData, updatedAt: new Date().toISOString() } : item);
    localStorage.setItem('sistema_indicadores_purchases', JSON.stringify(list));
    return { id, ...purchaseData };
  }
  const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await updateDoc(doc(db, 'purchases', id), {
    ...purchaseData,
    updatedAt: new Date().toISOString()
  });
  return { id, ...purchaseData };
};

export const deletePurchase = async (id) => {
  if (USE_MOCK) {
    const data = localStorage.getItem('sistema_indicadores_purchases');
    let list = data ? JSON.parse(data) : [];
    list = list.filter(item => item.id !== id);
    localStorage.setItem('sistema_indicadores_purchases', JSON.stringify(list));
    return { id, success: true };
  }
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'purchases', id));
  return { id, success: true };
};

let inFlightNfcom23583FixPromise = null;

export async function ensureNfcom23583Fixed(db) {
  if (!db) return;
  if (inFlightNfcom23583FixPromise) return inFlightNfcom23583FixPromise;

  inFlightNfcom23583FixPromise = (async () => {
    try {
      const { doc, getDoc, getDocs, collection, writeBatch, setDoc } = await import('firebase/firestore');
      const markerRef = doc(db, 'settings', 'nfcom_23583_fix_v1');
      const markerSnap = await getDoc(markerRef);
      if (markerSnap.exists() && markerSnap.data()?.completed === true) {
        return;
      }

      const DIGITABLE_LINE = '20890001091138451871540080175009716920000057442';
      const ACCESS_KEY = '31261202486232000127620010000235831057498832';
      const SUPPLIER_CNPJ = '02.486.232/0001-27';
      const SUPPLIER_NAME = 'N & K TECNOLOGIA LTDA';
      const SERVICE_DESC = '(+) EILD 01/12/2026 a 31/12/2026';
      const SERVICE_CAT = 'TI, Telecom & Softwares de Saúde';
      const NOTES = 'O pagamento desta Fatura/ Nota Fiscal não liquida débitos anteriores. Encargos moratórios: serão cobrados multa de 2% + 1% de juros ao mês, na fatura seguinte.';
      const BOLETO_INSTR = 'APOS O VENCIMENTO COBRAR 2% DE MULTA MAIS 1% DE MORA AO MES | ESTE BOLETO NAO QUITA DEBITOS ANTERIORES';
      const nowIso = new Date().toISOString();

      const [invSnap, txSnap, itemSnap, batchSnap, paySnap, supSnap] = await Promise.all([
        getDocs(collection(db, 'purchase_invoices')),
        getDocs(collection(db, 'stock_transactions')),
        getDocs(collection(db, 'inventory_items')),
        getDocs(collection(db, 'product_batches')),
        getDocs(collection(db, 'accounts_payable')),
        getDocs(collection(db, 'suppliers'))
      ]);

      const batch = writeBatch(db);
      let opsCount = 0;

      const isTargetSupplier = (cnpj, name) => {
        const cleanC = String(cnpj || '').replace(/\D/g, '');
        const normN = String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        return cleanC === '02486232000127' || (normN.includes('NKTECNOLOGIA') || normN.includes('NORTHTECNOLOGIA'));
      };

      const targetInvoices = invSnap.docs.filter(d => {
        const x = d.data() || {};
        const numClean = String(x.number || '').replace(/^0+/, '');
        const hasEildItem = Array.isArray(x.items) && x.items.some(it => String(it.name || '').toUpperCase().includes('EILD 01/12/2026'));
        return x.accessKey === ACCESS_KEY || (numClean === '23583' && (isTargetSupplier(x.supplierCnpj, x.supplierName) || hasEildItem));
      });

      const targetInvoiceIds = new Set(targetInvoices.map(d => d.id));
      const falseItemIds = new Set();

      for (const invDoc of targetInvoices) {
        const cur = invDoc.data() || {};
        for (const it of cur.items || []) {
          if (it?.itemId && it.itemId !== 'SERVICE_NO_STOCK') falseItemIds.add(it.itemId);
        }

        const existingInst = Array.isArray(cur.installments) && cur.installments[0] ? cur.installments[0] : {};
        const updatedInstallments = [{
          ...existingInst,
          installmentNumber: '1/1',
          dueDate: '2027-01-15',
          amount: 574.42,
          digitableLine: existingInst.digitableLine || DIGITABLE_LINE,
          bankCode: '208',
          bankName: 'BTG Pactual',
          agencyCode: '0001-0 / 8017504-0',
          wallet: '1',
          nossoNumero: '40295',
          documentNumber: '73189',
          especieDoc: 'DM',
          boletoInstructions: BOLETO_INSTR
        }];

        batch.set(invDoc.ref, {
          number: '23583',
          series: '1',
          competence: '12/2026',
          accessKey: ACCESS_KEY,
          issueDate: cur.issueDate || '2026-12-10',
          supplierName: SUPPLIER_NAME,
          supplierCnpj: SUPPLIER_CNPJ,
          supplierPhone: cur.supplierPhone || '(31) 2595-0100',
          supplierEmail: cur.supplierEmail || 'contato@northtecnologia.com.br',
          supplierAddress: cur.supplierAddress || 'R ANTONIO FELICIO DOS SANTOS, 476, LARGO DOM JOAO',
          supplierCity: cur.supplierCity || 'Diamantina / MG',
          invoiceType: 'service',
          documentModel: 'NFCom (Modelo 62)',
          serviceDescription: SERVICE_DESC,
          serviceCategory: SERVICE_CAT,
          notes: NOTES,
          totalValue: 574.42,
          digitableLine: cur.digitableLine || DIGITABLE_LINE,
          hasBoleto: true,
          items: [{ name: SERVICE_DESC, quantity: 1, price: 574.42, total: 574.42, isService: true }],
          installments: updatedInstallments,
          updatedAt: nowIso
        }, { merge: true });
        opsCount++;
      }

      // Remove lançamentos acidentais de entrada no estoque ligados à NFCom 23583 / EILD
      const deletedTxItemQty = new Map();
      const remainingItemTxCounts = new Map();
      for (const txDoc of txSnap.docs) {
        const tx = txDoc.data() || {};
        const notesUp = String(tx.notes || '').toUpperCase();
        const itemUp = String(tx.itemName || '').toUpperCase();
        const isFalseTx =
          (notesUp.includes('23583') && (notesUp.includes('NF') || itemUp.includes('EILD'))) ||
          itemUp.includes('EILD 01/12/2026') ||
          (tx.itemId && falseItemIds.has(tx.itemId) && notesUp.includes('23583'));

        if (isFalseTx) {
          if (tx.itemId) {
            deletedTxItemQty.set(tx.itemId, (deletedTxItemQty.get(tx.itemId) || 0) + (parseFloat(tx.quantity) || 0));
          }
          batch.delete(txDoc.ref);
          opsCount++;
        } else if (tx.itemId) {
          remainingItemTxCounts.set(tx.itemId, (remainingItemTxCounts.get(tx.itemId) || 0) + 1);
        }
      }

      for (const itDoc of itemSnap.docs) {
        const it = itDoc.data() || {};
        const nameUp = String(it.name || '').toUpperCase();
        const isEildItem = nameUp.includes('EILD 01/12/2026');
        if (isEildItem || falseItemIds.has(itDoc.id)) {
          const otherTxCount = remainingItemTxCounts.get(itDoc.id) || 0;
          if (otherTxCount === 0 && (isEildItem || nameUp.includes('EILD'))) {
            batch.delete(itDoc.ref);
            opsCount++;
          } else {
            const dec = deletedTxItemQty.get(itDoc.id) || 0;
            if (dec > 0) {
              const nextStock = Math.max(0, (parseFloat(it.currentStock) || 0) - dec);
              batch.set(itDoc.ref, { currentStock: nextStock, updatedAt: nowIso }, { merge: true });
              opsCount++;
            }
          }
        }
      }

      for (const bDoc of batchSnap.docs) {
        const b = bDoc.data() || {};
        if (
          String(b.invoiceNumber || '').replace(/^0+/, '') === '23583' ||
          String(b.itemName || '').toUpperCase().includes('EILD 01/12/2026')
        ) {
          batch.delete(bDoc.ref);
          opsCount++;
        }
      }

      for (const pDoc of paySnap.docs) {
        const p = pDoc.data() || {};
        const numClean = String(p.invoiceNumber || '').replace(/^0+/, '');
        const matchPay =
          (p.invoiceId && targetInvoiceIds.has(p.invoiceId)) ||
          p.accessKey === ACCESS_KEY ||
          (numClean === '23583' && isTargetSupplier(p.cnpj, p.supplier));
        if (!matchPay) continue;

        batch.set(pDoc.ref, {
          supplier: SUPPLIER_NAME,
          cnpj: SUPPLIER_CNPJ,
          description: `Entrada NFCom Nº 23583 - ${SERVICE_DESC} (Parc. 1/1)`,
          amount: 574.42,
          dueDate: '2027-01-15',
          category: SERVICE_CAT,
          invoiceNumber: '23583',
          series: '1',
          competence: '12/2026',
          accessKey: ACCESS_KEY,
          documentType: 'NFS-e',
          digitableLine: p.digitableLine || DIGITABLE_LINE,
          hasBoleto: true,
          bankCode: '208',
          bankName: 'BTG Pactual',
          agencyCode: '0001-0 / 8017504-0',
          wallet: '1',
          nossoNumero: '40295',
          boletoDocumentNumber: '73189',
          boletoInstructions: BOLETO_INSTR,
          invoiceNotes: NOTES,
          notes: `NF: ${NOTES} | Boleto: ${BOLETO_INSTR}`,
          updatedAt: nowIso
        }, { merge: true });
        opsCount++;
      }

      // Garante dados cadastrais completos do fornecedor N & K Tecnologia
      const supMatch = supSnap.docs.find(d => isTargetSupplier(d.data()?.cnpj, d.data()?.name));
      if (supMatch) {
        batch.set(supMatch.ref, {
          name: SUPPLIER_NAME,
          cnpj: SUPPLIER_CNPJ,
          phone: supMatch.data()?.phone || '(31) 2595-0100',
          email: supMatch.data()?.email || 'contato@northtecnologia.com.br',
          address: supMatch.data()?.address || 'R ANTONIO FELICIO DOS SANTOS, 476, LARGO DOM JOAO',
          city: supMatch.data()?.city || 'Diamantina / MG',
          updatedAt: nowIso
        }, { merge: true });
        opsCount++;
      }

      // Persiste os dois novos modelos oficiais no Firestore (document_models)
      const { BUILT_IN_DOCUMENT_MODELS } = await import('../../utils/documentModelsEngine');
      for (const modelId of ['builtin-nfcom-nk-tecnologia', 'builtin-boleto-btg-nk-tecnologia']) {
        const bm = BUILT_IN_DOCUMENT_MODELS.find(m => m.id === modelId);
        if (bm) {
          batch.set(doc(db, 'document_models', bm.id), bm, { merge: true });
          opsCount++;
        }
      }

      await batch.commit();
      await setDoc(markerRef, {
        completed: true,
        fixedInvoiceCount: targetInvoices.length,
        opsCount,
        fixedAt: nowIso
      }, { merge: true });
    } catch (err) {
      console.warn('Aviso ao corrigir entrada NFCom 23583 no Firestore:', err);
    } finally {
      inFlightNfcom23583FixPromise = null;
    }
  })();

  return inFlightNfcom23583FixPromise;
}

export const getPurchaseInvoices = async () => {
  if (USE_MOCK) return mockFirestore.getPurchaseInvoices();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    await ensureNfcom23583Fixed(db);
    const snap = await getDocs(collection(db, 'purchase_invoices'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error("Erro ao carregar purchase_invoices do Firestore:", e);
    return [];
  }
};

export const createPurchaseInvoice = async (invoiceData) => {
  if (USE_MOCK) return mockFirestore.createPurchaseInvoice(invoiceData);
  const { getFirestore, collection, doc, writeBatch, getDoc, updateDoc, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const batch = writeBatch(db);

  const { skipStockMovement, ...cleanInvoiceData } = invoiceData || {};
  const invoiceRef = doc(collection(db, 'purchase_invoices'));
  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const entryDate = cleanInvoiceData.entryDate || localToday;
  const targetUnitId = cleanInvoiceData.unitId || 'betim';
  const targetUnit = targetUnitId === 'taguatinga' ? 'Taguatinga' : 'Betim';
  const isService = cleanInvoiceData.invoiceType === 'service';

  const installmentsArr = Array.isArray(cleanInvoiceData.installments) ? cleanInvoiceData.installments : [];
  const firstBoletoInst = installmentsArr.find(i => i?.boletoUrl || i?.digitableLine);
  const rootBoletoUrl = cleanInvoiceData.boletoUrl || firstBoletoInst?.boletoUrl || '';
  const rootBoletoFileName = cleanInvoiceData.boletoFileName || firstBoletoInst?.boletoFileName || '';
  const rootDigitableLine = cleanInvoiceData.digitableLine || firstBoletoInst?.digitableLine || '';
  const rootHasBoleto = Boolean(cleanInvoiceData.hasBoleto || rootBoletoUrl || rootDigitableLine);

  const invoiceRecord = {
    ...cleanInvoiceData,
    id: invoiceRef.id,
    entryDate,
    status: 'Processada',
    unitId: targetUnitId,
    unit: targetUnit,
    boletoUrl: rootBoletoUrl,
    boletoFileName: rootBoletoFileName,
    digitableLine: rootDigitableLine,
    hasBoleto: rootHasBoleto
  };
  batch.set(invoiceRef, invoiceRecord);

  if (!isService && !skipStockMovement) {
    for (const item of (cleanInvoiceData.items || [])) {
      if (!item.itemId) continue;
      const txRef = doc(collection(db, 'stock_transactions'));
      batch.set(txRef, {
        id: txRef.id,
        itemId: item.itemId,
        itemName: item.name,
        quantity: parseFloat(item.quantity) || 0,
        type: 'Entrada',
        batch: item.batch || 'NF-IMPORT',
        expiryDate: item.expiryDate || '',
        operator: 'Importador de Notas',
        date: new Date().toISOString(),
        notes: `Entrada via NF-e ${cleanInvoiceData.number}`,
        unitId: targetUnitId,
        unit: targetUnit
      });
    }
  }
  await batch.commit();

  // Abastece efetivamente o estoque dos produtos no Firestore se for produto físico (quando não gerenciado pelo caller)
  if (!isService && !skipStockMovement) {
    for (const item of (cleanInvoiceData.items || [])) {
      if (!item.itemId) continue;
      try {
        const itemRef = doc(db, 'inventory_items', item.itemId);
        const itemSnap = await getDoc(itemRef);
        if (itemSnap.exists()) {
          const current = parseFloat(itemSnap.data().currentStock) || 0;
          const added = parseFloat(item.quantity) || 0;
          await updateDoc(itemRef, { currentStock: current + added });
        }
      } catch (err) {
        console.error(`Erro ao atualizar saldo de ${item.itemId}:`, err);
      }
    }
  }

  // Geração Automática no Contas a Pagar (Integração Única Estoque -> Financeiro)
  try {
    const finalTotal = parseFloat(cleanInvoiceData.totalValue || cleanInvoiceData.totalAmount) || 0;
    const instList = installmentsArr.length > 0
      ? installmentsArr
      : [{ installmentNumber: '1/1', dueDate: cleanInvoiceData.dueDate || cleanInvoiceData.issueDate || entryDate, amount: finalTotal }];

    const serviceSnippet = isService && cleanInvoiceData.serviceDescription
      ? ` - ${cleanInvoiceData.serviceDescription.slice(0, 45)}`
      : '';

    for (let idx = 0; idx < instList.length; idx++) {
      const inst = instList[idx];
      const instAmount = parseFloat(inst.amount) || (instList.length === 1 ? finalTotal : 0);
      if (instAmount > 0) {
        const defaultDueDate = new Date();
        defaultDueDate.setDate(defaultDueDate.getDate() + 30);
        const finalDueDate = inst.dueDate || defaultDueDate.toISOString().substring(0, 10);
        const instBoletoUrl = inst.boletoUrl || (idx === 0 ? rootBoletoUrl : '');
        const instBoletoFileName = inst.boletoFileName || (idx === 0 ? rootBoletoFileName : '');
        const instDigitableLine = inst.digitableLine || (idx === 0 ? rootDigitableLine : '');
        const instNumLabel = inst.installmentNumber || `${idx + 1}/${instList.length}`;
        const combinedNotes = [
          cleanInvoiceData.notes ? `NF: ${cleanInvoiceData.notes}` : '',
          inst.boletoInstructions ? `Boleto: ${inst.boletoInstructions}` : ''
        ].filter(Boolean).join(' | ');

        await addDoc(collection(db, 'accounts_payable'), {
          supplier: cleanInvoiceData.supplierName || cleanInvoiceData.supplier || 'Fornecedor NF-e',
          cnpj: cleanInvoiceData.supplierCnpj || cleanInvoiceData.cnpj || '00.000.000/0001-00',
          description: `Entrada ${isService ? 'NFS-e' : 'NF-e'} Nº ${cleanInvoiceData.number}${serviceSnippet} (Parc. ${instNumLabel})`,
          amount: instAmount,
          dueDate: finalDueDate,
          category: cleanInvoiceData.serviceCategory || (isService ? 'Serviço/Utilidades' : 'Insumo Clínico'),
          invoiceNumber: cleanInvoiceData.number,
          series: cleanInvoiceData.series || '',
          competence: cleanInvoiceData.competence || '',
          accessKey: cleanInvoiceData.accessKey || '',
          documentType: isService ? 'NFS-e' : 'NF-e',
          installmentInfo: instNumLabel,
          status: 'Pendente',
          unitId: targetUnitId,
          unit: targetUnit,
          invoiceId: invoiceRef.id,
          origin: 'stock_invoice',
          boletoUrl: instBoletoUrl,
          boletoFileName: instBoletoFileName,
          digitableLine: instDigitableLine,
          hasBoleto: Boolean(instBoletoUrl || instDigitableLine),
          bankName: inst.bankName || '',
          bankCode: inst.bankCode || '',
          agencyCode: inst.agencyCode || '',
          wallet: inst.wallet || '',
          nossoNumero: inst.nossoNumero || '',
          boletoDocumentNumber: inst.documentNumber || '',
          boletoInstructions: inst.boletoInstructions || '',
          invoiceNotes: cleanInvoiceData.notes || '',
          notes: combinedNotes,
          createdAt: new Date().toISOString()
        });
      }
    }
  } catch (payErr) {
    console.error('Erro ao gerar contas a pagar automático para a NF:', payErr);
  }

  return invoiceRecord;
};

export const deletePurchaseInvoice = async (id) => {
  if (USE_MOCK) return mockFirestore.deletePurchaseInvoice(id);
  const { getFirestore, doc, deleteDoc, collection, query, where, getDocs } = await import('firebase/firestore');
  const db = getFirestore(app);

  // 1. Remove títulos vinculados no Contas a Pagar se ainda estiverem pendentes
  try {
    const q = query(collection(db, 'accounts_payable'), where('invoiceId', '==', id));
    const paySnaps = await getDocs(q);
    for (const payDoc of paySnaps.docs) {
      if (payDoc.data().status === 'Pendente') {
        await deleteDoc(doc(db, 'accounts_payable', payDoc.id));
      }
    }
  } catch (e) {
    console.warn('Erro ao limpar contas a pagar vinculadas:', e);
  }

  await deleteDoc(doc(db, 'purchase_invoices', id));
  return { success: true };
};

export const updatePurchaseInvoice = async (id, updateData) => {
  if (USE_MOCK) return mockFirestore.updatePurchaseInvoice(id, updateData);
  const { getFirestore, doc, updateDoc, collection, query, where, getDocs } = await import('firebase/firestore');
  const db = getFirestore(app);
  await updateDoc(doc(db, 'purchase_invoices', id), updateData);

  // Sincroniza valor em aberto no Contas a Pagar quando houver 1 título pendente vinculado à nota
  if (updateData?.totalValue !== undefined && parseFloat(updateData.totalValue) > 0) {
    try {
      const q = query(collection(db, 'accounts_payable'), where('invoiceId', '==', id));
      const snap = await getDocs(q);
      const pendingDocs = snap.docs.filter(d => d.data().status === 'Pendente');
      if (pendingDocs.length === 1) {
        await updateDoc(doc(db, 'accounts_payable', pendingDocs[0].id), {
          amount: parseFloat(updateData.totalValue),
          updatedAt: new Date().toISOString()
        });
      }
    } catch (e) {
      console.warn('Erro ao sincronizar valor com Contas a Pagar:', e);
    }
  }

  return { id, ...updateData };
};

/**
 * Sincroniza todas as notas fiscais do estoque com o Contas a Pagar do Financeiro
 */
export const syncStockInvoicesToPayables = async () => {
  if (USE_MOCK) return mockFirestore.syncStockInvoicesToPayables ? mockFirestore.syncStockInvoicesToPayables() : { created: 0 };
  try {
    const invoices = await getPurchaseInvoices();
    const payables = await getAccountsPayable();
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);

    const normNum = (v) => String(v || '').trim().replace(/^0+/, '').toLowerCase();
    const normCnpj = (v) => String(v || '').replace(/\D/g, '');
    let createdCount = 0;

    for (const inv of invoices) {
      if (!inv.number) continue;
      const total = parseFloat(inv.totalValue || inv.totalAmount) || 0;
      if (total <= 0) continue;

      const invNum = normNum(inv.number);
      const invCnpj = normCnpj(inv.supplierCnpj || inv.cnpj);
      const invSupplier = String(inv.supplierName || inv.supplier || '').trim().toLowerCase();
      const invUnit = inv.unitId || 'betim';

      // Verifica se já existem lançamentos para esta nota (por ID, Chave de Acesso ou Número+Fornecedor+Unidade)
      const exists = payables.some(p => {
        if (p.invoiceId && p.invoiceId === inv.id) return true;
        if (p.accessKey && inv.accessKey && String(p.accessKey).trim() === String(inv.accessKey).trim()) return true;
        if (normNum(p.invoiceNumber) !== invNum) return false;
        if ((p.unitId || 'betim') !== invUnit) return false;
        const pCnpj = normCnpj(p.cnpj);
        if (invCnpj && pCnpj) return invCnpj === pCnpj;
        const pSup = String(p.supplier || '').trim().toLowerCase();
        return Boolean(invSupplier && pSup && (pSup === invSupplier || pSup.includes(invSupplier) || invSupplier.includes(pSup)));
      });

      if (!exists) {
        const isService = inv.invoiceType === 'service';
        const instList = (inv.installments && inv.installments.length > 0)
          ? inv.installments
          : [{ installmentNumber: '1/1', dueDate: inv.dueDate || inv.issueDate || inv.entryDate || new Date().toISOString().substring(0, 10), amount: total }];

        for (let idx = 0; idx < instList.length; idx++) {
          const inst = instList[idx];
          const instVal = parseFloat(inst.amount) || (instList.length === 1 ? total : 0);
          if (instVal <= 0) continue;
          const instBoletoUrl = inst.boletoUrl || (idx === 0 ? (inv.boletoUrl || '') : '');
          const instBoletoFileName = inst.boletoFileName || (idx === 0 ? (inv.boletoFileName || '') : '');
          const instDigitableLine = inst.digitableLine || (idx === 0 ? (inv.digitableLine || '') : '');
          const instNumLabel = inst.installmentNumber || `${idx + 1}/${instList.length}`;

          await addDoc(collection(db, 'accounts_payable'), {
            supplier: inv.supplierName || inv.supplier || 'Fornecedor Importado',
            cnpj: inv.supplierCnpj || inv.cnpj || '00.000.000/0001-00',
            description: `Entrada ${isService ? 'NFS-e' : 'NF-e'} Nº ${inv.number} (Parc. ${instNumLabel})`,
            amount: instVal,
            dueDate: inst.dueDate || inv.entryDate || new Date().toISOString().substring(0, 10),
            category: inv.serviceCategory || (isService ? 'Serviço/Utilidades' : 'Insumo Clínico'),
            invoiceNumber: inv.number,
            accessKey: inv.accessKey || '',
            documentType: isService ? 'NFS-e' : 'NF-e',
            installmentInfo: instNumLabel,
            status: 'Pendente',
            unitId: invUnit,
            unit: inv.unit || (invUnit === 'taguatinga' ? 'Taguatinga' : 'Betim'),
            invoiceId: inv.id,
            origin: 'stock_invoice',
            boletoUrl: instBoletoUrl,
            boletoFileName: instBoletoFileName,
            digitableLine: instDigitableLine,
            hasBoleto: Boolean(instBoletoUrl || instDigitableLine),
            createdAt: new Date().toISOString()
          });
          createdCount++;
        }
      }
    }

    return { createdCount };
  } catch (err) {
    console.error('Erro ao sincronizar notas do estoque:', err);
    throw err;
  }
};

export const getXmlImports = async () => {
  if (USE_MOCK) return mockFirestore.getXmlImports();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'xml_imports'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error('Erro Firestore export const getXmlImports =', e);
    return [];
  }
};

export const saveXmlImport = async (xmlData) => {
  if (USE_MOCK) return mockFirestore.saveXmlImport(xmlData);
  const { getFirestore, collection, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const ref = await addDoc(collection(db, 'xml_imports'), { ...xmlData, importDate: new Date().toISOString() });
  return { id: ref.id, ...xmlData };
};

export const getCostCenters = async () => {
  if (USE_MOCK || !mockFirestore) return mockFirestore.getCostCenters();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'cost_centers'));
    if (snap.empty) return mockFirestore.getCostCenters();
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => String(a.code || a.id).localeCompare(String(b.code || b.id), undefined, { numeric: true }));
  } catch (e) {
    return mockFirestore.getCostCenters();
  }
};

export const saveCostCenter = async (cc) => {
  const code = String(cc?.code || cc?.id || '').trim();
  const docId = String(cc?.id || code).trim();
  if (!docId) {
    throw new Error('Informe o código do centro de custo.');
  }
  const nowIso = new Date().toISOString();
  const payload = {
    id: docId,
    code,
    name: String(cc?.name || '').trim(),
    parentId: String(cc?.parentId || docId.split('.')[0] || '5'),
    parentName: String(cc?.parentName || '').trim(),
    unit: cc?.unit || 'Betim',
    updatedAt: nowIso
  };
  if (USE_MOCK || !mockFirestore) return payload;
  const { getFirestore, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await setDoc(doc(db, 'cost_centers', docId), payload, { merge: true });
  return payload;
};

export const deleteCostCenter = async (id) => {
  if (!id) return { success: false };
  if (USE_MOCK || !mockFirestore) return { success: true };
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'cost_centers', String(id)));
  return { success: true };
};

export const getBudgetPlans = async () => {
  if (USE_MOCK || !mockFirestore) return mockFirestore.getBudgetPlans();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'budget_plans'));
    if (snap.empty) return [];
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error('Erro ao ler budget_plans do Firestore:', e);
    return [];
  }
};

export const saveBudgetPlan = async (plan) => {
  if (USE_MOCK || !mockFirestore) return mockFirestore.saveBudgetPlan(plan);
  const { getFirestore, collection, addDoc, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (plan.id) {
    await setDoc(doc(db, 'budget_plans', plan.id), plan, { merge: true });
    return plan;
  }
  const ref = await addDoc(collection(db, 'budget_plans'), { ...plan, createdAt: new Date().toISOString() });
  return { id: ref.id, ...plan };
};

export const getAgreements = async () => {
  if (USE_MOCK || !mockFirestore) return mockFirestore.getAgreements();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'agreements'));
    if (snap.empty) return [];
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error('Erro ao ler agreements do Firestore:', e);
    return [];
  }
};

export const saveAgreement = async (agr) => {
  if (USE_MOCK || !mockFirestore) return mockFirestore.saveAgreement(agr);
  const { getFirestore, collection, addDoc, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  if (agr.id) {
    await setDoc(doc(db, 'agreements', agr.id), agr, { merge: true });
    return agr;
  }
  const ref = await addDoc(collection(db, 'agreements'), { ...agr, createdAt: new Date().toISOString() });
  return { id: ref.id, ...agr };
};

export const deleteBudgetPlan = async (id) => {
  if (USE_MOCK) return { success: true };
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'budget_plans', id));
  return { success: true };
};

export const deleteAgreement = async (id) => {
  if (USE_MOCK) return { success: true };
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'agreements', id));
  return { success: true };
};

export const saveAgreementInstallmentsBatch = async (installments = []) => {
  if (!Array.isArray(installments) || installments.length === 0) return [];
  if (USE_MOCK) {
    const saved = [];
    for (const item of installments) {
      saved.push(await mockFirestore.saveAccountsPayable(item));
    }
    return saved;
  }
  const { getFirestore, doc, writeBatch } = await import('firebase/firestore');
  const db = getFirestore(app);
  const nowIso = new Date().toISOString();

  for (let i = 0; i < installments.length; i += 400) {
    const chunk = installments.slice(i, i + 400);
    const batch = writeBatch(db);
    chunk.forEach((item) => {
      const { id, ...rest } = item;
      const docRef = doc(db, 'accounts_payable', id);
      batch.set(docRef, {
        ...rest,
        createdAt: item.createdAt || nowIso,
        updatedAt: nowIso
      }, { merge: true });
    });
    await batch.commit();
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const cached = localStorage.getItem('nexa_accounts_payable_cache');
      let list = cached ? JSON.parse(cached) : [];
      if (!Array.isArray(list)) list = [];
      const map = new Map(list.map(p => [p.id, p]));
      installments.forEach(item => map.set(item.id, item));
      localStorage.setItem('nexa_accounts_payable_cache', JSON.stringify([...map.values()]));
    } catch (_) {}
  }

  return installments;
};

export const deleteAgreementPendingPayables = async (agreementId) => {
  if (!agreementId) return { deletedCount: 0, keptPaidCount: 0 };
  if (USE_MOCK) return { deletedCount: 0, keptPaidCount: 0 };

  const { getFirestore, collection, query, where, getDocs, doc, writeBatch } = await import('firebase/firestore');
  const db = getFirestore(app);
  const qSnap = await getDocs(query(collection(db, 'accounts_payable'), where('agreementId', '==', agreementId)));

  const toDelete = [];
  let keptPaidCount = 0;
  qSnap.docs.forEach((d) => {
    const statusLow = String(d.data()?.status || '').trim().toLowerCase();
    if (statusLow === 'pago' || statusLow === 'paid' || statusLow === 'liquidado' || statusLow === 'quitado') {
      keptPaidCount += 1;
    } else {
      toDelete.push(d.id);
    }
  });

  for (let i = 0; i < toDelete.length; i += 400) {
    const chunk = toDelete.slice(i, i + 400);
    const batch = writeBatch(db);
    chunk.forEach((id) => batch.delete(doc(db, 'accounts_payable', id)));
    await batch.commit();
  }

  if (typeof localStorage !== 'undefined' && toDelete.length > 0) {
    try {
      const delSet = new Set(toDelete);
      const cached = localStorage.getItem('nexa_accounts_payable_cache');
      if (cached) {
        const list = JSON.parse(cached);
        if (Array.isArray(list)) {
          localStorage.setItem('nexa_accounts_payable_cache', JSON.stringify(list.filter(p => !delSet.has(p.id))));
        }
      }
    } catch (_) {}
  }

  return { deletedCount: toDelete.length, keptPaidCount };
};

export const deleteBankStatement = async (id) => {
  if (USE_MOCK) return { success: true };
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'bank_statements', id));
  return { success: true };
};

export const clearAllFinanceData = async () => {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem('sistema_indicadores_initial_cash_balance');
      localStorage.removeItem('sistema_indicadores_finance_dashboard_layout');
    } catch (e) {
      console.warn('Erro ao limpar localStorage financeiro:', e);
    }
  }
  if (USE_MOCK) {
    if (mockFirestore && mockFirestore.clearAllFinanceData) {
      return mockFirestore.clearAllFinanceData();
    }
    return { success: true };
  }
  const { getFirestore, collection, getDocs, writeBatch, doc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const cols = ['accounts_payable', 'accounts_receivable', 'debts', 'bank_statements', 'budget_plans', 'agreements', 'xml_imports'];

  for (const colName of cols) {
    const snap = await getDocs(collection(db, colName));
    if (snap.docs.length > 0) {
      const chunkSize = 400;
      for (let i = 0; i < snap.docs.length; i += chunkSize) {
        const chunk = snap.docs.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const d of chunk) {
          batch.delete(doc(db, colName, d.id));
        }
        await batch.commit();
      }
    }
  }
  return { success: true };
};

export const financialService = {
  clearAllFinanceData
};
