import React, { useState, useEffect, useRef } from 'react';
import {
  FileSpreadsheet, CheckCircle2, ArrowRight, ArrowLeft, Send,
  ShieldCheck, User, Activity, Coffee, Scale, Utensils, AlertCircle, Search, Loader
} from 'lucide-react';
import {
  TRS_TIPOS, TRS_SEXOS, TRS_TURNOS, TRS_ESCALAS, TRS_SALOES,
  TRS_APETITE, TRS_APETITE_VARIACAO, TRS_SIM_NAO, TRS_SINTOMAS_GI,
  TRS_INTESTINO, TRS_DIURESE, TRS_EDEMA, TRS_MOBILIDADE,
  TRS_REFEICOES_24H, TRS_SAL_QTD, TRS_USO_SAL,
  INITIAL_NUTRITION_TRS, cleanCpfDigits, formatCpf, isValidCpf,
  calcularImcEClassificacao, normalizeTrsArray, normalizeRecordatorio24h,
  mapPatientToTrsDefaults, calcularPesoIdealENecessidades
} from '../../utils/nutritionTrsQuestions';
import {
  saveNutritionTrs,
  getNutritionTrsByPatientId,
  lookupPatientByCpfNutritionTrsPublic
} from '../../services/firebase/multiService';
import { dbService } from '../../firebase';

