# Roteiro de teste ponta a ponta

Antes: anote os números do dashboard e deixe o webhook.site aberto.

| # | Faça | Deve acontecer |
|---|---|---|
| 1 | Abra o sistema sem login | Aparece a tela de login |
| 2 | Novo Pedido → Novo cliente, sem telefone | Não salva |
| 3 | Complete o cadastro | O cliente já fica selecionado |
| 4 | Adicione 2x Câmera IP + 1x Sensor de presença | Total R$ 1.080,00 |
| 5 | Adicione 1x Assistente de voz | Total R$ 1.479,00 |
| 6 | Escolha Pix e salve | Abre o pedido como Orçamento, com o mesmo total |
| 7 | Veja o webhook.site | Chegou `novo_pedido` com cliente, valor e data |
| 8 | Veja os botões do pedido | Só Aprovar e Cancelar |
| 9 | Aprove e agende para amanhã com o Lucas | Sem técnico ou data, não agenda |
| 10 | Dashboard | "A receber" subiu R$ 1.479,00; instalação na lista |
| 11 | Dispare a automação 2 | O resumo inclui esse pedido |
| 12 | Agenda → Lucas → Iniciar → Concluir | O pedido sai da agenda |
| 13 | Dashboard | "Faturado" subiu R$ 1.479,00; "A receber" voltou |
| 14 | Detalhe do pedido | Histórico com 5 linhas |
| 15 | Veja o webhook.site | Chegou `faturamento` com a forma de pagamento |
| 16 | SQL Editor: `update pedidos set status = 'concluido' where numero = 1;` | Erro "Transição de status inválida" |
