# Decisões (ADR curto)

## 2026-12-15 — Escopo enxuto, sem offline sync
Decisão: o projeto-exemplo (`Gestão de fazendas - exemplo`) é só referência de padrões (cálculos,
organização memory/specs/tasks), não escopo. O MVP não terá: multi-fazenda "lógica" fixa (Formiguinha/Berto),
migração de dados legados, projeções de 24 meses, backup Google Drive, fila de sincronização offline.
Motivo: pedido explícito do usuário por um MVP enxuto.

## 2026-12-15 — Repositório público no GitHub Pages
Decisão: um único repositório público. O bundle do frontend só contém a chave `anon` pública do Supabase
(projetada para ser exposta) — nenhum dado real. `service_role` só existe como secret de Edge Function.
Motivo: confirmado pelo usuário; não há dados sensíveis na aplicação em si, RLS protege os dados reais.

## 2026-12-15 — Login usuário/senha com e-mail interno
Decisão: usuário digita só usuário+senha; o frontend mapeia para um e-mail interno fixo
(`<username>@gestaofazenda.app`, nunca exibido) para satisfazer o Supabase Auth. Admin cria contas via Edge
Function com `service_role`; usuário comum troca a própria senha reautenticando com a senha atual.
Motivo: Supabase Auth exige e-mail; usuário pediu login simples por usuário+senha, sem fluxo de e-mail.

## 2026-12-15 — PWA instalável sem sync offline
Decisão: manifest + ícone + service worker mínimo (só para "Adicionar à Tela de Início"), sem IndexedDB,
outbox ou resolução de conflitos. Sem conexão, o app abre mas lançamentos exigem internet.
Motivo: usuário quer "simular instalação no celular"; sync offline completo não foi pedido e contraria o
MVP enxuto — ver `OPEN_QUESTIONS.md` se o usuário quiser evoluir isso depois.

## 2026-12-15 — Preço de categoria de peso: busca automática melhor-esforço
Decisão: `weight_categories.price_source` guarda `manual` ou `auto`; botão de busca chama Edge Function que
tenta uma fonte de mercado e, se falhar, não bloqueia — o campo manual continua editável e é a fonte de
verdade. A fonte exata de busca automática é um risco técnico a resolver na execução (ver OPEN_QUESTIONS).

## 2026-12-15 — Chave pública do frontend: publishable key (não a anon key legada)
Decisão: `VITE_SUPABASE_ANON_KEY` recebeu a nova *publishable key* (`sb_publishable_...`), não a chave
`anon` legada. `@supabase/supabase-js@2.57` aceita as duas da mesma forma no cliente.
Motivo: a Supabase vai aposentar as chaves legadas em 2027; como o projeto foi criado já no novo sistema de
chaves, não há motivo para usar a legada.

## 2026-12-15 — Grants explícitos de schema além das migrations/RLS
Decisão: além de `enable row level security` + as policies, foi preciso rodar `grant`/`alter default
privileges` em `public` para `authenticated` e `service_role` (select/insert/update/delete nas tabelas,
usage/select nas sequences). Qualquer tabela nova criada via SQL Editor (fora do fluxo supabase CLI/dashboard
table editor) deve repetir isso, ou o PostgREST responde `42501 permission denied`.
Motivo: tabelas criadas via SQL Editor não herdam os grants automáticos que o CLI/dashboard aplicam por
padrão em projetos novos.
