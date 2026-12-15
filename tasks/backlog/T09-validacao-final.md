# T09-validacao-final

**Spec:** todas (visão geral) — ler `memory/PROJECT_STATE.md` primeiro.

**Escopo de uma sessão:** testes manuais ponta a ponta no site publicado (login admin/usuário, RLS
allow/deny com 2 contas reais, fluxo completo de cada lançamento, dashboard, troca de senha, "Adicionar à
Tela de Início" no Android e iPhone), checklist de segurança básica, e lista final de pontos em aberto
para o usuário validar (atualizar `memory/OPEN_QUESTIONS.md` e reportar na conversa).

## Checklist
- [ ] Login admin: cria fazenda, cria usuário com acesso a 1 fazenda.
- [ ] Login do usuário criado: só vê a fazenda liberada, lança aquisição/venda/despesa/pesagem.
- [ ] Dashboard reflete os lançamentos corretamente nas 4 abas.
- [ ] Troca de senha funciona e bloqueia com senha atual errada.
- [ ] "Adicionar à Tela de Início" testado em pelo menos 1 Android e 1 iPhone reais.
- [ ] Bundle publicado revisado sem segredos.
- [ ] `memory/OPEN_QUESTIONS.md` atualizado com qualquer achado novo.

**Pronto quando:** checklist completo e reportado ao usuário.
