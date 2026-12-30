/**
 * documentModelsEngine.js
 * Motor de Aprendizado Contínuo de Modelos de Documentos (Notas Fiscais PDF & Boletos Bancários).
 * Armazena perfis de fornecedores/beneficiários, assinaturas bancárias FEBRABAN (banco:agência:conta)
 * e âncoras posicionais/textuais aprendidas a partir dos PDFs ensinados pelo usuário,
 * sincronizando cache local instantâneo + coleção Firestore `document_models`.
 */

const LOCAL_STORAGE_KEY = 'nexai_learned_document_models_v1';

export function cleanDigitsOnly(val) {
  return String(val || '').replace(/\D/g, '');
}

export function normalizeTextToken(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extrai assinatura fixa de conta/convênio do beneficiário diretamente dos 25 dígitos do Campo Livre
 * do código de barras FEBRABAN de 44 dígitos.
 */
export function decodeFebrabanFreeField(barcode44) {
  const b = cleanDigitsOnly(barcode44);
  if (b.length !== 44 || b.startsWith('8')) {
    return { bankCode: '', wallet: '', nossoNumero: '', agencyCode: '', accountSignature: '' };
  }

  const bankCode = b.slice(0, 3);

  // Banco Itaú (341): 19..22 carteira(3), 22..30 nossoNumero(8), 30..31 DAC, 31..35 agencia(4), 35..40 conta(5), 40..41 DAC
  if (bankCode === '341') {
    const wallet = b.slice(19, 22);
    const nossoNumero = b.slice(22, 30);
    const agency = b.slice(31, 35);
    const account = `${b.slice(35, 40)}-${b.slice(40, 41)}`;
    // Banco BTG Pactual (208): 19..23 agencia(4), 23..24 dacAg(1), 24..35 campoNossoNum(11), 35..43 codigoBenef/conta(8)
  if (bankCode === '208') {
    const agency = b.slice(19, 23);
    const agencyDac = b.slice(23, 24);
    const nossoNumero = b.slice(24, 35);
    const account = b.slice(35, 43);
    return {
      bankCode,
      wallet: '1',
      nossoNumero,
      agencyCode: `${agency}-${agencyDac}`,
      accountSignature: `208:${agency}:${account}`
    };
  }

  return {
      bankCode,
      wallet,
      nossoNumero,
      agencyCode: `${agency}/${account}`,
      accountSignature: `341:${agency}:${b.slice(35, 41)}`
    };
  }

  // Bradesco (237): 19..23 agencia(4), 23..25 carteira(2), 25..36 nossoNumero(11), 36..43 conta(7)
  if (bankCode === '237') {
    const agency = b.slice(19, 23);
    const wallet = b.slice(23, 25);
    const nossoNumero = b.slice(25, 36);
    const account = b.slice(36, 43);
    // Banco BTG Pactual (208): 19..23 agencia(4), 23..24 dacAg(1), 24..35 campoNossoNum(11), 35..43 codigoBenef/conta(8)
  if (bankCode === '208') {
    const agency = b.slice(19, 23);
    const agencyDac = b.slice(23, 24);
    const nossoNumero = b.slice(24, 35);
    const account = b.slice(35, 43);
    return {
      bankCode,
      wallet: '1',
      nossoNumero,
      agencyCode: `${agency}-${agencyDac}`,
      accountSignature: `208:${agency}:${account}`
    };
  }

  return {
      bankCode,
      wallet,
      nossoNumero,
      agencyCode: `${agency}/${account}`,
      accountSignature: `237:${agency}:${account}`
    };
  }

  // Santander (033): 19 fixo '9', 20..27 codigo beneficiario(7), 27..40 nossoNumero(13), 41..44 carteira(3)
  if (bankCode === '033') {
    const beneficiaryCode = b.slice(20, 27);
    const nossoNumero = b.slice(27, 40);
    const wallet = b.slice(41, 44);
    // Banco BTG Pactual (208): 19..23 agencia(4), 23..24 dacAg(1), 24..35 campoNossoNum(11), 35..43 codigoBenef/conta(8)
  if (bankCode === '208') {
    const agency = b.slice(19, 23);
    const agencyDac = b.slice(23, 24);
    const nossoNumero = b.slice(24, 35);
    const account = b.slice(35, 43);
    return {
      bankCode,
      wallet: '1',
      nossoNumero,
      agencyCode: `${agency}-${agencyDac}`,
      accountSignature: `208:${agency}:${account}`
    };
  }

  return {
      bankCode,
      wallet,
      nossoNumero,
      agencyCode: beneficiaryCode,
      accountSignature: `033:${beneficiaryCode}`
    };
  }

  // Sicoob (756): 19..20 carteira(1), 20..24 agencia/coop(4), 24..26 modalidade(2), 26..33 cliente(7), 33..41 nossoNumero(8)
  if (bankCode === '756') {
    const wallet = b.slice(19, 20);
    const agency = b.slice(20, 24);
    const clientCode = b.slice(26, 33);
    const nossoNumero = b.slice(33, 41);
    // Banco BTG Pactual (208): 19..23 agencia(4), 23..24 dacAg(1), 24..35 campoNossoNum(11), 35..43 codigoBenef/conta(8)
  if (bankCode === '208') {
    const agency = b.slice(19, 23);
    const agencyDac = b.slice(23, 24);
    const nossoNumero = b.slice(24, 35);
    const account = b.slice(35, 43);
    return {
      bankCode,
      wallet: '1',
      nossoNumero,
      agencyCode: `${agency}-${agencyDac}`,
      accountSignature: `208:${agency}:${account}`
    };
  }

  return {
      bankCode,
      wallet,
      nossoNumero,
      agencyCode: `${agency}/${clientCode}`,
      accountSignature: `756:${agency}:${clientCode}`
    };
  }

  // Sicredi (748): 22..31 nossoNumero(9), 31..35 agencia(4), 35..37 posto(2), 37..42 beneficiario(5)
  if (bankCode === '748') {
    const nossoNumero = b.slice(22, 31);
    const agency = b.slice(31, 35);
    const posto = b.slice(35, 37);
    const benef = b.slice(37, 42);
    // Banco BTG Pactual (208): 19..23 agencia(4), 23..24 dacAg(1), 24..35 campoNossoNum(11), 35..43 codigoBenef/conta(8)
  if (bankCode === '208') {
    const agency = b.slice(19, 23);
    const agencyDac = b.slice(23, 24);
    const nossoNumero = b.slice(24, 35);
    const account = b.slice(35, 43);
    return {
      bankCode,
      wallet: '1',
      nossoNumero,
      agencyCode: `${agency}-${agencyDac}`,
      accountSignature: `208:${agency}:${account}`
    };
  }

  return {
      bankCode,
      wallet: b.slice(19, 20),
      nossoNumero,
      agencyCode: `${agency}.${posto}.${benef}`,
      accountSignature: `748:${agency}:${posto}:${benef}`
    };
  }

  // Banco do Brasil (001) - Convênio 7 posições (19..25 = '000000', 25..32 = convênio, 32..42 = complemento NN, 42..44 = carteira)
  if (bankCode === '001' && b.slice(19, 25) === '000000') {
    const convenio = b.slice(25, 32);
    const nossoNumero = b.slice(25, 42);
    const wallet = b.slice(42, 44);
    // Banco BTG Pactual (208): 19..23 agencia(4), 23..24 dacAg(1), 24..35 campoNossoNum(11), 35..43 codigoBenef/conta(8)
  if (bankCode === '208') {
    const agency = b.slice(19, 23);
    const agencyDac = b.slice(23, 24);
    const nossoNumero = b.slice(24, 35);
    const account = b.slice(35, 43);
    return {
      bankCode,
      wallet: '1',
      nossoNumero,
      agencyCode: `${agency}-${agencyDac}`,
      accountSignature: `208:${agency}:${account}`
    };
  }

  return {
      bankCode,
      wallet,
      nossoNumero,
      agencyCode: convenio,
      accountSignature: `001:${convenio}`
    };
  }

  // Banco BTG Pactual (208): 19..23 agencia(4), 23..24 dacAg(1), 24..35 campoNossoNum(11), 35..43 codigoBenef/conta(8)
  if (bankCode === '208') {
    const agency = b.slice(19, 23);
    const agencyDac = b.slice(23, 24);
    const nossoNumero = b.slice(24, 35);
    const account = b.slice(35, 43);
    return {
      bankCode,
      wallet: '1',
      nossoNumero,
      agencyCode: `${agency}-${agencyDac}`,
      accountSignature: `208:${agency}:${account}`
    };
  }

  return {
    bankCode,
    wallet: '',
    nossoNumero: '',
    agencyCode: '',
    accountSignature: ''
  };
}

/**
 * Modelos oficiais pré-gravados no sistema (incluindo os documentos ensinados do Instituto Ramacrisna:
 * DANFSe v2.0 Nacional + Boleto Banco Itaú S.A.)
 */
export const BUILT_IN_DOCUMENT_MODELS = [
  {
    id: 'builtin-danfse-v2-ramacrisna',
    isBuiltIn: true,
    docCategory: 'invoice',
    invoiceType: 'service',
    layoutFamily: 'DANFSE_V2_NACIONAL',
    modelName: 'DANFSe v2.0 Nacional — Instituto Ramacrisna',
    supplierName: 'INSTITUTO RAMACRISNA',
    supplierCnpj: '17283532000186',
    supplierPhone: '(31) 3596-2828',
    supplierEmail: 'financeiro@ramacrisna.org.br',
    supplierAddress: 'RUA MESTRE RAMACRISMA, 379, SANTO AFONSO',
    supplierCity: 'Betim / MG',
    supplierCep: '32623-524',
    defaultCategory: 'Serviços Terceirizados',
    sampleNumber: '2828',
    sampleValue: 885.00,
    defaultServiceDescription: 'PRESTACAO DE SERVIÇOS DE GESTAO EDUCACIONAL E PROFISSIONALIZANTE DO CURSO DE APRENDIZAGEM TEORICA',
    defaultNotes: "Inf. Cont.: OPERAÇÃO IMUNE AO IBS E A CBS, NOS TERMOS DO ART. 9o, III E §3o, DA LC No 214/2025, E DO ART. 150, VI, 'C', DA CF/88. INSTITUIÇÃO DE ASSISTÊNCIA SOCIAL SEM FINS LUCRATIVOS, ATENDIDOS OS REQUISITOS DO ART. 14 DO CTN. ENTIDADE BENEFICENTE - CEBAS, PORTARIA No 49/2022.",
    headerKeywords: ['DANFSE', 'DOCUMENTO AUXILIAR DA NFS-E', 'SISTEMA NACIONAL DA NFS-E', 'CHAVE DE ACESSO DA NFS-E'],
    anchors: [
      { field: 'number', mode: 'next_line', labelHeader: 'NUMERO DA NFS-E' },
      { field: 'competence', mode: 'next_line', labelHeader: 'COMPETENCIA DA NFS-E' },
      { field: 'issueDate', mode: 'next_line', labelHeader: 'DATA E HORA DA EMISSAO DA NFS-E' },
      { field: 'dpsNumber', mode: 'next_line', labelHeader: 'NUMERO DA DPS' },
      { field: 'series', mode: 'next_line', labelHeader: 'SERIE DA DPS' },
      { field: 'supplierName', mode: 'next_line', labelHeader: 'NOME / NOME EMPRESARIAL' },
      { field: 'serviceDescription', mode: 'next_line', labelHeader: 'DESCRICAO DO SERVICO' },
      { field: 'totalValue', mode: 'next_line', labelHeader: 'VALOR LIQUIDO DA NFS-E' },
      { field: 'notes', mode: 'section', labelHeader: 'INFORMACOES COMPLEMENTARES' }
    ],
    createdAt: '2026-12-10T16:55:00.000Z'
  },
  {
    id: 'builtin-boleto-itau-ramacrisna',
    isBuiltIn: true,
    docCategory: 'boleto',
    layoutFamily: 'BOLETO_FEBRABAN_ITAU_341',
    modelName: 'Boleto Banco Itaú S.A. (341) — Instituto Ramacrisna',
    bankCode: '341',
    bankName: 'Banco Itaú S.A.',
    barcodeAccountSignature: '341:6505:151420',
    beneficiaryName: 'INSTITUTO RAMACRISNA',
    beneficiaryCnpj: '17283532000186',
    agencyCode: '6505/15142-0',
    wallet: '109',
    especieDoc: 'DM',
    sampleDocumentNumber: '63547',
    sampleValue: 885.00,
    defaultInstructions: 'APÓS O VENCIMENTO COBRAR JUROS DE 0,30% AO DIA',
    headerKeywords: ['BANCO ITAU', '341-7', 'RECIBO DO PAGADOR'],
    anchors: [
      { field: 'beneficiaryName', mode: 'next_line', labelHeader: 'NOME DO BENEFICIARIO' },
      { field: 'agencyCode', mode: 'next_line', labelHeader: 'AGENCIA/CODIGO BENEFICIARIO' },
      { field: 'documentDate', mode: 'next_line', labelHeader: 'DATA DO DOCUMENTO' },
      { field: 'documentNumber', mode: 'next_line', labelHeader: 'NUM. DO DOCUMENTO' },
      { field: 'especieDoc', mode: 'next_line', labelHeader: 'ESPECIE DOC' },
      { field: 'wallet', mode: 'next_line', labelHeader: 'CARTEIRA' },
      { field: 'nossoNumero', mode: 'next_line', labelHeader: 'NOSSO NUMERO' },
      { field: 'dueDate', mode: 'next_line', labelHeader: 'DATA DE VENCIMENTO' },
      { field: 'amount', mode: 'next_line', labelHeader: 'VALOR DO DOCUMENTO' },
      { field: 'instructions', mode: 'section', labelHeader: 'INSTRUCOES' }
    ],
    createdAt: '2026-12-10T16:55:00.000Z'
  },
  {
    id: 'builtin-nfcom-nk-tecnologia',
    isBuiltIn: true,
    docCategory: 'invoice',
    invoiceType: 'service',
    layoutFamily: 'NFCOM_MODELO_62',
    modelName: 'NFCom Modelo 62 (HubSoft) — N & K Tecnologia Ltda',
    supplierName: 'N & K TECNOLOGIA LTDA',
    supplierCnpj: '02486232000127',
    supplierPhone: '(31) 2595-0100',
    supplierEmail: 'contato@northtecnologia.com.br',
    supplierAddress: 'R ANTONIO FELICIO DOS SANTOS, 476, LARGO DOM JOAO',
    supplierCity: 'Diamantina / MG',
    supplierCep: '39100-000',
    defaultCategory: 'TI, Telecom & Softwares de Saúde',
    sampleNumber: '23583',
    sampleValue: 574.42,
    defaultServiceDescription: '(+) EILD 01/12/2026 a 31/12/2026',
    defaultNotes: 'O pagamento desta Fatura/ Nota Fiscal não liquida débitos anteriores. Encargos moratórios: serão cobrados multa de 2% + 1% de juros ao mês, na fatura seguinte.',
    headerKeywords: [
      'NOTA FISCAL FATURA DE SERVICOS DE COMUNICACAO ELETRONICA',
      'VALOR TOTAL NFCOM',
      'MODELO: 62',
      'HUBSOFT'
    ],
    anchors: [
      { field: 'supplierName', mode: 'inline', labelHeader: 'RAZAO SOCIAL:' },
      { field: 'number', mode: 'inline', labelHeader: 'NOTA FISCAL FATURA Nº:' },
      { field: 'series', mode: 'inline', labelHeader: 'SERIE:' },
      { field: 'competence', mode: 'inline', labelHeader: 'REFERENCIA:' },
      { field: 'totalValue', mode: 'next_line', labelHeader: 'VALOR TOTAL NFCOM' },
      { field: 'notes', mode: 'section', labelHeader: 'INFORMACOES COMPLEMENTARES' }
    ],
    createdAt: '2026-12-13T17:40:00.000Z'
  },
  {
    id: 'builtin-boleto-btg-nk-tecnologia',
    isBuiltIn: true,
    docCategory: 'boleto',
    layoutFamily: 'BOLETO_FEBRABAN_BTG_208',
    modelName: 'Boleto BTG Pactual (208-9) — N & K Tecnologia Ltda',
    bankCode: '208',
    bankName: 'BTG Pactual',
    barcodeAccountSignature: '208:0001:00801750',
    beneficiaryName: 'N & K TECNOLOGIA LTDA',
    beneficiaryCnpj: '02486232000127',
    agencyCode: '0001-0 / 8017504-0',
    wallet: '1',
    especieDoc: 'DM',
    sampleDocumentNumber: '73189',
    sampleValue: 574.42,
    defaultInstructions: 'APOS O VENCIMENTO COBRAR 2% DE MULTA MAIS 1% DE MORA AO MES | ESTE BOLETO NAO QUITA DEBITOS ANTERIORES',
    headerKeywords: ['208-9', 'BTG PACTUAL', 'RECIBO DO PAGADOR'],
    anchors: [
      { field: 'agencyCode', mode: 'inline', labelHeader: 'AG/COD. BENEFICIARIO' },
      { field: 'documentNumber', mode: 'next_line', labelHeader: 'Nº DOCUMENTO' },
      { field: 'nossoNumero', mode: 'next_line', labelHeader: 'NOSSO NUMERO' },
      { field: 'instructions', mode: 'section', labelHeader: 'INSTRUCOES DE RESPONSABILIDADE DO BENEFICIARIO' }
    ],
    createdAt: '2026-12-13T17:40:00.000Z'
  },
  {
    id: 'builtin-nfcom-fatura-blink-btt',
    isBuiltIn: true,
    docCategory: 'invoice',
    invoiceType: 'service',
    layoutFamily: 'FATURA_NFCOM_MODELO_62_BLINK',
    modelName: 'Fatura / NFCom Modelo 62 — BTT Telecomunicações (Blink)',
    supplierName: 'BTT TELECOMUNICACOES S/A',
    supplierCnpj: '39565567000140',
    supplierPhone: '(31) 4020-62614',
    supplierEmail: '',
    supplierAddress: 'Rua Espirito Santo, 871 - Centro',
    supplierCity: 'Belo Horizonte / MG',
    supplierCep: '',
    defaultCategory: 'TI, Telecom & Softwares de Saúde',
    sampleNumber: '2754113',
    sampleValue: 462.00,
    defaultServiceDescription: 'Blink Fibra Link Semi Dedicado 500M - SCM',
    defaultNotes: 'Alíquota vigente de 18% conforme Lei Complementar 194 de 23/06/2022 e Decreto Lei nº: 48.456 de 01/07/2022 do RICMS/MG.',
    headerKeywords: [
      'BTT TELECOMUNICACOES',
      'BLINKTELECOM',
      'FATURA DE SERVICOS',
      'CHAVE DE CODIFICACAO DIGITAL',
      'MODELO 62 - SERIE'
    ],
    anchors: [
      { field: 'series', mode: 'inline', labelHeader: 'SERIE' },
      { field: 'competence', mode: 'inline', labelHeader: 'PERIODO COMPETENCIA:' },
      { field: 'serviceDescription', mode: 'next_line', labelHeader: 'DESCRICAO DOS SERVICOS' }
    ],
    createdAt: '2026-12-14T10:05:00.000Z'
  },
  {
    id: 'builtin-danfse-v2-4infra',
    isBuiltIn: true,
    docCategory: 'invoice',
    invoiceType: 'service',
    layoutFamily: 'DANFSE_V2_SEFIN_NACIONAL',
    modelName: 'DANFSe v2.0 Nacional (Sefin) — 4INFRA Consultoria em TI',
    supplierName: '4INFRA CONSULTORIA EM TI LTDA',
    supplierCnpj: '17364114000113',
    supplierPhone: '(31) 3195-0580',
    supplierEmail: 'comercial@4infra.com.br',
    supplierAddress: 'RUA Rua Pedra Bonita, 922, Barroca',
    supplierCity: 'Belo Horizonte / MG',
    supplierCep: '30431-065',
    defaultCategory: 'TI, Telecom & Softwares de Saúde',
    sampleNumber: '2552',
    sampleValue: 585.00,
    defaultServiceDescription: '1 administração e suporte firewall - cgu. 585,00',
    defaultNotes: 'Inf. Cont.: Trib Aprox R$: 78,68 Federal, R$: 0,00 Estadual e R$: 17,55 Municipal Fonte: Ibpt/empresometro.com.br',
    headerKeywords: ['DANFSE', 'SEFIN NACIONAL', '4INFRA CONSULTORIA EM TI'],
    anchors: [
      { field: 'supplierName', mode: 'next_line', labelHeader: 'NOME / NOME EMPRESARIAL' },
      { field: 'serviceDescription', mode: 'next_line', labelHeader: 'DESCRICAO DO SERVICO' },
      { field: 'notes', mode: 'section', labelHeader: 'INFORMACOES COMPLEMENTARES' }
    ],
    createdAt: '2026-12-14T11:28:00.000Z'
  },
  {
    id: 'builtin-danfse-v2-trindade-barbosa',
    isBuiltIn: true,
    docCategory: 'invoice',
    invoiceType: 'service',
    layoutFamily: 'DANFSE_V2_NACIONAL_RETENCOES',
    modelName: 'DANFSe v2.0 Nacional (Com Retenções) — Trindade Barbosa Análises Clínicas',
    supplierName: 'TRINDADE BARBOSA ANALISES CLINICAS LTDA',
    supplierCnpj: '13150241000169',
    supplierPhone: '(31) 9991-0000',
    supplierEmail: 'fiscal@fattocontabilidade.com.br',
    supplierAddress: 'Rua TIRADENTES, 2887, INDUSTRIAL 1A E 2A SECAO',
    supplierCity: 'Contagem / MG',
    supplierCep: '32.230-020',
    defaultCategory: 'Serviços Médicos e Laboratoriais',
    sampleNumber: '8894',
    sampleValue: 42369.79,
    sampleGrossValue: 45146.28,
    sampleRetentions: 2776.49,
    hasTaxesAndRetentions: true,
    defaultServiceDescription: 'PRESTAÇÃO DE SERVIÇOS DE SAÚDE REFERENTES A EXAMES LABORATORIAIS',
    defaultNotes: 'Totais Aproximados dos Tributos cfe. Lei nº 12.741/2012: Federais: R$ 6.072,17 ; Estaduais: R$ 0,00 ; Municipais: R$ 1.182,83',
    headerKeywords: ['DANFSE V2.0', 'TRINDADE BARBOSA ANALISES CLINICAS', 'TOTAL DAS RETENCOES', 'VALOR LIQUIDO DA NFS-E'],
    anchors: [
      { field: 'number', mode: 'next_line', labelHeader: 'NUMERO DA NFS-E' },
      { field: 'competence', mode: 'next_line', labelHeader: 'COMPETENCIA DA NFS-E' },
      { field: 'issueDate', mode: 'next_line', labelHeader: 'DATA E HORA DA EMISSAO DA NFS-E' },
      { field: 'dpsNumber', mode: 'next_line', labelHeader: 'NUMERO DA DPS' },
      { field: 'series', mode: 'next_line', labelHeader: 'SERIE DA DPS' },
      { field: 'supplierName', mode: 'next_line', labelHeader: 'NOME / NOME EMPRESARIAL' },
      { field: 'serviceDescription', mode: 'next_line', labelHeader: 'DESCRICAO DO SERVICO' },
      { field: 'grossValue', mode: 'next_line', labelHeader: 'VALOR DA OPERACAO / SERVICO' },
      { field: 'totalRetentions', mode: 'next_line', labelHeader: 'TOTAL DAS RETENCOES' },
      { field: 'totalValue', mode: 'next_line', labelHeader: 'VALOR LIQUIDO DA NFS-E' },
      { field: 'irrfValue', mode: 'next_line', labelHeader: 'IRRF' },
      { field: 'csrfValue', mode: 'next_line', labelHeader: 'CONTRIBUICOES SOCIAIS - RETIDAS' },
      { field: 'issqnValue', mode: 'next_line', labelHeader: 'ISSQN APURADO' },
      { field: 'ibsCbsTotal', mode: 'next_line', labelHeader: 'TOTAL DO IBS/CBS' },
      { field: 'notes', mode: 'section', labelHeader: 'INFORMACOES COMPLEMENTARES' }
    ],
    createdAt: '2026-12-15T09:10:00.000Z'
  },
  {
    id: 'builtin-gfd-fgts-digital',
    isBuiltIn: true,
    docCategory: 'boleto',
    layoutFamily: 'GFD_FGTS_DIGITAL',
    modelName: 'GFD — Guia do FGTS Digital (Caixa / MTE)',
    bankCode: '104',
    bankName: 'Caixa Econômica Federal (FGTS Digital)',
    beneficiaryName: 'FGTS Digital — Caixa Econômica Federal',
    beneficiaryCnpj: '00360305000104',
    especieDoc: 'GFD',
    defaultPaymentMethod: 'PIX',
    defaultCostCenterId: '3.2',
    defaultCategory: 'Folha de Pagamento & Encargos Sociais',
    headerKeywords: [
      'GFD - GUIA DO FGTS DIGITAL',
      'GUIA DO FGTS DIGITAL',
      'FGTSDIGITAL.SISTEMA.GOV.BR',
      'PAGAR ESTE DOCUMENTO ATE'
    ],
    anchors: [
      { field: 'dueDate', mode: 'next_line', labelHeader: 'PAGAR ESTE DOCUMENTO ATE' },
      { field: 'amount', mode: 'next_line', labelHeader: 'VALOR A RECOLHER' },
      { field: 'totalGuide', mode: 'inline', labelHeader: 'TOTAL DA GUIA:' },
      { field: 'documentNumber', mode: 'next_line', labelHeader: 'IDENTIFICADOR' },
      { field: 'pixCopyPaste', mode: 'next_line', labelHeader: 'PIX COPIA E COLA:' }
    ],
    createdAt: '2026-12-30T17:45:00.000Z'
  },
  {
    id: 'builtin-trct-rescisao',
    isBuiltIn: true,
    docCategory: 'boleto',
    layoutFamily: 'TRCT_RESCISAO_TRABALHISTA',
    modelName: 'TRCT — Termo de Rescisão do Contrato de Trabalho (MTE)',
    bankCode: '',
    bankName: 'Rescisão Trabalhista (TRCT)',
    beneficiaryName: '',
    beneficiaryCnpj: '',
    especieDoc: 'TRCT',
    defaultPaymentMethod: 'PIX',
    defaultCostCenterId: '3.1',
    defaultCategory: 'Folha de Pagamento & Encargos Sociais',
    headerKeywords: [
      'TERMO DE RESCISAO DO CONTRATO DE TRABALHO',
      'IDENTIFICACAO DO TRABALHADOR',
      'DISCRIMINACAO DAS VERBAS RESCISORIAS',
      'VERBAS RESCISORIAS'
    ],
    anchors: [
      { field: 'employer', mode: 'next_line', labelHeader: '01 CNPJ/CEI' },
      { field: 'worker', mode: 'next_line', labelHeader: '10 PIS/PASEP' },
      { field: 'workerCpf', mode: 'next_line', labelHeader: '18 CPF' },
      { field: 'dismissalCause', mode: 'next_line', labelHeader: '22 CAUSA DO AFASTAMENTO' },
      { field: 'dismissalDate', mode: 'next_line', labelHeader: '26 DATA DE AFASTAMENTO' },
      { field: 'grossAmount', mode: 'inline', labelHeader: 'TOTAL BRUTO' },
      { field: 'deductionsAmount', mode: 'inline', labelHeader: 'TOTAL DEDUCOES' },
      { field: 'amount', mode: 'inline', labelHeader: 'VALOR LIQUIDO' }
    ],
    createdAt: '2026-12-30T17:55:00.000Z'
  }
];

let inMemoryModels = null;

/**
 * Obtém todos os modelos aprendidos (mesclando os nativos pré-ensinados com os salvos pelo usuário)
 */
export function getCachedDocumentModels() {
  if (inMemoryModels) return inMemoryModels;

  let stored = [];
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) stored = parsed;
      }
    }
  } catch (e) {
    console.warn('Falha ao ler cache local de modelos aprendidos:', e);
  }

  const byId = new Map();
  for (const bm of BUILT_IN_DOCUMENT_MODELS) {
    byId.set(bm.id, bm);
  }
  for (const sm of stored) {
    if (sm && sm.id) {
      byId.set(sm.id, sm);
    }
  }

  inMemoryModels = Array.from(byId.values());
  return inMemoryModels;
}

