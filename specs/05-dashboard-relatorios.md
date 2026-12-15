# SPEC-05 — Dashboard / Relatórios

## Abas (sub-navegação dentro de "Relatórios")
Filtro comum no topo, válido para a aba ativa: fazenda (multi-select, default = todas as liberadas ao
usuário), período (data inicial/final, default = sem filtro).

### 1. Estoque
Cards, calculados a partir de `latestStockWeighingsByFarm` (só a pesagem mais recente por fazenda, dentro
do filtro de fazenda escolhido):
- Quantidade de animais.
- Total de arrobas em estoque.
- Valor total de arrobas (preço vigente da categoria de cada pesagem).
- Tabela: quantidade de animais por categoria de peso.
- Tabela: valor médio por animal em cada categoria.

### 2. Despesas destrinchadas
Filtro adicional: categoria, fornecedor (texto livre). Tabela paginada (descrição, data, categoria,
fornecedor, quantidade, valor) + total do filtro atual + gráfico de barras das categorias com maior gasto
(reaproveita a mesma lógica de `topExpenseCategories`).

### 3. Vendas destrinchadas
Filtro adicional: comprador (texto livre). Tabela (data, comprador, quantidade, peso do lote, valor/@,
valor total, dias até a venda, ganho em @, GMD em @/dia, valorização do ganho — "—" quando não aplicável).

### 4. Entradas destrinchadas
Filtro adicional: vendedor (texto livre). Tabela (data, vendedor, quantidade, peso do lote, valor/@, peso
médio/cab., valor médio/cab., valor total, identificador do lote).

## Implementação
Cada aba busca os dados já filtrados por fazenda/período via Supabase (`select` com `in`/`gte`/`lte`) e
aplica as funções puras de `src/calculations.ts` no cliente — sem duplicar regra de negócio em SQL.
Formatação pt-BR (moeda `R$`, datas `dd/mm/aaaa`, números com separador de milhar) centralizada em um
helper único de formatação para evitar inconsistência entre abas.

## Critérios de pronto
- Trocar o filtro de fazenda/período atualiza todas as abas sem recarregar a página.
- Nenhum card/linha mostra `NaN`, `undefined` ou `null` cru — sempre "—" ou "0" com unidade.
