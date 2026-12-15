# Perguntas em aberto / a validar com o usuário

- **Fonte de preço de mercado automático da arroba por categoria de peso**: não há API pública, estável e
  gratuita confirmada para isso (Cepea/Esalq não expõe um endpoint simples). A execução vai tentar a melhor
  fonte disponível; se nenhuma for confiável, a busca automática pode ficar limitada/indisponível e o
  sistema seguirá 100% funcional só com o cadastro manual. **A validar**: o usuário aceita esse resultado,
  ou prefere indicar uma fonte específica (ex.: link de uma página que ele já consulta)?
- **Nome definitivo do repositório/app**: usei `gestao-fazenda` como nome provisório de pasta/repo/app.
  **A validar**: manter esse nome ou trocar?
- **Exclusão de lançamentos**: o plano não detalhou se `admin` pode excluir/editar lançamentos feitos por
  outros usuários, ou só os próprios. Implementação atual: **admin pode editar/excluir qualquer lançamento
  das fazendas que administra; usuário comum só edita/exclui os próprios lançamentos recentes** (a definir
  prazo, se houver). **A validar** com o usuário.
- **Conta de administrador inicial**: criada diretamente no Supabase. Usuário: `admin`. Senha inicial
  gerada aleatoriamente e entregue ao usuário fora deste arquivo (nunca em texto puro em repositório
  público). **A validar**: trocar a senha pelo próprio app (aba "Minha conta") no primeiro acesso.
- **Fluxos não clicados manualmente nesta sessão**: Despesas, Vendas, Pesagem de estoque (+ busca
  automática de preço), e "Adicionar à Tela de Início" em um Android/iPhone real. O código foi revisado e
  testado por tipo (`npm test`), e o fluxo de Aquisição foi validado ponta a ponta no site publicado
  (incluindo o dashboard refletindo o lançamento), mas os demais ainda não tiveram um clique manual completo
  nesta sessão. **A validar**: usuário testar esses fluxos e reportar qualquer comportamento inesperado.
