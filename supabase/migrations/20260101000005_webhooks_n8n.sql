-- SmartLar: avisa o n8n quando um pedido nasce ou é concluído.
-- É o mesmo mecanismo do "Database Webhooks" do painel do Supabase (trigger + pg_net),
-- só que versionado. O corpo segue o mesmo formato: type, table, schema, record, old_record.

create extension if not exists pg_net;

-- Schema fora da API: URL e segredo não são acessíveis pelo frontend.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.webhooks (
  evento  text primary key check (evento in ('novo_pedido', 'pedido_concluido')),
  url     text not null,
  segredo text not null
);

create function private.notificar_n8n() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_webhook private.webhooks;
begin
  select * into v_webhook from private.webhooks where evento = tg_argv[0];
  if not found then
    return null; -- ainda não configurado
  end if;

  -- Assíncrono: a requisição só sai depois do commit, quando os itens já existem.
  perform net.http_post(
    url     := v_webhook.url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-smartlar-token', v_webhook.segredo),
    body    := jsonb_build_object(
      'type', tg_op, 'table', tg_table_name, 'schema', tg_table_schema,
      'record', to_jsonb(new),
      'old_record', case when tg_op = 'UPDATE' then to_jsonb(old) end
    )
  );
  return null;
exception when others then
  -- Falha na notificação nunca pode impedir o Rafael de salvar um pedido.
  raise warning 'Falha ao notificar o n8n (%): %', tg_argv[0], sqlerrm;
  return null;
end;
$$;

create trigger webhook_novo_pedido
after insert on public.pedidos
for each row when (new.status = 'orcamento')
execute function private.notificar_n8n('novo_pedido');

create trigger webhook_pedido_concluido
after update on public.pedidos
for each row when (old.status <> 'concluido' and new.status = 'concluido')
execute function private.notificar_n8n('pedido_concluido');
