# Design

## Context

Motivação em `proposal.md`; comportamento esperado nas specs desta change. O comportamento anterior está fixado em `test/redux/revisao/reducer-revisao-filho-de-movido.caracterizacao.test.ts` (36 casos; os marcados "HOJE:" são invertidos por esta change).

Como funciona hoje (verificado por teste, não só por leitura):

- **Mover** (`moveElementoAbaixo`/`Acima`) troca o `uuid` de todo o grupo (`resetUuidTodaArvore`) e mantém o `uuid2`. **Transformar** mantém o `uuid` e troca o `uuid2`. A busca da revisão pelo dispositivo (`findRevisaoByElementoUuid`) e a do dispositivo pela revisão (`getDispositivoFromElemento`) usam só o `uuid`.
- `processaEventosDeMoverOuTransformar` (`atualizaRevisao.ts`) cria uma `RevisaoElemento` por dispositivo do grupo, e `identificarRevisaoElementoPai` liga as dos descendentes à do dispositivo movido (`idRevisaoElementoPai`/`idRevisaoElementoPrincipal`). Essas são as **revisões de carona**: guardam a foto (`elementoAntesRevisao`) de cada descendente no momento da movimentação e só servem para a recusa.
- Toda ação seguinte num descendente procura a revisão pelo `uuid`, acha a de carona e acrescenta a operação nela (`processaEventosDeModificacao`, ramo `else` de `processaEventosDeMoverOuTransformar`, `identificarRevisaoElementoPai` para `ADICIONAR_ELEMENTO`). A exclusão é a exceção: já cria revisão principal própria, mas deixa a de carona no estado (duas revisões para o mesmo `uuid`).
- A mesma absorção acontece ao contrário: revisão própria feita antes de mover o ancestral vira carona.
- Menu (`adicionarOpcoesAoMenu`), marca (`eta-quill-util.ts`, `editor.component.ts`), contagem, navegação, paginação e gravação (`montaRevisoesArticulacao`) só consideram revisões principais.
- Recusar a movimentação (`rejeitaInclusao` → `removeElemento` + `rejeitaExclusao` → `incluir`/`redoDispositivosExcluidos`) recria o grupo **a partir das fotos de carona**, com os `uuid`s antigos. Por isso desfaz junto tudo o que foi feito nos descendentes.
- Mover um dispositivo com subordinado excluído em revisão é bloqueado (`existeFilhoExcluidoDuranteRevisao`); transformar não é.
- `aceitarRevisaoEmLote`/`rejeitarRevisaoEmLote` mantêm `state.revisoes.filter(r => !isRevisaoPrincipal(r))`, que preserva todas as subordinadas (a intenção era preservar as revisões da justificação).

Achados da verificação do desenho (02/12/2026, por teste exploratório; os dois primeiros viraram casos "HOJE:" na caracterização):

