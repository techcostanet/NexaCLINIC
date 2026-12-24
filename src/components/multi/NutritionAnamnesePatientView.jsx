import React, { useState, useEffect, useRef } from 'react';
import {
  Apple, CheckCircle2, ArrowRight, ArrowLeft, Send,
  ShieldCheck, User, Scale, Activity, Utensils, AlertCircle, Search, Loader
} from 'lucide-react';
import {
  TIPOS_TRATAMENTO, ESCALAS_TURNO, SALAS_TRATAMENTO, OPCOES_SIM_NAO,
  OPCOES_APETITE, OPCOES_MASTIGACAO, OPCOES_DEGLUTICAO, OPCOES_INTESTINO,
  OPCOES_CONSUMO_FREQUENTE, OPCOES_ALTERACAO_PESO_MIS, OPCOES_CAPACIDADE_FUNCIONAL_MIS,
  INITIAL_NUTRITION_ANAMNESE,
  cleanCpfDigits, formatCpf, isValidCpf,
  calcularImcEClassificacao, normalizeConsumoFrequente,
  mapPatientTreatmentToOption, mapPatientRoomToOption, mapPatientShiftToOption,
  calcularTempoDialise, sugerirMisDeAnamnese, calcularEscoreMis
} from '../../utils/nutritionAnamnesisQuestions';
import {
  saveNutritionAnamnese,
  getNutritionAnamneseByPatientId,
  lookupPatientByCpfNutritionPublic
} from '../../services/firebase/multiService';
import { dbService } from '../../firebase';

