# Banco de Sugestões de Melhorias — Nex-Ai CLINIC

Este repositório registra todas as sugestões de melhorias, otimizações operacionais, comodidades de interface (UX/UI) e ideias de evolução técnica propostas pelo assistente e postergadas ou não aceitas no momento pelo gestor.

O objetivo deste arquivo é manter a memória das ideias para consultas futuras, facilitando a decisão e a implementação quando for oportuno.

---

## Estrutura de Cada Registro
- **ID:** Identificador sequencial (`SM-001`, `SM-002`, etc.)
- **Data:** Data em que a melhoria foi proposta
- **Módulo:** Módulo do sistema afetado (`.STOCK`, `.FINANCE`, `.ASSIST`, `.CONFIG`, etc.)
- **Título:** Resumo direto da funcionalidade ou ajuste
- **Status:** `Pendente / Aguardando Decisão Futura` | `Aprovada / Implementada` | `Descartada Definitivamente`
- **Origem / Contexto:** Cenário em que a oportunidade foi identificada
- **Descrição Técnica:** O que precisa ser desenvolvido ou ajustado
- **Benefício Operacional:** Impacto positivo no fluxo diário do usuário
- **Arquivos Envolvidos:** Componentes, serviços ou utilitários afetados
- **Complexidade:** `Baixa` | `Média` | `Alta`

---

## Registros de Sugestões

### [SM-001] Captura Automática de Código Pix Copia e Cola em Faturas Digitais
- **Data:** 01/10/2026
- **Módulo:** `.STOCK` (Estoque) / `.FINANCE` (Financeiro)
- **Título:** Extração de Chave/Código Pix Copia e Cola e Botão de Cópia em 1 Clique no Contas a Pagar
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Durante a implementação do reconhecimento de faturas de serviços emitidas via ERPs modernos (ex.: Conta Azul para 4INFRA), identificou-se que o documento disponibiliza código Pix Copia e Cola (`00020101...`) além do boleto bancário tradicional.
- **Descrição Técnica:**
  - Em `danfePdfParser.js`, adicionar regex para extrair sequências `Código Pix Copia e Cola:\s*([0-9a-zA-Z\.\-\*]{60,})`.
  - Vincular o código Pix aos dados da parcela/fatura gerada.
  - No módulo Financeiro (`FinancePanel.jsx`), na listagem de Contas a Pagar e no modal de pagamento, adicionar badge e botão `"Copiar Pix"` (similar ao botão existente de copiar linha digitável de boletos).
