## 1. Rolagem falsa do Quill na linha vazia

- [x] 1.1 Criar `test/componente/lexml-eta/rolagemLinhaCursor.component.test.ts` (molde de `focoSemRolagem.component.test.ts`: 40 artigos, área do editor com 300 px), com um artigo de texto vazio: com o cursor no texto dele, `quill.scrollIntoView()` não altera a rolagem. Verificar que falha antes da 1.2.
- [x] 1.2 Sobrescrever `scrollIntoView()` no `EtaQuill` para não rolar quando a posição do cursor não tem caixa (design, decisão 1), declarando o método em `quill-types.ts`. Verificar com o teste da 1.1 e com `focoSemRolagem.component.test.ts`.
- [x] 1.3 Criar `cypress/e2e/edicao/rolagem-ao-incluir.cy.ts` com o caso da issue (MPV 885, inciso III do art. 4º alterado pelo art. 3º no meio da área, clique e Enter nativos no fim do texto): o inciso fica na mesma posição e o dispositivo novo aparece logo abaixo. Verificar que falha antes da 1.2 (`git stash` do `src`).

## 2. Rolagem mínima da linha do cursor

- [x] 2.1 No teste da 1.1, acrescentar os casos de `atualizarLinhaCorrente` com a linha cortada pela borda de baixo (base fica na borda de baixo), acima da área (topo na borda de cima), inteira na área (sem rolagem), e com um artigo mais alto que a área, ocupando parte dela (sem rolagem) e fora dela (topo na borda de cima). Verificar que os casos de linha cortada, acima da área e mais alta ocupando parte dela falham antes da 2.2 (a mais alta fora da área já ia ao topo).
- [x] 2.2 Reescrever `scrollToElemento` (e tirar `isInEtaBoxViewport`/`scrollIntoEtaBox`) com a rolagem mínima contra a área do `.ql-editor`, limitada à janela (design, decisão 2). Verificar com o teste da 2.1.
- [x] 2.3 No spec da 1.3, acrescentar, num documento longo (`mpv_905_2019`): Enter no fim de um dispositivo junto à borda de baixo, que rola só até a base do dispositivo novo ficar na borda e mantém o de origem visível; e ↓ no fim de um dispositivo inteiro na área até o seguinte, cortado pela borda de baixo, que rola só até a base dele ficar na borda. Verificar que falham antes da 2.2 (só o `scrollToElemento` de volta ao código anterior, com a correção do grupo 1).
- [x] 2.4 Rodar os specs de `cypress/e2e/edicao/`, `cypress/e2e/revisao/navegacao-dispositivos-alterados.cy.ts`, `botoes-navegacao-revisao.cy.ts` e `cypress/e2e/agrupador/indicador-agrupador.cy.ts`, e o `npm test` completo, sem falhas novas.

## 3. Registro

- [x] 3.1 Registrar a #1111 em `docs/sessao/TODO.md`. Verificar com `openspec validate 2026-11-27-c02-rolagem-minima-ao-mudar-de-linha --strict` sem erros.
