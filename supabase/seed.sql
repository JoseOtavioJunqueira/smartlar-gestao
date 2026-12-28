-- Dados de exemplo. Rode UMA vez, num banco recém-migrado.
-- As datas são relativas a hoje, para o dashboard e a agenda sempre terem conteúdo.
-- Os pedidos percorrem o fluxo real de status, então os triggers também são exercitados.

begin;

insert into public.tecnicos (nome, telefone, especialidade) values
  ('Lucas', '11987650001', 'Câmeras e sensores'),
  ('Pedro', '11987650002', 'Fechaduras e iluminação');

insert into public.produtos (nome, categoria, preco_unitario, descricao) values
  ('Câmera IP',                 'Segurança',  450.00, 'Câmera Wi-Fi Full HD com visão noturna'),
  ('Sensor de presença',        'Segurança',  180.00, 'Sensor infravermelho sem fio'),
  ('Fechadura digital',         'Segurança',  890.00, 'Abertura por senha, biometria e aplicativo'),
  ('Lâmpada inteligente',       'Iluminação',  79.90, 'LED RGB 10W controlada por aplicativo'),
  ('Interruptor inteligente',   'Iluminação', 149.90, 'Touch, 2 teclas, compatível com assistentes de voz'),
  ('Fita LED inteligente 5m',   'Iluminação', 199.90, 'Fita RGB com controle por aplicativo'),
  ('Assistente de voz',         'Automação',  399.00, 'Caixa de som com assistente virtual'),
  ('Central de automação',      'Automação',  650.00, 'Hub Zigbee e Wi-Fi para integrar os dispositivos'),
  ('Controle infravermelho',    'Automação',  129.90, 'Controla TV e ar-condicionado pelo celular');

insert into public.clientes (nome, telefone, email, endereco) values
  ('Mariana Costa',    '11991110001', 'mariana.costa@example.com',   'Avenida Paulista, 1578, Bela Vista, São Paulo - SP'),
  ('Carlos Andrade',   '11991110002', 'carlos.andrade@example.com',  'Rua Oscar Freire, 900, Jardins, São Paulo - SP'),
  ('Fernanda Oliveira','11991110003', 'fernanda.oli@example.com',    'Rua Harmonia, 350, Vila Madalena, São Paulo - SP'),
  ('João Pereira',     '11991110004', null,                          'Rua Domingos de Morais, 2200, Vila Mariana, São Paulo - SP'),
  ('Beatriz Santos',   '11991110005', 'bia.santos@example.com',      'Avenida Engenheiro Caetano Álvares, 3100, Santana, São Paulo - SP'),
  ('Ricardo Nakamura', '1132220006',  'ricardo.nk@example.com',      'Rua Tuiuti, 1800, Tatuapé, São Paulo - SP');

-- Função temporária: some no fim da sessão, não fica no banco.
create function pg_temp.semear(
  p_cliente text, p_status text, p_pagamento text, p_obs text, p_itens jsonb,
  p_tecnico text default null, p_instalacao timestamptz default null, p_criado timestamptz default now()
) returns void language plpgsql as $$
declare
  v_id uuid;
  v_s  text;
  v_inicio_mes timestamptz := date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  select public.criar_pedido(
    (select id from public.clientes where nome = p_cliente), p_pagamento, p_obs,
    (select jsonb_agg(jsonb_build_object('produto_id', pr.id, 'quantidade', i.value::int))
       from jsonb_each_text(p_itens) i join public.produtos pr on pr.nome = i.key)
  ) into v_id;

  if p_status = 'cancelado' then
    update public.pedidos set status = 'cancelado' where id = v_id;
  elsif p_status <> 'orcamento' then
    foreach v_s in array array['aprovado', 'agendado', 'em_andamento', 'concluido'] loop
      update public.pedidos
         set status = v_s,
             tecnico_id = case when v_s = 'aprovado' then null else (select id from public.tecnicos where nome = p_tecnico) end,
             data_instalacao = case when v_s = 'aprovado' then null else p_instalacao end
       where id = v_id;
      exit when v_s = p_status;
    end loop;
  end if;

  -- Ajusta as datas para parecer que o pedido aconteceu no passado.
  update public.pedidos
     set created_at = p_criado,
         concluido_em = case when p_status = 'concluido' then greatest(p_instalacao + interval '2 hours', v_inicio_mes) end
   where id = v_id;
  update public.historico_status
     set alterado_em = case when status_novo = 'concluido'
                            then greatest(p_instalacao + interval '2 hours', v_inicio_mes) else p_criado end
   where pedido_id = v_id;
