// Catálogo oficial DIALIZE de Checklists de Manutenção Preventiva (.SERVICE)

export const MAINTENANCE_CLINIC_INFO = {
  institution: 'DIALIZE',
  unit: 'DIALIZE Betim',
  address: 'Av. Edmeia Mattos Lazzarotti, 1655, Loja 206, bairro Angola, CEP 32604-155',
  cityUf: 'Betim/MG'
};

export const MAINTENANCE_CHECKLIST_TEMPLATES = {
  hd_nipro: {
    id: 'hd_nipro',
    shortTitle: 'HD Nipro',
    title: 'Checklist de Manutenção Preventiva',
    subtitle: 'Máquina de hemodiálise | Nipro',
    equipmentLabel: 'Máquina de hemodiálise',
    defaultBrand: 'Nipro',
    defaultModel: 'DIAMAX 220F',
    defaultSector: 'Salão de Diálise',
    intervalDays: 365,
    periodicityLabel: 'Anual',
    photoRequired: false,
    allowNA: true,
    resultOptions: ['Liberado', 'Não liberado'],
    footerNote: 'Validar critérios, limites e periodicidade no manual do modelo instalado. Não liberar com falhas de segurança.',
    sections: [
      {
        id: 'anotacao',
        title: 'Anotação',
        items: [
          { id: 'nipro_ano_1', label: 'Registrar horímetro / horas de funcionamento' },
          { id: 'nipro_ano_2', label: 'Registrar pressão de entrada de água' },
          { id: 'nipro_ano_3', label: 'Registrar condutividade do dialisato (valor medido)' },
          { id: 'nipro_ano_4', label: 'Registrar temperatura do dialisato (valor medido)' },
          { id: 'nipro_ano_5', label: 'Registrar fluxo de dialisato (valor medido)' },
          { id: 'nipro_ano_6', label: 'Registrar vazão da bomba de sangue (valor medido)' },
          { id: 'nipro_ano_7', label: 'Registrar ultrafiltração (valor programado e medido)' },
          { id: 'nipro_ano_8', label: 'Registrar produto de desinfecção, lote e validade' },
          { id: 'nipro_ano_9', label: 'Registrar ciclo de desinfecção e enxágue' }
        ]
      },
      {
        id: 'teste_qualitativo',
        title: 'Teste qualitativo',
        items: [
          { id: 'nipro_tq_1', label: 'Verificar autoteste e alarmes sonoros/visuais' },
          { id: 'nipro_tq_2', label: 'Verificar alarmes de pressão arterial e venosa' },
          { id: 'nipro_tq_3', label: 'Verificar detector de ar e clamp venoso' },
          { id: 'nipro_tq_4', label: 'Verificar detector de fuga de sangue' },
          { id: 'nipro_tq_5', label: 'Verificar alarmes de condutividade e temperatura' },
          { id: 'nipro_tq_6', label: 'Verificar sistema de bypass e segurança de ultrafiltração' },
          { id: 'nipro_tq_7', label: 'Verificar ausência de resíduo químico após enxágue, quando aplicável' },
          { id: 'nipro_tq_8', label: 'Realizar teste funcional geral sem paciente' }
        ]
      },
      {
        id: 'inspecao',
        title: 'Inspeção',
        items: [
          { id: 'nipro_ins_1', label: 'Integridade da carcaça, identificação e display' },
          { id: 'nipro_ins_2', label: 'Integridade dos cabos, plugue e aterramento' },
          { id: 'nipro_ins_3', label: 'Verificar segurança elétrica conforme procedimento aplicável' },
          { id: 'nipro_ins_4', label: 'Inspecionar mangueiras, conexões e vazamentos' },
          { id: 'nipro_ins_5', label: 'Verificar bomba de sangue e bomba de heparina, quando aplicável' },
          { id: 'nipro_ins_6', label: 'Verificar sensores, manômetros e sistema hidráulico' },
          { id: 'nipro_ins_7', label: 'Verificar rodízios, travas e suportes' },
          { id: 'nipro_ins_8', label: 'Conferir calibrações e registros conforme manual' }
        ]
      },
      {
        id: 'limpeza',
        title: 'Limpeza',
        items: [
          { id: 'nipro_lim_1', label: 'Limpeza externa conforme fabricante' },
          { id: 'nipro_lim_2', label: 'Limpeza de conectores e compartimentos aplicáveis' },
          { id: 'nipro_lim_3', label: 'Executar ciclo de desinfecção conforme manual' }
        ]
      },
      {
        id: 'substituicao',
        title: 'Substituição',
        items: [
          { id: 'nipro_sub_1', label: 'Verificar peças e consumíveis previstos na manutenção periódica' },
          { id: 'nipro_sub_2', label: 'Registrar peças substituídas e respectivos códigos' }
        ]
      }
    ]
  },

  reprocessadora_saubern: {
    id: 'reprocessadora_saubern',
    shortTitle: 'Reprocessadora',
    title: 'Checklist de Manutenção Preventiva',
    subtitle: 'Reprocessadora de dialisadores | SAUBERN',
    equipmentLabel: 'REPROCESSADORA DE CAPILAR',
    defaultBrand: 'SAUBERN',
    defaultModel: 'QUALITY1',
    defaultSector: 'Reuso',
    intervalDays: 180,
    periodicityLabel: 'Semestral',
    photoRequired: false,
    allowNA: false,
    resultOptions: ['Liberado', 'Não liberado'],
    footerNote: '* Parâmetros e ajustes do modelo de referência QUALITY1; validar com o manual do equipamento instalado e executar somente por profissional habilitado, antes da liberação assistencial. Registrar pendências e impedir liberação em caso de falha crítica.',
    sections: [
      {
        id: 'teste_qualitativo',
        title: 'Teste qualitativo',
        items: [
          { id: 'rep_tq_1', label: 'Avaliar integridade e funcionamento do motor da bomba.' },
          { id: 'rep_tq_2', label: 'Verificar se todos os itens estão acionando corretamente (módulo de serviço/teste de saídas).' },
          { id: 'rep_tq_3', label: 'Executar 1 vez o programa Preparar Máquina.' },
          { id: 'rep_tq_4', label: 'Executar 2 vezes o programa Reprocessar Convencional sem conectar o dialisador.' },
          { id: 'rep_tq_5', label: 'Executar o programa Reprocessar Convencional sem conectar o dialisador.' },
          { id: 'rep_tq_6', label: 'Verificar se o priming foi de 0 a 3 ml.*' },
          { id: 'rep_tq_7', label: 'Testar vedação da válvula solenoide nº 3.' },
          { id: 'rep_tq_8', label: 'Testar vedação da válvula solenoide nº 5.' },
          { id: 'rep_tq_9', label: 'Testar vedação da válvula solenoide nº 12.' },
          { id: 'rep_tq_10', label: 'Testar vedação da válvula solenoide nº 15.' },
          { id: 'rep_tq_11', label: 'Preparar a máquina.' },
          { id: 'rep_tq_12', label: 'Realizar teste de reprocessamento de dialisador com a Enfermagem.' },
          { id: 'rep_tq_13', label: 'Liberar o equipamento para uso e fixar a etiqueta de verificação (após conclusão de todos os testes).' }
        ]
      },
      {
        id: 'substituicao',
        title: 'Substituição',
        items: [
          { id: 'rep_sub_1', label: 'Substituição da graxa do equipamento.' },
          { id: 'rep_sub_2', label: 'Substituição da mangueira da bomba.' },
          { id: 'rep_sub_3', label: 'Realizar troca dos anéis o-rings dos conectores Hansen.' },
          { id: 'rep_sub_4', label: 'Substituir os conectores de sangue azul e vermelho.' }
        ]
      },
      {
        id: 'inspecao',
        title: 'Inspeção',
        items: [
          { id: 'rep_ins_1', label: 'Verificação do vácuo da bomba.' },
          { id: 'rep_ins_2', label: 'Conferir integridade do teclado de membrana.' }
        ]
      },
      {
        id: 'ajuste',
        title: 'Ajuste',
        items: [
          { id: 'rep_aju_1', label: 'Reduzir VM para 20 e salvar este valor.*' },
          { id: 'rep_aju_2', label: 'Adicionar no VM o valor médio obtido no reprocessamento e salvar novo valor.*' }
        ]
      },
      {
        id: 'limpeza',
        title: 'Limpeza',
        items: [
          { id: 'rep_lim_1', label: 'Realizar limpeza externa no equipamento.' },
          { id: 'rep_lim_2', label: 'Realizar desinfecção (sanitizas turno).' }
        ]
      }
    ]
  },

  osmose_fixa: {
    id: 'osmose_fixa',
    shortTitle: 'Osmose Fixa',
    title: 'Checklist de Manutenção Preventiva',
    subtitle: 'Sistema de tratamento e distribuição de água para hemodiálise',
    equipmentLabel: 'OSMOSE REVERSA FIXA',
    defaultBrand: 'ATTENDACE SOLUÇÕES EM TRATAMENTO DE ÁGUA',
    defaultModel: 'Osmose Reversa Duplo Passo',
    defaultSector: 'Osmose / STDAH',
    intervalDays: 30,
    periodicityLabel: 'Mensal',
    photoRequired: true,
    allowNA: false,
    resultOptions: ['Liberado', 'Não liberado'],
    footerNote: '* Referências do modelo original: validar conforme equipamento e protocolo da DIALIZE. Foto obrigatória para conclusão.',
    sections: [
      {
        id: 'anotacao',
        title: 'Anotação',
        items: [
          { id: 'osmf_ano_1', label: 'Conferir e anotar a capacidade dos reservatórios de água de osmose.' },
          { id: 'osmf_ano_2', label: 'Conferir e anotar o desinfetante utilizado.' },
          { id: 'osmf_ano_3', label: 'Conferir e anotar o lote do desinfetante utilizado.' },
          { id: 'osmf_ano_4', label: 'Informar a quantidade de desinfetante utilizada.' },
          { id: 'osmf_ano_5', label: 'Informar o tempo de reação do desinfetante.' },
          { id: 'osmf_ano_6', label: 'Informar o tempo de recirculação no sistema.' },
          { id: 'osmf_ano_7', label: 'Informar o tempo de enxágue do sistema.' },
          { id: 'osmf_ano_8', label: 'Conferir e anotar a data de validade do reagente de verificação residual.' },
          { id: 'osmf_ano_9', label: 'Conferir e anotar o número de máquinas de hemodiálise associadas ao sistema.' },
          { id: 'osmf_ano_10', label: 'Conferir e anotar o número de torneiras do reuso.' },
          { id: 'osmf_ano_11', label: 'Conferir e anotar a validade do desinfetante utilizado.' },
          { id: 'osmf_ano_12', label: 'Verificar e anotar a pressão na bancada de reuso (de 25 a 35 PSI).*' },
          { id: 'osmf_ano_13', label: 'Conferir e anotar a condutividade indicada no visor do equipamento.' }
        ]
      },
      {
        id: 'teste_qualitativo',
        title: 'Teste Qualitativo',
        items: [
          { id: 'osmf_tq_1', label: 'Utilizado reagente para verificação residual do desinfetante (SI-18 - Mustang Pluron)?*' },
          { id: 'osmf_tq_2', label: 'Liberar equipamento somente mediante resultado NEGATIVO para presença de produto químico (ácido peracético) residual.' },
          { id: 'osmf_tq_3', label: 'Checar funcionamento dos alarmes.' },
          { id: 'osmf_tq_4', label: 'Funcionamento da membrana/botões.' },
          { id: 'osmf_tq_5', label: 'Realizar teste de funcionamento geral do equipamento.' },
          { id: 'osmf_tq_6', label: 'Funcionamento do display.' },
          { id: 'osmf_tq_7', label: 'Equipamento testado e liberado para uso.' }
        ]
      },
      {
        id: 'inspecao',
        title: 'Inspeção',
        items: [
          { id: 'osmf_ins_1', label: 'Verificar os parâmetros físico-químicos da água e performance do equipamento.' },
          { id: 'osmf_ins_2', label: 'Realizar inspeção nos níveis de condutividade após a realização da desinfecção e adicionar conclusões finais.' },
          { id: 'osmf_ins_3', label: 'Integridade da carcaça do equipamento.' },
          { id: 'osmf_ins_4', label: 'Integridade da etiqueta de identificação do equipamento.' },
          { id: 'osmf_ins_5', label: 'Integridade do display.' },
          { id: 'osmf_ins_6', label: 'Integridade dos filtros/limpeza.' },
          { id: 'osmf_ins_7', label: 'Realizar revisão da parte elétrica.' },
          { id: 'osmf_ins_8', label: 'Integridade de manômetro.' },
          { id: 'osmf_ins_9', label: 'Inspeção de porcas e parafusos.' },
          { id: 'osmf_ins_10', label: 'Integridade das conexões hidráulicas.' }
        ]
      },
      {
        id: 'limpeza',
        title: 'Limpeza',
        items: [
          { id: 'osmf_lim_1', label: 'Realizar limpeza geral do equipamento.' },
          { id: 'osmf_lim_2', label: 'Limpeza e verificação de placas e conectores.' },
          { id: 'osmf_lim_3', label: 'Realizar limpeza interna e externa do reservatório da salmoura.' }
        ]
      },
      {
        id: 'substituicao',
        title: 'Substituição',
        items: [
          { id: 'osmf_sub_1', label: 'Substituição dos filtros de partículas do pré-tratamento (big blue, 20, 5 e 1 micra).*' }
        ]
      }
    ]
  },

  osmose_portatil: {
    id: 'osmose_portatil',
    shortTitle: 'Osmose Portátil',
    title: 'Checklist de Manutenção Preventiva',
    subtitle: 'Osmose reversa portátil',
    equipmentLabel: 'OSMOSE REVERSA PORTÁTIL',
    defaultBrand: 'DELTAMED',
    defaultModel: 'ORP150',
    defaultSector: 'Regional Externa (Diálise Externa)',
    intervalDays: 30,
    periodicityLabel: 'Mensal',
    photoRequired: true,
    allowNA: false,
    resultOptions: ['Liberado para uso', 'Não liberado para uso'],
    footerNote: 'Os parâmetros de desinfecção, reagentes, limites de aceitação e critérios de liberação devem ser validados conforme o manual do fabricante e o protocolo da unidade. Não liberar o equipamento com resultado residual positivo ou não conformidades que comprometam a segurança.',
    sections: [
      {
        id: 'anotacao',
        title: 'Anotação',
        items: [
          { id: 'osmp_ano_1', label: 'Conferir e anotar o desinfetante utilizado.' },
          { id: 'osmp_ano_2', label: 'Conferir e anotar o lote do desinfetante utilizado.' },
          { id: 'osmp_ano_3', label: 'Informar a quantidade de desinfetante utilizada.' },
          { id: 'osmp_ano_4', label: 'Informar o tempo de reação do desinfetante.' },
          { id: 'osmp_ano_5', label: 'Informar o tempo de recirculação no sistema.' },
          { id: 'osmp_ano_6', label: 'Informar o tempo de enxágue do sistema.' },
          { id: 'osmp_ano_7', label: 'Conferir e anotar a validade do reagente de verificação residual.' },
          { id: 'osmp_ano_8', label: 'Conferir e anotar a validade do desinfetante utilizado.' },
          { id: 'osmp_ano_9', label: 'Conferir e anotar a condutividade indicada no visor do equipamento.' }
        ]
      },
      {
        id: 'inspecao',
        title: 'Inspeção',
        items: [
          { id: 'osmp_ins_1', label: 'Verificar os parâmetros físico-químicos da água e o desempenho do equipamento.' },
          { id: 'osmp_ins_2', label: 'Checar a calibração dos manômetros, por meio de verificação dos valores com instrumento calibrado.' },
          { id: 'osmp_ins_3', label: 'Checar a calibração do condutivímetro, por meio de verificação dos valores com instrumento calibrado.' }
        ]
      },
      {
        id: 'teste_qualitativo',
        title: 'Teste qualitativo',
        items: [
          { id: 'osmp_tq_1', label: 'Liberar equipamento somente mediante resultado NEGATIVO para presença de produto químico (ácido peracético) residual.' },
          { id: 'osmp_tq_2', label: 'Equipamento testado e liberado para uso.' }
        ]
      }
    ]
  }
};

