# CLAUDE.md — regras permanentes do Gestão de Fazenda

## Missão
Entregar um MVP enxuto de gestão de recria bovina em pt-BR: Lançamentos (aquisição, despesas, vendas,
pesagem de estoque) e Relatórios (dashboard com abas e filtros), acessível de qualquer lugar pelo celular,
instalável como PWA (sem sincronização offline).

## Ordem de leitura (economia de contexto)
1. Este arquivo.
2. `memory/PROJECT_STATE.md` e `memory/DECISIONS.md` (só o topo recente).
3. A **única** `specs/*.md` citada na tarefa ativa.
4. A **única** `tasks/backlog/Txx-*.md` da tarefa ativa.
5. Código diretamente envolvido. Não carregar todas as specs/tasks de uma vez.

## Regras de negócio inegociáveis
- Identificador de lote de compra/venda = `vendedor-data_entrada-quantidade-peso_arroba_lote` (ver specs/02).
- Peso médio/cabeça (@) = peso em arroba do lote ÷ quantidade. Valor médio/cabeça = peso médio × valor @.
  Valor total do lote = peso em arroba do lote × valor @. Nunca inverter essa ordem de cálculo.
- Ganho entre compra e venda só existe quando a venda está vinculada a um lote de compra E a data de saída
  é posterior à de entrada; caso contrário todos os campos de ganho são `null` (nunca zero, nunca inventado).
- Preço de categoria de peso: busca automática é "melhor esforço"; o valor manual é sempre a fonte de
  verdade e nunca pode ficar bloqueado por falha de busca externa.
- Estoque do dashboard usa somente a pesagem individual mais recente por fazenda (não contagem corrida de
  compras menos vendas) — ver `memory/OPEN_QUESTIONS.md` se isso precisar mudar.
- `admin` enxerga e cadastra tudo; usuário comum só vê/lança nas fazendas liberadas em `user_farms`.
- Regras de cálculo ficam em funções puras testadas (`src/calculations.ts` / `.test.ts`) antes de qualquer
  tela usar o número.

## Arquitetura
React + TypeScript + Vite (PWA instalável, sem offline sync) · Supabase (Postgres + Auth + RLS + Edge
Functions só para ações privilegiadas: criar usuário, buscar preço de mercado) · GitHub Actions → GitHub
Pages (repositório público único, sem dados sensíveis no bundle).

## Segurança
- Nunca commitar `service_role`, senhas reais, `.env` com valores reais — só `.env.example`.
- Toda tabela com RLS; sem acesso anônimo; frontend usa só a chave `anon` pública.
- `service_role` só existe como secret de Edge Function.
- Login é usuário+senha mapeado para e-mail interno (nunca exibido); troca de senha reautentica com a
  senha atual antes de aceitar a nova.

## Fluxo de trabalho (subagentes)
- Uma tarefa pequena de `tasks/backlog/` por vez; ler a spec citada antes de codificar.
- Tarefas em paralelo só quando tocam arquivos/tabelas isolados (ver `tasks/INDEX.md`); conflitos de
  integração (ex.: `src/App.tsx`, roteamento) ficam para quem integra, não para quem implementa a feature.
- Cada entrega: código, teste (quando houver cálculo), e atualização de `memory/PROJECT_STATE.md`.
- Dúvida/risco não resolvido vira `memory/OPEN_QUESTIONS.md` com rótulo "a validar" — nunca inventar valor.
