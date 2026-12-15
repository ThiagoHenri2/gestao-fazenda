# T05-pesagem-estoque

**Spec:** `specs/04-lancamentos-pesagem-estoque.md`

**Escopo de uma sessão:** implementar as funções de peso/categoria em `src/calculations.ts` (mesmo
arquivo de T03 — se rodar em paralelo, somar funções novas sem remover as de T03; conflito de merge se
houver é esperado e deve ser resolvido na integração, não bloqueia o trabalho isolado), `src/
PesagemEstoquePanel.tsx` (categorias de peso + pesagem individual) e a Edge Function
`supabase/functions/fetch-market-price` (melhor esforço, nunca bloqueante — ver spec para o contrato de
entrada/saída). Não editar `src/App.tsx`.

## Checklist
- [ ] Ler `CLAUDE.md` e `specs/04-lancamentos-pesagem-estoque.md`.
- [ ] Testes para `findWeightRange`, `stockWeightSummary`, `latestStockWeighingsByFarm`.
- [ ] Botão "buscar preço de mercado" com fallback visível e não bloqueante quando falha.
- [ ] Atualizar `memory/PROJECT_STATE.md` e, se a fonte de busca automática não for confiável, registrar
      em `memory/OPEN_QUESTIONS.md`.

**Pronto quando:** pesagem calcula categoria/valor corretamente; falha simulada da busca automática não
impede salvar valor manual.

**Fora de escopo:** aquisição/venda, despesas, dashboard, admin, roteamento global.
