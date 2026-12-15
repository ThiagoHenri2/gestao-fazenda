# Estado persistente do projeto

Atualizado: 2026-12-15
Estado: T01-T09 CONCLUÍDOS. MVP publicado e validado ponta a ponta. Site:
https://thiagohenri2.github.io/gestao-fazenda/

## Confirmado
- Produto: MVP de gestão de fazenda — Lançamentos (aquisição, despesas, vendas, pesagem de estoque) e
  Relatórios. Sem migração de dados legados; começa zerado.
- Hospedagem: GitHub Pages, repositório público único. Banco: Supabase (Postgres + Auth + RLS + Edge
  Functions). PWA instalável (manifest + ícone + service worker mínimo), sem sincronização offline.
- Login: usuário/senha. Admin cria usuários e fazendas, concede acesso de usuário a 1+ fazendas. Usuário
  comum troca a própria senha (antiga + nova).
- Preço de categoria de peso: busca automática "melhor esforço" + edição manual sempre disponível.

## Em andamento
- `specs/*.md`, `tasks/backlog/*.md`, `memory/*.md` escritos.
- T01 (schema): `supabase/migrations/001_core_schema.sql`, `002_lancamentos_schema.sql`,
  `003_rls_policies.sql` e `supabase/verification/rls_allow_deny.sql` escritos. Ainda não aplicados em
  projeto Supabase real — reservado para T08 (o script de verificação será validado/ajustado contra o
  banco real nessa etapa, pode depender da versão exata de `auth.users`/`crypt`/`pgcrypto` do projeto).
- T02 (scaffold): app Vite/React/TS, shell (`App.tsx`), login, `AuthContext`, `useAccessibleFarms`,
  `FarmSelector`, `format.ts`, `calculations.ts` + 12 testes unitários (todos passando), PWA (manifest,
  ícones, service worker mínimo).
- T03 (Aquisição/Venda), T04 (Despesas), T05 (Pesagem de estoque), T06 (Admin: Fazendas/Usuários), T07
  (Dashboard/Relatórios): implementados em paralelo por 5 sub-agentes, cada um só nos arquivos do seu
  escopo (sem conflito de arquivo). Integração verificada depois: `npx tsc --noEmit` sem erros, `npm test`
  12/12 passando, `npm run build` sem erros.
- Duas Edge Functions escritas (ainda não publicadas): `supabase/functions/admin-create-user` (criação de
  conta, valida que quem chama é admin, usa `service_role` só a partir daí) e
  `supabase/functions/fetch-market-price` (busca automática de preço — ver decisão abaixo).
- **Decisão confirmada por pesquisa (T05)**: não existe hoje fonte pública, gratuita e estável para o
  preço de arroba por categoria de peso (Cepea é HTML sob licença não-comercial; provedores de API são
  pagos ou não confirmam a série). A função retorna sempre um erro 503 tratado e documentado; o cadastro
  manual é a fonte de verdade do produto, não um fallback de exceção. Registrado em `OPEN_QUESTIONS.md`.
- Infraestrutura provisionada nesta sessão (via Chrome autenticado): projeto Supabase `gestao-fazenda`
  criado (região São Paulo, `sa-east-1`, ref `pdviwjtwnlshhbpnkcbi`) e repositório GitHub público
  `ThiagoHenri2/gestao-fazenda` criado.

## T08 — provisionamento/publicação (concluído)
- As 3 migrations aplicadas no projeto real via SQL Editor. `cattle_purchases.lot_identifier` precisou de
  ajuste: `entry_date::text` não é `immutable` (depende de `DateStyle`), por isso o identificador é montado
  com `extract(year/month/day from entry_date)` + `lpad` (ver `002_lancamentos_schema.sql`).
- **Grants explícitos foram necessários** além das migrations: tabelas criadas via SQL Editor não herdam os
  grants automáticos que o dashboard/CLI normalmente aplica. Foi preciso rodar, para `authenticated` e para
  `service_role`: `grant usage on schema public`, `grant select/insert/update/delete on all tables`,
  `grant usage/select on all sequences`, e os `alter default privileges` equivalentes (para tabelas futuras).
  Sem isso toda query do PostgREST retornava `42501 permission denied for table ...`. **Se uma tabela nova
  for criada depois via SQL Editor (não pelo dashboard), confirmar que esses grants já cobrem ela.**
- Duas Edge Functions publicadas (`admin-create-user`, `fetch-market-price`) via o editor do dashboard (sem
  CLI instalado). Precisaram de cabeçalhos CORS (`Access-Control-Allow-Origin` etc. + tratar `OPTIONS`) —
  sem isso o navegador bloqueava o preflight (`ERR_FAILED`/`PreflightMissingAllowOriginHeader`) ao chamar a
  partir do site publicado no GitHub Pages (origem diferente de `*.supabase.co`).
- O projeto, por ser novo, rotacionou a chave de assinatura JWT de HS256 (legado) para ECC (P-256) pouco
  depois de criado; o PostgREST ficou com cache antigo (`PGRST301 No suitable key was found to decode the
  JWT`) até um **restart do projeto** (Settings → General → Restart project, ~5min de indisponibilidade).
  Se isso se repetir em outro projeto novo, restart costuma resolver.
- Conta admin inicial criada diretamente no Supabase (Authentication → Users, e-mail confirmado via SQL
  porque "Auto confirm user" não pegou na primeira tentativa) + `insert` manual em `public.profiles`
  (`username='admin'`, `role='admin'`). Credenciais enviadas ao usuário fora deste arquivo.
- Secrets do GitHub Actions configurados (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — usando a nova
  *publishable key*, já que as chaves legadas serão aposentadas em 2027). Pages habilitado com source
  "GitHub Actions". Workflow `deploy.yml` rodou verde.

## T09 — validação final (concluído)
Testado manualmente no site publicado, logado como admin: criar fazenda, criar usuário com acesso a essa
fazenda (via Edge Function), lançar uma aquisição de bovinos (prévia e valores gravados conferidos: peso
médio/cabeça, valor médio/cabeça, valor total, `lot_identifier`), e ver o lançamento refletido na aba
"Entradas destrinchadas" do dashboard. Dados de teste (fazenda, usuário e aquisição de teste) foram
apagados ao final para entregar o sistema zerado, como pedido. **Não testado nesta sessão** (sem acesso a
hardware real): "Adicionar à Tela de Início" em Android/iPhone, e o fluxo de pesagem de estoque + busca
automática de preço, despesas e vendas (código revisado e testado por tipo, mas sem clique manual completo
de cada um) — ver `OPEN_QUESTIONS.md`.

## Próximo passo
Nenhuma tarefa de código pendente. Só o que está em `OPEN_QUESTIONS.md` para o usuário validar.

## Como atualizar
A cada tarefa concluída: registrar o que foi feito, testes executados, decisões e o próximo Txx. Resumo
máximo 1 página; detalhes ficam nas specs e no `DECISIONS.md`.
