-- Rode no SQL Editor depois de ativar os workflows no n8n.
-- Troque as URLs (Production URL de cada nó Webhook) e o segredo.
-- NÃO commite este arquivo preenchido.
insert into private.webhooks (evento, url, segredo) values
  ('novo_pedido',      'https://SEU-USUARIO.app.n8n.cloud/webhook/smartlar-novo-pedido',      'TROQUE-POR-UM-SEGREDO-LONGO'),
  ('pedido_concluido', 'https://SEU-USUARIO.app.n8n.cloud/webhook/smartlar-pedido-concluido', 'TROQUE-POR-UM-SEGREDO-LONGO')
on conflict (evento) do update set url = excluded.url, segredo = excluded.segredo;

-- Para conferir as últimas chamadas (status_code 200 = n8n recebeu):
-- select id, status_code, error_msg, created from net._http_response order by created desc limit 10;
