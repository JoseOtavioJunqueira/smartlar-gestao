# Automações

| Arquivo | Dispara quando | O que envia |
|---|---|---|
| `0-registro-de-erros` | outro workflow falha | workflow, nó, erro e link da execução |
| `1-novo-pedido` | pedido criado como orçamento | cliente, valor total, itens, data |
| `2-instalacoes-de-amanha` | todo dia às 18h | instalações de amanhã: cliente, endereço, técnico, horário |
| `3-faturamento` | pedido concluído | data, cliente, valor, forma de pagamento |

## Configuração

1. **Destino:** abra [webhook.site](https://webhook.site) e copie "Your unique URL".
2. **Importar:** no n8n, crie um workflow para cada JSON em **⋯ → Import from File**, começando pelo `0`.
3. **Credencial do Supabase** (nos nós "Buscar…"): tipo *Supabase API*, com a URL do projeto em Host e a chave secreta em Service Role Secret. Ela fica guardada no n8n, nunca no JSON.
4. **Credencial do webhook** (nós "Webhook do Supabase"): tipo *Header Auth*, nome `x-smartlar-token` e, como valor, um segredo longo inventado por você.
5. **Nó "Configuração"**, nos quatro workflows: cole a URL do webhook.site em `destino_url`.
6. **Tratamento de erro:** nos workflows 1, 2 e 3, em **Settings → Error Workflow**, escolha "SmartLar 0 - Registro de erros".
7. **Ative/publique os quatro workflows.** Sem isso, só a URL de teste funciona.
8. **Ligue o banco ao n8n:** preencha `supabase/configurar_webhooks.exemplo.sql` com a *Production URL* dos workflows 1 e 3 e com o mesmo segredo do passo 4, e rode no SQL Editor. Não commite o arquivo preenchido.

Não crie também um Database Webhook pelo painel: a migration 5 já faz esse papel, e os avisos sairiam duplicados.

## Conferir

- Crie um pedido no sistema: a notificação chega no webhook.site e aparece em **Executions**.
- Para não esperar as 18h, mude temporariamente a expressão do agendamento, deixe disparar e volte para `0 18 * * *`.
- Se nada chegar, veja a resposta que o banco recebeu: `select * from net._http_response order by created desc limit 10;`

## Se algo falhar

- **Supabase ou destino fora do ar:** cada nó tenta 3 vezes, com 5 s de intervalo. Persistindo, o workflow 0 registra a falha.
- **Sem instalação amanhã:** envia "Sem instalações amanhã". O silêncio seria ambíguo: não daria para saber se a agenda está vazia ou se a automação parou.
- **n8n fora do ar:** o pedido é salvo normalmente, mas o `pg_net` não reenvia o aviso. É uma limitação conhecida.
