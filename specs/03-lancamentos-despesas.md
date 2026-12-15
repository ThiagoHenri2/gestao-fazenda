# SPEC-03 — Categorias de despesa e lançamento de despesas

## Schema
`expense_categories(id uuid PK, name text not null unique, active boolean not null default true,
created_at timestamptz default now())` — catálogo **global** (não por fazenda): qualquer usuário
autenticado pode criar uma categoria nova ao lançar uma despesa (reduz fricção para "leigos"); só admin
desativa (nunca exclui, para não quebrar despesas já lançadas).

`expenses(id uuid PK, farm_id uuid references farms, category_id uuid references expense_categories,
description text not null, expense_date date not null, supplier text, amount numeric not null check
(amount > 0), quantity numeric not null default 1 check (quantity > 0), created_by uuid references
profiles, created_at timestamptz default now())`

## UI
Formulário: fazenda, categoria (seletor + opção "nova categoria" inline que insere em
`expense_categories` e já seleciona), descrição, data, fornecedor, valor, quantidade. Lista filtrável por
fazenda/categoria/período, mais recentes primeiro, com total do filtro atual visível no topo.

## RLS
- `expense_categories`: select para qualquer autenticado; insert para qualquer autenticado; update
  (desativar) só admin.
- `expenses`: select/insert/update/delete via `has_farm_access(farm_id)`; delete restrito a admin ou ao
  próprio `created_by`.

## Critérios de pronto
- Criar categoria nova inline funciona sem sair do formulário de despesa.
- Filtro por categoria/fazenda/período traz o total correto (soma de `amount × quantity`, exibido com
  2 casas decimais e separador de milhar pt-BR).
