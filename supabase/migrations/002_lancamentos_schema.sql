-- 002_lancamentos_schema.sql
-- Lançamentos: despesas, aquisição/venda de lotes, categorias e pesagem de estoque.
-- Ver specs/02, specs/03, specs/04.

create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id),
  category_id uuid references public.expense_categories (id),
  description text not null,
  expense_date date not null,
  supplier text,
  amount numeric not null check (amount > 0),
  quantity numeric not null default 1 check (quantity > 0),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index if not exists expenses_farm_date_idx on public.expenses (farm_id, expense_date desc);

create table if not exists public.cattle_purchases (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id),
  seller text not null,
  entry_date date not null,
  quantity integer not null check (quantity > 0),
  lot_weight_arrobas numeric not null check (lot_weight_arrobas > 0),
  price_per_arroba numeric not null check (price_per_arroba > 0),
  -- entry_date::text não é immutable (depende de DateStyle), por isso montamos o ISO (AAAA-MM-DD) via extract/lpad
  lot_identifier text generated always as (
    seller || '-' ||
    lpad(extract(year from entry_date)::int::text, 4, '0') || '-' ||
    lpad(extract(month from entry_date)::int::text, 2, '0') || '-' ||
    lpad(extract(day from entry_date)::int::text, 2, '0') || '-' ||
    quantity::text || '-' || lot_weight_arrobas::text
  ) stored,
  avg_weight_per_head_arrobas numeric not null,
  avg_value_per_head numeric not null,
  total_value numeric not null,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index if not exists cattle_purchases_farm_date_idx on public.cattle_purchases (farm_id, entry_date desc);

create table if not exists public.cattle_sales (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id),
  buyer text not null,
  exit_date date not null,
  quantity integer not null check (quantity > 0),
  lot_weight_arrobas numeric not null check (lot_weight_arrobas > 0),
  price_per_arroba numeric not null check (price_per_arroba > 0),
  purchase_lot_id uuid references public.cattle_purchases (id),
  avg_weight_per_head_arrobas numeric not null,
  avg_value_per_head numeric not null,
  total_value numeric not null,
  period_days integer,
  arroba_gain numeric,
  daily_gain_arrobas numeric,
  gain_value numeric,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index if not exists cattle_sales_farm_date_idx on public.cattle_sales (farm_id, exit_date desc);

create table if not exists public.weight_categories (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  min_kg numeric not null,
  max_kg numeric,
  price_per_arroba numeric not null check (price_per_arroba > 0),
  dressing_pct numeric not null check (dressing_pct > 0 and dressing_pct <= 1),
  price_source text not null default 'manual' check (price_source in ('manual', 'auto')),
  price_updated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_weighings (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id),
  animal_weight_kg numeric not null check (animal_weight_kg > 0),
  weigh_date date not null,
  category_id uuid references public.weight_categories (id),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index if not exists stock_weighings_farm_date_idx on public.stock_weighings (farm_id, weigh_date desc);