export default function NutritionAnamnesePatientView({
  patientId = null,
  initialData = null,
  onFinished,
  standalone = false
}) {
  const [formData, setFormData] = useState(INITIAL_NUTRITION_ANAMNESE);
  const [step, setStep] = useState(1); // 1 a 4
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [stepError, setStepError] = useState('');
  const [cpfStatus, setCpfStatus] = useState('idle'); // 'idle' | 'searching' | 'found' | 'not_found' | 'invalid' | 'error'
  const [cpfMessage, setCpfMessage] = useState('');
  const [matchedPatientInfo, setMatchedPatientInfo] = useState(null);
  const lastLookedUpCpfRef = useRef('');
  const latestLabRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    async function init() {
      setLoading(true);
      try {
        if (initialData) {
          setFormData({
            ...INITIAL_NUTRITION_ANAMNESE,
            ...initialData,
            consumoFrequente: normalizeConsumoFrequente(initialData.consumoFrequente)
          });
          if (initialData.cpf && isValidCpf(initialData.cpf)) {
            setCpfStatus('found');
            setMatchedPatientInfo({
              name: initialData.nomeCompleto || '',
              chartNumber: initialData.patientChartNumber || '',
              unitId: initialData.unitId || 'betim'
            });
            setCpfMessage('Cadastro carregado para visualização.');
          }
        } else if (patientId && patientId !== 'novo') {
          const existing = await getNutritionAnamneseByPatientId(patientId);
          if (existing && isMounted) {
            setFormData({
              ...INITIAL_NUTRITION_ANAMNESE,
              ...existing,
              consumoFrequente: normalizeConsumoFrequente(existing.consumoFrequente)
            });
            if (existing.cpf && isValidCpf(existing.cpf)) {
              setCpfStatus('found');
              setMatchedPatientInfo({
                name: existing.nomeCompleto || '',
                chartNumber: existing.patientChartNumber || '',
                unitId: existing.unitId || 'betim'
              });
            }
          } else {
            const pat = await dbService.getPatientById(patientId).catch(() => null);
            if (pat && isMounted) {
              const dryW = pat.dryWeight || pat.pesoSeco || '';
              const tempoInfo = calcularTempoDialise(pat.admissionDate || pat.dialysisStartDate || '');
              setFormData(prev => ({
                ...prev,
                patientId: pat.id,
                patientChartNumber: pat.chartNumber || '',
                patientLinked: true,
                cpf: pat.cpf ? formatCpf(pat.cpf) : '',
                cpfDigits: pat.cpf ? cleanCpfDigits(pat.cpf) : '',
                unitId: pat.unitId || 'betim',
                nomeCompleto: pat.name || pat.nome || '',
                dataNascimento: pat.birthDate || pat.dataNascimento || '',
                sexo: pat.gender || pat.sexo || prev.sexo || '',
                dataInicioDialise: pat.admissionDate || pat.dialysisStartDate || prev.dataInicioDialise || '',
                tempoDialise: tempoInfo.texto || prev.tempoDialise || '',
                telefonePrincipal: pat.phone || pat.telefone || '',
                telefoneSecundario: pat.phoneSecondary || '',
                pesoSeco: dryW ? String(dryW) : '',
                tipoTratamento: mapPatientTreatmentToOption(pat.treatmentType || pat.tipoTratamento) || prev.tipoTratamento || '',
                escalaTurno: mapPatientShiftToOption(pat.shift || pat.turno, pat.dialysisFrequency) || prev.escalaTurno || '',
                salaTratamento: mapPatientRoomToOption(pat.room || pat.sala) || prev.salaTratamento || ''
              }));
              if (pat.cpf && isValidCpf(pat.cpf)) {
                setCpfStatus('found');
                setMatchedPatientInfo({
                  name: pat.name || pat.nome,
                  chartNumber: pat.chartNumber || '',
                  unitId: pat.unitId || 'betim'
                });
                setCpfMessage('Cadastro localizado e vinculado automaticamente.');
              }
            }
          }
        }
      } catch (e) {
        console.warn('Erro ao carregar avaliação nutricional:', e);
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
        const calc = calcularImcEClassificacao(
          field === 'pesoSeco' ? val : prev.pesoSeco,
          field === 'altura' ? val : prev.altura
        );
        if (calc.imc) {
          next.imc = calc.imc;
          next.classificacaoImc = calc.classificacao;
        }
      }
      return next;
    });
  };

  const handleToggleConsumo = (op) => {
    setStepError('');
    setFormData(prev => {
      const current = normalizeConsumoFrequente(prev.consumoFrequente);
      const exists = current.includes(op);
      const next = exists ? current.filter(x => x !== op) : [...current, op];
      return {
        ...prev,
        consumoFrequente: next,
        consumoFrequenteOutro: next.includes('Outros:') ? prev.consumoFrequenteOutro : ''
      };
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
      const result = await lookupPatientByCpfNutritionPublic(digits);
      if (result?.found && result.patient) {
        const pat = result.patient;
        const existing = result.existingAnamnese;
        const latestLab = result.latestLab || null;
        latestLabRef.current = latestLab;
        const tempoInfo = calcularTempoDialise(pat.admissionDate || existing?.dataInicioDialise || '');
        setMatchedPatientInfo({
          name: pat.name || '',
          chartNumber: pat.chartNumber || '',
          unitId: pat.unitId || 'betim',
          hasPrevious: Boolean(existing),
          hasLab: Boolean(latestLab && (latestLab.albumin !== null || latestLab.ironBindingCapacity !== null))
        });
        setCpfStatus('found');
        setCpfMessage(existing
          ? 'Paciente localizado! Carregamos sua avaliação anterior para atualização.'
          : 'Paciente localizado! Dados do cadastro preenchidos automaticamente — basta conferir e avançar.');

        setFormData(prev => {
          const pesoSecoVal = existing?.pesoSeco || (pat.dryWeight ? String(pat.dryWeight) : '') || prev.pesoSeco || '';
          const alturaVal = existing?.altura || prev.altura || '';
          const calc = calcularImcEClassificacao(pesoSecoVal, alturaVal);
          return {
            ...INITIAL_NUTRITION_ANAMNESE,
            ...prev,
            ...(existing || {}),
            consumoFrequente: normalizeConsumoFrequente(existing?.consumoFrequente || prev.consumoFrequente),
            patientId: pat.id || '',
            patientChartNumber: pat.chartNumber || '',
            patientLinked: true,
            cpf: formatCpf(digits),
            cpfDigits: digits,
            unitId: pat.unitId || prev.unitId || 'betim',
            nomeCompleto: existing?.nomeCompleto || pat.name || prev.nomeCompleto || '',
            dataNascimento: existing?.dataNascimento || pat.birthDate || prev.dataNascimento || '',
            sexo: existing?.sexo || pat.gender || prev.sexo || '',
            dataInicioDialise: existing?.dataInicioDialise || pat.admissionDate || prev.dataInicioDialise || '',
            tempoDialise: existing?.tempoDialise || tempoInfo.texto || prev.tempoDialise || '',
            telefonePrincipal: existing?.telefonePrincipal || pat.phone || prev.telefonePrincipal || '',
            telefoneSecundario: existing?.telefoneSecundario || pat.phoneSecondary || prev.telefoneSecundario || '',
            pesoSeco: pesoSecoVal,
            altura: alturaVal,
            imc: existing?.imc || calc.imc || prev.imc || '',
            classificacaoImc: existing?.classificacaoImc || calc.classificacao || prev.classificacaoImc || '',
            tipoTratamento: existing?.tipoTratamento || mapPatientTreatmentToOption(pat.treatmentType) || prev.tipoTratamento || '',
            escalaTurno: existing?.escalaTurno || mapPatientShiftToOption(pat.shift, pat.dialysisFrequency) || prev.escalaTurno || '',
            salaTratamento: existing?.salaTratamento || mapPatientRoomToOption(pat.room) || prev.salaTratamento || '',
            misLabAlbumina: latestLab?.albumin !== null && latestLab?.albumin !== undefined ? String(latestLab.albumin) : (existing?.misLabAlbumina || ''),
            misLabAlbuminaData: latestLab?.albuminDate || existing?.misLabAlbuminaData || '',
            misLabTibc: latestLab?.ironBindingCapacity !== null && latestLab?.ironBindingCapacity !== undefined ? String(latestLab.ironBindingCapacity) : (existing?.misLabTibc || ''),
            misLabTibcData: latestLab?.tibcDate || existing?.misLabTibcData || ''
          };
        });
      } else {
        setMatchedPatientInfo(null);
        setCpfStatus('not_found');
        setCpfMessage('CPF válido, mas ainda não localizado na base automática. Pode continuar preenchendo: a Nutrição fará o vínculo.');
        setFormData(prev => ({
          ...prev,
          cpf: formatCpf(digits),
          cpfDigits: digits,
          patientId: '',
          patientLinked: false
        }));
      }
    } catch (err) {
      console.warn('Erro ao buscar CPF na nutrição:', err);
      setMatchedPatientInfo(null);
      setCpfStatus('error');
      setCpfMessage('Não foi possível consultar agora. Você pode continuar preenchendo normalmente.');
    }
  };

  const handleCpfInputChange = (value) => {
    setStepError('');
    const digits = cleanCpfDigits(value);
    const formatted = formatCpf(digits);
    setFormData(prev => ({
      ...prev,
      cpf: formatted,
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
      if (!formData.dataNascimento.trim()) {
        setStepError('Informe sua data de nascimento.');
        return false;
      }
      if (!formData.telefonePrincipal.trim()) {
        setStepError('Informe seu telefone principal.');
        return false;
      }
      if (!formData.telefoneSecundario.trim()) {
        setStepError('Informe seu telefone secundário (ou repita o principal).');
        return false;
      }
      if (!formData.tipoTratamento || !formData.escalaTurno || !formData.salaTratamento) {
        setStepError('Selecione o tipo de tratamento, turno e sala.');
        return false;
      }
    }

    if (step === 2) {
      if (
        !String(formData.pesoSeco || '').trim() ||
        !String(formData.pesoPreHd || '').trim() ||
        !String(formData.pesoPosHd || '').trim() ||
        !String(formData.altura || '').trim() ||
        !String(formData.imc || '').trim() ||
        !String(formData.classificacaoImc || '').trim() ||
        !formData.alteracaoPeso3a6m
      ) {
        setStepError('Preencha todos os campos de antropometria e a alteração de peso nos últimos 3 a 6 meses.');
        return false;
      }
    }

    if (step === 3) {
      if (
        !formData.apetite ||
        !formData.mastigacao ||
        !formData.degluticao ||
        !formData.funcionamentoIntestinal ||
        !formData.nauseasVomitos ||
        !formData.feridasLesoesPele ||
        !formData.capacidadeFuncional
      ) {
        setStepError('Responda todas as perguntas desta etapa.');
        return false;
      }
    }

    if (step === 4) {
      if (!isValidCpf(formData.cpf)) {
        setStepError('Informe um CPF válido (11 dígitos) na Etapa 1 antes de enviar.');
        setStep(1);
        return false;
      }
      if (
        !String(formData.responsavelPreparo || '').trim() ||
        !String(formData.numeroRefeicoesDia || '').trim() ||
        !String(formData.bebidasHabituais || '').trim() ||
        !String(formData.consumoLiquidosMlDia || '').trim() ||
        !String(formData.habitosAlimentaresRelevantes || '').trim()
      ) {
        setStepError('Preencha todos os campos de hábitos alimentares.');
        return false;
      }
      if (normalizeConsumoFrequente(formData.consumoFrequente).length === 0) {
        setStepError('Selecione ao menos uma opção em "Consumo frequente de".');
        return false;
      }
    }

    setStepError('');
    return true;
  };

  const handleNext = (e) => {
    if (e) e.preventDefault();
    if (!validateCurrentStep()) return;
    if (step < 4) {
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
      const basePayload = {
        ...formData,
        cpf: formatCpf(formData.cpf),
        cpfDigits: cleanCpfDigits(formData.cpf),
        consumoFrequente: normalizeConsumoFrequente(formData.consumoFrequente),
        origemPreenchimento: 'paciente',
        statusAcompanhamento: formData.statusAcompanhamento || 'Triagem'
      };
      // Pré-calcula automaticamente os itens do Escore MIS (1, 2, 3, 4, 5, 8 e exames LIS 9/10 quando disponíveis)
      const suggestedScores = sugerirMisDeAnamnese(basePayload, latestLabRef.current, { admissionDate: basePayload.dataInicioDialise });
      const misInfo = calcularEscoreMis(suggestedScores);
      const payload = {
        ...basePayload,
        misScores: suggestedScores,
        misTotal: misInfo.total,
        misPreenchidos: misInfo.preenchidos,
        misClassificacao: misInfo.rotulo
      };
      await saveNutritionAnamnese(payload);
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Erro ao enviar avaliação nutricional:', err);
      setStepError('Não foi possível salvar agora. Verifique sua conexão e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.pageContainer}>
        <div style={{ ...styles.card, padding: '3rem', textAlign: 'center', color: '#475569' }}>
          Carregando formulário de Avaliação Nutricional...
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={styles.pageContainer}>
        <div style={styles.cardSuccess}>
          <div style={styles.iconSuccess}>
            <CheckCircle2 size={46} color="#059669" />
          </div>
          <h1 style={styles.successTitle}>Sua resposta foi registrada.</h1>
          <div style={styles.successBox}>
            <p style={{ margin: '0 0 0.75rem 0', fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>
              Obrigado, {formData.nomeCompleto || 'paciente'}!
            </p>
            <p style={{ margin: '0 0 0.75rem 0', color: '#475569', fontSize: '0.9rem', lineHeight: 1.5 }}>
              Seu <strong>Relatório de Avaliação e Conduta Nutricional</strong> foi recebido pela equipe de Nutrição.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.84rem', color: '#334155', paddingTop: '0.65rem', borderTop: '1px solid #e2e8f0' }}>
              <div><strong>CPF:</strong> {formatCpf(formData.cpf)}</div>
              <div>
                <strong>Vínculo:</strong>{' '}
                {formData.patientLinked ? 'Conectado ao prontuário da clínica' : 'Recebido para vínculo pela Nutrição'}
              </div>
              {formData.imc && (
                <div><strong>IMC:</strong> {formData.imc} — {formData.classificacaoImc}</div>
              )}
            </div>
          </div>

          <div style={{ marginTop: '1.75rem', display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {standalone ? (
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setStep(1);
                  setFormData(INITIAL_NUTRITION_ANAMNESE);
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
              <button
                type="button"
                onClick={() => onFinished && onFinished()}
                style={styles.btnFinish}
              >
                Fechar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.round((step / 4) * 100);
  const stepsMeta = [
    { num: 1, label: 'Identificação', icon: User },
    { num: 2, label: 'Antropometria', icon: Scale },
    { num: 3, label: 'Sintomas', icon: Activity },
    { num: 4, label: 'Consumo', icon: Utensils }
  ];

  return (
    <div style={styles.pageContainer}>
      <div style={styles.card}>
        {/* TOPO */}
        <div style={styles.topBanner}>
          <div style={styles.bannerIcon}>
            <Apple size={28} color="#ffffff" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.88 }}>
              Nex-Ai.MULTI • Nutrição
            </div>
            <h1 style={{ margin: '0.2rem 0 0 0', fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.25 }}>
              RELATÓRIO DE AVALIAÇÃO E CONDUTA NUTRICIONAL
            </h1>
            <div style={{ fontSize: '0.8rem', opacity: 0.9, marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldCheck size={14} /> Formulário seguro e confidencial — sem login ou senha
            </div>
          </div>
        </div>

        {/* BARRA DE PROGRESSO */}
        <div style={{ padding: '1rem 1.5rem 0.5rem', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            {stepsMeta.map(s => {
              const Icon = s.icon;
              const active = step === s.num;
              const done = step > s.num;
              return (
                <div
                  key={s.num}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.75rem',
                    fontWeight: active ? 800 : 600,
                    color: active ? '#059669' : done ? '#047857' : '#94a3b8'
                  }}
                >
                  <span style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: active ? '#059669' : done ? '#d1fae5' : '#e2e8f0',
                    color: active ? '#ffffff' : done ? '#047857' : '#64748b',
                    fontSize: '0.7rem',
                    fontWeight: 800
                  }}>
                    {done ? '✓' : s.num}
                  </span>
                  <Icon size={13} />
                  <span>{s.label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ height: '5px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden', marginBottom: '0.5rem' }}>
            <div style={{ height: '100%', width: `${progressPct}%`, backgroundColor: '#059669', transition: 'width 0.25s ease' }} />
          </div>
        </div>

        {/* FORMULÁRIO */}
        <form onSubmit={step < 4 ? handleNext : handleSubmit} style={{ padding: '1.5rem' }}>
          {stepError && (
            <div style={styles.errorBanner}>
              <AlertCircle size={17} />
              <span>{stepError}</span>
            </div>
          )}

          {/* ETAPA 1: CPF + IDENTIFICAÇÃO + TRATAMENTO */}
          {step === 1 && (
            <div style={styles.stepStack}>
              <div style={{ ...styles.questionCard, borderColor: cpfStatus === 'found' ? '#10b981' : cpfStatus === 'invalid' ? '#ef4444' : '#a7f3d0', backgroundColor: '#f0fdf4' }}>
                <label style={styles.qLabel}>
                  CPF do paciente <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <p style={{ margin: '0 0 0.65rem 0', fontSize: '0.78rem', color: '#475569' }}>
                  Digite seu CPF para localizar e vincular automaticamente ao seu prontuário.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={formData.cpf}
                    onChange={(e) => handleCpfInputChange(e.target.value)}
                    style={{ ...styles.textInput, flex: '1 1 200px', fontSize: '1.05rem', fontWeight: 700, letterSpacing: '0.03em' }}
                    maxLength={14}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => handleCpfLookup()}
                    disabled={cpfStatus === 'searching'}
                    style={styles.btnLookup}
                  >
                    {cpfStatus === 'searching' ? <Loader size={15} /> : <Search size={15} />}
                    Buscar
                  </button>
                </div>

                {cpfMessage && (
                  <div style={{
                    marginTop: '0.6rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    padding: '0.5rem 0.7rem',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor:
                      cpfStatus === 'found' ? '#dcfce7' :
                      cpfStatus === 'invalid' ? '#fee2e2' :
                      cpfStatus === 'not_found' ? '#fef3c7' : '#e0f2fe',
                    color:
                      cpfStatus === 'found' ? '#166534' :
                      cpfStatus === 'invalid' ? '#991b1b' :
                      cpfStatus === 'not_found' ? '#92400e' : '#075985'
                  }}>
                    {cpfStatus === 'found' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                    <span>{cpfMessage}</span>
                  </div>
                )}

                {matchedPatientInfo && matchedPatientInfo.name && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>
                    Cadastro: {matchedPatientInfo.name}
                    {matchedPatientInfo.chartNumber ? ` • Prontuário ${matchedPatientInfo.chartNumber}` : ''}
                  </div>
                )}
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Nome completo <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  type="text"
                  required
                  value={formData.nomeCompleto}
                  onChange={(e) => handleChange('nomeCompleto', e.target.value)}
                  style={styles.textInput}
                  placeholder="Digite seu nome completo"
                />
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Data de nascimento <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  type="text"
                  required
                  value={formData.dataNascimento}
                  onChange={(e) => handleChange('dataNascimento', e.target.value)}
                  style={styles.textInput}
                  placeholder="Ex: 15/08/1975"
                />
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Telefone principal <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.telefonePrincipal}
                    onChange={(e) => handleChange('telefonePrincipal', e.target.value)}
                    style={styles.textInput}
                    placeholder="(31) 99999-9999"
                  />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Telefone secundário <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.telefoneSecundario}
                    onChange={(e) => handleChange('telefoneSecundario', e.target.value)}
                    style={styles.textInput}
                    placeholder="(31) 98888-8888"
                  />
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Qual é o seu tipo de tratamento? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {TIPOS_TRATAMENTO.map(op => (
                    <label key={op} style={formData.tipoTratamento === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="tipoTratamento"
                        required
                        checked={formData.tipoTratamento === op}
                        onChange={() => handleChange('tipoTratamento', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Qual é o seu turno de tratamento? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {ESCALAS_TURNO.map(op => (
                    <label key={op} style={formData.escalaTurno === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="escalaTurno"
                        required
                        checked={formData.escalaTurno === op}
                        onChange={() => handleChange('escalaTurno', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Em qual sala realiza o tratamento? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {SALAS_TRATAMENTO.map(op => (
                    <label key={op} style={formData.salaTratamento === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="salaTratamento"
                        required
                        checked={formData.salaTratamento === op}
                        onChange={() => handleChange('salaTratamento', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 2: ANTROPOMETRIA */}
          {step === 2 && (
            <div style={styles.stepStack}>
              <div style={{ fontSize: '0.82rem', color: '#065f46', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', padding: '0.7rem 0.9rem', borderRadius: '10px' }}>
                Informe suas medidas abaixo. Ao preencher <strong>Peso seco</strong> e <strong>Altura</strong>, o IMC e a classificação são calculados automaticamente.
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Peso seco: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.pesoSeco}
                    onChange={(e) => handleChange('pesoSeco', e.target.value)}
                    style={styles.textInput}
                    placeholder="Ex: 68,5 kg"
                  />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Altura: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.altura}
                    onChange={(e) => handleChange('altura', e.target.value)}
                    style={styles.textInput}
                    placeholder="Ex: 1,70 m ou 170 cm"
                  />
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Peso pré – hemodiálise: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.pesoPreHd}
                    onChange={(e) => handleChange('pesoPreHd', e.target.value)}
                    style={styles.textInput}
                    placeholder="Ex: 70,8 kg"
                  />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Peso pós-hemodiálise: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.pesoPosHd}
                    onChange={(e) => handleChange('pesoPosHd', e.target.value)}
                    style={styles.textInput}
                    placeholder="Ex: 68,6 kg"
                  />
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>IMC: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.imc}
                    onChange={(e) => handleChange('imc', e.target.value)}
                    style={{ ...styles.textInput, fontWeight: 700, backgroundColor: '#f8fafc' }}
                    placeholder="Calculado automaticamente"
                  />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Classificação do IMC: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.classificacaoImc}
                    onChange={(e) => handleChange('classificacaoImc', e.target.value)}
                    style={{ ...styles.textInput, fontWeight: 600, backgroundColor: '#f8fafc' }}
                    placeholder="Calculada automaticamente"
                  />
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Nos últimos 3 a 6 meses, houve alteração no seu peso seco pós-diálise? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_ALTERACAO_PESO_MIS.map(op => (
                    <label key={op} style={formData.alteracaoPeso3a6m === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="alteracaoPeso3a6m"
                        required
                        checked={formData.alteracaoPeso3a6m === op}
                        onChange={() => handleChange('alteracaoPeso3a6m', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 3: SINTOMAS E SINAIS CLÍNICOS */}
          {step === 3 && (
            <div style={styles.stepStack}>
              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Apetite: <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_APETITE.map(op => (
                    <label key={op} style={formData.apetite === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="apetite"
                        required
                        checked={formData.apetite === op}
                        onChange={() => handleChange('apetite', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Mastigação: <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_MASTIGACAO.map(op => (
                    <label key={op} style={formData.mastigacao === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="mastigacao"
                        required
                        checked={formData.mastigacao === op}
                        onChange={() => handleChange('mastigacao', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Deglutição: <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_DEGLUTICAO.map(op => (
                    <label key={op} style={formData.degluticao === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="degluticao"
                        required
                        checked={formData.degluticao === op}
                        onChange={() => handleChange('degluticao', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Funcionamento intestinal: <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_INTESTINO.map(op => (
                    <label key={op} style={formData.funcionamentoIntestinal === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="funcionamentoIntestinal"
                        required
                        checked={formData.funcionamentoIntestinal === op}
                        onChange={() => {
                          handleChange('funcionamentoIntestinal', op);
                          if (op !== 'Outro:') handleChange('funcionamentoIntestinalOutro', '');
                        }}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
                {formData.funcionamentoIntestinal === 'Outro:' && (
                  <input
                    type="text"
                    value={formData.funcionamentoIntestinalOutro}
                    onChange={(e) => handleChange('funcionamentoIntestinalOutro', e.target.value)}
                    style={{ ...styles.textInput, marginTop: '0.65rem' }}
                    placeholder="Descreva qual..."
                  />
                )}
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Náuseas / vômitos: <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.nauseasVomitos === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="nauseasVomitos"
                          required
                          checked={formData.nauseasVomitos === op}
                          onChange={() => handleChange('nauseasVomitos', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Feridas / lesões de pele: <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.feridasLesoesPele === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="feridasLesoesPele"
                          required
                          checked={formData.feridasLesoesPele === op}
                          onChange={() => handleChange('feridasLesoesPele', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Como está sua disposição e capacidade física no dia a dia? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_CAPACIDADE_FUNCIONAL_MIS.map(op => (
                    <label key={op} style={formData.capacidadeFuncional === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="capacidadeFuncional"
                        required
                        checked={formData.capacidadeFuncional === op}
                        onChange={() => handleChange('capacidadeFuncional', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 4: HÁBITOS E CONSUMO ALIMENTAR */}
          {step === 4 && (
            <div style={styles.stepStack}>
              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Responsável pelo preparo / oferta da alimentação: <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  type="text"
                  required
                  value={formData.responsavelPreparo}
                  onChange={(e) => handleChange('responsavelPreparo', e.target.value)}
                  style={styles.textInput}
                  placeholder="Ex: Próprio paciente, cônjuge, filho(a)..."
                />
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Número de refeições / dia: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.numeroRefeicoesDia}
                    onChange={(e) => handleChange('numeroRefeicoesDia', e.target.value)}
                    style={styles.textInput}
                    placeholder="Ex: 4 refeições"
                  />
                </div>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Consumo estimado total de líquidos em mL / dia: <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.consumoLiquidosMlDia}
                    onChange={(e) => handleChange('consumoLiquidosMlDia', e.target.value)}
                    style={styles.textInput}
                    placeholder="Ex: 800 mL"
                  />
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Bebidas consumidas habitualmente: <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  type="text"
                  required
                  value={formData.bebidasHabituais}
                  onChange={(e) => handleChange('bebidasHabituais', e.target.value)}
                  style={styles.textInput}
                  placeholder="Ex: Água, café, chá, suco..."
                />
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Hábitos alimentares relevantes: <span style={{ color: '#dc2626' }}>*</span></label>
                <textarea
                  rows={3}
                  required
                  value={formData.habitosAlimentaresRelevantes}
                  onChange={(e) => handleChange('habitosAlimentaresRelevantes', e.target.value)}
                  style={styles.textInput}
                  placeholder="Descreva restrições, preferências, horários ou observações..."
                />
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Consumo frequente de: <span style={{ color: '#dc2626' }}>*</span></label>
                <p style={{ margin: '0 0 0.65rem 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Marque todas as opções que você consome com frequência.
                </p>
                <div style={styles.checkboxGrid}>
                  {OPCOES_CONSUMO_FREQUENTE.map(op => {
                    const checked = normalizeConsumoFrequente(formData.consumoFrequente).includes(op);
                    return (
                      <label key={op} style={checked ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleConsumo(op)}
                          style={{ marginRight: '0.6rem', accentColor: '#059669' }}
                        />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
                {normalizeConsumoFrequente(formData.consumoFrequente).includes('Outros:') && (
                  <input
                    type="text"
                    value={formData.consumoFrequenteOutro}
                    onChange={(e) => handleChange('consumoFrequenteOutro', e.target.value)}
                    style={{ ...styles.textInput, marginTop: '0.65rem' }}
                    placeholder="Informe quais outros alimentos..."
                  />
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

            {step < 4 ? (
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
    maxWidth: '760px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
    overflow: 'hidden',
    border: '1px solid #e2e8f0'
  },
  cardSuccess: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '600px',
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
    backgroundColor: '#d1fae5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.25rem auto'
  },
  successTitle: {
    fontSize: '1.5rem',
    fontWeight: 800,
    color: '#0f172a',
    margin: '0 0 1rem 0'
  },
  successBox: {
    backgroundColor: '#f8fafc',
    padding: '1.25rem',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    textAlign: 'left'
  },
  btnFinish: {
    padding: '0.75rem 1.75rem',
    borderRadius: '10px',
    backgroundColor: '#059669',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.95rem',
    border: 'none',
    cursor: 'pointer'
  },
  topBanner: {
    background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
    padding: '1.75rem 1.5rem',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  bannerIcon: {
    width: '54px',
    height: '54px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#b91c1c',
    padding: '0.7rem 0.9rem',
    borderRadius: '10px',
    fontSize: '0.84rem',
    fontWeight: 600,
    marginBottom: '1rem'
  },
  stepStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  rowTwo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1rem'
  },
  questionCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '1rem'
  },
  qLabel: {
    display: 'block',
    fontSize: '0.9rem',
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: '0.5rem'
  },
  textInput: {
    width: '100%',
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.92rem',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box',
    outline: 'none'
  },
  optionsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem'
  },
  checkboxGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.45rem'
  },
  optionCard: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.6rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
    fontSize: '0.88rem',
    color: '#1e293b',
    cursor: 'pointer'
  },
  optionCardSelected: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.6rem 0.8rem',
    borderRadius: '8px',
    border: '1.5px solid #059669',
    backgroundColor: '#ecfdf5',
    fontSize: '0.88rem',
    fontWeight: 700,
    color: '#065f46',
    cursor: 'pointer'
  },
  btnLookup: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.65rem 1.1rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#059669',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.88rem',
    cursor: 'pointer'
  },
  navBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '1.5rem',
    paddingTop: '1rem',
    borderTop: '1px solid #e2e8f0',
    gap: '0.75rem'
  },
  btnBack: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.7rem 1.25rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontWeight: 700,
    fontSize: '0.9rem',
    cursor: 'pointer'
  },
  btnNext: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.7rem 1.5rem',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#059669',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.92rem',
    cursor: 'pointer'
  },
  btnSubmit: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.75rem 1.75rem',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
    color: '#ffffff',
    fontWeight: 800,
    fontSize: '0.95rem',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)'
  }
};