export default function NutritionTrsPatientView({
  patientId = null,
  initialData = null,
  onFinished,
  standalone = false
}) {
  const [formData, setFormData] = useState(INITIAL_NUTRITION_TRS);
  const [step, setStep] = useState(1); // 1 a 5
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [stepError, setStepError] = useState('');
  const [cpfStatus, setCpfStatus] = useState('idle');
  const [cpfMessage, setCpfMessage] = useState('');
  const [matchedPatientInfo, setMatchedPatientInfo] = useState(null);
  const lastLookedUpCpfRef = useRef('');

  useEffect(() => {
    let isMounted = true;
    async function init() {
      setLoading(true);
      try {
        if (initialData) {
          setFormData({
            ...INITIAL_NUTRITION_TRS,
            ...initialData,
            sintomasGi: normalizeTrsArray(initialData.sintomasGi),
            estadoFisico: normalizeTrsArray(initialData.estadoFisico),
            comportamento: normalizeTrsArray(initialData.comportamento),
            usoSal: normalizeTrsArray(initialData.usoSal),
            recordatorio24h: normalizeRecordatorio24h(initialData.recordatorio24h)
          });
          if (initialData.cpf && isValidCpf(initialData.cpf)) {
            setCpfStatus('found');
            setMatchedPatientInfo({ name: initialData.nomeCompleto || '', chartNumber: initialData.patientChartNumber || '' });
          }
        } else if (patientId && patientId !== 'novo') {
          const existing = await getNutritionTrsByPatientId(patientId);
          if (existing && isMounted) {
            setFormData({
              ...INITIAL_NUTRITION_TRS,
              ...existing,
              sintomasGi: normalizeTrsArray(existing.sintomasGi),
              estadoFisico: normalizeTrsArray(existing.estadoFisico),
              comportamento: normalizeTrsArray(existing.comportamento),
              usoSal: normalizeTrsArray(existing.usoSal),
              recordatorio24h: normalizeRecordatorio24h(existing.recordatorio24h)
            });
          } else {
            const pat = await dbService.getPatientById(patientId).catch(() => null);
            if (pat && isMounted) {
              const mapped = mapPatientToTrsDefaults(pat);
              setFormData(prev => ({ ...prev, ...mapped }));
              if (pat.cpf && isValidCpf(pat.cpf)) {
                setCpfStatus('found');
                setMatchedPatientInfo({ name: pat.name || pat.nome, chartNumber: pat.chartNumber || '' });
                setCpfMessage('Cadastro localizado e vinculado automaticamente.');
              }
            }
          }
        }
      } catch (err) {
        console.warn('Erro ao inicializar ficha TRS:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    init();
    return () => { isMounted = false; };
  }, [patientId, initialData]);

  const handleChange = (field, val) => {
    setStepError('');
    setFormData(prev => {
      const next = { ...prev, [field]: val };
      if (field === 'pesoSeco' || field === 'altura') {
        const w = field === 'pesoSeco' ? val : prev.pesoSeco;
        const h = field === 'altura' ? val : prev.altura;
        const calc = calcularImcEClassificacao(w, h);
        const nec = calcularPesoIdealENecessidades(w, h);
        if (calc.imc) {
          next.imc = calc.imc;
          next.classificacaoImc = calc.classificacao;
        }
        if (nec.pesoIdeal) next.pesoIdeal = nec.pesoIdeal;
      }
      return next;
    });
  };

  const handleToggleArray = (field, op) => {
    setStepError('');
    setFormData(prev => {
      const cur = normalizeTrsArray(prev[field]);
      const next = cur.includes(op) ? cur.filter(x => x !== op) : [...cur, op];
      return { ...prev, [field]: next };
    });
  };

  const handleMealChange = (mealKey, subField, val) => {
    setStepError('');
    setFormData(prev => {
      const rec = normalizeRecordatorio24h(prev.recordatorio24h);
      rec[mealKey] = { ...rec[mealKey], [subField]: val };
      return { ...prev, recordatorio24h: rec };
    });
  };

  const handleCpfLookup = async (rawCpfValue = null) => {
    const digits = cleanCpfDigits(rawCpfValue !== null ? rawCpfValue : formData.cpf);
    if (digits.length < 11) {
      setCpfStatus('invalid');
      setCpfMessage('Digite os 11 dígitos do CPF.');
      setMatchedPatientInfo(null);
      return;
    }
    if (!isValidCpf(digits)) {
      setCpfStatus('invalid');
      setCpfMessage('CPF inválido. Confira os números digitados.');
      setMatchedPatientInfo(null);
      return;
    }

    lastLookedUpCpfRef.current = digits;
    setCpfStatus('searching');
    setCpfMessage('Buscando cadastro do paciente...');
    try {
      const result = await lookupPatientByCpfNutritionTrsPublic(digits);
      if (result?.found && result.patient) {
        const pat = result.patient;
        const existing = result.existingAnamnese;
        const mapped = mapPatientToTrsDefaults(pat);
        setMatchedPatientInfo({ name: pat.name || '', chartNumber: pat.chartNumber || '', hasPrevious: Boolean(existing) });
        setCpfStatus('found');
        setCpfMessage(existing
          ? 'Paciente localizado! Carregamos sua ficha anterior para atualização.'
          : 'Paciente localizado! Dados cadastrais preenchidos automaticamente.');

        setFormData(prev => {
          const pesoSecoVal = existing?.pesoSeco || mapped.pesoSeco || prev.pesoSeco || '';
          const alturaVal = existing?.altura || prev.altura || '';
          const calc = calcularImcEClassificacao(pesoSecoVal, alturaVal);
          return {
            ...INITIAL_NUTRITION_TRS,
            ...prev,
            ...(existing || {}),
            sintomasGi: normalizeTrsArray(existing?.sintomasGi || prev.sintomasGi),
            estadoFisico: normalizeTrsArray(existing?.estadoFisico || prev.estadoFisico),
            comportamento: normalizeTrsArray(existing?.comportamento || prev.comportamento),
            usoSal: normalizeTrsArray(existing?.usoSal || prev.usoSal),
            recordatorio24h: normalizeRecordatorio24h(existing?.recordatorio24h || prev.recordatorio24h),
            patientId: mapped.patientId,
            patientChartNumber: mapped.patientChartNumber,
            patientLinked: true,
            cpf: formatCpf(digits),
            cpfDigits: digits,
            unitId: mapped.unitId,
            nomeCompleto: existing?.nomeCompleto || mapped.nomeCompleto || prev.nomeCompleto,
            idade: existing?.idade || mapped.idade || prev.idade,
            sexo: existing?.sexo || mapped.sexo || prev.sexo,
            cidade: existing?.cidade || mapped.cidade || prev.cidade,
            trsTipo: existing?.trsTipo || mapped.trsTipo || prev.trsTipo,
            turno: existing?.turno || mapped.turno || prev.turno,
            escala: existing?.escala || mapped.escala || prev.escala,
            salao: existing?.salao || mapped.salao || prev.salao,
            pesoSeco: pesoSecoVal,
            altura: alturaVal,
            imc: existing?.imc || calc.imc || prev.imc,
            classificacaoImc: existing?.classificacaoImc || calc.classificacao || prev.classificacaoImc
          };
        });
      } else {
        setMatchedPatientInfo(null);
        setCpfStatus('not_found');
        setCpfMessage('CPF válido, mas ainda não localizado automaticamente. Pode continuar: a Nutrição fará o vínculo.');
        setFormData(prev => ({ ...prev, cpf: formatCpf(digits), cpfDigits: digits, patientId: '', patientLinked: false }));
      }
    } catch (err) {
      console.warn('Erro ao buscar CPF TRS:', err);
      setMatchedPatientInfo(null);
      setCpfStatus('error');
      setCpfMessage('Não foi possível consultar agora. Você pode continuar preenchendo normalmente.');
    }
  };

  const handleCpfInputChange = (value) => {
    setStepError('');
    const digits = cleanCpfDigits(value);
    setFormData(prev => ({
      ...prev,
      cpf: formatCpf(digits),
      cpfDigits: digits,
      patientId: digits === lastLookedUpCpfRef.current ? prev.patientId : '',
      patientLinked: digits === lastLookedUpCpfRef.current ? prev.patientLinked : false
    }));
    if (digits.length < 11) {
      lastLookedUpCpfRef.current = '';
      setMatchedPatientInfo(null);
      setCpfStatus('idle');
      setCpfMessage('');
      return;
    }
    if (digits.length === 11 && digits !== lastLookedUpCpfRef.current) {
      handleCpfLookup(digits);
    }
  };

  const validateCurrentStep = () => {
    if (step === 1) {
      if (!isValidCpf(formData.cpf)) {
        setStepError('Informe um CPF válido (11 dígitos) para vincular ao seu cadastro.');
        return false;
      }
      if (!formData.nomeCompleto.trim()) {
        setStepError('Informe seu nome completo.');
        return false;
      }
      if (!formData.trsTipo) {
        setStepError('Selecione o tipo de TRS (HD ou DP).');
        return false;
      }
    }
    if (step === 2) {
      if (!formData.apetite || !formData.intestino || !formData.diurese) {
        setStepError('Preencha Apetite, Intestino e Diurese.');
        return false;
      }
    }
    if (step === 5 && !isValidCpf(formData.cpf)) {
      setStepError('Informe um CPF válido na Etapa 1 antes de enviar.');
      setStep(1);
      return false;
    }
    setStepError('');
    return true;
  };

  const handleNext = (e) => {
    if (e) e.preventDefault();
    if (!validateCurrentStep()) return;
    if (step < 5) {
      setStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setStepError('');
    if (step > 1) {
      setStep(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validateCurrentStep()) return;
    setSubmitting(true);
    try {
      await saveNutritionTrs({
        ...formData,
        cpf: formatCpf(formData.cpf),
        cpfDigits: cleanCpfDigits(formData.cpf),
        origemPreenchimento: 'paciente',
        statusAcompanhamento: formData.statusAcompanhamento || 'Triagem'
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Erro ao enviar ficha TRS:', err);
      setStepError('Não foi possível salvar agora. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.pageContainer}>
        <div style={{ ...styles.card, padding: '3rem', textAlign: 'center', color: '#475569' }}>
          Carregando Ficha de Anamnese Nutricional – TRS...
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={styles.pageContainer}>
        <div style={styles.cardSuccess}>
          <div style={styles.iconSuccess}>
            <CheckCircle2 size={46} color="#0e7490" />
          </div>
          <h1 style={styles.successTitle}>Sua ficha foi registrada.</h1>
          <div style={styles.successBox}>
            <p style={{ margin: '0 0 0.65rem 0', fontWeight: 700, color: '#0f172a' }}>
              Obrigado, {formData.nomeCompleto || 'paciente'}!
            </p>
            <p style={{ margin: '0 0 0.75rem 0', color: '#475569', fontSize: '0.9rem', lineHeight: 1.5 }}>
              Sua <strong>Ficha de Anamnese Nutricional – TRS</strong> foi recebida pela equipe de Nutrição.
            </p>
            <div style={{ fontSize: '0.84rem', color: '#334155', paddingTop: '0.6rem', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <div><strong>CPF:</strong> {formatCpf(formData.cpf)}</div>
              <div><strong>Vínculo:</strong> {formData.patientLinked ? 'Conectado ao prontuário da clínica' : 'Pendente de vínculo pela Nutrição'}</div>
              {formData.imc && <div><strong>IMC:</strong> {formData.imc} — {formData.classificacaoImc}</div>}
            </div>
          </div>
          <div style={{ marginTop: '1.5rem' }}>
            {standalone ? (
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setStep(1);
                  setFormData(INITIAL_NUTRITION_TRS);
                  setCpfStatus('idle');
                  setCpfMessage('');
                  setMatchedPatientInfo(null);
                  lastLookedUpCpfRef.current = '';
                }}
                style={styles.btnFinish}
              >
                Novo Envio
              </button>
            ) : (
              <button type="button" onClick={() => onFinished && onFinished()} style={styles.btnFinish}>
                Fechar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const stepsMeta = [
    { num: 1, label: 'Identificação', icon: User },
    { num: 2, label: 'Triagem', icon: Activity },
    { num: 3, label: 'Hábitos', icon: Coffee },
    { num: 4, label: 'Recordatório', icon: Utensils },
    { num: 5, label: 'Peso', icon: Scale }
  ];

  return (
    <div style={styles.pageContainer}>
      <div style={styles.card}>
        {/* TOPO */}
        <div style={styles.topBanner}>
          <div style={styles.bannerIcon}>
            <FileSpreadsheet size={28} color="#ffffff" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.88 }}>
              Dialize • Nex-Ai.MULTI • Nutrição TRS
            </div>
            <h1 style={{ margin: '0.2rem 0 0', fontSize: '1.22rem', fontWeight: 800, lineHeight: 1.25 }}>
              FICHA DE ANAMNESE NUTRICIONAL – TRS
            </h1>
            <div style={{ fontSize: '0.79rem', opacity: 0.92, marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldCheck size={14} /> Formulário confidencial — sem login ou senha
            </div>
          </div>
        </div>

        {/* PROGRESSO */}
        <div style={{ padding: '0.9rem 1.25rem 0.5rem', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
            {stepsMeta.map(s => {
              const Icon = s.icon;
              const active = step === s.num;
              const done = step > s.num;
              return (
                <div key={s.num} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.73rem', fontWeight: active ? 800 : 600, color: active ? '#0e7490' : done ? '#0891b2' : '#94a3b8' }}>
                  <span style={{ width: '21px', height: '21px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', backgroundColor: active ? '#0e7490' : done ? '#cffafe' : '#e2e8f0', color: active ? '#ffffff' : done ? '#0e7490' : '#64748b', fontSize: '0.68rem', fontWeight: 800 }}>
                    {done ? '✓' : s.num}
                  </span>
                  <Icon size={12} />
                  <span>{s.label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ height: '5px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.round((step / 5) * 100)}%`, backgroundColor: '#0e7490', transition: 'width 0.25s ease' }} />
          </div>
        </div>

        <form onSubmit={step < 5 ? handleNext : handleSubmit} style={{ padding: '1.35rem' }}>
          {stepError && (
            <div style={styles.errorBanner}>
              <AlertCircle size={17} />
              <span>{stepError}</span>
            </div>
          )}

          {/* ETAPA 1: IDENTIFICAÇÃO */}
          {step === 1 && (
            <div style={styles.stepStack}>
              <div style={{ ...styles.questionCard, borderColor: cpfStatus === 'found' ? '#0891b2' : cpfStatus === 'invalid' ? '#ef4444' : '#a5f3fc', backgroundColor: '#ecfeff' }}>
                <label style={styles.qLabel}>CPF do paciente <span style={{ color: '#dc2626' }}>*</span></label>
                <p style={{ margin: '0 0 0.55rem', fontSize: '0.77rem', color: '#475569' }}>
                  Digite seu CPF para localizar e preencher automaticamente seus dados cadastrais.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={formData.cpf}
                    onChange={(e) => handleCpfInputChange(e.target.value)}
                    style={{ ...styles.textInput, flex: '1 1 200px', fontSize: '1.02rem', fontWeight: 700 }}
                    maxLength={14}
                    required
                  />
                  <button type="button" onClick={() => handleCpfLookup()} disabled={cpfStatus === 'searching'} style={styles.btnLookup}>
                    {cpfStatus === 'searching' ? <Loader size={15} /> : <Search size={15} />}
                    Buscar
                  </button>
                </div>
                {cpfMessage && (
                  <div style={{
                    marginTop: '0.55rem',
                    fontSize: '0.79rem',
                    fontWeight: 600,
                    padding: '0.48rem 0.65rem',
                    borderRadius: '8px',
                    backgroundColor: cpfStatus === 'found' ? '#cffafe' : cpfStatus === 'invalid' ? '#fee2e2' : '#fef3c7',
                    color: cpfStatus === 'found' ? '#155e75' : cpfStatus === 'invalid' ? '#991b1b' : '#92400e'
                  }}>
                    {cpfMessage}
                  </div>
                )}
                {matchedPatientInfo?.name && (
                  <div style={{ marginTop: '0.4rem', fontSize: '0.77rem', color: '#0e7490', fontWeight: 700 }}>
                    Cadastro: {matchedPatientInfo.name}{matchedPatientInfo.chartNumber ? ` • Prontuário ${matchedPatientInfo.chartNumber}` : ''}
                  </div>
                )}
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Nome <span style={{ color: '#dc2626' }}>*</span></label>
                <input type="text" required value={formData.nomeCompleto} onChange={(e) => handleChange('nomeCompleto', e.target.value)} style={styles.textInput} />
              </div>

              <div style={styles.rowThree}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Idade</label>
                  <input type="text" value={formData.idade} onChange={(e) => handleChange('idade', e.target.value)} style={styles.textInput} placeholder="Ex: 58" />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Sexo</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {TRS_SEXOS.map(op => (
                      <label key={op} style={{ ...(formData.sexo === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="sexo" checked={formData.sexo === op} onChange={() => handleChange('sexo', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Cidade</label>
                  <input type="text" value={formData.cidade} onChange={(e) => handleChange('cidade', e.target.value)} style={styles.textInput} />
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>TRS <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {TRS_TIPOS.map(op => (
                      <label key={op} style={{ ...(formData.trsTipo === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="trsTipo" required checked={formData.trsTipo === op} onChange={() => handleChange('trsTipo', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Salão</label>
                  <select value={formData.salao} onChange={(e) => handleChange('salao', e.target.value)} style={styles.textInput}>
                    <option value="">Selecione...</option>
                    {TRS_SALOES.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Turno</label>
                  <select value={formData.turno} onChange={(e) => handleChange('turno', e.target.value)} style={styles.textInput}>
                    <option value="">Selecione...</option>
                    {TRS_TURNOS.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Escala</label>
                  <select value={formData.escala} onChange={(e) => handleChange('escala', e.target.value)} style={styles.textInput}>
                    <option value="">Selecione...</option>
                    {TRS_ESCALAS.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Transferência (unidade anterior / tempo)</label>
                <input type="text" value={formData.transferencia} onChange={(e) => handleChange('transferencia', e.target.value)} style={styles.textInput} placeholder="Se aplicável..." />
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Comorbidades</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.comorbidades === 'Sim' ? '0.5rem' : 0 }}>
                  {TRS_SIM_NAO.map(op => (
                    <label key={op} style={{ ...(formData.comorbidades === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                      <input type="radio" name="comorbidades" checked={formData.comorbidades === op} onChange={() => handleChange('comorbidades', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {formData.comorbidades === 'Sim' && (
                  <input type="text" value={formData.comorbidadesQuais} onChange={(e) => handleChange('comorbidadesQuais', e.target.value)} style={styles.textInput} placeholder="Quais comorbidades?" />
                )}
              </div>
            </div>
          )}

          {/* ETAPA 2: TRIAGEM CLÍNICA, GI E RENAL */}
          {step === 2 && (
            <div style={styles.stepStack}>
              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Apetite <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.checkboxGrid}>
                  {TRS_APETITE.map(op => (
                    <label key={op} style={formData.apetite === op ? styles.optionCardSelected : styles.optionCard}>
                      <input type="radio" name="apetite" required checked={formData.apetite === op} onChange={() => handleChange('apetite', op)} style={{ marginRight: '0.5rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                <div style={{ ...styles.rowTwo, marginTop: '0.65rem' }}>
                  <select value={formData.apetiteVariacao} onChange={(e) => handleChange('apetiteVariacao', e.target.value)} style={styles.textInput}>
                    <option value="">Alteração no apetite...</option>
                    {TRS_APETITE_VARIACAO.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                  <input type="text" value={formData.apetiteTempoCausa} onChange={(e) => handleChange('apetiteTempoCausa', e.target.value)} style={styles.textInput} placeholder="Tempo / causa (se mudou)" />
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Distúrbios de mastigação ou deglutição</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {TRS_SIM_NAO.map(op => (
                    <label key={op} style={{ ...(formData.disturbiosMastigacaoDegluticao === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                      <input type="radio" name="disturbiosMastigacaoDegluticao" checked={formData.disturbiosMastigacaoDegluticao === op} onChange={() => handleChange('disturbiosMastigacaoDegluticao', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Sintomas gastrointestinais</label>
                <div style={styles.checkboxGrid}>
                  {TRS_SINTOMAS_GI.map(op => {
                    const checked = normalizeTrsArray(formData.sintomasGi).includes(op);
                    return (
                      <label key={op} style={checked ? styles.optionCardSelected : styles.optionCard}>
                        <input type="checkbox" checked={checked} onChange={() => handleToggleArray('sintomasGi', op)} style={{ marginRight: '0.5rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Alergia ou intolerância alimentar</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.alergiaIntolerancia === 'Sim' ? '0.5rem' : 0 }}>
                  {TRS_SIM_NAO.map(op => (
                    <label key={op} style={{ ...(formData.alergiaIntolerancia === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                      <input type="radio" name="alergiaIntolerancia" checked={formData.alergiaIntolerancia === op} onChange={() => handleChange('alergiaIntolerancia', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {formData.alergiaIntolerancia === 'Sim' && (
                  <input type="text" value={formData.alergiaQuais} onChange={(e) => handleChange('alergiaQuais', e.target.value)} style={styles.textInput} placeholder="Qual(is)?" />
                )}
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Intestino <span style={{ color: '#dc2626' }}>*</span></label>
                  <select required value={formData.intestino} onChange={(e) => handleChange('intestino', e.target.value)} style={styles.textInput}>
                    <option value="">Selecione...</option>
                    {TRS_INTESTINO.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Diurese <span style={{ color: '#dc2626' }}>*</span></label>
                  <select required value={formData.diurese} onChange={(e) => handleChange('diurese', e.target.value)} style={styles.textInput}>
                    <option value="">Selecione...</option>
                    {TRS_DIURESE.map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                  {formData.diurese === 'Normal' && (
                    <input type="text" value={formData.diurese24hMl} onChange={(e) => handleChange('diurese24hMl', e.target.value)} style={{ ...styles.textInput, marginTop: '0.45rem' }} placeholder="Volume 24h (mL)" />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 3: CONTEXTO SOCIAL, HÁBITOS E EXAME */}
          {step === 3 && (
            <div style={styles.stepStack}>
              <div style={styles.rowThree}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Mora com</label>
                  <input type="text" value={formData.moraCom} onChange={(e) => handleChange('moraCom', e.target.value)} style={styles.textInput} />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Prepara refeições</label>
                  <input type="text" value={formData.preparaRefeicoes} onChange={(e) => handleChange('preparaRefeicoes', e.target.value)} style={styles.textInput} />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Come fora</label>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    {TRS_SIM_NAO.map(op => (
                      <label key={op} style={{ ...(formData.comeFora === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="comeFora" checked={formData.comeFora === op} onChange={() => handleChange('comeFora', op)} style={{ marginRight: '0.35rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Atividade física</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.atividadeFisica === 'Sim' ? '0.5rem' : 0 }}>
                  {TRS_SIM_NAO.map(op => (
                    <label key={op} style={{ ...(formData.atividadeFisica === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                      <input type="radio" name="atividadeFisica" checked={formData.atividadeFisica === op} onChange={() => handleChange('atividadeFisica', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {formData.atividadeFisica === 'Sim' && (
                  <input type="text" value={formData.atividadeTipoFreq} onChange={(e) => handleChange('atividadeTipoFreq', e.target.value)} style={styles.textInput} placeholder="Tipo / frequência" />
                )}
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Tabagismo</label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.tabagismo === 'Sim' ? '0.5rem' : 0 }}>
                    {TRS_SIM_NAO.map(op => (
                      <label key={op} style={{ ...(formData.tabagismo === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="tabagismo" checked={formData.tabagismo === op} onChange={() => handleChange('tabagismo', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                  {formData.tabagismo === 'Sim' && (
                    <input type="text" value={formData.tabagismoQtd} onChange={(e) => handleChange('tabagismoQtd', e.target.value)} style={styles.textInput} placeholder="Quantidade" />
                  )}
                </div>

                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Etilismo</label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.etilismo === 'Sim' ? '0.5rem' : 0 }}>
                    {TRS_SIM_NAO.map(op => (
                      <label key={op} style={{ ...(formData.etilismo === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="etilismo" checked={formData.etilismo === op} onChange={() => handleChange('etilismo', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                  {formData.etilismo === 'Sim' && (
                    <input type="text" value={formData.etilismoQualFreq} onChange={(e) => handleChange('etilismoQualFreq', e.target.value)} style={styles.textInput} placeholder="Qual / frequência" />
                  )}
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Ingestão hídrica / dia</label>
                  <input type="text" value={formData.ingestaoHidricaDia} onChange={(e) => handleChange('ingestaoHidricaDia', e.target.value)} style={styles.textInput} placeholder="Ex: 800 mL" />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Suplemento ou módulo</label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.suplementoModulo === 'Sim' ? '0.5rem' : 0 }}>
                    {TRS_SIM_NAO.map(op => (
                      <label key={op} style={{ ...(formData.suplementoModulo === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="suplementoModulo" checked={formData.suplementoModulo === op} onChange={() => handleChange('suplementoModulo', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                  {formData.suplementoModulo === 'Sim' && (
                    <input type="text" value={formData.suplementoQualQtd} onChange={(e) => handleChange('suplementoQualQtd', e.target.value)} style={styles.textInput} placeholder="Qual / quantidade" />
                  )}
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Edema (inchaço)</label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.edema === 'Com' ? '0.5rem' : 0 }}>
                    {TRS_EDEMA.map(op => (
                      <label key={op} style={{ ...(formData.edema === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="edema" checked={formData.edema === op} onChange={() => handleChange('edema', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                  {formData.edema === 'Com' && (
                    <input type="text" value={formData.edemaLocal} onChange={(e) => handleChange('edemaLocal', e.target.value)} style={styles.textInput} placeholder="Local do edema" />
                  )}
                </div>

                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Lesões ou úlceras</label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.lesoesUlceras === 'Sim' ? '0.5rem' : 0 }}>
                    {TRS_SIM_NAO.map(op => (
                      <label key={op} style={{ ...(formData.lesoesUlceras === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="lesoesUlceras" checked={formData.lesoesUlceras === op} onChange={() => handleChange('lesoesUlceras', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                  {formData.lesoesUlceras === 'Sim' && (
                    <input type="text" value={formData.lesoesLocal} onChange={(e) => handleChange('lesoesLocal', e.target.value)} style={styles.textInput} placeholder="Local da lesão" />
                  )}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Mobilidade</label>
                <div style={styles.checkboxGrid}>
                  {TRS_MOBILIDADE.map(op => (
                    <label key={op} style={formData.mobilidade === op ? styles.optionCardSelected : styles.optionCard}>
                      <input type="radio" name="mobilidade" checked={formData.mobilidade === op} onChange={() => handleChange('mobilidade', op)} style={{ marginRight: '0.5rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 4: RECORDATÓRIO 24H E SAL */}
          {step === 4 && (
            <div style={styles.stepStack}>
              <div style={{ fontSize: '0.8rem', color: '#155e75', backgroundColor: '#ecfeff', border: '1px solid #a5f3fc', padding: '0.6rem 0.85rem', borderRadius: '9px' }}>
                Descreva o que você costuma consumir em cada refeição de um dia habitual.
              </div>

              {TRS_REFEICOES_24H.map(meal => {
                const entry = normalizeRecordatorio24h(formData.recordatorio24h)[meal.key];
                return (
                  <div key={meal.key} style={styles.questionCard}>
                    <label style={styles.qLabel}>{meal.label}</label>
                    <div style={styles.rowTwo}>
                      <input
                        type="text"
                        value={entry.alimento}
                        onChange={(e) => handleMealChange(meal.key, 'alimento', e.target.value)}
                        style={styles.textInput}
                        placeholder="Alimento / preparação"
                      />
                      <input
                        type="text"
                        value={entry.quantidade}
                        onChange={(e) => handleMealChange(meal.key, 'quantidade', e.target.value)}
                        style={styles.textInput}
                        placeholder="Quantidade"
                      />
                    </div>
                  </div>
                );
              })}

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Fim de semana</label>
                  <input type="text" value={formData.fimDeSemana} onChange={(e) => handleChange('fimDeSemana', e.target.value)} style={styles.textInput} placeholder="O que muda aos sábados e domingos?" />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Preferências alimentares</label>
                  <input type="text" value={formData.preferenciasAlimentares} onChange={(e) => handleChange('preferenciasAlimentares', e.target.value)} style={styles.textInput} />
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Sal</label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
                  {TRS_SIM_NAO.map(op => (
                    <label key={op} style={{ ...(formData.sal === op ? styles.optionCardSelected : styles.optionCard), flex: '1 1 120px', justifyContent: 'center' }}>
                      <input type="radio" name="sal" checked={formData.sal === op} onChange={() => handleChange('sal', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {formData.sal === 'Sim' && (
                  <div style={styles.rowTwo}>
                    <input type="text" value={formData.salTipo} onChange={(e) => handleChange('salTipo', e.target.value)} style={styles.textInput} placeholder="Tipo (ex.: refinado, rosa)" />
                    <select value={formData.salQuantidade} onChange={(e) => handleChange('salQuantidade', e.target.value)} style={styles.textInput}>
                      <option value="">Quantidade...</option>
                      {TRS_SAL_QTD.map(op => <option key={op} value={op}>{op}</option>)}
                    </select>
                  </div>
                )}
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Uso do sal</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {TRS_USO_SAL.map(op => {
                      const checked = normalizeTrsArray(formData.usoSal).includes(op);
                      return (
                        <label key={op} style={{ ...(checked ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                          <input type="checkbox" checked={checked} onChange={() => handleToggleArray('usoSal', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                          <span>{op}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Temperos ou ervas</label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.temperosErvas === 'Sim' ? '0.45rem' : 0 }}>
                    {TRS_SIM_NAO.map(op => (
                      <label key={op} style={{ ...(formData.temperosErvas === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                        <input type="radio" name="temperosErvas" checked={formData.temperosErvas === op} onChange={() => handleChange('temperosErvas', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                  {formData.temperosErvas === 'Sim' && (
                    <input type="text" value={formData.temperosQuais} onChange={(e) => handleChange('temperosQuais', e.target.value)} style={styles.textInput} placeholder="Quais?" />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 5: PESO E ANTROPOMETRIA */}
          {step === 5 && (
            <div style={styles.stepStack}>
              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Alteração de peso nos últimos 6 meses</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.alteracaoPeso6m === 'Sim' ? '0.5rem' : 0 }}>
                  {TRS_SIM_NAO.map(op => (
                    <label key={op} style={{ ...(formData.alteracaoPeso6m === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                      <input type="radio" name="alteracaoPeso6m" checked={formData.alteracaoPeso6m === op} onChange={() => handleChange('alteracaoPeso6m', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {formData.alteracaoPeso6m === 'Sim' && (
                  <input type="text" value={formData.alteracaoPesoCausa} onChange={(e) => handleChange('alteracaoPesoCausa', e.target.value)} style={styles.textInput} placeholder="Causa da alteração" />
                )}
              </div>

              <div style={styles.rowThree}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Peso seco (kg)</label>
                  <input type="text" value={formData.pesoSeco} onChange={(e) => handleChange('pesoSeco', e.target.value)} style={styles.textInput} placeholder="Ex: 68,5" />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Peso pré-HD (kg)</label>
                  <input type="text" value={formData.pesoPreHd} onChange={(e) => handleChange('pesoPreHd', e.target.value)} style={styles.textInput} placeholder="Ex: 70,2" />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Peso pós-HD (kg)</label>
                  <input type="text" value={formData.pesoPosHd} onChange={(e) => handleChange('pesoPosHd', e.target.value)} style={styles.textInput} placeholder="Ex: 68,6" />
                </div>
              </div>

              <div style={styles.rowThree}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Altura (m)</label>
                  <input type="text" value={formData.altura} onChange={(e) => handleChange('altura', e.target.value)} style={styles.textInput} placeholder="Ex: 1,70" />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>IMC (kg/m²)</label>
                  <input type="text" value={formData.imc} onChange={(e) => handleChange('imc', e.target.value)} style={{ ...styles.textInput, fontWeight: 700, backgroundColor: '#f8fafc' }} placeholder="Automático" />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Classificação</label>
                  <input type="text" value={formData.classificacaoImc} onChange={(e) => handleChange('classificacaoImc', e.target.value)} style={{ ...styles.textInput, backgroundColor: '#f8fafc' }} placeholder="Automática" />
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Dieta prévia</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: formData.dietaPrevia === 'Sim' ? '0.5rem' : 0 }}>
                  {TRS_SIM_NAO.map(op => (
                    <label key={op} style={{ ...(formData.dietaPrevia === op ? styles.optionCardSelected : styles.optionCard), flex: 1, justifyContent: 'center' }}>
                      <input type="radio" name="dietaPrevia" checked={formData.dietaPrevia === op} onChange={() => handleChange('dietaPrevia', op)} style={{ marginRight: '0.4rem', accentColor: '#0e7490' }} />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {formData.dietaPrevia === 'Sim' && (
                  <input type="text" value={formData.dietaPreviaQual} onChange={(e) => handleChange('dietaPreviaQual', e.target.value)} style={styles.textInput} placeholder="Qual dieta?" />
                )}
              </div>
            </div>
          )}

          {/* NAVEGAÇÃO */}
          <div style={styles.navBar}>
            {step > 1 ? (
              <button type="button" onClick={handleBack} style={styles.btnBack}>
                <ArrowLeft size={16} /> Voltar
              </button>
            ) : <div />}

            {step < 5 ? (
              <button type="submit" style={styles.btnNext}>
                Próximo <ArrowRight size={16} />
              </button>
            ) : (
              <button type="submit" disabled={submitting} style={styles.btnSubmit}>
                <Send size={16} />
                {submitting ? 'Enviando...' : 'Enviar'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  pageContainer: {
    minHeight: '100vh',
    backgroundColor: '#f1f5f9',
    padding: '1.25rem 0.75rem',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '800px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.08)',
    overflow: 'hidden',
    border: '1px solid #e2e8f0'
  },
  cardSuccess: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '580px',
    padding: '2.5rem 1.75rem',
    textAlign: 'center',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e2e8f0',
    marginTop: '2.5rem'
  },
  iconSuccess: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    backgroundColor: '#cffafe',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.25rem'
  },
  successTitle: { fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' },
  successBox: { backgroundColor: '#f8fafc', padding: '1.2rem', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'left' },
  btnFinish: { padding: '0.75rem 1.75rem', borderRadius: '10px', backgroundColor: '#0e7490', color: '#ffffff', fontWeight: 700, fontSize: '0.95rem', border: 'none', cursor: 'pointer' },
  topBanner: { background: 'linear-gradient(135deg, #0e7490 0%, #155e75 100%)', padding: '1.65rem 1.4rem', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '1rem' },
  bannerIcon: { width: '52px', height: '52px', borderRadius: '14px', backgroundColor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  errorBanner: { display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '0.7rem 0.9rem', borderRadius: '10px', fontSize: '0.84rem', fontWeight: 600, marginBottom: '1rem' },
  stepStack: { display: 'flex', flexDirection: 'column', gap: '0.9rem' },
  rowTwo: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.8rem' },
  rowThree: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.8rem' },
  questionCard: { backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.9rem' },
  qLabel: { display: 'block', fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.45rem' },
  textInput: { width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', color: '#0f172a', backgroundColor: '#ffffff', boxSizing: 'border-box', outline: 'none' },
  checkboxGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.45rem' },
  optionCard: { display: 'flex', alignItems: 'center', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', fontSize: '0.85rem', color: '#1e293b', cursor: 'pointer' },
  optionCardSelected: { display: 'flex', alignItems: 'center', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1.5px solid #0e7490', backgroundColor: '#ecfeff', fontSize: '0.85rem', fontWeight: 700, color: '#155e75', cursor: 'pointer' },
  btnLookup: { display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.05rem', borderRadius: '8px', border: 'none', backgroundColor: '#0e7490', color: '#ffffff', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' },
  navBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.35rem', paddingTop: '0.95rem', borderTop: '1px solid #e2e8f0', gap: '0.75rem' },
  btnBack: { display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.68rem 1.2rem', borderRadius: '10px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' },
  btnNext: { display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.68rem 1.4rem', borderRadius: '10px', border: 'none', backgroundColor: '#0e7490', color: '#ffffff', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' },
  btnSubmit: { display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.72rem 1.65rem', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #0e7490 0%, #155e75 100%)', color: '#ffffff', fontWeight: 800, fontSize: '0.92rem', cursor: 'pointer' }
};
