import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Save, Printer, Share2, AlertTriangle, User, Apple,
  ExternalLink, Check
} from 'lucide-react';
import {
  TIPOS_TRATAMENTO, ESCALAS_TURNO, SALAS_TRATAMENTO, OPCOES_SIM_NAO,
  OPCOES_APETITE, OPCOES_MASTIGACAO, OPCOES_DEGLUTICAO, OPCOES_INTESTINO,
  OPCOES_CONSUMO_FREQUENTE, OPCOES_STATUS_NUTRICAO,
  INITIAL_NUTRITION_ANAMNESE, calcularAlertasNutricionais,
  calcularImcEClassificacao, normalizeConsumoFrequente,
  cleanCpfDigits, formatCpf
} from '../../utils/nutritionAnamnesisQuestions';
import { saveNutritionAnamnese } from '../../services/firebase/multiService';
import { dbService } from '../../firebase';

export default function NutritionAnamneseForm({
  anamnese = null,
  initialPatient = null,
  unitId = 'betim',
  currentUser = null,
  onClose,
  onSaved,
  onOpenPatientMode
}) {
  const [formData, setFormData] = useState(INITIAL_NUTRITION_ANAMNESE);
  const [clinicPatients, setClinicPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState('identificacao'); // 'identificacao' | 'antropometria' | 'sintomas' | 'consumo' | 'conduta'

  useEffect(() => {
    let isMounted = true;
    async function loadPatients() {
      try {
        const list = await dbService.getPatients(unitId);
        if (isMounted) setClinicPatients((list || []).filter(p => p.treatmentStatus !== 'Óbito'));
      } catch (err) {
        console.warn('Erro ao carregar pacientes na nutrição:', err);
      }
    }
    loadPatients();
    return () => { isMounted = false; };
  }, [unitId]);

  useEffect(() => {
    if (anamnese) {
      setFormData({
        ...INITIAL_NUTRITION_ANAMNESE,
        ...anamnese,
        consumoFrequente: normalizeConsumoFrequente(anamnese.consumoFrequente)
      });
    } else if (initialPatient) {
      applyPatientToForm(initialPatient);
    } else {
      setFormData({
        ...INITIAL_NUTRITION_ANAMNESE,
        unitId: unitId || 'betim',
        responsavelTecnico: currentUser?.name || 'Nutrição'
      });
    }
  }, [anamnese, initialPatient, unitId, currentUser]);

  const applyPatientToForm = (p) => {
    const cpfDigits = cleanCpfDigits(p.cpf || '');
    const dryW = p.dryWeight || p.pesoSeco || '';
    setFormData(prev => {
      const nextPesoSeco = dryW ? String(dryW) : prev.pesoSeco;
      const calc = calcularImcEClassificacao(nextPesoSeco, prev.altura);
      return {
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
        telefoneSecundario: p.phoneSecondary || p.telefoneSecundario || '',
        tipoTratamento: p.tipoTratamento || p.treatmentType || prev.tipoTratamento || 'Hemodiálise – HD',
        escalaTurno: p.escalaTurno || p.shift || prev.escalaTurno || '',
        salaTratamento: p.salaTratamento || p.sala || prev.salaTratamento || '',
        pesoSeco: nextPesoSeco,
        imc: calc.imc || prev.imc,
        classificacaoImc: calc.classificacao || prev.classificacaoImc,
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

  const alertas = useMemo(() => calcularAlertasNutricionais(formData), [formData]);

  const handleChange = (field, value) => {
    setFormData(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'pesoSeco' || field === 'altura') {
        const calc = calcularImcEClassificacao(
          field === 'pesoSeco' ? value : prev.pesoSeco,
          field === 'altura' ? value : prev.altura
        );
        if (calc.imc) {
          next.imc = calc.imc;
          next.classificacaoImc = calc.classificacao;
        }
      }
      if (field === 'cpf') {
        next.cpf = formatCpf(value);
        next.cpfDigits = cleanCpfDigits(value);
      }
      return next;
    });
  };

  const handleToggleConsumo = (op) => {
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

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!formData.nomeCompleto) {
      alert('Por favor, informe o nome do paciente.');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveNutritionAnamnese(formData, currentUser);
      if (onSaved) onSaved(saved);
      if (onClose) onClose();
    } catch (err) {
      console.error('Erro ao salvar avaliação nutricional:', err);
      alert('Erro ao salvar avaliação nutricional.');
    } finally {
      setSaving(false);
    }
  };

  const getPatientShareLink = () => {
    const base = window.location.origin;
    if (formData.patientId) {
      return `${base}/?anamnese_nutricao=${formData.patientId}`;
    }
    return `${base}/nutricao`;
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(getPatientShareLink());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const tabs = [
    { id: 'identificacao', label: 'Identificação' },
    { id: 'antropometria', label: 'Antropometria' },
    { id: 'sintomas', label: 'Sintomas' },
    { id: 'consumo', label: 'Consumo' },
    { id: 'conduta', label: 'Conduta' }
  ];

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* CABEÇALHO */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={styles.headerIcon}>
              <Apple size={24} color="#059669" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h2 style={styles.title}>Avaliação Nutricional</h2>
                {formData.origemPreenchimento === 'paciente' && (
                  <span style={styles.badgeOrigem}>Link</span>
                )}
              </div>
              <p style={styles.subtitle}>
                Relatório de avaliação e conduta nutricional para paciente renal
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
                color: activeTab === t.id ? '#059669' : '#64748b',
                borderBottom: activeTab === t.id ? '2px solid #059669' : '2px solid transparent',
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
                  value={formData.cpf}
                  onChange={(e) => handleChange('cpf', e.target.value)}
                  style={styles.input}
                  placeholder="000.000.000-00"
                  maxLength={14}
                />
              </div>
              <div style={{ ...styles.field, gridColumn: 'span 2' }}>
                <label style={styles.label}>Nome *</label>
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
                <label style={styles.label}>Secundário</label>
                <input
                  type="text"
                  value={formData.telefoneSecundario}
                  onChange={(e) => handleChange('telefoneSecundario', e.target.value)}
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
                  {TIPOS_TRATAMENTO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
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
              <div style={styles.field}>
                <label style={styles.label}>Sala</label>
                <select
                  value={formData.salaTratamento}
                  onChange={(e) => handleChange('salaTratamento', e.target.value)}
                  style={styles.input}
                >
                  <option value="">Selecione...</option>
                  {SALAS_TRATAMENTO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
            </div>
          )}

          {activeTab === 'antropometria' && (
            <div style={styles.grid}>
              <div style={styles.field}>
                <label style={styles.label}>Peso seco</label>
                <input type="text" value={formData.pesoSeco} onChange={(e) => handleChange('pesoSeco', e.target.value)} style={styles.input} placeholder="Ex: 68,5" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Peso pré</label>
                <input type="text" value={formData.pesoPreHd} onChange={(e) => handleChange('pesoPreHd', e.target.value)} style={styles.input} placeholder="Ex: 70,8" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Peso pós</label>
                <input type="text" value={formData.pesoPosHd} onChange={(e) => handleChange('pesoPosHd', e.target.value)} style={styles.input} placeholder="Ex: 68,6" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Altura</label>
                <input type="text" value={formData.altura} onChange={(e) => handleChange('altura', e.target.value)} style={styles.input} placeholder="Ex: 1,70" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>IMC</label>
                <input type="text" value={formData.imc} onChange={(e) => handleChange('imc', e.target.value)} style={{ ...styles.input, fontWeight: 700, backgroundColor: '#f8fafc' }} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Classificação</label>
                <input type="text" value={formData.classificacaoImc} onChange={(e) => handleChange('classificacaoImc', e.target.value)} style={{ ...styles.input, backgroundColor: '#f8fafc' }} />
              </div>
            </div>
          )}

          {activeTab === 'sintomas' && (
            <div style={styles.grid}>
              <div style={styles.field}>
                <label style={styles.label}>Apetite</label>
                <select value={formData.apetite} onChange={(e) => handleChange('apetite', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {OPCOES_APETITE.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Mastigação</label>
                <select value={formData.mastigacao} onChange={(e) => handleChange('mastigacao', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {OPCOES_MASTIGACAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Deglutição</label>
                <select value={formData.degluticao} onChange={(e) => handleChange('degluticao', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {OPCOES_DEGLUTICAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Intestino</label>
                <select value={formData.funcionamentoIntestinal} onChange={(e) => handleChange('funcionamentoIntestinal', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {OPCOES_INTESTINO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              {formData.funcionamentoIntestinal === 'Outro:' && (
                <div style={styles.field}>
                  <label style={styles.label}>Detalhe</label>
                  <input type="text" value={formData.funcionamentoIntestinalOutro} onChange={(e) => handleChange('funcionamentoIntestinalOutro', e.target.value)} style={styles.input} />
                </div>
              )}
              <div style={styles.field}>
                <label style={styles.label}>Náuseas</label>
                <select value={formData.nauseasVomitos} onChange={(e) => handleChange('nauseasVomitos', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Lesões</label>
                <select value={formData.feridasLesoesPele} onChange={(e) => handleChange('feridasLesoesPele', e.target.value)} style={styles.input}>
                  <option value="">Selecione...</option>
                  {OPCOES_SIM_NAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
            </div>
          )}

          {activeTab === 'consumo' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={styles.grid}>
                <div style={styles.field}>
                  <label style={styles.label}>Preparo</label>
                  <input type="text" value={formData.responsavelPreparo} onChange={(e) => handleChange('responsavelPreparo', e.target.value)} style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Refeições</label>
                  <input type="text" value={formData.numeroRefeicoesDia} onChange={(e) => handleChange('numeroRefeicoesDia', e.target.value)} style={styles.input} placeholder="Ex: 4/dia" />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Líquidos (mL)</label>
                  <input type="text" value={formData.consumoLiquidosMlDia} onChange={(e) => handleChange('consumoLiquidosMlDia', e.target.value)} style={styles.input} placeholder="Ex: 800 mL" />
                </div>
                <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                  <label style={styles.label}>Bebidas</label>
                  <input type="text" value={formData.bebidasHabituais} onChange={(e) => handleChange('bebidasHabituais', e.target.value)} style={styles.input} />
                </div>
                <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                  <label style={styles.label}>Hábitos</label>
                  <textarea rows={2} value={formData.habitosAlimentaresRelevantes} onChange={(e) => handleChange('habitosAlimentaresRelevantes', e.target.value)} style={styles.input} />
                </div>
              </div>

              <div>
                <label style={styles.label}>Consumo</label>
                <div style={styles.checkboxGrid}>
                  {OPCOES_CONSUMO_FREQUENTE.map(op => {
                    const checked = normalizeConsumoFrequente(formData.consumoFrequente).includes(op);
                    return (
                      <label key={op} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.45rem 0.65rem',
                        borderRadius: '8px',
                        border: checked ? '1.5px solid #059669' : '1px solid #e2e8f0',
                        backgroundColor: checked ? '#ecfdf5' : '#f8fafc',
                        fontSize: '0.8rem',
                        cursor: 'pointer'
                      }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleConsumo(op)}
                          style={{ accentColor: '#059669' }}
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
                    style={{ ...styles.input, marginTop: '0.5rem' }}
                    placeholder="Outros alimentos..."
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === 'conduta' && (
            <div style={styles.grid}>
              <div style={{ ...styles.field, gridColumn: 'span 3' }}>
                <label style={styles.label}>Conduta</label>
                <textarea
                  rows={5}
                  value={formData.condutaNutricional}
                  onChange={(e) => handleChange('condutaNutricional', e.target.value)}
                  style={styles.input}
                  placeholder="Orientações dietéticas, metas nutricionais e encaminhamentos..."
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Status</label>
                <select value={formData.statusAcompanhamento} onChange={(e) => handleChange('statusAcompanhamento', e.target.value)} style={styles.input}>
                  {OPCOES_STATUS_NUTRICAO.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Responsável</label>
                <input type="text" value={formData.responsavelTecnico} onChange={(e) => handleChange('responsavelTecnico', e.target.value)} style={styles.input} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>CRN</label>
                <input type="text" value={formData.crnResponsavel} onChange={(e) => handleChange('crnResponsavel', e.target.value)} style={styles.input} placeholder="CRN/MG ..." />
              </div>
            </div>
          )}

          {/* RODAPÉ */}
          <div style={styles.footer}>
            <button type="button" onClick={onClose} style={styles.btnCancel}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} style={styles.btnSave}>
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
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1100,
    padding: '1rem'
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '920px',
    maxHeight: '92vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
  },
  header: {
    padding: '1.15rem 1.4rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap'
  },
  headerIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    backgroundColor: '#ecfdf5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    margin: 0,
    fontSize: '1.15rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  subtitle: {
    margin: '0.15rem 0 0 0',
    fontSize: '0.78rem',
    color: '#64748b'
  },
  badgeOrigem: {
    fontSize: '0.68rem',
    fontWeight: 700,
    backgroundColor: '#dcfce7',
    color: '#166534',
    padding: '0.15rem 0.45rem',
    borderRadius: '999px'
  },
  alertBanner: {
    margin: '0.75rem 1.4rem 0',
    padding: '0.6rem 0.85rem',
    borderRadius: '10px',
    backgroundColor: '#fffbeb',
    border: '1px solid #fde68a'
  },
  alertBadge: {
    fontSize: '0.72rem',
    fontWeight: 700,
    padding: '0.15rem 0.5rem',
    borderRadius: '999px',
    border: '1px solid'
  },
  patientPickerCard: {
    margin: '0.75rem 1.4rem 0',
    padding: '0.75rem 0.9rem',
    borderRadius: '10px',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0'
  },
  fieldLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.78rem',
    fontWeight: 700,
    color: '#334155'
  },
  badgeLinked: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.7rem',
    fontWeight: 700,
    color: '#166534',
    backgroundColor: '#dcfce7',
    padding: '0.15rem 0.5rem',
    borderRadius: '999px'
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
    maxHeight: '220px',
    overflowY: 'auto',
    zIndex: 50,
    marginTop: '0.25rem'
  },
  dropdownItem: {
    display: 'block',
    width: '100%',
    textAlign: 'left',
    padding: '0.55rem 0.8rem',
    border: 'none',
    borderBottom: '1px solid #f1f5f9',
    backgroundColor: 'transparent',
    cursor: 'pointer'
  },
  tabsRow: {
    display: 'flex',
    gap: '0.25rem',
    padding: '0.5rem 1.4rem 0',
    borderBottom: '1px solid #e2e8f0',
    overflowX: 'auto'
  },
  tabBtn: {
    padding: '0.6rem 0.9rem',
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    fontSize: '0.84rem',
    whiteSpace: 'nowrap'
  },
  body: {
    padding: '1.2rem 1.4rem',
    overflowY: 'auto',
    flex: 1
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '0.85rem'
  },
  checkboxGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
    gap: '0.45rem',
    marginTop: '0.35rem'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem'
  },
  label: {
    fontSize: '0.78rem',
    fontWeight: 700,
    color: '#334155'
  },
  input: {
    width: '100%',
    padding: '0.55rem 0.7rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.86rem',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box'
  },
  footer: {
    marginTop: '1.25rem',
    paddingTop: '1rem',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.6rem'
  },
  btnSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#334155',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  btnClose: {
    border: 'none',
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderRadius: '8px',
    padding: '0.4rem',
    cursor: 'pointer',
    display: 'inline-flex'
  },
  btnCancel: {
    padding: '0.55rem 1.1rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontWeight: 600,
    fontSize: '0.86rem',
    cursor: 'pointer'
  },
  btnSave: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1.35rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#059669',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.88rem',
    cursor: 'pointer'
  }
};
