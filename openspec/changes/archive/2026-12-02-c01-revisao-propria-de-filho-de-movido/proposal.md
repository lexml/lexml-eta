## Why

Em modo de revisão, mover ou transformar um dispositivo cria uma revisão para ele e uma revisão subordinada "de carona" para cada descendente. Qualquer ação posterior do usuário num descendente (alterar o texto, mover entre irmãos, incluir um filho, renumerar) é somada a essa revisão de carona. O descendente fica sem marca própria e sem aceitar/recusar, a alteração some ao salvar, e recusar a movimentação do pai desfaz junto o que o usuário fez no filho. A issue #1117 pede que a revisão do filho seja independente da movimentação do pai.

## What Changes

- Uma ação do usuário num descendente de dispositivo movido ou transformado passa a gerar uma **revisão própria** do descendente, independente da revisão de carona: alteração de texto ou título, exclusão, movimentação entre irmãos, inclusão de filho e alteração de rótulo (norma alterada). A revisão própria tem marca, descrição, cor e aceitar/recusar como qualquer revisão.
- Uma revisão própria feita **antes** de mover ou transformar o ancestral continua própria; hoje ela é absorvida pela movimentação.
- A revisão própria segue as regras de reconciliação: desfazer a ação ou voltar ao texto original remove a operação. Hoje o `alterado` fica preso na revisão de carona.
- **Aceitar** a movimentação ou transformação do pai aceita só ela e as revisões de carona; as revisões próprias dos descendentes continuam pendentes.
- **Recusar** a movimentação ou transformação do pai devolve o pai à origem com o estado anterior dele. Os descendentes voltam como estão agora (texto, ordem e filhos incluídos), com as revisões próprias pendentes. O descendente excluído acompanha o pai e é exibido, como excluído, no lugar certo dentro dele.
- Aceitar ou recusar a revisão própria de um descendente não afeta a revisão do pai.
- Mover ou transformar de novo um dispositivo cujos descendentes têm revisão própria passa a ser **permitido**, e as revisões próprias acompanham. **BREAKING (comportamento):** deixa de existir a mensagem "Não é possível mover dispositivo que possua dispositivo subordinado já removido ou alterado em modo de revisão", que hoje bloqueia mover um dispositivo com subordinado excluído em revisão.
- "Aceitar todas" e "Recusar todas" deixam de manter revisões subordinadas órfãs no estado. Hoje elas sobram e engolem, sem marca, as edições seguintes do mesmo dispositivo.
- Corrige defeitos da revisão de dispositivo movido encontrados na análise: o título do dispositivo movido se perdia ao recusar (e ao desfazer a recusa); as alíneas de um inciso movido dentro de artigo movido sumiam ao recusar a movimentação do artigo; mover o artigo de volta ao lugar original deixava no inciso alterado uma marca falsa de movido; e recusar a movimentação trazia de volta um inciso cuja exclusão já tinha sido aceita.
- A revisão própria de descendente é gravada no arquivo como uma `RevisaoArticulacao` própria e reconstruída ao abrir. O formato do arquivo não muda.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `revisao-articulacao`: novos requisitos para a revisão própria de subordinado de dispositivo movido ou transformado (criação, aceitar e recusar o pai e o filho, mover e transformar de novo, reconciliação, aceitar e recusar todas, gravação e abertura).
- `abrir-documento-articulado`: a reconstrução de dispositivo movido com bloco de alteração passa a admitir revisões próprias dos dispositivos do bloco, quando o arquivo as registra.

## Impact

- Reducers de revisão: `atualizaRevisao.ts` (criação e reconciliação), `aceitaRevisao.ts`, `rejeitaRevisao.ts` (recusa do pai com descendentes no estado atual; lote), `aplicaRevisoes.ts`, `undo.ts`/`redo.ts` e `undoRedoReducerUtil.ts` (revisões devolvidas ao desfazer a aceitação ou a recusa).
- Utilitários: `revisaoUtil.ts` (separar revisão de carona e revisão própria nas buscas por dispositivo, reapontamento das revisões próprias depois de mover, transformar, recusar, desfazer e refazer).
- Guardas: `moveElementoAbaixo.ts`, `moveElementoAcima.ts` (a guarda de subordinado excluído sai) e o TAB/SHIFT_TAB (`transformaTipoElemento.ts`).
- Gravação e abertura: `revisaoArticulacao.ts` (`montaRevisoesArticulacao`) e `reconstroiRevisoes.ts`.
- Editor: `editor.component.ts` (redesenho da linha excluída que acompanha o pai; marca e menu do descendente).
- Sem mudança no formato LexML/LexEdit nem na API pública do componente. O `lexeditweb-editor` não precisa de ajuste.
