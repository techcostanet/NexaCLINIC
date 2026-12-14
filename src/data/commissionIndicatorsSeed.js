/**
 * Definições oficiais e série histórica importada (JAN–OUT/2026) dos 5 indicadores
 * assistenciais sob responsabilidade das Comissões e Responsável Técnica (.COMMISSIONS -> .INDEX).
 */

export const COMMISSION_INDICATOR_IDS = [
  'taxa_infeccao_cateter',
  'taxa_internacoes_intercorrencia_hd',
  'percentual_dialise_peritoneal',
  'taxa_uso_cateter_longo_prazo',
  'qualidade_ktv'
];

export const COMMISSION_INDICATORS_DEFS = [
  {
    id: 'taxa_infeccao_cateter',
    name: 'Taxa de Infecção do Acesso Vascular (Cateter)',
    sectorId: 'commissions',
    unit: '%',
    target: 11.8,
    lowerIsBetter: true,
    targetOperator: '≤',
    metaLabel: 'Quanto menor melhor (série histórica • média 11,78%)',
    frequency: 'Mensal',
    source: 'Dialsist e planilhas comissão',
    responsible: 'Comissão e Responsável Técnica da Clínica de Nefrologia',
    objective: 'Incidência de infecção do acesso vascular associado ao cateter.',
    formula: 'Nº de pacientes com cateter infectado no mês / nº de pacientes em HD usando cateter no mesmo período × 100',
    numeratorLabel: 'Cateter infectado',
    denominatorLabel: 'Em HD com cateter',
    autoFromCommissions: true,
    description: 'Fórmula: Nº de pacientes com cateter infectado no mês / nº de pacientes em HD usando cateter no mesmo período × 100. Meta: quanto menor melhor (série histórica).'
  },
  {
    id: 'taxa_internacoes_intercorrencia_hd',
    name: 'Taxa de Hospitalização por Intercorrência Clínica (HD)',
    sectorId: 'commissions',
    unit: '%',
    target: 2.0,
    lowerIsBetter: true,
    targetOperator: '≤',
    metaLabel: 'Quanto menor melhor (série histórica)',
    frequency: 'Mensal',
    source: 'Dialsist',
    responsible: 'Comissão e Responsável Técnica da Clínica de Nefrologia',
    objective: 'Incidência de internação de pacientes dialíticos por intercorrência clínica.',
    formula: 'Nº de pacientes internados por intercorrência clínica em hemodiálise / Nº total de pacientes em tratamento por hemodiálise × 100',
    numeratorLabel: 'Internados (intercorrência)',
    denominatorLabel: 'Total em HD',
    autoFromCommissions: true,
    description: 'Fórmula: Nº de pacientes internados por intercorrência clínica em hemodiálise / Nº total de pacientes em tratamento por hemodiálise × 100. Meta: quanto menor melhor (série histórica).'
  },
  {
    id: 'percentual_dialise_peritoneal',
    name: 'Percentual de Pacientes em Diálise Peritoneal',
    sectorId: 'commissions',
    unit: '%',
    target: 15.0,
    lowerIsBetter: false,
    targetOperator: '>',
    metaLabel: '> 15%',
    frequency: 'Mensal',
    source: 'Sistema Dialsist',
    responsible: 'Comissões e Responsável Técnica da Clínica de Nefrologia',
    objective: 'Incentivar a entrada de pacientes na modalidade diálise peritoneal em comparação com hemodiálise.',
    formula: 'Nº de pacientes em DP / nº total de pacientes em HD × 100',
    numeratorLabel: 'Pacientes em DP',
    denominatorLabel: 'Pacientes em HD',
    autoFromCommissions: false,
    description: 'Fórmula: Nº de pacientes em DP / nº total de pacientes em HD × 100. Meta institucional: > 15%.'
  },
  {
    id: 'taxa_uso_cateter_longo_prazo',
    name: 'Proporção em HD com Cateter Curta Duração > 3 Meses',
    sectorId: 'commissions',
    unit: '%',
    target: 10.0,
    lowerIsBetter: true,
    targetOperator: '<',
    metaLabel: '< 10%',
    frequency: 'Quadrimestral',
    source: 'Planilha de Controle de CDL e Permcath',
    responsible: 'Comissões e Responsável Técnica da Clínica de Nefrologia',
    objective: 'Avaliar a proporção de pacientes que permanecem realizando hemodiálise por cateter após o período de três meses da primeira sessão de hemodiálise.',
    formula: 'Nº total de pacientes que permanecem utilizando cateter por 3 meses após início de hemodiálise / nº total pacientes em hemodiálise × 100',
    numeratorLabel: 'CDL > 3 meses',
    denominatorLabel: 'Total em HD',
    autoFromCommissions: true,
    description: 'Fórmula: Nº total de pacientes que permanecem utilizando cateter por 3 meses após início de hemodiálise / nº total pacientes em hemodiálise × 100. Meta institucional: < 10%.'
  },
  {
    id: 'qualidade_ktv',
    name: 'Proporção em HD com Kt/V ≥ 1,2',
    sectorId: 'commissions',
    unit: '%',
    target: 70.0,
    lowerIsBetter: false,
    targetOperator: '≥',
    metaLabel: '≥ 70%',
    frequency: 'Mensal',
    source: 'Sistema Dialsist',
    responsible: 'Comissão e Responsável Técnica da Clínica de Nefrologia',
    objective: 'Avaliar a eficiência da sessão de hemodiálise.',
    formula: 'Nº de pacientes com Kt/V mensal acima de 1,2 / nº total de pacientes em hemodiálise × 100',
    numeratorLabel: 'Pacientes Kt/V ≥ 1,2',
    denominatorLabel: 'Total em HD',
    autoFromCommissions: false,
    description: 'Fórmula: Nº de pacientes com Kt/V mensal acima de 1,2 / nº total de pacientes em hemodiálise × 100. Meta institucional: ≥ 70%.'
  }
];

