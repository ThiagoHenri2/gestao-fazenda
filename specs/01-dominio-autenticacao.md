# SPEC-01 — Domínio núcleo, autenticação e administração

## Schema (Supabase/Postgres)
- `profiles(id uuid PK references auth.users, username text unique not null, role text not null check
  (role in ('admin','user')), created_at timestamptz default now())`
- `farms(id uuid PK default gen_random_uuid(), name text not null, active boolean not null default true,
  created_at timestamptz default now())`
- `user_farms(user_id uuid references profiles(id), farm_id uuid references farms(id), primary key
  (user_id, farm_id))`

## Função de acesso
`has_farm_access(target_farm uuid) returns boolean` — true se `profiles.role = 'admin'` para o usuário
atual, ou existe linha em `user_farms` para `(auth.uid(), target_farm)`. Usada em toda policy de RLS de
tabela com `farm_id`.

## RLS
- `profiles`: usuário lê o próprio; admin lê todos. Nenhum insert/update direto pelo cliente (só via Edge
  Function com `service_role`).
- `farms`: select para qualquer autenticado (para popular seletor); insert/update só admin.
- `user_farms`: select do próprio usuário ou admin; insert/update/delete só admin.

## Login
Frontend recebe `username` + senha, converte para e-mail interno fixo (`<username>@gestaofazenda.app`,
nunca exibido na UI nem em logs) e chama `supabase.auth.signInWithPassword`. Username é case-insensitive e
normalizado (sem espaços, minúsculo) antes de montar o e-mail.

## Edge Function `admin-create-user`
- Entrada: `{ username, password, role: 'admin'|'user', farm_ids: string[] }`.
- Verifica que quem chama está autenticado e `profiles.role = 'admin'` (lê o JWT do caller).
- Usa `service_role` (secret da função, nunca no frontend) para: criar o Auth user com o e-mail interno
  gerado, inserir `profiles` e `user_farms`.
- Erros tratados: username duplicado, senha curta (mínimo 8 caracteres), fazenda inexistente/inativa.

## Edição de papel/acesso de usuário existente (sem Edge Function)
Diferente da criação (que precisa do Admin API para criar a linha em `auth.users`), editar o `role` de um
usuário já existente e reconciliar `user_farms` são escritas comuns, protegidas só por RLS (`is_admin()`):
o painel de admin faz `update profiles set role = ...` e `delete`/`insert` em `user_farms` diretamente pelo
cliente autenticado como admin. Mais simples que uma segunda Edge Function, mesmo nível de segurança.

## Troca de senha (qualquer usuário autenticado)
Tela "Minha conta": pede senha atual + nova (mínimo 8 caracteres). Frontend chama
`signInWithPassword` com a senha atual para confirmar; se ok, chama `auth.updateUser({ password: nova })`.
Sem Edge Function — não precisa de privilégio elevado.

## Conta inicial de admin
Não existe fluxo de auto-cadastro. A primeira conta admin é criada manualmente (SQL/Edge Function) durante
a execução (T08) e a senha deve ser trocada no primeiro acesso — ver `memory/OPEN_QUESTIONS.md`.

## Critérios de pronto
- RLS testada com 2 contas (admin vê tudo; usuário sem `user_farms` não vê nenhuma fazenda/lançamento).
- `admin-create-user` cria conta funcional (login funciona) e popula `user_farms` corretamente.
- Troca de senha falha com senha atual errada e funciona com a correta.
