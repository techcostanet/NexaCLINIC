import React, { useState, useEffect, useRef } from 'react';
import {
  Brain, CheckCircle2, ArrowRight, ArrowLeft, Send,
  ShieldCheck, User, HeartHandshake, ClipboardList, AlertCircle, Search, Loader
} from 'lucide-react';
import {
  TIPOS_TRATAMENTO_PSICO, ESCALAS_TURNO, OPCOES_SIM_NAO,
  OPCOES_SENTIMENTO_2_SEMANAS, OPCOES_ESTADO_EMOCIONAL, OPCOES_SONO,
  OPCOES_FREQUENCIA_ANSIEDADE, OPCOES_SIGNIFICADO_HD, OPCOES_MAIS_DIFICIL,
  OPCOES_APOIO_DIA_A_DIA, OPCOES_FALTA_APOIO, OPCOES_SUBSTANCIA_ILICITA,
  OPCOES_ASSUNTO_PSICOLOGA, INITIAL_PSYCHOLOGY_ANAMNESE,
  cleanCpfDigits, formatCpf, isValidCpf, normalizeMultiChoiceArray
} from '../../utils/psychologyAnamnesisQuestions';
import {
  savePsychologyAnamnese,
  getPsychologyAnamneseByPatientId,
  lookupPatientByCpfPsychologyPublic
} from '../../services/firebase/multiService';
import { dbService } from '../../firebase';

