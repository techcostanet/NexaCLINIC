import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Save, Printer, Share2, AlertTriangle, User, Brain,
  ExternalLink, Check
} from 'lucide-react';
import {
  TIPOS_TRATAMENTO_PSICO, ESCALAS_TURNO, OPCOES_SIM_NAO,
  OPCOES_SENTIMENTO_2_SEMANAS, OPCOES_ESTADO_EMOCIONAL, OPCOES_SONO,
  OPCOES_FREQUENCIA_ANSIEDADE, OPCOES_SIGNIFICADO_HD, OPCOES_MAIS_DIFICIL,
  OPCOES_APOIO_DIA_A_DIA, OPCOES_FALTA_APOIO, OPCOES_SUBSTANCIA_ILICITA,
  OPCOES_ASSUNTO_PSICOLOGA, OPCOES_STATUS_PSICO,
  INITIAL_PSYCHOLOGY_ANAMNESE, calcularAlertasPsicologicos,
  normalizeMultiChoiceArray, cleanCpfDigits, formatCpf
} from '../../utils/psychologyAnamnesisQuestions';
import { savePsychologyAnamnese } from '../../services/firebase/multiService';
import { dbService } from '../../firebase';

export default function PsychologyAnamneseForm({
  anamnese = null,
  initialPatient = null,
  unitId = 'betim',
  currentUser = null,
  onClose,
  onSaved,
  onOpenPatientMode
}) {
  const [formData, setFormData] = useState(INITIAL_PSYCHOLOGY_ANAMNESE);
  const [clinicPatients, setClinicPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState('identificacao'); // 'identificacao' | 'emocional' | 'vivencia' | 'historico' | 'conduta'

  useEffect(() => {
    let isMounted = true;
    async function loadPatients() {
      try {
        const list = await dbService.getPatients(unitId);
        if (isMounted) setClinicPatients((list || []).filter(p => p.treatmentStatus !== 'Óbito'));
      } catch (err) {
        console.warn('Erro ao carregar pacientes na psicologia:', err);
      }
    }
    loadPatients();
    return () => { isMounted = false; };
  }, [unitId]);

  useEffect(() => {
    if (anamnese) {
      setFormData({
        ...INITIAL_PSYCHOLOGY_ANAMNESE,
        ...anamnese,
        significadoHemodialise: normalizeMultiChoiceArray(anamnese.significadoHemodialise),
        dificuldadesTratamento: normalizeMultiChoiceArray(anamnese.dificuldadesTratamento)
      });
    } else if (initialPatient) {
      applyPatientToForm(initialPatient);
    } else {
      setFormData({
        ...INITIAL_PSYCHOLOGY_ANAMNESE,
        unitId: unitId || 'betim',
        responsavelTecnico: currentUser?.name || 'Psicologia'
      });
    }
  }, [anamnese, initialPatient, unitId, currentUser]);

  const applyPatientToForm = (p) => {
    const cpfDigits = cleanCpfDigits(p.cpf || '');
    setFormData(prev => ({
      ...prev,
      patientId: p.id || '',
      patientChartNumber: p.chartNumber || '',
      patientLinked: Boolean(p.id),
      cpf: cpfDigits ? formatCpf(cpfDigits) : prev.cpf || '',
      cpfDigits: cpfDigits || prev.cpfDigits || '',
      unitId: p.unitId || unitId || 'betim',
      nomeCompleto: p.name || p.nome || '',
      dataNascimento: p.birthDate || p.dataNascimento || p.data_nascimento || '',
      telefonePrincipal: p.phone || p.telefone || p.telefonePrincipal || '',
      tipoTratamento: p.tipoTratamento || p.treatmentType || prev.tipoTratamento || 'Hemodiálise - HD',
      escalaTurno: p.escalaTurno || p.shift || prev.escalaTurno || '',
      responsavelTecnico: prev.responsavelTecnico || currentUser?.name || 'Psicologia'
    }));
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

  const alertas = useMemo(() => calcularAlertasPsicologicos(formData), [formData]);

  const handleChange = (field, value) => {
    setFormData(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'cpf') {
        next.cpf = formatCpf(value);
        next.cpfDigits = cleanCpfDigits(value);
      }
      return next;
    });
  };

  const handleToggleArray = (field, option) => {
    setFormData(prev => {
      const current = normalizeMultiChoiceArray(prev[field]);
      const exists = current.includes(option);
      const next = exists ? current.filter(x => x !== option) : [...current, option];
      return { ...prev, [field]: next };
    });
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!formData.nomeCompleto) {
      alert('Por favor, informe o nome do paciente.');
      return;
    }
    setSaving(true);
    try {
      const saved = await savePsychologyAnamnese(formData, currentUser);
      if (onSaved) onSaved(saved);
      if (onClose) onClose();
    } catch (err) {
      console.error('Erro ao salvar avaliação psicológica:', err);
      alert('Erro ao salvar avaliação psicológica.');
    } finally {
      setSaving(false);
    }
  };

  const getPatientShareLink = () => {
    const base = window.location.origin;
    if (formData.patientId) {
      return `${base}/?anamnese_psicologia=${formData.patientId}`;
    }
    return `${base}/psicologia`;
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(getPatientShareLink());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const tabs = [
    { id: 'identificacao', label: 'Identificação' },
    { id: 'emocional', label: 'Emocional' },
    { id: 'vivencia', label: 'Vivência' },
    { id: 'historico', label: 'Histórico' },
    { id: 'conduta', label: 'Conduta' }
  ];

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* CABEÇALHO */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={styles.headerIcon}>
              <Brain size={24} color="#7c3aed" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h2 style={styles.title}>Avaliação Psicológica</h2>
                {formData.origemPreenchimento === 'paciente' && (
                  <span style={styles.badgeOrigem}>Link</span>
                )}
              </div>
              <p style={styles.subtitle}>
                Relatório de avaliação e conduta psicológica para paciente renal
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={handleCopyLink} style={styles.btnSecondary}>
              <Share2 size={14} />
              {copiedLink ? 'Copiado' : 'Link'}
            </button>
            <button type="button" onClick={() => window.print()} style={styles.btnSecondary}>
              <Printer size={14} />
              Imprimir
            </button>
            {onOpenPatientMode && (
              <button type="button" onClick={() => onOpenPatientMode(formData)} style={styles.btnSecondary}>
                <ExternalLink size={14} />
                Paciente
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.82rem', color: '#b45309' }}>
              <AlertTriangle size={16} />
              <span>Alertas</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.3rem' }}>
              {alertas.map((al, idx) => (
                <span key={idx} style={{
                  ...styles.alertBadge,
                  backgroundColor: al.gravidade === 'critica' ? '#fee2e2' : al.gravidade === 'alta' ? '#ffedd5' : '#fef9c3',
                  color: al.gravidade === 'critica' ? '#991b1b' : al.gravidade === 'alta' ? '#9a3412' : '#854d0e',
                  borderColor: al.gravidade === 'critica' ? '#fca5a5' : al.gravidade === 'alta' ? '#fdba74' : '#fde047'
                }}>
                  {al.rotulo}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* VÍNCULO DE PACIENTE */}
        <div style={styles.patientPickerCard}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <label style={styles.fieldLabel}>
              <User size={14} />
              Paciente
            </label>
            {(formData.patientLinked || formData.patientId) && (
              <span style={styles.badgeLinked}>
                <Check size={12} /> Vinculado
              </span>
            )}
          </div>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Buscar paciente por nome ou CPF..."
              value={patientSearch}
              onFocus={() => setShowPatientDropdown(true)}
              onChange={(e) => {
                setPatientSearch(e.target.value);
                setShowPatientDropdown(true);
              }}
              style={styles.input}
            />
            {showPatientDropdown && filteredPatients.length > 0 && (
              <div style={styles.dropdown}>
                {filteredPatients.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPatientToForm(p)}
                    style={styles.dropdownItem}
                  >
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name || p.nome}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      CPF: {p.cpf || '-'} • Pront.: {p.chartNumber || '-'}
                    </div>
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
                color: activeTab === t.id ? '#7c3aed' : '#64748b',
                borderBottom: activeTab === t.id ? '2px solid #7c3aed' : '2px solid transparent',
                fontWeight: activeTab === t.id ? 700 : 500
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* CORPO */}
        <form onSubmit={handleSave} style={styles.body}>
          {activeTab === 'identificacao' && (
            <div style={styles.grid}>
              <div style={styles.field}>
                <label style={styles.label}>CPF</label>
                <input
                  type="text"
                  maxLength={14}
                  value={formData.cpf}
                  onChange={(e) => handleChange('cpf', e.target.value)}
                  style={styles.input}
                  placeholder="000.000.000-00"
                />
              </div>

              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Nome</label>
                <input
                  type="text"
                  required
                  value={formData.nomeCompleto}
                  onChange={(e) => handleChange('nomeCompleto', e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Nascimento</label>
                <input
                  type="text"
                  value={formData.dataNascimento}
                  onChange={(e) => handleChange('dataNascimento', e.target.value)}
                  style={styles.input}
                  placeholder="DD/MM/AAAA"
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Telefone</label>
                <input
                  type="text"
                  value={formData.telefonePrincipal}
                  onChange={(e) => handleChange('telefonePrincipal', e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Tratamento</label>
                <select
                  value={formData.tipoTratamento}
                  onChange={(e) => handleChange('tipoTratamento', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {TIPOS_TRATAMENTO_PSICO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Turno</label>
                <select
                  value={formData.escalaTurno}
                  onChange={(e) => handleChange('escalaTurno', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {ESCALAS_TURNO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
            </div>
          )}

          {activeTab === 'emocional' && (
            <div style={styles.grid}>
              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Últimas 2 Semanas</label>
                <select
                  value={formData.comoTemSeSentido}
                  onChange={(e) => handleChange('comoTemSeSentido', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SENTIMENTO_2_SEMANAS.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Emocional</label>
                <select
                  value={formData.estadoEmocionalAtual}
                  onChange={(e) => handleChange('estadoEmocionalAtual', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_ESTADO_EMOCIONAL.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Sono</label>
                <select
                  value={formData.sono}
                  onChange={(e) => handleChange('sono', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SONO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Autoestima</label>
                <select
                  value={formData.afetouAutoestima}
                  onChange={(e) => handleChange('afetouAutoestima', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Ansiedade</label>
                <select
                  value={formData.ansiedadeFrequencia}
                  onChange={(e) => handleChange('ansiedadeFrequencia', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_FREQUENCIA_ANSIEDADE.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
            </div>
          )}

          {activeTab === 'vivencia' && (
            <div style={styles.grid}>
              <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                <label style={styles.label}>Significado</label>
                <div style={styles.checkboxList}>
                  {OPCOES_SIGNIFICADO_HD.map(op => {
                    const checked = normalizeMultiChoiceArray(formData.significadoHemodialise).includes(op);
                    return (
                      <label key={op} style={checked ? styles.checkItemActive : styles.checkItem}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleArray('significadoHemodialise', op)}
                        />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                <label style={styles.label}>Dificuldades</label>
                <div style={styles.checkboxList}>
                  {OPCOES_MAIS_DIFICIL.map(op => {
                    const checked = normalizeMultiChoiceArray(formData.dificuldadesTratamento).includes(op);
                    return (
                      <label key={op} style={checked ? styles.checkItemActive : styles.checkItem}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleArray('dificuldadesTratamento', op)}
                        />
                        <span>{op}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Apoio</label>
                <select
                  value={formData.apoioDiaADia}
                  onChange={(e) => handleChange('apoioDiaADia', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_APOIO_DIA_A_DIA.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Carência</label>
                <select
                  value={formData.faltaApoio}
                  onChange={(e) => handleChange('faltaApoio', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_FALTA_APOIO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
            </div>
          )}

          {activeTab === 'historico' && (
            <div style={styles.grid}>
              <div style={styles.field}>
                <label style={styles.label}>Psicólogo</label>
                <select
                  value={formData.acompanhamentoPsicologoAnterior}
                  onChange={(e) => handleChange('acompanhamentoPsicologoAnterior', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Psiquiatra</label>
                <select
                  value={formData.acompanhamentoPsiquiatraAnterior}
                  onChange={(e) => handleChange('acompanhamentoPsiquiatraAnterior', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Medicação</label>
                <select
                  value={formData.usaMedicacoesHumorSonoAnsiedade}
                  onChange={(e) => handleChange('usaMedicacoesHumorSonoAnsiedade', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Álcool</label>
                <select
                  value={formData.usoBebidaAlcoolica}
                  onChange={(e) => handleChange('usoBebidaAlcoolica', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Tabagismo</label>
                <select
                  value={formData.fuma}
                  onChange={(e) => handleChange('fuma', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Ilícitas</label>
                <select
                  value={formData.usoSubstanciaIlicita}
                  onChange={(e) => handleChange('usoSubstanciaIlicita', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SUBSTANCIA_ILICITA.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Conversar</label>
                <select
                  value={formData.gostariaConversarPsicologa}
                  onChange={(e) => handleChange('gostariaConversarPsicologa', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>

              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Assunto</label>
                <select
                  value={formData.assuntoConversaPsicologa}
                  onChange={(e) => handleChange('assuntoConversaPsicologa', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {OPCOES_ASSUNTO_PSICOLOGA.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
            </div>
          )}

          {activeTab === 'conduta' && (
            <div style={styles.grid}>
              <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                <label style={styles.label}>Conduta</label>
                <textarea
                  rows={4}
                  value={formData.condutaPsicologica}
                  onChange={(e) => handleChange('condutaPsicologica', e.target.value)}
                  style={styles.input}
                  placeholder="Acolhimento, plano terapêutico, frequência de acompanhamento e encaminhamentos..."
                />
              </div>

              <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
                <label style={styles.label}>Parecer</label>
                <textarea
                  rows={2}
                  value={formData.parecerTecnico}
                  onChange={(e) => handleChange('parecerTecnico', e.target.value)}
                  style={styles.input}
                  placeholder="Observações clínicas e articulação multidisciplinar..."
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Responsável</label>
                <input
                  type="text"
                  value={formData.responsavelTecnico}
                  onChange={(e) => handleChange('responsavelTecnico', e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>CRP</label>
                <input
                  type="text"
                  value={formData.crpResponsavel}
                  onChange={(e) => handleChange('crpResponsavel', e.target.value)}
                  style={styles.input}
                  placeholder="Ex: CRP 04/12345"
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Status</label>
                <select
                  value={formData.statusAcompanhamento}
                  onChange={(e) => handleChange('statusAcompanhamento', e.target.value)}
                  style={styles.input}
                >
                  {OPCOES_STATUS_PSICO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
            </div>
          )}

          {/* RODAPÉ */}
          <div style={styles.footer}>
            <button type="button" onClick={onClose} style={styles.btnSecondary}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} style={styles.btnPrimary}>
              <Save size={15} />
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1100,
    padding: '1rem'
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '880px',
    maxHeight: '92vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
  },
  header: {
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
    backgroundColor: '#faf5ff'
  },
  headerIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    backgroundColor: '#ede9fe',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 800,
    color: '#4c1d95'
  },
  subtitle: {
    margin: '0.15rem 0 0 0',
    fontSize: '0.78rem',
    color: '#6d28d9'
  },
  badgeOrigem: {
    fontSize: '0.68rem',
    fontWeight: 700,
    padding: '0.12rem 0.45rem',
    borderRadius: '999px',
    backgroundColor: '#ede9fe',
    color: '#6d28d9'
  },
  alertBanner: {
    padding: '0.65rem 1.25rem',
    backgroundColor: '#fffbeb',
    borderBottom: '1px solid #fde68a'
  },
  alertBadge: {
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '0.14rem 0.5rem',
    borderRadius: '999px',
    border: '1px solid'
  },
  patientPickerCard: {
    padding: '0.75rem 1.25rem',
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0'
  },
  fieldLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.76rem',
    fontWeight: 700,
    color: '#475569'
  },
  badgeLinked: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.72rem',
    fontWeight: 700,
    padding: '0.12rem 0.5rem',
    borderRadius: '999px',
    backgroundColor: '#dcfce7',
    color: '#166534'
  },
  tabsRow: {
    display: 'flex',
    gap: '0.25rem',
    padding: '0 1.25rem',
    borderBottom: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    overflowX: 'auto'
  },
  tabBtn: {
    padding: '0.7rem 0.9rem',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.84rem',
    whiteSpace: 'nowrap'
  },
  body: {
    padding: '1.25rem',
    overflowY: 'auto',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '0.85rem'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem'
  },
  label: {
    fontSize: '0.76rem',
    fontWeight: 700,
    color: '#334155'
  },
  input: {
    width: '100%',
    padding: '0.5rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.86rem',
    color: '#0f172a',
    boxSizing: 'border-box',
    fontFamily: 'inherit'
  },
  checkboxList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem'
  },
  checkItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  checkItemActive: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #7c3aed',
    backgroundColor: '#f5f3ff',
    color: '#5b21b6',
    fontWeight: 700,
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: '0.25rem',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    boxShadow: '0 10px 20px rgba(0,0,0,0.12)',
    maxHeight: '220px',
    overflowY: 'auto',
    zIndex: 30
  },
  dropdownItem: {
    width: '100%',
    textAlign: 'left',
    padding: '0.55rem 0.75rem',
    border: 'none',
    borderBottom: '1px solid #f1f5f9',
    backgroundColor: '#ffffff',
    cursor: 'pointer'
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.6rem',
    paddingTop: '1rem',
    borderTop: '1px solid #e2e8f0',
    marginTop: 'auto'
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.55rem 1.15rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#7c3aed',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  btnSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontWeight: 600,
    fontSize: '0.82rem',
    cursor: 'pointer'
  },
  btnClose: {
    border: 'none',
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderRadius: '8px',
    padding: '0.35rem',
    cursor: 'pointer',
    display: 'inline-flex'
  }
};

