# Gestão de Fazenda

MVP de lançamentos (aquisição, despesas, vendas, pesagem de estoque) e relatórios de rebanho, acessível de
qualquer lugar pelo celular. React + TypeScript + Vite, Supabase (Postgres + Auth + RLS + Edge Functions),
publicado em GitHub Pages.

## Desenvolvimento local
```bash
npm install
cp .env.example .env.local   # preencher com a URL e a chave anon do projeto Supabase
npm run dev
npm test
npm run build
```

## Estrutura
- `CLAUDE.md` — regras permanentes do projeto.
- `memory/` — estado persistente, decisões e perguntas em aberto.
- `specs/` — especificação de cada funcionalidade.
- `tasks/backlog/` — tarefas pequenas, desenhadas para paralelismo (ver `tasks/INDEX.md`).
- `supabase/migrations/` — schema SQL; `supabase/functions/` — Edge Functions; `supabase/verification/` —
  testes de RLS allow/deny.

## Publicação
Veja `specs/06-infra-publicacao.md`.
