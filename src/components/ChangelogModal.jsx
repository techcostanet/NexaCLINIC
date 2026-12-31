import React from 'react';
import { X, Megaphone, Calendar, CheckCircle2, ArrowRight } from 'lucide-react';

export default function ChangelogModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const updates = [
    {
      version: 'v5.0.164',
      date: '31/12/2026',
      title: 'Nex-Ai CLINIC (.HR / Portal) — Portal Multi-Unidade & Seletor de Campos',
      description: 'Portal da Empresa adaptado para Betim e Taguatinga (sem exibir Betim), login por qualquer CPF ativo e novo seletor Campos no .HR substituindo o botão duplicado Colaborador.',
      changes: [
        { type: 'Portal Multi-Unidade', text: 'Marca limpa sem menção a Betim, UF/placeholders neutros e login por CPF funcionando para qualquer colaborador ativo de Betim e Taguatinga (CLT ou PJ).' },
        { type: 'Seletor de Campos', text: 'Novo botão Campos (no lugar do + Colaborador duplicado) com 25 campos em 5 grupos (Pessoais, Documento, Endereço, Contato e Bancários) e configuração por unidade (Todas, Betim ou Taguatinga).' }
      ]
    },
    {
      version: 'v5.0.163',
      date: '31/12/2026',
      title: 'Nex-Ai CLINIC (.HR Taguatinga) — Importação de 52 Funcionários & 16 Médicos PJ',
      description: 'Importação completa da planilha de colaboradores de Taguatinga para o Firestore com padronização de cargos, departamentos, CPFs, endereços, CNS e vínculo PJ confirmado para toda a equipe médica.',
      changes: [
        { type: 'Importação Taguatinga', text: '52 colaboradores cadastrados na unidade Taguatinga (33 CLT, 3 Equipe Multi PJ e 16 Médicos PJ), com IDs determinísticos por CPF e zero duplicidades.' },
        { type: 'Equipe Médica PJ', text: 'Todos os 16 médicos estão confirmados com contractType: PJ no Firestore (15 com CNS/susCard preenchido).' }
      ]
    },
    {
      version: 'v5.0.162',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Leitura Nativa de TRCT (Rescisões) & Suporte a Chave PIX',
      description: 'Ensina o motor de leitura a reconhecer nativamente o TRCT (Termo de Rescisão do Contrato de Trabalho), adiciona suporte a Chaves PIX no campo Código e importa os 2 TRCTs de Betim.',
      changes: [
        { type: 'Novo Modelo', text: 'Parser de documentos e motor de modelos passam a reconhecer TRCT (com ou sem PIS/PASEP), extraindo da página 1 o trabalhador, CPF, admissão, afastamento, código/causa, categoria, bruto, deduções, valor líquido e vencimento legal CLT (+10 dias).' },
        { type: 'Chave PIX', text: 'Campo Código e botões Copiar (tabela e preview) passam a aceitar e identificar Chaves PIX (CPF, CNPJ, e-mail, telefone e EVP) sem remover pontuação ou letras.' },
        { type: 'Betim', text: 'Importados os TRCTs Pendentes de Jhonatan Junio Pereira dos Santos (R$ 1.574,85, prazo 02/01/2027, PIX 128.479.486-51) e Gabrielly Gonçalves Duarte (R$ 340,89, prazo 03/01/2027, PIX 142.584.116-39) no centro 3.1.' }
      ]
    },
    {
      version: 'v5.0.161',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Leitura Nativa de Guia GFD (FGTS Digital / PIX)',
      description: 'Ensina o leitor de boletos a reconhecer nativamente a GFD — Guia do FGTS Digital (regular ou Consignado) com PIX Copia e Cola EMV, e cadastra a guia de Consignado 10/2026 de Taguatinga.',
      changes: [
        { type: 'Novo Modelo', text: 'Parser de boletos (PDF e imagem) e motor de modelos passam a reconhecer GFD — Guia do FGTS Digital, extraindo vencimento, valor, identificador, competência, tag, composição, empregador, unidade (Betim ou Taguatinga) e PIX Copia e Cola.' },
        { type: 'Contas a Pagar', text: 'Importação de GFD preenche automaticamente fornecedor, descrição, nº documento, centro 3.2, categoria, pagamento PIX, unidade detectada e preserva espaços legítimos do EMV no campo Código e no botão Copiar.' },
        { type: 'Taguatinga', text: 'Cadastrada a GFD Consignado Comp. 10/2026 (Identificador 0526123082695523-0, vencimento 31/12/2026, R$ 3.183,90) como Pendente em Contas a Pagar de Taguatinga.' }
      ]
    },
    {
      version: 'v5.0.160',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Sincronização de Unidade ao Editar Acordo & VFB em Taguatinga',
      description: 'Migra os 6 lançamentos do acordo VFB BRASIL LTDA para a unidade Taguatinga e faz a edição de acordos propagar automaticamente Unidade e Centro de Custo para as parcelas em Contas a Pagar.',
      changes: [
        { type: 'Correção VFB', text: 'Os 6 lançamentos vinculados ao acordo VFB BRASIL LTDA (4 pagos + 2 pendentes, total R$ 75.394,74) foram atualizados para Taguatinga (unitId: taguatinga).' },
        { type: 'Sync Automático', text: 'Ao editar um acordo e alterar Unidade ou Centro de Custo, todas as parcelas vinculadas em Contas a Pagar são sincronizadas automaticamente em lote.' }
      ]
    },
    {
      version: 'v5.0.159',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Cadastro de Centros de Custo (Empréstimo & Despesa Pessoal)',
      description: 'Adiciona o gerenciamento completo de Centros de Custo direto no cabeçalho do módulo Financeiro (botão Centros) e cadastra os centros 5.4 Empréstimo e 5.5 Despesa Pessoal.',
      changes: [
        { type: 'Novos Centros', text: 'Cadastrados em cost_centers os centros 5.4 (Empréstimo) e 5.5 (Despesa Pessoal), totalizando 33 centros disponíveis em Pagar, Acordos, Orçamento e Dashboard.' },
        { type: 'Tela de Gestão', text: 'Novo botão Centros no topo do .FINANCE abrindo modal com criação (sugestão automática de código), busca, edição, contador de títulos vinculados e exclusão.' }
      ]
    },
    {
      version: 'v5.0.158',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Acordos Personalizados & Acordo VFB BRASIL LTDA',
      description: 'Adiciona suporte a acordos personalizados (entrada, honorários, múltiplos beneficiários, valores/datas livres e status inicial pago/pendente) e registra o acordo judicial VFB BRASIL LTDA com parcelas anteriores quitadas.',
      changes: [
        { type: 'Modo Personalizado', text: 'Novo seletor Padrão | Personalizado no formulário de Acordos com gerador rápido (Entrada + N parcelas), linhas editáveis de Etiqueta, Beneficiário, Documento (CNPJ/CPF), Vencimento, Valor, Status (Pago/Pendente) e Dados (Banco/PIX).' },
        { type: 'Integração & Detalhes', text: 'Geração de lançamentos no Contas a Pagar respeita beneficiário, documento, dados bancários e status inicial; tabela exibe selo Personalizado / Variável e o modal de detalhes inclui a coluna Beneficiário.' },
        { type: 'Acordo VFB BRASIL', text: 'Registrado em Betim o acordo VFB BRASIL LTDA (30.949.099/0001-33) — Total R$ 75.394,74: 4 lançamentos quitados (R$ 52.776,32 até 05/12/2026) e 2 parcelas pendentes (05/01/2027 e 05/02/2027, R$ 22.618,42).' }
      ]
    },
    {
      version: 'v5.0.157',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.SAFE) — Sem Pré-marcação Conforme nos Checklists',
      description: 'Remove a pré-seleção automática de Conforme em todas as abas de checklist do SESMT, exigindo marcação explícita de cada item antes de salvar.',
      changes: [
        { type: 'Todos os Checklists', text: 'Resíduos, EPI, Copa, Extintores, Hidrantes, Subestação e Geradores agora abrem e são resetados sem nenhum item marcado (status Pendente).' },
        { type: 'Validação Obrigatória', text: 'Bloqueia o salvamento enquanto houver itens pendentes e exibe a contagem exata de pendências na barra de resumo de cada formulário.' }
      ]
    },
    {
      version: 'v5.0.156',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.SAFE) — Contagem Dinâmica de Extintores e Hidrantes no Histórico',
      description: 'Remove os valores fixos de 21 Extintores e 6 Hidrantes no histórico, formulários e relatórios do SESMT para refletir sempre a quantidade real cadastrada/vistoriada.',
      changes: [
        { type: 'Histórico Dinâmico', text: 'SesmtHistory agora exibe a contagem real de cada vistoria (ex.: Geral (18 Extintores)) com fallback dinâmico para os equipamentos ativos do cadastro.' },
        { type: 'Formulários & Relatórios', text: 'Removidos fallbacks fixos de 21 extintores e 6 hidrantes em WeeklyFireExtinguisherForm, WeeklyFireHydrantForm e SesmtReportsModal (média vistoriada calculada dinamicamente).' }
      ]
    },
    {
      version: 'v5.0.155',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.SERVICE > T.I.) — Atender Automático & Reenvio de E-mails SMTP',
      description: 'Clicar em Atender já move o chamado para Em Atendimento automaticamente, e a aba T.I. exibe alerta de falhas SMTP com reenvio agrupado pela nuvem.',
      changes: [
        { type: 'Atendimento Ágil', text: 'Botão Atender (Tabela, Cards e Kanban) move chamados em Aberta ou Em Triagem imediatamente para Em Atendimento, atribuindo o técnico e disparando notificação.' },
        { type: 'SMTP & Reenvio', text: 'Nova Cloud Function retryFailedItEmails e banner na aba T.I. com botão Reenviar (agrupa atualizações antigas pelo envio mais recente de cada chamado/destinatário) e sanitização (.trim) de credenciais SMTP.' }
      ]
    },
    {
      version: 'v5.0.154',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Visualização Compacta Otimizada em Contas a Pagar',
      description: 'Reduz drasticamente a largura das colunas na visualização compacta de Contas a Pagar para caber em uma única tela desktop, mantendo todos os dados acessíveis via tooltip.',
      changes: [
        { type: 'Cabeçalhos Compactos', text: 'renderSortableHeader suporta modo compacto com padding/fonte reduzidos e abreviações (NF, Bol., P., Venc., Valor) com tooltip completo.' },
        { type: 'Colunas Enxutas', text: 'Colunas estreitas ajustadas ao conteúdo (width: 1%), boleto apenas com ícones, data curta DD/MM/AA, valores tabulares sem minWidth inflado, status conciso e remoção de badges redundantes (preservados no tooltip).' }
      ]
    },
    {
      version: 'v5.0.153',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (Global) — Versão Sempre Visível & Persistência de Tela no F5',
      description: 'Exibe o número da versão no topo fixo de todos os módulos e no seletor de portais, e mantém o usuário no mesmo módulo e aba ao pressionar F5.',
      changes: [
        { type: 'Versão Global', text: 'A versão atual (v5.0.153) aparece permanentemente na Navbar fixa de todos os módulos (e no menu mobile) e no cabeçalho/rodapé do seletor de portais, abrindo as novidades ao clicar.' },
        { type: 'Persistência no F5', text: 'Novo hook usePersistedTab e persistência em sessionStorage em App.jsx e nos 15 módulos principais: ao atualizar a página com F5, o sistema permanece no mesmo módulo e aba (limpando ao sair ou trocar de usuário).' }
      ]
    },
    {
      version: 'v5.0.152',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Vencimento do Boleto no Modal de Baixa',
      description: 'Exibe a data de vencimento do título/boleto diretamente no modal de Baixa e Baixa Parcial, sinaliza atrasos e diferencia divergência da linha digitável.',
      changes: [
        { type: 'Vencimento Visível', text: 'Mostra Vencimento (DD/MM/AAAA) no resumo do modal com badge Vencido quando atrasado, e linha extra Boleto quando a data decodificada da linha digitável divergir do cadastro.' },
        { type: 'Clareza UI', text: 'Título dinâmico (Baixa ou Baixa Parcial), exibição de Total, Pago e Saldo restante, e campo de data renomeado para Pagamento.' }
      ]
    },
    {
      version: 'v5.0.151',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Hotfix Crítico de Baixa Parcial & Blindagem do Módulo',
      description: 'Corrige o crash ReferenceError: partialPaymentDate is not defined ao abrir a baixa de títulos e reforça a estabilidade, estorno e sincronização do módulo Financeiro.',
      changes: [
        { type: 'Hotfix Baixa Parcial', text: 'Declarado o estado partialPaymentDate (com helper openPartialPaymentModal em todos os 6 pontos de abertura e reset ao fechar), validação de valor > 0, arredondamento seguro de centavos e sincronização com Compras ao quitar.' },
        { type: 'Estorno & Acordos', text: 'handleTogglePayableStatus e handleToggleReceivableStatus agora usam isItemPaid e ajustam amountPaid corretamente ao baixar/estornar; edição manual de título vinculado também sincroniza o progresso do acordo.' },
        { type: 'Blindagem & Unidades', text: 'Protegidos acessos a supplier, category, client, date e amount contra valores nulos/indefinidos em cards, conciliação e resumo OFX; lançamentos manuais e conciliação rápida preservam a unidade ativa.' }
      ]
    },
    {
      version: 'v5.0.150',
      date: '30/12/2026',
      title: 'Nex-Ai CLINIC (.SERVICE / T.I. & Portal /ti) — Card T.I., SMTP Completo, Prints Ctrl+V, SLA & Reabertura 48h',
      description: 'Identidade T.I. destacada no módulo Manutenção, notificações SMTP reais em todas as ações, chamados clicáveis com conversa bilateral, colagem direta de prints (Ctrl+V), alertas automáticos de SLA (75%/vencido) e reabertura em até 48h.',
      changes: [
        { type: 'Card & Identidade', text: 'Card e cabeçalho atualizados para Manutenção, Engenharia & T.I. (Nex-Ai.SERVICE — Engenharia & T.I.).' },
        { type: 'SMTP em Todo Evento', text: 'Abertura, edição, mudança de status, resposta da T.I. e resposta/cobrança do solicitante disparam e-mail SMTP real (com resolução do e-mail de notificação em contas @nexa.com e anexo CID de prints).' },
        { type: 'Prints (Ctrl+V) & Reabertura', text: 'Todos os chamados em Tabela, Cards, Kanban e /ti são clicáveis para responder com Ctrl+V ou anexo de imagem, e chamados resolvidos podem ser reabertos pelo solicitante em até 48h.' },
        { type: 'Alertas SLA (Cloud Functions)', text: 'Agendador scheduledItSlaAlerts (a cada 30 min) envia alerta SMTP automático para T.I. e gestores quando um chamado atinge 75% do prazo ou vence.' }
      ]
    },
    {
      version: 'v5.0.149',
      date: '29/12/2026',
      title: 'Nex-Ai CLINIC (.SERVICE > T.I.) — Redesign Responsivo do Portal /ti & Login por E-mail',
      description: 'Novo visual corporativo responsivo para PC e celular no portal /ti, com login exclusivo por e-mail, visão unificada dos chamados e 9 categorias.',
      changes: [
        { type: 'Visual & Responsividade', text: 'Novo design corporativo com 2 colunas no PC (Novo Chamado + Chamados) e adaptação completa ao celular.' },
        { type: 'Login por E-mail', text: 'Acesso simples apenas com e-mail (sem senha) para abrir chamados e visualizar os abertos ou em cópia como gestor.' },
        { type: 'Formulário Enxuto', text: 'Removidos Nome, Dica rápida, Foto e aba Acompanhar; adicionadas 3 categorias (E-mail, Telefonia e Segurança).' }
      ]
    },
    {
      version: 'v5.0.148',
      date: '29/12/2026',
      title: 'Nex-Ai CLINIC (.SERVICE > T.I.) — E-mail do Gestor em Cópia nos Chamados',
      description: 'Permite informar um e-mail opcional de gestor na abertura, gestão ou edição de chamados de T.I. (portal /ti e painel interno) para ciência automática de todas as atualizações.',
      changes: [
        { type: 'Campo Gestor', text: 'Novo campo opcional Gestor no portal público /ti, na abertura interna, na gestão e na edição do chamado.' },
        { type: 'Cópia Automática', text: 'Envia e-mail dedicado para o gestor na abertura, mudanças de status, comentários técnicos e encerramento, permitindo também consulta em Acompanhar pelo e-mail.' }
      ]
    },
    {
      version: 'v5.0.147',
      date: '29/12/2026',
      title: 'Nex-Ai CLINIC (.SERVICE > T.I.) — Portal Público /ti, E-mail SMTP Real, Licenças, Wiki em Nuvem, CSAT & Relatórios',
      description: 'Evolução completa da aba T.I. com portal público simples para celular e PC (/ti) exigindo e-mail obrigatório para atualizações, alertas automáticos de vencimentos, abertura automática de chamado crítico na ronda, Wiki em nuvem com autoajuda, CSAT 1–5 estrelas e relatório executivo.',
      changes: [
        { type: 'Portal Público (/ti)', text: 'Abertura rápida sem login com e-mail obrigatório, QR Code de ativos (/ti?ativo=...), anexo de foto comprimida, autoajuda Wiki e aba Acompanhar.' },
        { type: 'E-mail Real + CSAT', text: 'Entrega real via SMTP (fila mail) em abertura, atualização, Kanban e encerramento com link direto de avaliação 1–5 estrelas (/ti?avaliar=...).' },
        { type: 'Ronda, Ativos & Wiki', text: 'Falha na Ronda abre chamado Crítico (2h) + e-mail; QR de ativos corrigido com histórico e selo Vilão; Wiki editável em nuvem (it_wiki_articles).' },
        { type: 'Licenças & Relatórios', text: 'Controle de Certificados/Licenças/Domínios/Garantias com alerta diário (30d/7d) e Relatório Executivo mensal em Excel (.xlsx) e PDF A4.' }
      ]
    },
    {
      version: 'v5.0.146',
      date: '29/12/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Nutrição) — Nova Ficha TRS (/trs) & Sub-abas Reorganizadas',
      description: 'Implantado o 2º formulário oficial da Nutrição (Ficha de Anamnese Nutricional – TRS HD/DP) com banco, KPIs, cards, PDF 2 páginas e link público exclusivo (/trs), e reorganizadas as sub-abas de Nutrição.',
      changes: [
        { type: 'Sub-abas Reorganizadas', text: 'Nutrição agora agrupa Marmitas, Sobras e Estoque lado a lado, separados de Pacientes, Anamnese e TRS.' },
        { type: 'Link Exclusivo (/trs)', text: 'Nova rota pública https://nexa-index.web.app/trs (CPF obrigatório, vínculo automático via Cloud Function) separada do link /nutricao.' },
        { type: 'Ficha TRS + PDF + KPIs', text: 'Todas as 5 seções (incluindo Recordatório 24h com 6 refeições), coleção multi_nutrition_trs, 6 KPIs clicáveis, 4 cards analíticos, PDF oficial de 2 páginas e exportação Excel (.xlsx).' }
      ]
    },
    {
      version: 'v5.0.145',
      date: '29/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG > Financeiro) — Backup Semanal Automático em Excel via E-mail',
      description: 'Agendamento automático toda segunda-feira às 08:00 enviando as planilhas Excel de Contas a Pagar, Contas a Receber e Acordos para financeiro@dialize.com.br usando o SMTP já configurado no sistema.',
      changes: [
        { type: '3 Planilhas + Resumo', text: 'Gera em memória Contas_a_Pagar.xlsx, Contas_a_Receber.xlsx e Acordos.xlsx (sem custo de Storage) com resumo executivo no corpo do e-mail.' },
        { type: 'Painel em .CONFIG', text: 'Novo card Backup em .CONFIG > Financeiro com Dia, Horário, Escopo (Completa ou Atual), Destinatários, seleção de planilhas, botões Testar/Enviar e Histórico.' }
      ]
    },
    {
      version: 'v5.0.144',
      date: '28/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Integração Acordos ↔ Pagar, CNPJ/Centro & 34 Parcelas NIPRO',
      description: 'Integração completa entre a aba Acordos e o Contas a Pagar com geração automática de parcelas, progresso bidirecional, busca por CNPJ, Centro de Custo, modal de detalhamento e 34 parcelas da NIPRO geradas no Firestore.',
      changes: [
        { type: 'Acordos ↔ Contas a Pagar', text: 'Geração automática em lote (saveAgreementInstallmentsBatch) ao criar acordos, exclusão segura apenas das pendentes (deleteAgreementPendingPayables) e sincronização automática do progresso (Ativo → Quitado).' },
        { type: 'CNPJ, Centro & Modal', text: 'Busca por CNPJ (base local + BrasilAPI), seletor de Centro, cálculo automático Parcelas/Parcela/Total com prévia da data final e modal detalhado clicável com atalhos Baixar, Estornar e Parcial.' },
        { type: 'Acordo NIPRO (34x)', text: 'Geradas 34 parcelas de R$ 184.728,89 (total R$ 6.280.782,26, CC 1.1) de 25/01/2027 até 25/10/2029 no Firestore de Betim.' }
      ]
    },
    {
      version: 'v5.0.143',
      date: '28/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE Betim) — Conciliação Contas a Pagar, Fornecedores & Acordo NIPRO',
      description: 'Registro das atualizações de dados financeiras de Betim no Firestore: conciliação completa por CNPJ, novos fornecedores, saneamento de notas divergentes, limpeza de metadados e criação do acordo parcelado da NIPRO.',
      changes: [
        { type: 'Conciliação & Novos Títulos', text: '212 títulos confrontados com CNPJ, 18 novos lançamentos importados (R$ 165.703,48), 2 títulos anteriores vinculados ao supplierId oficial e 17 atualizados para Atrasado.' },
        { type: 'Fornecedores & Saneamento', text: 'Cadastrados GDSUL (29.028.142/0004-91), MART MINAS (04.737.552/0071-40) e filial NIPRO (13.333.090/0009-31); NF 167 removida (mantida NF 164), NF 3417 mantida Pendente e campo amountCorrectedFrom removido dos 13 títulos.' },
        { type: 'Acordo NIPRO', text: 'Criado acordo ativo de 34x de R$ 184.728,89 (total R$ 6.280.782,26), vencimento todo dia 25 de 25/01/2027 até 25/10/2029.' }
      ]
    },
    {
      version: 'v5.0.142',
      date: '28/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG > Usuários) — Colunas Sem Corte, Busca & Visualizações Compacto / Normal / Cards',
      description: 'Corrigido o corte lateral das colunas Status e Ações na aba Usuários do módulo .CONFIG, adicionada busca rápida e implementados os 3 modos de visualização (Compacto como padrão, Normal e Cards).',
      changes: [
        { type: 'Visualizações', text: 'Seletor com persistência em localStorage: Compacto (padrão, com selo RH e ações em ícones para caber 100% na tela), Normal (coluna Funcionário dedicada e botões com texto) e Cards.' },
        { type: 'Correção de Layout', text: 'Contêiner tableCard alterado de overflow: hidden para overflowX: auto e padding explícito nas células para eliminar cortes horizontais.' },
        { type: 'Busca & Manual', text: 'Campo de busca instantânea por usuário, login, e-mail, perfil ou funcionário + contador de registros e manual atualizado.' }
      ]
    },
    {
      version: 'v5.0.141',
      date: '28/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG) — Exceções Individuais de Módulos por Usuário & Coluna Reuso',
      description: 'Permite liberar módulos extras além do perfil ou remover módulos herdados do perfil para usuários específicos em .CONFIG > Usuários, com aplicação em tempo real e sem afetar os demais colaboradores.',
      changes: [
        { type: 'Módulos por Usuário', text: 'Nova coluna Módulos, botão rápido e grade nos modais Novo e Editar com status Perfil, Extra, Removido e botão Restaurar (trava de segurança impede admin de remover Configurações de si mesmo).' },
        { type: 'Persistência & Tempo Real', text: 'Novo campo moduleOverrides salvo com substituição atômica no Firestore via updateDoc, refresh ao abrir o seletor de portais e sincronização imediata da sessão atual.' },
        { type: 'Perfis & Manual', text: 'Adicionada a coluna Reuso na matriz da aba Perfis, aplicados rótulos concisos no modal de usuários e atualizado o manual do módulo .CONFIG.' }
      ]
    },
    {
      version: 'v5.0.140',
      date: '24/12/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Nutrição / .BI) — Escore MIS Automático, LIS, PDF Oficial & Indicadores',
      description: 'Integração completa do Escore MIS (Kalantar-Zadeh et al., 2001) conectando o link público /nutricao, exames laboratoriais LIS (Albumina e TIBC/CTLF), PDF oficial A4 e indicadores automáticos no .BI.',
      changes: [
        { type: 'Escore MIS Automático', text: '10 componentes (0–30 pts) com pontuação automática de IMC, Albumina/TIBC (LIS), tempo em diálise e respostas do paciente, além de Guia Rápido de exame físico embutido.' },
        { type: 'Link Público (/nutricao)', text: 'Auto-seleção de tratamento, turno e sala via CPF + 2 perguntas simples (alteração de peso 3–6m e capacidade funcional) que alimentam o MIS.' },
        { type: 'PDF Oficial & .BI', text: 'Botão PDF gerando a Ficha MIS A4 (com guia na página 2), coluna/KPI MIS na aba Anamnese, Excel atualizado e 2 novos indicadores automáticos no módulo .BI.' }
      ]
    },
    {
      version: 'v5.0.139',
      date: '22/12/2026',
      title: 'Nex-Ai CLINIC (.HR / Portal) — Opções Limpas sem Prefixos Numéricos',
      description: 'Removidos os números iniciais da exibição das listas de Documento, Tipo e Logradouro no Portal do Colaborador e na ficha do RH, mantendo os códigos oficiais salvos para exportação Sicoob.',
      changes: [
        { type: 'UX Limpa', text: 'Dropdowns de Documento, Tipo e Logradouro exibem somente o texto (ex.: RESIDENCIAL, RUA, CARTEIRA DE IDENTIDADE), preservando internamente o código Sicoob na planilha exportada.' }
      ]
    },
    {
      version: 'v5.0.138',
      date: '22/12/2026',
      title: 'Nex-Ai CLINIC (.HR / Portal) — Formulário Sicoob Obrigatório & Contador Zerado',
      description: 'Portal do Colaborador atualizado com todos os campos obrigatórios para abertura da Conta Salário Sicoob (Documento, Endereço com ViaCEP, Contato e Bancários) e contador zerado no RH para nova campanha.',
      changes: [
        { type: 'Portal Completo (Obrigatório)', text: 'Todos os 20 campos obrigatórios (incluindo Complemento) divididos em Documento, Endereço (com busca ViaCEP), Contato e Bancários/PIX, já pré-preenchidos com o cadastro do RH.' },
        { type: 'Contador Zerado (0/135)', text: 'Nova confirmação salaryAccountConfirmed reinicia o acompanhamento em .HR > Funcionários sem perder dados antigos.' },
        { type: 'Modal Pendentes', text: 'Nova coluna Pendência destacando os blocos faltantes (Documento, Endereço, Contato, Bancários ou Aguardando Portal) com cobrança via WhatsApp.' }
      ]
    },
    {
      version: 'v5.0.137',
      date: '22/12/2026',
      title: 'Nex-Ai CLINIC (.HR) — Exportação Sicoob Conta Salário Massiva & Novos Campos',
      description: 'Exportação bancária expandida para o modelo Sicoob Abertura de Conta Salário Massiva (17 colunas sem Tipo Cartão) com novos campos estruturados na ficha e base de funcionários atualizada (sem demitidos).',
      changes: [
        { type: 'Exportação Sicoob (.xlsx)', text: 'Planilha com 3 abas: Abertura Conta Salário (17 colunas oficiais sem Tipo Cartão), Dados Bancários (sem coluna PIN) e Dados (tabelas de domínio).' },
        { type: 'Ficha do Colaborador', text: 'Novos campos Documento, Órgão, UF, Emissão, Tipo, Logradouro, Número, Complemento, Bairro, Departamento e Empresa, além dos status Afastado e Aguardando Ativação.' },
        { type: 'Base Sincronizada', text: '132 colaboradores atualizados (122 endereços estruturados automaticamente), 1 reativado e 2 novos cadastrados no Firestore, ignorando os 231 registros Demitido.' }
      ]
    },
    {
      version: 'v5.0.136',
      date: '22/12/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Psicologia) — Link Público /psicologia, CPF Obrigatório, KPIs & Relatórios',
      description: 'Formulário oficial Relatório de Avaliação e Conduta da Psicologia conectado ao Firestore com link público curto (/psicologia), vínculo obrigatório por CPF, 6 KPIs clicáveis, 4 cards analíticos e consolidação de Nutrição e Psicologia nos Relatórios do .MULTI.',
      changes: [
        { type: 'Link Público (/psicologia)', text: 'Rota curta https://nexa-index.web.app/psicologia acessível sem login/senha, com QR Code e envio por WhatsApp na aba Psicologia > Anamnese.' },
        { type: 'Vínculo por CPF', text: 'Validação obrigatória de CPF (11 dígitos) consultando a Cloud Function lookupPatientByCpfForPsychology para pré-preencher e conectar ao prontuário.' },
        { type: 'KPIs & Cards Analíticos', text: '6 KPIs clicáveis (Respondidos, Prioritários, Solicitações, Ansiedade, Sono, Apoio) + 4 cards analíticos (Emocional, Sono, Apoio e Assuntos) + exportação Excel (.xlsx).' },
        { type: 'Relatórios .MULTI', text: 'Modal Relatórios Multiprofissionais expandido para 8 relatórios incluindo Nutrição (Completa e Risco) e Psicologia (Completa e Prioritários/Solicitações).' }
      ]
    },
    {
      version: 'v5.0.135',
      date: '22/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Auditoria Clicável por Centro de Custo & Reclassificação Direta',
      description: 'Card Distribuição de Despesas aprimorado para abrir diretamente as contas a pagar de cada Centro de Custo com busca, troca rápida de centro e reclassificação instantânea para auditoria.',
      changes: [
        { type: 'Detalhamento por Centro', text: 'Cada linha do card Distribuição de Despesas abre o modal filtrado com as contas a pagar vinculadas àquele Centro de Custo (ou itens sem centro), exibindo Fornecedor, CNPJ, Nota, Categoria, Vencimento, Valor e Status.' },
        { type: 'Reclassificação Imediata', text: 'Adicionado seletor direto de Centro de Custo na própria linha do detalhamento (atualizando Firestore e totais em tempo real), além dos botões Editar e Baixar.' },
        { type: 'Base Betim (392 Fornecedores)', text: 'Sincronizada a lista oficial de 392 fornecedores de Betim (25 novos, 48 atualizados) e re-vinculados os títulos de Dezembro/2026 com seus CNPJs oficiais.' }
      ]
    },
    {
      version: 'v5.0.134',
      date: '21/12/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Nutrição) — Link Público /nutricao, Vínculo por CPF & KPIs Analíticos',
      description: 'Formulário oficial Relatório de Avaliação e Conduta Nutricional conectado ao banco real no Firestore com link público curto sem login/senha (/nutricao), exigência de CPF para vínculo automático, cálculo de IMC e novos KPIs/cards analíticos.',
      changes: [
        { type: 'Link Público (/nutricao)', text: 'Rota curta https://nexa-index.web.app/nutricao acessível sem login/senha, com QR Code e envio rápido por WhatsApp na sub-aba Nutrição > Anamnese.' },
        { type: 'Vínculo por CPF', text: 'Validação obrigatória de CPF (11 dígitos) consultando a Cloud Function lookupPatientByCpfForNutrition para pré-preencher dados/peso seco e conectar ao prontuário correto.' },
        { type: 'KPIs & Cards Analíticos', text: '6 KPIs clicáveis (Respondidos, Risco, Apetite, Deglutição, Náuseas, Lesões) + 4 cards analíticos (Apetite, IMC, Intestino e Consumo) e exportação Excel (.xlsx).' }
      ]
    },
    {
      version: 'v5.0.133',
      date: '21/12/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Social) — Link Público /social, Vínculo por CPF & KPIs Analíticos',
      description: 'Formulário oficial Anamnese Social – Paciente Renal conectado ao banco de dados real no Firestore com link público curto sem login/senha (/social), exigência de CPF para vínculo automático e novos KPIs/cards analíticos.',
      changes: [
        { type: 'Link Público (/social)', text: 'Rota curta https://nexa-index.web.app/social acessível sem login/senha, com QR Code e envio rápido por WhatsApp na aba Social.' },
        { type: 'Vínculo por CPF', text: 'Validação obrigatória de CPF (11 dígitos) consultando a Cloud Function lookupPatientByCpfForSocial para pré-preencher e conectar automaticamente ao paciente correto.' },
        { type: 'KPIs & Cards Analíticos', text: '6 KPIs clicáveis (Respondidos, Prioritários, Alimentos, Transporte, Risco, Contato) + 4 cards de distribuição (Renda, Moradia, Transporte e Apoio) usando dados reais do Firestore.' }
      ]
    },
    {
      version: 'v5.0.132',
      date: '21/12/2026',
      title: 'Nex-Ai CLINIC (.PURCHASING / .CONFIG) — Aprovação Direta pelo Gestor & Todas as Contagens Visíveis',
      description: 'Fluxo de aprovação simplificado diretamente no Gestor (mantendo opção do Diretor salva em .CONFIG > Compras) e visualização consolidada de todas as contagens para o Gestor na aba Contagem.',
      changes: [
        { type: 'Aprovação Simplificada', text: 'Gestor aprova e libera diretamente para cotação/compra (4 etapas); a segunda alçada do Diretor fica preservada e ativável em .CONFIG > Compras > Aprovação.' },
        { type: 'Contagens do Gestor', text: 'Aba Contagem abre diretamente com todas as contagens de todos os solicitantes (tanto da aba Contagem quanto das quantidades contadas dentro dos pedidos), com filtros por Solicitante e Setor.' }
      ]
    },
    {
      version: 'v5.0.131',
      date: '18/12/2026',
      title: 'Nex-Ai CLINIC (.CLINIC) — Importação LIS de Exames (587 Pacientes) & Mapa Resumo em Paisagem',
      description: 'Integrado integralmente o novo arquivo XML de exames laboratoriais (100% conectado aos pacientes) e criado o relatório 13 (Mapa Resumo de Exames em Paisagem) aproveitando ao máximo a folha A4.',
      changes: [
        { type: 'Exames Importados (100%)', text: '587 solicitações de exames do arquivo RES_17122026_1210.xml integradas a 100% dos respectivos pacientes no prontuário (.CLINIC), elevando o histórico para 2.776 sessões laboratoriais.' },
        { type: 'Mapa Resumo (Paisagem)', text: 'Novo relatório 13 em .CLINIC > Relatórios > Exames com pacientes em linhas e exames em colunas, filtro por Mês, compactação automática de colunas vazias, destaques SBN em vermelho e PDF/Impressão A4 Paisagem de alta densidade.' }
      ]
    },
    {
      version: 'v5.0.130',
      date: '18/12/2026',
      title: 'Nex-Ai CLINIC (.SERVICE) — 4 Checklists Preventivos DIALIZE, Abertura Automática Mensal, Foto Obrigatória & Assinatura Digital',
      description: 'Implantados os 4 checklists preventivos oficiais da clínica (HD Nipro Anual, Reprocessadora SAUBERN Semestral, Osmose Fixa e Portátil Mensais com foto obrigatória), abertura mensal automática de OS preventivas, bloqueio automático por "Não liberado" e assinatura digital em tela.',
      changes: [
        { type: '4 Checklists Oficiais', text: 'Nova aba Checklists + integração na OS com todos os itens de HD Nipro (30 itens, 365d), Reprocessadora SAUBERN (23 itens, 180d), Osmose Fixa (34 itens, 30d) e Osmose Portátil (14 itens, 30d) e emissão em PDF A4.' },
        { type: 'Foto Obrigatória (Osmoses)', text: 'Anexo fotográfico via câmera/galeria no Firebase Storage obrigatório para salvar checklist e concluir OS Preventiva de Osmoses.' },
        { type: 'Abertura Automática & Bloqueio', text: 'Cloud Function agendada todo dia 1º (+ botão Gerar Lote no Cronograma), sincronização das 2 Osmoses Fixas + 5 Reprocessadoras + Nipro em 365d e bloqueio automático do equipamento com alerta por e-mail quando marcado como Não liberado.' },
        { type: 'Assinatura Digital & Relatório 13', text: 'Coleta de assinatura touch/mouse do Técnico e Responsável na tela e novo relatório 13 (Auditoria de Checklists Preventivos) em PDF/Excel.' }
      ]
    },
    {
      version: 'v5.0.129',
      date: '18/12/2026',
      title: 'Nex-Ai CLINIC (.PURCHASING) — Central do Comprador, Alteração Auditada, Compra Item a Item, Consolidação & Cobrança',
      description: 'Criada a aba exclusiva Comprador (Liberados, Entregas e Histórico), edição pelo comprador com justificativa obrigatória e histórico item a item, compra direta parcial por item, consolidação de pedidos e cobrança de fornecedores por e-mail.',
      changes: [
        { type: 'Alteração Auditada', text: 'Comprador pode corrigir/substituir itens de pedidos informando Justificativa obrigatória, gerando histórico detalhado (antes → depois) nos Detalhes.' },
        { type: 'Aba Comprador (Ideia 1)', text: 'Painel dedicado com sub-abas Liberados, Entregas (prazo previsto, alerta Atrasado e botão Entregue) e Histórico global de setores.' },
        { type: 'Compra Item a Item (Ideia 2)', text: 'Seleção individual de itens + preço Unitário (R$) no modal Efetuar Compra; itens desmarcados geram Pedido residual automático e compras avançam para Aguardando Entrega.' },
        { type: 'Consolidação & Cobrança (Ideias 3 e 5)', text: 'Consolidação em lote de múltiplos pedidos em uma Cotação Web e cobrança por e-mail em 1 clique no modal Links + alerta automático de prazo de 4h ao comprador.' }
      ]
    },
    {
      version: 'v5.0.128',
      date: '18/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Firebase Storage Nativo para Vídeos & Ajuste em Geradores',
      description: 'Publicadas as regras do Firebase Storage ativo (nexa-index.firebasestorage.app), otimizado upload resumable de vídeos de até 100 MB e ajustados os itens de incêndio na aba Geradores.',
      changes: [
        { type: 'Vídeos SESMT (Storage)', text: 'storage.rules liberado para sesmt_evidence, limite ampliado para 100 MB em NonConformityEvidenceBox e watchdog progressivo de upload em storageService.ts.' },
        { type: 'Geradores', text: 'Removido o item "Acesso desobstruído aos equipamentos de emergência" do bloco Combate a Incêndio na aba Geradores (mantendo os 2 itens solicitados).' }
      ]
    },
    {
      version: 'v5.0.127',
      date: '18/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Sistema de Combate a Incêndio em Geradores & Correção de E-mails N/C',
      description: 'Incluído o bloco Sistema de Combate a Incêndio na aba Geradores (igual à Subestação) e corrigidos os destinatários padrão e retorno da fila de e-mails de Não Conformidade.',
      changes: [
        { type: 'Geradores', text: 'Bloco SISTEMA DE COMBATE A INCÊNDIO (Extintores, Acesso desobstruído e Rotas de fuga) adicionado em GENERATOR_CHECKLIST_SECTIONS refletindo no formulário, impressão A4, relatórios e dashboard.' },
        { type: 'E-mails SESMT', text: 'Substituídos os padrões inexistentes (sesmt@dialize.com.br / enfermagem@dialize.com.br) pelos e-mails reais ativos (sesmtbetim@dialize.com.br e coordenfermagembetim@dialize.com.br) com timeout de confirmação ampliado para 12s em systemService.js.' }
      ]
    },
    {
      version: 'v5.0.126',
      date: '17/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG / .PURCHASING / Nuvem) — Campo E-mail em Usuários, Aba Compras em Config & Alertas Dia 16 e Dia 18',
      description: 'Adicionado campo de e-mail para recebimento de alertas em cada usuário, criada a aba Compras em .CONFIG e ativado o agendamento automático via e-mail integracao@dialize.com.br.',
      changes: [
        { type: 'E-mail de Alertas em Usuários', text: 'Novo campo E-mail (notificationEmail) separado do Login no modal e na listagem de .CONFIG > Usuários, permitindo informar o endereço real de recebimento mesmo para contas com login @nexa.com.' },
        { type: 'Nova Aba .CONFIG > Compras', text: 'Criada aba exclusiva para configurar operação (Autônomo/Estoque) e alertas mensais de prazo (1º aviso dia 16 e último aviso dia 18), seleção de destinatários, teste imediato e histórico.' },
        { type: 'Disparo Agendado (Integração)', text: 'Cloud Functions scheduledPurchasingDeadlineAlerts e sendPurchasingDeadlineAlertsNow enviando e-mails automáticos pelo remetente integracao@dialize.com.br configurado em settings/email.' }
      ]
    },
    {
      version: 'v5.0.125',
      date: '17/12/2026',
      title: 'Nex-Ai CLINIC (.PURCHASING) — Aba Pedidos Estritamente Pessoal (Inclusive Admin/Gestores) & Numeração Única Transacional',
      description: 'Restringida a aba Pedidos exclusivamente aos pedidos do próprio usuário logado para qualquer perfil e implementado gerador atômico de números únicos de pedido (#SOL) no Firestore.',
      changes: [
        { type: 'Aba Pedidos Pessoal', text: 'Mesmo usuários Administradores e Gestores visualizam apenas seus próprios pedidos e sua própria contagem na aba "Pedidos", sem alternância para "Todos"; ações de compra direta ("Comprar") e cotação para pedidos aprovados de outros usuários ficam centralizadas em "Cotações" e "Aprovações".' },
        { type: 'Numeração Única (#SOL)', text: 'Criada geração sequencial transacional via coleção purchase_counters + histórico máximo de purchases, evitando duplicidade de código em criação simultânea ou após exclusões, com correção aplicada nos pedidos existentes (#SOL-2026-001 e #SOL-2026-002).' }
      ]
    },
    {
      version: 'v5.0.124',
      date: '17/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK / .PURCHASING) — Contagem de Estoque por Setor, Vínculo no Pedido & Terminologia "Pedido"',
      description: 'Criada a rotina completa de Contagem Física de Estoque antes do Pedido de Compra, setorização progressiva de produtos com os 57 setores da clínica e padronização do termo "Solicitação" para "Pedido".',
      changes: [
        { type: 'Setor nos Produtos', text: 'Novo campo "Setor" (purchasingSector) no modal de Produtos do Estoque (.STOCK) e classificação inline dentro da nova aba Contagem com todos os 57 setores de CLINIC_ALL_SECTORS.' },
        { type: 'Nova Aba Contagem', text: 'Solicitantes podem contar itens de qualquer setor (com filtro por Setor, Sem Setor e Todos + Item Avulso), gravando tudo que foi contado no histórico (purchase_sector_counts) — mesmo itens não pedidos — e gerando o Pedido em 1 clique.' },
        { type: 'Última Contagem no Pedido', text: 'Cada item do Pedido registra e exibe automaticamente a última contagem física feita pelo usuário (quantidade, data e código #CNT), visível também para Aprovadores, Estendida e Detalhes.' },
        { type: 'Padrão "Pedido"', text: 'Termos "Solicitação / Solicitações" unificados para "Pedido / Pedidos" em abas, modais, etapas do fluxo, Cotações Web, Seletor de Módulos e Manual.' }
      ]
    },
    {
      version: 'v5.0.123',
      date: '17/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG / .PURCHASING) — Novo Perfil Secretaria & Privacidade Estrita de Pedidos por Solicitante',
      description: 'Criado o perfil oficial "Secretaria" na matriz RBAC (com seed automático no Firestore) e implementado isolamento estrito de pedidos em Compras para que usuários solicitantes vejam apenas suas próprias solicitações.',
      changes: [
        { type: 'Perfil Secretaria', text: 'Novo perfil "Secretaria" (secretary) em authService.js e mockFirebase.js com acesso a Recepção, Agenda, Compras (solicitação), Manutenção, APAC/BI/Assist (leitura), além de cargo Secretária e setor Secretaria em hrConstants.js.' },
        { type: 'Privacidade em Compras', text: 'Corrigida classificação em getPurchasingAccessLevel removendo promoção indevida por purchasing=write para perfil comprador/admin e bloqueando a visualização apenas aos próprios pedidos (filterScopedPurchasesForUser) sem acesso a pedidos de outros setores ou usuários.' }
      ]
    },
    {
      version: 'v5.0.122',
      date: '17/12/2026',
      title: 'Nex-Ai CLINIC (Sistema Global) — Unificação & Expansão Completa de Setores (Perfis + Operacional)',
      description: 'Expandido o catálogo mestre STANDARD_SECTORS (43 setores oficiais de RH/BI/Firestore) e criada a lista unificada CLINIC_ALL_SECTORS / CLINIC_SECTOR_NAMES (57 áreas e setores), atualizando Compras, Manutenção, Chamados TI, Ativos, Equipamentos SESMT e Treinamentos.',
      changes: [
        { type: 'Catálogo Mestre (hrConstants)', text: 'Incluídos Multiprofissional, Engenharia, CCIH, CME, CTA, DML, Laboratório, Cirúrgico, Lavatório, Osmose, Reuso, Ouvidoria, Portaria e Subestação em STANDARD_SECTORS + áreas operacionais (Salão 1/2/3, Sala Amarela, Bloco Cirúrgico, Posto de Enfermagem, etc.) em CLINIC_ALL_SECTORS.' },
        { type: 'Compras, TI & Manutenção', text: 'Substituídas todas as listas parciais e fixas (PurchaseRequestModal, MaintenancePanel, ITServiceOrdersTab, ITAssetsModal, ITNewTaskModal, ITEditModal, MachineTicketPortal) pela base única unificada.' },
        { type: 'SESMT & Treinamentos', text: 'Atualizados filtros e cadastros de SesmtEquipmentManager, TrainingsTab, TrainingDossierModal e EmployeeTrainingPortal para exibir todos os setores da instituição.' }
      ]
    },
    {
      version: 'v5.0.121',
      date: '17/12/2026',
      title: 'Nex-Ai CLINIC (.PURCHASING) — Compras Desconectado do Estoque & Fluxo Completo Solicitar → Aprovar → Comprar',
      description: 'Desconectado o módulo de Compras do Estoque da Farmácia por padrão (modo Autônomo), preservando a chave "Integração de Compras" em .CONFIG para reativação futura em 1 clique, e concluída toda a ponta final para o Comprador finalizar compras ou cotá-las após as aprovações.',
      changes: [
        { type: 'Modo Autônomo (.CONFIG)', text: 'Nova configuração tenantSettings.purchasingStockConnected (Autônomo por padrão): oculta aba Reposição, autocomplete obrigatório do estoque e impede gravações em stock_transactions enquanto a farmácia não usar o estoque.' },
        { type: 'Execução do Comprador', text: 'Pedidos autorizados (Aguardando Cotação) passam a exibir o botão "Comprar" em todas as visualizações e detalhes, com modal de compra direta (fornecedor, valor, pagamento, prazo e financeiro) ou envio imediato para Cotação Web.' },
        { type: 'Cotações Web Integradas', text: 'Adicionado importador de Pedidos Aprovados (#SOL) em WebQuotationsTab com encerramento automático da solicitação para Finalizado após homologação da cotação.' }
      ]
    },
    {
      version: 'v5.0.120',
      date: '16/12/2026',
      title: 'Nex-Ai CLINIC (.HR) — Card Experiência com Nomes & Dias e Limpeza de Treinamento Teste',
      description: 'Ajustes no Painel de Controle e na aba Treinamentos do módulo RH: listagem completa dos colaboradores em experiência com contagem de dias no card e remoção do registro de teste do Pablo Clemente Costa.',
      changes: [
        { type: 'Painel (.HR)', text: 'Card Experiência passa a exibir cada colaborador em período probatório, cargo, data de admissão e quantidade de dias decorridos (além dos dias no card Contratos).' },
        { type: 'Treinamentos', text: 'Limpeza automática da participação de teste de Pablo Clemente Costa nos contadores e inclusão de exclusão direta de participações na aba Participações.' }
      ]
    },
    {
      version: 'v5.0.119',
      date: '15/12/2026',
      title: 'Nex-Ai CLINIC (.HR — Treinamentos) — Assinatura Digital da Gerência Administrativa no Certificado PDF',
      description: 'Incluída assinatura digital manuscrita exclusiva de Janaína Soares (Gerente Administrativa — Unidade Betim) na visualização em tela, impressão e exportação em PDF dos certificados emitidos ao final de cada treinamento.',
      changes: [
        { type: 'Assinatura Gerencial', text: 'Criada assinatura manuscrita digital de Janaína Soares (SVG na visualização/impressão e PNG vetorial de alta definição no PDF via jsPDF) exibida no campo oficial do certificado.' },
        { type: 'Conclusão do Treinamento', text: 'Ajustado o botão final em EmployeeTrainingPortal para "Certificado PDF" com visualização imediata, download direto em A4 paisagem e prevenção automática de duplicidade quando Janaína figurar como instrutora.' }
      ]
    },
    {
      version: 'v5.0.118',
      date: '15/12/2026',
      title: 'Nex-Ai CLINIC (.COMMISSIONS) — Correção de ReferenceError em Acessos Vasculares',
      description: 'Corrigido comentário de bloco não fechado em commissionsService.js que ocultava a função cleanSchedulePatientName e causava erro ao abrir a visão consolidada da aba Acesso no módulo Comissões.',
      changes: [
        { type: 'Correção (.COMMISSIONS)', text: 'Restaurada a definição ativa de cleanSchedulePatientName em commissionsService.js com validação automática via Vite SSR para buildConsolidatedAccessRows.' }
      ]
    },
    {
      version: 'v5.0.117',
      date: '15/12/2026',
      title: 'Nex-Ai CLINIC (.HR ⇄ Portal da Empresa) — Treinamentos Seletivos, Central do Colaborador & Histórico na Ficha',
      description: 'Conectado o catálogo de Treinamentos do RH diretamente ao Portal da Empresa (/portal). O RH escolhe em 1 clique quais capacitações vão para o Portal (com filtro de setores, terceirizados e prazo), colaboradores já logados executam sem redigitar CPF e acompanham notas e certificados tanto no Portal quanto na nova aba 10. Treinamentos da ficha cadastral.',
      changes: [
        { type: 'Publicação Seletiva (.HR)', text: 'Novo toggle "Portal" nos cards de Treinamentos (1 clique) e painel completo em TrainingModal (Publicar, Setores-alvo, Prazo e Terceirizados) com filtro Publicados/Ocultos no catálogo.' },
        { type: 'Central no Portal (/portal)', text: 'Novo módulo "Treinamentos" no Hub do Portal da Empresa com abas Pendentes e Concluídos, execução auto-autenticada (sem Etapa 1 de CPF), controle de reciclagem/reprovação e visualizador de Certificado PDF.' },
        { type: 'Ficha do Colaborador (.HR)', text: 'Nova aba "10. Treinamentos" no modal do funcionário em HRPanel exibindo todas as capacitações realizadas, notas Pré/Pós, ganho de eficácia, validade e abertura direta do Certificado.' }
      ]
    },
    {
      version: 'v5.0.116',
      date: '15/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK — Entradas) — Suporte a Impostos/Retenções (DANFSe v2.0 Trindade Barbosa) & Correção no Aprendizado',
      description: 'Adaptado todo o fluxo de importação e aprendizado de notas em PDF para extrair Valor Bruto, Retenções (IRRF, CSRF PIS/COFINS/CSLL, INSS, ISSQN) e IBS/CBS, priorizando o Valor Líquido no Contas a Pagar. Gravado modelo oficial Trindade Barbosa Análises Clínicas e corrigido bug ao gravar modelos personalizados pela interface.',
      changes: [
        { type: 'Impostos & Retenções', text: 'Extração estruturada de Bruto, Total das Retenções, IRRF, CSRF, INSS, ISSQN, IBS/CBS e Valor Líquido na DANFSe v2.0, exibida no Aprendizado, Assistente de Entrada e Detalhes da Nota.' },
        { type: 'Trindade Barbosa', text: 'Novo modelo pré-gravado "DANFSe v2.0 Nacional (Com Retenções) — Trindade Barbosa Análises Clínicas" (CNPJ 13.150.241/0001-69, categoria Serviços Médicos e Laboratoriais).' },
        { type: 'Gravação de Modelos', text: 'Corrigido bug de referência (bankCode) em documentModelsEngine.js que impedia gravar novos modelos personalizados pelo usuário na tela Modelos.' }
      ]
    },
    {
      version: 'v5.0.115',
      date: '15/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Correção Definitiva de Gravação e Envio de Vídeos',
      description: 'Corrigida a falha que impedia o envio de vídeos de não conformidade no SESMT quando o Firebase Storage não estava provisionado/acessível, com novo serviço de streaming em nuvem (Cloud Function sesmtVideo + Firestore em blocos) e correções na captura de câmera e seleção da galeria no tablet/celular.',
      changes: [
        { type: 'Nuvem Resiliente', text: 'Implementado transporte automático em blocos no Firestore (sesmt_evidence_videos) com streaming HTTPS e suporte a Range/Download (Cloud Function sesmtVideo) sempre que o bucket Storage retornar indisponível.' },
        { type: 'Câmera & Galeria', text: 'Separado o seletor da galeria ("Vídeo" sem capture forçado) da gravação direta ("Gravar"), corrigida a pré-visualização ao vivo da câmera via useEffect, codec MP4/WebM para iOS/Android, progresso percentual (%) e timeout seguro.' }
      ]
    },
    {
      version: 'v5.0.114',
      date: '14/12/2026',
      title: 'Nex-Ai CLINIC (.COMMISSIONS ⇄ .INDEX BI) — 5 Indicadores Oficiais, Série 2026 & Cálculo Automático',
      description: 'Cadastramento e atualização completa no módulo .INDEX (BI) dos 5 indicadores assistenciais sob responsabilidade das Comissões com importação dos dados JAN–OUT/2026, fórmulas, numeradores/denominadores e Análises Críticas mensais, além de geração automática em tempo real das competências em aberto diretamente a partir do módulo .COMMISSIONS.',
      changes: [
        { type: 'Setor Comissões', text: 'Criado o setor oficial "Comissões" (commissions) no BI e habilitado automaticamente para o perfil Comissão, Enfermagem e Médicos.' },
        { type: 'Dados JAN–OUT/2026', text: 'Importados e atualizados todos os 5 indicadores: Taxa de Infecção do Acesso Vascular, Hospitalização Clínica em HD, Diálise Peritoneal (> 15%), Cateter Curta Duração > 3 Meses (< 10%) e Kt/V ≥ 1,2 (≥ 70%), com base numerador/denominador e Análises Críticas.' },
        { type: 'Geração Automática', text: 'Motor computacional em tempo real calcula Infecção de Cateter, CDL > 3 meses e Hospitalizações a partir dos lançamentos de .COMMISSIONS (e Kt/V de exames laboratoriais) tanto no BI quanto no Painel de .COMMISSIONS.' }
      ]
    },
    {
      version: 'v5.0.113',
      date: '14/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK — Entradas) — DANFSe v2.0 Sefin Nacional (4INFRA Consultoria em TI)',
      description: 'Aprendido e gravado o modelo DANFSe v2.0 (Sefin Nacional NFS-e) da 4INFRA Consultoria em TI Ltda, com captura automática de telefone sem pontuação (10 dígitos), isolamento exato de endereço em grade sem concatenar rótulos e aplicação automática da categoria aprendida (TI, Telecom & Softwares de Saúde).',
      changes: [
        { type: 'Modelo 4INFRA', text: 'Novo modelo pré-gravado "DANFSe v2.0 Nacional (Sefin) — 4INFRA Consultoria em TI" (CNPJ 17.364.114/0001-13).' },
        { type: 'Sefin Nacional', text: 'Leitura de telefone sem máscara, endereço isolado da tabela e aplicação correta da categoria padrão do modelo aprendido.' }
      ]
    },
    {
      version: 'v5.0.112',
      date: '14/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK — Entradas) — Fatura de Serviços / NFCom Modelo 62 (Blink / BTT Telecomunicações)',
      description: 'Aprendido e gravado nativamente o modelo de Fatura de Serviços + Nota Fiscal de Comunicação Modelo 62 da BTT Telecomunicações S/A (Blink Telecom). Aprimorado o leitor de PDF para capturar CNPJs sem formatação (14 dígitos), Chave de Codificação Digital, Emissão real da folha fiscal Modelo 62, Competência (AAMM), Endereço/Cidade do prestador, descrição limpa do serviço e observações completas.',
      changes: [
        { type: 'Modelo Blink / BTT', text: 'Novo modelo pré-gravado "Fatura / NFCom Modelo 62 — BTT Telecomunicações (Blink)" no Catálogo de Modelos.' },
        { type: 'Faturas & Telecom', text: 'Suporte a CNPJ de 14 dígitos sem pontuação, Chave de Codificação Digital, isolamento de "DADOS DO CLIENTE", descrição tabular limpa e consolidação de observações fiscais (Fatura/Ref, Período de Apuração, CFOP, IE e decreto ICMS).' }
      ]
    },
    {
      version: 'v5.0.111',
      date: '13/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK & .FINANCE) — NFCom (Mod. 62), Boleto BTG Pactual (208-9) & Correção NF 23583',
      description: 'Leitura nativa de NFCom (Modelo 62) em XML e PDF DANFCom como nota de serviço, decodificação e aprendizado do Boleto BTG Pactual (208-9) para N & K Tecnologia Ltda e conversão automática da entrada lançada como produto.',
      changes: [
        { type: 'NFCom XML & PDF', text: 'Auto-reconhecimento de NFCom (Modelo 62 / HubSoft) em XML e PDF DANFCom como Serviço, com código de barras e Pix.' },
        { type: 'BTG Pactual 208-9', text: 'Decodificador FEBRABAN e modelos oficiais aprendidos para NFCom e Boleto BTG Pactual da N & K Tecnologia Ltda.' },
        { type: 'Correção NF 23583', text: 'Conversão automática da entrada 23583 de Produto para Serviço, limpeza de item/saldo no estoque e atualização do Contas a Pagar.' }
      ]
    },
    {
      version: 'v5.0.110',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.PATIENTS & .COMMISSIONS) — Base Ativa (12/2026) & Cards Restritos aos Pacientes Ativos',
      description: 'Atualização integral do cadastro central com os 574 pacientes ativos (Salão 01, 02 e 03), inativação dos 1.516 pacientes anteriores sem perda de histórico e recalibração dos cards e acessos do módulo .COMMISSIONS para contabilizar exclusivamente a base ativa.',
      changes: [
        { type: 'Base Ativa 12/2026', text: '574 pacientes ativos vinculados por CPF com atualização de salão, turno, dias, modalidade (HD/APD), tipo (Crônico/Trânsito), peso seco e cidade/UF; 1.516 egressos marcados como Inativo preservando histórico.' },
        { type: 'Cards .COMMISSIONS', text: 'Aba Acesso e todos os cards ativos do Painel (Acessos, FAV, CDL, Permcath, Prótese, Infecções, Precauções, Internações e Pacientes) filtrados exclusivamente pelos 574 pacientes ativos.' },
        { type: 'Sync Firestore', text: 'Sincronização automática idempotente para atualizar pacientes e vínculos de comissões no Firestore ao carregar os módulos.' }
      ]
    },
    {
      version: 'v5.0.109',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.COMMISSIONS ⇄ .ASSIST) — Aba Acesso Consolidada, Fístulas/Prótese & Painel Unificado',
      description: 'Integração bidirecional completa entre .COMMISSIONS (aba Acesso) e .ASSIST (Escala HD): cada paciente é exibido uma única vez com histórico completo ao clicar, contemplando FAV (com calibre de agulha), CDL, Permcath e Prótese, com cards e gráficos atualizados no Painel.',
      changes: [
        { type: 'Paciente Único sem Repetição', text: 'Aba Acesso consolidada em 1 linha por paciente (removida coluna Mês), reunindo todo o histórico de trocas de acesso ao clicar no nome do paciente.' },
        { type: 'Todos os Acessos & Conexão Dupla', text: 'Inclusão dos pacientes com Fístula (FAV) e Prótese do módulo .ASSIST junto ao CDL e Permcath; alterações feitas em .ASSIST ou .COMMISSIONS atualizam ambos os módulos preservando histórico.' },
        { type: 'Painel Completo de Acessos', text: 'Novos cartões por modalidade (FAV com agulhas Ag.15/16/17, CDL, Permcath e Prótese), % de acesso definitivo e gráficos de distribuição por tipo e salão.' }
      ]
    },
    {
      version: 'v5.0.108',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.COMMISSIONS & Sistema) — Base Central de Pacientes, Precaução > 7 Dias & Cascata Global de Óbito',
      description: 'Correção definitiva da busca e vinculação de pacientes à base central em todos os módulos, remoção dos rótulos "Vinculado", criação automática de restrição de contato em internações > 7 dias com alta e propagação global de óbito removendo o paciente de todas as rotinas ativas.',
      changes: [
        { type: 'Base Central & Busca', text: 'Corrigida a leitura da lista central de pacientes (sem restrição indevida aos registros de óbito) com motor de busca completo por nome, CPF, prontuário e salão, e removidos os badges "Vinculado" de .COMMISSIONS.' },
        { type: 'Restrição de Contato (> 7d)', text: 'Internações com alta informada e duração acima de 7 dias passam a gerar automaticamente registro em Precauções.' },
        { type: 'Cascata Global de Óbito', text: 'Lançar óbito em Comissões, Recepção, Pacientes ou Assist atualiza a base central, vincula às Comissões e remove o paciente de Escala HD, Reuso, Agenda, Check-ins, Cirurgias pendentes, Multi e listagens ativas.' }
      ]
    },
    {
      version: 'v5.0.107',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG & .COMMISSIONS) — Perfil "Comissão" & Usuária Marcela Rodrigues',
      description: 'Criado o novo perfil RBAC "Comissão" com as mesmas permissões do perfil Enfermagem somadas ao acesso completo ao módulo .COMMISSIONS, e pré-cadastrada a usuária Marcela Rodrigues (marcelar@nexa.com) vinculada a este perfil na unidade Betim.',
      changes: [
        { type: 'Perfil Comissão', text: 'Novo perfil RBAC com migração automática herdando as permissões da Enfermagem + módulo .COMMISSIONS (escrita).' },
        { type: 'Usuária Marcela', text: 'Conta Marcela Rodrigues (marcelar@nexa.com) pré-cadastrada no perfil Comissão para acesso imediato.' }
      ]
    },
    {
      version: 'v5.0.106',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.COMMISSIONS) — Ordenação Universal, 3 Visualizações, Painel Inteligente & CRUD Completo',
      description: 'Evolução completa do módulo .COMMISSIONS: todas as colunas ordenáveis em todas as abas, 3 modos de visualização (Compacto, Normal e Cards), novo Painel com tendências mês a mês, funil FAV, microrganismos, pressão hospitalar e CRUD completo com inspeção individual de registros.',
      changes: [
        { type: 'Colunas Ordenáveis', text: 'Ordenação crescente/decrescente em todas as colunas de Acesso, Infecções, Precauções, Internações e Óbitos.' },
        { type: '3 Visualizações', text: 'Modos Compacto, Normal e Cards em todas as abas com seletor de ordenação sincronizado.' },
        { type: 'Painel & CRUD', text: 'Insights automáticos (FAV, microrganismos, HPRB/internados), deltas mensais, modal de detalhes completo e edição/exclusão de todos os campos.' }
      ]
    },
    {
      version: 'v5.0.105',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK — Entradas) — Espaço de Aprendizado de Modelos (NF & Boletos), OCR Visual & Conferência NF × Boleto',
      description: 'Criado o espaço "Modelos" na aba Entradas para ensinar e gravar modelos de Notas Fiscais em PDF e Boletos Bancários no banco de dados. Integrado motor híbrido (QR Code fiscal + Código de Barras ITF-25 + OCR Visual em português) capaz de extrair 100% dos campos e observações mesmo em PDFs vetorizados ("Microsoft Print to PDF"), com conferência automática de Valor e CNPJ entre Nota e Boleto.',
      changes: [
        { type: 'Espaço Modelos', text: 'Novo modal "Modelos" (Aprender & Catálogo) para ensinar layouts de Notas Fiscais PDF e Boletos, já pré-gravado com os modelos DANFSe v2.0 Nacional e Boleto Itaú do Instituto Ramacrisna.' },
        { type: 'OCR + QR Fiscal', text: 'Extração completa de PDFs sem texto selecionável: Fornecedor, CNPJ, Endereço, Contato, Nota, Série, DPS, Competência, Valor, Serviço e Observações/Informações Complementares.' },
        { type: 'Conferência Boleto', text: 'Importação integral do boleto (Beneficiário, Agência/Conta, Carteira, Nº Doc, Nosso Nº e Instruções de juros/multa) com comparativo automático Valor do Boleto × Valor da Nota e sincronização ao Contas a Pagar.' }
      ]
    },
    {
      version: 'v5.0.104',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.RECEPTION & .CLINIC) — Comissões de Enfermagem na Ficha do Paciente',
      description: 'Integrado o histórico das 5 comissões de enfermagem (Acesso CDL/Permcath, Infecções, Precauções, Internações e Óbitos) diretamente dentro da ficha cadastral do paciente no .RECEPTION (aba 7. Comissões) e no prontuário clínico no .CLINIC (aba Comissões).',
      changes: [
        { type: 'Ficha & Prontuário', text: 'Visualização imediata de acessos vasculares, infecções/ATB, swabs de precaução e internações dentro de .RECEPTION e .CLINIC.' },
        { type: 'Arquitetura Unificada', text: 'Componente compartilhado PatientCommissionsSummary com busca em cache via commissionsService.js.' }
      ]
    },
    {
      version: 'v5.0.103',
      date: '11/12/2026',
      title: 'Nex-Ai CLINIC (.COMMISSIONS) — Novo Módulo de Comissões de Enfermagem',
      description: 'Lançado o módulo .COMMISSIONS com importação integral dos 3.513 registros das 6 planilhas de vigilância de enfermagem de 2026 (CDL e Permcath unificados na aba Acesso, Infecções, Precauções, Hospitalização e Óbitos), vinculados aos pacientes existentes e com criação automática dos pacientes ausentes.',
      changes: [
        { type: 'Aba Acesso (CDL + Permcath)', text: 'Consolidação das planilhas de CDL e Permcath (2.312 registros mensais) com filtros por tipo, competência e status de FAV.' },
        { type: 'Infecções, Precauções, Internações & Óbitos', text: 'Importação completa com gráficos mensais, microrganismos, uso de Vancomicina, swabs, internações e óbitos.' },
        { type: 'Vínculo de Pacientes & Relatórios', text: 'Prontuário 360° clicando no nome do paciente, cadastro vinculado e exportação de relatórios em PDF e Excel.' }
      ]
    },
    {
      version: 'v5.0.102',
      date: '10/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK & .FINANCE) — Leitura Visual de Boletos Itaú (ITF-25) & Etapas Clicáveis na Entrada',
      description: 'Leitor de boletos evoluído com decodificador visual ITF-25 para ler códigos de barras mesmo em boletos PDF sem texto selecionável (como Banco Itaú S.A.), extraindo linha digitável, vencimento e valor. O assistente de entrada de notas também passou a parar na aba Fornecedor após importar a nota e liberou cliques diretos em todas as etapas para revisão.',
      changes: [
        { type: 'Boleto Visual (ITF-25)', text: 'Decodificação automática de código de barras em boletos Itaú/bancários vetorizados ou em imagem com conversão FEBRABAN (47/48 dígitos, vencimento pós-2025 e valor).' },
        { type: 'Etapa Fornecedor', text: 'Após importar XML ou PDF da nota, o assistente permanece na etapa 2 (Fornecedor) para conferência dos dados antes de ir ao Financeiro.' },
        { type: 'Etapas Clicáveis', text: 'Todos os títulos de etapas no topo do assistente agora são clicáveis para revisar documento, fornecedor, financeiro e itens antes de finalizar.' }
      ]
    },
    {
      version: 'v5.0.101',
      date: '10/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK — Entradas) — Padrão DANFSe v2.0 Nacional & Fornecedor Instituto Ramacrisna',
      description: 'Atualizado o leitor de arquivos da aba Entradas para reconhecer notas fiscais de serviço no modelo DANFSe v2.0 (Sistema Nacional da NFS-e, PDF e XML), extraindo chave de 50 dígitos, número, prestador, serviço e valor líquido sem confundir com campos de IBS/CBS. Pré-cadastrado o fornecedor INSTITUTO RAMACRISNA (CNPJ 17.283.532/0001-86) pronto para teste de importação.',
      changes: [
        { type: 'DANFSe v2.0', text: 'Reconhecimento de layout tabular nacional: chave 50 dígitos, Número da NFS-e, Prestador/Fornecedor, Descrição do Serviço e Valor Líquido.' },
        { type: 'Fornecedor', text: 'Pré-cadastro automático de INSTITUTO RAMACRISNA (CNPJ 17.283.532/0001-86) na unidade Betim sem pré-importar a nota.' }
      ]
    },
    {
      version: 'v5.0.100',
      date: '10/12/2026',
      title: 'Nex-Ai CLINIC (.CALENDAR — Painel da TV) — Chamadas Resilientes, Voz & Controle de Frases',
      description: 'Revisão completa do Painel da TV (/tv): adicionado polling de segurança a cada 5s para Smart TVs, seletor rápido de unidade na TV, manutenção da Última Chamada na tela, desbloqueio síncrono do sintetizador de voz ao clicar em Ativar/Testar e botão para ocultar ou exibir as frases educativas rotativas.',
      changes: [
        { type: 'Entrega na TV', text: 'Polling 5s junto ao listener em tempo real, matching de unidade case-insensitive e seletor de unidade no cabeçalho da TV.' },
        { type: 'Voz & Teste', text: 'Desbloqueio síncrono de SpeechSynthesis no clique, botão Testar na TV e no modal Painel, com aviso quando a TV não tem voz nativa.' },
        { type: 'Controle de Frases', text: 'Botão Frases sincronizado (padrão Ocultas) para deixar o painel limpo somente com as chamadas ou ativar as dicas quando desejar.' }
      ]
    },
    {
      version: 'v5.0.99',
      date: '10/12/2026',
      title: 'Nex-Ai CLINIC (.CALENDAR) — Manual Unificado do Módulo',
      description: 'Removida a definição duplicada do guia do .CALENDAR em moduleGuidesData.js, consolidando todos os recursos, tutoriais (Cor na Grade, Smart TV, Ações Rápidas, Relatórios e Busca Global) e perguntas frequentes no manual oficial.',
      changes: [
        { type: 'Documentação', text: 'Manual da Agenda consolidado em entrada única sem sobrescritas.' }
      ]
    },
    {
      version: 'v5.0.98',
      date: '10/12/2026',
      title: 'Nex-Ai CLINIC (.CALENDAR) — Ícones de Status, Cor na Grade do Médico, Ações em Todas as Visões & Revisão Completa',
      description: 'Revisão completa do módulo .CALENDAR antes da entrada em produção: status transformados em ícones discretos para priorizar a cor personalizável de cada médico na Grade, ações rápidas completas (Editar, Excluir, Chegou, Faltou, Chamar TV, WhatsApp, etc.) em todas as visões, fechamento correto da lista ao selecionar paciente e correções de fuso horário, bloqueios, KPIs e tempos reais de espera.',
      changes: [
        { type: 'Cores & Status', text: 'Seletor de Cor configurável em Grade do médico e Status representado apenas por ícone discreto com Legenda atualizada.' },
        { type: 'Ações Unificadas', text: 'Botões rápidos de Chamar, Confirmar, Chegou, Iniciar, Finalizar, Faltou, Reagendar, WhatsApp, Editar e Excluir presentes em Horários, Salas, Semanal e Busca Global.' },
        { type: 'Correções Gerais', text: 'Fechamento automático do dropdown de pacientes após seleção, correção de datas locais (Semanal/Mensal), KPIs preservados ao filtrar status, bloqueio isolado por médico e registro de tempos reais de atendimento.' }
      ]
    },
    {
      version: 'v5.0.97',
      date: '09/12/2026',
      title: 'Nex-Ai CLINIC (.STOCK — Aba Entradas & .FINANCE) — Correção Estoque/Contas a Pagar e Boleto por Parcela',
      description: 'Corrigida a duplicidade de geração no Contas a Pagar e na soma de estoque durante a entrada de NF-e/NFS-e, além de simplificar o assistente com anexo de boleto por parcela diretamente na tabela de faturas, autocomplete de fornecedor por nome/CNPJ e exibição das parcelas financeiras no detalhe da nota.',
      changes: [
        { type: 'Vínculo Financeiro', text: 'Geração única por parcela em accounts_payable (sem títulos órfãos nem estoque somado em dobro) e sincronização de valor editado.' },
        { type: 'Boleto por Parcela', text: 'Upload, leitura automática, cópia e remoção de boleto direto em cada linha de parcela da tabela Faturas.' },
        { type: 'Fluxo Enxuto', text: 'Autocomplete de fornecedor/CNPJ na entrada manual, avanço direto para Financeiro quando já cadastrado e remoção de campos repetitivos.' }
      ]
    },
    {
      version: 'v5.0.96',
      date: '09/12/2026',
      title: 'Nex-Ai CLINIC (.HR & Portal) — Pendentes Bancários, Radio Button & Campos Obrigatórios',
      description: 'Incluído botão rápido de Pendentes no RH para cobrar diretamente colaboradores que ainda não enviaram seus dados bancários e chave PIX (com filtro, cópia da lista e envio via WhatsApp), escolha única em formato radio (bolinha) para Corrente/Poupança e obrigatoriedade em todos os campos do Portal.',
      changes: [
        { type: 'Lista Pendentes', text: 'Botão Pendentes na barra de funcionários e na aba Bancários listando quem falta preencher, com filtro por setor, WhatsApp direto e botão Copiar.' },
        { type: 'Radio & Obrigatórios', text: 'Campo Tipo em formato radio (bolinha) para Corrente/Poupança e validação obrigatória de Tipo, Banco, Agência, Conta e PIX.' }
      ]
    },
    {
      version: 'v5.0.95',
      date: '09/12/2026',
      title: 'Nex-Ai CLINIC (.HR & Portal) — Atualização Bancária pelo Colaborador & Exportação XLSX',
      description: 'Adaptado o Portal da Empresa com modo configurável (iniciando em Dados Bancários com a rotina de Marmitas oculta e preservada para ativação futura no .CONFIG). Colaboradores acessam com CPF e 4 primeiros dígitos, conferem o nome e preenchem Tipo de conta, Banco, Agência, Conta e PIX, sincronizando automaticamente com a aba Bancários do RH e permitindo exportação consolidada em Excel (.xlsx).',
      changes: [
        { type: 'Portal Bancário', text: 'Login com CPF + 4 primeiros dígitos exibindo apenas o nome completo do colaborador e formulário de Tipo (Corrente/Poupança), Banco, Agência, Conta e PIX.' },
        { type: 'Aba Bancários & XLSX', text: 'Sub-aba Bancários na ficha do funcionário atualizada com Tipo, PIX, sincronização automática e exportação consolidada para Excel (.xlsx).' },
        { type: 'Seletor .CONFIG', text: 'Botões Bancários e Marmitas no .CONFIG para reativar os pedidos de refeição com 1 clique quando desejar.' }
      ]
    },
    {
      version: 'v5.0.94',
      date: '08/12/2026',
      title: 'Nex-Ai CLINIC (.HR — Treinamentos) — Treinamento Visual "Mais do que Cuidar, Precisamos Acolher"',
      description: 'Criado o 17º treinamento oficial de capacitação continuada voltado a todos os setores da Dialize, com carrossel interativo de 8 slides ilustrados direto no Portal do Colaborador, apresentação PPTX para download, 10 questões de Pré e Pós-teste com bloqueio até concluir os slides e emissão automática de Certificado em PDF a partir de 70%.',
      changes: [
        { type: 'Carrossel Visual', text: 'Novo componente VisualSlideDeck com 8 slides ilustrados, barra de progresso, trava de leitura completa antes do pós-teste e resumo recolhível.' },
        { type: 'Pré/Pós-Teste & PDF', text: '10 questões oficiais com gabarito e justificativas no Pré e Pós-teste, gerando Certificado Digital em PDF com QR Code ao atingir 70%.' },
        { type: 'Apresentação PPTX', text: 'Gerada apresentação widescreen (.pptx) em public/docs/ com download direto no RH e no Portal do Colaborador.' }
      ]
    },
    {
      version: 'v5.0.93',
      date: '08/12/2026',
      title: 'Nex-Ai CLINIC (.HR — Aba Folha) — Importação de PDF Único Multipágina & Conferência 100% para Youk / Flit',
      description: 'Atualizado o motor de leitura da aba Folha para importar diretamente o PDF único consolidado da contabilidade (multipágina com 2 vias por folha no padrão Domínio/Alterdata), mantendo compatibilidade total com pacotes .ZIP. Inclui extração direta de CPF, nomes extensos completos, cargo, todas as rubricas e conferência matemática integral.',
      changes: [
        { type: 'PDF Multipágina', text: 'Processamento página a página de arquivos PDF grandes (centenas de colaboradores) com barra de progresso em tempo real, preservando a importação tradicional via .ZIP.' },
        { type: 'Precisão 100% Verbas', text: 'Coordenadas dinâmicas nas colunas Referência, Vencimentos e Descontos (sem confundir referências numéricas com proventos), captura de CPF e validação automática contra os totais do contracheque.' }
      ]
    },
    {
      version: 'v5.0.92',
      date: '07/12/2026',
      title: 'Nex-Ai CLINIC (.FINANCE — Aba Pagar) — Busca de Fornecedor por CNPJ',
      description: 'Incluído o campo CNPJ com máscara automática e botão Buscar no formulário de novo lançamento e edição do Contas a Pagar, consultando o cadastro local de fornecedores e a Receita Federal (BrasilAPI) para preencher automaticamente o nome do fornecedor.',
      changes: [
        { type: 'Busca por CNPJ', text: 'Campo CNPJ com autocomplete dos fornecedores cadastrados e consulta automática ao completar 14 dígitos.' },
        { type: 'Integração Receita', text: 'Fallback via BrasilAPI preenchendo a razão social mesmo para fornecedores ainda não cadastrados.' }
      ]
    },
    {
      version: 'v5.0.91',
      date: '07/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT — Subestação & Geradores) — Alerta por E-mail em Não Conformidades',
      description: 'As abas Subestação e Geradores agora contam com o mesmo fluxo de notificação por e-mail das demais rotinas do SESMT: sempre que houver itens N/C, exibe os campos E-mail 1 e E-mail 2 (pré-preenchidos para Manutenção e SESMT) e envia o alerta com as fotos e vídeos anexados.',
      changes: [
        { type: 'Alerta por E-mail', text: 'Campos E-mail 1 e E-mail 2 com botão Restaurar exibidos automaticamente quando houver N/C em Subestação ou Geradores.' },
        { type: 'E-mail com Evidências', text: 'Envio HTML consolidado incluindo horímetros, desvios, observações, fotos e vídeo, além de botão E-mail de contingência.' }
      ]
    },
    {
      version: 'v5.0.90',
      date: '04/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Central de Relatórios Completa com Subestação, Geradores, Resíduos, Exames e Evidências',
      description: 'Expansão completa de SesmtReportsModal integrada à visibilidade de abas configurada no .CONFIG > SESMT: criados os relatórios faltantes para Subestação (Extrato Semanal, N/C e Blocos), Geradores (Preventiva/Horímetros, N/C e Blocos), Resíduos (Histórico de Vistorias), Exames Ocupacionais ASO (Geral e Alertas Críticos) e Dossiê Consolidado de Evidências (Fotos e Vídeos N/C) em todo o módulo.',
      changes: [
        { type: 'Novos Relatórios', text: 'Incluídos 9 novos relatórios cobrindo Subestação, Geradores, Resíduos e Exames ASO, além de varredura completa no Painel Geral de N/C.' },
        { type: 'Dossiê Unificado', text: 'Relatório de Evidências agora consolida fotos e vídeos N/C de todos os módulos ativos (Resíduos, EPI, Copa, Subestação e Geradores).' },
        { type: 'Filtro por Visibilidade', text: 'Central oculta automaticamente categorias/relatórios pertencentes a abas desativadas no .CONFIG.' }
      ]
    },
    {
      version: 'v5.0.89',
      date: '04/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Limpeza de Botão Duplicado e Dashboard Dinâmico por Abas Visíveis',
      description: 'Removido o botão duplicado de Relatórios do cabeçalho do módulo (mantendo apenas o botão Relatórios global do topo) e reestruturada a aba Dashboard do SESMT para calcular e exibir exclusivamente indicadores, gráficos e seções de abas visíveis no .CONFIG > SESMT — incluindo novos KPIs e barras de aderência para Subestação, Geradores e Exames.',
      changes: [
        { type: 'Cabeçalho Limpo', text: 'Removido botão duplicado de Relatórios em ModuleHeader do .SESMT, preservando o atalho único da barra superior.' },
        { type: 'Dashboard Inteligente', text: 'Cards, gráficos e desvios exibem somente módulos ativos/visíveis (removendo Copa/Conservação quando oculta e dados fictícios) e adicionam KPIs de Subestação, Geradores e Exames.' }
      ]
    },
    {
      version: 'v5.0.88',
      date: '04/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT — Subestação e Geradores) — Campos de Responsável e Técnico no Bloco Final',
      description: 'Padronizado o bloco final das abas Subestação e Geradores (WeeklyTechnicalChecklist.jsx) com os campos Responsável e Técnico logo acima da Assinatura Digital, mantendo consistência com as demais abas do SESMT e exibição completa na impressão A4 e no Histórico.',
      changes: [
        { type: 'Campos de Assinatura', text: 'Incluídos os campos Responsável e Técnico no rodapé das abas Subestação e Geradores, refletidos na impressão e no Histórico.' }
      ]
    },
    {
      version: 'v5.0.87',
      date: '04/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Evidência em Subestação/Geradores e Botões Padronizados',
      description: 'Padronização dos botões Conforme / N/C em todas as rotinas do SESMT e obrigatoriedade de foto ou vídeo ao marcar Não Conforme nas abas Subestação e Geradores.',
      changes: [
        { type: 'Evidências Subestação/Geradores', text: 'Itens N/C agora exigem foto (até 5) ou vídeo (até 15s) e ficam visíveis no Histórico.' },
        { type: 'Botões Padronizados', text: 'Todas as abas do SESMT (EPI, Copa, Resíduos, Extintores, Hidrantes, Subestação e Geradores) unificadas com o mesmo design de botões C / N/C.' }
      ]
    },
    {
      version: 'v5.0.86',
      date: '04/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT & .CONFIG) — Checklists de Subestação e Geradores e Controle de Abas no Config',
      description: 'Adicionadas duas novas abas técnicas semanais no módulo SESMT (Subestação de Energia e Manutenção Preventiva dos Geradores) e criado painel de visibilidade de abas do SESMT dentro do módulo .CONFIG (com Copa e Exames desativadas por padrão).',
      changes: [
        { type: 'Checklist Subestação', text: 'Nova aba Subestação com 5 blocos de verificação semanal, assinatura digital e ficha A4 oficial.' },
        { type: 'Checklist Geradores', text: 'Nova aba Geradores com dados técnicos do Gerador CNVN, horímetro inicial/final e blocos Elétrica, Civil e Gerador 1.' },
        { type: 'Controle no Config', text: 'Nova aba SESMT no .CONFIG permitindo ativar ou ocultar abas do módulo (Copa e Exames ocultas por padrão).' }
      ]
    },
    {
      version: 'v5.0.85',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.AUTH & .CONFIG) — Correção de Vínculo UID/E-mail, Nome do Usuário e Perfil RBAC no Login',
      description: 'Corrigido o bug crítico onde usuários cujo documento no Firestore estava gravado sob outro ID ou com stub incompleto de autenticação perdiam o nome exibido no cabeçalho/boas-vindas e recebiam o perfil fallback "professional" (exibindo módulos não autorizados). Implementada resolução canônica por UID + e-mail (resolveFirestoreUserProfile) e pré-carregamento síncrono de DEFAULT_USER_PROFILES no ModuleSelector.',
      changes: [
        { type: 'Autenticação & Perfil', text: 'Login e onAuthChange consolidam o perfil real por UID e e-mail (recuperando inclusive nome via employeeId se necessário) e eliminam sobrescritas indevidas com fallback "professional".' },
        { type: 'Controle de Módulos', text: 'ModuleSelector carrega DEFAULT_USER_PROFILES imediatamente no primeiro render, bloqueando exibição indevida de módulos fora do perfil.' }
      ]
    },
    {
      version: 'v5.0.84',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC — Publicação de Produção e Sincronização de Build',
      description: 'Nova compilação de produção, sincronização no GitHub e republicação integral no Firebase Hosting mantendo todas as atualizações recentes dos módulos .CALENDAR, .CONFIG, .MULTI e .RH.',
      changes: [
        { type: 'Deploy', text: 'Build validado, versionado e publicado em produção no Firebase Hosting.' }
      ]
    },
    {
      version: 'v5.0.83',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.MULTI & .RH — Marmitas) — Limpeza de Testes (Pablo/Adrian), Bloqueio de Cancelamento e Ajuste Mobile do Portal',
      description: '1) Rotina automática única (cleanupMealTestOrdersPabloAdrianV1) que apaga registros de teste de marmita de Pablo e Adrian em meal_orders e meal_packages (.MULTI > Nutrição e .RH); 2) Removido o botão de cancelamento no Portal do Colaborador (/portal) e exibido o aviso curto de que não é possível cancelar após confirmar a reserva (bloqueado também em cancelMealOrder quando acionado pelo colaborador); 3) Responsividade mobile reforçada no Portal para manter os botões de confirmação de marmita e aceite digital totalmente visíveis no celular.',
      changes: [
        { type: 'Limpeza de Testes', text: 'Excluídos pedidos e pacotes de teste de Pablo e Adrian tanto no .MULTI (Nutrição) quanto no .RH.' },
        { type: 'Regra de Reserva', text: 'Cancelamento desativado após confirmação no Portal com mensagem explicativa curta.' },
        { type: 'UX Mobile (/portal)', text: 'Layout e modal de assinatura ajustados para telas de celular mantendo visível o botão de confirmação.' }
      ]
    },
    {
      version: 'v5.0.82',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG) — Coluna e Permissão do Módulo Multidisciplinar (.MULTI) na Matriz RBAC',
      description: 'Adicionada a coluna Multidisciplinar (chave multi) na matriz de Perfis de Acesso do .CONFIG e em DEFAULT_USER_PROFILES (authService.js), com migração automática única (settings/multi_profile_permission_v1) que garante Escrita para Administrador e Equipe Multiprofissional e Leitura para Médico e Enfermagem.',
      changes: [
        { type: 'Controle de Acesso (.CONFIG)', text: 'Módulo Multidisciplinar (.MULTI) agora aparece na tabela de Perfis para liberar/restringir (Bloqueado, Leitura ou Escrita).' },
        { type: 'Liberação Automática', text: 'Perfil Equipe Multiprofissional atualizado com acesso de Escrita ao módulo .MULTI em perfis novos e existentes no Firestore.' }
      ]
    },
    {
      version: 'v5.0.81',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.CALENDAR) — Compactação UX do Cabeçalho, KPIs em Pílula, Popover de Legenda e Barra Unificada',
      description: 'Otimização completa da abertura do módulo .CALENDAR para exibir a agenda e os horários logo ao entrar: 1) Botões de ação (Grade, Bloquear, Painel, Atualizar, Agendar) alinhados à direita na linha do título .CALENDAR; 2) Os 6 KPIs compactados em pílulas horizontais de linha única e interativas; 3) Legenda de cores convertida em botão/popover compacto (? Legenda); 4) Barra de navegação, busca e filtros secundários reunida em um único cartão; 5) Removida a faixa inferior de Escala do dia.',
      changes: [
        { type: 'Visual & UX', text: 'Redução expressiva da altura dos controles superiores para mostrar os agendamentos e horários imediatamente sem rolar a página.' },
        { type: 'Limpeza de Interface', text: 'Removida a faixa separada de Escala e compactada a Legenda em popover discreto.' }
      ]
    },
    {
      version: 'v5.0.80',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.CALENDAR) — Conferência e Sincronização Exata das 10 Grades + Limpeza dos Demais Profissionais',
      description: 'Aplicada a rotina idempotente syncCalendarExactGradesV4 para garantir em doctor_schedules exatamente as 10 grades especificadas (vinculando pelo UID real atual caso o login/e-mail tenha sido editado no .CONFIG) e excluir as grades de todos os demais profissionais. Também alterado o fallback de DoctorScheduleModal.jsx para grade vazia (availableDays: [] e dias inativos) para que profissionais sem grade apareçam integralmente limpos.',
      changes: [
        { type: 'Grades Oficiais', text: 'Conferidas e aplicadas as 10 grades exatas: Isabela, João Pedro, Felipe Calvo, Danrley, Raquel, Maria Tereza, Vitoria Baldaia, Giullia Hanna, Luis Henrique e Camila Duque.' },
        { type: 'Grades Limpas', text: 'Excluídas quaisquer grades residuais de outros profissionais em doctor_schedules e removido o fallback padrão Seg-Sex no modal de grade.' }
      ]
    },
    {
      version: 'v5.0.79',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG) — Correção ReferenceError (usersList e AlertCircle) ao Alterar E-mail de Usuário',
      description: 'Corrigida a referência de estado (usersList) na validação de e-mail duplicado e adicionado o import do ícone AlertCircle no modal de edição de usuário do ConfigPanel.jsx.',
      changes: [
        { type: 'Correção Crítica', text: 'Alteração de e-mail e salvamento de usuário no .CONFIG corrigidos definitivamente (0 erros no-undef via oxlint).' }
      ]
    },
    {
      version: 'v5.0.78',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT > Exames) — Correção na Sincronização de Base Única (Colaboradores e ASOs)',
      description: 'Corrigido o filtro por unidade em sanitizeEmployeesForExams que atribuía array units: [] quando ausente no cadastro do colaborador, fazendo o UnitContext ocultar os colaboradores/ASOs no .SESMT. Agora a aba Exames no .SESMT e no .RH lê e grava exatamente na mesma base única em tempo real.',
      changes: [
        { type: 'Base Única Sincronizada', text: 'Corrigido filtro de unidade na sanitização de colaboradores permitindo exibir e sincronizar todos os ASOs entre .SESMT e .RH.' }
      ]
    },
    {
      version: 'v5.0.77',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT & .RH) — Aba Exames (ASO) Unificada no SESMT e Restrição de Acesso do SESMT ao RH',
      description: 'Transferência operacional dos Exames Ocupacionais (ASO) mantendo sincronização entre módulos e isolamento de dados financeiros: 1) Extração da aba Exames para o componente compartilhado OccupationalExamsTab (Total, Vencidos, 7d, 14d, 30d, Em Dia, filtros, ordenação, Lançar ASO, Renovar, Editar, Visualizar/Baixar da nuvem e Excluir) presente tanto no .SESMT quanto no .RH; 2) Sanitização dos colaboradores no .SESMT removendo qualquer campo de salário/remuneração; 3) Bloqueio automático do acesso do perfil SESMT ao módulo .RH (hr: none).',
      changes: [
        { type: 'Exames no SESMT', text: 'Aba Exames (ASO) integrada ao .SESMT com 100% das funcionalidades do .RH e alerta de vencimentos.' },
        { type: 'Privacidade Salarial', text: 'Perfil SESMT bloqueado no módulo .RH (hr: none) e dados financeiros filtrados antes da exibição.' }
      ]
    },
    {
      version: 'v5.0.76',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Correção ReferenceError compressing na Aba Resíduos',
      description: 'Removida a referência residual à variável compressing no botão de envio de DailyWasteChecklist.jsx e validada ausência de referências indefinidas via oxlint (no-undef) em todos os arquivos do módulo SESMT.',
      changes: [
        { type: 'Correção Crítica', text: 'Corrigido erro ReferenceError: compressing is not defined ao abrir a aba Resíduos.' }
      ]
    },
    {
      version: 'v5.0.75',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Correção ReferenceError cameraInputRef nas Abas EPI e Resíduos',
      description: 'Removidos os inputs ocultos legados (cameraInputRef/fileInputRef) que restaram em DailyEPIChecklist e DailyWasteChecklist após a migração para o componente unificado NonConformityEvidenceBox.',
      changes: [
        { type: 'Correção Crítica', text: 'Corrigido erro ReferenceError: cameraInputRef is not defined ao abrir as abas EPI e Resíduos.' }
      ]
    },
    {
      version: 'v5.0.74',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT > Histórico) — Botões Compactos com Ícones na Coluna Ações',
      description: 'Refinamento visual UX na listagem do histórico do SESMT: os botões de ação (Detalhes, PDF, Imprimir e Excluir) agora são exibidos apenas com ícones compactos e alinhados uniformemente (32x32px) com dicas ao passar o mouse.',
      changes: [
        { type: 'Visual UX', text: 'Botões da coluna Ações e dos cartões simplificados para ícones padronizados e alinhados.' }
      ]
    },
    {
      version: 'v5.0.73',
      date: '03/12/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Até 5 Fotos + Vídeo de até 15s nas Não Conformidades e PDF em Todo o Histórico',
      description: 'Evolução das vistorias no tablet e geração de documentos no SESMT: 1) Multi-evidências nas Não Conformidades (EPI, Resíduos e Copa) permitindo anexar até 5 fotos comprimidas e/ou gravar/enviar 1 vídeo de até 15 segundos armazenado no Firebase Storage com links diretos para visualizar e baixar (exigindo ao menos 1 foto ou 1 vídeo por item reprovado); 2) Botão PDF liberado para todos os 5 tipos de histórico (EPI, Copa, Resíduos, Extintores e Hidrantes) gerando arquivo .pdf com todas as fotos embutidas e link clicável para assistir/baixar o vídeo.',
      changes: [
        { type: 'Multi-Evidências (Tablet)', text: 'Suporte a até 5 fotos comprimidas + gravação/envio de vídeo até 15s por não conformidade com upload econômico no Firebase Storage.' },
        { type: 'PDF Completo no Histórico', text: 'Geração de PDF em todos os históricos do SESMT com fotos embutidas e link clicável para assistir ou baixar o vídeo.' }
      ]
    },
    {
      version: 'v5.0.72',
      date: '02/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG) — Correção no Botão Gravar Acesso ao Editar Usuário/E-mail',
      description: 'Corrigido o envio do formulário no modal "Editar Usuário": 1) Remoção de bloqueios silenciosos de validação HTML5 quando o perfil do usuário era legado/personalizado (como professional -> doctor); 2) Garantia de uso do ID real do documento no Firestore em getUsers() e updateUser(); 3) Exibição de mensagens de erro/validação diretamente dentro do modal.',
      changes: [
        { type: 'Correção de Gravação', text: 'Botão Gravar Acesso corrigido para salvar alterações de e-mail e demais campos sem bloqueios silenciosos.' },
        { type: 'Feedback no Modal', text: 'Erros de validação ou duplicidade agora são exibidos diretamente dentro do modal.' }
      ]
    },
    {
      version: 'v5.0.71',
      date: '02/12/2026',
      title: 'Nex-Ai CLINIC (.CONFIG) — Edição Completa de Cadastro de Usuário (Incluindo E-mail de Login)',
      description: 'Liberada a edição completa de todos os campos no modal "Editar Usuário" do módulo .CONFIG, incluindo a alteração do Email de Login com validação de duplicidade e atualização direta na nuvem.',
      changes: [
        { type: 'Edição Completa', text: 'Campo Email de Login desbloqueado para edição no modal Editar Usuário com proteção contra e-mails duplicados.' }
      ]
    },
    {
      version: 'v5.0.70',
      date: '02/12/2026',
      title: 'Nex-Ai CLINIC (.MED > Profissionais) — CRUD Completo de Profissionais e Vínculo com Usuário do Sistema',
      description: 'Ampliação da aba Profissionais no módulo Médico: 1) CRUD completo permitindo cadastrar novos profissionais ("Novo"), editar todos os campos (Pessoais, Profissionais incluindo Psicologia, e Honorários) e excluir registros com confirmação; 2) Vínculo direto com Usuário do Sistema na seção "Acesso" do modal e coluna "Usuário" na tabela, sincronizando automaticamente perfil, especialidade, contatos e setores no cadastro do usuário vinculado.',
      changes: [
        { type: 'CRUD Completo', text: 'Botão Novo para criação, edição completa de todos os campos e exclusão com modal de confirmação.' },
        { type: 'Vínculo de Usuário', text: 'Seletor de usuário do sistema no cadastro/edição e coluna Usuário na listagem, com sincronização automática.' }
      ]
    },
    {
      version: 'v5.0.69',
      date: '02/12/2026',
      title: 'Nex-Ai CLINIC (.MED, .CALENDAR & .CONFIG) — Limpeza Integral de Profissionais (Preservando Dra. Francielly) + Criação Oficial dos 10 Profissionais',
      description: 'Reset unificado do corpo clínico em todos os módulos conectados (.MED, .CALENDAR e .CONFIG): 1) Remoção da lista estática FALLBACK_DOCTORS e da autodescoberta de cirurgiões fantasmas; 2) Rotina única e idempotente (syncFullProfessionalResetV3) que preserva integralmente a Dra. Francielly (usuário, profissional, escalas, grades, bloqueios e consultas) e exclui todos os demais profissionais médicos/psicólogos, seus usuários, escalas, grades, bloqueios e consultas anteriores; 3) Cadastro limpo e sincronizado dos 10 profissionais solicitados em users, medical_doctors e doctor_schedules.',
      changes: [
        { type: 'Preservação Integral', text: 'Dra. Francielly e todos os seus dados/agendas preservados 100% intactos.' },
        { type: 'Limpeza Total', text: 'Exclusão de todos os demais profissionais médicos/psicólogos, usuários vinculados, escalas, grades e consultas antigas, além da remoção de FALLBACK_DOCTORS.' },
        { type: '10 Profissionais Criados', text: 'Cadastro unificado (Usuário + Profissional + Grade) de Isabela, João Pedro, Felipe Calvo, Danrley, Raquel, Maria Tereza, Vitoria Baldaia, Giullia Hanna, Luis Henrique e Camila Duque.' }
      ]
    },
    {
      version: 'v5.0.68',
      date: '02/12/2026',
      title: 'Nex-Ai CLINIC (.MED > Profissionais) — Unificação e Mesclagem de Duplicidades + Colunas Fixas para Edição',
      description: 'Melhorias de integridade cadastral e usabilidade na aba Profissionais do módulo Médico: 1) Deduplicação e mesclagem inteligente (syncMedicalDoctorsDedupV1 + unificação normalizada) cruzando ID, CPF, e-mail e nome sem títulos (Dr./Dra.) para preservar todos os dados preenchidos sem duplicar médicos; 2) UX aprimorado na tabela de profissionais com a coluna "Médico" fixada à esquerda e a coluna "Ações" (Editar/Completar) fixada à direita durante a rolagem horizontal.',
      changes: [
        { type: 'Mesclagem & Deduplicação', text: 'Unificação automática de cadastros duplicados preservando CRM, CPF, SUS, contatos e dados bancários.' },
        { type: 'UX de Edição', text: 'Coluna Médico fixa à esquerda e botão Editar/Completar fixo à direita, sem perder a referência do profissional.' }
      ]
    },
    {
      version: 'v5.0.67',
      date: '02/12/2026',
      title: 'Nex-Ai CLINIC (.CALENDAR) — Deduplicação de Profissionais, Ocultação de admin@clinica.com e Scroll Independente na Grade',
      description: 'Ajustes de precisão e usabilidade no módulo de Agenda Médica: 1) Deduplicação automática (syncCalendarDedupAndSetupV2) vinculando as 10 agendas oficiais aos cadastros pré-existentes dos profissionais e removendo registros duplicados; 2) Remoção de admin@clinica.com da lista de profissionais; 3) UX aprimorado no modal de Grade Médica com rolagem independente entre a lista lateral de profissionais (com busca rápida) e o painel de horários, além de rodapé fixo e reset automático de rolagem ao trocar de médico.',
      changes: [
        { type: 'Deduplicação', text: 'Vinculação das 10 agendas oficiais aos cadastros originais e remoção automática de duplicados.' },
        { type: 'Filtro de Lista', text: 'Usuário admin@clinica.com ocultado da lista de profissionais do .CALENDAR.' },
        { type: 'UX de Grade', text: 'Rolagem independente entre barra lateral e formulário, busca rápida e botões Salvar/Cancelar sempre acessíveis.' }
      ]
    },
    {
      version: 'v5.0.66',
      date: '02/12/2026',
      title: 'Nex-Ai CLINIC (.CALENDAR) — Limpeza Completa de Consultas/Bloqueios e Configuração Oficial das 10 Agendas (incluindo Quinzenal e 2 Primeiras Sextas)',
      description: 'Reestruturação completa da agenda médica e de psicologia: 1) Limpeza Total: exclusão de todas as consultas antigas/atuais, configurações anteriores de agendas e bloqueios, além da remoção de geração automática de consultas fictícias; 2) Motor de Recorrência Avançada: suporte nativo no gerador de horários e no modal de Grade Médica para escalas "Semanal", "15/15 dias" (quinzenal) e "2 primeiras semanas do mês"; 3) Cadastro e Configuração Oficial das 10 Agendas: Isabela, João Pedro, Felipe Calvo, Danrley, Raquel, Maria Tereza, Vitoria Baldaia (Psicologia), Giullia Hanna (Psicologia), Luis Henrique (2 primeiras sextas do mês) e Camila Duque (Terça 15/15 dias).',
      changes: [
        { type: 'Limpeza Total', text: 'Exclusão integral de consultas, grades anteriores e bloqueios, garantindo agenda limpa.' },
        { type: 'Recorrência Avançada', text: 'Suporte a escalas quinzenais (15/15 dias) e às 2 primeiras ocorrências do mês em scheduleSlots e DoctorScheduleModal.' },
        { type: '10 Agendas Configuradas', text: 'Cadastro automático dos profissionais faltantes e configuração exata de todos os horários solicitados.' }
      ]
    },
    {
      version: 'v5.0.65',
      date: '28/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Nutrição > Estoque) — Remoção da Aba Lotes, UX Limpo sem Rolagem na Edição e Entrada de Notas Completa Igual ao .STOCK',
      description: 'Refinamentos diretos solicitados pela equipe de Nutrição: 1) Remoção da aba Lotes para manter o foco em Produtos, Solicitações, Notas e Movimentações; 2) Correção de UX no modal Editar Produto eliminando barras de rolagem horizontais e verticais com layout responsivo e limpo; 3) Aba Notas unificada com a mesma Entrada de Notas do módulo Estoque/Farmácia (upload de XML/PDF DANFE e NFS-e, lançamento manual, parcelamento, boletos, edição de valores e rastreamento completo).',
      changes: [
        { type: 'Limpeza de Abas', text: 'Aba Lotes removida do Estoque da Nutrição, mantendo Produtos, Solicitações, Notas e Movimentações.' },
        { type: 'UX Editar Produto', text: 'Modal reorganizado com grid fluido sem barra de rolagem horizontal ou vertical.' },
        { type: 'Notas Completas', text: 'Aba Notas reutiliza a central completa de Entrada de Notas do .STOCK (XML, PDF, Manual e Parcelas).' }
      ]
    },
    {
      version: 'v5.0.64',
      date: '28/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Nutrição & .STOCK) — Estoque Integrado da Nutrição, Categorização de Produtos e Menu Lateral no Controle de Sobras',
      description: 'Evolução estrutural de UX e gestão de insumos na Nutrição: 1) Controle de Sobras com Menu Lateral: consolidação das 6 sub-abas (Painel, Sobras, Entradas, Aproveitamento, Previsão e Produtos) dentro da única aba "Sobras" com menu lateral esquerdo, liberando espaço no cabeçalho; 2) Estoque Integrado da Nutrição (Fonte Única .STOCK): nova aba "Estoque" em .MULTI > Nutrição operando sobre a mesma base do módulo Estoque/Farmácia (Produtos, Solicitações com atendimento/baixa, Entrada de Notas Fiscais integrada ao Financeiro, Movimentações e Lotes/Validade); 3) Auditoria e Categorização do Catálogo: recategorização de 82 produtos existentes e criação de 10 novos itens específicos da Nutrição (totalizando 92 produtos na categoria Nutrição).',
      changes: [
        { type: 'UX Menu Lateral (Sobras)', text: 'Abas do Controle de Sobras unificadas em menu lateral esquerdo, deixando apenas Marmitas, Pacientes, Sobras e Estoque no topo.' },
        { type: 'Estoque da Nutrição', text: 'Nova aba Estoque com Produtos, Solicitações, Notas Fiscais, Movimentações e Lotes integrados ao .STOCK.' },
        { type: 'Catálogo Nutrição (92 itens)', text: 'Recategorização de produtos similares e cadastro dos itens faltantes da lista (açúcar, adoçante, coadores, copos, esponjas, garrafas, leite, luva vinil, café, prato, saco tarja).' }
      ]
    },
    {
      version: 'v5.0.63',
      date: '28/11/2026',
      title: 'Nex-Ai CLINIC — Publicação de Manutenção e Sincronização de Produção',
      description: 'Nova publicação de produção consolidando a versão v5.0.62 (Portal da Empresa, Terceirizados, Aceite Digital e Relatórios no RH) com verificação completa de build e integridade.',
      changes: [
        { type: 'Build & Deploy', text: 'Compilação de produção verificada e publicada no Firebase Hosting.' },
        { type: 'Sincronização Git', text: 'Repositório principal sincronizado na branch main.' }
      ]
    },
    {
      version: 'v5.0.62',
      date: '28/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI & .HR) — Portal da Empresa com Logomarca, Cadastro de Terceirizados, Aceite com Assinatura Digital e Relatórios Filtrados no RH',
      description: 'Evolução completa do portal de benefícios e gestão de refeições: 1) Portal da Empresa Modular: renomeado para Portal da Empresa (/#/portal), exibindo automaticamente a logomarca e o nome configurados no .CONFIG e estruturado em módulos com o módulo Refeição ativo; 2) Terceirizados: cadastro rápido pelo próprio portal (CPF, Nome Completo e Empresa) e nova sub-aba "Terceirizados" no RH (.HR > Marmitas) com a mesma dinâmica de liberação de pacotes, ativação/inativação e reset de senha; 3) Aceite Digital na Tela do Celular: pacotes liberados pelo RH agora ficam aguardando conferência e assinatura manuscrita (Canvas Touch/Mouse) pelo usuário no celular antes do consumo; 4) Gerenciamento e Relatórios com Filtros no RH: filtros combináveis por Vínculo, Aceite, Status, Competência e Busca, visualização da assinatura digital, Termo com assinatura carimbada e impressão de Relatório Gerencial filtrado.',
      changes: [
        { type: 'Portal da Empresa', text: 'Novo nome, logomarca dinâmica do módulo Config e estrutura modular iniciando com o módulo Refeição.' },
        { type: 'Terceirizados (Portal & RH)', text: 'Cadastro direto no Portal por CPF e Nome e nova aba Terceirizados no RH com liberação de pacotes.' },
        { type: 'Assinatura Digital Mobile', text: 'Conferência de pacotes liberados pelo RH com assinatura na tela do celular para confirmar o aceite.' },
        { type: 'Relatórios & Filtros RH', text: 'Filtros por vínculo, aceite, status e período, visualização de assinatura e impressão de relatórios.' }
      ]
    },
    {
      version: 'v5.0.61',
      date: '27/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Inclusão dos Setores Osmose e Manutenção',
      description: 'Expansão dos setores auditados no módulo SESMT com a inclusão oficial de Osmose e Manutenção em checklists, equipamentos, alertas por e-mail e relatórios.',
      changes: [
        { type: 'Novos Setores', text: 'Osmose e Manutenção cadastrados nos formulários de Resíduos e EPI, Painel, Extintores/Hidrantes e Relatórios.' },
        { type: 'Alertas por E-mail', text: 'Preenchimento automático configurado para manutencao@dialize.com.br e sesmt@dialize.com.br.' }
      ]
    },
    {
      version: 'v5.0.60',
      date: '25/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI > Nutrição > Marmitas) — Cards Operacionais e Impressão Paisagem Compacta',
      description: 'Refinamento da aba de Marmitas na Nutrição removendo os cards financeiros e otimizando a lista impressa em paisagem para caber mais colaboradores por folha.',
      changes: [
        { type: 'Cards Limpos', text: 'Removidos os cards Fornecedor e Desconto da aba Nutrição > Marmitas, mantendo foco em Pedidos e Entregues.' },
        { type: 'Impressão Compacta', text: 'Removida a coluna Setor da relação impressa e reduzido o espaçamento vertical entre linhas para aproveitar melhor a folha.' }
      ]
    },
    {
      version: 'v5.0.59',
      date: '25/11/2026',
      title: 'Nex-Ai CLINIC (.HR & .MULTI) — Correção de Permissões, Impressão Paisagem na Nutrição e Reserva até 16h',
      description: 'Correção de permissões do Firestore para gravação de pacotes no RH, remoção da seção de cobrança duplicada na Nutrição, impressão em formato paisagem e travamento padrão para reserva até as 16h para o dia seguinte.',
      changes: [
        { type: 'Correção Firestore', text: 'Adicionada regra de permissão para meal_packages no firestore.rules, corrigindo erro ao liberar pacotes no RH.' },
        { type: 'Impressão Paisagem', text: 'Lista de retirada na Nutrição ajustada para A4 paisagem com nome completo, setor, dia e assinatura (sem coluna tipo).' },
        { type: 'Configuração Limpa', text: 'Removida a seção de cobrança da configuração da Nutrição, mantendo apenas horários de corte.' },
        { type: 'Regra 16h Véspera', text: 'Pedidos no próprio dia desativados por padrão para garantir envio consolidado às 16:30 pela Nutrição.' }
      ]
    },
    {
      version: 'v5.0.58',
      date: '25/11/2026',
      title: 'Nex-Ai CLINIC (.HR & .MULTI) — Pacotes de Vale Refeição (15, 22 e 26), Termo Contábil, Saldo no Portal e Lista de Assinaturas',
      description: 'Implementado o fluxo completo de venda/liberação de pacotes de vale refeição no RH com integração direta ao Portal do Colaborador e à Nutrição.',
      changes: [
        { type: 'Pacotes no RH', text: 'Liberação de pacotes de 15, 22 e 26 refeições com valor unitário configurável (padrão R$ 2,00) e fechamento em folha.' },
        { type: 'Termo Contábil', text: 'Impressão automática em A4 do Termo de Autorização de Desconto em Folha para assinatura do colaborador.' },
        { type: 'Portal do Colaborador', text: 'Exibição do saldo disponível do pacote, consumo por pedido e estorno automático em cancelamentos.' },
        { type: 'Lista na Nutrição', text: 'Botão Imprimir em .MULTI > Nutrição > Marmitas com relação do dia e coluna de assinatura na retirada.' }
      ]
    },
    {
      version: 'v5.0.56',
      date: '25/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Correção Definitiva do Histórico (QuotaExceededError) e Verificação Real de Entrega de E-mails',
      description: 'Auditoria em navegador real identificou e corrigiu definitivamente os dois impedimentos reportados: 1) Histórico Zerado: corrigido o estouro de cota do localStorage (QuotaExceededError) causado por fallback indevido de dados mock e acúmulo de fotos em cache, além da troca de Promise.all por Promise.allSettled no painel SESMT; 2) E-mail Transparente: sendSystemEmail agora monitora o status real da fila mail no Firestore e alerta se o servidor em nuvem (Cloud Functions / Plano Blaze) estiver pausado, oferecendo atalho direto de envio.',
      changes: [
        { type: 'Histórico 100% Ativo', text: 'Eliminado estouro de cota local e isolado o carregamento via Promise.allSettled.' },
        { type: 'Cache Otimizado', text: 'Persistência leve no tablet sem duplicar grandes fotos antigas no localStorage.' },
        { type: 'Status Real de E-mail', text: 'Monitoramento da fila mail com alerta transparente se o Plano Blaze do Firebase estiver pausado.' },
        { type: 'Ações no Histórico', text: 'Botão Atualizar no cabeçalho e badge de conformidade para Resíduos.' }
      ]
    },
    {
      version: 'v5.0.55',
      date: '24/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Correção Definitiva de Gravação, Histórico Imediato com Cache Local, Despacho Confiável de E-mails Titan e Confirmação Visual ao Operador',
      description: 'Solução integral de persistência e comunicação de alertas no módulo SESMT: 1) Persistência 100% Confiável: eliminada a sobrecarga de Base64 que excedia o limite de 1 MB do Firestore, com sanitização de campos e compressão de imagens em 800x800 (~50KB a 70KB); 2) Histórico Instantâneo: camada de cache local no tablet (localStorage) e recarregamento automático ao abrir a aba Histórico; 3) E-mails Confiáveis: padronização do servidor corporativo Titan (smtp.titan.email) e liberação de regras de envio; 4) Confirmação Visual: exibição clara na tela dos destinatários notificados por e-mail após a gravação da não conformidade.',
      changes: [
        { type: 'Persistência no Banco', text: 'Eliminação de payloads duplicados e sanitização recursiva garantindo gravação 100% no Firestore.' },
        { type: 'Cache no Tablet', text: 'Histórico sincronizado instantaneamente com persistência local resiliente a oscilações de Wi-Fi.' },
        { type: 'Conector Titan SMTP', text: 'Envio garantido via fila corporativa Titan (integracao@dialize.com.br) na porta 465 SSL.' },
        { type: 'Confirmação de Envio', text: 'Mensagem informativa exibindo textualmente na tela os e-mails para onde o alerta foi despachado.' }
      ]
    },
    {
      version: 'v5.0.53',
      date: '24/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Evidência Fotográfica Individual por Item Reprovado, Validação Estrita e E-mail Consolidado com Fotos dos Desvios',
      description: 'Refinamento rigoroso de conformidade e auditoria sanitária no módulo SESMT: 1) Fotos Atreladas ao Item: a captura de fotos comprobatórias agora é realizada diretamente em cada item reprovado (Resíduos e EPI), deixando de ser geral do formulário; 2) Validação Obrigatória: bloqueio automático do salvamento caso algum item não conforme esteja sem sua foto anexada, com alertas especificando os itens pendentes; 3) E-mail Unificado Consolidado: disparo único para o formulário inteiro contendo todos os desvios e as fotos comprobatórias de cada item incorporadas; 4) Histórico & Impressão: visualização e impressão física em A4 com galeria analítica discriminando as fotos por item reprovado.',
      changes: [
        { type: 'Fotos por Item', text: 'Cada item marcado como não conforme possui seus próprios botões de Câmera e Anexo touch.' },
        { type: 'Validação Estrita', text: 'O sistema impede o salvamento até que todos os itens não conformes tenham suas fotos anexadas.' },
        { type: 'E-mail Consolidado', text: 'Um único e-mail para o formulário contendo o detalhamento e as fotos de cada desvio.' },
        { type: 'Histórico & Ficha A4', text: 'Galeria visual e impressão física oficial em A4 com as fotos atreladas aos itens reprovados.' }
      ]
    },
    {
      version: 'v5.0.52',
      date: '24/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Novos Setores (Lavatório, Recepção 2, Consultórios), Evidência Fotográfica Obrigatória em Tablet para Não Conformidades, Alertas por E-mail e Dossiê Regulamentar',
      description: 'Implementação de protocolo rígido de conformidade e auditoria sanitária no módulo SESMT com foco em tablets operacionais: 1) Expansão de Setores: cadastro oficial de Lavatório, Recepção 2 e Consultórios em todos os checklists, histórico, equipamentos e relatórios; 2) Evidência Fotográfica Obrigatória: trava que exige foto comprobatória ao apontar não conformidades em resíduos e EPI, com botões dedicados de Câmera (disparo direto do tablet) e Anexo (galeria); 3) Compressão em Canvas: otimização local ultrarrápida gerando imagens leves e nítidas (~90KB a 140KB) sem engasgar conexões móveis; 4) Notificação Imediata por E-mail: campos E-mail 1 e E-mail 2 com preenchimento sugerido automaticamente por setor e disparo em tempo real com a foto incorporada; 5) Histórico & Central de Relatórios: visualização ampliada da foto nos detalhes de inspeção, impressão de ficha física com foto e novo Relatório 27 (Dossiê de Evidências Fotográficas de Não Conformidades).',
      changes: [
        { type: 'Novos Setores', text: 'Lavatório, Recepção 2 e Consultórios integrados em todos os formulários, extintores/hidrantes e relatórios.' },
        { type: 'Foto Obrigatória no Tablet', text: 'Botões diretos de Câmera e Galeria com bloqueio de gravação sem foto comprobatória em não conformidades.' },
        { type: 'Compressão em Canvas', text: 'Processamento local no navegador reduzindo fotos de até 15MB para ~100KB em alta definição.' },
        { type: 'Alertas por E-mail', text: 'Disparo automático com layout clínico e sugestão inteligente de e-mails de liderança por setor.' },
        { type: 'Histórico & Relatório 27', text: 'Dossiê de evidências com miniatura de fotos, ampliação e impressão de ficha oficial com foto.' }
      ]
    },
    {
      version: 'v5.0.51',
      date: '23/11/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Filtros Combináveis em Contas a Pagar e Cadastro Ampliado de Bancos (BRB, Sicoob, Inter e Nubank)',
      description: 'Aprimoramento das ferramentas de busca e ampliação do catálogo de contas bancárias no módulo financeiro: 1) Filtros Combináveis em Contas a Pagar: busca instantânea por texto (fornecedor, nota, boleto, descrição, centro de custo), filtro flexível por período (datas de início e fim com atalhos de Mês e 30d) e status (Todos, Pendente, Pago, Atrasado), operando simultaneamente com botão rápido de limpar; 2) Resumo em Tempo Real: cálculo dinâmico da quantidade de títulos filtrados, valor total, montante pago e saldo a pagar; 3) Cadastro Oficial de Bancos: suporte nativo a BRB (Banco de Brasília - 070), Sicoob (Banco 756), Banco Inter (077) e Nubank (Nu Pagamentos - 260), além de Itaú, BB, Bradesco, Caixa, Santander e Stone em Contas a Pagar, Contas a Receber e Conciliação; 4) Parser OFX Atualizado: reconhecimento automático dos identificadores de extrato de BRB e Nubank.',
      changes: [
        { type: 'Busca por Texto', text: 'Pesquisa instantânea em fornecedores, notas, linhas digitáveis, descrições e centros de custo com normalização fonética.' },
        { type: 'Filtro por Período & Presets', text: 'Seleção livre de datas Início e Fim com atalhos rápidos para Mês Atual e Próximos 30 dias.' },
        { type: 'Combinação & Resumo', text: 'Filtros operam de forma combinada com botão Limpar e barra com contagem e somatórios dinâmicos.' },
        { type: 'Bancos BRB, Sicoob, Inter e Nubank', text: 'Opções bancárias padronizadas disponíveis em todos os formulários e parser de extratos OFX.' }
      ]
    },
    {
      version: 'v5.0.50',
      date: '23/11/2026',
      title: 'Nex-Ai CLINIC (.FINANCE) — Revisão Integral de Contas a Pagar e Receber, Permissões Firestore, Resiliência Offline e Padrão 1-Palavra',
      description: 'Auditoria abrangente de integridade operacional e segurança no submódulo financeiro: 1) Correção de Permissões Firestore: liberação das regras de segurança para as coleções accounts_payable e accounts_receivable, garantindo persistência sem falhas de permissão para sessões locais e administrativas; 2) Camada de Cache e Resiliência Offline: implementação de cache local no financialService e tratamento de erros com alertas ao operador, prevenindo estados vazios em oscilações de rede; 3) Validação Completa de Fluxo: testes automatizados de ciclo de vida completo (criação, edição, baixa total/parcial e exclusão) para Contas a Pagar e Receber com 100% de sucesso; 4) Conformidade Estrita com Padrão de 1 Palavra: refinamento de rótulos, botões e cabeçalhos eliminando redundâncias e termos compostos.',
      changes: [
        { type: 'Permissões Firestore', text: 'Regras de segurança atualizadas para accounts_payable e accounts_receivable sem bloqueios de sessão.' },
        { type: 'Resiliência & Cache', text: 'Armazenamento em cache local no navegador e tratamento preventivo de falhas de rede.' },
        { type: 'Validação de Operações', text: 'Auditoria de cadastro, liquidação de títulos, pagamentos parciais e estornos.' },
        { type: 'Padrão UI 1-Palavra', text: 'Rótulos e ações unificados em termos únicos e diretos (Despesa, Receita, Centro, Código, Saldo).' }
      ]
    },
    {
      version: 'v5.0.49',
      date: '23/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Resiliência no Carregamento de Equipamentos, Permissões Firestore e Desambiguação de Métodos',
      description: 'Correção de segurança e robustez para exibição imediata do parque de combate a incêndio: 1) Permissões de Nuvem Atualizadas: liberação de regras do Firestore para sesmt_equipment e sesmt_waste_inspections, eliminando falhas de permissão no carregamento; 2) Desambiguação no Firebase Service: separação estrita entre saveEquipment (manutenção predial) e saveSesmtEquipment (extintores e hidrantes); 3) Auto-recuperação e Cache Local: carregamento direto e armazenamento em cache com fallback canônico dos 27 equipamentos (21 extintores e 6 hidrantes), garantindo visualização 100% garantida na aba Equipamentos.',
      changes: [
        { type: 'Correção Firestore', text: 'Regras de segurança liberadas para acesso de leitura/escrita à coleção sesmt_equipment sem bloqueios.' },
        { type: 'Desambiguação Manutenção/SESMT', text: 'Separação dos métodos de gravação de equipamentos da Manutenção e do SESMT.' },
        { type: 'Auto-recuperação', text: 'SesmtEquipmentManager busca diretamente os dados caso o estado pai esteja vazio na montagem.' },
        { type: 'Cache Resiliente', text: 'Armazenamento em cache local e fallback para garantir a exibição dos 27 equipamentos mapeados.' }
      ]
    },
    {
      version: 'v5.0.48',
      date: '23/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Gestão Completa de Equipamentos (Extintores e Hidrantes), CRUD Integrado e Ações Operacionais Especializadas',
      description: 'Consolidação definitiva do parque patrimonial de combate a incêndio da instituição: 1) Visão Unificada "Todos": nova aba exibindo os 27 equipamentos cadastrados (21 extintores e 6 hidrantes) de forma simultânea com badges de categoria, busca instantânea e filtros por setor e status; 2) CRUD Completo em Nuvem: cadastro, consulta, edição e exclusão de extintores e hidrantes com ordenação canônica no Firestore; 3) Ações Operacionais Especializadas: a) Ação Rápida de Recarga (recalcula validade para +1 ano e armazena selo INMETRO e fornecedor); b) Teste Hidrostático rápido (recalcula validade quinquenal de 5 anos); c) Gestão de Situação/Manutenção (com motivo e previsão de retorno); d) Ficha Técnica detalhada com histórico; e e) Impressão de Etiqueta física individual com vistos mensais de inspeção; 4) Ações Globais: Impressão de Censo Patrimonial / Inventário Completo e sincronização direta em nuvem; 5) Base 100% Padronizada no Firestore: extintores canonicamente classificados em ABC, BC e CO₂ com capacidades estruturadas em kg.',
      changes: [
        { type: 'Visão Unificada "Todos"', text: 'Aba Todos com listagem consolidada dos 21 extintores e 6 hidrantes cadastrados na clínica.' },
        { type: 'CRUD Completo', text: 'Criação, edição, exclusão e busca de equipamentos com persistência direta no Firestore.' },
        { type: 'Ações Operacionais', text: 'Botões rápidos de Registrar Recarga, Teste Hidrostático, Situação/Manutenção e Ficha Técnica.' },
        { type: 'Etiquetas e Inventário', text: 'Impressão de etiquetas de inspeção física com visto mensal e relatório de inventário patrimonial.' }
      ]
    },
    {
      version: 'v5.0.47',
      date: '23/11/2026',
      title: 'Nex-Ai CLINIC (.SESMT) — Padronização Oficial de Extintores (ABC, BC e CO₂), Cadastro Individual com Capacidade em kg e Atualização dos 5 Critérios Normativos de Inspeção',
      description: 'Atendimento integral às diretrizes da Técnica de Segurança do Trabalho e normas NBR 12962 / NBR 12693: 1) Padronização Oficial de Tipos: substituição das classificações legadas pelas classes normativas ABC, BC e CO₂; 2) Cadastro Individual de Equipamentos: campos estruturados de Capacidade (kg) com atalhos ágeis (2 kg a 12 kg), Tipo padronizado, data da última Recarga, data de Validade da próxima recarga e Teste Hidrostático de 5 anos; 3) Checklist Semanal Atualizado para os 5 Critérios Normativos: Mangueira/difusor, Lacre, Manômetro (indicador na faixa verde), Conservação do suporte e Sinalização, em modo Cartões Touch ou Tabela; 4) Histórico e Relatórios Retrocompatíveis: exibição dinâmica das colunas no histórico e atualização dos relatórios 6, 7, 8, 9, 10 e 23 com indicadores de extintores ABC, BC e CO₂; 5) Conformidade Estrita de UI/UX com rótulos de termo único.',
      changes: [
        { type: 'Classificação Padronizada', text: 'Substituição das opções legadas pelas classes oficiais ABC, BC e CO₂ no cadastro e inspeções.' },
        { type: 'Cadastro Individual (kg)', text: 'Controle de capacidade em kg, seletor de tipo, recarga anual e teste hidrostático quinquenal.' },
        { type: 'Checklist de 5 Critérios', text: 'Vistoria semanal focada em Mangueira/difusor, Lacre, Manômetro, Suporte e Sinalização.' },
        { type: 'Histórico & Relatórios', text: 'Compatibilidade com inspeções anteriores e métricas analíticas por classe ABC, BC e CO₂.' }
      ]
    },
    {
      version: 'v5.0.46',
      date: '23/11/2026',
      title: 'Nex-Ai CLINIC (.FINANCE & .CONFIG) — Controle Centralizado de Botões Auxiliares, Remoção de Duplicidade de Relatórios e Seletor Inteligente dos 15 Relatórios Financeiros',
      description: 'Refinamento avançado de ergonomia visual e governança de funcionalidades no módulo Financeiro: 1) Remoção de Duplicidade de Relatórios: eliminação do botão de relatório local no cabeçalho do FinancePanel, unificando a abertura global pelo botão "Relatórios" da Navbar superior; 2) Controle de Visibilidade de Botões no NexaCONFIG (.CONFIG): novo painel "Botões" na aba Financeiro para ocultar/exibir os botões auxiliares CNAB (cabeçalho), Remessa e Sincronizar Estoque (contas a pagar), com padrão inicial oculto conforme solicitado; 3) Seletor Inteligente de Relatórios (Presets e Alternância): gerenciamento completo dos 15 relatórios financeiros no .CONFIG com padrão inicial deixando visíveis exclusivamente o relatório 2 (Contas a Pagar) e o 3 (Contas a Receber); 4) Botão de Alternância "Todos / Filtrar" no Modal: operador pode alternar com 1 clique diretamente dentro da janela de relatórios para acessar qualquer um dos 15 relatórios a qualquer momento.',
      changes: [
        { type: 'Remoção de Duplicidade', text: 'Botão de relatórios redundante no cabeçalho financeiro removido, mantendo o ponto único na Navbar.' },
        { type: 'Gestão de Botões Auxiliares', text: 'Painel no .CONFIG para ocultar botões CNAB, Remessa e Sincronizar com padrão inicial oculto.' },
        { type: 'Filtro dos 15 Relatórios', text: 'Configuração dos relatórios visíveis no .CONFIG mantendo por padrão somente o 2 e 3 à vista.' },
        { type: 'Alternância Rápida de Relatórios', text: 'Botão "Todos / Filtrar" na barra lateral do modal de relatórios para visualização completa instantânea.' }
      ]
    },
    {
      version: 'v5.0.45',
      date: '23/11/2026',
      title: 'Nex-Ai CLINIC (.FINANCE & .CONFIG) — Limpeza Completa da Base Financeira e Gestão Centralizada de Visibilidade das Abas do Financeiro no Config',
      description: 'Implementação de duas frentes solicitadas para a controladoria financeira da clínica: 1) Limpeza Total da Base Financeira em Nuvem: exclusão definitiva de 1.037 registros (1.028 contas a pagar e 9 contas a receber, além de dívidas, acordos e conciliações) diretamente do Firestore oficial do Nex-Ai CLINIC (nexa-index), zerando a base com segurança; 2) Gestão Centralizada de Visibilidade de Abas no NexaCONFIG (.CONFIG): nova aba "Financeiro" no painel de administração permitindo ativar ou desativar individualmente a exibição de cada uma das 9 abas do módulo (Dashboard, Pagar, Receber, Orçamento, Projeção, Acordos, Dívidas, Conciliação e DRE); 3) Configuração Padrão Oculta: configurado em nuvem para manter ativas por padrão apenas Dashboard, Pagar e Receber, mantendo as demais 6 abas ocultas mas prontamente configuráveis a qualquer momento; 4) Atalhos de 1 Clique: botões "Padrão", "Exibir" e "Ocultar" para alternar presets instantaneamente; 5) Fallback Inteligente de Navegação: redirecionamento automático para a primeira aba disponível caso o usuário esteja em uma aba que foi ocultada; 6) Ferramenta de Limpeza com Autorização de Segurança: card de limpeza no .CONFIG com modal de confirmação estrita exigindo a digitação de "CONFIRMAR LIMPEZA".',
      changes: [
        { type: 'Limpeza Total do Banco Financeiro', text: 'Exclusão de 1.037 títulos legados em nuvem, deixando a base pronta para novos lançamentos limpos.' },
        { type: 'Aba Financeiro no NexaCONFIG', text: 'Gestão visual de visibilidade de abas com toggles e atalhos rápidos Padrão, Exibir e Ocultar.' },
        { type: 'Padrão com Abas Secundárias Ocultas', text: 'Por padrão apenas Dashboard, Pagar e Receber ficam visíveis, simplificando o fluxo de trabalho.' },
        { type: 'Fallback Seguro no FinancePanel', text: 'Redirecionamento automático de aba ativa evitando telas em branco caso a aba atual seja desativada.' },
        { type: 'Modal de Segurança para Limpeza', text: 'Confirmação com digitação de texto obrigatório para impedir limpezas acidentais no sistema.' }
      ]
    },
    {
      version: 'v5.0.44',
      date: '20/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI) — Motor de Busca Central de Pacientes na Avaliação Nutricional e Resiliência de Carregamento',
      description: 'Implementação do motor de busca unificado e resiliente de pacientes na sub-aba Pacientes do módulo Nutrição (.MULTI): 1) Motor de Busca Multi-Critério: pesquisa instantânea com normalização completa de acentos por Nome, Nome Social, CPF (apenas dígitos), CNS, Prontuário, Turno e Acesso Vascular; 2) Carregamento Automático de Pacientes Cadastrados: ao abrir a janela de avaliação (+ Avaliação), os pacientes cadastrados da clínica já são listados imediatamente para seleção sem necessidade de digitação prévia; 3) Card de Paciente Selecionado: visualização em destaque dos dados do paciente com botão de troca rápida em 1 clique ("Trocar"); 4) Integração Laboratorial do LIS Preservada: ao selecionar o paciente, o sistema consulta automaticamente os últimos exames (fósforo, potássio e cálcio) e auto-sugere condutas dietéticas; 5) Edição de Avaliações: novo botão "Editar" na tabela de registros permitindo atualizar avaliações anteriores.',
      changes: [
        { type: 'Motor de Busca na Nutrição', text: 'Busca inteligente de pacientes cadastrados por Nome, CPF, Prontuário, CNS e Turno com tolerância total a acentos.' },
        { type: 'Exibição Imediata de Pacientes', text: 'Ao abrir o modal de avaliação, os pacientes da clínica já aparecem listados para seleção instantânea.' },
        { type: 'Card de Paciente Selecionado', text: 'Card visual com dados cadastrais e botão "Trocar" para alternar pacientes com facilidade.' },
        { type: 'Resiliência no Carregamento', text: 'Fallback seguro no patientService garantindo disponibilidade ininterrupta da base de pacientes.' },
        { type: 'Edição de Avaliações', text: 'Ação "Editar" adicionada à tabela de avaliações nutricionais com histórico integrado.' }
      ]
    },
    {
      version: 'v5.0.43',
      date: '19/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI & .HR) — Refinamento do Módulo Multiprofissional, Exclusividade de Almoço, Reserva Antecipada de Marmitas e Suporte a App PWA (Android & iOS/iPhone)',
      description: 'Pacote de ajustes operacionais de alta usabilidade e ergonomia técnica: 1) Reorganização do Módulo .MULTI: a aba "Painel" agora é posicionada como a primeira aba da esquerda, abrindo como visão inicial padrão; 2) Reposicionamento na Nutrição: a aba "Marmitas" foi realocada estrategicamente para antes da aba "Pacientes"; 3) Foco Exclusivo em Almoço: remoção integral de qualquer referência ou controle de jantar, simplificando tabelas, extratos e exportações exclusivamente para o almoço; 4) Reserva Antecipada até 16h da Véspera: colaboradores agora podem pedir para hoje (até 09:30) ou reservar o almoço de amanhã até as 16:00 da véspera, com parâmetros 100% configuráveis pela Nutrição; 5) Suporte Completo a PWA / Instalação como App: suporte total a instalação na tela de início de celulares Android e iPhone (guia interativo do Safari/iOS, manifest.json oficial, meta tags para safe-area insets e atalho de instalação).',
      changes: [
        { type: 'Aba Painel como 1ª da Esquerda', text: 'Módulo .MULTI agora inicia na aba Painel como a primeira da esquerda.' },
        { type: 'Marmitas antes de Pacientes', text: 'Sub-aba Marmitas na Nutrição posicionada imediatamente antes de Pacientes.' },
        { type: 'Exclusividade de Almoço', text: 'Eliminação de referências a jantar em todo o sistema (Nutrição, RH e portal móvel).' },
        { type: 'Reserva Antecipada de Véspera (16h)', text: 'Permite ao colaborador solicitar para hoje ou reservar para amanhã até as 16h da véspera com limites configuráveis.' },
        { type: 'Instalação PWA (Android & iPhone)', text: 'Web App Manifest, suporte a iOS Safari com guia interativo e layout responsivo de alta performance para qualquer dispositivo.' }
      ]
    },
    {
      version: 'v5.0.42',
      date: '19/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI & .HR) — Migração 100% Cloud para o Banco Oficial (nexa-index) e Sistema Completo de Controle de Marmitas para Funcionários',
      description: 'Implementação de duas grandes frentes estratégicas de eficiência operacional e independência de infraestrutura: 1) Migração 100% Cloud do Sistema de Sobras: execução de migração integral em lote (batch write) transferindo 1.917 registros de entradas, 1.249 descartes de sobras e 11 produtos alimentícios para as coleções oficiais do Firestore do Nex-Ai CLINIC (food_products, food_entries, food_waste e food_areas), permitindo o desligamento definitivo do projeto externo nexai-food com integridade e segurança de dados 100% preservadas; 2) Sistema de Gestão de Marmitas para Funcionários: implementação ponta a ponta conectando o Portal Público do Colaborador (/marmitas), a sub-aba Marmitas no módulo Multiprofissional (.MULTI > Nutrição) e a aba Marmitas no Recursos Humanos (.HR); 3) Portal Móvel do Colaborador: link público (/marmitas) e QR Code para funcionários solicitarem marmitas de almoço e jantar pelo celular com login de CPF e senha (padrão inicial nos 4 primeiros dígitos do CPF, sem exigência de troca e com ferramenta de reset exclusivo pelo RH); 4) Painel da Nutrição: contadores do dia em tempo real (Almoço, Jantar, Entregues, Custo Fornecedor e Desconto), horários limite de corte configuráveis (09:30 almoço / 15:30 jantar), modalidade de cobrança (Coparticipação fixa subsidiada ou Integral), check-in de retirada na cozinha e exportador pronto para envio ao fornecedor via WhatsApp; 5) Fechamento Mensal no RH: extrato consolidado com total de marmitas por funcionário, cálculo do valor exato a descontar na folha de pagamento, histórico detalhado de datas e exportação em CSV.',
      changes: [
        { type: 'Migração 100% Cloud Firestore', text: 'Migração integral e definitiva de 1.917 entradas, 1.249 sobras e 11 produtos para o banco nativo nexa-index, eliminando dependência do nexai-food.' },
        { type: 'Portal Público de Marmitas', text: 'Página mobile e web (/marmitas) para o colaborador solicitar refeições de almoço e jantar com autenticação por CPF e senha com trava de horário de corte.' },
        { type: 'Gestão Diária na Nutrição', text: 'Sub-aba Marmitas em .MULTI com contadores em tempo real, check-in de entrega/retirada, parametrização de horários de corte e exportação direta para WhatsApp.' },
        { type: 'Fechamento Mensal & RH', text: 'Aba Marmitas no módulo .HR com extrato consolidado por colaborador, cálculo de desconto em folha, reset de senhas e exportação em planilha CSV.' },
        { type: 'Conformidade Rigorosa UI/UX', text: 'Adoção estrita da regra de 1 palavra em todos os novos rótulos, filtros, abas e tabelas (Marmitas, Pedidos, Almoço, Jantar, Entregues, Fornecedor, Desconto, Exportar, Link, Configuração, Resetar, Detalhes).' }
      ]
    },
    {
      version: 'v5.0.40',
      date: '19/11/2026',
      title: 'Nex-Ai CLINIC (.MULTI) — Integração Completa do Sistema NexAi-FOOD na Aba Nutrição: Gestão de Sobras, Entradas, Desperdício, Eficiência de Aproveitamento e Previsão Preditiva com IA',
      description: 'Migração e integração integral do ecossistema de gestão de sobras e desperdício de alimentos (NexAi-FOOD) para dentro do módulo Multiprofissional (.MULTI), na aba Nutrição. Conexão nativa e em tempo real com o banco de dados Firebase Cloud Firestore do NexAi-FOOD, carregando instantaneamente 1.917 lotes de entradas, 1.249 descartes de sobras e o catálogo de 11 produtos alimentícios da clínica. A aba Nutrição agora conta com sub-navegação moderna e padronizada em 7 visões completas: 1) Painel: dashboard executivo com 4 KPIs (Hoje, Semana, Período e Ativos), gráfico interativo de histórico de perdas em R$ ou Qtd por dia ou semana, e ranking dos top alimentos descartados com gráficos Donut/Pizza/Barras; 2) Sobras: gestão e rastreamento de perdas por área da cozinha (Cozinha Quente, Saladas, Buffet, Padaria, Bebidas) com recálculo automático de perda financeira e modal completo; 3) Entradas: controle de aquisições de suprimentos alimentares e custos de compras; 4) Aproveitamento: balanço de massa e valor cruzando Entradas vs Sobras para apurar o Consumo Real e percentual de aproveitamento com badges de eficiência; 5) Previsão: algoritmo preditivo de compras com inteligência artificial baseado no histórico de 60 dias, parametrização de dias (7 a 30d) e margem (+5% a +20%), estimativa de investimento e economia projetada com recomendações estratégicas; 6) Produtos: cadastro e manutenção de alimentos, refeições, marmitex e custos unitários; 7) Pacientes: avaliação clínica renal preservada integralmente com integração laboratorial.',
      changes: [
        { type: 'Integração NexAi-FOOD', text: 'Migração integral de todas as funcionalidades de controle de sobras e alimentos do NexAi-FOOD para a aba Nutrição no módulo .MULTI.' },
        { type: 'Sincronização em Tempo Real', text: 'Conexão direta com o Firestore do NexAi-FOOD, integrando 1.917 entradas, 1.249 sobras e 11 produtos com escuta em tempo real (onSnapshot).' },
        { type: 'Sub-Navegação Ergonômica', text: '7 sub-abas padronizadas estritamente com rótulos de 1 termo único (Painel, Sobras, Entradas, Aproveitamento, Previsão, Produtos e Pacientes).' },
        { type: 'Previsão Preditiva com IA', text: 'Mecanismo algorítmico que calcula compras ideais para 7 a 30 dias com margem de segurança e recomendações inteligentes de economia.' },
        { type: 'Preservação Clínica Total', text: 'Manutenção completa da avaliação nutricional clínica de pacientes em hemodiálise, IMC, controle de fósforo/potássio e exames laboratoriais.' }
      ]
    },
    {
      version: 'v5.0.39',
      date: '18/11/2026',
      title: 'Nex-Ai CLINIC (.RH) — Resolução Definitiva na Extração de Vale Transporte e Rubricas de Folha (.PDF/.ZIP) e Conformidade Total com Youk Manager',
      description: 'Correção crítica e evolução arquitetural no motor de extração de contracheques em lote (.ZIP / .PDF) do módulo Nex-Ai.HR: 1) Resolução da omissão de descontos de Vale Transporte (código 253 e 48) e outras rubricas que coincidiam com a coordenada da linha de assinatura no formulário da Alterdata (remoção do filtro restritivo indevido que descartava o evento ao encontrar "Assinatura do Funcionário" na margem direita); 2) Captura precisa de 100% dos eventos em todos os 130 contracheques da folha (62 rubricas de Vale Transporte capturadas com exatidão, zero divergência entre soma de rubricas e totais dos recibos); 3) Suporte aprimorado a contracheques de múltiplas páginas (recibos com "A TRANSPORTAR" e fechamento na última página); 4) Alinhamento da planilha oficial do Youk Manager (.xlsx) com o modelo homologado (aba "Relatório" e integridade de todas as 79 colunas); 5) Adequação estrita às diretrizes de interface com rótulos de termo único em todos os relatórios e contracheques em PDF.',
      changes: [
        { type: 'Vale Transporte & Rubricas', text: 'Eliminação do descarte indevido de eventos coincidentes com a linha de assinatura, garantindo a captura de todos os descontos de Vale Transporte (código 253 e 48).' },
        { type: '100% de Precisão na Folha', text: 'Auditoria de todos os 130 contracheques processados com zero divergência entre soma de rubricas e totais de proventos/descontos/líquidos.' },
        { type: 'Suporte a Multi-Páginas', text: 'Resolução da leitura de contracheques extensos que possuem quebra de página com indicador "A TRANSPORTAR".' },
        { type: 'Conformidade Youk Manager', text: 'Geração da planilha Excel de 79 colunas alinhada com o modelo homologado de referência (nome de aba "Relatório" e formatação precisa).' },
        { type: 'Diretrizes UI/UX Estritas', text: 'Padronização dos cabeçalhos dos geradores de PDF e relatórios para rótulos diretos de termo único conforme AGENTS.md.' }
      ]
    },
    {
      version: 'v5.0.35',
      date: '17/11/2026',
      title: 'Nex-Ai CLINIC (.HR) — Apresentação de Slides PPTX Profissional com Roteiro de Narração para o Treinamento de Atendimento em Nefrologia e Integração com YouTube',
      description: 'Geração e disponibilização da apresentação oficial de slides em PowerPoint (.pptx) para o treinamento institucional nº 16 ("Excelência no Atendimento a Clientes Internos e Externos em Nefrologia"): 1) 16 Slides Widescreen (16:9) de Alta Fidelidade: cobrindo integralmente os 6 módulos temáticos (diretrizes ANVISA RDC 11/2014, realidade do paciente renal, acolhimento de familiares e cuidadores, pilares da humanização, comunicação de imprevistos, tradução do vocabulário clínico, conceito e corrente vital do cliente interno, estudo de caso do efeito dominó, CNV e SBAR, desescalada de conflitos, sigilo/LGPD e Cultura Justa); 2) Roteiro de Narração Completo (Anotações do Orador): cada slide contém o texto completo da locução nas anotações, viabilizando leitura fluida ou gravação automatizada para converter a apresentação em vídeo e publicar no YouTube; 3) Botão de Download 1-Clique: botão conciso "Slides" adicionado diretamente no card do treinamento no catálogo do RH e no Portal do Colaborador; 4) Player de Vídeo Integrado: compatibilidade com inserção de URL do YouTube para exibição automática do vídeo no portal mobile.',
      changes: [
        { type: 'Apresentação PPTX Oficial', text: 'Arquivo de apresentação com 16 slides widescreen profissionais com a identidade visual da Nex-Ai CLINIC e logo institucional.' },
        { type: 'Roteiro de Narração nas Anotações', text: 'Cada slide possui texto integral de locução nas notas do orador, pronto para gravação em vídeo ou exportação direta no PowerPoint.' },
        { type: 'Download Ágil de Slides', text: 'Botão "Slides" inserido nos cards do catálogo de treinamentos (.HR) e na seção de materiais do Portal do Colaborador.' },
        { type: 'Suporte a Vídeo YouTube', text: 'Player incorporado no Portal do Colaborador ao cadastrar o link do YouTube gerado a partir dos slides.' },
        { type: 'Conformidade UI/UX & Manuais', text: 'Rótulo estritamente conciso de 1 palavra (Slides), manuais operacionais e documentação atualizados.' }
      ]
    },
    {
      version: 'v5.0.34',
      date: '17/11/2026',
      title: 'Nex-Ai CLINIC (.PURCHASES) — Gestão Completa de Cotações (CRUD), Duplicação Ágil de Rodadas Antigas e Prorrogação/Renovação de Prazo com Desbloqueio B2B',
      description: 'Expansão profunda da sala de cotações digitais do módulo de Compras e Suprimentos (Nex-Ai.PROCURE / .PURCHASES): 1) CRUD Completo de Cotações: agora o comprador pode criar, visualizar, editar itens/quantidades/fornecedores/observações e excluir cotações de forma segura com confirmação direta; 2) Duplicação Ágil de Cotações: clonagem em 1 clique de cotações antigas preservando a cesta de insumos e distribuidores, gerando novos tokens criptografados exclusivos para os fornecedores e novo código sequencial (#COT-YYYY-XXX); 3) Prorrogação e Renovação de Prazos: modal dedicado com atalhos de acréscimo rápido (+24h, +2d, +3d, +5d, +7d) ou seletor de data/hora, que estende o prazo limite e reativa automaticamente cotações expiradas no portal B2B público do fornecedor.',
      changes: [
        { type: 'CRUD Completo', text: 'Adicionados botões de Editar e Excluir nas cotações web, permitindo ajustar pedidos em andamento ou remover rodadas canceladas.' },
        { type: 'Duplicação de Cotações', text: 'Clonagem em 1 clique de cotações antigas com cópia de insumos e fornecedores, gerando novos tokens de resposta e código sequencial.' },
        { type: 'Prorrogação de Prazo', text: 'Modal de renovação de prazo com botões rápidos (+24h a +7d) e reativação automática de cotações expiradas no portal dos fornecedores.' },
        { type: 'Atalhos no Comparativo', text: 'Acesso rápido para prorrogar, duplicar e editar diretamente a partir do rodapé do Mapa Comparativo de Preços.' },
        { type: 'Diretrizes UI/UX', text: 'Rótulos 100% concisos de 1 termo único (Pedido, Comparativo, Links, Prorrogar, Duplicar, Editar e Excluir) e manuais atualizados.' }
      ]
    },
    {
      version: 'v5.0.33',
      date: '17/11/2026',
      title: 'Nex-Ai CLINIC (.HR) — Treinamento Institucional de Atendimento a Clientes Internos e Externos em Clínica de Hemodiálise com Pré e Pós-Teste Clínico e Dossiê VISA',
      description: 'Implementação do 16º treinamento oficial no módulo de Educação Continuada e Recursos Humanos (.HR): "Excelência no Atendimento a Clientes Internos e Externos em Nefrologia". Desenvolvido sob medida para a realidade de uma clínica de hemodiálise e direcionado para 100% dos colaboradores da instituição (corpo clínico, enfermagem, higienização, farmácia, nutrição, psicologia, serviço social, recepção, faturamento APAC, manutenção e TI). O treinamento estrutura os pacientes renais crônicos e seus familiares/cuidadores como clientes externos prioritários sob a ótica da empatia terapêutica, acolhimento de fragilidades e desescalada emocional, e conceitua com rigor a corrente vital de interdependência entre os clientes internos dos diversos setores clínicos e de apoio. Inclui ementa completa em 6 módulos, 5 perguntas de pré-teste diagnóstico e 5 perguntas de pós-teste avaliativo com gabarito comentado, cálculo automatizado do ganho de eficácia (+%), certificação digital com QR Code e inclusão formal no Dossiê da Vigilância Sanitária.',
      changes: [
        { type: 'Treinamento de Atendimento', text: 'Criação do treinamento oficial nº 16 cobrindo empatia ao paciente renal crônico, acolhimento a familiares/cuidadores e corrente vital de cooperação intersetorial.' },
        { type: 'Ementa Multiprofissional em 6 Módulos', text: 'Conteúdo detalhado sobre rotina dialítica, desescalada de conflitos, Comunicação Não Violenta (CNV), passagem de plantão SBAR, sigilo profissional e LGPD hospitalar.' },
        { type: 'Avaliação Pré e Pós-Teste', text: '10 questões especializadas (5 diagnósticas de entrada e 5 de fixação pós-conteúdo com justificativas clínicas e cálculo de ganho de eficácia).' },
        { type: 'Disponibilidade Universal (Setor Geral)', text: 'Habilitação para todos os cargos e setores no Portal do Colaborador, permitindo realização mobile por CPF e emissão imediata de certificado rastreável.' },
        { type: 'Sincronização e Dossiê VISA', text: 'Auto-seed no Firestore e sincronização em 1 clique na barra do RH, com inclusão automática das presenças e notas no Dossiê da Vigilância Sanitária.' }

      ]
    },
    {
      version: 'v5.0.32',
      date: '15/11/2026',
      title: 'Nex-Ai CLINIC (.CLINIC & .ASSIST) — Lista Pronta Imediata de Pacientes no .CLINIC com Cockpit Ativo, Barra de Ações por Ícones na Escala (.ASSIST) e Resolução Resiliente de Exames Laboratoriais',
      description: 'Refinamentos fundamentais de usabilidade e arquitetura de dados nos módulos .CLINIC e .ASSIST: 1) No módulo .CLINIC, a listagem completa de pacientes da unidade ativa agora é exibida imediatamente na barra lateral com contador em tempo real, seleção automática do primeiro paciente e cockpit 360 ativo na inicialização, eliminando telas em branco e permitindo filtragem instantânea por nome, CPF ou leito; 2) Na escala de hemodiálise (.ASSIST), o rodapé de cada poltrona foi otimizado com botões de ícones elegantes (Editar, Exames, Remanejar, Comunicado) com tooltips informativos, eliminando a poluição visual e quebras de linha nos cards; 3) Resolução arquitetural definitiva para a consulta de exames laboratoriais na escala, com enriquecimento de 2.231 entradas de escala com patientId e CPF, motor de busca com tolerância a anotações de enfermagem e eliminação de escrita excessiva no armazenamento local.',
      changes: [
        { type: 'Lista Imediata no .CLINIC', text: 'Ao entrar no prontuário, a lista lateral de pacientes já é exibida pronta com contador, seleção automática do primeiro paciente e cockpit 360 ativo, com filtragem instantânea por nome, CPF ou leito.' },
        { type: 'Barra de Ações por Ícones (.ASSIST)', text: 'Substituição dos textos nos cards da escala por 4 ícones limpos e compactos (Editar, Exames, Remanejar e Comunicado) com tooltips explicativos e visual leve.' },
        { type: 'Resolução Resiliente de Exames', text: 'Enriquecimento da escala com IDs e CPFs oficiais e motor de busca com desinfecção de sufixos de enfermagem (FAV, CDL, agulhas), garantindo exibição instantânea do histórico de exames.' },
        { type: 'Otimização de Armazenamento Local', text: 'Remoção do payload laboratorial de 2.1MB do LocalStorage, evitando esgotamento de cota do navegador (QuotaExceededError) e acelerando o carregamento.' },
        { type: 'Regras de Segurança Firestore', text: 'Inclusão de regras de leitura e escrita autenticadas para as coleções clínicas no firestore.rules.' }
      ]
    },
    {
      version: 'v5.0.31',
      date: '15/11/2026',
      title: 'Nex-Ai CLINIC (.CLINICAL, .ASSIST & .MULTI) — Integração Completa de Exames Laboratoriais (LIS Hospitalar), Ingestão de 563 Arquivos XML com 2.189 Sessões e Consulta em 1 Clique no Leito e na Nutrição',
      description: 'Ingestão massiva e estruturação completa do repositório laboratorial hospitalar da clínica a partir de 563 arquivos XML oficiais (período de Agosto a Novembro de 2026). Todos os 2.289 pedidos laboratoriais foram processados e 100% dos pacientes foram identificados e vinculados à base mestre (incluindo o cadastro da paciente pendente BERENICE HELENA CAMPOS, totalizando 2.090 pacientes no censo mestre). O ecossistema agora consolida 2.189 sessões mensais de nefrologia com cálculo automatizado da dose de diálise Kt/V Daugirdas de 2ª geração e Taxa de Redução de Ureia (URR), biomarcadores eletrolíticos e metabólicos (Potássio, Fósforo, Cálcio, Sódio, Creatinina, Albumina, PTH intacto, Cinética do Ferro com Ferritina e Saturação de Transferrina, Glicemia, HbA1c) e sorologias infecciosas (HIV, HCV, HBsAg, Anti-HBs). A consulta aos exames foi democratizada em 3 pontos estratégicos: 1) Repositório Central no módulo Clínico (.CLINICAL - Aba Exames); 2) Botão de Ação Rápida "Exames" em cada poltrona ocupada do Mapa de Hemodiálise (.ASSIST), permitindo que médicos e enfermeiros consultem a evolução dos últimos 4 meses e alertas críticos de hipercalemia/hiperfosfatemia sem sair da escala durante o round; e 3) Integração direta na Avaliação Nutricional Renal (.MULTI), com exibição imediata dos exames e auto-sugestão do status de controle de fósforo e potássio baseada nos resultados reais do laboratório.',
      changes: [
        { type: 'Ingestão LIS Hospitalar', text: 'Processamento de 563 arquivos XML e consolidação de 2.189 sessões laboratoriais de Agosto a Novembro de 2026 com 100% de taxa de correspondência de pacientes.' },
        { type: 'Cálculo Automático Kt/V & URR', text: 'Cálculo determinístico da adequação dialítica via fórmula de Daugirdas de 2ª geração a partir de Ureia pré e pós-diálise.' },
        { type: 'Atalho 1-Clique na Escala (.ASSIST)', text: 'Botão "Exames" em todas as poltronas da escala de hemodiálise abrindo modal ergonômico com histórico de 4 meses e alertas clínicos em tempo real.' },
        { type: 'Integração Nutricional (.MULTI)', text: 'Card de exames laboratoriais na avaliação renal e auto-sugestão de metas de fósforo e potássio baseada nos valores laboratoriais reais.' },
        { type: 'Conformidade e Diretrizes UI', text: 'Rótulos concisos de termo único, manuais operacionais atualizados e sincronização em tempo real de cache local via mockFirebase.' }
      ]
    },
    {
      version: 'v5.0.30',
      date: '14/11/2026',
      title: 'Nex-Ai CLINIC (.RECEPTION & .ASSIST) — Importação Massiva de 1.398 Pacientes Hospitalares, Consolidação da Base Mestre para 2.089 Registros e Filtros Nefrológicos Avançados',
      description: 'Expansão e consolidação definitiva da base central unificada de pacientes do sistema Nex-Ai CLINIC: importação integral de 1.398 novos pacientes nefrológicos ambulatoriais da planilha oficial do Hospital Público Regional de Betim, totalizando 2.089 pacientes cadastrados (617 em hemodiálise ativa, 1.398 em acompanhamento conservador ambulatorial TTO Con., 70 em APD e 4 em CAPD). Todos os 2.089 registros contam com 100% de CPFs validados e formatados, prontuários sequenciais padronizados, endereços completos (logradouro, número, bairro, município e CEP), filiação materna e números de Cartão Nacional de Saúde (CNS), além de 1.957 telefones e contatos de familiares estruturados. O painel de pacientes (.RECEPTION) foi atualizado com filtro dedicado por modalidade de Tratamento, paginação ágil de alta performance para navegação instantânea, exibição limpa para tratamentos ambulatoriais e remoção de duplicidades de cabeçalho conforme as diretrizes de UI.',
      changes: [
        { type: 'Importação Hospitalar', text: '1.398 novos pacientes nefrológicos da rede pública importados com prontuários sequenciais, filiação, endereços, CEPs e CNS completos.' },
        { type: 'Consolidação Cadastral', text: 'Base mestre expandida para 2.089 pacientes com 100% de CPFs válidos e formatados, sem redundâncias ou duplicidades.' },
        { type: 'Filtro por Tratamento', text: 'Novo seletor de Tratamento no Painel de Pacientes permitindo filtrar com 1 clique por HD, TTO Con. (Conservador), APD, CAPD, DPI e TX-Renal.' },
        { type: 'Paginação e Performance', text: 'Paginação nativa ultrarrápida (50 pacientes por página) com contadores em tempo real para navegação fluida em grandes volumes.' },
        { type: 'Diretrizes UI/UX', text: 'Rótulos 100% concisos de 1 termo único, tratamento de células ambulatoriais sem badges vermelhos indevidos e cabeçalho padronizado.' }
      ]
    },
    {
      version: 'v5.0.29',
      date: '14/11/2026',
      title: 'Nex-Ai CLINIC (.RECEPTION & .ASSIST) — Enriquecimento e Atualização Cadastral em Massa com a Base Oficial do Hospital Regional de Betim',
      description: 'Atualização e enriquecimento cadastral massivo da base central de pacientes da clínica a partir da planilha oficial do Hospital Público Regional Prefeito Osvaldo Rezende Franco (competência Novembro/2026): cruzamento automatizado em múltiplos estágios (CPF exato, nome canônico, desinfecção de sufixos de enfermagem como CDL/Permcath/AG e correspondência fonética/distância de edição para CPFs legados) resultando na atualização de 633 pacientes (91,6% da base do sistema) com endereços residenciais completos (logradouro, número, bairro, cidade, CEP, complemento), filiação materna oficial, datas de nascimento e idades sincronizadas, telefones e múltiplos contatos de parentesco estruturados (filhos, cônjuges, irmãos, recados) e números do Cartão Nacional de Saúde (CNS). Além disso, o cadastro de pacientes no módulo de Recepção (.RECEPTION) foi aprimorado com novos campos de visualização rápida de telefone e bairro na tabela e formulário modal de edição completo, com migração transparente em tempo real para os navegadores de todos os usuários.',
      changes: [
        { type: 'Enriquecimento Cadastral', text: '633 pacientes (91,6% da base mestre) enriquecidos com endereços oficiais, CEPs, números de CNS, nomes de mães e datas de nascimento extraídos da planilha do Hospital Regional.' },
        { type: 'Contatos Estruturados', text: 'Telefones e contatos de emergência estruturados com parentesco (cônjuge, filhos, irmãos, recados) e preservação do histórico de recados clínicos.' },
        { type: 'Painel de Pacientes', text: 'Tabela de pacientes com exibição imediata de telefone e bairro, e modal de edição expandido com campos completos de endereço, filiação e CNS.' },
        { type: 'Sincronização em Tempo Real', text: 'Motor de migração em mockFirebase.js que atualiza automaticamente o cache local de todos os navegadores para a nova base v5.0.29.' },
        { type: 'Documentação & Manuais', text: 'Recursos cadastrais e dúvidas frequentes documentadas no guia do módulo de Recepção e Base Mestre (.RECEPTION).' }
      ]
    },
    {
      version: 'v5.0.28',
      date: '14/11/2026',
      title: 'Nex-Ai CLINIC (.ASSIST) — Padrão de 30 Dias no Mural e Cálculo Dinâmico dos Quadros de Cirurgias por Período Ativo',
      description: 'Aprimoramentos de usabilidade e precisão analítica no módulo Assistência (.ASSIST): definição do filtro temporal padrão de 30 dias no Mural Clínico para todos os usuários, trazendo foco imediato nos comunicados recentes da clínica sem perda de histórico; e recalibração dos quadros superiores de indicadores na aba Cirurgias (Agendadas, Fístulas, Cateteres, Urgências e Realizadas) para serem calculados dinamicamente com base no filtro e período ativo exibido na tela (Semana padrão ao entrar no módulo, Mês, Dia ou Tabela), sincronizando com precisão os números do cabeçalho com os agendamentos visíveis.',
      changes: [
        { type: 'Mural Clínico', text: 'Padrão inicial de filtro de data configurado para 30 dias para todos os usuários ao entrar no Mural, com suporte ágil para alternar para outros períodos.' },
        { type: 'Quadros de Cirurgias', text: 'Numeração dos 5 quadros superiores (Agendadas, Fístulas, Cateteres, Urgências e Realizadas) agora baseada estritamente no filtro e período exibido (Semana padrão ao entrar).' },
        { type: 'Navegação Sincronizada', text: 'Ao avançar ou retroceder semanas, meses ou dias, os quadros atualizam seus totais instantaneamente de acordo com a visualização.' },
        { type: 'Manuais Atualizados', text: 'Documentação dos novos fluxos e perguntas frequentes atualizadas no guia oficial dos módulos (.ASSIST).' }
      ]
    },
    {
      version: 'v5.0.27',
      date: '27/10/2026',
      title: 'Nex-Ai CLINIC (.MULTI & .BI) — Ingestão da Planilha Atualizada de Fisioterapia e Sincronização Dinâmica em Tempo Real com o BI',
      description: 'Atualização completa da base de dados de Fisioterapia e sincronização automatizada dos indicadores de Business Intelligence: ingestão integral da nova planilha Quadro de Indicadores.xlsx (592 atendimentos consolidados de Junho a Outubro de 2026) com 100% dos pacientes mapeados e vinculados ao cadastro central da clínica; confirmação e calibração do indicador oficial de quantidade de sessões (fisio_total_sessoes); e implementação do motor de sincronização dinâmica em tempo real, garantindo que o módulo BI (.BI) calcule e exiba automaticamente todos os 10 indicadores clínicos diretamente a partir dos lançamentos realizados na aba Fisioterapia do módulo Multidisciplinar (.MULTI), sem necessidade de digitação dupla ou retrabalho.',
      changes: [
        { type: 'Planilha Atualizada', text: '592 atendimentos reais de Junho a Outubro de 2026 importados com sessões executadas (100 em Jun, 100 em Jul, 128 em Ago, 154 em Set, 183 em Out).' },
        { type: 'Indicador de Sessões no BI', text: 'Confirmação e calibração do indicador "Total de Sessões Executadas" (fisio_total_sessoes) com meta de qualidade e série temporal vinculada.' },
        { type: 'Sincronização Dinâmica em Tempo Real', text: 'O BI agora busca e calcula instantaneamente os 10 indicadores da Fisioterapia a partir da aba Fisio (.MULTI). Ao lançar, editar ou excluir sessões, o BI reflete na hora.' },
        { type: 'Vínculo Preciso de Pacientes', text: '100% dos pacientes mapeados com prontuário, CNS e CPF higienizados, integrados ao motor de busca global.' },
        { type: 'Manuais Atualizados', text: 'Diretrizes de operação sincronizada e tutoriais da Fisioterapia e BI documentados no guia oficial dos módulos.' }
      ]
    },
    {
      version: 'v5.0.26',
      date: '25/10/2026',
      title: 'Nex-Ai CLINIC (.MULTI) — Correção Estrutural de Importação e Estabilidade no Serviço Social',
      description: 'Resolução imediata do erro em tempo de execução (ReferenceError: AlertCircle is not defined) na renderização inicial do módulo Multidisciplinar (.MULTI): inclusão da importação do ícone AlertCircle no componente MultiSocialTab, higienização de imports residuais e validação com oxlint de zero pendências de JSX indefinido em todo o pacote de componentes.',
      changes: [
        { type: 'Correção ReferenceError', text: 'Importação de AlertCircle de lucide-react em MultiSocialTab, restabelecendo o carregamento da aba Social sem falhas.' },
        { type: 'Higienização de Imports', text: 'Remoção de referências não utilizadas e conformidade estrita na compilação do módulo multidisciplinar.' }
      ]
    },
    {
      version: 'v5.0.25',
      date: '25/10/2026',
      title: 'Nex-Ai CLINIC (.MULTI & .BI) — Controle Clínico de Fisioterapia, Indicadores BI e Vínculo Inteligente com Pacientes',
      description: 'Implementação completa do ecossistema de Fisioterapia integrado ao módulo Multidisciplinar (.MULTI) e ao módulo de Business Intelligence (.BI): ingestão e estruturação de 100% dos dados históricos de acompanhamento fisioterapêutico (787 atendimentos de Junho a Outubro de 2026) com 172 pacientes vinculados com precisão absoluta ao cadastro central da clínica via motor de busca global; criação da aba Fisioterapia com filtros mensais de navegação ágil, 6 cartões de KPIs estratégicos (Avaliados, Sessões, Aderência, Estado Geral, Prevalência de Dor e Fraqueza Muscular) e 3 gráficos analíticos interativos (Demandas Espontânea vs Busca Ativa, Tendência Mensal de Sessões e Pizza de Aderência); modal completo de lançamento de sessões com motor de busca inteligente de pacientes e campos com padrão rigoroso de rótulo único; exportador oficial de relatórios em Excel (.xlsx); integração de 10 indicadores clínicos oficiais no setor Fisioterapia do módulo BI e no Painel de Indicadores da Qualidade; e atualização abrangente dos manuais operacionais.',
      changes: [
        { type: 'Aba Fisioterapia (.MULTI)', text: 'Área dedicada no módulo multidisciplinar com histórico de Junho a Outubro de 2026, KPIs executivos e gráficos analíticos.' },
        { type: 'Vínculo 100% com Pacientes', text: '787 registros e 172 pacientes da planilha original vinculados diretamente aos IDs centrais da clínica com motor de busca integrado.' },
        { type: 'Indicadores no Módulo BI', text: '10 novos indicadores de Fisioterapia alimentados com séries históricas mensais, metas e detecção de métricas inversas (dor, fraqueza, déficits).' },
        { type: 'Lançamento e CRUD Rápido', text: 'Modal com busca em tempo real de pacientes por nome/prontuário, validação de sessões e rótulos de termo único.' },
        { type: 'Exportação e Relatórios', text: 'Opção de relatório e download em formato Excel nativo (.xlsx) no modal de relatórios multiprofissionais e na aba.' },
        { type: 'Documentação Oficial', text: 'Recursos, tutoriais de operação e perguntas frequentes de Fisioterapia documentados no guia do módulo.' }
      ]
    },
    {
      version: 'v5.0.24',
      date: '14/10/2026',
      title: 'Nex-Ai CLINIC (.RH) — PDF Unificado de Contracheques, Relatório Tabular e Exportador Youk',
      description: 'Expansão dos formatos de exportação da folha no módulo Nex-Ai.HR: motor de geração de PDF unificado de contracheques (1 página A4 por colaborador com dados oficiais, CPF enriquecido, verbas, bases e campo de assinatura pronto para upload no Youk Manager); relatório executivo tabular da folha em PDF paisagem com KPIs consolidados; e botões de ação concisos ("Recibos", "Relatório" e "Planilha").',
      changes: [
        { type: 'Recibos em PDF Unificado', text: 'Documento PDF consolidado com 1 contracheque por página, layout oficial e CPF integrado para o Youk Manager.' },
        { type: 'Relatório Tabular em PDF', text: 'Demonstrativo executivo da folha em A4 paisagem com KPIs de proventos, descontos, líquidos e paginação.' },
        { type: 'Ações Diretas na Folha', text: 'Botões objetivos de exportação ("Recibos", "Relatório" e "Planilha") seguindo o padrão rigoroso de termo único.' },
        { type: 'Manual do RH Atualizado', text: 'Esclarecimento no tutorial e FAQ sobre o upload de PDFs no Youk Manager e orientações de assinatura.' }
      ]
    },
    {
      version: 'v5.0.22',
      date: '13/10/2026',
      title: 'Nex-Ai CLINIC (.RH) — Busca com Autocomplete no Vínculo, Alerta Preventivo de CPF e Correção Youk',
      description: 'Evolução e robustez na rotina de folha de pagamento do módulo Nex-Ai.HR: componente SearchableEmployeeSelect com busca textual instantânea e portal flutuante sem cortes para localização e vinculação de colaboradores em segundos; alerta preventivo antes do download da planilha do Youk Manager impedindo a exportação desavisada com CPFs em branco; resolução do erro de tempo de execução ("razaoSocial is not defined") durante a exportação para o Youk (ReciboPgAlterdata_Youk_9.0); e padronização monetária estrita em todas as colunas.',
      changes: [
        { type: 'Busca & Autocomplete', text: 'Seletor rápido com digitação em tempo real por nome, CPF ou matrícula e ordenação alfabética (A-Z).' },
        { type: 'Alerta Preventivo de CPF', text: 'Aviso proativo ao clicar em Exportar identificando quantos holerites ainda estão pendentes de CPF.' },
        { type: 'Correção de Exportação Youk', text: 'Eliminação da falha "razaoSocial is not defined" com extração da clínica e fallbacks consistentes.' },
        { type: 'Formatação de Bases e Totais', text: 'Padronização dos campos monetários da planilha para o formato monetário oficial exigido pelo Youk.' }
      ]
    },
    {
      version: 'v5.0.21',
      date: '13/10/2026',
      title: 'Nex-Ai CLINIC (.RH) — Leitura Rigorosa de Holerites, Isolamento de Rubricas e Vínculo Inteligente por Proximidade Fonética/Ortográfica',
      description: 'Aprimoramento crítico no motor de extração de contracheques (PDF e ZIP) e no cruzamento com a base de colaboradores do módulo Nex-Ai.HR: resolução da captura acidental do cabeçalho da tabela de verbas que sobrescrevia nomes e códigos de colaboradores com descrições de rubricas ("NORMAIS 30,00"); implementação de lista de exclusão ativa (blacklist de termos de folha) e captura estrita do bloco cadastral; leitura de contingência do nome a partir da nomenclatura dos arquivos do Alterdata; e implantação de um novo algoritmo de correspondência em cascata com busca por proximidade fonética e ortográfica (Fuzzy Matching combinando Matrícula, Nome Normalizado, Nome Compacto sem espaços, Interseção de Tokens e Similaridade Levenshtein/Dice ponderada), garantindo reconhecimento e vinculação automática com altíssima precisão.',
      changes: [
        { type: 'Isolamento Cadastral no PDF', text: 'Correção da delimitação posicional da linha do funcionário, impedindo que eventos como "DIAS NORMAIS" sobrescrevam o nome.' },
        { type: 'Vínculo por Proximidade', text: 'Motor de correspondência em cascata com Fuzzy Matching inteligente (Levenshtein + Dice + Tokens) para nomes com pequenas variações.' },
        { type: 'Leitura via Arquivo', text: 'Identificação automática da matrícula e nome a partir do padrão de arquivo do Alterdata (ex: 370-09-2026-M-5-NOME).' },
        { type: 'Interface & Troca Rápida', text: 'Exibição do nome oficial do colaborador na tabela com subtítulo do percentual de confiança e seletor rápido de ajuste na coluna CPF.' },
        { type: 'Planilha Youk Aprimorada', text: 'Garantia de exportação priorizando os dados cadastrais oficiais e CPF validados do colaborador vinculado.' }
      ]
    },
    {
      version: 'v5.0.20',
      date: '13/10/2026',
      title: 'Nex-Ai CLINIC (.RH) — Aba Dedicada de Folha, Suporte a Pacotes ZIP de até 10MB e Correção Estrutural de Renderização',
      description: 'Evolução na experiência de uso e confiabilidade do processamento de folha de pagamento no módulo Nex-Ai.HR: resolução definitiva do erro de ciclo de renderização do React (React error #310) garantindo consistência total dos hooks; migração do fluxo operacional de modal para uma aba oficial dedicada de primeiro nível ("Folha"), eliminando a sobrecarga de botões soltos na tela e adotando navegação limpa com sub-abas de Importação e Histórico; e otimização intensiva do leitor de arquivos compactados (.ZIP de até 10MB) com desalocação de memória pós-página, processamento assíncrono fluido com barra de progresso em tempo real e tratamento de exceções por arquivo sem travamento do lote.',
      changes: [
        { type: 'Aba Oficial de Folha', text: 'Navegação principal do módulo .HR agora conta com a aba Folha, reduzindo botões na tela e unificando a rotina.' },
        { type: 'Suporte a ZIPs de 10MB', text: 'Otimização com desalocação contínua de memória e pacing não-bloqueante para dezenas a centenas de PDFs.' },
        { type: 'Correção React #310', text: 'Eliminação da condição de ordem de hooks, garantindo estabilidade e carregamento sem erros.' },
        { type: 'Sub-abas e Filtros', text: 'Alternância ágil entre a área de importação ativa e o histórico de exportações com dados auditados.' },
        { type: 'Rótulos de 1 Palavra', text: 'Adoção rigorosa do padrão de rótulo único e direto em todos os botões, cabeçalhos e badges da tela.' }
      ]
    },
    {
      version: 'v5.0.16',
      date: '08/10/2026',
      title: 'Nex-Ai CLINIC (.ASSIST) — Higienização Definitiva de Comunicados de E-mail (HTML/MIME) e Desambiguação Rigorosa de Pacientes',
      description: 'Correção estrutural na ingestão e exibição de comunicados do Mural Assistencial (.ASSIST): decodificação e conversão integral de e-mails em HTML bruto para texto clínico limpo, legível e organizado com quebras de parágrafo naturais; eliminação de tags inline, atributos CSS e entidades codificadas (&nbsp;, &quot;, &#39;); proteção em três camadas (Cloud Function assistSync.js, serviço assistService.js e componente de exibição AssistPanel.jsx); aprimoramento no motor de vinculação inteligente (fuzzy match) impedindo correspondências falsas por sobrenomes isolados (ex: SANTOS, GONCALVES) e priorizando nomes completos com precisão absoluta (ex: Emilson Barreto Gonçalves e Leonora Ferreira dos Santos); e higienização retroativa de 100% dos comunicados existentes no Firestore assist_posts e no backup local.',
      changes: [
        { type: 'Conversão HTML Limpa', text: 'Utilitário de decodificação completa que elimina tags inline, entidades codificadas e ruídos de e-mails (Titan, Outlook, webmail).' },
        { type: 'Proteção em 3 Camadas', text: 'Higienização preventiva na Cloud Function IMAP, no listener onSnapshot do Firestore e na renderização dos cards e prancheta A4.' },
        { type: 'Vínculo Preciso de Pacientes', text: 'Regra estrita no motor fuzzy match exigindo nomes válidos (>= 2 partes), evitando falsos vínculos com sobrenomes comuns isolados.' },
        { type: 'Higienização da Base', text: 'Varredura e sanitização completa de todos os comunicados históricos no Firestore e atualização do backup local.' },
        { type: 'Edição & Impressão Seguras', text: 'Modal de edição e espelho de turno em A4 carregam o texto clínico 100% higienizado sem blocos de código.' }
      ]
    },
    {
      version: 'v5.0.18',
      date: '13/10/2026',
      title: 'Nex-Ai CLINIC (.RH) — Leitor Inteligente de Folha em Lote (.ZIP/PDF), Geração Oficial Youk Manager e Matrícula de Colaboradores',
      description: 'Implementação do motor autônomo de processamento de folha de pagamento no módulo Nex-Ai.HR: leitor posicional inteligente capaz de abrir arquivos .ZIP e múltiplos PDFs de contracheques diretamente na memória do navegador; extração precisa de dados da clínica, competência, funcionário, matrícula e todas as rubricas detalhadas de proventos e descontos, bases e valor líquido; cruzamento automático com a base de colaboradores do Nexa CLINIC para enriquecimento com CPF, dados bancários e endereço; gerador oficial da planilha Excel (.xlsx) de 79 colunas homologada no layout Alterdata/Youk Manager (ReciboPgAlterdata_Youk_9.0) para visualização e assinatura digital do funcionário no aplicativo Youk; adição do campo Matrícula no cadastro de colaboradores e histórico de lotes processados no sistema.',
      changes: [
        { type: 'Leitor em Lote (.ZIP/PDF)', text: 'Descompactação e leitura posicional de múltiplos contracheques em segundos sem envio para servidores externos.' },
        { type: 'Geração Oficial Youk Manager', text: 'Planilha Excel de 79 colunas no layout ReciboPgAlterdata_Youk_9.0 pronta para importação direta no Youk.' },
        { type: 'Vínculo Inteligente com CPF', text: 'Cruzamento automático por matrícula e nome com os colaboradores do Nexa CLINIC para injeção de CPF e dados cadastrais.' },
        { type: 'Campo Matrícula nos Colaboradores', text: 'Novo campo Matrícula no formulário e visualização de colaboradores para correspondência exata de folha.' },
        { type: 'Histórico de Lotes & Auditoria', text: 'Aba de histórico e registro de auditoria salvando competência, total líquido e operador responsável.' },
        { type: 'Manual do Módulo Atualizado', text: 'Instruções operacionais e FAQ da integração com Youk Manager documentadas em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v5.0.15',
      date: '08/10/2026',
      title: 'Nex-Ai CLINIC (.ASSIST) — Ingestão Autônoma de E-mails na Nuvem (Cloud Scheduler) e Encaminhamento Automático de Comunicados (Cloud Trigger)',
      description: 'Evolução na infraestrutura do módulo Nex-Ai.ASSIST com soluções 100% nativas em nuvem no Firebase: substituição de scripts locais por uma Cloud Function agendada autônoma (syncAssistEmailsScheduled) no Cloud Scheduler a cada 5 minutos para monitorar e importar e-mails da caixa integracao@dialize.com.br (Titan IMAP); inteligência clínica para classificação automática de urgência/categoria e vínculo inteligente com pacientes; implementação do Firestore Trigger onAssistPostCreated para encaminhar automaticamente comunicados publicados diretamente no mural por e-mail aos destinatários configurados; e alerta preventivo no painel de configurações para campos vazios.',
      changes: [
        { type: 'Ingestão 100% Nuvem', text: 'Cloud Function agendada a cada 5 minutos no Cloud Scheduler para sincronização contínua de e-mails IMAP do Titan sem depender de máquina local.' },
        { type: 'Classificação Clínica', text: 'Algoritmo de parsing com categorização de urgência e correspondência automática (fuzzy match) de pacientes no Firestore.' },
        { type: 'Cloud Trigger de E-mail', text: 'Gatilho reativo onAssistPostCreated que dispara e-mails institucionais estilizados em HTML sempre que um novo post é criado no mural.' },
        { type: 'Alerta Preventivo NexaCONFIG', text: 'Aviso visual âmbar no painel de E-mail caso o encaminhamento do mural esteja ativado sem e-mail de destino preenchido.' },
        { type: 'Manual do Módulo Atualizado', text: 'Diretrizes de operação e FAQ da automação em nuvem atualizadas em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v5.0.13',
      date: '08/10/2026',
      title: 'Nex-Ai CLINIC — Central de Conflitos de Salão Clicável no .MED, Resolução em 1 Clique e Correção de Honorários do 3º Turno',
      description: 'Aprimoramento abrangente no módulo Nex-Ai.MED: transformação do card de alerta de conflitos em botão interativo de alta visibilidade; desenvolvimento do modal oficial MedicalConflictsModal com visualização analítica lado a lado das sobreposições de nefrologistas no mesmo turno; botões diretos de ação rápida para Editar, Desescalar em 1 clique e Localizar na matriz semanal; validação preventiva em tempo real no formulário de escala evitando alocações conflitantes antes de salvar; e correção crítica no cálculo de honorários do 3º Turno/Noturno garantindo a remuneração de R$ 825,00 na produção médica.',
      changes: [
        { type: 'Card Interativo Clicável', text: 'Botão destacado no cabeçalho da escala com contagem de conflitos e tag "Ver" para abertura imediata do raio-x de sobreposições.' },
        { type: 'Modal de Conflitos Oficial', text: 'Visualização comparativa dos salões afetados por médico, data e turno com KPIs de impacto e layout responsivo.' },
        { type: 'Resolução em 1 Clique', text: 'Ações diretas de Editar plantão, Desescalar salão excedente e Localizar a ocorrência com realce visual na matriz.' },
        { type: 'Alerta Preventivo no Form', text: 'Banner em tempo real dentro do modal de escala avisando instantaneamente se o nefrologista já atua em outro salão no mesmo turno.' },
        { type: 'Correção de Honorários (3º T)', text: 'Resolução automática da taxa de plantão noturno (R$ 825,00) para o 3º Turno na apuração de produção médica.' },
        { type: 'Manual do Módulo Atualizado', text: 'Documentação dos novos fluxos de auditoria e resolução de conflitos atualizada em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v5.0.11',
      date: '07/10/2026',
      title: 'Nex-Ai CLINIC — Lançamento do Módulo .MULTI (Equipe Multidisciplinar) e Anamnese Social Completa (Google Forms)',
      description: 'Lançamento do módulo oficial Nex-Ai.MULTI para a Equipe Multidisciplinar (Serviço Social, Psicologia e Nutrição). Integração total da Anamnese Social oficial com 31 perguntas clínicas extraídas do formulário Google Forms da clínica para pacientes renais. Disponibilização em duas versões integradas ao motor central de pacientes: 1) Versão Paciente para envio por link público via WhatsApp ou totem/tablet, com interface acolhedora em 5 etapas e tela de confirmação oficial; e 2) Versão Editável do Serviço Social para preenchimento ou edição irrestrita de qualquer resposta pela assistente social a qualquer momento. Inclui cálculo em tempo real de alertas de vulnerabilidade social (Sem Renda, Insegurança Alimentar, Transporte, Risco de Continuidade e Rede de Apoio), abas de Psicologia e Nutrição com cálculo de IMC/peso seco, painel analítico com gráficos Recharts e exportação nativa em Excel (.xlsx).',
      changes: [
        { type: 'Módulo .MULTI Oficial', text: 'Módulo integrado para Serviço Social, Psicologia e Nutrição com ModuleHeader oficial e identidade visual violeta.' },
        { type: 'Anamnese Social (31 Questões)', text: 'Formulário completo com as 31 perguntas do Google Forms cobrindo dados clínicos, diálise, família, moradia, saneamento, renda, BPC, transporte e segurança alimentar.' },
        { type: 'Versão Paciente & WhatsApp', text: 'Link público exclusivo e responsivo para envio via WhatsApp ou totem, permitindo que o paciente responda sem necessidade de login hospitalar.' },
        { type: 'Versão Editável do Serviço Social', text: 'Ficha clínica técnica para a assistente social consultar, preencher e alterar livremente qualquer campo a qualquer tempo.' },
        { type: 'Alertas de Vulnerabilidade', text: 'Motor preditivo que cruza indicadores sociais e emite alertas visuais para casos de insegurança alimentar, falta de renda e risco no transporte.' },
        { type: 'Psicologia & Nutrição', text: 'Abas dedicadas para evoluções psicológicas e acompanhamento nutricional com peso seco e IMC integrados ao motor de pacientes.' },
        { type: 'Painel & Exportação Excel', text: 'Dashboard executivo com KPIs, gráficos Recharts e exportação em formato de planilha Excel (.xlsx).' }
      ]
    },
    {
      version: 'v5.0.9',
      date: '07/10/2026',
      title: 'Nex-Ai CLINIC — Lançamento do Módulo .REUSE (Reuso de Dialisadores) e Melhorias Aprovadas (.REUSE)',
      description: 'Lançamento do módulo oficial Nex-Ai.REUSE para gestão regulamentar e rastreabilidade total do reprocessamento de dialisadores (capilares) de hemodiálise (RDC 11/2014): controle do ciclo de 0 a 20 usos com trava de segurança de novas presenças; leitor de código de barras/QR Code de bancada com foco automático (SM-010); sincronização em 1 clique com a base unificada de pacientes da clínica e dimensionamento algorítmico do capilar por faixa de peso (SM-009); registro completo de trocas e descartes precoces com exportação nativa em planilha Excel (.xlsx) (SM-011); painel de aproveitamento com gráfico histórico do Recharts comparando salões com a meta de 85% (SM-012); impressão de etiquetas térmicas Zebra ZPL e HTML (102x44mm); mapa espacial de leitos por box e turno; e central de 5 relatórios regulamentares.',
      changes: [
        { type: 'Módulo .REUSE Oficial', text: 'Gestão completa do ciclo de reprocessamento de dialisadores de 0 a 20 utilizações com trava estrita e faixas visuais de alerta (Normal, Atenção e Crítico).' },
        { type: 'Leitor de Bancada [SM-010]', text: 'Campo de escaneamento rápido de Código de Barras e QR Code com foco automático na sala de lavagem para identificação imediata.' },
        { type: 'Sincronização Clínica [SM-009]', text: 'Importação em 1 clique da base geral de pacientes e dimensionamento inteligente de capilar por peso (B16H a B22H).' },
        { type: 'Exportação Excel [SM-011]', text: 'Exportação gerencial em planilha Excel (.xlsx) de trocas, descartes, censo e relatórios regulamentares.' },
        { type: 'Gráfico Recharts [SM-012]', text: 'Painel analítico de aproveitamento com série temporal mensal comparativa dos Salões 1, 2 e 3 e linha de meta (85%).' },
        { type: 'Etiquetas & Mapa', text: 'Geração de etiquetas térmicas (102x44mm) em ZPL e HTML com QR Code e mapa de leitos em 8 boxes por 4 posições.' },
        { type: 'Manuais & Diretrizes', text: 'Manual oficial cadastrado em moduleGuidesData.js e catálogo de melhorias atualizado com aprovação de SM-009 a SM-012.' }
      ]
    },
    {
      version: 'v5.0.8',
      date: '03/10/2026',
      title: 'Nex-Ai CLINIC — Identidade Visual Oficial (.FINANCE), Leitor de Extrato OFX/CSV com Auto-Matching e Integração Automática com Estoque (.STOCK & .FINANCE)',
      description: 'Padronização visual e arquitetural completa do Módulo Financeiro (Nex-Ai.FINANCE) para seguir com 100% de fidelidade a identidade dos módulos do sistema (.STOCK, .RECEPTION, .ASSIST): adoção do ModuleHeader padronizado com gradiente esmeralda 46x46px, eliminação de duplicações do seletor de unidade, remoção de margens e paddings redundantes no container raiz, compatibilidade total com o Modo Noturno em 2 níveis e aplicação estrita da regra de 1 termo/palavra em rótulos, botões e tabelas. Implementação de duas grandes melhorias estratégicas: 1) Leitor Real de Extratos Bancários OFX e CSV com algoritmo inteligente de correspondência (auto-matching) e conciliação em lote com 1 clique (SM-017); e 2) Integração 100% automática entre Estoque e Contas a Pagar, gerando títulos e parcelas a partir de notas fiscais de entrada (NF-e/NFS-e) com botão de sincronização retroativa (SM-018).',
      changes: [
        { type: 'Identidade Visual (.FINANCE)', text: 'ModuleHeader esmeralda oficial (.FINANCE), abas com ícones vetoriais modernos, harmonização de cores para Dark Slate e OLED, e eliminação de duplicações.' },
        { type: 'Leitor OFX / CSV (SM-017)', text: 'Parser nativo de extratos bancários (Sicoob, Itaú, BB, Santander, Bradesco) com algoritmo de correspondência fonética, temporal e de valor.' },
        { type: 'Conciliação em 1 Clique', text: 'Modal de conferência com métricas de correspondências e botão para baixar títulos e conciliar extrato em lote instantaneamente.' },
        { type: 'Integração Estoque (SM-018)', text: 'Geração automática de contas a pagar ao cadastrar notas de insumos/medicamentos no almoxarifado, com botão "Sincronizar Estoque".' },
        { type: 'Rastreabilidade de Notas', text: 'Badge identificador "Estoque" em títulos gerados a partir de NF-e e vínculo bidirecional entre módulos.' },
        { type: 'Termo Único & Boy Scout Rule', text: 'Varredura e remoção completa de rótulos com barras ("/") ou conectivos em formulários, tabelas e modais financeiros.' },
        { type: 'Manual do Módulo Atualizado', text: 'Documentação completa de recursos, tutoriais de importação de extrato e FAQ em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v5.0.6',
      date: '02/10/2026',
      title: 'Nex-Ai CLINIC — Redesenho Completo do Módulo BI, Abas Integradas, Dashboard Interativo com Cards Clicáveis, Deep Dive e Auditoria Clínica de Metas (.INDEX / .BI)',
      description: 'Modernização profunda e redesenho arquitetural do Módulo BI (Gestão da Qualidade & BI / Nex-Ai.INDEX). Migração dos botões legados da barra global para abas de navegação internas padronizadas (Dashboard, Lançamento, Admin e Relatórios); novo Dashboard executivo e 100% interativo com 6 cards KPI de topo clicáveis que filtram instantaneamente os indicadores conformes, desvios e registrados; novos painéis de Desempenho por Setor (com filtro direto no cartão) e Desvios Críticos; gráficos analíticos Recharts de ranking por setor e rosca de conformidade; visualização multiformato de indicadores (Linha, Barras, Degrau e Tabela); modal Deep Dive com histórico, linha de meta e impressão timbrada; auditoria clínica completa de metas eliminando falsos alertas (como dias sem acidentes e reações transfusionais); e aplicação rígida da diretriz de 1 termo/palavra nos rótulos de interface.',
      changes: [
        { type: 'Abas Integradas no Módulo', text: 'Navegação por abas (Dashboard, Lançamento, Admin, Relatórios) sob o ModuleHeader padronizado (.INDEX), eliminando botões dispersos na navbar global.' },
        { type: 'Cards KPI Clicáveis', text: 'Cards de Conformidade, Total, Conformes, Desvios, Registrados e Setores com contadores em tempo real e capacidade de filtrar o painel inteiro ao clicar.' },
        { type: 'Desempenho por Setor & Desvios', text: 'Painéis com cards comparativos por setor hospitalar com progresso percentual e lista executiva de indicadores prioritários fora da meta.' },
        { type: 'Gráficos Consolidados Recharts', text: 'Gráfico em barras horizontais de conformidade setorial e gráfico em rosca de status das metas com paleta visual sofisticada.' },
        { type: 'Modal Deep Dive & Impressão', text: 'Análise detalhada por indicador com evolução temporal, linha de meta, diagnóstico comparativo e impressão timbrada nos formatos Retrato e Paisagem.' },
        { type: 'Auditoria Clínica de Metas', text: 'Refinamento rigoroso das regras isLowerBetter corrigindo indicadores clínicos críticos e segurança do trabalho (dias sem acidentes).' },
        { type: 'UI/UX & Termo Único', text: 'Rótulos concisos de 1 termo/palavra em AdminPanel e UploadData e atualização integral do manual em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v5.0.5',
      date: '02/10/2026',
      title: 'Nex-Ai CLINIC — Auditoria de Descarte de Lixo Infectante, 3 Novos Indicadores no BI, Central de 26 Relatórios e Alertas de Biossegurança (.SESMT, .BI & .ASSIST)',
      description: 'Implementação completa da rotina de auditoria de segregação hospitalar e descarte de lixo infectante baseada nas normas RDC 222 (Anvisa) e NR-32 (MTE), inspirada nos laudos analíticos da unidade DialiZe Betim-MG (Abril e Junho/2026). Inclusão de 3 novos indicadores estratégicos no Módulo BI (totalizando 18 indicadores no setor SESMT) com metas e histórico real dos períodos auditados; expansão da Central Analítica para 26 relatórios regulamentares com a criação do Relatório 26 ("Descarte de Lixo Infectante por Local"); nova aba e formulário de vistoria em campo com checklist de 6 itens técnicos e assinatura digital touch; dashboard com seção executiva de resíduos, tabela comparativa com percentuais e gráfico de barras agrupadas; e duas melhorias proativas de biossegurança implementadas: Alerta Crítico visual no painel para salas com desvio ≥ 50% (SM-015) e Notificação Automática no Mural Clínico da Enfermagem (.ASSIST) para correção imediata das equipes de salão (SM-016).',
      changes: [
        { type: '3 Indicadores no BI', text: 'Adicionados os indicadores de biossegurança: Conformidade de Descarte (meta ≥95%), Taxa de Desvios (meta ≤5%, isLowerBetter) e Total de Vistorias, alimentados em tempo real com histórico fiel aos dados do PDF.' },
        { type: 'Vistoria de Resíduos', text: 'Novo formulário com checklist de 6 itens regulamentares (saco leitoso, lixeira com pedal íntegro, limite 2/3, rótulo biológico, ausência de perfurocortantes indevidos e uso de EPI) e assinatura touch.' },
        { type: 'Relatório 26 do SESMT', text: 'Criação do relatório "26. Descarte de Lixo Infectante por Local" com demonstrativo por setor (D.P, Salão 1, Salão 2, Salão 3 e Total Geral) e exportações em Excel, PDF e Impressão.' },
        { type: 'Melhoria SM-015', text: 'Banner de alerta crítico de biossegurança no painel quando um setor registra desvios ≥ 50% com recomendação de intervenção.' },
        { type: 'Melhoria SM-016', text: 'Publicação automática de comunicado no Mural da Enfermagem (.ASSIST) ao apontar desvio em vistoria de campo.' },
        { type: 'UI/UX & Termo Único', text: 'Rótulos rigorosamente padronizados em termo único conforme diretrizes e atualização integral dos manuais em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v5.0.2',
      date: '02/10/2026',
      title: 'Nex-Ai CLINIC — Central de 25 Relatórios do SESMT, Dashboard com 12 Cards e 15 Indicadores no Módulo BI (.SESMT & .BI)',
      description: 'Expansão profunda de inteligência e governança de Segurança e Saúde no Trabalho: lançamento da Central Analítica do SESMT com 25 relatórios especializados (5 para EPI, 5 para Extintores, 5 para Hidrantes, 5 para Copa e 5 para Ativos/Gestão Estratégica) com exportação nativa em Excel (.xlsx), PDF timbrado e Impressão direta; nova Dashboard estratégica do SESMT equipada com 12 cards em tempo real com rótulos concisos de termo único, gráficos de aderência por categoria e Top 5 desvios; e integração completa de 15 indicadores regulamentares oficiais do SESMT (NR-06, NR-23 e NR-32) no Módulo BI com série histórica e atalho direto de relatórios.',
      changes: [
        { type: '25 Relatórios Oficiais', text: 'Central analítica com 5 relatórios para cada assunto do SESMT (EPI, Extintores, Hidrantes, Copa e Ativos) com exportação em Excel (.xlsx), PDF e Impressão.' },
        { type: 'Dashboard com 12 Cards', text: 'Painel com 12 KPIs de alta densidade (Conformidade, Inspeções, Extintores, A Vencer, Vencidos, Hidrantes, Copa, Conservação, Desvios, EPI Crítico, Inventário, Setores).' },
        { type: '15 Indicadores no BI', text: 'Integração de 15 indicadores com metas regulamentares no Módulo BI com histórico mensal e atalho direto aos relatórios.' },
        { type: 'UI/UX & Termo Único', text: 'Rótulos 100% concisos de 1 palavra nos botões, filtros e cabeçalhos em conformidade com as diretrizes do sistema.' },
        { type: 'Manuais Atualizados', text: 'Documentação do SESMT atualizada em moduleGuidesData.js com recursos, tutoriais de relatórios/BI e perguntas frequentes.' }
      ]
    },
    {
      version: 'v5.0.1',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Modo Noturno com 2 Níveis e Versão Major v5.0.1 (GLOBAL & VISUAL)',
      description: 'Marco histórico de evolução da plataforma Nex-Ai CLINIC: virada oficial para a versão v5.0.1 e lançamento do sistema visual com Modo Noturno em 2 níveis especializados. Mantendo o Modo Claro como padrão hospitalar do sistema, os profissionais contam agora com o Modo Suave (Nível 1 - Dark Slate) para conforto ocular em plantões noturnos e o Modo OLED (Nível 2 - Pitch Black) para contraste cirúrgico e economia em telas AMOLED/OLED.',
      changes: [
        { type: 'Modo Claro (Padrão)', text: 'Interface tradicional de alta luminosidade preservada como padrão diurno do sistema.' },
        { type: 'Noturno Suave (Nível 1)', text: 'Paleta em tons de ardósia e grafite escuro que descansa a visão durante longas jornadas noturnas.' },
        { type: 'Noturno OLED (Nível 2)', text: 'Preto absoluto cirúrgico de contraste nítido, ideal para telas OLED/AMOLED e economia de energia.' },
        { type: 'Seletor Universal', text: 'Novo controle ThemeToggle disponível no Navbar superior, no seletor de portais, no login e no NexaCONFIG.' },
        { type: 'Versão v5.0.1', text: 'Virada para versão 5.0.1 com atualização de manuais, documentação e sincronização no ecossistema.' }
      ]
    },
    {
      version: 'v4.9.120',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Correção de Importação de Ícone (ShieldCheck) (.CONFIG)',
      description: 'Correção emergencial de importação do componente ShieldCheck da biblioteca lucide-react no arquivo ConfigPanel.jsx. O problema causava erro de execução (ReferenceError) ao abrir o módulo de configurações do sistema após as atualizações recentes de governança de senhas.',
      changes: [
        { type: 'Importação lucide-react', text: 'Inclusão do ícone ShieldCheck na lista de importação de ConfigPanel.jsx.' },
        { type: 'Correção de Tela', text: 'Eliminação imediata do ReferenceError e restauração plena do painel Nex-Ai.CONFIG.' },
        { type: 'Integridade de Build', text: 'Validação e geração bem-sucedida do pacote de produção com Vite.' }
      ]
    },
    {
      version: 'v4.9.118',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Primeiro Acesso Obrigatório e Expiração Periódica de Senhas (.CONFIG & SEGURANÇA)',
      description: 'Implementação de controles adicionais de segurança e governança de acessos no módulo Nex-Ai.CONFIG: opções de ativação/desativação individual para "Primeiro Acesso" (força a definição de nova senha no primeiro login de novos colaboradores ou senhas resetadas) e "Expiração Periódica" (ciclos de renovação de 30, 60, 90 ou 180 dias com aviso preventivo 7 dias antes do término). Ambos os recursos vêm desativados por padrão para preservar a flexibilidade de cada instituição, operando de forma integrada no Navbar, ModuleSelector e cadastro de usuários.',
      changes: [
        { type: 'Controles no Config', text: 'Seção Controles na aba Senhas do NexaCONFIG com interruptores Ativo/Inativo para Primeiro Acesso e Expiração com seletor de vigência (30d, 60d, 90d, 180d).' },
        { type: 'Primeiro Acesso Bloqueante', text: 'Quando ativo, novos usuários ou colaboradores com senhas provisórias são direcionados para troca obrigatória com opção de logout seguro.' },
        { type: 'Alerta Preventivo de Expiração', text: 'Aviso visual exibido no topo do seletor de portais e indicador na chave do Navbar nos últimos 7 dias antes do vencimento com botão rápido "Renovar".' },
        { type: 'Desativado por Padrão', text: 'Ambas as funções respeitam a autonomia de cada cliente, vindo inativas por padrão e podendo ser ligadas com um único clique.' },
        { type: 'Backlog & Manuais', text: 'Atualização do backlog de melhorias SUGESTOES_MELHORIAS.md e inclusão de tutoriais e FAQs no manual oficial (moduleGuidesData.js).' }
      ]
    },
    {
      version: 'v4.9.117',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Política de Complexidade de Senhas Parametrizável e Alteração Simplificada de Credencial (.CONFIG & GLOBAL)',
      description: 'Implementação de esteira completa de segurança e governança de credenciais: criação da aba Senhas no módulo Nex-Ai.CONFIG com parametrização do nível de exigência por clínica (Simples, Padrão, Forte e Rigoroso/LGPD), ajuste customizado de comprimento mínimo e caracteres, simulador interativo em tempo real para o gestor de T.I., validação preventiva no cadastro de usuários e novo modal ChangePasswordModal integrado à barra global (Navbar) e ao seletor de módulos (ModuleSelector), permitindo que qualquer colaborador troque sua própria senha com facilidade, feedback visual de força e checklist dos critérios da clínica.',
      changes: [
        { type: 'Nível de Complexidade', text: 'Opções pré-configuradas Simples (4+ dígitos livres), Padrão (6+ caracteres com letras e números - recomendado), Forte (8+ caracteres com maiúsculas) e Rigoroso (8+ com símbolos LGPD) salvas no tenant da clínica.' },
        { type: 'Troca Simples de Senha', text: 'Botão de chave e modal ChangePasswordModal disponível no Navbar e no ModuleSelector com medidor de força dinâmico, alternador de visibilidade e conferência em tempo real.' },
        { type: 'Simulador em Tempo Real', text: 'Área interativa no NexaCONFIG para testar como a política reage à digitação de senhas antes de aplicar a toda a instituição.' },
        { type: 'Sincronização Nativa & Firestore', text: 'Atualização automática e segura do Firebase Auth, do documento do usuário no Firestore e da sessão local, com trilha de auditoria completa.' },
        { type: 'Manuais & Rótulos', text: 'Documentação oficial atualizada em moduleGuidesData.js e higienização estrita de rótulos de termo único.' }
      ]
    },
    {
      version: 'v4.9.116',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Ingestão Automática de E-mails Titan (IMAP) e Controle de Ativação (.ASSIST & .CONFIG)',
      description: 'Implementação de esteira inteligente para importação automática contínua de comunicados clínicos a partir da caixa postal corporativa integracao@dialize.com.br (Titan IMAP SSL): carga histórica de 396 comunicados gravados no Firestore, categorização clínica automática por palavras-chave, auto-vínculo de pacientes cadastrados por correspondência inteligente, interruptor mestre no módulo Nex-Ai.CONFIG (aba E-mail) para ligar e desligar a sincronização a qualquer momento sem poluir o Mural, e robô daemon de monitoramento contínuo em segundo plano a cada 60 segundos.',
      changes: [
        { type: 'Ingestão Titan IMAP', text: 'Conector com a caixa integracao@dialize.com.br com higienização de assinaturas, rodapés e tags HTML de e-mails recebidos.' },
        { type: 'Inteligência Clínica', text: 'Categorização automática entre Intercorrência, Alta, Exames, Soroteca, Nutrição e Urgência com auto-vínculo de pacientes, salão e turno.' },
        { type: 'Controle no NexaCONFIG', text: 'Chave mestre na aba E-mail do NexaCONFIG para ligar/desligar a importação a qualquer momento, mantendo o Mural 100% limpo.' },
        { type: 'Monitoramento Contínuo', text: 'Robô daemon em segundo plano com verificação a cada 60 segundos e consulta prévia de permissão no Firestore.' },
        { type: 'Manuais Atualizados', text: 'Documentação com recursos, tutoriais passo a passo e perguntas frequentes atualizados em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.9.114',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Correção de Fuso de Data de Entrada, Desbloqueio de Anexo de Boletos e Faturas de Serviços (.STOCK)',
      description: 'Aprimoramentos estruturais no módulo de Estoque e Farmácia: eliminação do congelamento no botão de anexo de boletos em PDF com timeout preventivo de 3,5s e fallback textual, correção definitiva da data de entrada garantindo gravação no dia local sem recuos pelo fuso UTC, e suporte completo ao reconhecimento de faturas de prestação de serviços com boleto integrado (ex: Conta Azul / 4INFRA), com extração de número de venda, emissão, vencimento, valor e linha digitável.',
      changes: [
        { type: 'Boleto & Timeout', text: 'Temporizador de 3,5s no leitor de PDF e tolerância de 2,5s no Storage com fallback para Base64, impedindo travamento no botão de processamento.' },
        { type: 'Data de Entrada Local', text: 'Correção de fuso horário UTC: datas gravadas e renderizadas com utilitário local formatDateBR, eliminando a exibição do dia de ontem.' },
        { type: 'Faturas Conta Azul', text: 'Reconhecimento inteligente de faturas de serviços com boleto embutido, identificando o prestador real, número da fatura e linha digitável de 47 dígitos.' },
        { type: 'Assistente & Manuais', text: 'Inclusão de campo de data de entrada no assistente e atualização dos manuais do módulo de estoque em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.9.111',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Disparo Real de E-mails via Firebase Cloud Functions e Conexão SMTP Nativa',
      description: 'Implementação de infraestrutura em nuvem no Firebase com Cloud Functions para transmissão real de mensagens eletrônicas: ativação da fila assíncrona processMailQueue no Firestore com envio direto via Nodemailer para o servidor SMTP corporativo (smtp.titan.email:465 ou Gmail), endpoint Callable testSmtpConnection para teste imediato com retorno de Message-ID, e liberação das regras de segurança na coleção mail.',
      changes: [
        { type: 'Nuvem & Cloud Functions', text: 'Função processMailQueue conectada ao servidor SMTP do Titan/Gmail, transmitindo todos os e-mails colocados na fila do banco de dados.' },
        { type: 'Validação em Tempo Real', text: 'Endpoint testSmtpConnection que realiza o handshake SMTP imediatamente no backend, eliminando bloqueios de CORS do navegador.' },
        { type: 'Mural Assistencial (.ASSIST)', text: 'Encaminhamento real e instantâneo de novos comunicados do mural para os e-mails de destino configurados no sistema.' },
        { type: 'Segurança & Firestore Rules', text: 'Regras da coleção mail no Firestore ajustadas para autorizar escrita por usuários autenticados da clínica.' }
      ]
    },
    {
      version: 'v4.9.109',
      date: '01/10/2026',
      title: 'Nex-Ai CLINIC — Mural Assistencial (.ASSIST) com Modo Temporário para Enfermagem e Encaminhamento por E-mail',
      description: 'Implementação de controle centralizado no NexaCONFIG para gerenciamento do Mural Assistencial (.ASSIST): ativação temporária de modo exclusivo para a equipe de Enfermagem (com tela de bloqueio e aviso informativo para os demais setores), sistema completo de encaminhamento automático de novos comunicados do mural para um endereço de e-mail parametrizado, interruptor de ligar/desligar a qualquer momento, botão de teste imediato de disparo com feedback visual, e higienização de rótulos para o padrão estrito de termo único.',
      changes: [
        { type: 'Modo Temporário Enfermagem', text: 'Opção no NexaCONFIG para restringir visualização e publicação de comunicados exclusivamente para profissionais de enfermagem e administradores.' },
        { type: 'Encaminhamento por E-mail', text: 'Disparo assíncrono em segundo plano de novos comunicados do mural para o e-mail de coordenação/gestão cadastrado, com formatação HTML responsiva.' },
        { type: 'Configurador & Teste', text: 'Aba E-mail no NexaCONFIG com interruptores dedicados para encaminhamento e restrição, campo de destinatário e botão de teste imediato da entrega.' },
        { type: 'Segurança & Rastreabilidade', text: 'Registro automático de todas as notificações disparadas na coleção email_logs com data, hora, assunto e status de envio.' },
        { type: 'Manuais Atualizados', text: 'Documentação completa com recursos, passo a passo e perguntas frequentes atualizados em moduleGuidesData.js para os módulos .ASSIST e .CONFIG.' },
        { type: 'Boy Scout Rule (Rótulos)', text: 'Higienização de rótulos nos formulários, tabelas e cabeçalhos em conformidade com a regra estrita de termo único.' }
      ]
    },
    {
      version: 'v4.9.106',
      date: '30/09/2026',
      title: 'Nex-Ai CLINIC — Correção de Persistência e Visibilidade em Nuvem de Chamados de T.I. e Setor Enfermagem (.SERVICE)',
      description: 'Correção estrutural na abertura, persistência e visualização de chamados de Tecnologia da Informação (.SERVICE): eliminação do filtro destrutivo que excluía chamados sequenciais reais (TI-2026-0001 e 0002), inclusão de regras de segurança dedicadas no Firestore garantindo gravação e sincronização em tempo real para os usuários e para o gestor administrador (contato@techcosta.net), resolução do erro de execução no filtro de prioridades e integração completa do setor "Enfermagem" na abertura de chamados.',
      changes: [
        { type: 'Persistência & Nuvem', text: 'Adicionadas regras oficiais de leitura/gravação no Firestore para as coleções it_service_orders, service_orders, equipments e it_assets, garantindo gravação segura e sincronização em tempo real.' },
        { type: 'Correção de Visibilidade', text: 'Removida a purga automatizada que excluía chamados sequenciais com código TI-2026-000*, restaurando a visibilidade na tela do solicitante e no painel do administrador.' },
        { type: 'Estabilidade & Filtros', text: 'Declaração e correção da variável matchesPriority no hook de filtragem, sanando o ReferenceError que interrompia a renderização da tabela ao receber novos chamados.' },
        { type: 'Setor Enfermagem', text: 'Inclusão do setor "Enfermagem" em todos os seletores de abertura de chamado, edição, inventário de ativos e tarefas internas de T.I.' },
        { type: 'Rastreabilidade RBAC', text: 'Vínculo explícito de UID, username e e-mail no registro do chamado para que colaboradores acompanhem instantaneamente suas demandas abertas.' },
        { type: 'Boy Scout Rule (Rótulos)', text: 'Higienização de termos compostos e padronização rigorosa de rótulos de termo único nos modais de manutenção e T.I.' }
      ]
    },
    {
      version: 'v4.9.103',
      date: '29/09/2026',
      title: 'Nex-Ai CLINIC — Integração Total de Cirurgias e Procedimentos na Gestão Médica (.MED & .ASSIST)',
      description: 'Conexão em tempo real entre o Hub de Cirurgias (.ASSIST), Agenda Clínica (.CAL) e a Gestão Médica (.MED): sincronização automática de cirurgias concluídas (situação "Realizado") para a produção médica e honorários do cirurgião responsável (como Dr. Moisés Arantes Diniz e Dr. Alexandre Jesus), precificação dinâmica inteligente com base no Catálogo Unificado de Procedimentos, nova coluna e badges de procedência (Cirurgia, Agenda, Manual), segregação de consultas e procedimentos na apuração mensal, espelhamento no modal de homologação com envio ao Contas a Pagar do Nex-Ai.FINANCE e extratos médicos detalhados.',
      changes: [
        { type: 'Integração de Cirurgias', text: 'Cirurgias concluídas com 1 clique no Hub de Cirurgias são creditadas imediatamente na ficha do cirurgião na Gestão Médica (.MED) no mês correspondente.' },
        { type: 'Precificação Inteligente', text: 'Resolução automática de valores monetários a partir do Catálogo Unificado de Procedimentos e tabela padrão (PTFE, FAV simples, Permcath, CDL, Duplex, transposições e ligaduras).' },
        { type: 'Badges de Procedência', text: 'Nova coluna "Origem" na aba Procedimentos com identificação visual limpa para rastreabilidade: Cirurgia (azul), Agenda (âmbar) e Manual (verde).' },
        { type: 'Corpo Clínico & Cirurgiões', text: 'Inclusão dos cirurgiões vasculares no corpo clínico padrão e auto-descoberta dinâmica de profissionais a partir dos agendamentos cirúrgicos.' },
        { type: 'Homologação & Extrato', text: 'Exibição discriminada das cirurgias e procedimentos no modal de homologação financeira e no demonstrativo mensal de honorários em PDF.' },
        { type: 'Boy Scout Rule (Rótulos)', text: 'Higienização rigorosa de rótulos nos modais e tabelas tocadas, assegurando padrão estrito de 1 palavra ou termo único.' }
      ]
    },
    {
      version: 'v4.9.102',
      date: '28/09/2026',
      title: 'Nex-Ai CLINIC — Grade Dinâmica por Médico, Slots Reais Personalizados, Escala Diária e Cores Executivas de Profissionais (.CAL)',
      description: 'Revolução visual e operacional no módulo Agenda (.CAL): geração dinâmica e automática dos slots de atendimento de acordo com a grade cadastrada de cada médico (respeitando a duração real de consulta de 20 min, turnos de atendimento e consultório oficial), eliminando o risco da recepção agendar consultas fora do expediente; barra de presença e escala diária com chips clicáveis na visão consolidada; sistema executivo de cores médicas sem saturação estridente para identificação imediata do profissional; detecção inteligente de dias sem atendimento com atalho de salto direto para a próxima data na grade do médico; e pré-preenchimento automático de parâmetros ao clicar em horários livres.',
      changes: [
        { type: 'Grade Dinâmica por Médico', text: 'Ao filtrar por um médico na visão Horários, a tabela renderiza exclusivamente os turnos e slots reais da grade oficial com a duração exata da consulta (ex: 20 min).' },
        { type: 'Escala do Dia (Barra de Presença)', text: 'Barra no topo da visão geral listando todos os profissionais com atendimento ativo hoje, com chips interativos que filtram a agenda com 1 clique.' },
        { type: 'Cores Executivas por Médico', text: 'Paleta clínica suave com algoritmo determinístico de cores para identificar cada médico em slots livres, cartões de consulta, visão de Salas e Semanal.' },
        { type: 'Gestão de Folgas & Atalho Próximo', text: 'Card elegante exibido em dias sem atendimento do médico, com botão de salto instantâneo para o próximo dia disponível e botão direto para encaixes.' },
        { type: 'Agendamento com 1 Clique', text: 'Ao clicar no slot livre da grade oficial, o modal já abre pré-preenchido com médico, horários corretos de início/término e consultório cadastrado.' },
        { type: 'Boy Scout Rule (Rótulos)', text: 'Manutenção rigorosa do padrão de 1 palavra nos novos controles e cabeçalhos (Escala, Próximo, Encaixe, Grade, Configurar, Oficial).' }
      ]
    },
    {
      version: 'v4.9.101',
      date: '24/09/2026',
      title: 'Nex-Ai CLINIC — CRUD Completo de Chamados e Tarefas de T.I., Purga de Testes e Sistema de Cobrança de Agilidade (.SERVICE)',
      description: 'Implementação de gestão completa de ciclo de vida das demandas de Tecnologia da Informação (.SERVICE): criação de CRUD integral com modal de edição de todos os parâmetros e exclusão com diálogo de confirmação protetiva para chamados e tarefas internas; purga automatizada de dados mock e chamados de teste (TI-2026-0001 a 0004); e novo sistema de Cobrança de Agilidade com motivos rápidos, badges pulsantes de urgência, filtro exclusivo "Cobrados", banner de alerta e respostas rápidas predefinidas para os técnicos.',
      changes: [
        { type: 'Purga de Chamados de Teste', text: 'Eliminação definitiva dos chamados de teste do banco de dados e do armazenamento local, com rotina de higienização automática no serviço de manutenção.' },
        { type: 'CRUD Completo (.SERVICE)', text: 'Novo modal de edição (ITEditModal) para ajuste de título, descrição, categoria, subcategoria, setor, prioridade, técnico e status, além de exclusão definitiva com confirmação protetiva.' },
        { type: 'Cobrança de Agilidade', text: 'Novo modal dedicado (ITUrgencyModal) para o solicitante cobrar agilidade com opções rápidas (Setor Parado, Prazo Excedido, Impacto Assistencial ou Impressão Travada) e justificativa.' },
        { type: 'Sinalização Visual & Filtro', text: 'Badge dourado de cobrança ativa (⚡ Cobrado Nx) exibido na Tabela, nos Cards e no Kanban, acompanhado de nova pílula de filtro "Cobrados" no cabeçalho.' },
        { type: 'Respostas Rápidas de T.I.', text: 'Chips de réplica instantânea no histórico de interações para técnicos informarem com 1 clique se estão a caminho, em análise laboratorial ou aguardando peças.' },
        { type: 'Boy Scout Rule (Rótulos)', text: 'Varredura e remoção de todos os rótulos compostos ou redundantes com barras, aplicando o padrão rigoroso de termo único em todos os componentes de manutenção.' }
      ]
    },
    {
      version: 'v4.9.99',
      date: '24/09/2026',
      title: 'Nex-Ai CLINIC — Hotfix Ordem de React Hooks no Mural de Aniversariantes (Minified React Error #310) (.HR)',
      description: 'Correção crítica na execução do modal Mural de Aniversariantes no módulo de Recursos Humanos (.HR): reordenação estrita dos React Hooks (useMemo, useEffect, useState, useRef) garantindo que todas as chamadas de hooks ocorram incondicionalmente no topo do componente antes de qualquer saída condicional, eliminando o erro React #310 ("Rendered more hooks than during the previous render") e restaurando a abertura instantânea do mural.',
      changes: [
        { type: 'Hotfix React Error #310', text: 'Movida a verificação condicional if (!isOpen) return null para após a declaração de todos os hooks useMemo, preservando a paridade de renderização entre os estados aberto e fechado do modal.' },
        { type: 'Ciclo de Vida & Reset', text: 'Inclusão de hook useEffect com dependência de isOpen para reiniciar automaticamente a busca, os filtros e selecionar o mês/ano vigente no momento da abertura do mural.' },
        { type: 'Estabilidade do Mural', text: 'Garantia de carregamento seguro dos aniversariantes em tempo de execução sem travamento de tela ou exceção minificada no console.' }
      ]
    },
    {
      version: 'v4.9.98',
      date: '24/09/2026',
      title: 'Nex-Ai CLINIC — Gestão Completa de T.I. (.SERVICE): Tarefas Internas, Kanban, Ronda Diária, Ativos com QR Code, Wiki Técnica & Navegação Mensal de Aniversariantes (.HR)',
      description: 'Expansão e profissionalização do suporte de Tecnologia da Informação (.SERVICE): separação estrutural entre chamados externos e tarefas internas da equipe de T.I., visualização Kanban ágil por colunas com movimentação em 1 clique, rotina de Ronda Diária Matinal com checklist e histórico de auditoria, gestão de Inventário de Ativos de T.I. com geração e impressão de etiquetas patrimoniais com QR Code, Base de Conhecimento técnica (Wiki T.I.) com POPs da clínica, e novo KPI de Atuação Proativa. No módulo de RH (.HR), inclusão de navegação entre meses passados e futuros no Mural de Aniversariantes, seletor de ano, retorno ao mês atual e impressão oficial em formato A4 para murais físicos.',
      changes: [
        { type: 'Mural de Aniversariantes (.HR)', text: 'Navegação dinâmica de meses (anterior/próximo), seletor de ano, botão "Mês Atual", recálculo instantâneo de aniversários e layout oficial de impressão A4.' },
        { type: 'Chamados vs. Tarefas Internas', text: 'Separação clara entre chamados externos de usuários e rotinas internas de T.I., com botões dedicados (+ Chamado e + Tarefa T.I.) e sem disparo de notificações desnecessárias a terceiros.' },
        { type: 'Quadro Kanban Ágil', text: 'Visualização dinâmica em colunas de atendimento (Pendente, Em Andamento, Aguardando, Concluído) com transição de status ágil em 1 clique.' },
        { type: 'Ronda Diária Matinal de T.I.', text: 'Checklist preventivo de início de expediente para links de internet, CPD, backups, Zebras, scanners e nobreaks, com histórico persistido.' },
        { type: 'Inventário de Ativos & QR Code', text: 'Controle de hardware com IP, localização, setor, responsável e geração de etiquetas patrimoniais com QR Code prontas para impressão.' },
        { type: 'Wiki & POPs de T.I.', text: 'Base de conhecimento integrada com procedimentos técnicos passo a passo (Zebra, link de contingência 4G, leitor de código de barras e certificados).' },
        { type: 'KPI de Atuação Proativa', text: 'Novo indicador no painel de SLA que mede o percentual de tarefas preventivas da equipe de T.I. frente aos chamados reativos de usuários.' },
        { type: 'Boy Scout Rule (Rótulos)', text: 'Conformidade com a diretriz de rótulos estritos de 1 palavra/termo único em todos os novos componentes.' }
      ]
    },
    {
      version: 'v4.9.96',
      date: '24/09/2026',
      title: 'Nex-Ai CLINIC — Mural de Aniversariantes, Felicitações via WhatsApp e Novos Cards Estratégicos no RH (.HR)',
      description: 'Reestruturação completa dos cards do módulo de Recursos Humanos com remoção de limites estáticos: novo Mural de Aniversariantes com visualização ilimitada por rolagem suave, destaque de aniversariantes do dia ("Hoje!"), botão de felicitação rápida no WhatsApp, exportação e impressão em formato A4 para murais físicos. Criação de 5 novos cards analíticos estratégicos (Jubileu de Empresa, Afastamentos & Férias ativas, Alerta de Habilitações CNH de condutores, Distribuição de Vínculos Contratuais e KPI de Treinamentos NRs), além da higienização ativa de rótulos concisos de termo único.',
      changes: [
        { type: 'Mural de Aniversariantes', text: 'Remoção do truncamento de 5 colaboradores com lista de rolagem fluida, destaque para quem faz aniversário no dia ("Hoje!"), modal com filtros por período e setor, exportação em CSV/PDF e impressão de cartaz A4 para quadro de avisos.' },
        { type: 'Felicitações WhatsApp', text: 'Botão de disparo rápido para envio de mensagem festiva e personalizada via WhatsApp web/app para o colaborador aniversariante.' },
        { type: 'Topo Comemorativo', text: 'Banner festivo no topo do painel sempre que houver aniversariantes na data de hoje, com atalho direto para o Mural.' },
        { type: 'Card Jubileu de Empresa', text: 'Novo indicador de aniversários de contratação no mês com cálculo de tempo de casa para reconhecimento funcional e homenagens de fidelidade.' },
        { type: 'Card Afastamentos & Férias', text: 'Monitoramento em tempo real de licenças médicas, maternidade e férias ativas com identificação de setor e status.' },
        { type: 'Card Habilitações (CNH)', text: 'Controle preventivo das carteiras de habilitação de condutores de ambulância e veículos com alertas de vencimento.' },
        { type: 'Card Vínculos Contratuais', text: 'Distribuição percentual e absoluta entre colaboradores CLT, PJ, Estágio e Outros com barra visual proporcional.' },
        { type: 'Card Treinamentos (KPI)', text: 'Indicadores de conformidade em treinamentos regulamentares (NR-32, ANVISA RDC 63/2011), eficácia média e total de participações.' },
        { type: 'Boy Scout Rule (Rótulos)', text: 'Remoção de truncamentos de 4 itens em advertências, vacinas e contratos de experiência, com padronização rigorosa de rótulos diretos de termo único.' }
      ]
    },
    {
      version: 'v4.9.88',
      date: '21/09/2026',
      title: 'Nex-Ai CLINIC — Correção de Permissão e Persistência do Checklist da Copa no SESMT (.SESMT)',
      description: 'Correção de segurança e persistência no Firebase Firestore para a vistoria da Copa: liberação das regras de escrita e leitura na coleção sesmt_copa_inspections, sanitização do objeto de dados, validação flexível de responsáveis e reset automático do formulário após salvamento.',
      changes: [
        { type: 'Regras Firestore', text: 'Inclusão da coleção sesmt_copa_inspections em firestore.rules para permitir salvamento e leitura autenticada sem recusa por falta de permissão.' },
        { type: 'Persistência Sanitizada', text: 'Remoção de propriedades id indefinidas em saveCopaInspection e saveEpiInspection evitando inconsistências no Firestore.' },
        { type: 'Usabilidade & Reset', text: 'Validação permissiva dos profissionais (Nutricionista ou Técnico), reset automático dos campos após gravar e feedback claro de erro.' },
        { type: 'Padrão de 1 Palavra', text: 'Sanitização dos botões touch de conformidade (Conforme, Não Conforme, Não Avaliado).' }
      ]
    },
    {
      version: 'v4.9.86',
      date: '21/09/2026',
      title: 'Nex-Ai CLINIC — Correção de Variável no Dashboard SESMT (Hotfix ReferenceError filteredEpiData) (.SESMT)',
      description: 'Correção de execução no painel de indicadores do SESMT: substituição da variável descontinuada filteredEpiData por filteredChecklistData na contagem de inspeções e gráfico de inconformidades, além de padronização de rótulos.',
      changes: [
        { type: 'Hotfix ReferenceError', text: 'Resolução do erro filteredEpiData is not defined ao carregar o dashboard do SESMT, conectando a métrica unificada de formulários de EPIs e Copa.' },
        { type: 'Padrão de 1 Palavra', text: 'Higienização dos cartões superiores de indicadores adotando rótulos diretos e objetivos (Conformidade, Inspeções).' }
      ]
    },
    {
      version: 'v4.9.85',
      date: '21/09/2026',
      title: 'Nex-Ai CLINIC — Checklists Oficiais SESMT: EPIs (11 Itens Clínicos), Nova Aba Copa (7 Itens) & Ficha de Auditoria Oficial A4 (.SESMT)',
      description: 'Implementação dos formulários de vistoria baseados nas planilhas oficiais Saude.xlsx e Copa.xlsx: expansão dos EPIs para 11 itens clínicos com setores de hemodiálise, nova aba dedicada para a Copa com 7 itens de segurança alimentar, coleta de assinatura digital touch/caneta para Nutricionista, Enfermeiro e Técnico, unificação dos KPIs no painel e geração de ficha de auditoria oficial para impressão idêntica à prancheta física A4.',
      changes: [
        { type: 'Checklist EPIs Clínicos (11 Itens)', text: 'Atualização do formulário de EPIs com os 11 itens técnicos da planilha Saude.xlsx (uso de EPI, higienização, descarte, conservação, ralos, adornos, cílios, bancadas, químicos, FDS e unhas), além dos 8 setores de hemodiálise e apoio.' },
        { type: 'Nova Aba & Checklist da Copa', text: 'Criação da aba temática Copa com 7 itens de conformidade alimentar da planilha Copa.xlsx, campos para Nutricionista e Técnico, assinatura digital e persistência no Firestore.' },
        { type: 'Modos Híbridos Responsivos', text: 'Visualização adaptativa para a Copa com alternância entre Modo Cartões (otimizado para toque no celular/tablet) e Modo Tabela (para desktop), além do botão rápido "Conformes".' },
        { type: 'Indicadores Unificados no Painel', text: 'Cálculo integrado da Taxa de Conformidade Geral e ranking de não-conformidades ponderando tanto os setores clínicos quanto a Copa.' },
        { type: 'Ficha de Auditoria Oficial A4', text: 'Geração e impressão de espelho fiel da prancheta física oficial com assinalamento de conformidade (X em C/NC/NA), anotações de campo e blocos de assinatura com a imagem digitalizada.' },
        { type: 'Manual Atualizado & Padrão de 1 Palavra', text: 'Documentação do SESMT em moduleGuidesData.js atualizada com as novas rotinas e higienização estrita de rótulos diretos sem conectivos ou barras redundantes.' }
      ]
    },
    {
      version: 'v4.9.84',
      date: '19/09/2026',
      title: 'Nex-Ai CLINIC — Padronização Oficial de Cabeçalhos (.HR e .CALENDAR) & Desduplicação de Unidades',
      description: 'Aplicação integral do design system oficial de cabeçalhos nos módulos de Recursos Humanos (HRPanel.jsx) e Agenda (CalendarPanel.jsx): adoção do componente padronizado ModuleHeader com identificações .HR e .CALENDAR, gradientes temáticos, centralização única do seletor de Unidade na Navbar global e unificação dos containers sem margens duplicadas.',
      changes: [
        { type: 'Cabeçalho Oficial .HR', text: 'Substituição do heroSection antigo pelo ModuleHeader oficial com identificação .HR, gradiente índigo (#6366f1 / #4f46e5), botão de ação direta "+ Colaborador" e remoção do UnitSelector duplicado.' },
        { type: 'Cabeçalho Oficial .CALENDAR', text: 'Implementação do ModuleHeader na Agenda (.CALENDAR) com gradiente ciano (#06b6d4 / #0891b2), ações contextuais consolidadas (Grade, Bloquear, Painel TV, Atualizar, Agendar) e remoção do seletor redundante de filial.' },
        { type: 'Alinhamento Arquitetural de Layout', text: 'Ajuste do container raiz de ambos os módulos com display flex, flexDirection column e gap 1.25rem, eliminando padding de 1.5rem que causava recuo duplo na Agenda.' }
      ]
    },
    {
      version: 'v4.9.83',
      date: '19/09/2026',
      title: 'Nex-Ai CLINIC — Módulo RH: Correção no Modal de Edição de Treinamentos (React Error #31) & Padronização de Rótulos',
      description: 'Correção de segurança e estabilidade no módulo de Recursos Humanos, solucionando o erro React #31 ao editar ou criar treinamentos através do mapeamento correto dos setores e tratamento de integridade retrocompatível, além da higienização ativa de rótulos conforme o padrão de 1 termo único.',
      changes: [
        { type: 'Correção de Edição de Treinamentos', text: 'Corrigido o seletor de setor no TrainingModal.jsx, eliminando o erro React #31 provocado pela passagem de objeto no elemento option e garantindo a abertura imediata do formulário de edição e cadastro.' },
        { type: 'Retrocompatibilidade de Setores', text: 'Adicionado suporte defensivo para exibição e preservação de setores personalizados gravados previamente no banco de dados.' },
        { type: 'Conformidade de UI/UX & Boy Scout Rule', text: 'Padronização de rótulos diretos em TrainingModal.jsx (Instrutor, Cargo, Carga, Validade, Corte, Duração, Tipo, Vídeo, Conteúdo, Justificativa) e TrainingsTab.jsx (Realização, Reciclar, Controle de Reciclagem).' }
      ]
    },
    {
      version: 'v4.9.82',
      date: '19/09/2026',
      title: 'Nex-Ai CLINIC — Módulo .STOCK & .CONFIG: Categorias Dinâmicas, Almoxarifados, Kits de Hemodiálise & 3 Modos de Entradas',
      description: 'Evolução estrutural do módulo de Estoque (.STOCK) e configurações centrais (.CONFIG): integração de categorias dinâmicas com CRUD completo no .CONFIG e pré-carga de 20 categorias nefrológicas, correção da seleção de almoxarifados com gestão total de locais no .CONFIG, 6 kits clínicos padronizados de enfermagem em hemodiálise baseados no catálogo real, e implementação dos 3 modos padrão de visualização na aba Entradas (Compacta, Normal e Cards).',
      changes: [
        { type: 'Categorias Dinâmicas com CRUD no .CONFIG', text: 'O catálogo de produtos agora carrega categorias dinâmicas gerenciadas no .CONFIG, com pré-cadastro de 20 categorias hospitalares e nefrológicas (MatMed, Medicamento, Controlado, Dialisador, Linhas, Acesso, Curativo, etc.).' },
        { type: 'Almoxarifados Padrão Corrigidos', text: 'Correção do vínculo de almoxarifado no cadastro e edição de produtos, mapeando os locais físicos oficiais com CRUD completo na aba Almoxarifados do módulo .CONFIG.' },
        { type: '6 Kits Clínicos de Hemodiálise para Enfermagem', text: 'Criação de 6 kits assistenciais reais para a enfermagem (Conexão FAV, Desconexão FAV, Curativo Permcath, Implante/Troca CDL, Recirculação/Priming e Intercorrência/Coagulação) com precificação e insumos automatizados.' },
        { type: '3 Modos de Visualização em Entradas', text: 'Implementado controle segmentado na aba Entradas permitindo alternar entre modo Compacta (alta densidade com edição rápida de valor), Normal (visão completa com chaves fiscais) e Cards (grade responsiva de faturas com badges e ações).' },
        { type: 'Conformidade de UI/UX & Boy Scout Rule', text: 'Higienização rigorosa de rótulos compostos por termos únicos e objetivos (Almoxarifado, Categoria, Preço, Saldo, Status, Ações) em todo o módulo de Estoque e Configurações.' },
        { type: 'Manuais Atualizados', text: 'Atualização das seções de recursos, tutoriais e dúvidas nos manuais operacionais de Estoque e Configurações em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.9.81',
      date: '19/09/2026',
      title: 'Nex-Ai CLINIC — Módulo .MED: Tela de Homologação Médica, Apuração Real de Consultas & Limpeza de UI',
      description: 'Aprimoramento completo do fluxo de Gestão Médica (.MED): nova tela modal de conferência e homologação da produção médica com integração ao Contas a Pagar (NexaFINANCE) e opção de estorno, eliminação do valor fictício de 8 consultas na aba Produção, remoção do botão duplicado de relatórios no cabeçalho, novos filtros por status e pesquisa rápida, higienização rigorosa de rótulos e atualização dos manuais do sistema.',
      changes: [
        { type: 'Nova Tela de Homologação Médica', text: 'Implementado modal interativo oficial da Gestão Médica ao clicar em "Homologar", apresentando discriminação completa de plantões presenciais auditados, consultas ambulatoriais concluídas na Agenda e procedimentos nefrológicos, com seletor de vencimento e campo de ajuste financeiro.' },
        { type: 'Integração Automática com Contas a Pagar', text: 'Ao confirmar a homologação, um título a pagar é gerado instantaneamente no NexaFINANCE na categoria "Honorários Médicos" com a chave PIX do médico e vencimento programado.' },
        { type: 'Recurso de Desfazer Homologação', text: 'Adicionada opção segura para a Gestão Médica auditar a homologação com número do título financeiro gerado e desfazer o lançamento caso seja necessário ajustar algum item antes do pagamento.' },
        { type: 'Apuração Real de Consultas', text: 'Eliminado o valor fixo fictício de 8 consultas na aba de Produção, passando a contabilizar estritamente os atendimentos finalizados na Agenda médica (ou 0 se não houver consultas no mês).' },
        { type: 'Cabeçalho Padronizado (.MED)', text: 'Remoção do botão verde redundante "Relatórios" do ModuleHeader, consolidando o acesso centralizado na Navbar global e eliminando duplicidades na interface.' },
        { type: 'Busca e Filtros de Produção', text: 'Adicionada barra de filtros rápidos por status (Todos, Pendentes, Homologados) com contadores em tempo real e pesquisa por nome ou CRM do nefrologista.' },
        { type: 'Boy Scout Rule & Rótulos Concisos', text: 'Higienização ativa de rótulos com barras em relatórios, cadastros e formulários do módulo médico (Sítio, PIX, Contrato CLT, Item, Setor, Vago, Cartão SUS, Motivo).' },
        { type: 'Manuais Atualizados', text: 'Atualização do guia e tutoriais do módulo médico em moduleGuidesData.js com o passo a passo completo da nova rotina de homologação e repasse financeiro.' }
      ]
    },
    {
      version: 'v4.9.79',
      date: '17/09/2026',
      title: 'Nex-Ai CLINIC — 15 Treinamentos Especializados em Nefrologia, Logomarca Institucional & Sincronização 1-Clique',
      description: 'Expansão profunda do módulo de Educação Continuada com 15 treinamentos clínicos completos e exclusivos para clínicas de Nefrologia e Hemodiálise abrangendo todos os setores (Enfermagem, Médico, Tratamento de Água, Engenharia Clínica, Farmácia, Higienização, Nutrição, Psicologia, Recepção, Faturamento/APAC, Qualidade/NSP e T.I./LGPD). Cada treinamento conta com ementa técnica detalhada, 5 questões pré-teste e 5 questões pós-teste com explicações clínicas, integração da logomarca oficial nos portais, certificados PDF e dossiês, além de botão de sincronização em 1 clique no Firestore.',
      changes: [
        { type: '15 Treinamentos Especializados', text: 'Criação de matriz com 15 cursos clínicos em nefrologia com conformidade estrita com a RDC 11/2014, RDC 222/2018 e NR-32.' },
        { type: '5 Questões Pré e 5 Pós-teste', text: 'Cada um dos 15 módulos possui rigorosamente 5 perguntas diagnósticas pré-teste e 5 perguntas avaliativas pós-teste com justificativas clínicas para aferição científica da eficácia.' },
        { type: 'Cobertura Integral de Setores', text: 'Treinamentos dedicados para Enfermagem (FAV, CVC, Intercorrências, Reuso), Manutenção (Água, Proporcionadoras), Médico (Kt/V, DMO-DRC), Farmácia, Higienização (Hepatite B), Nutrição Renal, Apoio Psicossocial, Recepção, Faturamento APAC, Qualidade/NSP e T.I./LGPD.' },
        { type: 'Branding e Logomarca Oficial', text: 'Integração visual da logomarca da clínica no topo do Portal Mobile do Colaborador, no Certificado Digital (em tela e no PDF vetorial) e no Dossiê da Vigilância Sanitária.' },
        { type: 'Sincronização 1-Clique no Firestore', text: 'Novo botão Sincronizar na barra de ferramentas do RH e auto-seed inteligente que carrega e atualiza todos os 15 treinamentos no banco de dados automaticamente.' }
      ]
    },
    {
      version: 'v4.9.78',
      date: '16/09/2026',
      title: 'Nex-Ai CLINIC — Módulo SESMT Portátil para Celular e Tablet, Assinatura Digital Touch & Atalhos em Campo (.SESMT)',
      description: 'Transformação completa do módulo de Segurança do Trabalho (.SESMT) para suporte nativo em smartphones e tablets sem alterar a densidade do computador: visualização híbrida adaptativa com cartões táteis, canvas de assinatura digital touch/caneta para campo (preservando campos digitados), atalhos "Tudo Conforme" individuais e globais, e conformidade rigorosa com o padrão de 1 palavra e cabeçalho oficial.',
      changes: [
        { type: 'Modo Híbrido Cartões & Tabela', text: 'Detecção inteligente de tamanho de tela com abertura em cartões de toque otimizados (44px) no celular/tablet e tabela clássica no computador, contando com alternador de visualização rápido em todas as telas.' },
        { type: 'Assinatura Digital Touch em Campo', text: 'Inclusão de componente canvas com suporte a toque e caneta digital (PointerEvents) para colher assinaturas diretamente na tela do dispositivo portátil durante inspeções, mantendo também os campos de digitação textual.' },
        { type: 'Atalhos Ágeis "Tudo Conforme"', text: 'Botões rápidos individuais e globais para marcar extintores, hidrantes e checklists como regulares em lote, além de pílulas táteis de 2 e 3 estados substituindo menus suspensos em dispositivos móveis.' },
        { type: 'Histórico & Visualização de Assinaturas', text: 'Exibição da assinatura digital colhida no modal de detalhes da inspeção no histórico, permitindo auditorias e conferências em tempo real.' },
        { type: 'Cabeçalho Oficial & UI/UX (1 Palavra)', text: 'Adoção do componente oficial ModuleHeader (.SESMT) com ícone de escudo temático, gradiente ciano e higienização de rótulos e cabeçalhos conforme as regras do projeto.' },
        { type: 'Manual do SESMT em moduleGuidesData.js', text: 'Documentação oficial completa com recursos, tutoriais de campo e FAQ do módulo SESMT acessível diretamente no botão de manual.' }
      ]
    },
    {
      version: 'v4.9.77-hotfix',
      date: '17/09/2026',
      title: 'Nex-Ai CLINIC — Correção de Inicialização da Tela Principal (Hotfix ReferenceError)',
      description: 'Correção de erro crítico na ordem de inicialização de variáveis de roteamento público no arquivo raiz App.jsx (Temporal Dead Zone), restaurando o carregamento imediato da tela principal e módulos do sistema.',
      changes: [
        { type: 'Hotfix de Roteamento', text: 'Reordenada a declaração das constantes de rota (pathname e hash) antes da extração de parâmetros de treinamento e certificado, eliminando ReferenceError e restabelecendo o fluxo normal da aplicação.' }
      ]
    },
    {
      version: 'v4.9.77',
      date: '17/09/2026',
      title: 'Nex-Ai CLINIC — Gestão de Treinamentos (.HR), Avaliação de Eficácia (Pré/Pós-teste), Certificados com QR Code & Dossiê VISA',
      description: 'Implementação do sistema integrado de Gestão de Treinamentos e Educação Continuada no módulo de Recursos Humanos (.HR): portal público do colaborador responsivo para smartphones com validação por CPF, questionários pré e pós-treinamento para comprovação científica de eficácia (RDC 63/2011 e NR-32), emissão instantânea de certificado digital com QR Code de autenticidade, gerador de Dossiê para a Vigilância Sanitária em PDF e matriz de reciclagem periódica.',
      changes: [
        { type: 'Aba Treinamentos no NexaHR', text: 'Nova aba dedicada no módulo de RH com catálogo de cursos, auditoria de participações, matriz de reciclagem e KPIs de eficácia (+%), aprovação e vencimentos.' },
        { type: 'Portal do Colaborador (Mobile)', text: 'Portal web público leve e responsivo acessível via link e QR Code, com identificação imediata por CPF na base do RH, sem necessidade de login corporativo.' },
        { type: 'Avaliação de Eficácia (Pré e Pós-teste)', text: 'Mecanismo com questionário diagnóstico prévio e avaliação de fixação pós-conteúdo, calculando automaticamente o ganho de eficácia (+%) do treinamento.' },
        { type: 'Tempo Mínimo de Estudo Obrigatório', text: 'Cronômetro regressivo com trava inteligente no conteúdo que exige a permanência mínima do colaborador antes de liberar o pós-teste.' },
        { type: 'Certificação Digital com QR Code', text: 'Geração de certificado em alta resolução para download em PDF e impressão direta, contendo QR Code exclusivo para validação pública de autenticidade no sistema.' },
        { type: 'Validador Público de Autenticidade', text: 'Página oficial de validação de certificados aberta ao escanear o QR Code, confirmando os dados do titular e a autenticidade do registro sanitário.' },
        { type: 'Dossiê Vigilância Sanitária (PDF)', text: 'Emissão em 1 clique de relatório consolidado para fiscalizações municipais (ANVISA / VISA), reunindo ementa, lista de presença com CPFs, notas e ganho de eficácia com campo para visto do fiscal.' },
        { type: 'Modelos Prontos Hospitalares', text: 'Catálogo de templates com conteúdo completo e questões prontas de NR-32, PGRSS, Higienização das Mãos, Atendimento Humanizado e LGPD.' },
        { type: 'Manuais Atualizados', text: 'Atualização da documentação do módulo de RH em moduleGuidesData.js com instruções para criação de cursos, realização pelo colaborador e emissão do Dossiê VISA.' }
      ]
    },
    {
      version: 'v4.9.76',
      date: '16/09/2026',
      title: 'Nex-Ai CLINIC — Padronização Oficial de Design (.CLINIC), Central de Relatórios Especializados & 5 KPI Cards',
      description: 'Aplicação integral do design system oficial no módulo Nex-Ai.CLINIC: adoção do componente padronizado ModuleHeader com identificação .CLINIC e atalhos rápidos, faixa moderna com 5 KPI Cards interativos (Pacientes, Prescrições, Sessões Hoje, Evoluções e Farmácia), criação da Central de Relatórios Clínicos Especializados (ClinicalReportsModal) com 12 relatórios analíticos, filtros dinâmicos e exportação em Excel (.xlsx) e PDF, remoção da duplicação do seletor de unidade e higienização rigorosa de rótulos.',
      changes: [
        { type: 'Cabeçalho Oficial (.CLINIC)', text: 'Implementação do componente oficial ModuleHeader no ClinicalPanel com ícone HeartPulse, gradiente roxo (#8b5cf6 / #7c3aed), ponto de destaque colorido e botões contextuais Copiloto e Relatórios.' },
        { type: 'Eliminação de Redundância de Unidade', text: 'Remoção do UnitSelector duplicado no interior do módulo clínico, mantendo a responsabilidade única e centralizada na Navbar superior global.' },
        { type: 'Faixa de Indicadores (5 KPI Cards)', text: 'Adicionada linha moderna de indicadores com Pacientes Ativos, Prescrições Vigentes, Sessões do Dia (realizadas/previstas), Evoluções Multiprofissionais e Farmacoterapia com navegação rápida em 1 clique.' },
        { type: 'Nova Central de Relatórios Clínicos', text: 'Criação do componente ClinicalReportsModal com 12 relatórios nefrológicos analíticos (Censo Geral, Acessos Vasculares, Prescrições, Acompanhamento Horário, Taxa de UF >13 mL/kg/h, Metas SBN, Anemia, Metabolismo Ósseo DMO, Validade APAC, Farmacoterapia, Evoluções e Mural de Ocorrências) com exportação em Excel (.xlsx) e PDF.' },
        { type: 'Roteamento Global de Relatórios', text: 'Conexão do botão [Relatórios] da Navbar superior ao painel clínico através do repasse de isReportsOpen e setIsReportsOpen no App.jsx.' },
        { type: 'Higienização de Rótulos (1 Palavra)', text: 'Remoção de termos duplos e barras nos formulários clínicos (Máquina, Peso Inicial, Peso Final, Perda, Conduta, Capilar, Duração, Fluxo QB, Dialisato QD, Heparina, Peso Seco, Evolução, Evento).' },
        { type: 'Manuais Atualizados', text: 'Limpeza de chave duplicada e atualização detalhada da documentação oficial do módulo clínico em moduleGuidesData.js com Recursos, Tutorial e FAQ de Dúvidas.' }
      ]
    },
    {
      version: 'v4.9.75',
      date: '11/09/2026',
      title: 'Nex-Ai CLINIC — 3 Modos de Visualização (.SERVICE), Exclusão de Equipamentos & Auto Ordenação por Colunas',
      description: 'Expansão de recursos no módulo de Manutenção e Engenharia Clínica (.SERVICE): adição de 3 modos de visualização (Compacta, Normal e Cards) com persistência local nas abas de Ordens e Equipamentos, recurso seguro para exclusão de equipamentos com diálogo protetivo e auto ordenação com setas interativas (crescente/decrescente) ao clicar no cabeçalho de qualquer coluna em todas as tabelas do módulo.',
      changes: [
        { type: '3 Modos de Visualização', text: 'Adicionado seletor de visualização (Compacta, Normal e Cards) nas abas Ordens e Equipamentos com memorização automática no localStorage, além de visão condensada de alta densidade.' },
        { type: 'Exclusão Segura de Equipamentos', text: 'Implementada funcionalidade para exclusão permanente de qualquer ativo ou máquina do parque tecnológico, disponível via botão de lixeira na tabela/card e no modal de edição, com confirmação protetiva e exclusão atômica no banco de dados.' },
        { type: 'Auto Ordenação por Colunas', text: 'Implementada ordenação dinâmica interativa em todas as abas tabulares do módulo (Ordens, Equipamentos, Calendário Preventivo e Chamados T.I.), com setas indicativas de direção (ascendente/descendente) em cada cabeçalho de coluna.' },
        { type: 'Conformidade Rigorosa de UI/UX (1 Palavra)', text: 'Sanitização ativa de termos e rótulos duplos no módulo de Manutenção (Laudo, Imprimir, Gerar PDF, Editar OS, SLA, Atender), respeitando as diretrizes institucionais do sistema.' },
        { type: 'Manuais Atualizados', text: 'Atualização completa da documentação do módulo de Manutenção em moduleGuidesData.js com instruções para alternância de visualizações, exclusão e ordenação de colunas.' }
      ]
    },
    {
      version: 'v4.9.74',
      date: '11/09/2026',
      title: 'Nex-Ai CLINIC — Impressão de QR Code de Equipamentos em Folha Única (.SERVICE) & Prevenção de Quebras de Página',
      description: 'Ajuste e calibração milimétrica do motor de impressão de QR Code e etiquetas patrimoniais de equipamentos no módulo de Manutenção (.SERVICE). Eliminação definitiva do corte de layout e da geração de segunda folha de impressão através de regras CSS rígidas anti-overflow (@page auto, break-after: avoid), redimensionamento proporcional do cartão e barra de controle com sinalizador de folha única.',
      changes: [
        { type: 'Impressão em Folha Única', text: 'Calibração das regras CSS de impressão (@page, page-break-after: avoid, overflow: hidden) garantindo que a etiqueta patrimonial com QR Code seja impressa estritamente em uma única página A4 ou etiqueta térmica, eliminando a 2ª folha em branco ou cortada.' },
        { type: 'Layout Compacto & Proporcional', text: 'Ajuste da largura máxima do card patrimonial para 300px e do QR Code para 125x125px com tipografia nítida, preservando escaneabilidade instantânea com menor altura vertical (~60mm).' },
        { type: 'Barra de Ações na Impressão', text: 'Nova barra superior na janela de impressão com botões Imprimir e Fechar, além de badge informativo "Folha Única" orientando o operador.' },
        { type: 'Impressão em Lote Calibrada', text: 'Compactação das etiquetas em grade na impressão em lote (QR 82px, gap 6px), permitindo acomodar todos os equipamentos sem extrapolar a margem da folha A4.' },
        { type: 'Manuais Atualizados', text: 'Atualização do manual de Manutenção em moduleGuidesData.js documentando a impressão calibrada e as orientações para folha única.' }
      ]
    },
    {
      version: 'v4.9.73',
      date: '11/09/2026',
      title: 'Nex-Ai CLINIC — Prevenção Ativa Anti-Duplicidade de Notas e Boletos no Estoque (.STOCK) & Gestão Dinâmica de Itens',
      description: 'Implementação de sistema robusto de validação preventiva contra duplicidade de notas fiscais (por Chave de Acesso ou Número da NF + Fornecedor/CNPJ) e boletos bancários (por linha digitável em Contas a Pagar e parcelas), tanto em importações por arquivo (XML/PDF) quanto em lançamentos manuais. Adição de gerenciamento dinâmico de itens na entrada manual de produtos e novo indicador visual de status de boleto no histórico.',
      changes: [
        { type: 'Bloqueio Anti-Duplicidade de Notas', text: 'Validação preventiva automática que impede e alerta sobre entrada repetida da mesma nota fiscal por Chave de Acesso (44 dígitos) ou Número da NF + Fornecedor/CNPJ, exibindo banner de alerta com dados do registro original e botão de visualização direta.' },
        { type: 'Prevenção Anti-Duplicidade de Boletos', text: 'Detecção em tempo real de boletos bancários duplicados através da conferência da linha digitável contra os lançamentos de Contas a Pagar e duplicatas da mesma nota, impedindo o avanço até a regularização.' },
        { type: 'Dupla Validação Atômica no Commit', text: 'Verificação redundante no banco de dados imediatamente antes da gravação final no Firestore, garantindo blindagem mesmo em casos de concorrência ou múltiplos usuários.' },
        { type: 'Adição Dinâmica de Itens na Entrada Manual', text: 'Novo recurso na Etapa 4 da entrada manual de produtos permitindo adicionar (+ Item), editar descrição/quantidade/preço e remover insumos diretamente na grade.' },
        { type: 'Badge Visual de Boleto no Histórico', text: 'Nova coluna Boleto na tabela de notas arquivadas com sinalização verde (Boleto anexado) ou cinza (Pendente), facilitando a auditoria contábil.' },
        { type: 'Padronização Rigorosa de Rótulos (1 Palavra)', text: 'Sanitização ativa de botões e etiquetas no fluxo de entrada do estoque, garantindo termos concisos (Nota, Fornecedor, Financeiro, Itens, Revisar, Confirmar).' },
        { type: 'Manuais Atualizados', text: 'Atualização completa do manual do módulo de Estoque em moduleGuidesData.js com os fluxos de proteção contra duplicidade e gestão de insumos.' }
      ]
    },
    {
      version: 'v4.9.71',
      date: '10/09/2026',
      title: 'Nex-Ai CLINIC — Central de Relatórios de Manutenção (.SERVICE), Exportação Excel, Fast-Close de OS & Otimização Visual',
      description: 'Implementação da nova Central de Relatórios de Manutenção & T.I. com 12 relatórios técnicos e indicadores (MTBF/MTTR), padronização oficial do cabeçalho com ModuleHeader (.SERVICE), exportação de ordens e equipamentos em Excel (.xlsx), conclusão rápida de OS (Fast-Close), impressão de etiquetas QR Code em lote e remoção de botões locais de relatórios nos módulos Recepção e Estoque.',
      changes: [
        { type: 'Central de Relatórios Manutenção (.SERVICE)', text: 'Criação do componente MaintenanceReportsModal com 12 relatórios especializados cobrindo Censo de Ativos, Hemodiálise & Osmose, T.I., Preventivas, Calibração, Histórico de Intervenções, Custos e SLA com exportação em PDF e Excel.' },
        { type: 'Padronização de Cabeçalho (.SERVICE)', text: 'Adoção do componente oficial ModuleHeader no MaintenancePanel com identificação .SERVICE, gradiente ciano (#0891b2 / #0e7490), botão direto + Nova OS e + Equipamento.' },
        { type: 'Exportação Direta para Excel (.xlsx)', text: 'Adicionado botão Exportar na barra de ferramentas do módulo de manutenção permitindo download instantâneo de todas as ordens de serviço e ativos em formato de planilha.' },
        { type: 'Conclusão Rápida de OS (Fast-Close)', text: 'Novo botão de ação direta (ícone verde de check) nas tabelas e cards permitindo finalizar ordens de serviço em 1 clique com registro enxuto de laudo técnico.' },
        { type: 'Impressão de QR Code em Lote', text: 'Funcionalidade para geração e impressão em lote de etiquetas adesivas padronizadas com QR Code para todos os equipamentos do setor.' },
        { type: 'Alerta Preventivo de Hemodiálise & Osmose', text: 'Banner em tempo real no topo do módulo alertando a equipe técnica sobre máquinas de diálise ou sistema de tratamento de água inoperantes.' },
        { type: 'Limpeza de Botões Locais de Relatórios', text: 'Remoção dos botões de relatórios redundantes na linha do título dos módulos Recepção (.RECEPTION) e Estoque (.STOCK), preservando o botão global da Navbar.' },
        { type: 'Manuais Atualizados', text: 'Documentação completa dos 12 novos relatórios, filtros rápidos por pílulas e ações operacionais no arquivo moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.9.69',
      date: '10/09/2026',
      title: 'Nex-Ai CLINIC — Centrais de Relatórios (.MED & .RECEPTION), Padronização .STOCK & Limpeza Visual',
      description: 'Implementação de centrais especializadas de relatórios para os módulos Médica (.MED) e Recepção (.RECEPTION), padronização oficial do cabeçalho de Estoque (.STOCK) com ModuleHeader, remoção do botão de TV redundante na recepção e limpeza das contagens nas abas de relatórios.',
      changes: [
        { type: 'Limpeza de Abas e Contagens', text: 'Remoção de contagens estáticas e números entre parênteses nas abas de relatórios assistenciais e de estoque, preservando a numeração ordinal em cada relatório individual.' },
        { type: 'Central de Relatórios Médica (.MED)', text: 'Criação do componente MedicalReportsModal com 12 relatórios clínicos, escalas de plantão, extratos de honorários e produção médica com exportação em PDF e Excel.' },
        { type: 'Central de Relatórios da Recepção (.RECEPTION)', text: 'Criação do componente ReceptionReportsModal com 12 relatórios cobrindo pacientes, nefrologia, logística de transporte e ronda médica com filtros dinâmicos.' },
        { type: 'Padronização do Cabeçalho .STOCK', text: 'Adoção do componente oficial ModuleHeader no Estoque com gradiente âmbar (#f59e0b / #d97706), botão Insumo, atalho Relatórios e abas operacionais limpas.' },
        { type: 'Remoção do Botão TV na Recepção', text: 'Retirada do atalho TV no cabeçalho do módulo .reception, centralizando a exibição de painel de chamada na Agenda.' },
        { type: 'Manuais Atualizados', text: 'Atualização de moduleGuidesData.js nos módulos Assistência, Médica e Recepção com os novos recursos e instruções operacionais.' }
      ]
    },
    {
      version: 'v4.9.68',
      date: '09/09/2026',
      title: 'Nex-Ai CLINIC — Correção Crítica de Referência de Unidade (useUnit) & Sanitização Global',
      description: 'Restauração da importação do hook useUnit nos módulos Assist (.ASSIST) e Médica (.MED) solucionando o erro em tempo de execução capturado pelo ErrorBoundary, com desestruturação de activeUnit no estoque e correção de referências de acompanhamento clínico e dados.',
      changes: [
        { type: 'Correção useUnit no Assist e Med', text: 'Restauração da importação de useUnit a partir de UnitContext em MedicalPanel.jsx e AssistPanel.jsx após padronização com ModuleHeader.' },
        { type: 'Desestruturação activeUnit no Estoque', text: 'Inclusão de activeUnit na desestruturação de useUnit em useStockLogic.jsx, garantindo integridade no salvamento de fornecedores.' },
        { type: 'Acompanhamento Clínico de Sessão', text: 'Correção do manipulador handleOpenSessionLog em ClinicalPanel.jsx para abertura sem erros do registro de diálise.' },
        { type: 'Importação Financeira Betim', text: 'Restauração da importação de import_2026.json no FinancePanel.jsx para conciliação bancária.' },
        { type: 'Sanitização de Usuários no AuthService', text: 'Adição de deleteDoc na importação dinâmica de Firestore para suporte à rotina de limpeza de cadastros duplicados.' }
      ]
    },
    {
      version: 'v4.9.66',
      date: '08/09/2026',
      title: 'Nex-Ai CLINIC — Padrão Ouro de Topo (ModuleHeader), Desduplicação de Marca & Alinhamento Visual',
      description: 'Padronização oficial da arquitetura de topo de módulos: criação do componente reutilizável ModuleHeader com ponto de destaque e ícone temático, limpeza do branding global na barra superior, desduplicação do seletor de Unidade e eliminação do espaçamento em branco excedente nos módulos Assist e Med.',
      changes: [
        { type: 'Componente Oficial ModuleHeader', text: 'Criação do componente centralizado ModuleHeader.jsx com tipografia moderna, ponto colorido (.RECEPTION, .ASSIST, .MED), gradientes temáticos e área de ações contextuais de tela.' },
        { type: 'Branding Global Limpo na Navbar', text: 'Remoção de badges redundantes ao lado do logotipo Nex-Ai, conferindo visual limpo e padrão visual enterprise.' },
        { type: 'Desduplicação da Unidade', text: 'Centralização do seletor de Unidade exclusivamente na Navbar superior direita, eliminando duplicações visuais nos cabeçalhos dos módulos.' },
        { type: 'Correção de Espaçamento no Assist e Med', text: 'Normalização dos containers de página eliminando o padding duplo interno que causava vão em branco indesejado no topo.' },
        { type: 'Diretrizes Documentadas', text: 'Criação da regra oficial .agents/rules/standard-header-ui.md e atualização das diretrizes do projeto em .agents/AGENTS.md.' }
      ]
    },
    {
      version: 'v4.9.62',
      date: '06/09/2026',
      title: 'Nex-Ai CLINIC — Tratamentos, Tipo de Paciente, Gestão de Esquemas no Config & Exportação Excel',
      description: 'Inclusão de modalidades de tratamento (CAPD, HD, APD, DPI, TTO Con., TX-Renal, Doador, Óbito, Inativos) e tipo de paciente (Crônico, Agudo, Trânsito) no cadastro e filtros da Recepção, nova aba Esquemas no módulo Config para gestão completa de frequências de diálise, memorização automática do modo de visão no navegador e botão de exportação rápida para Excel (.xlsx).',
      changes: [
        { type: 'Tratamentos (9 Opções)', text: 'Cadastro e filtro de pacientes por modalidade dialítica com 9 opções: CAPD, HD, APD, DPI, TTO Con., TX-Renal, Doador, Óbito e Inativos, com badges coloridos nas visões Compacta, Normal e Cards.' },
        { type: 'Tipo de Paciente', text: 'Opções Crônico, Agudo e Trânsito disponíveis para seleção na admissão/edição e no seletor de filtros da recepção.' },
        { type: 'Gestão de Esquemas no Config', text: 'Nova aba "Esquemas" no Nex-Ai.CONFIG com cadastro, edição, dias da semana interativos, cálculo de frequência semanal, ordenação e ativação/desativação sincronizados no Firestore.' },
        { type: 'Exportação Rápida Excel (.xlsx)', text: 'Botão "Exportar" na barra superior que baixa instantaneamente a listagem de pacientes filtrados em formato Excel estruturado.' },
        { type: 'Memorização de Preferência', text: 'Persistência automática do modo de visualização de pacientes (Compacto, Normal ou Cards) no armazenamento local do navegador (localStorage).' },
        { type: 'Rótulos Concisos & Manuais', text: 'Conformidade rigorosa com padrão de rótulo único de 1 palavra e atualização integral dos manuais dos módulos Recepção e Config.' }
      ]
    },
    {
      version: 'v4.9.61',
      date: '06/09/2026',
      title: 'Nex-Ai.RECEPTION — Design NexAiBrand, 3 Formas de Visualização (Compacto, Normal, Cards) & Filtro por Status',
      description: 'Padronização visual do título oficial do módulo com o componente NexAiBrand e ícone em gradiente teal, criação de 3 modos de visualização rápida de pacientes (Compacto padrão, Normal tabular e Cards responsivos), novo filtro avançado por status com pílulas interativas e contadores em tempo real, alinhamento dos filtros na barra superior e remoção do indicador obsoleto de APACs.',
      changes: [
        { type: 'Branding NexAiBrand Oficial', text: 'Aplicação da tipografia e degradê oficial do sistema no título do módulo com o componente NexAiBrand e badge .RECEPTION, acompanhado de ícone estilizado em gradiente teal.' },
        { type: '3 Formas de Visualização', text: 'Inclusão do seletor Visão com 3 modos: Compacto (padrão de alta densidade hospitalar com linhas finas para máxima visualização), Normal (tabular espaçada tradicional) e Cards (grade responsiva com crachás visuais e ações).' },
        { type: 'Filtro por Status & Pílulas', text: 'Filtro duplo por situação clínica através de menu suspenso e barra de pílulas rápidas com contadores em tempo real (Todos, Ativo, Suspenso, Em Trânsito, Transplantado e Óbito).' },
        { type: 'Alinhamento da Barra de Filtros', text: 'Padronização de rótulos superiores alinhados (Paciente, Turno, Sala, Status, Visão e Admissão) com rigoroso padrão de termo único.' },
        { type: 'Remoção do Card de APACs', text: 'Retirada do indicador obsoleto de APACs dos KPIs superiores, consolidando o topo em 3 cartões diretos e limpos (Pacientes, Ativos com filtro interativo e Ronda Médica).' }
      ]
    },
    {
      version: 'v4.9.60',
      date: '06/09/2026',
      title: 'Nex-Ai.RECEPTION — Busca no Padrão Assist, Nova Ronda Médica Completa & Unificação na Escala',
      description: 'Padronização da busca de pacientes com dropdown flutuante idêntico ao Assist, nova central completa de auditoria presencial de ronda médica com seletor de data e ações rápidas, e unificação das antigas abas Presença e Poltronas na Escala do módulo Assist.',
      changes: [
        { type: 'Busca de Paciente (Estilo Assist)', text: 'Campo com rótulo "Paciente:", digitação em maiúsculas, dropdown flutuante com nome, CPF, salão e turno, com fechamento suave ao clicar no paciente ou fora do campo.' },
        { type: 'Nova Central de Ronda Médica', text: 'Auditoria presencial de nefrologistas com seletor de data (navegação e "Hoje"), filtros por setor/turno, 6 KPIs em linha e ações rápidas de 1 clique (✓ Presente, ⚠ Atraso, 🔄 Troca, ✕ Falta).' },
        { type: 'Modal de Registro de Ronda', text: 'Modal para cadastro ou edição de presenças médicas sincronizado em tempo real com a coleção medical_schedules e o módulo Nex-Ai.MED.' },
        { type: 'Unificação Presença & Poltronas', text: 'Remoção das abas legadas Presença e Poltronas da Recepção, centralizando o controle operacional na aba Escala do Nex-Ai.ASSIST.' },
        { type: 'Manual do Módulo Atualizado', text: 'Atualização das seções de recursos, tutoriais e dúvidas na base de conhecimento oficial do módulo de Recepção.' }
      ]
    },
    {
      version: 'v4.9.59',
      date: '06/09/2026',
      title: 'Nex-Ai.ASSIST — Espaçamento Padrão no Modal de Escala, 7 KPIs em Linha Única & 4 Novos Relatórios',
      description: 'Refinamento de layout no modal de edição de parâmetros da escala com espaçamento padrão respirável nas laterais, alinhamento unificado dos 7 cartões indicadores em linha única e criação de 4 relatórios especializados de escala e heparina no catálogo central de relatórios.',
      changes: [
        { type: 'Espaçamento Padrão no Modal', text: 'Correção do espaçamento lateral do formulário de edição de escala com padding ergonômico padrão de 1.75rem, eliminando o aspecto apertado.' },
        { type: '7 Indicadores em Linha Única', text: 'Redimensionamento dos indicadores operacionais da escala em grade de 7 colunas perfeitamente ajustadas em uma linha horizontal sem quebras.' },
        { type: '4 Novos Relatórios de Escala & Heparina', text: 'Criação dos relatórios Mapa de Heparina do Turno (com checagem da enfermagem), Censo de Anticoagulação, Mapa Operacional do Posto e Grade Consolidada no botão de Relatórios.' },
        { type: 'Remoção de Botões Redundantes', text: 'Retirada dos botões Heparina e Imprimir da barra da escala, centralizando todas as emissões documentais no catálogo oficial.' },
        { type: 'Rótulos Concisos & Manuais', text: 'Padronização de termos diretos (Isolamento) e atualização das seções de tutoriais e dúvidas na base de conhecimento do módulo.' }
      ]
    },
    {
      version: 'v4.9.58',
      date: '06/09/2026',
      title: 'Nex-Ai.ASSIST — Escala Interativa Clicável, Gestão de Heparina & Carga CSV Salão 02',
      description: 'Evolução da escala de diálise com cards de pacientes clicáveis e interativos para edição ágil de Acesso Vascular, Agulha e Heparina com sincronização no cadastro geral, badge de heparina ao lado do acesso vascular, KPI totalizador, folha de heparina impressa e carga dos dados operacionais do Salão 02 via planilhas CSV.',
      changes: [
        { type: 'Escala Clicável & Edição Ágil', text: 'Cards de pacientes na escala agora são clicáveis com modal de edição de parâmetros (Acesso, Agulha, Heparina e Isolamento) e sincronização imediata no cadastro do paciente.' },
        { type: 'Badge de Heparina', text: 'Selo visual com dose de heparina exibido diretamente no card do paciente ao lado do acesso vascular para checagem rápida da enfermagem.' },
        { type: 'KPI & Folha de Heparina', text: 'Novo indicador métrico de heparina no topo da escala e modal com botão de impressão de tabela de checagem da enfermagem do turno.' },
        { type: 'Campos no Cadastro Geral', text: 'Inclusão dos campos de Heparina e Agulha nos módulos de Pacientes e Recepção com conformidade de termos únicos.' },
        { type: 'Carga CSV Salão 02', text: 'Sincronização integral das planilhas 1.CSV, 2.CSV e 3.CSV para os turnos 1º e 2º SQS e 1º TQS do Salão 02.' }
      ]
    },
    {
      version: 'v4.9.57',
      date: '05/09/2026',
      title: 'Nex-Ai.MED — Modal Recorrente com Rodapé Fixo, Branding Oficial & Desconexão de Envio de E-mail',
      description: 'Aprimoramento da usabilidade e alinhamento do módulo Gestão Médica (Nex-Ai.MED): correção estrutural no modal de escala recorrente eliminando a necessidade de diminuir o zoom do navegador para salvar, aplicação do novo branding oficial com gradiente Antigravity IDE e remoção definitiva da tela/card de envio de produção por e-mail e suas conexões.',
      changes: [
        { type: 'Modal Recorrente Responsivo', text: 'Restruturação arquitetural do modal com cabeçalho fixo, corpo rolável independente e rodapé sticky com botões Cancelar e Salvar permanentemente visíveis em qualquer resolução sem ajuste de zoom.' },
        { type: 'Branding Oficial Nex-Ai.MED', text: 'Aplicação da identidade Nex-Ai com gradiente Antigravity IDE no título do módulo, no demonstrativo mensal impresso e nos e-mails de solicitação de trocas.' },
        { type: 'Remoção de Envio de E-mail', text: 'Eliminação definitiva do card e telas de envio de produção mensal por e-mail e desconexão completa das abas Produção e Meus Plantões.' },
        { type: 'Padrão Rigoroso de Rótulos', text: 'Adesão estrita ao padrão de 1 palavra nos campos e botões do formulário de escala (Data, Mês, Dias, Setor, Turno, Médico, Titular, Observação, Cancelar e Salvar).' }
      ]
    },
    {
      version: 'v4.9.56',
      date: '05/09/2026',
      title: 'Organização da Raiz do Projeto — Centralização de Documentos, Escalas e Planilhas em docs/',
      description: 'Higienização e estruturação da arquitetura de pastas do repositório: realocação da pasta "Escalas de Pacientes" e de todos os arquivos de dados (.pdf e .csv) da raiz diretamente para o diretório docs/, com sincronização de caminhos em scripts e controle de versão via Git.',
      changes: [
        { type: 'Escalas de Pacientes em docs/', text: 'Transferência da pasta de escalas operacionais dos salões e turnos de hemodiálise para docs/Escalas de Pacientes/.' },
        { type: 'Centralização de Arquivos .pdf e .csv', text: 'Movimentação de comprovantes bancários, apresentações institucionais e planilhas de carga para docs/.' },
        { type: 'Atualização de Scripts', text: 'Ajuste no script de sincronização de profissionais (sync_doctors_csv.mjs) para ler a base a partir de docs/prodissionais.CSV.' },
        { type: 'Sincronização Multi-Ambiente', text: 'Commit e push estruturado para o GitHub garantindo a replicação automática da organização em todos os computadores que clonarem ou puxarem o projeto.' }
      ]
    },
    {
      version: 'v4.9.55',
      date: '05/09/2026',
      title: 'Nex-Ai.ASSIST — Modernização do Agendamento Cirúrgico, KPIs Clínicos & Refinamento de Interface',
      description: 'Evolução profunda do agendamento de cirurgias vasculares no Nex-Ai.ASSIST: abandono do layout estático inspirado em cópia de PDF por um hub interativo moderno com cards clínicos ricos, painel de métricas KPI em tempo real, alternância entre visualizações Cards/Linhas, atualização do título do módulo com o gradiente oficial Nex-Ai.ASSIST e remoção de botões redundantes.',
      changes: [
        { type: 'Modernização de Cirurgias', text: 'Redesign completo da aba Cirurgias: transição de tabela rígida de papel para cards clínicos elegantes com time chips, badges coloridos por procedimento e ações rápidas de 1 clique.' },
        { type: 'Painel KPI no Topo', text: '5 cartões de métricas dinâmicas computadas em tempo real: Total Agendadas, Fístulas (FAV), Cateteres (Permcath/CDL), Urgências e Concluídas/Realizadas.' },
        { type: 'Visão Cards & Linhas', text: 'Seletor na visão semanal permitindo alternar entre Cartões Interativos e Tabela Hospitalar Moderna com cabeçalhos diretos.' },
        { type: 'Branding Nex-Ai.ASSIST', text: 'Atualização do título principal do painel assistencial com o componente NexAiBrand e gradiente prismático Antigravity IDE.' },
        { type: 'Higienização de Header', text: 'Remoção do botão redundante Relatórios ao lado de Comunicado, mantendo o acesso centralizado na barra superior.' },
        { type: 'Padrão Rigoroso de UI', text: 'Adesão estrita ao padrão de rótulos de 1 palavra em todos os seletores, botões, modais e cabeçalhos.' }
      ]
    },
    {
      version: 'v4.9.54',
      date: '05/09/2026',
      title: 'Rebranding Global — Nex-Ai CLINIC (AI-Powered Healthcare Ecosystem)',
      description: 'Transição histórica de marca e identidade visual para Nex-Ai CLINIC: introdução da tipografia futurista com "Ai" em gradiente prismático inspirado no Antigravity IDE, ícone holográfico vetorial, remoção do botão de TV da tela pública de login, atalho direto de TV no portal de Recepção e harmonização dos 15 módulos operacionais sob a taxonomia Nex-Ai.*.',
      changes: [
        { type: 'Identidade Nex-Ai CLINIC', text: 'Evolução da marca institucional com símbolo prismático vetorial e partículas "Ai" estilizadas com o gradiente cósmico do Antigravity IDE (Ciano, Azul, Púrpura e Magenta).' },
        { type: 'Higienização do Login', text: 'Remoção do botão de TV pública da tela de autenticação para foco exclusivo em credenciais de acesso seguro.' },
        { type: 'Atalho TV na Recepção', text: 'Inclusão de botão dedicado "TV" na barra de ferramentas do portal Recepção (Nex-Ai.RECEPTION) para abertura em 1 clique.' },
        { type: 'Harmonização de 15 Módulos', text: 'Padronização oficial dos identificadores: Nex-Ai.CLINIC, Nex-Ai.INDEX, Nex-Ai.ASSIST, Nex-Ai.MED, Nex-Ai.CARE, Nex-Ai.RECEPTION, Nex-Ai.STOCK, Nex-Ai.SERVICE, Nex-Ai.FINANCE, Nex-Ai.HR, Nex-Ai.SAFE, Nex-Ai.APAC, Nex-Ai.CAL, Nex-Ai.PROCURE e Nex-Ai.CONFIG.' },
        { type: 'Favicon & Portais Externos', text: 'Atualização do favicon SVG em alta resolução vetorial e harmonização dos portais de fornecedores, QR code de máquinas e chamadas de TV.' }
      ]
    },
    {
      version: 'v4.9.53',
      date: '05/09/2026',
      title: 'NexaASSIST — Refinamento de Remanejamento, Nomes em Caixa Alta & Pré-seleção no Comunicado',
      description: 'Correções operacionais no NexaASSIST: feedback visual imediato ao desocupar leito no remanejamento, padronização universal dos nomes dos pacientes em caixa alta (MAIÚSCULAS) e vinculação automática do paciente ao abrir comunicados a partir de seu card.',
      changes: [
        { type: 'Feedback de Desocupação', text: 'Ao clicar em Desocupar, a vaga é marcada visualmente com alerta destacado e o botão de confirmação passa a exibir Desocupar em vermelho, com opção de Desfazer.' },
        { type: 'Nomes em Caixa Alta', text: 'Todos os nomes de pacientes em cards de hemodiálise, relatórios, modais, cirurgias e comunicados foram atualizados para exibição uniforme em maiúsculas.' },
        { type: 'Pré-seleção no Comunicado', text: 'O botão Comunicado no card do paciente agora pré-carrega automaticamente o paciente, salão e turno no formulário do mural.' },
        { type: 'Padrão Rigoroso de UI', text: 'Limpeza de rótulos duplos e garantia de termos diretos de 1 palavra nos botões e formulários.' }
      ]
    },
    {
      version: 'v4.9.52',
      date: '05/09/2026',
      title: 'NexaASSIST — Central de Relatórios Assistenciais (15 Relatórios Especializados)',
      description: 'Implementação da Central de Relatórios do NexaASSIST integrada ao botão superior "Relatórios", fornecendo 15 relatórios operacionais divididos igualmente entre Escala (5), Mural (5) e Cirurgias (5), com exportação para PDF profissional, Excel (.xlsx) e impressão.',
      changes: [
        { type: '15 Relatórios Especializados', text: '5 relatórios para Escala (Ocupação, Escala Nominal, Acessos Vasculares, Máquinas e Precauções), 5 para Mural (Extrato Geral, Intercorrências, Movimentação, Transfusões e Volumetria) e 5 para Cirurgias (Mapa Geral, Cirurgião, FAV vs Cateter, Urgências/Pendências e Hospitais/ATB).' },
        { type: 'Exportação em PDF e Excel', text: 'Geração de PDF hospitalar estilizado via jsPDF-autotable com sumário estatístico e planilhas formatadas em Excel (.xlsx).' },
        { type: 'Filtros Dinâmicos', text: 'Seleção ágil por período de datas (Início/Fim) e unidade assistencial com atualização instantânea das tabelas e KPIs.' },
        { type: 'Padrão Rigoroso de UI', text: 'Rótulos estritamente diretos de 1 palavra e sigilo total de dados financeiros na interface assistencial.' }
      ]
    },
    {
      version: 'v4.9.51',
      date: '05/09/2026',
      title: 'NexaASSIST — Listagem Completa de Procedimentos Cirúrgicos & Permissões do Firestore',
      description: 'Aprimoramento da seleção de procedimentos no agendamento cirúrgico do NexaASSIST: dropdown universal com todos os procedimentos marcados como "Cirurgias" no T.I., opção de digitação manual e atualização de regras de segurança no Firestore.',
      changes: [
        { type: 'Dropdown de Procedimentos no NexaASSIST', text: 'Substituição do campo com autocompletar restritivo por um seletor dropdown abrangente com todos os procedimentos configurados com a flag Cirurgias no T.I.' },
        { type: 'Ordenação Alfabética & Sigilo de Valores', text: 'Procedimentos exibidos em ordem alfabética sem exibição de valores em R$, mantendo a interface limpa e confidencial.' },
        { type: 'Suporte a Procedimento Manual', text: 'Opção "Outro (Digitar manualmente)" para procedimentos atípicos não cadastrados no catálogo padrão.' },
        { type: 'Regras de Segurança no Firestore', text: 'Autorização das coleções clinical_procedures, surgeries e surgery_blocks no firestore.rules para sincronização em nuvem sem bloqueios.' }
      ]
    },
    {
      version: 'v4.9.50',
      date: '05/09/2026',
      title: 'NexaCONFIG — Catálogo Central de Procedimentos no T.I. & Ocultação de Valores nos Seletores',
      description: 'Implementação do cadastro centralizado de procedimentos clínicos, cirúrgicos e médicos no módulo de Administração e T.I. (NexaCONFIG), com opções de marcação de exibição por módulo, definição de valores em R$ e ocultação da exibição de valores nos seletores operacionais do sistema.',
      changes: [
        { type: 'Catálogo de Procedimentos no T.I.', text: 'Nova aba Procedimentos no NexaCONFIG com gestão centralizada de procedimentos, busca em tempo real, códigos TUSS/SUS e controle de valores.' },
        { type: 'Marcação de Visibilidade por Módulo', text: 'Caixas de seleção (checkboxes) para determinar onde cada procedimento deve aparecer: Cirurgias (NexaASSIST), Médico (NexaMED), Prontuário (NexaCLINIC) ou Faturamento (NexaAPAC).' },
        { type: 'Ocultação de Valores nos Seletores', text: 'Remoção total da exibição de valores monetários (R$) no seletor de procedimentos do NexaMED e no modal de agendamento cirúrgico do NexaASSIST, preservando a confidencialidade durante a operação.' },
        { type: 'Sincronização Bidirecional com Honorários', text: 'Sincronização automática entre o catálogo central de T.I. e a tabela de honorários do NexaMED para apuração de repasses médicos e fechamento mensal.' },
        { type: 'Filtros Rápidos por Módulo', text: 'Botões de filtro no topo da tabela de T.I. para conferir com 1 clique os procedimentos cadastrados para cada módulo do sistema.' }
      ]
    },
    {
      version: 'v4.9.47',
      date: '05/09/2026',
      title: 'NexaASSIST — Agendamento de Cirurgias Vasculares, 4 Modos de Visualização & Integração com o Mural',
      description: 'Implementação do agendamento cirúrgico para pacientes renais no módulo NexaASSIST: nova aba Cirurgias no topo, 4 modos operacionais (Semana, Mês, Dia e Compacto), categoria Cirurgias no Mural e disparo automático de comunicados clínicos a cada agendamento.',
      changes: [
        { type: 'Aba Cirurgias no NexaASSIST', text: 'Novo botão de aba ao lado do Mural com acesso direto ao agendamento de fístulas (FAV), implantes/retiradas de cateter (Permcath/CDL) e exames duplex.' },
        { type: '4 Modos de Visualização', text: 'Visualizações por Semana (fiel ao documento Mapa Cirúrgico Vascular), Mês (calendário), Dia (timeline detalhada) e Compacto (tabela de alta densidade).' },
        { type: 'Integração com o Mural', text: 'Criação da categoria Cirurgias no feed com publicação instantânea dos dados cirúrgicos, cirurgião, anestesista, hospital, ATB profilático e materiais.' },
        { type: 'Padrão do Mapa Cirúrgico', text: 'Alertas visuais para vagas de urgência ("CDL de Urgência"), pendências ("Aguardando PTFE", "Pendente Risco Cirúrgico"), bloqueio de feriados e impressão para pranchetas.' }
      ]
    },
    {
      version: 'v4.9.46',
      date: '04/09/2026',
      title: 'Escala Recorrente por Dias da Semana & Cópia Inteligente de Mês Anterior',
      description: 'Aprimoramento do módulo de Gestão Médica (NexaMED) com geração em lote de plantões recorrentes por dias da semana para nefrologistas, clonagem inteligente da escala do mês anterior com alinhamento semanal, substituição em massa de médicos e prevenção ativa de conflitos de salão.',
      changes: [
        { type: 'Escala Recorrente por Dias da Semana', text: 'Novo modo no modal "Escalar Médico" permitindo selecionar dias da semana específicos (ex: todas as segundas, ou Seg/Qua/Sex) no mês, gerando todos os plantões do período em 1 clique com prévia dinâmica de datas.' },
        { type: 'Cópia Inteligente do Mês Anterior', text: 'Novo modal "Copiar Escala" capaz de replicar toda a grade do mês anterior para o mês atual com estratégia por Dia da Semana (1ª Seg ➔ 1ª Seg) ou Dia do Mês, seleção de setores e sobrescrita configurável.' },
        { type: 'Substituição Médica em Massa na Cópia', text: 'Tabela de remapeamento no modal de cópia permitindo substituir nefrologistas do mês anterior por novos colegas para assumir toda a carga horária copiada com facilidade.' },
        { type: 'Detecção Ativa de Conflitos de Salão', text: 'Checagem cruzada que alerta visualmente no cabeçalho e destaca em vermelho na matriz qualquer nefrologista escalado simultaneamente em mais de um salão na mesma data e turno.' },
        { type: 'Padronização Rigorosa de Rótulos (Boy Scout)', text: 'Adequação dos rótulos do modal de escala para termos diretos e concisos (Troca, Titular, Salão, Turno, Médico, Destino, Método).' }
      ]
    },
    {
      version: 'v4.9.45',
      date: '04/09/2026',
      title: 'Compatibilidade Universal Smart TV & Samsung Internet para Painel da Sala de Espera',
      description: 'Resolução completa de compatibilidade com Smart TVs Samsung (Tizen OS / Samsung Internet) e navegadores legados, empacotamento com polyfills ES5/SystemJS, roteamento simplificado por URL curta (/tv), detecção por QR Code e regras públicas de tempo real no Firestore.',
      changes: [
        { type: 'Suporte a Smart TVs Legadas (@vitejs/plugin-legacy)', text: 'Configuração do Vite com geração de bundle legado (SystemJS e polyfills para navegadores Chromium 56-85 presentes no Tizen OS da Samsung), eliminando erros de sintaxe fatal como Optional Chaining (?.) e Nullish Coalescing (??).' },
        { type: 'Roteamento Universal por URL Curta (/tv)', text: 'Detecção aprimorada e universal do painel nas rotas /tv, /tv/betim, /tv/taguatinga e #tv, permitindo abrir o painel na TV digitando um endereço simples sem query parameters complexos.' },
        { type: 'Regras de Segurança Públicas no Firestore', text: 'Atualização do firestore.rules para permitir leitura sem autenticação das coleções patient_calls, tv_educational_tips e tenant_settings, permitindo que Smart TVs em salas de espera operem sem necessidade de login.' },
        { type: 'Desbloqueio de Áudio por Controle Remoto', text: 'Adição de listener global para qualquer tecla do controle remoto da TV (keydown/click/touch) para autorizar e desbloquear o sintetizador de voz e o chime sonoro hospitalar.' },
        { type: 'QR Code no Modal da Agenda & Botão no Login', text: 'Geração de QR Code instantâneo no modal de TV da Agenda para escaneamento rápido por celular ou tablet, e atalho direto "Painel" na tela de login para TVs que acessem a raiz do sistema.' }
      ]
    },
    {
      version: 'v4.9.43',
      date: '04/09/2026',
      title: 'Entrada de Notas Parceladas & Remessa Bancária CNAB 240 Sicoob',
      description: 'Implementação completa das Fases 2 e 3: identificação e divisão automática de parcelas em notas fiscais de produtos (NF-e) e serviços (NFS-e), e geração de arquivo de remessa Febraban CNAB 240 para pagamento em lote de boletos no Banco Sicoob.',
      changes: [
        { type: 'Identificação Inteligente de Parcelas (NF-e & NFS-e)', text: 'Parser avançado de duplicatas e condições de pagamento em XML e PDF, identificando prazos, datas de vencimento e valores individuais das parcelas automaticamente.' },
        { type: 'Assistente de Parcelas com Ações Rápidas', text: 'Novo painel no passo de faturas com botões de divisão rápida (1x a 6x de 30 em 30 dias), botão Equilibrar para ajuste de centavos e campo para código individual de cada boleto.' },
        { type: 'Geração de Remessa CNAB 240 Sicoob', text: 'Módulo exportador em estrita conformidade com a FEBRABAN e manual v3.3 do Sicoob (Banco 756, Layout 087/040, Segmentos J e J-52) para pagamento de títulos.' },
        { type: 'Gestão de Títulos & Linha Digitável no Contas a Pagar', text: 'Novo modal de Remessa com seleção de títulos pendentes, edição inline de linha digitável, conferência de código de 44 dígitos e download do arquivo .REM com incremento sequencial automático.' },
        { type: 'Padronização Rigorosa de Rótulos', text: 'Aplicação contínua da diretriz de termos únicos e concisos em todas as telas e cabeçalhos de parcelamento e remessa bancária.' }
      ]
    },
    {
      version: 'v4.9.41',
      date: '04/09/2026',
      title: 'Gestão Inteligente de Boletos Bancários: Anexo na Entrada de Notas & Contas a Pagar em 1 Clique',
      description: 'Implementação completa da Fase 1 da esteira bancária: anexo e extração automática da linha digitável de boletos bancários (PDF e imagem) durante a importação de NF-e no Estoque, integração com o Contas a Pagar com cópia em 1 clique e visualizador do documento original em modal.',
      changes: [
        { type: 'Leitura Inteligente de Boletos (PDF e Imagem)', text: 'Novo utilitário boletoParser.js capaz de extrair automaticamente a Linha Digitável de 47 dígitos (cobrança) ou 48 dígitos (concessionárias), vencimento e valor via PDF.js e BarcodeDetector.' },
        { type: 'Anexo de Boleto no Assistente de Importação de NF-e', text: 'Seção dedicada e opcional no passo 3 (Financeiro) da entrada de notas do Estoque, permitindo anexar o boleto, conferir a linha digitável e transmiti-la diretamente para o financeiro.' },
        { type: 'Contas a Pagar com Ação Rápida em 1 Clique', text: 'Tabela de Contas a Pagar com botões dedicados de "Copiar" (código pronto para colar no Internet Banking sem erro de digitação) e "Boleto" (visualizador interativo em modal sem sair da página).' },
        { type: 'Lançamento Manual com Suporte a Boletos', text: 'Formulário de Nova Despesa e Edição no Financeiro agora permite upload de arquivo de boleto com preenchimento assistido e linha digitável.' },
        { type: 'Roadmap Bancário Arquivado', text: 'Especificação técnica e arquitetural das Fases 2 (múltiplas parcelas) e 3 (geração de remessa CNAB 240 e APIs bancárias) arquivada na pasta do sistema em docs/roadmap_boletos_bancarios.md.' }
      ]
    },
    {
      version: 'v4.9.40',
      date: '02/09/2026',
      title: 'Edição Direta de Valor & Auto-Recuperação pelo Contas a Pagar',
      description: 'Implementação de edição rápida de valores na tabela de entradas de notas e recuperação automática de valores de notas legadas via cruzamento com o módulo financeiro.',
      changes: [
        { type: 'Edição Inline de Valor na Tabela', text: 'Adicionada edição rápida direta na coluna "Valor" da tabela de entradas: basta clicar no valor para digitar a quantia correta e salvar com Enter ou botão de confirmação.' },
        { type: 'Recuperação Automática via Financeiro', text: 'Notas fiscais com valor zerado agora cruzam automaticamente com o Contas a Pagar do financeiro pelo número/código, recuperando a soma das parcelas e auto-corrigindo no banco de dados.' },
        { type: 'Ajuste de Valor no Modal de Detalhes', text: 'O modal de detalhes da nota fiscal agora inclui campo de edição e botão "Salvar", além de sincronizar o valor correto ao utilizar a ação "Salvar como Serviço".' }
      ]
    },
    {
      version: 'v4.9.39',
      date: '02/09/2026',
      title: 'Fluxo Otimizado para Entrada de Serviços (NFS-e) & Auditoria de Notas',
      description: 'Evolução completa da entrada de notas de serviços prestados (NFS-e), simplificando o assistente de importação para 4 etapas com eliminação automática da etapa de produtos, extração e conferência precisa de valores pelas parcelas e ferramenta de correção de notas.',
      changes: [
        { type: 'Etapa de Produtos Omitida para Serviços', text: 'O assistente de importação (Wizard) detecta notas de serviços e pula automaticamente a etapa de mapeamento de catálogo de produtos, avançando diretamente de Financeiro & Serviço para a Finalização.' },
        { type: 'Cálculo e Sincronização Automática de Valor', text: 'Prevenção de notas com valor zerado: o sistema agora identifica e soma automaticamente as parcelas do Contas a Pagar quando o valor total do cabeçalho da nota não for extraído pelo PDF.' },
        { type: 'Exibição Visual de Serviços no Histórico', text: 'A tabela de entradas agora exibe badge roxo distintivo de "Serviço" e a descrição/categoria correspondente na coluna de detalhes, evitando a exibição indevida de "0 produto(s)".' },
        { type: 'Ferramenta de Correção de Tipo e Valor', text: 'Disponibilizada ação direta no modal de detalhes da nota fiscal para converter documentos salvos anteriormente como produto para "Serviço", recalculando e gravando o valor total correto.' }
      ]
    },
    {
      version: 'v4.9.37',
      date: '02/09/2026',
      title: 'Entrada de Notas de Serviços (NFS-e) & Integração com Contas a Pagar',
      description: 'Adaptação do módulo de Estoque para receber notas de serviços prestados (NFS-e) via XML ou PDF de prefeitura, com arquivamento fiscal do documento e geração atômica de parcelas no Contas a Pagar do Financeiro sem movimentação de estoque físico.',
      changes: [
        { type: 'Suporte Completo a NFS-e', text: 'Opção de entrada para prestadores de serviços, locações de máquinas e manutenções com geração de faturas a pagar.' },
        { type: 'Leitor Híbrido XML & PDF', text: 'Extração automática de arquivos de notas de mercadorias (NF-e/DANFE) e serviços (NFS-e).' },
        { type: 'Digitação Manual', text: 'Fluxo direto para inserção de notas sem arquivo digital.' },
        { type: 'Filtro por Tipo', text: 'Visualização segregada entre Produtos (NF-e) e Serviços (NFS-e) na tabela de Entradas.' }
      ]
    },
    {
      version: 'v4.9.36',
      date: '02/09/2026',
      title: 'Design Hospitalar em Tons Claros para o Painel da Smart TV',
      description: 'Evolução da identidade visual da Smart TV e do carrossel educativo para um padrão em tons claros (light mode), proporcionando estética limpa e hospitalar com máxima legibilidade e conforto visual na sala de espera.',
      changes: [
        { type: 'Paleta em Tons Claros', text: 'Transição completa da interface da TV para fundo perolado suave (`#f1f5f9`), cabeçalho em branco puro com sombra sutil e tipografia em azul marinho profundo (`#0f172a`).' },
        { type: 'Cards Educativos em Tons Pastel', text: 'Reestilização dos 70 cards de dicas de nefrologia com gradientes claros, bordas em destaque na cor de cada categoria e textos de alto contraste.' },
        { type: 'Chamada de Paciente de Alto Contraste', text: 'Card de convocação ativo em branco puro com moldura vibrante azul clínica e vermelha para chamada urgente, mantendo visibilidade perfeita a longas distâncias.' },
        { type: 'Histórico Lateral Clean', text: 'Painel de chamadas recentes com acabamento claro em cartões brancos e marcadores em azul ciano hospitalar.' }
      ]
    },
    {
      version: 'v4.9.35',
      date: '02/09/2026',
      title: 'Carrossel Educativo na TV com 70 Dicas Clínicas & Gerenciador de Conteúdo',
      description: 'Durante o tempo de espera entre chamadas de pacientes, a Smart TV agora transmite um carrossel visual e dinâmico com 70 dicas de saúde em 7 categorias nefrológicas completas, com cores temáticas personalizadas, barra de progresso suave e painel de edição para a clínica.',
      changes: [
        { type: '70 Dicas Clínicas Validadas', text: 'Inclusão de 10 dicas para cada uma das 7 categorias: Nutrição Renal, Hemodiálise, Controle de Líquidos, Saúde Mental, Serviço Social (direitos/TFD/BPC), Mitos & Verdades e Cuidados com o Acesso Vascular.' },
        { type: 'Cores & Micro-Animações', text: 'Identidade visual temática para cada assunto (Verde Esmeralda, Azul Clínico, Azul Celeste, Roxo, Rosa, Âmbar e Verde Água) com barra de progresso de transição e navegação manual opcional.' },
        { type: 'Prioridade Absoluta da Chamada', text: 'No exato instante em que o médico clica em "Chamar", a dica dá lugar imediatamente à convocação do paciente com sino e sintetizador de voz, retornando suavemente ao carrossel após 22 segundos.' },
        { type: 'Gerenciador Completo de Conteúdo', text: 'Novo modal (`TvTipsManagerModal`) acessível tanto pela TV quanto pela Agenda para criar novas recomendações, editar textos, inativar dicas ou restaurar o pacote original.' }
      ]
    },
    {
      version: 'v4.9.34',
      date: '02/09/2026',
      title: 'Painel TV de Chamada de Pacientes & Vocalização Inteligente (Módulo Agenda)',
      description: 'Implementação de sistema de chamada de pacientes na sala de espera via Smart TV com link direto, acionado com 1 clique a partir da Agenda. Conta com exibição da logomarca da clínica, aviso sonoro duplo hospitalar (chime via Web Audio API) e sintetizador de voz natural em português brasileiro (TTS) anunciando paciente e consultório.',
      changes: [
        { type: 'Painel Smart TV Fullscreen', text: 'Novo portal dedicado para Smart TVs (`TvCallPanel`), com acesso direto via URL (`?painel_tv=1&unidade=betim`) sem exigir login no controle remoto, relógio digital, logomarca institucional e histórico lateral de últimas chamadas.' },
        { type: 'Aviso Sonoro & Voz Natural', text: 'Sonorização hospitalar de alto padrão com sino suave ("ding-dong") sintetizado via Web Audio API e leitura vocal por Text-to-Speech: "Atenção: Paciente [Nome], favor dirigir-se ao [Consultório]".' },
        { type: 'Chamada e Rechamada na Agenda', text: 'Botões diretos "Chamar" e "Rechamar" na visão diária e na visão por salas do CalendarPanel, com sincronização em tempo real (Firestore onSnapshot) e contador de chamadas.' },
        { type: 'Modal de Compartilhamento da TV', text: 'Botão "Painel" no cabeçalho da Agenda com modal informativo para cópia de link direto, teste imediato e instruções de configuração para navegadores de Smart TV.' }
      ]
    },
    {
      version: 'v4.9.31',
      date: '02/09/2026',
      title: 'QR Code de Patrimônio com Abertura Pública de Chamados & Revisão da Manutenção',
      description: 'Implementação de geração real de QR Code (220px) para cada ativo da clínica, permitindo que qualquer colaborador no salão escaneie a etiqueta com o celular e abra chamados técnicos sem necessidade de login. Inclui revisão completa da UI de manutenção com rótulos concisos e impressão de etiquetas.',
      changes: [
        { type: 'QR Code de Alta Resolução & Impressão', text: 'Geração de QR Code real em alta definição (220px) com botões para impressão de etiqueta patrimonial formatada (80x100mm ou A4), cópia de link direto, teste imediato e download em PNG.' },
        { type: 'Portal Público de Chamados Mobile', text: 'Novo portal responsivo e seguro (`MachineTicketPortal`), acessível diretamente via escaneamento do QR Code sem necessidade de login, permitindo abertura instantânea de OS vinculada à máquina.' },
        { type: 'Atualização Automática de Status Operacional', text: 'Chamados abertos com prioridade Alta ou Crítica alteram automaticamente o status do equipamento para "Em Manutenção", sinalizando visualmente a toda a equipe assistencial.' },
        { type: 'Revisão Boy Scout de Rótulos Concisos', text: 'Padronização estrita de rótulos com termo único em todas as tabelas, modais, cards e cronogramas do módulo de manutenção, eliminando termos duplos com barras e conectivos.' }
      ]
    },
    {
      version: 'v4.9.30',
      date: '31/08/2026',
      title: 'Melhoria de Layout: Modal de Registro de ASO (Exame Ocupacional)',
      description: 'O modal de lançamento de ASO foi expandido e reorganizado para um formato horizontal e mais largo (wide), eliminando a necessidade de reduzir o zoom da tela para ver todo o formulário.',
      changes: [
        { type: 'Design Mais Amplo (Wide)', text: 'Os campos foram reorganizados em grades (grids) horizontais para aproveitar o espaço da tela e evitar barra de rolagem excessiva.' }
      ]
    },
    {
      version: 'v4.9.29',
      date: '31/08/2026',
      title: 'Atualização no Script de Deploy',
      description: 'Ajuste interno para garantir o correto funcionamento da implantação automatizada na nuvem.',
      changes: [
        { type: 'Correção do Firebase CLI', text: 'Ajustado o comando de deploy no package.json para utilizar a versão correta do firebase-tools.' }
      ]
    },
    {
      version: 'v4.9.28',
      date: '31/08/2026',
      title: 'Correção na Lógica da Presença Premiada & Prevenção de Erros na Busca do RH',
      description: 'Ajuste na verificação de faltas para contabilizar ausências contínuas que sobrepõem o período de apuração, evitando bonificações indevidas. Implementada também prevenção contra erros (Cannot read properties of undefined) na busca de funcionários com cadastro incompleto.',
      changes: [
        { type: 'Correção da Presença Premiada', text: 'Ajuste na lógica de verificação de faltas para considerar ausências longas que sobrepõem o período de apuração, além da correção de fuso horário nas datas.' },
        { type: 'Prevenção de Erros de Busca', text: 'Adicionado tratamento seguro (fallback) nos campos de nome e CPF durante a filtragem de pesquisa do RH, garantindo a estabilidade da tela.' }
      ]
    },
    {
      version: 'v4.9.27',
      date: '31/08/2026',
      title: 'Limpeza de Dados Fictícios & Otimização da Aba Honorários (NexaMED)',
      description: 'Zera as bases mock e temporárias de escalas, plantões, trocas, procedimentos e produção, além de remover a listagem redundante de profissionais do rodapé da aba Honorários.',
      changes: [
        { type: 'Limpeza de Dados Mock', text: 'Zera e reinicia as listas de produção, procedimentos, trocas de plantão, plantões individuais e escalas gerais para receberem apenas lançamentos reais da equipe.' },
        { type: 'Honorários Focado e Enxuto', text: 'Removida a tabela duplicada de profissionais da aba Honorários, centralizando o gerenciamento dos cadastros médicos exclusivamente na aba Profissionais.' }
      ]
    },
    {
      version: 'v4.9.25',
      date: '31/08/2026',
      title: 'Plantões Clicáveis para Troca & Interface Enxuta para Médicos (NexaMED)',
      description: 'Permite que o médico clique diretamente em qualquer plantão da sua lista na aba Plantões para solicitar troca com um colega, além de simplificar a visão do médico comum para apenas duas abas essenciais (Plantões e Procedimentos).',
      changes: [
        { type: 'Plantões Clicáveis com Modal de Troca', text: 'Cada plantão agendado na lista da aba Plantões agora é clicável e abre diretamente o modal de solicitação de troca com seleção de colega substituto e motivo.' },
        { type: 'Navegação Enxuta para Médico Simples', text: 'Ocultadas as abas Trocas e Produção para médicos sem perfil administrativo, concentrando a experiência operacional nas abas Plantões e Procedimentos.' },
        { type: 'Limpeza de Procedimentos na Aba Plantões', text: 'Removida a listagem duplicada de procedimentos executados da aba Plantões, mantendo o foco exclusivo nos plantões e no fechamento mensal.' }
      ]
    },
    {
      version: 'v4.9.23',
      date: '31/08/2026',
      title: 'Geração de Base Completa de Dados Fictícios de Demonstração (NexaMED)',
      description: 'População de dados fictícios realistas e completos para todo o corpo clínico, cobrindo grade mensal de plantões em todos os salões e turnos, solicitações e homologações de trocas com logs de e-mail, e procedimentos cirúrgicos para todos os médicos.',
      changes: [
        { type: 'Escalas e Plantões do Mês', text: 'Geração de escala assistencial para todos os 6 médicos em Salão 1, 2, 3 e DP em todos os turnos com auditorias de presença e horários de ronda.' },
        { type: 'Procedimentos e Trocas Diversificadas', text: 'Cadastro de procedimentos cirúrgicos e intervencionistas executados por todos os médicos vinculados a pacientes reais, além de solicitações de troca com diferentes status (Pendente, Aceito, Homologado).' }
      ]
    },
    {
      version: 'v4.9.21',
      date: '31/08/2026',
      title: 'Permissões por Perfil Médico & Solicitação de Troca de Plantões (NexaMED)',
      description: 'Controle granular de visualização para médicos assistenciais (ocultando abas administrativas como Escala, Profissionais e Honorários) e inclusão da funcionalidade de solicitação de trocas de plantões diretamente na aba Trocas.',
      changes: [
        { type: 'Restrição de Abas Administrativas', text: 'Médicos sem perfil de Diretoria Clínica ou Coordenação passam a visualizar exclusivamente suas abas operacionais (Plantões, Trocas, Procedimentos e Produção), mantendo Escala Geral, Profissionais e Honorários protegidas.' },
        { type: 'Pedir Troca de Plantão na Aba Trocas', text: 'Adicionado botão e modal "+ Pedir Troca de Plantão" na aba Trocas, permitindo ao médico selecionar qualquer plantão previamente escalado para si e solicitar substituição para um colega.' }
      ]
    },
    {
      version: 'v4.9.19',
      date: '31/08/2026',
      title: 'Correção de Renderização na Aba Produção (NexaMED)',
      description: 'Correção de variável de escopo na apuração dos valores base de plantões e consultas na aba Produção.',
      changes: [
        { type: 'Aba Produção NexaMED', text: 'Resolução de ReferenceError na renderização dos cards de KPI com fallback seguro para os novos valores de plantão e consulta.' }
      ]
    },
    {
      version: 'v4.9.17',
      date: '31/08/2026',
      title: 'Tabela Oficial de Honorários & Envio de Produção do Mês (NexaMED)',
      description: 'Cadastro integral dos valores de consultas, plantões e 12 procedimentos cirúrgicos nefrológicos, juntamente com o módulo de despacho e envio de produção mensal por e-mail com seleção de competência e cópia para contabilidade.',
      changes: [
        { type: 'Tabela de Honorários e Plantões', text: 'Cadastrados os valores de Consultas (Ambulatorial R$ 100,00, Peritonial R$ 160,00), Plantões por turno (Manhã R$ 726,00, Tarde R$ 726,00, Noite R$ 825,00) e os 12 Procedimentos médicos oficiais com interruptor de vigência e histórico.' },
        { type: 'Enviar Produção do Mês', text: 'Implementado componente de despacho de produção mensal com seletor de mês/ano, resumo financeiro em tempo real, cadastro de e-mail do contador e envio direto.' }
      ]
    },
    {
      version: 'v4.9.15',
      date: '31/08/2026',
      title: 'Ajustes no NexaMED (Gestão Médica) & Deduplicação Central de Pacientes',
      description: 'Remoção de botão redundante na aba de Plantões, ordenação estrita em ordem alfabética e deduplicação inteligente no lançamento de procedimentos médicos e no serviço central de pacientes.',
      changes: [
        { type: 'Aba Plantões NexaMED', text: 'Removido o botão "+ Lançar Procedimento" da aba de Plantões, centralizando os lançamentos exclusivamente na aba dedicada "Procedimentos".' },
        { type: 'Ordem Alfabética e Deduplicação', text: 'Correção da ordenação alfabética e eliminação de registros duplicados de pacientes no formulário de procedimentos e no retorno central do patientService.' }
      ]
    },
    {
      version: 'v4.9.13',
      date: '31/08/2026',
      title: 'Unificação do Autocomplete e Busca Instantânea de Pacientes (Care, Recepção e Clínico)',
      description: 'Padronização comportamental e visual de busca e autocomplete de pacientes em todos os módulos operacionais, garantindo que ao começar a digitar o nome ou CPF, os resultados apareçam imediatamente com dropdown suspenso e seleção em 1 clique, idêntico aos módulos Assist e Agenda.',
      changes: [
        { type: 'Autocomplete Instantâneo na Recepção', text: 'Dropdown flutuante na barra de pesquisa com busca global em toda a base ativa de pacientes, eliminando o bloqueio de escala diária que ocultava pacientes não agendados para o dia.' },
        { type: 'Autocomplete em Requisições & Sessões (NexaCARE)', text: 'Substituição do antigo select por componente de autocomplete com busca em tempo real por nome/CPF em Requisições e Sessões.' },
        { type: 'Busca Omnisearch no Prontuário Clínico', text: 'Adicionada barra de busca no acompanhamento de sessões e aprimorada a pesquisa da barra lateral do prontuário com suporte a nomes sociais, telefones e CPFs sem pontuação.' }
      ]
    },
    {
      version: 'v4.9.9',
      date: '30/08/2026',
      title: 'Aprimoramento e Unificação do Motor de Busca de Pacientes',
      description: 'Refatoração da busca (Omnisearch) nos módulos Clínico, Assistência, Pacientes e Faturamento para suportar buscas sem acentos e buscas parciais de CPF.',
      changes: [
        { type: 'Busca Tolerante a Acentos (NFD)', text: 'A pesquisa de pacientes agora normaliza caracteres e ignora acentos, casing e espaços, garantindo que buscas sem acento (ex: ADAIR) localizem resultados com nomes acentuados ou vice-versa em todos os módulos.' },
        { type: 'Resolvida Omissão de Pacientes', text: 'Corrigido o comportamento onde os painéis Clínico e CarePanel não exibiam pacientes durante a digitação de termos com espaços ou divergências sutis de normalização textual.' }
      ]
    },
    {
      version: 'v4.9.8',
      date: '30/08/2026',
      title: 'Correção de Falha Crítica na Busca de Pacientes (Tela de Erro)',
      description: 'Resolução de um erro crítico de renderização (White Screen / Tela de Erro) nos módulos Clínico (Prontuário), Cadastro de Pacientes e Faturamento APAC, causado por pacientes com dados incompletos ou importados recentemente.',
      changes: [
        { type: 'Correção de TypeError', text: 'Tratamento seguro na função de busca que impedia o carregamento da lista de pacientes caso algum registro estivesse sem a propriedade nome definida (Cannot read properties of undefined).' },
        { type: 'Estabilização de Módulos', text: 'Restauração do funcionamento normal da pesquisa nos módulos Prontuário Clínico (NexaCLINIC), Cadastro de Pacientes e Faturamento (NexaAPAC).' }
      ]
    },
    {
      version: 'v4.9.7',
      date: '30/08/2026',
      title: 'Correção de Carregamento no Clínico e Busca Inteligente com Fallback na Recepção',
      description: 'Correções pontuais e aprimoramentos de estabilidade: resolução do erro ReferenceError: useMemo no painel Clínico, implementação de busca com normalização NFD e dígitos limpos de CPF/CNS na Recepção e particionamento em lotes com fallback seguro no serviço central de pacientes.',
      changes: [
        { type: 'Correção useMemo no Clínico', text: 'Importação do hook useMemo no ClinicalPanel eliminando a tela de erro e restaurando a visualização do prontuário.' },
        { type: 'Busca Normalizada na Recepção', text: 'Busca instantânea e tolerante a acentos e pontuação (ex: digitando "ADAIR" ou CPF) em todo o cadastro de pacientes.' },
        { type: 'Fallback Seguro de Pacientes', text: 'Garantia de que os 691 pacientes da base mestre sempre sejam carregados e exibidos em todos os painéis.' }
      ]
    },
    {
      version: 'v4.9.6',
      date: '30/08/2026',
      title: 'Base Central e Unificada de Pacientes (Master Patient Record) em Todo o Sistema',
      description: 'Centralização definitiva do cadastro de pacientes como fonte única de verdade (Single Source of Truth) do NexaCLINIC: consolidação e deduplicação de 691 pacientes completos com dados clínicos, demográficos, logísticos de diálise, contatos, APACs e transplante renal, integrando em tempo real todos os módulos operacionais (Recepção, Prontuário Clínico, NexaCARE Enfermagem, Feed Assistencial, Gestão Médica, Agenda e Faturamento APAC).',
      changes: [
        { type: 'Base Mestre Canônica Unificada', text: 'Consolidação de 691 fichas completas com dados cadastrais, APACs autorizadas, acessos vasculares, alocações de poltrona/turno e histórico nefro-transplante sem duplicidades.' },
        { type: 'Serviço Centralizado no Banco', text: 'Aprimoramento do patientService com busca inteligente multi-campos (Nome, CPF limpo, Prontuário, CNS e APAC) e sincronização em tempo real no Firestore e MockDB.' },
        { type: 'Redirecionamento de Todos os Módulos', text: 'Recepção, Prontuário Clínico, Enfermagem (NexaCARE), Alertas Assistenciais (NexaASSIST), Gestão Médica (NexaMED), Agenda (NexaCAL) e Faturamento (NexaAPAC) integrados diretamente à base mestre.' },
        { type: 'Conformidade UI/UX & Manuais', text: 'Aplicação da regra de rótulos concisos (1 palavra / termo único) e documentação atualizada no manual do sistema.' }
      ]
    },
    {
      version: 'v4.9.4',
      date: '30/08/2026',
      title: 'NexaCARE — Autocomplete Idêntico ao Módulo Assist e Busca Direta de Pacientes',
      description: 'Padronização visual e comportamental do componente de busca e seleção de pacientes no NexaCARE com base no padrão nativo do módulo Assist: busca rápida por nome e CPF com dropdown suspenso, exibição formatada de dados cadastrais (CPF, Salão e Turno), seleção em 1 clique e badge de vínculo ativo com botão de troca rápida.',
      changes: [
        { type: 'Componente Autocomplete do Assist', text: 'Implementação exata do campo "Paciente:" com busca em tempo real e dropdown estilizado idêntico ao Assist.' },
        { type: 'Exibição Completa de Pacientes', text: 'Exibição de pacientes mesmo sem salão ou turno definidos (Sem salão / Turno N/A) tanto na busca da tabela quanto no modal.' },
        { type: 'Seleção em 1 Toque', text: 'Ao clicar no paciente sugerido, carrega a folha de diálise imediatamente com prescrição e parâmetros.' }
      ]
    },
    {
      version: 'v4.9.3',
      date: '30/08/2026',
      title: 'NexaCARE — Busca Inteligente no Cadastro Completo de Pacientes e Autocomplete no Modal de Sessão',
      description: 'Aprimoramento abrangente da consulta de pacientes no módulo NexaCARE: busca inteligente insensível a acentos (normalização NFD) que varre todo o cadastro da clínica (Nome, Nome Social, CPF sem pontuação, Prontuário, Cadeira, CNS, Salão, Turno e Acesso), inclusão de buscador preditivo com autocomplete em tempo real no topo do modal de sessão de hemodiálise e sincronização instantânea dos dados do paciente.',
      changes: [
        { type: 'Busca Global & Normalização NFD', text: 'Busca inteligente com tolerância a acentuação e varredura irrestrita em todos os pacientes cadastrados no sistema.' },
        { type: 'Buscador Autocomplete no Modal', text: 'Campo de pesquisa preditiva com dropdown interativo de pacientes no topo do modal de início de sessão.' },
        { type: 'Fallback Seguro de Unidade', text: 'Garantia de que a lista de pacientes nunca fique vazia mesmo em alternâncias de unidade ou registros sem tag específica.' },
        { type: 'UI/UX 1-Word Rule', text: 'Conformidade contínua com termos concisos e objetivos em botões e controles.' }
      ]
    },
    {
      version: 'v4.9.2',
      date: '30/08/2026',
      title: 'NexaCARE — Correção na Consulta de Pacientes, Filtro de Cadência, Botão de Iniciar Sessão e Seletor no Modal',
      description: 'Aprimoramentos imediatos no módulo NexaCARE: correção na consulta e busca de pacientes na aba Sessão (eliminando restrições de dia que ocultavam pacientes), adição de filtro seletor de Cadência (Todas, Hoje, SQS e TQS), inclusão do botão de ação primária "+ Iniciar Sessão" na barra superior e seletor dinâmico de pacientes no topo do modal de digitação de HD.',
      changes: [
        { type: 'Busca Global & Filtro de Cadência', text: 'Busca ampla por Nome, CPF, Cadeira, CNS, Salão e Turno, com seletor dedicado de Cadência (Todas, Hoje, Seg/Qua/Sex ou Ter/Qui/Sáb) sem ocultação indevida de pacientes.' },
        { type: 'Botão "+ Iniciar Sessão"', text: 'Botão de ação destacado no topo da aba Sessão e no estado vazio da listagem para início rápido de preenchimento.' },
        { type: 'Seletor de Paciente no Modal', text: 'Dropdown inteligente no topo do modal de sessão permitindo selecionar ou alternar o paciente em atendimento em tempo real.' },
        { type: 'Adequação Rigorosa de Rótulos (1 Palavra)', text: 'Padronização direta dos rótulos de pré-diálise, parâmetros horários e intercorrências (Pulso, Acesso, Curativo, Precordialgia, etc).' }
      ]
    },
    {
      version: 'v4.9.1',
      date: '30/08/2026',
      title: 'Módulo NexaCARE (Enfermagem & Salão) — Cockpit Unificado com 4 Abas (Sessão, Escala, Requisição, Chamados) e Perfil Nativo no RBAC',
      description: 'Lançamento do módulo NexaCARE (evolução do NexaREQ) desenhado sob medida para a rotina diária das técnicas e enfermeiros de salão: unificação de digitação de sessões de hemodiálise, consulta da escala de pacientes e poltronas em tempo real, solicitação ágil de kits/insumos com controle de estoque e abertura direta de chamados de máquinas conectados à Engenharia Clínica, além da inclusão do perfil "Técnico de Enfermagem" no controle de acessos (RBAC) do NexaCONFIG.',
      changes: [
        { type: 'Módulo Unificado NexaCARE', text: 'Cockpit operacional de salão com 4 abas integradas (Sessão, Escala, Requisição e Chamados) em conformidade rigorosa com o padrão de rótulos únicos de 1 palavra.' },
        { type: 'Aba Sessão (Digitação de HD)', text: 'Folha eletrônica de hemodiálise com avaliação pré-diálise, acompanhamento horário (PA, FC, pressões venosa/arterial, Qb real e taxa UF), registro de intercorrências em 1 toque e fechamento pós-diálise com cálculo de perda efetiva.' },
        { type: 'Aba Escala (Modo Leitura)', text: 'Visualização interativa da distribuição dos pacientes por Salões 1, 2 e 3, turnos e cadências (SQS/TQS) com busca instantânea de pontos e cadeiras.' },
        { type: 'Aba Requisição (Kits & Insumos)', text: 'Solicitação ágil de kits padronizados de diálise e materiais avulsos por paciente ou salão com controle de disponibilidade de estoque e rastreabilidade na farmácia.' },
        { type: 'Aba Chamados (Máquinas de HD)', text: 'Abertura rápida de ordens de serviço corretivas para máquinas de hemodiálise e poltronas com sincronização imediata à Engenharia Clínica no NexaSERVICE.' },
        { type: 'Perfil RBAC no NexaCONFIG', text: 'Criação do perfil nativo "Técnico de Enfermagem" (nurse_tech) na matriz de permissões e no cadastro de usuários com acesso direto e priorizado ao NexaCARE.' },
        { type: 'Manual do Módulo Atualizado', text: 'Documentação completa com Recursos, Tutoriais passo a passo e FAQ de dúvidas frequentes da enfermagem em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.8.1',
      date: '29/08/2026',
      title: 'Módulo Recepção — Admissão Nefrológica Completa em 6 Abas, Busca de CEP (ViaCEP), Atalhos WhatsApp & Alerta de Ganho de Peso',
      description: 'Reformulação estrutural completa do Módulo de Recepção do NexaCLINIC: admissão com suporte a 6 abas (Identificação, Contatos, Convênio/APAC, Logística, Nefrologia e Transplante Renal RBT), eliminação de burocracias obsoletas, preenchimento instantâneo de endereço via CEP, cálculo de ganho de peso interdialítico no check-in diário com alerta de hipervolemia, botões diretos de WhatsApp para pacientes e familiares, e estrita conformidade com o padrão de rótulos diretos de 1 palavra.',
      changes: [
        { type: 'Admissão Nefrológica em 6 Abas', text: 'Formulário moderno segregado em Identificação civil, Contatos e Endereço, Convênio e APAC, Logística de Salão, Nefrologia (Histórico da 1ª diálise, Etiologia DRC, Alergias e Comorbidades) e Transplante Renal.' },
        { type: 'Autocompletar de CEP (ViaCEP)', text: 'Preenchimento automático e instantâneo de Logradouro, Bairro, Cidade e UF diretamente pela API oficial do ViaCEP com 1 clique.' },
        { type: 'Check-in com Alerta de Ganho de Peso', text: 'Cálculo dinâmico do ganho de peso interdialítico (Peso Pré - Peso Seco) no registro de presença com badge vermelho de alerta para ganhos críticos (> 4.0 kg).' },
        { type: 'Atalhos de WhatsApp em 1 Clique', text: 'Botão de disparo direto de WhatsApp em cada linha de paciente e contato de emergência com mensagem pré-formatada para comunicação ágil.' },
        { type: 'Conexão Clínica & Prontuário', text: 'Exibição instantânea dos dados de admissão (Alergias em vermelho, Tipo Sanguíneo/RH, Etiologia e Transplante) diretamente no Cockpit Clínico do Nefrologista.' },
        { type: 'Padronização Rigorosa de Rótulos (1 Palavra)', text: 'Varredura e adequação de todas as tabelas, abas e filtros para termos únicos e objetivos sem barras ou conectivos redundantes.' }
      ]
    },
    {
      version: 'v4.7.90',
      date: '29/08/2026',
      title: 'Módulo Agenda (NexaCAL) — Registro Ágil de Falta (No-Show), WhatsApp Dinâmico com Branding e Isolamento Multi-Unidade',
      description: 'Aprimoramentos profundos no módulo de Agenda (NexaCAL) para início imediato da operação clínica: inclusão do status e ação rápida de "Faltou" (No-Show) na recepção e timeline, disparo de WhatsApp com template dinâmico puxando a Razão/Nome Fantasia da clínica configurada no Branding, isolamento rigoroso por filial nos bloqueios de agenda e normalização de 100% dos relatórios gerenciais.',
      changes: [
        { type: 'Ação Rápida de Falta (No-Show)', text: 'Inclusão do botão "Faltou" na timeline diária e no seletor de status, registrando a ausência do paciente com 1 clique e alimentando o relatório de absenteísmo.' },
        { type: 'WhatsApp Dinâmico com Branding', text: 'Template de confirmação e lembretes com inserção dinâmica do nome da clínica definido nas configurações de branding (Customização SaaS).' },
        { type: 'Isolamento Multi-Unidade nos Bloqueios', text: 'Gravação e filtragem do unitId em todos os bloqueios de agenda para segregação completa entre unidades (Betim e Taguatinga).' },
        { type: 'Compatibilidade Total nos 15 Relatórios', text: 'Normalização dos cálculos de atendimento e produtividade, garantindo precisão absoluta nos relatórios em PDF timbrado e Excel.' }
      ]
    },
    {
      version: 'v4.7.87',
      date: '29/08/2026',
      title: 'Corpo Clínico — Padronização Visual sem CRM/Títulos, Ordenação A-Z e Sincronização em Lote de 38 Profissionais via CSV',
      description: 'Padronização visual e de dados do Corpo Clínico em todos os módulos do NexaCLINIC: remoção de prefixos (Dr./Dra.), ocultação de CRM e especialidades nos seletores e visualizações, ordenação alfabética (A-Z) e criação/atualização de 38 contas de acesso com perfil médico integrado (NexaASSIST, NexaMED, NexaCLINIC e NexaCAL) com credenciais no padrão corporativo.',
      changes: [
        { type: 'Visualização Limpa de Médicos', text: 'Remoção de títulos/prefixos ("Dr.", "Dra."), supressão de CRM e especialidades nos dropdowns, escalas, filtros e formulários de agendamento e honorários.' },
        { type: 'Ordenação Alfabética A-Z', text: 'Listagem de médicos e profissionais de saúde ordenada alfabeticamente pelo nome em todos os módulos (Agenda, Relatórios, Escalas, Produção e Procedimentos).' },
        { type: 'Sincronização em Lote (CSV)', text: 'Criação e atualização de 38 contas de acesso no Firebase Auth e Firestore a partir do cadastro oficial de profissionais (login@nexa.com / senha corporativa).' },
        { type: 'Permissões Médicas Automatizadas', text: 'Concessão de permissões de escrita nos módulos Assistencial (assist), Gestão Médica (med), Clínico (clinic) e Agenda (cal).' }
      ]
    },
    {
      version: 'v4.7.85',
      date: '29/08/2026',
      title: 'Módulo Agenda (NexaCAL) — Central de 15 Relatórios Clínicos & Operacionais com Exportação PDF e Excel',
      description: 'Lançamento da Central de Relatórios do Módulo Agenda, integrada ao botão superior "Relatórios" do Navbar: 15 relatórios estratégicos com cálculo em tempo real, painel de KPIs, filtros multidimensionais e exportação nativa em PDF A4 timbrado e Excel (XLSX).',
      changes: [
        { type: '15 Relatórios Especializados', text: 'Extrato Geral de Agendamentos, Produtividade por Médico, Taxa de Faltas (No-Show), Confirmações WhatsApp, Ocupação de Consultórios, Consultas por Modalidade, Encaixes & Urgências, Cancelamentos, Cotas Anuais & Metas, Bloqueios & Afastamentos, Tempo de Espera & Pontualidade, Distribuição por Convênio, Busca Ativa de Crônicos Sem Retorno, Escala em Feriados e Auditoria de Modificações.' },
        { type: 'Exportação PDF Timbrada', text: 'Geração instantânea de relatório A4 timbrado com cabeçalho institucional da clínica, CNPJ, filtros ativos, métricas de produtividade e tabela formatada.' },
        { type: 'Exportação Excel (XLSX)', text: 'Exportação de planilha estruturada para Excel com tipos de dados limpos prontos para manipulação, fórmulas e relatórios de auditoria.' },
        { type: 'Filtros Multidimensionais & KPIs', text: 'Filtros dinâmicos por Período Inicial/Final, Médico, Consultório/Sala, Status e Filial com badges de métricas consolidadas em destaque.' }
      ]
    },
    {
      version: 'v4.7.84',
      date: '29/08/2026',
      title: 'Módulo Configurações (NexaCONFIG) — Matriz RBAC com Feed Assistencial e Médico, Ordenação Alfabética e Salvamento Ágil de Usuários',
      description: 'Aprimoramento abrangente da gestão de acessos e configurações: inclusão dos módulos Assistencial (NexaASSIST) e Médico (NexaMED) na matriz RBAC de perfis de usuário, ordenação alfabética rigorosa na listagem de colaboradores para vínculo de contas, layout com rodapé fixo sem necessidade de zoom e correção no fluxo de gravação de acessos com 1 clique único atômico.',
      changes: [
        { type: 'Matriz RBAC Completa', text: 'Adição das colunas Feed Assistencial (NexaASSIST) e Gestão Médica (NexaMED) na matriz de permissões por perfil, permitindo liberar (Leitura/Escrita) ou bloquear com sincronização imediata no menu de módulos.' },
        { type: 'Ordenação Alfabética de Funcionários', text: 'Listagem de funcionários físicos no modal de criação e edição de usuários ordenada estritamente em ordem alfabética (A-Z, pt-BR).' },
        { type: 'Salvamento de Acesso em 1 Clique', text: 'Correção do fluxo de gravação de usuários com salvamento atômico (setDoc com merge e suporte a credenciais iniciais), fechamento automático do modal e confirmação visual instantânea.' },
        { type: 'Layout Responsivo com Rodapé Fixo', text: 'Reestruturação do modal de usuário com altura máxima segura (92vh), rolagem vertical interna e rodapé de botões fixo, eliminando a necessidade de ajuste de zoom.' },
        { type: 'Padronização de Rótulos (Termo Único)', text: 'Adequação rigorosa de todos os cabeçalhos de tabela, filtros e campos do módulo para termos únicos e diretos conforme as diretrizes do sistema.' }
      ]
    },
    {
      version: 'v4.7.82',
      date: '28/08/2026',
      title: 'Módulo de Compras (NexaPROCURE) — Ordem de Compra Oficial (PO), Provisão no Contas a Pagar, Saving & Curva ABC',
      description: 'Implementação do trio estratégico de compras: emissão e espelho oficial de Ordem de Compra (PO) em PDF timbrado e WhatsApp, lançamento automático de provisão financeira no Contas a Pagar ao homologar cotações, e indicadores de Saving (Economia em R$ e %), Curva ABC e Histórico de Preços por insumo.',
      changes: [
        { type: 'Ordem de Compra Oficial (PO)', text: 'Geração e visualização de Ordem de Compra timbrada hospitalar com dados da filial, fornecedor, itens homologados, condições comerciais, regras fiscais/ANVISA, botão de impressão A4 limpa e envio instantâneo via WhatsApp.' },
        { type: 'Integração Financeira', text: 'Lançamento automático de provisão de despesa no módulo Contas a Pagar ao homologar a cotação, com valor total, centro de custo, vencimento projetado pelo prazo acordado e vínculo rastreável da OC.' },
        { type: 'Indicador de Saving', text: 'Cálculo de economia obtida em relação à última compra por insumo e total acumulado (R$ e %) com KPI card em destaque e badges no Mapa Comparativo.' },
        { type: 'Histórico de Preços & Inflação', text: 'Modal de consulta e auditoria de oscilação de preços de qualquer insumo ao clicar no seu nome, com menor valor histórico, média praticada e linha do tempo de cotações e pedidos anteriores.' },
        { type: 'Classificação Curva ABC', text: 'Classificação automática de todos os insumos em Classe A (80% do valor), Classe B (15%) e Classe C (5%) na aba de Reposição, com filtros dinâmicos e badges de impacto financeiro.' }
      ]
    },
    {
      version: 'v4.7.80',
      date: '28/08/2026',
      title: 'Módulo Compras / Cotação Web (NexaPROCURE) — Busca Alfabética por Digitação de Insumos & Layout Responsivo com Rodapé Fixo',
      description: 'Aprimoramento do modal de criação de cotações web: busca com autocomplete em tempo real em ordem alfabética para insumos do catálogo de estoque, correção da área rolável do formulário com rodapé de botões fixo e ferramentas de filtro e seleção em lote de fornecedores.',
      changes: [
        { type: 'Busca Alfabética de Insumos', text: 'Campo de busca por digitação para o catálogo de insumos, ordenado rigorosamente em ordem alfabética com exibição de saldo, mínimo e último preço pago.' },
        { type: 'Layout com Scroll Interno', text: 'Reestruturação do modal com barra de rolagem vertical independente no corpo do formulário, eliminando aperto visual e necessidade de ajuste de zoom.' },
        { type: 'Rodapé Fixo', text: 'Botões "Cancelar" e "Publicar Cotação e Gerar Links" fixados na base do modal para visualização e acionamento instantâneo.' },
        { type: 'Gestão de Fornecedores', text: 'Filtro por digitação de fornecedores (nome, CNPJ, contato) com botões rápidos de "Selecionar Todos" e "Desmarcar Todos" em grade rolável.' },
        { type: 'Insumo Livre', text: 'Opção de inclusão rápida de insumos não cadastrados ou itens pontuais diretamente na cesta da cotação.' }
      ]
    },
    {
      version: 'v4.7.78',
      date: '28/08/2026',
      title: 'Módulo de Compras (NexaPROCURE) — Busca com Digitação (Autocomplete) de Insumos do Estoque & Correção de Unidade',
      description: 'Implementação de campo de busca inteligente por digitação com autocomplete em tempo real para seleção rápida de insumos cadastrados do estoque no pedido de solicitação, além da correção do filtro multi-unidade para itens com unidade de medida.',
      changes: [
        { type: 'Busca por Digitação', text: 'Permite digitar nome, código ou categoria do insumo para filtrar instantaneamente entre centenas de produtos cadastrados no catálogo.' },
        { type: 'Menu Autocomplete', text: 'Dropdown flutuante rápido com destaque do nome, código, saldo em estoque (verde/vermelho se abaixo do mínimo) e categoria/subgrupo.' },
        { type: 'Seleção Rápida', text: 'Preenchimento automático da unidade de medida do produto e foco instantâneo na quantidade ao selecionar o insumo.' },
        { type: 'Correção Multi-Unidade', text: 'Ajuste no filtro da unidade ativa para garantir que produtos do estoque com unidades de medida gerais estejam sempre acessíveis aos solicitantes.' }
      ]
    },
    {
      version: 'v4.7.77',
      date: '28/08/2026',
      title: 'Módulo de Compras (NexaPROCURE) — Pedidos Multi-Itens, 3 Modos de Visualização & Gestão do Solicitante',
      description: 'Evolução estrutural do fluxo de requisições de compras: criação de pedidos consolidados com múltiplos insumos (estoque ou novos itens), 3 modos de visualização da esteira (Compacta como padrão, Normal em cards e Estendida com timeline e tabelas) e permissão de edição/exclusão pelo solicitante.',
      changes: [
        { type: 'Pedidos Multi-Itens', text: 'Permite ao solicitante montar um pedido completo com múltiplos insumos em uma única solicitação (#SOL-YYYY-XXX), mesclando produtos do estoque e novos itens livres.' },
        { type: '3 Modos de Visualização', text: 'Seletor de exibição na esteira: Compacta (tabela densa e rápida, padrão), Normal (cards médios) e Estendida (cards amplos com stepper e grade detalhada de itens).' },
        { type: 'Gestão do Solicitante', text: 'Possibilidade de editar ou excluir a solicitação enquanto estiver em análise inicial (Aguardando Gestor) ou se recusada.' },
        { type: 'Modal de Detalhes', text: 'Visualização aprofundada de todos os insumos solicitados, quantidades, unidades, especificações e histórico completo de aprovações.' },
        { type: 'Filtros & Busca', text: 'Busca textual unificada por código, insumo, solicitante ou setor com filtro rápido por status da esteira.' }
      ]
    },
    {
      version: 'v4.7.75',
      date: '28/08/2026',
      title: 'Módulo de Compras (NexaPROCURE) — Controle de Acesso por Perfis (RBAC) & Segregação de Visualização',
      description: 'Implementação de segregação inteligente de perfis e alçadas no módulo de compras: Comprador/Admin visualiza todas as abas e ferramentas de cotação/fornecedores; Gestor/Diretor visualiza solicitações e aprovações; Colaboradores/Solicitantes operam exclusivamente a esteira de pedidos com acompanhamento em tempo real.',
      changes: [
        { type: 'Segregação de Perfis', text: 'Identificação inteligente por e-mail, cargo, perfil e setores atribuídos do usuário no sistema.' },
        { type: 'Visão do Solicitante', text: 'Interface limpa e simplificada para colaboradores comuns (apenas a Esteira de Solicitações), ocultando abas avançadas de reposição crítica, cotações e fornecedores.' },
        { type: 'Filtro Minhas Solicitações', text: 'Botões rápidos para alternar entre "Todas do Setor" e "Minhas Solicitações" para fácil acompanhamento de status.' },
        { type: 'Rastreabilidade Completa', text: 'Gravação automática do nome e e-mail do colaborador solicitante no histórico do pedido.' },
        { type: 'Segurança & Alçadas', text: 'Proteção contra acessos indevidos e redirecionamento dinâmico de abas conforme as permissões do usuário.' }
      ]
    },
    {
      version: 'v4.7.73',
      date: '28/08/2026',
      title: 'Módulo de Compras (NexaPROCURE) — Sistema de Cotações Web & Portal B2B para Fornecedores',
      description: 'Implementação de solução completa de E-Procurement hospitalar com criação de cotações digitais multi-itens, geração de links com tokens seguros de acesso para fornecedores, portal web público para lances com cálculo automático de frete/prazos, mapa comparativo inteligente com destaque de menor preço e homologação com 1 clique.',
      changes: [
        { type: 'Cotações Web', text: 'Criação de rodadas de cotação de insumos com múltiplos itens a partir do estoque crítico ou catálogo geral.' },
        { type: 'Portal do Fornecedor', text: 'Portal público responsivo acessível via link com token único criptografado (sem burocracia de senhas), onde fornecedores preenchem preços, marcas ofertadas, embalagens, frete CIF/FOB, prazos de entrega e anexam propostas em PDF.' },
        { type: 'Disparo via WhatsApp', text: 'Geração imediata de links seguros com botão de disparo automatizado de mensagens no WhatsApp para representantes comerciais.' },
        { type: 'Mapa Comparativo', text: 'Matriz lado a lado com destaque visual em verde do menor preço unitário por item (🏆) e comparativo de variação com o último preço pago pela clínica.' },
        { type: 'Homologação Flexível', text: 'Suporte a compra dividida pelos melhores itens de cada distribuidor (Split Order) ou fechamento consolidado com fornecedor único.' },
        { type: 'Segurança & Sigilo', text: 'Cotação cega (Blind Bidding) com sigilo total entre concorrentes e regras de acesso dedicadas no Firestore.' }
      ]
    },
    {
      version: 'v4.7.72',
      date: '28/08/2026',
      title: 'Módulo RH — Armazenamento em Nuvem (Firebase Cloud Storage) e Visualização de Exames Ocupacionais (ASO)',
      description: 'Correção do salvamento de exames ocupacionais com arquivos anexos, permissões do banco de dados e integração nativa com Firebase Cloud Storage para visualização remota e download em qualquer dispositivo.',
      changes: [
        { type: 'Firebase Cloud Storage', text: 'Upload automático de documentos e comprovantes de ASO (PDFs e Imagens) diretamente no Firebase Cloud Storage com links HTTPS seguros.' },
        { type: 'Visualização Remota', text: 'Botão de visualização direta (ícone do Olho) na tabela de exames para abertura imediata do ASO em nova aba do navegador a partir de qualquer lugar.' },
        { type: 'Correção de Permissões', text: 'Declaração e liberação de regras de segurança para a coleção occupational_exams e buckets do Firebase Storage.' },
        { type: 'Upload Otimizado', text: 'Eliminação de sobrecarga de dados no Firestore através do desacoplamento de arquivos pesados, garantindo estabilidade e salvamento instantâneo.' },
        { type: 'Experiência de Usuário', text: 'Novo componente de anexo com indicação de arquivo na nuvem, tamanho em KB/MB, opção de substituição/remoção e feedback visual de progresso.' }
      ]
    },
    {
      version: 'v4.7.68',
      date: '27/08/2026',
      title: 'Módulo de Manutenção — Sistema de Ordem de Serviço de T.I. com SLA e Gestão por Setores',
      description: 'Implementação de aba dedicada "Chamados T.I." no NexaSERVICE com segregação de acessos (colaborador visualiza exclusivamente suas O.S., enquanto Admin/T.I. possui visão gerencial completa), classificação por categorias especializadas, vinculação por setores hospitalares e painel executivo de SLA.',
      changes: [
        { type: 'Aba Chamados T.I.', text: 'Nova aba integrada ao módulo de Manutenção acessível para todos os colaboradores com alternância de visualização em Tabela Compacta, Cards e Painel SLA.' },
        { type: 'Segregação RBAC', text: 'Usuários comuns acompanham apenas suas próprias solicitações de T.I., enquanto Administradores e equipe de T.I. gerenciam todos os chamados da instituição.' },
        { type: 'Painel & Controle de SLA', text: 'Cálculo dinâmico de prazos contratuais (Crítico 2h, Alta 8h, Média 24h, Baixa 48h) com semáforo visual de conformidade e contagem regressiva.' },
        { type: 'Categorias & Setores', text: 'Classificação estruturada por incidentes (Hardware, Sistemas, Rede, Impressoras, Acessos, Telefonia, Segurança) e setores hospitalares da clínica.' },
        { type: 'Atendimento & Linha do Tempo', text: 'Laudo técnico, diagnóstico, registro de solução aplicada, peças substituídas e timeline de comentários em tempo real.' },
        { type: 'Impressão de O.S. A4', text: 'Emissão formatada de Ordem de Serviço de T.I. com laudo técnico e campos de assinatura para homologação.' }
      ]
    },
    {
      version: 'v4.7.66',
      date: '25/08/2026',
      title: 'Módulo RH — Controle de Exames Ocupacionais (ASO) e Alertas de Vencimento (30d, 14d, 7d)',
      description: 'Implementação de aba dedicada "Exames" no NexaHR para controle completo do ciclo de Saúde Ocupacional (ASO) para colaboradores CLT e prestadores PJ, com cálculo anual automático e widgets de alertas preditivos na dashboard.',
      changes: [
        { type: 'Aba Exames Ocupacionais', text: 'Nova aba dedicada no NexaHR com acompanhamento completo de exames (Admissional, Periódico, Demissional, Mudança de Função e Retorno ao Trabalho) para CLT e PJ.' },
        { type: 'Alertas Preditivos na Dashboard', text: 'Widgets interativos na Dashboard com contagem regressiva e badges coloridos para exames Vencidos, Próximos 7 Dias (Crítico), 14 Dias (Atenção) e 30 Dias (Alerta).' },
        { type: 'Cálculo Anual Automático (+1 ano)', text: 'Agendamento e projeção automática de vencimento de 1 em 1 ano a partir da data do último exame ou data de admissão.' },
        { type: 'Modal de ASO & Anexos', text: 'Formulário completo para registro e renovação de ASOs com parecer (Apto/Inapto/Restrições), médico examinador/CRM, clínica e upload de laudos.' },
        { type: 'Filtros & Ações Rápidas', text: 'Filtros por vínculo (CLT/PJ), tipo de exame, urgência e botões diretos de "Renovar" com 1 clique.' }
      ]
    },
    {
      version: 'v4.7.63',
      date: '25/08/2026',
      title: 'Importação do Catálogo de Fornecedores de Taguatinga e Autocompletar no Contas a Pagar',
      description: 'Importação e conciliação de 158 fornecedores de Taguatinga para a base do sistema, suporte a multi-filial e preenchimento inteligente com autocompletar na emissão de contas a pagar.',
      changes: [
        { type: 'Importação Taguatinga', text: 'Carga de 158 fornecedores (126 novos cadastros e 32 vinculados com escopo multi-unidade) com dados completos de Razão Social, CNPJ, Nome Fantasia e Município.' },
        { type: 'Autocompletar Inteligente', text: 'Campo Fornecedor no formulário de Nova Despesa (Contas a Pagar) agora conta com datalist inteligente filtrado pela filial ativa.' },
        { type: 'Suporte Multi-Filial', text: 'UnitContext e módulo de Estoque/Fornecedores atualizados para suportar filtros por filial e multi-unidades.' }
      ]
    },
    {
      version: 'v4.7.62',
      date: '25/08/2026',
      title: 'Isolamento Rigoroso de Métricas e Saldos Financeiros por Filial (Taguatinga vs Betim)',
      description: 'Correção de vazamento de dados em cards operacionais, DRE, Projeção de Fluxo e Dívidas no Painel Financeiro para a filial Taguatinga, garantindo dashboard 100% isolado e zerado para novas unidades.',
      changes: [
        { type: 'Cards de Vencimento', text: 'Os cards A Pagar (7 Dias) e A Pagar (15 Dias) agora utilizam estritamente a lista filtrada pela filial ativa (currentPayableList), eliminando valores residuais de Betim na visão de Taguatinga.' },
        { type: 'DRE & Projeção Dinâmica', text: 'O DRE Gerencial e a Projeção de Saldo Fluxo agora calculam dinamicamente a partir dos registros da filial ativa e removem fallbacks estáticos, exibindo R$ 0,00 quando não houver movimentações.' },
        { type: 'Dívidas, Acordos & Conciliação', text: 'Abas de Dívidas de Longo Prazo, Acordos e Conciliação Bancária passam a utilizar coleções estritamente segregadas por filial ativa.' },
        { type: 'Sincronização de Filial', text: 'Sincronização automática do seletor financeiro com o estado global da filial ativa no UnitContext.' }
      ]
    },
    {
      version: 'v4.7.60',
      date: '24/08/2026',
      title: 'Aba Dedicada "Profissionais" no NexaMED para Gestão e Complementação Cadastral do Corpo Clínico',
      description: 'Adição de uma aba exclusiva "Profissionais" no menu principal do NexaMED com cards de indicadores (Total, Completos e Pendentes), busca rápida em tempo real, filtros por status e botão direto de ação "Completar / Editar" para preenchimento de CRM, CPF, Cartão SUS, Celular, E-mail, Vínculo, PIX e Banco.',
      changes: [
        { type: 'Aba Profissionais', text: 'Aba visível e direta no topo do NexaMED dedicada exclusivamente à gestão do corpo clínico e médicos da instituição.' },
        { type: 'Cards de Status', text: 'Totalizadores no topo da aba exibindo médicos com cadastro 100% preenchido e pendentes de complementação.' },
        { type: 'Filtro e Busca em Tempo Real', text: 'Barra de pesquisa rápida por nome, CRM, CPF, e-mail, celular ou especialidade com alternância entre Todos, Pendentes e Ativos.' },
        { type: 'Ação Rápida "Completar"', text: 'Botão destacado em âmbar na linha do médico para abrir o modal e preencher os dados restantes com 1 clique.' }
      ]
    },
    {
      version: 'v4.7.59',
      date: '24/08/2026',
      title: 'Perfil RBAC Médico e Cadastro Completo no NexaMED (CPF, SUS, Celular, CRM, PIX e Banco)',
      description: 'Implementação do fluxo centralizado de criação de usuários de médicos via T.I. (NexaCONFIG) com novo perfil RBAC exclusivo "Médico / Corpo Clínico", e complementação cadastral completa e segura pela Coordenação Médica no NexaMED (CPF, Cartão SUS, Celular, CRM/UF, Especialidade, Vínculo, Chave PIX e Dados Bancários).',
      changes: [
        { type: 'Perfil RBAC Médico', text: 'Criação do perfil dedicado "Médico / Corpo Clínico" (doctor) com permissões automáticas aos módulos clínicos, assistenciais e de escalas (NexaMED, NexaCAL, NexaCLINIC e NexaASSIST).' },
        { type: 'Fluxo em 2 Etapas', text: 'Centralização da segurança no T.I. com complementação direta dos dados médicos, profissionais e bancários na aba Honorários do NexaMED.' },
        { type: 'Modal de Cadastro Médico', text: 'Novo modal com campos completos para Nome, CPF, Cartão SUS (CNS), Celular/WhatsApp, E-mail, CRM/UF, Especialidade, Vínculo Contratual, Chave PIX e Dados Bancários.' },
        { type: 'Badge Inteligente', text: 'Identificação visual "Completar" para profissionais recém-criados pelo T.I. que necessitam de preenchimento cadastral.' },
        { type: 'Persistência Integrada', text: 'Sincronização em tempo real entre a coleção médica dedicada e a base de usuários do Firestore.' }
      ]
    },
    {
      version: 'v4.7.57',
      date: '24/08/2026',
      title: 'NexaCAL — Atualização das Salas de Atendimento (Consultórios 1 a 6 e Consultório DP)',
      description: 'Reestruturação completa do catálogo de salas e consultórios da Agenda, limitando a lista aos Consultórios 1 a 6 e Consultório DP na visualização por salas, filtros e modais de agendamento.',
      changes: [
        { type: 'Salas Padronizadas', text: 'Catálogo de salas atualizado estritamente para Consultório 1 ao 6 e Consultório DP na grade de salas, filtro de pesquisa e modal de agendamento.' },
        { type: 'Grade Médica', text: 'Consultório padrão atualizado nas configurações de grade do profissional de saúde.' }
      ]
    },
    {
      version: 'v4.7.56',
      date: '24/08/2026',
      title: 'NexaCAL — Configuração Anual de Grade, Pesquisa Global Multianual e Legenda Visual',
      description: 'Implementação de configuração de grade e cotas para o ano todo com replicação em 1 clique e métricas anuais, pesquisa global universal que busca agendamentos em todos os anos, meses e dias, legenda limpa de cores e padronização rigorosa de rótulos de 1 palavra.',
      changes: [
        { type: 'Agenda Anual', text: 'Seletor de ano, navegação pelos 12 meses, replicação anual em 1 clique e painel de capacidade anual de consultas e procedimentos.' },
        { type: 'Busca Global Universal', text: 'Pesquisa em tempo real que localiza pacientes, CPFs, telefones, médicos e datas em todo o histórico e futuro do sistema, com botão "Ver Dia" para navegação direta.' },
        { type: 'Legenda Visual Clean', text: 'Remoção dos nomes das cores dos badges da legenda, mantendo identificação por pontos visuais de cor.' },
        { type: 'Rótulos Concisos (1 Palavra)', text: 'Varredura e remoção de termos duplos em formulários, modais, cabeçalhos de tabela e botões do módulo Agenda.' }
      ]
    },
    {
      version: 'v4.7.55',
      date: '24/08/2026',
      title: 'Correção de Permissões de Filial por Usuário (Restrição Individual de Unidades)',
      description: 'Ajuste na política de controle de acesso a unidades: remoção de regras fixas em código e aplicação estrita das permissões de filial (primaryUnit/allowedUnits) definidas no cadastro do operador.',
      changes: [
        { type: 'Permissões por Usuário', text: 'Usuários locais como anacg@nexa.com possuem acesso estrito à sua unidade de operação (Betim), exibindo seletor fixo e dados correspondentes.' },
        { type: 'Gestão em NexaCONFIG', text: 'Adicionado seletor de Filial de Operação nos cadastros de usuários do painel de Configurações & T.I.' },
        { type: 'Administrador Master', text: 'Garantido acesso global e alternância entre filiais para contato@techcosta.net.' }
      ]
    },
    {
      version: 'v4.7.54',
      date: '24/08/2026',
      title: 'Isolamento Total de Dados por Filial (Taguatinga/DF vs Betim/MG) em Todos os Módulos',
      description: 'Implementação de chaveamento e filtragem universal em todos os 14 módulos do sistema, garantindo segregação total de pacientes, escalas, estoques, compras, ordens de serviço, RH, financeiro e faturamento por filial ativa.',
      changes: [
        { type: 'Isolamento Universal', text: 'Todos os módulos filtram estritamente os dados da filial ativa (Betim ou Taguatinga), garantindo visualização zerada para novas filiais sem registros legados.' },
        { type: 'Seletor Integrado', text: 'Adicionado o seletor compacto de unidades nos cabeçalhos de todos os módulos para alternância rápida.' },
        { type: 'Tagging de Novos Registros', text: 'Novos cadastros e solicitações em qualquer módulo recebem automaticamente o identificador da filial ativa.' },
        { type: 'Modo Consolidado', text: 'Gestores e administradores contam com visão unificada quando selecionado Todas as Unidades.' }
      ]
    },
    {
      version: 'v4.7.53',
      date: '24/08/2026',
      title: 'Arquitetura Multi-Unidade (Betim/MG e Taguatinga/DF) & Integração Financeiro e Estoque',
      description: 'Implementação de arquitetura multi-unidade global com isolamento de filiais e visão consolidada para diretoria/gestores, campos e filtros dinâmicos no Financeiro e Estoque, e controle de acesso no Admin.',
      changes: [
        { type: 'Contexto Global Multi-Unidade', text: 'Criação do UnitContext e componente UnitSelector permitindo alternar instantaneamente entre Betim, Taguatinga ou Todas as Unidades (Consolidado).' },
        { type: 'Financeiro Integrado', text: 'Totalizadores, EBITDA, saldos e gráficos recalculados por filial, com seleção de unidade em contas a pagar e receber e badges cromáticas.' },
        { type: 'Estoque & Importação NF-e', text: 'Importador XML/PDF vincula lotes de insumos e gera duplicatas financeiras associadas diretamente à filial de destino.' },
        { type: 'Admin & Permissões', text: 'Cadastro de usuários com filial principal e permissões granulares, com acesso master irrestrito para contato@techcosta.net.' }
      ]
    },
    {
      version: 'v4.7.52',
      date: '24/08/2026',
      title: 'NexaASSIST — Novas Categorias Clínicas no Mural e Correção de Alinhamento/Espaçamento Visual de Cards',
      description: 'Adição de 5 novas categorias clínicas especializadas para hemodiálise e resolução completa das sobreposições de ícones, badges e botões de ação nos comunicados do mural.',
      changes: [
        { type: 'Novas Categorias', text: 'Adicionadas: Evento Adverso, Hemotransfusão, Infecção, Acesso Vascular e Precaução de Contato com cores e ícones distintos.' },
        { type: 'Badges e Espaçamento', text: 'Correção de espaçamento entre badges de categoria e urgência, garantindo legibilidade e alinhamento.' },
        { type: 'Botões de Ação', text: 'Estilização premium para botões de edição e exclusão de comunicados com feedback visual em hover.' }
      ]
    },
    {
      version: 'v4.7.51',
      date: '24/08/2026',
      title: 'NexaASSIST — Refatoração de Design System Vanilla CSS no Mapa de Salões e Header de Abas',
      description: 'Refatoração completa do componente DialysisScheduleTab com estilização pura em Vanilla CSS, cards de leitos e boxes com visual de alta densidade e tipografia moderna, e novo seletor de abas na Hero Section.',
      changes: [
        { type: 'Vanilla CSS', text: 'Estilização inline de alto padrão sem dependências externas não carregadas, garantindo compatibilidade total em todos os navegadores.' },
        { type: 'Cards de Leitos', text: 'Layout renovado com badges de agulhas e acessos nítidos, avatares em degradê e status de manutenção.' },
        { type: 'Abas Hero Section', text: 'Seletor de abas Escala vs Mural com fundo contrastante e badges ativas destacadas.' }
      ]
    },
    {
      version: 'v4.7.50',
      date: '24/08/2026',
      title: 'NexaASSIST — Escala Operacional de Hemodiálise por Salões & Turnos e Vínculo com Manutenção',
      description: 'Implementação do mapa visual interativo dos salões e turnos de hemodiálise, unificação de 570 pacientes, integração de 100% dos números de série de máquinas com o módulo de manutenção e substituição integral das planilhas manuais.',
      changes: [
        { type: 'Mapa de Salões', text: 'Visualização interativa por Salão (01, 02, 03) e Turnos (1º, 2º, 3º), organizado por Boxes (01 a 08 e Sala Amarela) e cadências Seg/Qua/Sex e Ter/Qui/Sáb.' },
        { type: 'Unificação de Pacientes', text: '570 pacientes únicos integrados, enriquecendo 503 registros existentes e cadastrando 67 novos pacientes com perfis clínicos completos.' },
        { type: 'Vínculo com Manutenção', text: 'Rastreabilidade de 90 máquinas Nipro Diamax 220F com status em tempo real e atalho direto para ficha técnica.' },
        { type: 'Acessos & Isolamento', text: 'Badges visuais para FAV (calibres 15, 16 e 17), CDL, Permcath e protocolos de Uso Único / HIV e Hepatite C.' },
        { type: 'Localizador & Trocas', text: 'Busca rápida global de pacientes e ferramenta ágil de remanejamento e alocação de vagas livres.' }
      ]
    },
    {
      version: 'v4.7.49',
      date: '23/08/2026',
      title: 'NexaMED — Matriz Semanal de Salões, Mapa de Cores de Trocas e Impressão A4 Paisagem',
      description: 'Reestruturação visual completa da escala médica inspirada na rotina real de clínicas de hemodiálise, com matriz semanal por salões e turnos, mapa de calor de trocas e vagas, bolsa de compensações e exportação em A4 Paisagem para mural.',
      changes: [
        { type: 'Matriz Semanal', text: 'Visualização da escala médica organizada por 1ª a 5ª semanas do mês com linhas por Salão 1, 2, 3 e DP nos 3 turnos diários.' },
        { type: 'Mapa de Cores', text: 'Células em Verde Claro para trocas/substituições, Vermelho Alerta para vagas/buracos de escala e Branco para plantões regulares.' },
        { type: 'Bolsa de Trocas', text: 'Painel no rodapé exibindo os pares de médicos com trocas no mês e balanço de coberturas de cada nefrologista.' },
        { type: 'Impressão A4 Paisagem', text: 'Layout diagramado para impressão em formato A4 Paisagem com cabeçalho institucional para afixação nos murais dos salões.' }
      ]
    },
    {
      version: 'v4.7.47',
      date: '23/08/2026',
      title: 'Módulo de T.I. — Servidor Centralizado de E-mail (SMTP) e Disparos Universais',
      description: 'Implementação de aba dedicada no módulo de T.I. (NexaCONFIG) para configuração centralizada do servidor de e-mail institucional, suporte a múltiplos provedores, teste em tempo real e controle de disparos por módulo.',
      changes: [
        { type: 'Servidor SMTP', text: 'Configuração completa de remetente, host, porta, TLS/SSL, usuário, senha de app, e-mail de resposta e cópia oculta (BCC) para auditoria.' },
        { type: 'Presets Rápidos', text: 'Seleção em 1 clique de perfis para Google Workspace/Gmail, Microsoft 365/Outlook, Amazon SES, Resend e SMTP Personalizado.' },
        { type: 'Teste em Tempo Real', text: 'Disparo de e-mail de teste com feedback visual instantâneo e diagnóstico de conexão.' },
        { type: 'Gatilhos por Módulo', text: 'Controle de permissões para disparos automáticos nos módulos NexaMED, NexaSERVICE, NexaHR, NexaPROCURE, NexaCAL e NexaASSIST.' },
        { type: 'Logs de Disparo', text: 'Histórico detalhado com registro de data, módulo emissor, destinatário e status de entrega.' }
      ]
    },
    {
      version: 'v4.7.45',
      date: '23/08/2026',
      title: 'NexaMED — Ajuste Visual do Header, Lista de Médicos na Escala e Correção do Seletor de Mês/Ano',
      description: 'Remoção do botão voltar e controle de acesso do cabeçalho, garantia de listagem de todos os médicos no modal de escala de plantões, aumento da largura do seletor de mês para evitar corte do ano e padronização de rótulos concisos.',
      changes: [
        { type: 'Cabeçalho Clean', text: 'Removidos o botão "Voltar" e o campo "Acesso" da Hero Section do NexaMED, deixando o cabeçalho limpo e alinhado ao padrão do sistema.' },
        { type: 'Escala de Médicos', text: 'Garantido o carregamento e exibição completa da lista de médicos nefrologistas no dropdown do modal de escalar plantão.' },
        { type: 'Seletor de Mês e Ano', text: 'Ajustada a largura do seletor mensal para 220px, exibindo o ano completo sem cortes em todos os navegadores e resoluções.' },
        { type: 'Rótulos Concisos', text: 'Aplicação da regra de 1 palavra única nos cabeçalhos e campos de formulário de todas as abas do NexaMED.' }
      ]
    },
    {
      version: 'v4.7.43',
      date: '22/08/2026',
      title: 'Padronização Estrita de Cargos e Setores (1 Palavra, Title Case e Ordem A-Z)',
      description: 'Todos os cargos e setores foram padronizados rigorosamente com 1 palavra apenas, primeira letra maiúscula e ordenação alfabética estrita nos dois campos.',
      changes: [
        { type: 'Cargos (A-Z)', text: 'Catálogo de cargos reestruturado com exatamente 1 termo (Administrador, Enfermeiro, Médico, Nutricionista, Técnico, etc.) em ordem alfabética.' },
        { type: 'Setores (A-Z)', text: 'Catálogo de 25 setores ajustado para termos únicos (Administração, Enfermagem, Farmácia, Hemodiálise, Recepção, etc.) em ordem alfabética.' },
        { type: 'Normalização Legada', text: 'Mapeamento inteligente para que cadastros antigos em caixa alta ou compostos sejam exibidos e salvos no novo formato padronizado.' }
      ]
    },
    {
      version: 'v4.7.42',
      date: '22/08/2026',
      title: 'Módulo RH — Cargos Selecionáveis Padronizados e Expansão de Setores Hospitalares',
      description: 'Transformação do campo de Cargo em seletor com lista padronizada da saúde, cadastro de 19 setores hospitalares e limpeza ativa de rótulos para padrão conciso de 1 palavra.',
      changes: [
        { type: 'Cargos Padronizados', text: 'Menu suspenso com cargos completos da área de saúde e hospitalar (Enfermagem, Nefrologia, Multidisciplinar, Farmácia, Engenharia Clínica e Gestão).' },
        { type: 'Setores Hospitalares', text: '19 setores especializados cadastrados cobrindo todas as áreas clínicas, de apoio, hotelaria/higienização e diretoria.' },
        { type: 'Rótulos Concisos', text: 'Aplicação estrita do padrão de 1 palavra única em todas as abas e formulários cadastrais do RH.' }
      ]
    },
    {
      version: 'v4.7.41',
      date: '22/08/2026',
      title: 'Correções: Deduplicação NexaMED e Busca Alfabética no Vale-Transporte',
      description: 'Remoção do card duplicado do NexaMED no seletor de módulos e ordenação alfabética com campo de busca de funcionários no modal de Vale-Transporte do RH.',
      changes: [
        { type: 'Seletor de Módulos', text: 'Removida a duplicidade do card NexaMED, mantendo o card oficial único no menu central.' },
        { type: 'Vale-Transporte (RH)', text: 'Lista de funcionários organizada de A a Z com campo de busca em tempo real por nome e cargo.' }
      ]
    },
    {
      version: 'v4.7.40',
      date: '22/08/2026',
      title: 'NexaMED — Aplicação do Design System Padrão Oficial Hero Section',
      description: 'Aplicação da Hero Section padrão com badge quadrado em degradê e ícone do estetoscópio, título com travessão e harmonização no Seletor de Módulos.',
      changes: [
        { type: 'Hero Section Padrão Oficial', text: 'Badge arredondado em degradê azul médico com ícone Stethoscope, título NexaMED — Gestão Médica & Escalas e subtítulo padronizado.' },
        { type: 'Seletor Central de Módulos', text: 'Adição do card NexaMED com permissões RBAC no grid principal de módulos do sistema.' }
      ]
    },
    {
      version: 'v4.7.39',
      date: '22/08/2026',
      title: 'NexaMED - Padrão Visual Clean do Header e Sincronização Total dos Médicos da Agenda',
      description: 'Ajuste do padrão visual do cabeçalho superior para o padrão clean/claro do NexaCLINIC e sincronização de todos os médicos da Agenda com o módulo NexaMED.',
      changes: [
        { type: 'Padrão Visual Harmonizado', text: 'Substituição do banner superior escuro por card branco com bordas e botões claros no padrão de excelência visual da clínica.' },
        { type: 'Sincronização de Médicos da Agenda', text: 'Carregamento unificado de todos os médicos cadastrados no sistema em todos os seletores e modais (Escala, Trocas, Procedimentos e Fechamento).' },
        { type: 'Portal do Médico', text: 'Harmonização do card do médico com avatar lilás e layout limpo.' }
      ]
    },
    {
      version: 'v4.7.38',
      date: '22/08/2026',
      title: 'Novo Módulo Gestão Médica & Escalas (NexaMED) - Escala de Salões/DP, Bolsa de Trocas com E-mail, Ronda da Recepção e Repasse Financeiro',
      description: 'Lançamento do módulo NexaMED para governança completa do corpo clínico: escala de plantões nos salões de hemodiálise e diálise peritoneal, portal do médico (sem valores), bolsa de trocas auditada com disparo de e-mails, integração automática com consultas concluídas da agenda (NexaCAL), ronda presencial na recepção (fim da prancheta), apuração de honorários com procedimentos e homologação automática para o Contas a Pagar do NexaFINANCE com segregação de acessos.',
      changes: [
        { type: 'Escala Mensal de Plantões', text: 'Grade de distribuição médica para Salões 1, 2, 3 e DP nos 3 turnos com Trava Anti-Buraco para garantir 100% de cobertura assistencial.' },
        { type: 'Portal do Médico', text: 'Visualização da escala pessoal de plantões limpa (sem valores), botão para solicitação de trocas e lançamento de procedimentos nefrológicos executados.' },
        { type: 'Bolsa de Trocas com E-mail', text: 'Fluxo em 3 etapas (solicitação, aceite e homologação) com rastreabilidade e envio automático de notificações por e-mail a cada transição.' },
        { type: 'Lançamento de Procedimentos', text: 'Registro de cateteres CDL, Permcath, biópsias renais e mapeamentos de FAV com paciente e data vinculados.' },
        { type: 'Integração com Agenda (NexaCAL)', text: 'Consultas concluídas e finalizadas na agenda entram automaticamente na contagem de produção médica do mês.' },
        { type: 'Ronda Médica na Recepção', text: 'Nova aba de ronda no módulo Recepção para auditar presencialmente os médicos nos salões com 1 toque (Presente, Atraso, Substituição, Falta).' },
        { type: 'Fechamento & Repasse Automático', text: 'Homologação da coordenação médica com criação automática do título no Contas a Pagar do NexaFINANCE sem expor dados financeiros sigilosos.' },
        { type: 'Extrato Médico em PDF', text: 'Emissão e impressão em 1 clique do holerite detalhado com discriminação de plantões, consultas e procedimentos.' }
      ]
    },
    {
      version: 'v4.7.37',
      date: '22/08/2026',
      title: 'Renovação do Módulo Clínico (NexaCLINIC) - Cockpit 360°, Prescrição Medicamentosa, Painel Laboratorial SBN, Laudos APAC, Calculadoras e Copiloto IA',
      description: 'Transformação profunda do Módulo Clínico & Assistencial em uma plataforma de prontuário eletrônico nefrológico de última geração, integrada com Farmácia, Salões, APAC/SUS, BI e Engenharia Clínica.',
      changes: [
        { type: 'Cockpit 360° do Paciente', text: 'Header unificado com foto, idade, tempo de diálise, tipo/sítio do acesso vascular, peso seco alvo, badges de alergias em destaque e sorologias ativas.' },
        { type: 'Prescrição Medicamentosa', text: 'Gestão completa de medicamentos intradialíticos (Eritropoetina, Noripurum) e de uso domiciliar, com modelos rápidos e envio direto de requisição para salão e farmácia.' },
        { type: 'Painel Laboratorial & Metas SBN', text: 'Histórico mensal de biomarcadores (Hb, Ferritina, Sat. Transf., Fósforo, Cálcio, PTH, Potássio, Kt/V, URR) com semáforo visual de metas da Sociedade Brasileira de Nefrologia.' },
        { type: 'Sessões & Alerta Hemodinâmico', text: 'Acompanhamento horário intradialítico com registro da máquina de diálise, cálculo de perda ponderal e alerta preventivo de taxa de ultrafiltração excessiva (> 13 mL/kg/h).' },
        { type: 'Central de Laudos APAC (SUS)', text: 'Controle de validade de autorizações de diálise com alerta preventivo de 30 dias e emissão oficial de Laudo de Solicitação de Procedimentos de Alta Complexidade (LME) para assinatura médica.' },
        { type: 'Evoluções Multiprofissionais', text: 'Abas por especialidade (Medicina, Enfermagem, Nutrição, Psicologia, Serviço Social) com filtros dedicados e botões de roteiro rápido em 1 clique.' },
        { type: 'Copiloto Clínico IA & Calculadoras', text: 'Síntese instantânea do prontuário com IA e calculadoras nefrológicas interativas de Kt/V Daugirdas, Ganzoni (déficit de ferro), Recirculação de Acesso e Taxa de UF.' },
        { type: 'Exportação e Ficha de Trânsito', text: 'Geração e download de sumário de transferência e trânsito em PDF formatado padrão CFM/SBN.' }
      ]
    },
    {
      version: 'v4.7.35',
      date: '22/08/2026',
      title: 'Módulo SESMT - Padronização dos Formulários de Inspeção de Extintores e Hidrantes',
      description: 'Remoção da coluna de assinatura individual dentro das tabelas das abas de Extintores e Hidrantes, posicionando os campos de responsabilidade técnica no rodapé do formulário conforme o padrão do checklist de EPI.',
      changes: [
        { type: 'Formulário de Extintores', text: 'Remoção da coluna de assinatura por linha da tabela e inclusão dos campos Inspetor e Técnico no rodapé do formulário antes do salvamento.' },
        { type: 'Formulário de Hidrantes', text: 'Remoção da coluna de assinatura por linha da tabela e inclusão dos campos Inspetor e Técnico no rodapé do formulário antes do salvamento.' },
        { type: 'Histórico e Auditoria', text: 'Adequação dos modais de visualização detalhada de inspeções de combate a incêndio sem coluna de assinatura.' },
        { type: 'Padronização de Rótulos', text: 'Aplicação da regra de termos únicos e diretos nos cabeçalhos e campos do SESMT.' }
      ]
    },
    {
      version: 'v4.7.34',
      date: '22/08/2026',
      title: 'Módulo de Compras Inteligente - Modelo dos 4 Saldos de Estoque, TTL de Requisições Configurável e Semáforo de Urgência',
      description: 'Implementação do modelo dos 4 saldos de estoque (Físico, Reservado, Disponível e Trânsito) no módulo de compras e almoxarifado, cálculo automático do saldo disponível para evitar falsos positivos de compra entre turnos, controle de tempo de vida (TTL inicial de 1h configurável em TI) para expiração automática de requisições pendentes, semáforo de urgência visual e renovação em 1 clique para enfermagem.',
      changes: [
        { type: '4 Saldos de Estoque em Compras', text: 'Aba Reposição com matriz de decisão inteligente exibindo Físico, Reservado (pedidos dos salões), Disponível (Físico - Reservado), Trânsito (pedidos em andamento), Mínimo e Sugestão. O gatilho de compra dispara quando Disponível <= Mínimo.' },
        { type: 'Detalhamento de Requisições por Salão', text: 'Clique direto no badge de saldo Reservado para inspecionar todas as requisições em aberto com código, salão, solicitante, paciente, quantidade e data/hora.' },
        { type: 'TTL de Requisições Configurável em T.I.', text: 'Parametrização do tempo limite das requisições (1h padrão, 2h, 4h, 8h/turno, 12h, 24h) com expiração automática das pendentes e liberação imediata do saldo reservado.' },
        { type: 'Semáforo de Urgência & Contagem Regressiva', text: 'Indicador visual de tempo restante nas requisições da enfermagem e farmácia com semáforo de urgência (verde, amarelo, vermelho) e botão de renovação em 1 clique para pedidos expirados.' },
        { type: 'Documentação e Manuais Atualizados', text: 'Atualização completa das diretrizes, tutoriais e dúvidas frequentes dos módulos de Compras, Estoque, Requisições e Configurações em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.7.32',
      date: '22/08/2026',
      title: 'Módulo de Compras (NexaPROCURE) - Reposição Crítica em Tempo Real, Pedidos em Lote, Design Padronizado e Fornecedores Ordenáveis',
      description: 'Evolução completa do módulo de compras: nova aba de Reposição Crítica integrada ao estoque mínimo da farmácia, geração de solicitações em lote com 1 clique, redesign do Hero Header com o padrão premium do sistema, colunas clicáveis de ordenação em fornecedores e manual interativo.',
      changes: [
        { type: 'Reposição Crítica em Tempo Real', text: 'Aba dedicada com monitoramento contínuo dos medicamentos e insumos com saldo zerado ou abaixo do estoque mínimo, cálculo automático de sugestão de compra e botão de solicitação rápida.' },
        { type: 'Solicitação em Lote', text: 'Botão no topo da aba de reposição que gera automaticamente pedidos unificados para todos os insumos críticos com um único clique.' },
        { type: 'Fornecedores com Colunas Ordenáveis', text: 'Cabeçalhos clicáveis em todas as colunas da tabela de fornecedores (Razão, CNPJ, Contato, Email e Prazo) para ordenação ascendente e descendente.' },
        { type: 'Hero Header Padronizado', text: 'Novo cabeçalho com ícone amplo 56x56px, gradiente temático de compras, tipografia 1.6rem e badges dinâmicos em todas as abas.' },
        { type: 'Manual do Módulo', text: 'Inclusão da documentação interativa completa do NexaPROCURE em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.7.31',
      date: '22/08/2026',
      title: 'Módulo NexaASSIST - Nomes Completos de Categorias, Hero Padronizado, 3 Modos de Visualização e Proteção de Autoria',
      description: 'Ajuste responsivo para exibição 100% integral dos nomes das categorias sem cortes, padronização dimensional do Hero Header com os módulos NexaSTOCK e NexaHR, adição de 3 modos de visualização (Compacta, Normal e Grade) e bloqueio de segurança para que cada usuário possa gerenciar apenas seus próprios comunicados.',
      changes: [
        { type: 'Nomes Completos sem Cortes', text: 'Remoção de restrições rígidas de largura na grade superior, permitindo que todas as categorias (Internação, Intercorrência, Serviço Social, Psicologia, etc.) exibam seus nomes completos.' },
        { type: 'Hero Header Padronizado', text: 'Ajuste das dimensões do ícone, títulos e botões para o padrão visual unificado presente no NexaSTOCK e NexaHR.' },
        { type: '3 Modos de Visualização', text: 'Seletor na barra de ferramentas para alternar entre Compacta (lista ágil em tabela), Normal (cards individuais) e Grade (mural em colunas tipo dashboard).' },
        { type: 'Proteção de Autoria', text: 'Botões de editar e excluir visíveis e acessíveis apenas para o autor do comunicado ou administradores do sistema.' }
      ]
    },
    {
      version: 'v4.7.30',
      date: '22/08/2026',
      title: 'Módulo NexaASSIST - Redesign Ultra-Clean, Grade Compacta de Categorias e Simplificação Operacional',
      description: 'Redesign completo do mural assistencial: unificação e eliminação da redundância entre KPIs e pílulas com a nova Grade Compacta de Categorias, remoção definitiva de recursos legados de e-mail e botões de ciente para uma experiência ágil e 100% clínica.',
      changes: [
        { type: 'Grade Compacta de Categorias', text: 'Unificação em uma linha fina de cards responsivos com ícone, nome e contador de cada categoria clínica, economizando mais de 60% de espaço vertical.' },
        { type: 'Hero Header Enxuto', text: 'Remoção do badge "Em Tempo Real" e do botão de e-mail, mantendo foco exclusivo no botão "+ Novo Comunicado".' },
        { type: 'Feed Clínico Despoluído', text: 'Remoção dos botões de "Dar Ciente", filtro "Não Lidos" e badges "Via E-mail", tornando a leitura rápida e direta para toda a equipe de salão.' },
        { type: 'Manual do Módulo', text: 'Atualização das diretrizes e tutoriais do NexaASSIST em moduleGuidesData.js.' }
      ]
    },
    {
      version: 'v4.7.29',
      date: '22/08/2026',
      title: 'Módulo NexaASSIST - Filtro de Datas Inteligente, Cards de KPI Clicáveis e Estabilização Antiflicker',
      description: 'Implementação de filtro temporal flexível (Hoje, Ontem, 7 Dias, 30 Dias, Este Mês e Personalizado), cards de KPI interativos clicáveis com destaque visual para filtragem direta por categoria, e blindagem estrutural completa contra re-renderizações e loops no feed assistencial.',
      changes: [
        { type: 'Cards de KPI Clicáveis', text: 'Clique direto nos cards de Total, Internações, Altas, Intercorrências e Pendentes para filtrar instantaneamente os resultados correspondentes no feed com feedback visual.' },
        { type: 'Filtro Dinâmico de Datas', text: 'Seletor de intervalo de datas integrado que recalcula métricas de KPI e comunicados do feed em tempo real com suporte a períodos predefinidos e personalizados.' },
        { type: 'Blindagem Antiflicker Definitiva', text: 'Prevenção de re-renderizações cíclicas via comparação de integridade de dados e listener Firestore unificado sem chamadas recursivas de erro.' },
        { type: 'Manual do Módulo', text: 'Atualização do guia interativo do NexaASSIST com instruções de uso dos novos filtros temporais e cards interativos.' }
      ]
    },
    {
      version: 'v4.7.26',
      date: '22/08/2026',
      title: 'Módulo NexaASSIST - Correção do Loop de Renderização, Ingestão IA e Sincronização dos E-mails Titan',
      description: 'Resolução definitiva do loop infinito de carregamento que causava o piscamento da tela no Feed Assistencial, integração dos 58 comunicados reais da clínica extraídos via IMAP da conta Titan, adição do botão de Ingestão IA no cabeçalho e padronização rigorosa de rótulos diretos.',
      changes: [
        { type: 'Eliminação de Loop / Piscamento', text: 'Correção do useEffect em AssistPanel desacoplando a dependência cíclica de pacientes e estabilizando a renderização dos comunicados em tempo real.' },
        { type: 'Sincronização Titan IMAP', text: 'Carga completa de 58 comunicados assistenciais reais extraídos da caixa integracao@dialize.com.br no Firestore e na base de fallback local.' },
        { type: 'Acesso Rápido Ingestão IA', text: 'Inclusão do botão "Ingestão IA" no cabeçalho para processamento, extração de entidades e aprovação de e-mails assistenciais.' },
        { type: 'Rótulos Diretos de 1 Palavra', text: 'Adequação de todos os formulários, filtros e modais removendo termos duplos com barras ou conectivos de acordo com as diretrizes do projeto.' },
        { type: 'Manual do Módulo', text: 'Atualização do manual interativo NexaASSIST em moduleGuidesData.js com fluxo de comunicados e sincronização.' }
      ]
    },
    {
      version: 'v4.7.24',
      date: '21/08/2026',
      title: 'Módulo de Requisições - Alinhamento Rigoroso ao Padrão de Design Hero Banner NexaREQ, 3 Modos de Visualização e Rótulos Únicos',
      description: 'Padronização 100% fiel do Hero Header do NexaREQ conforme os padrões do NexaSTOCK e NexaHR (remoção da tag flutuante sobre o título, layout limpo com ícone em gradiente teal, título e subtítulo alinhados), 3 modos de visualização (Compacta, Normal e Cards) e conformidade rigorosa da regra de termos únicos concisos.',
      changes: [
        { type: 'Alinhamento Hero Banner', text: 'Remoção do badge/pílula flutuante superior, deixando o cabeçalho idêntico ao padrão consolidado dos módulos NexaSTOCK e NexaHR.' },
        { type: '3 Modos de Visualização', text: 'Seletor no toolbar com visualizações Compacta (padrão de alta velocidade), Normal (detalhada com badges) e Cards (grade visual de pedidos com itens e ações).' },
        { type: 'Rótulos Diretos de 1 Palavra', text: 'Adequação rigorosa de todos os formulários e campos: "Insumo / Medicamento" alterado para "Insumo", "Salão de Destino" para "Salão", "Qtd Pedida" para "Quantidade", e "Observações / Justificativa" para "Observações".' },
        { type: 'Filtro por Salão', text: 'Novo filtro no toolbar permitindo triagem instantânea das requisições por Salão 1, Salão 2, Salão 3 ou Consultório.' },
        { type: 'Manual do Módulo', text: 'Atualização completa da base de conhecimento em moduleGuidesData.js com recursos, tutoriais e FAQs do NexaREQ.' }
      ]
    },
    {
      version: 'v4.7.20',
      date: '21/08/2026',
      title: 'Módulo Estoque & Farmácia - Gestão de Kits de Produtos, Identificação de Medicamentos Controlados, Logística de Salões e Ocultação de Saldo para Enfermagem',
      description: 'Lançamento da aba de Kits de Insumos & Procedimentos no NexaSTOCK, sinalização visual de Medicamentos Controlados (Portaria 344/ANVISA) em todo o sistema, campo obrigatório de Salão (Salão 1, Salão 2, Salão 3) para kits nas requisições da enfermagem, exibição do salão na triagem da farmácia e ocultação de saldo de estoque para a equipe de enfermagem.',
      changes: [
        { type: 'Kits de Insumos & Procedimentos', text: 'Nova aba "Kits" em Estoque com cadastro de pacotes padronizados, vinculação de insumos, ajuste de quantidades e cálculo de custo total.' },
        { type: 'Medicamentos Controlados (Portaria 344)', text: 'Opção no cadastro de produtos e sinalização visual destacada com badges de segurança vermelhos (🔒 Controlado / Portaria 344) em todo o sistema.' },
        { type: 'Logística de Salões de Diálise', text: 'Campo Salão (Salão 1, Salão 2, Salão 3) com validação obrigatória ao requisitar kits, exibido na triagem e atendimento da farmácia para entrega correta.' },
        { type: 'Ocultação de Saldo para Enfermagem', text: 'Remoção do indicador de saldo na busca de produtos da técnica, mantendo o pedido pautado unicamente na necessidade clínica do paciente.' },
        { type: 'Padronização de Rótulos Diretos', text: 'Aplicação da regra de rótulos concisos de 1 palavra em formulários, tabelas e modais, eliminando termos duplos e redundantes.' }
      ]
    },
    {
      version: 'v4.7.18',
      date: '21/08/2026',
      title: 'Módulo Estoque & Farmácia - Design Hero NexaSTOCK, 3 Modos de Visualização de Catálogo, Ações de Inventário/Transferência e Empréstimos com Parceiros Inteligentes',
      description: 'Padronização do Hero Header no design consolidado Nexa, inclusão de 3 modos de visualização no Catálogo de Produtos (Compacta [Padrão], Normal [Detalhada] e Cards [Grade Visual de Suprimentos]), inserção dos botões de ação "+ Novo Inventário" e "+ Nova Transferência", e campo digital auto-sugestivo de Clínicas Parceiras na aba de Empréstimos.',
      changes: [
        { type: 'Hero Header NexaSTOCK', text: 'Cabeçalho moderno com badge gradiente âmbar/laranja (Boxes), título estilizado, subtítulo explicativo e botão de ação rápida "+ Cadastrar Insumo".' },
        { type: '3 Visualizações do Catálogo', text: 'Seletor segmented no toolbar com visualizações Compacta (padrão de alta densidade 36px), Normal (detalhada com barra de estoque e saldo total em R$) e Cards (grade visual de suprimentos com indicadores e atalhos de pedido).' },
        { type: 'Botões de Inventário & Transferência', text: 'Inserção dos botões "+ Novo Inventário" e "+ Nova Transferência" diretamente nos cabeçalhos das respectivas abas.' },
        { type: 'Clínicas Parceiras em Empréstimos', text: 'Campo de Clínica Parceira integrado com auto-sugestão dinâmica de instituições hospitalares cadastradas + histórico automático de parceiros.' },
        { type: 'Manuais e Documentação', text: 'Atualização do guia interativo NexaSTOCK em moduleGuidesData.js com tutoriais práticos das novas ferramentas.' }
      ]
    },
    {
      version: 'v4.7.16',
      date: '21/08/2026',
      title: 'Módulo RH - 3 Modos de Visualização de Funcionários, Padrão Monetário Brasileiro e Nomenclatura Gestão de Vale-Transporte',
      description: 'Implementação de 3 modos de visualização rápida na aba Funcionários (Compacta [Padrão], Normal [Detalhada] e Cards [Grade Visual de Crachás]), padronização monetária brasileira (R$ 0,00) em todo o módulo e transição de nomenclatura para "Gestão de Vale-Transporte".',
      changes: [
        { type: '3 Visualizações de Funcionários', text: 'Seletor de modos na toolbar: Compacta (padrão de alta densidade), Normal (com salário formatado e tempo de casa) e Cards (grade com fotos, contato WhatsApp e ações rápidas).' },
        { type: 'Padrão Monetário Brasileiro', text: 'Formatação universal de valores em Real (R$ 1.234,56) e porcentagens (12,34%) com vírgula decimal em todos os cards, relatórios, modais e tabelas.' },
        { type: 'Gestão de Vale-Transporte', text: 'Renomeação de cabeçalhos e formulários de "Concessão" para "Gestão de Vale-Transporte" e "Novo Vale-Transporte", com sinalização de "Rota Especial".' },
        { type: 'Documentação & Manuais', text: 'Atualização do manual interativo NexaHR com instruções e FAQs das novas visualizações operacionais.' }
      ]
    },
    {
      version: 'v4.7.14',
      date: '21/08/2026',
      title: 'Módulo RH - Correção de Importação de Ícones (Clock) e Validação de Renderização',
      description: 'Correção de referência do ícone Clock do pacote Lucide-React na caixa de Absenteísmo do Painel de Controle do RH e validação completa de renderização de todos os cards.',
      changes: [
        { type: 'Correção de Ícone', text: 'Inclusão do componente Clock nos imports de lucide-react em HRPanel.jsx eliminando a falha de ReferenceError.' },
        { type: 'Estabilidade', text: 'Build e renderização do Painel de Controle validados e normalizados.' }
      ]
    },
    {
      version: 'v4.7.13',
      date: '21/08/2026',
      title: 'Módulo RH - Organização Inteligente de Cards do Dashboard, 5 Opções de Tamanho e Ajuste Visual de Header',
      description: 'Remoção do badge de tempo real do header NexaHR, expansão dos seletores de tamanho para 5 opções (Compacto, Pequeno, Médio, Grande e Largura Total), layout padrão reorganizado por densidade de informação e redesign dos cards métricos com ícones temáticos.',
      changes: [
        { type: 'Organização Proporcional', text: 'Reorganização automática das caixas: métricas numéricas em caixas compactas e listas operacionais (Aniversariantes, Vacinas, Advertências, Contratos) em 2 colunas.' },
        { type: '5 Opções de Tamanho', text: 'Inclusão das opções Compacto (1 Col Métrico), Pequeno (1 Col), Médio (2 Col), Grande (3 Col) e Largura Total (Linha Inteira).' },
        { type: 'Redesign de KPIs', text: 'Cards numéricos reformulados com ícones destacados, bordas harmônicas e legendas explicativas para eliminar espaços vazios.' },
        { type: 'Ajuste de Header', text: 'Remoção do badge de tempo real do banner NexaHR, mantendo o padrão visual com ícone gradiente e subtítulo corporativo.' }
      ]
    },
    {
      version: 'v4.7.12',
      date: '21/08/2026',
      title: 'Módulo RH - Central de 15 Relatórios Completos, Padronização Visual NexaASSIST e Otimização de Abas',
      description: 'Lançamento da Central de 15 Relatórios de RH com exportação PDF e Excel (XLSX), integração com o botão superior "Relatórios", padronização do banner hero no estilo NexaASSIST ("Em Tempo Real") e remoção da aba redundante de relatórios/importação.',
      changes: [
        { type: '15 Relatórios RH', text: 'Cadastro Geral, Vale-Transporte Consolidado, Presença Premiada, Aniversariantes, Advertências, Absenteísmo/Faltas, Turnover, Contratos de Experiência, Vacinas, Dependentes, Folha Sintética, Dados Bancários/PIX, Vencimentos de CNH/Documentos, Efetivo por Setor e Auditoria LGPD.' },
        { type: 'Exportação PDF & XLS', text: 'Geração com 1 clique de relatórios em PDF formatado corporativo e planilhas Excel nativas prontas para cálculos.' },
        { type: 'Design NexaASSIST', text: 'Hero banner padronizado com ícone gradiente, título com badge "• Em Tempo Real" e botão de ação rápida de cadastro.' },
        { type: 'Interface Limpa', text: 'Remoção da antiga aba de relatórios e importador CSV, centralizando todas as consultas na barra de navegação superior.' }
      ]
    },
    {
      version: 'v4.7.10',
      date: '21/08/2026',
      title: 'Módulo RH - Gestão Histórica de Vale-Transporte (VT) & Sincronização por Período',
      description: 'Sincronização integral do histórico de concessões de Vale-Transporte de março a agosto de 2026 no Firestore, com persistência automática de períodos, cálculo de recargas e atualização das concessões cadastradas.',
      changes: [
        { type: 'Histórico & Sincronização', text: 'Carga completa de todos os períodos anteriores (março a agosto/2026) diretamente na base de dados de produção.' },
        { type: 'Período no Cadastro', text: 'Inclusão de seleção explícita de período no formulário de concessão e persistência garantida do mês de vigência.' },
        { type: 'Cálculo de Recargas', text: 'Cálculo automático de valor previsto bruto, desconto legal de folha e recarga líquida necessária considerando saldo do cartão.' },
        { type: 'Padrão Visual Conciso', text: 'Padronização dos rótulos de formulários e cabeçalhos de tabela para termos únicos e diretos conforme diretrizes do sistema.' }
      ]
    },
    {
      version: 'v4.7.7',
      date: '20/08/2026',
      title: 'Central de Relatórios de Estoque & Farmácia (15 Relatórios Completos com PDF e XLS)',
      description: 'Lançamento da Central de Relatórios de Estoque & Farmácia: 15 relatórios analíticos completos com filtros por período, categoria e setor, pré-visualização em tabela e exportação de PDF corporativo e Excel nativo.',
      changes: [
        { type: 'Relatórios Físicos', text: 'Posição Geral, Curva ABC, Itens Críticos e Validades FEFO com cálculo de dias restantes.' },
        { type: 'Rastreabilidade', text: 'Consumo por Paciente, Dossiê de Recall Farmacêutico, Extrato Kardex e Requisições da Enfermagem.' },
        { type: 'Logística & Compras', text: 'Entrada de Notas Fiscais (NF-e), Compras por Fornecedor, Transferências e Previsão de Demanda (30/60 dias).' },
        { type: 'Exportação PDF/XLS', text: 'Exportação com um clique para PDF em modo paisagem e planilhas Excel formatadas para cálculos.' }
      ]
    },
    {
      version: 'v4.7.4',
      date: '20/08/2026',
      title: 'Rastreabilidade Hospitalar Completa de Medicamentos & Insumos, Sugestão FEFO e Painel de Recall',
      description: 'Lançamento do sistema completo de rastreabilidade clínica (Fases 1, 2, 3 e 4): gestão de múltiplos lotes com saldos atômicos, seleção de lote na dispensação com recomendação FEFO, registro histórico no prontuário do paciente e painel de busca reversa para Recall Sanitário.',
      changes: [
        { type: 'Gestão de Lotes', text: 'Estrutura Atômica de Lotes: Cadastro de lotes, datas de validade, saldos atuais e flag "Controla Lote" no catálogo de insumos/medicamentos.' },
        { type: 'Dispensação FEFO', text: 'Atendimento com Sugestão FEFO: A farmácia escolhe o lote a dispensar priorizando o vencimento mais próximo com baixa atômica de saldo.' },
        { type: 'Prontuário & Histórico', text: 'Rastreabilidade no Paciente: Nova aba "Medicamentos & Insumos" no Painel Clínico com histórico de cada dose, lote, validade e profissionais envolvidos.' },
        { type: 'Recall Sanitário', text: 'Busca Reversa: Nova aba no Estoque permitindo localizar instantaneamente fornecedor, nota fiscal de compra e todos os pacientes que receberam um lote investigado.' }
      ]
    },
    {
      version: 'v4.7.0',
      date: '19/08/2026',
      title: 'Central de Manuais e Guias Interativos dos Módulos & Padronização de Relatórios Brasileiros',
      description: 'Lançamento da Central de Manuais e Guias Interativos nativos em cada módulo (Recursos, Tutorial passo a passo e Dúvidas Frequentes), conversão total dos relatórios para datas DD/MM/AAAA e exportação de valores numéricos puros para Excel sem R$.',
      changes: [
        { type: 'Manual dos Módulos', text: 'Central de Auto-capacitação: Novo botão "Manual" no topo de cada módulo com abas de Recursos, Tutorial prático e Dúvidas frequentes (FAQ).' },
        { type: 'Base de Conhecimento', text: 'Instruções Operacionais: Conteúdo direto e objetivo para Financeiro, RH, Agenda, Estoque, Compras, Requisições, SESMT e Feed Assistencial.' },
        { type: 'Regra de Projeto', text: 'Documentação Contínua: Nova diretriz obrigatória de projeto que exige atualização dos manuais a cada nova funcionalidade desenvolvida.' },
        { type: 'Relatórios Brasileiros', text: 'Datas em Padrão Nacional: Conversão automática de datas para DD/MM/AAAA e preservação da ordenação cronológica nos 15 relatórios.' },
        { type: 'Excel Dinâmico', text: 'Células Numéricas Puras: Remoção do prefixo "R$" em exportações XLS para permitir fórmulas, somas e tabelas dinâmicas nativas.' }
      ]
    },
    {
      version: 'v4.1.1',
      date: '19/08/2026',
      title: 'Módulo Estoque & Farmácia - Zeração de Estoque Mínimo e Etapa Financeira Dedicada no Importador de NF-e',
      description: 'Zeração de estoque mínimo (minStock: 0) para todos os 1.221 produtos e inclusão da Etapa 3 (Financeiro) no assistente de importação de XML/PDF com conferência interativa, edição e inclusão de parcelas antes do lançamento no Contas a Pagar.',
      changes: [
        { type: 'Estoque Mínimo Zerado', text: 'Zeração de Estoque de Segurança: Todos os 1.221 produtos do catálogo e do banco Firestore tiveram o minStock redefinido para 0, eliminando alertas espúrios.' },
        { type: 'Etapa Financeira no Importador', text: 'Conferência de Duplicatas: Nova etapa no Wizard que exibe o valor total da nota, data de emissão e tabela editável de parcelas lidas do XML ou PDF DANFE.' },
        { type: 'Edição de Parcelas', text: 'Flexibilidade de Lançamento: Possibilidade de alterar vencimentos, valores, adicionar novas parcelas ou remover duplicatas com cálculo de validação em tempo real.' },
        { type: 'Fluxo em 5 Etapas', text: 'Processo Guiado: 1. Arquivo -> 2. Fornecedor -> 3. Financeiro -> 4. Mapear Itens -> 5. Finalizar, assegurando total precisão antes de gravar no estoque e financeiro.' }
      ]
    },
    {
      version: 'v4.1.0',
      date: '19/08/2026',
      title: 'Módulo Estoque & Farmácia - Zeração de Saldos, Limpeza de Histórico, Importador XML & PDF (DANFE) e Modais 100% Responsivos',
      description: 'Zeração completa dos saldos dos 1.221 produtos, exclusão do histórico de movimentações, suporte à importação de NF-e por XML e PDF DANFE com extração de faturas para o Contas a Pagar, e ajuste de todos os modais para visualização a 100% de zoom com rodapé fixo e corpo rolável.',
      changes: [
        { type: 'Zeração de Estoque', text: 'Saldo Inicial Zerado: Todos os 1.221 produtos do catálogo e do banco Firestore foram redefinidos para quantidade 0 (currentStock: 0).' },
        { type: 'Limpeza de Histórico', text: 'Histórico Limpo: Exclusão de todas as movimentações anteriores na coleção stock_transactions, preparando o ambiente para contagem física real.' },
        { type: 'Importador XML & PDF DANFE', text: 'Suporte a PDF e XML: Novo mecanismo inteligente com pdfjs-dist que lê DANFEs em PDF e XMLs SEFAZ, extraindo produtos, emitente, chaves e faturas/duplicatas.' },
        { type: 'Integração Financeira', text: 'Contas a Pagar Automático: Ao importar uma nota com parcelas/duplicatas, cada parcela é automaticamente lançada no Contas a Pagar com seu vencimento real e abastece o estoque.' },
        { type: 'Visual & Usabilidade', text: 'Modais com 100% de Zoom: Todos os formulários e modais (Produto, Fornecedor, Setor, Movimentação, Transferência, Empréstimos e Inventários) ganharam corpo rolável com botões de ação e cancelamento fixos e visíveis sem corte.' }
      ]
    },
    {
      version: 'v4.0.9',
      date: '19/08/2026',
      title: 'Módulo Financeiro - Saldo Pendente no Card Contas a Pagar e Remoção de Card Duplicado',
      description: 'Ajuste de foco no card Contas a Pagar do Mês para exibição exclusiva do saldo pendente a quitar, listagem de detalhamento filtrada apenas com títulos não pagos e remoção do card redundante Pagar Hoje & Atrasados.',
      changes: [
        { type: 'Saldo Pendente', text: 'Valor em Destaque: O card principal passa a exibir exclusivamente o saldo em aberto que falta pagar no mês selecionado.' },
        { type: 'Visual Limpo', text: 'Remoção de Textos Redundantes: Eliminação de legendas explicativas poluídas no rodapé do card.' },
        { type: 'Detalhamento Focado', text: 'Modal sem Títulos Pagos: Listagem filtrada trazendo apenas contas pendentes com botão de baixa direta.' },
        { type: 'Otimização de Cards', text: 'Exclusão de Card Duplicado: Removido o card Pagar Hoje & Atrasados para eliminar redundância com o card de Vencidos do Mês.' }
      ]
    },
    {
      version: 'v4.0.8',
      date: '19/08/2026',
      title: 'NexaASSIST - Sincronização em Nuvem (1 Minuto), Persistência no Firestore e Tempo Real',
      description: 'Ingestão e processamento 100% em nuvem a cada 1 minuto da caixa Titan (integracao@dialize.com.br), sincronização direta na coleção assist_posts do Firestore, escuta em tempo real (onSnapshot) e auto-vínculo com a base integral de 624 pacientes.',
      changes: [
        { type: 'Nuvem Contínua', text: 'Sincronização em Nuvem a cada 1 Min: Automação completa sem necessidade de computador ligado, com background daemon e workflow GitHub Actions rodando periodicamente.' },
        { type: 'Banco Firestore', text: 'Persistência Direta no Firestore: Todos os 18 comunicados de e-mails recebidos (incluindo 18 e 19/08) foram gravados e organizados na coleção assist_posts.' },
        { type: 'Tempo Real', text: 'Atualização Instantânea: Listener Firestore onSnapshot que atualiza o Feed Assistencial automaticamente sem exigir reload da página.' },
        { type: 'Fuzzy Matching 624 Pacientes', text: 'Vínculo Inteligente: Reconhecimento preciso de pacientes (Rafael Geraldo, Ronivon, Nilva, Estanislau, etc.) e preenchimento de Salão e Turno.' },
        { type: 'Regras de Segurança', text: 'Permissões do Firestore: Liberação de acesso autenticado à coleção assist_posts no firestore.rules.' }
      ]
    },
    {
      version: 'v4.0.5',
      date: '17/08/2026',
      title: 'NexaASSIST - Leitura Inteligente em Background, Auto-Vínculo de Pacientes e Limpeza da Interface',
      description: 'Automatização completa do processamento de e-mails assistenciais da caixa Titan (integracao@dialize.com.br), auto-vínculo de pacientes cadastrados por inteligência textual e remoção de botões manuais do cabeçalho.',
      changes: [
        { type: 'Auto-Vínculo de Pacientes', text: 'Vínculo Inteligente Sem Ação Manual: Identificação automática de pacientes no texto do e-mail (ex: ALEXANDRE JOSE DE PAULA, RAQUEL TABITA, CELSO GONÇALVES MATOS, FLAVIO FERREIRA) com associação direta de Salão, Turno e CPF.' },
        { type: 'Ingestão de E-mails Titan', text: 'Leitura em Background: Processamento contínuo dos comunicados de Admissão, Alta Hospitalar e Intercorrências recebidos na conta oficial da clínica.' },
        { type: 'Classificação Clínica', text: 'Categorização Automática: Classificação inteligente de urgência e categoria para infecções, tratamentos com antibióticos, admissões e hospitalizações.' },
        { type: 'Interface Limpa', text: 'Remoção de Botões Manuais: Cabeçalho simplificado sem botões redundantes de sincronização, operando 100% no fluxo automático.' }
      ]
    },
    {
      version: 'v4.0.4',
      date: '17/08/2026',
      title: 'Módulo Agenda (NexaCAL) - Feriados Nacionais do Brasil, Bloqueio de Ausências e Gestão de Grade & Cotas por Médico',
      description: 'Implementação de feriados nacionais dinâmicos, fechamento de dias para ausências médicas e configuração completa de cotas mensais de Primeira Consulta e Retorno, dias da semana e turnos de atendimento por profissional.',
      changes: [
        { type: 'Feriados Nacionais', text: 'Cálculo Dinâmico de Feriados: Integração automática de feriados fixos e móveis brasileiros (Carnaval, Páscoa, Corpus Christi, Tiradentes, Consciência Negra, Natal, etc.) com badges em todas as 4 visões da agenda e alertas no agendamento.' },
        { type: 'Bloqueio de Agenda', text: 'Fechamento de Dias e Ausências: Recurso para bloquear horários ou dias completos de médicos (férias, congressos, folgas, atestados) com verificação em tempo real de consultas já marcadas para remanejamento.' },
        { type: 'Grade & Cotas', text: 'Configuração Individual por Médico: Definição de limites mensais de Primeira Consulta, Retorno e Procedimentos com barra de progresso, dias da semana ativos, turnos de atendimento, tempo médio de consulta e limite de encaixes.' },
        { type: 'Validação Inteligente', text: 'Alertas Preventivos: Avisos automáticos no agendamento ao ultrapassar cotas mensais, agendar em feriados ou selecionar horários fora da grade do médico.' }
      ]
    },
    {
      version: 'v4.0.2',
      date: '17/08/2026',
      title: 'Módulo Financeiro - Padrão de Rótulos Concisos (1 Palavra) e Vinculação Direta de Centro de Custo',
      description: 'Padronização de todas as tabelas e formulários com rótulos de 1 palavra/termo direto e inclusão do seletor de Centro de Custo (31 centros) no formulário de inclusão/edição de despesas.',
      changes: [
        { type: 'Padrão UI/UX', text: 'Rótulos Concisos de 1 Palavra: Simplificação de todos os cabeçalhos de tabelas e labels de formulários (Fornecedor, Nota Fiscal, Parcela, Centro de Custo, Devido, Pago, Ações, Macroárea, Orçado, Realizado, etc.), eliminando conectivos redundantes e prevenindo truncamento visual.' },
        { type: 'Módulo Financeiro', text: 'Centro de Custo no Contas a Pagar: Inclusão do dropdown de seleção dos 31 Centros de Custo Hospitalares no formulário de Nova/Edição de Despesa, vinculando os lançamentos diretamente à matriz de Orçamento x Realizado.' },
        { type: 'Diretriz de Desenvolvimento', text: 'Regra Fixada no AGENTS.md: Estabelecido o padrão obrigatório de 1 palavra/termo direto para todas as novas interfaces e formulários do sistema.' }
      ]
    },
    {
      version: 'v4.0.1',
      date: '17/08/2026',
      title: 'Módulo Financeiro v4 - Coluna de Ações Sticky, Ocultação de Baixa em Títulos Pagos, Categorias Médicas e Centros de Custo Hospitalares',
      description: 'Grande reformulação de usabilidade e infraestrutura financeira para clínicas especializadas e hospitais: fixação de coluna de ações, categorias médicas especializadas e 31 centros de custo hospitalares estruturados.',
      changes: [
        { type: 'Usabilidade & UX', text: 'Coluna de Ações Fixa (Sticky Right): A coluna "Ações & Baixa" permanece permanentemente visível e fixada à direita da tabela com sombra suave, sem exigir rolagem horizontal até o fim.' },
        { type: 'Usabilidade & UX', text: 'Cabeçalho e Scroll Otimizados: Cabeçalho com fixação superior (Sticky Header) e container com rolagem interna suave e barra visível no campo de visão.' },
        { type: 'Regra de Negócio', text: 'Baixa Inteligente: O botão "Baixar" é automaticamente ocultado para títulos 100% quitados, exibindo "Baixar Saldo" apenas quando houver saldo pendente remanescente.' },
        { type: 'Categorias Médicas', text: 'Catálogo Especializado: Cadastro de 17 novas categorias médicas e hospitalares (MatMed, Medicamentos Clínicos, Concentrados, Dialisadores, Osmose Reversa, Gases Medicinais, Engenharia Clínica, RSS, etc.).' },
        { type: 'Centros de Custo', text: 'Estruturação Hospitalar Completa: 31 centros de custo cadastrados e distribuídos hierarquicamente nas 5 macro áreas (Clínico/Assistencial, Infraestrutura/Hotelaria, RH, Governança/TI e Fiscal/Logística).' }
      ]
    },
    {
      version: 'v3.3.84',
      date: '17/08/2026',
      title: 'Módulo Financeiro - Correção de Escopo em Acumuladores e Blindagem Case-Insensitive',
      description: 'Correção de ReferenceError em acumuladores de totais pagos e blindagem completa da leitura de status de pagamentos.',
      changes: [
        { type: 'Correção Crítica', text: 'Correção de escopo de variável nos acumuladores de redução do FinancePanel (paidAmount e totalPaidRealized).' },
        { type: 'Financeiro', text: 'Normalização no Firestore: 124 lançamentos de débitos atualizados para o status padronizado "Pago".' },
        { type: 'Financeiro', text: 'Blindagem de Cálculos: Implementada função helper isItemPaid insensível a maiúsculas/minúsculas para todos os quadros e relatórios.' },
        { type: 'Painel Operacional', text: 'Correção de Títulos em Atraso e Próximos 7 Dias: Contas e débitos quitados não são mais classificados indevidamente como pendências.' },
        { type: 'Relatórios Contábeis', text: 'DRE, Fluxo Diário e Previsão de Caixa alinhados com o extrato bancário realizado.' }
      ]
    },
    {
      version: 'v3.3.81',
      date: '17/08/2026',
      title: 'Módulo Financeiro - Limpeza Integral da Base de Dados na Nuvem (Reset Geral)',
      description: 'Executada a exclusão em lote de todos os registros legados e fictícios do módulo financeiro no Firestore para início de operação oficial do zero.',
      changes: [
        { type: 'Financeiro', text: 'Limpeza em Nuvem: Exclusão de 985 documentos legados das coleções accounts_payable, accounts_receivable, debts, bank_statements, budget_plans e agreements.' },
        { type: 'Financeiro', text: 'Permissões do Firestore: Atualizadas regras de segurança do Firestore (firestore.rules) para todas as coleções financeiras.' },
        { type: 'Financeiro', text: 'Eliminação de Auto-seeding: Removidos dados fictícios de fallback do mockFirebase para garantir abertura limpa com zero registros.' },
        { type: 'Financeiro', text: 'Saldo Inicial de Caixa: Redefinido padrão de saldo inicial para R$ 0,00 na projeção de fluxo de caixa.' },
        { type: 'Financeiro', text: 'Otimização de Bundle: Removido import de dados estáticos legados, reduzindo o tamanho do pacote em mais de 200 kB.' }
      ]
    },
    {
      version: 'v3.3.79',
      date: '17/08/2026',
      title: 'Módulo NexaHR - Regras Estritas de Presença Premiada & Relatório de Ganhadores com Impressão',
      description: 'Implementação das novas regras de elegibilidade (apenas CLT > 90 dias de contrato e sem advertências/ausências) e emissão de relatório oficial com recibo de assinatura.',
      changes: [
        { type: 'Recursos Humanos', text: 'Regra de Vínculo CLT: Apenas colaboradores contratados sob regime CLT são considerados elegíveis para o bônus.' },
        { type: 'Recursos Humanos', text: 'Carência Contratual (>90 dias): Exclusão automática de colaboradores em período de experiência (até 90 dias de admissão).' },
        { type: 'Recursos Humanos', text: 'Desclassificação por Advertências: Qualquer advertência disciplinar registrada no mês de competência desclassifica o colaborador.' },
        { type: 'Recursos Humanos', text: 'Desclassificação por Faltas: Ausências ou faltas não justificadas no período eliminam a elegibilidade ao prêmio.' },
        { type: 'Recursos Humanos', text: 'Novo Relatório Oficial de Ganhadores: Modal completo com resumo executivo, valor total do investimento e listagem detalhada de contemplados.' },
        { type: 'Recursos Humanos', text: 'Folha de Impressão A4 com Assinaturas: Formatação padronizada para impressão com campo de assinatura para recibo do colaborador e aprovação da gestão.' },
        { type: 'Recursos Humanos', text: 'Exportação em PDF e CSV: Download estruturado via jsPDF e arquivo CSV para integração contábil e de folha de pagamento.' },
        { type: 'Recursos Humanos', text: 'Auditoria de Excluídos: Painel com detalhamento e justificativas transparentes de todas as desclassificações apuradas no mês.' }
      ]
    },
    {
      version: 'v3.3.77',
      date: '17/08/2026',
      title: 'NexaASSIST - Conector Oficial Titan IMAP & Sincronização em Tempo Real',
      description: 'Integração oficial com a caixa de e-mails da Titan para sincronização automática de comunicados assistenciais com IA.',
      changes: [
        { type: 'NexaASSIST & E-mail', text: 'Conexão direta ao servidor IMAP imap.titan.email:993 (SSL) na conta integracao@dialize.com.br.' },
        { type: 'NexaASSIST & E-mail', text: 'Script Python autônomo com sanitização de corpo de e-mail e classificação NLP contínua.' },
        { type: 'NexaASSIST & E-mail', text: 'Botão "Sincronizar Caixa Titan" integrado ao topo do painel assistencial.' },
        { type: 'NexaASSIST & E-mail', text: 'Ingestão e tratamento validado do primeiro comunicado real da equipe assistencial.' }
      ]
    },
    {
      version: 'v3.3.75',
      date: '17/08/2026',
      title: 'Módulo NexaASSIST - Central & Feed Assistencial Inteligente',
      description: 'Lançamento do hub de comunicação rápida com mural de salões, ingestão de e-mails via IA e linha do tempo no prontuário.',
      changes: [
        { type: 'NexaASSIST', text: 'Novo módulo centralizado para comunicados rápidos, internações, altas e intercorrências.' },
        { type: 'NexaASSIST', text: 'Mural de notícias em linha do tempo com filtros inteligentes por Salão (1, 2, 3, DP), Turno e Categoria.' },
        { type: 'NexaASSIST', text: 'Motor de Inteligência Artificial para leitura e estruturação automática da conta espelho de e-mails.' },
        { type: 'NexaASSIST', text: 'Controle de leitura interativo ("Dar Ciente") com histórico de visualizações por profissional.' },
        { type: 'NexaASSIST', text: 'Integração direta com o Prontuário Médico exibindo a Linha do Tempo Assistencial do paciente.' },
        { type: 'NexaASSIST', text: 'Substituição gradual da lista de e-mail assistencia@... para eliminação de sobrecarga nas caixas de 10GB.' }
      ]
    },
    {
      version: 'v3.3.73',
      date: '14/08/2026',
      title: 'Módulo Agenda (NexaCAL) - Encaixes, Horários Flexíveis, Idade Automática e Legenda',
      description: 'Aprimoramentos de agendamento clínico com suporte a múltiplos pacientes no mesmo horário, alerta de encaixe e cálculo de idade.',
      changes: [
        { type: 'Agenda & Recepção', text: 'Consultório padrão definido como "Nenhum" ao criar novos agendamentos.' },
        { type: 'Agenda & Recepção', text: 'Campos de Horário Inicial e Final livres (tipo time) para agendamento em qualquer horário.' },
        { type: 'Agenda & Recepção', text: 'Suporte a múltiplos pacientes no mesmo horário para acomodar encaixes clínicos.' },
        { type: 'Agenda & Recepção', text: 'Alerta inteligente de conflito de horário no modal com opção de confirmar como Encaixe ⚡.' },
        { type: 'Agenda & Recepção', text: 'Data de nascimento no formulário com cálculo automático e dinâmico da idade do paciente.' },
        { type: 'Agenda & Recepção', text: 'Destaque visual exclusivo para atendimentos de Encaixe com badge e cor âmbar.' },
        { type: 'Agenda & Recepção', text: 'Barra de Legenda Explicativa de Cores & Status no topo do painel da agenda.' }
      ]
    },
    {
      version: 'v3.3.71',
      date: '14/08/2026',
      title: 'Módulo NexaCAL (Agenda) - Ativação e Novas Experiências',
      description: 'Upgrade completo da agenda clínica para operação simultânea de múltiplos atendentes com persistência rápida na nuvem.',
      changes: [
        { type: 'Agenda & Recepção', text: 'Cards de KPIs do dia (Total, Confirmados, Aguardando Recepção, Em Consulta e Concluídos).' },
        { type: 'Agenda & Recepção', text: 'Disparo real de confirmações por WhatsApp Web em 1 clique.' },
        { type: 'Agenda & Recepção', text: 'Busca inteligente de pacientes por Nome, CPF e Telefone com auto-complete no modal.' },
        { type: 'Agenda & Recepção', text: 'Modal completo de edição e reagendamento com bloqueio inteligente de conflitos.' },
        { type: 'Agenda & Recepção', text: 'Visualização por salas/consultórios lado a lado e atalho rápido para o dia de Hoje.' }
      ]
    },
    {
      version: 'v3.3.70',
      date: '14/08/2026',
      title: 'Módulo de TI - Gestão Flexível de Perfis de Usuários',
      description: 'Remoção de regras fixas de perfis, permitindo que o Administrador altere e mantenha qualquer perfil livremente.',
      changes: [
        { type: 'Módulo de TI', text: 'Removidas sobreposições fixas em código para perfis de usuários (anacg@nexa.com, jsoares@nexa.com, etc.).' },
        { type: 'Módulo de TI', text: 'Alterações de perfil salvas pelo Administrador agora persistem de forma 100% dinâmica no banco Firestore.' },
        { type: 'Módulo de TI', text: 'Usuárias anacg e jsoares definidas no perfil de Recursos Humanos com liberdade para alteração a qualquer momento.' }
      ]
    },
    {
      version: 'v3.3.69',
      date: '14/08/2026',
      title: 'Módulo SESMT - Correção de Estilização no Dashboard',
      description: 'Correção do erro ReferenceError: styles is not defined ao acessar o painel do SESMT.',
      changes: [
        { type: 'Módulo SESMT', text: 'Restaurados os estilos e seletores de setor no Dashboard do SESMT, normalizando o acesso a todas as abas.' }
      ]
    },
    {
      version: 'v3.3.68',
      date: '14/08/2026',
      title: 'Módulo SESMT - Cadastro Dinâmico de Equipamentos & Monitoramento de Validades',
      description: 'Gestão patrimonial completa de extintores e hidrantes com automação de validades.',
      changes: [
        { type: 'Módulo SESMT', text: 'Criada aba "Cadastro de Equipamentos" para adicionar, editar, inativar e excluir extintores e hidrantes com controle de setor, tipo, capacidade e validades.' },
        { type: 'Módulo SESMT', text: 'Formulários semanais dinâmicos: equipamentos ativos carregam automaticamente com tipo e localização, sem necessidade de digitar validade toda semana.' },
        { type: 'Módulo SESMT', text: 'Monitoramento inteligente de validades no Dashboard cruzando dados cadastrais com alertas de recarga e vencimento.' }
      ]
    },
    {
      version: 'v3.3.67',
      date: '14/08/2026',
      title: 'Módulo SESMT - Histórico de Registros & Seletor de Período no Dashboard',
      description: 'Nova aba de Histórico de Auditorias com visualização detalhada e filtros de período no Dashboard.',
      changes: [
        { type: 'Módulo SESMT', text: 'Desenvolvida a aba "Histórico de Registros" com listagem de checklists de EPI, Extintores e Hidrantes, busca, filtros e modal com a inspeção completa.' },
        { type: 'Módulo SESMT', text: 'Adicionado seletor de períodos no Dashboard (Hoje, 7 dias, Mês Atual, Mês Anterior, Ano e Personalizado) com filtros de setor e turno.' }
      ]
    },
    {
      version: 'v3.3.66',
      date: '14/08/2026',
      title: 'Módulo SESMT - Permissões Cloud Firestore',
      description: 'Liberação de regras de gravação para as inspeções do SESMT.',
      changes: [
        { type: 'Módulo SESMT', text: 'Configuração e deploy das regras de segurança no Firestore para permitir salvar e consultar inspeções de EPI, Extintores e Hidrantes.' }
      ]
    },
    {
      version: 'v3.3.65',
      date: '14/08/2026',
      title: 'Módulo SESMT - Seleção de Turno de Trabalho no Checklist de EPI',
      description: 'Opção para selecionar o turno de trabalho (Manhã / Tarde / Noite) nas inspeções diárias.',
      changes: [
        { type: 'Módulo SESMT', text: 'Inclusão do seletor de Turno de Trabalho (1º Turno - Manhã, 2º Turno - Tarde, 3º Turno - Noite) no cabeçalho do formulário diário de EPI.' }
      ]
    },
    {
      version: 'v3.3.64',
      date: '14/08/2026',
      title: 'Módulo SESMT - Correção de Exibição dos Cabeçalhos',
      description: 'Correção de estilo para visualização nítida dos nomes das colunas.',
      changes: [
        { type: 'Módulo SESMT', text: 'Correção da sobreposição do CSS global nos cabeçalhos das tabelas de extintores e hidrantes, garantindo texto branco nítido sobre fundo navy blue.' }
      ]
    },
    {
      version: 'v3.3.63',
      date: '14/08/2026',
      title: 'Módulo SESMT - Ajuste de Colunas de Extintores',
      description: 'Padronização de todas as colunas da tabela de extintores e inclusão do campo de assinatura.',
      changes: [
        { type: 'Módulo SESMT', text: 'Adicionados e corrigidos os nomes das colunas: N° Extintor, Tipo, Acesso e Visib., Sinalização, Pino, Lacre / anel, Pressurização, Mangueira, Bico, Estado Físico, Validade e Assinatura.' },
        { type: 'Módulo SESMT', text: 'Inclusão do campo de Assinatura individual por extintor e novo visual com alto contraste nos cabeçalhos.' }
      ]
    },
    {
      version: 'v3.3.61',
      date: '12/08/2026',
      title: 'Desmembramento dos Setores de Hemodiálise no SESMT (Salão-1, Salão-2 e Salão-3)',
      description: 'Ajuste na seleção de setores do formulário de Verificação Diária de EPI (NexaSAFE), dividindo o Salão de Hemodiálise em Salão-1, Salão-2 e Salão-3 para maior precisão na auditoria.',
      changes: [
        { type: 'Setores SESMT', text: 'Substituição do setor "Salão Hemodiálise" pelas opções específicas "Salão-1", "Salão-2" e "Salão-3" no formulário de verificação diária de EPI.' },
        { type: 'BI & Indicadores', text: 'Sincronização dos gráficos e relatórios de conformidade por setor no Dashboard do SESMT.' }
      ]
    },
    {
      version: 'v3.3.58',
      date: '12/08/2026',
      title: 'Expansão da Matriz RBAC & Perfis de Permissão (SESMT, Almoxarifado, Manutenção e mais)',
      description: 'Atualização e sincronização da matriz RBAC e seletor de perfis de usuário para incluir SESMT & Segurança do Trabalho, Almoxarifado & Farmácia, Manutenção & Engenharia Clínica, Faturamento & APACs e Compras & Suprimentos.',
      changes: [
        { type: 'Matriz RBAC', text: 'Inclusão do módulo SESMT & Segurança (NexaSAFE) na matriz de permissões por perfil.' },
        { type: 'Perfis de Permissão', text: 'Expansão do seletor de perfis de usuário para cobrir os 10 perfis do sistema (Administrador, Recepção, Clínico, Financeiro, RH, SESMT, Almoxarifado, Manutenção, APACs e Compras).' },
        { type: 'Sincronização Cloud', text: 'Auto-seeding inteligente garantindo a gravação de todos os perfis e suas respectivas permissões na coleção user_profiles no Firestore.' }
      ]
    },
    {
      version: 'v3.3.56',
      date: '12/08/2026',
      title: '4 Modos de Visualização & Busca no Portal de Módulos',
      description: 'Implementação de 4 modos de exibição (Grid Padrão, Lista Detalhada, Lista Compacta e Cards Expandidos) com busca por texto em tempo real no Portal de Módulos.',
      changes: [
        { type: 'Visualizações', text: 'Inclusão dos 4 modos de exibição no seletor de módulos (Grid, Detalhada, Compacta e Expandida), mantendo o Grid como visão padrão.' },
        { type: 'Busca em Tempo Real', text: 'Adicionada barra de pesquisa para filtrar módulos instantaneamente por nome, subtítulo ou descrição.' },
        { type: 'Usabilidade', text: 'Barra de ferramentas superior intuitiva para alteração de layout com 1 clique e resposta responsiva.' }
      ]
    },
    {
      version: 'v3.3.54',
      date: '12/08/2026',
      title: 'Módulo SESMT & Perfil de Acesso para roseannefa',
      description: 'Criação do módulo SESMT & Segurança do Trabalho, perfil RBAC próprio e vinculação da usuária roseannefa.',
      changes: [
        { type: 'Módulo SESMT', text: 'Desenvolvimento do novo portal NexaSAFE (Checklist Diário EPI, Extintores, Hidrantes e BI Dashboard).' },
        { type: 'RBAC / Governança', text: 'Criação do Perfil de Acesso SESMT & Segurança do Trabalho no controle de acessos.' },
        { type: 'Gestão de Usuários', text: 'Cadastro e vinculação da usuária Roseanne Faria (roseannefa@nexa.com) ao perfil SESMT.' }
      ]
    },
    {
      version: 'v3.3.50',
      date: '12/08/2026',
      title: 'Correção de Autenticação e Fallback de Login',
      description: 'Resolução do bloqueio auth/too-many-requests no login.',
      changes: [
        { type: 'Módulo TI', text: 'Implementado fallback de sessão automática prevenindo travamentos por excesso de tentativas.' }
      ]
    },
    {
      version: 'v3.3.48',
      date: '12/08/2026',
      title: 'Restauração de Acesso Financeiro (daliam@nexa.com)',
      description: 'Ajuste de permissões e perfis de usuário no sistema.',
      changes: [
        { type: 'Módulo TI', text: 'Restaurado acesso da usuária Dália Moraes (daliam@nexa.com) ao Módulo Financeiro com perfil de Gestão Financeira.' }
      ]
    },
    {
      version: 'v3.3.46',
      date: '12/08/2026',
      title: 'Atualizações no Módulo Financeiro',
      description: 'Adição de filtro por Mês/Ano no Contas a Pagar e exclusão de notas duplicadas.',
      changes: [
        { type: 'Módulo Financeiro', text: 'Adicionado filtro de Mês/Ano para a visualização padrão de Contas a Pagar.' },
        { type: 'Módulo Financeiro', text: 'Removido botão Limpar Duplicatas, exclusão realizada via script.' }
      ]
    },
    {
      version: 'v3.3.44',
      date: '12/08/2026',
      title: 'Atualizações no Módulo Financeiro',
      description: 'Limpeza de duplicatas, remoção da importação da planilha, troca de coluna para "Número da Nota" e campo de data no registro de baixa.',
      changes: [
        { type: 'Módulo Financeiro', text: 'Adicionado botão para remover registros duplicados importados.' },
        { type: 'Módulo Financeiro', text: 'Botão de importação da planilha de Betim removido.' },
        { type: 'Módulo Financeiro', text: 'Coluna "Filial & Competência" substituída por "Número da Nota".' },
        { type: 'Módulo Financeiro', text: 'Inserido campo "Data do Pagamento" no momento de baixar um título.' }
      ]
    },
    {
      version: 'v3.3.42',
      date: '11/08/2026',
      title: 'Importação Contas a Pagar Betim 2026 (Módulo Financeiro)',
      description: 'Implementada rotina automatizada e anti-duplicidade para importação dos 1.191 registros da planilha de Contas a Pagar (Betim) referente a 2026.',
      changes: [
        { type: 'Módulo Financeiro', text: 'Adicionada importação inteligente JSON via painel financeiro.' }
      ]
    },
    {
      version: 'v3.3.40',
      date: '11/08/2026',
      title: 'Novos Motivos de Advertência no RH (Desídia e Indisciplina)',
      description: 'Inclusão das opções "Desídia" e "Indisciplina" no menu de motivos ao registrar advertências na ficha do colaborador.',
      changes: [
        { type: 'Recursos Humanos', text: 'Adicionados os motivos "Desídia" e "Indisciplina" na seleção de advertências do colaborador.' }
      ]
    },
    {
      version: 'v3.3.39',
      date: '11/08/2026',
      title: 'Ausências de Colaboradores por Dias (Módulo RH)',
      description: 'Atualização na aba de Ausências da ficha do colaborador para contagem e registro de faltas/ausências em Dias Perdidos (em vez de Horas).',
      changes: [
        { type: 'Recursos Humanos', text: 'Alterado o campo "Horas Perdidas" para "Dias Perdidos" na ficha de Ausências do colaborador.' },
        { type: 'Tabela & Widgets', text: 'Coluna da tabela e lista de ausências recentes atualizadas para contabilizar e exibir quantidade de Dias.' }
      ]
    },
    {
      version: 'v3.3.38',
      date: '11/08/2026',
      title: 'Restrição de Perfil Administrador Exclusivo e Ajuste de Usuárias RH',
      description: 'Restrição do perfil de Administrador exclusivamente ao e-mail contato@techcosta.net e fixação do perfil de Recursos Humanos (RH) para as usuárias anacg@nexa.com e jsoares@nexa.com.',
      changes: [
        { type: 'Segurança & RBAC', text: 'Perfil Administrador atribuído e mantido exclusivamente para contato@techcosta.net.' },
        { type: 'Controle de Acesso', text: 'Reconfiguração automática e permanente do perfil das usuárias anacg@nexa.com e jsoares@nexa.com para Recursos Humanos (RH).' },
        { type: 'Módulo TI', text: 'Disponibilização da opção explícita de perfil Recursos Humanos (RH) no gerenciamento de usuários do painel de administração/TI.' }
      ]
    },
    {
      version: 'v3.3.35',
      date: '2026-08-10',
      title: 'Importação Final e Preparo de Futuro',
      description: 'Conclusão da importação de Janeiro e Fevereiro e otimização do módulo HR para projeções futuras.',
      changes: [
        { type: 'Importação', text: 'Importação concluída do histórico completo de Janeiro e Fevereiro de 2026.' },
        { type: 'Otimização', text: 'Otimização do componente HRPanel.jsx para tornar o cálculo do mês de projeção do VT totalmente dinâmico, suportando recargas e cálculos sem limitação de datas hardcoded.' },
        { type: 'Interface', text: 'O seletor de meses de VT agora exibe 24 meses consecutivos a partir de 2026 de forma dinâmica.' }
      ]
    },
    {
      version: '3.3.34',
      date: '10/08/2026',
      title: 'Importação do Histórico de Março/2026 e Abril/2026 de Vale-Transporte',
      description: 'Leitura e cadastramento completo dos relatórios de VT de Março/2026 e Abril/2026, cobrindo o histórico semestral completo no RH.',
      changes: [
        { type: 'Base Histórica', text: 'Cadastramento de todos os colaboradores e recargas dos períodos de Março/2026 e Abril/2026.' },
        { type: 'Navegação Temporal', text: 'Inclusão de Março/2026 e Abril/2026 no seletor de períodos do painel de Vale-Transporte.' }
      ]
    },
    {
      version: '3.3.33',
      date: '10/08/2026',
      title: 'Importação de Vale-Transporte dos Meses Anteriores (Junho/2026 e Maio/2026)',
      description: 'Processamento e importação dos relatórios oficiais de VT de Junho/2026 e Maio/2026 com mais de 80 colaboradores por período.',
      changes: [
        { type: 'Histórico Completo', text: 'Importação integral das planilhas de Junho/2026 e Maio/2026 com tarifas de ida/volta, saldos em cartão e recargas.' },
        { type: 'Seletor de Períodos', text: 'Opções de consulta estendidas no Mês/Ano incluindo Maio/2026, Junho/2026, Julho/2026 e Agosto/2026.' }
      ]
    },
    {
      version: '3.3.31',
      date: '10/08/2026',
      title: 'Importação Oficial de Vale-Transporte (Agosto/2026 - 67 Colaboradores) & Projeção Futura',
      description: 'Leitura e importação completa da planilha de Agosto/2026 com 67 colaboradores, destaques visuais de saldo e ferramenta de projeção para meses futuros.',
      changes: [
        { type: 'Importação', text: 'Importação rigorosa de 67 colaboradores com valores de Ida, Volta, Total Dia, Escala (2ªa6ª, Seg-Sáb, 12x36), Previsto, Saldo 01/08 e Recarga Necessária.' },
        { type: 'Sincronização RH', text: 'Vinculação automática de todos os colaboradores com o cadastro central de funcionários do módulo RH.' },
        { type: 'Visualização & Cores', text: 'Destaque em Laranja para Concessões Especiais, Amarelo para Saldo Excedente e Vermelho para Saldo Negativo/Ajustar.' },
        { type: 'Projeção & Exportação', text: 'Ferramenta de projeção automatizada para meses seguintes e exportação do relatório de recarga em formato CSV.' }
      ]
    },
    {
      version: '3.3.28',
      date: '10/08/2026',
      title: 'Atualização e Importação de Vale-Transporte (Módulo RH)',
      description: 'Adicionados novos campos no painel de Vale-Transporte e realizada a importação da planilha de Julho de 2026.',
      changes: [
        { type: 'Novos Campos', text: 'Adicionados os campos Custo Ida, Custo Volta, Escala, Saldo Atual e Recarga Necessária no formulário e listagem.' },
        { type: 'Importação', text: 'Criação de script para processar e importar os dados da planilha de Vale-Transporte para o banco de dados.' }
      ]
    },
    {
      version: '3.3.26',
      date: '08/08/2026',
      title: 'Modos de Visualização (Compacto, Normal, Card) e Limpeza de Setores',
      description: 'Adicionado seletor de modo de exibição nas abas e padronização da lista de setores.',
      changes: [
        { type: 'Visualização', text: 'Opções de visualização em modo Compacto (Padrão), Normal e Card para Ordens de Serviço, Equipamentos e Cronograma.' },
        { type: 'Setores', text: 'Remoção de Salão A/B/C da lista padrão de setores para uso dos Salões 1, 2 e 3.' }
      ]
    },
    {
      version: '3.3.25',
      date: '08/08/2026',
      title: 'Seletor de Setor e Localização de Equipamentos',
      description: 'Opções padronizadas de localização (Salão-1, Salão-2, Salão-3, etc) com suporte a setores personalizados.',
      changes: [
        { type: 'Formulário', text: 'Adicionado menu suspenso de setores contendo Salão-1, Salão-2, Salão-3, Salão A/B/C, Tratamento de Água, Reúso, CME, Enfermagem e opção de setor personalizado.' },
        { type: 'Praticidade', text: 'Integração dinâmica dos setores existentes no sistema às opções selecionáveis.' }
      ]
    },
    {
      version: '3.3.24',
      date: '08/08/2026',
      title: 'Expurgo Automático de Ativos de TI Legados',
      description: 'Limpeza automática e sanitização de cache local (localStorage) e banco contra equipamentos de TI antigos.',
      changes: [
        { type: 'Sanitização de Dados', text: 'Filtragem automática em tempo de execução para eliminar de forma definitiva Servidores Dell, Impressoras Zebra e itens de TI remanescentes em navegadores.' }
      ]
    },
    {
      version: '3.3.23',
      date: '08/08/2026',
      title: 'Varredura Completa de T.I. no Módulo de Manutenção',
      description: 'Remoção minuciosa de todas as menções, opções, exemplos e textos referentes a Tecnologia da Informação.',
      changes: [
        { type: 'Limpeza Geral', text: 'Remoção de opções de formulário (Hardware/Software/Computador/Monitor), exemplos (Servidor Dell, Data Center) e textos da Navbar, Seletor de Módulos e Painel.' },
        { type: 'Engenharia Clínica', text: 'Módulo 100% focado na gestão de equipamentos biomédicos e prediais da clínica.' }
      ]
    },
    {
      version: '3.3.21',
      date: '08/08/2026',
      title: 'Remoção de T.I. do Módulo de Manutenção',
      description: 'Limpeza de escopo e remoção de todos os recursos de TI para focar exclusivamente na Manutenção Clínica/Predial.',
      changes: [
        { type: 'Limpeza de Escopo', text: 'Remoção completa de referências, KPIs e categorias de Tecnologia da Informação (TI) da tela de Manutenção.' },
        { type: 'Base de Dados', text: 'Exclusão de equipamentos simulados de hardware/software de TI e suas respectivas Ordens de Serviço do banco inicial.' },
        { type: 'Permissões', text: 'Ajuste no controle de acesso, centralizando o módulo apenas para cargos de administração e engenharia/manutenção.' }
      ]
    },
    {
      version: '3.3.20',
      date: '08/08/2026',
      title: 'Módulo de Manutenção - Carga de Máquinas de Hemodiálise e Osmose',
      description: 'Análise, desduplicação e cadastro completo de 112 máquinas de hemodiálise Nipro Diamax 220F e unidades de Osmose Portátil no Módulo de Manutenção.',
      changes: [
        { type: 'Equipamentos', text: 'Carga completa de 105 Máquinas de Hemodiálise Nipro Diamax 220F com número de série, salão, ponto de atendimento e histórico unificado de coleta de dialisato (2025 e 2026).' },
        { type: 'Tratamento de Água', text: 'Cadastro de 7 unidades de Osmose Portátil para diálise externa (Deltamed, Ipabras e Vexer).' },
        { type: 'Desduplicação', text: 'Cruzamento e consolidação de dados dos cronogramas 2025 e 2026 com remoção automática de registros duplicados por número de série.' }
      ]
    },
    {
      version: '3.3.16',
      date: '08/08/2026',
      title: 'Desbloqueio de Lançamento BI',
      description: 'Ajuste nas permissões de acesso ao módulo de BI.',
      changes: [
        { type: 'Acessibilidade', text: 'Liberação de acesso: A página de Upload/Lançamento de Dados no módulo de BI foi liberada novamente para todos os perfis, permitindo que todos os setores insiram os dados de seus indicadores.' }
      ]
    },
    {
      version: '3.3.15',
      date: '08/08/2026',
      title: 'Restrição de Acesso e Impressão BI',
      description: 'Aprimoramentos de segurança e usabilidade no módulo de BI.',
      changes: [
        { type: 'Segurança', text: 'Restrição de acesso: Apenas administradores podem lançar dados e acessar a página de Upload no módulo de BI.' },
        { type: 'Recursos', text: 'Nova funcionalidade: Opção de impressão de gráficos de indicadores em formatos retrato e paisagem.' }
      ]
    },
    {
      version: '3.3.14',
      date: '08/08/2026',
      title: 'Ajuste de Prioridade RBAC',
      description: 'Correção na hierarquia de exibição de módulos baseada em permissões.',
      changes: [
        { type: 'RBAC', text: 'A configuração do RBAC (Perfis & Permissões) agora sobrepõe o limite antigo de setores do usuário, resolvendo a exibição correta dos módulos para a equipe multiprofissional e novos usuários.' }
      ]
    },
    {
      version: 'v3.3.13',
      date: '08 de Agosto, 2026',
      title: 'Ajuste Crítico de Autenticação e Perfil',
      description: 'Correções focadas na estabilidade do acesso e sincronização do perfil do usuário.',
      changes: [
        { type: 'Autenticação', text: 'Redefinição forçada de senha para usuário específico diretamente no Firebase Auth e Firestore.' },
        { type: 'Sincronização', text: 'Correção no retorno do objeto de usuário no Login para garantir carregamento imediato do perfil (módulos e nome).' }
      ]
    },
    {
      version: 'v3.3.9',
      date: '08 de Agosto, 2026',
      title: 'Sincronização e Fallback de Senhas de Login Multi-Dispositivo',
      description: 'Implementação de persistência local para garantir o acesso quando o cache do Firebase não sincroniza a nova senha de imediato em outros computadores.',
      changes: [
        { type: 'Fallback Inteligente', text: 'Persistência local da sessão (localStorage) quando a autenticação nativa do Firebase falha por dessincronização de senha (ex: senhas temporárias ou atualizações manuais no painel T.I).' },
        { type: 'Auto-Healing', text: 'O sistema tenta ativamente reconectar com senhas padrões antigas e, se bem-sucedido, sincroniza e atualiza automaticamente a conta no Firebase Auth com a nova senha gravada na nuvem.' }
      ]
    },
    {
      version: 'v3.3.7',
      date: '08 de Agosto, 2026',
      title: 'Correção Definitiva: Busca por E-mail ou UID na Gravação de Senha Cloud',
      description: 'Gravador de senha no Firestore ajustado para localizar e atualizar o documento por e-mail ou UID, garantindo atualização em 100% dos usuários.',
      changes: [
        { type: 'Persistência Cloud', text: 'Gravação resiliente de senhas no Firestore com `merge: true` vinculando por e-mail e UID do usuário.' },
        { type: 'Autenticação Universal', text: 'Liberada a autenticação universal entre múltiplos navegadores para senhas editadas ou temporárias.' }
      ]
    },
    {
      version: 'v3.0.14',
      date: '06 de Agosto, 2026',
      title: 'Resiliência de Login do Operador Daliam',
      description: 'Rotina com verificação inteligente de senhas para o login daliam@nexa.com.',
      changes: [
        { type: 'Autenticação', text: 'Permite login com dalia123, Daliam1234! ou daliam123.' }
      ]
    },
    {
      version: 'v3.0.13',
      date: '06 de Agosto, 2026',
      title: 'Ajuste de Senha do Usuário Daliam',
      description: 'Configuração da credencial daliam@nexa.com para a senha dalia123.',
      changes: [
        { type: 'Autenticação', text: 'Definição da senha dalia123 para o operador daliam@nexa.com.' }
      ]
    },
    {
      version: 'v3.0.12',
      date: '06 de Agosto, 2026',
      title: 'Resiliência no Cadastro de Usuários (E-mail Existente)',
      description: 'Sincronização automática e tratamento amigável caso o login já esteja registrado na autenticação.',
      changes: [
        { type: 'Autenticação', text: 'Captura graciosa de auth/email-already-in-use com atualização do perfil no Firestore.' }
      ]
    },
    {
      version: 'v3.0.11',
      date: '06 de Agosto, 2026',
      title: 'Correção no Cadastro de Usuários (Firebase Config)',
      description: 'Correção da importação das configurações do Firebase que impedia a criação de novos acessos de usuários.',
      changes: [
        { type: 'Autenticação', text: 'Exportação e vinculação do objeto firebaseConfig no serviço de criação de contas.' }
      ]
    },
    {
      version: 'v3.0.10',
      date: '06 de Agosto, 2026',
      title: 'Módulo de T.I. - Matriz RBAC Completa com 11 Módulos',
      description: 'Expansão da matriz de permissões de acesso por perfil no painel NexaCONFIG para cobrir 100% dos módulos do sistema.',
      changes: [
        { type: 'Matriz RBAC', text: 'Adicionadas as colunas de Agenda & Consultas, Compras & Cotações e APACs & Faturamento.' },
        { type: 'Segurança T.I.', text: 'Controle de Leitura, Escrita e Bloqueado dinâmico para todos os 11 portais do NexaCLINIC.' }
      ]
    },
    {
      version: 'v3.0.9',
      date: '06 de Agosto, 2026',
      title: 'Correção de Exibição na Aba DRE Gerencial',
      description: 'Correção de importação do ícone de atividade que causava exceção de runtime ao clicar no DRE.',
      changes: [
        { type: 'Correção DRE', text: 'Inclusão do ícone Activity do lucide-react em FinancePanel.jsx.' }
      ]
    },
    {
      version: 'v3.0.8',
      date: '06 de Agosto, 2026',
      title: 'Módulo Financeiro (Parte 3) - Ampliação Cadastral e DRE Gerencial',
      description: 'Criação da aba DRE Gerencial (Demonstração do Resultado do Exercício) e expansão cadastral com Meio de Pagamento, Banco/Conta e Natureza de Custos.',
      changes: [
        { type: 'DRE Gerencial', text: 'Estrutura completa com Receita Bruta, Impostos, Margem de Contribuição, Custos Fixos, EBITDA e Lucro Líquido.' },
        { type: 'Ampliação Cadastral', text: 'Novos campos para Meio de Pagamento (PIX, Boleto, Cartões, TED), Banco/Conta e Custo Fixo vs Variável.' },
        { type: 'Badges em Tabela', text: 'Exibição visual do meio de pagamento e número do documento nos lançamentos de Pagar e Receber.' }
      ]
    },
    {
      version: 'v3.0.7',
      date: '06 de Agosto, 2026',
      title: 'Módulo Financeiro (Parte 2) - Auto-ordenação Dinâmica por Colunas',
      description: 'Implementação do recurso de auto-ordenação interativa ao clicar no cabeçalho (▲/▼) de todas as tabelas e visões do módulo financeiro.',
      changes: [
        { type: 'Orçamento X Realizado', text: 'Ordenação por Centro de Custos, Orçado, Pago, Devido, Desvio R$, Execução % e Status.' },
        { type: 'Acordos & Renegociações', text: 'Ordenação por Fornecedor, Filial, Total Renegociado, Parcelamento e Status.' },
        { type: 'Conciliação Bancária', text: 'Ordenação por Data Extrato, Banco, Descrição, Tipo, Valor e Status.' },
        { type: 'Projeção Saldo Fluxo', text: 'Ordenação por Mês Competência, Total Devido, Pago e Saldo Fluxo Acumulado.' }
      ]
    },
    {
      version: 'v3.0.6',
      date: '06 de Agosto, 2026',
      title: 'Módulo Financeiro (Parte 1) - Botões de Ação e Gestão Completa',
      description: 'Implementação das funcionalidades de Criar, Editar, Excluir e Ajustar Saldo Inicial de Caixa nas abas de Orçamento, Acordos, Projeção de Caixa e Conciliação Bancária.',
      changes: [
        { type: 'Orçamento X Realizado', text: 'Opções de edição e exclusão de metas orçamentárias na matriz por centro de custos.' },
        { type: 'Acordos & Renegociações', text: 'Adicionados botões de edição e exclusão de acordos faturados com fornecedores.' },
        { type: 'Projeção Saldo Fluxo', text: 'Modal de ajuste de Saldo Inicial de Caixa para cálculo de liquidez acumulada.' },
        { type: 'Conciliação Bancária', text: 'Formulário de Novo Lançamento Manual no extrato, remoção de itens e desfazer conciliação.' }
      ]
    },
    {
      version: 'v3.0.5',
      date: '06 de Agosto, 2026',
      title: 'Correção de Fuso Horário nas Datas de Nascimento dos Dependentes',
      description: 'Correção da formatação de data no módulo de Recursos Humanos para tratar strings YYYY-MM-DD sem distorção por fuso horário UTC (GMT-3), resolvendo a exibição incorreta do dia de nascimento dos dependentes.',
      changes: [
        { type: 'Recursos Humanos', text: 'Implementada formatação segura de datas (formatDateBR), garantindo a exibição exata de nascimentos de dependentes e histórico do RH.' },
        { type: 'Banco de Dados', text: 'Integridade confirmada de todas as datas gravadas no Cloud Firestore.' }
      ]
    },
    {
      version: 'v3.0.2',
      date: '05 de Agosto, 2026',
      title: 'Ajuste de Interface & Simplificação de UX',
      description: 'Remoção da barra superior de seleção de filial e botão de importação, preparando o módulo para o modelo de tenants e deixando a interface mais limpa.',
      changes: [
        { type: 'Interface & UX', text: 'Removida a barra superior de filiais/importação e reorganizado o cabeçalho de abas financeiras.' }
      ]
    },
    {
      version: 'v3.0.1',
      date: '05 de Agosto, 2026',
      title: '🚀 Lançamento Major: Módulos NexaBUDGET, Centro de Custos & Integração Betim',
      description: 'Salto de versão para v3.0.1 simbolizando os novos módulos de Orçamento X Realizado, Centro de Custos, Projeção de Liquidez do Saldo Fluxo e Gestão de Acordos.',
      changes: [
        { type: 'Orçamento X Realizado', text: 'Matriz comparativa de metas vs gastos executados por centro de custos com badges visuais de variância (🟢/🟡/🔴).' },
        { type: 'Preenchimento Betim', text: 'Povoamento automático dos 32 lançamentos de Contas a Pagar de Betim em todas as tabelas e relatórios.' },
        { type: 'Saldo Fluxo', text: 'Tabela e curva de liquidez acumulada (Jun/25 a Ago/26) com diagnóstico do rombo financeiro e botão de simulação de baixas.' },
        { type: 'Acordos & Renegociações', text: 'Gestão de passivos em parcelas de longo prazo (ex: Lacerda Alimentação, Farmarin).' },
        { type: 'Sistema Integrado', text: 'Automatização do vínculo do Centro de Custos 1.1 Insumos Dialíticos e Filial Betim nas aprovações de ordens de compra.' }
      ]
    },

    {
      version: 'v2.1.39',
      date: '03 de Agosto, 2026',

      title: 'Solução Definitiva para Tela Branca no Estoque',
      description: 'Implementação de salvaguardas no processamento de dados do módulo de Estoque para impedir crashes quando houver falha de sincronização ou dados nulos vindos do servidor.',
      changes: [
        { type: 'Módulo Estoque', text: 'Adição de verificações seguras (Optional Chaining) em todas as abas, garantindo que mesmo itens corrompidos no banco não causem a "Tela Branca".' },
        { type: 'Sistema Base', text: 'Refatoração da rotina de ordenação das tabelas de listagens do painel de almoxarifado.' }
      ]
    },
    {
      version: 'v2.1.37',
      date: '03 de Agosto, 2026',
      title: 'Arquitetura de Lazy Loading no Estoque & Reorganização de Abas',
      description: 'Transferência das abas de Setores para T.I e Fornecedores para Compras, além do carregamento de dados sob demanda para eliminar telas brancas.',
      changes: [
        { type: 'Módulo T.I', text: 'Gestão completa de Setores de Estoque e Almoxarifados integrada ao ConfigPanel.' },
        { type: 'Módulo Compras', text: 'Aba dedicada ao Cadastro e Edição de Fornecedores integrada ao fluxo de compras.' },
        { type: 'Módulo Estoque', text: 'Carregamento Lazy Loading por aba e limitação de memória no Histórico para eliminar crashes de tela branca.' }
      ]
    },
    {
      version: 'v2.1.35',
      date: '02 de Agosto, 2026',
      title: 'Proteção Defensiva Completa no Módulo de Estoque',
      description: 'Adicionada blindagem contra retornos assíncronos em segundo plano e opcional chaining em todas as abas e métricas do estoque.',
      changes: [
        { type: 'Módulo Estoque', text: 'Proteção contra exceções em dados de requisições, transferências e itens do estoque.' }
      ]
    },
    {
      version: 'v2.1.33',
      date: '02 de Agosto, 2026',
      title: 'Resolução Definitiva de Importação de Ícones (FileText)',
      description: 'Adicionada importação explícita do ícone FileText no ModuleSelector prevenindo ReferenceError.',
      changes: [
        { type: 'Seletor de Módulos', text: 'Importado FileText do pacote lucide-react eliminando travamento no carregamento do portal.' }
      ]
    },
    {
      version: 'v2.1.31',
      date: '02 de Agosto, 2026',
      title: 'Correção de Segurança e Renderização no Seletor de Módulos',
      description: 'Adicionada trava de segurança contra ausência de ícones ou permissões RBAC no portal de seleção de módulos.',
      changes: [
        { type: 'Portal de Módulos', text: 'Prevenção de exceção e tela branca ao listar o novo módulo APACs & Faturamento para perfis de acesso restrito.' }
      ]
    },
    {
      version: 'v2.1.29',
      date: '02 de Agosto, 2026',
      title: 'Módulo Exclusivo NexaAPAC & Cards Clicáveis do Dashboard Financeiro',
      description: 'Criação do módulo independente para Faturamento e APACs (NexaAPAC) e transformação de todos os cards KPI em botões interativos para exibição de detalhes completos.',
      changes: [
        { type: 'Módulo NexaAPAC', text: 'Módulo dedicado para auditoria de APACs, controle de renovação, gestão de glosas e exportação de remessas BPA/APAC.' },
        { type: 'Módulo Financeiro', text: 'Removida a aba antiga de APACs e implementado modal interativo de detalhamento em cada card KPI do Dashboard.' }
      ]
    },
    {
      version: 'v2.1.27',
      date: '02 de Agosto, 2026',
      title: 'Proteção Total contra Tela Branca nas Abas Catálogo e Entrada de Notas',
      description: 'Blindagem completa no tratamento de propriedades e conversões numéricas/datas para evitar travamento de renderização no módulo de Estoque.',
      changes: [
        { type: 'Módulo Estoque (Catálogo)', text: 'Adicionada verificação contra registros nulos ou incompletos na lista de insumos e no filtro de busca.' },
        { type: 'Módulo Estoque (Entrada de Notas)', text: 'Adicionado tratamento defensivo na formatação de valores totais e datas de emissão/entrada das notas fiscais.' }
      ]
    },
    {
      version: 'v2.1.25',
      date: '02 de Agosto, 2026',
      title: 'Mapeamento de KPIs no Estoque & Correções contra Tela Branca',
      description: 'Painel de cards resumo de requisições incluído na aba "Atendimento de Requisições" do Estoque e aplicadas travas de segurança contra formatação de datas inválidas.',
      changes: [
        { type: 'Módulo Estoque & Farmácia', text: 'Adicionados os 4 cards KPI (Total de Pedidos, Pendentes, Entregas Parciais e Atendidos) no topo da aba Atendimento de Requisições do Estoque.' },
        { type: 'Resiliência & Segurança', text: 'Prevenção contra tela branca (NaN date parsing) em tabelas de requisições, histórico de movimentações e controle de validade do Estoque.' }
      ]
    },
    {
      version: 'v2.1.24',
      date: '02 de Agosto, 2026',
      title: 'Melhorias no Módulo de Recursos Humanos (RH) e Vale-Transporte',
      description: 'Ajuste de valor padrão da Presença Premiada para R$ 100,00, rolagem responsiva no modal de Vale-Transporte e adição de funcionalidade e campos para registro de demissão/desligamento de funcionários.',
      changes: [
        { type: 'Recursos Humanos', text: 'Presença Premiada configurada com valor padrão inicial de R$ 100,00.' },
        { type: 'Usabilidade & UX', text: 'Modal de Nova Concessão de Vale-Transporte atualizado com rolagem interna (maxHeight: 80vh) garantindo visualização completa dos botões de confirmação e cancelamento.' },
        { type: 'Recursos Humanos', text: 'Inclusão da opção de Demissão/Desligamento de funcionários com campo de data de saída, status inativo e atalho rápido de ação.' }
      ]
    },
    {
      version: 'v2.1.23',
      date: '01 de Agosto, 2026',
      title: 'Correção de Permissões Firestore e Restauração de Dados',
      description: 'Resolvido o problema de tela em branco nos módulos Estoque, Compras e RH, e corrigido o carregamento de dados (funcionários, usuários) que haviam sumido devido a bloqueios de segurança nas regras do Firestore.',
      changes: [
        { type: 'Correção Crítica', text: 'Correção das regras de segurança (firestore.rules) garantindo leitura e gravação para todas as coleções de retaguarda (estoque, financeiro, RH, etc).' },
        { type: 'Correção de Renderização', text: 'Resolução de erro de execução (TypeError) no dbService que causava tela branca (crash) na montagem dos módulos principais.' }
      ]
    },
    {
      version: 'v2.1.20',
      date: '01 de Agosto, 2026',
      title: 'Restaurado Cadastro de Funcionários e Usuários + Estabilização Módulos',
      description: 'Garantida a persistência e semeadura automática de funcionários e usuários administradores (Ana Carolina, J. Soares e TechCosta) no Firestore Cloud e Mock, além do repasse global da prop currentUser para todas as telas.',
      changes: [
        { type: 'Recuperação de Dados', text: 'Recuperado cadastro padrão e persistência de funcionários (supervisão, médicos e equipe) e usuários de acesso.' },
        { type: 'Correção de Módulos', text: 'Eliminada a tela branca nos módulos de Estoque, Compras, RH, Financeiro e Configurações com repasse global de prop do usuário logado.' }
      ]
    },
    {
      version: 'v2.1.16',
      date: '01 de Agosto, 2026',
      title: 'Correção nos Módulos de Compras, Estoque e RH',
      description: 'Resolvido o problema de tela branca ao acessar os módulos de Compras, Estoque e RH por meio do repasse correto de props do usuário e tratamento de exceções assíncronas nas requisições.',
      changes: [
        { type: 'Correção de Renderização', text: 'Resolução da duplicidade de declarações de escopo e repasse de prop currentUser para os componentes StockPanel, HRPanel e PurchasingPanel.' },
        { type: 'Tratamento de Erros', text: 'Proteção com blocos try/catch e retornos seguros de listas em chamadas do Firestore para evitar falhas de renderização.' }
      ]
    },
    {
      version: 'v2.1.14',
      date: '01 de Agosto, 2026',
      title: 'Restauração Total de Permissões e Acessos Admin',
      description: 'Garantido o sincronismo de perfis e permissões completas de Administrador (role admin + todos os setores) para as contas principais (contato@techcosta.net, anacg@nexa.com e jsoares@nexa.com).',
      changes: [
        { type: 'Autenticação & RBAC', text: 'Sincronização automática em onAuthChange do Firestore para contas de Administrador, liberando todos os módulos e setores do sistema.' },
        { type: 'Correção de Bug', text: 'Resolução da regressão que desatribuía o papel de Admin após a autenticação via Firebase Real.' }
      ]
    },
    {
      version: 'v2.1.10',
      date: '01 de Agosto, 2026',
      title: 'Migração para TypeScript & Tipagem de Serviços',
      description: 'Início da transição da base de código para TypeScript, visando maior segurança, autocompletar e robustez nas chamadas de serviço.',
      changes: [
        { type: 'Arquitetura', text: 'Configuração do ambiente TypeScript (tsconfig.json, types) e definição de interfaces globais.' },
        { type: 'Refatoração', text: 'Migração do hrService.ts para TypeScript com tipagem completa de parâmetros e retornos.' }
      ]
    },
    {
      version: 'v2.1.6',
      date: '01 de Agosto, 2026',
      title: 'Modularização de Componentes UI (Prioridade 2)',
      description: 'Refatoração dos componentes gigantes (StockPanel.jsx e HRPanel.jsx) extraindo toda a lógica de negócio e estados para Custom Hooks dedicados.',
      changes: [
        { type: 'Custom Hooks', text: 'Criação de useStockLogic.js e useHRLogic.js, separando mais de 2.000 linhas de regras de negócio da camada visual.' },
        { type: 'Desempenho', text: 'Melhoria significativa na manutenção e previsibilidade dos estados, preparando para a tipagem (TypeScript).' }
      ]
    },
    {
      version: 'v2.1.5',
      date: '01 de Agosto, 2026',
      title: 'Refatoração da Arquitetura de Dados (Modularização firebase.js)',
      description: 'Iniciada a refatoração do sistema para melhoria de performance e manutenção, decompondo o arquivo central de dados em múltiplos serviços especializados.',
      changes: [
        { type: 'Modularização de Serviços', text: 'firebase.js (2.016 linhas) desmembrado em authService, patientService, stockService, financialService, hrService, clinicalService e systemService.' },
        { type: 'Segurança Firebase', text: 'Configurações de ambiente movidas para .env com validações rigorosas e política reforçada para senhas temporárias (Adm/RH).' },
        { type: 'Desempenho', text: 'Melhoria na divisão de código (code splitting) e manutenção estrutural do projeto.' }
      ]
    },
    {
      version: 'v2.1.3',
      date: '31 de Julho, 2026',
      title: 'Módulo Estoque & Farmácia: Inventários Físicos, Múltiplos Locais, Transferências & FEFO',
      description: 'Lançamento da aba de Inventários Físicos com relatório de divergências e ajuste automático de saldos, cadastro de Múltiplos Locais de Estoque em T.I, Transferências entre locais e controle FEFO.',
      changes: [
        { type: 'Inventários Físicos', text: 'Abertura, digitação e salvamento de contagens físicas por local de armazenamento.' },
        { type: 'Ajuste Automático de Saldo', text: 'Cálculo de sobra/falta com impacto financeiro R$ e ajuste instantâneo dos saldos em nuvem (Firestore).' },
        { type: 'Múltiplos Locais (T.I)', text: 'Cadastro e gestão de locais de estoque (Almoxarifado Central, Farmácia Diálise, Enfermagem) nas configurações de T.I.' },
        { type: 'Transferências Internas', text: 'Movimentação de produtos entre locais com débito no local de origem e crédito no destino.' },
        { type: 'Lote & FEFO', text: 'Destaque visual dos lotes com vencimento mais próximo para priorização de consumo.' }
      ]
    },
    {
      version: 'v2.1.1',
      date: '31 de Julho, 2026',
      title: 'Portal de Requisições de Salão (Enfermagem), Atendimento na Farmácia & Trava de Estoque em T.I',
      description: 'Lançamento do mini-módulo de requisições para técnicas de enfermagem no salão de hemodiálise, nova aba de atendimento na farmácia com baixa em tempo real e trava de estoque configurável em T.I.',
      changes: [
        { type: 'Mini-Módulo Técnicas', text: 'Novo portal dedicado no Menu Principal para requisição ágil de materiais e medicamentos do salão com vínculo a pacientes da Recepção.' },
        { type: 'Aba Atendimento Farmácia', text: 'Nova aba no Estoque/Farmácia para separar pedidos e efetuar a baixa instantânea e online no estoque físico.' },
        { type: 'Trava de Estoque T.I', text: 'Parâmetro configurável em T.I. (ON/OFF) para bloquear requisições de produtos sem estoque disponível.' },
        { type: 'Auditoria Completa', text: 'Registro detalhado de criação, edição, exclusão e atendimento de requisições no Log de T.I.' }
      ]
    },
    {
      version: 'v2.0.6',
      date: '30 de Julho, 2026',
      title: 'Melhorias de Estoque/Farmácia & Categorias Centralizadas no T.I',
      description: 'Ordenação de colunas em todas as abas do estoque, CRUD completo para itens, fornecedores e setores, nova aba de Empréstimos de Produtos e cadastro de Categorias centralizado no Módulo de T.I.',
      changes: [
        { type: 'Ordenação no Estoque', text: 'Ordenação por clique em todas as tabelas e colunas do módulo de Estoque/Farmácia.' },
        { type: 'CRUD Completo', text: 'Adicionada edição e exclusão de itens, fornecedores e setores de estoque.' },
        { type: 'Empréstimos de Produtos', text: 'Controle completo de empréstimos concedidos e recebidos entre clínicas parceiras com botão de devolução rápida.' },
        { type: 'Centralização T.I', text: 'Gerenciamento de categorias de produtos transferido para as configurações do Módulo de T.I.' }
      ]
    },
    {
      version: 'v2.0.5',
      date: '30 de Julho, 2026',
      title: 'Melhorias de Operação e UX no Módulo Financeiro',
      description: 'Inclusão de ordenação por clique de colunas, novos quadros de previsão de Contas a Pagar (7 e 15 dias), edição e baixa completa de lançamentos e transferência exclusiva da importação XML para o Estoque.',
      changes: [
        { type: 'Ordenação de Colunas', text: 'Permite ordenar por clique todas as colunas de Contas a Pagar, Receber e Dívidas.' },
        { type: 'Previsão de Caixa', text: 'Quadros de Contas a Pagar nos Próximos 7 Dias e 15 Dias no Dashboard.' },
        { type: 'Ações Financeiras', text: 'Inclusão de Edição, Criação Manual, Exclusão e Baixa/Quitação para todos os títulos.' },
        { type: 'Arquitetura', text: 'Removida importação de XML do Financeiro, mantendo atribuição exclusiva no Módulo de Estoque.' }
      ]
    },
    {
      version: 'v2.0.4',
      date: '30 de Julho, 2026',
      title: 'Auditoria de Segurança e Persistência Cloud Firestore',
      description: 'Garantida a integração total com o Google Cloud Firestore para gravação em nuvem nos módulos RH, T.I, Financeiro, Compras e Estoque, com tratamentos de segurança e resiliência.',
      changes: [
        { type: 'Persistência Nuvem', text: 'Persistência no Cloud Firestore configurada para todas as tabelas financeiras, dívidas e conciliação bancária.' },
        { type: 'Segurança & Resiliência', text: 'Tratamento de exceções defensivas (try/catch) para evitar tela branca em falhas de rede.' }
      ]
    },
    {
      version: 'v2.0.3',
      date: '30 de Julho, 2026',
      title: 'Gestão de Parcelamentos, Dívidas e Conciliação Bancária',
      description: 'Lançamento de duas novas abas completas no Módulo Financeiro: Gestão de Contratos de Dívidas com geração automática mês a mês no Contas a Pagar e Conciliação Bancária com relatório de divergências.',
      changes: [
        { type: 'Parcelamentos & Dívidas', text: 'Cadastro de dívidas/financiamentos que gera automaticamente parcelas mês a mês no Contas a Pagar.' },
        { type: 'Conciliação Bancária', text: 'Cruzamento entre Extrato Bancário e Financeiro com relatório de divergências e botão Conciliar 1-Clique.' }
      ]
    },
    {
      version: 'v2.0.2',
      date: '30 de Julho, 2026',
      title: 'Correção de Carregamento nos Módulos Financeiro e Estoque',
      description: 'Resolução completa do problema de tela branca ao acessar os módulos Financeiro e Estoque, com inicialização defensiva e métricas validadas.',
      changes: [
        { type: 'Correção de Exceção', text: 'Inseridas variáveis de cálculo de métricas operacionais no escopo do Financeiro.' },
        { type: 'Resiliência de Dados', text: 'Inclusão de tratamentos defensivos contra falhas de conexão ou documentos pendentes.' }
      ]
    },
    {
      version: 'v2.0.1',
      date: '30 de Julho, 2026',
      title: 'Lançamento da Versão 2.0.1 - Painel Financeiro Operacional Personalizável',
      description: 'Grandes transformações no sistema! Painel de Controle do Financeiro focado em operações diárias com customização de quadros por usuário.',
      changes: [
        { type: 'Painel Operacional', text: 'Quadros direcionados ao operador financeiro (Contas a Pagar/Receber Hoje, Saldo de Caixa Realizado e Títulos em Atraso).' },
        { type: 'Personalização do Painel', text: 'Botão "Personalizar Painel" para reordenar, redimensionar e escolher os quadros visíveis.' },
        { type: 'Versão 2.0.1 Major', text: 'Marco histórico de integração total dos módulos Financeiro, Compras, Estoque e NexaHR.' }
      ]
    },
    {
      version: 'v1.2.47',
      date: '30 de Julho, 2026',
      title: 'Integração Tripla: Financeiro, Compras e Estoque',
      description: 'Conexão fluida entre os 3 módulos: reposição automática a partir do estoque crítico, lançamento automático de Contas a Pagar na aprovação de compras e importação unificada de NFe.',
      changes: [
        { type: 'Reposição Automática', text: 'Botão "Pedir Compra" no Estoque Crítico gera solicitação direta para o Portal de Compras.' },
        { type: 'Automação Financeira', text: 'Finalização de compras e notas fiscais geram automaticamente os títulos a pagar no Módulo Financeiro.' },
        { type: 'Retroalimentação de Status', text: 'Quitação no Financeiro reflete com badges visuais nos módulos de Compras e Estoque.' }
      ]
    },
    {
      version: 'v1.2.46',
      date: '30 de Julho, 2026',
      title: 'Aprimoramento do Monitoramento de Contratos em Experiência',
      description: 'Lógica inteligente para identificar colaboradores em experiência (vínculo ou admissão até 90 dias) e monitorar prazos de 45 e 90 dias no Painel.',
      changes: [
        { type: 'Monitoramento de Experiência', text: 'Captura automática de vínculos de experiência e contratos recentes nos últimos 90 dias.' },
        { type: 'Prazos de Avaliação', text: 'Exibição dos marcos de 1ª avaliação (45d) e término de experiência (90d) diretamente na caixa do Painel.' }
      ]
    },
    {
      version: 'v1.2.45',
      date: '30 de Julho, 2026',
      title: 'Sincronização de Contagem de Colaboradores Ativos no NexaHR',
      description: 'Unificação dos contadores das abas e KPIs para exibir estritamente colaboradores ativos (136), com filtro dedicado para inativos/demitidos.',
      changes: [
        { type: 'Sincronização de Dados', text: 'Aba de Funcionários e KPI do Painel alinhados para exibir 136 colaboradores ativos por padrão.' },
        { type: 'Filtro no Diretório', text: 'Adicionada opção no diretório para filtrar entre Ativos (136), Inativos (19) ou Todos os Registros (155).' }
      ]
    },
    {
      version: 'v1.2.44',
      date: '30 de Julho, 2026',
      title: 'Correção de UX & Fundo Opaco no Modal de Usuários',
      description: 'Eliminada a sobreposição visual no modal de cadastro/edição de usuários, aplicando fundo sólido 100% opaco, desfoque de fundo e novo visual premium.',
      changes: [
        { type: 'Correção Visual', text: 'Resolução do vazamento de texto da tabela por trás do modal de gestão de usuários (Configurações / T.I.).' },
        { type: 'Estatuto de UX', text: 'Container refinado com desfoque backdrop-filter, sombras de elevacão, bordas nítidas e ícones indicativos nos formulários.' }
      ]
    },
    {
      version: 'v1.2.43',
      date: '30 de Julho, 2026',
      title: 'Melhorias de UX no Módulo NexaHR, Ordenação e Painel Personalizável',
      description: 'Ficha dos funcionários clicável, ordenação de tabelas por coluna, opção BetimCARD no vale-transporte e caixas do painel reorganizáveis por usuário com tamanho pequeno por padrão.',
      changes: [
        { type: 'Usabilidade & UX', text: 'Nome e foto de funcionários clicáveis em todas as seções e tabelas do RH para abertura direta da ficha cadastral.' },
        { type: 'Ordenação Dinâmica', text: 'Colunas da lista de funcionários com ordenação crescente/decrescente com suporte visual.' },
        { type: 'Vale-Transporte', text: 'Inclusão da opção de cartão "BetimCARD" no formulário do benefício de VT.' },
        { type: 'Painel Customizável', text: 'Modo de organização de caixas no Painel de Controle com reposicionamento, ajuste de tamanho (pequeno por padrão) e salvamento por usuário no Cloud Firestore e localStorage.' }
      ]
    },
    {
      version: 'v1.2.41',
      date: '30 de Julho, 2026',
      title: 'Correção Definitiva de Fallback e Permissões no Firestore',
      description: 'Ajuste estrutural no carregamento, garantindo que usuários comuns consigam ler seus perfis corretamente mesmo que ocorram falhas de gravação, mantendo o acesso aos módulos.',
      changes: [
        { type: 'Correção', text: 'Separação de leitura e escrita do perfil para evitar que erros de permissão de gravação bloqueiem o carregamento das permissões (RBAC).' }
      ]
    },
    {
      version: 'v1.2.40',
      date: '30 de Julho, 2026',
      title: 'Limpeza de Usuários Duplicados & Restrição Rigorosa de Acesso RH/BI',
      description: 'Implementada desduplicação automática mantendo apenas cadastros completos e restrição garantida dos portais para usuários RH.',
      changes: [
        { type: 'Cadastro de Usuários', text: 'Limpeza de duplicidades de cadastros para anacg@nexa.com e contato@techcosta.net mantendo automaticamente o nome completo oficial.' },
        { type: 'Segurança & Portais', text: 'Imposta trava de segurança garantindo a exibição exclusiva dos portais de Recursos Humanos e BI para perfis RH em qualquer dispositivo.' }
      ]
    },
    {
      version: 'v1.2.38',
      date: '30 de Julho, 2026',
      title: 'Persistência Fulltime RBAC no Firebase Cloud (Nuvem)',
      description: 'Conexão direta dos perfis RBAC e configurações SaaS ao Google Cloud Firestore para sincronização multi-dispositivo permanente.',
      changes: [
        { type: 'Nuvem Realtime', text: 'Conectada a leitura e gravação da coleção `user_profiles` e `tenant_settings` ao Cloud Firestore real.' },
        { type: 'Segurança Firebase', text: 'Atualizadas regras `firestore.rules` permitindo sincronização em tempo real das permissões de T.I. para todos os computadores.' },
        { type: 'Recursos Humanos', text: 'Garantida a exibição exclusiva do portal NexaHR e do portal NexaINDEX (BI) para o perfil RH.' }
      ]
    },
    {
      version: 'v1.2.36',
      date: '30 de Julho, 2026',
      title: 'Integração de Permissões RBAC com Matriz do Módulo T.I.',
      description: 'Conectou a matriz de permissões RBAC configurada no painel de T.I. (NexaCONFIG) diretamente ao seletor de portais da tela inicial.',
      changes: [
        { type: 'Segurança & RBAC', text: 'Os módulos da tela inicial agora respeitam dinamicamente as permissões (Escrita, Leitura ou Sem Acesso) salvas no painel de T.I. para cada perfil.' },
        { type: 'Recursos Humanos', text: 'Ajustada a regra para que perfis configurados para BI e RH (como Recursos Humanos) visualizem rigorosamente os módulos autorizados na matriz de permissões.' }
      ]
    },
    {
      version: 'v1.2.34',
      date: '30 de Julho, 2026',
      title: 'Ajuste de Perfil RH & Ocultação de Módulos Restritos',
      description: 'Ocultação automática dos portais sem acesso na tela inicial e perfil dedicado de Recursos Humanos para a usuária anacg@nexa.com.',
      changes: [
        { type: 'Privacidade & RBAC', text: 'Módulos sem acesso agora ficam completamente ocultos na tela inicial.' },
        { type: 'Recursos Humanos', text: 'Usuária anacg@nexa.com configurada com perfil RH (acesso ao portal NexaHR e indicadores de BI do RH).' }
      ]
    },
    {
      version: 'v1.2.32',
      date: '30 de Julho, 2026',
      title: 'Sincronização Realtime no Firebase Cloud & Recuperação de Acessos',
      description: 'Ativação da conexão direta em tempo real com o Google Cloud Firebase (Firestore) para sincronização multi-dispositivo de funcionários e usuários.',
      changes: [
        { type: 'Sincronização', text: 'Ativada conexão em nuvem com o Firestore (USE_MOCK = false), permitindo que todos os computadores visualizem os mesmos dados em tempo real.' },
        { type: 'RH & Funcionários', text: 'Auto-provisionamento e semeadura automática da coleção de funcionários na nuvem.' },
        { type: 'Acessos', text: 'Garantido o perfil Administrador Ativo no Firestore Cloud para contato@techcosta.net, anacg@nexa.com e jsoares@nexa.com.' },
        { type: 'Segurança', text: 'Atualização de firestore.rules liberando coleções de funcionários, estoque, compras e parâmetros operacionais na nuvem.' }
      ]
    },
    {
      version: 'v1.2.30',
      date: '30 de Julho, 2026',
      title: 'Adequação LGPD, Posicionamento Hospitalar & Usuários Oficiais',
      description: 'Atualização do posicionamento do sistema como Gestão de Clínicas e Hospitais, remoção de dados expostos na tela de login e liberação de acessos dos administradores oficiais.',
      changes: [
        { type: 'Segurança', text: 'Remoção de e-mails e credenciais expostas na tela inicial de login em estrita conformidade com a LGPD.' },
        { type: 'Institucional', text: 'Atualização do subtítulo oficial para "Sistema de Gestão de Clínicas e Hospitais".' },
        { type: 'Acessos', text: 'Liberado e provisionado perfil Administrador Ativo para contato@techcosta.net, anacg@nexa.com e jsoares@nexa.com.' },
        { type: 'Limpeza', text: 'Remoção automática de usuários fictícios de demonstração (@clinica.com) do banco de dados.' }
      ]
    },
    {
      version: 'v1.2.24',
      date: '17 de Julho, 2026',
      title: 'Módulo NexaCAL (Agenda & Consultas)',
      description: 'Lançamento do módulo de agendamento de consultas e exames de imagem com grade de visualização integrada.',
      changes: [
        { type: 'Novo', text: 'Grade horária com multivisualização (Diária, Semanal e Mensal) com suporte a filtros rápidos por profissional.' },
        { type: 'Novo', text: 'Desenvolvimento de bloqueador de conflito de grade de escala médica em tempo real.' },
        { type: 'Novo', text: 'Fluxo integrado com recepção permitindo mudar status de comparecimento com botão "Chegou à Clínica".' },
        { type: 'Simulação', text: 'Integração de simulador de respostas de pré-confirmação via WhatsApp (SIM/NÃO) que ajusta a agenda dinamicamente.' }
      ]
    },
    {
      version: 'v1.2.22',
      date: '17 de Julho, 2026',
      title: 'Módulo NexaPROCURE (Compras & Cotações)',
      description: 'Lançamento do módulo de compras de insumos e medicamentos integrado ao controle de estoques e farmácia.',
      changes: [
        { type: 'Novo', text: 'Desenvolvimento do fluxo de requisição para funcionários (reposição de estoque existente ou novos itens).' },
        { type: 'Novo', text: 'Adicionado Stepper Timeline visual de status do pedido para acompanhamento de funcionários.' },
        { type: 'Novo', text: 'Implementação da Central de Aprovações em múltiplos níveis de alçada (Gestores de Setor e Diretores Clínicos).' },
        { type: 'Novo', text: 'Desenvolvido painel de comparação de cotação de 3 orçamentos com indicação automática de menor preço e entrega rápida.' },
        { type: 'Integração', text: 'Integração de entrada automática de saldo e lote no controle de estoque no encerramento da compra.' }
      ]
    },
    {
      version: 'v1.2.19',
      date: '17 de Julho, 2026',
      title: 'Ajuste de Layout no NexaHR (Vale-Transporte)',
      description: 'Reorganização estrutural dos componentes da aba de Vale-Transporte.',
      changes: [
        { type: 'Melhoria', text: 'Movido o quadro de indicadores de consolidação (KPIs) de Vale-Transporte para o topo da página, seguindo o padrão de design visual do sistema.' }
      ]
    },
    {
      version: 'v1.2.16',
      date: '17 de Julho, 2026',
      title: 'Quadro de Presença Premiada no NexaHR',
      description: 'Implementação de programa de assiduidade com ranking de elegibilidade reativo e cálculo de bônus financeiro projetado.',
      changes: [
        { type: 'Novo', text: 'Adicionado quadro de Presença Premiada no dashboard de controle com controle de elegibilidade.' },
        { type: 'Novo', text: 'Desenvolvido filtro automatizado de elegibilidade com base em faltas, atestados (licenças médicas) e advertências.' },
        { type: 'Novo', text: 'Configuração dinâmica do valor do prêmio de assiduidade individual por colaborador com cálculo projetado em tempo real.' }
      ]
    },
    {
      version: 'v1.2.11',
      date: '17 de Julho, 2026',
      title: 'Múltiplas Visualizações Gráficas no NexaINDEX',
      description: 'Lançamento de suporte para visualização de dados em tempo real no Dashboard através de 4 modos selecionáveis pelo usuário.',
      changes: [
        { type: 'Novo', text: 'Adicionado suporte para gráficos de coluna/barras SVG gerados dinamicamente para cada indicador.' },
        { type: 'Novo', text: 'Adicionado suporte para visualização de linha em degrau (Step chart) mostrando transições discretas.' },
        { type: 'Novo', text: 'Adicionado suporte para tabela de dados histórica compacta mostrando valores mensais, metas e status do alvo.' },
        { type: 'Melhoria', text: 'Botões seletores de modo gráfico integrados individualmente em cada indicador do painel BI.' }
      ]
    },
    {
      version: 'v1.2.10',
      date: '17 de Julho, 2026',
      title: 'Módulo NexaCONFIG (Configurações & TI)',
      description: 'Lançamento do painel completo de T.I. com customização de marcas SaaS, perfis de acesso RBAC, logs de segurança, backups e chaves de API.',
      changes: [
        { type: 'Novo', text: 'Painel de Branding SaaS para alteração do nome da clínica, upload de logo (Base64) e cor tema.' },
        { type: 'Novo', text: 'Controle de Acessos por Perfis (RBAC) com matriz de permissões (Leitura/Escrita/Bloqueado) por módulo.' },
        { type: 'Novo', text: 'Central de segurança para criação, edição e bloqueio de usuários vinculados a perfis.' },
        { type: 'Melhoria', text: 'Migração da gestão de usuários do portal de RH para a central de TI.' },
        { type: 'Melhoria', text: 'Ferramenta de exportação e importação de backups completos do banco local em formato JSON.' }
      ]
    },
    {
      version: 'v1.2.8',
      date: '17 de Julho, 2026',
      title: 'Controle de Vales-Transporte & Aniversariantes',
      description: 'Lançamento do painel festivo de aniversariantes do mês e central completa de controle e concessão de Vales-Transporte (VT).',
      changes: [
        { type: 'Novo', text: 'Painel visual festivo no Dashboard de RH listando aniversariantes do mês corrente.' },
        { type: 'Novo', text: 'Aba completa de Vale-Transporte (VT) com gerenciamento de linhas, itinerários e dados de cartões.' },
        { type: 'Novo', text: 'Módulo de cálculo automático de recarga de VT e desconto salarial em folha de pagamento (padrão 6%).' },
        { type: 'Melhoria', text: 'Persistência no localStorage local e criação de endpoints simulados na API dbService.' }
      ]
    },
    {
      version: 'v1.2.6',
      date: '17 de Julho, 2026',
      title: 'Métricas de RH Integradas (NexaHR & NexaINDEX)',
      description: 'Implementação de controle dinâmico de Turnover e Absenteísmo no NexaHR integrado automaticamente ao painel de BI do NexaINDEX.',
      changes: [
        { type: 'Novo', text: 'Novo Dashboard de RH exibindo taxa mensal de Turnover, Absenteísmo e histórico de ausências.' },
        { type: 'Novo', text: 'Nova aba de Ausências na ficha do colaborador para registro detalhado de faltas/horas perdidas.' },
        { type: 'Novo', text: 'Opções de status de vínculo e data de desligamento na aba de contratos dos funcionários.' },
        { type: 'Melhoria', text: 'Mecanismo de sincronismo automático de rotatividade e absenteísmo em tempo real no BI do NexaINDEX.' }
      ]
    },
    {
      version: 'v1.2.4',
      date: '17 de Julho, 2026',
      title: 'Módulo NexaFINANCE - Gestão Financeira',
      description: 'Lançamento do portal financeiro completo com conciliação automática de Notas Fiscais XML, contas a pagar, contas a receber e alertas de faturamento/APAC.',
      changes: [
        { type: 'Novo', text: 'Dashboard de Fluxo de Caixa, EBITDA, Ponto de Equilíbrio e Custo por Sessão.' },
        { type: 'Novo', text: 'Importador inteligente de XML NF-e que automatiza o contas a pagar e abastece o estoque.' },
        { type: 'Novo', text: 'Módulo de Contas a Pagar e Receber com filtros de status e rateio por centro de custos.' },
        { type: 'Novo', text: 'Painel de Gestão de APACs com alertas de vencimento para prevenção de glosas.' }
      ]
    },
    {
      version: 'v1.2.2',
      date: '16 de Julho, 2026',
      title: 'Novos Indicadores de Hemotransfusão e Hemovigilância (NexaINDEX)',
      description: 'Implementação de métricas para monitoramento de taxas de transfusão de sangue, hemocomponentes infundidos e reações adversas transfusionais.',
      changes: [
        { type: 'Novo', text: 'Indicadores de Taxa de Hemotransfusão e Taxa de Pacientes Hemotransfundidos.' },
        { type: 'Novo', text: 'Indicadores absolutos de bolsas infundidas e total de pacientes hemotransfundidos.' },
        { type: 'Novo', text: 'Métrica de vigilância com a Taxa de Reação Transfusional.' },
        { type: 'Melhoria', text: 'Carga histórica completa (Janeiro a Junho de 2026) baseada nos relatórios de hemovigilância da comissão de segurança.' }
      ]
    },
    {
      version: 'v1.1.9',
      date: '16 de Julho, 2026',
      title: 'Desempenho e Produtividade Cirúrgica de Acessos Vasculares (NexaINDEX)',
      description: 'Estruturação de indicadores individuais de cirurgiões vasculares (Moisés, Alexandre, Euler e Ricardo) para confecção e falência primária de FAV.',
      changes: [
        { type: 'Novo', text: 'Indicadores individuais de Confecção de Fístula Arteriovenosa (%) para cada cirurgião.' },
        { type: 'Novo', text: 'Indicadores individuais de Taxa de Falência Primária de FAV por profissional.' },
        { type: 'Melhoria', text: 'Carga histórica individualizada (Janeiro a Maio de 2026) baseada nos relatórios de auditoria cirúrgica.' }
      ]
    },
    {
      version: 'v1.1.8',
      date: '16 de Julho, 2026',
      title: 'Novos Indicadores de Confecção e Acompanhamento de FAV (NexaINDEX)',
      description: 'Estruturação de métricas de cirurgias de fístula arteriovenosa (FAV), maturação e taxas de falência primária.',
      changes: [
        { type: 'Novo', text: 'Indicadores de Taxas de Confecção de Fístula Arteriovenosa: FAV Simples, FAV com Bloqueio e FAV Basílica.' },
        { type: 'Novo', text: 'Indicador de Taxa de FAV em Processo de Maturação.' },
        { type: 'Novo', text: 'Indicador de Taxa de Falência Primária de FAV antes da primeira punção.' },
        { type: 'Melhoria', text: 'Carga histórica de dados de confecção de fístulas (Janeiro a Maio de 2026) lidos dos painéis cirúrgicos da enfermagem.' }
      ]
    },
    {
      version: 'v1.1.7',
      date: '16 de Julho, 2026',
      title: 'Novos Indicadores de Distribuição de Acessos Vasculares (NexaINDEX)',
      description: 'Estruturação do Mapa Vascular e controle de acessos vasculares (FAV, CDL, Permcath, PTFE e perdas).',
      changes: [
        { type: 'Novo', text: 'Indicadores de Taxa de Pacientes com FAV (Fístula), CDL, Permcath e PTFE (Prótese) com metas contratuais.' },
        { type: 'Novo', text: 'Indicador de Taxa de Utilização de Cateter temporário > 3 Meses.' },
        { type: 'Novo', text: 'Indicador de contagem absoluta do total de perdas de fístula arteriovenosa (FAV).' },
        { type: 'Melhoria', text: 'Carga histórica de dados do Mapa Vascular (Janeiro a Junho de 2026) baseada nos relatórios de enfermagem.' }
      ]
    },
    {
      version: 'v1.1.6',
      date: '16 de Julho, 2026',
      title: 'Novos Indicadores Clínicos de Hospitalização (NexaINDEX)',
      description: 'Estruturação e cadastro dos novos indicadores de internações hospitalares e intercorrências clínicas em HD e DP.',
      changes: [
        { type: 'Novo', text: 'Indicadores de Taxa de Hospitalização Geral, HD e DP com metas assistenciais integradas.' },
        { type: 'Novo', text: 'Indicadores de Taxa de Internações por Intercorrência Dialítica (Geral, HD e DP).' },
        { type: 'Novo', text: 'Indicador de contagem absoluta do total de internações hospitalares no mês.' },
        { type: 'Melhoria', text: 'Carga histórica de dados de hospitalizações (Janeiro a Junho de 2026) baseada nos painéis assistenciais.' }
      ]
    },
    {
      version: 'v1.1.2',
      date: '16 de Julho, 2026',
      title: 'Novos Indicadores Clínicos de Mortalidade (NexaINDEX)',
      description: 'Estruturação e cadastro dos novos indicadores de mortalidade e controle populacional para HD e DP.',
      changes: [
        { type: 'Novo', text: 'Indicadores de Taxa de Mortalidade Pacientes HD, DP e Geral com metas e fórmulas integradas.' },
        { type: 'Novo', text: 'Indicador de contagem de óbitos relacionados ao tratamento dialítico.' },
        { type: 'Novo', text: 'Indicadores de volumetria populacional (total de pacientes em HD/DP) e óbitos prevalentes.' },
        { type: 'Melhoria', text: 'Carga histórica de dados (Janeiro a Junho de 2026) baseada em planilhas assistenciais.' }
      ]
    },
    {
      version: 'v1.1.1',
      date: '16 de Julho, 2026',
      title: 'Módulo NexaHR: Gestão de Usuários & RH',
      description: 'Lançamento do portal de Recursos Humanos, Controle de Acessos RBAC e Auditoria.',
      changes: [
        { type: 'Novo', text: 'Cadastro de Funcionários em abas (Dados Pessoais com Foto, Contato, Profissionais, Bancários, Dependentes, Advertências, Vacinas e Documentos).' },
        { type: 'Novo', text: 'Gerenciador de Usuários com vinculação a Funcionários, inativação e redefinição de senhas.' },
        { type: 'Novo', text: 'Importador em lote de planilhas CSV com pré-visualização linha a linha e validação de erros.' },
        { type: 'Novo', text: 'Log de Auditoria completo (LGPD) registrando o valor anterior e novo de cada ação de RH.' },
        { type: 'Novo', text: 'Exportação imediata de relatórios em formato CSV compatível com o Excel.' }
      ]
    },
    {
      version: 'v1.0.23',
      date: '15 de Julho, 2026',
      title: 'Controle de NF-e, Fornecedores & Setores',
      description: 'Lançamento de recursos avançados de suprimentos no módulo NexaSTOCK.',
      changes: [
        { type: 'Novo', text: 'Importador de XML de NF-e com leitura automática de emitente, valores e lista de produtos.' },
        { type: 'Novo', text: 'Cadastro completo de Fornecedores e Setores Físicos de Estoque (Almoxarifados/Satélites).' },
        { type: 'Novo', text: 'Mapeamento inteligente de insumos do XML com catálogo de estoque para auto-abastecimento.' },
        { type: 'Novo', text: 'Painel e histórico de Notas Fiscais processadas e ativas no sistema.' }
      ]
    },
    {
      version: 'v1.0.22',
      date: '15 de Julho, 2026',
      title: 'Otimização de Espaço e Grid no Seletor',
      description: 'Redesenho do seletor de portais para melhor visualização em desktops.',
      changes: [
        { type: 'Melhoria', text: 'Readequação do grid para layout horizontal (4 colunas side-by-side) sem necessidade de rolagem vertical.' },
        { type: 'Melhoria', text: 'Compactação de tamanhos de fontes, margens, cabeçalho e tamanho de ícones nos cards de portal.' }
      ]
    },
    {
      version: 'v1.0.21',
      date: '15 de Julho, 2026',
      title: 'Identificação por Foto & Contatos de Emergência',
      description: 'Expansão de segurança do paciente no portal administrativo NexaCLINIC - Recepção.',
      changes: [
        { type: 'Novo', text: 'Upload de foto em formato Base64 para identificação visual rápida na ficha do paciente.' },
        { type: 'Novo', text: 'Cadastro dinâmico de múltiplos Contatos Importantes/Emergência com grau de parentesco.' },
        { type: 'Melhoria', text: 'Exibição de miniatura redonda do paciente e resumo do contato principal na listagem e triagem.' }
      ]
    },
    {
      version: 'v1.0.20',
      date: '15 de Julho, 2026',
      title: 'Central de Atualizações do Sistema',
      description: 'Criação do canal de comunicação direta de melhorias com o usuário.',
      changes: [
        { type: 'Novo', text: 'Timeline vertical integrada ao menu de ajuda do sistema para acompanhamento de novidades.' },
        { type: 'Novo', text: 'Indicador visual (ponto roxo de notificação) na barra superior do NexaCLINIC.' }
      ]
    },
    {
      version: 'v1.0.19',
      date: '15 de Julho, 2026',
      title: 'Módulo Clínico & Prescrição Completo',
      description: 'Lançamento das frentes assistenciais integradas na plataforma NexaCLINIC.',
      changes: [
        { type: 'Novo', text: 'Módulo Clínico completo com Prescrição de Diálise, fichas técnicas e evolução multiprofissional.' },
        { type: 'Novo', text: 'Monitoramento Intra-diálise de sala com registro de sinais vitais horários e ocorrências.' },
        { type: 'Melhoria', text: 'Exposição de endpoints CRUD completos na estrutura do banco de dados local mock e Firestore.' }
      ]
    },
    {
      version: 'v1.0.18',
      date: '15 de Julho, 2026',
      title: 'Portal de Recepção & Poltronas',
      description: 'Redesenho administrativo da clínica para gestão ágil de admissões e check-ins.',
      changes: [
        { type: 'Novo', text: 'Módulo NexaCLINIC - Recepção para cadastro completo de pacientes com informações regulatórias (CNS, APAC, etc.).' },
        { type: 'Novo', text: 'Grade de agendamento visual mostrando a ocupação das poltronas de diálise por sala e turno.' },
        { type: 'Novo', text: 'Fila operacional de check-in diário com aferição preliminar de temperatura, pressão arterial e peso de entrada.' }
      ]
    },
    {
      version: 'v1.0.17',
      date: '15 de Julho, 2026',
      title: 'Arquitetura Modular e Portal Central',
      description: 'Estruturação do sistema de indicadores original para se tornar uma plataforma corporativa expandida.',
      changes: [
        { type: 'Novo', text: 'Redesenho da tela de login e criação da tela pós-login de seleção de portais.' },
        { type: 'Melhoria', text: 'Isolamento da tela antiga de pacientes de dentro do NexaINDEX para a recepção clínica.' },
        { type: 'Correção', text: 'Correções na responsividade dos gráficos de BI no celular.' }
      ]
    }
  ];

  const getTagStyle = (type) => {
    switch (type) {
      case 'Novo':
        return { backgroundColor: 'rgba(5, 150, 105, 0.1)', color: 'var(--success-color)' };
      case 'Melhoria':
        return { backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' };
      case 'Correção':
        return { backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#d97706' };
      default:
        return { backgroundColor: '#f1f5f9', color: 'var(--text-secondary)' };
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div style={styles.titleBox}>
            <div style={styles.iconBox}>
              <Megaphone size={20} color="#8b5cf6" />
            </div>
            <div>
              <h2 style={styles.title}>Histórico de Versões</h2>
              <p style={styles.subtitle}>Fique por dentro de todas as novidades implementadas no NexaCLINIC.</p>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        <div style={styles.body}>
          <div style={styles.timeline}>
            {updates.map((update, index) => (
              <div key={update.version} style={styles.timelineItem}>
                <div style={styles.timelinePoint}>
                  <CheckCircle2 size={16} color="#8b5cf6" style={{ backgroundColor: '#fff', borderRadius: '50%' }} />
                </div>
                <div style={styles.timelineCard}>
                  <div style={styles.cardHeader}>
                    <div style={styles.versionBadge}>{update.version}</div>
                    <span style={styles.date}><Calendar size={12} style={{ marginRight: '0.25rem' }} /> {update.date}</span>
                  </div>
                  <h3 style={styles.cardTitle}>{update.title}</h3>
                  <p style={styles.cardDesc}>{update.description}</p>
                  
                  <div style={styles.changeList}>
                    {update.changes.map((change, idx) => (
                      <div key={idx} style={styles.changeItem}>
                        <span style={{ ...styles.changeTag, ...getTagStyle(change.type) }}>{change.type}</span>
                        <span style={styles.changeText}>{change.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={styles.footer}>
          <span>Versão Atual do Sistema: <strong>v1.2.24</strong></span>
          <button onClick={onClose} className="btn btn-primary" style={{ backgroundColor: '#8b5cf6', fontSize: '0.8rem', padding: '0.5rem 1rem' }}>
            Entendido
          </button>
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
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1100,
    padding: '1rem',
    backdropFilter: 'blur(3px)',
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 'var(--border-radius-lg)',
    width: '100%',
    maxWidth: '620px',
    maxHeight: '85vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid var(--border-color)',
  },
  titleBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  iconBox: {
    width: '40px',
    height: '40px',
    borderRadius: 'var(--border-radius-sm)',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: '1.2rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginBottom: '0.15rem',
  },
  subtitle: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
  },
  body: {
    padding: '1.5rem',
    overflowY: 'auto',
  },
  timeline: {
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    paddingLeft: '0.75rem',
    borderLeft: '2px solid rgba(139, 92, 246, 0.2)',
    marginLeft: '0.5rem',
  },
  timelineItem: {
    position: 'relative',
    marginBottom: '2rem',
  },
  timelinePoint: {
    position: 'absolute',
    left: '-21px',
    top: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
  },
  timelineCard: {
    backgroundColor: '#fff',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--border-radius-md)',
    padding: '1.25rem',
    boxShadow: 'var(--shadow-sm)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  versionBadge: {
    fontSize: '0.725rem',
    fontWeight: '700',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    color: '#8b5cf6',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
  },
  date: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    display: 'inline-flex',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginBottom: '0.25rem',
  },
  cardDesc: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    marginBottom: '1rem',
    lineHeight: '1.4',
  },
  changeList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    borderTop: '1px solid #f1f5f9',
    paddingTop: '0.75rem',
  },
  changeItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.5rem',
    fontSize: '0.775rem',
    lineHeight: '1.4',
  },
  changeTag: {
    fontSize: '0.625rem',
    fontWeight: '800',
    textTransform: 'uppercase',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
    flexShrink: 0,
  },
  changeText: {
    color: 'var(--text-secondary)',
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.5rem',
    borderTop: '1px solid var(--border-color)',
    backgroundColor: '#f8fafc',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    borderBottomLeftRadius: 'var(--border-radius-lg)',
    borderBottomRightRadius: 'var(--border-radius-lg)',
  }
};
