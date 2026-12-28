-- Testes das regras de negócio. Cole no SQL Editor do Supabase (depois do seed) e rode.
-- Cada regra que falhar interrompe com erro. No fim desfaz tudo (rollback), sem sujar os dados.
-- Sucesso = última linha "TODOS OS TESTES PASSARAM".

begin;

-- Os testes não devem chamar o n8n.
delete from private.webhooks;

create function pg_temp.deve_falhar(p_sql text, p_trecho text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm ilike '%' || p_trecho || '%' then
      return;
    end if;
    raise exception 'FALHOU: erro inesperado em [%]: %', p_sql, sqlerrm;
  end;
  raise exception 'FALHOU: deveria ter sido bloqueado: %', p_sql;
end;
$$;

do $$
declare
  v_cliente uuid;
  v_tecnico uuid := (select id from public.tecnicos where nome = 'Lucas');
  v_camera  uuid := (select id from public.produtos where nome = 'Câmera IP');
  v_sensor  uuid := (select id from public.produtos where nome = 'Sensor de presença');
  v_pedido  uuid;
  v_total   numeric;
  v_antes   record;
  v_depois  record;
  v_s       text;
  v_qtd     int;
begin
  insert into public.clientes (nome, telefone, endereco)
  values ('Cliente de teste', '11900000000', 'Rua do Teste, 1') returning id into v_cliente;
  select * into v_antes from public.vw_dashboard;

  -- 1) 2x Câmera IP (450) + 1x Sensor (180) = 1.080
  v_pedido := public.criar_pedido(v_cliente, 'pix', null, jsonb_build_array(
    jsonb_build_object('produto_id', v_camera, 'quantidade', 2),
    jsonb_build_object('produto_id', v_sensor, 'quantidade', 1)));
  select valor_total into v_total from public.pedidos where id = v_pedido;
  if v_total <> 1080 then raise exception 'FALHOU: total deveria ser 1080, veio %', v_total; end if;

  -- 2) Total acompanha alteração e remoção de item
  update public.itens_pedido set quantidade = 3 where pedido_id = v_pedido and produto_id = v_camera;
  select valor_total into v_total from public.pedidos where id = v_pedido;
  if v_total <> 1530 then raise exception 'FALHOU: total deveria ser 1530, veio %', v_total; end if;
  delete from public.itens_pedido where pedido_id = v_pedido and produto_id = v_sensor;
  select valor_total into v_total from public.pedidos where id = v_pedido;
  if v_total <> 1350 then raise exception 'FALHOU: total deveria ser 1350, veio %', v_total; end if;
  insert into public.itens_pedido (pedido_id, produto_id, quantidade) values (v_pedido, v_sensor, 1);
  update public.itens_pedido set quantidade = 2 where pedido_id = v_pedido and produto_id = v_camera;

  -- 3) Reajuste no catálogo não muda pedido antigo
  update public.produtos set preco_unitario = 999 where id = v_camera;
  select valor_total into v_total from public.pedidos where id = v_pedido;
  if v_total <> 1080 then raise exception 'FALHOU: reajuste alterou pedido antigo (%)', v_total; end if;

  -- 4) TODAS as transições proibidas a partir de orçamento
  foreach v_s in array array['agendado', 'em_andamento', 'concluido'] loop
    perform pg_temp.deve_falhar(format('update public.pedidos set status = %L where id = %L', v_s, v_pedido), 'inválida');
  end loop;

  -- 5) Caminho completo, tentando voltar/pular/cancelar em cada passo
  update public.pedidos set status = 'aprovado' where id = v_pedido;
  foreach v_s in array array['orcamento', 'em_andamento', 'concluido'] loop
    perform pg_temp.deve_falhar(format('update public.pedidos set status = %L where id = %L', v_s, v_pedido), 'inválida');
  end loop;
  perform pg_temp.deve_falhar(format('update public.pedidos set status = ''agendado'' where id = %L', v_pedido), 'informe o técnico');
  perform pg_temp.deve_falhar(format('delete from public.itens_pedido where pedido_id = %L', v_pedido), 'enquanto o pedido é um orçamento');

  update public.pedidos set status = 'agendado', tecnico_id = v_tecnico, data_instalacao = now() + interval '1 day' where id = v_pedido;
  foreach v_s in array array['orcamento', 'aprovado', 'concluido', 'cancelado'] loop
    perform pg_temp.deve_falhar(format('update public.pedidos set status = %L where id = %L', v_s, v_pedido), 'inválida');
  end loop;
  perform pg_temp.deve_falhar(format('update public.pedidos set tecnico_id = null where id = %L', v_pedido), 'pedido_agendado_tem_tecnico_e_data');

  update public.pedidos set status = 'em_andamento' where id = v_pedido;
  foreach v_s in array array['orcamento', 'aprovado', 'agendado', 'cancelado'] loop
    perform pg_temp.deve_falhar(format('update public.pedidos set status = %L where id = %L', v_s, v_pedido), 'inválida');
  end loop;

  update public.pedidos set status = 'concluido' where id = v_pedido;
  foreach v_s in array array['orcamento', 'aprovado', 'agendado', 'em_andamento', 'cancelado'] loop
    perform pg_temp.deve_falhar(format('update public.pedidos set status = %L where id = %L', v_s, v_pedido), 'inválida');
  end loop;

  -- 6) Histórico: criação + 4 mudanças
  select count(*) into v_qtd from public.historico_status where pedido_id = v_pedido;
  if v_qtd <> 5 then raise exception 'FALHOU: histórico deveria ter 5 linhas, tem %', v_qtd; end if;

  -- 7) Dashboard reflete o pedido concluído
  select * into v_depois from public.vw_dashboard;
  if v_depois.faturado_mes - v_antes.faturado_mes <> 1080
     or v_depois.pedidos_mes - v_antes.pedidos_mes <> 1
     or v_depois.a_receber <> v_antes.a_receber then
    raise exception 'FALHOU: dashboard não refletiu o pedido';
  end if;

  -- 8) Cancelamento: permitido de orçamento e de aprovado; cancelado é final
  v_pedido := public.criar_pedido(v_cliente, 'pix', null, jsonb_build_array(jsonb_build_object('produto_id', v_sensor, 'quantidade', 1)));
  update public.pedidos set status = 'cancelado' where id = v_pedido;
  perform pg_temp.deve_falhar(format('update public.pedidos set status = ''aprovado'' where id = %L', v_pedido), 'inválida');
  v_pedido := public.criar_pedido(v_cliente, 'pix', null, jsonb_build_array(jsonb_build_object('produto_id', v_sensor, 'quantidade', 1)));
  update public.pedidos set status = 'aprovado' where id = v_pedido;
  update public.pedidos set status = 'cancelado' where id = v_pedido;

  -- 9) Validações
  perform pg_temp.deve_falhar(format('select public.criar_pedido(%L, ''pix'', null, ''[]'')', v_cliente), 'pelo menos um produto');
  perform pg_temp.deve_falhar('insert into public.clientes (nome, endereco) values (''X'', ''Y'')', 'telefone');
  select count(*) into v_qtd from public.pedidos;
  perform pg_temp.deve_falhar(format('select public.criar_pedido(%L, ''pix'', null, %L)', v_cliente,
    jsonb_build_array(jsonb_build_object('produto_id', v_camera, 'quantidade', 1),
                      jsonb_build_object('produto_id', v_sensor, 'quantidade', 0))), 'quantidade');
  if (select count(*) from public.pedidos) <> v_qtd then
    raise exception 'FALHOU: sobrou pedido sem itens após erro';
  end if;
end;
$$;

-- 10) Segurança: visitante não lê nada; usuário logado não forja total nem histórico
set local role anon;
select pg_temp.deve_falhar('select * from public.clientes', 'permission denied');
select pg_temp.deve_falhar('select * from public.vw_pedidos', 'permission denied');
set local role authenticated;
select pg_temp.deve_falhar('update public.pedidos set valor_total = 1', 'permission denied');
select pg_temp.deve_falhar('delete from public.pedidos', 'permission denied');
select pg_temp.deve_falhar('delete from public.historico_status', 'permission denied');
select pg_temp.deve_falhar('select * from private.webhooks', 'permission denied');
reset role;

select 'TODOS OS TESTES PASSARAM' as resultado;

rollback;
