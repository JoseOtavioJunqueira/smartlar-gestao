-- SmartLar: RLS + permissões mínimas.
-- RLS decide QUAIS LINHAS; grant decide QUAIS OPERAÇÕES E COLUNAS.

alter table public.clientes         enable row level security;
alter table public.tecnicos         enable row level security;
alter table public.produtos         enable row level security;
alter table public.pedidos          enable row level security;
alter table public.itens_pedido     enable row level security;
alter table public.historico_status enable row level security;

create policy "autenticado acessa clientes"     on public.clientes         for all    to authenticated using (true) with check (true);
create policy "autenticado le tecnicos"         on public.tecnicos         for select to authenticated using (true);
create policy "autenticado acessa produtos"     on public.produtos         for all    to authenticated using (true) with check (true);
create policy "autenticado acessa pedidos"      on public.pedidos          for all    to authenticated using (true) with check (true);
create policy "autenticado acessa itens"        on public.itens_pedido     for all    to authenticated using (true) with check (true);
create policy "autenticado le historico"        on public.historico_status for select to authenticated using (true);

-- O Supabase concede tudo por padrão; zera e libera só o que a tela usa.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select on all tables in schema public to authenticated;
grant insert (nome, telefone, email, endereco)             on public.clientes to authenticated;
grant update (nome, telefone, email, endereco)             on public.clientes to authenticated;
grant insert (nome, categoria, preco_unitario, descricao)  on public.produtos to authenticated;
grant update (nome, categoria, preco_unitario, descricao)  on public.produtos to authenticated;
-- valor_total, numero e concluido_em ficam de fora: só o banco escreve neles.
grant insert (cliente_id, forma_pagamento, observacoes)    on public.pedidos to authenticated;
grant update (status, tecnico_id, data_instalacao, forma_pagamento, observacoes) on public.pedidos to authenticated;
grant insert (pedido_id, produto_id, quantidade)           on public.itens_pedido to authenticated;
grant update (quantidade)                                  on public.itens_pedido to authenticated;
grant delete                                               on public.itens_pedido to authenticated;
grant execute on function public.criar_pedido(uuid, text, text, jsonb) to authenticated;

-- n8n usa a service_role e só precisa ler.
grant select on all tables in schema public to service_role;
