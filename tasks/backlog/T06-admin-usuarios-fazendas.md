# T06-admin-usuarios-fazendas

**Spec:** `specs/01-dominio-autenticacao.md`

**Escopo de uma sessão:** implementar `src/FazendasPanel.tsx` (CRUD de fazendas, ativar/desativar sem
excluir — só admin) e `src/UsuariosPanel.tsx` (admin cria usuário/senha/papel/fazendas, edita acesso de
usuário existente), além da Edge Function `supabase/functions/admin-create-user` (criação de conta).
`src/MinhaContaPanel.tsx` já foi implementado no scaffold (T02) — não precisa mexer nele. Edição de
papel/acesso de usuário existente é escrita direta via RLS (admin), sem Edge Function — ver
`specs/01-dominio-autenticacao.md`. Não editar `src/App.tsx`.

## Checklist
- [ ] Ler `CLAUDE.md` e `specs/01-dominio-autenticacao.md`.
- [ ] Edge Functions validam que quem chama é admin antes de qualquer escrita privilegiada.
- [ ] Criar usuário funciona de ponta a ponta (login com o usuário recém-criado).
- [ ] Troca de senha falha com senha atual errada.
- [ ] Atualizar `memory/PROJECT_STATE.md`.

**Pronto quando:** fluxo completo testado — admin cria fazenda, cria usuário com acesso a essa fazenda,
usuário loga e só vê a fazenda liberada, usuário troca a própria senha.

**Fora de escopo:** lançamentos (aquisição/venda/despesa/pesagem), dashboard, roteamento global.
