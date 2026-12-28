# Uso de IA

Usei o Claude Code neste projeto, e de forma extensa.

**O que partiu de mim:** a escolha da stack e as instruções de cada etapa, com as tabelas, os campos, os status e suas transições, preço histórico, total calculado por trigger, RLS, o conteúdo de cada tela e o comportamento das automações.

**O que a IA fez:** escreveu o SQL, o frontend, os workflows do n8n, os testes e a primeira versão desta documentação. Também propôs detalhes que eu não tinha pedido, como a permissão por coluna, as instalações atrasadas no dashboard e o trigger versionado no lugar do webhook do painel.

**Como foi verificado:** testes em SQL das regras de negócio e um teste ponta a ponta no navegador, executados pela IA num Supabase e num n8n locais. Eles encontraram, por exemplo, um problema no campo de busca de pedidos ao digitar rápido, que foi corrigido.

**Minha revisão:** _[preencher com o que você de fato revisou, testou e mudou]_
