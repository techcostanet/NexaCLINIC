// Base de Conhecimento e Manuais dos Módulos do Nex-Ai CLINIC
// ATENÇÃO: Regra do Projeto - Toda nova funcionalidade deve ser refletida aqui nas seções recursos, tutorial e duvidas.

export const MODULE_GUIDES = {
  finance: {
    id: 'finance',
    name: 'Módulo Financeiro',
    subtitle: 'Nex-Ai.FINANCE — Controladoria & Caixa',
    color: '#10b981',
    recursos: [
      {
        title: 'Backup Semanal Automático por E-mail (.xlsx)',
        desc: 'Toda segunda-feira às 08:00 (configurável em .CONFIG > Financeiro > Backup), o sistema envia via SMTP para financeiro@dialize.com.br as planilhas Excel de Contas a Pagar, Contas a Receber e Acordos acompanhadas de resumo executivo semanal.'
      },
      {
        title: 'Contas a Pagar',
        desc: 'Lançamento e controle de despesas hospitalares, fixação de centros de custo, anexos de notas fiscais e alertas de vencimento.'
      },
      {
        title: 'Contas a Receber',
        desc: 'Acompanhamento de repasses SUS/APAC, convênios de saúde e atendimentos particulares com gestão de inadimplência.'
      },
      {
        title: 'Orçamento & Centros de Custo',
        desc: 'Definição de metas orçamentárias mensais por unidade e análise comparativa em tempo real (Realizado vs. Planejado).'
      },
      {
        title: 'Saldo Fluxo & Projeção Diária',
        desc: 'Simulação preditiva de saldo bancário futuro em 30, 60 e 90 dias para antecipação de necessidades de caixa.'
      },
      {
        title: 'Acordos & Parcelamentos',
        desc: 'Cadastro nos modos Padrão (parcelas iguais mensais) ou Personalizado (entradas, honorários, múltiplos beneficiários com CNPJ/CPF, datas e valores livres, dados bancários/PIX e status inicial Pago ou Pendente), com geração automática no Contas a Pagar e acompanhamento de quitação.'
      },
      {
        title: 'Centros de Custo',
        desc: 'Botão "Centros" no cabeçalho do módulo Financeiro para criar, buscar, editar e excluir Centros de Custo por grupo (com sugestão automática de próximo código e contador de títulos vinculados).'
      },
      {
        title: 'Conciliação Bancária OFX / CSV',
        desc: 'Importação direta de arquivos de extrato bancário oficial (.OFX e .CSV) com leitura de bancos como Sicoob, Itaú, BB, Santander e Bradesco, e auto-matching inteligente de títulos.'
      },
      {
        title: 'Integração Estoque & Compras',
        desc: 'Geração automática de contas a pagar a partir de notas fiscais de entrada (NF-e/NFS-e) do almoxarifado/farmácia com botão de sincronização retroativa.'
      },
      {
        title: 'DRE Gerencial',
        desc: 'Demonstrativo de Resultado do Exercício apurado por Regime de Caixa (Receita Bruta, Despesas e Margem Líquida).'
      },
      {
        title: 'Gestão Multi-Unidade (Betim & Taguatinga)',
        desc: 'Visão consolidada de receitas, despesas, fluxo de caixa e DRE para a diretoria, com possibilidade de isolar cada filial (Betim/MG ou Taguatinga/DF) com 1 clique no seletor do cabeçalho.'
      },
      {
        title: 'Catálogo de Fornecedores',
        desc: 'Autocompletar inteligente com mais de 480 parceiros e credores cadastrados e segmentados por filial (Betim e Taguatinga) para agilizar o preenchimento de lançamentos de despesas.'
      },
      {
        title: 'Gestão de Boletos & Cópia em 1 Clique',
        desc: 'Visualização direta do PDF/imagem do boleto e botão de cópia instantânea da linha digitável, PIX Copia e Cola ou Chave PIX para agendamento no Internet Banking sem risco de erros de digitação. Reconhece automaticamente guias GFD — Guia do FGTS Digital (regular ou Consignado, centro 3.2) e TRCT — Termo de Rescisão do Contrato de Trabalho (padrão MTE, centro 3.1, prazo legal CLT de 10 dias e CPF como chave PIX).'
      },
      {
        title: 'Remessa Bancária CNAB 240 (Banco Sicoob 756)',
        desc: 'Geração de arquivo de remessa Febraban CNAB 240 v3.3 (Segmentos J e J-52) para pagamento em lote de títulos e boletos de fornecedores via Sicoob Internet Banking.'
      },
      {
        title: 'Gestão de Visibilidade de Abas e Limpeza',
        desc: 'Controle centralizado pelo módulo NexaCONFIG (.CONFIG) permitindo ativar/desativar abas financeiras (Dashboard, Pagar, Receber, Orçamento, Projeção, Acordos, Dívidas, Conciliação e DRE), além de ferramenta de limpeza profunda com autorização de segurança.'
      },
      {
        title: 'Controle de Botões e Seletor de Relatórios',
        desc: 'Gerenciamento no .CONFIG permitindo ocultar botões auxiliares (CNAB, Remessa e Sincronizar Estoque) e filtrar os 15 relatórios disponíveis, mantendo à vista por padrão apenas os relatórios essenciais (Contas a Pagar e Contas a Receber).'
      },
      {
        title: 'Filtros Combináveis no Contas a Pagar',
        desc: 'Busca inteligente por texto (fornecedor, nota, boleto, descrição, centro de custo), filtro flexível por período (datas de início e fim ou atalhos) e status (Todos, Pendente, Pago, Atrasado), operando de forma combinada e simultânea com botão rápido de limpar.'
      },
      {
        title: 'Auditoria de Despesas por Centro de Custo',
        desc: 'Detalhamento clicável diretamente em cada centro do card Distribuição de Despesas no Dashboard, exibindo todas as contas a pagar classificadas nele e permitindo reclassificação imediata ou edição completa.'
      },
      {
        title: 'Suporte Ampliado a Bancos e Cooperativas',
        desc: 'Integração e seleção direta dos principais bancos brasileiros e cooperativas: Sicoob (756), BRB (070), Banco Inter (077), Nubank (260), Itaú Unibanco (341), Banco do Brasil (001), Bradesco (237), Caixa Econômica (104), Santander (033) e Stone.'
      }
    ],
    tutorial: [
      {
        title: 'Como Pesquisar e Combinar Filtros no Contas a Pagar',
        steps: [
          'Acesse o módulo Financeiro e clique na aba "Contas a Pagar".',
          'Digite no campo de busca qualquer termo desejado (nome do fornecedor, número de nota, código do boleto, etc.).',
          'Selecione as datas de Início e Fim do período de vencimento ou clique no atalho rápido "Mês" ou "30d".',
          'Clique nos botões de status: "Todos", "Pendente", "Pago" ou "Atrasado".',
          'Todos os critérios são combinados simultaneamente em tempo real, recalculando o total exibido, o valor pago e o saldo pendente.',
          'Para restaurar a visualização padrão de todos os títulos, clique no botão "Limpar".'
        ]
      },
      {
        title: 'Como Ocultar Botões Auxiliares e Escolher Relatórios',
        steps: [
          'Acesse o módulo .CONFIG e selecione a aba "Financeiro".',
          'No card "Botões", ative ou oculte os botões CNAB (cabeçalho), Remessa e Sincronizar Estoque (contas a pagar).',
          'No card "Relatórios", escolha quais relatórios ficam à vista (padrão: 2. Contas a Pagar e 3. Contas a Receber) ou clique em "Todos" para exibir a lista completa.',
          'Clique em "Salvar" para aplicar as preferências instantaneamente em toda a clínica.'
        ]
      },
      {
        title: 'Como Configurar a Visibilidade das Abas do Financeiro',
        steps: [
          'Acesse o módulo de administração e T.I. (.CONFIG).',
          'Clique na aba "Financeiro" na barra superior de configurações.',
          'No painel "Visibilidade", marque ou desmarque as abas desejadas (Dashboard, Pagar, Receber, Orçamento, Projeção, Acordos, Dívidas, Conciliação, DRE) ou use os atalhos "Padrão", "Exibir" ou "Ocultar".',
          'Clique em "Salvar" para aplicar as preferências instantaneamente em nuvem e sincronizar para toda a equipe da clínica.'
        ]
      },
      {
        title: 'Como Realizar a Limpeza Completa de Registros Financeiros',
        steps: [
          'Acesse o módulo .CONFIG e entre na aba "Financeiro".',
          'Localize o card "Limpeza" e clique no botão "Limpar".',
          'No modal de segurança, leia atentamente o aviso de exclusão permanente de títulos de pagar, receber, dívidas e extratos.',
          'Digite exatamente "CONFIRMAR LIMPEZA" no campo de validação e clique em "Confirmar". Todos os registros serão zerados com segurança em nuvem.'
        ]
      },
      {
        title: 'Como Importar Extrato Bancário (OFX / CSV) e Conciliar',
        steps: [
          'Acesse a aba "Conciliação" no painel financeiro.',
          'Clique no botão "Importar" e selecione o arquivo .OFX ou .CSV baixado do seu Internet Banking (Sicoob, Itaú, BB, Caixa, etc.).',
          'O sistema analisará os lançamentos e fará o cruzamento inteligente com as contas a pagar e receber da clínica.',
          'No modal de resumo, confira as correspondências encontradas e clique em "Conciliar" para baixar os títulos e conciliar o extrato em lote com 1 clique.',
          'Para itens avulsos ou não correspondidos, utilize os botões rápidos na tabela para conciliar individualmente.'
        ]
      },
      {
        title: 'Como Sincronizar Notas Fiscais do Estoque no Contas a Pagar',
        steps: [
          'Ao lançar uma nota fiscal de entrada no Almoxarifado ou Farmácia (.STOCK), as parcelas a pagar já são geradas de forma 100% automática no Financeiro.',
          'Para importar títulos de notas antigas ou retroativas, acesse a aba "Contas a Pagar" e clique no botão "Sincronizar Estoque".',
          'O sistema auditará todas as notas fiscais cadastradas e criará os títulos pendentes com tag identificadora "Estoque" sem gerar duplicidades.'
        ]
      },
      {
        title: 'Como Lançar uma Conta a Pagar',
        steps: [
          'Acesse a aba "Contas a Pagar" e clique no botão "+ Despesa".',
          'Informe o CNPJ (com busca automática no cadastro de fornecedores da clínica e na Receita Federal via BrasilAPI) ou digite diretamente o Fornecedor, selecionando Categoria, Centro de Custo, Valor e Filial.',
          'Defina a Data de Vencimento e anexe o comprovante ou Nota Fiscal se houver.',
          'Clique em "Salvar". O título entrará automaticamente nas projeções de fluxo de caixa.'
        ]
      },
      {
        title: 'Como Dar Baixa em um Título',
        steps: [
          'Localize a conta na tabela de "Contas a Pagar" ou pelo Card de Vencidos no Dashboard.',
          'Clique no botão "Baixar" na coluna de Ações.',
          'Confirme a Data do Pagamento, Meio Utilizado (PIX, Boleto, Débito) e Conta Bancária.',
          'O status mudará para "Pago" e o valor será lançado automaticamente no DRE.'
        ]
      },
      {
        title: 'Como Gerar Arquivo de Remessa CNAB 240 Sicoob',
        steps: [
          'No módulo Financeiro, acesse a aba "Contas a Pagar".',
          'Clique no botão "Remessa" na barra superior de ações.',
          'Na primeira utilização, informe os parâmetros bancários do Sicoob (Convênio, Agência, Conta e DV) e clique em "Salvar".',
          'Selecione os títulos pendentes que deseja pagar em lote. É possível editar ou incluir a linha digitável diretamente na tabela se algum boleto não possuir código.',
          'Clique em "Exportar". O arquivo .REM será baixado automaticamente com os registros Febraban prontos para importação no Sicoob Internet Banking.'
        ]
      },
      {
        title: 'Como Visualizar e Pagar Boletos Bancários',
        steps: [
          'Acesse a aba "Contas a Pagar" e localize a despesa na tabela.',
          'Na coluna "Boleto", clique no botão "Copiar" para transferir a Linha Digitável de 47 dígitos diretamente para sua área de transferência.',
          'Acesse o Internet Banking ou aplicativo bancário e cole o código para efetuar o pagamento ou agendamento.',
          'Para visualizar ou imprimir o documento original, clique no botão "Boleto" para abrir o visualizador interativo em modal sem sair da página.'
        ]
      },
      {
        title: 'Como Filtrar e Alternar Entre Filiais',
        steps: [
          'No topo do painel ou na barra superior, utilize o Seletor de Unidades.',
          'Escolha "🌐 Todas as Unidades" para visualizar o demonstrativo financeiro e saldo consolidado do grupo econômico.',
          'Ou selecione especificamente "🏢 Betim - MG" ou "🏢 Taguatinga - DF" para auditar as contas e lançamentos individuais da filial selecionada.',
          'Ao lançar uma nova conta a pagar ou receber, certifique-se de selecionar a Filial correta no formulário.'
        ]
      },
      {
        title: 'Como Exportar Relatórios para Excel',
        steps: [
          'Clique no botão "Relatórios" no topo superior direito.',
          'Selecione um dos 15 relatórios disponíveis na barra lateral (ex: Extrato Geral, Despesas por Centro de Custo).',
          'Ajuste o período inicial/final e a filial desejada.',
          'Clique em "Exportar Excel". A planilha será baixada com valores numéricos prontos para fórmulas e somas.'
        ]
      },
      {
        title: 'Como Cadastrar Metas Orçamentárias',
        steps: [
          'Acesse a aba "🎯 Orçamento X Realizado".',
          'Clique no botão "+ Nova Meta".',
          'Selecione o Centro de Custo, Mês/Ano de referência e o Valor Teto Planejado.',
          'O sistema calculará automaticamente a % de execução e o status visual (🟢 Saudável, 🟡 Atenção, 🔴 Estourado).'
        ]
      },
      {
        title: 'Como Auditar e Reclassificar Despesas por Centro de Custo',
        steps: [
          'Na aba Dashboard do módulo Financeiro, localize o card "Distribuição de Despesas".',
          'Clique diretamente sobre o Centro de Custo que deseja conferir.',
          'O modal de detalhamento abrirá filtrado com todas as contas a pagar vinculadas àquele centro, mostrando fornecedor, CNPJ, categoria, vencimento, valor e status.',
          'Caso identifique algum lançamento classificado incorretamente, altere diretamente o seletor na coluna "Centro" ou clique em "Editar" para abrir o formulário completo do título.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como funciona a importação de arquivos de extrato OFX?',
        resposta: 'O módulo .FINANCE lê os arquivos padrão OFX 1.x e 2.x emitidos por bancos brasileiros. O algoritmo analisa os lançamentos bancários, calcula similaridade de valor e data com as contas cadastradas e oferece correspondências automáticas para baixa imediata com 1 clique.'
      },
      {
        pergunta: 'As notas fiscais do Almoxarifado criam contas a pagar automaticamente?',
        resposta: 'Sim! Toda vez que uma NF-e ou NFS-e é cadastrada no Almoxarifado ou Farmácia, o sistema cria imediatamente os títulos de parcelas correspondentes no Contas a Pagar com a data de vencimento, fornecedor e categoria de insumo.'
      },
      {
        pergunta: 'Como funciona o Modo Noturno com 2 níveis do sistema?',
        resposta: 'O sistema disponibiliza 3 experiências visuais completas: o Modo Claro (padrão diurno hospitalar), o Modo Noturno Suave (Nível 1, com fundo grafite e ardósia que reduz a fadiga ocular em salas de plantão com pouca luz) e o Modo Noturno OLED (Nível 2, com preto absoluto que proporciona máxima nitidez e economia energética em monitores e tablets OLED).'
      },
      {
        pergunta: 'Como funciona o acesso de operadoras de filiais remotas (ex: Taguatinga)?',
        resposta: 'Colaboradores com acesso restrito a Taguatinga só visualizam e lançam despesas e notas da sua respectiva unidade. Já a Gestora Financeira e Administradores possuem visão de Todas as Unidades simultaneamente.'
      },
      {
        pergunta: 'Qual o formato do arquivo de remessa gerado para o Sicoob?',
        resposta: 'O arquivo é gerado estritamente no padrão CNAB 240 v3.3 do Sicoob (Banco 756), com 240 caracteres por linha, contendo Header de Arquivo, Header de Lote (Serviço 20 Fornecedores), Segmentos J (código de barras e valores) e J-52 (sacado e cedente obrigatório), além dos trailers de fechamento.'
      },
      {
        pergunta: 'Os relatórios exportam com o "R$" na frente do valor?',
        resposta: 'Não. Os valores são exportados como números puros decimais para facilitar o uso de fórmulas como =SOMA() e filtros no Excel.'
      },
      {
        pergunta: 'Como sei se uma conta está em atraso?',
        resposta: 'Títulos com data de vencimento anterior ao dia de hoje recebem status e destaque em vermelho "Atrasado" e aparecem no card de alerta do dashboard.'
      },
      {
        pergunta: 'O DRE considera contas pendentes?',
        resposta: 'O DRE opera pelo Regime de Caixa e contabiliza exclusivamente as receitas recebidas e as despesas que já foram baixadas como "Pago".'
      },
      {
        pergunta: 'Como o boleto bancário é vinculado à conta a pagar?',
        resposta: 'Ele pode ser anexado automaticamente na entrada da Nota Fiscal no módulo de Estoque (com leitura inteligente do código de barras) ou anexado manualmente no formulário de Nova Despesa.'
      },
      {
        pergunta: 'Como ocultar abas que minha equipe não utiliza no dia a dia?',
        resposta: 'Basta acessar o painel de T.I (.CONFIG) > aba "Financeiro", desmarcar as abas que deseja ocultar (ex: Dívidas, Acordos, DRE) e clicar em "Salvar". Por padrão, apenas Dashboard, Pagar e Receber permanecem visíveis.'
      },
      {
        pergunta: 'Se uma aba for desativada, os dados cadastrados nela são perdidos?',
        resposta: 'Não. Ocultar uma aba apenas simplifica a navegação visual da equipe. Todos os dados permanecem gravados em nuvem e voltam a ser exibidos assim que a aba for reativada.'
      },
      {
        pergunta: 'Como ver os outros 13 relatórios se apenas o 2 e 3 estão visíveis?',
        resposta: 'Ao abrir a janela de Relatórios, basta clicar no botão "Todos" no canto superior da lista lateral para expandir e acessar qualquer um dos 15 relatórios financeiros oficiais. Além disso, o gestor pode ativar relatórios permanentes pelo módulo .CONFIG > Financeiro.'
      },
      {
        pergunta: 'Como conferir quais contas a pagar estão dentro de cada Centro de Custo no card do Dashboard?',
        resposta: 'Basta clicar diretamente no centro de custo desejado dentro do card "Distribuição de Despesas" na aba Dashboard. O sistema abrirá o detalhamento completo listando os títulos vinculados, com opção de busca, troca rápida de centro e reclassificação imediata.'
      }
    ]
  },

  hr: {
    id: 'hr',
    name: 'Recursos Humanos & Gestão de Pessoas',
    subtitle: 'Nex-Ai.HR — Gestão Estratégica & Benefícios',
    color: '#ec4899',
    recursos: [
      {
        title: 'Leitor Inteligente de Folha (PDF Único & ZIP), Exportador Youk/Flit & Recibos',
        desc: 'Processamento em lote tanto de arquivo único consolidado em PDF da contabilidade (Domínio / Alterdata multipágina com 2 vias por folha) quanto de pacotes compactados (.ZIP) ou PDFs individuais. Extração posicional com isolamento de uma via, captura direta de CPF, matrícula, cargo, bases e todas as verbas com conferência matemática 100%, gerando os 3 formatos oficiais para o Youk Manager / Flit: PDF Unificado (1 holerite por página), Relatório Tabular Consolidado e Planilha Excel de 79 colunas (ReciboPgAlterdata_Youk_9.0).'
      },
      {
        title: 'Mural de Aniversariantes & Felicitações WhatsApp',
        desc: 'Card sem limite fixo com rolagem suave, destaque para aniversariantes do dia ("Hoje!"), botão de envio de parabéns direto no WhatsApp e modal "Mural de Aniversariantes" com filtros, exportação e impressão de cartaz A4 para murais físicos.'
      },
      {
        title: 'Novos Indicadores Estratégicos no Dashboard RH',
        desc: 'Cards dedicados de Jubileu (aniversário de empresa/tempo de casa), Afastamentos & Férias ativas, Habilitações CNH de condutores/ambulâncias, Vínculos contratuais (CLT/PJ/Estágio) e KPI de Conformidade de Treinamentos.'
      },
      {
        title: 'Listas Dinâmicas Sem Truncamento',
        desc: 'Remoção de limites estáticos de 4 ou 5 registros em todos os cards do dashboard (Advertências, Absenteísmo, Vacinas, Contratos de Experiência e ASO) com contêineres roláveis e rótulos concisos.'
      },
      {
        title: 'Central de 15 Relatórios Estratégicos',
        desc: 'Relatórios completos em PDF e Excel (Cadastro Geral, VT, Presença Premiada, Aniversariantes, Advertências, Absenteísmo, Turnover, Experiência, Vacinas, Dependentes, Folha Sintética, Dados Bancários/PIX, Documentos/CNH, Efetivo e Auditoria LGPD).'
      },
      {
        title: 'Gestão de Exames Ocupacionais (ASO) & Nuvem',
        desc: 'Controle completo de exames ocupacionais para colaboradores CLT e prestadores PJ com upload de comprovantes (PDF/Imagens) diretamente no Firebase Cloud Storage, permitindo visualização e download em alta resolução de qualquer dispositivo.'
      },
      {
        title: 'Alertas Preditivos de Vencimento (30d, 14d, 7d)',
        desc: 'Monitoramento em tempo real com contagem regressiva e alertas no painel de controle para exames vencidos, em até 7 dias (crítico), 14 dias (atenção) e 30 dias (alerta).'
      },
      {
        title: 'Cargos e Setores Padronizados (Unificados A-Z)',
        desc: 'Catálogo mestre unificado cobrindo todos os perfis de usuários, departamentos e áreas operacionais da clínica (Administração, Comissões, CCIH, Engenharia, Multiprofissional, Financeiro, Faturamento, RH, SESMT, Compras, Fisioterapia, Psicologia, Social, Reuso, Osmose, CME, Salões, etc.) sincronizado em Compras, RH, TI, Manutenção e Treinamentos.'
      },
      {
        title: 'Múltiplas Visualizações de Funcionários',
        desc: '3 modos de visualização rápida: Compacta (padrão de alta densidade), Normal (detalhada com salário/admissão) e Cards (grade de crachás visuais com avatar e atalho WhatsApp).'
      },
      {
        title: 'Gestão de Vale-Transporte & Saldo',
        desc: 'Controle de linhas/rotas urbanas, tarifas diárias (ida/volta), cálculo de recargas e identificação de rotas especiais ou saldo excedente.'
      },
      {
        title: 'Presença Premiada & Assiduidade',
        desc: 'Apuração automatizada de bonificação financeira para colaboradores 100% assíduos (>90d CLT sem faltas ou advertências).'
      },
      {
        title: 'Saúde Ocupacional & Imunização',
        desc: 'Acompanhamento de doses vacinais (Hepatite B, dT, Gripe), validades de reforço e alertas preventivos.'
      },
      {
        title: 'Gestão de Treinamentos & Capacitação',
        desc: 'Criação e gestão de programas de capacitação continuada com questionários pré e pós-treinamento para mensuração científica de eficácia (RDC 63/2011 da ANVISA e NR-32).'
      },
      {
        title: 'Portal da Empresa (Treinamentos Seletivos & Auto-Autenticados)',
        desc: 'O RH escolhe em 1 clique quais treinamentos ficam visíveis no Portal da Empresa (/portal), com segmentação por setor, prazo limite e liberação opcional para terceirizados. O colaborador logado acessa Pendentes e Concluídos sem redigitar CPF, visualiza suas notas e baixa o Certificado em PDF, enquanto tudo é gravado na aba Treinamentos de sua ficha.'
      },
      {
        title: 'Portal Multi-Unidade & Seletor de Campos de Atualização',
        desc: 'O Portal da Empresa (/portal) atende Betim e Taguatinga sem fixar unidade na marca e aceita qualquer CPF de colaborador ativo (CLT ou PJ). Na aba Funcionários, o botão Campos permite escolher os campos exigidos para atualização (Pessoais, Documento, Endereço, Contato e Bancários) para Todas as unidades ou separadamente por unidade.'
      },
      {
        title: 'Portal do Colaborador (Link Direto & QR Code)',
        desc: 'Acesso público e responsivo onde o funcionário digita seu CPF no celular, responde ao pré-teste, estuda o conteúdo com tempo mínimo, realiza o pós-teste e recebe seu certificado.'
      },
      {
        title: 'Certificação Digital & Validador de Autenticidade',
        desc: 'Geração de certificados digitais em PDF de alta resolução ao concluir o treinamento, com assinatura digital de Janaína Soares (Gerente Administrativa — Unidade Betim), assinatura do instrutor/colaborador e QR Code rastreável no NexaCLINIC.'
      },
      {
        title: 'Dossiê Vigilância Sanitária (PDF em 1 Clique)',
        desc: 'Relatório oficial consolidado para fiscalizações municipais e auditorias, reunindo ementa do curso, lista de presenças, notas pré e pós-teste, ganho de eficácia e assinaturas de responsabilidade técnica.'
      },
      {
        title: '17 Treinamentos Oficiais em Nefrologia & Humanização',
        desc: 'Matriz completa com 17 capacitações cobrindo todos os setores (Enfermagem FAV/CVC/Emergências/Reuso, Tratamento de Água RDC 11/2014, Engenharia Clínica, Médico Kt/V, Farmácia, Higienização Hepatite B, Nutrição, Psicologia, Recepção, Faturamento APAC, Segurança do Paciente, T.I./LGPD, Atendimento a Clientes Internos e Externos em Nefrologia e o treinamento visual "Mais do que Cuidar, Precisamos Acolher").'
      },
      {
        title: 'Logomarca Institucional nos Portais & Certificados',
        desc: 'Aplicação da identidade visual da clínica no topo do Portal do Colaborador, nos certificados digitais em tela, no documento PDF vetorial e no Dossiê da Vigilância Sanitária.'
      },
      {
        title: 'Sincronização 1-Clique de Modelos no Firestore',
        desc: 'Botão Sincronizar na barra superior e auto-seed inteligente que carrega e atualiza todos os 17 treinamentos oficiais no banco de dados automaticamente.'
      },
      {
        title: 'Pacotes de Vale Refeição, Terceirizados & Aceite Digital',
        desc: 'Aba dedicada "Marmitas" no RH com sub-abas Pacotes, Fechamento e Terceirizados. Liberação de pacotes (15, 22 ou 26 refeições) para funcionários e prestadores terceirizados, conferência e assinatura digital com o dedo na tela pelo Portal da Empresa (/portal), filtros combináveis (vínculo, aceite, status e busca), emissão do Termo já com assinatura digital e impressão de relatórios gerenciais.'
      },
      {
        title: 'Atualização Bancária pelo Portal, Controle de Pendentes & Exportação XLSX',
        desc: 'Portal do Colaborador configurável no .CONFIG entre Modo Bancários (ativo por padrão enquanto Marmitas permanece oculto) e Modo Marmitas. No Modo Bancários, colaboradores conferem seu nome/CPF e preenchem obrigatoriamente todos os campos Sicoob para abertura de conta salário: Documento (Tipo/Número/Órgão/UF/Emissão), Endereço (Tipo/CEP com busca ViaCEP/Logradouro/Endereço/Número/Complemento/Bairro), Contato (DDD/Celular/Email) e Bancários (Corrente/Poupança via radio, Banco, Agência, Conta e PIX). O RH sincroniza tudo automaticamente na ficha oficial, acompanha pelo botão Pendentes quais blocos faltam (Documento, Endereço, Contato ou Bancários) com cobrança via WhatsApp e exporta a planilha Excel (.xlsx) completa.'
      },
      {
        title: 'Apresentações Visuais Interativas, PowerPoint (PPTX) & Vídeo YouTube',
        desc: 'Carrossel de slides visuais ilustrados diretamente no Portal do Colaborador (ideal para celular e desktop sem depender de leitura extensa), além de apresentações 16:9 (.pptx) para download e suporte a vídeos do YouTube.'
      }
    ],
    tutorial: [
      {
        title: 'Como Processar a Folha em PDF Único ou ZIP e Exportar para Youk / Flit',
        steps: [
          'No módulo de RH (.HR), clique diretamente na aba "Folha" na barra de navegação.',
          'Arraste o PDF único consolidado da contabilidade (ex.: arquivo com todas as páginas dos colaboradores), o arquivo .ZIP tradicional ou PDFs individuais (até 50MB) para a área de upload.',
          'O Nex-Ai CLINIC lê página por página com barra de progresso em tempo real, isola automaticamente uma única via por folha (sem duplicar verbas), captura CPF, matrícula, cargo e valida matematicamente todas as rubricas contra os totais do recibo.',
          'Confira a tabela de conferência. Caso algum funcionário não seja vinculado automaticamente por CPF, matrícula ou nome, selecione seu nome no seletor rápido para associar instantaneamente.',
          'Clique no botão "Ver" em qualquer linha para inspecionar CPF, empresa, todas as verbas (Referência, Proventos e Descontos), bases legais e totais extraídos.',
          'Escolha o formato de exportação desejado: "Recibos" para baixar o PDF unificado com 1 contracheque por página oficial e CPF validado (pronto para envio no Youk Manager / Flit), "Relatório" para o demonstrativo tabular executivo em PDF (paisagem), ou "Planilha" para o Excel oficial de 79 colunas (ReciboPgAlterdata_Youk_9.0).'
        ]
      },
      {
        title: 'Como Utilizar o Mural de Aniversariantes & Felicitar via WhatsApp',
        steps: [
          'No card "Aniversariantes" do painel de controle, visualize os aniversariantes do mês com rolagem suave (sem limite de 5).',
          'Colaboradores que fazem aniversário hoje ganham destaque dourado ("🎉 Hoje!").',
          'Clique no botão verde de WhatsApp ao lado do nome para enviar uma mensagem carinhosa de parabéns personalizada em 1 clique.',
          'Clique no botão "Mural" para abrir o Mural de Aniversariantes com navegação entre meses passados e futuros, seletor de ano e botão de retorno rápido "Mês Atual".',
          'No Mural, utilize "Imprimir" para gerar um cartaz oficial formatado em folha A4 pronta para fixação em murais físicos da clínica ou "Exportar" para planilha/PDF.'
        ]
      },
      {
        title: 'Como Acompanhar os Novos Cards Estratégicos (Jubileu, Afastamentos, CNH e Vínculos)',
        steps: [
          'No card "Jubileu de Empresa", identifique os funcionários que completam anos de casa no mês vigente para homenagens de tempo de serviço.',
          'No card "Afastamentos", monitore licenças médicas, maternidade e férias em andamento.',
          'No card "Habilitações", acompanhe a validade da CNH dos motoristas e condutores de ambulância para evitar penalidades e paralisações.',
          'No card "Vínculos", visualize a proporção entre contratos CLT, PJ e Estágio.',
          'Clique sobre o nome de qualquer colaborador listado nos cards para abrir diretamente sua ficha cadastral.'
        ]
      },
      {
        title: 'Como Lançar e Renovar Exames Ocupacionais (ASO)',
        steps: [
          'Acesse a aba "Exames" no painel Nex-Ai.HR.',
          'Clique no botão "+ Lançar ASO" ou localize o colaborador e clique em "Renovar".',
          'Selecione o Colaborador (CLT ou PJ), Tipo de Exame (Admissional, Periódico, etc.) e a Data do Exame.',
          'O sistema calculará automaticamente o próximo vencimento para +1 ano (para Admissionais e Periódicos).',
          'Informe o Resultado (Apto / Inapto), Médico/CRM, Clínica/Local, anexe o arquivo comprobatório se houver e clique em "Salvar ASO".'
        ]
      },
      {
        title: 'Como Monitorar Alertas de Exames na Dashboard',
        steps: [
          'Acesse o "Painel de Controle" do Nex-Ai.HR.',
          'Consulte o card "Alertas de Exames Periódicos (ASO)" para conferir o resumo de exames vencidos, em 7d, 14d e 30d.',
          'Clique no botão "Lançar" diretamente na lista de alertas para realizar a renovação imediata do colaborador prestes a vencer.'
        ]
      },
      {
        title: 'Como Sincronizar e Utilizar os 17 Treinamentos Oficiais',
        steps: [
          'No módulo de RH, acesse a aba "Treinamentos".',
          'Clique no botão "Sincronizar" na barra superior para carregar ou atualizar todos os 17 treinamentos oficiais no banco de dados da clínica.',
          'Localize o curso do setor desejado no Catálogo (ex: Mais do que Cuidar, Precisamos Acolher, Atendimento a Clientes Internos e Externos, FAV para Enfermagem, Tratamento de Água ou Acolhimento na Recepção).',
          'Clique em "Divulgar" para imprimir o cartaz com a logomarca e QR Code para o mural do setor ou copiar o link direto de envio pelo WhatsApp.',
          'Acompanhe as conclusões e notas na aba "Participações" e gere o Dossiê para a Vigilância Sanitária quando necessário.'
        ]
      },
      {
        title: 'Como Utilizar Apresentações PowerPoint (PPTX) e Integrar Vídeos do YouTube',
        steps: [
          'No catálogo de Treinamentos do módulo de RH (.HR), localize o treinamento desejado (ex: "Excelência no Atendimento a Clientes Internos e Externos em Nefrologia").',
          'Clique no botão "Slides" no card do curso para baixar a apresentação oficial (.pptx) com 16 slides widescreen e notas de orador completas.',
          'No Microsoft PowerPoint, você pode gravar a narração com base no roteiro das anotações e exportar diretamente para vídeo ("Arquivo > Exportar > Criar Vídeo").',
          'Ao publicar o vídeo no canal da clínica no YouTube, clique em "Editar" no card do treinamento no Nex-Ai.HR.',
          'Alterne o tipo de conteúdo para "Vídeo" e cole o link do YouTube no campo "URL do Vídeo". Ao salvar, o player do YouTube será incorporado automaticamente no Portal do Colaborador.'
        ]
      },
      {
        title: 'Como Cadastrar e Divulgar um Treinamento',
        steps: [
          'No módulo de RH, acesse a aba "Treinamentos".',
          'Clique no botão "+ Treinamento" ou escolha um dos "Modelos Prontos" (NR-32, PGRSS, Higienização das Mãos, Atendimento Humanizado, LGPD).',
          'Ajuste o Título, Carga Horária, Validade de Reciclagem (ex: 12 meses), Nota Mínima e Tempo Mínimo de Leitura.',
          'Configure o Conteúdo (vídeo ou texto explicativo), as questões do Pré-teste e as questões do Pós-teste com o gabarito.',
          'Clique em "Salvar Treinamento".',
          'Ative a opção "Portal" no modal (escolhendo Setores, Prazo e Terceirizados) ou clique diretamente no botão "Portal" do card no catálogo para liberar ou ocultar no Portal da Empresa (/portal).',
          'No card do treinamento, clique em "Divulgar" para copiar o link direto ou imprimir o cartaz com QR Code para fixação no mural do setor.'
        ]
      },
      {
        title: 'Como o Colaborador Realiza pelo Portal da Empresa (/portal)',
        steps: [
          'O colaborador acessa o Portal da Empresa (/portal) com CPF e senha.',
          'No Hub de Módulos, toca no card "Treinamentos" (com contador de pendências e certificados).',
          'Na aba "Pendentes", seleciona o treinamento liberado para seu setor e clica em "Iniciar" (já identificado automaticamente, sem redigitar CPF).',
          'Ao concluir o Pós-teste, o sistema registra as notas Pré/Pós, o ganho de eficácia e o Certificado na ficha do colaborador no RH (aba "10. Treinamentos") e na aba "Concluídos" do próprio Portal.'
        ]
      },
      {
        title: 'Como o Colaborador Realiza a Capacitação',
        steps: [
          'O colaborador aponta a câmera do celular para o QR Code ou clica no link recebido via WhatsApp/e-mail.',
          'Informa seu CPF para identificação automática na base do RH (ou preenche nome e setor se for novo).',
          'Responde às perguntas do Pré-teste diagnóstico.',
          'Assiste ao vídeo ou percorre todos os slides visuais/diretrizes do conteúdo, aguardando o tempo mínimo de permanência.',
          'Responde às questões do Pós-teste de fixação.',
          'Atingindo a nota mínima (ex: 70%), o sistema calcula o ganho de eficácia (+%) e libera o Certificado Digital imediatamente para visualização e download em PDF.'
        ]
      },
      {
        title: 'Como Emitir o Dossiê para a Vigilância Sanitária',
        steps: [
          'Acesse a aba "Treinamentos" no módulo de RH.',
          'Clique no botão "Dossiê VISA" na barra superior.',
          'Filtre pelo treinamento desejado ou selecione "Todos os Treinamentos".',
          'Confira a prévia dos colaboradores capacitados, médias pré/pós e índice de eficácia.',
          'Clique em "Emitir Dossiê PDF (VISA)". O documento formal será gerado pronto para impressão e apresentação à fiscalização.'
        ]
      },
      {
        title: 'Como Alternar a Visualização de Funcionários',
        steps: [
          'Acesse a aba "Funcionários".',
          'Na barra de filtros, selecione a visualização desejada: "Compacta" (padrão rápida), "Normal" (tabela detalhada) ou "Cards" (grade visual de crachás).',
          'Os dados de busca e setor são sincronizados instantaneamente em qualquer uma das visões.'
        ]
      },
      {
        title: 'Como Acessar e Exportar os 15 Relatórios',
        steps: [
          'Clique no botão verde "Relatórios" no topo superior da tela.',
          'Navegue pela lista dos 15 relatórios no menu lateral esquerdo.',
          'Filtre por Período de Datas, Setor, Status do Colaborador, Mês de Aniversário ou Competência de VT.',
          'Clique em "Exportar PDF" para download do documento formatado ou "Exportar Excel" para planilha com dados numéricos para cálculos.'
        ]
      },
      {
        title: 'Como Cadastrar um Novo Colaborador',
        steps: [
          'No topo do módulo Nex-Ai.HR, clique em "Novo Funcionário".',
          'Preencha a ficha com Dados Pessoais, Contato, Contrato, Dados Bancários, Dependentes e Vacinas.',
          'Clique em "Salvar Funcionário" para registrar na base operacional.'
        ]
      },
      {
        title: 'Como Fechar a Recarga de Vale-Transporte',
        steps: [
          'Acesse a aba "Gestão de Vale-Transporte".',
          'Selecione a competência mensal no seletor de período.',
          'Verifique as tarifas diárias e os saldos remanescentes informados.',
          'Utilize a Central de Relatórios (Relatório 2) para emitir o demonstrativo de recargas para o financeiro.'
        ]
      },
      {
        title: 'Como Liberar Pacotes, Gerenciar Terceirizados e Conferir Aceites',
        steps: [
          'No módulo ".HR", clique na aba "Marmitas".',
          'Na sub-aba "Terceirizados", visualize os prestadores cadastrados pelo Portal da Empresa (CPF + Nome) ou cadastre manualmente pelo botão "Novo".',
          'Para liberar um pacote, clique em "Liberar", escolha o Vínculo (Funcionário ou Terceirizado), selecione o titular, escolha o pacote (15, 22 ou 26 refeições) e confirme.',
          'O usuário acessa o Portal da Empresa (/portal) pelo celular, confere os dados do pacote liberado e assina na tela para confirmar o aceite digital.',
          'Após assinado, o saldo é desbloqueado para pedidos diários no módulo Refeição e a assinatura fica disponível no RH (botão "Aceito" e no "Termo" impresso).',
          'Utilize os filtros de Vínculo, Aceite, Status, Competência e Busca e clique em "Relatório" para imprimir o consolidado filtrado.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como funciona o fechamento mensal e o reset de senhas de marmitas no RH?',
        resposta: 'Na aba Marmitas do módulo .HR, o gestor de RH visualiza em tempo real o total de marmitas solicitadas por cada colaborador durante o mês e o cálculo exato do valor a descontar na folha. Caso o colaborador não consiga acessar o portal por ter esquecido a senha, o RH clica no botão "Resetar", restabelecendo a senha inicial padrão como sendo os 4 primeiros dígitos do CPF do funcionário.'
      },
      {
        pergunta: 'O sistema Youk precisa dos arquivos PDF ou apenas da planilha Excel gerada?',
        resposta: 'O Youk Manager suporta duas formas de importação: via planilha Excel (.xlsx de 79 colunas no layout ReciboPgAlterdata_Youk_9.0) e via upload direto de arquivo PDF unificado de contracheques na tela de envio de documentos ("Enviar" -> "Adicionar"). Como muitas empresas encontram a tela do Youk configurada para aceitar exclusivamente arquivos PDF, o Nexa CLINIC oferece o botão "Recibos", que consolida todos os contracheques em um único PDF oficial de alta qualidade com o CPF enriquecido de cada funcionário, permitindo o upload imediato no Youk.'
      },
      {
        pergunta: 'Como o Nex-Ai CLINIC localiza o CPF do colaborador no PDF ou ZIP da contabilidade?',
        resposta: 'Nos PDFs da contabilidade padrão Domínio que já trazem o CPF impresso, o leitor extrai o CPF diretamente do cabeçalho do colaborador com precisão de 100%. Além disso, cruza automaticamente CPF, Matrícula e Nome com a base cadastrada no Nex-Ai CLINIC para enriquecer data de nascimento, endereço, dados bancários e PIS na planilha Youk e no PDF unificado.'
      },
      {
        pergunta: 'Como o sistema garante que todos os descontos (como Vale Transporte) sejam incluídos na planilha do Youk?',
        resposta: 'O motor de leitura analisa cada linha da tabela de verbas com posicionamento milimétrico, capturando todas as rubricas de proventos e descontos (como Vale Transporte códigos 253 e 48, INSS, Adicional Noturno e Faltas). O sistema realiza uma conferência matemática de 100%, garantindo que a soma individual de cada evento corresponda exatamente ao Total de Vencimentos, Total de Descontos e Líquido presentes no contracheque oficial antes de gerar a planilha do Youk e os PDFs.'
      },
      {
        pergunta: 'Os treinamentos oficiais já vêm com questões pré e pós-teste prontas?',
        resposta: 'Sim. Os treinamentos clínicos trazem 5 perguntas de pré-teste e 5 de pós-teste, enquanto o treinamento "Mais do que Cuidar, Precisamos Acolher" conta com 10 questões no pré-teste e 10 no pós-teste (nota mínima 70%), além de slides visuais interativos e cálculo automático do ganho de eficácia (+%).'
      },
      {
        pergunta: 'Como transformar a apresentação de slides (.pptx) em vídeo para o YouTube?',
        resposta: 'Basta baixar o arquivo PPTX pelo botão "Slides" no catálogo de treinamentos ou no Portal do Colaborador. Abra a apresentação no PowerPoint, consulte as notas de narração do orador em cada slide, grave a locução e clique em "Arquivo > Exportar > Criar Vídeo". Após enviar o vídeo ao canal da clínica no YouTube, cadastre o link no treinamento para que os colaboradores assistam diretamente no sistema.'

      },
      {
        pergunta: 'Como a logomarca da clínica é inserida nos certificados e documentos?',
        resposta: 'A logomarca oficial da clínica é renderizada automaticamente no cabeçalho do Portal Mobile, no topo do Certificado Digital (em tela e no PDF exportado via jsPDF), no Cartaz de Divulgação para o mural e no Dossiê consolidado para a Vigilância Sanitária.'
      },
      {
        pergunta: 'Como é calculada a eficácia do treinamento exigida pela Vigilância Sanitária?',
        resposta: 'O sistema calcula matematicamente a diferença entre a nota obtida no Pós-teste e a nota obtida no Pré-teste diagnóstico (Eficácia = Pós-teste - Pré-teste). Esse indicador comprova para o auditor da VISA que o colaborador efetivamente absorveu novos conhecimentos.'
      },
      {
        pergunta: 'Como funciona a validação pública de autenticidade do certificado?',
        resposta: 'Cada certificado gerado possui um código alfanumérico único e um QR Code. Qualquer pessoa ou fiscal sanitário que escanear o código é redirecionado para a página oficial do NexaCLINIC, que valida se o certificado é autêntico, a data de emissão, o CPF do titular e a clínica emissora.'
      },
      {
        pergunta: 'O colaborador precisa redigitar o CPF quando faz o treinamento pelo Portal da Empresa (/portal)?',
        resposta: 'Não. Ao entrar pelo Portal da Empresa já autenticado, o sistema aproveita a sessão ativa para preencher automaticamente o colaborador, pular a etapa de identificação e vincular o resultado e o certificado diretamente à sua ficha no RH (aba 10. Treinamentos).'
      },
      {
        pergunta: 'O colaborador precisa ter login e senha no sistema para fazer o treinamento via QR Code?',
        resposta: 'Não. O portal foi desenvolvido para acesso simplificado via link externo e QR Code no celular, exigindo apenas o CPF do funcionário para vincular seu histórico e emitir o certificado.'
      },
      {
        pergunta: 'Os exames periódicos aplicam-se a profissionais PJ além de CLT?',
        resposta: 'Sim. O sistema monitora o ciclo ocupacional tanto de colaboradores CLT quanto de prestadores e profissionais PJ, garantindo total conformidade operacional na clínica.'
      },
      {
        pergunta: 'Onde ficam armazenados os arquivos e laudos de ASO anexados?',
        resposta: 'Os documentos são enviados diretamente para o Firebase Cloud Storage em servidores seguros na nuvem. Você pode visualizá-los e baixá-los de qualquer dispositivo clicando no ícone do olho na tabela de exames.'
      },
      {
        pergunta: 'Como é calculada a periodicidade do exame anual?',
        resposta: 'Ao registrar um exame Admissional ou Periódico, o sistema agenda automaticamente o próximo vencimento para 1 ano (12 meses) após a realização do exame. Para funcionários recém-admitidos sem ASO lançado, o sistema calcula a data com base na data de admissão.'
      },
      {
        pergunta: 'Qual o modo padrão de visualização da lista de colaboradores?',
        resposta: 'O modo padrão é a "Visualização Compacta", focada em velocidade e alta densidade de registros na tela.'
      },
      {
        pergunta: 'Quantos aniversariantes aparecem no card do Dashboard?',
        resposta: 'Todos os aniversariantes do mês! O card possui rolagem vertical suave sem limite de 5 pessoas, destacando no topo os aniversariantes do dia ("Hoje!") com botão rápido de felicitação via WhatsApp. Além disso, ao clicar em "Mural", abre-se a visão ampliada com busca, filtros e impressão em formato A4.'
      },
      {
        pergunta: 'Como imprimir a lista de aniversariantes para o mural físico da clínica?',
        resposta: 'No card de Aniversariantes do painel ou no topo comemorativo, clique no botão "Mural". Em seguida, clique em "Imprimir Mural". O sistema abrirá a folha oficial formatada para papel A4 com cabeçalho institucional, pronta para afixação.'
      },
      {
        pergunta: 'Como funciona a elegibilidade da Presença Premiada?',
        resposta: 'O sistema avalia automaticamente o período de competência: colaboradores ativos (>90 dias CLT) com 0 faltas injustificadas e 0 advertências são classificados como elegíveis.'
      },
      {
        pergunta: 'Como funciona a exportação para Excel dos relatórios?',
        resposta: 'As planilhas são geradas com cabeçalhos limpos e campos monetários gravados como números decimais puros para permitir uso de fórmulas e somatórias no Excel.'
      }
    ]
  },

  stock: {
    id: 'stock',
    name: 'Estoque & Farmácia',
    subtitle: 'Nex-Ai.STOCK — Farmácia Clínica & Insumos',
    color: '#f59e0b',
    recursos: [
      {
        title: 'Entrada de Notas de Mercadorias (NF-e) e Serviços Prestados (NFS-e)',
        desc: 'Suporte completo a notas de produtos (com abastecimento físico de estoque, controle de lotes e validades) e notas de serviços prestados/tomados (sem incremento físico de estoque, com registro fiscal e geração automática no Contas a Pagar do Financeiro).'
      },
      {
        title: 'Bloqueio Ativo e Prevenção Anti-Duplicidade de Notas e Boletos',
        desc: 'Validação preventiva em tempo real contra notas fiscais em duplicidade (por Chave de Acesso de 44 dígitos ou combinação de Número da NF + Fornecedor/CNPJ) e boletos duplicados (por linha digitável em Contas a Pagar e parcelas), bloqueando tanto importações de arquivos (XML/PDF) quanto digitação manual.'
      },
      {
        title: 'Status Visual de Boleto e Gestão Dinâmica de Itens',
        desc: 'Coluna de status de boleto na listagem de notas arquivadas (Boleto anexado ou Pendente) e adição/remoção dinâmica de insumos no catálogo durante lançamentos manuais de produtos.'
      },
      {
        title: 'Espaço de Aprendizado de Modelos (Notas Fiscais PDF & Boletos) + OCR Visual & QR Code',
        desc: 'Botão "Modelos" na aba Entradas para ensinar e gravar no banco qualquer layout de Nota Fiscal em PDF ou Boleto Bancário (inclusive PDFs impressos via "Microsoft Print to PDF" sem texto selecionável, lidos por QR Code fiscal, código de barras ITF-25 e OCR Visual em português). Preenche 100% dos campos, observações da nota, instruções do boleto e compara automaticamente Valor e CNPJ entre Nota e Boleto.'
      },
      {
        title: 'Leitor Inteligente de Arquivos (XML & PDF DANFE / NFS-e / DANFSe v2.0 / NFCom Mod. 62 / Faturas Telecom)',
        desc: 'Importação com auto-reconhecimento de formato: XML SEFAZ para NF-e, XML NFCom (Modelo 62 — comunicação/telecom), XML ABRASF/Sistema Nacional NFS-e e PDFs oficiais (DANFE, DANFCom, Faturas de Serviços Telecom com Chave de Codificação Digital como Blink/BTT, espelhos municipais e DANFSe v2.0 Nacional), extraindo número, série, DPS, competência, prestador, CNPJ (com ou sem pontuação), endereço, contato, Valor Bruto, Impostos e Retenções (IRRF, CSRF PIS/COFINS/CSLL, INSS, ISSQN e IBS/CBS), Valor Líquido a Pagar, descrição do serviço, código de barras/boleto, observações complementares e parcelas.'
      },
      {
        title: 'Lançamento e Digitação Manual de Notas',
        desc: 'Opção de entrada rápida por digitação direta na tela para notas de serviços ou compras que não disponham de arquivo digital (XML ou PDF).'
      },
      {
        title: 'Filtro e Auditoria Unificada de Entradas',
        desc: 'Consulta organizada com filtro por tipo (Todas as Entradas, Produtos NF-e ou Serviços NFS-e), busca por número/fornecedor/serviço e modal de visualização completa com conferência de parcelas financeiras.'
      },
      {
        title: 'Leitura e Anexo de Boletos na Entrada de Notas (Texto, Curvas & Código ITF-25)',
        desc: 'Anexo de boletos bancários em PDF ou imagem com decodificação visual automática do código de barras Interleaved 2 of 5 (ITF-25) mesmo em PDFs vetorizados sem texto selecionável (ex: Banco Itaú S.A.), extraindo linha digitável de 47/48 dígitos, vencimento FEBRABAN (incluindo ciclo pós-22/02/2025), valor e banco, com navegação livre entre etapas clicáveis do assistente.'
      },
      {
        title: 'Leitura de Faturas de Serviços e Cobranças Digitais (ex: Conta Azul)',
        desc: 'Suporte avançado a faturas de prestação de serviços com boleto embutido, identificando o prestador real (filtrando intermediadoras de cobrança), número de venda/fatura, emissão, vencimento, valor e linha digitável.'
      },
      {
        title: 'Controle Preciso de Data de Entrada Local',
        desc: 'Garantia de gravação da data de entrada no dia local da clínica (evitando o recuo de 1 dia gerado pelo fuso horário UTC) com campo editável no assistente de notas.'
      },
      {
        title: 'Entrada Parcelada & Divisão Rápida de Duplicatas',
        desc: 'Detecção inteligente de múltiplas parcelas em XML e PDF (DANFE e NFS-e), com botões de divisão rápida (1x, 2x, 3x, 4x, 6x), ajuste automático de centavos (Equilibrar) e lançamento individual no Contas a Pagar.'
      },
      {
        title: 'Modelo dos 4 Saldos de Estoque',
        desc: 'Visão fidedigna do estoque: Físico (na prateleira), Reservado (solicitado pelos salões), Disponível (livre para novas demandas) e Trânsito (pedidos de compras abertos).'
      },
      {
        title: 'Expiração Automática por TTL',
        desc: 'Requisições pendentes ou parciais não atendidas no prazo configurado (padrão 1h) expiram automaticamente, liberando o saldo reservado de volta para o disponível.'
      },
      {
        title: 'Semáforo de Urgência no Atendimento',
        desc: 'Indicador visual por tempo de vida das requisições: 🟢 Recente (>30m), 🟡 Atenção (15 a 30m), 🔴 Quase Expirando (<15m) e ⏱️ Expirada (TTL esgotado).'
      },
      {
        title: 'Múltiplos Modos de Visualização do Catálogo',
        desc: '3 visualizações operacionais: Compacta (padrão de alta densidade), Normal (detalhada com nível e valor estocado) e Cards (grade visual de suprimentos).'
      },
      {
        title: 'Gestão de Kits de Insumos & Procedimentos',
        desc: 'Cadastro e manutenção de kits clínicos padronizados (ex: Kit Conexão de Fístula, Kit Punção, Kit Curativo) com cálculo automático de custo e vinculação ao salão físico.'
      },
      {
        title: 'Sinalização Visual de Medicamentos Controlados',
        desc: 'Identificação visual imediata (Portaria 344/ANVISA) em vermelho de alerta em todo o catálogo, kits, requisições do salão e atendimento da farmácia.'
      },
      {
        title: 'Logística de Salões de Diálise Integrada',
        desc: 'Roteamento físico obrigatório de pedidos de kits para Salão 1, Salão 2 ou Salão 3, permitindo separação e entrega no posto correto.'
      },
      {
        title: 'Central de Relatórios (15 Tipos)',
        desc: 'Suíte completa com 15 relatórios analíticos: Curva ABC, Posição Geral, Itens Críticos, Validades FEFO, Recall e Kardex.'
      },
      {
        title: 'Gestão de Inventários Físicos & Auditoria',
        desc: 'Criação e execução de contagens de estoque por local com apuração imediata de divergências e ajuste automático de saldo.'
      },
      {
        title: 'Transferências Entre Locais de Armazenamento',
        desc: 'Transferência rápida e rastreável de insumos e medicamentos entre estoques e almoxarifados setoriais.'
      },
      {
        title: 'Empréstimos Inter-Hospitalares Inteligentes',
        desc: 'Controle de insumos concedidos e recebidos de clínicas parceiras com auto-sugestão dinâmica de instituições cadastradas.'
      },
      {
        title: 'Controle de Lotes & Rastreabilidade',
        desc: 'Gestão atômica de múltiplos lotes com saldos individuais, validade, fornecedor e nota fiscal de origem.'
      },
      {
        title: 'Dispensação com Sugestão FEFO',
        desc: 'Atendimento de requisições com seleção de lote físico e recomendação automática do lote mais próximo do vencimento.'
      },
      {
        title: 'Painel de Busca Reversa (Recall)',
        desc: 'Rastreabilidade completa de ponta a ponta: fornecedor, nota fiscal de compra e todos os pacientes que receberam o lote.'
      },
      {
        title: '3 Modos de Visualização em Entradas',
        desc: 'Alternância ágil entre modo Compacta (tabela condensada com edição rápida de valores), Normal (visão completa com chaves fiscais e emitentes) e Cards (grade responsiva com faturas, fornecedores e badges).'
      },
      {
        title: 'Categorias Clínicas Dinâmicas',
        desc: 'Catálogo integrado a 20 categorias especializadas de nefrologia e materiais médicos (MatMed, Dialisador, Concentrado, Linhas, Acesso, Curativo, etc.), gerenciadas no módulo Configurações.'
      },
      {
        title: 'Gestão de Almoxarifados e Setores de Guarda',
        desc: 'Vínculo obrigatório de insumos ao almoxarifado de estoque padrão (Almoxarifado Central, Farmácia da Diálise, Posto de Enfermagem), garantindo rastreabilidade territorial.'
      },
      {
        title: '6 Kits Padronizados de Enfermagem em Hemodiálise',
        desc: 'Kits assistenciais completos prontos para uso: Conexão FAV, Desconexão FAV, Curativo Permcath, Implante/Troca CDL, Recirculação/Priming e Intercorrência/Coagulação com composição e custos calculados.'
      }
    ],
    tutorial: [
      {
        title: 'Como Dar Entrada em Notas de Serviços Prestados (NFS-e)',
        steps: [
          'Acesse a aba "Entradas" no painel de Estoque.',
          'Clique no botão "+ Lançar Serviço" para preenchimento direto ou em "Importar (XML ou PDF)" se possuir o arquivo digital emitido pela prefeitura ou prestador.',
          'Selecione a modalidade (Arquivo ou Digitação) e confirme o tipo "🛠️ Serviço (NFS-e)".',
          'No passo "Documento" e "Fornecedor", confirme os dados cadastrais do prestador e da nota.',
          'No passo "Financeiro & Serviço", configure as parcelas do Contas a Pagar e informe a descrição e categoria do serviço.',
          'Para notas de serviços, a etapa de produtos é pulada automaticamente, direcionando diretamente para a revisão.',
          'Clique em "Confirmar Entrada de Serviço". A nota será arquivada e as duplicatas serão criadas no Financeiro sem alterar o estoque físico de insumos.'
        ]
      },
      {
        title: 'Como Dar Entrada em Notas de Mercadorias (NF-e)',
        steps: [
          'Acesse a aba "Entradas" e clique em "Importar (XML ou PDF)".',
          'Arraste ou selecione o arquivo XML da NF-e (padrão SEFAZ) ou o arquivo PDF da DANFE.',
          'O sistema extrairá o fornecedor, CNPJ, itens, quantidades, valores e faturas.',
          'Confirme os dados do fornecedor e as parcelas no passo Financeiro.',
          'No passo "Mapear Itens", vincule os itens da nota aos produtos do catálogo da clínica, informando número de lote e validade para os insumos rastreáveis.',
          'Revise o resumo geral e confirme a operação. Os saldos físicos de estoque serão incrementados imediatamente e o Contas a Pagar será abastecido.'
        ]
      },
      {
        title: 'Como Filtrar e Visualizar Detalhes das Notas de Entrada',
        steps: [
          'Na aba "Entradas", utilize o menu suspenso de filtro para alternar entre "Todas as Entradas", "Produtos (NF-e)" ou "Serviços (NFS-e)".',
          'Use o campo de busca para encontrar notas por número, nome do fornecedor ou palavras da descrição do serviço.',
          'Na tabela, localize a nota desejada e clique no botão "Ver" na coluna Ações para abrir o detalhamento completo do documento, emitente e parcelas.'
        ]
      },
      {
        title: 'Como Atender Requisições com Controle de Urgência',
        steps: [
          'Acesse a aba "Requisições" no painel de Estoque.',
          'Observe o semáforo de tempo restante ao lado do status (🟢 Recente, 🟡 Atenção, 🔴 Quase Expirando).',
          'Atenda as requisições prioritárias antes do término do tempo limite de TTL.',
          'Clique em "Atender Requisição", selecione os lotes físicos (sugestão FEFO) e confirme a entrega.',
          'Caso uma requisição expire pelo TTL, seu status muda para "Expirada" e a reserva de saldo é desfeita automaticamente.'
        ]
      },
      {
        title: 'Como Cadastrar um Kit de Insumos',
        steps: [
          'Acesse a aba "Kits" no painel de Estoque.',
          'Clique no botão "+ Novo Kit".',
          'Preencha o Código (ex: KIT-HEMO-01), Nome do Kit, Categoria e Salão Padrão sugerido.',
          'No seletor de composição, escolha os insumos e ajuste as quantidades necessárias.',
          'Confira o custo estimado total do pacote e clique em "Salvar Kit".'
        ]
      },
      {
        title: 'Como Identificar e Cadastrar Medicamentos Controlados',
        steps: [
          'No cadastro de insumos ou edição de produto, marque a opção "🔒 Medicamento Controlado (Portaria 344)".',
          'O sistema passará a exibir a tarja e o badge de segurança vermelho no catálogo, na lista de kits e nas requisições da enfermagem.',
          'Itens controlados exigem atenção redobrada na dispensação e guarda em armário trancado.'
        ]
      },
      {
        title: 'Como Realizar uma Transferência de Estoque',
        steps: [
          'Acesse a aba "Transferências".',
          'Clique no botão "+ Nova Transferência" no cabeçalho da tabela.',
          'Selecione a origem, o destino, o insumo, a quantidade e o lote correspondente.',
          'Confirme o lançamento para movimentar o saldo entre os locais instantaneamente.'
        ]
      },
      {
        title: 'Como Cadastrar um Empréstimo com Parceiro',
        steps: [
          'Acesse a aba "Empréstimos".',
          'Clique em "+ Novo Empréstimo".',
          'No campo "Parceiro", selecione uma clínica da lista de sugestões ou digite um novo nome.',
          'O novo parceiro digitado passará a ser sugerido automaticamente nos próximos empréstimos.'
        ]
      },
      {
        title: 'Como Ensinar um Novo Modelo de Nota Fiscal ou Boleto ao Sistema',
        steps: [
          'No módulo Estoque (.STOCK), acesse a aba "Entradas" e clique no botão "Modelos".',
          'Na aba "Aprender", escolha se deseja ensinar uma "Nota" (PDF de NF-e / NFS-e / DANFSe) ou um "Boleto" (PDF ou imagem).',
          'Envie o arquivo de exemplo. O sistema exibirá a prévia visual da página, lerá QR Code, código de barras e OCR visual e preencherá todos os campos e observações.',
          'Confira ou ajuste qualquer campo (Fornecedor, CNPJ, Valor, Serviço, Observações ou Instruções do Boleto) e clique em "Gravar" (ou em "Importar" para já lançar a nota imediatamente).',
          'Nas próximas importações desse fornecedor ou layout, todos os campos serão reconhecidos e preenchidos automaticamente.'
        ]
      },
      {
        title: 'Como Anexar e Ler o Boleto na Entrada da NF-e',
        steps: [
          'Abra o assistente de importação na aba "Entradas" do Estoque e carregue o XML ou PDF da nota.',
          'Confira na Etapa 2 (Fornecedor) todos os campos preenchidos (Nota, Série, Competência, Emissão, Valor, Chave, Serviço, Observações e dados completos do Fornecedor).',
          'Na Etapa 3 (Financeiro), clique em "Anexar" na parcela desejada para enviar o PDF ou imagem do boleto.',
          'O sistema extrairá Linha Digitável, Vencimento, Valor, Beneficiário, CNPJ, Agência/Conta, Carteira, Nº Documento, Nosso Número e Instruções/Observações, exibindo o selo automático de conferência (Valor do Boleto × Valor da Nota e CNPJ).',
          'Conclua o assistente. Todos os dados e observações da nota e do boleto serão gravados no histórico e enviados ao Contas a Pagar do Financeiro.'
        ]
      },
      {
        title: 'Como Gerenciar Parcelas na Entrada de Notas',
        steps: [
          'No assistente de importação de notas (XML ou PDF), fornecedores já cadastrados avançam diretamente para o passo "Financeiro".',
          'O sistema identifica automaticamente as parcelas da nota (duplicatas ou termos descritivos como "30/60/90 dias").',
          'Utilize os botões de atalho "1x", "2x", "3x", "4x" ou "6x" caso deseje recalcular as parcelas a cada 30 dias.',
          'Se houver diferença de centavos, clique em "Equilibrar" para ajustar o total na última parcela.',
          'Na própria linha de cada parcela, anexe o PDF/imagem do boleto ("Anexar") para leitura automática ou informe/copie a linha digitável antes de confirmar.'
        ]
      },
      {
        title: 'Como Funciona o Alerta e Bloqueio de Notas ou Boletos Duplicados',
        steps: [
          'Ao carregar um arquivo XML ou PDF, ou ao preencher os dados manualmente na Etapa 1, o sistema pesquisa no histórico e no Contas a Pagar.',
          'Se a Chave de Acesso ou o Número da Nota + Fornecedor já existirem, um banner de alerta vermelho é exibido imediatamente com os dados da nota já cadastrada e o botão de avanço é bloqueado.',
          'Você pode clicar em "Visualizar" no banner de alerta para auditar o documento original já registrado.',
          'Na Etapa 3 (Financeiro), ao informar ou ler a linha digitável do boleto ou das parcelas, o sistema confere se ela já foi lançada no Contas a Pagar ou em outra duplicata, impedindo o avanço até a correção.'
        ]
      },
      {
        title: 'Como Alternar os Modos de Visualização em Entradas',
        steps: [
          'Acesse a aba "Entradas" no módulo de Estoque.',
          'No canto superior direito da barra de filtros, localize os botões "Compacta", "Normal" e "Cards".',
          'Clique em "Compacta" para uma tabela densa com edição rápida inline do valor da nota fiscal.',
          'Clique em "Normal" para a tabela detalhada com número de itens, fornecedor, chave de acesso e parcelas.',
          'Clique em "Cards" para navegar em formato de cartões visuais com status, fornecedor e valor em destaque.'
        ]
      },
      {
        title: 'Como Utilizar os Kits Clínicos de Hemodiálise',
        steps: [
          'Acesse a aba "Kits" no módulo de Estoque.',
          'Visualize os 6 kits clínicos padronizados de enfermagem (KIT-HEMO-01 a KIT-HEMO-06).',
          'Clique no botão de visualização ou edição para auditar os insumos componentes e as quantidades de cada pacote.',
          'O custo total é calculado automaticamente a partir do preço de custo cadastrado para cada produto do kit.',
          'Utilize os kits ao criar ou aprovar requisições para os postos de enfermagem e salões de diálise.'
        ]
      },
      {
        title: 'Como Importar Faturas de Serviços com Boleto Embutido (ex: Conta Azul)',
        steps: [
          'Na aba "Entradas" do Estoque, clique em "Importar (XML ou PDF)".',
          'Arraste ou selecione o arquivo PDF da fatura de serviços recebida.',
          'O sistema identifica automaticamente o prestador real (filtrando intermediadoras financeiras), o número da fatura/venda, emissão e vencimento.',
          'A linha digitável do boleto é extraída e vinculada de imediato na Etapa 3 (Financeiro).',
          'Confira a data de emissão e de entrada, ajuste a categoria do serviço e confirme o lançamento.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Por que o anexo de boletos em PDF não trava mais em "Processando"?',
        resposta: 'O módulo agora possui um leitor resiliente com temporizador de segurança (timeout) e fallback de decodificação direta de texto. Caso os serviços de worker externos do navegador demorem, o processamento textual é acionado em menos de 3 segundos, liberando o botão imediatamente.'
      },
      {
        pergunta: 'Por que antes a data de entrada aparecia como o dia de ontem?',
        resposta: 'Navegadores no fuso de Brasília (UTC-3) convertiam a data padrão ISO à meia-noite UTC recuando 3 horas, o que alterava o dia para a véspera. O sistema foi padronizado com utilitários de fuso local que mantêm exatamente a data em que a nota foi lançada.'
      },
      {
        pergunta: 'Onde configuro novas categorias ou novos almoxarifados para o estoque?',
        resposta: 'No módulo Nex-Ai.CONFIG, acesse as abas "Almoxarifados" e "Categorias". Qualquer inclusão, alteração ou remoção feita lá é sincronizada imediatamente nos formulários do Estoque.'
      },
      {
        pergunta: 'Os 6 kits de enfermagem já vêm com os insumos reais do estoque?',
        resposta: 'Sim. Os 6 kits foram estruturados com base nos insumos hospitalares e nefrológicos reais cadastrados no sistema (agulhas fístula, linhas arteriais/venosas, dialisadores, heparina, curativos estéreis e soluções).'
      },
      {
        pergunta: 'O sistema permite dar entrada duas vezes na mesma nota fiscal ou mesmo boleto?',
        resposta: 'Não. O sistema possui blindagem ativa contra duplicidade. Notas fiscais com a mesma Chave de Acesso ou mesmo Número + Fornecedor são detectadas e bloqueadas. O mesmo ocorre com boletos bancários cuja linha digitável já foi cadastrada no Contas a Pagar da clínica ou da rede.'
      },
      {
        pergunta: 'É possível adicionar insumos manualmente em notas de produtos?',
        resposta: 'Sim. Na etapa de itens (Etapa 4), você pode utilizar o botão "+ Item" para adicionar novos insumos na nota, especificar quantidades e valores unitários, mapear para produtos do catálogo ou auto-cadastrar como novo item, além de remover itens indesejados.'
      },
      {
        pergunta: 'O que fazer se a nota fiscal tiver pagamento parcelado?',
        resposta: 'O sistema detecta automaticamente as parcelas no XML ou PDF. Você pode conferir os vencimentos e valores na tabela, usar os botões de divisão rápida (ex: 3x), adicionar parcelas com o botão "+ Parcela" ou clicar em "Equilibrar" para acertar os centavos.'
      },
      {
        pergunta: 'É obrigatório anexar o boleto para importar uma nota fiscal?',
        resposta: 'Não, o anexo do boleto é opcional. Se a nota já foi paga ou for paga via PIX/depósito, o assistente pode ser concluído sem anexar o boleto.'
      },
      {
        pergunta: 'Quais formatos de boleto o leitor suporta?',
        resposta: 'O leitor suporta boletos bancários em PDF ou imagem (PNG, JPG), decodificando automaticamente o código de barras ou a linha digitável de 47 dígitos (bancário) e 48 dígitos (concessionárias).'
      },
      {
        pergunta: 'Por que a etapa de produtos é pulada nas notas fiscais de serviço?',
        resposta: 'Como serviços prestados (manutenções, locações, consultorias) não geram movimentação de insumos físicos nem controle de lotes, o assistente omite automaticamente a etapa de mapeamento de catálogo, tornando a entrada mais rápida em 4 passos diretos.'
      },
      {
        pergunta: 'Como corrigir uma nota fiscal que foi importada com tipo ou valor divergente?',
        resposta: 'Na aba "Entradas", você pode clicar diretamente em cima do valor da nota (ícone de lápis) para digitar a quantia correta e salvar instantaneamente. Além disso, ao clicar em "Ver", o modal de detalhes disponibiliza campo de edição de valor e o botão "Salvar como Serviço" para sincronizar o tipo e o total correto no banco de dados.'
      },
      {
        pergunta: 'A entrada de uma Nota de Serviços (NFS-e) afeta a quantidade de produtos ou insumos no estoque?',
        resposta: 'Não. Notas fiscais de serviços prestados (NFS-e) registram contratações como calibração de equipamentos, manutenção, TI, consultoria ou terceirização. Elas não interferem no saldo físico de insumos clínicos, garantindo a integridade dos inventários e abastecendo automaticamente o Contas a Pagar no Financeiro.'
      },
      {
        pergunta: 'Quais formatos de arquivo são aceitos na importação de notas fiscais?',
        resposta: 'O sistema aceita tanto arquivos XML (padrão SEFAZ para NF-e e padrão ABRASF/nacional para NFS-e) quanto documentos em formato PDF (DANFE para mercadorias e espelhos de NFS-e municipais de prefeituras). Também é possível realizar o lançamento por digitação manual caso você possua apenas os dados da nota.'
      },
      {
        pergunta: 'Como as parcelas da nota fiscal chegam ao setor financeiro?',
        resposta: 'Ao concluir a importação ou lançamento manual da nota, cada parcela configurada no assistente é gravada no Contas a Pagar com fornecedor, CNPJ, número do documento, vencimento e valor especificados, integrando compras e financeiro.'
      },
      {
        pergunta: 'O que é o Estoque Reservado e como ele afeta o Almoxarifado?',
        resposta: 'O Estoque Reservado é a soma de todos os insumos solicitados pela enfermagem que ainda estão pendentes de entrega. O saldo Disponível (Físico - Reservado) reflete o que realmente pode ser usado ou prometido.'
      },
      {
        pergunta: 'O que acontece quando uma requisição atinge o tempo limite (TTL)?',
        resposta: 'Ela muda automaticamente para o status "Expirada" e os materiais reservados voltam a ficar disponíveis para o estoque geral, evitando que pedidos esquecidos travem falsamente os insumos da clínica.'
      },
      {
        pergunta: 'Por que o saldo em estoque não aparece para a equipe de enfermagem ao requisitar?',
        resposta: 'Para garantir que as solicitações de materiais sejam estritamente pautadas pela necessidade clínica do paciente em diálise, sem interferência ou viés pelo nível de estoque da farmácia central.'
      },
      {
        pergunta: 'Como funciona a sinalização visual de medicamentos controlados?',
        resposta: 'Todos os medicamentos sujeitos a controle especial pela Portaria 344/ANVISA recebem badges em vermelho de alto contraste (🔒 Controlado / Portaria 344) em todas as telas, alertas e relatórios.'
      }
    ]
  },

  requisitions: {
    id: 'requisitions',
    name: 'Enfermagem & Salão',
    subtitle: 'Nex-Ai.CARE — Operação & Assistência de Salão',
    color: '#14b8a6',
    recursos: [
      {
        title: 'Digitação & Acompanhamento de Sessões de HD',
        desc: 'Registro completo pré-diálise, acompanhamento horário das pressões/taxa UF/fluxo de sangue, intercorrências intradialíticas em 1 toque e fechamento pós-diálise com cálculo de perda efetiva.'
      },
      {
        title: 'Consulta da Escala de Salão em Tempo Real',
        desc: 'Acesso imediato à distribuição de pacientes por Salão 1, 2 e 3, turnos e cadeiras em modo leitura para conferência ágil de pontos de diálise.'
      },
      {
        title: 'Requisição Rápida de Kits & Insumos',
        desc: 'Solicitação instantânea de kits padronizados (Kit Diálise, Kit Curativo, Kit Punção) e medicamentos para uso geral do salão ou vinculado a paciente.'
      },
      {
        title: 'Abertura Direta de Chamados de Máquinas',
        desc: 'Comunicação imediata de alarmes e falhas em máquinas de hemodiálise e poltronas diretamente para a equipe de Engenharia Clínica no Nex-Ai.SERVICE.'
      },
      {
        title: 'Controle de Alertas & Intercorrências',
        desc: 'Sinalização visual destacada de pacientes com intercorrências intradialíticas registradas durante o turno.'
      }
    ],
    tutorial: [
      {
        title: 'Como Digitar uma Sessão de Hemodiálise',
        steps: [
          'Na aba "Sessão", localize o paciente na grade do turno do dia.',
          'Clique em "Digitar Sessão" para abrir a folha eletrônica de diálise.',
          'Preencha o Peso Inicial, PA Inicial, temperatura e avaliação do acesso vascular.',
          'Registre os parâmetros horários (PA, FC, pressões de linha, Qb real e taxa UF) da 1ªh à 4ªh.',
          'Caso ocorra hipotensão ou cãibras, selecione o botão correspondente nas intercorrências.',
          'No término do tratamento, informe o Peso Final, PA Final e clique em "Salvar Sessão de Diálise".'
        ]
      },
      {
        title: 'Como Consultar a Escala de Pacientes do Salão',
        steps: [
          'Clique na aba "Escala".',
          'Alterne entre Salão 01, Salão 02 ou Salão 03 e selecione o turno de interesse.',
          'Consulte a disposição dos pacientes por número de cadeira e tipo de acesso vascular.'
        ]
      },
      {
        title: 'Como Fazer uma Requisição de Insumos',
        steps: [
          'Na aba "Requisição", clique no botão "+ Nova Requisição".',
          'Selecione o Salão de destino e indique se é para Uso Geral ou vinculado a um Paciente.',
          'Clique em um dos botões de Kits ou busque o material desejado na barra de pesquisa.',
          'Informe a quantidade e clique em "Transmitir Requisição" para envio à Farmácia.'
        ]
      },
      {
        title: 'Como Abrir Chamado para Máquina de Hemodiálise',
        steps: [
          'Na aba "Chamados", clique no botão "+ Abrir Chamado".',
          'Selecione a máquina pelo número e salão (ex: Máquina 04 - Salão 01).',
          'Escolha a prioridade e selecione o defeito comum (ex: Alarme de Condutividade, Vazamento) ou digite a descrição.',
          'Clique em "Transmitir para Manutenção". O chamado será recebido imediatamente pelos técnicos no Nex-Ai.SERVICE.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'As sessões salvas no Nex-Ai.CARE ficam registradas no prontuário do paciente?',
        resposta: 'Sim. Todo o acompanhamento horário, peso pré/pós e intercorrências registradas no Nex-Ai.CARE são sincronizados em tempo real com o prontuário eletrônico do paciente e com os indicadores de qualidade.'
      },
      {
        pergunta: 'Como sei se a máquina que apresentou defeito já foi consertada?',
        resposta: 'Na aba "Chamados", você pode acompanhar o status da ordem de serviço em tempo real (Aberta, Em Diagnóstico, Concluída). Quando a manutenção concluir o reparo, o badge mudará para "Concluída".'
      },
      {
        pergunta: 'Posso solicitar insumos para mais de um paciente na mesma requisição?',
        resposta: 'Para materiais de uso individual rastreáveis (como capilares ou ampolas específicas), recomenda-se vincular a requisição diretamente ao paciente. Para insumos de salão (gaze, luvas, soros), utilize a opção "Uso Geral do Salão".'
      }
    ]
  },

  assist: {
    id: 'assist',
    name: 'Assistência Clínica & Escalas',
    subtitle: 'Nex-Ai.ASSIST — Gestão de Enfermagem & Mural',
    color: '#ec4899',
    recursos: [
      {
        title: 'Escala de Hemodiálise por Salões & Turnos',
        desc: 'Mapa visual interativo dos leitos/cadeiras por Salão (01, 02, 03) e Turno (1º, 2º, 3º), organizado por Boxes (01 a 08 e Sala Amarela) substituindo integralmente as planilhas manuais.'
      },
      {
        title: 'Rastreabilidade de Máquinas & Manutenção',
        desc: 'Vínculo direto de cada ponto ao número de série da máquina de hemodiálise com status de manutenção clínica (Operacional, Preventiva ou Corretiva) em tempo real.'
      },
      {
        title: 'Detalhamento de Acesso Vascular & Calibre de Agulhas',
        desc: 'Identificação visual instantânea do tipo de acesso (FAV com calibre de agulha 15, 16 ou 17, Cateter Duplo Lúmen e Permcath) e alertas de Isolamento (HIV / Uso Único e Hepatite).'
      },
      {
        title: 'Localizador Global de Paciente & Máquina',
        desc: 'Busca rápida que localiza instantaneamente qualquer paciente ou número de série em todos os salões, turnos e boxes da clínica.'
      },
      {
        title: 'Remanejamento & Alocação Dinâmica de Vagas',
        desc: 'Ferramenta ágil para alocar novos pacientes em vagas livres ou realizar troca/remanejamento de leito com validação de conflito.'
      },
      {
        title: 'Mural de Comunicados Clínicos',
        desc: 'Feed ágil categorizado com 15 tipos clínicos (Internação, Alta, Intercorrência, Evento Adverso, Hemotransfusão, Infecção, Acesso Vascular, Cirurgias, Precaução de Contato, Transferência, Nutrição, Psicologia, Serviço Social, Óbito e Geral) com 3 modos de visualização (Compacta, Normal e Grade).'
      },
      {
        title: 'Agendamento de Cirurgias Vasculares & 4 Modos de Visualização',
        desc: 'Controle cirúrgico completo dos pacientes renais (FAV, Permcath, Duplex, PTFE) com visualizações por Semana (fiel ao formato do Mapa Cirúrgico Vascular), Mês, Dia e Compacto com impressão para pranchetas.'
      },
      {
        title: 'Integração Direta do Agendamento ao Mural Clínico',
        desc: 'Publicação e sincronização automática de comunicados na categoria Cirurgias com dados operacionais, cirurgião, anestesista, hospital, ATB profilático e alertas de materiais (PTFE e risco cirúrgico).'
      },
      {
        title: 'Impressão A4 da Escala Operacional & Mapa Cirúrgico',
        desc: 'Geração de espelhos formatados em A4 da escala diária/semanal e do mapa cirúrgico vascular para afixação nas pranchetas dos postos de enfermagem dos salões.'
      },
      {
        title: 'Edição Rápida de Acesso Vascular & Prescrição de Heparina na Escala',
        desc: 'Clique em qualquer card de paciente na escala para abrir o modal de edição de Acesso (FAV, CDL, Permcath), Agulha (15, 16, 17) e dose de Heparina (com sugestões rápidas), sincronizando em tempo real com o cadastro mestre do paciente em todos os módulos.'
      },
      {
        title: 'Mapa e Folha de Checagem de Heparina para Enfermagem',
        desc: 'Botão "Heparina" na barra da escala para visualização e impressão direta da lista completa de pacientes do turno com seus boxes, acessos e doses prescritas para conferência de bancada dos técnicos.'
      },
      {
        title: 'Central de Relatórios Assistenciais',
        desc: 'Painel completo de inteligência assistencial acessível pelo botão Relatórios no topo do sistema, com relatórios especializados categorizados para Escala de Diálise, Mural Clínico e Cirurgias Vasculares, filtros por período/unidade e exportação nativa em PDF e Excel.'
      },
      {
        title: 'Isolamento de Filiais (Betim / MG vs Taguatinga / DF)',
        desc: 'Escalas de hemodiálise, pontos de diálise e comunicados do mural 100% segregados pela filial ativa, com visualização zerada para novas unidades em fase de implantação.'
      },
      {
        title: 'Ingestão Automática de E-mails Clínicos na Nuvem (Titan IMAP)',
        desc: 'Leitura contínua na nuvem (Cloud Scheduler a cada 5 minutos) dos comunicados recebidos em integracao@dialize.com.br, com inteligência para categorização clínica imediata e auto-vínculo de pacientes.'
      },
      {
        title: 'Encaminhamento Automático de Comunicados por E-mail (Cloud Trigger)',
        desc: 'Disparo resiliente em segundo plano pelo Firebase para os destinatários cadastrados em Configurações a cada nova publicação direta ou agendamento cirúrgico no Mural.'
      },
      {
        title: 'Higienização e Decodificação de E-mails Clínicos (HTML/MIME)',
        desc: 'Motor avançado de decodificação que converte e-mails em HTML bruto para texto clínico estruturado e legível, removendo tags inline, estilos CSS, códigos codificados (&nbsp;, &quot;) e rodapés de aplicativos, além de desambiguar nomes de pacientes com precisão estrita.'
      },
      {
        title: 'Padrão Temporal de 30 Dias no Mural Clínico',
        desc: 'O Mural Clínico agora inicializa com o filtro de período em 30 dias para todos os usuários por padrão, garantindo foco nos comunicados recentes e mantendo a opção de alternar para Hoje, Ontem, 7 Dias, Mês ou Personalizado.'
      },
      {
        title: 'Cálculo Dinâmico dos Quadros de Cirurgias por Período Ativo',
        desc: 'Os 5 quadros de indicadores no topo da aba Cirurgias (Agendadas, Fístulas, Cateteres, Urgências e Realizadas) calculam seus totais rigorosamente com base no filtro e período ativo exibido (Semana padrão ao entrar, Mês, Dia ou Tabela).'
      },
      {
        title: 'Barra de Ações Rápidas por Ícones na Escala',
        desc: 'Os cards de pacientes na escala de hemodiálise contam com barra de ações ágeis por ícones dedicados (Editar Acesso, Exames Laboratoriais, Remanejar Leito e Comunicado no Mural), com tooltips explicativos e design limpo sem sobrecarga visual.'
      },
      {
        title: 'Consulta Direta de Exames Laboratoriais na Escala',
        desc: 'Acesso imediato ao histórico de exames laboratoriais do paciente clicando no ícone de atividade diretamente na escala de hemodiálise, com resolução automática por prontuário mestre e sem dependência de escrita em armazenamento local.'
      }
    ],
    tutorial: [
      {
        title: 'Como Editar o Acesso Vascular e a Heparina do Paciente na Escala',
        steps: [
          'No mapa de leitos da Escala de Hemodiálise, clique sobre o card do paciente ou no botão "Editar".',
          'Altere o tipo de Acesso (Fístula, Cateter CDL, Permcath ou Prótese).',
          'Caso seja Fístula (FAV), selecione o calibre da Agulha (15, 16 ou 17).',
          'Defina a dose de Heparina (ex: 1,5 ml, 2,0 ml, 1,0 ml, NA) digitando ou clicando em uma das sugestões rápidas.',
          'Marque a opção de Isolamento (Uso Único) caso aplicável.',
          'Clique em "Salvar". A escala e o cadastro geral do paciente serão atualizados imediatamente com a nova badge destacada.'
        ]
      },
      {
        title: 'Como Imprimir a Folha de Checagem de Heparina do Turno',
        steps: [
          'Selecione o Salão, Turno e Cadência desejados.',
          'Clique no botão "Heparina" na barra superior de ações.',
          'O sistema abrirá a tabela consolidada com Box, Ponto, Paciente, Acesso, Heparina e espaço para rubrica.',
          'Clique em "Imprimir" para gerar o documento formatado para a bancada de enfermagem.'
        ]
      },
      {
        title: 'Como Utilizar a Central de Relatórios do Nex-Ai.ASSIST',
        steps: [
          'Clique no botão "Relatórios" na barra superior do sistema (ou no topo do módulo Nex-Ai.ASSIST).',
          'Alterne entre as abas temáticas "Todos", "Escala", "Mural" ou "Cirurgias".',
          'Selecione o relatório desejado na lista lateral para carregar os dados e os cards de indicadores (KPIs).',
          'Ajuste os filtros de Data Inicial, Data Final e Unidade.',
          'Clique em "PDF" para baixar o documento com cabeçalho oficial da clínica ou "Excel" para exportar a planilha.'
        ]
      },
      {
        title: 'Como Navegar no Mapa de Salões da Hemodiálise',
        steps: [
          'No topo do módulo Nex-Ai.ASSIST, clique na aba "Escala".',
          'Selecione o Salão desejado (Salão 01, Salão 02 ou Salão 03).',
          'Selecione o Turno (1º Turno, 2º Turno ou 3º Turno).',
          'Alterne entre as cadências "Segunda • Quarta • Sexta" e "Terça • Quinta • Sábado".',
          'O grid exibirá os boxes e as máquinas com seus respectivos pacientes e status.'
        ]
      },
      {
        title: 'Como Localizar um Paciente em Qualquer Salão',
        steps: [
          'Clique no botão "Localizar" na barra superior da Escala.',
          'Digite o nome do paciente ou o número de série da máquina.',
          'Clique no resultado para abrir diretamente o salão, turno e ponto correspondentes.'
        ]
      },
      {
        title: 'Como Remanejar um Paciente ou Liberar Leito',
        steps: [
          'Localize o ponto desejado no mapa de leitos.',
          'Em vagas livres, clique em "+ Alocar" e selecione o paciente cadastrado.',
          'Em pontos ocupados, clique em "Remanejar". Para desocupar e liberar a vaga, clique em "Desocupar" e veja a confirmação visual destacada.',
          'Clique em "Confirmar" ou "Desocupar" para atualizar a escala imediatamente.'
        ]
      },
      {
        title: 'Como Publicar um Comunicado a Partir do Mapa de Leitos',
        steps: [
          'No card do paciente na escala, clique no botão "Comunicado".',
          'O modal abrirá já pré-preenchido e vinculado com o nome do paciente em caixa alta, salão e turno.',
          'Selecione a categoria clínica, digite a ocorrência e clique em "Publicar".'
        ]
      },
      {
        title: 'Como Agendar uma Cirurgia e Publicar no Mural',
        steps: [
          'No topo do Nex-Ai.ASSIST, clique na aba "Cirurgias".',
          'Escolha o modo de visualização desejado: Semana, Mês, Dia ou Compacto.',
          'Clique no botão "Cirurgia", selecione o paciente, procedimento, cirurgião, horário e observações.',
          'Mantenha ativada a opção "Publicar no Mural" e clique em "Salvar". O agendamento constará imediatamente na agenda e no mural.'
        ]
      },
      {
        title: 'Como Imprimir o Mapa Cirúrgico ou Bloquear Feriado',
        steps: [
          'Na aba "Cirurgias", selecione o período desejado e clique no botão "Imprimir" para gerar a folha em formato A4.',
          'Para marcar dias sem agendamento (feriados ou manutenção do bloco), clique em "Bloquear" no cabeçalho do dia e confirme a justificativa.'
        ]
      },
      {
        title: 'Como Funciona a Ingestão de E-mails do Titan no Mural',
        steps: [
          'Os comunicados enviados para o e-mail corporativo integracao@dialize.com.br são monitorados continuamente na nuvem a cada 5 minutos pelo Cloud Scheduler do Firebase.',
          'O sistema higieniza o conteúdo, detecta automaticamente o nome do paciente, salão, turno e categoriza a urgência clínica.',
          'A publicação entra diretamente no Mural com a indicação de origem Titan e fica disponível em tempo real para a equipe assistencial.',
          'Caso deseje pausar ou reativar esse recebimento, o gestor pode alternar o status diretamente em Configurações > E-mail.'
        ]
      },
      {
        title: 'Como Configurar o Encaminhamento de Comunicados por E-mail',
        steps: [
          'Acesse o módulo Nex-Ai.CONFIG e abra a aba E-mail.',
          'Localize a seção "Mural Assistencial (.ASSIST)" e ative a opção "Encaminhar Comunicados".',
          'No campo "Destinatário", informe o endereço de e-mail (ou múltiplos separados por vírgula) que deve receber as cópias.',
          'Utilize o botão "Testar" para validar a entrega imediata e clique em "Salvar". Cada novo post publicado no mural será disparado automaticamente na nuvem.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Por que alguns e-mails importados apareciam com códigos HTML e como isso foi resolvido?',
        resposta: 'E-mails enviados por clientes de webmail (como Titan, Outlook ou celular) utilizam formatação interna com tags HTML e entidades (&nbsp;). O sistema implementa um conversor inteligente em 3 camadas que limpa essas marcações e converte a mensagem em texto puro legível, preservando as quebras de linha e dados clínicos.'
      },
      {
        pergunta: 'A importação de e-mails para o Mural precisa de algum computador ligado?',
        resposta: 'Não. A sincronização executa de forma 100% autônoma na nuvem do Google Cloud / Firebase (Cloud Scheduler a cada 5 minutos), lendo a caixa integracao@dialize.com.br mesmo com todos os computadores da clínica desligados.'
      },
      {
        pergunta: 'Por que os comunicados criados no mural não estavam sendo enviados por e-mail?',
        resposta: 'Para os comunicados serem enviados, o campo "Destinatário" em Nex-Ai.CONFIG > E-mail precisa conter ao menos um endereço de e-mail válido. Se o campo estiver em branco, o sistema mantém os comunicados apenas no feed visual.'
      },
      {
        pergunta: 'Como desativo ou ativo a importação automática de e-mails para o Mural?',
        resposta: 'O controle fica centralizado no módulo Nex-Ai.CONFIG, na aba E-mail. Basta alternar o botão "Importar E-mails" para Ativo ou Inativo e clicar em Salvar.'
      },
      {
        pergunta: 'As alterações de acesso e heparina feitas na escala afetam o cadastro do paciente?',
        resposta: 'Sim. Ao salvar uma alteração de acesso vascular, agulha ou heparina diretamente no mapa de leitos da escala, o sistema atualiza automaticamente o cadastro mestre do paciente, refletindo nos módulos de Pacientes, Recepção e Prontuário.'
      },
      {
        pergunta: 'Como saber o consumo total de heparina do turno?',
        resposta: 'Basta observar o card de indicador "Heparina" no topo da escala, que exibe a quantidade de pacientes com heparinização prescrita e o volume total em mL necessário para o turno.'
      },
      {
        pergunta: 'Por que ao trocar para Taguatinga a escala de diálise aparece vazia/zerada?',
        resposta: 'Porque a filial Taguatinga / DF é uma nova unidade sem pacientes legados de Betim. Os novos pacientes e leitos de Taguatinga passarão a aparecer conforme forem admitidos no sistema.'
      },
      {
        pergunta: 'Como funciona a integração entre o Agendamento de Cirurgias e o Mural?',
        resposta: 'Ao confirmar um agendamento na aba Cirurgias, o sistema gera automaticamente um comunicado oficial na categoria "Cirurgias" do Mural com os dados de data, horário, cirurgião, procedimento, hospital e observações.'
      },
      {
        pergunta: 'Como registrar reservas e encaixes de urgência cirúrgica?',
        resposta: 'No formulário de agendamento, utilize o botão rápido "Urgência" ou digite "CDL DE URGENCIA". A linha será destacada visualmente em amarelo na grade com status Urgência.'
      },
      {
        pergunta: 'Como saber o status de manutenção de uma máquina de hemodiálise?',
        resposta: 'Ao lado do número de série no cabeçalho de cada ponto, há uma badge indicando se o equipamento está "Operacional" ou em "Preventiva/Corretiva". Clicando no número de série, abre-se a ficha técnica completa da máquina.'
      },
      {
        pergunta: 'O que indicam as cores das badges de acesso vascular e heparina?',
        resposta: 'Verde (🟢) representa FAV (Fístula com agulha 15, 16 ou 17), Amarelo (🟡) representa CDL, Roxo (🟣) representa Permcath, Vermelho (🔴) indica Uso Único/Isolamento e Azul (💉) exibe a dose prescrita de Heparina.'
      },
      {
        pergunta: 'As alterações na escala e cirurgias são salvas em tempo real?',
        resposta: 'Sim. Qualquer agendamento, remanejamento, alteração de parâmetros ou alocação é sincronizada instantaneamente na base de dados para toda a equipe assistencial.'
      },
      {
        pergunta: 'Qual o período de comunicados exibido por padrão ao abrir o Mural Clínico?',
        resposta: 'Ao entrar no Mural, o sistema aplica automaticamente o filtro padrão de 30 dias para todos os usuários, exibindo os comunicados mais recentes da clínica. É possível alternar para qualquer outro intervalo a qualquer momento no seletor de período.'
      },
      {
        pergunta: 'Como é calculada a numeração dos quadros de resumo no topo das Cirurgias?',
        resposta: 'A contagem dos quadros superiores (Agendadas, Fístulas, Cateteres, Urgências e Realizadas) acompanha dinamicamente o filtro e período ativo na visualização (por padrão, a Semana ativa ao entrar no módulo), assim como os filtros de cirurgião, local ou situação.'
      }
    ]
  },

  maintenance: {
    id: 'maintenance',
    name: 'Manutenção, Engenharia & T.I.',
    subtitle: 'Nex-Ai.SERVICE — Engenharia, T.I. & SLA',
    color: '#0891b2',
    recursos: [
      {
        title: 'Notificações SMTP Automáticas & Conversa no Chamado',
        desc: 'Disparo real via SMTP configurado no .CONFIG em toda abertura, edição, mudança de status, resposta da T.I., resposta do solicitante e alerta automático de SLA (75% do prazo e vencido). Todos os chamados (em tabela, cards, Kanban e portal /ti) são clicáveis para acompanhar o histórico completo, colar prints com Ctrl+V, anexar imagens e reabrir em até 48h após a resolução.'
      },
      {
        title: 'Chamados vs. Tarefas Internas de T.I.',
        desc: 'Separação estrutural entre chamados abertos por colaboradores/setores da clínica e tarefas internas proativas da equipe de T.I. (manutenções de servidores, atualizações de antivírus, organização de cabos e backups), sem disparar e-mails de notificação a terceiros.'
      },
      {
        title: 'Quadro Kanban Ágil de T.I.',
        desc: 'Visualização dinâmica em colunas por estágio de atendimento (Pendente, Em Andamento, Aguardando e Concluído) com movimentação rápida de status em 1 clique e badges visuais por categoria e prioridade.'
      },
      {
        title: 'Ronda Diária Matinal de T.I.',
        desc: 'Rotina preventiva padronizada para conferência diária no início do expediente: links de internet (principal e contingência), temperatura do CPD, rotina de backups, impressoras térmicas Zebra, leitores de código de barras e nobreaks, com histórico rastreável.'
      },
      {
        title: 'Inventário de Ativos de T.I. com QR Code',
        desc: 'Gestão completa do parque tecnológico (desktops, notebooks, servidores, switches e impressoras) com código patrimonial, IP, setor, responsável e emissão de etiquetas técnicas com QR Code para identificação física imediata.'
      },
      {
        title: 'Base de Conhecimento & Procedimentos (Wiki T.I.)',
        desc: 'Acervo técnico com Procedimentos Operacionais Padrão (POPs) detalhados para atendimento ágil: calibração de impressoras térmicas Zebra, comutação de link 4G de contingência, reset de leitor de código de barras e importação de certificados digitais A1.'
      },
      {
        title: 'Indicador de Atuação Proativa',
        desc: 'KPI executivo em tempo real que calcula o percentual de tarefas preventivas/internas da equipe de T.I. frente ao total de ordens, estimulando a prevenção antes da ocorrência de incidentes críticos.'
      },
      {
        title: 'Etiqueta Patrimonial & QR Code em Folha Única',
        desc: 'Geração de QR Code em alta definição e etiqueta patrimonial compacta calibrada com CSS anti-overflow para caber estritamente em 1 folha física de papel ou impressora térmica, sem quebras para a segunda página.'
      },
      {
        title: 'Portal Público de Chamados por Escaneamento',
        desc: 'Página mobile-first acessível sem login no salão. Ao apontar a câmera do celular para a etiqueta da máquina, o colaborador visualiza os dados do ativo e abre o chamado em segundos.'
      },
      {
        title: 'Central de Chamados de T.I. (Helpdesk)',
        desc: 'Abertura, acompanhamento e triagem de solicitações técnicas para computadores, sistemas, conectividade de rede, impressoras e acessos.'
      },
      {
        title: 'Painel Executivo de SLA em Tempo Real',
        desc: 'Controle dinâmico de prazos limites por prioridade (Crítico 2h, Alta 8h, Média 24h e Baixa 48h) com semáforo visual de conformidade e contagem regressiva.'
      },
      {
        title: 'Prontuário de Ativos & Equipamentos Biomédicos',
        desc: 'Cadastro completo de máquinas de hemodiálise, osmose reversa, geradores e bombas, com marca, modelo, série, setor físico e status operacional em tempo real.'
      },
      {
        title: 'Cronograma Preventivo Automatizado',
        desc: 'Monitoramento contínuo de vencimentos de preventivas e calibrações por periodicidade em dias, com alertas visuais de atraso e agendamento de OS em 1 clique.'
      },
      {
        title: 'Histórico & Interações na Linha do Tempo',
        desc: 'Registro cronológico rastreável de todas as mensagens, diagnósticos técnicos, trocas de status, custos de mão de obra e réplicas entre solicitante e técnico.'
      },
      {
        title: 'Impressão de Etiquetas & Prontuário Técnico em PDF',
        desc: 'Emissão de etiquetas patrimoniais prontas para impressão física e espelho técnico formatado em A4 com laudos e campos de assinatura.'
      },
      {
        title: 'Central de Relatórios Especializados & Exportação Excel/PDF',
        desc: '12 relatórios com censo de ativos, cronograma de preventivas, calibrações, extratos de OS, custos de peças e chamados de T.I. com exportação em PDF e planilhas Excel.'
      },
      {
        title: 'Conclusão Rápida de Chamados (Fast-Close)',
        desc: 'Ação ágil em 1 clique diretamente na tabela de ordens de serviço para encerramento de chamados com registro instantâneo do laudo e liberação imediata do ativo.'
      },
      {
        title: 'Impressão em Lote de Etiquetas com QR Code',
        desc: 'Geração automatizada de folha A4 com grade de etiquetas com QR Code para todos os equipamentos do setor, otimizando a rotulagem física em massa.'
      },
      {
        title: '3 Formas de Visualização (Compacta, Normal e Cards)',
        desc: 'Alternância ágil entre modo Compacto (alta densidade para máxima produtividade), Normal (detalhado com badges e espaçamento padrão) e Cards (grade responsiva de crachás técnicos) nas abas Ordens e Equipamentos.'
      },
      {
        title: 'Exclusão Segura de Equipamentos',
        desc: 'Opção de exclusão permanente para qualquer equipamento do parque tecnológico com diálogo de confirmação protetiva, disponível tanto na listagem quanto no formulário de edição.'
      },
      {
        title: 'Ordenação Automática em Todas as Colunas',
        desc: 'Classificação instantânea crescente e decrescente com um único clique no cabeçalho de qualquer coluna em todas as tabelas do módulo (Ordens, Equipamentos, Calendário e T.I.).'
      },
      {
        title: 'CRUD Completo de Chamados e Tarefas de T.I.',
        desc: 'Controle integral com criação, visualização, edição completa de campos e exclusão definitiva com confirmação de segurança para ordens de serviço e tarefas internas da equipe técnica.'
      },
      {
        title: 'Cobrança de Agilidade & Alertas em Tempo Real',
        desc: 'Recurso dedicado para o solicitante cobrar agilidade com motivos predefinidos (Setor Parado, Prazo Excedido, Impacto Assistencial ou Impressão Travada), badge pulsante de urgência, filtro rápido e respostas prontas dos técnicos.'
      },
      {
        title: '4 Modelos Oficiais de Checklist Preventivo DIALIZE',
        desc: 'Checklists digitais estruturados para Máquinas de Hemodiálise Nipro (30 itens, ciclo anual 365 dias), Reprocessadora de Capilar SAUBERN (23 itens, ciclo semestral 180 dias), Osmose Reversa Fixa STDAH (34 itens, ciclo mensal 30 dias com foto obrigatória) e Osmose Reversa Portátil (14 itens, ciclo mensal 30 dias com foto obrigatória).'
      },
      {
        title: 'Trava de Evidência Fotográfica nas Osmoses',
        desc: 'Para Osmoses Reversas Fixa e Portátil, o sistema exige o anexo de pelo menos 1 foto (câmera/galeria enviada ao Firebase Storage) para salvar o checklist e bloqueia o encerramento de OS Preventivas sem foto comprovada.'
      },
      {
        title: 'Abertura Automática Mensal de OS Preventivas',
        desc: 'Agendamento mensal em nuvem (todo dia 1º às 07h) que abre automaticamente as OS Preventivas de Osmoses (mensal), Reprocessadoras SAUBERN (semestral no vencimento) e Máquinas Nipro (escala anual distribuída em ~8 a 9 OS/mês), além de botão manual "Gerar Lote" no Cronograma.'
      },
      {
        title: 'Bloqueio Automático & Assinatura Digital em Tela',
        desc: 'Ao finalizar um checklist com resultado "Não liberado", o ativo passa automaticamente para status "Em Manutenção" e dispara alerta por e-mail para Enfermagem, SESMT e Manutenção/T.I.; inclui assinatura touch/mouse do Técnico e Responsável exportada no PDF A4.'
      },
      {
        title: 'Portal Público de T.I. (/ti) com Login por E-mail & QR Code de Ativos',
        desc: 'Portal corporativo responsivo para PC e celular (https://nexa-index.web.app/ti, acesso apenas por e-mail sem senha), com painel unificado de abertura e chamados abertos/em cópia, 9 categorias, campo opcional Gestor, vínculo automático por QR Code (/ti?ativo=PAT-001) e avaliação CSAT 1–5 estrelas (/ti?avaliar=...).'
      },
      {
        title: 'Ronda Diária com Abertura Automática de Chamado Crítico',
        desc: 'Qualquer item marcado como "Falha" na Ronda Diária abre automaticamente um chamado Crítico (SLA 2h) e dispara alerta urgente por e-mail para a equipe de T.I.'
      },
      {
        title: 'Controle de Licenças, Certificados & Vencimentos (30d/7d)',
        desc: 'Gestão de Certificados A1/A3, licenças de software, domínios e garantias (it_licenses) com alerta automático diário às 08:00 BRT em 30 dias, 7 dias e vencidos, além de botão manual Alertar.'
      },
      {
        title: 'Wiki em Nuvem com Deflexão de Chamados',
        desc: 'Procedimentos editáveis em nuvem (it_wiki_articles) sugeridos automaticamente no portal /ti enquanto o colaborador digita o problema, contabilizando resoluções imediatas (it_wiki_deflections).'
      },
      {
        title: 'Equipamento Vilão, CSAT & Relatório Executivo Mensal',
        desc: 'Vínculo de chamados aos ativos com badge Vilão (≥ 3 chamados) e custo acumulado, avaliação CSAT de 1 a 5 estrelas por e-mail ao resolver e exportação mensal em Excel (.xlsx) e PDF A4.'
      }
    ],
    tutorial: [
      {
        title: 'Como Alternar entre as 3 Formas de Visualização',
        steps: [
          'No topo das abas "Ordens" ou "Equipamentos", localize o seletor de visualização na barra de ferramentas.',
          'Clique em "Compacta" para exibir tabelas de alta densidade com mais de 25 linhas por tela.',
          'Clique em "Normal" para visualização com espaçamento padrão e badges legíveis.',
          'Clique em "Cards" para alternar para a grade responsiva de cartões visuais com atalhos diretos.'
        ]
      },
      {
        title: 'Como Excluir um Equipamento do Sistema',
        steps: [
          'Na aba "Equipamentos", localize a máquina ou dispositivo que deseja remover.',
          'Clique no botão de lixeira (Excluir) na linha da tabela ou no rodapé do card, ou abra a edição do equipamento e clique no botão vermelho "Excluir".',
          'Confirme a exclusão no diálogo de segurança. O ativo será removido imediatamente do cadastro.'
        ]
      },
      {
        title: 'Como Ordenar Registros Clicando nas Colunas',
        steps: [
          'Em qualquer tabela do módulo (Ordens, Equipamentos, Calendário ou Chamados T.I.), clique diretamente sobre o título da coluna desejada (ex: Código, Nome, Setor, Status, Data).',
          'O sistema exibirá a seta indicativa e ordenará os registros em ordem ascendente. Clique novamente na coluna para inverter para decrescente.'
        ]
      },
      {
        title: 'Como Imprimir a Etiqueta com QR Code para o Equipamento',
        steps: [
          'Acesse a aba "Equipamentos" no módulo de Manutenção.',
          'Localize a máquina desejada (ex: Máquina de Hemodiálise Fresenius 4008S).',
          'Clique no botão "QR" no card ou na linha do equipamento.',
          'No modal que se abrir, clique em "Imprimir Etiqueta" para enviar à impressora térmica ou padrão.',
          'Cole a etiqueta impressa em local visível na carcaça do equipamento.'
        ]
      },
      {
        title: 'Como Abrir um Chamado Escaneando o QR Code pelo Smartphone',
        steps: [
          'Aponte a câmera do celular para o QR Code colado na máquina.',
          'Toque na notificação do navegador para abrir o Portal do Nex-Ai CLINIC (não exige login).',
          'Confira os dados do ativo (Patrimônio, Modelo e Setor) exibidos na tela.',
          'Preencha seu Nome, Contato (WhatsApp/E-mail), Prioridade e Descreva o defeito apresentado.',
          'Toque em "Enviar Chamado". O protocolo será gerado na hora e a O.S. entrará imediatamente na lista da manutenção.'
        ]
      },
      {
        title: 'Como Abrir um Chamado de T.I. no Painel',
        steps: [
          'Acesse o módulo "Manutenção" e clique na aba "Chamados T.I." (ou "Meus Chamados T.I.").',
          'Clique no botão "+ Novo Chamado".',
          'Selecione a Categoria (ex: Hardware, Rede, Impressoras), a Subcategoria e o Setor onde o problema está ocorrendo.',
          'Escolha o nível de Prioridade (verifique a descrição do prazo SLA correspondente).',
          'Informe o Título e descreva detalhadamente a falha ou mensagem de erro observada.',
          'Clique em "Abrir Chamado". O sistema gerará o código sequencial e iniciará a contagem do SLA.'
        ]
      },
      {
        title: 'Como Executar o Atendimento Técnico e Lançar Laudo',
        steps: [
          'Na aba "Ordens de Serviço" ou "Chamados T.I.", localize o chamado e clique em "Atender".',
          'Altere o Status para "Em Diagnóstico" ou "Em Execução" e preencha o Técnico Responsável.',
          'Caso haja custos, informe o valor de mão de obra e peças.',
          'Insira o Laudo Técnico detalhando a intervenção realizada.',
          'Marque o envio de notificação por e-mail para manter o solicitante atualizado e altere o status para "Concluída".'
        ]
      },
      {
        title: 'Como Monitorar o Cronograma Preventivo',
        steps: [
          'Acesse a aba "Cronograma" no painel de Manutenção.',
          'Analise os equipamentos com status vermelho "ATRASADA!" para priorizar a revisão.',
          'Clique no botão "Agendar" na linha do equipamento para abrir a Ordem de Serviço Preventiva pré-preenchida.'
        ]
      },
      {
        title: 'Como Gerenciar Chamados e Tarefas Internas no Kanban de T.I.',
        steps: [
          'Na aba "Chamados T.I.", utilize os filtros de visualização no topo para alternar entre "Tabela", "Cards" e "Kanban".',
          'Utilize as pílulas de origem ("Todos", "Chamados" e "Tarefas Internas") para separar solicitações externas de rotinas próprias da equipe de T.I.',
          'Para criar uma rotina interna preventiva, clique no botão roxo "+ Tarefa T.I.", defina o tipo (Servidor, Backup, Rede, Antivírus, Infra) e salve.',
          'No modo Kanban, altere o status das tarefas em 1 clique utilizando os botões de ação rápida nos cards.'
        ]
      },
      {
        title: 'Como Executar a Ronda Diária Matinal de T.I.',
        steps: [
          'No topo da aba de T.I., clique no botão "Ronda Diária".',
          'Preencha o nome do técnico responsável pelo turno matinal.',
          'Marque cada item verificado: Link Principal (Fibra), Link Contingência (4G), Temperatura CPD (18-22°C), Backups diários, Impressoras Zebra de etiquetas, Scanners e Nobreaks.',
          'Se houver alguma irregularidade, desmarque o item e descreva as observações.',
          'Clique em "Salvar Ronda". O registro será gravado no histórico de auditoria com data e hora.'
        ]
      },
      {
        title: 'Como Gerenciar Ativos de T.I. e Imprimir Etiquetas com QR Code',
        steps: [
          'Clique no botão "Inventário" na aba de T.I.',
          'Cadastre os novos ativos preenchendo Código Patrimonial, Descrição, Categoria, IP de rede, Setor e Responsável.',
          'Clique no ícone de impressora no ativo para gerar a etiqueta patrimonial padronizada com QR Code de alta resolução.',
          'Clique em "Imprimir" para enviar à impressora térmica ou padrão.'
        ]
      },
      {
        title: 'Como Consultar a Wiki Técnica de T.I.',
        steps: [
          'Clique no botão "Wiki" na aba de T.I.',
          'Pesquise pelo procedimento desejado (ex: Zebra, 4G, Leitor, Certificado).',
          'Filtre pelas categorias "Hardware", "Redes", "Sistemas" ou "Segurança".',
          'Abra o artigo para seguir os passos técnicos do Procedimento Operacional Padrão.'
        ]
      },
      {
        title: 'Como Cobrar Agilidade de um Chamado de T.I.',
        steps: [
          'Na aba "Chamados T.I." (ou "Meus Chamados T.I."), localize a demanda aberta que necessita de atendimento prioritário.',
          'Clique no botão com ícone de raio ("Cobrar") na tabela, no card ou no cabeçalho do chamado.',
          'Selecione um motivo rápido (Setor Parado, Prazo Excedido, Impacto Assistencial ou Impressão Travada) e preencha observações complementares.',
          'Clique em "Cobrar Agilidade". O chamado receberá um badge dourado de cobrança ativa na tabela e no Kanban, notificando a equipe técnica em tempo real.'
        ]
      },
      {
        title: 'Como Editar ou Excluir Chamados e Tarefas de T.I.',
        steps: [
          'Localize a demanda na tabela, no modo Cards ou no quadro Kanban.',
          'Para editar, clique no botão azul ("Editar"), ajuste título, categoria, setor, prioridade ou técnico responsável e salve as alterações.',
          'Para excluir definitivamente, clique no botão vermelho ("Excluir") e confirme no diálogo de segurança. O chamado e seu histórico serão removidos permanentemente.'
        ]
      },
      {
        title: 'Como Preencher Checklists Preventivos e Anexar Fotos',
        steps: [
          'Na aba "Ordens" (em uma OS Preventiva), na aba "Cronograma" ou na nova aba "Checklists", clique em "Checklist" ou "Iniciar".',
          'Marque cada verificação como Conforme (C), Não conforme (NC) ou Não aplicável (NA, quando permitido) e registre medições/observações.',
          'Para Osmose Reversa Fixa e Osmose Reversa Portátil, clique em "Anexar" na seção Fotos (campo obrigatório).',
          'Selecione o Resultado ("Liberado" ou "Não liberado"), colha as assinaturas digitais na tela (Técnico e Responsável) e clique em "Salvar".',
          'Use "Imprimir" para emitir o laudo A4 oficial DIALIZE completo com todas as marcações, fotos e assinaturas.'
        ]
      },
      {
        title: 'Como Compartilhar e Usar o Portal Público de T.I. (/ti)',
        steps: [
          'Na aba "T.I.", clique no botão "Link" para visualizar o endereço https://nexa-index.web.app/ti e o QR Code.',
          'Clique em "Copiar", "WhatsApp" ou "Imprimir" (cartaz A4 pronto para colar nos setores).',
          'No celular ou PC, o colaborador informa o próprio E-mail (login sem senha) para abrir novos chamados e ver imediatamente todos os seus chamados ou aqueles em que está como Gestor.',
          'Escolha Setor, opcionalmente o e-mail do Gestor (cópia automática), uma das 9 Categorias, Urgência e a Descrição, depois clique em "Enviar".'
        ]
      },
      {
        title: 'Como Gerenciar Licenças, Certificados e Relatórios Executivos de T.I.',
        steps: [
          'Clique em "Licenças" para cadastrar Certificados A1/A3, licenças, domínios e garantias com data de vencimento e e-mail de alerta.',
          'O sistema dispara e-mails automaticamente às 08:00 BRT quando faltar 30 dias, 7 dias ou estiver vencido; use "Alertar" para disparo imediato.',
          'Clique em "Relatórios", escolha o mês e exporte o resumo executivo (SLA, TMR, CSAT, deflexões, setores, categorias e ativos críticos) em Excel ou PDF.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como acesso meus chamados de T.I. em /ti?',
        resposta: 'Acesse https://nexa-index.web.app/ti e entre usando apenas o seu e-mail (sem senha). Ao entrar, o portal exibe automaticamente os chamados abertos por você e os que têm você como Gestor, além do formulário para abrir novos.'
      },
      {
        pergunta: 'O que acontece quando marco um item como Falha na Ronda Diária de T.I.?',
        resposta: 'Ao salvar a ronda, o sistema abre automaticamente um chamado Crítico (SLA 2h) para cada item com Falha e dispara um alerta urgente por e-mail para a equipe de T.I.'
      },
      {
        pergunta: 'Por que o sistema não deixa concluir uma OS Preventiva de Osmose sem foto?',
        resposta: 'Por determinação técnica da Engenharia Clínica, as prevenções mensais das Osmoses Reversas (Fixa e Portátil) exigem comprovação fotográfica obrigatória. Preencha o Checklist anexando pelo menos 1 foto para liberar o salvamento e o encerramento automático da OS.'
      },
      {
        pergunta: 'O que acontece quando o checklist é salvo como "Não liberado"?',
        resposta: 'O equipamento é automaticamente bloqueado para o status "Em Manutenção" no inventário e um alerta por e-mail é enviado imediatamente para a coordenação de Enfermagem, SESMT e equipe técnica com os itens não conformes.'
      },
      {
        pergunta: 'Qual a diferença entre um Chamado e uma Tarefa Interna de T.I.?',
        resposta: 'Chamados são solicitações de suporte abertas por colaboradores dos setores da clínica que notificam o solicitante e geram acompanhamento de SLA individual. Tarefas Internas são ações proativas da própria equipe técnica (manutenção de switches, rotina de backup, organização de racks, etc.) que não geram e-mails externos e pontuam no indicador de proatividade.'
      },
      {
        pergunta: 'O que indica a métrica de Atuação Proativa no painel de SLA?',
        resposta: 'O card "Atuação Proativa" calcula a porcentagem de tarefas internas e preventivas de T.I. em relação ao total de ordens registradas. Um percentual elevado indica que o time atua de forma preventiva antes que os problemas se tornem paradas críticas para os usuários.'
      },
      {
        pergunta: 'O que é conferido na Ronda Diária Matinal de T.I.?',
        resposta: 'A ronda matinal verifica 7 itens críticos da clínica: conectividade de links de internet, temperatura do CPD (18-22°C), integridade dos backups em nuvem e locais, calibração e fita das impressoras Zebra do salão/farmácia, leitores de código de barras e autonomia de baterias dos nobreaks.'
      },
      {
        pergunta: 'As etiquetas de Ativos de T.I. possuem QR Code?',
        resposta: 'Sim. Cada ativo cadastrado no Inventário de T.I. possui código patrimonial único e QR Code gerado instantaneamente no modal de impressão, facilitando a identificação rápida e conferência física em campo.'
      },
      {
        pergunta: 'A equipe de Enfermagem pode abrir chamados de T.I. diretamente?',
        resposta: 'Sim. O setor "Enfermagem" está totalmente integrado na seleção de setores ao abrir chamados. Todos os chamados gerados são sincronizados em nuvem no Firestore em tempo real, ficando instantaneamente visíveis na tela do solicitante, da equipe de T.I. e da gerência/administração.'
      },
      {
        pergunta: 'Qualquer equipamento pode ser excluído do sistema?',
        resposta: 'Sim. Usuários autorizados (engenheiros clínicos, técnicos e administradores) podem excluir qualquer equipamento obsoleto, alienado ou cadastrado indevidamente, tanto pela listagem (botão lixeira) quanto dentro do modal de edição.'
      },
      {
        pergunta: 'A ordenação por colunas afeta também a visualização em Cards?',
        resposta: 'Sim. A ordenação selecionada ao clicar nas colunas é mantida e reflete perfeitamente caso você alterne para o modo de exibição em Cards ou Compacta.'
      },
      {
        pergunta: 'É necessário fazer login para abrir um chamado pelo QR Code?',
        resposta: 'Não. O portal de chamado por QR Code foi projetado com acesso público e responsivo para permitir que médicos, enfermeiros e técnicos de enfermagem relatem falhas instantaneamente pelo celular sem barreiras de autenticação.'
      },
      {
        pergunta: 'O chamado aberto pelo QR Code atualiza o status da máquina no salão?',
        resposta: 'Sim. Se o chamado for aberto com prioridade Alta ou Crítica, o sistema altera de imediato a situação do equipamento para "Em Manutenção", sinalizando visualmente a toda a clínica que o ativo está indisponível.'
      },
      {
        pergunta: 'Como testar a página de chamado sem um smartphone em mãos?',
        resposta: 'Basta abrir a Tag QR no módulo de Equipamentos e clicar no botão "Testar Chamado" ou "Copiar Link". A página pública do ativo se abrirá em uma nova aba para conferência.'
      },
      {
        pergunta: 'Quais são as metas de tempo de cada nível de SLA?',
        resposta: 'Crítico: meta de 2 horas (parada de salão/servidor/PEP). Alta: meta de 8 horas (impacto setorial ou impressoras de prescrição). Média: meta de 24 horas (solicitações e problemas rotineiros). Baixa: meta de 48 horas (dúvidas, melhorias e novos acessos).'
      },
      {
        pergunta: 'Como gerar o prontuário técnico completo de uma máquina em PDF?',
        resposta: 'Na aba "Equipamentos", clique no botão "Histórico" da máquina e, em seguida, clique em "Gerar PDF" no topo do modal para imprimir o prontuário rastreável com todas as manutenções já executadas.'
      },
      {
        pergunta: 'A impressão das etiquetas e do QR Code cabe em uma única folha?',
        resposta: 'Sim. O sistema foi calibrado com regras CSS rígidas (@page e page-break-after: avoid) e dimensões compactas (card de 300px e QR Code de 125px), garantindo que tanto a etiqueta individual quanto a grade de etiquetas em lote sejam impressas estritamente em uma única folha física, sem quebras para a segunda página.'
      },
      {
        pergunta: 'Como funciona a Cobrança de Agilidade em chamados de T.I.?',
        resposta: 'A Cobrança de Agilidade é um canal direto para momentos em que o setor está travado aguardando solução técnica. Ao cobrar, o chamado recebe um badge dourado de urgência, é computado no filtro "Cobrados" e notifica a equipe de T.I. com o motivo selecionado, permitindo que os técnicos enviem respostas rápidas de status.'
      },
      {
        pergunta: 'Quem pode editar ou excluir chamados e tarefas de T.I.?',
        resposta: 'Técnicos de T.I., engenheiros clínicos e administradores possuem permissão completa para editar e excluir qualquer demanda. Além disso, o colaborador que abriu o chamado pode editar seus dados ou excluí-lo caso o problema tenha sido resolvido por outros meios.'
      }
    ]
  },

  apac: {
    id: 'apac',
    name: 'APACs & Faturamento',
    subtitle: 'Nex-Ai.APAC — Regulação SUS & Faturamento',
    color: '#ef4444',
    recursos: [
      { title: 'Gestão de Guias APAC', desc: 'Controle de validade de laudos de diálise, autorizações SUS e auditoria de glosas.' }
    ],
    tutorial: [
      { title: 'Faturamento de Guias', steps: ['Consulte os manuais de faturamento SUS/BPA da unidade.'] }
    ],
    duvidas: [
      { pergunta: 'Manual em finalização', resposta: 'Rotinas de faturamento em processo de documentação.' }
    ]
  },

  quality: {
    id: 'quality',
    name: 'Gestão da Qualidade & BI',
    subtitle: 'Nex-Ai.INDEX — Indicadores & Governança',
    color: '#3b82f6',
    recursos: [
      {
        title: 'Navegação em Abas Integradas',
        desc: 'Acesso rápido e limpo entre Dashboard Executivo, Lançamento de Dados, Painel Admin e Central de Relatórios diretamente no módulo.'
      },
      {
        title: 'Cards KPI Executivos Interativos',
        desc: 'Métricas de Conformidade Global, Total de Indicadores, Indicadores Conformes, Desvios da Meta, Registrados no Período e Setores Ativos, com filtragem instantânea ao clicar em qualquer card.'
      },
      {
        title: 'Painel de Desempenho por Setor',
        desc: 'Visão comparativa de todos os setores hospitalares com taxa de conformidade percentual, contagem de conformes/desvios e filtro direto com 1 clique.'
      },
      {
        title: 'Painel de Desvios Críticos',
        desc: 'Lista em tempo real dos indicadores que não atingiram a meta no período selecionado, facilitando planos de ação imediatos da equipe de qualidade.'
      },
      {
        title: 'Gráficos Consolidados Recharts',
        desc: 'Visualização gerencial com gráfico de barras horizontais de conformidade por setor e gráfico em rosca de status das metas com paleta visual sofisticada.'
      },
      {
        title: 'Modos de Visualização nos Indicadores',
        desc: 'Alternância instantânea entre gráfico de linha de tendência, gráfico de barras, gráfico em degrau (step) e tabela cronológica de valores.'
      },
      {
        title: 'Análise Completa (Deep Dive Modal)',
        desc: 'Modal com diagnóstico de conformidade, histórico completo de medições, linha de referência de meta, variação percentual e impressão timbrada com suporte a paisagem e retrato.'
      },
      {
        title: 'Lançamento Manual e Importação em Lote',
        desc: 'Formulário ágil de digitação de valores por mês/ano e importador de planilhas CSV/Excel com mapeamento automático de colunas.'
      },
      {
        title: 'Governança & Parâmetros Hospitalares',
        desc: 'Aba administrativa para cadastro de profissionais (RBAC), criação e edição de indicadores, ajuste de metas e configuração de setores, turnos, salões e acessos vasculares.'
      },
      {
        title: 'Sincronização Dinâmica com Módulo Multidisciplinar',
        desc: 'Alimentação automatizada em tempo real dos indicadores clínicos de Fisioterapia: os dados preenchidos na aba Fisioterapia do módulo .MULTI geram imediatamente as séries históricas de sessões, aderência, queixas de dor e capacidade funcional no BI sem necessidade de digitação repetida.'
      },
      {
        title: 'Indicadores das Comissões & CCIH (.COMMISSIONS -> .INDEX)',
        desc: 'Integração nativa dos 5 indicadores oficiais da Comissão (Taxa de Infecção do Acesso Vascular, Hospitalização Clínica em HD, Percentual em Diálise Peritoneal, CDL > 3 Meses e Adequação Kt/V ≥ 1,2), com importação completa de numerador/denominador, Análises Críticas mensais e geração automática de novas competências a partir dos registros de .COMMISSIONS.'
      }
    ],
    tutorial: [
      {
        title: 'Como Filtrar o Dashboard Usando os Cards do Topo',
        steps: [
          'No topo do Dashboard, observe os cards de métricas executivas.',
          'Clique no card "Conformes" para exibir apenas os indicadores que atingiram a meta.',
          'Clique no card "Desvios" para isolar os indicadores que necessitam de intervenção corretiva.',
          'Clique no card "Registrados" para verificar quais indicadores possuem dados lançados no período.',
          'Para retornar à visualização completa, clique no card "Total" ou no botão "Limpar Filtro".'
        ]
      },
      {
        title: 'Como Analisar o Desempenho de um Setor Específico',
        steps: [
          'No painel "Desempenho por Setor", localize o setor desejado (ex: Hemodiálise, SESMT, Enfermagem).',
          'Clique no cartão do setor para filtrar todos os indicadores do dashboard para aquela especialidade.',
          'Você também pode utilizar o seletor suspenso "Setor" ou a barra de pesquisa rápida para localizar indicadores pelo nome ou fórmula.'
        ]
      },
      {
        title: 'Como Abrir a Análise Detalhada (Deep Dive) de um Indicador',
        steps: [
          'No card do indicador desejado, clique no botão "Análise Completa" no canto inferior direito.',
          'O modal exibirá o gráfico de evolução histórica com a linha de meta destacada em vermelho, a taxa média de cumprimento e a tabela de todas as medições.',
          'Para gerar uma via física ou PDF para auditoria, clique em "Imprimir" ou "Paisagem".'
        ]
      },
      {
        title: 'Como Lançar Dados Manuais de um Indicador',
        steps: [
          'Acesse a aba "Lançamento" no topo do módulo BI.',
          'Mantenha a opção "Manual" selecionada.',
          'Escolha o Setor e o Indicador correspondente.',
          'Informe o Valor apurado e selecione o Período (mês/ano).',
          'Clique em "Salvar". O indicador no Dashboard será atualizado instantaneamente.'
        ]
      },
      {
        title: 'Como Cadastrar ou Ajustar a Meta de um Indicador no Painel Admin',
        steps: [
          'Acesse a aba "Admin" no topo do módulo BI.',
          'Clique na sub-aba "Indicadores".',
          'Para criar um novo, preencha Nome, Fórmula, Setor, Unidade e Meta, e clique em "Criar".',
          'Para editar uma meta existente, localize o indicador na tabela à direita e clique no ícone de lápis (Editar).'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como o sistema identifica se a meta foi atingida quando valores menores são melhores?',
        resposta: 'O Nex-Ai.INDEX conta com lógica de inteligência clínica automatizada (isLowerBetter). Indicadores de desfecho negativo como infecções, mortalidade, glosas, reações transfusionais, internações e acidentes exigem valor igual ou inferior à meta (≤). Indicadores positivos como Kt/V, dias sem acidentes e satisfação exigem valor igual ou superior à meta (≥).'
      },
      {
        pergunta: 'Posso visualizar os indicadores de todos os setores simultaneamente?',
        resposta: 'Sim! Por padrão o seletor de setor vem marcado como "Todos os Setores (Geral)", permitindo que a diretoria e a coordenação de qualidade tenham uma visão 360º de todas as 100 métricas da instituição em um só painel.'
      },
      {
        pergunta: 'Como os indicadores do SESMT são alimentados no BI?',
        resposta: 'Os indicadores do SESMT (Conformidade no Descarte de Resíduos, Conformidade de EPI e Manutenção de Extintores/Hidrantes) são alimentados automaticamente a partir dos checklists diários e vistorias realizadas no módulo SESMT, sem necessidade de digitação manual.'
      },
      {
        pergunta: 'Quem tem acesso à aba Admin do módulo de Qualidade?',
        resposta: 'A aba Admin é restrita a usuários com perfil de Administrador ou Gestor de Qualidade autorizado. Usuários com perfis operacionais ou setoriais visualizam apenas as abas de Dashboard e Lançamento dos setores autorizados em seu perfil RBAC.'
      },
      {
        pergunta: 'O que representa o período selecionado no topo do painel?',
        resposta: 'O filtro de período permite escolher "Mês Atual", "30 Dias", "Mês Anterior" ou "Todos os Períodos". Ao alterar o período, todos os cards KPI, gráficos e tabelas recalculam a conformidade considerando a última medição válida de cada indicador dentro da faixa temporal.'
      }
    ]
  },

  config: {
    id: 'config',
    name: 'Configurações & TI',
    subtitle: 'Nex-Ai.CONFIG — Administração & Acessos',
    color: '#8b5cf6',
    recursos: [
      { title: 'Gestão de Usuários & RBAC', desc: 'Controle de permissões, papéis de acesso e customização de tema.' },
      { title: 'Gestão Centralizada de Almoxarifados', desc: 'Cadastro, edição e controle de almoxarifados, farmácias satélites e locais físicos de guarda de insumos com indicação de responsáveis.' },
      { title: 'Categorias Globais de Produtos', desc: 'Gerenciamento completo das categorias de insumos e despesas utilizadas nos módulos de Estoque, Financeiro e RH.' },
      { title: 'Tempo de Vida das Requisições (TTL)', desc: 'Parametrização do tempo limite (1h padrão, 2h, 4h, 8h/turno, 12h, 24h) para atendimento de materiais antes da liberação automática de saldo reservado.' },
      { title: 'Visibilidade de Abas do SESMT', desc: 'Painel na aba "SESMT" para ativar ou ocultar abas do módulo .SESMT por empresa (Copa e Exames iniciam desativadas por padrão, podendo ser habilitadas a qualquer momento).' },
      { title: 'Modo do Portal da Empresa (/marmitas)', desc: 'Seletor na aba Marca & Config para alternar o Portal da Empresa entre "Bancários" (atualização de conta e PIX pelos colaboradores) e "Marmitas" (liberação de pedidos de refeição).' }
    ],
    tutorial: [
      {
        title: 'Como Cadastrar ou Editar um Almoxarifado',
        steps: [
          'Acesse o módulo Nex-Ai.CONFIG e clique na aba "Almoxarifados".',
          'Para cadastrar, clique no botão "+ Novo Almoxarifado".',
          'Informe o Nome (ex: Almoxarifado Central, Farmácia da Diálise), o Responsável, Status e Descrição.',
          'Clique em "Cadastrar". O novo local estará disponível imediatamente para seleção no catálogo de produtos e transferências.'
        ]
      },
      {
        title: 'Como Cadastrar ou Editar uma Categoria de Produtos',
        steps: [
          'Acesse o módulo Nex-Ai.CONFIG e clique na aba "Categorias".',
          'Clique no botão "+ Nova Categoria".',
          'Digite o Nome da categoria (ex: Dialisadores, Concentrados, Curativo), selecione o Módulo (Estoque, Financeiro, RH) e a Descrição.',
          'Clique em "Cadastrar". Os novos insumos do Estoque poderão ser classificados sob essa categoria.'
        ]
      },
      {
        title: 'Como Configurar o TTL de Requisições',
        steps: [
          'Acesse o módulo de Configurações.',
          'Na seção "Parâmetros do Sistema / Farmácia", localize o campo "Tempo Limite de Requisições (TTL)".',
          'Selecione um dos presets rápidos (1h, 2h, 4h, 8h/Turno, 12h, 24h) ou digite o valor em horas.',
          'Clique em "Salvar Configurações". A regra será aplicada a todas as novas requisições de salão.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Ao criar um novo almoxarifado ou categoria, ele já aparece no módulo de Estoque?',
        resposta: 'Sim! A sincronização é instantânea. O novo almoxarifado já poderá ser selecionado no cadastro de produtos e transferências, e as novas categorias aparecerão no filtro e no modal de edição de produto.'
      },
      { pergunta: 'O que acontece ao alterar o TTL?', resposta: 'O novo limite temporal passa a valer para a verificação contínua de requisições pendentes, recalculando o prazo para que requisições não atendidas expirem.' }
    ]
  },

  assist: {
    id: 'assist',
    name: 'Assistência Clínica',
    subtitle: 'Nex-Ai.ASSIST — Gestão de Enfermagem, Mural & Cirurgias',
    color: '#ec4899',
    recursos: [
      {
        title: 'Mural Assistencial Centralizado',
        desc: 'Feed ágil de comunicados clínicos rápidos para passagem de plantão e alinhamento direto entre enfermagem, médicos, nutrição, psicologia e serviço social.'
      },
      {
        title: 'Mural Temporário para Enfermagem',
        desc: 'Opção de bloqueio temporário gerenciada no NexaCONFIG que restringe a visualização e publicação de novos comunicados exclusivamente para a equipe assistencial de enfermagem.'
      },
      {
        title: 'Encaminhamento de Comunicados por E-mail',
        desc: 'Transmissão automática imediata em segundo plano de qualquer nova postagem do mural para o e-mail de coordenação/gestão cadastrado no sistema, com cópia em HTML responsivo.'
      },
      {
        title: 'Agendamento de Cirurgias Vasculares',
        desc: 'Hub completo para programação cirúrgica de acessos vasculares (confecção e revisão de FAV simples, basílica, PTFE), implantes/retiradas de Permcath, CDL de urgência e exames Duplex.'
      },
      {
        title: 'Painel KPI de Agendamentos',
        desc: 'Métricas em tempo real no topo do módulo exibindo total de agendadas, fístulas (FAV), cateteres (Permcath/CDL), urgências e procedimentos realizados.'
      },
      {
        title: 'Múltiplos Modos de Visualização',
        desc: 'Alternância instantânea entre Semana (com opção de Cards Interativos ou Linhas de Tabela), Mês (visão calendário), Dia (linha do tempo cronológica) e Tabela Compacta de alta densidade.'
      },
      {
        title: 'Bloqueio de Dias e Feriados',
        desc: 'Recurso para sinalizar recessos ou feriados em dias específicos da semana com aviso em destaque, bloqueando agendamentos indevidos.'
      },
      {
        title: 'Grade de Categorias sem Cortes',
        desc: 'Cards responsivos de categorias com contagens em tempo real para Total, Internação, Alta, Intercorrência, Transferência, Nutrição, Psicologia, Serviço Social, Óbito e Geral com nomes 100% visíveis.'
      },
      {
        title: 'Controle de Autoria e Segurança',
        desc: 'Proteção onde apenas o profissional autor do comunicado ou administradores podem editar ou excluir seus respectivos avisos.'
      },
      {
        title: 'Filtro Dinâmico por Período de Data',
        desc: 'Seletor de intervalo temporal (Hoje, Ontem, 7 Dias, 30 Dias, Este Mês ou Personalizado com início e fim) que recalcula automaticamente métricas e comunicados.'
      },
      {
        title: 'Escala de Diálise com Indicadores Unificados',
        desc: 'Visão de 7 indicadores operacionais em linha única (Capacidade, Ocupação, Vagas, Fístulas por calibre, Cateteres CDL/Permcath, Isolamento e Heparina), com mapeamento por box e poltrona.'
      },
      {
        title: 'Central de Relatórios de Escala e Heparina',
        desc: 'Catálogo de relatórios acessível no topo do módulo com 4 novos relatórios: Mapa de Heparina do Turno (com campo de checagem), Censo de Anticoagulação, Mapa Operacional do Posto e Grade Geral Consolidada.'
      },
      {
        title: 'Edição Rápida de Parâmetros de Diálise',
        desc: 'Modal ergonômico para edição ágil no card do paciente: Acesso (FAV, Cateter, Permcath, Prótese), Agulhas (15, 16, 17), Dose de Heparina (com atalhos rápidos de 0,5 a 2,5 ml) e Isolamento.'
      },
      {
        title: 'Consulta Rápida de Exames Laboratoriais no Leito',
        desc: 'Botão "Exames" em cada poltrona/ponto ocupado da escala de diálise com 1 clique, apresentando modal completo com os resultados dos últimos 4 meses, alertas para potássio e fósforo fora da meta, dosagem de adequação Kt/V e evolução comparativa.'
      }
    ],
    tutorial: [
      {
        title: 'Como Agendar um Procedimento Cirúrgico',
        steps: [
          'No painel Nex-Ai.ASSIST, clique na aba "Cirurgias" no topo.',
          'Clique no botão "+ Agendar" no canto superior direito ou no "+ Agendar" do dia desejado.',
          'Selecione a Data e Horário da cirurgia.',
          'Digite o nome do Paciente (ou utilize o botão rápido "Urgência" para vaga reservada de CDL).',
          'Escolha o Procedimento utilizando os atalhos rápidos (FAV Simples, Permcath, Duplex, etc.) ou selecione do catálogo hospitalar.',
          'Informe o Motivo/Indicação, Cirurgião responsável, Anestesista, Local (Hospital/Sala) e Antibiótico profilático.',
          'Mantenha marcada a opção de publicar no Mural se desejar alertar toda a equipe clínica e clique em "Salvar".'
        ]
      },
      {
        title: 'Como Alternar entre Cards e Linhas na Visão Semanal',
        steps: [
          'Acesse a aba "Cirurgias" e certifique-se de estar no modo "Semana".',
          'No canto superior direito, localize o seletor com os botões "Cards" e "Linhas".',
          'Selecione "Cards" para uma visualização moderna com cartões ricos, badges coloridos e ações de 1 clique.',
          'Selecione "Linhas" para exibir uma grade tabular compacta e direta com cabeçalhos padronizados.'
        ]
      },
      {
        title: 'Como Concluir uma Cirurgia com 1 Clique',
        steps: [
          'No card ou linha do agendamento, clique no botão "Concluir".',
          'O status será atualizado imediatamente para "Realizado", com badge verde indicativo e sincronização em tempo real.'
        ]
      },
      {
        title: 'Como Publicar um Comunicado Rápido no Mural',
        steps: [
          'No topo do módulo Nex-Ai.ASSIST, clique no botão "+ Comunicado".',
          'Selecione a Categoria clínica desejada (Internação, Alta, Intercorrência, etc.).',
          'Busque e selecione o paciente para vincular o aviso diretamente ao prontuário.',
          'Defina o Salão, Turno e nível de Urgência.',
          'Digite a mensagem clínica e confira o aviso de encaminhamento por e-mail se ativo.',
          'Clique em "Publicar". O comunicado será exibido no feed e encaminhado por e-mail se a integração estiver ligada.'
        ]
      },
      {
        title: 'Como Emitir os Relatórios de Escala e Heparina',
        steps: [
          'No cabeçalho do módulo Nex-Ai.ASSIST, clique no botão "Relatórios".',
          'No menu lateral, selecione o relatório desejado sob a categoria Escala (Mapa de Heparina, Censo de Anticoagulação, Mapa do Posto ou Grade Geral).',
          'Filtre por Salão, Turno ou Cadência (Seg/Qua/Sex ou Ter/Qui/Sáb) conforme a rotina do plantão.',
          'Clique em "Exportar PDF", "Excel" ou "Imprimir" para gerar o documento hospitalar formatado.'
        ]
      },
      {
        title: 'Como Editar os Parâmetros do Paciente na Escala',
        steps: [
          'Acesse a aba "Escala" e selecione o Salão, Turno e Cadência desejados.',
          'Clique diretamente sobre o card do paciente alocado.',
          'No modal, atualize o tipo de Acesso, Agulha, dose de Heparina (usando os atalhos ou digitando) e marque se houver Isolamento.',
          'Clique em "Salvar". A escala e o prontuário do paciente serão sincronizados instantaneamente.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como funciona o modo temporário exclusivo para a Enfermagem no Mural?',
        resposta: 'Quando ativado no NexaCONFIG, o Mural fica visível e editável exclusivamente para profissionais do setor de Enfermagem (e administradores). Para colaboradores de outros setores, uma tela informativa de bloqueio temporário é apresentada.'
      },
      {
        pergunta: 'O encaminhamento de comunicados por e-mail atrasa o sistema?',
        resposta: 'Não. O disparo do e-mail é feito em segundo plano de forma assíncrona, de modo que o comunicado é gravado e exibido na tela instantaneamente.'
      },
      {
        pergunta: 'Como o agendamento de cirurgias se integra ao Mural Clínico?',
        resposta: 'Ao cadastrar uma nova cirurgia com a caixa "Publicar no Mural" marcada, o sistema gera automaticamente um comunicado assistencial no mural com os detalhes do paciente, cirurgião e procedimento, garantindo que toda a equipe de enfermagem esteja alinhada.'
      },
      {
        pergunta: 'Como bloquear um dia específico para feriado?',
        resposta: 'Na visão semanal ou diária de cirurgias, localize o dia desejado e clique no botão "Bloquear". Digite a justificativa (ex: Feriado Nacional) e confirme. O dia exibirá uma faixa de alerta e impedirá agendamentos até ser desbloqueado.'
      },
      {
        pergunta: 'Quem pode editar ou excluir um comunicado do mural?',
        resposta: 'Por segurança e rastreabilidade clínica, apenas o profissional que redigiu o comunicado (autor) ou usuários com perfil de Administrador têm permissão para editar ou excluir a postagem.'
      },
      {
        pergunta: 'Onde encontro o mapa de heparina e a escala para imprimir no posto de enfermagem?',
        resposta: 'Todos os relatórios operacionais da escala foram consolidados no botão "Relatórios" do topo do módulo Nex-Ai.ASSIST. Lá você encontra o Mapa de Heparina do Turno (com coluna de checagem/visto da enfermagem), Censo de Anticoagulação, Mapa Operacional do Posto e a Grade Geral Consolidada, com suporte a impressão e exportação em PDF ou Excel.'
      }
    ]
  },

  purchasing: {
    id: 'purchasing',
    name: 'Compras & Suprimentos',
    subtitle: 'Nex-Ai.PROCURE — Cotações & Reposição de Estoque',
    color: '#0891b2',
    recursos: [
      {
        title: 'Reposição Inteligente com 4 Saldos',
        desc: 'Matriz visual de decisão de compra com colunas Físico, Reservado, Disponível, Trânsito, Mínimo e Sugestão. O gatilho de compra dispara quando Disponível <= Mínimo, evitando compras desnecessárias ou faltas surpresa.'
      },
      {
        title: 'Detalhamento de Requisições por Salão',
        desc: 'Clique direto no saldo Reservado para inspecionar todas as requisições de enfermagem em aberto (Salão, Solicitante, Paciente, Quantidade e Horário).'
      },
      {
        title: 'Solicitação em Lote com 1 Clique',
        desc: 'Botão para gerar automaticamente solicitações de compra unificadas para todos os insumos em nível crítico sem digitação manual.'
      },
      {
        title: 'Esteira de Solicitações & Alçadas',
        desc: 'Fluxo completo de aprovação em etapas (Solicitado, Gestor de Setor, Diretor Clínico, Cotação e Finalizado).'
      },
      {
        title: 'Sala de Cotações Triplas com IA',
        desc: 'Comparativo lado a lado de 3 orçamentos destacando automaticamente Menor Preço e Entrega Mais Rápida com entrada automatizada no Estoque e no Financeiro.'
      },
      {
        title: 'Catálogo de Fornecedores com Ordenação',
        desc: 'Gestão de empresas distribuidoras com ordenação clicável em todas as colunas (Razão, CNPJ, Contato, Email, Prazo).'
      }
    ],
    tutorial: [
      {
        title: 'Como Tomar Decisões de Compra pela Reposição',
        steps: [
          'Acesse a aba "Reposição" no módulo de Compras.',
          'Analise a tabela com os 4 saldos: Físico, Reservado, Disponível e Trânsito.',
          'Se o saldo Disponível estiver zerado ou abaixo do mínimo, o item é sinalizado em vermelho ou amarelo.',
          'Dê um clique no badge de "Reservado" para abrir o modal com o detalhamento das requisições e salões demandantes.',
          'Clique em "Solicitar" ou utilize "Solicitação em Lote" para iniciar o processo de cotação com a quantidade sugerida calculada.'
        ]
      },
      {
        title: 'Como Comparar Orçamentos e Finalizar a Compra',
        steps: [
          'Acesse a aba "Cotações" e selecione o item aprovado na lista à esquerda.',
          'Preencha os valores e prazos dos Fornecedores A, B e C.',
          'O sistema indicará os vencedores de Melhor Preço e Entrega Mais Rápida.',
          'Clique em "Comprar do A", "B" ou "C" para finalizar. O sistema criará a entrada no Estoque e a despesa no Contas a Pagar.'
        ]
      },
      {
        title: 'Como Ordenar e Filtrar Fornecedores',
        steps: [
          'Acesse a aba "Fornecedores".',
          'Dê um clique no cabeçalho de qualquer coluna (Razão, CNPJ, Contato, Email ou Prazo) para ordenar de forma crescente (A-Z) ou decrescente (Z-A).',
          'Utilize a barra de pesquisa para filtrar rapidamente por nome, CNPJ ou representante.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Por que o sistema considera o Estoque Disponível e não apenas o Estoque Físico?',
        resposta: 'Porque quando as técnicas de enfermagem requisitam materiais para os salões nos 3 turnos, os insumos ainda podem estar fisicamente na prateleira. Se o comprador olhar apenas o físico, ele não compraria e o estoque zeraria horas depois. O saldo Disponível (Físico - Reservado) resolve esse problema.'
      },
      {
        pergunta: 'Como o sistema calcula a sugestão de compra?',
        resposta: 'A sugestão é calculada como Max(0, Estoque Ideal - (Estoque Disponível + Em Trânsito)), evitando comprar itens que já possuem pedidos de compra em andamento.'
      },
      {
        pergunta: 'A finalização de uma compra gera movimentações automáticas em outros módulos?',
        resposta: 'Sim! Ao finalizar a compra na sala de cotações, o Nex-Ai.PROCURE gera automaticamente a entrada do lote no módulo de Estoque (Nex-Ai.STOCK) e lança a duplicata a pagar no módulo Financeiro (Nex-Ai.FINANCE).'
      }
    ]
  },

  clinical: {
    id: 'clinical',
    name: 'Módulo Clínico & Assistencial',
    subtitle: 'Nex-Ai.CLINIC — Prontuário Renal & Prescrições',
    color: '#8b5cf6',
    recursos: [
      {
        title: 'Cabeçalho Oficial Padronizado (.CLINIC)',
        desc: 'Identificação visual oficial com gradiente roxo/violeta, ícone HeartPulse, indicador dotColor e atalhos rápidos para o Copiloto IA e Central de Relatórios sem redundância de unidade.'
      },
      {
        title: 'Faixa de Indicadores de Gestão (KPI Cards)',
        desc: '5 métricas essenciais em tempo real: Pacientes Cadastrados, Prescrições Vigentes, Sessões de Hoje, Evoluções no Prontuário e Farmacoterapia Ativa com navegação rápida em 1 clique.'
      },
      {
        title: 'Central de Relatórios Clínicos Especializados (13 Relatórios)',
        desc: 'Relatórios analíticos cobrindo Censo de Pacientes, Acessos Vasculares, Prescrições, Monitoramento Horário, Alerta de Taxa de UF (>13 mL/kg/h), Mapa Resumo de Exames (Paisagem de alta densidade com pacientes em linhas e exames em colunas), Metas SBN, Anemia, Metabolismo Ósseo (DMO), Validade APAC, Farmacoterapia, Evoluções e Mural de Ocorrências com exportação em Excel (.xlsx), PDF e impressão otimizada.'
      },
      {
        title: 'Cockpit 360 do Paciente Renal',
        desc: 'Visão unificada com identificação do paciente, tipo e sítio do acesso vascular, peso seco alvo, alertas de segurança (alergias em destaque e sorologias) e atalhos rápidos.'
      },
      {
        title: 'Prescrição Dialítica e Medicamentosa',
        desc: 'Prescrição completa de parâmetros de máquina (dialisador, fluxo, tempo, heparina, bicarbonato) e fármacos intradialíticos (Eritropoetina, Noripurum) e contínuos com envio para farmácia e salão.'
      },
      {
        title: 'Painel Laboratorial com Semáforo SBN & Ingestão LIS',
        desc: 'Repositório completo com 2.776 sessões laboratoriais integradas (Agosto a Dezembro de 2026, incluindo lote RES_17122026_1210.xml com 587 pacientes conectados 100%), cálculo automático de Kt/V Daugirdas e URR, biomarcadores essenciais (Potássio, Fósforo, Cálcio, Sódio, Creatinina, Albumina, PTH, Ferritina, Sorologias) e semáforo clínico das metas SBN.'
      },
      {
        title: 'Acompanhamento Horário de Sessões e Alerta Hemodinâmico',
        desc: 'Registro horário de PA, FC, PV, PA art, fluxo real e taxa de ultrafiltração, com cálculo de perda ponderal e alerta de ultrafiltração excessiva (> 13 mL/kg/h).'
      },
      {
        title: 'Central de Laudos e Regulação APAC (SUS)',
        desc: 'Controle de validade de autorizações de diálise SUS com alerta preventivo de 30 dias e gerador oficial de Laudo de Solicitação (LME) para impressão e assinatura médica.'
      },
      {
        title: 'Evoluções Multiprofissionais Estruturadas',
        desc: 'Notas clínicas separadas por especialidade (Medicina, Enfermagem, Nutrição, Psicologia e Serviço Social) com templates de roteiro rápido em 1 clique.'
      },
      {
        title: 'Copiloto Clínico IA & Calculadoras Nefrológicas',
        desc: 'Síntese instantânea do histórico do paciente gerada por Inteligência Artificial e calculadoras integradas de Kt/V Daugirdas, Ganzoni (déficit de ferro), Recirculação de Acesso e Taxa de UF.'
      },
      {
        title: 'Exportação de Sumário e Ficha de Trânsito',
        desc: 'Emissão formatada em PDF padrão CFM/SBN para transferências hospitalares e pacientes dialisando em trânsito.'
      },
      {
        title: 'Lista Imediata de Pacientes & Busca Instantânea',
        desc: 'Ao entrar no módulo .CLINIC, a listagem completa de pacientes da unidade ativa já é exibida pronta na barra lateral com seleção automática do primeiro paciente e cockpit 360 ativo, permitindo filtragem instantânea por nome, CPF ou leito.'
      }
    ],
    tutorial: [
      {
        title: 'Como Acessar e Exportar a Central de Relatórios Clínicos',
        steps: [
          'Clique no botão "Relatórios" no cabeçalho oficial do módulo (.CLINIC) ou na barra de navegação global superior.',
          'Navegue entre as seções temáticas (Censo, Diálise, Exames, APAC, Equipe) ou visualize a lista completa.',
          'Para o Mapa Resumo de Exames (Paisagem), selecione o relatório 13 na aba Exames, escolha a competência no filtro "Mês", salão/turno e use "Compactar" para ocultar colunas sem lançamentos.',
          'Clique em "Excel" para baixar a planilha estruturada (.xlsx), "PDF" para gerar o documento A4 paisagem de alta densidade ou "Imprimir" para enviar direto à folha aproveitando 100% da página.'
        ]
      },
      {
        title: 'Como Prescrever Medicamentos Intradialíticos',
        steps: [
          'Selecione o paciente na lista lateral e clique na aba "Medicamentos".',
          'Clique em "+ Prescrever" ou escolha uma sugestão rápida (ex: Alfaepoetina 4.000 UI ou Noripurum 100mg).',
          'Defina a via de administração, dosagem e frequência por sessão.',
          'Clique em "Salvar Prescrição". O medicamento ficará disponível para requisição direta no salão (NexaREQ).'
        ]
      },
      {
        title: 'Como Registrar o Acompanhamento de Sessão de Hemodiálise',
        steps: [
          'Acesse a aba "Sessões" e selecione o paciente na grade do turno do dia.',
          'Informe a máquina utilizada e os pesos pré e pós-diálise.',
          'Preencha as medições horárias de pressão arterial, pressão venosa e ultrafiltração.',
          'Marque intercorrências clínicas se houver (ex: hipotensão, câimbras) e clique em "Gravar Acompanhamento".'
        ]
      },
      {
        title: 'Como Emitir o Laudo de APAC para Renovação SUS',
        steps: [
          'Acesse a aba "Laudos" do paciente.',
          'Verifique o prazo de validade e o alerta de renovação.',
          'Clique em "Imprimir" para gerar o formulário oficial LME/APAC já preenchido com dados clínicos, CID-10 e exames para assinatura do médico nefrologista.'
        ]
      },
      {
        title: 'Como Utilizar o Copiloto Clínico IA',
        steps: [
          'No cabeçalho do cockpit do paciente ou no topo do módulo, clique no botão "Copiloto".',
          'A IA analisará os últimos exames, medicamentos, prescrição e intercorrências dos últimos 30 dias.',
          'Revise as recomendações nefrológicas e clique em "Inserir como Evolução" para salvar diretamente no prontuário.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como exportar os relatórios em planilha Excel ou documento PDF?',
        resposta: 'Basta abrir a Central de Relatórios pelo botão do cabeçalho (.CLINIC), escolher qualquer um dos 12 relatórios disponíveis e clicar em "Excel" (.xlsx) ou "PDF". O download iniciará instantaneamente com todas as colunas estruturadas.'
      },
      {
        pergunta: 'Como funciona o cálculo de adequação dialítica (Kt/V)?',
        resposta: 'O sistema utiliza a fórmula de Daugirdas de 2ª geração single-pool (-ln(R - 0.008*t) + (4 - 3.5*R) * (UF/W)), considerando as dosagens de ureia pré e pós, tempo e ultrafiltração. Resultados ≥ 1.20 são classificados como adequados.'
      },
      {
        pergunta: 'O que significa o alerta de taxa de ultrafiltração (> 13 mL/kg/h)?',
        resposta: 'Diretrizes internacionais de segurança em diálise indicam que taxas de remoção hídrica superiores a 13 mL por kg por hora aumentam significativamente o risco de hipotensão intradialítica e atordoamento miocárdico. O sistema emite um alerta preventivo para ajuste do tempo de sessão.'
      },
      {
        pergunta: 'Como emitir a ficha de trânsito quando o paciente viajar?',
        resposta: 'Basta clicar no botão "Exportar" no cockpit do paciente. O sistema compila automaticamente o sumário com dados de acesso vascular, prescrição de diálise, medicamentos ativos, sorologias recentes e últimas evoluções em formato padrão para impressão.'
      }
    ]
  },
  medical: {
    id: 'medical',
    name: 'Gestão Médica & Escalas',
    subtitle: 'Nex-Ai.MED — Corpo Clínico & Produção',
    color: '#6366f1',
    recursos: [
      {
        title: 'Escala Mensal de Plantões',
        desc: 'Distribuição dos médicos nefrologistas nos Salões 1, 2, 3 e Diálise Peritoneal (DP) nos 3 turnos diários com Trava Anti-Buraco para evitar turnos descobertos.'
      },
      {
        title: 'Portal do Médico ("Meus Plantões")',
        desc: 'Visão individual onde o profissional confere sua agenda assistencial sem valores financeiros e solicita trocas com colegas.'
      },
      {
        title: 'Matriz Semanal por Salão e Turno (Modo Planilha)',
        desc: 'Visualização completa em grade das 5 semanas do mês com divisão por Salões 1, 2, 3 e DP em cada um dos 3 turnos diários.'
      },
      {
        title: 'Mapa de Cores de Status (Trocas e Vagas)',
        desc: 'Identificação visual imediata: Verde Claro para trocas/substituições, Vermelho Alerta para vagas/buracos de escala e Branco para plantões regulares.'
      },
      {
        title: 'Impressão A4 Paisagem (Mural dos Salões)',
        desc: 'Layout diagramado para impressão em folha A4 Paisagem com cabeçalho oficial da clínica, legenda e campo de assinatura da Coordenação Médica.'
      },
      {
        title: 'Bolsa de Trocas com E-mail',
        desc: 'Fluxo em 3 etapas (solicitação, aceite do colega e homologação da coordenação) com disparo automático de notificações por e-mail em cada fase.'
      },
      {
        title: 'Lançamento de Procedimentos',
        desc: 'Registro de procedimentos nefrológicos executados (CDL, Permcath, biópsias, mapeamentos de FAV) vinculando paciente e data.'
      },
      {
        title: 'Integração de Cirurgias e Procedimentos',
        desc: 'Captura automática em tempo real de cirurgias concluídas no Hub de Cirurgias (Nex-Ai.ASSIST) e procedimentos clínicos da Agenda (Nex-Ai.CAL), creditando honorários e discriminando a procedência (Cirurgia, Agenda, Manual).'
      },
      {
        title: 'Integração com Agenda (Nex-Ai.CAL)',
        desc: 'Captura automática de atendimentos e consultas concluídas na agenda para a apuração da produção médica.'
      },
      {
        title: 'Ronda Presencial na Recepção',
        desc: 'Auditoria diária de presença física nos salões com 1 toque no tablet/computador da recepção (Presente, Atraso, Substituição, Ausente).'
      },
      {
        title: 'Fechamento de Honorários & Repasse Automático',
        desc: 'Homologação da produção pela coordenação com geração automática do título no Contas a Pagar do Nex-Ai.FINANCE sem expor dados financeiros sigilosos.'
      },
      {
        title: 'Extrato / Holerite Médico em PDF',
        desc: 'Emissão em 1 clique do demonstrativo detalhado de honorários discriminando plantões, consultas e procedimentos para assinatura.'
      },
      {
        title: 'Cadastro Completo de Médicos & Integração T.I.',
        desc: 'Fluxo centralizado onde o T.I. cria o login com perfil RBAC "Médico" e a Coordenação Médica completa os dados cadastrais (CPF, Cartão SUS, Celular, CRM/UF, Especialidade, Vínculo, Chave PIX e Dados Bancários) na aba Honorários.'
      },
      {
        title: 'Escala Recorrente por Dias da Semana',
        desc: 'Geração em lote de plantões para o mês selecionado escolhendo dias específicos da semana (ex: todas as segundas, ou seg/qua/sex) para o nefrologista com prévia de datas e substituição opcional.'
      },
      {
        title: 'Cópia Inteligente da Escala Anterior',
        desc: 'Replicação ágil da grade de plantões do mês anterior para o mês vigente, com mapeamento automático por dia da semana (1ª Seg ➔ 1ª Seg), seleção de setores, substituição em massa de nefrologistas e detecção de conflitos.'
      },
      {
        title: 'Central de Conflitos & Resolução em 1 Clique',
        desc: 'Card interativo no cabeçalho com contagem precisa de sobreposições de salão no mesmo turno. Ao clicar no card, abre o modal de Conflitos com comparativo dos salões envolvidos e botões diretos para editar, desescalar ou localizar na matriz.'
      },
      {
        title: 'Alerta Preventivo de Conflito no Formulário',
        desc: 'Validação instantânea durante a montagem da escala: se o nefrologista selecionado já possuir plantão em outro salão na mesma data e turno, um banner de alerta vermelho é emitido imediatamente antes de salvar.'
      },
      {
        title: 'Central de Relatórios Médicos',
        desc: 'Painel completo de inteligência médica com relatórios especializados cobrindo Escala Mensal, Lacunas de Plantão, Carga Horária, Extratos Individuais, Bolsa de Trocas, Procedimentos, Censo de Cateteres, Produção e Fechamento de Honorários, com exportação em PDF e Excel.'
      }
    ],
    tutorial: [
      {
        title: 'Como Cadastrar e Completar a Ficha do Médico',
        steps: [
          'O Administrador de T.I. cria o usuário no módulo Nex-Ai.CONFIG com o perfil "Médico / Corpo Clínico".',
          'A Coordenação Médica acessa o módulo Nex-Ai.MED e entra na aba "Honorários".',
          'Na tabela "Profissionais", localiza o médico recém-criado (sinalizado com a etiqueta amarela "Completar") e clica no botão "Completar" ou "Editar".',
          'Preenche o CPF, Cartão SUS (CNS), Celular, CRM/UF, Especialidade, Vínculo Contratual (PJ, CLT, Autônomo, Cooperado), Chave PIX e Dados Bancários.',
          'Clica em "Salvar". Os dados são sincronizados em nuvem e integrados aos módulos de Escala, Agenda e Fechamento Financeiro.'
        ]
      },
      {
        title: 'Como Montar e Ajustar a Escala Mensal de Plantões',
        steps: [
          'Acesse a aba "Escala" e selecione o mês de competência no topo da página.',
          'Utilize os filtros por Salão (Salão 1, 2, 3 ou DP) e Turno para verificar a cobertura.',
          'Clique em "+ Escalar" para adicionar um plantão ou no ícone de lápis para alterar o médico responsável.',
          'Verifique a faixa de alerta: se houver turnos sem médico, a Trava Anti-Buraco sinalizará em vermelho.'
        ]
      },
      {
        title: 'Como Escalar Plantões Recorrentes por Dias da Semana',
        steps: [
          'Na aba "Escala", clique no botão "+ Escalar".',
          'No topo do modal, selecione a aba "Recorrente".',
          'Escolha o Mês de competência e selecione os dias da semana desejados (ex: Seg, Qua, Sex ou utilize os botões de atalho rápido).',
          'Confira a quantidade e a lista de datas calculadas na prévia dinâmica.',
          'Selecione o Salão, o Turno e o Médico nefrologista responsável.',
          'Marque se deseja sobrescrever plantões já preenchidos nestas datas e clique no botão fixo "Salvar", que permanece sempre visível na base do modal sem necessidade de diminuir o zoom do navegador.'
        ]
      },
      {
        title: 'Como Copiar e Adaptar a Escala do Mês Anterior',
        steps: [
          'No cabeçalho da aba "Escala", clique no botão "Copiar".',
          'Defina o mês de Origem (por padrão, o mês imediatamente anterior). O Destino será o mês selecionado.',
          'Escolha o método de cópia: "Dia da Semana" (recomendado para hemodiálise: a 1ª segunda vai para a 1ª segunda) ou "Dia do Mês".',
          'Filtre quais setores deseja clonar (Salões 1, 2, 3 e/ou DP).',
          'Se houver substituição médica no novo mês, utilize a tabela "Substituição" para apontar qual colega assumirá a carga horária em massa.',
          'Confira o total de plantões na prévia e clique em "Copiar". A escala é gerada instantaneamente.'
        ]
      },
      {
        title: 'Como Solicitar e Homologar uma Troca de Plantão',
        steps: [
          'No Portal do Médico (aba "Plantões"), localize o plantão que deseja transferir e clique em "Trocar".',
          'Selecione o médico substituto, descreva o motivo e confirme o envio. O sistema disparará um e-mail de notificação ao colega.',
          'O médico substituto acessa a aba "Trocas" e clica em "Aceitar".',
          'A Coordenação Médica revisa na aba "Trocas" e clica em "Homologar". A escala é atualizada e um e-mail de confirmação é enviado a ambos.'
        ]
      },
      {
        title: 'Como Lançar um Procedimento Executado',
        steps: [
          'Acesse a aba "Plantões" (ou "Procedimentos") e clique no botão "+ Lançar Procedimento".',
          'Selecione o paciente atendido, a data do procedimento e o tipo de procedimento (ex: Cateter CDL, Implante de Permcath).',
          'Adicione observações técnicas se necessário e clique em "Gravar Procedimento".'
        ]
      },
      {
        title: 'Como a Recepção Realiza a Ronda Médica Diária',
        steps: [
          'A equipe da recepção acessa o módulo Recepção e entra na aba "Ronda Médica".',
          'Na lista de salões e turnos de hoje, localiza o médico escalado.',
          'Clica no botão correspondente: "✓ Presente", "⚠ Atraso", "🔄 Troca" ou "✕ Falta".',
          'O horário é gravado automaticamente e serve como base para a homologação do pagamento.'
        ]
      },
      {
        title: 'Como Homologar a Produção Médica e Enviar ao Financeiro',
        steps: [
          'A Coordenação Médica acessa a aba "Produção" do Nex-Ai.MED.',
          'Confere o espelho apurado de cada nefrologista (plantões auditados pela ronda + atendimentos concluídos na agenda + procedimentos realizados).',
          'Clica no botão "Homologar" na linha do médico para abrir o modal oficial de conferência da Gestão Médica.',
          'Revisa a discriminação itemizada dos plantões, consultas ambulatoriais e procedimentos, podendo adicionar ajustes/bônus/descontos e definir a data de vencimento.',
          'Clica em "Confirmar e Homologar". O sistema consolida a produção e lança automaticamente o título no Contas a Pagar do Nex-Ai.FINANCE com a chave PIX do médico.',
          'Para médicos já homologados, o botão "Detalhes" permite auditar a homologação com número do título financeiro e estornar/desfazer o lançamento se necessário.',
          'Clique em "Extrato" para visualizar ou imprimir o demonstrativo detalhado do médico em PDF.'
        ]
      },
      {
        title: 'Como Cirurgias Concluídas Alimentam a Produção Médica',
        steps: [
          'No Hub de Cirurgias (Nex-Ai.ASSIST), marque o agendamento cirúrgico como "Concluir" (situação: Realizado).',
          'O sistema precifica automaticamente o procedimento com base no Catálogo Unificado e vincula ao cirurgião responsável.',
          'No Nex-Ai.MED, acesse a aba "Procedimentos" para conferir a listagem com o badge azul "Cirurgia".',
          'Na aba "Produção", o cirurgião recebe imediatamente o incremento de quantidade e valor correspondente no mês da cirurgia.',
          'No fechamento mensal, a coordenação visualiza os procedimentos no modal de homologação e o valor é repassado ao Contas a Pagar.'
        ]
      },
      {
        title: 'Como Utilizar a Central de Relatórios do Nex-Ai.MED',
        steps: [
          'Clique no botão "Relatórios" na barra superior global.',
          'Alterne entre as abas temáticas limpas: "Todos", "Escala", "Plantões", "Trocas", "Procedimentos", "Produção" ou "Profissionais".',
          'Selecione o relatório desejado na lista lateral para analisar a prévia dos dados e os cards de indicadores rápidos (KPIs).',
          'Filtre pelo Mês de competência, Médico ou Status desejado.',
          'Clique em "PDF" para baixar o documento institucional com cabeçalho oficial ou "Excel" para gerar a planilha analítica.'
        ]
      },
      {
        title: 'Como Visualizar e Resolver Conflitos de Salão',
        steps: [
          'Na aba "Escala", se houver nefrologistas com plantões simultâneos em múltiplos salões no mesmo turno, a faixa de cobertura exibirá o botão em destaque vermelho "Conflitos de Salão" com a tag "Ver".',
          'Clique sobre o card de conflito para abrir o modal dedicado "Conflitos".',
          'Examine a lista comparativa com o nome do médico, CRM, data, turno e os salões sobrepostos lado a lado.',
          'Utilize o botão "Editar" para abrir o plantão específico e alterar o médico ou salão.',
          'Ou clique em "Desescalar" para desocupar imediatamente o salão excedente com 1 clique e confirmação rápida.',
          'Você também pode clicar em "Localizar" para fechar o modal e visualizar a data correspondente destacada na matriz semanal da escala.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Uma cirurgia concluída no Hub de Cirurgias aparece automaticamente na Produção Médica?',
        resposta: 'Sim! Todas as cirurgias com situação "Realizado" são integradas instantaneamente à Produção Médica do cirurgião responsável no mês da cirurgia, com precificação automática do catálogo e badge indicativo "Cirurgia".'
      },
      {
        pergunta: 'O que acontece se uma cirurgia concluída for reaberta ou desmarcada?',
        resposta: 'Ao reabrir a cirurgia para a situação "Agendado" (seja no Hub de Cirurgias ou na aba Procedimentos do Nex-Ai.MED), ela é imediatamente removida da apuração de produção médica do cirurgião.'
      },
      {
        pergunta: 'Por que o cadastro médico é feito em 2 etapas (T.I. e Nex-Ai.MED)?',
        resposta: 'Para garantir máxima segurança: a criação da conta e concessão do perfil RBAC "Médico" fica centralizada no T.I., enquanto a complementação de dados sensíveis da prática médica (CRM, SUS, CPF, PIX e banco) fica sob gestão da Coordenação Médica.'
      },
      {
        pergunta: 'A Coordenação Médica precisa ter acesso ao Módulo Financeiro para pagar os médicos?',
        resposta: 'Não! O Nex-Ai.MED foi desenhado com total segregação de acessos (RBAC). A coordenação audita e clica em "Homologar" diretamente no Nex-Ai.MED. Em segundo plano, o sistema lança automaticamente a conta a pagar no Nex-Ai.FINANCE para o setor financeiro quitar.'
      },
      {
        pergunta: 'Como funciona o mapeamento por dia da semana ao copiar a escala?',
        resposta: 'Como clínicas de diálise operam por dias fixos semanais (ex: Seg/Qua/Sex ou Ter/Qui/Sáb), o método "Dia da Semana" alinha a primeira segunda-feira do mês anterior à primeira segunda-feira do mês de destino, mantendo a rotina dos nefrologistas perfeitamente alinhada.'
      },
      {
        pergunta: 'Posso substituir médicos em lote ao copiar a escala do mês anterior?',
        resposta: 'Sim. No modal de cópia, o sistema identifica automaticamente todos os nefrologistas atuantes no mês de origem e disponibiliza seletores individuais para direcionar a grade inteira daquele médico para outro colega com um único clique.'
      },
      {
        pergunta: 'Como o sistema alerta caso um médico seja escalado em dois salões ao mesmo tempo?',
        resposta: 'O sistema realiza checagem cruzada em tempo real: se um nefrologista for escalado no mesmo turno em salões diferentes, a célula na matriz ganha destaque em vermelho com selo "Conflito" e o cabeçalho exibe o botão clicável "Conflitos de Salão". Clicando nele, o coordenador acessa a lista analítica com raio-x dos salões sobrepostos e pode resolver o conflito via edição ou desescalada em 1 clique.'
      },
      {
        pergunta: 'Como as consultas da agenda médica entram na produção do profissional?',
        resposta: 'Quando o médico atende um paciente no consultório e marca o agendamento como "Finalizado" ou "Concluído" no módulo Agenda (Nex-Ai.CAL), a consulta é contabilizada instantaneamente na produção mensal daquele médico.'
      },
      {
        pergunta: 'O que acontece se um médico faltar ao plantão e não avisar?',
        resposta: 'A recepção marca "Ausente" na Ronda Médica. Esse plantão não é contabilizado na apuração mensal daquele médico no momento do fechamento de produção.'
      }
    ]
  },
  config: {
    id: 'config',
    name: 'Configurações & T.I.',
    subtitle: 'Nex-Ai.CONFIG — Administração & Segurança',
    color: '#8b5cf6',
    recursos: [
      {
        title: 'Servidor de E-mail Universal (SMTP)',
        desc: 'Centralização de remetente e conexão SMTP com suporte a Google Workspace, Microsoft 365, Amazon SES, Resend e servidores dedicados para disparos de todos os módulos.'
      },
      {
        title: 'Disparo de E-mail de Teste em Tempo Real',
        desc: 'Validação instantânea da conexão SMTP com feedback de resposta, diagnóstico e registro em auditoria.'
      },
      {
        title: 'Controle de Gatilhos por Módulo',
        desc: 'Permissões granulares para definir quais módulos (Nex-Ai.MED, Nex-Ai.SERVICE, Nex-Ai.HR, Nex-Ai.PROCURE, Nex-Ai.CAL, Nex-Ai.ASSIST) podem disparar notificações eletrônicas.'
      },
      {
        title: 'Histórico de Disparos de E-mail',
        desc: 'Log detalhado de todos os e-mails emitidos com data/hora, destinatário, assunto e status.'
      },
      {
        title: 'Personalização & Branding (SaaS)',
        desc: 'Customização de nome fantasia da clínica, CNPJ, logomarca institucional e cor primária do sistema.'
      },
      {
        title: 'Matriz de Perfis & Permissões RBAC Completa',
        desc: 'Controle granular de acessos (Bloqueado, Leitura, Escrita) por perfil em todos os módulos, incluindo Equipe Multidisciplinar (Nex-Ai.MULTI), Feed Assistencial (Nex-Ai.ASSIST) e Gestão Médica (Nex-Ai.MED).'
      },
      {
        title: 'Gestão Ágil de Usuários & Vínculo com RH',
        desc: 'Criação e edição de acessos em 1 clique único atômico, ordenação alfabética de funcionários físicos para vínculo, e geração de senhas temporárias.'
      },
      {
        title: 'Backups & Logs de Auditoria',
        desc: 'Exportação completa do banco de dados em formato JSON e registro de logs de segurança com rastreabilidade de operadores.'
      },
      {
        title: 'Controle de Importação de E-mails Clínicos (Titan)',
        desc: 'Chave mestre para habilitar ou pausar a ingestão automática contínua de e-mails da caixa integracao@dialize.com.br que alimentam o Mural do Nex-Ai.ASSIST.'
      },
      {
        title: 'Modo Noturno com 2 Níveis (Visual & Ergonomia)',
        desc: 'Alternância instantânea de temas visuais: Claro (padrão diurno de alta luminosidade), Noturno Suave (Nível 1 - tons de ardósia para alívio visual contínuo nos plantões) e Preto OLED (Nível 2 - contraste absoluto para telas OLED/AMOLED e economia de energia).'
      }
    ],
    tutorial: [
      {
        title: 'Como Alternar Entre os Modos Visuais (Claro, Suave e OLED)',
        steps: [
          'No canto superior direito da barra de navegação (ao lado das suas informações de perfil) ou na tela de seleção de portais, clique no ícone do tema ativo (Sol, Lua ou Estrela).',
          'Escolha a opção desejada: Claro (padrão diurno), Suave (Nível 1 - Dark Slate) ou OLED (Nível 2 - Preto total).',
          'A sua escolha é salva de forma persistente no seu navegador e sincronizada em tempo real em todas as abas e módulos do sistema.'
        ]
      },
      {
        title: 'Como Ligar ou Desligar a Importação Automática de E-mails do Mural',
        steps: [
          'Acesse o módulo "Configurações & TI" e selecione a aba "E-mail".',
          'Na coluna direita, localize a opção "Importar E-mails" (integracao@dialize.com.br).',
          'Clique para alternar entre "Ativo" (verde) ou "Inativo" (cinza).',
          'Clique no botão "Salvar" para registrar a alteração no banco e pausar/retomar a sincronização.'
        ]
      },
      {
        title: 'Como Liberar ou Bloquear o Feed Assistencial e Médico na Matriz RBAC',
        steps: [
          'Acesse o módulo "Configurações & TI" e clique na aba "Perfis de Acesso".',
          'Localize a linha correspondente ao perfil de usuário desejado (ex: Enfermagem, Recepção, Operador).',
          'Na coluna "Assistencial" ou "Médico", selecione o nível de permissão: "Bloqueado", "Leitura" ou "Escrita".',
          'As permissões são atualizadas em tempo real no banco cloud e aplicadas instantaneamente no menu principal de módulos.'
        ]
      },
      {
        title: 'Como Criar Usuário com Vínculo a Funcionário',
        steps: [
          'Acesse a aba "Usuários" no módulo "Configurações & TI" e clique no botão "+ Criar Conta de Usuário".',
          'Informe o Nome Completo e o E-mail de Login do colaborador.',
          'No campo "Funcionário", selecione o colaborador na lista ordenada alfabeticamente (A-Z).',
          'Selecione o Perfil de Permissão e a Filial de Atuação.',
          'Clique em "Gravar Acesso". O registro é salvo imediatamente em 1 clique e o modal fecha com confirmação na tela.'
        ]
      },
      {
        title: 'Como Configurar o Servidor de E-mail do Sistema',
        steps: [
          'Acesse o módulo "Configurações & TI" e clique na aba "E-mail".',
          'Selecione o provedor pré-configurado desejado (Google/Gmail, Microsoft 365, Amazon SES, Resend ou SMTP Personalizado).',
          'Preencha o Nome do Remetente (ex: "Nex-Ai CLINIC — Notificações") e o E-mail de Envio.',
          'Informe o Usuário e a Senha de Aplicativo (ou API Key) do seu provedor de e-mail.',
          'Personalize a assinatura padrão que aparecerá no rodapé das notificações.',
          'Clique no botão "Salvar" para gravar os parâmetros.'
        ]
      },
      {
        title: 'Como Validar e Testar o Envio de E-mails',
        steps: [
          'Na aba "E-mail", localize o card "Testar Disparo" no lado direito.',
          'Digite seu endereço de e-mail no campo "Destinatário" e clique em "Testar".',
          'Aguarde a confirmação na tela: se o servidor estiver correto, uma caixa verde sinalizará o sucesso do disparo.',
          'Consulte a tabela "Histórico de Disparos" no rodapé para visualizar o registro do envio.'
        ]
      },
      {
        title: 'Como Habilitar ou Desabilitar Disparos por Módulo',
        steps: [
          'Na aba "E-mail", localize o quadro "Módulos Conectados".',
          'Ative ou desative os switches de acordo com a política da clínica (ex: desativar notificações do Nex-Ai.CAL e manter ativas as do Nex-Ai.MED e Nex-Ai.SERVICE).',
          'Clique em "Salvar" para aplicar a regra imediatamente.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'O que acontece ao desativar a opção "Importar E-mails" em Configurações?',
        resposta: 'O robô de sincronização em segundo plano respeita a configuração do sistema e não processa novas mensagens da caixa Titan, mantendo o Mural do Nex-Ai.ASSIST inalterado até que seja reativado.'
      },
      {
        pergunta: 'Como faço para que determinado perfil veja o Feed Assistencial?',
        resposta: 'Na aba "Perfis de Acesso", altere a coluna "Assistencial" do perfil desejado para "Leitura" ou "Escrita". Ao logar com esse perfil, o módulo Nex-Ai.ASSIST aparecerá disponível na tela inicial.'
      },
      {
        pergunta: 'Como obtenho a senha para usar o Gmail ou Google Workspace?',
        resposta: 'O Google exige o uso de uma "Senha de Aplicativo" de 16 dígitos gerada em Gerenciar Conta Google > Segurança > Verificação em duas etapas > Senhas de app. Nunca utilize sua senha pessoal de login comum.'
      },
      {
        pergunta: 'Onde vejo os e-mails que os módulos dispararam?',
        resposta: 'No rodapé da aba "E-mail" do módulo de T.I., na tabela "Histórico de Disparos". Ela lista em tempo real todos os e-mails emitidos com o módulo de origem, destinatário e status.'
      },
      {
        pergunta: 'Se eu desativar o servidor de e-mail, os módulos param de funcionar?',
        resposta: 'Não. Os módulos continuam operando normalmente em tela. Apenas o disparo de mensagens para caixas postais externas é pausado com segurança.'
      }
    ]
  },
  purchasing: {
    id: 'purchasing',
    name: 'Módulo de Compras',
    subtitle: 'Nex-Ai.PROCURE — Gestão de Suprimentos & E-Procurement',
    color: '#0891b2',
    recursos: [
      {
        title: 'Contagem de Estoque por Setor & Visão Global para Gestores',
        desc: 'Aba dedicada ("Contagem") para solicitantes registrarem a contagem física antes de pedir (ou diretamente nos itens do pedido). Perfis Gestores e Administradores visualizam diretamente todas as contagens unificadas de todos os solicitantes com filtros por Solicitante e Setor.'
      },
      {
        title: 'Pedidos Multi-Itens',
        desc: 'Criação de pedidos consolidados contendo múltiplos insumos em um único pedido (#SOL-YYYY-XXX), mesclando produtos do estoque e novos itens livres, com histórico automático da última contagem.'
      },
      {
        title: '3 Modos de Visualização da Esteira',
        desc: 'Alternância ágil entre modo Compacto (tabela densa, padrão), Normal (cards médios) e Estendido (cards completos com esteira de 5 fases e tabela interna de itens).'
      },
      {
        title: 'Gestão & Autonomia do Solicitante',
        desc: 'Possibilidade de editar ou excluir pedidos enquanto estiverem em análise inicial (Aguardando Gestor) ou em caso de recusa.'
      },
      {
        title: 'Cotações Web com Fornecedores',
        desc: 'Criação de rodadas de cotação digital com geração de links exclusivos e tokens criptografados para preenchimento direto pelos fornecedores via celular ou computador.'
      },
      {
        title: 'CRUD de Cotações & Duplicação',
        desc: 'Gestão integral com criação, edição de itens/fornecedores/observações, exclusão segura e duplicação em 1 clique de cotações antigas gerando nova rodada com novos tokens exclusivos.'
      },
      {
        title: 'Prorrogação de Prazo & Reativação',
        desc: 'Concessão ágil de mais prazo aos fornecedores com botões rápidos (+24h, +2d, +3d, +5d, +7d) ou seleção de data/hora, reativando cotações expiradas no portal dos fornecedores.'
      },
      {
        title: 'Portal B2B do Fornecedor',
        desc: 'Ambiente público sem atrito para distribuidores digitarem preços unitários, marcas ofertadas, tipo de frete (CIF/FOB), prazos de entrega e anexarem propostas em PDF.'
      },
      {
        title: 'Mapa Comparativo Inteligente & Saving',
        desc: 'Matriz lado a lado com destaque visual do menor preço por insumo, comparativo histórico com a última compra, cálculo de Saving (Economia em R$ e %) e condições comerciais.'
      },
      {
        title: 'Emissão de Ordem de Compra Oficial (PO)',
        desc: 'Geração instantânea da Ordem de Compra (PO) timbrada e padronizada em PDF/A4 para impressão ou envio por WhatsApp com 1 clique ao fornecedor vencedor.'
      },
      {
        title: 'Integração Automática com o Financeiro',
        desc: 'Lançamento automático de provisão financeira no Contas a Pagar ao homologar cotações, com data de vencimento baseada no prazo comercial acordado e rastreabilidade da OC.'
      },
      {
        title: 'Curva ABC & Histórico de Preços',
        desc: 'Classificação automática de insumos em Classe A (80% do valor), Classe B (15%) e Classe C (5%) com modal de auditoria de preços e oscilação de inflação por insumo.'
      },
      {
        title: 'Operação Autônoma ou Conectada ao Estoque',
        desc: 'Funciona por padrão de forma independente do estoque da farmácia (Solicitar -> Aprovar -> Comprar), preservando a chave "Integração de Compras" em .CONFIG (Autônomo vs Estoque) para reativar reposição crítica e entrada automática futura com 1 clique.'
      },
      {
        title: 'Execução Direta pelo Comprador & Compra Parcial por Item',
        desc: 'Pedidos autorizados pela diretoria ("Aguardando Cotação") podem ser comprados item a item na modal Efetuar Compra (com cálculo automático por Unitário R$); itens desmarcados geram automaticamente um pedido residual (#SOL) para cotação posterior e o pedido comprado avança para "Aguardando Entrega".'
      },
      {
        title: 'Central Exclusiva do Comprador (.PURCHASING > Comprador)',
        desc: 'Aba exclusiva para perfis Compradores com 3 painéis operacionais: Liberados (fila de compra e consolidação em lote), Entregas (acompanhamento de pedidos comprados com alerta de atraso e baixa por entrega) e Histórico Global de todos os setores.'
      },
      {
        title: 'Consolidação de Múltiplos Pedidos em Cotação Única',
        desc: 'Seleção em lote de 2 ou mais pedidos aprovados (em Comprador > Liberados ou Cotações) mesclando insumos idênticos com soma automática das quantidades e encerramento sincronizado de todos os pedidos vinculados após homologação.'
      },
      {
        title: 'Alteração pelo Comprador com Justificativa & Auditoria Item a Item',
        desc: 'O Comprador pode substituir produtos equivocados, ajustar quantidades ou remover/adicionar insumos em qualquer pedido mediante Justificativa obrigatória, gravando log detalhado na ficha do pedido (quem alterou, motivo e diff antes/depois).'
      },
      {
        title: 'Cobrança de Fornecedores em 1 Clique & Alerta de Prazo Próximo',
        desc: 'No modal de Links da Cotação, acompanhamento de respostas (Respondidos X/Y) com disparo de cobrança por e-mail via integracao@dialize.com.br para pendentes, além de alerta automático ao Comprador quando uma cotação está a 4h do prazo.'
      },
      {
        title: 'Reposição Inteligente dos 4 Saldos (Quando Conectado ao Estoque)',
        desc: 'Quando a integração com o Estoque da Farmácia está habilitada em .CONFIG, calcula saldo Físico, Reservado, Disponível e em Trânsito para sugestão automática de compra.'
      },
      {
        title: 'Controle de Perfis & Privacidade Estrita na Aba Pedidos (RBAC)',
        desc: 'A aba "Pedidos" exibe exclusivamente os pedidos criados pelo próprio usuário logado (e apenas o contador dos seus próprios pedidos no badge da aba), inclusive para perfis Administrativos e Gestores. Pedidos de outros setores/usuários para análise e compra ficam isolados nas abas "Aprovações" e "Cotações".'
      }
    ],
    tutorial: [
      {
        title: 'Como Fazer a Contagem de Estoque e Gerar Pedido',
        steps: [
          'Acesse a aba "Contagem" no módulo de Compras.',
          'Filtre pelo Setor desejado (ou visualize Todos / Sem Setor). Caso algum produto ainda não tenha setor vinculado, defina o setor diretamente na lista ou no cadastro de Produtos do módulo Estoque.',
          'Preencha a coluna "Contado" com a quantidade física conferida e informe na coluna "Pedir" apenas o que precisa ser reposto (deixe em branco/zero o que não precisa pedir).',
          'Use "+ Item Avulso" caso precise contar ou pedir algum item que não esteja no catálogo.',
          'Clique em "Salvar Contagem" para registrar tudo no histórico do usuário ou em "Salvar e Gerar Pedido" para enviar os itens necessários direto ao formulário de Pedido de Compra com a última contagem vinculada.'
        ]
      },
      {
        title: 'Como Criar um Pedido Multi-Itens',
        steps: [
          'Acesse a aba "Pedidos" e clique no botão "+ Novo Pedido".',
          'Selecione o Setor demandante e informe a Prioridade (Normal ou Urgente) e a Justificativa.',
          'Digite o nome do Item desejado (ou selecione do Estoque quando a integração estiver ligada em .CONFIG), informe Quantidade, Contagem (preenchida automaticamente com sua última contagem caso exista) e clique em "Adicionar".',
          'Repita o passo anterior para quantos itens desejar incluir no mesmo pedido.',
          'Confira a tabela de itens e clique em "Enviar Pedido".'
        ]
      },
      {
        title: 'Como Aprovar e Efetuar a Compra do Pedido (Total ou Parcial)',
        steps: [
          'Na aba "Aprovações", o Gestor avalia o pedido ("Aprovar" / "Recusar"). No modo padrão, a aprovação do Gestor já libera diretamente para compras ("Aguardando Cotação"). Caso deseje reativar a segunda alçada do Diretor, ative a opção em ".CONFIG > Compras > Aprovação".',
          'Após autorizado ("Aguardando Cotação"), o Comprador acessa "Comprador > Liberados" (ou "Cotações") e escolhe "Comprar" ou "Cotar".',
          'Na Compra Direta, marque os itens efetivamente adquiridos, informe o preço "Unitário (R$)" (soma automática no Valor total), Fornecedor, Pagamento e Prazo de Entrega.',
          'Se apenas parte dos itens for comprada agora, os itens desmarcados ficam preservados em um novo Pedido residual pronto para cotação, enquanto o pedido comprado vai para "Comprador > Entregas" (status "Aguardando Entrega") até clicar em "Entregue".'
        ]
      },
      {
        title: 'Como Alterar um Pedido com Justificativa (Visão Comprador)',
        steps: [
          'Clique em "Alterar" na linha do pedido (em "Comprador", "Cotações" ou nos "Detalhes" do pedido).',
          'Na tabela de itens, clique no ícone de lápis da linha para substituir um produto semelhante incorreto pelo item correto ou ajustar quantidade, unidade e especificação, clicando em "Aplicar".',
          'Preencha obrigatoriamente o campo "Justificativa *" explicando o motivo da correção (obrigatório para liberar o salvamento).',
          'Clique em "Salvar". Todas as substituições e ajustes ficam registrados na seção "Alterações" dentro dos Detalhes do Pedido e na linha do tempo.'
        ]
      },
      {
        title: 'Como Consolidar Pedidos e Cobrar Fornecedores Pendentes',
        steps: [
          'Em "Comprador > Liberados" ou na barra superior de "Cotações", marque as caixas de seleção dos pedidos aprovados que podem ser comprados juntos e clique em "Consolidar (N)".',
          'O sistema une itens iguais somando as quantidades e mantendo o vínculo com todos os pedidos de origem.',
          'Após publicar a cotação, abra "Links" na aba "Cotações" para ver o contador de respostas e clique em "E-mail" (por fornecedor) ou "Cobrar (N)" para enviar lembrete direto ao e-mail do distribuidor.'
        ]
      },
      {
        title: 'Como Alternar os Modos de Visualização e Editar',
        steps: [
          'No topo da Esteira de Pedidos, utilize os botões "Compacta", "Normal" e "Estendida" para escolher a densidade de visualização.',
          'Para inspecionar todos os itens e a linha do tempo, clique no ícone de visualização (👁️) da linha ou card.',
          'Para corrigir itens ou justificativas, clique no botão de edição (✏️) disponível enquanto o status for "Aguardando Gestor".'
        ]
      },
      {
        title: 'Como Criar uma Cotação Web e Homologar',
        steps: [
          'Acesse a aba "Cotações" no Nex-Ai.PROCURE e clique no botão "+ Nova Cotação".',
          'Informe o Título, o Prazo Limite e adicione os insumos digitando no campo de busca com autocomplete (ordenado alfabeticamente) ou importando o estoque crítico.',
          'Filtre e selecione os distribuidores desejados (com apoio dos botões "Selecionar Todos" / "Desmarcar Todos") na grade com rolagem independente.',
          'Clique em "Publicar Cotação e Gerar Links" no rodapé fixo do modal.',
          'Dispare os links via WhatsApp para os representantes comerciais.',
          'No "Mapa Comparativo", analise as propostas, confira o Saving (Economia) e clique em "Homologar e Fechar Cotação".'
        ]
      },
      {
        title: 'Como Emitir e Compartilhar a Ordem de Compra Oficial (PO)',
        steps: [
          'Ao homologar a cotação, a Ordem de Compra Oficial é aberta automaticamente na tela.',
          'Você também pode acessá-la a qualquer momento clicando no botão "Pedido (OC)" na tabela de cotações homologadas.',
          'Clique em "Imprimir (A4)" para gerar o PDF timbrado formal ou em "Enviar WhatsApp" para disparar o pedido diretamente ao representante comercial.'
        ]
      },
      {
        title: 'Como Duplicar uma Cotação Antiga ou Prorrogar Prazo',
        steps: [
          'Na tabela da aba "Cotações", localize a cotação desejada.',
          'Clique no botão "Prorrogar" para conceder mais prazo aos fornecedores; utilize os atalhos rápidos (+24h a +7d) ou informe a nova data limite para reativar o portal público.',
          'Clique no botão "Duplicar" para gerar uma nova rodada de cotação com a mesma cesta de insumos e fornecedores, recebendo novos tokens exclusivos e código sequencial.',
          'Clique no botão "Editar" para alterar itens, quantidades, especificações ou fornecedores da cotação.',
          'Clique no botão "Excluir" caso precise cancelar e remover a rodada de cotação com confirmação.'
        ]
      },
      {
        title: 'Como Auditar o Histórico de Preços e a Curva ABC',
        steps: [
          'Na aba "Reposição", utilize o filtro "Curva ABC" para visualizar apenas insumos Classe A (alto impacto financeiro), B ou C.',
          'Clique sobre o nome de qualquer insumo crítico ou em qualquer item do Mapa Comparativo para abrir o modal de "Histórico de Preços".',
          'Analise as últimas compras realizadas, o menor preço histórico e a variação percentual de inflação do item.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'O que acontece ao prorrogar o prazo de uma cotação expirada?',
        resposta: 'Ao estender a data limite para um horário futuro, o sistema reativa automaticamente a cotação (mudando o status de "Expirada" para "Aberta" ou "Em Análise") e desbloqueia imediatamente o portal público para que os fornecedores continuem digitando e enviando suas propostas comerciais.'
      },
      {
        pergunta: 'Como a Ordem de Compra é integrada ao Financeiro?',
        resposta: 'No momento exato em que a cotação é homologada, o sistema cria automaticamente um lançamento de despesa provisória no módulo Financeiro (Contas a Pagar), vinculado à filial correspondente e com a data de vencimento projetada pelo prazo de entrega e pagamento acordado com o fornecedor.'
      },
      {
        pergunta: 'Como funciona o cálculo de Saving (Economia)?',
        resposta: 'O Saving é apurado item a item comparando o último preço histórico pago pelo insumo com o melhor preço unitário obtido na cotação atual. O sistema exibe o total economizado em R$ e o percentual de desconto obtido pelo setor de compras.'
      },
      {
        pergunta: 'O que significa a classificação da Curva ABC no estoque?',
        resposta: 'A Curva ABC classifica os insumos pelo impacto financeiro total: Classe A representa 80% do valor financeiro do estoque (itens de alto custo/volume); Classe B representa 15%; e Classe C representa 5% (itens de baixo impacto financeiro).'
      },
      {
        pergunta: 'O módulo de Compras movimenta o Estoque da Farmácia automaticamente?',
        resposta: 'Atualmente o módulo opera no modo Autônomo (desconectado do estoque da farmácia): os pedidos seguem o fluxo Solicitar -> Aprovação Gestor -> Autorização Diretor -> Execução pelo Comprador sem exigir catálogo nem lançar entradas no Estoque. A conexão permanece preservada em .CONFIG ("Integração de Compras") para ser religada futuramente com 1 clique quando a farmácia ativar o estoque.'
      },
      {
        pergunta: 'Posso incluir produtos do estoque e itens novos no mesmo pedido?',
        resposta: 'Quando a integração com Estoque estiver ativa em .CONFIG, o formulário permite mesclar insumos do almoxarifado e itens de texto livre. No modo Autônomo, qualquer item pode ser solicitado diretamente em texto livre.'
      },
      {
        pergunta: 'Até quando posso editar ou excluir meu pedido e quando o Comprador pode alterar?',
        resposta: 'O solicitante pode editar ou excluir seu próprio pedido enquanto estiver com status "Aguardando Gestor" ou caso tenha sido recusado. Já o perfil Comprador pode clicar em "Alterar" para corrigir produtos equivocados ou ajustar quantidades antes da entrega, mediante Justificativa obrigatória gravada com histórico completo.'
      }
    ]
  },
  calendar: {
    id: 'calendar',
    name: 'Agenda & Consultórios',
    subtitle: 'Nex-Ai.CAL — Gestão de Agendamentos, Grade & Cotas',
    color: '#0891b2',
    recursos: [
      {
        title: 'Central de 15 Relatórios Clínicos & Executivos',
        desc: 'Relatórios completos de extrato geral, absenteísmo (faltas/no-show), produtividade médica, ocupação de salas, confirmações WhatsApp, cotas anuais, tempo de espera, busca ativa de pacientes crônicos e auditoria de alterações.'
      },
      {
        title: 'Exportação em PDF Timbrado & Excel (XLSX)',
        desc: 'Emissão instantânea de relatórios com cabeçalho institucional timbrado em PDF (A4) e planilhas dinâmicas em Excel prontas para auditorias e BI.'
      },
      {
        title: 'Configuração Anual de Grade & Cotas Médicas',
        desc: 'Parametrização de cotas anuais e mensais de primeiras consultas, retornos e procedimentos por médico, com botão de replicação para os 12 meses do ano em 1 clique e painel de capacidade anual consolidada.'
      },
      {
        title: 'Pesquisa Global Multianual',
        desc: 'Busca universal e profunda em todo o banco de agendamentos em todos os dias, meses e anos por nome, CPF, telefone, médico, sala ou data, com botão de navegação direta "Ver Dia".'
      },
      {
        title: 'Grade Dinâmica e Slots Personalizados por Médico',
        desc: 'Geração automática de horários reais na visão Horários respeitando a duração de consulta (ex: 20 min), turnos manhã/tarde e consultório do médico selecionado, com pré-preenchimento instantâneo no agendamento.'
      },
      {
        title: 'Cabeçalho Operacional Compacto (KPIs em Pílula & Popover Legenda)',
        desc: 'Topo otimizado para a recepção com os 6 indicadores em pílulas clicáveis de linha única, botão compacto "? Legenda" (exibindo os ícones de cada status) e barra unificada de navegação, busca global e filtros (Médico, Sala e Status).'
      },
      {
        title: 'Cor Configurável na Grade do Médico & Ícones de Status',
        desc: 'Dentro de Configurar Grade, é possível escolher a cor oficial de cada médico (12 opções) para destacar seus horários e cartões nas visões Horários, Salas, Semanal e Mensal; o status do agendamento é exibido de forma limpa apenas por ícone com legenda interativa.'
      },
      {
        title: 'Gestão Multissalas e Ações Rápidas em Todas as Visualizações',
        desc: 'Alternância instantânea entre modos Horários, Salas, Semanal, Mensal e Busca Global, com botões rápidos unificados em todas as visões (Chamar na TV, Confirmar, Chegou, Iniciar, Finalizar, Faltou, Reagendar, WhatsApp, Editar e Excluir).'
      },
      {
        title: 'Registro Rápido de Falta (No-Show)',
        desc: 'Botão de 1 clique para registro de faltas na recepção, alimentando automaticamente os indicadores de absenteísmo.'
      },
      {
        title: 'Bloqueio de Agenda & Ausências',
        desc: 'Registro de congressos, férias e solicitações com detecção em tempo real de pacientes afetados para remanejamento preventivo e isolamento por filial.'
      },
      {
        title: 'Feriados Nacionais Automáticos',
        desc: 'Identificação e sinalização de feriados nacionais do Brasil no calendário com avisos preventivos em agendamentos.'
      },
      {
        title: 'Notificações WhatsApp com Nome da Clínica',
        desc: 'Envio de lembretes e confirmações com 1 clique direto para o WhatsApp do paciente com informações de local, horário e nome da clínica configurado no branding.'
      },
      {
        title: 'Painel TV de Chamadas em Tempo Real',
        desc: 'Painel profissional em tela cheia para Smart TV na sala de espera com seletor rápido de unidade (Geral, Betim, Taguatinga), sincronização híbrida (tempo real + polling 5s), destaque permanente da última chamada, sino sonoro, sintetizador de voz pt-BR e opção para ocultar ou exibir as frases educativas.'
      },
      {
        title: 'Chamada e Rechamada em 1 Clique',
        desc: 'Botões diretos na grade diária e na visão multissalas para disparar ou repetir a chamada de pacientes na TV com sincronização instantânea em nuvem.'
      },
      {
        title: 'Carrossel Educativo com 70 Dicas Clínicas',
        desc: 'Transmissão contínua durante o tempo de espera com 70 orientações em 7 categorias: Nutrição, Hemodiálise, Líquidos, Saúde Mental, Serviço Social, Mitos & Verdades e Cuidados com o Acesso, cada uma com sua cor padrão e micro-animações.'
      },
      {
        title: 'Gerenciador de Dicas da TV',
        desc: 'Painel administrativo integrado para adicionar, editar, inativar, excluir e restaurar dicas de saúde com sincronização imediata em todas as Smart TVs.'
      }
    ],
    tutorial: [
      {
        title: 'Como Utilizar a Grade Dinâmica por Médico e Configurar Cor',
        steps: [
          'No seletor de "Médico" na barra superior da visualização "Horários", selecione o profissional desejado.',
          'O sistema renderizará imediatamente a régua com a duração exata da consulta (ex: 20 min) e os turnos em que o médico atende.',
          'Para definir a cor oficial do profissional na agenda, clique em "Grade", selecione o médico, escolha a Cor desejada e salve.',
          'Clique em qualquer slot "+ Livre" para abrir o formulário já pré-preenchido com o médico, consultório e horários exatos de início e término.',
          'Se o médico não atender no dia selecionado, utilize o botão "Próximo" para saltar automaticamente para o próximo dia com atendimento na grade.'
        ]
      },
      {
        title: 'Como Operar o Painel de Chamadas na Smart TV',
        steps: [
          'No cabeçalho da Agenda, clique no botão "Painel".',
          'Copie ou acesse o link correspondente à unidade (ex: /tv ou /tv/betim). Você também pode usar o botão "Testar" no modal para enviar uma chamada de teste imediata.',
          'Para mostrar ou esconder as frases educativas entre chamadas, use o botão "Frases" no modal Painel ou direto no topo da TV.',
          'Na Smart TV, toque nos botões "Ativar" ou "Testar" (ou pressione OK no controle remoto) para desbloquear o sino sonoro e a voz.',
          'Toque no botão "Tela" para expandir em tela cheia. Ao clicar em "Chamar" na Agenda, o nome e a sala aparecerão na hora.'
        ]
      },
      {
        title: 'Como Gerenciar e Criar Dicas Educativas para a TV',
        steps: [
          'No cabeçalho da Agenda, clique no botão "Painel" e depois no botão "Dicas".',
          'Utilize as pílulas de categorias para filtrar (Nutrição, Hemodiálise, Líquidos, Saúde Mental, Serviço Social, Mitos ou Cuidados).',
          'Para editar uma dica existente, clique no botão do lápis no card correspondente.',
          'Para criar uma nova recomendação da sua clínica, clique no botão "Novo", preencha o Título, Categoria, Texto e Duração em segundos.',
          'Clique em "Salvar". A nova dica passará a circular automaticamente no carrossel da TV.'
        ]
      },
      {
        title: 'Como Acessar e Exportar Relatórios da Agenda',
        steps: [
          'No topo do módulo de Agenda, clique no botão "Relatórios".',
          'Selecione na barra lateral o relatório desejado (ex: "Extrato Geral", "Produtividade", "Faltas" ou "Busca Ativa").',
          'Defina os filtros de Período (Início e Fim), Médico, Consultório/Sala e Status.',
          'Clique em "Exportar PDF" para gerar o documento timbrado A4 ou "Exportar Excel" para obter a planilha XLSX.'
        ]
      },
      {
        title: 'Como Configurar a Grade Anual do Médico',
        steps: [
          'No cabeçalho da Agenda, clique no botão "Grade".',
          'Selecione o profissional de saúde na barra lateral.',
          'Utilize o seletor de ano para definir o exercício desejado (ex: 2026 ou 2027).',
          'Ajuste as cotas mensais de Primeira Consulta, Retorno e Procedimentos.',
          'Clique em "Replicar para o Ano Inteiro" para aplicar os valores aos 12 meses simultaneamente.',
          'Defina os dias e horários de atendimento da semana e clique em "Salvar".'
        ]
      },
      {
        title: 'Como Realizar Busca Global em Todos os Anos',
        steps: [
          'No campo de pesquisa na barra superior, digite qualquer termo: nome do paciente, CPF, telefone, médico ou data (ex: "24/08/2026", "2026" ou "Agosto").',
          'O sistema abrirá a visualização de Busca Global listando todos os agendamentos encontrados em qualquer data.',
          'Clique no botão "Ver Dia" para ir diretamente para a visualização detalhada da data encontrada.'
        ]
      },
      {
        title: 'Como Registrar Presença, Atendimento ou Falta (No-Show)',
        steps: [
          'Na visualização de Horários do dia, localize o paciente.',
          'Quando o paciente chegar à clínica, clique em "Chegou" (status mudará para Aguardando).',
          'Quando o médico chamar o paciente para a sala, clique em "Iniciar" (status mudará para Em Consulta).',
          'Ao concluir a consulta, clique em "Finalizar".',
          'Se o paciente não comparecer, clique em "Faltou" para alimentar a taxa de absenteísmo.'
        ]
      },
      {
        title: 'Como Bloquear Dias ou Períodos para Ausências',
        steps: [
          'Clique no botão "Bloquear" no topo da Agenda.',
          'Selecione o Médico (ou Todos os Médicos), o Período e o Motivo (Férias, Congresso, etc.).',
          'Confira os agendamentos conflitantes no quadro de aviso e clique em "Bloquear".'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Por que os horários mudam ao selecionar um médico específico?',
        resposta: 'Para garantir total precisão e segurança na recepção, quando um médico é selecionado, a visão "Horários" se ajusta automaticamente à grade oficial daquele profissional (duração do slot, turnos, cor e consultório). Isso impede que a recepção agende pacientes fora do horário em que o médico atende.'
      },
      {
        pergunta: 'O que fazer se um paciente precisar de atendimento num dia em que o médico não atende?',
        resposta: 'Na tela de aviso de ausência da grade regular, a atendente pode clicar no botão "Encaixe" para lançar um agendamento extraordinário diretamente para aquele dia.'
      },
      {
        pergunta: 'Como o carrossel de dicas se comporta quando o médico chama um paciente?',
        resposta: 'A chamada do paciente tem prioridade absoluta na tela. O carrossel de dicas é interrompido imediatamente para dar lugar ao aviso sonoro e ao nome do paciente em letras garrafais. Após 22 segundos, o carrossel é retomado suavemente.'
      },
      {
        pergunta: 'Posso personalizar ou criar novas dicas para a TV?',
        resposta: 'Sim. Pelo botão "Dicas" dentro do modal do Painel, você pode editar qualquer uma das 70 dicas clínicas, desativar itens ou criar novas orientações personalizadas para a sua clínica.'
      },
      {
        pergunta: 'É necessário algum aparelho ou computador exclusivo para a TV da sala de espera?',
        resposta: 'Não. Qualquer Smart TV com navegador de internet (Samsung, LG, TCL, Android TV) consegue abrir o link direto do painel sem necessidade de hardware adicional.'
      },
      {
        pergunta: 'O que fazer se a TV não emitir o som ou a voz da chamada?',
        resposta: 'As Smart TVs bloqueiam áudio automático por segurança até que haja uma interação. Basta clicar no botão "Ativar" na barra superior da TV uma única vez para liberar o sino e a voz.'
      },
      {
        pergunta: 'O que acontece se eu clicar em "Rechamar" o paciente?',
        resposta: 'A TV tocará novamente o sino de atenção e repetirá a voz com o nome e consultório, exibindo o selo de rechamada (ex: "2ª Chamada") para destacar a repetição.'
      },
      {
        pergunta: 'Quais relatórios estão disponíveis na Agenda?',
        resposta: 'São 15 relatórios: 1. Extrato Geral, 2. Produtividade, 3. Faltas (No-Show), 4. Confirmações WhatsApp, 5. Ocupação, 6. Modalidades, 7. Encaixes, 8. Cancelamentos, 9. Cotas, 10. Bloqueios, 11. Pontualidade, 12. Convênios, 13. Busca Ativa de Crônicos Sem Retorno, 14. Feriados e 15. Auditoria.'
      },
      {
        pergunta: 'De onde vem o nome da clínica na mensagem do WhatsApp e nos relatórios em PDF?',
        resposta: 'O sistema busca automaticamente a Razão Social ou Nome Fantasia configurado no módulo de Configurações > Customização SaaS / Branding.'
      },
      {
        pergunta: 'Como a busca global localiza consultas de anos anteriores ou futuros?',
        resposta: 'A barra de pesquisa faz uma varredura completa em toda a base de dados de agendamentos em tempo real, sem restrição de data ou mês atual.'
      },
      {
        pergunta: 'O que acontece ao atingir o limite de cotas do mês configurado?',
        resposta: 'O sistema emite um alerta visual ao atendente no momento de marcar uma nova primeira consulta ou retorno, permitindo remanejar ou registrar como encaixe justificado.'
      },
      {
        pergunta: 'Como o médico visualiza as consultas finalizadas na sua produção?',
        resposta: 'Todas as consultas concluídas e finalizadas no módulo Agenda entram automaticamente na apuração de honorários do módulo Nex-Ai.MED.'
      }
    ]
  },
  reception: {
    id: 'reception',
    name: 'Recepção & Admissão',
    subtitle: 'Nex-Ai.RECEPTION — Front-Office & Base Mestre de Pacientes',
    color: '#0d9488',
    recursos: [
      {
        title: 'Base Central e Unificada de Pacientes (Master Record)',
        desc: 'Cadastro único e centralizado de pacientes integrado em tempo real a todos os módulos do sistema (Prontuário Clínico, Enfermagem/Sessões, Alertas Assistenciais, Procedimentos Médicos, Agenda e Faturamento APAC).'
      },
      {
        title: 'Sincronização e Enriquecimento Cadastral Hospitalar Oficial',
        desc: 'Integração e consolidação de 2.089 pacientes a partir dos registros oficiais do Hospital Regional: enriquecimento de dados cadastrais (617 em hemodiálise, 1.398 em acompanhamento conservador ambulatorial, 70 APD e 4 CAPD) com endereços completos (logradouro, número, bairro, cidade, CEP), múltiplos contatos telefônicos estruturados (paciente, cônjuge, filhos, recados), filiação materna e número do Cartão Nacional de Saúde (CNS).'
      },
      {
        title: 'Classificação por Tratamento (9 Modalidades) e Tipo do Paciente',
        desc: 'Classificação estruturada por modalidade de tratamento (CAPD, HD, APD, DPI, TTO Con., TX-Renal, Doador, Óbito e Inativos) e tipo de paciente (Crônico, Agudo e Trânsito) tanto no cadastro quanto em seletores de filtros dedicados.'
      },
      {
        title: 'Exportação Direta em Planilha Excel (.xlsx)',
        desc: 'Botão "Exportar" na barra de ferramentas da recepção para download imediato em formato Excel (.xlsx) com a relação filtrada de pacientes, contendo identificação, documentos, contatos, alocação, tratamento e situação clínica.'
      },
      {
        title: '3 Formas de Visualização com Memorização Automática',
        desc: 'Seletor de modo de exibição: Compacto (padrão de alta densidade), Normal (tabular detalhado com contatos de recado) e Cards (crachás visuais com foto e alocação), com memorização automática da preferência do usuário no navegador.'
      },
      {
        title: 'Filtro por Status & Pílulas com Contagem em Tempo Real',
        desc: 'Filtro dinâmico por status clínico (Todos, Ativo, Suspenso, Em Trânsito, Transplantado e Óbito) tanto por seletor dropdown quanto por pílulas interativas com badges coloridos e contadores atualizados instantaneamente.'
      },
      {
        title: 'Admissão Nefrológica Completa em 6 Abas',
        desc: 'Cadastro estruturado com Identificação (CPF/CNS e desambiguação de homônimos), Contatos com Busca de CEP, Convênio/APAC, Logística de Salão, Nefrologia (Histórico da 1ª diálise, Etiologia DRC, Alergias e Comorbidades) e Regulação de Transplante Renal (RBT).'
      },
      {
        title: 'Autocomplete Inteligente de Busca de Pacientes',
        desc: 'Campo de pesquisa em tempo real com dropdown flutuante idêntico ao módulo Assist, exibindo nome em negrito maiúsculo, CPF, salão e turno, com fechamento automático ao selecionar ou clicar fora.'
      },
      {
        title: 'Ronda Médica Presencial & Auditoria de Plantões',
        desc: 'Auditoria presencial de nefrologistas com seletor de data, atalhos de navegação e botão "Hoje", filtros de setor e turno, 6 KPIs em linha (Escalados, Presentes, Atrasos, Substituídos, Ausentes, Pendentes), ações rápidas em 1 clique e modal de registro sincronizado com o Nex-Ai.MED.'
      },
      {
        title: 'Autocompletar Instantâneo de CEP (ViaCEP)',
        desc: 'Preenchimento automático e imediato de Logradouro, Bairro, Cidade e Estado ao digitar o CEP e clicar em Buscar.'
      },
      {
        title: 'Comunicação Direta via WhatsApp em 1 Clique',
        desc: 'Atalhos integrados em cada linha de paciente, card e contato de emergência para abertura instantânea do WhatsApp com mensagem de suporte pré-formatada.'
      },
      {
        title: 'Central de Relatórios da Recepção',
        desc: 'Painel completo de inteligência do front-office com relatórios especializados categorizados para Censo Geral de Cadastros, Pacientes Ativos em Diálise, Mapa de Poltronas, Demografia, Acessos Vasculares, Modalidades de Terapia Renal, Fila de Transplante, Transporte Sanitário, Municípios de Origem, Convênios/SUS e Auditoria de Ronda Médica, com exportação em PDF e Excel.'
      }
    ],
    tutorial: [
      {
        title: 'Como Alternar entre as 3 Formas de Visualização',
        steps: [
          'No painel de Recepção, localize o controle "Visão:" na barra de ferramentas da aba Pacientes.',
          'Clique em "Compacto" (padrão) para uma tabela de alta densidade com linhas finas e máxima produtividade.',
          'Clique em "Normal" para visualização tabular detalhada com dados completos de recados e parentesco.',
          'Clique em "Cards" para exibir os pacientes em formato de crachás visuais com atalhos de WhatsApp, edição e alocação por salão/turno.'
        ]
      },
      {
        title: 'Como Filtrar Pacientes por Status Clínico',
        steps: [
          'Utilize o seletor "Status:" ou clique diretamente nas pílulas rápidas coloridas logo abaixo da barra de filtros.',
          'Clique em "Ativo", "Suspenso", "Em Trânsito", "Transplantado" ou "Óbito" para isolar o grupo desejado.',
          'Os contadores em cada pílula mostram o número exato de pacientes em cada situação na unidade selecionada.',
          'Para voltar a ver todos os pacientes, clique em "Todos" ou desmarque a pílula ativa.'
        ]
      },
      {
        title: 'Como Realizar a Admissão de um Paciente',
        steps: [
          'Acesse o módulo de Recepção e clique na aba "Pacientes".',
          'Clique no botão "+ Admissão" no canto superior direito.',
          'Preencha os dados de "Identificação" (Nome, CPF, CNS, Nascimento, Mãe, Sexo e Status).',
          'Na aba "Contatos", digite o CEP e clique em "Buscar" para preencher o endereço automaticamente; informe o telefone e os contatos de emergência/recado.',
          'Na aba "Convênio", cadastre o Pagante (SUS/Convênio Privado), número e validade da APAC.',
          'Na aba "Logística", defina a Unidade, Modalidade (HD/DP), Frequência, Turno, Salão e Poltrona.',
          'Na aba "Nefrologia", registre a Origem, Data da 1ª diálise, Etiologia da DRC, Tipo Sanguíneo/RH, Alergias e Comorbidades.',
          'Na aba "Transplante", informe a indicação, situação na fila RBT, centro transplantador e histórico obstétrico/transfusional.',
          'Clique em "Salvar Ficha do Paciente". Os dados ficam imediatamente disponíveis em todo o sistema.'
        ]
      },
      {
        title: 'Como Buscar Pacientes com o Autocomplete Rápido',
        steps: [
          'No campo "Paciente:" no topo da listagem, comece a digitar o nome, CPF ou CNS.',
          'Um dropdown flutuante exibirá instantaneamente os pacientes correspondentes com sala e turno.',
          'Ao clicar no paciente desejado, o campo é preenchido, o dropdown fecha suavemente e a tabela filtra o cadastro selecionado.'
        ]
      },
      {
        title: 'Como Filtrar e Exportar a Relação de Pacientes para Excel',
        steps: [
          'Utilize os seletores no topo da recepção: "Turno:", "Sala:", "Status:", "Tratamento:" (HD, CAPD, APD, etc.), "Tipo:" (Crônico, Agudo, Trânsito) ou "Dias:" (Seg/Qua/Sex, Ter/Qui/Sáb, etc.).',
          'A tabela reflete imediatamente o cruzamento de todos os filtros aplicados.',
          'Clique no botão verde "Exportar" com ícone de download ao lado do botão Admissão.',
          'O sistema gerará instantaneamente uma planilha Excel (.xlsx) com a lista filtrada contendo nome, CPF, CNS, nascimento, idade, convênio, tratamento, tipo, dias, sala, poltrona e status.'
        ]
      },
      {
        title: 'Como Utilizar a Central de Relatórios da Recepção',
        steps: [
          'Clique no botão "Relatórios" na barra superior do sistema ou no cabeçalho do módulo Nex-Ai.RECEPTION.',
          'Alterne entre as abas temáticas limpas: "Todos", "Pacientes", "Nefrologia", "Logística" ou "Ronda".',
          'Selecione o relatório desejado na barra lateral para carregar a prévia e os indicadores em tempo real.',
          'Ajuste os filtros de Turno, Sala, Status ou Período conforme o tipo de relatório.',
          'Clique em "PDF" para baixar o documento institucional com cabeçalho oficial ou "Excel" para exportar a planilha.'
        ]
      },
      {
        title: 'Como Auditar e Registrar a Ronda Médica Presencial',
        steps: [
          'Acesse a aba "Ronda" no módulo de Recepção.',
          'Utilize as setas (< e >) ou o botão "Hoje" para selecionar a data desejada.',
          'Filtre por Setor (Salão 1, Salão 2, etc.) ou Turno conforme necessário.',
          'Conforme os médicos comparecerem, utilize as ações rápidas do card: "✓ Presente", "⚠ Atraso", "🔄 Troca" ou "✕ Falta".',
          'Caso não haja escala agendada para a data ou deseje cadastrar um novo plantão na hora, clique em "+ Registrar Ronda", selecione o nefrologista, o setor, o turno e o horário de entrada.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como funciona a exportação em Excel dos pacientes na recepção?',
        resposta: 'O botão "Exportar" respeita rigorosamente os filtros ativos em tela (pesquisa por nome/CPF, turno, sala, status, tratamento e tipo). A planilha baixada traz colunas formatadas e autoajuste de largura para relatórios gerenciais e conferência imediata.'
      },
      {
        pergunta: 'Minha escolha de visualização (Compacto, Normal ou Cards) fica salva?',
        resposta: 'Sim. O sistema armazena automaticamente no navegador a última visualização selecionada por você. Ao acessar a recepção em novos acessos ou atualizar a página, sua visualização preferida é carregada imediatamente.'
      },
      {
        pergunta: 'Por que o cabeçalho exibe apenas .RECEPTION e o seletor de Unidade fica no topo?',
        resposta: 'O sistema adotou o Padrão Ouro de interface: a marca Nex-Ai e o seletor de Unidade ficam centralizados na barra superior global para evitar repetições, enquanto o cabeçalho do módulo foca no nome direto (.RECEPTION), subtítulo explicativo e atalhos rápidos de tela (como o botão Relatórios).'
      },
      {
        pergunta: 'Qual a diferença entre os 3 modos de visualização de pacientes?',
        resposta: 'O modo Compacto (padrão) exibe mais de 20 pacientes por tela em formato condensado para agilizar o atendimento da recepção. O modo Normal traz espaçamento tradicional com nomes de contatos de recado e parentesco. O modo Cards exibe uma grade responsiva com crachás visuais dos pacientes, alocação de sala/poltrona e botões de ação.'
      },
      {
        pergunta: 'Por que o card de APACs não aparece mais no topo do módulo de Recepção?',
        resposta: 'O card KPI de APACs foi removido para manter o painel limpo e focado no atendimento imediato da recepção (Pacientes, Ativos e Ronda Médica). A gestão aprofundada de APACs, renovações e auditoria continua disponível no módulo de Faturamento APAC (Nex-Ai.APAC).'
      },
      {
        pergunta: 'Onde foram parar as abas de Presença e Poltronas da Recepção?',
        resposta: 'O controle operacional diário de sessões, ganho de peso, sinais vitais e distribuição física de poltronas foi centralizado na aba "Escala" do módulo Assistencial (Nex-Ai.ASSIST), evitando duplicidade e otimizando a rotina do posto de enfermagem.'
      },
      {
        pergunta: 'Como a Ronda Médica se comunica com a escala dos médicos?',
        resposta: 'Toda auditoria ou registro de presença médica lançado na Recepção é sincronizado em tempo real com a coleção de escalas médicas do Firestore, refletindo de imediato no painel de escalas do módulo Nex-Ai.MED.'
      },
      {
        pergunta: 'Como as alterações feitas no cadastro de pacientes se refletem nos outros módulos?',
        resposta: 'O sistema utiliza uma Base Central Unificada (Master Patient Record). Ao salvar qualquer alteração (endereço, telefone, peso seco, alergias ou APAC), os novos dados são propagados instantaneamente para o Prontuário Clínico, Enfermagem, Faturamento APAC, Feed Assistencial e Agenda de Consultas.'
      },
      {
        pergunta: 'Como os endereços, telefones e novos pacientes foram importados do hospital?',
        resposta: 'O sistema consolidou a base mestre unificada com a planilha oficial do Hospital Regional de Betim (Novembro/2026), alcançando 2.089 pacientes. Atualizou com 100% de fidelidade os dados cadastrais e CPFs dos pacientes existentes e adicionou 1.398 novos pacientes em acompanhamento nefrológico ambulatorial conservador (TTO Con.), todos com CPFs padronizados, logradouros, bairros, municípios, CEPs, contatos telefônicos com grau de parentesco, nomes de mães e números CNS.'
      }
    ]
  },
  config: {
    id: 'config',
    name: 'Administração & T.I.',
    subtitle: 'Nex-Ai.CONFIG — Governança SaaS, Segurança & Procedimentos',
    color: '#8b5cf6',
    recursos: [
      {
        title: 'Backup Semanal do Financeiro (.CONFIG > Financeiro > Backup)',
        desc: 'Agendamento automático (padrão toda segunda-feira às 08:00, fuso Brasília) enviando planilhas .xlsx de Contas a Pagar, Contas a Receber e Acordos pelo SMTP configurado em settings/email (pré-configurado para financeiro@dialize.com.br), com resumo executivo no corpo, filtro de escopo (Completa ou Atual), disparo manual/teste e histórico de envios.'
      },
      {
        title: 'Política de Complexidade de Senhas Personalizável',
        desc: 'Parametrização por clínica do nível de segurança das senhas dos usuários: níveis Simples (4+ dígitos livres), Padrão (6+ caracteres com letras e números), Forte (8+ caracteres com maiúsculas) e Rigoroso (8+ caracteres com símbolos LGPD), com simulador interativo em tempo real.'
      },
      {
        title: 'Controle de Primeiro Acesso Obrigatório',
        desc: 'Possibilidade de ativar a exigência de troca compulsória de senha no primeiro login de novos colaboradores ou após redefinição administrativa de credenciais provisórias (desativado por padrão).'
      },
      {
        title: 'Expiração Periódica de Senhas (Conformidade & LGPD)',
        desc: 'Parâmetro ativável para exigir a renovação periódica das credenciais a cada 30, 60, 90 ou 180 dias, com notificação preventiva emitida 7 dias antes do vencimento (desativado por padrão).'
      },
      {
        title: 'Alteração Simplificada de Senha pelo Usuário',
        desc: 'Modal intuitivo acessível na barra superior (Navbar) e na tela inicial de portais (ModuleSelector), com medidor de força em tempo real, validação simultânea de critérios da clínica e confirmação instantânea.'
      },
      {
        title: 'Catálogo Central de Procedimentos',
        desc: 'Cadastro unificado de procedimentos cirúrgicos, intervencionistas e clínicos com parametrização de valores monetários (R$), código TUSS/SUS e interruptor de vigência ativo/inativo.'
      },
      {
        title: 'Gestão Central de Esquemas de Dias de Sessão',
        desc: 'Parametrização completa dos esquemas e dias de sessão de diálise oferecidos pela clínica (Segunda, quarta e sexta; Terça, quinta e sábado; etc.) com seleção interativa de dias da semana, frequência semanal calculada, ordenação de exibição e controle de ativação/desativação.'
      },
      {
        title: 'Visibilidade por Módulo (Cirurgias, Médico, Prontuário e APAC)',
        desc: 'Opções em caixas de seleção (checkboxes) para determinar com precisão em quais módulos do sistema cada procedimento deve ser exibido.'
      },
      {
        title: 'Ocultação de Valores nos Seletores',
        desc: 'Segurança e sigilo nas interfaces operacionais: nenhum seletor do sistema (Nex-Ai.MED, Nex-Ai.ASSIST) exibe os valores em R$ ao médico ou usuário durante a escolha do procedimento.'
      },
      {
        title: 'Controle de Acesso por Perfis (RBAC)',
        desc: 'Matriz granular de permissões por perfil (Leitura, Escrita ou Sem Acesso) para todos os módulos do ecossistema Nex-Ai CLINIC.'
      },
      {
        title: 'Exceções de Módulos por Usuário',
        desc: 'Permite liberar módulos extras além do perfil ou remover módulos herdados do perfil para um usuário específico, sem alterar o perfil dos demais.'
      },
      {
        title: 'Visualizações e Busca na Aba Usuários',
        desc: 'Alternância entre os modos Compacto (padrão, com todas as colunas visíveis na tela), Normal e Cards, além de busca rápida por nome, login, e-mail, perfil ou funcionário.'
      },
      {
        title: 'Gestão de Usuários, E-mail de Alertas & Senhas Provisórias',
        desc: 'Criação e manutenção de contas separando o Login de acesso do campo E-mail (utilizado para entrega real de avisos e notificações do sistema), com geração de senhas temporárias seguras e bloqueio instantâneo.'
      },
      {
        title: 'Aba Compras — Operação & Alertas de Prazo (Dia 16 e Dia 18)',
        desc: 'Nova aba dedicada em .CONFIG para alternar a operação de Compras (Autônomo vs Estoque) e programar alertas automáticos mensais por e-mail (1º aviso no dia 16 e último aviso no dia 18) para os usuários selecionados, disparados via e-mail de integração (integracao@dialize.com.br).'
      },
      {
        title: 'Servidor de E-mails SMTP & Logs de Disparo',
        desc: 'Parametrização do servidor corporativo de envio de e-mails para notificações de trocas de plantões, ordens de serviço e alertas.'
      },
      {
        title: 'Parametrização do Mural (.ASSIST) & Encaminhamento',
        desc: 'Controle central para ligar ou desligar o encaminhamento automático de novos comunicados do Mural para um e-mail de coordenação, além de ativar o modo temporário exclusivo para a enfermagem.'
      },
      {
        title: 'Validação e Teste do Canal de E-mail do Mural',
        desc: 'Botão de teste integrado que dispara um e-mail de teste formatado instantaneamente para conferir a entrega e a conectividade com a caixa de entrada.'
      }
    ],
    tutorial: [
      {
        title: 'Como Configurar o Nível de Dificuldade de Senhas da Clínica',
        steps: [
          'Acesse o módulo de T.I. (Nex-Ai.CONFIG) e clique na aba "Senhas".',
          'Escolha um dos 4 níveis pré-configurados clicando diretamente no card: "Simples" (4+ caracteres livres), "Padrão" (6+ caracteres com letras e números - recomendado), "Forte" (8+ caracteres com maiúsculas) ou "Rigoroso" (8+ caracteres com símbolos LGPD).',
          'Se desejar, personalize o comprimento mínimo e os requisitos específicos nas caixas de seleção.',
          'Use o campo "Simulador" para digitar senhas de exemplo e verificar em tempo real se seriam aprovadas ou reprovadas pela política configurada.',
          'Clique no botão "Salvar" para aplicar a política imediatamente a toda a instituição.'
        ]
      },
      {
        title: 'Como Ativar o Primeiro Acesso Obrigatório e a Expiração Periódica',
        steps: [
          'Acesse Nex-Ai.CONFIG e clique na aba "Senhas".',
          'Localize a seção "Controles". Ambos os recursos vêm desativados por padrão.',
          'Para forçar a troca no primeiro acesso de novos colaboradores ou senhas resetadas, clique na pílula do card "Primeiro Acesso" para alternar para "Ativo".',
          'Para definir um ciclo de expiração de senhas, clique na pílula do card "Expiração" para alternar para "Ativo" e selecione o ciclo desejado (30, 60, 90 ou 180 dias).',
          'Clique em "Salvar" no rodapé para sincronizar com as regras de acesso da clínica.'
        ]
      },
      {
        title: 'Como o Usuário Altera sua Senha no Sistema',
        steps: [
          'Em qualquer tela do sistema, clique no botão de chave "Senha" na barra superior (Navbar) ou no rodapé da tela inicial de portais (ModuleSelector).',
          'No modal que se abre, informe sua senha atual (se solicitada).',
          'Digite a nova senha desejada observando o medidor de força colorido e o checklist de critérios da clínica.',
          'Confirme a nova senha no campo de confirmação até que apareça a confirmação "Senhas conferem".',
          'Clique em "Salvar" para atualizar sua credencial de forma segura e instantânea.'
        ]
      },
      {
        title: 'Como Cadastrar e Gerenciar Esquemas de Dias de Sessão',
        steps: [
          'Acesse o módulo de T.I. (Nex-Ai.CONFIG) e clique na aba "Esquemas".',
          'Clique no botão "+ Novo" no canto superior direito.',
          'Digite a denominação do esquema (ex: "Segunda, quarta e sexta", "Segunda e quinta") ou clique nos botões dos dias da semana para preencher automaticamente.',
          'Defina a Frequência Semanal e a Ordem de Exibição nos seletores.',
          'Mantenha marcada a opção "Esquema ativo" e clique em "Cadastrar Esquema".',
          'Para pausar um esquema sem excluí-lo, clique diretamente na pílula "Ativo" para alternar para "Inativo". O esquema deixará de aparecer em novas admissões na recepção.'
        ]
      },
      {
        title: 'Como Configurar o Encaminhamento e Modo Temporário do Mural (.ASSIST)',
        steps: [
          'Acesse o módulo Nex-Ai.CONFIG e clique na aba "E-mail".',
          'Role até o card dedicado "Mural (.ASSIST)".',
          'Para encaminhar todas as novas postagens, ative o interruptor "Encaminhar Comunicados" e preencha o e-mail de destino no campo "Destinatário".',
          'Clique no botão "Testar" para disparar um e-mail de verificação imediato e validar o recebimento.',
          'Para restringir o mural temporariamente à equipe de enfermagem, ative o interruptor "Exclusivo Enfermagem (Temporário)".',
          'Clique em "Salvar" no rodapé da página para sincronizar as configurações com todo o sistema em tempo real.'
        ]
      },
      {
        title: 'Como Cadastrar um Novo Procedimento e Definir sua Visibilidade',
        steps: [
          'Acesse o módulo de T.I. (Nex-Ai.CONFIG) e clique na aba "Procedimentos".',
          'Clique no botão "+ Novo" no canto superior direito.',
          'Informe o Nome oficial do procedimento (ex: CONFECÇÃO DE FAV SIMPLES), o Código SUS/TUSS opcional e o Valor em R$.',
          'Na seção "Onde deve aparecer", marque os módulos desejados (Cirurgias, Médico, Prontuário e/ou APAC).',
          'Selecione a situação "Ativo" e clique em "Salvar". O procedimento estará imediatamente disponível nos módulos selecionados sem exibir os valores nos seletores.'
        ]
      },
      {
        title: 'Como Filtrar e Ajustar Valores de Procedimentos',
        steps: [
          'Na aba "Procedimentos", utilize a barra de busca por nome/código ou clique nos botões de filtro rápido ("Cirurgias", "Médico", "Prontuário", "APAC").',
          'Localize o procedimento desejado e clique no botão "Editar".',
          'Ajuste o valor monetário ou alterne os módulos autorizados e clique em "Salvar". Os novos valores sincronizam automaticamente com os honorários médicos.'
        ]
      },
      {
        title: 'Como Liberar ou Remover Módulos para um Usuário Específico',
        steps: [
          'Acesse Nex-Ai.CONFIG e abra a aba "Usuários".',
          'Na linha do usuário desejado, clique no botão "Módulos" (ou diretamente na pílula da coluna "Módulos"). Você também encontra a mesma grade dentro de "Editar" e "Novo".',
          'Marque um módulo bloqueado para liberá-lo como "Extra" ou desmarque um módulo do perfil para marcá-lo como "Removido".',
          'Se desejar voltar ao padrão original do perfil, clique em "Restaurar".',
          'Clique em "Salvar". O ajuste entra em vigor imediatamente para o usuário, sem afetar outros colaboradores do mesmo perfil.'
        ]
      },
      {
        title: 'Como Configurar Alertas de Prazo de Pedidos de Compra (Dia 16 e Dia 18)',
        steps: [
          'Primeiro garanta que os usuários tenham um endereço válido preenchido no campo "E-mail" dentro de Nex-Ai.CONFIG > Usuários.',
          'Acesse Nex-Ai.CONFIG e clique na aba "Compras".',
          'Mantenha o status "Ativo" e confira os dias configurados: Primeiro (padrão Dia 16), Último (padrão Dia 18) e Horário de Brasília.',
          'Na lista de Destinatários, marque os usuários que devem receber os lembretes (ou clique em "Cadastrar" caso algum ainda esteja sem e-mail) e adicione e-mails extras se necessário.',
          'Clique em "Salvar" para gravar na nuvem. O sistema enviará automaticamente pelo e-mail integracao@dialize.com.br nos dias 16 e 18, e você pode validar antes pelos botões "Testar 1º" ou "Testar Último".'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Qual o nível de dificuldade de senha mais recomendado para cada tipo de cliente?',
        resposta: 'O nível "Padrão" (mínimo de 6 caracteres combinando letras e números) é o mais recomendado para hospitais e clínicas gerais por aliar proteção sólida e facilidade de digitação. Para salões de hemodiálise com alta rotação em terminais rápidos, o nível "Simples" (4 dígitos livres) garante máxima agilidade operacional. Já para instituições com rígida auditoria de dados e conformidade estrita com LGPD, os níveis "Forte" ou "Rigoroso" garantem máxima blindagem.'
      },
      {
        pergunta: 'O que acontece quando o administrador altera a política de senhas da clínica?',
        resposta: 'A nova política entra em vigor imediatamente para qualquer nova criação de usuário ou alteração de senha realizada a partir daquele momento. Os usuários que já possuem senha cadastrada continuam acessando normalmente até decidirem realizar uma nova troca de credenciais.'
      },
      {
        pergunta: 'Como funciona o bloqueio de Primeiro Acesso?',
        resposta: 'Quando o controle "Primeiro Acesso" é ativado no Config, qualquer novo usuário ou colaborador que teve sua senha temporária gerada pelo administrador é recebido com o modal obrigatório de troca de senha logo após o login. O usuário não consegue fechar o modal até cadastrar uma nova senha pessoal definitiva que cumpra a política da clínica (ou clicar em "Sair" caso prefira encerrar a sessão).'
      },
      {
        pergunta: 'Como funciona a notificação preventiva de Expiração Periódica?',
        resposta: 'Se o controle de Expiração estiver ativo, o sistema monitora o tempo transcorrido desde a última alteração. Ao faltar 7 dias ou menos para a senha expirar, um alerta em destaque com botão rápido "Renovar" é exibido no topo da tela de portais (ModuleSelector) e sinalizado com um ponto indicador na chave do Navbar, permitindo que o colaborador renove sua credencial com tranquilidade antes do bloqueio.'
      },
      {
        pergunta: 'Como desativar o encaminhamento por e-mail ou reabrir o Mural para todos?',
        resposta: 'Basta acessar Nex-Ai.CONFIG > E-mail, rolar até o card "Mural (.ASSIST)" e desativar os interruptores correspondentes quando desejar. Ao salvar, a alteração é propagada em tempo real para todos os usuários logados.'
      },
      {
        pergunta: 'Como os esquemas cadastrados no Config refletem na Recepção?',
        resposta: 'Todos os esquemas cadastrados com status "Ativo" na aba "Esquemas" do Config alimentam automaticamente os seletores de frequência de diálise no cadastro/admissão de pacientes e no filtro da recepção, garantindo padronização institucional.'
      },
      {
        pergunta: 'Os médicos conseguem ver os valores dos procedimentos ao lançar na sua aba?',
        resposta: 'Não. Os valores monetários foram totalmente retirados da visualização no seletor de procedimentos. O sistema armazena e computa os valores internamente para a apuração da produção médica sem expor os números na tela de seleção.'
      },
      {
        pergunta: 'Como controlar se um procedimento aparece nas Cirurgias do Nex-Ai.ASSIST ou apenas no Nex-Ai.MED?',
        resposta: 'No cadastro de procedimentos do T.I., basta marcar ou desmarcar a caixa "Cirurgias (Nex-Ai.ASSIST)" e "Médico (Nex-Ai.MED)". O sistema filtra dinamicamente as listas de cada módulo de acordo com essas marcações.'
      },
      {
        pergunta: 'Liberar ou remover um módulo para um usuário altera o perfil de outros colaboradores?',
        resposta: 'Não. As exceções de módulos ficam salvas exclusivamente na conta daquele usuário (marcadas como "Extra" ou "Removido"), mantendo intactas as permissões padrão do perfil para todos os demais colaboradores.'
      },
      {
        pergunta: 'O que acontece ao desativar um procedimento?',
        resposta: 'Ao clicar no botão de situação e marcá-lo como "Inativo", o procedimento deixa de aparecer nas opções de lançamento de novos agendamentos e atendimentos, mas permanece registrado no histórico anterior para integridade contábil.'
      }
    ]
  },
  sesmt: {
    id: 'sesmt',
    name: 'Módulo SESMT',
    subtitle: 'Nex-Ai.SESMT — Segurança e Saúde no Trabalho',
    color: '#0891b2',
    recursos: [
      {
        title: 'Central Completa de Relatórios SESMT por Abas Ativas',
        desc: 'Central analítica unificada cobrindo todas as frentes ativas do SESMT (EPI, Extintores, Hidrantes, Subestação, Geradores, Resíduos, Copa, Exames ASO e Dossiê Geral de Evidências com fotos e links de vídeo), ocultando automaticamente relatórios de abas desativadas e exportando em Excel (.xlsx), PDF e Impressão.'
      },
      {
        title: 'Auditoria de Descarte de Lixo Infectante (RDC 222 / NR-32)',
        desc: 'Rotina especializada de vistoria de segregação hospitalar com checklist de 6 itens técnicos (saco branco leitoso, lixeira com pedal íntegro, limite de 2/3, identificação de infectante, separação estrita de perfurocortantes e uso de EPI), cálculo instantâneo de conformidade e comparativo setorial fiel ao padrão das auditorias (D.P, Salão 1, Salão 2, Salão 3).'
      },
      {
        title: 'Dashboard Dinâmico Alinhado às Abas Ativas',
        desc: 'Painel em tempo real com KPIs e gráficos filtrados exclusivamente pelas abas visíveis configuradas no .CONFIG > SESMT (EPI, Resíduos, Extintores, Hidrantes, Subestação, Geradores, Copa e Exames), garantindo aderência real sem exibir métricas de módulos ocultos.'
      },
      {
        title: 'Alertas Críticos e Integração com Assistência (.ASSIST)',
        desc: 'Detecção automática de setores com taxa de não conformidade ≥ 50% com emissão de alerta visual crítico no painel (SM-015) e publicação automática de aviso orientativo no Mural Clínico da Enfermagem (.ASSIST) para correção imediata das práticas de descarte no salão (SM-016).'
      },
      {
        title: 'Integração Completa com o Módulo BI (18 Indicadores)',
        desc: 'Alimentação contínua e em tempo real de 18 indicadores oficiais com metas regulamentares no Módulo BI, incluindo os 3 novos indicadores de biossegurança: Conformidade de Descarte Infectante (meta ≥ 95%), Taxa de Não Conformidade (meta ≤ 5%) e Total de Vistorias de Resíduos.'
      },
      {
        title: 'Inspeção Diária de EPI e Segurança (11 Itens)',
        desc: 'Checklist completo nos setores clínicos baseado na norma oficial com verificação de uso adequado de EPI, higienização das mãos, descarte de resíduos, conservação de EPI, limpeza dos ralos, adornos, cílios, bancadas, identificação química, fichas FDS e unhas.'
      },
      {
        title: 'Checklist Diário da Copa (7 Itens)',
        desc: 'Inspeção dedicada ao setor da Copa e nutrição com checagem de EPI, higienização, descarte, guarda de EPIs, ausência de adornos, limpeza de bancadas e requisitos de higiene das unhas.'
      },
      {
        title: 'Inspeção Semanal de Extintores (5 Critérios Normativos)',
        desc: 'Conferência técnica padronizada com os 5 critérios normativos: Mangueira/difusor, Lacre, Manômetro (faixa verde), Conservação do suporte e Sinalização, com classificação padronizada ABC, BC e CO₂.'
      },
      {
        title: 'Inspeção Semanal de Hidrantes',
        desc: 'Auditoria de caixas de hidrante, mangueiras, esguichos, chaves storz, registros e sinalização com identificação rápida de irregularidades.'
      },
      {
        title: 'Checklist Semanal da Subestação de Energia',
        desc: 'Nova aba "Subestação" para conferência semanal de Segurança e Acesso, Equipamentos Elétricos, Condições Ambientais, Sistema de Combate a Incêndio e Aterramento/Continuidade, com campos de Responsável e Técnico, evidência obrigatória por foto ou vídeo em itens N/C, alerta automático por e-mail, assinatura digital e impressão oficial A4.'
      },
      {
        title: 'Manutenção Preventiva dos Geradores',
        desc: 'Nova aba "Geradores" com especificações do Gerador CNVN (CUMMINS 313 KVA / 400L), registro de Horímetro Inicial/Final, checklists de Elétrica, Civil, Gerador 1 e Sistema de Combate a Incêndio, campos de Responsável e Técnico, exigência de foto ou vídeo e alerta automático por e-mail em itens N/C.'
      },
      {
        title: 'Layout Híbrido para Celular e Computador',
        desc: 'Interface inteligente que adapta automaticamente a visualização em cartões de toque amplos no celular/tablet ou em tabelas densas no computador, com alternador rápido de modo.'
      },
      {
        title: 'Atalhos de Agilidade em Campo',
        desc: 'Botões "Conformes" individuais por equipamento e botão mestre global para marcar 100% de conformidade com apenas 1 toque na tela do smartphone.'
      },
      {
        title: 'Assinatura Digital Touch',
        desc: 'Coleta de assinatura por toque ou caneta digital diretamente na tela do dispositivo portátil, mantendo também o campo de digitação do nome do responsável.'
      },
      {
        title: 'Impressão e Exportação de Fichas Oficiais',
        desc: 'Geração direta e impressão formatada idêntica ao modelo físico de prancheta das planilhas oficiais, pronta para auditorias da Vigilância Sanitária e fiscalização.'
      },
      {
        title: 'Gestão de Equipamentos & Ativos',
        desc: 'Cadastro e controle de extintores e hidrantes com alertas de validade de carga, recarga e teste hidrostático de 5 anos.'
      },
      {
        title: 'Evidências de Não Conformidade: Até 5 Fotos e Vídeo de 15s (Tablet)',
        desc: 'Ao marcar um item como Não Conforme em EPI, Copa, Resíduos, Subestação ou Geradores, o sistema exige ao menos 1 evidência — podendo anexar até 5 fotos e/ou gravar diretamente pela câmera ("Gravar") ou anexar um arquivo já existente da galeria ("Vídeo") com até 15 segundos. O envio conta com transporte resiliente em nuvem (Cloud Storage com fallback automático em blocos via Firestore e streaming HTTP `sesmtVideo`) e botão direto para Ver e Baixar.'
      },
      {
        title: 'Geração de PDF Individual em Todo o Histórico',
        desc: 'Todos os tipos de inspeção no Histórico do SESMT (EPI, Copa, Resíduos, Extintores e Hidrantes) possuem botão direto para gerar arquivo PDF completo contendo os dados, imagens das evidências e link clicável do vídeo para visualização ou download.'
      },
      {
        title: 'Exames Ocupacionais (ASO / NR-7)',
        desc: 'Controle completo de exames admissionais, periódicos, demissionais, retorno ao trabalho e mudança de função com alertas de vencimento (Vencidos, 7d, 14d, 30d e Em Dia), upload em nuvem (Cloud Storage), renovação e filtros sem exposição de dados salariais do RH.'
      },
      {
        title: 'Histórico Centralizado e Auditoria',
        desc: 'Consulta completa de inspeções com filtros por tipo (EPI, Copa, Resíduos, Extintores, Hidrantes), período, setor e turno, visualização de detalhes, player de vídeo e histórico de assinaturas colhidas.'
      }
    ],
    tutorial: [
      {
        title: 'Como Realizar a Vistoria de Descarte de Lixo Infectante',
        steps: [
          'Acesse o módulo SESMT e clique na aba "Resíduos" (ou no botão "+ Vistoria" no card de descarte).',
          'Selecione a data, horário, turno e o setor auditado (D.P, Salão 1, Salão 2, Salão 3 ou outro setor).',
          'Avalie os 6 itens regulamentares (saco branco, pedal da lixeira, limite 2/3, rótulo biológico, ausência de perfurocortante indevido e uso de EPI) como Conforme (C) ou Não Conforme (NC).',
          'Se houver desvios, descreva a observação e anexe ao menos 1 foto (até 5) ou 1 vídeo de até 15 segundos para cada item reprovado. O sistema automaticamente emitirá um aviso no Mural da Assistência (.ASSIST) e enviará alertas com os links das evidências.',
          'Preencha o responsável técnico, colha a assinatura digital touch e clique em "Salvar". Os indicadores do BI do mês serão recalculados imediatamente.'
        ]
      },
      {
        title: 'Como Acessar e Exportar os 26 Relatórios do SESMT',
        steps: [
          'No topo do módulo SESMT, clique no botão "Relatórios" (ou use o atalho Relatórios no Módulo BI ao filtrar o setor SESMT).',
          'Alterne entre as abas temáticas: "EPI", "Extintores", "Hidrantes", "Copa", "Resíduos" ou "Ativos".',
          'Para auditar o descarte infectante, selecione a aba "Resíduos" e abra o relatório "26. Descarte de Lixo Infectante por Local".',
          'Utilize os filtros de Período (Início e Fim), Setor e Turno para calibrar a amostragem.',
          'Clique em "Excel" para baixar a planilha (.xlsx), "PDF" para gerar o documento timbrado A4 ou "Imprimir" para impressão direta.'
        ]
      },
      {
        title: 'Como Monitorar a Seção Executiva de Resíduos e Alertas Críticos',
        steps: [
          'Acesse a aba "Painel" no módulo SESMT.',
          'Role até a seção "Descarte de Lixo Infectante" para visualizar os banners de Conformidade e Não Conformidade.',
          'Verifique a tabela comparativa (Local, Conforme, Desvios, Total, % Conforme e % Desvios) e o gráfico comparativo fiel aos slides de auditoria.',
          'Caso algum setor registre desvio ≥ 50%, o banner de alerta crítico vermelho indicará a necessidade de intervenção imediata da equipe.'
        ]
      },
      {
        title: 'Como Consultar os Indicadores de Resíduos no Módulo BI',
        steps: [
          'Acesse o Módulo BI (Painel Principal) no menu de navegação.',
          'No seletor de setor, escolha "SESMT - Segurança do Trabalho".',
          'Localize os cartões: "Conformidade no Descarte de Resíduos Infectantes" (meta ≥ 95%), "Taxa de Não Conformidade no Descarte" (meta ≤ 5%) e "Total de Vistorias de Resíduos".',
          'Analise a evolução histórica mensal (Abril/26, Maio/26, Junho/26, Julho/26) e o cumprimento das metas sanitárias.'
        ]
      },
      {
        title: 'Como Realizar o Checklist Diário de EPI (Setores Clínicos)',
        steps: [
          'Acesse a aba "EPI" no módulo SESMT.',
          'Selecione a data, horário, turno e o setor clínico desejado (ex: Salão Hemodiálise 1, Bloco Cirúrgico, Reuso, etc.).',
          'Avalie os 11 itens oficiais com Conforme (C), Não Conforme (NC) ou Não Avaliado (NA). Utilize o botão rápido "Conformes" se todos estiverem regulares.',
          'Informe o nome do Enfermeiro e do Técnico de Segurança, colha a assinatura touch na tela e clique em "Salvar".'
        ]
      },
      {
        title: 'Como Realizar o Checklist Diário da Copa',
        steps: [
          'Acesse a aba "Copa" no módulo SESMT.',
          'Confira a data, horário e turno de atendimento.',
          'Avalie os 7 itens específicos de boas práticas e segurança na Copa (EPI, mãos, resíduos, conservação, adornos, bancadas e unhas).',
          'Informe o Nutricionista e o Técnico de Segurança, colete a assinatura na tela e clique em "Salvar".'
        ]
      },
      {
        title: 'Como Imprimir a Ficha Física Oficial para Auditorias',
        steps: [
          'Acesse a aba "Histórico" no menu superior do SESMT.',
          'Localize a inspeção realizada na tabela ou nos cartões.',
          'Clique no botão "Imprimir" direto no registro ou abra "Detalhes" e clique em "Imprimir Ficha".',
          'O sistema gerará a folha padronizada oficial da prancheta contendo cabeçalho institucional, todos os itens pontuados e as assinaturas colhidas.'
        ]
      },
      {
        title: 'Como Cadastrar ou Editar Extintores e Hidrantes',
        steps: [
          'Acesse a aba "Equipamentos" no topo do módulo SESMT.',
          'Navegue entre as abas "Todos", "Extintores" ou "Hidrantes" para filtrar a visualização.',
          'Clique no botão "+ Novo" para cadastrar um novo equipamento.',
          'Preencha o código identificador (ex: EXT-22 ou HID-07) e selecione a Categoria (Extintor ou Hidrante).',
          'Selecione o Tipo padronizado (ABC, BC ou CO₂) e a Capacidade em kg (ex: 4 kg, 6 kg, 10 kg).',
          'Informe a data da última Recarga, a data de Validade da próxima recarga e o Teste Hidrostático quinquenal.',
          'Clique em "Salvar" para disponibilizar o equipamento imediatamente nas vistorias e relatórios.'
        ]
      },
      {
        title: 'Como Utilizar as Ações de Equipamentos (Recarga, Teste, Ficha e Etiquetas)',
        steps: [
          'Na tabela ou nos cartões da aba "Equipamentos", localize o equipamento desejado.',
          'Clique no botão "Recarga" (ícone verde de retorno) para registrar uma nova recarga anual: o sistema calcula automaticamente a próxima validade (+1 ano) e permite salvar fornecedor e selo INMETRO.',
          'Clique no botão "Teste" (ícone azul de escudo) para registrar o teste hidrostático: o sistema calcula automaticamente a nova validade quinquenal (+5 anos).',
          'Clique no botão "Ficha" para consultar a Ficha Técnica completa com todas as especificações e histórico de manutenções.',
          'Clique no botão "Etiqueta" para gerar e imprimir a etiqueta oficial de inspeção com vistos mensais para fixar no equipamento.',
          'Utilize os botões globais "Inventário" (para imprimir o censo geral patrimonial) e "Sincronizar" (para atualizar os dados em nuvem).'
        ]
      },
      {
        title: 'Como Registrar Não Conformidades com Fotos por Item no Tablet e Disparar Alerta por E-mail',
        steps: [
          'No formulário de Vistoria de Resíduos ou Checklist de EPI, selecione o Setor auditado (incluindo Lavatório, Recepção 2 ou Consultórios).',
          'Ao identificar desvios sanitários ou irregularidades de EPI, marque o item reprovado como "Não Conforme" (ou selecione os itens de desvio).',
          'O item marcado abrirá imediatamente sua própria seção de Evidência Fotográfica: clique no ícone da Câmera para disparar a lente do tablet ou no Anexo para escolher uma foto da galeria.',
          'Cada item marcado como não conforme deve possuir sua respectiva foto. O sistema bloqueia o salvamento e alerta se algum item reprovado estiver pendente de foto.',
          'A foto de cada item é automaticamente otimizada e comprimida via Canvas no navegador em menos de 1 segundo (~100KB), mantendo alta resolução para auditoria sem lentidão.',
          'Os campos de "E-mail 1" e "E-mail 2" virão preenchidos automaticamente com base no setor auditado, podendo ser alterados livremente.',
          'Descreva a Ação Imediata adotada, colha a rubrica do responsável e clique em "Salvar Vistoria". O sistema grava a vistoria com segurança em nuvem e em cache local no tablet, despacha o e-mail de alerta corporativo com todas as fotos anexadas e exibe na tela a confirmação com os endereços de e-mail notificados.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Quais são as ações rápidas disponíveis na aba Equipamentos do SESMT?',
        resposta: 'Cada extintor e hidrante conta com ações diretas: 1) Recarga rápida (atualiza recarga e validade para +1 ano); 2) Teste Hidrostático rápido (atualiza para +5 anos); 3) Ficha Técnica completa com histórico; 4) Impressão de Etiqueta individual de inspeção com visto mensal; 5) Edição cadastral (CRUD); 6) Alteração de Status operacional (Ativo, Em Manutenção ou Inativo); e 7) Exclusão com confirmação.'
      },
      {
        pergunta: 'Quais são os tipos de extintores e os 5 critérios de inspeção semanal?',
        resposta: 'Conforme as normas NBR 12962 e NBR 12693, os extintores são classificados em ABC (pó polivalente), BC (gás carbônico e pó para líquidos) e CO₂ (dióxido de carbono). O checklist semanal inspeciona 5 critérios: 1) Mangueira/difusor; 2) Lacre; 3) Manômetro (na faixa verde); 4) Conservação do suporte; e 5) Sinalização.'
      },
      {
        pergunta: 'Quais são os 26 relatórios disponíveis no módulo SESMT?',
        resposta: 'A Central de Relatórios possui 26 relatórios divididos em 6 áreas: EPI (5 relatórios), Extintores (5 relatórios), Hidrantes (5 relatórios), Copa (5 relatórios), Resíduos Infectantes (Relatório 26 - Descarte de Lixo Infectante por Local) e Ativos/Gestão Estratégica (5 relatórios).'
      },
      {
        pergunta: 'Como o registro de vistorias de resíduos alimenta o Módulo BI?',
        resposta: 'Ao salvar uma vistoria na aba "Resíduos", o sistema totaliza as vistorias do mês e calcula automaticamente a taxa de conformidade e de não-conformidade, atualizando os 3 indicadores do SESMT no BI em tempo real, sem necessidade de digitação manual.'
      },
      {
        pergunta: 'O que acontece quando um setor atinge 50% ou mais de não conformidade no descarte?',
        resposta: 'O painel do SESMT ativa um banner vermelho de Alerta Crítico (SM-015) indicando alto risco de biossegurança, e o sistema publica uma notificação de orientação no Mural da Enfermagem (.ASSIST) (SM-016) para que os responsáveis pelo salão realizem alinhamento imediato com os colaboradores.'
      },
      {
        pergunta: 'Como os relatórios do SESMT podem ser exportados?',
        resposta: 'Todos os 26 relatórios contam com exportação nativa em planilha Excel (.xlsx), documento PDF timbrado formatado em folha A4 e botão de Impressão direta do navegador com layout otimizado.'
      },
      {
        pergunta: 'Os checklists de Resíduos, Copa e de EPI atendem aos requisitos das auditorias sanitárias?',
        resposta: 'Sim. Os formulários foram desenhados com base estrita nas normas RDC 222/Anvisa e NR-32/MTE, registrando data, hora, turno, setor, responsáveis e assinatura digital comprovada.'
      },
      {
        pergunta: 'Como funciona a alternância entre Modo Cartões e Modo Tabela?',
        resposta: 'No topo de cada formulário e na aba de histórico existe um seletor visual com os botões "Cartões" e "Tabela". Em telas menores (celulares e tablets), o sistema já abre automaticamente no modo Cartões para facilitar a operação portátil.'
      },
      {
        pergunta: 'Por que a foto é obrigatória em CADA item não conforme no SESMT?',
        resposta: 'Para garantir rigor de auditoria sanitária e respaldo legal perante a Vigilância Sanitária (VISA) e o Ministério do Trabalho (NR-32/NR-1). O sistema atrela a foto comprobatória diretamente a cada item avaliado que foi reprovado, bloqueando o salvamento se qualquer desvio estiver sem foto. Ao salvar, um único e-mail consolidado é disparado para os responsáveis contendo o detalhamento de cada item e suas respectivas fotos.'
      },
      {
        pergunta: 'Como funciona o preenchimento automático de e-mails de alerta por setor?',
        resposta: 'Ao selecionar o setor inspecionado (ex: Lavatório, Salão 1, Copa, Consultórios), o sistema preenche automaticamente os e-mails das lideranças e do SESMT responsáveis pela área. O auditor pode revisar, editar ou adicionar destinatários diretamente na tela do tablet antes de salvar.'
      },
      {
        pergunta: 'Quais novos setores foram incorporados ao módulo SESMT?',
        resposta: 'Foram incluídos os setores Lavatório, Recepção 2 e Consultórios em todos os checklists diários (Resíduos e EPI), no Gerenciador de Equipamentos de Incêndio (Extintores e Hidrantes), na aba de Histórico e na Central de Relatórios Regulamentares.'
      }
    ]
  },
  reuse: {
    id: 'reuse',
    name: 'Reuso de Dialisadores',
    subtitle: 'Nex-Ai.REUSE — Reprocessamento & Capilares',
    color: '#06b6d4',
    recursos: [
      {
        title: 'Contador de Ciclos (0 a 20)',
        desc: 'Controle de reprocessamento com teto rígido de 20 utilizações regulamentares (RDC 11/2014) e faixas visuais de alerta (Normal até 17, Atenção em 18-19 e Crítico em 20).'
      },
      {
        title: 'Presença e Falta por Exceção',
        desc: 'Incremento automático de +1 por presença e estorno de -1 por falta, com trava de segurança que bloqueia presenças quando o limite de 20 utilizações for atingido.'
      },
      {
        title: 'Leitor de Código de Barras / QR Code de Bancada',
        desc: 'Campo de escaneamento rápido com foco automático na sala de reuso para localização imediata do capilar ao bipar leitor USB ou Bluetooth.'
      },
      {
        title: 'Sincronização Direta de Pacientes da Clínica',
        desc: 'Botão de importação em 1 clique que busca os pacientes cadastrados na base central da clínica e dimensiona automaticamente o modelo de capilar pelo peso.'
      },
      {
        title: 'Dimensionamento de Capilar por Peso',
        desc: 'Cálculo algorítmico do modelo ideal de alta permeabilidade (>100kg B22H, >90kg B21H, >80kg B20H, >60kg B18H e <=60kg B16H) com opção de fixação manual por exceção médica.'
      },
      {
        title: 'Cálculo de Volume Prime (Residual)',
        desc: 'Determinação automática do Prime Final aceitável (PF = PI * 0,80), garantindo conformidade com a perda máxima de 20% do volume capilar inicial.'
      },
      {
        title: 'Gestão de Trocas e Descarte Precoce',
        desc: 'Registro completo de trocas com seleção entre limite de 20 usos ou descarte precoce por complicação (Coagulação, Ruptura, Baixa Prime, etc.), com lote e operador.'
      },
      {
        title: 'Impressão de Etiquetas Térmicas (Zebra ZPL & HTML)',
        desc: 'Geração de etiquetas térmicas padronizadas (102x44mm) com QR Code individual, dados de filiação, sorologias fixas e primeiro uso para impressoras Zebra ou convencionais.'
      },
      {
        title: 'Exportação em Planilha Excel (.xlsx)',
        desc: 'Exportação nativa de dados de trocas, descartes, censo e aproveitamento em formato Excel (.xlsx) com layout pronto para auditorias sanitárias.'
      },
      {
        title: 'Gráfico Histórico de Aproveitamento com Recharts',
        desc: 'Painel analítico com curva histórica mensal dos últimos 6 meses comparando o aproveitamento dos Salões 1, 2 e 3 com a meta regulamentar de 85%.'
      },
      {
        title: 'Mapa Físico de Boxes e Poltronas',
        desc: 'Visualização espacial da clínica em 8 boxes por 4 posições por salão e turno, com indicação visual de status e pacientes alocados.'
      },
      {
        title: 'Central de 5 Relatórios Regulamentares',
        desc: 'Central especializada com Censo de Dialisadores, Limite e Atenção, Histórico de Trocas, Aproveitamento por Salão e Rastreabilidade de Lotes.'
      }
    ],
    tutorial: [
      {
        title: 'Como Registrar Presença ou Falta Diária',
        steps: [
          'Acesse o módulo .REUSE e abra a aba "Painel".',
          'Utilize os filtros de Salão e Turno ou a barra de busca para localizar o paciente.',
          'Clique no botão "Presença" para computar +1 uso no dialisador do paciente.',
          'Caso o paciente tenha faltado, clique em "Falta" para estornar -1 no contador.',
          'Se o capilar já estiver com 20 usos, o botão de presença estará travado, exigindo a troca prévia.'
        ]
      },
      {
        title: 'Como Bipar o Dialisador na Bancada de Reuso',
        steps: [
          'Na bancada de lavagem, posicione o cursor no campo "Escanear Código de Barras / QR Code".',
          'Aponte o leitor de código de barras ou câmera para o QR Code / Barcode impresso na etiqueta do capilar.',
          'O sistema localizará instantaneamente o paciente na lista e destacará suas informações em tela.',
          'Confirme a presença ou abra a rotina de troca diretamente pelo cartão do paciente.'
        ]
      },
      {
        title: 'Como Realizar a Troca de um Capilar',
        steps: [
          'No cartão ou linha do paciente, clique no botão "Trocar".',
          'Selecione se a troca é por "Limite 20 Usos" ou "Descarte Precoce".',
          'Se for descarte precoce, selecione a justificativa clínica (ex: Coagulação de Fibras, Baixa Prime, Ruptura).',
          'Confira o modelo do novo capilar e informe o número do lote (opcional).',
          'Clique em "Confirmar" para zerar o contador do paciente e gravar o histórico de troca.'
        ]
      },
      {
        title: 'Como Importar Pacientes da Base da Clínica',
        steps: [
          'Na aba "Pacientes", clique no botão "Importar" no topo direito.',
          'O sistema buscará os pacientes da unidade ativa na base central e importará os novos cadastros.',
          'Os capilares serão calculados automaticamente conforme a faixa de peso de cada paciente.',
          'Uma mensagem confirmará a quantidade exata de pacientes sincronizados.'
        ]
      },
      {
        title: 'Como Imprimir Etiquetas Térmicas com QR Code',
        steps: [
          'Acesse a aba "Etiquetas".',
          'Defina o Prime Inicial padrão (ex: 115 mL) — o Prime Final será calculado automaticamente em 92 mL.',
          'Selecione os pacientes desejados ou clique em "Marcar Todos".',
          'Clique em "Imprimir" para enviar para a impressora pelo diálogo do navegador ou "ZPL" para copiar os comandos Zebra.'
        ]
      },
      {
        title: 'Como Realizar Avaliação Nutricional com Motor de Busca de Pacientes',
        steps: [
          'No módulo ".MULTI", acesse a aba "Nutrição" e selecione a sub-aba "Pacientes".',
          'Clique no botão "+ Avaliação" para abrir a janela de consulta e avaliação nutricional.',
          'No motor de busca de pacientes, digite o nome, CPF, prontuário ou turno do paciente, ou selecione diretamente na lista de pacientes cadastrados na clínica.',
          'Ao selecionar o paciente, o sistema carrega automaticamente seus dados cadastrais, peso seco e consulta o histórico laboratorial no LIS (fósforo, potássio e cálcio), sugerindo condutas dietéticas com base nos exames.',
          'Preencha as informações antropométricas (altura, IMC automático, apetite, ingestão hídrica) e a conduta nutricional e clique em "Salvar".',
          'Na tabela de registros, utilize o botão "Editar" para atualizar consultas anteriores ou "Exames" para consultar o histórico laboratorial completo.'
        ]
      },
      {
        title: 'Como Enviar o Link Público de Avaliação Psicológica (/psicologia) e Analisar KPIs',
        steps: [
          'No módulo ".MULTI", acesse a aba "Psicologia" e mantenha selecionada a sub-aba "Anamnese".',
          'Clique no botão "Link" para gerar o QR Code e copiar o endereço público curto (https://nexa-index.web.app/psicologia) sem login e sem senha.',
          'Envie ao paciente via WhatsApp ou abra no tablet da recepção/salão; o paciente informa o CPF válido (11 dígitos) para pré-preenchimento e vínculo automático ao prontuário.',
          'Monitore os 6 KPIs clicáveis (Respondidos, Prioritários, Solicitações, Ansiedade, Sono e Apoio) e os 4 cards analíticos (Emocional, Sono, Apoio e Assuntos).',
          'Clique em "Editar" para registrar a conduta psicológica, CRP e status de acompanhamento, ou em "Exportar" para baixar a planilha Excel (.xlsx).'
        ]
      },
      {
        title: 'Como Exportar Relatórios em Excel (.xlsx)',
        steps: [
          'Acesse a aba "Trocas" ou clique no botão "Relatórios" no cabeçalho do módulo.',
          'Selecione o relatório ou aplique os filtros de salão e turno desejados.',
          'Clique no botão "Exportar" ou "Excel (.xlsx)".',
          'A planilha formatada será baixada imediatamente no seu computador.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Qual o limite máximo regulamentar de utilizações de um dialisador?',
        resposta: 'Conforme a RDC 11/2014 da ANVISA, cada dialisador de hemodiálise pode ser reutilizado até o limite estrito de 20 vezes, desde que preserve seu volume residual capilar (Prime) em pelo menos 80% do valor inicial e passe no teste de integridade.'
      },
      {
        pergunta: 'O que acontece quando o dialisador atinge 20 usos?',
        resposta: 'O sistema sinaliza o paciente com badge vermelho "Crítico" e bloqueia rigidamente o botão de presença. Para dar continuidade às sessões do paciente, o operador deve obrigatoriamente registrar a troca do capilar no botão "Trocar".'
      },
      {
        pergunta: 'Como o modelo do capilar é calculado a partir do peso?',
        resposta: 'O sistema utiliza a regra padrão de alta permeabilidade: acima de 100 kg utiliza B22H; entre 90 e 100 kg utiliza B21H; entre 80 e 90 kg utiliza B20H; entre 60 e 80 kg utiliza B18H; e até 60 kg utiliza B16H. Se houver prescrição médica específica, o operador pode marcar a opção "Exceção Clínica" para fixar o modelo manualmente.'
      },
      {
        pergunta: 'O que significa a fórmula de Prime Final (PF)?',
        resposta: 'O Prime Inicial (PI) é o volume interno das fibras capilares medido antes do primeiro uso. O Prime Final (PF) é o volume mínimo tolerável (PF = PI * 0,80). Se o volume residual cair abaixo de 80%, o capilar deve ser descartado precocemente por "Baixa Prime / BP".'
      },
      {
        pergunta: 'Posso usar impressoras térmicas Zebra ZD220 / ZD230?',
        resposta: 'Sim. O sistema gera código nativo ZPL (Zebra Programming Language) de 203 DPI para bobinas de 102x44mm, incluindo código de barras Code-128 e QR Code, além de oferecer o modo HTML responsivo para impressoras laser ou jato de tinta.'
      },
      {
        pergunta: 'Como é calculada a taxa de aproveitamento no painel?',
        resposta: 'A taxa de aproveitamento mede o percentual de vida útil que os capilares trocados alcançaram antes de sair de circulação em relação aos 20 usos possíveis. Uma taxa de 85% ou superior indica excelente controle de heparinização e baixo índice de descarte precoce.'
      }
    ]
  },
  multi: {
    id: 'multi',
    name: 'Equipe Multidisciplinar',
    subtitle: 'Nex-Ai.MULTI — Cuidado Multiprofissional Integrado',
    color: '#8b5cf6',
    recursos: [
      {
        title: 'Anamnese Social Completa (31 Questões)',
        desc: 'Formulário oficial do Serviço Social para pacientes renais contendo 31 perguntas abrangendo identificação, diálise, moradia, saneamento, renda, BPC/INSS, transporte municipal e segurança alimentar.'
      },
      {
        title: 'Link Público Curto (/social) com CPF Obrigatório',
        desc: 'Rota pública curta (https://nexa-index.web.app/social) acessível sem login e sem senha, com QR Code e envio por WhatsApp. Exige CPF válido (11 dígitos) para buscar e vincular automaticamente o paciente cadastrado, gravando diretamente no banco real multi_social_anamnesis.'
      },
      {
        title: 'KPIs & Cards Analíticos da Aba Social',
        desc: '6 KPIs clicáveis (Respondidos com vinculados, Prioritários, Alimentos, Transporte, Risco e Contato) e 4 cards analíticos em tempo real com barras proporcionais (Renda, Moradia, Transporte e Apoio).'
      },
      {
        title: 'Ficha de Anamnese Nutricional – TRS (HD / DP) com Link Exclusivo (/trs)',
        desc: 'Sub-aba independente "TRS" em Nutrição (ao lado de Pacientes e Anamnese) para o 2º formulário oficial Dialize: Identificação, Triagem Clínica/GI/Renal, Contexto Social/Hábitos/Exame Físico, Recordatório Alimentar 24h (6 refeições + sal) e Antropometria/Necessidades/Conduta. Opera na coleção própria multi_nutrition_trs com link público exclusivo (/trs), vínculo obrigatório por CPF, 6 KPIs clicáveis (Respondidos, Risco, Sintomas, Diurese, Sal, Suplemento), 4 cards analíticos (Apetite, Sintomas, Diurese, Mobilidade), PDF oficial de 2 páginas e exportação Excel (.xlsx).'
      },
      {
        title: 'Escore MIS Completo (Kalantar-Zadeh et al., 2001) Integrado ao LIS e .BI',
        desc: 'Protocolo validado de Desnutrição e Inflamação (0 a 30 pontos) totalmente conectado: as respostas do paciente no /nutricao pré-preenchem os Itens 1 a 4, o cadastro estima o tempo em diálise (Item 5), o IMC pontua automaticamente o Item 8 e os exames laboratoriais LIS (Albumina e TIBC/CTLF) pontuam os Itens 9 e 10. Inclui Guia Rápido de exame físico (Itens 6 e 7), PDF oficial A4 e atualização automática dos indicadores "Risco Nutricional (Escore MIS > 5)" e "Escore MIS Médio" no módulo .BI.'
      },
      {
        title: 'Avaliação Nutricional Completa com Link Público (/nutricao) e CPF Obrigatório',
        desc: 'Sub-aba "Anamnese" em Nutrição com todas as perguntas oficiais do Relatório de Avaliação e Conduta Nutricional (identificação, tratamento, antropometria com cálculo automático de IMC e classificação, apetite, mastigação, deglutição, intestino, náuseas, lesões de pele, hábitos alimentares e consumo frequente). Possui rota pública curta sem login/senha (https://nexa-index.web.app/nutricao), QR Code, envio por WhatsApp, vínculo obrigatório por CPF na Cloud Function lookupPatientByCpfForNutrition, banco real multi_nutrition_anamnesis, 6 KPIs clicáveis (Respondidos, Risco, Apetite, Deglutição, Náuseas, Lesões), 4 cards analíticos (Apetite, IMC, Intestino, Consumo) e exportação em Excel (.xlsx).'
      },
      {
        title: 'Versão Editável do Serviço Social',
        desc: 'Visão clínica completa que permite à assistente social preencher diretamente ou editar/complementar qualquer resposta dada pelo paciente a qualquer momento.'
      },
      {
        title: 'Cálculo de Alertas de Vulnerabilidade',
        desc: 'Identificação preditiva automática de riscos sociais graves: Sem Renda Familiar, Insegurança Alimentar, Dificuldade no Transporte, Risco de Continuidade e Ausência de Rede de Apoio.'
      },
      {
        title: 'Controle Clínico de Fisioterapia',
        desc: 'Registro completo de acompanhamento fisioterapêutico por paciente e mês: sessões realizadas, estado geral (bom/regular), aderência ao plano motor, queixas de dor, déficit de mobilidade, fraqueza muscular e incapacidade funcional.'
      },
      {
        title: 'Painel Analítico de Fisioterapia e Gráficos BI',
        desc: 'Métricas executivas em tempo real com gráficos de distribuição de demandas (espontânea vs busca ativa), evolução mensal de sessões e pizza de aderência do paciente.'
      },
      {
        title: 'Vínculo Inteligente com Cadastro de Pacientes',
        desc: 'Integração direta com o motor de busca global de pacientes do sistema, associando prontuário, turno e salão automaticamente a cada ficha fisioterapêutica.'
      },
      {
        title: 'Avaliação Psicológica Completa com Link Público (/psicologia) e CPF Obrigatório',
        desc: 'Sub-aba "Anamnese" em Psicologia com todas as 22 perguntas oficiais do Relatório de Avaliação e Conduta da Psicologia (identificação, tipo/turno de tratamento, sentimento nas últimas 2 semanas, estado emocional, sono, autoestima, ansiedade, significado da hemodiálise, dificuldades, rede e carência de apoio, histórico psicológico/psiquiátrico, medicações, hábitos, solicitação e assunto de conversa). Conta com link público curto (/psicologia), QR Code, envio via WhatsApp, vínculo obrigatório por CPF na Cloud Function lookupPatientByCpfForPsychology, 6 KPIs clicáveis (Respondidos, Prioritários, Solicitações, Ansiedade, Sono, Apoio), 4 cards analíticos e exportação em Excel (.xlsx).'
      },
      {
        title: 'Evoluções de Psicologia',
        desc: 'Registro clínico de atendimentos, suporte emocional, adaptação ao tratamento dialítico, avaliação de humor e adesão ao tratamento.'
      },
      {
        title: 'Avaliação Nutricional Renal com Integração Laboratorial',
        desc: 'Acompanhamento de peso seco, cálculo automático de IMC, controle de fósforo/potássio com sugestão automática a partir dos resultados de exames laboratoriais importados do LIS (2.189 sessões), visualização rápida de histórico de exames e orientação de conduta personalizada.'
      },
      {
        title: 'Gestão Completa de Sobras e Desperdício de Alimentos (100% Nuvem NexAi-CLINIC)',
        desc: 'Migração integral e definitiva do ecossistema NexAi-FOOD para as coleções oficiais do Firestore do Nex-Ai CLINIC: Dashboard executivo de perdas financeiras (Hoje, 7 dias, Período e Produtos Ativos), gráficos dinâmicos de histórico (Barras, Linhas, Área por dia ou semana em R$ ou Qtd), Top produtos descartados (Donut, Pizza, Barras) e ranking percentual de descarte, operando de forma autônoma sem dependência de serviços externos.'
      },
      {
        title: 'Controle e Solicitação de Marmitas de Colaboradores (Exclusivo Almoço)',
        desc: 'Sub-aba "Marmitas" na Nutrição situada imediatamente antes da aba "Pacientes", integrada ao Portal Mobile (/marmitas) que pode ser instalado como App no celular (Android e iPhone). Focado exclusivamente em refeições de almoço, permite ao colaborador pedir no próprio dia (até as 09:30) ou reservar para o dia seguinte até as 16:00 da véspera. Inclui contadores em tempo real, check-in de entrega/retirada, horários configuráveis, modalidade de cobrança (Coparticipação ou Integral), gerador de QR Code e exportador de lista para WhatsApp do fornecedor.'
      },
      {
        title: 'Registro e Rastreamento de Sobras por Área da Cozinha',
        desc: 'Registro diário de descartes e sobras limpas categorizadas por área de produção (Cozinha Quente, Saladas, Buffet, Padaria, Bebidas), cálculo automático de perda financeira com base no custo unitário do alimento e histórico auditável.'
      },
      {
        title: 'Entradas e Aquisições de Alimentos',
        desc: 'Lançamento de suprimentos e compras de refeições com quantidade recebida, custo de aquisição, valor total, fornecedor/NF e gráfico histórico de recebimento de suprimentos.'
      },
      {
        title: 'Balanço de Aproveitamento e Consumo Real (%)',
        desc: 'Cruzamento matemático de Entradas vs Sobras calculando o volume e valor consumido real de cada alimento e a taxa de aproveitamento (%), com badges de eficiência (Excelente >=90%, Bom 75-89%, Alerta <75%) e gráficos comparativos de barras agrupadas.'
      },
      {
        title: 'Previsão Preditiva de Compras com Inteligência Artificial',
        desc: 'Algoritmo preditivo de reposição com seleção de horizonte (7, 14, 21 e 30 dias) e margem de segurança configurável, estimando investimento total, economia projetada ao mitigar descartes históricos e recomendações estratégicas de compra por IA.'
      },
      {
        title: 'Catálogo de Alimentos, Refeições e Custos Unitários',
        desc: 'Cadastro e manutenção do portfólio de alimentos, marmitex de pacientes e colaboradores, lanches e sopas, unidades de medida (un, kg, g, l, ml, porção), custo unitário em reais e ativação/inativação com 1 clique.'
      },
      {
        title: 'Painel Integrado de Vulnerabilidade',
        desc: 'Visão consolidada com indicadores-chave (KPIs), gráficos de moradia e benefícios, e lista prioritária de pacientes em alta vulnerabilidade social.'
      },
      {
        title: 'Exportação em Excel (.xlsx)',
        desc: 'Download em formato de planilha nativa das anamneses sociais, histórico de vulnerabilidades, controles de fisioterapia e atendimentos da equipe multidisciplinar.'
      }
    ],
    tutorial: [
      {
        title: 'Como Registrar Atendimento e Indicadores de Fisioterapia',
        steps: [
          'No módulo ".MULTI", acesse a aba "Fisioterapia".',
          'Utilize os seletores de mês no topo para navegar entre Outubro, Setembro, Agosto, Julho, Junho ou visualizar o histórico completo.',
          'Clique no botão "+ Sessão" para abrir o modal de lançamento.',
          'Digite o nome do paciente no campo com motor de busca integrado e selecione o registro desejado.',
          'Informe o total de sessões realizadas no mês, turno, salão, estado do paciente (Bom ou Regular), aderência, queixas (Dor, Mobilidade, Fraqueza, Incapacidade) e tipo de demanda.',
          'Clique em "Salvar" para registrar a ficha e atualizar em tempo real os indicadores no módulo BI.'
        ]
      },
      {
        title: 'Como Analisar Indicadores de Fisioterapia no Módulo BI',
        steps: [
          'Acesse o módulo de Inteligência / BI (.BI) ou Painel de Indicadores da Qualidade.',
          'Filtre pelo setor "Fisioterapia".',
          'Visualize as metas e séries históricas de taxa de aderência, prevalência de dor, déficit motor e sessões realizadas ao longo de todos os meses apurados.'
        ]
      },
      {
        title: 'Como Gerar Link de Anamnese Social para Enviar ao Paciente',
        steps: [
          'Acesse o módulo ".MULTI" e clique na aba "Social".',
          'Na tabela de anamneses ou no botão "+ Anamnese", localize o paciente desejado.',
          'Clique no botão "Enviar" (ícone do WhatsApp/compartilhamento) na coluna de ações.',
          'No modal de compartilhamento, clique em "Abrir WhatsApp" para disparar a mensagem pré-formatada ou em "Copiar Link" para colar onde preferir.',
          'O paciente acessará uma interface limpa, acolhedora e responsiva para responder em 5 etapas no celular.'
        ]
      },
      {
        title: 'Como Preencher ou Editar a Anamnese na Versão do Serviço Social',
        steps: [
          'Na aba "Social", clique no botão "+ Anamnese" para criar um novo registro ou clique no ícone "Editar" em uma anamnese existente.',
          'Selecione o paciente do cadastro central da clínica no seletor do topo.',
          'Navegue pelas abas temáticas ("Diálise", "Civil", "Habitação", "Benefícios", "Transporte", "Social") e preencha ou altere os campos livremente.',
          'Observe no topo os alertas de vulnerabilidade recalculados dinamicamente em tempo real.',
          'Clique em "Salvar" para gravar no banco de dados com histórico de última alteração.'
        ]
      },
      {
        title: 'Como Registrar Atendimento em Psicologia',
        steps: [
          'No módulo ".MULTI", acesse a aba "Psicologia".',
          'Clique no botão "+ Atendimento".',
          'Selecione o paciente, informe a data, tipo de sessão (Acolhimento, Consulta, Apoio Familiar), humor e observações clínicas.',
          'Clique em "Salvar" para registrar a evolução no prontuário multidisciplinar.'
        ]
      },
      {
        title: 'Como Controlar o Estoque da Nutrição, Notas e Solicitações',
        steps: [
          'No módulo ".MULTI", clique na aba "Nutrição" e selecione a sub-aba "Estoque".',
          'Todos os produtos categorizados como "Nutrição" (açúcar, adoçante, café, leite, copos, coadores, garrafas, esponjas, luvas vinil, etc.) aparecem aqui e permanecem sincronizados com a base única do módulo .STOCK.',
          'Em "Produtos", registre entradas/saídas rápidas, cadastre novos itens de Nutrição ou edite saldos e mínimos.',
          'Em "Solicitações", clique em "Solicitar" para requisitar produtos para a Copa/Cozinha ou clique em "Atender" para dar baixa automática no estoque.',
          'Em "Notas", lance notas fiscais de entrada (com lote e validade) abastecendo automaticamente o estoque e integrando com o Financeiro.',
          'Para o Controle de Sobras, acesse a aba "Sobras" e navegue pelo menu lateral esquerdo (Painel, Sobras, Entradas, Aproveitamento, Previsão e Produtos).'
        ]
      },
      {
        title: 'Como Realizar Avaliação em Nutrição Renal',
        steps: [
          'No módulo ".MULTI", acesse a aba "Nutrição" e selecione a sub-aba "Pacientes".',
          'Clique no botão "+ Avaliação".',
          'Selecione o paciente e insira o peso atual e altura para cálculo automático do IMC.',
          'Informe o peso seco meta, conformidade de fósforo/potássio e o plano dietético renal.',
          'Clique em "Salvar" para arquivar a consulta.'
        ]
      },
      {
        title: 'Como Registrar Sobras e Desperdício de Alimentos (NexAi-FOOD)',
        steps: [
          'Acesse o módulo ".MULTI", clique na aba "Nutrição" e selecione a sub-aba "Sobras".',
          'Selecione o Mês e Ano desejado para visualizar o gráfico histórico de sobras e a tabela de registros.',
          'Clique no botão "+ Sobra" para abrir o modal de lançamento.',
          'Selecione o Alimento descartado no catálogo (ex: Marmitex Paciente, Sopa, Pão doce, etc.).',
          'Selecione a Área de ocorrência (Cozinha Quente, Saladas, Buffet, Padaria ou Bebidas) e a Data.',
          'Informe a Quantidade descartada. O sistema calculará o valor financeiro da perda em tempo real.',
          'Escolha o motivo (Excesso, Validade, Não Consumido, Sobra Limpa, Avaria ou Outros) e clique em "Salvar".'
        ]
      },
      {
        title: 'Como Lançar Entradas e Compras de Alimentos',
        steps: [
          'Na aba "Nutrição", selecione a sub-aba "Entradas".',
          'Clique no botão "+ Entrada".',
          'Selecione o Alimento recebido, informe a Quantidade, Data e o Valor Total do lote (sugerido automaticamente pelo custo unitário ou ajustável conforme a nota fiscal).',
          'Adicione observações de fornecedor ou nota fiscal e clique em "Salvar" para atualizar o estoque financeiro de suprimentos.'
        ]
      },
      {
        title: 'Como Analisar o Aproveitamento e Eficiência da Produção',
        steps: [
          'Na aba "Nutrição", selecione a sub-aba "Aproveitamento".',
          'Filtre pelo Mês e Ano desejados ou escolha "Todos os Meses".',
          'Consulte os 4 indicadores executivos: Total Entradas (R$), Total Sobras (R$), Consumo Real (R$) e Aproveitamento Médio (%).',
          'Analise o gráfico comparativo Entradas x Sobras por período (Barras, Linha ou Área).',
          'Verifique a tabela detalhada de cada alimento com percentual de aproveitamento e badges de eficiência (Excelente, Bom ou Alerta).'
        ]
      },
      {
        title: 'Como Utilizar a Previsão Preditiva com IA para Compras de Alimentos',
        steps: [
          'Na aba "Nutrição", selecione a sub-aba "Previsão".',
          'Ajuste o Horizonte de Previsão desejado (7, 14, 21 ou 30 dias) e a Margem de Segurança (+5% a +20%).',
          'A IA processará o histórico real de consumo e descartes dos últimos 60 dias e exibirá a quantidade sugerida, custo estimado e economia potencial.',
          'Consulte as recomendações estratégicas personalizadas para cada item (alertas de descarte excessivo, fracionamento de compras ou redução de lote).',
          'Utilize as caixas de seleção para montar a cesta exata de compras para o setor de suprimentos.'
        ]
      },
      {
        title: 'Como Gerenciar Marmitas e Pedidos de Colaboradores',
        steps: [
          'No módulo ".MULTI", acesse a aba "Nutrição" e selecione a sub-aba "Marmitas" (localizada antes da aba "Pacientes").',
          'Acompanhe os contadores do dia em tempo real: Pedidos e Entregues (exclusivo para refeições de almoço).',
          'Clique em "Configuração" para ajustar o horário limite da véspera (padrão 16:00 para reservas do próximo dia) e definir se pedidos no próprio dia ficam bloqueados.',
          'Clique em "Link" para visualizar o endereço público e o QR Code que os funcionários usam para instalar e pedir pelo celular (/marmitas).',
          'Clique em "Imprimir" para gerar a lista compacta de retirada de marmitas do dia em formato paisagem com nome completo, dia e campo de assinatura.',
          'Conforme as marmitas forem retiradas pelos colaboradores na cozinha, clique no botão "Entregar" para dar baixa imediata na tabela.',
          'Clique em "Exportar" para copiar o texto formatado do pedido consolidado e enviar direto no WhatsApp do fornecedor de alimentos.'
        ]
      },
      {
        title: 'Como Realizar Avaliação Nutricional com Motor de Busca de Pacientes',
        steps: [
          'No módulo ".MULTI", acesse a aba "Nutrição" e selecione a sub-aba "Pacientes".',
          'Clique no botão "+ Avaliação" para abrir a janela de consulta e avaliação nutricional.',
          'No motor de busca de pacientes, digite o nome, CPF, prontuário ou turno do paciente, ou selecione diretamente na lista de pacientes cadastrados na clínica.',
          'Ao selecionar o paciente, o sistema carrega automaticamente seus dados cadastrais, peso seco e consulta o histórico laboratorial no LIS (fósforo, potássio e cálcio), sugerindo condutas dietéticas com base nos exames.',
          'Preencha as informações antropométricas (altura, IMC automático, apetite, ingestão hídrica) e a conduta nutricional e clique em "Salvar".',
          'Na tabela de registros, utilize o botão "Editar" para atualizar consultas anteriores ou "Exames" para consultar o histórico laboratorial completo.'
        ]
      },
      {
        title: 'Como Preencher o Escore MIS e Gerar o PDF Oficial',
        steps: [
          'Em ".MULTI > Nutrição > Anamnese", abra a avaliação de um paciente (ou clique em "Anamnese" e vincule pelo buscador).',
          'O sistema puxa automaticamente tratamento, turno, sala, tempo em diálise, IMC e os exames mais recentes de Albumina e CTLF/TIBC do LIS.',
          'Acesse a aba "MIS": os Itens 1–4 (respostas do paciente), 5 (tempo em diálise), 8 (IMC) e 9–10 (LIS) já vêm pré-pontuados.',
          'Clique em "Guia" para consultar a tabela de inspeção/palpação e preencha os Itens 6 (gordura subcutânea) e 7 (massa muscular) e eventuais CCM no Item 5.',
          'Use "Sincronizar" sempre que atualizar peso/altura ou novos exames LIS. Clique em "PDF" para baixar a Ficha Oficial MIS em A4.',
          'Ao salvar, o escore MIS atualiza automaticamente a tabela, os KPIs da aba Anamnese e os indicadores mensais no módulo .BI.'
        ]
      },
      {
        title: 'Como Enviar o Link Público de Avaliação Nutricional (/nutricao) e Analisar KPIs',
        steps: [
          'No módulo ".MULTI", acesse a aba "Nutrição" e selecione a sub-aba "Anamnese".',
          'Clique no botão "Link" para abrir o QR Code e o endereço público curto (https://nexa-index.web.app/nutricao) sem login e sem senha.',
          'Clique em "Copiar" ou "WhatsApp" para enviar ao paciente (ele precisará informar o CPF válido de 11 dígitos para vincular automaticamente ao prontuário).',
          'Acompanhe os 6 KPIs clicáveis (Respondidos, Risco, Apetite, Deglutição, Náuseas e Lesões) e os 4 cards analíticos (Apetite, IMC, Intestino e Consumo).',
          'Clique em "Editar" para complementar a conduta nutricional, CRN e status, ou em "Exportar" para baixar a planilha Excel (.xlsx).'
        ]
      },
      {
        title: 'Como Enviar o Link Público de Avaliação Psicológica (/psicologia) e Analisar KPIs',
        steps: [
          'No módulo ".MULTI", acesse a aba "Psicologia" e mantenha selecionada a sub-aba "Anamnese".',
          'Clique no botão "Link" para gerar o QR Code e copiar o endereço público curto (https://nexa-index.web.app/psicologia) sem login e sem senha.',
          'Envie ao paciente via WhatsApp ou abra no tablet da recepção/salão; o paciente informa o CPF válido (11 dígitos) para pré-preenchimento e vínculo automático ao prontuário.',
          'Monitore os 6 KPIs clicáveis (Respondidos, Prioritários, Solicitações, Ansiedade, Sono e Apoio) e os 4 cards analíticos (Emocional, Sono, Apoio e Assuntos).',
          'Clique em "Editar" para registrar a conduta psicológica, CRP e status de acompanhamento, ou em "Exportar" para baixar a planilha Excel (.xlsx).'
        ]
      },
      {
        title: 'Como Exportar Relatórios em Excel (.xlsx)',
        steps: [
          'No cabeçalho do módulo ".MULTI", clique no botão "Relatórios" ou no botão "Exportar" na aba Social ou Fisioterapia.',
          'Selecione a opção desejada de exportação em planilha (.xlsx).',
          'O arquivo será gerado e baixado instantaneamente no seu navegador.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Como os dados da planilha de Fisioterapia foram importados?',
        resposta: 'Todos os registros dos meses de Junho, Julho, Agosto, Setembro e Outubro foram migrados com 100% dos pacientes atrelados aos respectivos cadastros centrais da clínica através do motor de busca, calculando automaticamente os indicadores mensais.'
      },
      {
        pergunta: 'Os indicadores de Fisioterapia alimentam o módulo BI automaticamente?',
        resposta: 'Sim. Os dados registrados na aba Fisioterapia alimentam dinamicamente tanto os gráficos analíticos internos quanto o painel de BI (módulo .BI / .INDEX). Ao cadastrar, editar ou excluir qualquer atendimento na aba Fisioterapia, todos os 10 indicadores clínicos (incluindo o Total de Sessões Executadas, Taxa de Aderência, Prevalência de Dor, Déficit de Mobilidade, Fraqueza Muscular, Incapacidade Funcional, Demanda Espontânea, Busca Ativa e Pacientes em Acompanhamento) são recalculados instantaneamente para a competência correspondente sem necessidade de digitação dupla.'
      },
      {
        pergunta: 'O paciente precisa fazer login para responder o formulário de anamnese?',
        resposta: 'Não. O link gerado para o paciente é público e seguro, permitindo que ele ou seu acompanhante responda confortavelmente pelo celular através do WhatsApp ou tablet na recepção da clínica sem necessidade de senha.'
      },
      {
        pergunta: 'Como a versão editável do Serviço Social se diferencia da versão do paciente?',
        resposta: 'A versão do paciente é segmentada em 5 etapas com botões grandes, design acolhedor e linguagem guiada. Já a versão do Serviço Social é uma ficha clínica completa com navegação por abas técnicas, cálculo visual de alertas de vulnerabilidade, busca no motor de pacientes e capacidade de alterar qualquer dado a qualquer momento.'
      },
      {
        pergunta: 'Como os alertas de vulnerabilidade social são calculados?',
        resposta: 'O motor social cruza as respostas de renda, emprego, dependência de BPC/Bolsa Família, moradia, saneamento básico, tipo de transporte para diálise e declaração de insegurança alimentar, emitindo badges visuais e categorizando a vulnerabilidade em Baixa, Média ou Alta.'
      },
      {
        pergunta: 'O módulo está integrado ao cadastro central de pacientes da clínica?',
        resposta: 'Sim. O seletor de paciente busca diretamente na base central de pacientes do Nex-Ai CLINIC, preenchendo automaticamente nome, CPF, data de nascimento, telefone, endereço e turno de diálise.'
      },
      {
        pergunta: 'A Psicologia, a Nutrição e a Fisioterapia possuem áreas próprias no módulo?',
        resposta: 'Sim. O módulo .MULTI possui abas dedicadas para Fisioterapia, Psicologia e Nutrição, permitindo registrar evoluções, calcular indicadores e gerenciar o cuidado multidisciplinar de forma integrada ao mesmo paciente.'
      },
      {
        pergunta: 'Como os dados do sistema de controle de sobras são armazenados no Nex-Ai CLINIC?',
        resposta: 'Todos os dados históricos do NexAi-FOOD (1.917 registros de entradas, 1.249 sobras e catálogo de 11 produtos) foram totalmente migrados para coleções oficiais no banco de dados Cloud Firestore do Nex-Ai CLINIC (food_products, food_entries, food_waste e food_areas). O sistema opera 100% nativo em nuvem com sincronização em tempo real (onSnapshot), sem depender mais de servidores ou projetos externos.'
      },
      {
        pergunta: 'Como os funcionários solicitam marmitas e como funciona o desconto em folha?',
        resposta: 'Primeiro, o colaborador adquire um pacote de vale refeição (15, 22 ou 26 refeições) diretamente no RH e assina o termo de autorização de desconto em folha. Com o saldo ativo, ele acessa o link (/portal) no celular, visualiza suas refeições disponíveis e reserva o almoço para o dia seguinte até as 16:00 da véspera (permitindo à Nutrição fechar o pedido às 16:30). Após confirmada a reserva no portal, não é possível cancelar. Os pedidos aparecem na hora na aba Nutrição -> Marmitas, onde a equipe imprime a lista em paisagem para assinatura e dá baixa na entrega.'
      },
      {
        pergunta: 'Como funciona o cálculo de Previsão Preditiva com IA para compras de alimentos?',
        resposta: 'O algoritmo analisa a média diária de consumo real e a taxa de descarte histórico de cada alimento nos últimos 60 dias. Aplicando o horizonte de dias selecionado (ex: 7 ou 14 dias) e a margem de segurança definida, a IA calcula a quantidade exata recomendada para compra, estima o investimento total e projeta a economia financeira gerada ao reduzir excessos de produção e descartes.'
      },
      {
        pergunta: 'Qual a diferença entre as abas Anamnese (/nutricao) e TRS (/trs) na Nutrição?',
        resposta: 'São dois formulários totalmente separados, com bancos de dados, KPIs, cards, PDFs e links públicos independentes. A aba Anamnese (/nutricao) reúne o Relatório de Avaliação e Conduta Nutricional + Escore MIS; a aba TRS (/trs) reúne a Ficha de Anamnese Nutricional – TRS (HD / DP) com Recordatório Alimentar de 24h, Exame Físico e Necessidades Nutricionais. As sub-abas estão agrupadas em Marmitas, Sobras e Estoque | Pacientes, Anamnese e TRS.'
      },
      {
        pergunta: 'Como o Escore MIS é calculado e conectado aos exames e ao .BI?',
        resposta: 'O sistema soma os 10 componentes do protocolo Kalantar-Zadeh et al. (2001), de 0 a 30 pontos. Albumina e CTLF/TIBC são buscados automaticamente do LIS, o IMC usa os cortes específicos de hemodiálise e os dados do paciente no /nutricao pré-preenchem a história clínica. Escores acima de 5 pontos sinalizam risco nutricional e alimentam automaticamente os indicadores "Risco Nutricional (Escore MIS > 5)" e "Escore MIS Médio" no módulo .BI.'
      },
      {
        pergunta: 'Como funciona o link público de Avaliação Nutricional (/nutricao)?',
        resposta: 'Qualquer paciente pode acessar https://nexa-index.web.app/nutricao pelo celular sem login ou senha. No primeiro passo é obrigatório informar o CPF (11 dígitos), que consulta com segurança o cadastro da clínica para pré-preencher dados e vincular automaticamente ao prontuário correto. Ao enviar, a avaliação entra na hora na aba Nutrição -> Anamnese com cálculo automático de IMC, alertas nutricionais e atualização dos KPIs e cards.'
      },
      {
        pergunta: 'Como funciona o link público de Avaliação Psicológica (/psicologia)?',
        resposta: 'Assim como nos módulos Social (/social) e Nutrição (/nutricao), o paciente acessa https://nexa-index.web.app/psicologia pelo celular sem login ou senha, valida o CPF de 11 dígitos (consultando com segurança o cadastro da clínica) e responde às etapas confidenciais. Ao finalizar, o registro entra em tempo real na aba Psicologia -> Anamnese com alertas automáticos e atualização dos KPIs.'
      },
      {
        pergunta: 'Como funciona o motor de busca de pacientes na Nutrição?',
        resposta: 'O motor de busca é integrado à base consolidada de pacientes da clínica. Ao abrir a avaliação nutricional, os pacientes cadastrados já são listados imediatamente para seleção. A busca é tolerante a acentos e permite localizar qualquer paciente por nome completo, nome social, CPF, número de prontuário, turno ou tipo de acesso vascular (FAV/CDL), carregando automaticamente os dados antropométricos e exames laboratoriais mais recentes.'
      }
    ]
  },
  commissions: {
    moduleTitle: 'Comissões de Enfermagem (.COMMISSIONS)',
    moduleSubtitle: 'Vigilância clínica integrada de acessos vasculares (CDL e Permcath), infecções, precauções, hospitalizações e óbitos.',
    recursos: [
      {
        title: 'Base Central & Busca Inteligente de Pacientes',
        desc: 'Integração direta com o cadastro central de pacientes do sistema (busca por nome, CPF, prontuário, CNS ou salão), com sincronização automática de internações prolongadas (> 7 dias após a alta gera restrição de contato em Precauções) e propagação de óbito para todos os módulos.'
      },
      {
        title: 'Painel Analítico com Tendências & Insights Clínicos',
        desc: 'Seletor de competência anual ou mensal, KPIs com deltas comparativos mês a mês, diagnósticos automáticos (pendências de FAV, foco infeccioso por acesso, pressão hospitalar e internados sem alta), ranking de microrganismos isolados, funil de acesso vascular e gráficos interativos.'
      },
      {
        title: 'Colunas Auto-Organizáveis & 3 Modos de Visualização',
        desc: 'Todas as colunas de todas as abas (Acesso, Infecções, Precauções, Internações e Óbitos) permitem ordenação crescente/decrescente com 1 clique no cabeçalho ou no seletor Ordenar, além de 3 modos de exibição salvos por preferência: Compacto, Normal e Cards.'
      },
      {
        title: 'CRUD Completo em Todas as Comissões',
        desc: 'Criação (+ Novo), leitura detalhada de todos os campos e recoletas (Visualizar), edição completa (Editar) e exclusão com confirmação (Excluir) em qualquer registro de todas as abas.'
      },
      {
        title: 'Prontuário 360° do Paciente & Integração com .RECEPTION e .CLINIC',
        desc: 'Ao clicar no nome de qualquer paciente, o sistema abre seu histórico consolidado nas 5 comissões — e esse mesmo painel está integrado diretamente dentro da ficha cadastral em .RECEPTION (aba 7. Comissões) e no prontuário em .CLINIC (aba Comissões), além da exportação em PDF paisagem ou Excel (.xlsx).'
      },
      {
        title: 'Geração Automática de Indicadores BI (.INDEX)',
        desc: 'Os registros de Acesso Vascular, Infecções e Hospitalizações lançados em .COMMISSIONS calculam e alimentam automaticamente os indicadores oficiais no módulo .INDEX (Infecção de Acesso Vascular, Cateter de Curta Duração > 3 Meses e Taxa de Hospitalização Clínica), com acompanhamento direto e botão Sincronizar na aba Painel.'
      }
    ],
    tutorial: [
      {
        title: 'Como Ordenar Colunas e Alternar Visualizações (Compacto / Normal / Cards)',
        steps: [
          'Em qualquer aba de dados ("Acesso", "Infecções", "Precauções", "Internações" ou "Óbitos"), clique diretamente no título de qualquer coluna para alternar entre ordem crescente e decrescente.',
          'Use o seletor "Visualização" na barra de filtros para alternar entre Compacto (alta densidade), Normal (tabela expandida) e Cards (cartões em grade com ordenação pelo seletor Ordenar).'
        ]
      },
      {
        title: 'Como Criar, Visualizar, Editar ou Excluir Registros',
        steps: [
          'Clique em "+ Novo" no cabeçalho para lançar um novo registro vinculado ao cadastro de pacientes.',
          'Em qualquer linha ou card, clique no ícone de Olho para ver todos os campos e recoletas do registro, no ícone de Lápis para editar qualquer dado, ou na Lixeira para excluir com confirmação.'
        ]
      },
      {
        title: 'Como Analisar Tendências no Painel',
        steps: [
          'Na aba "Painel", utilize a barra de "Competência" para comparar o ano inteiro (2026) ou um mês específico.',
          'Consulte os cartões de Diagnósticos (Pendências FAV, Foco Infeccioso, Pressão Hospitalar e Internados Ativos) ou clique em um paciente nas listas de Recorrência e Internados para abrir seu prontuário.'
        ]
      }
    ],
    duvidas: [
      {
        pergunta: 'Onde ficam os acessos vasculares (FAV, CDL, Permcath e Prótese) e como os cards são contabilizados?',
        resposta: 'Todos os pacientes em tratamento ativo (status "Ativo") ficam consolidados em linha única por paciente na aba "Acesso", e os indicadores e cards do Painel (Acessos, Infecções, Precauções, Internações e Pacientes) contabilizam exclusivamente essa base ativa, ignorando pacientes inativos ou egressos. Ao clicar no nome do paciente abre todo o histórico de evoluções; alterações feitas tanto em .ASSIST (Escala HD) quanto em .COMMISSIONS sincronizam entre si automaticamente.'
      },
      {
        pergunta: 'Pacientes das planilhas que não estavam no cadastro foram criados?',
        resposta: 'Sim. Todos os registros foram vinculados aos pacientes já existentes na clínica (incluindo detecção inteligente de abreviações e acentos) e os pacientes ausentes foram criados com salão, turno, datas, tipo de acesso e status encontrados nas planilhas.'
      },
      {
        pergunta: 'Posso exportar relatórios para reunião de comissão?',
        resposta: 'Sim. Clique em "Relatórios" na barra superior para gerar PDF paisagem ou Excel filtrados por comissão e competência, ou clique em "Exportar" no cabeçalho do módulo.'
      }
    ]
  }
};