- **Benefício Operacional:** Permite pagar fornecedores instantaneamente via Pix através do Internet Banking sem a necessidade de esperar compensação bancária de 1 a 3 dias úteis típica do boleto.
- **Arquivos Envolvidos:** `src/utils/danfePdfParser.js`, `src/components/FinancePanel.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-002] Edição Rápida Inline da Data de Entrada na Tabela de Notas
- **Data:** 01/10/2026
- **Módulo:** `.STOCK` (Estoque)
- **Título:** Edição Rápida da Data de Entrada Diretamente na Tabela de Notas Fiscais
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada após a correção do fuso horário na data de entrada de notas. Atualmente, a tabela já permite retificar o valor monetário da nota com 1 clique (edição inline), mas para alterar a data de entrada é necessário reabrir os dados ou manipular manualmente.
- **Descrição Técnica:**
  - Na tabela de notas fiscais arquivadas (`StockPanel.jsx`), adicionar duplo clique ou ícone de lápis discreto sobre a célula da coluna `Entrada`.
  - Ao clicar, exibe um seletor nativo `<input type="date" />` com botão de confirmação (`Enter` ou botão verde).
  - Atualiza o campo `entryDate` diretamente no documento correspondente no Firestore (`purchase_invoices`) via `dbService.updatePurchaseInvoiceEntryDate(invoiceId, newDate)`.
- **Benefício Operacional:** Facilidade imediata para retificar lançamentos antigos com data divergente sem precisar estornar a nota ou recadastrá-la.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-003] Painel de Auditoria Visual de E-mails Disparados no NexaCONFIG
- **Data:** 01/10/2026
- **Módulo:** `.CONFIG` (Configurações) / `.ASSIST` (Mural Assistencial)
- **Título:** Histórico Visual de E-mails Enviados com Status de Entrega em Tempo Real
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta durante a ativação do envio de comunicados por e-mail no plano Blaze via Cloud Functions e SMTP.
- **Descrição Técnica:**
  - Na aba `E-mail` do módulo `Nex-Ai.CONFIG`, criar uma subtabela ou modal de "Histórico de Disparos".
  - Consultar a coleção `mail` e `email_logs` do Firestore, exibindo: Data/Hora, Destinatário, Assunto, Origem (ex.: Mural Assistencial, Teste Manual) e Situação (`Enviado ✅`, `Pendente ⏳`, `Erro ❌`).
  - Botão de "Reenviar" para mensagens que eventualmente falharem por instabilidade no servidor SMTP.
- **Benefício Operacional:** Permite à coordenação da clínica auditar se os comunicados urgentes realmente chegaram à caixa postal do destinatário, eliminando dúvidas se a mensagem foi disparada.
- **Arquivos Envolvidos:** `src/components/config/EmailSettingsTab.jsx`, `src/services/firebase/systemService.js`.
- **Complexidade:** Média.

---

### [SM-004] Filtros Avançados de Encaminhamento do Mural por Turno e Urgência
- **Data:** 01/10/2026
- **Módulo:** `.ASSIST` (Mural Assistencial) / `.CONFIG` (Configurações)
- **Título:** Encaminhamento Condicional de E-mails Baseado em Turno ou Grau de Urgência
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta durante a implementação do modo exclusivo de enfermagem no Mural.
- **Descrição Técnica:**
  - No configurador de e-mails (`NexaCONFIG`), permitir parametrizar destinatários diferentes de acordo com o turno (`1º Turno`, `2º Turno`, `3º Turno`) ou nível de gravidade (`Normal`, `Urgente`, `Crítico`).
  - Exemplo: comunicados marcados como "Crítico" notificam a diretoria clínica imediatamente, enquanto avisos de rotina são direcionados apenas à coordenação de enfermagem do turno ativo.
- **Benefício Operacional:** Evita sobrecarga de mensagens na caixa postal dos gestores, garantindo atenção prioritária apenas para o que for estritamente urgente ou pertinente à sua jornada.
- **Arquivos Envolvidos:** `src/components/config/EmailSettingsTab.jsx`, `src/services/firebase/assistService.js`, `functions/index.js`.
- **Complexidade:** Média.

---

### [SM-005] Upload em Lote de Múltiplos Boletos no Contas a Pagar
- **Data:** 01/10/2026
- **Módulo:** `.FINANCE` (Financeiro)
- **Título:** Arraste e Leitura Múltipla de Boletos em Lote (PDFs Múltiplos)
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada durante as otimizações no processamento de boletos em PDF via Web Workers.
- **Descrição Técnica:**
  - Permitir selecionar ou arrastar múltiplos arquivos de boletos simultaneamente na tela do Financeiro.
  - O sistema lê todos em paralelo (com o novo leitor protegido com timeout), associa pelo CNPJ/Fornecedor ou valor aos títulos pendentes do Contas a Pagar e anexa automaticamente.
- **Benefício Operacional:** Economia substancial de tempo no fechamento de contas do mês, permitindo processar 20 a 50 boletos de uma só vez em segundos.
- **Arquivos Envolvidos:** `src/components/FinancePanel.jsx`, `src/utils/boletoParser.js`.
- **Complexidade:** Média.

---

### [SM-006] Botão de Sincronização Manual sob Demanda no Mural Assistencial
- **Data:** 01/10/2026
- **Módulo:** `.ASSIST` (Mural Assistencial)
- **Título:** Botão de Disparo Manual de Sincronização de E-mails Titan no Cabeçalho do Mural
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Sugerido durante a reativação da ingestão de e-mails corporativos da caixa `integracao@dialize.com.br`. O gestor optou por manter o Mural limpo sem botões extras, mantendo o controle exclusivo de ligar/desligar na aba de E-mail do NexaCONFIG.
- **Descrição Técnica:**
  - No cabeçalho do Feed Assistencial (`AssistWall.jsx`), adicionar botão discreto de ação com ícone `RefreshCw` para solicitar verificação instantânea da caixa postal.
  - Integração com endpoint ou trigger de execução do script de sincronização sem aguardar o ciclo do serviço.
- **Benefício Operacional:** Permitiria à equipe de enfermagem forçar a busca imediata de um comunicado urgente que acabou de ser enviado por um médico ou parceiro externo.
- **Arquivos Envolvidos:** `src/components/assist/AssistWall.jsx`, `src/services/firebase/assistService.js`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-007] Exigência de Troca de Senha no Primeiro Acesso (Flag mustChangePassword)
- **Data:** 01/10/2026
- **Módulo:** `.CONFIG` (Configurações) / Autenticação Geral
- **Título:** Forçar Troca Obrigatória de Senha no Primeiro Acesso ou após Redefinição Temporária
- **Status:** `Aprovada / Implementada (v4.9.118)`
- **Origem / Contexto:** Identificada durante o desenvolvimento da alteração simplificada de senhas e do seletor de dificuldade no NexaCONFIG. Aprovada pelo usuário com opção de ativar/desativar no módulo config (desativada por padrão).
- **Descrição Técnica:**
  - No cadastro de usuário pelo administrador ou ao gerar uma senha temporária dinâmica, gravar a flag `mustChangePassword: true` no documento do usuário no Firestore (`users`).
  - No `ModuleSelector.jsx` e `Navbar.jsx`, caso a clínica ative o controle e o colaborador possua `mustChangePassword === true`, abrir compulsoriamente o `ChangePasswordModal` em modo bloqueante (`isForced`) com opção de saída segura (`LogOut`) até que ele defina e salve sua senha definitiva compatível com a política da clínica.
  - Após a alteração bem-sucedida, desmarcar a flag para `false` e atualizar `passwordUpdatedAt`.
- **Benefício Operacional:** Garante que senhas padrão iniciais (ex.: `123456` ou senhas provisórias repassadas por WhatsApp/e-mail) sejam obrigatoriamente substituídas por senhas particulares de conhecimento exclusivo do colaborador, eliminando riscos de vazamento de senhas compartilhadas.
- **Arquivos Envolvidos:** `src/utils/passwordPolicy.js`, `src/components/common/ChangePasswordModal.jsx`, `src/services/firebase/authService.js`, `src/components/ConfigPanel.jsx`, `src/components/ModuleSelector.jsx`, `src/components/Navbar.jsx`.
- **Complexidade:** Média.

---

### [SM-008] Expiração Periódica de Senhas para Conformidade Hospitalar (30/60/90/180 dias)
- **Data:** 01/10/2026
- **Módulo:** `.CONFIG` (Configurações) / Segurança
- **Título:** Parâmetro de Renovação Obrigatória Periódica de Senhas (Expiração por Validade)
- **Status:** `Aprovada / Implementada (v4.9.118)`
- **Origem / Contexto:** Identificada no desenho da tela de políticas de segurança e complexidade de senhas no NexaCONFIG. Aprovada pelo usuário com chave de ativação/desativação no Config (desativada por padrão).
- **Descrição Técnica:**
  - Na aba `Senhas` do NexaCONFIG, controles ativáveis de renovação periódica com seletor de ciclo (30, 60, 90 ou 180 dias; padrão 90 dias quando ativado).
  - Armazenar o timestamp `passwordUpdatedAt` no Firestore e na sessão local.
  - Ao carregar o seletor ou navbar, verificar se a credencial está expirada ou nos últimos 7 dias de validade (aviso preventivo com botão rápido `Renovar`).
- **Benefício Operacional:** Atende a requisitos formais de auditorias hospitalares, acreditação ONA (Organização Nacional de Acreditação) e exigências rigorosas de proteção a dados sensíveis de saúde da LGPD.
- **Arquivos Envolvidos:** `src/utils/passwordPolicy.js`, `src/components/ConfigPanel.jsx`, `src/services/firebase/authService.js`, `src/components/ModuleSelector.jsx`, `src/components/Navbar.jsx`.
- **Complexidade:** Média.

---

### [SM-009] Importação e Sincronização Direta de Pacientes do Nex-Ai CLINIC para o Módulo .REUSE
- **Data:** 02/10/2026
- **Módulo:** `.REUSE` (Reuso de Dialisadores)
- **Título:** Importação e Vínculo com a Base Central de Pacientes da Clínica
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** Durante a análise do sistema legado ReusoPro, observou-se que o cadastro de pacientes era isolado. No Nex-Ai CLINIC já existe a base unificada de pacientes (`patientService`).
- **Descrição Técnica:**
  - Adicionar botão "Importar do Cadastro" na listagem de pacientes do `.REUSE`.
  - Autocomplete buscando na coleção `patients`, preenchendo automaticamente Nome, Peso, Data de Nascimento e Nome da Mãe.
  - Manter chave estrangeira `patientRefId` para sincronização bidirecional de dados vitais.
- **Benefício Operacional:** Elimina retrabalho de digitação e evita inconsistências cadastrais entre a Recepção/Prontuário e a sala de Reuso.
- **Arquivos Envolvidos:** `src/components/reuse/ReusePatientsTab.jsx`, `src/services/firebase/reuseService.js`.
- **Complexidade:** Média.

---

### [SM-010] Leitor de Código de Barras / QR Code na Bancada de Reuso
- **Data:** 02/10/2026
- **Módulo:** `.REUSE` (Reuso de Dialisadores)
- **Título:** Escaneamento de Dialisador para Abertura Imediata da Ficha de Presença e Descarte
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** Identificada durante o mapeamento do fluxo físico de identificação de dialisadores na sala de reuso.
- **Descrição Técnica:**
  - Incorporar nas etiquetas térmicas um Código de Barras Code-128 ou QR Code com o ID único do paciente/capilar.
  - No Painel do Reuso, permitir foco automático em campo de escaneamento rápido (compatível com leitor USB/Bluetooth).
  - Ao bipar o capilar na bancada de lavagem, o sistema abre diretamente o modal com as opções de confirmar uso ou registrar descarte.
- **Benefício Operacional:** Agilidade extrema no reprocessamento e garantia de 100% de precisão sem risco de selecionar o paciente errado na lista.
- **Arquivos Envolvidos:** `src/components/reuse/ReusePanel.jsx`, `src/components/reuse/ReuseLabelsTab.jsx`, `src/utils/reuseLabels.js`.
- **Complexidade:** Média.

---

### [SM-011] Exportação Gerencial de Trocas e Descartes em Planilha Excel (XLSX)
- **Data:** 02/10/2026
- **Módulo:** `.REUSE` (Reuso de Dialisadores)
- **Título:** Exportação de Dados de Trocas e Descarte Precoce em Formato Excel Nativo
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** O sistema ReusoPro original fornecia relatórios apenas em PDF. No Nex-Ai CLINIC, a biblioteca `xlsx` já está disponível para relatórios gerenciais e de auditoria.
- **Descrição Técnica:**
  - Na aba `Trocas` e `Relatórios` do módulo `.REUSE`, adicionar botão "Exportar Excel".
  - Gerar planilha contendo colunas: Paciente, Salão, Turno, Capilar Anterior, Capilar Novo, Usos Atingidos, Motivo, Justificativa, Operador e Data/Hora.
- **Benefício Operacional:** Facilidade para a gestão da qualidade e nefrologistas realizarem cruzamentos analíticos em planilhas externas.
- **Arquivos Envolvidos:** `src/components/reuse/ReuseSwapsTab.jsx`, `src/components/reuse/ReuseReportsTab.jsx`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-012] Gráfico Histórico de Aproveitamento Mensal de Capilares com Recharts
- **Data:** 02/10/2026
- **Módulo:** `.REUSE` (Reuso de Dialisadores)
- **Título:** Gráfico Evolutivo de Linhas e Barras de Aproveitamento (%) por Salão
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** O ReusoPro original utilizava barras de progresso horizontais básicas em CSS. Como o Nex-Ai CLINIC possui o `recharts` instalado e padronizado, é possível apresentar análises temporais ricas.
- **Descrição Técnica:**
  - Na aba `Aproveitamento`, implementar gráfico com Recharts (`LineChart` ou `BarChart`) exibindo a curva média de aproveitamento nos últimos 6 meses.
  - Segmentação visual comparando Salão 1, Salão 2 e Salão 3 com a meta regulamentar (ex.: linha de referência em 85%).
- **Benefício Operacional:** Visão estratégica para a coordenação clínica identificar rapidamente salões ou turnos com pico anômalo de descartes por coagulação ou ruptura.
- **Arquivos Envolvidos:** `src/components/reuse/ReuseYieldTab.jsx`.
- **Complexidade:** Média.

---

### [SM-013] QR Code em Extintores e Hidrantes para Abertura Imediata de Inspeção em Campo
- **Data:** 02/10/2026
- **Módulo:** `.SESMT` (Segurança do Trabalho)
- **Título:** Etiquetas com QR Code nos Equipamentos de Incêndio para Escaneamento e Check-in Móvel
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Durante a expansão dos checklists móveis e auditoria dos 25 relatórios do SESMT, observou-se que a equipe de segurança de campo precisa navegar e selecionar manualmente cada equipamento na lista durante a ronda física.
- **Descrição Técnica:**
  - Gerar etiquetas adesivas com QR Code contendo o identificador do equipamento (ex: `sesmt://extintor/EXT-001`).
  - Adicionar botão com ícone de câmera/leitor QR Code no cabeçalho do módulo SESMT móvel.
  - Ao ler o código com a câmera do celular/tablet, o sistema abre diretamente o modal ou cartão de conferência semanal do extintor/hidrante correspondente.