export const MAINTENANCE_CHECKLIST_TEMPLATE_LIST = Object.values(MAINTENANCE_CHECKLIST_TEMPLATES);

export const getChecklistTemplateById = (id) => {
  if (!id) return null;
  return MAINTENANCE_CHECKLIST_TEMPLATES[id] || null;
};

const normalizeStr = (val) =>
  String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const resolveChecklistTemplateForEquipment = (eq) => {
  if (!eq) return null;
  if (eq.checklistTemplateId && MAINTENANCE_CHECKLIST_TEMPLATES[eq.checklistTemplateId]) {
    return MAINTENANCE_CHECKLIST_TEMPLATES[eq.checklistTemplateId];
  }

  const hay = normalizeStr([
    eq.name,
    eq.subcategory,
    eq.brand,
    eq.model,
    eq.sector,
    eq.id
  ].join(' '));

  if (/reprocess|capilar|saubern|dialisador|eqp-rep/.test(hay)) {
    return MAINTENANCE_CHECKLIST_TEMPLATES.reprocessadora_saubern;
  }

  if (/osmose|stdah|tratamento de agua|eqp-osm/.test(hay)) {
    if (/portatil|deltamed|ipabras|vexer|orp/.test(hay) && !/eqp-osmf|osmose\s*[12]\b|osmose fixa|attendace|duplo passo/.test(hay)) {
      return MAINTENANCE_CHECKLIST_TEMPLATES.osmose_portatil;
    }
    return MAINTENANCE_CHECKLIST_TEMPLATES.osmose_fixa;
  }

  if (/hemodialise|nipro|diamax|fresenius|eqp-hd/.test(hay)) {
    return MAINTENANCE_CHECKLIST_TEMPLATES.hd_nipro;
  }

  return null;
};

export const computeNextPreventiveDate = (baseDateStr, intervalDays = 30) => {
  const days = Math.max(1, Number(intervalDays) || 30);
  const base = baseDateStr ? new Date(`${String(baseDateStr).slice(0, 10)}T12:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + days);
    return fallback.toISOString().split('T')[0];
  }
  base.setDate(base.getDate() + days);
  return base.toISOString().split('T')[0];
};
