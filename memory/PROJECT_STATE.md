# Estado persistente do projeto

Atualizado: 2026-12-15
Estado: T01-T07 CONCLUÍDOS (código) — faltam T08 (provisionamento/publicação) e T09 (validação final).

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
  `ThiagoHenri2/gestao-fazenda` criado. Migrations/Edge Functions ainda não aplicadas no projeto real;
  GitHub Actions/Pages ainda não configurados — isso é o restante de T08.

## Próximo passo
Terminar T08: aplicar migrations no Supabase real, publicar as 2 Edge Functions, criar a conta admin
inicial, configurar `.github/workflows/`, habilitar GitHub Pages, publicar e validar (T09).

## Como atualizar
A cada tarefa concluída: registrar o que foi feito, testes executados, decisões e o próximo Txx. Resumo
máximo 1 página; detalhes ficam nas specs e no `DECISIONS.md`.
