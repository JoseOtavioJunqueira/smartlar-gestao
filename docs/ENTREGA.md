# Entrega — Teste Prático Dev No-Code Junior

## 1. Projeto funcionando
- Link: https://smartlar-gestao.vercel.app
- Acesso: e-mail e senha do usuário Rafael enviados junto com este documento (não ficam no GitHub).

![Dashboard](prints/01-dashboard.jpg)

Pedido de teste ponta a ponta (#13): 2x Câmera IP + 1x Sensor de presença + 1x Fechadura digital = R$ 1.970,00, levado de orçamento até concluído, com o histórico registrado.

![Pedido 13 concluído](prints/02-pedido-13-concluido.jpg)

## 2. Supabase
Schema com as 6 tabelas e as relações:

![Schema](prints/05-supabase-schema.jpg)

Tabelas com dados (`pedidos` e `itens_pedido`):

![Pedidos](prints/07-supabase-tabela-pedidos.jpg)
![Itens do pedido](prints/08-supabase-tabela-itens.jpg)

RLS ativo, com acesso só para usuário autenticado:

![Policies](prints/06-supabase-rls-policies.jpg)

Testes das regras de negócio (`supabase/tests/regras_de_negocio.sql`) rodando no SQL Editor:

![Testes](prints/09-supabase-testes-passaram.jpg)

## 3. Automações
Os 4 workflows publicados no n8n (0 = registro de erros, 1 = novo pedido, 2 = instalações de amanhã, 3 = faturamento):

![Workflows](prints/03-n8n-workflows-ativos.jpg)

Execuções com sucesso:

![Execuções](prints/04-n8n-execucoes-sucesso.jpg)

Dados recebidos no webhook.site:

**Workflow 1 — Novo pedido**
![Novo pedido](prints/10-webhook-novo-pedido.jpg)

**Workflow 2 — Instalações de amanhã** (roda todo dia às 18h)
![Instalações de amanhã](prints/12-webhook-instalacoes-amanha.jpg)

Execução automática de produção às 18h (disparada pelo agendamento, sem intervenção manual):

![Execução automática 18h](prints/13-n8n-execucao-automatica-18h.jpg)
![Webhook 18h](prints/14-webhook-18h.jpg)

**Workflow 3 — Faturamento**
![Faturamento](prints/11-webhook-faturamento.jpg)

## 4. Decisões técnicas
**Modelagem.** Um pedido pertence a um cliente e tem vários itens; o técnico entra só no agendamento. O item guarda o preço da venda, para que reajustes não alterem pedidos antigos. Acrescentei número do pedido, data de conclusão e histórico de status.

**Cálculos.** O banco calcula subtotal e total. A tela mostra uma prévia, mas o valor oficial vem do banco. 2x Câmera IP + 1x Sensor = R$ 1.080,00, com teste automatizado.

**Fluxo de status.** Um trigger bloqueia qualquer transição fora do fluxo, venha de onde vier. A tela só mostra os botões permitidos.

**n8n e Supabase.** Um trigger avisa o n8n quando o pedido nasce ou é concluído, e o n8n consulta o pedido no banco. O alerta diário consulta direto as instalações de amanhã. Há novas tentativas e um workflow que registra falhas.

**Com mais tempo.** Login por técnico, reagendamento, aviso de conflito de horário e reenvio de avisos perdidos.

Detalhes em [DECISOES.md](DECISOES.md).

## 5. Uso de IA
Veja [USO_DE_IA.md](USO_DE_IA.md).

## 6. Repositório
https://github.com/JoseOtavioJunqueira/smartlar-gestao
