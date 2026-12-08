# Proposal

## Why

Excluir um dispositivo sem texto com Backspace ou Del não atualiza as remissões internas que apontam para os dispositivos renumerados por essa exclusão (issue #1125, pedida para a release 2.0.0): a remissão "art. 4º" continua "art. 4º" depois que o art. 3º vazio é apagado e o antigo art. 4º passa a ser o 3º. A mesma exclusão pelo menu ("Remover") atualiza corretamente. A spec já exige a atualização em qualquer remoção; a falha é de cobertura da ação de teclado, e a regressão é recorrente.

## What Changes

- A exclusão de dispositivo sem texto por Backspace ou Del passa a disparar a sincronização central das remissões internas, como a exclusão pelo menu: o texto e o destino dos links para os dispositivos renumerados são atualizados, e desfazer/refazer seguem a posição corrente.
- A falha é reproduzida por testes (unitário de reducer e E2E) **antes** da correção, que só é feita depois de os testes falharem pelo motivo esperado.
- A colagem de artigos no texto principal tem a mesma falha, confirmada por teste de reducer: os artigos seguintes são renumerados, mas a remissão para eles fica com o número antigo. Ela entra na mesma correção.
- A spec `remissao-interna` passa a citar de forma explícita a exclusão pelo teclado e a colagem entre as ações estruturais que atualizam as remissões.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `remissao-interna`: o requisito "Atualização automática do texto do link em renumeração" passa a nomear a exclusão pelo teclado (Backspace/Del em dispositivo sem texto) e a colagem, e ganha um cenário para cada uma.

## Impact

- Código: `src/redux/elemento/reducer/sincronizarRemissoesPosAcao.ts` (conjunto de ações estruturais, que também governa `preencherUuid2DasRemissoes`).
- Testes: novo teste de reducer em `test/redux/remissao/` e novo spec E2E em `cypress/e2e/remissao-interna/`.
- Sem mudança de API pública nem de formato de arquivo; nenhuma coordenação com o `lexeditweb-editor`.
