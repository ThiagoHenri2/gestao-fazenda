# T02-scaffold-app

**Spec:** `specs/06-infra-publicacao.md`, `specs/01-dominio-autenticacao.md`

**Escopo de uma sessão:** criar o projeto Vite + React + TypeScript (`package.json`, `tsconfig*.json`,
`vite.config.ts`, `index.html`, `src/main.tsx`), o cliente Supabase (`src/supabase.ts`), a tela de login
(usuário+senha → e-mail interno), o shell de navegação (`src/App.tsx`) com abas de nível superior
(Lançamentos, Relatórios, Fazendas, Usuários — estas duas só visíveis para admin — e Minha Conta), o
seletor de fazenda (lista só as fazendas liberadas ao usuário logado) e `src/styles.css` responsivo
mobile-first. As abas internas (painéis) ficam como placeholders — serão preenchidas por T03-T07.

## Checklist
- [ ] Ler `CLAUDE.md` e as specs citadas.
- [ ] `npm run dev` sobe sem erro; `npm run build` gera `dist/` sem erro.
- [ ] Login funcional contra um projeto Supabase (mesmo que ainda não exista — isolar erro de rede com
      mensagem amigável, não travar a tela).
- [ ] Shell responsivo testado em largura de celular (≈375px) e desktop.
- [ ] Atualizar `memory/PROJECT_STATE.md`.

**Pronto quando:** app sobe local, login tenta autenticar contra Supabase, navegação entre abas funciona
com placeholders, layout não quebra em tela de celular.

**Fora de escopo:** conteúdo real dos painéis de lançamento/relatório/admin (T03-T07); provisionamento do
Supabase real (T08).