- **Benefício Operacional:** Elimina tempo de busca e digitação em rondas extensas, garantindo que o técnico está fisicamente presente diante do equipamento conferido.
- **Arquivos Envolvidos:** `src/components/sesmt/EquipmentTab.jsx`, `src/components/sesmt/ExtinguishersChecklistTab.jsx`.
- **Complexidade:** Média.

---

### [SM-014] Notificação Automática por E-mail de Extintores e Ensaios com Carga a Vencer
- **Data:** 02/10/2026
- **Módulo:** `.SESMT` (Segurança do Trabalho) / `.CONFIG` (E-mails)
- **Título:** Alerta Preventivo Automatizado de Vencimento de Cargas de Extintores e Ensaios Hidrostáticos
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** O módulo agora conta com cards de vencimento e relatórios de previsão orçamentária, mas a checagem depende de o técnico abrir o painel.
- **Descrição Técnica:**
  - Integrar rotina diária no backend/cloud que verifica extintores e hidrantes com vencimento em 30, 15 e 7 dias.
  - Enviar e-mail formatado via `processMailQueue` para os técnicos de segurança e encarregados da manutenção predial com a lista de equipamentos que exigem recarga ou reteste.
- **Benefício Operacional:** Prevenção proativa contra multas e não conformidades em vistorias do Corpo de Bombeiros (AVCB) ou Vigilância Sanitária.
- **Arquivos Envolvidos:** `src/services/firebase/sesmtService.js`, `functions/index.js`.
- **Complexidade:** Média.

---

### [SM-015] Alerta Crítico Visual no Painel para Setores com Desvio de Biossegurança ≥ 50%
- **Data:** 02/10/2026
- **Módulo:** `.SESMT` (Segurança do Trabalho) / `.INDEX` (Qualidade & BI)
- **Título:** Alerta Crítico de Biossegurança por Sala/Setor com Alta Taxa de Não Conformidade no Descarte
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** Auditoria de descarte de resíduos infectantes (RDC 222/NR-32) que identificou setores (ex: Salão 2 e Salão 3) com taxa de não conformidade entre 89% e 100% nas vistorias de campo.
- **Descrição Técnica:**
  - Implementação de monitoramento dinâmico em `SesmtDashboard.jsx` e `DailyWasteChecklist.jsx`.
  - Quando a taxa de não conformidade no setor atinge ou supera 50% no período, o painel renderiza automaticamente banner de Alerta Crítico em vermelho com destaque do percentual e orientação de reciclagem técnica imediata.
- **Benefício Operacional:** Visibilidade instantânea para o gestor hospitalar e técnico de segurança sobre as áreas que demandam intervenção e treinamento emergencial.
- **Arquivos Envolvidos:** `src/components/sesmt/SesmtDashboard.jsx`, `src/components/sesmt/DailyWasteChecklist.jsx`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-016] Notificação Automática no Mural Clínico da Enfermagem (.ASSIST) em Vistorias com Desvio
- **Data:** 02/10/2026
- **Módulo:** `.SESMT` (Segurança do Trabalho) / `.ASSIST` (Mural Clínico de Enfermagem)
- **Título:** Comunicação Direta entre Segurança do Trabalho e Equipe Assistencial em Auditorias de Resíduos
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** Frequente descontinuidade de comunicação entre as rondas do SESMT e os profissionais de enfermagem que operam as máquinas de diálise nas salas.
- **Descrição Técnica:**
  - Ao salvar uma vistoria de resíduos infectantes com apontamento de Não Conformidade (NC), o serviço `sesmtService.js` dispara a criação de um comunicado automático no Mural Clínico da Enfermagem (`clinicalNotices`).
  - O comunicado categoriza o setor, turno e itens descumpridos com badge de Alerta de Biossegurança, notificando a enfermagem de plantão para correção de condutas e substituição de lixeiras defeituosas.
- **Benefício Operacional:** Ação corretiva em tempo real no próprio turno de trabalho, prevenindo riscos biológicos e quebrando ciclos de reincidência.
- **Arquivos Envolvidos:** `src/services/firebase/sesmtService.js`, `src/components/sesmt/DailyWasteChecklist.jsx`.
- **Complexidade:** Média.

