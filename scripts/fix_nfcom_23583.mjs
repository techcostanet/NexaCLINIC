import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * Corrige entrada acidental da NFCom Nº 23583 (N & K TECNOLOGIA LTDA, Modelo 62)
 * cadastrada como Nota de Produto, convertendo-a em Nota de Serviço, removendo
 * movimentação falsa de estoque e atualizando o Contas a Pagar + Modelos aprendidos.
 *
 * Uso (requer GOOGLE_APPLICATION_CREDENTIALS / ADC):
 *   node scripts/fix_nfcom_23583.mjs
 */
async function main() {
  if (!admin.apps.length) {
    admin.initializeApp({ projectId: 'nexa-index' });
  }
  const db = getFirestore();

  const DIGITABLE_LINE = '20890001091138451871540080175009716920000057442';
  const ACCESS_KEY = '31261202486232000127620010000235831057498832';
  const SUPPLIER_CNPJ = '02.486.232/0001-27';
  const SUPPLIER_NAME = 'N & K TECNOLOGIA LTDA';
  const SERVICE_DESC = '(+) EILD 01/12/2026 a 31/12/2026';
  const SERVICE_CAT = 'TI, Telecom & Softwares de Saúde';
  const NOTES = 'O pagamento desta Fatura/ Nota Fiscal não liquida débitos anteriores. Encargos moratórios: serão cobrados multa de 2% + 1% de juros ao mês, na fatura seguinte.';
  const BOLETO_INSTR = 'APOS O VENCIMENTO COBRAR 2% DE MULTA MAIS 1% DE MORA AO MES | ESTE BOLETO NAO QUITA DEBITOS ANTERIORES';
  const nowIso = new Date().toISOString();

  const [invSnap, txSnap, itemSnap, batchSnap, paySnap] = await Promise.all([
    db.collection('purchase_invoices').get(),
    db.collection('stock_transactions').get(),
    db.collection('inventory_items').get(),
    db.collection('product_batches').get(),
    db.collection('accounts_payable').get()
  ]);

  const isTargetSupplier = (cnpj, name) => {
    const cleanC = String(cnpj || '').replace(/\D/g, '');
    const normN = String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return cleanC === '02486232000127' || normN.includes('NKTECNOLOGIA') || normN.includes('NORTHTECNOLOGIA');
  };

  const targetInvoices = invSnap.docs.filter(d => {
    const x = d.data() || {};
    const numClean = String(x.number || '').replace(/^0+/, '');
    const hasEildItem = Array.isArray(x.items) && x.items.some(it => String(it.name || '').toUpperCase().includes('EILD 01/12/2026'));
    return x.accessKey === ACCESS_KEY || (numClean === '23583' && (isTargetSupplier(x.supplierCnpj, x.supplierName) || hasEildItem));
  });

  const batch = db.batch();
  const targetInvoiceIds = new Set(targetInvoices.map(d => d.id));
  const falseItemIds = new Set();

  for (const invDoc of targetInvoices) {
    const cur = invDoc.data() || {};
    for (const it of cur.items || []) {
      if (it?.itemId && it.itemId !== 'SERVICE_NO_STOCK') falseItemIds.add(it.itemId);
    }
    batch.set(invDoc.ref, {
      number: '23583',
      series: '1',
      competence: '12/2026',
      accessKey: ACCESS_KEY,
      issueDate: cur.issueDate || '2026-12-10',
      supplierName: SUPPLIER_NAME,
      supplierCnpj: SUPPLIER_CNPJ,
      invoiceType: 'service',
      documentModel: 'NFCom (Modelo 62)',
      serviceDescription: SERVICE_DESC,
      serviceCategory: SERVICE_CAT,
      notes: NOTES,
      totalValue: 574.42,
      digitableLine: cur.digitableLine || DIGITABLE_LINE,
      hasBoleto: true,
      items: [{ name: SERVICE_DESC, quantity: 1, price: 574.42, total: 574.42, isService: true }],
      installments: [{
        installmentNumber: '1/1',
        dueDate: '2027-01-15',
        amount: 574.42,
        digitableLine: cur.digitableLine || DIGITABLE_LINE,
        bankCode: '208',
        bankName: 'BTG Pactual',
        agencyCode: '0001-0 / 8017504-0',
        wallet: '1',
        nossoNumero: '40295',
        documentNumber: '73189',
        especieDoc: 'DM',
        boletoInstructions: BOLETO_INSTR
      }],
      updatedAt: nowIso
    }, { merge: true });
  }

  let removedTx = 0;
  let removedItems = 0;
  const remainingTxCounts = new Map();
  const deletedQty = new Map();

  for (const txDoc of txSnap.docs) {
    const tx = txDoc.data() || {};
    const notesUp = String(tx.notes || '').toUpperCase();
    const itemUp = String(tx.itemName || '').toUpperCase();
    const isFalse = (notesUp.includes('23583') && (notesUp.includes('NF') || itemUp.includes('EILD'))) || itemUp.includes('EILD 01/12/2026');
    if (isFalse) {
      if (tx.itemId) deletedQty.set(tx.itemId, (deletedQty.get(tx.itemId) || 0) + (parseFloat(tx.quantity) || 0));
      batch.delete(txDoc.ref);
      removedTx++;
    } else if (tx.itemId) {
      remainingTxCounts.set(tx.itemId, (remainingTxCounts.get(tx.itemId) || 0) + 1);
    }
  }

  for (const itDoc of itemSnap.docs) {
    const it = itDoc.data() || {};
    const nameUp = String(it.name || '').toUpperCase();
    if (nameUp.includes('EILD 01/12/2026') || falseItemIds.has(itDoc.id)) {
      if ((remainingTxCounts.get(itDoc.id) || 0) === 0 && nameUp.includes('EILD')) {
        batch.delete(itDoc.ref);
        removedItems++;
      } else {
        const dec = deletedQty.get(itDoc.id) || 0;
        if (dec > 0) {
          batch.set(itDoc.ref, { currentStock: Math.max(0, (parseFloat(it.currentStock) || 0) - dec), updatedAt: nowIso }, { merge: true });
        }
      }
    }
  }

  for (const bDoc of batchSnap.docs) {
    const b = bDoc.data() || {};
    if (String(b.invoiceNumber || '').replace(/^0+/, '') === '23583' || String(b.itemName || '').toUpperCase().includes('EILD 01/12/2026')) {
      batch.delete(bDoc.ref);
    }
  }

  let updatedPayables = 0;
  for (const pDoc of paySnap.docs) {
    const p = pDoc.data() || {};
    const numClean = String(p.invoiceNumber || '').replace(/^0+/, '');
    if ((p.invoiceId && targetInvoiceIds.has(p.invoiceId)) || p.accessKey === ACCESS_KEY || (numClean === '23583' && isTargetSupplier(p.cnpj, p.supplier))) {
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
      updatedPayables++;
    }
  }

  await batch.commit();
  await db.collection('settings').doc('nfcom_23583_fix_v1').set({
    completed: true,
    fixedInvoiceCount: targetInvoices.length,
    removedTx,
    removedItems,
    updatedPayables,
    fixedAt: nowIso
  }, { merge: true });

  console.log({ fixedInvoices: targetInvoices.length, removedTx, removedItems, updatedPayables });
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
