import { app } from './config';
import { USE_MOCK, mockFirestore } from './mockDb';
import { computePhysiotherapyIndicators } from './physioIndicatorCalculator';
import {
  COMMISSION_INDICATORS_DEFS,
  COMMISSION_INDICATOR_IDS,
  buildCommissionSeedDataPoints
} from '../../data/commissionIndicatorsSeed';
import { computeCommissionIndicators } from './commissionIndicatorCalculator';

export const getIndicators = async () => {
    if (USE_MOCK) {
      return mockFirestore.getIndicators();
    }
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'indicators'));
    
    // Seed default indicators if empty
    if (snap.empty) {
      const { writeBatch, doc, setDoc } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const defaults = [
        ...COMMISSION_INDICATORS_DEFS,
        { id: 'reuso_capilares', name: 'Média de Reuso de Dialisadores', sectorId: 'enfermagem', unit: 'reusos', target: 12, description: 'Número médio de vezes que um dialisador (capilar) é reusado' },
        { id: 'mortalidade_mensal', name: 'Taxa de Mortalidade Mensal', sectorId: 'medica', unit: '%', target: 5.0, description: 'Percentual de óbitos de pacientes em tratamento no mês' },
        { id: 'satisfacao_paciente', name: 'Satisfação do Paciente (NPS)', sectorId: 'qualidade', unit: 'pontos', target: 80.0, description: 'Net Promoter Score aferido na pesquisa trimestral' },
        { id: 'glosas_faturamento', name: 'Percentual de Glosas', sectorId: 'faturamento', unit: '%', target: 2.0, description: 'Porcentagem de faturamento glosado pelo SUS/Convênios' },
        { id: 'taxa_atendimento_psico', name: 'Taxa de Atendimento Psicológico', sectorId: 'psicologia', unit: '%', target: 40.0, description: 'Percentual de pacientes atendidos no mês sobre o total em diálise (DP + HD).' },
        { id: 'taxa_risco_psico', name: 'Taxa de Risco Psicológico', sectorId: 'psicologia', unit: '%', target: 25.0, description: 'Percentual de pacientes identificados com ansiedade, depressão ou risco emocional.' },
        { id: 'taxa_encaminhamento_rede', name: 'Taxa de Encaminhamento à Rede', sectorId: 'psicologia', unit: '%', target: 5.0, description: 'Percentual de encaminhamentos para acompanhamento externo ou avaliação de transplante.' },
        { id: 'psico_total_pacientes', name: 'Total de pacientes em diálise', sectorId: 'psicologia', unit: 'pacientes', target: 600, description: 'Total de pacientes em diálise no mês.' },
        { id: 'psico_admitidos', name: 'Número de pacientes admitidos no mês', sectorId: 'psicologia', unit: 'pacientes', target: 20, description: 'Pacientes admitidos no mês.' },
        { id: 'psico_atendidos', name: 'Número de pacientes atendidos no mês', sectorId: 'psicologia', unit: 'pacientes', target: 240, description: 'Pacientes atendidos no mês.' },
        { id: 'psico_crise', name: 'Número paciente atendido em crise', sectorId: 'psicologia', unit: 'pacientes', target: 5, description: 'Pacientes atendidos em crise.' },
        { id: 'psico_demanda_espontanea', name: 'Número de pacientes com demanda espontânea', sectorId: 'psicologia', unit: 'pacientes', target: 20, description: 'Atendimentos por demanda espontânea.' },
        { id: 'psico_busca_ativa', name: 'Número de pacientes com demanda por busca ativa', sectorId: 'psicologia', unit: 'pacientes', target: 200, description: 'Atendimentos por busca ativa.' },
        { id: 'psico_familiares', name: 'Número de atendimentos a familiares/acompanhantes', sectorId: 'psicologia', unit: 'atendimentos', target: 50, description: 'Atendimentos a familiares e acompanhantes.' },
        { id: 'psico_ansiedade_provavel', name: 'Ansiedade provável', sectorId: 'psicologia', unit: 'pacientes', target: 10, description: 'Pacientes com ansiedade provável.' },
        { id: 'psico_ansiedade_possivel', name: 'Ansiedade possível', sectorId: 'psicologia', unit: 'pacientes', target: 20, description: 'Pacientes com ansiedade possível.' },
        { id: 'psico_depressao_provavel', name: 'Depressão provável', sectorId: 'psicologia', unit: 'pacientes', target: 10, description: 'Pacientes com depressão provável.' },
        { id: 'psico_depressao_possivel', name: 'Depressão possível', sectorId: 'psicologia', unit: 'pacientes', target: 20, description: 'Pacientes com depressão possível.' },
        { id: 'psico_outros_riscos', name: 'Outros riscos', sectorId: 'psicologia', unit: 'pacientes', target: 10, description: 'Pacientes com outros riscos psicológicos.' },
        { id: 'psico_encam_psiquiatria', name: 'Psiquiatria', sectorId: 'psicologia', unit: 'pacientes', target: 5, description: 'Encaminhamentos para psiquiatria.' },
        { id: 'psico_encam_rede', name: 'Rede', sectorId: 'psicologia', unit: 'pacientes', target: 5, description: 'Encaminhamentos para a rede.' },
        { id: 'psico_encam_tx', name: 'Avaliação para TX', sectorId: 'psicologia', unit: 'pacientes', target: 10, description: 'Encaminhamentos para avaliação de transplante.' },
        { id: 'taxa_atendimento_nutri', name: 'Taxa de Atendimento Nutricional', sectorId: 'nutricao', unit: '%', target: 15.0, description: 'Percentual de pacientes atendidos no mês pela equipe de Nutrição.' },
        { id: 'potassio_baixo', name: 'Potássio Sérico Baixo (< 3,5 mEq/L)', sectorId: 'nutricao', unit: '%', target: 5.0, description: 'Percentual de pacientes com nível de Potássio sérico baixo (< 3,5 mEq/L).' },
        { id: 'controle_potassio', name: 'Potássio Sérico Adequado (3,5 a 5,5 mEq/L)', sectorId: 'nutricao', unit: '%', target: 50.0, description: 'Percentual de pacientes com nível de Potássio sérico adequado (entre 3,5 e 5,5 mEq/L).' },
        { id: 'potassio_alto', name: 'Potássio Sérico Alto (> 5,5 mEq/L)', sectorId: 'nutricao', unit: '%', target: 15.0, description: 'Percentual de pacientes com nível de Potássio sérico alto (> 5,5 mEq/L).' },
        { id: 'fosforo_baixo', name: 'Fósforo Sérico Baixo (< 3,5 mg/dL)', sectorId: 'nutricao', unit: '%', target: 10.0, description: 'Percentual de pacientes com nível de Fósforo sérico baixo (< 3,5 mg/dL).' },
        { id: 'controle_fosforo', name: 'Fósforo Sérico Adequado (3,5 a 5,5 mg/dL)', sectorId: 'nutricao', unit: '%', target: 50.0, description: 'Percentual de pacientes com nível de Fósforo sérico adequado (entre 3,5 e 5,5 mg/dL).' },
        { id: 'fosforo_alto', name: 'Fósforo Sérico Alto (> 5,5 mg/dL)', sectorId: 'nutricao', unit: '%', target: 20.0, description: 'Percentual de pacientes com nível de Fósforo sérico alto (> 5,5 mg/dL).' },
        { id: 'nutri_baixo_peso', name: 'Taxa de Pacientes com Baixo Peso (IMC < 18,5)', sectorId: 'nutricao', unit: '%', target: 20.0, description: 'Percentual de pacientes classificados com baixo peso (IMC < 18,5).' },
        { id: 'nutri_peso_adequado', name: 'Taxa de Pacientes com Peso Adequado (IMC 18,5 - 24,9)', sectorId: 'nutricao', unit: '%', target: 50.0, description: 'Percentual de pacientes classificados com peso adequado (IMC 18,5 a 24,9).' },
        { id: 'nutri_obesidade', name: 'Taxa de Pacientes com Obesidade (IMC ≥ 30)', sectorId: 'nutricao', unit: '%', target: 15.0, description: 'Percentual de pacientes classificados com obesidade (IMC ≥ 30).' },
        { id: 'controle_gpid', name: 'Controle de Peso Interdialítico (GPID)', sectorId: 'nutricao', unit: '%', target: 70.0, description: 'Percentual de pacientes com ganho de peso interdialítico adequado (≤ 5% do peso seco).' },
        { id: 'controle_albumina', name: 'Adequação de Albumina Sérica', sectorId: 'nutricao', unit: '%', target: 70.0, description: 'Percentual de pacientes com nível de Albumina sérica adequado (> 3.0 g/dL).' },
        // SESMT - Lixo Infectante (PDF)
        { id: 'sesmt_descarte_infectante_conformidade', name: 'Conformidade em Lixo Infectante', sectorId: 'sesmt', unit: '%', target: 95.0, description: 'Percentual de vistorias em conformidade com o descarte de resíduos infectantes (RDC 222 e NR-32).' },
        { id: 'sesmt_descarte_infectante_nao_conformidade', name: 'Não Conformidade em Lixo Infectante', sectorId: 'sesmt', unit: '%', target: 5.0, description: 'Percentual de vistorias com desvios na segregação ou descarte de resíduos infectantes.' },
        { id: 'sesmt_vistorias_residuos_total', name: 'Vistorias de Resíduos Realizadas', sectorId: 'sesmt', unit: 'un', target: 60, description: 'Volume total de auditorias de descarte de resíduos infectantes no mês.' },
        // Fisioterapia
        { id: 'fisio_taxa_aderencia', name: 'Taxa de Aderência à Fisioterapia', sectorId: 'fisioterapia', unit: '%', target: 80.0, description: 'Percentual de pacientes aderentes ao plano fisioterapêutico.' },
        { id: 'fisio_estado_bom', name: 'Estado Geral Bom', sectorId: 'fisioterapia', unit: '%', target: 80.0, description: 'Percentual de pacientes que concluíram com estado geral bom.' },
        { id: 'fisio_prevalencia_dor', name: 'Prevalência de Queixa de Dor', sectorId: 'fisioterapia', unit: '%', target: 20.0, description: 'Percentual de pacientes com dor relatada ou tratada no período.' },
        { id: 'fisio_deficit_mobilidade', name: 'Déficit de Mobilidade', sectorId: 'fisioterapia', unit: '%', target: 25.0, description: 'Percentual de pacientes com déficit de mobilidade osteomuscular.' },
        { id: 'fisio_fraqueza_muscular', name: 'Fraqueza Muscular', sectorId: 'fisioterapia', unit: '%', target: 30.0, description: 'Percentual de pacientes com fraqueza muscular identificada.' },
        { id: 'fisio_incapacidade_funcional', name: 'Incapacidade Funcional', sectorId: 'fisioterapia', unit: '%', target: 15.0, description: 'Percentual de pacientes com incapacidade funcional motora.' },
        { id: 'fisio_demanda_espontanea', name: 'Demanda Espontânea', sectorId: 'fisioterapia', unit: '%', target: 20.0, description: 'Percentual de atendimentos de fisioterapia por procura espontânea.' },
        { id: 'fisio_busca_ativa', name: 'Busca Ativa de Fisioterapia', sectorId: 'fisioterapia', unit: '%', target: 80.0, description: 'Percentual de atendimentos realizados via busca ativa.' },
        { id: 'fisio_total_sessoes', name: 'Total de Sessões Executadas', sectorId: 'fisioterapia', unit: 'sessões', target: 180, description: 'Volume total de sessões fisioterapêuticas no mês.' },
        { id: 'fisio_pacientes_avaliados', name: 'Pacientes em Acompanhamento', sectorId: 'fisioterapia', unit: 'pacientes', target: 160, description: 'Total de pacientes avaliados pela fisioterapia no mês.' }
      ];
      defaults.forEach(ind => {
        batch.set(doc(db, 'indicators', ind.id), ind);
      });
      await batch.commit();
      setDoc(doc(db, 'settings', 'commission_indicators_v1'), { migratedAt: new Date().toISOString() }, { merge: true }).catch(() => {});
      return defaults;
    }

    let list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Garante cadastro/atualização dos 5 indicadores oficiais das Comissões (.COMMISSIONS -> .INDEX)
    try {
      const { doc, getDoc, setDoc, deleteDoc, writeBatch } = await import('firebase/firestore');
      const sentinelRef = doc(db, 'settings', 'commission_indicators_v1');
      const sentinelSnap = await getDoc(sentinelRef);
      const needsSync = !sentinelSnap.exists() || COMMISSION_INDICATORS_DEFS.some(def => {
        const cur = list.find(i => i.id === def.id);
        return !cur || cur.sectorId !== def.sectorId || cur.formula !== def.formula;
      });
      if (needsSync) {
        const batch = writeBatch(db);
        COMMISSION_INDICATORS_DEFS.forEach(def => {
          batch.set(doc(db, 'indicators', def.id), def, { merge: true });
        });
        await batch.commit();
        // Remove indicador modelo duplicado de internação se ainda estiver com dados de exemplo
        const legacyIntern = list.find(i => i.id === 'taxa_internacao');
        if (legacyIntern && Number(legacyIntern.target) === 10) {
          deleteDoc(doc(db, 'indicators', 'taxa_internacao')).catch(() => {});
          list = list.filter(i => i.id !== 'taxa_internacao');
        }
        await setDoc(sentinelRef, { migratedAt: new Date().toISOString() }, { merge: true });
      }
      COMMISSION_INDICATORS_DEFS.forEach(def => {
        const idx = list.findIndex(i => i.id === def.id);
        if (idx >= 0) list[idx] = { ...list[idx], ...def };
        else list.push(def);
      });
    } catch (commIndErr) {
      console.warn('Aviso ao sincronizar definições de indicadores das Comissões:', commIndErr?.message);
    }
    if (!list.some(i => i.id === 'sesmt_descarte_infectante_conformidade')) {
      const { setDoc, doc } = await import('firebase/firestore');
      const wasteDefaults = [
        { id: 'sesmt_descarte_infectante_conformidade', name: 'Conformidade em Lixo Infectante', sectorId: 'sesmt', unit: '%', target: 95.0, description: 'Percentual de vistorias em conformidade com o descarte de resíduos infectantes (RDC 222 e NR-32).' },
        { id: 'sesmt_descarte_infectante_nao_conformidade', name: 'Não Conformidade em Lixo Infectante', sectorId: 'sesmt', unit: '%', target: 5.0, description: 'Percentual de vistorias com desvios na segregação ou descarte de resíduos infectantes.' },
        { id: 'sesmt_vistorias_residuos_total', name: 'Vistorias de Resíduos Realizadas', sectorId: 'sesmt', unit: 'un', target: 60, description: 'Volume total de auditorias de descarte de resíduos infectantes no mês.' }
      ];
      for (const wd of wasteDefaults) {
        setDoc(doc(db, 'indicators', wd.id), wd, { merge: true }).catch(() => {});
        list.push(wd);
      }
    }

    if (!list.some(i => i.id === 'fisio_taxa_aderencia')) {
      const { setDoc, doc } = await import('firebase/firestore');
      const fisioDefaults = [
        { id: 'fisio_taxa_aderencia', name: 'Taxa de Aderência à Fisioterapia', sectorId: 'fisioterapia', unit: '%', target: 80.0, description: 'Percentual de pacientes aderentes ao plano fisioterapêutico.' },
        { id: 'fisio_estado_bom', name: 'Estado Geral Bom', sectorId: 'fisioterapia', unit: '%', target: 80.0, description: 'Percentual de pacientes que concluíram com estado geral bom.' },
        { id: 'fisio_prevalencia_dor', name: 'Prevalência de Queixa de Dor', sectorId: 'fisioterapia', unit: '%', target: 20.0, description: 'Percentual de pacientes com dor relatada ou tratada no período.' },
        { id: 'fisio_deficit_mobilidade', name: 'Déficit de Mobilidade', sectorId: 'fisioterapia', unit: '%', target: 25.0, description: 'Percentual de pacientes com déficit de mobilidade osteomuscular.' },
        { id: 'fisio_fraqueza_muscular', name: 'Fraqueza Muscular', sectorId: 'fisioterapia', unit: '%', target: 30.0, description: 'Percentual de pacientes com fraqueza muscular identificada.' },
        { id: 'fisio_incapacidade_funcional', name: 'Incapacidade Funcional', sectorId: 'fisioterapia', unit: '%', target: 15.0, description: 'Percentual de pacientes com incapacidade funcional motora.' },
        { id: 'fisio_demanda_espontanea', name: 'Demanda Espontânea', sectorId: 'fisioterapia', unit: '%', target: 20.0, description: 'Percentual de atendimentos de fisioterapia por procura espontânea.' },
        { id: 'fisio_busca_ativa', name: 'Busca Ativa de Fisioterapia', sectorId: 'fisioterapia', unit: '%', target: 80.0, description: 'Percentual de atendimentos realizados via busca ativa.' },
        { id: 'fisio_total_sessoes', name: 'Total de Sessões Executadas', sectorId: 'fisioterapia', unit: 'sessões', target: 180, description: 'Volume total de sessões fisioterapêuticas no mês.' },
        { id: 'fisio_pacientes_avaliados', name: 'Pacientes em Acompanhamento', sectorId: 'fisioterapia', unit: 'pacientes', target: 160, description: 'Total de pacientes avaliados pela fisioterapia no mês.' }
      ];
      for (const fd of fisioDefaults) {
        setDoc(doc(db, 'indicators', fd.id), fd, { merge: true }).catch(() => {});
        list.push(fd);
      }
    }

    return list;
  };

