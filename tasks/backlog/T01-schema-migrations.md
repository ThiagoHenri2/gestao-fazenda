# T01-schema-migrations

**Spec:** `specs/01-dominio-autenticacao.md`, `specs/02-lancamentos-aquisicao-venda.md`,
`specs/03-lancamentos-despesas.md`, `specs/04-lancamentos-pesagem-estoque.md`

**Escopo de uma sessão:** escrever todas as migrations SQL (`supabase/migrations/*.sql`) com as tabelas
`profiles`, `farms`, `user_farms`, `expense_categories`, `expenses`, `cattle_purchases`, `cattle_sales`,
`weight_categories`, `stock_weighings`, a função `has_farm_access`, e todas as policies de RLS descritas
nas specs. Escrever também os scripts de verificação allow/deny em `supabase/verification/*.sql`. Não
depende de um projeto Supabase real existir — é só o contrato SQL congelado.

## Checklist
- [ ] Ler `CLAUDE.md`, `memory/PROJECT_STATE.md` e as 4 specs citadas.
- [ ] Migrations idempotentes (`create table if not exists`, policies protegidas contra duplicata).
- [ ] RLS habilitada (`alter table ... enable row level security`) em toda tabela.
- [ ] Scripts de verificação cobrindo: admin vê tudo; usuário sem `user_farms` não vê nenhuma fazenda;
      usuário com `user_farms` só vê a fazenda liberada.
- [ ] Atualizar `memory/PROJECT_STATE.md` com o resumo do schema entregue.

**Pronto quando:** SQL versionado, legível, e os scripts de verificação rodam em transação com rollback
sem erro quando testados manualmente (mesmo sem projeto real, revisar a lógica SQL com cuidado).

**Fora de escopo:** criar o projeto Supabase real (isso é T08); código frontend.