---

### [SM-017] Conciliação Bancária com Leitura Automática de Extrato OFX/CSV e Auto-Matching
- **Data:** 03/10/2026
- **Módulo:** `.FINANCE` (Financeiro & Tesouraria)
- **Título:** Leitor Real de Extratos Bancários (OFX/CSV) com Algoritmo de Auto-Matching de Títulos
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** A conciliação anterior dependia de digitação manual de cada transação bancária ou planilhas estáticas, tornando a rotina de conferência da tesouraria lenta e sujeita a erros operacionais.
- **Descrição Técnica:**
  - Utilitário dedicado `src/utils/ofxParser.js` para parsing de extratos bancários nos padrões SGML e XML (Sicoob, Itaú, Banco do Brasil, Santander, Caixa, Bradesco, Inter).
  - Algoritmo de correspondência inteligente que compara valor monetário, proximidade de data (janela de até 5 dias) e similaridade fonética/textual de fornecedor e cliente.
  - Interface no `FinancePanel.jsx` com modal de resumo (`ofxSummaryModal`), métricas de correspondência e botão de conciliação em lote com 1 clique (`handleAutoReconcileAllMatches`).
  - Na tabela de conciliação, exibição de diagnóstico visual com link do título encontrado e botão de baixa instantânea.
- **Benefício Operacional:** Redução de até 90% do tempo despendido pela tesouraria na conferência bancária diária, eliminando erros de digitação e assegurando saldo real idêntico ao do extrato oficial.
- **Arquivos Envolvidos:** `src/utils/ofxParser.js`, `src/components/FinancePanel.jsx`.
- **Complexidade:** Média.

---

### [SM-018] Integração Automática entre Estoque/Compras e Contas a Pagar
- **Data:** 03/10/2026
- **Módulo:** `.STOCK` (Estoque & Compras) / `.FINANCE` (Contas a Pagar)
- **Título:** Lançamento Automático de Títulos a Pagar no Financeiro na Entrada de Notas Fiscais (NF-e/NFS-e)
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** Quando a equipe do Almoxarifado/Farmácia dava entrada em notas fiscais de dialisadores, medicamentos ou serviços, o setor financeiro precisava recadastrar manualmente as duplicatas e boletos no módulo `.FINANCE`.
- **Descrição Técnica:**
  - Atualização dos serviços `createPurchaseInvoice` e `deletePurchaseInvoice` em `financialService.js` e `mockFirebase.js`.
  - Ao salvar uma nota fiscal no estoque, o sistema gera automaticamente os títulos de parcelas correspondentes em `accounts_payable` com fornecedor, CNPJ, valor, data de vencimento, categoria de insumo e vínculo com o ID da nota.
  - Implementação da função `syncStockInvoicesToPayables` e inclusão do botão "Sincronizar Estoque" na barra de ações do Contas a Pagar para importar retroativamente notas já existentes.
  - Exibição de badge de rastreabilidade `📦 Estoque` nas linhas de títulos do Contas a Pagar.
- **Benefício Operacional:** Eliminação completa da duplicidade de trabalho entre almoxarifado e financeiro, prevenindo esquecimento de vencimentos e multas por atraso de pagamento a fornecedores críticos de diálise.
- **Arquivos Envolvidos:** `src/services/firebase/financialService.js`, `src/mockFirebase.js`, `src/components/FinancePanel.jsx`.
- **Complexidade:** Média.

---

### [SM-019] Break-even Operacional de Sessão de Diálise por Turno e Máquina
- **Data:** 03/10/2026
- **Módulo:** `.FINANCE` (Custos & Controladoria)
- **Título:** Cálculo Dinâmico de Ponto de Equilíbrio (Break-Even) por Sessão, Turno e Máquina de Hemodiálise
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta durante o refinamento dos indicadores de custos fixos e variáveis da clínica.
- **Descrição Técnica:**
  - Algoritmo que cruza os custos fixos (energia, água de osmose, aluguel, equipe clínica) e variáveis (linhas, capilares, heparina, concentrados) com a tabela de remuneração SUS e convênios privados.
  - Renderizar no painel de DRE Gerencial o número exato de sessões mensais necessárias para atingir o ponto de equilíbrio operacional por turno (1º, 2º e 3º turnos).
