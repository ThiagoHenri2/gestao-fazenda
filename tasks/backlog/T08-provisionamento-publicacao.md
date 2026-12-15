# T08-provisionamento-publicacao

**Spec:** `specs/06-infra-publicacao.md`

**Escopo de uma sessão:** integrar os painéis de T03-T07 em `src/App.tsx` (roteamento/menu real),
criar o projeto Supabase real (via navegador autenticado), aplicar as migrations de T01, publicar as Edge
Functions e seus secrets, criar a conta admin inicial, criar o repositório público no GitHub (via
navegador autenticado), configurar `.github/workflows/deploy.yml` e GitHub Pages, publicar.

## Checklist
- [ ] Ler `CLAUDE.md` e `specs/06-infra-publicacao.md`.
- [ ] `npm run build` e `npm test` sem erro após a integração.
- [ ] Migrations aplicadas e scripts de verificação de RLS rodados (allow/deny).
- [ ] Edge Functions publicadas, secrets configurados, nenhum segredo no git.
- [ ] Site publicado acessível por HTTPS; bundle revisado sem `service_role`.
- [ ] Atualizar `memory/PROJECT_STATE.md` com URLs e IDs relevantes (sem senhas/segredos).

**Pronto quando:** site no ar, login funciona com a conta admin inicial, build/testes verdes no GitHub
Actions.

**Fora de escopo:** novas features; isso é só integração + infraestrutura.
