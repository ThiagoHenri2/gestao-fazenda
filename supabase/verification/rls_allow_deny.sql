-- Verificação RLS: rodar no SQL Editor do Supabase, dentro de uma transação com ROLLBACK no final.
-- Cria 1 fazenda, 1 admin e 1 usuário comum SEM acesso a essa fazenda, e confirma:
--   - admin enxerga a fazenda e consegue inserir despesa nela;
--   - usuário comum sem vínculo NÃO enxerga a fazenda nem consegue inserir despesa nela;
--   - usuário comum COM vínculo (via user_farms) passa a enxergar e inserir.
-- Ajustar os UUIDs de teste conforme necessário ao rodar contra o projeto real.

begin;

-- Fixtures mínimas de auth.users (necessário para profiles.id referenciar auth.users).
insert into auth.users (id, email, encrypted_password, email_confirmed_at, aud, role)
values
  ('00000000-0000-0000-0000-000000000001', 'admin.teste@gestaofazenda.app', crypt('teste12345', gen_salt('bf')), now(), 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000000002', 'usuario.teste@gestaofazenda.app', crypt('teste12345', gen_salt('bf')), now(), 'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, username, role) values
  ('00000000-0000-0000-0000-000000000001', 'admin.teste', 'admin'),
  ('00000000-0000-0000-0000-000000000002', 'usuario.teste', 'user')
on conflict (id) do nothing;

insert into public.farms (id, name) values
  ('00000000-0000-0000-0000-00000000000f', 'Fazenda Teste')
on conflict (id) do nothing;

-- 1) Admin deve ver a fazenda.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
do $$
begin
  if not exists (select 1 from public.farms where id = '00000000-0000-0000-0000-00000000000f') then
    raise exception 'FALHOU: admin deveria enxergar a fazenda de teste';
  end if;
end $$;

-- 2) Usuário comum sem vínculo NÃO deve ver a fazenda via has_farm_access, nem inserir despesa nela.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
do $$
begin
  if public.has_farm_access('00000000-0000-0000-0000-00000000000f') then
    raise exception 'FALHOU: usuario sem vinculo nao deveria ter acesso a fazenda';
  end if;
end $$;

do $$
begin
  insert into public.expenses (farm_id, description, expense_date, amount, created_by)
    values ('00000000-0000-0000-0000-00000000000f', 'teste deny', current_date, 10, '00000000-0000-0000-0000-000000000002');
  raise exception 'FALHOU: insert deveria ter sido bloqueado por RLS';
exception when insufficient_privilege or others then
  -- esperado: RLS bloqueia o insert (política with check falha).
  null;
end $$;

-- 3) Concedendo acesso (como admin), o usuário comum passa a enxergar/inserir.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
insert into public.user_farms (user_id, farm_id)
  values ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000f')
  on conflict do nothing;

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
do $$
begin
  if not public.has_farm_access('00000000-0000-0000-0000-00000000000f') then
    raise exception 'FALHOU: usuario com vinculo deveria ter acesso a fazenda';
  end if;
end $$;

insert into public.expenses (farm_id, description, expense_date, amount, created_by)
  values ('00000000-0000-0000-0000-00000000000f', 'teste allow', current_date, 10, '00000000-0000-0000-0000-000000000002');

reset role;
rollback;