export default function PsychologyAnamnesePatientView({
  patientId = null,
  initialData = null,
  onFinished,
  standalone = false
}) {
  const [formData, setFormData] = useState(INITIAL_PSYCHOLOGY_ANAMNESE);
  const [step, setStep] = useState(1); // 1 a 4
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [stepError, setStepError] = useState('');
  const [cpfStatus, setCpfStatus] = useState('idle'); // 'idle' | 'searching' | 'found' | 'not_found' | 'invalid' | 'error'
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
            ...INITIAL_PSYCHOLOGY_ANAMNESE,
            ...initialData,
            significadoHemodialise: normalizeMultiChoiceArray(initialData.significadoHemodialise),
            dificuldadesTratamento: normalizeMultiChoiceArray(initialData.dificuldadesTratamento)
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
          const existing = await getPsychologyAnamneseByPatientId(patientId);
          if (existing && isMounted) {
            setFormData({
              ...INITIAL_PSYCHOLOGY_ANAMNESE,
              ...existing,
              significadoHemodialise: normalizeMultiChoiceArray(existing.significadoHemodialise),
              dificuldadesTratamento: normalizeMultiChoiceArray(existing.dificuldadesTratamento)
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
                telefonePrincipal: pat.phone || pat.telefone || '',
                tipoTratamento: pat.treatmentType || pat.tipoTratamento || ''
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
        console.warn('Erro ao carregar avaliação psicológica:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    init();
    return () => { isMounted = false; };
  }, [patientId, initialData]);

  const handleChange = (field, val) => {
    setStepError('');
    setFormData(prev => ({ ...prev, [field]: val }));
  };

  const handleToggleArray = (field, option) => {
    setStepError('');
    setFormData(prev => {
      const current = normalizeMultiChoiceArray(prev[field]);
      const exists = current.includes(option);
      const next = exists ? current.filter(x => x !== option) : [...current, option];
      return { ...prev, [field]: next };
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
      const result = await lookupPatientByCpfPsychologyPublic(digits);
      if (result?.found && result.patient) {
        const pat = result.patient;
        const existing = result.existingAnamnese;
        setMatchedPatientInfo({
          name: pat.name || '',
          chartNumber: pat.chartNumber || '',
          unitId: pat.unitId || 'betim',
          hasPrevious: Boolean(existing)
        });
        setCpfStatus('found');
        setCpfMessage(existing
          ? 'Paciente localizado! Carregamos sua avaliação anterior para atualização.'
          : 'Paciente localizado! Dados iniciais preenchidos automaticamente.');

        setFormData(prev => ({
          ...INITIAL_PSYCHOLOGY_ANAMNESE,
          ...prev,
          ...(existing || {}),
          significadoHemodialise: normalizeMultiChoiceArray(existing?.significadoHemodialise || prev.significadoHemodialise),
          dificuldadesTratamento: normalizeMultiChoiceArray(existing?.dificuldadesTratamento || prev.dificuldadesTratamento),
          patientId: pat.id || '',
          patientChartNumber: pat.chartNumber || '',
          patientLinked: true,
          cpf: formatCpf(digits),
          cpfDigits: digits,
          unitId: pat.unitId || prev.unitId || 'betim',
          nomeCompleto: existing?.nomeCompleto || pat.name || prev.nomeCompleto || '',
          dataNascimento: existing?.dataNascimento || pat.birthDate || prev.dataNascimento || '',
          telefonePrincipal: existing?.telefonePrincipal || pat.phone || prev.telefonePrincipal || '',
          tipoTratamento: existing?.tipoTratamento || pat.treatmentType || prev.tipoTratamento || ''
        }));
      } else {
        setMatchedPatientInfo(null);
        setCpfStatus('not_found');
        setCpfMessage('CPF válido, mas ainda não localizado na base automática. Pode continuar preenchendo: a Psicologia fará o vínculo.');
        setFormData(prev => ({
          ...prev,
          cpf: formatCpf(digits),
          cpfDigits: digits,
          patientId: '',
          patientLinked: false
        }));
      }
    } catch (err) {
      console.warn('Erro ao buscar CPF na psicologia:', err);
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
        setStepError('Informe seu telefone.');
        return false;
      }
      if (!formData.tipoTratamento) {
        setStepError('Selecione qual é o seu tipo de tratamento.');
        return false;
      }
    }

    if (step === 2) {
      if (
        !formData.comoTemSeSentido ||
        !formData.estadoEmocionalAtual ||
        !formData.sono ||
        !formData.afetouAutoestima ||
        !formData.ansiedadeFrequencia
      ) {
        setStepError('Responda todas as perguntas sobre seu estado emocional e sono.');
        return false;
      }
    }

    if (step === 3) {
      if (normalizeMultiChoiceArray(formData.significadoHemodialise).length === 0) {
        setStepError('Selecione ao menos uma opção em "O que a hemodiálise significa para você?".');
        return false;
      }
      if (normalizeMultiChoiceArray(formData.dificuldadesTratamento).length === 0) {
        setStepError('Selecione ao menos uma opção em "O que tem sido mais difícil em relação ao tratamento?".');
        return false;
      }
      if (!formData.apoioDiaADia || !formData.faltaApoio) {
        setStepError('Responda às duas perguntas sobre apoio no dia a dia.');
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
        !formData.acompanhamentoPsicologoAnterior ||
        !formData.acompanhamentoPsiquiatraAnterior ||
        !formData.usaMedicacoesHumorSonoAnsiedade ||
        !formData.usoBebidaAlcoolica ||
        !formData.fuma ||
        !formData.usoSubstanciaIlicita ||
        !formData.gostariaConversarPsicologa ||
        !formData.assuntoConversaPsicologa
      ) {
        setStepError('Responda todas as perguntas desta etapa antes de finalizar.');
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
      const payload = {
        ...formData,
        cpf: formatCpf(formData.cpf),
        cpfDigits: cleanCpfDigits(formData.cpf),
        significadoHemodialise: normalizeMultiChoiceArray(formData.significadoHemodialise),
        dificuldadesTratamento: normalizeMultiChoiceArray(formData.dificuldadesTratamento),
        origemPreenchimento: 'paciente',
        statusAcompanhamento: formData.statusAcompanhamento || 'Triagem'
      };
      await savePsychologyAnamnese(payload);
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Erro ao enviar avaliação psicológica:', err);
      setStepError('Não foi possível salvar agora. Verifique sua conexão e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.pageContainer}>
        <div style={{ ...styles.card, padding: '3rem', textAlign: 'center', color: '#475569' }}>
          Carregando formulário de Avaliação Psicológica...
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={styles.pageContainer}>
        <div style={styles.cardSuccess}>
          <div style={styles.iconSuccess}>
            <CheckCircle2 size={46} color="#7c3aed" />
          </div>
          <h1 style={styles.successTitle}>Sua resposta foi registrada.</h1>
          <div style={styles.successBox}>
            <p style={{ margin: '0 0 0.75rem 0', fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>
              Obrigado, {formData.nomeCompleto || 'paciente'}!
            </p>
            <p style={{ margin: '0 0 0.75rem 0', color: '#475569', fontSize: '0.9rem', lineHeight: 1.5 }}>
              Seu <strong>Relatório de Avaliação e Conduta da Psicologia</strong> foi recebido com sigilo pela equipe de Psicologia.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.84rem', color: '#334155', paddingTop: '0.65rem', borderTop: '1px solid #e2e8f0' }}>
              <div><strong>CPF:</strong> {formatCpf(formData.cpf)}</div>
              <div>
                <strong>Vínculo:</strong>{' '}
                {formData.patientLinked ? 'Conectado ao prontuário da clínica' : 'Recebido para vínculo pela Psicologia'}
              </div>
              {formData.gostariaConversarPsicologa === 'Sim' && (
                <div><strong>Solicitação:</strong> Atendimento psicológico solicitado ({formData.assuntoConversaPsicologa})</div>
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
                  setFormData(INITIAL_PSYCHOLOGY_ANAMNESE);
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
    { num: 2, label: 'Emocional', icon: Brain },
    { num: 3, label: 'Vivência', icon: HeartHandshake },
    { num: 4, label: 'Histórico', icon: ClipboardList }
  ];

  return (
    <div style={styles.pageContainer}>
      <div style={styles.card}>
        {/* TOPO */}
        <div style={styles.topBanner}>
          <div style={styles.bannerIcon}>
            <Brain size={28} color="#ffffff" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.88 }}>
              Nex-Ai.MULTI • Psicologia
            </div>
            <h1 style={{ margin: '0.2rem 0 0 0', fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.25 }}>
              RELATÓRIO DE AVALIAÇÃO E CONDUTA DA PSICOLOGIA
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
                    color: active ? '#7c3aed' : done ? '#6d28d9' : '#94a3b8'
                  }}
                >
                  <span style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: active ? '#7c3aed' : done ? '#ede9fe' : '#e2e8f0',
                    color: active ? '#ffffff' : done ? '#6d28d9' : '#64748b',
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
            <div style={{ height: '100%', width: `${progressPct}%`, backgroundColor: '#7c3aed', transition: 'width 0.25s ease' }} />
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
              <div style={{ ...styles.questionCard, borderColor: cpfStatus === 'found' ? '#8b5cf6' : cpfStatus === 'invalid' ? '#ef4444' : '#ddd6fe', backgroundColor: '#f5f3ff' }}>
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
                  <div style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: '#5b21b6', fontWeight: 700 }}>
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

              <div style={styles.rowTwo}>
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
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Telefone <span style={{ color: '#dc2626' }}>*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.telefonePrincipal}
                    onChange={(e) => handleChange('telefonePrincipal', e.target.value)}
                    style={styles.textInput}
                    placeholder="(31) 99999-9999"
                  />
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Qual é o seu tipo de tratamento? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {TIPOS_TRATAMENTO_PSICO.map(op => (
                    <label key={op} style={formData.tipoTratamento === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="tipoTratamento"
                        required
                        checked={formData.tipoTratamento === op}
                        onChange={() => handleChange('tipoTratamento', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Qual é o seu turno de tratamento?</label>
                <div style={styles.optionsGrid}>
                  {ESCALAS_TURNO.map(op => (
                    <label key={op} style={formData.escalaTurno === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="escalaTurno"
                        checked={formData.escalaTurno === op}
                        onChange={() => handleChange('escalaTurno', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 2: ESTADO EMOCIONAL E SONO */}
          {step === 2 && (
            <div style={styles.stepStack}>
              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Como tem se sentido nas últimas 2 semanas? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_SENTIMENTO_2_SEMANAS.map(op => (
                    <label key={op} style={formData.comoTemSeSentido === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="comoTemSeSentido"
                        required
                        checked={formData.comoTemSeSentido === op}
                        onChange={() => handleChange('comoTemSeSentido', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Como você avalia seu estado emocional atualmente? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_ESTADO_EMOCIONAL.map(op => (
                    <label key={op} style={formData.estadoEmocionalAtual === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="estadoEmocionalAtual"
                        required
                        checked={formData.estadoEmocionalAtual === op}
                        onChange={() => handleChange('estadoEmocionalAtual', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Como está o sono? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_SONO.map(op => (
                    <label key={op} style={formData.sono === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="sono"
                        required
                        checked={formData.sono === op}
                        onChange={() => handleChange('sono', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>O tratamento afetou sua autoestima? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.afetouAutoestima === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="afetouAutoestima"
                          required
                          checked={formData.afetouAutoestima === op}
                          onChange={() => handleChange('afetouAutoestima', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Você se sente ansioso? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_FREQUENCIA_ANSIEDADE.map(op => (
                      <label key={op} style={formData.ansiedadeFrequencia === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="ansiedadeFrequencia"
                          required
                          checked={formData.ansiedadeFrequencia === op}
                          onChange={() => handleChange('ansiedadeFrequencia', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 3: VIVÊNCIA DA HEMODIÁLISE E REDE DE APOIO */}
          {step === 3 && (
            <div style={styles.stepStack}>
              <div style={styles.questionCard}>
                <label style={styles.qLabel}>O que a hemodiálise significa para você? <span style={{ color: '#dc2626' }}>*</span></label>
                <p style={{ margin: '0 0 0.65rem 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Marque todas as opções que representem o que você sente.
                </p>
                <div style={styles.optionsGrid}>
                  {OPCOES_SIGNIFICADO_HD.map(op => {
                    const checked = normalizeMultiChoiceArray(formData.significadoHemodialise).includes(op);
                    return (
                      <label key={op} style={checked ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleArray('significadoHemodialise', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>O que tem sido mais difícil em relação ao tratamento? <span style={{ color: '#dc2626' }}>*</span></label>
                <p style={{ margin: '0 0 0.65rem 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Marque uma ou mais opções.
                </p>
                <div style={styles.optionsGrid}>
                  {OPCOES_MAIS_DIFICIL.map(op => {
                    const checked = normalizeMultiChoiceArray(formData.dificuldadesTratamento).includes(op);
                    return (
                      <label key={op} style={checked ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleArray('dificuldadesTratamento', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Você tem pessoas que podem te ajudar no dia a dia? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_APOIO_DIA_A_DIA.map(op => (
                    <label key={op} style={formData.apoioDiaADia === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="apoioDiaADia"
                        required
                        checked={formData.apoioDiaADia === op}
                        onChange={() => handleChange('apoioDiaADia', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Você sente falta de apoio ou ajuda no seu dia a dia? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_FALTA_APOIO.map(op => (
                    <label key={op} style={formData.faltaApoio === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="faltaApoio"
                        required
                        checked={formData.faltaApoio === op}
                        onChange={() => handleChange('faltaApoio', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 4: HISTÓRICO CLÍNICO, HÁBITOS E DEMANDA */}
          {step === 4 && (
            <div style={styles.stepStack}>
              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Já fez acompanhamento com psicólogo? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.acompanhamentoPsicologoAnterior === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="acompanhamentoPsicologoAnterior"
                          required
                          checked={formData.acompanhamentoPsicologoAnterior === op}
                          onChange={() => handleChange('acompanhamentoPsicologoAnterior', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Já fez acompanhamento com psiquiatra? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.acompanhamentoPsiquiatraAnterior === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="acompanhamentoPsiquiatraAnterior"
                          required
                          checked={formData.acompanhamentoPsiquiatraAnterior === op}
                          onChange={() => handleChange('acompanhamentoPsiquiatraAnterior', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Usa medicações para melhoria do humor, para dormir ou para ansiedade? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_SIM_NAO.map(op => (
                    <label key={op} style={formData.usaMedicacoesHumorSonoAnsiedade === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="usaMedicacoesHumorSonoAnsiedade"
                        required
                        checked={formData.usaMedicacoesHumorSonoAnsiedade === op}
                        onChange={() => handleChange('usaMedicacoesHumorSonoAnsiedade', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Faz uso de bebida alcoólica? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.usoBebidaAlcoolica === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="usoBebidaAlcoolica"
                          required
                          checked={formData.usoBebidaAlcoolica === op}
                          onChange={() => handleChange('usoBebidaAlcoolica', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Fuma? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.fuma === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="fuma"
                          required
                          checked={formData.fuma === op}
                          onChange={() => handleChange('fuma', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Faz uso de substância ilícita? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SUBSTANCIA_ILICITA.map(op => (
                      <label key={op} style={formData.usoSubstanciaIlicita === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="usoSubstanciaIlicita"
                          required
                          checked={formData.usoSubstanciaIlicita === op}
                          onChange={() => handleChange('usoSubstanciaIlicita', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div style={styles.questionCard}>
                  <label style={styles.qLabel}>Gostaria de conversar com a psicóloga? <span style={{ color: '#dc2626' }}>*</span></label>
                  <div style={styles.optionsGrid}>
                    {OPCOES_SIM_NAO.map(op => (
                      <label key={op} style={formData.gostariaConversarPsicologa === op ? styles.optionCardSelected : styles.optionCard}>
                        <input
                          type="radio"
                          name="gostariaConversarPsicologa"
                          required
                          checked={formData.gostariaConversarPsicologa === op}
                          onChange={() => handleChange('gostariaConversarPsicologa', op)}
                          style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                        />
                        <span>{op}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={styles.questionCard}>
                <label style={styles.qLabel}>Sobre qual assunto você gostaria de conversar com a psicóloga? <span style={{ color: '#dc2626' }}>*</span></label>
                <div style={styles.optionsGrid}>
                  {OPCOES_ASSUNTO_PSICOLOGA.map(op => (
                    <label key={op} style={formData.assuntoConversaPsicologa === op ? styles.optionCardSelected : styles.optionCard}>
                      <input
                        type="radio"
                        name="assuntoConversaPsicologa"
                        required
                        checked={formData.assuntoConversaPsicologa === op}
                        onChange={() => handleChange('assuntoConversaPsicologa', op)}
                        style={{ marginRight: '0.6rem', accentColor: '#7c3aed' }}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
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
    maxWidth: '720px',
    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.08)',
    border: '1px solid #e2e8f0',
    overflow: 'hidden'
  },
  topBanner: {
    background: 'linear-gradient(135deg, #5b21b6 0%, #7c3aed 100%)',
    color: '#ffffff',
    padding: '1.5rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  bannerIcon: {
    width: '52px',
    height: '52px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  stepStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  rowTwo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.85rem'
  },
  questionCard: {
    padding: '1rem',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff'
  },
  qLabel: {
    display: 'block',
    fontSize: '0.92rem',
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: '0.6rem'
  },
  textInput: {
    width: '100%',
    padding: '0.65rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.92rem',
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit'
  },
  optionsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem'
  },
  optionCard: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.6rem 0.75rem',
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
    padding: '0.6rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #7c3aed',
    backgroundColor: '#f5f3ff',
    fontSize: '0.88rem',
    fontWeight: 700,
    color: '#5b21b6',
    cursor: 'pointer'
  },
  btnLookup: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.6rem 1rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#7c3aed',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.86rem',
    cursor: 'pointer'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    fontSize: '0.86rem',
    fontWeight: 600,
    marginBottom: '1rem'
  },
  navBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '1.5rem',
    paddingTop: '1rem',
    borderTop: '1px solid #e2e8f0'
  },
  btnBack: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.65rem 1.1rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer'
  },
  btnNext: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.7rem 1.4rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#7c3aed',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.92rem',
    cursor: 'pointer'
  },
  btnSubmit: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.75rem 1.6rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#5b21b6',
    color: '#ffffff',
    fontWeight: 800,
    fontSize: '0.95rem',
    cursor: 'pointer'
  },
  cardSuccess: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '520px',
    padding: '2.25rem 1.75rem',
    textAlign: 'center',
    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.08)',
    border: '1px solid #ddd6fe'
  },
  iconSuccess: {
    width: '76px',
    height: '76px',
    borderRadius: '50%',
    backgroundColor: '#f5f3ff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.25rem'
  },
  successTitle: {
    margin: '0 0 1rem 0',
    fontSize: '1.35rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  successBox: {
    backgroundColor: '#f8fafc',
    borderRadius: '12px',
    padding: '1rem 1.15rem',
    border: '1px solid #e2e8f0',
    textAlign: 'left'
  },
  btnFinish: {
    padding: '0.65rem 1.5rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#7c3aed',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.9rem',
    cursor: 'pointer'
  }
};

