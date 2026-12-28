-- SmartLar: cálculo de total, fluxo de status e histórico, garantidos pelo banco.

-- 1) Itens ------------------------------------------------------------------

-- Antes de mexer num item: trava o pedido, confere se ainda é orçamento e
-- copia o preço atual do catálogo.
create function public.validar_item_pedido() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_pedido_id uuid := case when tg_op = 'DELETE' then old.pedido_id else new.pedido_id end;
  v_status    text;
begin
  if tg_op = 'UPDATE' and new.pedido_id <> old.pedido_id then
    raise exception 'Um item não pode mudar de pedido.' using errcode = 'P0001';
  end if;

  -- "for update" faz duas alterações simultâneas no mesmo pedido entrarem em fila,
  -- senão uma poderia calcular o total sem enxergar o item da outra.
  select status into v_status from public.pedidos where id = v_pedido_id for update;

  -- Sem pedido = exclusão em cascata (ou FK inválida, que o Postgres recusa depois).
  if found and v_status <> 'orcamento' then
    raise exception 'Só é possível alterar itens enquanto o pedido é um orçamento.' using errcode = 'P0001';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  if tg_op = 'INSERT' or new.produto_id <> old.produto_id then
    select preco_unitario into new.preco_unitario from public.produtos where id = new.produto_id;
  else
    new.preco_unitario := old.preco_unitario;
  end if;
  return new;
end;
$$;

create trigger validar_item_pedido
before insert or update or delete on public.itens_pedido
for each row execute function public.validar_item_pedido();

create function public.recalcular_total_pedido() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_pedido_id uuid := case when tg_op = 'DELETE' then old.pedido_id else new.pedido_id end;
begin
  update public.pedidos
     set valor_total = (select coalesce(sum(subtotal), 0) from public.itens_pedido where pedido_id = v_pedido_id)
   where id = v_pedido_id;
  return null;
end;
$$;

create trigger recalcular_total_pedido
after insert or update or delete on public.itens_pedido
for each row execute function public.recalcular_total_pedido();

-- 2) Fluxo de status ----------------------------------------------------------

create function public.validar_status_pedido() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'orcamento' then
      raise exception 'Todo pedido começa como orçamento.' using errcode = 'P0001';
    end if;
    return new;
  end if;

  if new.status = old.status then
    return new;
  end if;

  if (old.status, new.status) not in (
    ('orcamento', 'aprovado'),
    ('orcamento', 'cancelado'),
    ('aprovado', 'agendado'),
    ('aprovado', 'cancelado'),
    ('agendado', 'em_andamento'),
    ('em_andamento', 'concluido')
  ) then
    raise exception 'Transição de status inválida: % → %.', old.status, new.status using errcode = 'P0001';
  end if;

  if new.status = 'aprovado'
     and not exists (select 1 from public.itens_pedido where pedido_id = new.id) then
    raise exception 'Não é possível aprovar um pedido sem itens.' using errcode = 'P0001';
  end if;

  if new.status = 'agendado' and (new.tecnico_id is null or new.data_instalacao is null) then
    raise exception 'Para agendar, informe o técnico e a data de instalação.' using errcode = 'P0001';
  end if;

  if new.status = 'concluido' then
    new.concluido_em := now();
  end if;
  return new;
end;
$$;

create trigger validar_status_pedido
before insert or update on public.pedidos
for each row execute function public.validar_status_pedido();

-- 3) Histórico ------------------------------------------------------------------

-- security definer: o usuário só lê o histórico; quem grava é o banco.
create function public.registrar_historico_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.historico_status (pedido_id, status_novo) values (new.id, new.status);
  elsif new.status <> old.status then
    insert into public.historico_status (pedido_id, status_anterior, status_novo)
    values (new.id, old.status, new.status);
  end if;
  return null;
end;
$$;

create trigger registrar_historico_status
after insert or update on public.pedidos
for each row execute function public.registrar_historico_status();

-- 4) Criação de pedido ------------------------------------------------------------

-- Uma função roda numa única transação: ou grava pedido + todos os itens, ou nada.
-- p_itens: [{"produto_id": "...", "quantidade": 2}, ...]. O preço NÃO vem da tela.
create function public.criar_pedido(
  p_cliente_id uuid,
  p_forma_pagamento text,
  p_observacoes text,
  p_itens jsonb
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_pedido_id uuid;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Adicione pelo menos um produto ao pedido.' using errcode = 'P0001';
  end if;

  insert into public.pedidos (cliente_id, forma_pagamento, observacoes)
  values (p_cliente_id, p_forma_pagamento, nullif(btrim(p_observacoes), ''))
  returning id into v_pedido_id;

  insert into public.itens_pedido (pedido_id, produto_id, quantidade)
  select v_pedido_id, i.produto_id, i.quantidade
    from jsonb_to_recordset(p_itens) as i (produto_id uuid, quantidade integer);

  return v_pedido_id;
end;
$$;
