## Why

Em proposições grandes, o autor às vezes precisa inverter a ordem de capítulos (ou de outros agrupadores) com todo o conteúdo. Hoje a única forma é mover os artigos um a um com Alt+seta, atravessando os agrupadores, e depois renumerar (issue #1083). A issue pede que o agrupador possa ser movido para cima e para baixo como os demais dispositivos, trocando de lugar com o irmão e levando os filhos, sem sair do pai. A revisão de filho de dispositivo movido (#1117) já deu ao artigo movido o modelo de revisão própria dos subordinados; o agrupador movido passa a seguir o mesmo modelo.

## What Changes

- Os agrupadores de artigo (Parte, Livro, Título, Capítulo, Seção e Subseção) passam a oferecer, no menu, "Mover para cima" e "Mover para baixo", com os mesmos atalhos dos demais dispositivos (Alt+↑ e Alt+↓), tanto no texto principal quanto dentro de bloco de alteração.
- O agrupador troca de lugar com o **irmão agrupador adjacente do mesmo tipo**, sob o mesmo pai, e leva todo o conteúdo (sub-agrupadores, artigos e os dispositivos de cada artigo). Ele nunca sai do pai: a primeira seção de um capítulo não sobe para o capítulo anterior. Sem irmão do mesmo tipo no sentido do movimento (ex.: artigo solto antes do primeiro capítulo), a opção não é oferecida.
- No texto principal, os agrupadores irmãos são renumerados pela posição e os artigos pela ordem de leitura (numeração contínua). Em bloco de alteração vale a regra de numeração do bloco: a numeração informada pelo usuário é mantida, e só os filhos de dispositivo "Novo" são renumerados. Remissões, comentários e paginação acompanham.
- Desfazer e refazer restauram a ordem e a numeração anteriores, e as ações anteriores ao movimento continuam desfazíveis.
- Em modo de revisão, o agrupador movido segue o modelo do artigo movido (#1117): a marca de dispositivo movido, com aceitar e recusar, fica só no agrupador; as revisões próprias dos dispositivos do conteúdo (texto, exclusão, inclusão, movimentação entre irmãos) continuam próprias e independentes; recusar devolve o agrupador e o conteúdo ao lugar de origem no estado atual, sem passar nenhum artigo para outro agrupador; aceitar e recusar todas e salvar e reabrir funcionam como no artigo.
- Nenhum comportamento atual muda: o mover de artigo (inclusive quando atravessa agrupador), parágrafo, inciso, alínea, item e omissis segue como está.

## Capabilities

### New Capabilities

- `mover-agrupador`: mover agrupador de artigo para cima e para baixo entre os irmãos do mesmo tipo, no texto principal e em bloco de alteração, com o conteúdo, a numeração, o desfazer/refazer e o modo de revisão (marca, revisões próprias do conteúdo, aceitar, recusar, aceitar e recusar todas, salvar e reabrir).

### Modified Capabilities

(nenhuma: as regras de revisão própria de subordinado de `revisao-articulacao` não mudam; o agrupador passa a ser mais um dispositivo que pode ser movido, coberto pela capability nova)

## Impact

- Regra de oferta no modelo (`src/model/lexml/hierarquia/`) e `RegrasAgrupadores`.
- `src/redux/elemento/reducer/`: reducer novo do movimento de agrupador, chamado no início de `moveElementoAcima`/`moveElementoAbaixo` só quando o dispositivo é agrupador; desvio próprio em `undo.ts`/`redo.ts`; desvio de recusa de agrupador movido em `rejeitaRevisao.ts`; marcador novo de histórico em `state.ts`.
- Revisão: posição de origem e descrição do agrupador (`revisaoUtil.ts`), reconstrução ao abrir (`reconstroiRevisoes.ts`).
- Paginação (`atualizaPaginacao.ts`), se o bloco movido atravessar páginas.
- Ponto de partida: o código da tentativa anterior (branch local `tentativa-mover-capitulo`, commit `ebcad309`), reaproveitado no movimento e no desfazer/refazer e refeito na recusa para o modelo da #1117.
- Depende da #1117 (branch `feat/1117-revisao-filho-de-movido`, ainda não integrada à `develop`).
- Sem mudança no formato do arquivo (usa a operação `movido` existente) nem na API pública; sem coordenação com o `lexeditweb-editor`.
