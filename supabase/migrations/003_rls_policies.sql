-- 003_rls_policies.sql
-- RLS padrão deny em toda tabela; políticas explícitas por caso de uso.
-- Ver specs/01, 02, 03, 04. Idempotente: drop + create em cada policy.

alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.user_farms enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;
alter table public.cattle_purchases enable row level security;
alter table public.cattle_sales enable row level security;
alter table public.weight_categories enable row level security;
alter table public.stock_weighings enable row level security;

-- profiles: cada um lê o próprio; admin lê todos. Sem insert/update/delete pelo cliente
-- (criação/edição de conta passa por Edge Function ou por update direto do admin — ver abaixo).
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- farms: qualquer autenticado lê (para seletor); só admin escreve.
drop policy if exists farms_select on public.farms;
create policy farms_select on public.farms
  for select using (auth.uid() is not null);

drop policy if exists farms_write_admin on public.farms;
create policy farms_write_admin on public.farms
  for insert with check (public.is_admin());

drop policy if exists farms_update_admin on public.farms;
create policy farms_update_admin on public.farms
  for update using (public.is_admin()) with check (public.is_admin());

-- user_farms: usuário lê a própria concessão; admin lê/escreve tudo.
drop policy if exists user_farms_select on public.user_farms;
create policy user_farms_select on public.user_farms
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists user_farms_write_admin on public.user_farms;
create policy user_farms_write_admin on public.user_farms
  for insert with check (public.is_admin());

drop policy if exists user_farms_delete_admin on public.user_farms;
create policy user_farms_delete_admin on public.user_farms
  for delete using (public.is_admin());

-- expense_categories: catálogo global; qualquer autenticado lê/cria; só admin edita.
drop policy if exists expense_categories_select on public.expense_categories;
create policy expense_categories_select on public.expense_categories
  for select using (auth.uid() is not null);

drop policy if exists expense_categories_insert on public.expense_categories;
create policy expense_categories_insert on public.expense_categories
  for insert with check (auth.uid() is not null);

drop policy if exists expense_categories_update_admin on public.expense_categories;
create policy expense_categories_update_admin on public.expense_categories
  for update using (public.is_admin()) with check (public.is_admin());

-- weight_categories: catálogo global; qualquer autenticado lê/escreve (referência de mercado, não
-- dado financeiro da fazenda).
drop policy if exists weight_categories_select on public.weight_categories;
create policy weight_categories_select on public.weight_categories
  for select using (auth.uid() is not null);

drop policy if exists weight_categories_insert on public.weight_categories;
create policy weight_categories_insert on public.weight_categories
  for insert with check (auth.uid() is not null);

drop policy if exists weight_categories_update on public.weight_categories;
create policy weight_categories_update on public.weight_categories
  for update using (auth.uid() is not null) with check (auth.uid() is not null);

-- expenses: acesso por fazenda; edição/exclusão só admin ou autor.
drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses
  for select using (public.has_farm_access(farm_id));

drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses
  for insert with check (public.has_farm_access(farm_id) and created_by = auth.uid());

drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses
  for update using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));

drop policy if exists expenses_delete on public.expenses;
create policy expenses_delete on public.expenses
  for delete using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));

-- cattle_purchases: mesmo padrão de expenses.
drop policy if exists cattle_purchases_select on public.cattle_purchases;
create policy cattle_purchases_select on public.cattle_purchases
  for select using (public.has_farm_access(farm_id));

drop policy if exists cattle_purchases_insert on public.cattle_purchases;
create policy cattle_purchases_insert on public.cattle_purchases
  for insert with check (public.has_farm_access(farm_id) and created_by = auth.uid());

drop policy if exists cattle_purchases_update on public.cattle_purchases;
create policy cattle_purchases_update on public.cattle_purchases
  for update using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));

drop policy if exists cattle_purchases_delete on public.cattle_purchases;
create policy cattle_purchases_delete on public.cattle_purchases
  for delete using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));

-- cattle_sales: mesmo padrão.
drop policy if exists cattle_sales_select on public.cattle_sales;
create policy cattle_sales_select on public.cattle_sales
  for select using (public.has_farm_access(farm_id));

drop policy if exists cattle_sales_insert on public.cattle_sales;
create policy cattle_sales_insert on public.cattle_sales
  for insert with check (public.has_farm_access(farm_id) and created_by = auth.uid());

drop policy if exists cattle_sales_update on public.cattle_sales;
create policy cattle_sales_update on public.cattle_sales
  for update using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));

drop policy if exists cattle_sales_delete on public.cattle_sales;
create policy cattle_sales_delete on public.cattle_sales
  for delete using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));

-- stock_weighings: select/insert por acesso à fazenda; update/delete só admin ou autor.
drop policy if exists stock_weighings_select on public.stock_weighings;
create policy stock_weighings_select on public.stock_weighings
  for select using (public.has_farm_access(farm_id));

drop policy if exists stock_weighings_insert on public.stock_weighings;
create policy stock_weighings_insert on public.stock_weighings
  for insert with check (public.has_farm_access(farm_id) and created_by = auth.uid());

drop policy if exists stock_weighings_update on public.stock_weighings;
create policy stock_weighings_update on public.stock_weighings
  for update using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));

drop policy if exists stock_weighings_delete on public.stock_weighings;
create policy stock_weighings_delete on public.stock_weighings
  for delete using (public.has_farm_access(farm_id) and (public.is_admin() or created_by = auth.uid()));