end;
$$;

-- dia(n, hora) = daqui a n dias, naquela hora de São Paulo.
create function pg_temp.dia(n int, hora time) returns timestamptz language sql as $$
  select ((now() at time zone 'America/Sao_Paulo')::date + n + hora) at time zone 'America/Sao_Paulo'
$$;

select pg_temp.semear('Mariana Costa', 'orcamento', 'pix', 'Portão eletrônico antigo, verificar compatibilidade',
  '{"Câmera IP": 2, "Sensor de presença": 1}', p_criado => now() - interval '3 days');
select pg_temp.semear('João Pereira', 'orcamento', 'cartao_credito', null,
  '{"Assistente de voz": 1, "Lâmpada inteligente": 6}', p_criado => now() - interval '1 day');
select pg_temp.semear('Ricardo Nakamura', 'orcamento', 'boleto', 'Quer comparar com outro fornecedor',
  '{"Fechadura digital": 1}');
select pg_temp.semear('Carlos Andrade', 'aprovado', 'cartao_credito', 'Prefere instalação pela manhã',
  '{"Fechadura digital": 2, "Central de automação": 1}', p_criado => now() - interval '4 days');
select pg_temp.semear('Beatriz Santos', 'aprovado', 'pix', null,
  '{"Interruptor inteligente": 4}', p_criado => now() - interval '2 days');
select pg_temp.semear('Fernanda Oliveira', 'agendado', 'pix', 'Prédio exige cadastro na portaria',
  '{"Câmera IP": 3, "Sensor de presença": 2}', 'Lucas', pg_temp.dia(1, '09:00'), now() - interval '5 days');
select pg_temp.semear('Mariana Costa', 'agendado', 'cartao_debito', null,
  '{"Interruptor inteligente": 3, "Lâmpada inteligente": 8}', 'Pedro', pg_temp.dia(1, '14:30'), now() - interval '4 days');
select pg_temp.semear('Ricardo Nakamura', 'agendado', 'boleto', null,
  '{"Fechadura digital": 1, "Fita LED inteligente 5m": 2}', 'Pedro', pg_temp.dia(5, '10:00'), now() - interval '3 days');
select pg_temp.semear('João Pereira', 'em_andamento', 'pix', 'Instalar câmera no corredor externo',
  '{"Câmera IP": 1, "Central de automação": 1}', 'Lucas', pg_temp.dia(0, '08:00'), now() - interval '6 days');
select pg_temp.semear('Beatriz Santos', 'concluido', 'pix', null,
  '{"Câmera IP": 4, "Sensor de presença": 4}', 'Lucas', pg_temp.dia(-3, '09:00'), now() - interval '12 days');
select pg_temp.semear('Carlos Andrade', 'concluido', 'cartao_credito', null,
  '{"Assistente de voz": 2, "Controle infravermelho": 2}', 'Pedro', pg_temp.dia(-6, '15:00'), now() - interval '15 days');
select pg_temp.semear('Fernanda Oliveira', 'cancelado', 'dinheiro', 'Cliente vai mudar de apartamento',
  '{"Fita LED inteligente 5m": 3}', p_criado => now() - interval '8 days');

commit;
