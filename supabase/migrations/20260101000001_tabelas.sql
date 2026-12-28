-- SmartLar: tabelas, relações, validações e índices.

create table public.clientes (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (btrim(nome) <> ''),
  -- Só dígitos, com DDD. A máscara (11) 98888-7777 é responsabilidade da tela.
  telefone   text not null check (telefone ~ '^[0-9]{10,11}$'),
  email      text check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  endereco   text not null check (btrim(endereco) <> ''),
  created_at timestamptz not null default now()
);

create table public.tecnicos (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null check (btrim(nome) <> ''),
  telefone      text not null check (telefone ~ '^[0-9]{10,11}$'),
  especialidade text not null,
  created_at    timestamptz not null default now()
);

create table public.produtos (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null unique check (btrim(nome) <> ''),
  categoria      text not null check (btrim(categoria) <> ''),
  preco_unitario numeric(10,2) not null check (preco_unitario >= 0),
  descricao      text,
  created_at     timestamptz not null default now()
);

create table public.pedidos (
  id              uuid primary key default gen_random_uuid(),
  -- Número curto para o Rafael falar com o cliente ("seu pedido é o 12").
  numero          integer generated always as identity unique,
  cliente_id      uuid not null references public.clientes (id) on delete restrict,
  tecnico_id      uuid references public.tecnicos (id) on delete restrict,
  status          text not null default 'orcamento'
                  check (status in ('orcamento', 'aprovado', 'agendado', 'em_andamento', 'concluido', 'cancelado')),
  data_instalacao timestamptz,
  valor_total     numeric(10,2) not null default 0 check (valor_total >= 0),
  forma_pagamento text not null
                  check (forma_pagamento in ('pix', 'cartao_credito', 'cartao_debito', 'boleto', 'dinheiro')),
  observacoes     text,
  -- Preenchido pelo banco ao concluir: é a data que define o mês do faturamento.
  concluido_em    timestamptz,
  created_at      timestamptz not null default now(),
  constraint pedido_agendado_tem_tecnico_e_data check (
    status not in ('agendado', 'em_andamento', 'concluido')
    or (tecnico_id is not null and data_instalacao is not null)
  )
);

create table public.itens_pedido (
  id             uuid primary key default gen_random_uuid(),
  pedido_id      uuid not null references public.pedidos (id) on delete cascade,
  produto_id     uuid not null references public.produtos (id) on delete restrict,
  quantidade     integer not null check (quantidade > 0),
  -- Cópia do preço no momento da venda: reajustar o catálogo não muda pedido antigo.
  preco_unitario numeric(10,2) not null check (preco_unitario >= 0),
  subtotal       numeric(10,2) generated always as (quantidade * preco_unitario) stored,
  created_at     timestamptz not null default now(),
  unique (pedido_id, produto_id)
);

create table public.historico_status (
  id              uuid primary key default gen_random_uuid(),
  pedido_id       uuid not null references public.pedidos (id) on delete cascade,
  status_anterior text, -- nulo na criação do pedido
  status_novo     text not null,
  alterado_em     timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

-- O Postgres não cria índice em FK sozinho. itens_pedido.pedido_id já é coberto
-- pelo índice da restrição unique (pedido_id, produto_id).
create index pedidos_cliente_id_idx         on public.pedidos (cliente_id);
create index pedidos_tecnico_id_idx         on public.pedidos (tecnico_id);
create index pedidos_status_idx             on public.pedidos (status);
create index pedidos_data_instalacao_idx    on public.pedidos (data_instalacao);
create index itens_pedido_produto_id_idx    on public.itens_pedido (produto_id);
create index historico_status_pedido_id_idx on public.historico_status (pedido_id, alterado_em);
