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
- **Conta de administrador inicial**: alguém precisa existir como primeiro admin antes de qualquer outro
  usuário poder ser criado (já que a criação de usuário é uma ação só de admin). A execução vai criar essa
  conta inicial manualmente no Supabase/Edge Function e entregar usuário+senha ao usuário para troca
  imediata. **A validar**: usuário e senha iniciais desejados.