/**
 * Atualiza o cache local a partir da lista sincronizada do Firestore
 */
export function setCachedDocumentModels(firestoreModels = []) {
  const byId = new Map();
  for (const bm of BUILT_IN_DOCUMENT_MODELS) {
    byId.set(bm.id, bm);
  }
  if (Array.isArray(firestoreModels)) {
    for (const fm of firestoreModels) {
      if (fm && fm.id) {
        byId.set(fm.id, fm);
      }
    }
  }

  inMemoryModels = Array.from(byId.values());
  try {
    if (typeof window !== 'undefined') {
      const customOnly = inMemoryModels.filter(m => !m.isBuiltIn || firestoreModels.some(f => f.id === m.id));
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(customOnly));
    }
  } catch (_) {
    // ignore storage quota
  }
  return inMemoryModels;
}

export function upsertLocalDocumentModel(model) {
  const current = getCachedDocumentModels();
  const idx = current.findIndex(m => m.id === model.id);
  const next = [...current];
  if (idx >= 0) next[idx] = { ...next[idx], ...model };
  else next.unshift(model);
  return setCachedDocumentModels(next);
}

export function removeLocalDocumentModel(modelId) {
  const current = getCachedDocumentModels().filter(m => m.id !== modelId);
  inMemoryModels = current;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(current.filter(m => !m.isBuiltIn)));
    }
  } catch (_) {
    // ignore
  }
  return current;
}

