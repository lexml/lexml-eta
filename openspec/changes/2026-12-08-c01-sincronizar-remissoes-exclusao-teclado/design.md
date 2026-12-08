# Design

## Context

A atualização das remissões internas depois de uma ação estrutural é central: o `elementoReducer` chama `preencherUuid2DasRemissoes` antes da ação e `sincronizarRemissoesPosAcao` depois, e as duas só agem se o `type` da ação estiver em `ACOES_ESTRUTURAIS` (`sincronizarRemissoesPosAcao.ts`). O conjunto existe para não pagar a varredura das remissões na digitação.

A exclusão pelo teclado tem `type` próprio: `eta-keyboard.ts` (Backspace e Del em linha sem texto) emite `removeElementoSemTexto`, e o editor despacha `REMOVER_ELEMENTO_SEM_TEXTO`. O reducer `removeElementoSemTexto` delega a `removeElemento`, então a invalidação das remissões para o próprio dispositivo removido já funciona pelo teclado. O que falta é o pós-processamento: como `REMOVER_ELEMENTO_SEM_TEXTO` não está no conjunto, os links para os dispositivos renumerados ficam com o número antigo.

A colagem (`ADICIONAR_ELEMENTOS_FROM_CLIPBOARD`) também está fora do conjunto, mas, pela leitura do reducer, não renumera nada: artigo fora de bloco de alteração é recusado, todo dispositivo colado é marcado como de norma alterada (numeração informada) e a inserção não renumera os irmãos.

## Goals / Non-Goals

**Goals:**
- Provar a causa com testes que falham antes da correção.
- Corrigir a exclusão pelo teclado sem mudar o mecanismo central.
- Decidir a colagem com base em teste, não só na leitura do código.

**Non-Goals:**
- Trocar o conjunto de ações por um gatilho baseado nos eventos do lote (ver Decisão 2).
- Corrigir outras ações fora do conjunto que não renumeram (`ADICIONAR_PENA`, `ASSISTENTE_ALTERACAO`).

## Decisions

### 1. Incluir `REMOVER_ELEMENTO_SEM_TEXTO` em `ACOES_ESTRUTURAIS`

É a correção mínima e segue a regra já registrada no projeto ("uma ação estrutural nova entra em `ACOES_ESTRUTURAIS`, não em um reducer"). Inclui de uma vez as duas etapas que o conjunto governa: a sincronização e o preenchimento de `uuid2`, que o fallback de identidade usa.

Alternativa descartada: despachar `REMOVER_ELEMENTO` a partir do teclado. Perderia a diferença de comportamento entre as teclas (Backspace leva o cursor ao anterior; `isExclusaoPeloUsuario` trata Del como exclusão pelo usuário) e espalharia a correção pelo editor.

### 2. Manter o conjunto escrito à mão (sem gatilho por eventos)

Sincronizar sempre que o lote tiver `ElementoRemovido`/`ElementoIncluido`/`ElementoRenumerado` dispensaria a lista e evitaria esta classe de regressão, sem custo na digitação (que só gera `ElementoModificado`). Mas muda o ponto central de todas as ações estruturais às vésperas da release 2.0.0. Fica como dívida, para uma issue separada; o risco de recorrência é mitigado pelo teste de reducer desta change.

### 3. Testes antes da correção, e a colagem decidida por teste

As primeiras tasks escrevem os testes e confirmam que falham pelo motivo esperado (link com o número antigo), antes de tocar no código. Para a colagem, um teste de reducer cola dispositivos onde há remissão e verifica se algum alvo é renumerado. Se não falhar, a colagem fica fora do escopo e o resultado é registrado aqui; se falhar, `ADICIONAR_ELEMENTOS_FROM_CLIPBOARD` entra no conjunto pela mesma Decisão 1.

E2E: viável para Backspace/Del (eventos de teclado sobre linha vazia; ver `docs/guia-cypress.md`). Para a colagem não é viável, porque depende do parser externo de homologação (mesma limitação já registrada para a pena); o teste de reducer cobre o risco.

## Risks / Trade-offs

- [O E2E com Backspace/Del depende de a linha estar vazia e marcada como atual no Quill; o clique sintético não move o cursor] → marcar a linha com `getOpcoesDeMenuDoDispositivo` antes da tecla, e usar evento nativo se o sintético não chegar ao `eta-keyboard`.
- [Uma nova ação de remoção com outro `type` repetiria a falha] → registrado como dívida (Decisão 2); o teste de reducer passa a documentar o caso do teclado.
- [Backspace marca o dispositivo anterior (`ElementoMarcado`), e a sincronização reescreve o texto das origens nos eventos que recriam linha] → coberto pelo E2E, que verifica o link na tela, não só no estado.