- **Benefício Operacional:** Permite ao gestor identificar quais turnos operam com margem positiva e apoia decisões de expansão de capacidade instalada ou realocação de pacientes.
- **Arquivos Envolvidos:** `src/components/FinancePanel.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Alta.

---

### [SM-020] Régua de Alertas Automáticos de Vencimento e DDA Bancário
- **Data:** 03/10/2026
- **Módulo:** `.FINANCE` (Contas a Pagar & Tesouraria)
- **Título:** Notificações Preventivas de Boletos a Vencer e Captura via DDA
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta levantada para evitar juros e encargos por atraso em contas de consumo e fornecedores médicos.
- **Descrição Técnica:**
  - Job automático para envio de alertas por e-mail e push notification no início da manhã com a lista de compromissos financeiros que vencem no dia e nos próximos 3 dias.
  - Estrutura para conferência de boletos registrados no CNPJ da clínica (DDA) via integração bancária.
- **Benefício Operacional:** Segurança financeira, mitigando custos desnecessários com juros e protestos cartorários.
- **Arquivos Envolvidos:** `src/services/firebase/financialService.js`, `functions/index.js`.
- **Complexidade:** Média.

---

### [SM-021] Dossiê Executivo Mensal Consolidado e Burn-Rate em 1 Clique
- **Data:** 03/10/2026
- **Módulo:** `.FINANCE` (DRE & BI Gerencial)
- **Título:** Geração de Dossiê Executivo em PDF e Apresentação para Reuniões de Diretoria
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta identificada para otimizar o fechamento contábil mensal e a prestação de contas aos sócios e investidores.
- **Descrição Técnica:**
  - Geração de relatório PDF consolidado de alta fidelidade contendo DRE Sintético, Quebra de Custos por Centro de Custo, Projeção de Fluxo de Caixa para 6 meses, Taxa de Queima (Burn-Rate) e Capital de Giro Disponível.
- **Benefício Operacional:** Eliminação de horas de trabalho preparando apresentações manuais em PowerPoint para a reunião de diretoria clínica.
- **Arquivos Envolvidos:** `src/components/FinanceReportsModal.jsx`, `src/utils/pdfExport.js`.
- **Complexidade:** Média.

---

### [SM-022] Disparo Automatizado de Link de Anamnese por WhatsApp Cloud API na Admissão
- **Data:** 07/10/2026
- **Módulo:** `.MULTI` (Serviço Social) / `.RECEPTION` (Recepção)
- **Título:** Envio Automático de Mensagem WhatsApp com Link da Anamnese Social no Momento da Admissão do Paciente
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta identificada durante o lançamento da Anamnese Social pública no módulo .MULTI.
- **Descrição Técnica:**
  - Integrar com a API oficial do WhatsApp (Meta Cloud API / Twilio) ou Webhook de mensageria da clínica.
  - Ao realizar o cadastro de um novo paciente renal na Recepção (`.RECEPTION`) ou agendar sua primeira sessão de hemodiálise, disparar automaticamente uma mensagem de boas-vindas com o link personalizado da anamnese social (`?anamnese_social={patientId}`).
- **Benefício Operacional:** Reduz a necessidade de envio manual um a um pela assistente social ou recepcionista, aumentando a taxa de preenchimento antecipado antes mesmo da primeira sessão.
- **Arquivos Envolvidos:** `src/components/multi/MultiSocialTab.jsx`, `src/services/firebase/multiService.js`, `functions/index.js`.
- **Complexidade:** Média.

---

### [SM-023] Alerta de Vulnerabilidade Social no Mural da Enfermagem (.ASSIST) e Prontuário Médico
- **Data:** 07/10/2026
- **Módulo:** `.MULTI` (Equipe Multidisciplinar) / `.ASSIST` (Assistencial & Enfermagem)
- **Título:** Sinalização de Pacientes com Risco Social Grave (Transporte ou Insegurança Alimentar) no Mural do Salão de Diálise
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta levantada para promover cuidado integrado interdisciplinar quando o paciente relata risco de interrupção do tratamento ou fome.
- **Descrição Técnica:**
  - Conectar os alertas calculados em `calcularAlertasVulnerabilidade` ao painel de enfermagem (`AssistPanel.jsx`) e ao prontuário médico.
  - Exibir um badge discreto e acolhedor (ex.: `"Suporte Social Ativo"`) ao lado do nome do paciente na chamada de poltrona, orientando a equipe a reforçar o lanche intradialítico ou contatar o serviço social se o paciente faltar.
- **Benefício Operacional:** Prevenção ativa de abandono do tratamento dialítico e desnutrição grave em pacientes de alta vulnerabilidade.
- **Arquivos Envolvidos:** `src/components/AssistPanel.jsx`, `src/components/multi/SocialAnamneseForm.jsx`, `src/services/firebase/multiService.js`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-024] Sugestão Inteligente de Médicos Disponíveis para Resolução de Conflitos na Escala
- **Data:** 08/10/2026
- **Módulo:** `.MED` (Gestão Médica & Escalas)
- **Título:** Sugestão Automática de Médicos Disponíveis (Sem Conflito) ao Editar ou Resolver Plantões Sobrepostos
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada durante o desenvolvimento do `MedicalConflictsModal` e da resolução rápida de conflitos de plantão no módulo .MED.
- **Descrição Técnica:**
  - No formulário de alocação de plantão (`showAddModal`) e na resolução de conflitos, analisar a escala da data e turno selecionados.
  - Ordenar e categorizar a lista do dropdown `<select>` de médicos em dois grupos visuais:
    1. `Médicos Disponíveis (Sem Plantão no Turno)` (sinalizados com ícone ou prefixo verde).
    2. `Médicos Ocupados / Em Outro Salão` (desabilitados ou sinalizados com badge de aviso).
  - Incluir atalho de 1 toque: "Sugerir Médico Livre".
- **Benefício Operacional:** Redução drástica do tempo gasto pela coordenação médica para reatribuir plantões e zerar conflitos, evitando tentativas de escalação em médicos que já estão ocupados em outros salões.
- **Arquivos Envolvidos:** `src/components/medical/MedicalScheduleTab.jsx`, `src/components/medical/MedicalConflictsModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-025] Seletor Rápido de Destinatários por Grupo/Setor no NexaCONFIG
- **Data:** 08/10/2026
- **Módulo:** `.CONFIG` (Configurações Gerais & T.I.) / `.ASSIST` (Mural Assistencial)
- **Título:** Seletor Automático de E-mails de Destino por Categoria de Usuários no NexaCONFIG
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta levantada durante a estruturação da automação em nuvem do encaminhamento de comunicados do Mural (.ASSIST).
- **Descrição Técnica:**
  - Permitir que no NexaCONFIG o gestor selecione opções em bloco para destinatários do mural (ex.: `[x] Toda a Enfermagem`, `[x] Médicos Plantonistas`, `[x] Coordenação Clínica`).
  - O sistema compõe dinamicamente os e-mails dos usuários ativos desses perfis, sem exigir digitação manual de listas de e-mails.
- **Benefício Operacional:** Reduz manutenção manual e garante que novos profissionais contratados recebam os avisos automaticamente.
- **Arquivos Envolvidos:** `src/components/config/EmailConfigTab.jsx`, `src/services/firebase/systemService.js`.
- **Complexidade:** Média.

---

### [SM-026] Botão de Sincronização de E-mails Sob Demanda no Cabeçalho do Mural
- **Data:** 08/10/2026
- **Módulo:** `.ASSIST` (Mural Assistencial & Enfermagem)
- **Título:** Botão Manual de Verificação Instantânea de E-mails do Mural na Nuvem
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Proposta levantada durante o planejamento da Cloud Function agendada a cada 5 minutos para o mural.
- **Descrição Técnica:**
  - Adicionar no cabeçalho do mural um botão de ação com ícone de atualização: "Sincronizar".
  - Ao clicar, chama endpoint Callable no Firebase Functions para disparar uma varredura IMAP imediata na caixa postal sem precisar aguardar os 5 minutos do Cloud Scheduler.
- **Benefício Operacional:** Agilidade para a equipe de enfermagem em situações de emergência quando um e-mail de alta hospitalar ou vaga acabou de ser recebido.
- **Arquivos Envolvidos:** `src/components/AssistPanel.jsx`, `functions/index.js`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-027] Auto-cadastro Pré-preenchido de Colaboradores não Localizados a partir do Holerite
- **Data:** 13/10/2026
- **Módulo:** `.HR` (Recursos Humanos & Gestão de Pessoas)
- **Título:** Botão de Auto-cadastro com Dados Pré-preenchidos do Holerite para Funcionários Novos sem Vínculo
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada durante o aprimoramento da importação em lote de holerites Alterdata/Youk Manager quando contracheques de novos admitidos são importados antes do cadastro no sistema.
- **Descrição Técnica:**
  - Na tabela de conferência de holerites (`PayslipsTab.jsx`), para linhas em que o colaborador permanecer não vinculado (status "Pendente"), disponibilizar um botão de ação rápida: `+ Cadastrar`.
  - Ao clicar, abrir o modal de cadastro de colaborador (`showEmpModal`) com campos automaticamente preenchidos a partir dos dados extraídos do PDF: Nome Completo, Matrícula/Código, Cargo, CBO, Data de Admissão e Salário Base.
  - Ao salvar o cadastro, vincular imediatamente o novo colaborador ao holerite correspondente e atualizar o status para "Pronto".
- **Benefício Operacional:** Elimina retrabalho de digitação manual pela equipe de RH ao admitir novos funcionários, garantindo integridade cadastral imediata.
- **Arquivos Envolvidos:** `src/components/HR/PayslipsTab.jsx`, `src/components/HRPanel.jsx`, `src/services/firebase/hrService.ts`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-028] Alerta Preventivo de Holerites sem CPF antes da Exportação Youk
- **Data:** 13/10/2026
- **Módulo:** `.HR` (Recursos Humanos & Gestão de Pessoas)
- **Título:** Alerta Preventivo de Holerites Pendentes de CPF antes do Download da Planilha Youk
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** Ao clicar em Exportar na aba Folha, caso ainda existam colaboradores sem vínculo ou sem CPF cadastrado, o arquivo Excel é gerado com a coluna CPF vazia para esses registros, o que causa rejeição na validação interna do aplicativo Youk Manager.
- **Descrição Técnica:**
  - No botão "Exportar" em `PayslipsTab.jsx`, verificar a quantidade de itens cujo CPF final está vazio (`!item.matchedEmployee?.cpf && !item.cpf`).
  - Se houver pendências, exibir um modal de confirmação ou banner amarelo de aviso: *"Existem X holerites sem CPF vinculado. Deseja exportar mesmo assim ou concluir a vinculação antes?"*.
