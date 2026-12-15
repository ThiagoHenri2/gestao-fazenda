# Roteiro das tarefas

| Ordem | Arquivo | Dependência | Saída | Paralelizável com |
|---|---|---|---|---|
| 01 | T01-schema-migrations.md | - | migrations SQL + RLS (contrato congelado) | T02 |
| 02 | T02-scaffold-app.md | - | app Vite/React/TS, shell, login, cliente Supabase | T01 |
| 03 | T03-aquisicao-venda.md | 01, 02 | painéis Aquisição + Venda | T04, T05, T06, T07 |
| 04 | T04-despesas.md | 01, 02 | painel Despesas + categorias | T03, T05, T06, T07 |
| 05 | T05-pesagem-estoque.md | 01, 02 | painel Pesagem + categorias de peso + busca de preço | T03, T04, T06, T07 |
| 06 | T06-admin-usuarios-fazendas.md | 01, 02 | painéis Usuários + Fazendas + Edge Function de criação | T03, T04, T05, T07 |
| 07 | T07-dashboard-relatorios.md | 01, 02 | dashboard com 4 abas | T03, T04, T05, T06 |
| 08 | T08-provisionamento-publicacao.md | 01-07 | Supabase real + GitHub Pages publicado | - |
| 09 | T09-validacao-final.md | 08 | checklist de testes + pontos em aberto reportados | - |

Regra: cada task carrega só a spec citada nela e este índice. T03-T07 tocam arquivos/tabelas isolados —
podem rodar em paralelo entre si (ex.: 4 sub-agentes simultâneos) assim que T01 e T02 estiverem prontos.
Quem integra (roteamento/menu em `src/App.tsx`) resolve conflitos depois, não quem implementa a feature.
