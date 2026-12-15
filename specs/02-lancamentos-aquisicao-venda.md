# SPEC-02 — Lançamentos de aquisição e venda de bovinos

## Schema
`cattle_purchases(id uuid PK, farm_id uuid references farms, seller text not null, entry_date date not
null, quantity integer not null check (quantity > 0), lot_weight_arrobas numeric not null check
(lot_weight_arrobas > 0), price_per_arroba numeric not null check (price_per_arroba > 0), lot_identifier
text generated always as (seller || '-' || entry_date::text || '-' || quantity::text || '-' ||
lot_weight_arrobas::text) stored, avg_weight_per_head_arrobas numeric not null, avg_value_per_head numeric
not null, total_value numeric not null, created_by uuid references profiles, created_at timestamptz
default now())`

`cattle_sales(id uuid PK, farm_id uuid references farms, buyer text not null, exit_date date not null,
quantity integer not null check (quantity > 0), lot_weight_arrobas numeric not null check
(lot_weight_arrobas > 0), price_per_arroba numeric not null check (price_per_arroba > 0), purchase_lot_id
uuid references cattle_purchases, avg_weight_per_head_arrobas numeric not null, avg_value_per_head numeric
not null, total_value numeric not null, period_days integer, arroba_gain numeric, daily_gain_arrobas
numeric, gain_value numeric, created_by uuid references profiles, created_at timestamptz default now())`

`avg_*`/`total_value` são calculados no frontend (via `src/calculations.ts`) **antes** do insert e gravados
como colunas normais (não geradas), porque dependem de `price_per_arroba`, que pode ser ajustado manualmente
— manter como colunas simples evita duplicar a fórmula em SQL e em TS.

## Fórmulas (funções puras em `src/calculations.ts`, testadas antes de ligar à UI)
- `cattleLotIdentifier(seller, entryDate, quantity, lotWeightArrobas)` → string (mesmo formato da coluna
  gerada, para exibir preview antes de salvar).
- `cattleLotFinancials(quantity, lotWeightArrobas, pricePerArroba)` → `{ avgWeightPerHeadArrobas: peso ÷
  quantidade, avgValuePerHead: pesoMédio × preço, totalValue: pesoLote × preço }`.
- `cattleSaleGain(purchase | null, sale)` → `{ periodDays, arrobaGain, dailyGainArrobas, gainValue }`, todos
  `null` se `purchase` for null ou `exitDate <= entryDate`. `arrobaGain = sale.lotWeightArrobas -
  purchase.lotWeightArrobas`; `dailyGainArrobas = arrobaGain / periodDays`; `gainValue = arrobaGain ×
  sale.pricePerArroba`.

## UI — Aquisição
Formulário: fazenda (seletor, só fazendas liberadas ao usuário), vendedor, data de entrada, quantidade,
peso em arroba do lote, valor da arroba. Preview ao vivo: identificador de lote, peso médio/cab., valor
médio/cab., valor total — antes de salvar. Lista dos lotes de entrada da fazenda selecionada (mais recentes
primeiro).

## UI — Venda
Formulário: fazenda, comprador, data de saída, quantidade, peso em arroba do lote, valor da arroba, e um
seletor opcional "lote de entrada de referência" (busca por `lot_identifier`, filtrado pela mesma fazenda).
Preview ao vivo dos mesmos campos de Aquisição + (quando houver lote vinculado) dias entre entrada/saída,
ganho em arrobas, GMD em @/dia e valorização do ganho. Sem lote vinculado, esses 4 campos aparecem como
"não aplicável" (nunca como zero).

## RLS
Select/insert/update/delete via `has_farm_access(farm_id)`; delete restrito a admin ou ao próprio
`created_by` (ver `memory/OPEN_QUESTIONS.md`).

## Critérios de pronto
- Testes unitários cobrindo: lote simples, venda sem lote vinculado, venda com lote vinculado e ganho
  negativo (prejuízo de peso), data de saída igual/anterior à de entrada (→ null).
- Cadastro end-to-end testado manualmente com fazenda real cadastrada.
