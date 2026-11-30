## Context

A rolagem do editor da articulação ao mudar de linha vem de dois pontos, medidos com um spec de diagnóstico no Cypress (eventos nativos, MPV 885, Enter no fim do inciso III do art. 4º alterado pelo art. 3º):

1. **`scrollIntoView` do Quill.** Depois do Enter, o `ElementoMarcado` chama `marcarLinha` → `EtaQuill.setIndex` → `getSelection(true)` → `focus()`, que termina em `selection.scrollIntoView(scrollingContainer)`. O cursor está na linha nova, vazia, cujo único conteúdo é um `<br>` oculto (`.h-artigo br { display: none }`, `editor.css.ts`, para o `<br>` não pular linha no texto vazio). O `getBoundingClientRect` de um elemento sem caixa devolve tudo zero, e o Quill entende que o cursor está acima da área (`top` 0 < topo do editor) e rola `scrollTop -= topoDoEditor` (211 px na demo). O `.h-artigo` vale para todo dispositivo que não é agrupador, ementa ou preâmbulo; então a rolagem falsa acontece em todo Enter que cria um dispositivo vazio.
2. **`scrollToElemento` do `EtaQuill`.** `atualizarLinhaCorrente` agenda, a cada troca de linha, a verificação `isInEtaBoxViewport` (topo da linha ≥ 0 da **janela** e base ≤ base do `#lx-eta-box`); se a linha não está inteira, `scrollIntoEtaBox` faz `scrollTo(0, offsetTop)` e a leva ao topo. Depois da rolagem falsa, a linha nova ficava abaixo da área e ia para o topo.

Medições (área do editor com 842 px de altura):

| Caso | Hoje | Só com a decisão 1 | Com as decisões 1 e 2 |
|---|---|---|---|
| Inciso no meio da tela (topo em 618) | inciso vai a 526 | inciso fica em 618, novo logo abaixo | igual |
| Inciso no fim da tela (topo em 774) | inciso vai a 526 | inciso vai a 561 | inciso vai a 718; novo com a base na borda de baixo |

No fim da tela, os números de hoje e da decisão 1 sozinha são menores do que seriam no meio de um documento longo, porque o inciso está perto do fim da MPV e a rolagem chega ao máximo; no meio do documento, a linha nova iria ao topo.

## Goals / Non-Goals

**Goals:**
- Incluir um dispositivo que cabe na tela não rola a tela.
- Quando a linha do cursor sai da área visível, rolar só o necessário para mostrá-la.

**Non-Goals:**
- Mudar o CSS do `<br>` oculto: ele evita a quebra de linha no texto vazio e está ligado a vários ajustes de layout (`324beafc`, `f15eb7a3` e outros).
- Mudar os pontos que centralizam a linha de propósito (`posicionarCursorNoDispositivo`, `redirecionarParaDispositivoRemissao`): eles rolam antes, e a verificação desta change encontra a linha já visível.
- Rolagem da janela da página (fora do `.ql-editor`).

## Decisions

### 1. `EtaQuill.scrollIntoView` ignora o retângulo zerado

Sobrescrever `scrollIntoView()` no `EtaQuill`: com a posição do cursor (`selection.lastRange`) sem caixa (`getBounds` com `top`, `bottom` e `height` zero), não rolar; nos demais casos, chamar o do Quill. A visibilidade da linha fica com a decisão 2, que mede a linha e não o `<br>`.

Alternativas: tirar o `getSelection(true)` de `setIndex` (o foco é necessário para o teclado, e o `scrollIntoView` também é chamado por `setSelection` com fonte `user`); trocar o `display: none` do `<br>` (fora do escopo, ver Non-Goals); usar o retângulo do texto do dispositivo como substituto (a decisão 2 já cobre a linha inteira, e haveria duas regras para o mesmo fim).

### 2. Rolagem mínima da linha do cursor

`scrollToElemento` passa a medir a linha contra a área visível do `.ql-editor` (o `scrollingContainer` do Quill), limitada à janela:
- se a linha cabe na área e passa da borda de cima, rola até o topo dela ficar na borda de cima; se passa da de baixo, até a base ficar na borda de baixo;
- se a linha é mais alta que a área, só rola quando está totalmente fora dela, e então alinha o topo. Se ela já ocupa parte da área, não rola: o clique ou a seta já deixaram o cursor visível, e alinhar o topo poderia tirá-lo da tela.

Vale para toda troca de linha, por decisão do usuário (opção "mínima em toda troca"): hoje qualquer linha cortada pela borda, inclusive ao clicar ou com as setas, salta para o topo. A comparação passa a ser contra o próprio `.ql-editor`, e não mais contra o topo da janela e a base do `#lx-eta-box`.

## Risks / Trade-offs

- **Navegação entre revisados:** o dispositivo de destino abaixo da área passa a ficar na borda de baixo, e não no topo. É a mesma regra das demais trocas de linha; os E2E da navegação conferem a linha atual, não a posição.
- **Hosts com outro contêiner de rolagem:** se o `lexeditweb-editor` rolar a página e não o `.ql-editor`, a rolagem mínima dentro do editor não tem efeito, como já não tinha o `scrollTo` de hoje. A área é limitada à janela para não contar como visível a parte do editor fora dela.
- **Retângulo zerado legítimo:** a área do editor nunca começa no topo da janela (a barra de ferramentas fica acima), então o cursor visível não tem `top` 0 com altura 0.
