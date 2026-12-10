## Context

Ver proposal.md (Why). Situação atual do código (branch sobre a #1117):

- `RegrasAgrupadores.getAcoesPossiveis` não oferece `moverElementoAcimaAction`/`moverElementoAbaixoAction`; Alt+↑/↓ (`editor.component.ts#moverElemento`) despacha as ações de mover para qualquer linha, e no agrupador cai em `isAcaoPermitida` falso.
- `moveElementoAcima.ts`/`moveElementoAbaixo.ts` tratam o agrupador só como obstáculo do **artigo** que atravessa. Trocam o `uuid` da subárvore movida (`resetUuidTodaArvore`; o `uuid2` se mantém) e emitem `ElementoRemovido` (antigos) e `ElementoIncluido` (novos, com `referencia`) **pareados na mesma ordem**, mais `ElementoRenumerado`, `ElementoMarcado` e `ElementoSelecionado`.
- Numeração: `Articulacao` guarda a lista plana `_artigos`; `HierarquiaAgrupador.renumeraFilhos` renumera os agrupadores filhos e chama `renumeraArtigos`, e só roda quando `podeRenumerarFilhosAutomaticamente` (fora de alteração, ou pai "Novo"). Na articulação de um bloco de alteração, `renumeraFilhos`/`renumeraArtigos` são anulados (`desativaRotuloAutomaticoSeDispositivoAlteracao`): ali a numeração é a informada. `removeFilho`/`addFilhoOnPosition` só atualizam `_artigos` quando o filho é artigo.
- Desfazer/refazer têm o caminho especial `isUndoRedoInclusaoExclusaoAgrupador` (1º evento `ElementoIncluido`/`ElementoRemovido` com agrupador), que um lote de movimento de agrupador acionaria por engano; o caminho genérico (`remover`/`incluir`) recria dispositivos sem conhecer `_artigos`.
- Revisão (#1117, item 31 do `CLAUDE.md`): `atualizaRevisao` reconhece movimento pelo lote pareado (`isAcaoMoverOuTransformar`), dá à raiz a revisão própria `movido;<n>` e aos descendentes **caronas**; o reapontamento central faz as revisões dos vivos seguirem pelo `uuid2` e reposiciona a linha excluída que acompanha o pai. Recusar movimento (`rejeitaInclusao`) **remove** o dispositivo e o reinclui na origem (`montaGrupoParaReincluir`); para agrupador, `removeElemento` passa os filhos ao agrupador anterior e `rejeitaExclusao` reinclui por `agrupaElemento`, que puxa para dentro os artigos seguintes. Esse caminho não serve ao agrupador.
- Tentativa anterior (branch `tentativa-mover-capitulo`, `ebcad309`): regra de oferta, reducer de movimento, marcador de histórico e desvio de desfazer/refazer testados (25 casos; sem o desvio, o desfazer perdia dispositivos). A recusa dela segue o modelo anterior à #1117 (devolvia texto do conteúdo, amarrava adicionados) e é descartada.

## Goals / Non-Goals

**Goals:**
- Código novo alcançado só quando o dispositivo é agrupador; os ramos do artigo e dos demais não são editados.
- O agrupador entra no modelo da #1117 como mais uma raiz de movimentação, sem regra de revisão própria dele além da origem, da descrição e da recusa.

**Non-Goals:**
- Trocar agrupador com artigo solto ou com agrupador de outro tipo; mover agrupador para outro pai; mover vários agrupadores de uma vez.
- Mudar o formato do arquivo.

## Decisions

**1. Mesmas ações e atalhos, reducer próprio.** `moveElementoAcima`/`moveElementoAbaixo`, logo depois de localizar `atual`, desviam para `moveAgrupador(state, action, atual, 'acima' | 'abaixo')` quando o dispositivo é agrupador de artigo. Mantém menu, atalho e todo o pós-processamento central que já conhece `MOVER_ELEMENTO_*` (remissões, numeração irregular, revisão, paginação).
- Descartado: ações novas (`MOVER_AGRUPADOR_*`), que repetiriam a ligação em menu, atalho, `ACOES_ESTRUTURAIS`, paginação e revisão.
- Descartado: generalizar os reducers atuais, que mexeria no ramo crítico do artigo.

**2. Regra de oferta pura, uma só.** `getIrmaoAgrupadorParaMover(agrupador, sentido)` (`hierarquia/irmaoAgrupadorParaMover.ts`) devolve o vizinho imediato em `pai.filhos` se for do mesmo tipo, e `undefined` em qualquer outro caso. Vale também em bloco de alteração (diferente da tentativa anterior, que o excluía). `RegrasAgrupadores` oferece as ações só quando a função acha o irmão, e o reducer usa a mesma função como guarda.

**3. Rotina central do movimento** (`executaMovimentoAgrupador(agrupador, posicaoDestino, uuids?)`), usada pelo movimento, pelo desfazer/refazer e pela recusa:
1. guarda os `Elemento`s antigos da subárvore (para `ElementoRemovido`);
2. tira o agrupador do pai e o recoloca na posição de destino;
3. dá `uuid` novo a toda a subárvore (ou reaplica os do histórico), porque o editor só reposiciona linha quando o lote remove um uuid e inclui outro (a guarda do TAB, `uuidsIncluidosNoLote`, ignora a remoção de mesmo uuid);
4. refaz `_artigos` da articulação **do agrupador** (`getArticulacao`: a principal ou a do bloco) pela ordem da árvore;
5. chama `pai.renumeraFilhos()`, que no bloco de alteração respeita a regra do bloco sozinho (decisão 3a), e recalcula os ids do movido e dos irmãos deslocados;
6. emite `ElementoRemovido` (antigos) e `ElementoIncluido` (`buildListaDispositivos` do movido, com `referencia`) **pareados na mesma ordem e quantidade**, e `ElementoRenumerado` dos deslocados e dos seus descendentes.

Só o movido é removido e reincluído; o irmão fica no lugar no editor e é atualizado por `ElementoRenumerado` (trocar dois blocos adjacentes é tirar um e recolocá-lo do outro lado).

**3a. Bloco de alteração.** Nenhum ramo próprio: `renumeraFilhos` e `renumeraArtigos` já não renumeram na articulação do bloco (numeração informada) e só renumeram filhos de dispositivo "Novo" (`podeRenumerarFilhosAutomaticamente`). Os ids saem de `buildId`, que já considera o prefixo do bloco. Conferido por teste (rótulos mantidos, ids coerentes, `_artigos` da articulação do bloco na ordem da árvore).

**4. Desfazer/refazer por movimento inverso, com os uuids restaurados.** O `past` do movimento guarda só o marcador `StateType.AgrupadorMovido` (novo; `movimentoAgrupador` com posição antes/depois e uuids da subárvore antes/depois, na mesma ordem), que não vai para `ui.events`. `undo.ts`/`redo.ts` desviam pelo marcador **antes** de qualquer caminho especial: desfazer devolve o agrupador à posição de antes com os uuids de antes; refazer repete com os de depois. O resto do lote (ex.: `RevisaoRejeitada` da recusa) segue o caminho normal numa chamada recursiva, então o mesmo desvio serve à recusa e à recusa em lote. Assim os lotes mais antigos do histórico, que se referem aos dispositivos pelo `uuid`, continuam válidos. O lote desenhado ao desfazer/refazer é pareado como o do movimento, então `atualizaRevisao` o trata como movimentação (operação acumulada ou descartada ao voltar à origem).
- Descartado: deixar o caminho genérico desfazer (perde `_artigos` e cai no caminho de inclusão/exclusão de agrupador).
- Descartado: manter os uuids no movimento (o editor não reposicionaria as linhas).

**5. Revisão pelo mecanismo da #1117.** O lote pareado faz o agrupador ganhar a revisão própria `movido;<n>` e o conteúdo, caronas; o reapontamento central e a linha excluída que acompanha o pai já valem para pai agrupador (conferido por teste e pela matriz). Ajustes restritos a agrupador em `revisaoUtil.ts`:
- `movido;<n>` do agrupador é a ordem entre os irmãos **do mesmo tipo** (o número que tinha), não a posição entre todos os filhos (`getPosicaoOriginalDoAgrupador`);
- a descrição usa o rótulo com o nome do tipo (`rotuloDoAgrupadorPorNumero`: "CAPÍTULO II", "Seção I") fora de alteração; em alteração vale a posição original (invariante ab);
- a carona do **artigo** levado com o agrupador recebe o número que o artigo tinha (o cálculo de artigo usava o lugar atual do agrupador movido).

**5a. Recusar por caminho próprio** (`rejeitaMovimentoAgrupador.ts`), desviado no início de `rejeitarRevisao` quando a revisão é movimentação de agrupador:
1. calcula a origem (`getPosicaoDeOrigem`, com `origemAntesDeUuid2`, inclusive depois de movimentos acumulados) e devolve o agrupador com a rotina central (decisão 3), sem remover nem reincluir;
2. remove do estado a principal e as caronas do grupo; as revisões próprias do conteúdo ficam pendentes, e o reapontamento central as reaponta pelo `uuid2` e reposiciona as linhas excluídas;
3. grava no `past` o `RevisaoRejeitada` do grupo e o marcador do movimento, para o desfazer devolver as revisões (`processarRevisoesAceitasOuRejeitadas`) e o movimento.

Na recusa em lote (`aplicarEmLote`, da mais interna para a mais externa), as revisões próprias do conteúdo já foram tratadas antes da do agrupador, então o mesmo caminho serve. Aceitar (`aceitaRevisao`) só remove a principal e as caronas; não muda.

**6. Salvar e reabrir.** O formato não muda (`movido;<n>`). Ao reabrir (`reconstroiRevisoes`), um ramo restrito a agrupador calcula o lugar de origem pela ordem entre os irmãos do mesmo tipo; as revisões próprias do conteúdo são gravadas e reabertas pelo mecanismo da #1117. A recusa depois de reabrir passa pelo desvio da decisão 5a.

**7. Paginação.** O movimento passa por `atualizaPaginacao` como `MOVER_ELEMENTO_*`. Conferir com teste se o tratamento atual serve à subárvore de agrupador, inclusive atravessando páginas; se não, o ajuste fica num ramo de agrupador em `atualizaPaginacao.ts`.

## Risks / Trade-offs

- [Lote de movimento cair em caminho especial de agrupador no desfazer/refazer] → desvio pelo marcador antes dos existentes; testes de desfazer/refazer em cadeia, com edição anterior e dois movimentos seguidos.
- [`_artigos` fora de ordem, quebrando a numeração] → refeita pela árvore, na articulação do agrupador; teste compara `articulacao.artigos` com a ordem da árvore, também no bloco.
- [Recusa deixando artigo em outro capítulo] → recusa estrutural (5a), testada depois de movimentos acumulados, com conteúdo revisado e depois de reabrir.
- [Desfazer com uuids restaurados divergindo das revisões reapontadas] → as revisões seguem pelo `uuid2` no reapontamento central; a matriz de tela × modelo confere marcas e linhas a cada passo.
- [Tela divergindo do modelo (linha excluída sumindo ou duplicada, como no bug da #1117)] → matriz de sequências estendida ao agrupador e E2E.
- [Regressão no mover de artigo e nas revisões] → linha de base antes do código e comparação no fim (suítes de mover, histórico, agrupa, revisão, `reconstroiRevisoes*`, matriz da #1117 e E2E de mover e de revisão).
- [Documento grande: o movimento reinclui toda a subárvore no Quill] → mesmo custo de mover artigo com muitos dispositivos; operação pontual.