export const createIndicator = async (indicatorData) => {
    if (USE_MOCK) {
      return mockFirestore.createIndicator(indicatorData);
    }
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const id = indicatorData.name.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30) + '_' + Math.random().toString(36).substr(2, 5);
    await setDoc(doc(db, 'indicators', id), { id, ...indicatorData });
    return { id, ...indicatorData };
  };

export const updateIndicator = async (id, indicatorData) => {
    if (USE_MOCK) {
      return mockFirestore.updateIndicator(id, indicatorData);
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return updateDoc(doc(db, 'indicators', id), indicatorData);
  };

export const deleteIndicator = async (id) => {
    if (USE_MOCK) {
      return mockFirestore.deleteIndicator(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'indicators', id));
  };

export const getIndicatorData = async (allowedSectors, isAll = false) => {
    if (USE_MOCK) {
      return mockFirestore.getIndicatorData(allowedSectors, isAll);
    }
    const { getFirestore, collection, getDocs, query, where, writeBatch, doc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const collectionRef = collection(db, 'indicator_data');
    
    if (!isAll && (!allowedSectors || allowedSectors.length === 0)) {
      return [];
    }

    let q;
    if (isAll) {
      q = query(collectionRef);
    } else {
      q = query(collectionRef, where('sectorId', 'in', allowedSectors));
    }
    
    const snap = await getDocs(q);
    
    // Seed default indicator data on first run if database has no data
    if (snap.empty && isAll) {
      const batch = writeBatch(db);
      const defaults = [
        // Enfermagem - Cateter
        { indicatorId: 'taxa_infeccao_cateter', sectorId: 'enfermagem', value: 1.8, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_infeccao_cateter', sectorId: 'enfermagem', value: 1.4, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_infeccao_cateter', sectorId: 'enfermagem', value: 1.2, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_infeccao_cateter', sectorId: 'enfermagem', value: 1.6, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Enfermagem - Reuso
        { indicatorId: 'reuso_capilares', sectorId: 'enfermagem', value: 11.2, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'reuso_capilares', sectorId: 'enfermagem', value: 11.8, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'reuso_capilares', sectorId: 'enfermagem', value: 12.3, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'reuso_capilares', sectorId: 'enfermagem', value: 12.1, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Médica - Mortalidade
        { indicatorId: 'mortalidade_mensal', sectorId: 'medica', value: 4.2, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'mortalidade_mensal', sectorId: 'medica', value: 5.1, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'mortalidade_mensal', sectorId: 'medica', value: 4.8, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Médica - Internação
        { indicatorId: 'taxa_internacao', sectorId: 'medica', value: 9.5, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_internacao', sectorId: 'medica', value: 11.2, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_internacao', sectorId: 'medica', value: 8.9, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Qualidade
        { indicatorId: 'satisfacao_paciente', sectorId: 'qualidade', value: 78, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'satisfacao_paciente', sectorId: 'qualidade', value: 82, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'satisfacao_paciente', sectorId: 'qualidade', value: 84, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Psicologia - Cobertura
        { indicatorId: 'taxa_atendimento_psico', sectorId: 'psicologia', value: 49.04, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_psico', sectorId: 'psicologia', value: 29.01, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_psico', sectorId: 'psicologia', value: 6.79, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_psico', sectorId: 'psicologia', value: 28.27, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_psico', sectorId: 'psicologia', value: 36.96, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_psico', sectorId: 'psicologia', value: 40.58, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Psicologia - Risco
        { indicatorId: 'taxa_risco_psico', sectorId: 'psicologia', value: 28.00, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_risco_psico', sectorId: 'psicologia', value: 26.00, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_risco_psico', sectorId: 'psicologia', value: 15.00, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_risco_psico', sectorId: 'psicologia', value: 14.56, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_risco_psico', sectorId: 'psicologia', value: 34.43, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_risco_psico', sectorId: 'psicologia', value: 21.79, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Psicologia - Encaminhamento
        { indicatorId: 'taxa_encaminhamento_rede', sectorId: 'psicologia', value: 5.92, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_encaminhamento_rede', sectorId: 'psicologia', value: 3.21, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_encaminhamento_rede', sectorId: 'psicologia', value: 9.30, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_encaminhamento_rede', sectorId: 'psicologia', value: 8.47, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_encaminhamento_rede', sectorId: 'psicologia', value: 1.30, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_encaminhamento_rede', sectorId: 'psicologia', value: 4.97, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Cobertura
        { indicatorId: 'taxa_atendimento_nutri', sectorId: 'nutricao', value: 16.88, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_nutri', sectorId: 'nutricao', value: 15.87, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_nutri', sectorId: 'nutricao', value: 10.27, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_nutri', sectorId: 'nutricao', value: 12.46, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_nutri', sectorId: 'nutricao', value: 4.32, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'taxa_atendimento_nutri', sectorId: 'nutricao', value: 18.04, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Potássio Baixo
        { indicatorId: 'potassio_baixo', sectorId: 'nutricao', value: 25.66, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_baixo', sectorId: 'nutricao', value: 1.27, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_baixo', sectorId: 'nutricao', value: 1.87, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_baixo', sectorId: 'nutricao', value: 0.00, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_baixo', sectorId: 'nutricao', value: 0.00, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_baixo', sectorId: 'nutricao', value: 1.02, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Potássio Adequado
        { indicatorId: 'controle_potassio', sectorId: 'nutricao', value: 66.03, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_potassio', sectorId: 'nutricao', value: 60.09, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_potassio', sectorId: 'nutricao', value: 61.39, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_potassio', sectorId: 'nutricao', value: 50.00, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_potassio', sectorId: 'nutricao', value: 63.82, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_potassio', sectorId: 'nutricao', value: 68.36, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Potássio Alto
        { indicatorId: 'potassio_alto', sectorId: 'nutricao', value: 8.30, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_alto', sectorId: 'nutricao', value: 38.63, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_alto', sectorId: 'nutricao', value: 36.73, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_alto', sectorId: 'nutricao', value: 50.00, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_alto', sectorId: 'nutricao', value: 36.17, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'potassio_alto', sectorId: 'nutricao', value: 30.61, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Fósforo Baixo
        { indicatorId: 'fosforo_baixo', sectorId: 'nutricao', value: 7.69, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_baixo', sectorId: 'nutricao', value: 13.27, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_baixo', sectorId: 'nutricao', value: 15.52, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_baixo', sectorId: 'nutricao', value: 29.73, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_baixo', sectorId: 'nutricao', value: 19.31, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_baixo', sectorId: 'nutricao', value: 20.41, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Fósforo Adequado
        { indicatorId: 'controle_fosforo', sectorId: 'nutricao', value: 48.44, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_fosforo', sectorId: 'nutricao', value: 57.18, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_fosforo', sectorId: 'nutricao', value: 34.72, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_fosforo', sectorId: 'nutricao', value: 62.16, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_fosforo', sectorId: 'nutricao', value: 61.37, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_fosforo', sectorId: 'nutricao', value: 58.84, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Fósforo Alto
        { indicatorId: 'fosforo_alto', sectorId: 'nutricao', value: 43.86, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_alto', sectorId: 'nutricao', value: 29.54, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_alto', sectorId: 'nutricao', value: 49.74, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_alto', sectorId: 'nutricao', value: 8.11, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_alto', sectorId: 'nutricao', value: 19.31, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'fosforo_alto', sectorId: 'nutricao', value: 20.75, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Baixo Peso
        { indicatorId: 'nutri_baixo_peso', sectorId: 'nutricao', value: 56.52, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_baixo_peso', sectorId: 'nutricao', value: 38.88, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_baixo_peso', sectorId: 'nutricao', value: 0.00, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_baixo_peso', sectorId: 'nutricao', value: 41.17, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_baixo_peso', sectorId: 'nutricao', value: 44.44, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_baixo_peso', sectorId: 'nutricao', value: 45.45, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Peso Adequado
        { indicatorId: 'nutri_peso_adequado', sectorId: 'nutricao', value: 34.78, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_peso_adequado', sectorId: 'nutricao', value: 38.88, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_peso_adequado', sectorId: 'nutricao', value: 80.00, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_peso_adequado', sectorId: 'nutricao', value: 47.05, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_peso_adequado', sectorId: 'nutricao', value: 44.44, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_peso_adequado', sectorId: 'nutricao', value: 18.18, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Obesidade
        { indicatorId: 'nutri_obesidade', sectorId: 'nutricao', value: 8.69, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_obesidade', sectorId: 'nutricao', value: 22.22, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_obesidade', sectorId: 'nutricao', value: 20.00, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_obesidade', sectorId: 'nutricao', value: 11.76, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_obesidade', sectorId: 'nutricao', value: 11.11, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'nutri_obesidade', sectorId: 'nutricao', value: 36.36, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - GPID
        { indicatorId: 'controle_gpid', sectorId: 'nutricao', value: 68.00, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_gpid', sectorId: 'nutricao', value: 72.72, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_gpid', sectorId: 'nutricao', value: 66.23, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_gpid', sectorId: 'nutricao', value: 55.69, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_gpid', sectorId: 'nutricao', value: 58.75, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_gpid', sectorId: 'nutricao', value: 54.43, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        // Nutrição - Albumina
        { indicatorId: 'controle_albumina', sectorId: 'nutricao', value: 97.40, period: '2026-01', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_albumina', sectorId: 'nutricao', value: 96.10, period: '2026-02', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_albumina', sectorId: 'nutricao', value: 95.50, period: '2026-03', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_albumina', sectorId: 'nutricao', value: 94.73, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_albumina', sectorId: 'nutricao', value: 95.80, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'controle_albumina', sectorId: 'nutricao', value: 96.50, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() }
      ];
      defaults.forEach(d => {
        const docId = `${d.indicatorId}_${d.period}`;
        batch.set(doc(db, 'indicator_data', docId), d);
      });
      await batch.commit();
      return defaults;
    }
    
    let list = snap.docs.map(doc => doc.data());

    // Migração/importação única dos dados auditados JAN–OUT/2026 dos 5 indicadores das Comissões
    try {
      const { doc, getDoc, setDoc, deleteDoc, writeBatch } = await import('firebase/firestore');
      const dataSentinelRef = doc(db, 'settings', 'commission_indicators_data_v1');
      const dataSentinelSnap = await getDoc(dataSentinelRef);
      const seedPoints = buildCommissionSeedDataPoints();

      if (!dataSentinelSnap.exists()) {
        // Remove pontos fictícios de demonstração substituídos pelos dados reais
        list = list.filter(d => {
          if (d.indicatorId === 'taxa_internacao' && ['2026-05', '2026-06', '2026-07'].includes(d.period)) {
            deleteDoc(doc(db, 'indicator_data', `${d.indicatorId}_${d.period}`)).catch(() => {});
            return false;
          }
          if (COMMISSION_INDICATOR_IDS.includes(d.indicatorId) && d.period <= '2026-10') {
            return false;
          }
          return true;
        });

        for (let i = 0; i < seedPoints.length; i += 400) {
          const chunk = seedPoints.slice(i, i + 400);
          const batch = writeBatch(db);
          chunk.forEach(pt => {
            batch.set(doc(db, 'indicator_data', `${pt.indicatorId}_${pt.period}`), pt, { merge: true });
          });
          await batch.commit();
        }
        await setDoc(dataSentinelRef, { migratedAt: new Date().toISOString(), count: seedPoints.length }, { merge: true });
        list.push(...seedPoints);
      } else {
        // Garante em memória e no cache local quaisquer pontos faltantes da série 2026
        const existingKeys = new Set(list.map(d => `${d.indicatorId}|${d.period}`));
        for (const pt of seedPoints) {
          if (!existingKeys.has(`${pt.indicatorId}|${pt.period}`)) {
            list.push(pt);
          }
        }
      }
    } catch (commDataErr) {
      console.warn('Aviso ao importar histórico 2026 das Comissões no BI:', commDataErr?.message);
    }

    // Patch histórico de resíduos infectantes (SESMT) caso ainda não exista
    if (list.length > 0 && !list.some(d => d.indicatorId === 'sesmt_descarte_infectante_conformidade')) {
      const wasteData = [
        { indicatorId: 'sesmt_descarte_infectante_conformidade', sectorId: 'sesmt', value: 28.57, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_descarte_infectante_nao_conformidade', sectorId: 'sesmt', value: 71.43, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_vistorias_residuos_total', sectorId: 'sesmt', value: 56, period: '2026-04', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_descarte_infectante_conformidade', sectorId: 'sesmt', value: 28.12, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_descarte_infectante_nao_conformidade', sectorId: 'sesmt', value: 71.88, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_vistorias_residuos_total', sectorId: 'sesmt', value: 64, period: '2026-05', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_descarte_infectante_conformidade', sectorId: 'sesmt', value: 27.63, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_descarte_infectante_nao_conformidade', sectorId: 'sesmt', value: 72.37, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_vistorias_residuos_total', sectorId: 'sesmt', value: 76, period: '2026-06', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_descarte_infectante_conformidade', sectorId: 'sesmt', value: 32.50, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_descarte_infectante_nao_conformidade', sectorId: 'sesmt', value: 67.50, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() },
        { indicatorId: 'sesmt_vistorias_residuos_total', sectorId: 'sesmt', value: 80, period: '2026-07', uploadedBy: 'admin-uid', uploadedAt: new Date().toISOString() }
      ];
      import('firebase/firestore').then(({ setDoc, doc }) => {
        wasteData.forEach(d => {
          setDoc(doc(db, 'indicator_data', `${d.indicatorId}_${d.period}`), d, { merge: true }).catch(() => {});
        });
      }).catch(() => {});
      list.push(...wasteData);
    }

    // Sincroniza dinamicamente os indicadores de Fisioterapia a partir dos registros do módulo .MULTI
    if (isAll || allowedSectors?.includes('fisioterapia')) {
      try {
        const { getPhysiotherapyRecords } = await import('./multiService');
        const fisioRecs = await getPhysiotherapyRecords();
        if (fisioRecs && fisioRecs.length > 0) {
          const computedPoints = computePhysiotherapyIndicators(fisioRecs);
          list = list.filter(d => d.sectorId !== 'fisioterapia');
          list.push(...computedPoints);
        }
      } catch (err) {
        console.warn('Erro ao sincronizar indicadores dinâmicos de fisioterapia:', err);
      }
    }

    // Sincroniza dinamicamente os indicadores das Comissões a partir de .COMMISSIONS + Pacientes + Exames
    const canViewCommissions =
      isAll ||
      allowedSectors?.includes('commissions') ||
      allowedSectors?.includes('enfermagem') ||
      allowedSectors?.includes('medica') ||
      allowedSectors?.includes('qualidade');

    if (canViewCommissions) {
      try {
        const [{ getCommissionRecords }, { getPatients, getPatientLabExams }] = await Promise.all([
          import('./commissionsService'),
          import('./patientService')
        ]);
        const [commissionRecords, patients, labExams] = await Promise.all([
          getCommissionRecords({ unitId: 'all', domain: 'all' }),
          getPatients(),
          getPatientLabExams()
        ]);
        const computedCommission = computeCommissionIndicators({
          commissionRecords,
          patients,
          labExams,
          existingPoints: list
        });
        if (computedCommission.length > 0) {
          const computedKeys = new Set(computedCommission.map(pt => `${pt.indicatorId}|${pt.period}`));
          list = list.filter(d => !(d.autoGenerated && COMMISSION_INDICATOR_IDS.includes(d.indicatorId) && computedKeys.has(`${d.indicatorId}|${d.period}`)));
          // Mantém edições manuais caso existam sem flag autoGenerated no mesmo período
          const manualKeys = new Set(
            list.filter(d => !d.autoGenerated && COMMISSION_INDICATOR_IDS.includes(d.indicatorId)).map(d => `${d.indicatorId}|${d.period}`)
          );
          for (const pt of computedCommission) {
            if (!manualKeys.has(`${pt.indicatorId}|${pt.period}`)) {
              list.push(pt);
            }
          }
        }
      } catch (err) {
        console.warn('Erro ao sincronizar indicadores automáticos das Comissões:', err);
      }
    }
    
    return list;
  };

export const syncCommissionIndicatorsToBI = async (uploaderUid = 'system-commissions-auto') => {
    try {
      const [{ getCommissionRecords }, { getPatients, getPatientLabExams }] = await Promise.all([
        import('./commissionsService'),
        import('./patientService')
      ]);
      const [commissionRecords, patients, labExams] = await Promise.all([
        getCommissionRecords({ unitId: 'all', domain: 'all' }),
        getPatients(),
        getPatientLabExams()
      ]);

      if (USE_MOCK) {
        const existing = await mockFirestore.getIndicatorData(['commissions']);
        const points = computeCommissionIndicators({
          commissionRecords,
          patients,
          labExams,
          existingPoints: existing,
          uploadedBy: uploaderUid
        });
        if (mockFirestore.upsertCommissionIndicatorPoints) {
          await mockFirestore.upsertCommissionIndicatorPoints(points);
        }
        return { syncedCount: points.length, points };
      }

      const { getFirestore, collection, getDocs, writeBatch, doc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await getIndicators();
      const snap = await getDocs(collection(db, 'indicator_data'));
      const existing = snap.docs.map(d => d.data());
      const points = computeCommissionIndicators({
        commissionRecords,
        patients,
        labExams,
        existingPoints: existing,
        uploadedBy: uploaderUid
      });
      const manualKeys = new Set(
        existing
          .filter(d => !d.autoGenerated && COMMISSION_INDICATOR_IDS.includes(d.indicatorId))
          .map(d => `${d.indicatorId}|${d.period}`)
      );
      const toPersist = points.filter(pt => !manualKeys.has(`${pt.indicatorId}|${pt.period}`));
      for (let i = 0; i < toPersist.length; i += 400) {
        const chunk = toPersist.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(pt => {
          batch.set(doc(db, 'indicator_data', `${pt.indicatorId}_${pt.period}`), pt, { merge: true });
        });
        await batch.commit();
      }
      return { syncedCount: toPersist.length, points: toPersist };
    } catch (err) {
      console.warn('Aviso ao persistir indicadores automáticos de .COMMISSIONS no BI:', err?.message);
      return { syncedCount: 0, points: [] };
    }
  };

export const saveSingleIndicatorRecord = async (record, uploaderUid) => {
    if (USE_MOCK) {
      return mockFirestore.saveSingleIndicatorRecord(record, uploaderUid);
    }
    const { getFirestore, doc, setDoc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const dataId = `${record.indicatorId}_${record.period}`;
    const dataRef = doc(db, 'indicator_data', dataId);
    
    const dataPoint = {
      indicatorId: record.indicatorId,
      sectorId: record.sectorId,
      value: parseFloat(record.value),
      period: record.period,
      uploadedBy: uploaderUid,
      uploadedAt: new Date().toISOString()
    };
    await setDoc(dataRef, dataPoint);

    // Save history audit log
    const uploadId = 'upload_' + Math.random().toString(36).substr(2, 9);
    const indDoc = await getDoc(doc(db, 'indicators', record.indicatorId));
    const indName = indDoc.exists() ? indDoc.data().name : 'Indicador';

    await setDoc(doc(db, 'uploads_history', uploadId), {
      fileName: `Lançamento Manual: ${indName}`,
      uploadedBy: uploaderUid,
      uploadedAt: new Date().toISOString(),
      status: 'success',
      rowsProcessed: 1
    });

    return dataPoint;
  };

export const saveIndicatorDataBatch = async (records, fileName, uploaderUid) => {
    if (USE_MOCK) {
      return mockFirestore.saveIndicatorDataBatch(records, fileName, uploaderUid);
    }
    
    const { getFirestore, writeBatch, doc, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const batch = writeBatch(db);

    // Fetch existing sectors and indicators to map names to IDs
    const sectorsSnap = await getDocs(collection(db, 'sectors'));
    const sectorsList = sectorsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const indicatorsSnap = await getDocs(collection(db, 'indicators'));
    const indicatorsList = indicatorsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    let rowsProcessed = 0;

    for (const rec of records) {
      const sector = sectorsList.find(s => s.name.toLowerCase() === rec.sector.toLowerCase() || s.id === rec.sector.toLowerCase());
      if (!sector) continue;

      let indicator = indicatorsList.find(ind => ind.name.toLowerCase() === rec.indicatorName.toLowerCase() && ind.sectorId === sector.id);

      let indicatorId;
      if (!indicator) {
        // Auto create indicator in batch if not exists
        indicatorId = rec.indicatorName.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30);
        const newIndicatorRef = doc(db, 'indicators', indicatorId);
        batch.set(newIndicatorRef, {
          id: indicatorId,
          name: rec.indicatorName,
          sectorId: sector.id,
          unit: rec.unit || '%',
          target: parseFloat(rec.target) || 0,
          description: 'Criado via importação de arquivo'
        });
      } else {
        indicatorId = indicator.id;
      }

      // Generate a document ID for the metric (e.g. indicatorId_period)
      const dataId = `${indicatorId}_${rec.period}`;
      const dataRef = doc(db, 'indicator_data', dataId);

      batch.set(dataRef, {
        indicatorId,
        sectorId: sector.id,
        value: parseFloat(rec.value),
        period: rec.period,
        uploadedBy: uploaderUid,
        uploadedAt: new Date().toISOString()
      });

      rowsProcessed++;
    }

    // Add upload to history
    const uploadId = 'upload_' + Math.random().toString(36).substr(2, 9);
    const uploadRef = doc(db, 'uploads_history', uploadId);
    const uploadRecord = {
      fileName,
      uploadedBy: uploaderUid,
      uploadedAt: new Date().toISOString(),
      status: 'success',
      rowsProcessed
    };
    batch.set(uploadRef, uploadRecord);

    await batch.commit();
    return { id: uploadId, ...uploadRecord };
  };

export const getRooms = async () => {
    if (USE_MOCK) {
      return mockFirestore.getRooms();
    }
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'rooms'));
    if (snap.empty) {
      const { writeBatch, doc } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const defaults = [
        { id: 'room_1', name: 'Salão 1' },
        { id: 'room_2', name: 'Salão 2' },
        { id: 'room_3', name: 'Salão 3' }
      ];
      defaults.forEach(r => {
        batch.set(doc(db, 'rooms', r.id), r);
      });
      await batch.commit();
      return defaults;
    }
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const createRoom = async (roomData) => {
    if (USE_MOCK) {
      return mockFirestore.createRoom(roomData);
    }
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'rooms'), roomData);
    return { id: docRef.id, ...roomData };
  };

export const updateRoom = async (id, roomData) => {
    if (USE_MOCK) {
      return mockFirestore.updateRoom(id, roomData);
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return updateDoc(doc(db, 'rooms', id), roomData);
  };

export const deleteRoom = async (id) => {
    if (USE_MOCK) {
      return mockFirestore.deleteRoom(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'rooms', id));
  };

export const createSector = async (sectorData) => {
    if (USE_MOCK) {
      return mockFirestore.createSector(sectorData);
    }
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const id = sectorData.name.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 20) + '_' + Math.random().toString(36).substr(2, 4);
    await setDoc(doc(db, 'sectors', id), { id, ...sectorData });
    return { id, ...sectorData };
  };

export const updateSector = async (id, sectorData) => {
    if (USE_MOCK) {
      return mockFirestore.updateSector(id, sectorData);
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return updateDoc(doc(db, 'sectors', id), sectorData);
  };

export const deleteSector = async (id) => {
    if (USE_MOCK) {
      return mockFirestore.deleteSector(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'sectors', id));
  };

export const getAccessTypes = async () => {
    if (USE_MOCK) {
      return mockFirestore.getAccessTypes();
    }
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'access_types'));
    if (snap.empty) {
      const { writeBatch, doc } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const defaults = [
        { id: 'access_1', name: 'Fístula Arteriovenosa' },
        { id: 'access_2', name: 'Cateter Duplo Lúmen' },
        { id: 'access_3', name: 'Prótese' }
      ];
      defaults.forEach(a => {
        batch.set(doc(db, 'access_types', a.id), a);
      });
      await batch.commit();
      return defaults;
    }
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const createAccessType = async (accessData) => {
    if (USE_MOCK) {
      return mockFirestore.createAccessType(accessData);
    }
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'access_types'), accessData);
    return { id: docRef.id, ...accessData };
  };

export const updateAccessType = async (id, accessData) => {
    if (USE_MOCK) {
      return mockFirestore.updateAccessType(id, accessData);
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return updateDoc(doc(db, 'access_types', id), accessData);
  };

export const deleteAccessType = async (id) => {
    if (USE_MOCK) {
      return mockFirestore.deleteAccessType(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'access_types', id));
  };

export const getDialysisFrequencies = async () => {
    if (USE_MOCK) {
      return mockFirestore.getDialysisFrequencies();
    }
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'dialysis_frequencies'));
    if (snap.empty) {
      const { writeBatch, doc } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const defaults = [
        { id: 'freq_sqs', name: 'Segunda, quarta e sexta', days: ['Segunda', 'Quarta', 'Sexta'], weeklyCount: 3, order: 1, active: true },
        { id: 'freq_tqs', name: 'Terça, quinta e sábado', days: ['Terça', 'Quinta', 'Sábado'], weeklyCount: 3, order: 2, active: true },
        { id: 'freq_seg_sab', name: 'Segunda a sabado', days: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], weeklyCount: 6, order: 3, active: true },
        { id: 'freq_seg_qui', name: 'Segunda e quinta', days: ['Segunda', 'Quinta'], weeklyCount: 2, order: 4, active: true },
        { id: 'freq_seg_sex', name: 'Segunda e sexta', days: ['Segunda', 'Sexta'], weeklyCount: 2, order: 5, active: true },
        { id: 'freq_ter_qui', name: 'Terça e quinta', days: ['Terça', 'Quinta'], weeklyCount: 2, order: 6, active: true },
        { id: 'freq_ter_sab', name: 'Terça e sábado', days: ['Terça', 'Sábado'], weeklyCount: 2, order: 7, active: true },
        { id: 'freq_qua', name: 'Quarta', days: ['Quarta'], weeklyCount: 1, order: 8, active: true },
        { id: 'freq_sab', name: 'Sábado', days: ['Sábado'], weeklyCount: 1, order: 9, active: true }
      ];
      defaults.forEach(d => {
        batch.set(doc(db, 'dialysis_frequencies', d.id), d);
      });
      await batch.commit();
      return defaults;
    }
    const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return list.sort((a, b) => (a.order || 99) - (b.order || 99));
  };

export const saveDialysisFrequency = async (frequencyData) => {
    if (USE_MOCK) {
      return frequencyData;
    }
    const { getFirestore, collection, doc, setDoc, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    if (frequencyData.id) {
      const docRef = doc(db, 'dialysis_frequencies', frequencyData.id);
      await setDoc(docRef, frequencyData, { merge: true });
      return frequencyData;
    } else {
      const docRef = await addDoc(collection(db, 'dialysis_frequencies'), frequencyData);
      return { id: docRef.id, ...frequencyData };
    }
  };

export const createDialysisFrequency = async (frequencyData) => {
    if (USE_MOCK) {
      return mockFirestore.createDialysisFrequency(frequencyData);
    }
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'dialysis_frequencies'), frequencyData);
    return { id: docRef.id, ...frequencyData };
  };

export const updateDialysisFrequency = async (id, frequencyData) => {
    if (USE_MOCK) {
      return mockFirestore.updateDialysisFrequency(id, frequencyData);
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return updateDoc(doc(db, 'dialysis_frequencies', id), frequencyData);
  };

export const deleteDialysisFrequency = async (id) => {
    if (USE_MOCK) {
      return mockFirestore.deleteDialysisFrequency(id);
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    return deleteDoc(doc(db, 'dialysis_frequencies', id));
  };

export const getAppointments = async () => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_appointments');
      return data ? JSON.parse(data) : [];
    }
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'appointments'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };

export const createAppointment = async (appointmentData) => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_appointments');
      const list = data ? JSON.parse(data) : [];
      const newApt = { id: 'apt_' + Math.random().toString(36).substr(2, 9), ...appointmentData, createdAt: new Date().toISOString() };
      list.push(newApt);
      localStorage.setItem('sistema_indicadores_appointments', JSON.stringify(list));
      return newApt;
    }
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const docRef = await addDoc(collection(db, 'appointments'), {
      ...appointmentData,
      createdAt: new Date().toISOString()
    });
    return { id: docRef.id, ...appointmentData };
  };

export const updateAppointment = async (id, appointmentData) => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_appointments');
      let list = data ? JSON.parse(data) : [];
      list = list.map(item => item.id === id ? { ...item, ...appointmentData, updatedAt: new Date().toISOString() } : item);
      localStorage.setItem('sistema_indicadores_appointments', JSON.stringify(list));
      return { id, ...appointmentData };
    }
    const { getFirestore, doc, updateDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await updateDoc(doc(db, 'appointments', id), {
      ...appointmentData,
      updatedAt: new Date().toISOString()
    });
    return { id, ...appointmentData };
  };

export const deleteAppointment = async (id) => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_appointments');
      let list = data ? JSON.parse(data) : [];
      list = list.filter(item => item.id !== id);
      localStorage.setItem('sistema_indicadores_appointments', JSON.stringify(list));
      return true;
    }
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'appointments', id));
    return true;
  };

// ==========================================
// 👨‍⚕️ DOCTOR SCHEDULES (Grade & Cotas)
// ==========================================
export const getDoctorSchedules = async () => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_doctor_schedules');
      return data ? JSON.parse(data) : [];
    }
    try {
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'doctor_schedules'));
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (err) {
      console.warn('Fallback para local doctor_schedules:', err);
      const data = localStorage.getItem('sistema_indicadores_doctor_schedules');
      return data ? JSON.parse(data) : [];
    }
  };

export const saveDoctorSchedule = async (doctorId, scheduleData) => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_doctor_schedules');
      let list = data ? JSON.parse(data) : [];
      const existingIdx = list.findIndex(s => s.doctorId === doctorId);
      const updated = { id: `sched_${doctorId}`, doctorId, ...scheduleData, updatedAt: new Date().toISOString() };
      if (existingIdx >= 0) {
        list[existingIdx] = updated;
      } else {
        list.push(updated);
      }
      localStorage.setItem('sistema_indicadores_doctor_schedules', JSON.stringify(list));
      return updated;
    }
    try {
      const { getFirestore, doc, setDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      const docRef = doc(db, 'doctor_schedules', `sched_${doctorId}`);
      const payload = {
        doctorId,
        ...scheduleData,
        updatedAt: new Date().toISOString()
      };
      await setDoc(docRef, payload, { merge: true });
      return { id: `sched_${doctorId}`, ...payload };
    } catch (err) {
      console.error('Erro salvando doctor_schedules no Firestore, fallback local:', err);
      const data = localStorage.getItem('sistema_indicadores_doctor_schedules');
      let list = data ? JSON.parse(data) : [];
      const existingIdx = list.findIndex(s => s.doctorId === doctorId);
      const updated = { id: `sched_${doctorId}`, doctorId, ...scheduleData, updatedAt: new Date().toISOString() };
      if (existingIdx >= 0) list[existingIdx] = updated;
      else list.push(updated);
      localStorage.setItem('sistema_indicadores_doctor_schedules', JSON.stringify(list));
      return updated;
    }
  };

// ==========================================
// 🔒 SCHEDULE BLOCKS (Bloqueio de Agenda)
// ==========================================
export const getScheduleBlocks = async () => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_schedule_blocks');
      return data ? JSON.parse(data) : [];
    }
    try {
      const { getFirestore, collection, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);
      const snap = await getDocs(collection(db, 'schedule_blocks'));
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (err) {
      console.warn('Fallback para local schedule_blocks:', err);
      const data = localStorage.getItem('sistema_indicadores_schedule_blocks');
      return data ? JSON.parse(data) : [];
    }
  };

export const createScheduleBlock = async (blockData) => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_schedule_blocks');
      const list = data ? JSON.parse(data) : [];
      const newBlock = { id: 'block_' + Math.random().toString(36).substr(2, 9), ...blockData, createdAt: new Date().toISOString() };
      list.push(newBlock);
      localStorage.setItem('sistema_indicadores_schedule_blocks', JSON.stringify(list));
      return newBlock;
    }
    try {
      const { getFirestore, collection, addDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      const docRef = await addDoc(collection(db, 'schedule_blocks'), {
        ...blockData,
        createdAt: new Date().toISOString()
      });
      return { id: docRef.id, ...blockData };
    } catch (err) {
      console.error('Erro ao criar schedule_block no Firestore, fallback local:', err);
      const data = localStorage.getItem('sistema_indicadores_schedule_blocks');
      const list = data ? JSON.parse(data) : [];
      const newBlock = { id: 'block_' + Math.random().toString(36).substr(2, 9), ...blockData, createdAt: new Date().toISOString() };
      list.push(newBlock);
      localStorage.setItem('sistema_indicadores_schedule_blocks', JSON.stringify(list));
      return newBlock;
    }
  };

export const deleteScheduleBlock = async (id) => {
    if (USE_MOCK) {
      const data = localStorage.getItem('sistema_indicadores_schedule_blocks');
      let list = data ? JSON.parse(data) : [];
      list = list.filter(item => item.id !== id);
      localStorage.setItem('sistema_indicadores_schedule_blocks', JSON.stringify(list));
      return true;
    }
    try {
      const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await deleteDoc(doc(db, 'schedule_blocks', id));
      return true;
    } catch (err) {
      console.error('Erro ao deletar schedule_block no Firestore, fallback local:', err);
      const data = localStorage.getItem('sistema_indicadores_schedule_blocks');
      let list = data ? JSON.parse(data) : [];
      list = list.filter(item => item.id !== id);
      localStorage.setItem('sistema_indicadores_schedule_blocks', JSON.stringify(list));
      return true;
    }
  };

// ==========================================
// 🗓️ RESET ÚNICO E CONFIGURAÇÃO OFICIAL DE AGENDAS (v5.0.66)
// ==========================================
const CALENDAR_SCHEDULE_SPECS = [
  {
    uid: 'doc-isabela-uid',
    name: 'Isabela',
    email: 'isabela@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 20,
    defaultRoom: 'Consultório 1',
    availableDays: [1],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: true, morningStart: '11:00', morningEnd: '13:40', afternoonStart: '', afternoonEnd: '', recurrence: 'weekly' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '4': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-joao-pedro-uid',
    name: 'João Pedro',
    email: 'joao.pedro@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 2',
    availableDays: [1, 3],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: true, morningStart: '', morningEnd: '', afternoonStart: '13:00', afternoonEnd: '16:00', recurrence: 'weekly' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: true, morningStart: '', morningEnd: '', afternoonStart: '13:00', afternoonEnd: '16:00', recurrence: 'weekly' },
      '4': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-felipe-calvo-uid',
    name: 'Felipe Calvo',
    email: 'felipe.calvo@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 3',
    availableDays: [1, 3],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: true, morningStart: '10:00', morningEnd: '13:00', afternoonStart: '', afternoonEnd: '', recurrence: 'weekly' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: true, morningStart: '10:00', morningEnd: '13:00', afternoonStart: '', afternoonEnd: '', recurrence: 'weekly' },
      '4': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-danrley-uid',
    name: 'Danrley',
    email: 'danrley@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 20,
    defaultRoom: 'Consultório 1',
    availableDays: [3],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: true, morningStart: '11:00', morningEnd: '13:20', afternoonStart: '', afternoonEnd: '', recurrence: 'weekly' },
      '4': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-raquel-uid',
    name: 'Raquel',
    email: 'raquel@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 1',
    availableDays: [4],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '4': { active: true, morningStart: '07:30', morningEnd: '11:30', afternoonStart: '', afternoonEnd: '', recurrence: 'weekly' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-maria-tereza-uid',
    name: 'Maria Tereza',
    email: 'maria.tereza@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 2',
    availableDays: [4],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '4': { active: true, morningStart: '07:00', morningEnd: '10:30', afternoonStart: '', afternoonEnd: '', recurrence: 'weekly' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-vitoria-baldaia-uid',
    name: 'Vitoria Baldaia',
    email: 'vitoria.baldaia@nexaclinic.com.br',
    specialty: 'Psicologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 4',
    availableDays: [4],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '4': { active: true, morningStart: '', morningEnd: '', afternoonStart: '13:00', afternoonEnd: '15:30', recurrence: 'weekly' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-giullia-hanna-uid',
    name: 'Giullia Hanna',
    email: 'giullia.hanna@nexaclinic.com.br',
    specialty: 'Psicologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 4',
    availableDays: [5],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '4': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '5': { active: true, morningStart: '08:00', morningEnd: '10:30', afternoonStart: '', afternoonEnd: '', recurrence: 'weekly' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-luis-henrique-uid',
    name: 'Luis Henrique',
    email: 'luis.henrique@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 1',
    availableDays: [5],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '2': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '3': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '4': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '5': { active: true, morningStart: '', morningEnd: '', afternoonStart: '13:00', afternoonEnd: '18:00', recurrence: 'first_two_of_month' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  },
  {
    uid: 'doc-camila-duque-uid',
    name: 'Camila Duque',
    email: 'camila.duque@nexaclinic.com.br',
    specialty: 'Nefrologia',
    slotDuration: 30,
    defaultRoom: 'Consultório 2',
    availableDays: [2],
    dayConfig: {
      '0': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '1': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '2': { active: true, morningStart: '07:00', morningEnd: '10:30', afternoonStart: '', afternoonEnd: '', recurrence: 'biweekly', biweeklyAnchorDate: '2026-12-01' },
      '3': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '4': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '5': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' },
      '6': { active: false, morningStart: '', morningEnd: '', afternoonStart: '', afternoonEnd: '' }
    }
  }
];

export const syncCalendarResetAndSetupV1 = async () => {
  if (USE_MOCK) return { alreadySynced: true };
  try {
    const { getFirestore, collection, doc, getDoc, getDocs, setDoc, writeBatch } = await import('firebase/firestore');
    const db = getFirestore(app);
    const sentinelRef = doc(db, 'settings', 'calendar_reset_v1');
    const sentinelSnap = await getDoc(sentinelRef);
    if (sentinelSnap.exists()) {
      return { alreadySynced: true };
    }

    // 1. Limpar caches locais antigos
    try {
      localStorage.removeItem('sistema_indicadores_appointments');
      localStorage.removeItem('sistema_indicadores_doctor_schedules');
      localStorage.removeItem('sistema_indicadores_schedule_blocks');
    } catch (_) {}

    // 2. Excluir todas as consultas, configurações de agendas e bloqueios
    const deleteAllFromCollection = async (colName) => {
      const snap = await getDocs(collection(db, colName));
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 400) {
        const batch = writeBatch(db);
        docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
      return docs.length;
    };

    const [delApts, delScheds, delBlocks] = await Promise.all([
      deleteAllFromCollection('appointments'),
      deleteAllFromCollection('doctor_schedules'),
      deleteAllFromCollection('schedule_blocks')
    ]);

    // 3. Verificar profissionais existentes na coleção 'users' e cadastrar os faltantes
    const usersSnap = await getDocs(collection(db, 'users'));
    const existingUsers = usersSnap.docs.map(d => ({ uid: d.id, ...d.data() }));
    const norm = (str) => String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    for (const spec of CALENDAR_SCHEDULE_SPECS) {
      const targetNorm = norm(spec.name);
      const matchedUser = existingUsers.find(u => {
        const uNorm = norm(u.name);
        return uNorm === targetNorm || uNorm.includes(targetNorm) || targetNorm.includes(uNorm);
      });

      const doctorUid = matchedUser ? matchedUser.uid : spec.uid;
      const isPsych = spec.specialty === 'Psicologia';
      const userPayload = {
        uid: doctorUid,
        name: spec.name,
        email: matchedUser?.email || spec.email,
        role: matchedUser?.role === 'admin' ? 'admin' : 'doctor',
        specialty: spec.specialty,
        status: 'active',
        primaryUnit: matchedUser?.primaryUnit || 'betim',
        allowedUnits: matchedUser?.allowedUnits || ['all', 'betim', 'taguatinga'],
        allowedSectors: isPsych ? ['psicologia', 'consultorio'] : ['medica', 'consultorio'],
        updatedAt: new Date().toISOString()
      };

      // Tenta cadastrar/atualizar em users (requer permissão admin se for outro uid)
      try {
        await setDoc(doc(db, 'users', doctorUid), userPayload, { merge: true });
      } catch (uErr) {
        console.warn(`Aviso ao atualizar usuário ${spec.name}:`, uErr.message);
      }

      // 4. Gravar configuração oficial da agenda do profissional em doctor_schedules
      await setDoc(doc(db, 'doctor_schedules', `sched_${doctorUid}`), {
        doctorId: doctorUid,
        doctorName: spec.name,
        specialty: spec.specialty,
        slotDuration: spec.slotDuration,
        defaultRoom: spec.defaultRoom,
        monthlyFirstConsultLimit: 40,
        monthlyReturnLimit: 60,
        monthlyProcedureLimit: 20,
        maxEncaixesPerDay: 2,
        availableDays: spec.availableDays,
        dayConfig: spec.dayConfig,
        unitId: 'all',
        updatedAt: new Date().toISOString()
      });
    }

    // 5. Marcar sentinela para executar apenas uma vez
    await setDoc(sentinelRef, {
      completedAt: new Date().toISOString(),
      deletedAppointments: delApts,
      deletedSchedules: delScheds,
      deletedBlocks: delBlocks,
      configuredDoctors: CALENDAR_SCHEDULE_SPECS.length
    });

    return {
      alreadySynced: false,
      deletedAppointments: delApts,
      deletedSchedules: delScheds,
      deletedBlocks: delBlocks,
      configuredDoctors: CALENDAR_SCHEDULE_SPECS.length
    };
  } catch (err) {
    console.warn('Erro no reset/setup de agendas do Calendar:', err);
    return { error: err.message };
  }
};

export const syncCalendarDedupAndSetupV2 = async () => {
  if (USE_MOCK) return { alreadySynced: true };
  try {
    const { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);

    const sentinelRef = doc(db, 'settings', 'calendar_dedup_v2');
    const sentinelSnap = await getDoc(sentinelRef);
    if (sentinelSnap.exists()) {
      return { alreadySynced: true };
    }

    const norm = (str) => String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const stripTitle = (str) => norm(str).replace(/^(dr\.?|dra\.?|psi\.?|psicolog[oa]\.?|prof\.?)\s+/i, '').trim();

    const usersSnap = await getDocs(collection(db, 'users'));
    const allUsers = usersSnap.docs.map(d => ({ docId: d.id, uid: d.data().uid || d.id, ...d.data() }));

    const canonicalMap = new Map(); // spec.uid -> canonicalUid
    const duplicateUserIds = new Set();
    const idRemap = new Map(); // oldUid -> canonicalUid

    for (const spec of CALENDAR_SCHEDULE_SPECS) {
      const specNorm = stripTitle(spec.name);
      const matches = allUsers.filter(u => {
        if ((u.email || '').toLowerCase() === 'admin@clinica.com') return false;
        const uStrip = stripTitle(u.name);
        if (!uStrip) return false;
        return uStrip === specNorm || uStrip.includes(specNorm) || specNorm.includes(uStrip);
      });

      // Priorizar cadastro real pré-existente (não gerado com prefixo doc-)
      const realMatches = matches.filter(u => !String(u.docId).startsWith('doc-') && !String(u.uid).startsWith('doc-'));
      const canonical = realMatches[0] || matches[0] || null;
      const canonicalUid = canonical ? canonical.uid : spec.uid;
      canonicalMap.set(spec.uid, canonicalUid);

      // Marcar duplicados gerados (doc-*-uid) ou extras para remoção
      for (const m of matches) {
        if (m.docId !== canonicalUid && m.uid !== canonicalUid) {
          idRemap.set(m.uid, canonicalUid);
          idRemap.set(m.docId, canonicalUid);
          if (String(m.docId).startsWith('doc-') || String(m.uid).startsWith('doc-')) {
            duplicateUserIds.add(m.docId);
          }
        }
      }

      const isPsych = spec.specialty === 'Psicologia';
      const userPayload = {
        uid: canonicalUid,
        name: canonical?.name || spec.name,
        email: canonical?.email || spec.email,
        role: canonical?.role || 'doctor',
        specialty: spec.specialty,
        status: 'active',
        primaryUnit: canonical?.primaryUnit || 'betim',
        allowedUnits: canonical?.allowedUnits || ['all', 'betim', 'taguatinga'],
        allowedSectors: Array.from(new Set([...(canonical?.allowedSectors || []), ...(isPsych ? ['psicologia', 'consultorio'] : ['medica', 'consultorio'])])),
        updatedAt: new Date().toISOString()
      };

      try {
        await setDoc(doc(db, 'users', canonicalUid), userPayload, { merge: true });
      } catch (uErr) {
        console.warn(`Aviso ao atualizar usuário canônico ${spec.name}:`, uErr.message);
      }

      await setDoc(doc(db, 'doctor_schedules', `sched_${canonicalUid}`), {
        doctorId: canonicalUid,
        doctorName: canonical?.name || spec.name,
        specialty: spec.specialty,
        slotDuration: spec.slotDuration,
        defaultRoom: spec.defaultRoom,
        monthlyFirstConsultLimit: 40,
        monthlyReturnLimit: 60,
        monthlyProcedureLimit: 20,
        maxEncaixesPerDay: 2,
        availableDays: spec.availableDays,
        dayConfig: spec.dayConfig,
        unitId: 'all',
        updatedAt: new Date().toISOString()
      });
    }

    // Remover usuários duplicados gerados (doc-*-uid)
    let deletedDupUsers = 0;
    for (const dupId of duplicateUserIds) {
      try {
        await deleteDoc(doc(db, 'users', dupId));
        deletedDupUsers++;
      } catch (err) {
        console.warn(`Aviso ao remover usuário duplicado ${dupId}:`, err.message);
      }
    }

    // Limpar agendas órfãs/duplicadas e agenda do admin@clinica.com
    const validDoctorIds = new Set(canonicalMap.values());
    const adminIds = new Set(
      allUsers.filter(u => (u.email || '').toLowerCase() === 'admin@clinica.com').map(u => u.uid)
    );

    const schedSnap = await getDocs(collection(db, 'doctor_schedules'));
    let deletedDupScheds = 0;
    for (const sDoc of schedSnap.docs) {
      const sData = sDoc.data();
      const sDoctorId = sData.doctorId || sDoc.id.replace(/^sched_/, '');
      if (!validDoctorIds.has(sDoctorId) || adminIds.has(sDoctorId) || duplicateUserIds.has(sDoctorId)) {
        try {
          await deleteDoc(doc(db, 'doctor_schedules', sDoc.id));
          deletedDupScheds++;
        } catch (err) {
          console.warn(`Aviso ao remover agenda duplicada ${sDoc.id}:`, err.message);
        }
      }
    }

    // Remapear eventuais agendamentos que apontavam para o ID duplicado
    if (idRemap.size > 0) {
      const aptSnap = await getDocs(collection(db, 'appointments'));
      for (const aDoc of aptSnap.docs) {
        const aData = aDoc.data();
        if (idRemap.has(aData.doctorId)) {
          const newId = idRemap.get(aData.doctorId);
          await setDoc(doc(db, 'appointments', aDoc.id), { doctorId: newId }, { merge: true });
        }
      }
    }

    await setDoc(sentinelRef, {
      completedAt: new Date().toISOString(),
      deletedDupUsers,
      deletedDupScheds,
      canonicalDoctors: validDoctorIds.size
    });

    return {
      alreadySynced: false,
      deletedDupUsers,
      deletedDupScheds,
      canonicalDoctors: validDoctorIds.size
    };
  } catch (err) {
    console.warn('Erro na deduplicação de agendas do Calendar:', err);
    return { error: err.message };
  }
};

let _fullProfResetV3Promise = null;

export const syncFullProfessionalResetV3 = async () => {
  if (USE_MOCK) return { alreadySynced: true };
  if (_fullProfResetV3Promise) return _fullProfResetV3Promise;

  _fullProfResetV3Promise = (async () => {
    try {
      const { getFirestore, collection, getDocs, doc, getDoc, setDoc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);

      const sentinelRef = doc(db, 'settings', 'full_prof_reset_v3');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists()) {
        return { alreadySynced: true };
      }

      const isFrancielly = (...vals) =>
        vals.some(v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('francielly'));

      // 1. Identificar usuários em `users` que são profissionais médicos/psicólogos (preservando Dra. Francielly e demais setores/admin)
      const usersSnap = await getDocs(collection(db, 'users'));
      const franciellyIds = new Set();
      const nonMedicalRoles = new Set(['admin', 'ti', 'reception', 'finance', 'hr', 'nursing', 'nurse', 'nutrition', 'physio', 'pharmacy', 'stock', 'maintenance', 'sesmt', 'purchasing', 'billing', 'audit', 'quality']);
      const nonMedicalSectors = new Set(['admin', 'ti', 'enfermagem', 'recepcao', 'financeiro', 'rh', 'nutricao', 'fisioterapia', 'farmacia', 'estoque', 'manutencao', 'sesmt', 'compras', 'faturamento', 'qualidade']);

      let deletedUsers = 0;
      for (const uDoc of usersSnap.docs) {
        const u = uDoc.data();
        const uid = u.uid || uDoc.id;
        const email = String(u.email || '').toLowerCase().trim();
        const role = String(u.role || '').toLowerCase().trim();
        const sectors = Array.isArray(u.allowedSectors) ? u.allowedSectors : [];

        if (isFrancielly(u.name, u.email, uid, uDoc.id)) {
          franciellyIds.add(uid);
          franciellyIds.add(uDoc.id);
          continue;
        }
        if (email === 'admin@clinica.com' || role === 'admin' || role === 'ti') {
          continue;
        }

        const hasNonMedSector = sectors.some(s => nonMedicalSectors.has(String(s).toLowerCase()));
        const isGeneratedOrMed =
          String(uDoc.id).startsWith('doc-') ||
          String(uid).startsWith('doc-') ||
          email.endsWith('@nexaclinic.com.br') ||
          role === 'doctor' ||
          role === 'professional' ||
          role === 'clinical' ||
          (!nonMedicalRoles.has(role) && !hasNonMedSector && (
            sectors.includes('medica') ||
            sectors.includes('psicologia') ||
            /nefro|psico|cirurg|medic|vascular/i.test(String(u.specialty || ''))
          ));

        if (isGeneratedOrMed) {
          try {
            await deleteDoc(doc(db, 'users', uDoc.id));
            deletedUsers++;
          } catch (err) {
            console.warn(`Aviso ao excluir usuário médico ${uDoc.id}:`, err.message);
          }
        }
      }

      // 2. Excluir todos os profissionais em `medical_doctors` (exceto Dra. Francielly)
      const medSnap = await getDocs(collection(db, 'medical_doctors'));
      let deletedMedicalDoctors = 0;
      for (const mDoc of medSnap.docs) {
        const m = mDoc.data();
        if (isFrancielly(m.name, m.email, mDoc.id) || franciellyIds.has(mDoc.id)) {
          franciellyIds.add(mDoc.id);
          continue;
        }
        try {
          await deleteDoc(doc(db, 'medical_doctors', mDoc.id));
          deletedMedicalDoctors++;
        } catch (err) {
          console.warn(`Aviso ao excluir medical_doctor ${mDoc.id}:`, err.message);
        }
      }

      // 3. Excluir todas as grades em `doctor_schedules` (exceto Dra. Francielly)
      const docSchedSnap = await getDocs(collection(db, 'doctor_schedules'));
      let deletedDoctorSchedules = 0;
      for (const sDoc of docSchedSnap.docs) {
        const s = sDoc.data();
        const sDocId = s.doctorId || sDoc.id.replace(/^sched_/, '');
        if (isFrancielly(s.doctorName, sDocId, sDoc.id) || franciellyIds.has(sDocId)) {
          continue;
        }
        try {
          await deleteDoc(doc(db, 'doctor_schedules', sDoc.id));
          deletedDoctorSchedules++;
        } catch (err) {
          console.warn(`Aviso ao excluir doctor_schedule ${sDoc.id}:`, err.message);
        }
      }

      // 4. Excluir escalas de plantão em `medical_schedules` (exceto Dra. Francielly)
      const medSchedSnap = await getDocs(collection(db, 'medical_schedules'));
      let deletedMedicalSchedules = 0;
      for (const msDoc of medSchedSnap.docs) {
        const ms = msDoc.data();
        if (isFrancielly(ms.doctorName, ms.doctorId) || franciellyIds.has(ms.doctorId)) {
          continue;
        }
        try {
          await deleteDoc(doc(db, 'medical_schedules', msDoc.id));
          deletedMedicalSchedules++;
        } catch (err) {
          console.warn(`Aviso ao excluir medical_schedule ${msDoc.id}:`, err.message);
        }
      }

      // 5. Excluir bloqueios em `schedule_blocks` (exceto Dra. Francielly)
      const blockSnap = await getDocs(collection(db, 'schedule_blocks'));
      let deletedBlocks = 0;
      for (const bDoc of blockSnap.docs) {
        const b = bDoc.data();
        if (isFrancielly(b.doctorName, b.doctorId) || franciellyIds.has(b.doctorId)) {
          continue;
        }
        try {
          await deleteDoc(doc(db, 'schedule_blocks', bDoc.id));
          deletedBlocks++;
        } catch (err) {
          console.warn(`Aviso ao excluir bloqueio ${bDoc.id}:`, err.message);
        }
      }

      // 6. Excluir agendamentos em `appointments` (exceto Dra. Francielly)
      const aptSnap = await getDocs(collection(db, 'appointments'));
      let deletedAppointments = 0;
      for (const aDoc of aptSnap.docs) {
        const a = aDoc.data();
        if (isFrancielly(a.doctorName, a.doctorId) || franciellyIds.has(a.doctorId)) {
          continue;
        }
        try {
          await deleteDoc(doc(db, 'appointments', aDoc.id));
          deletedAppointments++;
        } catch (err) {
          console.warn(`Aviso ao excluir agendamento ${aDoc.id}:`, err.message);
        }
      }

      // 7. Criar os 10 profissionais como Usuário (`users`), Profissional (`medical_doctors`) e Grade (`doctor_schedules`)
      const nowIso = new Date().toISOString();
      for (const spec of CALENDAR_SCHEDULE_SPECS) {
        const isPsych = spec.specialty === 'Psicologia';

        try {
          await setDoc(doc(db, 'users', spec.uid), {
            uid: spec.uid,
            name: spec.name,
            email: spec.email,
            role: 'doctor',
            specialty: spec.specialty,
            status: 'active',
            primaryUnit: 'betim',
            allowedUnits: ['all', 'betim', 'taguatinga'],
            allowedSectors: isPsych ? ['psicologia', 'consultorio'] : ['medica', 'consultorio'],
            createdAt: nowIso,
            updatedAt: nowIso
          });
        } catch (uErr) {
          console.warn(`Aviso ao criar usuário ${spec.name}:`, uErr.message);
        }

        try {
          await setDoc(doc(db, 'medical_doctors', spec.uid), {
            name: spec.name,
            crm: '',
            specialty: spec.specialty,
            cpf: '',
            susCard: '',
            email: spec.email,
            phone: '',
            contractType: 'PJ',
            pixKey: '',
            bank: '',
            active: true,
            createdAt: nowIso,
            updatedAt: nowIso
          });
        } catch (mErr) {
          console.warn(`Aviso ao criar profissional ${spec.name}:`, mErr.message);
        }

        try {
          await setDoc(doc(db, 'doctor_schedules', `sched_${spec.uid}`), {
            doctorId: spec.uid,
            doctorName: spec.name,
            specialty: spec.specialty,
            slotDuration: spec.slotDuration,
            defaultRoom: spec.defaultRoom,
            monthlyFirstConsultLimit: 40,
            monthlyReturnLimit: 60,
            monthlyProcedureLimit: 20,
            maxEncaixesPerDay: 2,
            availableDays: spec.availableDays,
            dayConfig: spec.dayConfig,
            unitId: 'all',
            updatedAt: nowIso
          });
        } catch (sErr) {
          console.warn(`Aviso ao criar grade ${spec.name}:`, sErr.message);
        }
      }

      await setDoc(sentinelRef, {
        completedAt: nowIso,
        deletedUsers,
        deletedMedicalDoctors,
        deletedDoctorSchedules,
        deletedMedicalSchedules,
        deletedBlocks,
        deletedAppointments,
        preservedFranciellyIds: Array.from(franciellyIds),
        createdProfessionals: CALENDAR_SCHEDULE_SPECS.length
      });

      return {
        alreadySynced: false,
        deletedUsers,
        deletedMedicalDoctors,
        deletedDoctorSchedules,
        deletedMedicalSchedules,
        deletedBlocks,
        deletedAppointments,
        createdProfessionals: CALENDAR_SCHEDULE_SPECS.length
      };
    } catch (err) {
      console.warn('Erro no reset completo de profissionais v3:', err);
      return { error: err.message };
    } finally {
      _fullProfResetV3Promise = null;
    }
  })();

  return _fullProfResetV3Promise;
};

let _exactGradesV4Promise = null;
export const syncCalendarExactGradesV4 = async () => {
  if (USE_MOCK) return { alreadySynced: true };
  if (_exactGradesV4Promise) return _exactGradesV4Promise;

  _exactGradesV4Promise = (async () => {
    try {
      const { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      const sentinelRef = doc(db, 'settings', 'calendar_exact_grades_v4');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists()) {
        return { alreadySynced: true };
      }

      const normName = (v) =>
        (v || '')
          .toString()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\b(dra?|psi|psicologia)\b\.?/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      const usersSnap = await getDocs(collection(db, 'users'));
      const allUsers = usersSnap.docs.map((uDoc) => ({
        docId: uDoc.id,
        ...uDoc.data()
      }));

      const validScheduleIds = new Set();
      const nowIso = new Date().toISOString();
      const syncedProfessionals = [];

      for (const spec of CALENDAR_SCHEDULE_SPECS) {
        const specNorm = normName(spec.name);
        const specEmail = (spec.email || '').toLowerCase();

        // Encontra o usuário correspondente atual (mesmo que o UID tenha mudado ao editar login/email no .CONFIG)
        const candidates = allUsers.filter((u) => {
          const uid = u.uid || u.docId;
          if (uid === spec.uid || u.docId === spec.uid) return true;
          if ((u.email || '').toLowerCase() === specEmail) return true;
          const uNorm = normName(u.name || u.displayName);
          return uNorm === specNorm || (uNorm && (uNorm.includes(specNorm) || specNorm.includes(uNorm)));
        });

        // Prefere usuário ativo com UID real (sem prefixo 'doc-') se existir mais de um registro
        const preferred =
          candidates.find((c) => c.status !== 'inactive' && !(c.uid || c.docId).startsWith('doc-')) ||
          candidates.find((c) => c.status !== 'inactive') ||
          candidates[0];

        const canonicalUid = preferred ? (preferred.uid || preferred.docId) : spec.uid;
        const canonicalName = preferred?.name || spec.name;
        const schedDocId = `sched_${canonicalUid}`;
        validScheduleIds.add(schedDocId);

        await setDoc(doc(db, 'doctor_schedules', schedDocId), {
          doctorId: canonicalUid,
          doctorName: canonicalName,
          specialty: spec.specialty,
          slotDuration: spec.slotDuration,
          defaultRoom: spec.defaultRoom,
          monthlyFirstConsultLimit: 40,
          monthlyReturnLimit: 60,
          monthlyProcedureLimit: 20,
          maxEncaixesPerDay: 2,
          availableDays: spec.availableDays,
          dayConfig: spec.dayConfig,
          unitId: 'all',
          yearlyConfigs: {},
          updatedAt: nowIso
        });

        syncedProfessionals.push({ uid: canonicalUid, name: canonicalName });
      }

      // Limpa todas as grades de quaisquer outros profissionais (incluindo Dra. Francielly e IDs antigos/órfãos)
      const schedSnap = await getDocs(collection(db, 'doctor_schedules'));
      let clearedSchedules = 0;
      for (const sDoc of schedSnap.docs) {
        if (validScheduleIds.has(sDoc.id)) continue;
        try {
          await deleteDoc(doc(db, 'doctor_schedules', sDoc.id));
          clearedSchedules++;
        } catch (delErr) {
          console.warn(`Aviso ao limpar grade ${sDoc.id}:`, delErr.message);
        }
      }

      await setDoc(sentinelRef, {
        completedAt: nowIso,
        syncedProfessionals,
        clearedSchedules
      });

      return {
        alreadySynced: false,
        syncedCount: syncedProfessionals.length,
        clearedSchedules
      };
    } catch (err) {
      console.warn('Erro ao sincronizar grades exatas v4:', err);
      return { error: err.message };
    } finally {
      _exactGradesV4Promise = null;
    }
  })();

  return _exactGradesV4Promise;
};