- **Benefício Operacional:** Evita retrabalho de envio ao suporte do Youk e rejeição de lotes de folha de pagamento na homologação.
- **Arquivos Envolvidos:** `src/components/HR/PayslipsTab.jsx`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-029] Filtro com Busca Textual Rápida no Seletor de Vínculo de Colaboradores
- **Data:** 13/10/2026
- **Módulo:** `.HR` (Recursos Humanos & Gestão de Pessoas)
- **Título:** Campo com Busca Rápida / Autocomplete no Seletor de Colaboradores da Folha
- **Status:** `Aprovada / Implementada`
- **Origem / Contexto:** A ordenação alfabética implementada organiza o dropdown `<select>`, mas em clínicas com mais de 100 a 200 colaboradores a rolagem do select tradicional pode exigir tempo de navegação.
- **Descrição Técnica:**
  - Substituir o `<select>` nativo ou adicionar um componente de dropdown pesquisável (Combobox / Autocomplete) com digitação em tempo real (ex.: digitando "Mari" já filtra Mariana, Marisa, etc.).
- **Benefício Operacional:** Localização e vinculação manual instantânea em menos de 2 segundos para qualquer colaborador.
- **Arquivos Envolvidos:** `src/components/HR/PayslipsTab.jsx`, `src/components/HR/PayslipImportModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-030] Importador de Novas Planilhas Mensais de Fisioterapia (.xlsx) via Drag & Drop
- **Data:** 25/10/2026
- **Módulo:** `.MULTI` (Multidisciplinar / Fisioterapia)
- **Título:** Importação em Lote de Planilhas Mensais de Fisioterapia com Vinculação Automática de Pacientes
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** A base histórica de Junho a Outubro de 2026 foi importada com 100% de precisão cadastral. Para meses futuros (ex.: Novembro, Dezembro), caso a equipe de fisioterapia elabore previamente a planilha no modelo do Quadro de Indicadores, seria vantajoso dispor de uma rotina de ingestão direta no próprio módulo para importar o mês em 1 clique sem necessidade de lançar paciente a paciente.
- **Descrição Técnica:**
  - Na aba `MultiPhysiotherapyTab.jsx`, adicionar botão de ação `"Importar Planilha"` com dropzone modal.
  - Ler o arquivo Excel (.xlsx), validar os cabeçalhos de colunas (Tratamentos, Paciente, Gênero, Sessões, Turno, Salão, BOM/REGULAR, Aderente, Sintomas e Demanda) e executar o cruzamento com a base de pacientes via motor de busca / normalização.
  - Gravar os novos registros e atualizar automaticamente os dados consolidados do setor Fisioterapia no módulo BI.
- **Benefício Operacional:** Redução expressiva de tempo operacional no fechamento mensal da fisioterapia, viabilizando ingestão de mais de 150 a 200 atendimentos em segundos.
- **Arquivos Envolvidos:** `src/components/multi/MultiPhysiotherapyTab.jsx`, `src/services/firebase/multiService.js`.
- **Complexidade:** Média.

### [SM-031] Botão de Disparo Rápido WhatsApp na Ficha de Contatos e Acompanhantes
- **Data:** 14/11/2026
- **Módulo:** `.RECEPTION` / `.ASSIST` (Cadastro de Pacientes)
- **Título:** Disparo Rápido de Conversa WhatsApp para Pacientes e Familiares Cadastrados
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Com a consolidação da base de 2.089 pacientes e 1.957 contatos telefônicos (incluindo telefones diretos e celulares de familiares como filhos, cônjuges e irmãos com notas de recado), a recepção e o serviço social frequentemente necessitam contactar acompanhantes para confirmação de presença, transporte ou avisos clínicos.
- **Descrição Técnica:**
  - Adicionar ícone de ação direta do WhatsApp ao lado de cada telefone exibido na tabela e na lista detalhada de contatos do modal de pacientes.
  - Ao clicar, sanitizar os dígitos telefônicos (acrescentando DDI 55) e abrir link `https://wa.me/55...` em nova aba com mensagem inicial amigável da clínica.
- **Benefício Operacional:** Comunicação imediata em 1 clique com familiares e acompanhantes, eliminando erros de digitação e acelerando convocações do serviço social e recepção.
- **Arquivos Envolvidos:** `src/components/PatientsPanel.jsx`, `src/components/ReceptionPanel.jsx`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-032] Coluna do Módulo Reuso de Dialisadores (.REUSE) na Matriz RBAC do .CONFIG
- **Data:** 03/12/2026
- **Módulo:** `.CONFIG` (Configurações) / `.REUSE` (Reuso de Dialisadores)
- **Título:** Inclusão de Permissão Granular do Módulo Reuso na Aba Perfis do .CONFIG
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada ao corrigir a ausência da coluna `Multidisciplinar` (`multi`) na matriz RBAC do `.CONFIG`. Verificou-se que o módulo `Reuso de Dialisadores` (`reuse`), exibido em `ModuleSelector.jsx`, também ainda não possui chave explícita em `DEFAULT_USER_PROFILES` nem coluna configurável em `ConfigPanel.jsx`.
- **Descrição Técnica:**
  - Adicionar `{ key: 'reuse', label: 'Reuso' }` em `rbacModules` dentro de `ConfigPanel.jsx`.
  - Adicionar `reuse` em `DEFAULT_USER_PROFILES` (`authService.js`) com migração única idempotente para perfis existentes no Firestore.
- **Benefício Operacional:** Permite liberar ou bloquear o módulo `.REUSE` por perfil diretamente no `.CONFIG` com controle `Bloqueado`, `Leitura` ou `Escrita`.
- **Arquivos Envolvidos:** `src/components/ConfigPanel.jsx`, `src/services/firebase/authService.js`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-033] Otimização de Build e Code-Splitting de Chunks (Bundle & Legacy)
- **Data:** 08/12/2026
- **Módulo:** Geral / Infraestrutura de Build (`vite.config.ts`, `src/App.jsx`)
- **Título:** Code-Splitting por Módulo e Correção de Imports Dinâmicos Ineficazes
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada durante a validação de build (`vite build`), que levou ~20m 44s e gerou um único chunk principal de ~15,8 MB (`index.js` + `index-legacy.js`), além de múltiplos avisos `INEFFECTIVE_DYNAMIC_IMPORT` (em `src/firebase.js`, `xlsx`, `clinicalService.js`, `systemService.js`, `assistService.js`, `multiService.js`, `sesmtConstants.js`, `passwordPolicy.js` e `firebase/firestore`).
- **Descrição Técnica:**
  - Adotar carregamento sob demanda (`React.lazy` + `Suspense`) para os painéis dos módulos em `src/App.jsx` (evitando carregar todos os módulos e bibliotecas pesadas como `xlsx`, `jspdf`, `recharts` e `pdfjs-dist` no bundle inicial).
  - Configurar `build.rolldownOptions.output.codeSplitting` em `vite.config.ts` para isolar fornecedores pesados (`firebase`, `xlsx`, `recharts`, `pdf`).
  - Padronizar imports estáticos vs. dinâmicos nos serviços onde há `INEFFECTIVE_DYNAMIC_IMPORT` para que os chunks sejam efetivamente separados.
  - Revisar a necessidade do `@vitejs/plugin-legacy` para alvos muito antigos se aplicável.