/**
 * Descobre automaticamente as âncoras (rótulos anteriores ou na mesma linha) a partir das linhas extraídas do PDF/OCR
 * e dos valores confirmados/corrigidos pelo usuário ao ensinar um modelo.
 */
export function buildLearnedModelPayload({
  existingId = '',
  docCategory = 'invoice',
  modelName = '',
  rawLines = [],
  fullText = '',
  fields = {},
  barcode44 = ''
}) {
  const normLines = rawLines.map(l => ({ raw: l, norm: normalizeTextToken(l) }));
  const learnedAnchors = [];

  const candidateFieldKeys = docCategory === 'boleto'
    ? ['beneficiaryName', 'agencyCode', 'documentNumber', 'nossoNumero', 'wallet', 'especieDoc', 'instructions']
    : ['number', 'series', 'dpsNumber', 'competence', 'supplierName', 'serviceDescription', 'notes'];

  for (const key of candidateFieldKeys) {
    const val = String(fields[key] || '').trim();
    if (!val || val.length < 2) continue;
    const valNorm = normalizeTextToken(val).slice(0, 38);
    if (!valNorm) continue;

    for (let i = 0; i < normLines.length; i++) {
      const ln = normLines[i];
      const pos = ln.norm.indexOf(valNorm);
      if (pos >= 0) {
        if (pos > 3) {
          const prefix = ln.raw.slice(0, pos).replace(/[:\-\s]+$/, '').trim();
          if (prefix.length >= 3 && prefix.length <= 48) {
            learnedAnchors.push({ field: key, mode: 'inline', labelHeader: normalizeTextToken(prefix) });
            break;
          }
        } else if (i > 0) {
          const prevHeader = normLines[i - 1].norm;
          if (prevHeader.length >= 3 && prevHeader.length <= 70 && !/^\d+$/.test(prevHeader)) {
            learnedAnchors.push({ field: key, mode: key === 'notes' || key === 'instructions' ? 'section' : 'next_line', labelHeader: prevHeader });
            break;
          }
        }
      }
    }
  }

  // Coleta palavras-chave de assinatura do cabeçalho (primeiras 8 linhas)
  const knownLayoutTokens = [
    'DANFSE', 'DOCUMENTO AUXILIAR DA NFS-E', 'SISTEMA NACIONAL DA NFS-E',
    'NOTA FISCAL FATURA DE SERVICOS DE COMUNICACAO ELETRONICA', 'VALOR TOTAL NFCOM', 'NFCOM', 'HUBSOFT', 'MODELO: 62',
    'PREFEITURA MUNICIPAL', 'NOTA FISCAL DE SERVICO', 'DANFE', 'CONTA AZUL',
    'FOCUS NFE', 'GINFES', 'BETHA', 'ISS.NET', 'ABRASF',
    'GFD - GUIA DO FGTS DIGITAL', 'GUIA DO FGTS DIGITAL', 'FGTSDIGITAL.SISTEMA.GOV.BR',
    'TERMO DE RESCISAO DO CONTRATO DE TRABALHO', 'VERBAS RESCISORIAS',
    'BANCO ITAU', 'BTG PACTUAL', '208-9', 'BRADESCO', 'SICOOB', 'SICREDI', 'SANTANDER', 'BANCO DO BRASIL', 'CAIXA', 'RECIBO DO PAGADOR'
  ];
  const normFull = normalizeTextToken(fullText);
  const headerKeywords = knownLayoutTokens.filter(tk => normFull.includes(tk));

  const cnpjClean = cleanDigitsOnly(docCategory === 'boleto' ? fields.beneficiaryCnpj : fields.supplierCnpj);
  const freeInfo = barcode44 ? decodeFebrabanFreeField(barcode44) : {};
  const barcodeSig = fields.barcodeAccountSignature || freeInfo.accountSignature || '';

  const autoName = modelName?.trim() || (
    docCategory === 'boleto'
      ? `Boleto ${fields.bankName || 'Bancário'} — ${fields.beneficiaryName || cnpjClean || 'Modelo'}`
      : `${fields.invoiceType === 'service' ? 'NFS-e' : 'NF-e'} — ${fields.supplierName || cnpjClean || 'Modelo'}`
  );

  if (docCategory === 'boleto') {
    return {
      id: existingId || `model-boleto-${cnpjClean || Date.now()}`,
      docCategory: 'boleto',
      layoutFamily: headerKeywords[0] || 'CUSTOM_BOLETO',
      modelName: autoName,
      bankCode: fields.bankCode || freeInfo.bankCode || '',
      bankName: fields.bankName || '',
      barcodeAccountSignature: barcodeSig,
      beneficiaryName: (fields.beneficiaryName || '').trim(),
      beneficiaryCnpj: cnpjClean,
      agencyCode: (fields.agencyCode || freeInfo.agencyCode || '').trim(),
      wallet: (fields.wallet || freeInfo.wallet || '').trim(),
      especieDoc: (fields.especieDoc || 'DM').trim(),
      sampleDocumentNumber: (fields.documentNumber || '').trim(),
      sampleValue: parseFloat(fields.amount) || 0,
      defaultInstructions: (fields.instructions || '').trim(),
      headerKeywords,
      anchors: learnedAnchors,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
  }

  return {
    id: existingId || `model-invoice-${cnpjClean || Date.now()}`,
    docCategory: 'invoice',
    invoiceType: fields.invoiceType || 'service',
    layoutFamily: headerKeywords[0] || 'CUSTOM_INVOICE',
    modelName: autoName,
    supplierName: (fields.supplierName || '').trim(),
    supplierCnpj: cnpjClean,
    supplierPhone: (fields.supplierPhone || '').trim(),
    supplierEmail: (fields.supplierEmail || '').trim(),
    supplierAddress: (fields.supplierAddress || '').trim(),
    supplierCity: (fields.supplierCity || '').trim(),
    defaultCategory: fields.serviceCategory || 'Serviços Terceirizados',
    sampleNumber: (fields.number || '').trim(),
    sampleValue: parseFloat(fields.totalValue) || 0,
    sampleGrossValue: parseFloat(fields.grossValue) || parseFloat(fields.totalValue) || 0,
    sampleRetentions: parseFloat(fields.totalRetentions) || 0,
    hasTaxesAndRetentions: Boolean(parseFloat(fields.totalRetentions) > 0 || parseFloat(fields.irrfValue) > 0 || parseFloat(fields.csrfValue) > 0 || parseFloat(fields.issqnValue) > 0),
    defaultServiceDescription: (fields.serviceDescription || '').trim(),
    defaultNotes: (fields.notes || '').trim(),
    headerKeywords,
    anchors: learnedAnchors,
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  };
}

/**
 * Executa âncoras aprendidas de um modelo sobre as linhas extraídas de um novo PDF
 */
function extractFieldsViaModelAnchors(anchors = [], rawLines = []) {
  const out = {};
  if (!Array.isArray(anchors) || anchors.length === 0 || !Array.isArray(rawLines) || rawLines.length === 0) {
    return out;
  }

  const normLines = rawLines.map(l => ({ raw: l, norm: normalizeTextToken(l) }));

  for (const anchor of anchors) {
    if (!anchor?.field || !anchor?.labelHeader) continue;
    const targetHeader = normalizeTextToken(anchor.labelHeader);
    if (!targetHeader) continue;

    for (let i = 0; i < normLines.length; i++) {
      const ln = normLines[i];
      if (!ln.norm.includes(targetHeader)) continue;

      if (anchor.mode === 'inline') {
        const idx = ln.norm.indexOf(targetHeader);
        const after = ln.raw.slice(idx + targetHeader.length).replace(/^[\s:\-]+/, '').trim();
        if (after) {
          out[anchor.field] = after;
          break;
        }
      } else if (anchor.mode === 'next_line' && i + 1 < normLines.length) {
        const candidate = normLines[i + 1].raw.trim();
        if (candidate && candidate !== '-') {
          out[anchor.field] = candidate;
          break;
        }
      } else if (anchor.mode === 'section') {
        const collected = [];
        for (let k = i + 1; k < Math.min(i + 8, normLines.length); k++) {
          const seg = normLines[k].raw.trim();
          const segNorm = normLines[k].norm;
          if (
            segNorm.startsWith('NOME DO PAGADOR') ||
            segNorm.startsWith('SACADOR/AVALISTA') ||
            segNorm.startsWith('AUTENTICACAO MECANICA') ||
            segNorm.startsWith('NOTA FISCAL DE SERVICOS ELETRONICA GERADA')
          ) {
            break;
          }
          if (seg) collected.push(seg);
        }
        if (collected.length > 0) {
          out[anchor.field] = collected.join(' ').replace(/\s+/g, ' ').trim();
          break;
        }
      }
    }
  }

  return out;
}

/**
 * Aplica os modelos aprendidos de Nota Fiscal para enriquecer 100% dos campos extraídos
 */
export function applyLearnedInvoiceModels(extracted, rawLines = [], fullText = '') {
  const models = getCachedDocumentModels().filter(m => m.docCategory === 'invoice');
  if (models.length === 0) return extracted;

  const result = { ...extracted };
  const extCnpj = cleanDigitsOnly(result.supplierCnpj);
  const normFull = normalizeTextToken(fullText);

  // 1. Match exato do Fornecedor (por CNPJ de 14 dígitos ou Nome presente no texto)
  const supplierModel = models.find(m =>
    (extCnpj && m.supplierCnpj && cleanDigitsOnly(m.supplierCnpj) === extCnpj) ||
    (m.supplierName && m.supplierName.length > 4 && normFull.includes(normalizeTextToken(m.supplierName)))
  );

  // 2. Match de Layout (ex: qualquer DANFSe v2.0 Nacional de outro fornecedor)
  const layoutModel = supplierModel || models.find(m =>
    Array.isArray(m.headerKeywords) &&
    m.headerKeywords.length > 0 &&
    m.headerKeywords.some(kw => normFull.includes(normalizeTextToken(kw)))
  );

  if (layoutModel && Array.isArray(layoutModel.anchors)) {
    const anchored = extractFieldsViaModelAnchors(layoutModel.anchors, rawLines);

    if ((!result.number || result.isFallbackNumber) && anchored.number) {
      const mNum = anchored.number.match(/\b(\d{1,12})\b/);
      if (mNum) {
        result.number = mNum[1];
        result.isFallbackNumber = false;
      }
    }
    if (!result.dpsNumber && anchored.dpsNumber) {
      const mDps = anchored.dpsNumber.match(/\b(\d{1,12})\b/);
      if (mDps) result.dpsNumber = mDps[1];
    }
    if (!result.series && anchored.series) {
      const mSer = anchored.series.match(/\b(\d{1,6})\b/);
      if (mSer) result.series = mSer[1];
    }
    if (!result.competence && anchored.competence) {
      result.competence = anchored.competence;
    }
    if ((!result.totalValue || result.totalValue <= 0) && anchored.totalValue) {
      const mVal = anchored.totalValue.match(/([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/);
      if (mVal) {
        const v = parseFloat(mVal[1].replace(/\./g, '').replace(',', '.')) || 0;
        if (v > 0) result.totalValue = v;
      }
    }
    const parseAnchoredMoney = (raw) => {
      if (!raw) return 0;
      const m = String(raw).match(/([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/);
      return m ? (parseFloat(m[1].replace(/\./g, '').replace(',', '.')) || 0) : 0;
    };
    if ((!result.grossValue || result.grossValue <= 0) && anchored.grossValue) {
      const gv = parseAnchoredMoney(anchored.grossValue);
      if (gv > 0) result.grossValue = gv;
    }
    if ((!result.totalRetentions || result.totalRetentions <= 0) && anchored.totalRetentions) {
      const rv = parseAnchoredMoney(anchored.totalRetentions);
      if (rv > 0) result.totalRetentions = rv;
    }
    if ((!result.serviceDescription || result.isFallbackDescription) && anchored.serviceDescription) {
      result.serviceDescription = anchored.serviceDescription;
      result.isFallbackDescription = false;
    }
    if (!result.notes && anchored.notes) {
      result.notes = anchored.notes;
    }
    result.matchedModelId = layoutModel.id;
    result.matchedModelName = layoutModel.modelName;
  }

  // Enriquecimento cadastral completo quando o modelo pertence especificamente a este fornecedor
  if (supplierModel) {
    result.matchedModelId = supplierModel.id;
    result.matchedModelName = supplierModel.modelName;

    if (!result.supplierCnpj && supplierModel.supplierCnpj) {
      result.supplierCnpj = cleanDigitsOnly(supplierModel.supplierCnpj);
    }
    if (
      supplierModel.supplierName && (
        !result.supplierName ||
        result.supplierName.includes('Identificado via PDF') ||
        normalizeTextToken(result.supplierName).includes('DIALIZE') ||
        (extCnpj && cleanDigitsOnly(supplierModel.supplierCnpj) === extCnpj && result.supplierName.length < supplierModel.supplierName.length)
      )
    ) {
      result.supplierName = supplierModel.supplierName;
    }
    if (!result.supplierPhone && supplierModel.supplierPhone) result.supplierPhone = supplierModel.supplierPhone;
    if (!result.supplierEmail && supplierModel.supplierEmail) result.supplierEmail = supplierModel.supplierEmail;
    if (!result.supplierAddress && supplierModel.supplierAddress) result.supplierAddress = supplierModel.supplierAddress;
    if (!result.supplierCity && supplierModel.supplierCity) result.supplierCity = supplierModel.supplierCity;
    if (supplierModel.defaultCategory && (!result.serviceCategory || result.serviceCategory === 'Serviços Terceirizados')) {
      result.serviceCategory = supplierModel.defaultCategory;
    }
    if (supplierModel.invoiceType) result.invoiceType = supplierModel.invoiceType;

    if ((!result.serviceDescription || result.isFallbackDescription) && supplierModel.defaultServiceDescription) {
      result.serviceDescription = supplierModel.defaultServiceDescription;
      result.isFallbackDescription = false;
    }
    if (!result.notes && supplierModel.defaultNotes) {
      result.notes = supplierModel.defaultNotes;
    }
  }

  return result;
}

/**
 * Aplica os modelos aprendidos de Boleto Bancário (via assinatura matemática do código de barras, CNPJ ou layout)
 */
export function applyLearnedBoletoModels(extracted, rawLines = [], fullText = '') {
  const models = getCachedDocumentModels().filter(m => m.docCategory === 'boleto');
  const result = { ...extracted };

  const freeInfo = result.barcode ? decodeFebrabanFreeField(result.barcode) : {};
  if (!result.wallet && freeInfo.wallet) result.wallet = freeInfo.wallet;
  if (!result.nossoNumero && freeInfo.nossoNumero) result.nossoNumero = freeInfo.nossoNumero;
  if (!result.agencyCode && freeInfo.agencyCode) result.agencyCode = freeInfo.agencyCode;
  if (!result.barcodeAccountSignature && freeInfo.accountSignature) {
    result.barcodeAccountSignature = freeInfo.accountSignature;
  }

  if (models.length === 0) return result;

  const extCnpj = cleanDigitsOnly(result.beneficiaryCnpj);
  const normFull = normalizeTextToken(fullText);

  // 1. Match determinístico por assinatura de conta no código de barras (ex: 341:6505:151420 ou 208:0001:00801750) ou CNPJ do beneficiário
  const normBenef = normalizeTextToken(result.beneficiaryName).replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const beneficiaryModel = models.find(m => {
    const modelNorm = normalizeTextToken(m.beneficiaryName).replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    return (
      (result.barcodeAccountSignature && m.barcodeAccountSignature && m.barcodeAccountSignature === result.barcodeAccountSignature) ||
      (extCnpj && m.beneficiaryCnpj && cleanDigitsOnly(m.beneficiaryCnpj) === extCnpj) ||
      (m.beneficiaryName && m.beneficiaryName.length > 4 && normFull.includes(normalizeTextToken(m.beneficiaryName))) ||
      (normBenef.length >= 6 && modelNorm && modelNorm.startsWith(normBenef))
    );
  });

  // 2. Match por banco / layout
  const layoutModel = beneficiaryModel || models.find(m =>
    (result.bankCode && m.bankCode && m.bankCode === result.bankCode) ||
    (Array.isArray(m.headerKeywords) && m.headerKeywords.some(kw => normFull.includes(normalizeTextToken(kw))))
  );

  if (layoutModel && Array.isArray(layoutModel.anchors)) {
    const anchored = extractFieldsViaModelAnchors(layoutModel.anchors, rawLines);
    if (!result.documentNumber && anchored.documentNumber) {
      const mDoc = anchored.documentNumber.match(/([A-Z0-9\-\/]{2,20})/i);
      if (mDoc) result.documentNumber = mDoc[1];
    }
    if (!result.instructions && anchored.instructions) {
      result.instructions = anchored.instructions;
    }
    if (!result.agencyCode && anchored.agencyCode) {
      result.agencyCode = anchored.agencyCode;
    }
    result.matchedModelId = layoutModel.id;
    result.matchedModelName = layoutModel.modelName;
  }

  if (beneficiaryModel) {
    result.matchedModelId = beneficiaryModel.id;
    result.matchedModelName = beneficiaryModel.modelName;

    if (
      !result.beneficiaryName ||
      (beneficiaryModel.beneficiaryName &&
        result.beneficiaryName.length < beneficiaryModel.beneficiaryName.length &&
        normalizeTextToken(beneficiaryModel.beneficiaryName).startsWith(normalizeTextToken(result.beneficiaryName)))
    ) {
      result.beneficiaryName = beneficiaryModel.beneficiaryName;
    }
    if (!result.beneficiaryCnpj && beneficiaryModel.beneficiaryCnpj) {
      result.beneficiaryCnpj = cleanDigitsOnly(beneficiaryModel.beneficiaryCnpj);
    }
    if (!result.agencyCode && beneficiaryModel.agencyCode) result.agencyCode = beneficiaryModel.agencyCode;
    if (!result.wallet && beneficiaryModel.wallet) result.wallet = beneficiaryModel.wallet;
    if (!result.especieDoc && beneficiaryModel.especieDoc) result.especieDoc = beneficiaryModel.especieDoc;
    if (!result.bankName && beneficiaryModel.bankName) result.bankName = beneficiaryModel.bankName;
    if (!result.instructions && beneficiaryModel.defaultInstructions) {
      result.instructions = beneficiaryModel.defaultInstructions;
    }
  }

  // Se o Nosso Número do Itaú tem 8 dígitos (ex: 00063547) e documentNumber ainda está vazio, deriva sem zeros à esquerda
  if (!result.documentNumber && result.nossoNumero) {
    const stripped = result.nossoNumero.replace(/^0+/, '');
    if (stripped) result.documentNumber = stripped;
  }

  return result;
}