const PERIODS_2026_JAN_OUT = [
  '2026-01', '2026-02', '2026-03', '2026-04', '2026-05',
  '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'
];

const CRITICAL_ANALYSES = {
  taxa_infeccao_cateter: {
    '2026-05': 'No mês de maio atendemos um total de 225 pacientes em uso de cateter para diálise, sendo 77 em uso de cateter de curta permanência e 148 em uso de catater de longa permanência. Durante o período, 29 pacientes apresentaram infecção relacionada ao cateter, correspondendo a um percentual de 12,89%, resultado maior em comparação ao mês anterior. Em maio, houve aumento discreto do número de pacientes utilizando cateter, porém ocorreu elevação expressiva dos casos identificados, levando o indicador para 12,89%. Entre os eventos identificados, foram registrados: 05 infecções de acesso vascular (IAV) relacionadas a CDL;10 IAV relacionadas a Permcath; 02 bacteremia relacionada a CDL; 12 bacteremias relacionadas a Permcath. Entretanto, esse aumento não deve ser interpretado isoladamente como piora abrupta da qualidade assistencial. A limitação operacional em abril relacionada à não coleta de exames em todos os pacientes com suspeita clínica provavelmente impactou a sensibilidade da vigilância epidemiológica naquele mês. Dessa forma, maio pode representar tanto um aumento real de casos quanto uma normalização da capacidade diagnóstica e maior detecção dos episódios de infecção. Observa-se ainda maior número de eventos relacionados aos cateteres de longa permanência (Permcath), o que reforça a necessidade de intensificação das medidas de prevenção e vigilância dos acessos vasculares.'
  },
  taxa_internacoes_intercorrencia_hd: {
    '2026-05': 'No mês de maio de 2026, a unidade atendeu um total de 548 pacientes em modalidade de Hemodiálise. Durante o período, 12 pacientes necessitaram de hospitalização relacionada ao tratamento dialítico, correspondendo a uma taxa de 2,19%. O indicador manteve-se dentro de um índice considerado satisfatório para o perfil assistencial da unidade. Entretanto, observa-se aumento gradual da taxa ao longo dos últimos meses, sinalizando necessidade de monitoramento contínuo e análise mais aprofundada das principais causas de internação. A análise demonstra que, apesar do resultado permanecer satisfatório no mês avaliado, o comportamento ascendente do indicador nos últimos meses deve ser acompanhado de forma criteriosa para identificação precoce de fatores assistenciais e clínicos que possam impactar a segurança e qualidade do tratamento dialítico.'
  },
  percentual_dialise_peritoneal: {
    '2026-05': 'No mês de maio de 2026, a taxa de pacientes em programa de diálise peritoneal (DP) correspondeu a 14,05%, permanecendo próximo da meta institucional preconizada, que é superior a 15%. Durante o período, observou-se movimentação no perfil dos pacientes da modalidade,com impacto potencial sobre o comportamento do indicador, sendo registrada: 01 mudança de modalidade de diálise peritoneal para hemodiálise; 01 mudança de modalidade da hemodiálise para diálise peritoneal; 01 admissão; Embora o resultado tenha permanecido discretamente abaixo da meta, o indicador demonstra relativa estabilidade da modalidade no serviço. De forma geral, os dados demonstram estabilidade do processo, com influência de alterações no perfil dos pacientes e oportunidade de intervenções para alcance da meta no próximo mês de avaliação.',
    '2026-10': 'No mês de outubro de 2026, o percentual de pacientes em programa de Diálise Peritoneal (DP) foi de 13,24%, mantendo-se abaixo da meta institucional estabelecida, que é superior a 15%. Durante o período, houve movimentação no perfil dos pacientes da modalidade, com os seguintes registros: 01 óbito; 04 pacientes transferidos da Hemodiálise (HD) para a Diálise Peritoneal (DP); 01 admissão de paciente proveniente do tratamento conservador (TTO). Apesar do resultado permanecer abaixo da meta estabelecida, observa-se estabilidade relativa da modalidade no serviço. Destaca-se, ainda, que 07 pacientes encontram-se em processo de treinamento para transição para a Diálise Peritoneal, o que representa uma perspectiva favorável para o aumento da adesão à modalidade e a melhoria do indicador nos próximos meses. Como estratégia de melhoria, será mantido o acompanhamento dos pacientes em treinamento, visando à efetivação das transições, bem como o monitoramento contínuo do indicador, com o objetivo de alcançar a meta institucional'
  },
  taxa_uso_cateter_longo_prazo: {
    '2026-05': 'No mês de maio tivemos um total de 31 pacientes com CDL a mais de três meses, sendo 26 aguardando maturação de FAV, 01 aguardando risco cirúrgico, 02 pacientes agendados confecção de FAV para o mês de Junho, 01 recusa FAV ou permcath e 01 paciente internada. O gráfico evidencia desempenho satisfatório abaixo da meta institucional estabelecida (< 10%), demonstrando controle adequado do uso prolongado de cateter venoso de curta duração.',
    '2026-10': 'No mês de outubro tivemos um total de 10 pacientes com CDL a mais de três meses, sendo 06 pacientes aguardando maturação de FAV( destes ,2 pacientes recusam punção, 1 paciente evoluiu com falência e necessidade de nova FAV em duplex com prótese, portanto risco liberado e agendado para 15/10/2026, outra paciente com estenose de FAV com maturação inadequada submetido nova confecção de FAV em 01/10/2026 e 02 pacientes recusam inicio de punções.) • 1 paciente admitido em 30/06/2026, idoso frágil. • 1 paciente apresenta elevado risco cardiovascular. 1 paciente falência de maturação aguardando conduta médica. 1 paciente aguardando SUPERFICIALIZAÇÃO DE VEIA BASÍLICA - AGENDADO PARA 05/11/2026.'
  },
  qualidade_ktv: {
    '2026-05': 'No mês de maio de 2026, a unidade atendeu um total de 559 pacientes em hemodiálise. Durante o período, ocorreram 08 óbitos e 01 mudança de modalidade para diálise peritoneal,02 altas da hemodiálise devido recuperação da função renal, encerrando o mês com 548 pacientes ativos em programa dialítico. Em relação ao indicador de adequação dialítica (Kt/V), observou-se que 341 pacientes apresentaram Kt/V > 1,2, resultado abaixo da meta institucional estabelecida de 70% dos pacientes com adequação satisfatória. Além disso, 114 pacientes não atingiram Kt/V acima de 1,2, demonstrando necessidade de avaliação individualizada quanto a fatores que impactam a eficácia dialítica. Identificou-se ainda que 40 pacientes não tiveram possibilidade de cálculo do Kt/V devido a inconsistências e ausência de informações essenciais, entre elas: não coleta de ureia pós-hemodiálise; ausência de registro do peso pós-HD; dados incompletos em prontuário/evolução. Ao analisar os dados, observa-se divergência quantitativa, uma vez que a soma dos pacientes avaliados (341 + 114 + 40) corresponde a 495 pacientes, permanecendo 55 pacientes sem rastreabilidade ou classificação no indicador. Apesar do percentual abaixo da meta, a análise permitiu identificar oportunidades de melhoria relacionadas principalmente à qualidade dos registros e ao cumprimento das etapas necessárias para cálculo adequado do indicador.'
  }
};

