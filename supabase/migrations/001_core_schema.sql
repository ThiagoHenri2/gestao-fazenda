-- 001_core_schema.sql
-- Núcleo: perfis, fazendas, concessão de acesso por fazenda, funções de autorização.
-- Ver specs/01-dominio-autenticacao.md

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  role text not null check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.user_farms (
  user_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid not null references public.farms (id) on delete cascade,
  primary key (user_id, farm_id)
);

-- is_admin(): evita repetir a consulta a profiles em toda policy.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- has_farm_access(): true para admin, ou para usuário com concessão na fazenda.
create or replace function public.has_farm_access(target_farm uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1 from public.user_farms
    where user_id = auth.uid() and farm_id = target_farm
  );
$$;
