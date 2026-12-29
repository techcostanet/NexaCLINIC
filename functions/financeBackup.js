// ============================================================
// Backup Semanal Automático do Módulo Financeiro (.FINANCE)
// Geração de 3 planilhas Excel (.xlsx) em memória + Resumo Executivo
// ============================================================

const XLSX = require('xlsx');

const DEFAULT_FINANCE_WEEKLY_BACKUP = {
  enabled: true,
  dayOfWeek: 1, // 0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb
  sendHour: 8,  // 08:00 America/Sao_Paulo
  recipients: 'financeiro@dialize.com.br',
  includePayable: true,
  includeReceivable: true,
  includeAgreements: true,
  scope: 'all', // 'all' | 'current_year_and_open'
  includeSummaryInBody: true
};

const WEEKDAY_LABELS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

const CLOSED_STATUS_SET = new Set([
  'pago',
  'paga',
  'recebido',
  'recebida',
  'quitado',
  'quitada',
  'cancelado',
  'cancelada',
  'liquidado',
  'liquidada'
]);

function normalizeText(v) {
  return String(v || '').trim().toLowerCase();
}

function isClosedStatus(status) {
  const s = normalizeText(status);
  if (!s) return false;
  if (CLOSED_STATUS_SET.has(s)) return true;
  return s.includes('pago') || s.includes('recebid') || s.includes('quitad') || s.includes('cancelad') || s.includes('liquidad');
}

function parseAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value === null || value === undefined || value === '') return 0;
  const s = String(value).replace(/[R$\s]/g, '');
  if (!s) return 0;
  let norm = s;
  if (s.includes(',') && s.includes('.')) {
    norm = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',')) {
    norm = s.replace(',', '.');
  }
  const n = parseFloat(norm);
  return Number.isFinite(n) ? n : 0;
}

