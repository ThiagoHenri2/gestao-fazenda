# T07-dashboard-relatorios

**Spec:** `specs/05-dashboard-relatorios.md`

**Escopo de uma sessão:** implementar `src/RelatoriosPanel.tsx` com as 4 sub-abas (Estoque, Despesas
destrinchadas, Vendas destrinchadas, Entradas destrinchadas) e o helper único de formatação pt-BR
(`src/format.ts`). Reaproveita as funções de `src/calculations.ts` escritas em T03/T05 — se elas ainda não
existirem quando esta task rodar em paralelo, declarar as assinaturas esperadas localmente (tipos) e
integrar de fato na sessão de integração. Não editar `src/App.tsx`.

## Checklist
- [ ] Ler `CLAUDE.md` e `specs/05-dashboard-relatorios.md`.
- [ ] Filtro de fazenda/período comum às 4 abas, sem recarregar a página ao trocar.
- [ ] Nenhuma célula mostra `NaN`/`undefined`/`null` cru.
- [ ] Atualizar `memory/PROJECT_STATE.md`.

**Pronto quando:** as 4 abas renderizam com dados de teste (mesmo que mockados) e os filtros funcionam.

**Fora de escopo:** telas de lançamento em si, admin, roteamento global.