- **Título perdido na recusa.** `redodDispositivoExcluido` (`undoRedoReducerUtil.ts`), que recria os dispositivos na recusa da movimentação e no desfazer de exclusão, não copia `tituloDispositivo`. Recusar a movimentação de um artigo com título perde o título, e desfazer a recusa não o devolve.
- **Alíneas perdidas em grupo aninhado.** Mover um artigo, mover dentro dele um inciso com alíneas e recusar a movimentação do artigo devolve o inciso **sem as alíneas** e deixa 10 revisões órfãs. `findRevisaoElementoPrincipal` só procura nas revisões novas da ação, então as alíneas passam a apontar, como "principal", para a revisão subordinada do inciso, e `getRevisoesElementoAssociadas` do artigo não as encontra.
- **A linha excluída não se reposiciona com o mesmo `uuid`.** `processarStateEvents` ignora a remoção de um `uuid` incluído no mesmo lote (proteção do TAB), e `inserirNovoElementoNoQuill` só atualiza, sem mover, a linha existente de mesmo `uuid` e tipo. Remover e incluir a linha excluída no mesmo lote, com o mesmo `uuid`, deixa-a no lugar antigo.
- **O lote não reaponta entre as recusas.** `rejeitarRevisaoEmLote` aplica cada recusa sobre a mesma articulação, mas com a lista de revisões original; o passo central de `atualizaRevisao` só roda no fim do reducer.
- **A abertura reassocia por "última revisão do `uuid` do pai".** `aplicaRevisoes` chama `identificarRevisaoElementoPai` sobre todas as revisões; com duas revisões no mesmo dispositivo, a associação ao grupo pode escolher a errada.
- `rejeitarRevisao` trata hoje as revisões dos descendentes que não são do grupo (`outrasRevisoes`, evento `RevisaoAdicionalRejeitada`) descartando-as junto. Com esta change elas são justamente as revisões próprias, que ficam.
- `atualizarLexmlIdEmElementosDeRevisoes` já reescreve o `lexmlId` do `antes` de toda revisão que não é exclusão (inclusive caronas); o `uuid` do `antes` não é tocado.
- Premissas confirmadas: mover mantém o `uuid2` e troca o `uuid`; transformar mantém o `uuid` e troca o `uuid2`, e a recusa devolve o `uuid2` original; a referência ao pai no elemento (`hierarquia.pai`) tem `uuid` e `uuid2`; o modo de revisão não pode ser desligado com revisões pendentes (`ativaDesativaRevisao`), então não há ação estrutural sem o passo de `atualizaRevisao` enquanto houver revisão própria, exceto dentro do lote; desfazer a recusa devolve as revisões a partir das cópias guardadas no evento (`processarRevisoesAceitasOuRejeitadas`).

Achados da terceira verificação (02/12/2026; os dois primeiros viraram casos "HOJE:"):

- **Marca falsa ao mover de volta.** Mover o artigo, alterar o inciso e mover o artigo de volta ao lugar original: a revisão do artigo some (correto), mas a carona do inciso vira revisão principal "Dispositivo movido… e texto alterado". `processaEventosDeMoverOuTransformar` decide se a carona voltou ao original comparando também o **texto** (`revisaoDeElementoComMesmoUuid2RotuloEConteudo`), e o descarte da revisão principal transforma a carona em principal (`idRevisaoElementoPrincipal = undefined`).
- **Exclusão aceita ressuscitada.** Mover o artigo, excluir o inciso, aceitar a exclusão e recusar a movimentação: o inciso volta ao texto, porque a carona dele continua no estado e a recusa recria o grupo a partir das caronas.
- **Descarte por `uuid2` apaga revisões alheias.** O mesmo ramo descarta, ao voltar ao lugar original, `findRevisoesByElementoUuid2(...)`, ou seja, todas as revisões do dispositivo; com a revisão própria, apagaria também ela.
- **O refazer apaga por `uuid`.** `redo.ts` remove, ao refazer uma aceitação ou recusa, todas as revisões dos `uuid`s do evento (`findRevisoesByElementoUuid`), não as revisões do evento. Refazer a recusa do pai apagaria a revisão própria do filho.
- **O desfazer recria como vivo o que está em `ElementoRemovido`.** `undo.ts` chama `incluir` sobre o `ElementoRemovido` do lote desfeito, e `incluir` recria **como dispositivo vivo** cada elemento do evento. Se o par remoção/inclusão da linha excluída (D11) entrasse no histórico, desfazer ressuscitaria o excluído.
- **Paginação.** `adicionaIdsDeDispositivosRemovidosEmModoDeRevisao` posiciona cada excluído pelo `lexmlId` do anterior na leitura e quebra (`paginaDestino!`) quando não acha a página; a inclusão na paginação já ignora elementos excluídos. O teste de paginação fica fora da suíte padrão (`web-test-runner.config.mjs`) e precisa ser rodado à parte.
- Premissas confirmadas: `buildPast`/`buildFuture` guardam cópia profunda (JSON) dos eventos, então o que `atualizaRevisao` acrescenta depois a `ui.events` **não** entra no histórico; `atualizaRevisao` roda antes de `sincronizarRemissoesPosAcao` e de `atualizaPaginacao`; as remissões já resolvem o mesmo problema de `uuid` trocado por mover/desfazer com o `uuid2` (`preencherUuid2DasRemissoes`), precedente do D4; a conciliação dos comentários da articulação usa o `uuid2` e trata o excluído pendente como vivo (`buscarElementoExcluidoEmRevisao`), então a linha excluída com `uuid` novo e o mesmo `uuid2` não descarta o comentário.