function formatDateBr(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[1]}/${br[2]}/${br[3]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function toIsoDate(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return '';
}

function formatCurrencyBrl(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function addDaysIso(isoDateStr, days) {
  const [y, m, d] = isoDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function parseRecipientEmails(raw) {
  const tokens = Array.isArray(raw)
    ? raw
    : String(raw || '').split(/[,;\s\n]+/);
  const seen = new Set();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const out = [];
  for (const t of tokens) {
    const email = String(t || '').trim().toLowerCase();
    if (email && emailRegex.test(email) && !seen.has(email)) {
      seen.add(email);
      out.push(email);
    }
  }
  return out;
}

function filterItemsByScope(items = [], scope = 'all', currentYear = new Date().getFullYear(), type = 'payable') {
  const list = Array.isArray(items) ? items : [];
  if (scope !== 'current_year_and_open') {
    return list;
  }
  const yearStr = String(currentYear);
  return list.filter((item) => {
    if (!isClosedStatus(item?.status)) {
      return true;
    }
    const candidates = type === 'agreements'
      ? [item?.firstDueDate, item?.updatedAt, item?.createdAt]
      : [item?.dueDate, item?.paymentDate, item?.paidAt, item?.createdAt];
    return candidates.some((c) => toIsoDate(c).startsWith(yearStr));
  });
}

function enrichAgreementsWithBalance(agreements = [], payables = []) {
  const payablesByAgreement = new Map();
  for (const p of (payables || [])) {
    if (!p?.agreementId) continue;
    const key = String(p.agreementId);
    if (!payablesByAgreement.has(key)) payablesByAgreement.set(key, []);
    payablesByAgreement.get(key).push(p);
  }

  return (agreements || []).map((ag) => {
    const linked = payablesByAgreement.get(String(ag.id || '')) || [];
    const totalAmount = parseAmount(ag.totalAmount || ag.amount);
    const installmentCount = Math.max(0, parseInt(ag.installmentCount, 10) || linked.length || 0);

    let paidCount = 0;
    let paidAmount = 0;
    let openAmount = 0;

    if (linked.length > 0) {
      for (const lp of linked) {
        const val = parseAmount(lp.amount);
        if (isClosedStatus(lp.status)) {
          paidCount++;
          paidAmount += val;
        } else {
          openAmount += val;
        }
      }
    } else {
      paidCount = Math.max(0, parseInt(ag.paidInstallments, 10) || 0);
      const instVal = parseAmount(ag.installmentAmount) || (installmentCount > 0 ? totalAmount / installmentCount : 0);
      paidAmount = Number((paidCount * instVal).toFixed(2));
      openAmount = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
    }

    const isActive = !isClosedStatus(ag.status) && (linked.length > 0 ? openAmount > 0.01 : paidCount < installmentCount || openAmount > 0.01);
    return {
      ...ag,
      _linkedCount: linked.length,
      _paidCount: paidCount,
      _paidAmount: Number(paidAmount.toFixed(2)),
      _openAmount: Number(openAmount.toFixed(2)),
      _totalAmount: Number((totalAmount || (paidAmount + openAmount)).toFixed(2)),
      _isActive: isActive
    };
  });
}

function computeFinanceWeeklySummary({ payables = [], receivables = [], agreements = [], referenceDateStr }) {
  const today = toIsoDate(referenceDateStr) || new Date().toISOString().slice(0, 10);
  const weekEnd = addDaysIso(today, 7);

  let payableOverdueCount = 0;
  let payableOverdueTotal = 0;
  let payableWeekCount = 0;
  let payableWeekTotal = 0;
  let payableOpenCount = 0;
  let payableOpenTotal = 0;

  for (const p of (payables || [])) {
    if (isClosedStatus(p?.status)) continue;
    const val = parseAmount(p?.amount);
    const due = toIsoDate(p?.dueDate);
    payableOpenCount++;
    payableOpenTotal += val;
    if (due && due < today) {
      payableOverdueCount++;
      payableOverdueTotal += val;
    } else if (due && due >= today && due <= weekEnd) {
      payableWeekCount++;
      payableWeekTotal += val;
    }
  }

  let receivableWeekCount = 0;
  let receivableWeekTotal = 0;
  let receivableOpenCount = 0;
  let receivableOpenTotal = 0;

  for (const r of (receivables || [])) {
    if (isClosedStatus(r?.status)) continue;
    const val = parseAmount(r?.amount);
    const due = toIsoDate(r?.dueDate);
    receivableOpenCount++;
    receivableOpenTotal += val;
    if (due && due >= today && due <= weekEnd) {
      receivableWeekCount++;
      receivableWeekTotal += val;
    }
  }

  const enrichedAgr = enrichAgreementsWithBalance(agreements, payables);
  const activeAgr = enrichedAgr.filter(a => a._isActive);
  const agreementsActiveBalance = activeAgr.reduce((acc, a) => acc + a._openAmount, 0);

  return {
    referenceDate: today,
    weekEndDate: weekEnd,
    payableOverdueCount,
    payableOverdueTotal: Number(payableOverdueTotal.toFixed(2)),
    payableWeekCount,
    payableWeekTotal: Number(payableWeekTotal.toFixed(2)),
    payableOpenCount,
    payableOpenTotal: Number(payableOpenTotal.toFixed(2)),
    receivableWeekCount,
    receivableWeekTotal: Number(receivableWeekTotal.toFixed(2)),
    receivableOpenCount,
    receivableOpenTotal: Number(receivableOpenTotal.toFixed(2)),
    agreementsActiveCount: activeAgr.length,
    agreementsActiveBalance: Number(agreementsActiveBalance.toFixed(2)),
    counts: {
      payable: (payables || []).length,
      receivable: (receivables || []).length,
      agreements: (agreements || []).length
    }
  };
}

function makeWorkbookBuffer(rows, sheetName, colWidths) {
  const safeRows = rows.length > 0 ? rows : [{ 'Aviso': 'Nenhum registro encontrado para o escopo selecionado.' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  if (Array.isArray(colWidths) && colWidths.length > 0 && rows.length > 0) {
    ws['!cols'] = colWidths.map(wch => ({ wch }));
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

function buildFinanceExcelBuffers({ payables = [], receivables = [], agreements = [], costCentersMap = {}, config = {}, dateIso }) {
  const cfg = { ...DEFAULT_FINANCE_WEEKLY_BACKUP, ...config };
  const safeDate = dateIso || new Date().toISOString().slice(0, 10);
  const currentYear = Number(safeDate.slice(0, 4)) || new Date().getFullYear();

  const attachments = [];
  const meta = [];
  const xlsxContentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

  if (cfg.includePayable !== false) {
    const scopedPayables = filterItemsByScope(payables, cfg.scope, currentYear, 'payable')
      .slice()
      .sort((a, b) => toIsoDate(a?.dueDate).localeCompare(toIsoDate(b?.dueDate)));

    const rows = scopedPayables.map((p, idx) => ({
      'Nº': idx + 1,
      'Fornecedor': p.supplier || '',
      'CNPJ': p.cnpj || '',
      'Descrição': p.description || '',
      'Nota Fiscal': p.invoiceNumber || '',
      'Centro de Custo': p.costCenterId ? (costCentersMap[p.costCenterId] || p.costCenterId) : '',
      'Categoria': p.category || '',
      'Unidade': p.unit || p.unitId || '',
      'Vencimento': formatDateBr(p.dueDate),
      'Pagamento': formatDateBr(p.paymentDate || p.paidAt),
      'Valor (R$)': Number(parseAmount(p.amount).toFixed(2)),
      'Meio': p.paymentMethod || '',
      'Banco': p.bankAccount || '',
      'Natureza': p.natureType || '',
      'Status': p.status || 'Pendente',
      'Parcela': p.installmentNumber ? `${p.installmentNumber}/${p.installmentTotal || ''}` : '',
      'Linha Digitável': p.digitableLine || '',
      'Observações': p.notes || ''
    }));

    const filename = `Contas_a_Pagar_${safeDate}.xlsx`;
    attachments.push({
      filename,
      content: makeWorkbookBuffer(rows, 'Contas a Pagar', [5, 32, 20, 34, 15, 24, 24, 12, 12, 12, 14, 12, 14, 22, 12, 10, 36, 30]),
      contentType: xlsxContentType
    });
    meta.push({ key: 'payable', label: 'Pagar', filename, rows: scopedPayables.length });
  }

  if (cfg.includeReceivable !== false) {
    const scopedReceivables = filterItemsByScope(receivables, cfg.scope, currentYear, 'receivable')
      .slice()
      .sort((a, b) => toIsoDate(a?.dueDate).localeCompare(toIsoDate(b?.dueDate)));

    const rows = scopedReceivables.map((r, idx) => ({
      'Nº': idx + 1,
      'Cliente': r.client || r.payer || '',
      'Descrição': r.description || '',
      'Categoria': r.category || '',
      'Nota Fiscal': r.invoiceNumber || '',
      'Unidade': r.unit || r.unitId || '',
      'Vencimento': formatDateBr(r.dueDate),
      'Recebimento': formatDateBr(r.paymentDate || r.receivedAt),
      'Valor (R$)': Number(parseAmount(r.amount).toFixed(2)),
      'Meio': r.paymentMethod || '',
      'Banco': r.bankAccount || '',
      'Status': r.status || 'Pendente',
      'Observações': r.notes || ''
    }));

    const filename = `Contas_a_Receber_${safeDate}.xlsx`;
    attachments.push({
      filename,
      content: makeWorkbookBuffer(rows, 'Contas a Receber', [5, 32, 34, 22, 15, 12, 12, 12, 14, 12, 14, 12, 30]),
      contentType: xlsxContentType
    });
    meta.push({ key: 'receivable', label: 'Receber', filename, rows: scopedReceivables.length });
  }

  if (cfg.includeAgreements !== false) {
    const enriched = enrichAgreementsWithBalance(agreements, payables);
    const scopedAgreements = filterItemsByScope(enriched, cfg.scope, currentYear, 'agreements')
      .slice()
      .sort((a, b) => String(a?.supplier || '').localeCompare(String(b?.supplier || ''), 'pt-BR'));

    const rows = scopedAgreements.map((ag, idx) => ({
      'Nº': idx + 1,
      'Fornecedor': ag.supplier || '',
      'CNPJ': ag.cnpj || '',
      'Centro de Custo': ag.costCenterId ? (costCentersMap[ag.costCenterId] || ag.costCenterId) : '',
      'Unidade': ag.unit || ag.unitId || '',
      'Valor Total (R$)': ag._totalAmount,
      'Parcelas': ag.installmentCount || ag._linkedCount || '',
      'Valor Parcela (R$)': Number(parseAmount(ag.installmentAmount).toFixed(2)),
      'Pagas': ag._paidCount,
      'Valor Pago (R$)': ag._paidAmount,
      'Saldo Aberto (R$)': ag._openAmount,
      'Dia Vencimento': ag.dueDay || '',
      '1º Vencimento': formatDateBr(ag.firstDueDate),
      'Status': ag._isActive ? 'Ativo' : (ag.status || 'Quitado'),
      'Observações': ag.notes || ''
    }));

    const filename = `Acordos_${safeDate}.xlsx`;
    attachments.push({
      filename,
      content: makeWorkbookBuffer(rows, 'Acordos', [5, 32, 20, 24, 12, 16, 10, 16, 8, 16, 16, 14, 14, 12, 36]),
      contentType: xlsxContentType
    });
    meta.push({ key: 'agreements', label: 'Acordos', filename, rows: scopedAgreements.length });
  }

  return { attachments, meta };
}

function buildFinanceBackupEmail({ summary, meta, config = {}, dateBr, isTest = false }) {
  const cfg = { ...DEFAULT_FINANCE_WEEKLY_BACKUP, ...config };
  const scopeLabel = cfg.scope === 'current_year_and_open'
    ? 'Ano atual + títulos em aberto'
    : 'Base completa';
  const subjectPrefix = isTest ? '[TESTE] ' : '';
  const subject = `${subjectPrefix}Backup Semanal Financeiro — ${dateBr}`;

  const filesText = meta.map(m => `- ${m.filename} (${m.rows} registro(s))`).join('\n');
  const summaryText = cfg.includeSummaryInBody !== false
    ? `\nResumo Executivo (${dateBr}):\n` +
      `- Pagar (em atraso): ${summary.payableOverdueCount} título(s) | ${formatCurrencyBrl(summary.payableOverdueTotal)}\n` +
      `- Pagar (próximos 7 dias): ${summary.payableWeekCount} título(s) | ${formatCurrencyBrl(summary.payableWeekTotal)}\n` +
      `- Pagar (total em aberto): ${summary.payableOpenCount} título(s) | ${formatCurrencyBrl(summary.payableOpenTotal)}\n` +
      `- Receber (próximos 7 dias): ${summary.receivableWeekCount} título(s) | ${formatCurrencyBrl(summary.receivableWeekTotal)}\n` +
      `- Receber (total em aberto): ${summary.receivableOpenCount} título(s) | ${formatCurrencyBrl(summary.receivableOpenTotal)}\n` +
      `- Acordos ativos: ${summary.agreementsActiveCount} | Saldo: ${formatCurrencyBrl(summary.agreementsActiveBalance)}\n`
    : '';

  const textBody =
    `${isTest ? '[ENVIO DE TESTE]\n\n' : ''}Segue em anexo o backup semanal em Excel do módulo Financeiro (.FINANCE) do Nex-Ai CLINIC.\n` +
    `Escopo: ${scopeLabel}\n` +
    summaryText +
    `\nPlanilhas anexadas:\n${filesText}\n\n` +
    `Enviado automaticamente via Nex-Ai CLINIC.`;

  const summaryHtml = cfg.includeSummaryInBody !== false
    ? `
      <div style="margin: 18px 0;">
        <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.04em;">
          Resumo Executivo (${dateBr})
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: separate; border-spacing: 8px 8px; margin: -8px;">
          <tr>
            <td style="width: 50%; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 12px;">
              <div style="font-size: 11px; font-weight: 700; color: #991b1b; text-transform: uppercase;">Pagar — Atrasados</div>
              <div style="font-size: 18px; font-weight: 800; color: #b91c1c; margin-top: 2px;">${formatCurrencyBrl(summary.payableOverdueTotal)}</div>
              <div style="font-size: 11px; color: #7f1d1d;">${summary.payableOverdueCount} título(s)</div>
            </td>
            <td style="width: 50%; background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 12px;">
              <div style="font-size: 11px; font-weight: 700; color: #92400e; text-transform: uppercase;">Pagar — Próx. 7 dias</div>
              <div style="font-size: 18px; font-weight: 800; color: #b45309; margin-top: 2px;">${formatCurrencyBrl(summary.payableWeekTotal)}</div>
              <div style="font-size: 11px; color: #78350f;">${summary.payableWeekCount} título(s)</div>
            </td>
          </tr>
          <tr>
            <td style="width: 50%; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px;">
              <div style="font-size: 11px; font-weight: 700; color: #065f46; text-transform: uppercase;">Receber — Próx. 7 dias</div>
              <div style="font-size: 18px; font-weight: 800; color: #047857; margin-top: 2px;">${formatCurrencyBrl(summary.receivableWeekTotal)}</div>
              <div style="font-size: 11px; color: #064e3b;">${summary.receivableWeekCount} título(s) • Total aberto: ${formatCurrencyBrl(summary.receivableOpenTotal)}</div>
            </td>
            <td style="width: 50%; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; padding: 12px;">
              <div style="font-size: 11px; font-weight: 700; color: #075985; text-transform: uppercase;">Acordos Ativos</div>
              <div style="font-size: 18px; font-weight: 800; color: #0369a1; margin-top: 2px;">${formatCurrencyBrl(summary.agreementsActiveBalance)}</div>
              <div style="font-size: 11px; color: #0c4a6e;">${summary.agreementsActiveCount} acordo(s) em andamento</div>
            </td>
          </tr>
        </table>
        <div style="font-size: 12px; color: #475569; margin-top: 10px;">
          Total geral em aberto a pagar: <strong>${formatCurrencyBrl(summary.payableOpenTotal)}</strong> (${summary.payableOpenCount} título(s))
        </div>
      </div>`
    : '';

  const filesRowsHtml = meta.map(m => `
    <tr>
      <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #0f172a; font-weight: 600;">${m.filename}</td>
      <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #334155; text-align: right;">${m.rows} registro(s)</td>
    </tr>
  `).join('');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #0f172a 0%, #0e7490 100%); color: #ffffff; padding: 20px 24px;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.85;">Nex-Ai CLINIC • Financeiro</div>
        <h1 style="margin: 4px 0 0; font-size: 20px; font-weight: 800;">${isTest ? '[TESTE] ' : ''}Backup Semanal Financeiro</h1>
        <div style="font-size: 12px; opacity: 0.9; margin-top: 4px;">Gerado em ${dateBr} • Escopo: ${scopeLabel}</div>
      </div>
      <div style="padding: 20px 24px;">
        <p style="margin: 0 0 12px; font-size: 14px; color: #334155; line-height: 1.5;">
          Olá! Segue em anexo a cópia de segurança semanal em formato Excel (<strong>.xlsx</strong>) dos registros do módulo Financeiro (<strong>.FINANCE</strong>).
        </p>
        ${summaryHtml}
        <div style="margin-top: 16px;">
          <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em;">
            Planilhas Anexadas
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <thead>
              <tr style="background: #f8fafc;">
                <th style="padding: 8px 10px; text-align: left; font-size: 11px; color: #475569; text-transform: uppercase;">Arquivo</th>
                <th style="padding: 8px 10px; text-align: right; font-size: 11px; color: #475569; text-transform: uppercase;">Linhas</th>
              </tr>
            </thead>
            <tbody>${filesRowsHtml}</tbody>
          </table>
        </div>
        <p style="margin: 18px 0 0; font-size: 11px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 12px;">
          E-mail enviado automaticamente toda ${WEEKDAY_LABELS[Number(cfg.dayOfWeek)] || 'Segunda-feira'} às ${String(cfg.sendHour ?? 8).padStart(2, '0')}:00. Para ajustar destinatários, horário ou planilhas, acesse <strong>.CONFIG &gt; Financeiro</strong>.
        </p>
      </div>
    </div>
  `;

  return { subject, textBody, htmlBody, scopeLabel };
}

module.exports = {
  DEFAULT_FINANCE_WEEKLY_BACKUP,
  WEEKDAY_LABELS,
  parseRecipientEmails,
  filterItemsByScope,
  enrichAgreementsWithBalance,
  computeFinanceWeeklySummary,
  buildFinanceExcelBuffers,
  buildFinanceBackupEmail
};
