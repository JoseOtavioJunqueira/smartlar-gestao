# SmartLar — Gestão

Sistema de gestão para a SmartLar, empresa fictícia de automação residencial: clientes, catálogo, orçamentos, agendamento de instalações, agenda dos técnicos e visão financeira do mês.

- **Sistema no ar:** _preencher após o deploy_
- **Usuário de teste:** _enviado no documento de entrega_ (não publicamos senha no repositório)

## Stack

| Camada | Tecnologia |
|---|---|
| Banco e login | Supabase (Postgres, Auth, RLS) |
| Frontend | React, Vite, TypeScript, Tailwind, supabase-js, react-router |
| Automações | n8n |
| Deploy | Vercel |

## Organização

```
supabase/migrations/   tabelas, regras de negócio, views, segurança e webhooks
supabase/seed.sql      dados de exemplo
supabase/tests/        testes das regras em SQL
src/pages/             uma página por tela
src/lib/               conexão, tipos, formatação e fluxo de status
n8n/                   workflows importáveis e guia de configuração
tests/e2e.mjs          teste ponta a ponta no navegador
docs/                  decisões técnicas, uso de IA, entrega e roteiro de teste
```

## Como rodar

### 1. Banco

Pelo terminal, com a [CLI do Supabase](https://supabase.com/docs/guides/cli):

```bash
npx supabase login
npx supabase link --project-ref SEU-PROJETO
npx supabase db push --include-seed
```

Ou pelo **SQL Editor** do painel: rode os arquivos de `supabase/migrations/` em ordem e depois `supabase/seed.sql`, uma única vez.

Para conferir as regras, rode `supabase/tests/regras_de_negocio.sql`. O resultado deve ser `TODOS OS TESTES PASSARAM`; o script desfaz tudo que criou.

### 2. Login

No painel do Supabase:

1. **Authentication → Users → Add user**: crie o usuário do Rafael com "Auto Confirm User" marcado.
2. **Authentication → Sign In / Providers**: **desative "Allow new users to sign up"**. A chave do frontend é pública e qualquer usuário logado vê os dados, então o cadastro aberto exporia o sistema.

### 3. Frontend

```bash
cp .env.example .env.local   # preencha URL e chave anon/publishable
npm install
npm run dev
```

### 4. Automações

Veja [n8n/README.md](n8n/README.md).

### 5. Deploy na Vercel

1. **Add New → Project** e importe este repositório (a Vercel reconhece o Vite sozinha).
2. Em **Environment Variables**, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. **Deploy**. O `vercel.json` faz as rotas internas funcionarem ao recarregar a página.

## Testes

```bash
npm run build && npm run lint
npx playwright install chromium
E2E_EMAIL=... E2E_SENHA=... npm run test:e2e   # com o app rodando; cria dados, use um banco de teste
```
