import React, { useState } from 'react';
import { 
  X, Plus, Trash2, BookOpen, Video, FileText, CheckCircle2, 
  HelpCircle, Save, Sparkles, Layers, Award, Globe
} from 'lucide-react';
import { STANDARD_SECTORS } from '../../data/hrConstants';
import { DEFAULT_TRAININGS } from '../../services/firebase/hrService';

const PRESET_TEMPLATES = DEFAULT_TRAININGS;


export default function TrainingModal({ training, onSave, onClose }) {
  const isEditing = !!training?.id;
  const [activeTab, setActiveTab] = useState('basico'); // 'basico' | 'conteudo' | 'pre' | 'pos'

  const [formData, setFormData] = useState(() => {
    if (training) {
      return {
        ...training,
        portalVisible: Boolean(training.portalVisible),
        portalSectors: Array.isArray(training.portalSectors) ? training.portalSectors : [],
        portalAllowOutsourced: Boolean(training.portalAllowOutsourced),
        portalDeadline: training.portalDeadline || '',
        preTestQuestions: training.preTestQuestions || [],
        postTestQuestions: training.postTestQuestions || []
      };
    }
    return {
      title: '',
      description: '',
      sector: 'Geral',
      portalVisible: false,
      portalSectors: [],
      portalAllowOutsourced: false,
      portalDeadline: '',
      workloadHours: 2,
      validityMonths: 12,
      minPassingScore: 70,
      minDurationMinutes: 5,
      status: 'Ativo',
      contentType: 'text',
      videoUrl: '',
      documentUrl: '',
      textContent: '',
      instructorName: '',
      instructorRole: '',
      preTestQuestions: [
        {
          id: 'pre-' + Date.now(),
          question: '',
          options: ['', '', '', ''],
          correctIndex: 0
        }
      ],
      postTestQuestions: [
        {
          id: 'pos-' + Date.now(),
          question: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          explanation: ''
        }
      ]
    };
  });

  const [errorMsg, setErrorMsg] = useState('');

  const handleApplyTemplate = (tmpl) => {
    if (window.confirm(`Deseja carregar o modelo "${tmpl.title}"? Os campos serão preenchidos automaticamente.`)) {
      setFormData({
        ...tmpl,
        id: formData.id, // preserva id se estiver editando
        portalVisible: Boolean(formData.portalVisible),
        portalSectors: formData.portalSectors || [],
        portalAllowOutsourced: Boolean(formData.portalAllowOutsourced),
        portalDeadline: formData.portalDeadline || ''
      });
      setErrorMsg('');
    }
  };

  const handleTogglePortalSector = (sectorName) => {
    setFormData(prev => {
      const current = Array.isArray(prev.portalSectors) ? prev.portalSectors : [];
      if (sectorName === 'Todos') {
        return { ...prev, portalSectors: ['Todos'] };
      }
      const withoutAll = current.filter(s => s !== 'Todos');
      const exists = withoutAll.includes(sectorName);
      const next = exists
        ? withoutAll.filter(s => s !== sectorName)
        : [...withoutAll, sectorName];
      return { ...prev, portalSectors: next };
    });
  };

  const handleAddQuestion = (type) => {
    const newQ = {
      id: `${type}-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      ...(type === 'post' ? { explanation: '' } : {})
    };
    if (type === 'pre') {
      setFormData(prev => ({ ...prev, preTestQuestions: [...prev.preTestQuestions, newQ] }));
    } else {
      setFormData(prev => ({ ...prev, postTestQuestions: [...prev.postTestQuestions, newQ] }));
    }
  };

  const handleRemoveQuestion = (type, index) => {
    if (type === 'pre') {
      const list = [...formData.preTestQuestions];
      list.splice(index, 1);
      setFormData(prev => ({ ...prev, preTestQuestions: list }));
    } else {
      const list = [...formData.postTestQuestions];
      list.splice(index, 1);
      setFormData(prev => ({ ...prev, postTestQuestions: list }));
    }
  };

  const handleQuestionChange = (type, qIndex, field, value) => {
    const listKey = type === 'pre' ? 'preTestQuestions' : 'postTestQuestions';
    const list = [...formData[listKey]];
    list[qIndex] = { ...list[qIndex], [field]: value };
    setFormData(prev => ({ ...prev, [listKey]: list }));
  };

  const handleOptionChange = (type, qIndex, optIndex, value) => {
    const listKey = type === 'pre' ? 'preTestQuestions' : 'postTestQuestions';
    const list = [...formData[listKey]];
    const options = [...list[qIndex].options];
    options[optIndex] = value;
    list[qIndex] = { ...list[qIndex], options };
    setFormData(prev => ({ ...prev, [listKey]: list }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setErrorMsg('Informe o título do treinamento.');
      setActiveTab('basico');
      return;
    }
    if (formData.postTestQuestions.length === 0) {
      setErrorMsg('Adicione pelo menos 1 questão no Pós-teste de fixação.');
      setActiveTab('pos');
      return;
    }
    onSave(formData);
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Topo do Modal */}
        <div style={styles.header}>
          <div>
            <h2 style={styles.headerTitle}>
              {isEditing ? 'Editar Treinamento' : 'Novo Treinamento'}
            </h2>
            <p style={styles.headerSub}>
              Configuração do módulo didático, pré/pós-testes de eficácia e certificação.
            </p>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={22} />
          </button>
        </div>

        {/* Barra de Seleção de Templates Rápidos */}
        <div style={styles.templateBar}>
          <span style={styles.templateLabel}>
            <Sparkles size={14} color="#6366f1" /> Modelos Prontos:
          </span>
          <div style={styles.templateButtons}>
            {PRESET_TEMPLATES.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleApplyTemplate(t)}
                style={styles.templateBtn}
                title={t.description}
              >
                {t.title.split('&')[0].trim()}
              </button>
            ))}
          </div>
        </div>

        {/* Abas do Formulário */}
        <div style={styles.tabsNav}>
          <button 
            type="button"
            onClick={() => setActiveTab('basico')} 
            style={{ ...styles.tabNavBtn, ...(activeTab === 'basico' ? styles.tabNavBtnActive : {}) }}
          >
            Básico
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('conteudo')} 
            style={{ ...styles.tabNavBtn, ...(activeTab === 'conteudo' ? styles.tabNavBtnActive : {}) }}
          >
            Conteúdo
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('pre')} 
            style={{ ...styles.tabNavBtn, ...(activeTab === 'pre' ? styles.tabNavBtnActive : {}) }}
          >
            Pré-teste ({formData.preTestQuestions?.length || 0})
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('pos')} 
            style={{ ...styles.tabNavBtn, ...(activeTab === 'pos' ? styles.tabNavBtnActive : {}) }}
          >
            Pós-teste ({formData.postTestQuestions?.length || 0})
          </button>
        </div>

        {/* Mensagem de Erro */}
        {errorMsg && (
          <div style={styles.errorBanner}>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Corpo do Formulário */}
        <form onSubmit={handleSubmit} style={styles.body}>
          
          {/* ABA 1: DADOS BÁSICOS */}
          {activeTab === 'basico' && (
            <div style={styles.tabPane}>
              <div style={styles.formRow}>
                <div style={{ flex: 2 }}>
                  <label style={styles.label}>Título</label>
                  <input 
                    type="text" 
                    value={formData.title} 
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Ex: NR-32 & Biossegurança Hospitalar"
                    style={styles.input}
                    required
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Setor</label>
                  <select 
                    value={formData.sector || 'Geral'} 
                    onChange={e => setFormData({ ...formData, sector: e.target.value })}
                    style={styles.select}
                  >
                    <option value="Geral">Geral</option>
                    {STANDARD_SECTORS.map(s => {
                      const name = typeof s === 'string' ? s : s.name;
                      return (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      );
                    })}
                    {formData.sector && formData.sector !== 'Geral' && !STANDARD_SECTORS.some(s => (typeof s === 'string' ? s : s.name) === formData.sector) && (
                      <option value={formData.sector}>{formData.sector}</option>
                    )}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={styles.label}>Descrição</label>
                <textarea 
                  value={formData.description} 
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Resumo dos objetivos e exigências sanitárias deste treinamento"
                  style={styles.textarea}
                  rows={2}
                />
              </div>

              <div style={styles.grid4}>
                <div>
                  <label style={styles.label}>Carga (h)</label>
                  <input 
                    type="number" 
                    min={1} 
                    max={120}
                    value={formData.workloadHours} 
                    onChange={e => setFormData({ ...formData, workloadHours: parseInt(e.target.value, 10) || 1 })}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.label}>Validade (Meses)</label>
                  <input 
                    type="number" 
                    min={0} 
                    max={36}
                    value={formData.validityMonths} 
                    onChange={e => setFormData({ ...formData, validityMonths: parseInt(e.target.value, 10) || 0 })}
                    style={styles.input}
                    title="0 para sem validade"
                  />
                </div>
                <div>
                  <label style={styles.label}>Corte (%)</label>
                  <input 
                    type="number" 
                    min={50} 
                    max={100}
                    value={formData.minPassingScore} 
                    onChange={e => setFormData({ ...formData, minPassingScore: parseInt(e.target.value, 10) || 70 })}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.label}>Duração (min)</label>
                  <input 
                    type="number" 
                    min={0} 
                    max={60}
                    value={formData.minDurationMinutes} 
                    onChange={e => setFormData({ ...formData, minDurationMinutes: parseInt(e.target.value, 10) || 0 })}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Instrutor</label>
                  <input 
                    type="text" 
                    value={formData.instructorName || ''} 
                    onChange={e => setFormData({ ...formData, instructorName: e.target.value })}
                    placeholder="Ex: Enfª Ana Carolina Cerqueira Gonzaga"
                    style={styles.input}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Cargo</label>
                  <input 
                    type="text" 
                    value={formData.instructorRole || ''} 
                    onChange={e => setFormData({ ...formData, instructorRole: e.target.value })}
                    placeholder="Ex: Responsável Técnico / CCIH"
                    style={styles.input}
                  />
                </div>
                <div style={{ width: '130px' }}>
                  <label style={styles.label}>Status</label>
                  <select 
                    value={formData.status} 
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    style={styles.select}
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Rascunho">Rascunho</option>
                    <option value="Arquivado">Arquivado</option>
                  </select>
                </div>
              </div>

              {/* Integração com Portal da Empresa */}
              <div style={{
                marginTop: '1rem',
                padding: '0.9rem 1rem',
                borderRadius: '10px',
                border: formData.portalVisible ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                backgroundColor: formData.portalVisible ? '#f0f9ff' : '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Globe size={16} color={formData.portalVisible ? '#0284c7' : '#64748b'} />
                    <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>Portal</span>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      Exibir este treinamento para colaboradores logados
                    </span>
                  </div>
                  <label style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: formData.portalVisible ? '#0284c7' : '#475569'
                  }}>
                    <input
                      type="checkbox"
                      checked={Boolean(formData.portalVisible)}
                      onChange={e => setFormData({
                        ...formData,
                        portalVisible: e.target.checked,
                        status: e.target.checked && formData.status !== 'Ativo' ? 'Ativo' : formData.status
                      })}
                    />
                    <span>Publicar</span>
                  </label>
                </div>

                {formData.portalVisible && (
                  <>
                    <div>
                      <label style={styles.label}>Setores</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {['Todos', ...STANDARD_SECTORS.map(s => (typeof s === 'string' ? s : s.name))].map(sectorName => {
                          const currentSectors = formData.portalSectors || [];
                          const isSelected = sectorName === 'Todos'
                            ? currentSectors.includes('Todos') || currentSectors.length === 0
                            : currentSectors.includes(sectorName);
                          return (
                            <button
                              key={sectorName}
                              type="button"
                              onClick={() => handleTogglePortalSector(sectorName)}
                              style={{
                                padding: '0.25rem 0.6rem',
                                borderRadius: '999px',
                                border: isSelected ? '1px solid #0284c7' : '1px solid #cbd5e1',
                                backgroundColor: isSelected ? '#0284c7' : '#ffffff',
                                color: isSelected ? '#ffffff' : '#475569',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              {sectorName}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                      <div style={{ minWidth: '170px' }}>
                        <label style={styles.label}>Prazo</label>
                        <input
                          type="date"
                          value={formData.portalDeadline || ''}
                          onChange={e => setFormData({ ...formData, portalDeadline: e.target.value })}
                          style={styles.input}
                        />
                      </div>
                      <label style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        cursor: 'pointer',
                        paddingBottom: '0.5rem',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: '#334155'
                      }}>
                        <input
                          type="checkbox"
                          checked={Boolean(formData.portalAllowOutsourced)}
                          onChange={e => setFormData({ ...formData, portalAllowOutsourced: e.target.checked })}
                        />
                        <span>Terceirizados</span>
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ABA 2: CONTEÚDO DIDÁTICO */}
          {activeTab === 'conteudo' && (
            <div style={styles.tabPane}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={styles.label}>Tipo</label>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <label style={styles.radioLabel}>
                    <input 
                      type="radio" 
                      name="contentType" 
                      value="text" 
                      checked={formData.contentType === 'text'} 
                      onChange={() => setFormData({ ...formData, contentType: 'text' })}
                    />
                    <span>Texto Didático</span>
                  </label>
                  <label style={styles.radioLabel}>
                    <input 
                      type="radio" 
                      name="contentType" 
                      value="video" 
                      checked={formData.contentType === 'video'} 
                      onChange={() => setFormData({ ...formData, contentType: 'video' })}
                    />
                    <span>Vídeo</span>
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={styles.label}>Link</label>
                <input 
                  type="url" 
                  value={formData.videoUrl || ''} 
                  onChange={e => setFormData({ ...formData, videoUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                  style={styles.input}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={styles.label}>Conteúdo</label>
                <textarea 
                  value={formData.textContent || ''} 
                  onChange={e => setFormData({ ...formData, textContent: e.target.value })}
                  placeholder="Escreva as diretrizes, tópicos e instruções que o colaborador deverá ler antes da prova..."
                  style={styles.textarea}
                  rows={8}
                />
              </div>
            </div>
          )}

          {/* ABA 3: PRÉ-TESTE */}
          {activeTab === 'pre' && (
            <div style={styles.tabPane}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Questões para medir o conhecimento prévio antes do treinamento.
                </span>
                <button 
                  type="button" 
                  onClick={() => handleAddQuestion('pre')}
                  style={styles.addQBtn}
                >
                  <Plus size={15} />
                  <span>Adicionar Questão</span>
                </button>
              </div>

              <div style={styles.questionsContainer}>
                {formData.preTestQuestions.map((q, qIdx) => (
                  <div key={q.id || qIdx} style={styles.qCard}>
                    <div style={styles.qCardHeader}>
                      <span style={styles.qNumBadge}>Questão {qIdx + 1}</span>
                      <button 
                        type="button" 
                        onClick={() => handleRemoveQuestion('pre', qIdx)}
                        style={styles.delQBtn}
                        title="Remover questão"
                      >
                        <Trash2 size={16} color="#ef4444" />
                      </button>
                    </div>

                    <div style={{ marginBottom: '0.75rem' }}>
                      <label style={styles.subLabel}>Enunciado</label>
                      <input 
                        type="text" 
                        value={q.question} 
                        onChange={e => handleQuestionChange('pre', qIdx, 'question', e.target.value)}
                        placeholder="Digite o enunciado da pergunta..."
                        style={styles.input}
                        required
                      />
                    </div>

                    <div style={styles.optionsGrid}>
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} style={styles.optRow}>
                          <input 
                            type="radio" 
                            name={`pre-correct-${qIdx}`} 
                            checked={q.correctIndex === optIdx}
                            onChange={() => handleQuestionChange('pre', qIdx, 'correctIndex', optIdx)}
                            title="Marcar como alternativa correta"
                          />
                          <span style={styles.optLetterTag}>{String.fromCharCode(65 + optIdx)}</span>
                          <input 
                            type="text" 
                            value={opt} 
                            onChange={e => handleOptionChange('pre', qIdx, optIdx, e.target.value)}
                            placeholder={`Alternativa ${String.fromCharCode(65 + optIdx)}`}
                            style={styles.inputOpt}
                            required
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ABA 4: PÓS-TESTE */}
          {activeTab === 'pos' && (
            <div style={styles.tabPane}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Questões de fixação para aprovação e emissão do certificado.
                </span>
                <button 
                  type="button" 
                  onClick={() => handleAddQuestion('post')}
                  style={styles.addQBtn}
                >
                  <Plus size={15} />
                  <span>Adicionar Questão</span>
                </button>
              </div>

              <div style={styles.questionsContainer}>
                {formData.postTestQuestions.map((q, qIdx) => (
                  <div key={q.id || qIdx} style={styles.qCard}>
                    <div style={styles.qCardHeader}>
                      <span style={styles.qNumBadge}>Questão {qIdx + 1}</span>
                      <button 
                        type="button" 
                        onClick={() => handleRemoveQuestion('post', qIdx)}
                        style={styles.delQBtn}
                        title="Remover questão"
                      >
                        <Trash2 size={16} color="#ef4444" />
                      </button>
                    </div>

                    <div style={{ marginBottom: '0.75rem' }}>
                      <label style={styles.subLabel}>Enunciado</label>
                      <input 
                        type="text" 
                        value={q.question} 
                        onChange={e => handleQuestionChange('post', qIdx, 'question', e.target.value)}
                        placeholder="Digite o enunciado da pergunta de fixação..."
                        style={styles.input}
                        required
                      />
                    </div>

                    <div style={styles.optionsGrid}>
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} style={styles.optRow}>
                          <input 
                            type="radio" 
                            name={`post-correct-${qIdx}`} 
                            checked={q.correctIndex === optIdx}
                            onChange={() => handleQuestionChange('post', qIdx, 'correctIndex', optIdx)}
                            title="Marcar como alternativa correta"
                          />
                          <span style={styles.optLetterTag}>{String.fromCharCode(65 + optIdx)}</span>
                          <input 
                            type="text" 
                            value={opt} 
                            onChange={e => handleOptionChange('post', qIdx, optIdx, e.target.value)}
                            placeholder={`Alternativa ${String.fromCharCode(65 + optIdx)}`}
                            style={styles.inputOpt}
                            required
                          />
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: '0.75rem' }}>
                      <label style={styles.subLabel}>Justificativa</label>
                      <input 
                        type="text" 
                        value={q.explanation || ''} 
                        onChange={e => handleQuestionChange('post', qIdx, 'explanation', e.target.value)}
                        placeholder="Explicação da resposta correta para o colaborador..."
                        style={styles.input}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rodapé de Ações */}
          <div style={styles.footer}>
            <button 
              type="button" 
              onClick={onClose} 
              style={styles.cancelBtn}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              style={styles.saveBtn}
            >
              <Save size={16} />
              <span>{isEditing ? 'Atualizar Treinamento' : 'Salvar Treinamento'}</span>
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
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    zIndex: 9999,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '1rem'
  },
  modal: {
    maxWidth: '820px',
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '94vh'
  },
  header: {
    padding: '1.15rem 1.5rem',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  headerTitle: {
    margin: 0,
    fontSize: '1.25rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  headerSub: {
    margin: '0.2rem 0 0 0',
    fontSize: '0.8rem',
    color: '#64748b'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  templateBar: {
    padding: '0.6rem 1.5rem',
    backgroundColor: '#eef2ff',
    borderBottom: '1px solid #e0e7ff',
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    overflowX: 'auto'
  },
  templateLabel: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#4338ca',
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem',
    whiteSpace: 'nowrap'
  },
  templateButtons: {
    display: 'flex',
    gap: '0.4rem'
  },
  templateBtn: {
    backgroundColor: '#ffffff',
    border: '1px solid #c7d2fe',
    borderRadius: '6px',
    padding: '0.25rem 0.55rem',
    fontSize: '0.72rem',
    fontWeight: 600,
    color: '#3730a3',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  tabsNav: {
    display: 'flex',
    borderBottom: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    padding: '0 1.5rem'
  },
  tabNavBtn: {
    padding: '0.75rem 1.25rem',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#64748b',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer'
  },
  tabNavBtnActive: {
    color: '#4f46e5',
    borderBottomColor: '#4f46e5',
    fontWeight: 700
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    padding: '0.6rem 1.5rem',
    fontSize: '0.82rem',
    fontWeight: 600
  },
  body: {
    flex: 1,
    overflowY: 'auto',
    padding: '1.25rem 1.5rem',
    display: 'flex',
    flexDirection: 'column'
  },
  tabPane: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  formRow: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap'
  },
  grid4: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: '1rem',
    marginBottom: '1rem'
  },
  label: {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 700,
    color: '#334155',
    marginBottom: '0.35rem'
  },
  subLabel: {
    display: 'block',
    fontSize: '0.75rem',
    fontWeight: 600,
    color: '#64748b',
    marginBottom: '0.25rem'
  },
  input: {
    width: '100%',
    padding: '0.65rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.88rem',
    color: '#0f172a',
    boxSizing: 'border-box',
    outline: 'none'
  },
  select: {
    width: '100%',
    padding: '0.65rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.88rem',
    color: '#0f172a',
    boxSizing: 'border-box',
    outline: 'none',
    backgroundColor: '#ffffff'
  },
  textarea: {
    width: '100%',
    padding: '0.65rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.88rem',
    color: '#0f172a',
    boxSizing: 'border-box',
    outline: 'none',
    fontFamily: 'inherit'
  },
  radioLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.85rem',
    color: '#334155',
    cursor: 'pointer'
  },
  addQBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: '#eef2ff',
    color: '#4f46e5',
    border: '1px solid #c7d2fe',
    borderRadius: '6px',
    padding: '0.35rem 0.75rem',
    fontSize: '0.78rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  questionsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  qCard: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '1rem'
  },
  qCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem'
  },
  qNumBadge: {
    fontSize: '0.72rem',
    fontWeight: 800,
    color: '#4f46e5',
    textTransform: 'uppercase'
  },
  delQBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '0.2rem'
  },
  optionsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem'
  },
  optRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  optLetterTag: {
    width: '24px',
    height: '24px',
    borderRadius: '4px',
    backgroundColor: '#e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#334155',
    flexShrink: 0
  },
  inputOpt: {
    flex: 1,
    padding: '0.45rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
    color: '#0f172a',
    boxSizing: 'border-box'
  },
  footer: {
    marginTop: '1.25rem',
    paddingTop: '1rem',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.75rem'
  },
  cancelBtn: {
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0.6rem 1.15rem',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#334155',
    cursor: 'pointer'
  },
  saveBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#4f46e5',
    border: 'none',
    borderRadius: '8px',
    padding: '0.6rem 1.25rem',
    fontSize: '0.85rem',
    fontWeight: 700,
    color: '#ffffff',
    cursor: 'pointer'
  }
};
