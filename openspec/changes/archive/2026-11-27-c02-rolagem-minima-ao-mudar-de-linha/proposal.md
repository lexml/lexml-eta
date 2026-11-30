## Why

Ao adicionar um dispositivo, o editor rola a tela mesmo quando o dispositivo novo cabe nela, e o usuário perde o lugar em que estava (issue #1111). Na MPV 885, um Enter no fim do inciso III do art. 4º alterado pelo art. 3º, com o inciso no meio da tela, o leva 92 px para cima. Quando o dispositivo novo de fato fica fora da tela, como ao incluir depois do último visível, ele salta para o topo do editor, e quase toda a tela muda.

## What Changes

- Incluir um dispositivo que cabe na área visível não rola a tela: o dispositivo de onde se incluiu fica onde estava, e o novo aparece logo abaixo (ou acima).
- Quando a linha que recebe o cursor fica total ou parcialmente fora da área visível do editor, a tela rola só o necessário para mostrá-la inteira: a linha fica na borda de baixo, se estava abaixo, ou na de cima, se estava acima. Hoje ela vai para o topo do editor. Uma linha mais alta que a área visível só é rolada quando está totalmente fora dela, e então fica com o topo alinhado.
- A regra vale para toda troca da linha do cursor: incluir dispositivo, setas, clique numa linha cortada pela borda e navegação entre dispositivos revisados. A navegação a um dispositivo distante passa a deixá-lo na borda da área visível, e não mais no topo.
- Não muda o que já posiciona a linha no centro, como abrir um comentário da articulação ou seguir uma remissão.

## Capabilities

### New Capabilities

(nenhuma)

### Modified Capabilities

- `navegacao-cursor-editor`: requisito novo "Rolagem só quando a linha do cursor sai da área visível", e o Purpose passa a mencionar a rolagem ao mudar de linha.

## Impact

- `src/util/eta-quill/eta-quill.ts` (`scrollIntoView` e `scrollToElemento`) e `src/internal/quill/quill-types.ts` (declaração do `scrollIntoView`).
- Testes: componente em `test/componente/lexml-eta/` e E2E em `cypress/e2e/edicao/`.
