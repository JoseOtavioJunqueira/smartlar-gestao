# Decisões técnicas

## Banco

**As regras ficam no banco, não só na tela.** Frontend, n8n e SQL Editor passam pelos mesmos triggers, então nenhum caminho pula uma regra. A tela só esconde os botões que não se aplicam.

**Cálculo.** `subtotal` é uma coluna gerada (quantidade × preço). Um trigger soma os subtotais em `pedidos.valor_total` a cada mudança nos itens. O usuário logado não tem permissão de escrever no total. Valores em `numeric(10,2)`, porque ponto flutuante erra centavos.

**Preço histórico.** `itens_pedido.preco_unitario` é copiado do catálogo pelo banco na hora da venda. Reajustar um produto não altera pedidos antigos, e a tela não consegue mandar um preço forjado.

**Status.** É texto com `CHECK`, mais simples de alterar que um enum. O trigger `validar_status_pedido` tem a lista das seis transições permitidas e recusa todo o resto. Para agendar, exige técnico e data. Depois de aprovado, os itens não mudam mais.

**Sem cancelamento após agendar.** É o que o enunciado define. Na vida real provavelmente faria falta; eu confirmaria com o Rafael.

**Criação do pedido.** A função `criar_pedido` grava pedido e itens numa única transação: ou entra tudo, ou nada.

**Campos além do mínimo.** `numero` (fácil de falar ao telefone), `concluido_em` (define o mês do faturamento) e a tabela `historico_status`, preenchida por trigger.

**Dashboard em view.** O banco soma e devolve uma linha, em vez de a tela baixar todos os pedidos. O mês vira no fuso de São Paulo. "Pedidos no mês" conta todos os criados, inclusive cancelados.

**Instalações atrasadas aparecem no dashboard.** Se só mostrasse os próximos 7 dias, uma instalação esquecida ontem sumiria da tela.

## Segurança

- **RLS** em todas as tabelas: visitante não lê nada, só usuário logado.
- **Permissão por coluna:** total, número e data de conclusão só o banco escreve; o histórico é somente leitura.
- **Cadastro de usuários precisa estar desativado** no Supabase, porque todo usuário logado vê tudo.
- A chave secreta existe só na credencial do n8n.

## Integração com o n8n

**Trigger versionado em vez de webhook criado no painel.** Usa o mesmo mecanismo do Database Webhooks (`pg_net`), mas fica no repositório. URL e segredo ficam numa tabela fora da API.

**O n8n busca o pedido no banco em vez de confiar no aviso.** O aviso é montado no `INSERT` do pedido, antes dos itens, quando o total ainda é zero. Como ele só sai depois do commit, a consulta seguinte já encontra o total certo.

**"Amanhã" é calculado no fuso de São Paulo.** Em UTC, uma instalação às 22h cairia no dia seguinte.

## Limitações e próximos passos

- Um só perfil de acesso: os técnicos veem o mesmo que o Rafael. O próximo passo seria um login por técnico, com RLS por função.
- Não há reagendamento nem edição de itens pela tela, e o sistema não avisa se o técnico já tem outra instalação no horário.
- A busca roda no navegador, sobre no máximo 1.000 registros (limite padrão da API). Com mais volume, eu paginaria e buscaria no banco.
- Aviso perdido com o n8n fora do ar não é reenviado. Eu criaria uma tabela de pendências, varrida periodicamente.
