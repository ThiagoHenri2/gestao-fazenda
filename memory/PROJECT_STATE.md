# Estado persistente do projeto

Atualizado: 2026-12-15
Estado: INÍCIO — estrutura de memória/specs/tasks criada, scaffold do app em andamento.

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
- T01 concluído: `supabase/migrations/001_core_schema.sql`, `002_lancamentos_schema.sql`,
  `003_rls_policies.sql` e `supabase/verification/rls_allow_deny.sql` escritos. Ainda não aplicados em
  projeto Supabase real (T08) — o script de verificação será validado/ajustado contra o banco real nessa
  etapa (depende de versão exata de `auth.users`/`crypt`/`pgcrypto` do projeto).

## Próximo passo
Scaffold do app (T02), depois paineis em paralelo (T03-T07), depois provisionamento real (T08).

## Como atualizar
A cada tarefa concluída: registrar o que foi feito, testes executados, decisões e o próximo Txx. Resumo
máximo 1 página; detalhes ficam nas specs e no `DECISIONS.md`.