- **Benefício Operacional:** Redução drástica do tempo de build/deploy e carregamento inicial muito mais rápido da aplicação nos computadores e tablets da clínica.
- **Arquivos Envolvidos:** `vite.config.ts`, `src/App.jsx`, `src/firebase.js`, `src/services/firebase/*.js`.
- **Complexidade:** Média.

---

### [SM-034] Conversão dos 16 Treinamentos Clínicos Anteriores para Slides Visuais Interativos
- **Data:** 08/12/2026
- **Módulo:** `.HR` (Recursos Humanos / Treinamentos)
- **Título:** Migração dos Demais 16 Treinamentos de Nefrologia para o Carrossel VisualSlideDeck
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada após a criação do treinamento visual *"Mais do que Cuidar, Precisamos Acolher"* com o componente `VisualSlideDeck.jsx`. Os 16 treinamentos anteriores em `nephrologyTrainingsData.js` ainda exibem apenas texto corrido (`textContent`) no Portal do Colaborador.
- **Descrição Técnica:**
  - Estruturar `visualSlides` com ilustrações e cards de pontos-chave para cada um dos 16 treinamentos técnicos de nefrologia (FAV, CVC, Emergências, Tratamento de Água, Kt/V, PGRSS, LGPD, etc.).
  - Gerar imagens/infográficos temáticos em `public/docs/` e vincular ao catálogo de `nephrologyTrainingsData.js`.
- **Benefício Operacional:** Padroniza a experiência visual interativa em 100% da trilha de capacitações da clínica, aumentando o engajamento e a retenção do conteúdo pelos colaboradores.
- **Arquivos Envolvidos:** `src/data/nephrologyTrainingsData.js`, `src/components/training/VisualSlideDeck.jsx`, `public/docs/`.
- **Complexidade:** Média.

---

### [SM-035] Conexão de Recepção Diária entre `.RECEPTION` e `.CALENDAR`
- **Data:** 10/12/2026
- **Módulo:** `.RECEPTION` (Recepção) / `.CALENDAR` (Agenda)
- **Título:** Exibição dos Agendamentos do Dia e Confirmação de Chegada (`Chegou`) Diretamente na Recepção
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada durante a auditoria pré-produção do módulo `.CALENDAR`. O gestor optou por implementar apenas a unificação do manual agora e guardar esta integração para decisão futura.
- **Descrição Técnica:**
  - Conectar `ReceptionPanel.jsx` ao serviço `dbService.getAppointments()` filtrando pela data atual (`toLocalDateStr(new Date())`) e unidade ativa.
  - Exibir na recepção um cartão/aba compacta com os agendamentos previstos do dia, permitindo registrar presença (`Chegou` -> `Aguardando` com carimbo `checkInTime`) ou abrir a TV de chamada diretamente pela tela da recepção sem precisar alternar para o `.CALENDAR`.
- **Benefício Operacional:** Agiliza o atendimento no balcão da recepção ao centralizar o check-in dos pacientes agendados no mesmo módulo em que a recepcionista consulta o cadastro e contatos.
- **Arquivos Envolvidos:** `src/components/ReceptionPanel.jsx`, `src/services/firebase/clinicalService.js`.
- **Complexidade:** Média.

---

### [SM-036] Importador Direto de Novas Planilhas Excel (`.xlsx`) no `.COMMISSIONS`
- **Data:** 11/12/2026
- **Módulo:** `.COMMISSIONS` (Comissões de Enfermagem)
- **Título:** Upload Mensal de Planilhas Excel Diretamente pela Interface do Usuário
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Sugerida após a criação do módulo `.COMMISSIONS` e importação integral das 6 planilhas de 2026 (`docs/COMISSAO`). O usuário optou por priorizar a exibição na ficha do paciente (`SM-037`) e guardar este item para futuro.
- **Descrição Técnica:**
  - Adicionar botão **Importar** no cabeçalho de `CommissionsPanel.jsx` utilizando `xlsx` (`parseCommissionExcelWorkbook`) com pré-visualização das linhas detectadas, desduplicação por chave idempotente e criação automática de pacientes ausentes antes de gravar em `nursing_commissions`.
- **Benefício Operacional:** Permite à coordenação de enfermagem atualizar ou carregar novos meses/anos (ex.: planilhas de 2027) de forma autônoma diretamente pelo navegador.
- **Arquivos Envolvidos:** `src/components/commissions/CommissionsPanel.jsx`, `src/services/firebase/commissionsService.js`.
- **Complexidade:** Média.

---

### [SM-037] Resumo de Comissões na Ficha do Paciente (`.RECEPTION` e `.CLINIC`)
- **Data:** 11/12/2026
- **Módulo:** `.COMMISSIONS`, `.RECEPTION`, `.CLINIC`
- **Título:** Exibição Integrada do Histórico das 5 Comissões na Ficha do Paciente
- **Status:** `Aprovada / Implementada (v5.0.104)`
- **Origem / Contexto:** Sugestão nº 2 aprovada pelo usuário após entrega inicial do módulo `.COMMISSIONS`.
- **Descrição Técnica:**
  - Extraído o componente reutilizável `PatientCommissionsSummary.jsx` apoiado pelo método em cache `getPatientCommissionsHistory` em `commissionsService.js`, conectado diretamente na aba `7. Comissões` do modal cadastral em `ReceptionPanel.jsx` e na nova aba `Comissões` em `ClinicalPanel.jsx`.
- **Benefício Operacional:** Equipe assistencial e médica visualiza acessos (`CDL/Permcath`), infecções, precauções, internações e óbitos sem precisar sair da ficha ou prontuário do paciente.
- **Arquivos Envolvidos:** `src/components/commissions/PatientCommissionsSummary.jsx`, `src/components/commissions/PatientCommissionsModal.jsx`, `src/services/firebase/commissionsService.js`, `src/components/ReceptionPanel.jsx`, `src/components/ClinicalPanel.jsx`.
- **Complexidade:** Média.

---

### [SM-038] Higienização da Escala `.ASSIST` com Base Exclusiva nos 574 Pacientes Ativos
- **Data:** 11/12/2026
- **Módulo:** `.ASSIST` (Mural Assistencial & Escala HD)
- **Título:** Sincronização e Limpeza de Cadeiras/Pontos da Escala HD Removendo Ex-Pacientes e Sufixos Legados
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada durante a atualização cadastral de 12/2026 via planilhas `SELECT_GERAL`. A base inicial `initialDialysisSchedule.json` ainda possui 120 pacientes fora da lista dos 574 ativos atuais, além de nomes concatenados com tags antigas (ex.: `FAV AG 16`, `DN CDLLP`).
- **Descrição Técnica:**
  - Executar rotina de limpeza e sincronização em `initialDialysisSchedule.json` e na coleção `dialysis_schedules` do Firestore removendo egressos/inativos das cadeiras/pontos e normalizando salão, turno e dias conforme o cadastro ativo atualizado.
