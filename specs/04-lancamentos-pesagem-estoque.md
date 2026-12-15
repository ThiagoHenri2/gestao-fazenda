# SPEC-04 — Categorias de peso e pesagem individual de estoque

## Schema
`weight_categories(id uuid PK, label text not null, min_kg numeric not null, max_kg numeric, -- null =
sem teto
  price_per_arroba numeric not null, dressing_pct numeric not null check (dressing_pct > 0 and
  dressing_pct <= 1), price_source text not null default 'manual' check (price_source in
  ('manual','auto')), price_updated_at timestamptz, created_at timestamptz default now())` — catálogo
  **global**, editável por qualquer usuário autenticado (referência de mercado, não dado financeiro da
  fazenda).

`stock_weighings(id uuid PK, farm_id uuid references farms, animal_weight_kg numeric not null check
(animal_weight_kg > 0), weigh_date date not null, category_id uuid references weight_categories, -- resolvido
  no insert, pela faixa de peso vigente no momento
  created_by uuid references profiles, created_at timestamptz default now())`

Pesagem é **individual e anônima** (não identifica o animal); serve só para retrato do estoque atual.

## Fórmulas (`src/calculations.ts`)
- `findWeightRange(avgWeightKg, ranges)` → a faixa cujo `[minKg, maxKg)` contém o peso (maxKg null = sem
  teto); null se nenhuma faixa cadastrada cobrir o peso.
- `stockWeightSummary(entries, ranges)` → por categoria: `headCount`, `totalArrobas` (soma de `peso ×
  rendimento ÷ 15`), `totalValue` (arrobas × preço da categoria), `avgValuePerHead`.
- `latestStockWeighingsByFarm(entries)` → mantém só as pesagens da data mais recente de cada fazenda (é o
  "retrato do estoque atual" usado no dashboard).

## Busca automática de preço (melhor esforço)
Botão "Atualizar preço de mercado" na linha da categoria → chama Edge Function `fetch-market-price`
passando `label`/faixa de peso. A função tenta uma fonte pública (a definir/validar na execução — ver
`memory/OPEN_QUESTIONS.md`); se conseguir, retorna `{ price, fetchedAt }` e o frontend grava
`price_source='auto'`; se falhar, retorna um erro tratado (nunca lança exceção não tratada) e a UI mostra
uma mensagem curta ("não foi possível buscar agora — edite manualmente") sem travar o campo manual, que
continua editável e salvável normalmente.

## UI
Sub-tela "Categorias de peso": tabela editável (label, faixa kg, rendimento, preço/@, origem do preço,
botão buscar). Sub-tela "Pesagem": formulário fazenda + peso do animal (kg) + data; ao salvar, calcula a
categoria/valor e mostra no preview antes de confirmar. Lista das pesagens da fazenda/período filtrado.

## RLS
- `weight_categories`: select para qualquer autenticado; insert/update para qualquer autenticado (catálogo
  compartilhado, baixo risco — não é dado financeiro da fazenda).
- `stock_weighings`: select/insert via `has_farm_access(farm_id)`; update/delete restrito a admin ou ao
  próprio `created_by`.

## Critérios de pronto
- Pesagem sem faixa cadastrada cobrindo o peso não quebra a tela (mostra "fora das faixas cadastradas").
- Falha simulada da busca automática não impede salvar o preço manual.
