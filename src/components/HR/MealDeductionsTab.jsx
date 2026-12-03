import React, { useState, useEffect, useMemo } from 'react';
import {
  Utensils,
  Search,
  Calendar,
  Download,
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Plus,
  Printer,
  Settings,
  Ticket,
  XCircle,
  Users,
  UserPlus,
  PenTool,
  Trash2,
  Power
} from 'lucide-react';
import {
  getMonthlyMealSummary,
  resetEmployeeMealPassword,
  getTodayDateStr,
  getMealSettings,
  updateMealSettings,
  getMealPackages,
  createMealPackage,
  cancelMealPackage,
  getOutsourcedWorkers,
  registerOutsourcedWorker,
  updateOutsourcedWorkerStatus,
  deleteOutsourcedWorker,
  cleanupMealTestOrdersPabloAdrianV1,
  MEAL_PACKAGE_SIZES
} from '../../services/firebase/mealService';
import { getEmployees } from '../../services/firebase/hrService';
import { formatCurrency, formatDateBR } from '../../services/firebase/foodWasteService';
import SearchableEmployeeSelect from './SearchableEmployeeSelect';

export default function MealDeductionsTab({ employees: propEmployees = [], currentUser = null }) {
  const currentMonth = getTodayDateStr().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [subTab, setSubTab] = useState('pacotes'); // 'pacotes' | 'fechamento' | 'terceirizados'
  const [summaryData, setSummaryData] = useState([]);
  const [packagesData, setPackagesData] = useState([]);
  const [outsourcedList, setOutsourcedList] = useState([]);
  const [employeesList, setEmployeesList] = useState(propEmployees || []);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Filtros combináveis de gerenciamento e relatório
  const [filterUserType, setFilterUserType] = useState('todos'); // 'todos' | 'funcionarios' | 'terceirizados'
  const [filterAcceptance, setFilterAcceptance] = useState('todos'); // 'todos' | 'aceito' | 'pendente' | 'recusado'
  const [filterPkgStatus, setFilterPkgStatus] = useState('todos'); // 'todos' | 'ativo' | 'concluido' | 'cancelado'

  // Modal de Detalhes / Assinatura
  const [selectedEmployeeOrders, setSelectedEmployeeOrders] = useState(null);
  const [viewingSignaturePkg, setViewingSignaturePkg] = useState(null);

  // Modal de Liberação de Pacote
  const [showPackageModal, setShowPackageModal] = useState(false);
  const [pkgTargetType, setPkgTargetType] = useState('funcionario'); // 'funcionario' | 'terceirizado'
  const [pkgEmployeeId, setPkgEmployeeId] = useState('');
  const [pkgQuantity, setPkgQuantity] = useState(22);
  const [pkgMonth, setPkgMonth] = useState(currentMonth);
  const [pkgNotes, setPkgNotes] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);

  // Modal de Cadastro Manual de Terceirizado pelo RH
  const [showOutsourcedModal, setShowOutsourcedModal] = useState(false);
  const [outCpf, setOutCpf] = useState('');
  const [outName, setOutName] = useState('');
  const [outCompany, setOutCompany] = useState('');
  const [savingOutsourced, setSavingOutsourced] = useState(false);

  // Modal de Configuração de Valores
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configForm, setConfigForm] = useState({
    packageMealPrice: 2.00,
    requirePackage: true
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // Estado de Reset de Senha / Toast
  const [resettingId, setResettingId] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  useEffect(() => {
    if (propEmployees && propEmployees.length > 0) {
      setEmployeesList(propEmployees);
    } else {
      getEmployees().then(list => setEmployeesList(list || [])).catch(() => {});
    }
  }, [propEmployees]);

  const activeEmployees = useMemo(() => {
    return (employeesList || [])
      .filter(e => e.status !== 'Inativo' && e.status !== 'inactive')
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [employeesList]);

  const activeOutsourced = useMemo(() => {
    return (outsourcedList || [])
      .filter(o => o.status !== 'Inativo' && o.status !== 'inactive')
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [outsourcedList]);

  const loadData = async () => {
    setLoading(true);
    try {
      await cleanupMealTestOrdersPabloAdrianV1();
      const [summary, pkgs, sets, outs] = await Promise.all([
        getMonthlyMealSummary(selectedMonth),
        getMealPackages(showAllMonths ? 'all' : selectedMonth),
        getMealSettings(),
        getOutsourcedWorkers()
      ]);
      setSummaryData(summary);
      setPackagesData(pkgs);
      setSettings(sets);
      setOutsourcedList(outs || []);
      setConfigForm({
        packageMealPrice: Number(sets?.packageMealPrice ?? 2.00),
        requirePackage: sets?.requirePackage !== false
      });
    } catch (err) {
      console.error('Erro ao buscar dados de marmitas no RH:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    setPkgMonth(selectedMonth);
  }, [selectedMonth, showAllMonths]);

  const unitPrice = Number(settings?.packageMealPrice ?? 2.00);

  // Estatísticas globais do mês
  const stats = useMemo(() => {
    const activePkgs = packagesData.filter(p => p.status !== 'cancelado');
    const totalPackages = activePkgs.length;
    const totalMealsBought = activePkgs.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
    const totalMarmitas = summaryData.reduce((sum, d) => sum + d.totalOrders, 0);
    const totalDiscount = summaryData.reduce((sum, d) => sum + d.totalDiscount, 0);

    return {
      pacotes: totalPackages,
      creditos: totalMealsBought,
      marmitas: totalMarmitas,
      desconto: totalDiscount
    };
  }, [summaryData, packagesData]);

  // Filtro combinado de pacotes
  const filteredPackages = useMemo(() => {
    return packagesData.filter(p => {
      const isOut = Boolean(p.isOutsourced || String(p.employeeId || '').startsWith('out-'));
      if (filterUserType === 'funcionarios' && isOut) return false;
      if (filterUserType === 'terceirizados' && !isOut) return false;

      const accStatus = p.acceptanceStatus || 'aceito'; // retrocompatibilidade
      if (filterAcceptance !== 'todos' && accStatus !== filterAcceptance) return false;

      const isCancelled = p.status === 'cancelado';
      const isCompleted = !isCancelled && (p.status === 'concluido' || (Number(p.remainingMeals) || 0) === 0);
      const effectiveStatus = isCancelled ? 'cancelado' : isCompleted ? 'concluido' : 'ativo';
      if (filterPkgStatus !== 'todos' && effectiveStatus !== filterPkgStatus) return false;

      if (search) {
        const q = search.toLowerCase();
        const name = (p.employeeName || '').toLowerCase();
        const cpf = (p.employeeCpf || '').replace(/\D/g, '');
        const sector = (p.sector || '').toLowerCase();
        const cleanQ = q.replace(/\D/g, '');
        if (!name.includes(q) && (!cleanQ || !cpf.includes(cleanQ)) && !sector.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [packagesData, search, filterUserType, filterAcceptance, filterPkgStatus]);

  // Filtro combinado de fechamento
  const filteredList = useMemo(() => {
    return summaryData.filter(d => {
      const isOut = Boolean(d.isOutsourced || String(d.employeeId || '').startsWith('out-'));
      if (filterUserType === 'funcionarios' && isOut) return false;
      if (filterUserType === 'terceirizados' && !isOut) return false;

      if (search) {
        const q = search.toLowerCase();
        const name = (d.employeeName || '').toLowerCase();
        const cpf = (d.employeeCpf || '').replace(/\D/g, '');
        const sector = (d.sector || '').toLowerCase();
        const cleanQ = q.replace(/\D/g, '');
        if (!name.includes(q) && (!cleanQ || !cpf.includes(cleanQ)) && !sector.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [summaryData, search, filterUserType]);

  // Filtro de terceirizados
  const filteredOutsourced = useMemo(() => {
    if (!search) return outsourcedList;
    const q = search.toLowerCase();
    const cleanQ = q.replace(/\D/g, '');
    return outsourcedList.filter(o => {
      const name = (o.name || '').toLowerCase();
      const cpf = (o.cleanCpf || o.cpf || '').replace(/\D/g, '');
      const sector = (o.sector || '').toLowerCase();
      return name.includes(q) || (cleanQ && cpf.includes(cleanQ)) || sector.includes(q);
    });
  }, [outsourcedList, search]);

  // Impressão do Termo de Autorização de Desconto em Folha (Contabilidade)
  const printPackageTerm = (pkg) => {
    const win = window.open('', '_blank', 'width=820,height=900');
    if (!win) {
      setToastMsg({ type: 'error', text: 'Permita pop-ups no navegador para imprimir o termo de assinatura.' });
      return;
    }

    const refParts = String(pkg.referenceMonth || selectedMonth).split('-');
    const refFormatted = refParts.length === 2 ? `${refParts[1]}/${refParts[0]}` : pkg.referenceMonth;
    const issuedDate = pkg.createdAt ? new Date(pkg.createdAt).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR');

    win.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Termo de Vale Refeição - ${pkg.employeeName}</title>
        <style>
          @page { size: A4; margin: 18mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; line-height: 1.5; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 20px; }
          .brand { font-size: 20px; font-weight: 800; color: #0f172a; }
          .brand span { color: #0284c7; }
          .doc-title { font-size: 16px; font-weight: 700; text-transform: uppercase; text-align: center; background: #f1f5f9; padding: 10px; border-radius: 6px; margin-bottom: 20px; letter-spacing: 0.03em; }
          .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 18px; margin-bottom: 18px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; font-size: 13px; }
          .field-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; display: block; }
          .field-val { font-size: 14px; font-weight: 600; color: #0f172a; }
          .highlight-box { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 14px 18px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
          .declaration { font-size: 13px; text-align: justify; margin-bottom: 42px; color: #1e293b; }
          .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 50px; }
          .sig-line { border-top: 1px solid #334155; padding-top: 6px; text-align: center; font-size: 12px; color: #334155; }
          .footer { margin-top: 36px; font-size: 11px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 8px; display: flex; justify-content: space-between; }
          .cut-line { border-top: 1px dashed #94a3b8; margin: 32px 0; text-align: center; font-size: 10px; color: #94a3b8; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">Nex-Ai <span>CLINIC</span></div>
          <div style="font-size: 12px; color: #475569; text-align: right;">
            <strong>Recursos Humanos & Contabilidade</strong><br/>
            Protocolo: ${pkg.id}
          </div>
        </div>

        <div class="doc-title">Termo de Liberação de Pacote de Vale Refeição e Autorização de Desconto em Folha</div>

        <div class="box">
          <div class="grid">
            <div>
              <span class="field-label">Colaborador</span>
              <span class="field-val">${pkg.employeeName}</span>
            </div>
            <div>
              <span class="field-label">CPF</span>
              <span class="field-val">${pkg.employeeCpf || 'Não informado'}</span>
            </div>
            <div>
              <span class="field-label">Setor</span>
              <span class="field-val">${pkg.sector || 'Geral'}</span>
            </div>
            <div>
              <span class="field-label">Competência (Folha)</span>
              <span class="field-val">${refFormatted}</span>
            </div>
          </div>
        </div>

        <div class="highlight-box">
          <div>
            <span class="field-label">Pacote Adquirido</span>
            <span style="font-size: 18px; font-weight: 800; color: #0284c7;">${pkg.quantity} Refeições (Almoço)</span>
          </div>
          <div>
            <span class="field-label">Valor Unitário</span>
            <span class="field-val">${formatCurrency(pkg.unitPrice)}</span>
          </div>
          <div style="text-align: right;">
            <span class="field-label">Total a Descontar em Folha</span>
            <span style="font-size: 20px; font-weight: 800; color: #dc2626;">${formatCurrency(pkg.totalValue)}</span>
          </div>
        </div>

        <div class="declaration">
          Declaro para os devidos fins contábeis e trabalhistas que recebi a liberação do pacote com <strong>${pkg.quantity} (refeições)</strong> no sistema de marmitas da clínica, pelo valor unitário subsidiado de <strong>${formatCurrency(pkg.unitPrice)}</strong> por refeição, totalizando <strong>${formatCurrency(pkg.totalValue)}</strong>. Autorizo expressamente o desconto integral deste valor na minha folha de pagamento referente à competência <strong>${refFormatted}</strong>, estando ciente de que a utilização das refeições deve ser solicitada diariamente através do Portal do Colaborador dentro dos horários limite estabelecidos.
          ${pkg.notes ? `<br/><br/><strong>Observação:</strong> ${pkg.notes}` : ''}
        </div>

        <div style="font-size: 13px; margin-bottom: 12px;">
          Emitido em: ${issuedDate} &nbsp;|&nbsp; Liberado por: ${pkg.createdBy || 'RH'}
        </div>

        <div class="signatures">
          <div class="sig-line">
            ${pkg.signatureDataUrl ? `
              <div style="margin-bottom: 6px;">
                <img src="${pkg.signatureDataUrl}" alt="Assinatura Digital" style="max-height: 60px; max-width: 220px; object-fit: contain;" />
                <div style="font-size: 10px; color: #059669; font-weight: 700;">✓ Assinado digitalmente em ${pkg.acceptedAt ? new Date(pkg.acceptedAt).toLocaleString('pt-BR') : ''}</div>
              </div>
            ` : '<div style="height: 45px;"></div>'}
            <strong>${pkg.employeeName}</strong><br/>
            CPF: ${pkg.employeeCpf || '___.___.___-__'} (${pkg.isOutsourced ? 'Terceirizado' : 'Funcionário'})<br/>
            Assinatura do Titular
          </div>
          <div class="sig-line">
            <div style="height: 45px;"></div>
            <strong>Recursos Humanos</strong><br/>
            Responsável pela Liberação<br/>
            Assinatura / Carimbo
          </div>
        </div>

        <div class="footer">
          <span>Via Contabilidade / RH — Arquivar junto ao fechamento da folha</span>
          <span>Nex-Ai CLINIC • Gestão de Benefícios</span>
        </div>

        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `);
    win.document.close();
  };

  // Impressão de Relatório Gerencial com Filtros Aplicados
  const printFilteredReport = () => {
    const win = window.open('', '_blank', 'width=1000,height=780');
    if (!win) {
      setToastMsg({ type: 'error', text: 'Permita pop-ups no navegador para imprimir o relatório.' });
      return;
    }

    const periodLabel = showAllMonths ? 'Todas as Competências' : selectedMonth;
    const typeLabel = filterUserType === 'todos' ? 'Todos (Funcionários e Terceirizados)' : filterUserType === 'funcionarios' ? 'Somente Funcionários' : 'Somente Terceirizados';
    const accLabel = filterAcceptance === 'todos' ? 'Todos' : filterAcceptance.toUpperCase();
    const statusLabel = filterPkgStatus === 'todos' ? 'Todos' : filterPkgStatus.toUpperCase();
    const nowStr = new Date().toLocaleString('pt-BR');

    let tableHtml = '';
    let summaryHtml = '';

    if (subTab === 'pacotes') {
      const totalQty = filteredPackages.filter(p => p.status !== 'cancelado').reduce((s, p) => s + (Number(p.quantity) || 0), 0);
      const totalUsed = filteredPackages.filter(p => p.status !== 'cancelado').reduce((s, p) => s + (Number(p.usedMeals) || 0), 0);
      const totalVal = filteredPackages.filter(p => p.status !== 'cancelado').reduce((s, p) => s + (Number(p.totalValue) || 0), 0);

      summaryHtml = `
        <div class="summary-bar">
          <div><strong>Registros:</strong> ${filteredPackages.length}</div>
          <div><strong>Créditos:</strong> ${totalQty} ref.</div>
          <div><strong>Consumidas:</strong> ${totalUsed} ref.</div>
          <div><strong>Valor Total:</strong> ${formatCurrency(totalVal)}</div>
        </div>
      `;

      const rowsHtml = filteredPackages.map(pkg => {
        const isOut = Boolean(pkg.isOutsourced || String(pkg.employeeId || '').startsWith('out-'));
        const acc = pkg.acceptanceStatus || 'aceito';
        const accText = acc === 'aceito' ? 'Aceito' : acc === 'pendente' ? 'Pendente' : 'Recusado';
        const stText = pkg.status === 'cancelado' ? 'Cancelado' : (pkg.status === 'concluido' || Number(pkg.remainingMeals) === 0) ? 'Concluído' : 'Ativo';
        return `
          <tr>
            <td>${formatDateBR(String(pkg.createdAt || '').slice(0, 10))}</td>
            <td><strong>${pkg.employeeName}</strong><br/><small>${pkg.employeeCpf || '—'}</small></td>
            <td>${isOut ? 'Terceirizado' : 'Funcionário'}</td>
            <td>${pkg.sector || '—'}</td>
            <td>${pkg.referenceMonth || '—'}</td>
            <td style="text-align:center;">${pkg.quantity}</td>
            <td style="text-align:center;">${pkg.usedMeals || 0}</td>
            <td style="text-align:center;">${pkg.remainingMeals ?? 0}</td>
            <td style="text-align:right;">${formatCurrency(pkg.totalValue)}</td>
            <td style="text-align:center;">
              ${accText}
              ${pkg.signatureDataUrl ? `<br/><img src="${pkg.signatureDataUrl}" style="max-height:24px; max-width:70px; object-fit:contain;" />` : ''}
            </td>
            <td style="text-align:center;">${stText}</td>
          </tr>
        `;
      }).join('');

      tableHtml = `
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Titular / CPF</th>
              <th>Vínculo</th>
              <th>Setor</th>
              <th>Comp.</th>
              <th>Pacote</th>
              <th>Usadas</th>
              <th>Saldo</th>
              <th>Valor</th>
              <th>Aceite Digital</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="11" style="text-align:center; padding:16px;">Nenhum registro encontrado.</td></tr>'}</tbody>
        </table>
      `;
    } else if (subTab === 'fechamento') {
      const totalCons = filteredList.reduce((s, d) => s + (d.totalOrders || 0), 0);
      const totalDesc = filteredList.reduce((s, d) => s + (d.totalDiscount || 0), 0);
      summaryHtml = `
        <div class="summary-bar">
          <div><strong>Colaboradores:</strong> ${filteredList.length}</div>
          <div><strong>Consumo Total:</strong> ${totalCons} almoços</div>
          <div><strong>Total Desconto/Cobrança:</strong> ${formatCurrency(totalDesc)}</div>
        </div>
      `;
      const rowsHtml = filteredList.map(d => `
        <tr>
          <td><strong>${d.employeeName}</strong></td>
          <td>${d.employeeCpf || '—'}</td>
          <td>${d.isOutsourced ? 'Terceirizado' : 'Funcionário'}</td>
          <td>${d.sector || '—'}</td>
          <td style="text-align:center;">${d.packageMealsBought || 0}</td>
          <td style="text-align:center;">${d.totalOrders || 0}</td>
          <td style="text-align:right;"><strong>${formatCurrency(d.totalDiscount)}</strong></td>
        </tr>
      `).join('');

      tableHtml = `
        <table>
          <thead>
            <tr>
              <th>Titular</th>
              <th>CPF</th>
              <th>Vínculo</th>
              <th>Setor</th>
              <th>Créditos</th>
              <th>Consumo</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="7" style="text-align:center; padding:16px;">Nenhum registro encontrado.</td></tr>'}</tbody>
        </table>
      `;
    } else {
      summaryHtml = `<div class="summary-bar"><div><strong>Terceirizados Cadastrados:</strong> ${filteredOutsourced.length}</div></div>`;
      const rowsHtml = filteredOutsourced.map(o => `
        <tr>
          <td><strong>${o.name}</strong></td>
          <td>${o.cpf || '—'}</td>
          <td>${o.sector || 'Terceirizado'}</td>
          <td>${formatDateBR(String(o.createdAt || '').slice(0, 10))}</td>
          <td>${o.status || 'Ativo'}</td>
        </tr>
      `).join('');
      tableHtml = `
        <table>
          <thead>
            <tr><th>Nome</th><th>CPF</th><th>Empresa / Função</th><th>Cadastro</th><th>Status</th></tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="5" style="text-align:center; padding:16px;">Nenhum terceirizado cadastrado.</td></tr>'}</tbody>
        </table>
      `;
    }

    win.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Relatório de Refeições - RH</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; font-size: 11px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 8px; margin-bottom: 12px; }
          .title { font-size: 16px; font-weight: 800; color: #0f172a; margin: 0; }
          .filters { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px; font-size: 11px; color: #475569; }
          .summary-bar { display: flex; gap: 20px; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
          th { background: #f1f5f9; font-weight: 700; text-transform: uppercase; font-size: 10px; color: #334155; }
          .footer { margin-top: 14px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="title">Nex-Ai CLINIC — Relatório Gerencial de Refeições (${subTab.toUpperCase()})</h1>
            <div style="color:#64748b;">Recursos Humanos & Controle de Benefícios</div>
          </div>
          <div style="text-align:right; color:#475569;">
            <strong>Competência:</strong> ${periodLabel}<br/>
            <strong>Emitido em:</strong> ${nowStr}
          </div>
        </div>
        <div class="filters">
          <strong>Filtros Aplicados:</strong> Vínculo: ${typeLabel} &nbsp;|&nbsp; Aceite: ${accLabel} &nbsp;|&nbsp; Status: ${statusLabel} ${search ? `&nbsp;|&nbsp; Busca: "${search}"` : ''}
        </div>
        ${summaryHtml}
        ${tableHtml}
        <div class="footer">
          <span>Nex-Ai CLINIC • Portal da Empresa (Módulo Refeição)</span>
          <span>Documento gerado para conferência e fechamento RH</span>
        </div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  // Liberar novo pacote (Funcionário ou Terceirizado)
  const handleCreatePackage = async (e) => {
    e.preventDefault();
    const pool = pkgTargetType === 'terceirizado' ? activeOutsourced : activeEmployees;
    const emp = pool.find(item => item.id === pkgEmployeeId);
    if (!emp) {
      setToastMsg({ type: 'error', text: 'Selecione um colaborador ou terceirizado para liberar o pacote.' });
      return;
    }

    setSavingPkg(true);
    try {
      const created = await createMealPackage({
        employee: { ...emp, isOutsourced: pkgTargetType === 'terceirizado' },
        quantity: pkgQuantity,
        referenceMonth: pkgMonth,
        createdBy: currentUser?.name || currentUser?.email || 'RH',
        notes: pkgNotes
      });

      setShowPackageModal(false);
      setPkgEmployeeId('');
      setPkgNotes('');
      setToastMsg({
        type: 'success',
        text: `Pacote de ${created.quantity} refeições (${formatCurrency(created.totalValue)}) liberado para ${created.employeeName}! Aguardando assinatura no Portal.`
      });
      await loadData();
    } catch (err) {
      setToastMsg({ type: 'error', text: err.message || 'Erro ao liberar pacote.' });
    } finally {
      setSavingPkg(false);
    }
  };

  // Cadastro manual de Terceirizado pelo RH
  const handleCreateOutsourced = async (e) => {
    e.preventDefault();
    setSavingOutsourced(true);
    try {
      const created = await registerOutsourcedWorker({
        cpf: outCpf,
        name: outName,
        company: outCompany || 'Terceirizado'
      });
      setShowOutsourcedModal(false);
      setOutCpf('');
      setOutName('');
      setOutCompany('');
      setToastMsg({ type: 'success', text: `Terceirizado ${created.name} cadastrado com sucesso!` });
      await loadData();
    } catch (err) {
      setToastMsg({ type: 'error', text: err.message || 'Erro ao cadastrar terceirizado.' });
    } finally {
      setSavingOutsourced(false);
    }
  };

  const handleToggleOutsourcedStatus = async (worker) => {
    const nextStatus = worker.status === 'Inativo' ? 'Ativo' : 'Inativo';
    try {
      await updateOutsourcedWorkerStatus(worker.id, nextStatus);
      setToastMsg({ type: 'success', text: `${worker.name} marcado como ${nextStatus}.` });
      await loadData();
    } catch (err) {
      setToastMsg({ type: 'error', text: 'Erro ao atualizar status.' });
    }
  };

  const handleDeleteOutsourced = async (worker) => {
    if (!window.confirm(`Deseja excluir o cadastro do terceirizado ${worker.name}?`)) return;
    try {
      await deleteOutsourcedWorker(worker.id);
      setToastMsg({ type: 'success', text: `Cadastro de ${worker.name} removido.` });
      await loadData();
    } catch (err) {
      setToastMsg({ type: 'error', text: 'Erro ao excluir terceirizado.' });
    }
  };

  const handleOpenPackageForOutsourced = (worker) => {
    setPkgTargetType('terceirizado');
    setPkgEmployeeId(worker.id);
    setShowPackageModal(true);
  };

  // Cancelar pacote (apenas sem uso)
  const handleCancelPackage = async (pkg) => {
    if (!window.confirm(`Deseja cancelar o pacote de ${pkg.quantity} refeições de ${pkg.employeeName}?`)) {
      return;
    }
    try {
      await cancelMealPackage(pkg.id);
      setToastMsg({ type: 'success', text: `Pacote de ${pkg.employeeName} cancelado.` });
      await loadData();
    } catch (err) {
      setToastMsg({ type: 'error', text: err.message || 'Não foi possível cancelar o pacote.' });
    }
  };

  // Salvar configuração do valor unitário
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const updated = await updateMealSettings({
        packageMealPrice: Number(configForm.packageMealPrice) || 0,
        requirePackage: Boolean(configForm.requirePackage)
      });
      setSettings(updated);
      setShowConfigModal(false);
      setToastMsg({
        type: 'success',
        text: `Valor unitário atualizado para ${formatCurrency(updated.packageMealPrice)}.`
      });
    } catch (err) {
      setToastMsg({ type: 'error', text: 'Erro ao salvar configuração: ' + err.message });
    } finally {
      setSavingConfig(false);
    }
  };

  // Ação de Reset de Senha pelo RH (Funcionário ou Terceirizado)
  const handleResetPassword = async (emp) => {
    const targetId = emp.employeeId || emp.id;
    const targetName = emp.employeeName || emp.name;
    const isOut = Boolean(emp.isOutsourced || String(targetId).startsWith('out-'));
    if (!window.confirm(`Deseja resetar a senha de ${targetName}? A nova senha voltará a ser os 4 primeiros dígitos do CPF.`)) {
      return;
    }

    setResettingId(targetId);
    try {
      await resetEmployeeMealPassword(targetId, isOut);
      setToastMsg({ type: 'success', text: `Senha de ${targetName} resetada com sucesso para o padrão do CPF.` });
    } catch (err) {
      setToastMsg({ type: 'error', text: 'Erro ao resetar senha: ' + err.message });
    } finally {
      setResettingId(null);
    }
  };

  // Exportar relatório em CSV respeitando filtros
  const handleExportCsv = () => {
    if (filteredList.length === 0) return;
    const headers = ['Titular', 'CPF', 'Vinculo', 'Setor', 'Pacotes', 'Creditos', 'Consumo', 'Desconto'];
    const rows = filteredList.map(d => [
      `"${d.employeeName}"`,
      `"${d.employeeCpf}"`,
      `"${d.isOutsourced ? 'Terceirizado' : 'Funcionario'}"`,
      `"${d.sector}"`,
      d.totalPackages || 0,
      d.packageMealsBought || 0,
      d.totalOrders,
      d.totalDiscount.toFixed(2)
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `desconto_marmitas_rh_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={styles.container}>
      {toastMsg && (
        <div style={{
          ...styles.toast,
          backgroundColor: toastMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
          color: toastMsg.type === 'success' ? '#166534' : '#991b1b',
          borderColor: toastMsg.type === 'success' ? '#86efac' : '#fca5a5'
        }}>
          {toastMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span style={{ flex: 1, fontSize: '0.85rem' }}>{toastMsg.text}</span>
          <button onClick={() => setToastMsg(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
      )}

      {/* BARRA SUPERIOR DE CONTROLES */}
      <div style={styles.topBar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={styles.monthSelector}>
            <Calendar size={18} color="#0284c7" />
            <input
              type="month"
              value={selectedMonth}
              disabled={showAllMonths}
              onChange={(e) => setSelectedMonth(e.target.value)}
              style={{ ...styles.monthInput, opacity: showAllMonths ? 0.5 : 1 }}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showAllMonths}
                onChange={(e) => setShowAllMonths(e.target.checked)}
              />
              Todos
            </label>
          </div>

          <div style={styles.subTabSwitch}>
            <button
              type="button"
              onClick={() => setSubTab('pacotes')}
              style={{
                ...styles.subTabBtn,
                backgroundColor: subTab === 'pacotes' ? '#0284c7' : 'transparent',
                color: subTab === 'pacotes' ? '#ffffff' : '#475569'
              }}
            >
              <Ticket size={14} />
              Pacotes
            </button>
            <button
              type="button"
              onClick={() => setSubTab('fechamento')}
              style={{
                ...styles.subTabBtn,
                backgroundColor: subTab === 'fechamento' ? '#0284c7' : 'transparent',
                color: subTab === 'fechamento' ? '#ffffff' : '#475569'
              }}
            >
              <Utensils size={14} />
              Fechamento
            </button>
            <button
              type="button"
              onClick={() => setSubTab('terceirizados')}
              style={{
                ...styles.subTabBtn,
                backgroundColor: subTab === 'terceirizados' ? '#059669' : 'transparent',
                color: subTab === 'terceirizados' ? '#ffffff' : '#475569'
              }}
            >
              <Users size={14} />
              Terceirizados ({outsourcedList.length})
            </button>
          </div>
        </div>

        <div style={styles.topActions}>
          <button
            onClick={() => {
              setPkgTargetType(subTab === 'terceirizados' ? 'terceirizado' : 'funcionario');
              setPkgEmployeeId('');
              setShowPackageModal(true);
            }}
            style={styles.actionBtnSuccess}
            title="Liberar pacote de vale refeição para colaborador ou terceirizado"
          >
            <Plus size={15} />
            Liberar
          </button>

          <button
            onClick={printFilteredReport}
            style={styles.actionBtnOutline}
            title="Imprimir relatório gerencial com os filtros ativos"
          >
            <Printer size={15} />
            Relatório
          </button>

          <button
            onClick={() => setShowConfigModal(true)}
            style={styles.actionBtnOutline}
            title="Configurar valor unitário da refeição"
          >
            <Settings size={15} />
            Configuração
          </button>

          <button
            onClick={loadData}
            style={styles.actionBtnOutline}
            title="Atualizar dados"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>

          <button
            onClick={handleExportCsv}
            disabled={filteredList.length === 0}
            style={styles.actionBtnPrimary}
            title="Exportar planilha para folha de pagamento"
          >
            <Download size={15} />
            Exportar
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <span style={styles.statTitle}>Pacotes</span>
          <strong style={{ ...styles.statNumber, color: '#0284c7' }}>{stats.pacotes}</strong>
          <span style={styles.statSub}>liberados no mês ({formatCurrency(unitPrice)}/ref)</span>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statTitle}>Créditos</span>
          <strong style={{ ...styles.statNumber, color: '#059669' }}>{stats.creditos}</strong>
          <span style={styles.statSub}>refeições liberadas</span>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statTitle}>Consumo</span>
          <strong style={styles.statNumber}>{stats.marmitas}</strong>
          <span style={styles.statSub}>almoços solicitados</span>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statTitle}>Desconto</span>
          <strong style={{ ...styles.statNumber, color: '#dc2626' }}>
            {formatCurrency(stats.desconto)}
          </strong>
          <span style={styles.statSub}>total a descontar em folha</span>
        </div>
      </div>

      {/* BARRA DE PESQUISA E FILTROS COMBINÁVEIS */}
      <div style={{ ...styles.filterBar, display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ ...styles.searchWrapper, flex: '1 1 240px' }}>
          <Search size={16} style={styles.searchIcon} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome, CPF ou setor..."
            style={styles.searchInput}
          />
        </div>

        {subTab !== 'terceirizados' && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={filterUserType}
              onChange={(e) => setFilterUserType(e.target.value)}
              style={{ ...styles.monthInput, fontSize: '0.82rem', padding: '7px 10px' }}
              title="Filtrar por vínculo"
            >
              <option value="todos">Vínculo: Todos</option>
              <option value="funcionarios">Funcionários</option>
              <option value="terceirizados">Terceirizados</option>
            </select>

            {subTab === 'pacotes' && (
              <>
                <select
                  value={filterAcceptance}
                  onChange={(e) => setFilterAcceptance(e.target.value)}
                  style={{ ...styles.monthInput, fontSize: '0.82rem', padding: '7px 10px' }}
                  title="Filtrar por aceite digital"
                >
                  <option value="todos">Aceite: Todos</option>
                  <option value="aceito">Aceito</option>
                  <option value="pendente">Pendente</option>
                  <option value="recusado">Recusado</option>
                </select>

                <select
                  value={filterPkgStatus}
                  onChange={(e) => setFilterPkgStatus(e.target.value)}
                  style={{ ...styles.monthInput, fontSize: '0.82rem', padding: '7px 10px' }}
                  title="Filtrar por status do pacote"
                >
                  <option value="todos">Status: Todos</option>
                  <option value="ativo">Ativo</option>
                  <option value="concluido">Concluído</option>
                  <option value="cancelado">Cancelado</option>
                </select>
              </>
            )}
          </div>
        )}

        {subTab === 'terceirizados' && (
          <button
            type="button"
            onClick={() => setShowOutsourcedModal(true)}
            style={styles.actionBtnSuccess}
          >
            <UserPlus size={15} />
            Novo
          </button>
        )}
      </div>

      {/* SUB-ABA: PACOTES DE VALE REFEIÇÃO */}
      {subTab === 'pacotes' && (
        <div style={styles.tableCard}>
          {loading ? (
            <div style={styles.loadingBox}>
              <RefreshCw size={24} className="animate-spin" color="#0284c7" />
              <span>Carregando pacotes de vale refeição...</span>
            </div>
          ) : filteredPackages.length === 0 ? (
            <div style={styles.emptyBox}>
              <Ticket size={36} color="#cbd5e1" style={{ marginBottom: '8px' }} />
              <p style={{ margin: '0 0 12px 0', fontWeight: 600, color: '#64748b' }}>
                Nenhum pacote encontrado com os filtros selecionados.
              </p>
              <button onClick={() => setShowPackageModal(true)} style={{ ...styles.actionBtnSuccess, margin: '0 auto' }}>
                <Plus size={15} />
                Liberar
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Data</th>
                    <th style={styles.th}>Titular</th>
                    <th style={styles.th}>Vínculo</th>
                    <th style={styles.th}>Setor</th>
                    <th style={styles.th}>Pacote</th>
                    <th style={styles.th}>Usadas</th>
                    <th style={styles.th}>Saldo</th>
                    <th style={styles.th}>Valor</th>
                    <th style={styles.th}>Aceite</th>
                    <th style={styles.th}>Status</th>
                    <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPackages.map(pkg => {
                    const isCancelled = pkg.status === 'cancelado';
                    const isCompleted = pkg.status === 'concluido' || (Number(pkg.remainingMeals) || 0) === 0;
                    const isOut = Boolean(pkg.isOutsourced || String(pkg.employeeId || '').startsWith('out-'));
                    const accStatus = pkg.acceptanceStatus || 'aceito';
                    return (
                      <tr key={pkg.id} style={{ ...styles.tr, opacity: isCancelled ? 0.6 : 1 }}>
                        <td style={styles.td}>{formatDateBR(String(pkg.createdAt || '').slice(0, 10))}</td>
                        <td style={{ ...styles.td, fontWeight: 600 }}>
                          <div>{pkg.employeeName}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 400 }}>{pkg.employeeCpf || '—'}</div>
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.statusBadge,
                            backgroundColor: isOut ? '#ecfdf5' : '#eff6ff',
                            color: isOut ? '#047857' : '#1d4ed8'
                          }}>
                            {isOut ? 'Terceirizado' : 'Funcionário'}
                          </span>
                        </td>
                        <td style={styles.td}>{pkg.sector}</td>
                        <td style={{ ...styles.td, fontWeight: 700, color: '#0284c7' }}>{pkg.quantity} ref.</td>
                        <td style={styles.td}>{pkg.usedMeals || 0}</td>
                        <td style={{ ...styles.td, fontWeight: 700, color: isCompleted ? '#64748b' : '#059669' }}>
                          {pkg.remainingMeals ?? 0}
                        </td>
                        <td style={{ ...styles.td, fontWeight: 700, color: '#dc2626' }}>
                          {formatCurrency(pkg.totalValue)}
                        </td>
                        <td style={styles.td}>
                          {accStatus === 'aceito' ? (
                            <button
                              type="button"
                              onClick={() => pkg.signatureDataUrl && setViewingSignaturePkg(pkg)}
                              title={pkg.signatureDataUrl ? 'Clique para ver a assinatura digital' : 'Aceite confirmado'}
                              style={{
                                ...styles.statusBadge,
                                border: 'none',
                                cursor: pkg.signatureDataUrl ? 'pointer' : 'default',
                                backgroundColor: '#dcfce7',
                                color: '#166534',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              {pkg.signatureDataUrl && <PenTool size={11} />}
                              Aceito
                            </button>
                          ) : accStatus === 'recusado' ? (
                            <span
                              title={pkg.rejectionReason || 'Divergência reportada'}
                              style={{
                                ...styles.statusBadge,
                                backgroundColor: '#fee2e2',
                                color: '#991b1b'
                              }}
                            >
                              Recusado
                            </span>
                          ) : (
                            <span style={{
                              ...styles.statusBadge,
                              backgroundColor: '#fef3c7',
                              color: '#b45309'
                            }}>
                              Pendente
                            </span>
                          )}
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.statusBadge,
                            backgroundColor: isCancelled ? '#fee2e2' : isCompleted ? '#f1f5f9' : '#dcfce7',
                            color: isCancelled ? '#991b1b' : isCompleted ? '#475569' : '#166534'
                          }}>
                            {isCancelled ? 'Cancelado' : isCompleted ? 'Concluído' : 'Ativo'}
                          </span>
                        </td>
                        <td style={{ ...styles.td, textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button
                              onClick={() => printPackageTerm(pkg)}
                              title="Imprimir Termo de Autorização"
                              style={styles.detailBtn}
                            >
                              <Printer size={14} />
                              Termo
                            </button>

                            {!isCancelled && (Number(pkg.usedMeals) || 0) === 0 && (
                              <button
                                onClick={() => handleCancelPackage(pkg)}
                                title="Cancelar pacote não utilizado"
                                style={styles.cancelBtn}
                              >
                                <XCircle size={14} />
                                Cancelar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA: TABELA DE DESCONTOS CONSOLIDADA (FECHAMENTO) */}
      {subTab === 'fechamento' && (
        <div style={styles.tableCard}>
          {loading ? (
            <div style={styles.loadingBox}>
              <RefreshCw size={24} className="animate-spin" color="#0284c7" />
              <span>Processando fechamento mensal de marmitas...</span>
            </div>
          ) : filteredList.length === 0 ? (
            <div style={styles.emptyBox}>
              <Utensils size={36} color="#cbd5e1" style={{ marginBottom: '8px' }} />
              <p style={{ margin: 0, fontWeight: 600, color: '#64748b' }}>Nenhum consumo ou pacote registrado neste mês.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Titular</th>
                    <th style={styles.th}>CPF</th>
                    <th style={styles.th}>Vínculo</th>
                    <th style={styles.th}>Setor</th>
                    <th style={styles.th}>Pacotes</th>
                    <th style={styles.th}>Consumo</th>
                    <th style={styles.th}>Desconto</th>
                    <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map(item => (
                    <tr key={item.employeeId} style={styles.tr}>
                      <td style={{ ...styles.td, fontWeight: 600 }}>{item.employeeName}</td>
                      <td style={styles.td}>{item.employeeCpf || '—'}</td>
                      <td style={styles.td}>
                        <span style={{
                          ...styles.statusBadge,
                          backgroundColor: item.isOutsourced ? '#ecfdf5' : '#eff6ff',
                          color: item.isOutsourced ? '#047857' : '#1d4ed8'
                        }}>
                          {item.isOutsourced ? 'Terceirizado' : 'Funcionário'}
                        </span>
                      </td>
                      <td style={styles.td}>{item.sector}</td>
                      <td style={{ ...styles.td, fontWeight: 600, color: '#059669' }}>
                        {item.packageMealsBought ? `${item.packageMealsBought} ref.` : '—'}
                      </td>
                      <td style={{ ...styles.td, fontWeight: 700, color: '#0284c7' }}>
                        {item.totalOrders}
                      </td>
                      <td style={{ ...styles.td, fontWeight: 700, color: '#dc2626' }}>
                        {formatCurrency(item.totalDiscount)}
                      </td>
                      <td style={{ ...styles.td, textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            onClick={() => setSelectedEmployeeOrders(item)}
                            title="Visualizar histórico de datas"
                            style={styles.detailBtn}
                          >
                            <Eye size={14} />
                            Detalhes
                          </button>

                          <button
                            onClick={() => handleResetPassword(item)}
                            disabled={resettingId === item.employeeId}
                            title="Resetar senha para os 4 primeiros dígitos do CPF"
                            style={styles.resetBtn}
                          >
                            <RotateCcw size={14} />
                            Resetar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA: TERCEIRIZADOS CADASTRADOS */}
      {subTab === 'terceirizados' && (
        <div style={styles.tableCard}>
          {loading ? (
            <div style={styles.loadingBox}>
              <RefreshCw size={24} className="animate-spin" color="#059669" />
              <span>Carregando terceirizados...</span>
            </div>
          ) : filteredOutsourced.length === 0 ? (
            <div style={styles.emptyBox}>
              <Users size={36} color="#cbd5e1" style={{ marginBottom: '8px' }} />
              <p style={{ margin: '0 0 12px 0', fontWeight: 600, color: '#64748b' }}>
                Nenhum terceirizado cadastrado ainda. Eles podem se cadastrar direto pelo Portal da Empresa ou você pode cadastrar aqui.
              </p>
              <button onClick={() => setShowOutsourcedModal(true)} style={{ ...styles.actionBtnSuccess, margin: '0 auto' }}>
                <UserPlus size={15} />
                Novo
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Nome</th>
                    <th style={styles.th}>CPF</th>
                    <th style={styles.th}>Empresa / Função</th>
                    <th style={styles.th}>Cadastro</th>
                    <th style={styles.th}>Status</th>
                    <th style={{ ...styles.th, textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOutsourced.map(worker => {
                    const isInactive = worker.status === 'Inativo';
                    return (
                      <tr key={worker.id} style={{ ...styles.tr, opacity: isInactive ? 0.6 : 1 }}>
                        <td style={{ ...styles.td, fontWeight: 600 }}>{worker.name}</td>
                        <td style={styles.td}>{worker.cpf || '—'}</td>
                        <td style={styles.td}>{worker.sector || 'Terceirizado'}</td>
                        <td style={styles.td}>{formatDateBR(String(worker.createdAt || '').slice(0, 10))}</td>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.statusBadge,
                            backgroundColor: isInactive ? '#fee2e2' : '#dcfce7',
                            color: isInactive ? '#991b1b' : '#166534'
                          }}>
                            {isInactive ? 'Inativo' : 'Ativo'}
                          </span>
                        </td>
                        <td style={{ ...styles.td, textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            {!isInactive && (
                              <button
                                onClick={() => handleOpenPackageForOutsourced(worker)}
                                title="Liberar pacote de refeições para este terceirizado"
                                style={{ ...styles.detailBtn, backgroundColor: '#ecfdf5', color: '#047857', borderColor: '#a7f3d0' }}
                              >
                                <Plus size={14} />
                                Liberar
                              </button>
                            )}

                            <button
                              onClick={() => handleToggleOutsourcedStatus(worker)}
                              title={isInactive ? 'Ativar cadastro' : 'Inativar cadastro'}
                              style={styles.detailBtn}
                            >
                              <Power size={14} />
                              {isInactive ? 'Ativar' : 'Inativar'}
                            </button>

                            <button
                              onClick={() => handleResetPassword(worker)}
                              disabled={resettingId === worker.id}
                              title="Resetar senha para os 4 primeiros dígitos do CPF"
                              style={styles.resetBtn}
                            >
                              <RotateCcw size={14} />
                              Resetar
                            </button>

                            <button
                              onClick={() => handleDeleteOutsourced(worker)}
                              title="Excluir terceirizado"
                              style={styles.cancelBtn}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL LIBERAR PACOTE DE VALE REFEIÇÃO */}
      {showPackageModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Pacote</h3>
              <button onClick={() => setShowPackageModal(false)} style={styles.modalCloseBtn}>×</button>
            </div>

            <form onSubmit={handleCreatePackage}>
              <div style={styles.modalBody}>
                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>Vínculo</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => { setPkgTargetType('funcionario'); setPkgEmployeeId(''); }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: `1.5px solid ${pkgTargetType === 'funcionario' ? '#0284c7' : '#cbd5e1'}`,
                        backgroundColor: pkgTargetType === 'funcionario' ? '#f0f9ff' : '#ffffff',
                        color: pkgTargetType === 'funcionario' ? '#0369a1' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                    >
                      Funcionário ({activeEmployees.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => { setPkgTargetType('terceirizado'); setPkgEmployeeId(''); }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: `1.5px solid ${pkgTargetType === 'terceirizado' ? '#059669' : '#cbd5e1'}`,
                        backgroundColor: pkgTargetType === 'terceirizado' ? '#ecfdf5' : '#ffffff',
                        color: pkgTargetType === 'terceirizado' ? '#047857' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                    >
                      Terceirizado ({activeOutsourced.length})
                    </button>
                  </div>
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>{pkgTargetType === 'terceirizado' ? 'Terceirizado' : 'Colaborador'}</label>
                  <SearchableEmployeeSelect
                    employees={pkgTargetType === 'terceirizado' ? activeOutsourced : activeEmployees}
                    value={pkgEmployeeId}
                    onChange={setPkgEmployeeId}
                    placeholder={pkgTargetType === 'terceirizado' ? 'Selecionar terceirizado...' : 'Selecionar colaborador...'}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>Quantidade</label>
                  <div style={styles.packageGrid}>
                    {MEAL_PACKAGE_SIZES.map((size) => {
                      const selected = pkgQuantity === size;
                      const total = size * unitPrice;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setPkgQuantity(size)}
                          style={{
                            ...styles.packageOptionBtn,
                            borderColor: selected ? '#0284c7' : '#cbd5e1',
                            backgroundColor: selected ? '#f0f9ff' : '#ffffff',
                            color: selected ? '#0369a1' : '#334155'
                          }}
                        >
                          <span style={{ fontSize: '1.35rem', fontWeight: 800 }}>{size}</span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>refeições</span>
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#059669', marginTop: '4px' }}>
                            {formatCurrency(total)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={styles.formGroup}>
                    <label style={styles.fieldLabel}>Competência</label>
                    <input
                      type="month"
                      value={pkgMonth}
                      onChange={(e) => setPkgMonth(e.target.value)}
                      required
                      style={styles.modalInput}
                    />
                  </div>

                  <div style={styles.formGroup}>
                    <label style={styles.fieldLabel}>Unitário</label>
                    <input
                      type="text"
                      readOnly
                      value={formatCurrency(unitPrice)}
                      style={{ ...styles.modalInput, backgroundColor: '#f8fafc', color: '#475569' }}
                    />
                  </div>
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>Observação</label>
                  <input
                    type="text"
                    value={pkgNotes}
                    onChange={(e) => setPkgNotes(e.target.value)}
                    placeholder="Opcional..."
                    style={styles.modalInput}
                  />
                </div>

                <div style={styles.pkgSummaryBox}>
                  <span>Desconto em folha ({pkgQuantity} × {formatCurrency(unitPrice)})</span>
                  <strong style={{ fontSize: '1.1rem', color: '#dc2626' }}>
                    {formatCurrency(pkgQuantity * unitPrice)}
                  </strong>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowPackageModal(false)} style={styles.actionBtnOutline}>
                  Cancelar
                </button>
                <button type="submit" disabled={savingPkg || !pkgEmployeeId} style={styles.actionBtnSuccess}>
                  <Printer size={15} />
                  {savingPkg ? 'Liberando...' : 'Liberar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CONFIGURAÇÃO DO VALOR UNITÁRIO */}
      {showConfigModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Configuração</h3>
              <button onClick={() => setShowConfigModal(false)} style={styles.modalCloseBtn}>×</button>
            </div>

            <form onSubmit={handleSaveConfig}>
              <div style={styles.modalBody}>
                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>Unitário</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={configForm.packageMealPrice}
                    onChange={(e) => setConfigForm({ ...configForm, packageMealPrice: e.target.value })}
                    required
                    style={styles.modalInput}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Valor cobrado por refeição nos pacotes de 15, 22 e 26 (padrão R$ 2,00)
                  </span>
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>Bloqueio</label>
                  <select
                    value={configForm.requirePackage ? 'true' : 'false'}
                    onChange={(e) => setConfigForm({ ...configForm, requirePackage: e.target.value === 'true' })}
                    style={styles.modalInput}
                  >
                    <option value="true">Exigir saldo de pacote liberado pelo RH</option>
                    <option value="false">Permitir pedido avulso mesmo sem pacote</option>
                  </select>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowConfigModal(false)} style={styles.actionBtnOutline}>
                  Cancelar
                </button>
                <button type="submit" disabled={savingConfig} style={styles.actionBtnPrimary}>
                  {savingConfig ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CADASTRO MANUAL DE TERCEIRIZADO */}
      {showOutsourcedModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Terceirizado</h3>
              <button onClick={() => setShowOutsourcedModal(false)} style={styles.modalCloseBtn}>×</button>
            </div>

            <form onSubmit={handleCreateOutsourced}>
              <div style={styles.modalBody}>
                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>CPF</label>
                  <input
                    type="text"
                    value={outCpf}
                    onChange={(e) => setOutCpf(e.target.value)}
                    placeholder="000.000.000-00"
                    required
                    style={styles.modalInput}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>Nome</label>
                  <input
                    type="text"
                    value={outName}
                    onChange={(e) => setOutName(e.target.value)}
                    placeholder="Nome completo"
                    required
                    style={styles.modalInput}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.fieldLabel}>Empresa</label>
                  <input
                    type="text"
                    value={outCompany}
                    onChange={(e) => setOutCompany(e.target.value)}
                    placeholder="Empresa ou função (opcional)"
                    style={styles.modalInput}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    A senha inicial no Portal da Empresa será os 4 primeiros dígitos do CPF.
                  </span>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" onClick={() => setShowOutsourcedModal(false)} style={styles.actionBtnOutline}>
                  Cancelar
                </button>
                <button type="submit" disabled={savingOutsourced} style={styles.actionBtnSuccess}>
                  {savingOutsourced ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL VISUALIZAR ASSINATURA DIGITAL DO ACEITE */}
      {viewingSignaturePkg && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={styles.modalTitle}>Assinatura</h3>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {viewingSignaturePkg.employeeName} • {viewingSignaturePkg.quantity} ref.
                </span>
              </div>
              <button onClick={() => setViewingSignaturePkg(null)} style={styles.modalCloseBtn}>×</button>
            </div>

            <div style={styles.modalBody}>
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                padding: '12px',
                textAlign: 'center'
              }}>
                <img
                  src={viewingSignaturePkg.signatureDataUrl}
                  alt="Assinatura Digital"
                  style={{ maxWidth: '100%', maxHeight: '180px', objectFit: 'contain' }}
                />
              </div>
              <div style={{ fontSize: '0.8rem', color: '#475569', textAlign: 'center' }}>
                Aceito digitalmente pelo celular em:{' '}
                <strong>
                  {viewingSignaturePkg.acceptedAt ? new Date(viewingSignaturePkg.acceptedAt).toLocaleString('pt-BR') : '—'}
                </strong>
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button
                type="button"
                onClick={() => printPackageTerm(viewingSignaturePkg)}
                style={styles.actionBtnOutline}
              >
                <Printer size={14} />
                Termo
              </button>
              <button
                type="button"
                onClick={() => setViewingSignaturePkg(null)}
                style={styles.actionBtnPrimary}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALHES DAS MARMITAS DO COLABORADOR */}
      {selectedEmployeeOrders && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={styles.modalTitle}>Histórico</h3>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {selectedEmployeeOrders.employeeName} ({selectedEmployeeOrders.sector})
                </span>
              </div>
              <button onClick={() => setSelectedEmployeeOrders(null)} style={styles.modalCloseBtn}>×</button>
            </div>

            <div style={styles.modalBody}>
              <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Data</th>
                      <th style={styles.th}>Origem</th>
                      <th style={styles.th}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEmployeeOrders.orders.map(o => (
                      <tr key={o.id} style={styles.tr}>
                        <td style={styles.td}>{formatDateBR(o.date)}</td>
                        <td style={styles.td}>
                          {o.paymentSource === 'pacote' ? 'Pacote' : formatCurrency(o.discountValue)}
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            ...styles.statusBadge,
                            backgroundColor: o.status === 'entregue' ? '#dcfce7' : '#e0f2fe',
                            color: o.status === 'entregue' ? '#166534' : '#0369a1'
                          }}>
                            {o.status === 'entregue' ? 'Entregue' : 'Solicitado'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={styles.modalFooter}>
              <div style={{ flex: 1, fontWeight: 700, fontSize: '0.9rem' }}>
                Total: {selectedEmployeeOrders.totalOrders} marmitas ({formatCurrency(selectedEmployeeOrders.totalDiscount)})
              </div>
              <button onClick={() => setSelectedEmployeeOrders(null)} style={styles.actionBtnPrimary}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem'
  },
  toast: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid'
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '12px',
    backgroundColor: '#ffffff',
    padding: '12px 18px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0'
  },
  monthSelector: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  monthInput: {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.9rem',
    fontWeight: 600,
    outline: 'none'
  },
  subTabSwitch: {
    display: 'inline-flex',
    backgroundColor: '#f1f5f9',
    padding: '3px',
    borderRadius: '8px',
    gap: '4px'
  },
  subTabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '6px',
    border: 'none',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  topActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap'
  },
  actionBtnOutline: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  actionBtnPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  actionBtnSuccess: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#059669',
    color: '#ffffff',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '12px'
  },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  statTitle: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },
  statNumber: {
    fontSize: '1.6rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  statSub: {
    fontSize: '0.75rem',
    color: '#94a3b8'
  },
  filterBar: {
    backgroundColor: '#ffffff',
    padding: '12px 18px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0'
  },
  searchWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  searchIcon: {
    position: 'absolute',
    left: '10px',
    color: '#94a3b8'
  },
  searchInput: {
    width: '100%',
    padding: '8px 12px 8px 34px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.85rem',
    outline: 'none'
  },
  tableCard: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    overflow: 'hidden'
  },
  loadingBox: {
    padding: '3rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    color: '#64748b',
    fontSize: '0.9rem'
  },
  emptyBox: {
    padding: '3.5rem 1rem',
    textAlign: 'center'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.85rem'
  },
  th: {
    textAlign: 'left',
    padding: '10px 14px',
    backgroundColor: '#f8fafc',
    color: '#475569',
    fontWeight: 700,
    borderBottom: '1px solid #e2e8f0',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },
  tr: {
    borderBottom: '1px solid #f1f5f9'
  },
  td: {
    padding: '12px 14px',
    color: '#334155',
    verticalAlign: 'middle'
  },
  statusBadge: {
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '999px',
    fontSize: '0.75rem',
    fontWeight: 700,
    textTransform: 'uppercase'
  },
  detailBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '5px 9px',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.75rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  resetBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '5px 9px',
    borderRadius: '6px',
    border: '1px solid #fed7aa',
    backgroundColor: '#fff7ed',
    color: '#ea580c',
    fontSize: '0.75rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  cancelBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '5px 9px',
    borderRadius: '6px',
    border: '1px solid #fecaca',
    backgroundColor: '#fef2f2',
    color: '#dc2626',
    fontSize: '0.75rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: '1rem'
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '540px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)',
    overflow: 'hidden'
  },
  modalHeader: {
    padding: '14px 18px',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc'
  },
  modalTitle: {
    margin: 0,
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#0f172a'
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.4rem',
    color: '#64748b',
    cursor: 'pointer'
  },
  modalBody: {
    padding: '16px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  modalFooter: {
    padding: '12px 18px',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '8px',
    backgroundColor: '#f8fafc'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  fieldLabel: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: '#334155'
  },
  modalInput: {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.9rem',
    outline: 'none'
  },
  packageGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '10px'
  },
  packageOptionBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '12px 8px',
    borderRadius: '10px',
    border: '2px solid',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  pkgSummaryBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    backgroundColor: '#f8fafc',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#334155'
  }
};