- **Benefício Operacional:** Elimina pacientes antigos da escala de hemodiálise em `.ASSIST`, evitando apontamentos ou check-ins equivocados nos pontos e máquinas.
- **Arquivos Envolvidos:** `src/data/initialDialysisSchedule.json`, `src/services/firebase/dialysisScheduleService.js`, `src/components/assist/DialysisScheduleTab.jsx`.
- **Complexidade:** Média.

---

### [SM-039] Filtro Rápido "Somente Ativos" nas Abas Históricas de `.COMMISSIONS`
- **Data:** 11/12/2026
- **Módulo:** `.COMMISSIONS` (Comissões de Enfermagem)
- **Título:** Alternância Rápida entre Pacientes Ativos e Histórico Completo nas Abas de Infecções, Precauções e Internações
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Sugerida após restringir os cards do Painel e a aba `Acesso` exclusivamente aos 574 pacientes em tratamento ativo (`v5.0.110`), preservando os registros históricos de egressos nas tabelas das demais abas.
- **Descrição Técnica:**
  - Adicionar filtro discreto de situação (`Todos` | `Ativos`) na barra de filtros de `CommissionsPanel.jsx` para as abas `Infecções`, `Precauções` e `Internações` utilizando `isActiveTreatmentPatient`.
- **Benefício Operacional:** Facilita auditorias clínicas focadas apenas nos pacientes atualmente em tratamento sem perder a rastreabilidade histórica de 2026.
- **Arquivos Envolvidos:** `src/components/commissions/CommissionsPanel.jsx`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


---

### [SM-040] Registro de Análise Crítica e Censo Mensal (DP / Kt/V) Direto no `.COMMISSIONS`
- **Data:** 14/12/2026
- **Módulo:** `.COMMISSIONS` (Comissões de Enfermagem) / `.INDEX` (BI)
- **Título:** Modal Rápido de Análise Crítica Mensal e Lançamento de Censo Dialsist (DP / Kt/V) no Painel das Comissões
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.114 após integrar os 5 indicadores oficiais das Comissões ao módulo BI (`.INDEX`). Enquanto Infecção de Acesso Vascular, CDL > 3 Meses e Hospitalização Clínica já são calculados automaticamente pelos registros de `.COMMISSIONS`, a Diálise Peritoneal (`percentual_dialise_peritoneal`) e o texto de **Análise Crítica** mensal ainda exigem lançamento no módulo BI (`.INDEX`) ou importação via Dialsist/Laboratório.
- **Descrição Técnica:**
  - Na seção **`Indicadores BI (.INDEX)`** de `CommissionsDashboardTab.jsx`, adicionar botão/ação rápida em cada card para abrir um modal simples onde a equipe da Comissão possa digitar e salvar a **`Análise Crítica`** do mês (`criticalAnalysis`) diretamente no documento `indicator_data` do Firestore.
  - Permitir no mesmo fluxo informar ou importar os totais mensais de pacientes em **Diálise Peritoneal (DP)** e **Kt/V ≥ 1,2** oriundos do sistema Dialsist quando ainda não houver integração automática da respectiva competência.
- **Benefício Operacional:** Centraliza 100% da rotina mensal das Comissões (registros assistenciais, fechamento dos 5 indicadores e redação da Análise Crítica para reunião de Gestão à Vista) em um único módulo sem alternar de tela.
- **Arquivos Envolvidos:** `src/components/commissions/CommissionsDashboardTab.jsx`, `src/services/firebase/clinicalService.js`, `src/services/firebase/commissionIndicatorCalculator.js`, `src/mockFirebase.js`.
- **Complexidade:** Baixa.

---

### [SM-041] Botão "Guia" (PDF) Dentro da Janela de Modelos de Documentos
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia)
- **Título:** Botão de Download/Abertura Direta do Manual em PDF na Janela `Modelos`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 após a geração do guia operacional em PDF `docs/ESTOQUE/Manual_Aprendizado_Notas_e_Boletos_NexAi.pdf` explicando como ensinar notas fiscais (com e sem retenções) e boletos no sistema.
- **Descrição Técnica:**
  - Adicionar um botão discreto **`Manual`** / **`Guia`** no cabeçalho de `DocumentModelTrainerModal.jsx` que gere dinamicamente (via `jsPDF`) ou baixe o guia prático atualizado diretamente pelo navegador.
- **Benefício Operacional:** Elimina a dependência de arquivo avulso em pastas locais, permitindo que qualquer usuário da farmácia/estoque consulte ou imprima o tutorial na hora em que estiver na tela de aprendizado.
- **Arquivos Envolvidos:** `src/components/Stock/DocumentModelTrainerModal.jsx`.
- **Complexidade:** Baixa.

---

### [SM-042] Geração Automática de Guias de Retenção (IRRF / CSRF / ISSQN) no Financeiro
- **Data:** 15/12/2026
- **Módulo:** `.STOCK` (Estoque / Farmácia) / `.FINANCE` (Financeiro)
- **Título:** Lançamento Opcional de Guias Tributárias (DARF / ISS Retido) em Contas a Pagar a Partir das Retenções da NFS-e
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.116 durante a adaptação da DANFSe v2.0 com retenções (Trindade Barbosa Análises Clínicas — Bruto R$ 45.146,28, Retenções R$ 2.776,49, Líquido R$ 42.369,79).
- **Descrição Técnica:**
  - Na Etapa 3 (Financeiro) do assistente de importação de notas em `StockPanel.jsx` / `useStockLogic.jsx`, adicionar opção para gerar, além do título principal ao fornecedor pelo **Valor Líquido**, lançamentos separados em `accounts_payable` para os impostos retidos na fonte (`IRRF`, `CSRF PIS/COFINS/CSLL`, `INSS` e `ISSQN Retido`) com seus respectivos vencimentos legais.
- **Benefício Operacional:** Garante conciliação completa no Fluxo de Caixa e Contas a Pagar entre o valor líquido pago ao prestador e os recolhimentos tributários devidos pela clínica.
- **Arquivos Envolvidos:** `src/components/StockPanel.jsx`, `src/components/Stock/hooks/useStockLogic.jsx`, `src/services/firebase/financialService.js`.
- **Complexidade:** Média.

---

### [SM-043] Ativação Nativa do Bucket Firebase Storage no Console
- **Data:** 15/12/2026
- **Módulo:** `.SESMT` / Infraestrutura Firebase
- **Título:** Inicialização do Bucket Padrão `nexa-index.firebasestorage.app` e Publicação de `storage.rules`
- **Status:** `Pendente / Aguardando Decisão Futura`
- **Origem / Contexto:** Identificada na v5.0.115 ao diagnosticar erro `404` no envio de vídeos do SESMT, quando foi implementado o transporte resiliente via `sesmt_evidence_videos` + Cloud Function `sesmtVideo`.
- **Descrição Técnica:**
  - Acessar `https://console.firebase.google.com/project/nexa-index/storage`, clicar em **Começar (Get Started)** para provisionar o bucket padrão e executar `npx firebase-tools deploy --only storage`.
  - Após ativo, `storageService.ts` passa a enviar novos vídeos e anexos diretamente para o bucket nativo do Cloud Storage (poupando documentos do Firestore).
- **Benefício Operacional:** Armazenamento de mídia em object storage nativo com menor custo de leitura/armazenamento no longo prazo.
- **Arquivos Envolvidos:** `storage.rules`, `src/services/firebase/storageService.ts`.
- **Complexidade:** Baixa.


