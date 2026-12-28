# Entrega — Teste Prático Dev No-Code Junior

## 1. Projeto funcionando
- Link: _[URL da Vercel]_
- Acesso: _[e-mail e senha: informe só no documento enviado, não no GitHub]_

## 2. Supabase
- _[print]_ Database → Schema Visualizer, com as 6 tabelas e as relações
- _[print]_ Table Editor: `clientes`, `produtos`, `pedidos` e `itens_pedido` com dados
- _[print]_ Authentication → Policies, com o RLS ativo
- _[print]_ SQL Editor com `TODOS OS TESTES PASSARAM`

## 3. Automações
Para cada workflow (1, 2 e 3):
- _[print]_ workflow ativo
- _[print]_ Executions com uma execução de produção bem-sucedida
- _[print]_ dado recebido no webhook.site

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