const RAW_SERIES = {
  taxa_infeccao_cateter: {
    numerators:   [32,  39,  27,  16,  29,  23,  20,  21,  23,  25],
    denominators: [231, 232, 223, 213, 225, 227, 218, 206, 180, 203],
    source: 'Dialsist e planilhas comissão'
  },
  taxa_internacoes_intercorrencia_hd: {
    numerators:   [13,  12,  11,  15,  12,  12,  20,  10,  16,  15],
    denominators: [547, 546, 550, 550, 548, 549, 550, 550, 551, 544],
    source: 'Dialsist'
  },
  percentual_dialise_peritoneal: {
    numerators:   [75,  73,  79,  76,  77,  72,  72,  68,  68,  73],
    denominators: [547, 546, 550, 550, 548, 549, 550, 550, 551, 544],
    source: 'Sistema Dialsist'
  },
  taxa_uso_cateter_longo_prazo: {
    numerators:   [16,  14,  17,  20,  22,  21,  14,  12,  12,  10],
    denominators: [547, 546, 550, 550, 548, 549, 550, 550, 551, 544],
    source: 'Planilha de Controle de CDL e Permcath'
  },
  qualidade_ktv: {
    numerators:   [391, 409, 420, 383, 342, 365, 410, 382, 398, 372],
    denominators: [547, 546, 550, 550, 548, 549, 550, 550, 551, 544],
    source: 'Sistema Dialsist'
  }
};

export function buildCommissionSeedDataPoints(uploadedAt = new Date().toISOString()) {
  const points = [];
  for (const indId of COMMISSION_INDICATOR_IDS) {
    const serie = RAW_SERIES[indId];
    const analyses = CRITICAL_ANALYSES[indId] || {};
    PERIODS_2026_JAN_OUT.forEach((period, idx) => {
      const numerator = serie.numerators[idx];
      const denominator = serie.denominators[idx];
      const value = denominator > 0
        ? Math.round((numerator / denominator) * 10000) / 100
        : 0;
      const point = {
        indicatorId: indId,
        sectorId: 'commissions',
        unitId: 'betim',
        value,
        numerator,
        denominator,
        period,
        source: serie.source,
        importedFrom: 'PLANILHA_COMISSAO_2026',
        autoGenerated: false,
        uploadedBy: 'marcelar-uid',
        uploadedAt
      };
      if (analyses[period]) {
        point.criticalAnalysis = analyses[period];
      }
      points.push(point);
    });
  }
  return points;
}

export const COMMISSION_IMPORTED_PERIODS_BY_UNIT = new Set(
  PERIODS_2026_JAN_OUT.map(p => `betim|${p}`)
);
