# Tasks

## 1. Reproduzir a falha da exclusão pelo teclado (antes de qualquer correção)

- [x] 1.1 Criar `test/redux/remissao/reducer-atualiza-remissao-exclusao-teclado.test.ts`: articulação com art. 3º sem texto e uma remissão "art. 4º" em outro artigo; despachar `REMOVER_ELEMENTO_SEM_TEXTO` com `key` `Backspace` e, em outro caso, `Delete`, e esperar o texto e o destino do link em "art. 3º"; incluir desfazer e refazer a exclusão. Verificar que os casos **falham** com o link ainda em "art. 4º", e que o mesmo cenário com `REMOVER_ELEMENTO` passa (controle).
- [x] 1.2 Criar o E2E `cypress/e2e/remissao-interna/grupo-o-exclusao-teclado.cy.ts` (ver `docs/guia-cypress.md`): montar o cenário da issue #1125, marcar a linha do art. 3º vazio com `getOpcoesDeMenuDoDispositivo`, teclar Backspace (e Del em outro teste) e verificar o texto do link na tela. Verificar que **falha** pelo motivo esperado; se o evento sintético não chegar ao `eta-keyboard`, usar evento nativo e registrar a escolha.

## 2. Verificar a colagem

- [x] 2.1 Criar um teste de reducer que cola dispositivos (`ADICIONAR_ELEMENTOS_FROM_CLIPBOARD`) num ponto em que um irmão posterior é alvo de remissão, e verificar se algum alvo muda de número. Registrar o resultado na Decisão 3 do `design.md`: se não reproduzir, manter o teste como verificação e deixar a colagem fora do escopo; se reproduzir, incluir a colagem na task 3.1 e no delta da spec. O E2E da colagem não é viável (parser externo de homologação); o teste de reducer cobre o risco.

## 3. Corrigir e validar

- [x] 3.1 Incluir `REMOVER_ELEMENTO_SEM_TEXTO` e `ADICIONAR_ELEMENTOS_FROM_CLIPBOARD` em `ACOES_ESTRUTURAIS` (`sincronizarRemissoesPosAcao.ts`) e verificar que os testes das tasks 1.1, 1.2 e 2.1 passam.
- [x] 3.2 Rodar os testes de remissão (`test/redux/remissao/`, `test/model/remissao/`) e os E2E dos grupos G e K de `cypress/e2e/remissao-interna/`, e verificar que não há regressão.
- [x] 3.3 No `CLAUDE.md` (item 11, invariante d), citar a exclusão pelo teclado e a colagem entre as ações estruturais, e verificar que o texto bate com o delta da spec.

## Workflow follow-up

- Registrar em issue separada a dívida da Decisão 2 (gatilho por eventos em vez de lista de ações).
- Arquivar a change depois da revisão.
