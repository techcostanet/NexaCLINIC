import React, { useState, useEffect, useMemo } from 'react';
import { X, Download, Printer, HeartHandshake } from 'lucide-react';
import { 
  getSocialAnamneses, exportSocialAnamnesesToExcel,
  getPhysiotherapyRecords, exportPhysiotherapyToExcel,
  getNutritionAnamneses, exportNutritionAnamnesesToExcel,
  getPsychologyAnamneses, exportPsychologyAnamnesesToExcel
} from '../../services/firebase/multiService';
import { calcularAlertasNutricionais } from '../../utils/nutritionAnamnesisQuestions';
import { calcularAlertasPsicologicos } from '../../utils/psychologyAnamnesisQuestions';

export default function MultiReportsModal({ isOpen, onClose, unitId = 'betim' }) {
  const [selectedReport, setSelectedReport] = useState('1');
  const [anamneses, setAnamneses] = useState([]);
  const [fisioRecords, setFisioRecords] = useState([]);
  const [nutriAnamneses, setNutriAnamneses] = useState([]);
  const [psyAnamneses, setPsyAnamneses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, unitId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dataSocial, dataFisio, dataNutri, dataPsy] = await Promise.all([
        getSocialAnamneses(unitId),
        getPhysiotherapyRecords(unitId),
        getNutritionAnamneses(unitId),
        getPsychologyAnamneses(unitId)
      ]);
      setAnamneses(dataSocial || []);
      setFisioRecords(dataFisio || []);
      setNutriAnamneses(dataNutri || []);
      setPsyAnamneses(dataPsy || []);
    } catch (e) {
      console.warn('Erro ao carregar dados:', e);
    } finally {
      setLoading(false);
    }
  };

  const reportDatasets = useMemo(() => {
    const socialRenda = anamneses.filter(a => a.dificuldadeAlimentos === 'Sim' || a.dificuldadeAlimentos === 'Às vezes' || a.rendaFamiliar?.includes('não possui'));
    const socialTransp = anamneses.filter(a => a.dificuldadeTransporte === 'Sim' || a.dificuldadeTransporte === 'Às vezes');
    const nutriRisco = nutriAnamneses.filter(a => {
      const als = calcularAlertasNutricionais(a);
      return a.statusAcompanhamento === 'Risco Nutricional' || als.some(x => x.gravidade === 'critica' || x.gravidade === 'alta');
    });
    const psyPrioritarios = psyAnamneses.filter(a => {
      const als = calcularAlertasPsicologicos(a);
      return a.gostariaConversarPsicologa === 'Sim' || a.statusAcompanhamento === 'Prioritário' || als.some(x => x.gravidade === 'critica' || x.gravidade === 'alta');
    });

    return {
      '1': { list: anamneses, label: `${anamneses.length} anamneses sociais` },
      '2': { list: socialRenda, label: `${socialRenda.length} casos de vulnerabilidade alimentar/renda` },
      '3': { list: socialTransp, label: `${socialTransp.length} casos com dificuldade de transporte` },
      '4': { list: fisioRecords, label: `${fisioRecords.length} registros de fisioterapia` },
      '5': { list: nutriAnamneses, label: `${nutriAnamneses.length} avaliações nutricionais` },
      '6': { list: nutriRisco, label: `${nutriRisco.length} pacientes em risco nutricional` },
      '7': { list: psyAnamneses, label: `${psyAnamneses.length} avaliações psicológicas` },
      '8': { list: psyPrioritarios, label: `${psyPrioritarios.length} prioritários ou solicitações` }
    };
  }, [anamneses, fisioRecords, nutriAnamneses, psyAnamneses]);

  if (!isOpen) return null;

  const handleExportExcel = () => {
    const today = new Date().toISOString().substring(0, 10);
    if (selectedReport === '4') {
      if (fisioRecords.length === 0) {
        alert('Nenhum registro encontrado para exportar neste relatório.');
        return;
      }
      exportPhysiotherapyToExcel(fisioRecords, `Relatorio_Fisioterapia_${unitId}_${today}.xlsx`);
      return;
    }
    if (selectedReport === '5' || selectedReport === '6') {
      const list = reportDatasets[selectedReport]?.list || [];
      if (list.length === 0) {
        alert('Nenhum registro encontrado para exportar neste relatório.');
        return;
      }
      exportNutritionAnamnesesToExcel(list, `Relatorio_Nutricao_${selectedReport}_${unitId}_${today}.xlsx`);
      return;
    }
    if (selectedReport === '7' || selectedReport === '8') {
      const list = reportDatasets[selectedReport]?.list || [];
      if (list.length === 0) {
        alert('Nenhum registro encontrado para exportar neste relatório.');
        return;
      }
      exportPsychologyAnamnesesToExcel(list, `Relatorio_Psicologia_${selectedReport}_${unitId}_${today}.xlsx`);
      return;
    }

    const filtered = reportDatasets[selectedReport]?.list || [];
    if (filtered.length === 0) {
      alert('Nenhum registro encontrado para exportar neste relatório.');
      return;
    }
    exportSocialAnamnesesToExcel(filtered, `Relatorio_Social_${selectedReport}_${unitId}_${today}.xlsx`);
  };

  const handlePrint = () => {
    window.print();
  };

  const reportOptions = [
    { id: '1', title: '1. Censo Geral de Anamneses Sociais', desc: 'Listagem completa com moradia, renda, transporte e vínculo clínico' },
    { id: '2', title: '2. Vulnerabilidade Alimentar e Renda', desc: 'Pacientes com dificuldade para comprar alimentos e extrema pobreza' },
    { id: '3', title: '3. Transporte Sanitário e Acesso à Clínica', desc: 'Dificuldades de deslocamento, transporte da prefeitura e faltas' },
    { id: '4', title: '4. Controle Clínico de Fisioterapia', desc: 'Aderência, sessões, dor, fraqueza, mobilidade e demandas por mês' },
    { id: '5', title: '5. Avaliação Nutricional Completa', desc: 'Antropometria, IMC, apetite, mastigação, deglutição, intestino e consumo' },
    { id: '6', title: '6. Nutrição — Risco Nutricional e Alertas', desc: 'Pacientes com baixo peso, disfagia, náuseas, lesões ou excesso hídrico' },
    { id: '7', title: '7. Avaliação Psicológica Completa', desc: 'Estado emocional, sono, ansiedade, vivência na HD, apoio e histórico' },
    { id: '8', title: '8. Psicologia — Prioritários e Solicitações', desc: 'Pacientes que solicitaram conversa com a psicóloga ou com alertas prioritários' }
  ];

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* CABEÇALHO */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={styles.headerIcon}>
              <HeartHandshake size={22} color="#7c3aed" />
            </div>
            <div>
              <h3 style={styles.title}>Relatórios Multiprofissionais</h3>
              <p style={styles.subtitle}>Social, Fisioterapia, Nutrição e Psicologia</p>
            </div>
          </div>
          <button type="button" onClick={onClose} style={styles.btnClose}>
            <X size={20} />
          </button>
        </div>

        {/* CONTEÚDO */}
        <div style={styles.body}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <label style={styles.label}>Relatório</label>
            {reportOptions.map(opt => {
              const active = selectedReport === opt.id;
              return (
                <div
                  key={opt.id}
                  style={{
                    ...styles.reportOption,
                    borderColor: active ? '#7c3aed' : 'var(--border-color, #e2e8f0)',
                    backgroundColor: active ? '#f5f3ff' : 'var(--bg-card, #ffffff)'
                  }}
                  onClick={() => setSelectedReport(opt.id)}
                >
                  <input type="radio" checked={active} onChange={() => setSelectedReport(opt.id)} style={{ accentColor: '#7c3aed' }} />
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {opt.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                      {opt.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={styles.previewBox}>
            <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569' }}>
              Registros
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#7c3aed', marginTop: '0.2rem' }}>
              {loading ? '...' : (reportDatasets[selectedReport]?.label || '0 registros')}
            </div>
          </div>
        </div>

        {/* RODAPÉ COM AÇÕES */}
        <div style={styles.footer}>
          <button type="button" onClick={onClose} style={styles.btnSecondary}>
            Fechar
          </button>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" onClick={handlePrint} style={styles.btnSecondary}>
              <Printer size={15} /> Imprimir
            </button>
            <button type="button" onClick={handleExportExcel} style={styles.btnPrimary}>
              <Download size={15} /> Exportar
            </button>
          </div>
        </div>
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
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    padding: '1rem'
  },
  modal: {
    backgroundColor: 'var(--bg-card, #ffffff)',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '600px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid var(--border-color, #e2e8f0)',
    overflow: 'hidden',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.1rem 1.4rem',
    borderBottom: '1px solid var(--border-color, #e2e8f0)',
    backgroundColor: 'var(--bg-surface, #f8fafc)'
  },
  headerIcon: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: '#ede9fe',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)' },
  subtitle: { margin: '0.15rem 0 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)' },
  btnClose: { background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' },
  body: { padding: '1.25rem 1.4rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', flex: 1 },
  label: { fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)' },
  reportOption: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 0.9rem',
    borderRadius: '10px',
    border: '1.5px solid var(--border-color, #e2e8f0)',
    backgroundColor: 'var(--bg-card, #ffffff)',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  previewBox: {
    padding: '0.85rem',
    borderRadius: '10px',
    backgroundColor: 'var(--bg-surface, #f8fafc)',
    border: '1px solid var(--border-color, #e2e8f0)',
    textAlign: 'center'
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.95rem 1.4rem',
    borderTop: '1px solid var(--border-color, #e2e8f0)',
    backgroundColor: 'var(--bg-surface, #f8fafc)'
  },
  btnPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.6rem 1.15rem',
    borderRadius: '8px',
    backgroundColor: '#7c3aed',
    color: '#ffffff',
    border: 'none',
    fontWeight: '700',
    fontSize: '0.825rem',
    cursor: 'pointer'
  },
  btnSecondary: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 0.9rem',
    borderRadius: '8px',
    border: '1px solid var(--border-color, #cbd5e1)',
    backgroundColor: 'var(--bg-card, #ffffff)',
    color: 'var(--text-primary, #1e293b)',
    fontWeight: '500',
    fontSize: '0.825rem',
    cursor: 'pointer'
  }
};
