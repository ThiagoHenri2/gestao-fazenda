# SPEC-06 — Infraestrutura e publicação

## GitHub
- Repositório público único (sem GitHub Pro necessário). `.gitignore` cobre `.env.local`, `node_modules`,
  `dist`. `.env.example` documenta as variáveis sem valores reais.
- GitHub Actions (`.github/workflows/deploy.yml`): em push para `main`, roda `npm ci`, `npm test`,
  `npm run build` (com `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` vindos de repo secrets/vars — são
  públicos por natureza, mas mantidos fora do código fonte) e publica `dist/` via
  `actions/deploy-pages`. `vite.config.ts` usa `base` compatível com Project Pages
  (`/<nome-do-repo>/`).

## Supabase
- Um projeto Supabase, região São Paulo (`sa-east-1`) quando disponível no plano Free.
- Migrations em `supabase/migrations/*.sql`, aplicadas via SQL Editor do dashboard (sem CLI instalada
  nesta máquina). Cada migration é idempotente (`create table if not exists`, `create policy` protegida por
  checagem de existência).
- Edge Functions (`supabase/functions/*`): `admin-create-user`, `admin-update-user-access`,
  `fetch-market-price`. Secrets (`SUPABASE_SERVICE_ROLE_KEY`) configurados no dashboard, nunca no git.
- Verificação de RLS em `supabase/verification/*.sql`, rodada em transação com `rollback` antes de aceitar
  a migration como pronta.

## PWA
`public/manifest.webmanifest` + ícone (`public/icons/icon.svg` e PNGs gerados) + `index.html` com as tags
de PWA (`theme-color`, `apple-touch-icon`, `apple-mobile-web-app-capable`) + um service worker mínimo
registrado só para instalabilidade (sem cache de API/dados, sem fila offline).

## Critérios de pronto
- `npm run build` local sem erro antes de qualquer push.
- Site publicado acessível por HTTPS, funcionando em mobile (Chrome/Android e Safari/iOS) e desktop.
- "Adicionar à Tela de Início" funciona nos dois sistemas operacionais.
- Bundle revisado (`grep` por `service_role`/segredo) antes de cada publicação.
