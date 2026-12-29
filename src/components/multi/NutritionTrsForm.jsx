import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Save, Printer, Share2, AlertTriangle, User, FileSpreadsheet,
  ExternalLink, Check, FileText, Calculator
} from 'lucide-react';
import {
  TRS_TIPOS, TRS_SEXOS, TRS_TURNOS, TRS_ESCALAS, TRS_SALOES,
  TRS_APETITE, TRS_APETITE_VARIACAO, TRS_SIM_NAO, TRS_SINTOMAS_GI,
  TRS_INTESTINO, TRS_DIURESE, TRS_ESTADO_FISICO, TRS_EDEMA,
  TRS_COMPORTAMENTO, TRS_MOBILIDADE, TRS_REFEICOES_24H,
  TRS_SAL_QTD, TRS_USO_SAL, TRS_STATUS, TRS_METAS_REFERENCIA,
  INITIAL_NUTRITION_TRS, cleanCpfDigits, formatCpf,
  calcularImcEClassificacao, normalizeTrsArray, normalizeRecordatorio24h,
  mapPatientToTrsDefaults, calcularPesoIdealENecessidades, calcularAlertasTrs
} from '../../utils/nutritionTrsQuestions';
import { generateNutritionTrsPdf } from '../../utils/nutritionTrsPdfGenerator';
import { saveNutritionTrs } from '../../services/firebase/multiService';
import { dbService } from '../../firebase';