## Goals / Non-Goals

**Goals:**
- Uma regra única para separar revisão de carona e revisão própria, usada por todos os consumidores.
- Recusar a movimentação/transformação devolve os descendentes no estado atual, sem perder nenhuma revisão própria.
- Não mudar o formato do arquivo nem a API pública.
- Não alterar o comportamento de quem não envolve subordinado revisado de movido/transformado: cada grupo de tasks roda a suíte de revisão completa antes da pausa.

**Non-Goals:**
- Agrupadores movidos (#1083, change própria): a regra vale para eles se a implementação de lá usar o mesmo mecanismo de carona, mas nenhum cenário de agrupador é coberto aqui.
- Comentários e remissões ancorados no dispositivo: continuam seguindo o `uuid2`, como hoje.
- Revisão de texto da justificação.

## Decisions

### D1. Invariante: no máximo uma revisão própria por dispositivo, qualquer número de caronas

- **Revisão própria** = revisão principal (`idRevisaoElementoPrincipal` ausente). É a que o usuário vê, aceita e recusa.
- **Revisão de carona** = revisão subordinada de um grupo de movimentação ou transformação. Pode haver mais de uma por dispositivo (ex.: alínea de inciso movido entre irmãos dentro de artigo movido: carona do artigo e carona do inciso), uma por grupo.
- Revisões subordinadas de **exclusão** e de **inclusão** de grupo (artigo excluído ou incluído com filhos) não mudam: continuam formando um grupo único com a principal.
- O elemento exibido recebe a revisão própria, se existir; senão, a carona do grupo mais interno (mantém o azul de hoje no descendente de movido).

Toda revisão subordinada SHALL apontar, em `idRevisaoElementoPrincipal`, para uma revisão principal. `findRevisaoElementoPrincipal` passa a subir também pelas revisões já existentes, não só pelas novas da ação; isso corrige a perda das alíneas no grupo aninhado (achado acima). No grupo aninhado, a alínea fica com duas caronas: a do artigo e a do inciso movido (que é revisão própria do inciso).

Não há campo novo: carona é derivada (subordinada cuja principal é de movimentação ou transformação). Alternativa considerada: um campo `carona: true` em `RevisaoElemento`. Descartada porque o campo iria para o histórico e para cópias JSON sem trazer informação que já não se derive, e criaria um segundo critério a manter em sincronia.

### D2. Buscas tipadas no lugar de "a última revisão do `uuid`"

`findRevisaoByElementoUuid` devolve hoje a última revisão do `uuid`, o que só funcionava porque havia uma por dispositivo. Ela passa a ter duas variantes explícitas em `revisaoUtil.ts`: a própria e as caronas, e cada consumidor é revisto para usar a certa. O mapa de impacto abaixo lista todos. A versão antiga fica só onde a semântica "qualquer revisão" é a correta, com comentário.

### D3. Criação da revisão própria (`atualizaRevisao`)

- Modificação, alteração de rótulo, movimentação entre irmãos e inclusão em descendente que só tem carona criam uma revisão própria nova, com `antes` = estado imediatamente anterior à ação (o mesmo de qualquer revisão). A carona não é tocada.
- Exclusão: continua criando revisão própria; a carona do excluído deixa de ser descartada e passa a ser mantida, porque a recusa da movimentação do pai precisa saber o tipo e o lugar originais dele.
- Mover ou transformar o ancestral não absorve a revisão própria dos descendentes: o ramo de `processaEventosDeMoverOuTransformar` que hoje converte a revisão existente passa a criar/atualizar só a carona do grupo.
- A reconciliação (`reconciliarOperacoesRevisao`) e o desfazer passam a valer para a revisão própria normalmente, pois ela é principal. A carona continua fora da reconciliação.
- Para saber se o grupo voltou ao lugar original, a carona é comparada só por **lugar e tipo**, nunca por texto, título ou rótulo (eles pertencem à revisão própria). Quando a principal some por isso, as caronas do grupo somem junto, e nenhuma carona vira principal. O descarte é feito pelas caronas do grupo, nunca por "todas as revisões do `uuid2`".
- Quando um dispositivo sai da articulação de vez (exclusão aceita, inclusão recusada), as caronas dele somem junto com a revisão; senão a recusa da movimentação do pai o recriaria (achado da exclusão aceita ressuscitada).
- A regra de remoção impedida (#1106, `existeFilhoExcluidoOuAlteradoDuranteRevisao`) ignora as caronas: elas não são subordinado removido nem alterado. Achado na aplicação (grupo 2): como a transformação mantém o `uuid`, a carona da alínea casava com a própria alínea, e excluir em revisão qualquer descendente de dispositivo transformado era recusado com a mensagem de subordinado revisado.
- Marcação de remissão (`somenteMarcacaoRemissao`) continua sem criar revisão: atualiza o `apos` da revisão própria, se houver, senão o da carona, como hoje.

### D4. Reapontamento central depois de toda ação estrutural

Mover, transformar, recusar, desfazer e refazer trocam `uuid` ou `uuid2` dos descendentes. Um passo único no fim de `atualizaRevisao` reaponta as revisões próprias de dispositivo vivo: procura o dispositivo pelo `uuid` e, se não achar, pelo `uuid2`, e atualiza `uuid`, `uuid2`, `lexmlId`, `hierarquia.pai` e o `elementoAnteriorNaSequenciaDeLeitura` do `apos` **e do `antes`**. O `antes` também é atualizado porque `restauraTextoETitulo` localiza o dispositivo por ele. As revisões de exclusão própria reapontam o pai e o anterior na leitura do mesmo jeito.

A carona também tem o `apos` reapontado (a recusa do pai precisa achá-la pelo dispositivo atual para saber o tipo original), mas **não** o `uuid` do `antes`: o `uuid` antigo dela é o que a recusa devolve. Isso substitui a atualização da carona que hoje acontece dentro de `processaEventosDeMoverOuTransformar`, e convive com `atualizarLexmlIdEmElementosDeRevisoes`, que já reescreve o `lexmlId` (não o `uuid`) do `antes`.

O mesmo passo é o único lugar que reposiciona as linhas excluídas (D11).

Alternativa considerada: reapontar dentro de cada reducer (mover, TAB, recusar, desfazer). Descartada por repetir a regra em vários pontos, como o `CLAUDE.md` já registrou para as remissões (item 11, invariante d).

### D5. Recusar a movimentação/transformação: descendentes no estado atual

A recusa continua usando o mecanismo de hoje (remover o grupo e reincluir a partir de fotos), para não reescrever o desfazer/refazer da recusa. O que muda é a lista reincluída:

- o dispositivo movido entra com a foto de antes (lugar, tipo, texto e título anteriores, como hoje);
- cada descendente vivo entra com o **estado atual** (texto, título, número em norma alterada, filhos incluídos, ordem atual) e, se houve transformação, com o **tipo da carona**;
- descendente excluído (revisão própria de exclusão) **não** é reincluído como vivo. A revisão de exclusão é reapontada para o dispositivo restaurado (pai, posição, anterior na leitura), e a linha excluída é redesenhada no lugar certo (D11).
- `redodDispositivoExcluido` passa a copiar `tituloDispositivo` (achado do título perdido), o que também corrige o desfazer da exclusão de dispositivo com título.

Achados na aplicação (grupo 4):
- `rejeitaInclusao` reancora no dispositivo anterior a exclusão que tinha como "anterior na leitura" o último do grupo recusado (regra para excluídos **vizinhos**). Quando a exclusão é de subordinado do próprio dispositivo, ela ficava ancorada fora dele: só o teste de componente mostrou (a linha excluída ficava depois do artigo seguinte). A regra passa a ignorar a exclusão cujo pai é do grupo recusado.
- A carona de subordinado excluído não tem dispositivo vivo: `aceitarRevisao` a deixa fora do evento `RevisaoAceita` (senão o editor a trataria como aceitação de exclusão e redesenharia a linha excluída como viva) e `getElementosFromRevisoes` a ignora no desfazer da recusa (antes lançava erro).
- Ao refazer, a revisão do evento pode ter sido recriada com outro `id` pelo refazer de uma ação anterior; nesse caso vale a do mesmo dispositivo, como antes.
- Carona de dispositivo que saiu de vez (nem vivo, nem com exclusão pendente) é descartada no passo central.

Depois da reinclusão, o passo D4 reaponta as revisões próprias para os `uuid`s restaurados. As caronas do grupo saem; as revisões próprias ficam. O ramo de `outrasRevisoes`/`RevisaoAdicionalRejeitada` de `rejeitarRevisao` deixa de descartar as revisões dos descendentes; o tratamento de `RevisaoAdicionalRejeitada` no desfazer e no editor fica, para históricos que ainda o tenham.

Alternativa considerada: recusar por "mover de volta" a subárvore atual, sem fotos. Seria mais limpa para a movimentação, mas obriga a refazer a recusa da transformação (que recria dispositivos de outro tipo) e o desfazer/refazer da recusa. O risco ficaria concentrado no ponto mais frágil do código. Descartada.

### D6. Aceitar a movimentação/transformação

Remove a principal e as caronas do grupo (`getRevisoesElementoAssociadas` já devolve exatamente isso, porque as revisões próprias não são associadas). Nenhuma mudança de articulação.

### D7. Mover ou transformar com subordinado revisado (opção B)

- A guarda `existeFilhoExcluidoDuranteRevisao` sai de `moveElementoAbaixo`/`Acima`. A guarda de remoção (`isRemocaoImpedidaPorSubordinadoRevisado`) continua como está.
- Mover de novo um movido: `processaEventosDeMoverOuTransformar` atualiza a principal e as caronas (como hoje) e não toca as revisões próprias; D4 as reaponta.
- Linhas excluídas de descendentes acompanham o grupo: os eventos da movimentação passam a incluir a remoção e a inclusão dessas linhas (D11).
- Transformação com descendente excluído: o excluído segue o tipo correspondente no novo nível (inciso → alínea quando o parágrafo vira inciso), com o mesmo deslocamento de nível que a transformação aplica aos vivos. Recusar a exclusão o devolve com esse tipo, no lugar certo; recusar a transformação depois o devolve ao tipo original.

### D8. Aceitar/recusar todas

- Depois do lote, sai do estado toda revisão de elemento tratada (principais e subordinadas). Ficam só as revisões que não são de elemento (justificação, texto livre).
- Ordem do lote: revisões próprias de descendentes antes das revisões dos ancestrais movidos ou transformados, do mais interno para o mais externo. Assim, quando a recusa do pai (D5) roda, os descendentes já estão no estado final e não há revisão própria pendente a reapontar.
- Cada recusa do lote passa a ver a lista de revisões **ainda pendentes** (sem as já tratadas no lote), e não a lista original: senão a recusa do pai tentaria redesenhar como excluído um descendente cuja exclusão acabou de ser recusada. O histórico continua montado como hoje, com os eventos de todas as recusas unidos.

### D11. Linha excluída que acompanha o grupo

Como o editor não reposiciona uma linha existente de mesmo `uuid` e tipo, e ignora a remoção de `uuid` incluído no mesmo lote, a linha excluída que muda de lugar (mover ou transformar o pai, recusar a movimentação do pai, desfazer ou refazer essas ações) ganha um `uuid` novo, como já acontece com os dispositivos vivos a cada movimentação (`resetUuidTodaArvore`). A revisão de exclusão é reapontada para ele (`antes` e `apos`), e o lote de **tela** leva um `ElementoRemovido` com o `uuid` antigo e um `ElementoIncluido` com o novo, logo depois do anterior na leitura. O `uuid2` do excluído não muda, para preservar comentários e a busca de excluído em revisão (`buscarElementoExcluidoEmRevisao`).

Esses dois eventos **não** são produzidos pelos reducers das ações, e sim pelo passo central de `atualizaRevisao` (D4), que roda depois de o histórico ter sido gravado: o passo compara o pai registrado na revisão de exclusão com o pai atual (pelo `uuid` e, se não achar, pelo `uuid2`) e reposiciona quando ele mudou. Assim o par nunca entra no `past`/`future`, e desfazer não recria o excluído como vivo (o `incluir` do `undo.ts` age sobre todo elemento de `ElementoRemovido`). Pelo mesmo motivo, o reposicionamento acontece igual na ação, no desfazer e no refazer, sem código próprio em cada um.

O reposicionamento roda antes de `atualizarPosicaoDeElementosEmRevisoes`, que ignora os excluídos reposicionados: o grupo do pai é reincluído na mesma ordem, então a posição do excluído dentro dele não muda. Achado na aplicação (grupo 3): no TAB o pai mantém o `uuid`, e esse passo tratava as alíneas vivas reincluídas como irmãs novas, empurrando o excluído uma posição para baixo. O excluído também acompanha o prefixo do `lexmlId` do pai, porque a paginação o localiza pelo id.

Alternativa considerada: ensinar o editor a reposicionar a linha de mesmo `uuid`. Descartada porque mexe na proteção do TAB (`uuidsIncluidosNoLote`), registrada no `CLAUDE.md` como correção de um bug de tela.

Achado do E2E (grupo 8): aceita ou recusada a revisão própria do descendente, ele volta a exibir a carona do grupo, e `indicadorMarcaRevisao` (`editor.component.ts`) só tirava a marca de linha sem nenhuma revisão no estado. A marca ficava na linha, e o botão agia sobre uma revisão que já não existia. A marca passa a sair de toda linha sem revisão principal pendente, a mesma regra que a cria.

### D9. Gravação e abertura

- `montaRevisoesArticulacao` já grava toda revisão principal; a revisão própria do descendente passa a ser gravada sem código novo, com `refIdDispositivo` do descendente. Precisa ser conferida a ordem de leitura (o descendente depois do ancestral) e o estado anterior gravado (`alterado` grava o texto anterior da revisão própria, não o da carona).
- `reconstroiRevisoes` cria as caronas do grupo para todos os descendentes, **exceto** os que têm revisão `adicionado` própria no arquivo (não existiam quando o pai foi movido). As revisões próprias do arquivo entram depois das caronas.
- `aplicaRevisoes` chama `identificarRevisaoElementoPai` sobre todas as revisões, e ela escolhe o grupo pela "última revisão do `uuid` do pai". Ela passa a usar a busca tipada (D2): só associa a um grupo de movimentação/transformação as revisões que `reconstroiRevisoes` já marcou como caronas, e nunca uma revisão própria.

Na aplicação (grupo 6) a associação foi feita de outro modo, mais simples: o arquivo só grava revisões principais, então toda revisão lida é própria por definição. `reconstroiRevisoes` liga ela mesma os grupos (a carona à raiz da movimentação/transformação, como na sessão; o descendente da inclusão à revisão do pai, como já fazia a exclusão, em `ligaAoPaiNoGrupo`), e `aplicaRevisoes` só chama `identificarRevisaoElementoPai` para as revisões que não vieram do arquivo (`actionType` diferente de `APLICAR_REVISOES`, o caminho antigo de `Proposicao.revisoes` do host). Sem isso, a movimentação própria do inciso dentro do artigo movido virava carona ao reabrir, e recusá-la dava resultado diferente da sessão.

Achados na aplicação (grupo 6):

- O tipo anterior dos descendentes de parágrafo transformado (TAB em parágrafo com incisos) era reconstruído como `movido`, porque a escala de nível da abertura não tinha o parágrafo (anterior a esta change). A escala passou a ser uma só, em `revisaoUtil.ts` (`nivelComoPai`, `tipoDeslocado`, `tipoDoDescendenteDeslocado`), usada na abertura, na linha excluída (D11) e na recusa.
- Na recusa da transformação, o descendente sem carona (incluído depois da transformação, ou cuja exclusão foi recusada no documento reaberto) mantinha o tipo atual: a alínea incluída no parágrafo transformado continuava alínea dentro do parágrafo restaurado. `montaGrupoParaReincluir` passa a deduzir o tipo pelo deslocamento da raiz quando não há carona, e o reapontamento (D4) atualiza o tipo e o rótulo do `apos` quando diferem do dispositivo vivo (o arquivo grava o estado anterior pelo tipo).

Limitações aceitas (decisão do usuário, sem mudança de formato), só na carona, que não tem aceitar/recusar:

- A operação `movido;<n>` da carona guarda, na sessão, a posição do descendente no momento em que o pai foi movido; ao reabrir, vale a posição atual. Com um irmão incluído, excluído ou movido, a marca do descendente diz "antes era Inciso III" no lugar de "Inciso II".
- O descendente excluído não tem carona ao reabrir; se a exclusão for recusada, ele volta sem a marca de carona dos irmãos.

Aceitar e recusar dão o mesmo resultado da sessão em todos os cenários (`reconstroiRevisoes.test.ts`, com o CLI real em `documentoArticulado.integration.ts`). Também anterior a esta change e fora dela: na sessão, o `lexmlId` de uma exclusão não acompanha uma inclusão posterior no mesmo pai (fica `inc2` quando o lugar já é o do `inc3`); a posição está certa, e o documento reaberto calcula o id certo.

### D10. Mapa de impacto

| Ponto | Arquivo | O que muda |
|---|---|---|
| Buscas por dispositivo | `revisaoUtil.ts` | variantes própria/caronas (D2) |
| Criação | `atualizaRevisao.ts` | D3; reapontamento D4 no fim |
| Associação ao grupo | `identificarRevisaoElementoPai` | não associa revisão própria de descendente a grupo de movimentação/transformação |
| Reconciliação | `reconciliarOperacoesRevisao` | sem mudança (a própria é principal) |
| Menu aceitar/recusar | `adicionarOpcoesAoMenu` | sem mudança (só principais) |
| Revisão no elemento | `associarRevisoesAosElementos` | própria primeiro, senão a carona mais interna (D1) |
| Aceitar individual | `aceitaRevisao.ts` | sem mudança para o pai (D6); conferir exclusão de descendente |
| Recusar individual | `rejeitaRevisao.ts` | D5 (pai); filho: só a revisão própria, sem `outrasRevisoes` do pai |
| Recriação na recusa e no desfazer | `undoRedoReducerUtil.ts` (`redodDispositivoExcluido`) | copia `tituloDispositivo` |
| Principal do grupo | `findRevisaoElementoPrincipal` | sobe também pelas revisões existentes (grupo aninhado) |
| Lote | `aceitaRevisao.ts`, `rejeitaRevisao.ts` | D8 (ordem e lista de pendentes) |
| Linha excluída | `rejeitaRevisao.ts`, `moveElemento*.ts`, `transformaTipoElemento.ts` | D11 (`uuid` novo e par remoção/inclusão) |
| Desfazer/refazer | `undo.ts`, `redo.ts`, `undoRedoReducerUtil.ts` | as revisões devolvidas pela recusa/aceitação desfeita voltam reapontadas (D4); o refazer remove as revisões **do evento** (pelo `id`), não todas as do `uuid` |
| Voltar ao lugar original | `processaEventosDeMoverOuTransformar` | carona comparada por lugar e tipo; descarte só das caronas do grupo; carona nunca vira principal (D3) |
| Exclusão aceita / inclusão recusada | `aceitaRevisao.ts`, `rejeitaRevisao.ts` | caronas do dispositivo somem junto (D3) |
| Paginação | `atualizaPaginacao.ts` | conferir a posição do excluído reposicionado; `reducer-paginacao.test.ts` rodado à parte |
| Guardas | `moveElementoAbaixo/Acima.ts` | D7; remoção sem mudança |
| Transformação | `transformaTipoElemento.ts` | D7 (excluído acompanha o nível) |
| Editor | `editor.component.ts` | linha excluída que acompanha o grupo (D5, D7); marca da revisão própria no descendente, retirada quando só sobra a carona (achado do E2E) |
| Contagem, navegação, paginação | `getQuantidadeRevisoes`, `navegaEntreDispositivosAlterados.ts`, `atualizaPaginacao.ts` | sem mudança esperada (só principais); cobertos por teste |
| Descrição e cor | `buildDescricaoRevisaoElemento`, `getTipoRevisaoElemento` | sem mudança (a própria descreve as próprias operações) |
| Diferenças | `exibirDiferencaDialog.ts` (`montaTextoDiff`) | usa a revisão do elemento, que passa a ser a própria |
| Remoção do movido | `removeElemento.ts` | `findRevisaoByElementoUuid2` → variante própria |
| Gravação | `revisaoArticulacao.ts` | D9 |
| Abertura | `reconstroiRevisoes.ts`, `aplicaRevisoes.ts` | D9 |

## Risks / Trade-offs

- [Consumidor esquecido continua usando "última revisão do `uuid`"] → D2 troca a função antiga por variantes nomeadas, e cada uso restante leva comentário; a grep dos usos entra como subtask.
- [O reapontamento por `uuid2` falha quando mover e transformar acontecem na mesma ação ou em sequência] → mover preserva `uuid2` e transformar preserva `uuid`: o passo D4 tenta os dois; teste específico de mover e depois transformar.
- [Recusa do pai com descendentes no estado atual quebra o desfazer da recusa] → o mecanismo de remoção e reinclusão é mantido (D5); os casos de desfazer a recusa de cada spec viram teste de reducer.
- [Linha excluída que acompanha o grupo fica duplicada ou no lugar errado no Quill] → D11 evita o caminho de mesmo `uuid`; coberta por teste de componente e por E2E (o reducer sozinho não prova a tela).
- [`uuid` novo do excluído quebra uma referência por `uuid`] → as referências conhecidas ao excluído usam a revisão (reapontada junto) ou o `uuid2` (mantido); a grep de `elementoAnteriorNaSequenciaDeLeitura` apontando para excluídos entra no grupo 3, e o encadeamento de excluídos vizinhos (`findRevisaoDeExclusaoComElementoAnteriorApontandoPara`) é coberto por teste.
- [Lote fica sensível à ordem] → D8 define a ordem e a lista de pendentes, e há teste de lote com filho alterado, excluído e com grupo aninhado.
- [Documento paginado: excluído reposicionado sem página, quebrando `atualizaPaginacao`] → o `lexmlId` do anterior na leitura é reapontado no D4 antes da paginação; `reducer-paginacao.test.ts` (fora da suíte padrão) entra explicitamente na verificação dos grupos 3 e 4, com um cenário de movimentação entre páginas com excluído.
- [Desfazer e refazer de sequências longas (mover, alterar filho, mover de novo, recusar, desfazer tudo, refazer tudo)] → teste de reducer que percorre a sequência inteira nos dois sentidos e compara articulação e revisões em cada passo.
- [Corrigir `findRevisaoElementoPrincipal` muda grupos que hoje "funcionam por acaso"] → a caracterização do grupo aninhado e a suíte de revisão rodam antes e depois; a mudança só afeta quando a revisão do pai já existia antes da ação.
- [Documento reaberto diverge da sessão] → teste de ida e volta comparando marcas, descrições e a recusa do pai, como em `reconstroiRevisoes.test.ts`.
- [Remover a guarda de mover com subordinado excluído expõe fluxos que nunca rodaram] → cenários de mover de novo e de transformar com excluído na spec e em teste, mais E2E.

## Migration Plan

Sem migração de dados: o formato não muda e as revisões de carona continuam reconstruídas ao abrir. Um arquivo gravado antes desta change não tem revisões próprias de descendentes de movido (elas se perdiam ao salvar), e abre como hoje.

## Open Questions

- Renumeração (`alteracaoRotulo`) de descendente de movido em norma alterada: a fixture tentada (MPV 1234/2024, inciso novo em parágrafo existente) não permitiu renumerar. A fixture certa sai de `demo/doc/teste_revisao_alteracao_rotulo.json` ou da montagem de `reducer-revisao-alteracao-rotulo.test.ts`; não muda o desenho.
