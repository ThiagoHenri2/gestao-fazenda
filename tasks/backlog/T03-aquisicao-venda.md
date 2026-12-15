# T03-aquisicao-venda

**Spec:** `specs/02-lancamentos-aquisicao-venda.md`

**Escopo de uma sessão:** implementar `src/calculations.ts` (funções de lote/venda descritas na spec) +
`src/calculations.test.ts`, depois `src/AquisicaoPanel.tsx` e `src/VendasPanel.tsx`. Arquivos próprios,
não editar `src/App.tsx` (quem integra o roteamento é a sessão de integração, para evitar conflito com
T04-T07 rodando em paralelo).

## Checklist
- [ ] Ler `CLAUDE.md` e `specs/02-lancamentos-aquisicao-venda.md`.
- [ ] Testes unitários cobrindo os casos de borda da spec (venda sem lote, data inválida, ganho negativo).
- [ ] Preview ao vivo dos cálculos antes de salvar, nos dois formulários.
- [ ] Listas filtráveis por fazenda, mais recentes primeiro.
- [ ] Atualizar `memory/PROJECT_STATE.md`.

**Pronto quando:** `npm test` passa, cadastro de compra e venda funciona contra o schema de T01 (mock ou
projeto real), preview bate com os valores salvos.

**Fora de escopo:** despesas, pesagem, dashboard, admin, roteamento global.