export default function NutritionTrsForm({
  record = null,
  initialPatient = null,
  unitId = 'betim',
  currentUser = null,
  onClose,
  onSaved,
  onOpenPatientMode
}) {
  const [formData, setFormData] = useState(INITIAL_NUTRITION_TRS);
  const [clinicPatients, setClinicPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState('identificacao');

  useEffect(() => {
    let isMounted = true;
    dbService.getPatients(unitId)
      .then(list => {
        if (isMounted) setClinicPatients((list || []).filter(p => p.treatmentStatus !== 'Óbito'));
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, [unitId]);

  useEffect(() => {
    if (record) {
      setFormData({
        ...INITIAL_NUTRITION_TRS,
        ...record,
        sintomasGi: normalizeTrsArray(record.sintomasGi),
        estadoFisico: normalizeTrsArray(record.estadoFisico),
        comportamento: normalizeTrsArray(record.comportamento),
        usoSal: normalizeTrsArray(record.usoSal),
        recordatorio24h: normalizeRecordatorio24h(record.recordatorio24h)
      });
    } else if (initialPatient) {
      applyPatientToForm(initialPatient);
    } else {
      setFormData({
        ...INITIAL_NUTRITION_TRS,
        unitId: unitId || 'betim',
        dataAvaliacao: new Date().toISOString().slice(0, 10),
        responsavelTecnico: currentUser?.name || 'Nutrição'
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record, initialPatient, unitId, currentUser]);

  const applyPatientToForm = (p) => {
    const mapped = mapPatientToTrsDefaults(p);
    setFormData(prev => {
      const w = mapped.pesoSeco || prev.pesoSeco;
      const calc = calcularImcEClassificacao(w, prev.altura);
      const nec = calcularPesoIdealENecessidades(w, prev.altura);
      return {
        ...prev,
        ...mapped,
        unitId: mapped.unitId || unitId || 'betim',
        dataAvaliacao: prev.dataAvaliacao || new Date().toISOString().slice(0, 10),
        pesoSeco: w,
        imc: calc.imc || prev.imc,
        classificacaoImc: calc.classificacao || prev.classificacaoImc,
        pesoIdeal: nec.pesoIdeal || prev.pesoIdeal,
        responsavelTecnico: prev.responsavelTecnico || currentUser?.name || 'Nutrição'
      };
    });
    setPatientSearch(p.name || p.nome || '');
    setShowPatientDropdown(false);
  };

  const filteredPatients = useMemo(() => {
    if (!patientSearch || patientSearch.length < 2) return [];
    const term = patientSearch.toLowerCase();
    const digits = patientSearch.replace(/\D/g, '');
    return clinicPatients.filter(p => {
      const name = (p.name || p.nome || '').toLowerCase();
      const cpf = (p.cpf || '').replace(/\D/g, '');
      return name.includes(term) || (digits && cpf.includes(digits));
    }).slice(0, 10);
  }, [clinicPatients, patientSearch]);

  const alertas = useMemo(() => calcularAlertasTrs(formData), [formData]);

  const handleChange = (field, val) => {
    setFormData(prev => {
      const next = { ...prev, [field]: val };
      if (field === 'cpf') {
        next.cpf = formatCpf(val);
        next.cpfDigits = cleanCpfDigits(val);
      }
      if (field === 'pesoSeco' || field === 'altura') {
        const w = field === 'pesoSeco' ? val : prev.pesoSeco;
        const h = field === 'altura' ? val : prev.altura;
        const calc = calcularImcEClassificacao(w, h);
        if (calc.imc) {
          next.imc = calc.imc;
          next.classificacaoImc = calc.classificacao;
        }
      }
      return next;
    });
  };

  const handleToggleArray = (field, op) => {
    setFormData(prev => {
      const cur = normalizeTrsArray(prev[field]);
      const next = cur.includes(op) ? cur.filter(x => x !== op) : [...cur, op];
      return { ...prev, [field]: next };
    });
  };

  const handleMealChange = (mealKey, subField, val) => {
    setFormData(prev => {
      const rec = normalizeRecordatorio24h(prev.recordatorio24h);
      rec[mealKey] = { ...rec[mealKey], [subField]: val };
      return { ...prev, recordatorio24h: rec };
    });
  };

  const handleAutoCalcNecessidades = () => {
    const nec = calcularPesoIdealENecessidades(formData.pesoSeco, formData.altura);
    const calc = calcularImcEClassificacao(formData.pesoSeco, formData.altura);
    setFormData(prev => ({
      ...prev,
      imc: calc.imc || prev.imc,
      classificacaoImc: calc.classificacao || prev.classificacaoImc,
      pesoIdeal: nec.pesoIdeal || prev.pesoIdeal,
      getKcalDia: nec.getSugerido || prev.getKcalDia,
      ptnGDia: nec.ptnSugerido || prev.ptnGDia
    }));
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!formData.nomeCompleto) {
      alert('Por favor, informe o nome do paciente.');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveNutritionTrs(formData, currentUser);
      if (onSaved) onSaved(saved);
      if (onClose) onClose();
    } catch (err) {
      console.error('Erro ao salvar ficha TRS:', err);
      alert('Erro ao salvar ficha TRS.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = () => {
    const base = window.location.origin;
    const url = formData.patientId ? `${base}/?anamnese_trs=${formData.patientId}` : `${base}/trs`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const tabs = [
    { id: 'identificacao', label: 'Identificação' },
    { id: 'triagem', label: 'Triagem' },
    { id: 'habitos', label: 'Hábitos' },
    { id: 'recordatorio', label: 'Recordatório' },
    { id: 'antropometria', label: 'Antropometria' },
    { id: 'conduta', label: 'Conduta' }
  ];

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* CABEÇALHO */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={styles.headerIcon}>
              <FileSpreadsheet size={24} color="#0e7490" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h2 style={styles.title}>Anamnese TRS</h2>
                {formData.origemPreenchimento === 'paciente' && (
                  <span style={styles.badgeOrigem}>Link</span>
                )}
              </div>
              <p style={styles.subtitle}>
                Ficha de Anamnese Nutricional – Terapia Renal Substitutiva (HD / DP)
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => generateNutritionTrsPdf(formData)} style={{ ...styles.btnSecondary, borderColor: '#0e7490', color: '#0e7490', backgroundColor: '#ecfeff' }}>
              <FileText size={14} /> PDF
            </button>
            <button type="button" onClick={handleCopyLink} style={styles.btnSecondary}>
              <Share2 size={14} /> {copiedLink ? 'Copiado' : 'Link'}
            </button>
            <button type="button" onClick={() => window.print()} style={styles.btnSecondary}>
              <Printer size={14} /> Imprimir
            </button>
            {onOpenPatientMode && (
              <button type="button" onClick={() => onOpenPatientMode(formData)} style={styles.btnSecondary}>
                <ExternalLink size={14} /> Paciente
              </button>
            )}
            <button type="button" onClick={onClose} style={styles.btnClose} title="Fechar">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ALERTAS */}
        {alertas.length > 0 && (
          <div style={styles.alertBanner}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.8rem', color: '#b45309' }}>
              <AlertTriangle size={15} /> Alertas
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.25rem' }}>
              {alertas.map((al, i) => (
                <span key={i} style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '0.12rem 0.45rem',
                  borderRadius: '999px',
                  backgroundColor: al.gravidade === 'critica' ? '#fee2e2' : al.gravidade === 'alta' ? '#ffedd5' : '#fef9c3',
                  color: al.gravidade === 'critica' ? '#991b1b' : al.gravidade === 'alta' ? '#9a3412' : '#854d0e'
                }}>
                  {al.rotulo}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* BUSCA PACIENTE */}
        <div style={styles.patientPickerCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
            <label style={styles.fieldLabel}><User size={14} /> Paciente</label>
            {(formData.patientLinked || formData.patientId) && (
              <span style={styles.badgeLinked}><Check size={12} /> Vinculado</span>
            )}
          </div>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Buscar paciente por nome ou CPF..."
              value={patientSearch}
              onFocus={() => setShowPatientDropdown(true)}
              onChange={(e) => { setPatientSearch(e.target.value); setShowPatientDropdown(true); }}
              style={styles.input}
            />
            {showPatientDropdown && filteredPatients.length > 0 && (
              <div style={styles.dropdown}>
                {filteredPatients.map(p => (
                  <button key={p.id} type="button" onClick={() => applyPatientToForm(p)} style={styles.dropdownItem}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name || p.nome}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>CPF: {p.cpf || '-'} • Pront.: {p.chartNumber || '-'}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ABAS INTERNAS */}
        <div style={styles.tabsRow}>
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                ...styles.tabBtn,
                color: activeTab === t.id ? '#0e7490' : '#64748b',
                borderBottom: activeTab === t.id ? '2px solid #0e7490' : '2px solid transparent',
                fontWeight: activeTab === t.id ? 700 : 500
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} style={styles.body}>
          {activeTab === 'identificacao' && (
            <div style={styles.grid}>
              <div style={styles.field}>
                <label style={styles.label}>CPF</label>
                <input type="text" value={formData.cpf} onChange={(e) => handleChange('cpf', e.target.value)} style={styles.input} maxLength={14} placeholder="000.000.000-00" />
              </div>
              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Nome *</label>
                <input type="text" required value={formData.nomeCompleto} onChange={(e) => handleChange('nomeCompleto', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Data</label>
                <input type="date" value={String(formData.dataAvaliacao || '').slice(0, 10)} onChange={(e) => handleChange('dataAvaliacao', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Idade</label>
                <input type="text" value={formData.idade} onChange={(e) => handleChange('idade', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Sexo</label>
                <select value={formData.sexo} onChange={(e) => handleChange('sexo', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SEXOS.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Cidade</label>
                <input type="text" value={formData.cidade} onChange={(e) => handleChange('cidade', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>TRS</label>
                <select value={formData.trsTipo} onChange={(e) => handleChange('trsTipo', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_TIPOS.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Turno</label>
                <select value={formData.turno} onChange={(e) => handleChange('turno', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_TURNOS.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Escala</label>
                <select value={formData.escala} onChange={(e) => handleChange('escala', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_ESCALAS.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Salão</label>
                <select value={formData.salao} onChange={(e) => handleChange('salao', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SALOES.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Comorbidades</label>
                <select value={formData.comorbidades} onChange={(e) => handleChange('comorbidades', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              {formData.comorbidades === 'Sim' && (
                <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                  <label style={styles.label}>Quais</label>
                  <input type="text" value={formData.comorbidadesQuais} onChange={(e) => handleChange('comorbidadesQuais', e.target.value)} style={styles.input} />
                </div>
              )}
              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Transferência</label>
                <input type="text" value={formData.transferencia} onChange={(e) => handleChange('transferencia', e.target.value)} style={styles.input} placeholder="Unidade anterior / tempo" />
              </div>
            </div>
          )}

          {activeTab === 'triagem' && (
            <div style={styles.grid}>
              <div style={styles.field}>
                <label style={styles.label}>Apetite</label>
                <select value={formData.apetite} onChange={(e) => handleChange('apetite', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_APETITE.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Variação</label>
                <select value={formData.apetiteVariacao} onChange={(e) => handleChange('apetiteVariacao', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_APETITE_VARIACAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Causa</label>
                <input type="text" value={formData.apetiteTempoCausa} onChange={(e) => handleChange('apetiteTempoCausa', e.target.value)} style={styles.input} placeholder="Tempo / causa" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Mastigação</label>
                <select value={formData.disturbiosMastigacaoDegluticao} onChange={(e) => handleChange('disturbiosMastigacaoDegluticao', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Intestino</label>
                <select value={formData.intestino} onChange={(e) => handleChange('intestino', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_INTESTINO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Diurese</label>
                <select value={formData.diurese} onChange={(e) => handleChange('diurese', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_DIURESE.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Volume (mL)</label>
                <input type="text" value={formData.diurese24hMl} onChange={(e) => handleChange('diurese24hMl', e.target.value)} style={styles.input} placeholder="24h mL" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Alergia</label>
                <select value={formData.alergiaIntolerancia} onChange={(e) => handleChange('alergiaIntolerancia', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Qual</label>
                <input type="text" value={formData.alergiaQuais} onChange={(e) => handleChange('alergiaQuais', e.target.value)} style={styles.input} />
              </div>
              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Sintomas</label>
                <div style={styles.checkboxGrid}>
                  {TRS_SINTOMAS_GI.map(op => {
                    const checked = normalizeTrsArray(formData.sintomasGi).includes(op);
                    return (
                      <label key={op} style={{ ...styles.chkCard, ...(checked ? styles.chkCardActive : {}) }}>
                        <input type="checkbox" checked={checked} onChange={() => handleToggleArray('sintomasGi', op)} style={{ accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'habitos' && (
            <div style={styles.grid}>
              <div style={styles.field}>
                <label style={styles.label}>Mora com</label>
                <input type="text" value={formData.moraCom} onChange={(e) => handleChange('moraCom', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Preparo</label>
                <input type="text" value={formData.preparaRefeicoes} onChange={(e) => handleChange('preparaRefeicoes', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Come fora</label>
                <select value={formData.comeFora} onChange={(e) => handleChange('comeFora', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Atividade</label>
                <select value={formData.atividadeFisica} onChange={(e) => handleChange('atividadeFisica', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Frequência</label>
                <input type="text" value={formData.atividadeTipoFreq} onChange={(e) => handleChange('atividadeTipoFreq', e.target.value)} style={styles.input} placeholder="Tipo / frequência" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Tabagismo</label>
                <select value={formData.tabagismo} onChange={(e) => handleChange('tabagismo', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Quantidade</label>
                <input type="text" value={formData.tabagismoQtd} onChange={(e) => handleChange('tabagismoQtd', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Líquidos</label>
                <input type="text" value={formData.ingestaoHidricaDia} onChange={(e) => handleChange('ingestaoHidricaDia', e.target.value)} style={styles.input} placeholder="Ex: 800 mL/dia" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Etilismo</label>
                <select value={formData.etilismo} onChange={(e) => handleChange('etilismo', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Detalhes</label>
                <input type="text" value={formData.etilismoQualFreq} onChange={(e) => handleChange('etilismoQualFreq', e.target.value)} style={styles.input} placeholder="Qual / freq." />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Suplemento</label>
                <select value={formData.suplementoModulo} onChange={(e) => handleChange('suplementoModulo', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Suplementação</label>
                <input type="text" value={formData.suplementoQualQtd} onChange={(e) => handleChange('suplementoQualQtd', e.target.value)} style={styles.input} placeholder="Qual módulo / quantidade" />
              </div>

              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Estado</label>
                <div style={styles.checkboxGrid}>
                  {TRS_ESTADO_FISICO.map(op => {
                    const checked = normalizeTrsArray(formData.estadoFisico).includes(op);
                    return (
                      <label key={op} style={{ ...styles.chkCard, ...(checked ? styles.chkCardActive : {}) }}>
                        <input type="checkbox" checked={checked} onChange={() => handleToggleArray('estadoFisico', op)} style={{ accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Edema</label>
                <select value={formData.edema} onChange={(e) => handleChange('edema', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_EDEMA.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Local</label>
                <input type="text" value={formData.edemaLocal} onChange={(e) => handleChange('edemaLocal', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Mobilidade</label>
                <select value={formData.mobilidade} onChange={(e) => handleChange('mobilidade', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_MOBILIDADE.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Lesões</label>
                <select value={formData.lesoesUlceras} onChange={(e) => handleChange('lesoesUlceras', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Local</label>
                <input type="text" value={formData.lesoesLocal} onChange={(e) => handleChange('lesoesLocal', e.target.value)} style={styles.input} />
              </div>

              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Comportamento</label>
                <div style={styles.checkboxGrid}>
                  {TRS_COMPORTAMENTO.map(op => {
                    const checked = normalizeTrsArray(formData.comportamento).includes(op);
                    return (
                      <label key={op} style={{ ...styles.chkCard, ...(checked ? styles.chkCardActive : {}) }}>
                        <input type="checkbox" checked={checked} onChange={() => handleToggleArray('comportamento', op)} style={{ accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Observações</label>
                <input type="text" value={formData.observacoesFisico} onChange={(e) => handleChange('observacoesFisico', e.target.value)} style={styles.input} />
              </div>
            </div>
          )}

          {activeTab === 'recordatorio' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#ecfeff', borderBottom: '1px solid #a5f3fc' }}>
                    <th style={{ textAlign: 'left', padding: '0.5rem 0.6rem', color: '#0e7490', width: '150px' }}>Refeição</th>
                    <th style={{ textAlign: 'left', padding: '0.5rem 0.6rem', color: '#0e7490' }}>Alimento</th>
                    <th style={{ textAlign: 'left', padding: '0.5rem 0.6rem', color: '#0e7490', width: '210px' }}>Quantidade</th>
                  </tr>
                </thead>
                <tbody>
                  {TRS_REFEICOES_24H.map(m => {
                    const entry = normalizeRecordatorio24h(formData.recordatorio24h)[m.key];
                    return (
                      <tr key={m.key} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '0.45rem 0.6rem', fontWeight: 700, color: '#0f172a' }}>{m.label}</td>
                        <td style={{ padding: '0.35rem 0.4rem' }}>
                          <input type="text" value={entry.alimento} onChange={(e) => handleMealChange(m.key, 'alimento', e.target.value)} style={styles.input} />
                        </td>
                        <td style={{ padding: '0.35rem 0.4rem' }}>
                          <input type="text" value={entry.quantidade} onChange={(e) => handleMealChange(m.key, 'quantidade', e.target.value)} style={styles.input} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div style={styles.grid}>
                <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                  <label style={styles.label}>Fim de semana</label>
                  <input type="text" value={formData.fimDeSemana} onChange={(e) => handleChange('fimDeSemana', e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                  <label style={styles.label}>Preferências</label>
                  <input type="text" value={formData.preferenciasAlimentares} onChange={(e) => handleChange('preferenciasAlimentares', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Sal</label>
                  <select value={formData.sal} onChange={(e) => handleChange('sal', e.target.value)} style={styles.input}>
                    <option value="">Selecione...</option>
                    {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Tipo</label>
                  <input type="text" value={formData.salTipo} onChange={(e) => handleChange('salTipo', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Quantidade</label>
                  <select value={formData.salQuantidade} onChange={(e) => handleChange('salQuantidade', e.target.value)} style={styles.input}>
                    <option value="">Selecione...</option>
                    {TRS_SAL_QTD.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Uso</label>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    {TRS_USO_SAL.map(op => {
                      const checked = normalizeTrsArray(formData.usoSal).includes(op);
                      return (
                        <label key={op} style={{ ...styles.chkCard, flex: 1, justifyContent: 'center', ...(checked ? styles.chkCardActive : {}) }}>
                          <input type="checkbox" checked={checked} onChange={() => handleToggleArray('usoSal', op)} style={{ accentColor: '#0e7490' }} />
                          <span>{op}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Temperos</label>
                  <select value={formData.temperosErvas} onChange={(e) => handleChange('temperosErvas', e.target.value)} style={styles.input}>
                    <option value="">Selecione...</option>
                    {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Quais</label>
                  <input type="text" value={formData.temperosQuais} onChange={(e) => handleChange('temperosQuais', e.target.value)} style={styles.input} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'antropometria' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.85rem', borderRadius: '9px', backgroundColor: '#ecfeff', border: '1px solid #a5f3fc', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0e7490' }}>
                  Metas: {TRS_METAS_REFERENCIA}
                </span>
                <button type="button" onClick={handleAutoCalcNecessidades} style={styles.btnCalc}>
                  <Calculator size={14} /> Calcular
                </button>
              </div>

              <div style={styles.grid}>
                <div style={styles.field}>
                  <label style={styles.label}>Alteração (6m)</label>
                  <select value={formData.alteracaoPeso6m} onChange={(e) => handleChange('alteracaoPeso6m', e.target.value)} style={styles.input}>
                    <option value="">Selecione...</option>
                    {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
                <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                  <label style={styles.label}>Causa</label>
                  <input type="text" value={formData.alteracaoPesoCausa} onChange={(e) => handleChange('alteracaoPesoCausa', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Peso seco</label>
                  <input type="text" value={formData.pesoSeco} onChange={(e) => handleChange('pesoSeco', e.target.value)} style={styles.input} placeholder="kg" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Peso pré</label>
                  <input type="text" value={formData.pesoPreHd} onChange={(e) => handleChange('pesoPreHd', e.target.value)} style={styles.input} placeholder="kg" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Peso pós</label>
                  <input type="text" value={formData.pesoPosHd} onChange={(e) => handleChange('pesoPosHd', e.target.value)} style={styles.input} placeholder="kg" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Altura</label>
                  <input type="text" value={formData.altura} onChange={(e) => handleChange('altura', e.target.value)} style={styles.input} placeholder="m" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>IMC</label>
                  <input type="text" value={formData.imc} onChange={(e) => handleChange('imc', e.target.value)} style={{ ...styles.input, fontWeight: 700, backgroundColor: '#f8fafc' }} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Peso ideal</label>
                  <input type="text" value={formData.pesoIdeal} onChange={(e) => handleChange('pesoIdeal', e.target.value)} style={styles.input} placeholder="kg" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>CB (cm)</label>
                  <input type="text" value={formData.cb} onChange={(e) => handleChange('cb', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Ad (%)</label>
                  <input type="text" value={formData.adPercentual} onChange={(e) => handleChange('adPercentual', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Classificação</label>
                  <input type="text" value={formData.cbClassificacao} onChange={(e) => handleChange('cbClassificacao', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>CP (cm)</label>
                  <input type="text" value={formData.cp} onChange={(e) => handleChange('cp', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>GET (kcal)</label>
                  <input type="text" value={formData.getKcalDia} onChange={(e) => handleChange('getKcalDia', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>PTN (g)</label>
                  <input type="text" value={formData.ptnGDia} onChange={(e) => handleChange('ptnGDia', e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                  <label style={styles.label}>DN</label>
                  <input type="text" value={formData.dn} onChange={(e) => handleChange('dn', e.target.value)} style={styles.input} placeholder="Diagnóstico nutricional" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Dieta prévia</label>
                  <select value={formData.dietaPrevia} onChange={(e) => handleChange('dietaPrevia', e.target.value)} style={styles.input}>
                    <option value="">Selecione...</option>
                    {TRS_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
                <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                  <label style={styles.label}>Qual</label>
                  <input type="text" value={formData.dietaPreviaQual} onChange={(e) => handleChange('dietaPreviaQual', e.target.value)} style={styles.input} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'conduta' && (
            <div style={styles.grid}>
              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Conduta</label>
                <textarea rows={5} value={formData.condutaNutricional} onChange={(e) => handleChange('condutaNutricional', e.target.value)} style={styles.input} placeholder="Plano de cuidado nutricional..." />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Status</label>
                <select value={formData.statusAcompanhamento} onChange={(e) => handleChange('statusAcompanhamento', e.target.value)} style={styles.input}>
                  {TRS_STATUS.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Nutricionista</label>
                <input type="text" value={formData.responsavelTecnico} onChange={(e) => handleChange('responsavelTecnico', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>CRN</label>
                <input type="text" value={formData.crnResponsavel} onChange={(e) => handleChange('crnResponsavel', e.target.value)} style={styles.input} />
              </div>
            </div>
          )}

          <div style={styles.footer}>
            <button type="button" onClick={onClose} style={styles.btnCancel}>Cancelar</button>
            <button type="submit" disabled={saving} style={styles.btnSave}>
              <Save size={15} /> {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: { position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '0.85rem' },
  modal: { backgroundColor: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '1040px', maxHeight: '94vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' },
  header: { padding: '1rem 1.35rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' },
  headerIcon: { width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#ecfeff', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  title: { margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' },
  subtitle: { margin: '0.15rem 0 0', fontSize: '0.78rem', color: '#64748b' },
  badgeOrigem: { fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#cffafe', color: '#155e75', padding: '0.15rem 0.45rem', borderRadius: '999px' },
  alertBanner: { margin: '0.6rem 1.35rem 0', padding: '0.5rem 0.8rem', borderRadius: '10px', backgroundColor: '#fffbeb', border: '1px solid #fde68a' },
  patientPickerCard: { margin: '0.6rem 1.35rem 0', padding: '0.65rem 0.85rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' },
  fieldLabel: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, color: '#334155' },
  badgeLinked: { display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem', fontWeight: 700, color: '#155e75', backgroundColor: '#cffafe', padding: '0.15rem 0.5rem', borderRadius: '999px' },
  dropdown: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.12)', maxHeight: '220px', overflowY: 'auto', zIndex: 50, marginTop: '0.25rem' },
  dropdownItem: { display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.8rem', border: 'none', borderBottom: '1px solid #f1f5f9', backgroundColor: 'transparent', cursor: 'pointer' },
  tabsRow: { display: 'flex', gap: '0.25rem', padding: '0.45rem 1.35rem 0', borderBottom: '1px solid #e2e8f0', overflowX: 'auto' },
  tabBtn: { padding: '0.55rem 0.85rem', border: 'none', backgroundColor: 'transparent', cursor: 'pointer', fontSize: '0.84rem', whiteSpace: 'nowrap' },
  body: { padding: '1.15rem 1.35rem', overflowY: 'auto', flex: 1 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.8rem' },
  checkboxGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.45rem' },
  chkCard: { display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', fontSize: '0.8rem', cursor: 'pointer' },
  chkCardActive: { borderColor: '#0e7490', backgroundColor: '#ecfeff', fontWeight: 700, color: '#155e75' },
  field: { display: 'flex', flexDirection: 'column', gap: '0.28rem' },
  label: { fontSize: '0.78rem', fontWeight: 700, color: '#334155' },
  input: { width: '100%', padding: '0.52rem 0.68rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', color: '#0f172a', backgroundColor: '#ffffff', boxSizing: 'border-box' },
  btnCalc: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.8rem', borderRadius: '7px', border: '1px solid #0e7490', backgroundColor: '#0e7490', color: '#ffffff', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' },
  footer: { marginTop: '1.15rem', paddingTop: '0.95rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' },
  btnSecondary: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' },
  btnClose: { border: 'none', backgroundColor: '#f1f5f9', color: '#475569', borderRadius: '8px', padding: '0.4rem', cursor: 'pointer', display: 'inline-flex' },
  btnCancel: { padding: '0.55rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '0.86rem', cursor: 'pointer' },
  btnSave: { display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.35rem', borderRadius: '8px', border: 'none', backgroundColor: '#0e7490', color: '#ffffff', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }
};
