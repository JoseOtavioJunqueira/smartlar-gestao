-- SmartLar: consultas prontas usadas pelo frontend e pelo n8n.
-- security_invoker = a view respeita o RLS de quem consulta.

create view public.vw_pedidos with (security_invoker = on) as
select
  p.id, p.numero, p.status, p.valor_total, p.forma_pagamento, p.observacoes,
  p.data_instalacao, p.concluido_em, p.created_at,
  p.cliente_id, c.nome as cliente_nome, c.telefone as cliente_telefone,
  c.email as cliente_email, c.endereco as cliente_endereco,
  p.tecnico_id, t.nome as tecnico_nome,
  (select string_agg(i.quantidade || 'x ' || pr.nome, ', ' order by pr.nome)
     from public.itens_pedido i
     join public.produtos pr on pr.id = i.produto_id
    where i.pedido_id = p.id) as itens_resumo
from public.pedidos p
join public.clientes c on c.id = p.cliente_id
left join public.tecnicos t on t.id = p.tecnico_id;

-- Instalações agendadas de hoje até daqui a 7 dias. As que ficaram para trás também
-- aparecem, marcadas como atrasadas: sumir da tela seria repetir o problema do caderninho.
create view public.vw_proximas_instalacoes with (security_invoker = on) as
select v.*, v.data_instalacao < h.inicio_hoje as atrasada
from public.vw_pedidos v
cross join (
  select date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' as inicio_hoje
) h
where v.status = 'agendado'
  and v.data_instalacao < h.inicio_hoje + interval '8 days';

-- Uma linha com os indicadores. O mês vira no fuso de São Paulo, não em UTC.
create view public.vw_dashboard with (security_invoker = on) as
select
  count(*) filter (where p.created_at >= m.inicio_mes) as pedidos_mes,
  coalesce(sum(p.valor_total) filter (where p.status = 'concluido' and p.concluido_em >= m.inicio_mes), 0) as faturado_mes,
  coalesce(sum(p.valor_total) filter (where p.status = 'concluido'), 0) as faturado_total,
  coalesce(sum(p.valor_total) filter (where p.status in ('aprovado', 'agendado', 'em_andamento')), 0) as a_receber,
  count(*) filter (where p.status = 'aprovado') as aguardando_agendamento
from (
  select date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' as inicio_mes
) m
left join public.pedidos p on true;
