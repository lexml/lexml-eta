# Relatório: mover agrupador (#1083)

## 1. Linha de base (09/12/2026, branch `feat/1083-mover-agrupador` = `877205e3`, topo da #1117, sem código alterado)

### Unitários (`npm test` completo)

| Lote | Passando | Falhando |
|---|---|---|
| 1 | 426 | 0 |
| 2 | 513 | 1 |
| 3 | 347 | 0 |
| 4 | 681 | 0 |
| 5 | 767 | 0 |
| 6 | 524 | 0 |
| 7 | 629 | 0 |
| 8 | 344 | 0 |
| 9 | 365 | 0 |
| 10 | 922 | 0 |
| 11 | 555 | 0 |
| 12 | 106 | 0 |
| **Total (12 lotes, 340 arquivos)** | **6179** | **1** |

A falha do lote 2 é instável e anterior a esta change: `vocabularioCasaEditor.component.test.ts` ("SF: recusa a URN da Câmara sem alterar o documento em edição") compara dois salvamentos sem congelar o relógio, e a `dataUltimaModificacao` dos dois diferiu em 1 s (`15:34:12` × `15:34:13`). Rodado sozinho em seguida: 11 passando, 0 falhando. Na comparação final, uma falha só nesse teste e por esse motivo conta como o mesmo resultado.

### E2E (`cypress run --env envName=local`, headless)

| Spec | Testes | Passando | Falhando |
|---|---|---|---|
| remissao-interna/grupo-k-mover-dispositivo.cy.ts | 3 | 3 | 0 |
| remissao-interna/grupo-l-caput-undo.cy.ts | 6 | 6 | 0 |
| remissao-interna/grupo-m-paragrafo-unico-undo.cy.ts | 3 | 3 | 0 |
| agrupador/agrupador-depois-do-artigo.cy.ts | 6 | 6 | 0 |
| agrupador/indicador-agrupador.cy.ts | 2 | 2 | 0 |
| agrupador/numeracao-apos-agrupador-vazio.cy.ts | 1 | 1 | 0 |
| revisao/abertura-revisao-alteracao-rotulo.cy.ts | 4 | 4 | 0 |
| revisao/abertura-revisao-bloco-alteracao.cy.ts | 8 | 8 | 0 |
| revisao/abertura-revisoes-hierarquia.cy.ts | 8 | 8 | 0 |
| revisao/botoes-navegacao-revisao.cy.ts | 2 | 2 | 0 |
| revisao/cores-revisao.cy.ts | 2 | 2 | 0 |
| revisao/desfazer-rejeicao-transformacao.cy.ts | 1 | 1 | 0 |
| revisao/navegacao-dispositivos-alterados.cy.ts | 2 | 2 | 0 |
| revisao/revisao-ementa.cy.ts | 2 | 2 | 0 |
| revisao/revisao-filho-de-movido.cy.ts | 5 | 5 | 0 |
| revisao/revisao-remocao-impedida.cy.ts | 2 | 2 | 0 |
| revisao/revisao-sincronizacao-remissao.cy.ts | 2 | 2 | 0 |
| revisao/revisao.cy.ts | 2 | 2 | 0 |
| **Total (18 specs)** | **61** | **61** | **0** |

## 2. Regra de oferta e menu (09/12/2026)

- `src/model/lexml/hierarquia/irmaoAgrupadorParaMover.ts` (novo, trazido da `tentativa-mover-capitulo`): `getIrmaoAgrupadorParaMover(agrupador, 'acima' | 'abaixo')` devolve o vizinho imediato em `pai.filhos` só se for do mesmo tipo. Diferença da tentativa: o agrupador de bloco de alteração não é mais excluído (troca com o irmão do mesmo tipo dentro do bloco).
- `RegrasAgrupadores`: "Mover para baixo"/"Mover para cima" só quando a função encontra o irmão.
- Testes: `test/model/lexml/hierarquia/irmaoAgrupadorParaMover.test.ts` (9) e `test/model/lexml/regras/regrasAgrupadoresMover.test.ts` (7), com os casos de bloco de alteração invertidos (agora oferecem o mover dentro do bloco).
- Regressão: `test/redux/agrupa/` + os 2 novos (18 arquivos, 291 passando) e `test/model/lexml/regras/`, ações de existência na norma, edição em bloco carregado, revisão em bloco de alteração e renumeração de existente (7 arquivos, 70 passando), sem falhas. ESLint e Prettier sem apontamentos nos arquivos alterados.
- Estado intermediário: até o grupo 3, a opção aparece no menu, mas o reducer ainda passa o agrupador pelo ramo do artigo. Não usar no navegador antes do grupo 3.

## 3. Movimento e desfazer/refazer, fora de revisão (09/12/2026)

- `src/redux/elemento/reducer/moveAgrupador.ts` (novo, do código da tentativa anterior, sem a guarda de subordinado excluído em revisão e sem os campos da recusa antiga):
  - `executaMovimentoAgrupador` troca o agrupador com o irmão no pai, dá uuid novo à subárvore (ou reaplica os do histórico), refaz a lista de artigos da articulação **do agrupador** (a principal ou a do bloco), renumera (`pai.renumeraFilhos`, que respeita sozinho a numeração informada do bloco) e recalcula os ids do movido e do irmão;
  - eventos: `ElementoRemovido` e `ElementoIncluido` pareados (mesma ordem e quantidade), com `referencia`, `ElementoRenumerado` do irmão, `ElementoMarcado`/`ElementoSelecionado` do agrupador;
  - o `past` guarda só o marcador `AgrupadorMovido`, que não vai para o editor.
- `moveElementoAcima.ts`/`moveElementoAbaixo.ts`: só o desvio para agrupador de artigo logo depois de localizar o dispositivo.
- `undo.ts`/`redo.ts`: desvio pelo marcador antes de qualquer caminho especial; o resto do lote segue o caminho normal.
- `state.ts`: `StateType.AgrupadorMovido` e `MovimentoAgrupador`.
- Testes:
  - `test/redux/mover/reducer-mover-agrupador.test.ts` (27): os 25 da tentativa anterior (exemplo da issue, para baixo, três capítulos, artigo solto, título aninhado, seções, ids e lista de artigos, eventos, remissões a artigo e a capítulo e de dentro do capítulo, `uuid2` dos comentários, numeração irregular, desfazer/refazer em cadeia, mover artigo como antes) e 2 novos de capítulo com artigo de alteração (o bloco acompanha; desfazer);
  - `test/redux/mover/reducer-mover-agrupador-alteracao.test.ts` (8, MPV 1.089, Capítulos III e V citados no art. 2º): rótulos e ids informados mantidos, lista de artigos do bloco na ordem da árvore, texto fora do bloco intacto, mover para baixo equivalente, eventos pareados, sem irmão não muda, desfazer e refazer.
- Prova: com o desvio do `undo.ts` desligado de propósito, 7 dos casos de desfazer falham (nos dois arquivos); arquivo restaurado em seguida.
- Regressão: `test/redux/mover/` (3 arquivos, todos passando, incluindo `reducer-mover-artigo-com-alteracao`), e `historico/` + `agrupa/` + `remissao/` + `revisao/` (80 arquivos, 1766 passando, 0 falhando). ESLint e Prettier sem apontamentos nos arquivos alterados.
- Não coberto por teste: a renumeração automática de filhos de agrupador "Novo" no bloco (é comportamento existente de `renumeraFilhos`, que o movimento só chama); o documento da MPV 1.089 não tem agrupador novo com dois filhos do mesmo tipo.
- Ainda não verificado: modo de revisão (grupo 4) e paginação (grupo 5).

## 4. Modo de revisão (09/12/2026)

Primeira execução da suíte nova, sem código de revisão: 13 passando e 16 falhando (descrição, posição de origem e recusa). A marca só no capítulo, as caronas do conteúdo e as revisões próprias dos artigos já funcionavam pelo modelo da #1117, sem ajuste.

Código:
- `revisaoUtil.ts`, ramos só de agrupador:
  - `movido;<n>` do agrupador é a ordem entre os irmãos do mesmo tipo (`getPosicaoOriginalDoAgrupador`);
  - descrição com o rótulo do tipo fora de alteração (`rotuloDoAgrupadorPorNumero`: "CAPÍTULO II", "Seção I"); em bloco de alteração continua "posição original <n>";
  - `aplicarEmLote` desempata pela profundidade na árvore quando um dos dois é agrupador (`desempateDeAgrupador`): o `nivel` do elemento é o recuo da linha, 0 para capítulo e artigo, e a recusa do capítulo vinha antes das revisões do conteúdo; o excluído conta pelo pai registrado na revisão.
- `revisaoUtil.ts`, `localizaPaiDeOrigem`: no 1º nível de bloco de alteração, o pai "Articulacao" passa a ser a articulação do bloco (achada pelo `uuid2Alteracao`/`uuidAlteracao` do hospedeiro), não a principal. Sem isso, a origem do capítulo movido dentro do bloco era calculada contra os artigos do texto principal. **Afeta também o artigo movido no 1º nível de bloco**, que antes acertava por coincidência (o índice no pai era o mesmo nas duas listas); as suítes de revisão, de documento e a matriz da #1117 seguem passando.
- `rejeitaMovimentoAgrupador.ts` (novo) e desvio de uma linha em `rejeitarRevisao`: a recusa devolve o agrupador à origem pela rotina do movimento (sem remover e reincluir), volta o nome do agrupador quando a revisão também tem `alterado`, remove a principal e as caronas, e deixa as revisões próprias do conteúdo para o reapontamento central. O `past` guarda `RevisaoRejeitada`, a modificação do nome e o marcador do movimento.
- `redo.ts`/`moveAgrupador.ts` (`retiraInclusoesDesfeitasPeloMovimento`): no refazer de um lote com movimento de agrupador, a linha que o resto do lote reinclui e o movimento retira não vai à tela (achado pela matriz: depois de refazer o "recusar todas" sobrava a linha do artigo cuja exclusão tinha sido recusada).
- `reconstroiRevisoes.ts`: ramo de agrupador na origem da movimentação (ordem entre os irmãos do mesmo tipo).

Testes:
- `test/redux/revisao/reducer-revisao-mover-agrupador.test.ts` (31): marca, descrição e origem (inclusive artigo solto, seção, dois movimentos), revisões próprias do conteúdo (alterar, excluir antes e depois, incluir, recusar a própria), aceitar e recusar (com artigo alterado, excluído, incluído, movido entre irmãos, nome do capítulo alterado, dois movimentos, último capítulo, desfazer e refazer a recusa), aceitar e recusar todas (com excluído, desfazer e refazer).
- `test/redux/revisao/reducer-revisao-mover-agrupador-alteracao.test.ts` (5, MPV 1.089): marca e "posição original 2", recusar, desfazer e refazer a recusa, aceitar, recusar todas.
- `test/redux/revisao/revisao-operacoes.test.ts`: o exemplo de "posição original" trocou de Capítulo para Pena, e um caso novo do rótulo de agrupador.
- `test/model/documento/reconstroiRevisoes-mover-agrupador.test.ts` (25, ida e volta na MPV 905 com 5 cenários: para cima, para baixo duas vezes, artigo solto antes dos capítulos, artigo alterado, artigo excluído). Prova: sem o ramo de agrupador em `reconstroiRevisoes`, 2 casos do cenário com artigo solto falham.
- Matriz de tela × modelo: `revisaoMatrizFilhoDeMovido.ts` passou a aceitar o cenário (documento, ids, tipos); a invariante E confere a ancestralidade no modelo (o recuo de capítulo e artigo é o mesmo) e a D considera todos os dispositivos (o omissis do bloco de alteração também leva carona). Arquivos novos `revisaoMatrizMoverAgrupador.ts` (MPV 905 reduzida a 3 capítulos com 2 artigos cada) e `revisaoMatrizMoverAgrupador-{exclusao,alteracao}.component.test.ts` (6 sequências, 65 s os dois).

Regressão: `test/redux/revisao/` + `mover/` + `historico/` + `agrupa/` (54 arquivos, 1517 passando); `reconstroiRevisoes*`, `revisaoArticulacao*`, `lerRevisoesArticulacao` (9 arquivos, 329 passando); matriz da #1117 e `linhaExcluidaAcompanhaPai` (6 arquivos, 35 passando); suítes do agrupador depois do último ajuste (7 arquivos, 150 passando). Nenhuma falha. ESLint e Prettier sem apontamentos nos arquivos alterados.

## 5. Paginação (10/12/2026)

- Teste novo `test/redux/paginacao/reducer-paginacao-mover-agrupador.test.ts` (4 casos, PLP 68/2024, cuja página 0 vai até o fim do Título IV do Livro I, a 1 começa no Título V e a 2 no meio do Título VIII): capítulos na mesma página; Títulos IV e V em páginas vizinhas; Título VIII partido entre duas páginas; em revisão, mover entre páginas com artigo excluído, recusar e desfazer a recusa. A cada passo: as páginas, em sequência, são a ordem de leitura (cada dispositivo numa página só) e os ids de cada página seguem os dispositivos (em revisão, com um id a mais por excluído).
- Primeira execução: o movimento já ficava certo nas páginas, mas o desfazer e a recusa duplicavam o agrupador e o conteúdo (até 675 dispositivos a mais). Causa: `incluiDispositivosNaPaginacao` só tira o dispositivo da página de origem nas ações de mover; no desfazer e na recusa, a remoção vem com o uuid de antes, e o objeto nas páginas já tinha o uuid restaurado. Correção em `atualizaPaginacao.ts`: nas demais ações, o dispositivo incluído que já está numa página (o mesmo objeto) sai de lá antes de ser reinserido. Para dispositivo novo, nada muda.
- O arquivo leva 70 s sozinho (a PLP 68 é grande); seguindo o precedente do `reducer-paginacao.test.ts` (140 s), entrou nas duas listas de exclusão da suíte padrão (`web-test-runner.config.mjs` e `scripts/rodar-testes-em-lotes.mjs`) e roda à parte, com `testsFinishTimeout` maior.
- Regressão: `reducer-paginacao.test.ts` e `paginacaoPena.test.ts` (configuração longa, 17 passando). ESLint e Prettier sem apontamentos nos arquivos alterados (os dois arquivos de configuração já tinham avisos do Prettier no `HEAD`).

## 6. E2E (10/12/2026)

Fixture para os dois specs: `demo/doc/plc_artigos_agrupados.json`, a mesma do E2E do indicador de agrupador (arts. 1º a 3º soltos; TÍTULO I › CAPÍTULO I: arts. 4º a 7º; CAPÍTULO II: arts. 8º e 9º; o art. 6º tem bloco de alteração que cita um "Art. 1º").

- `cypress/e2e/agrupador/mover-agrupador.cy.ts` (3): o menu do Cap. I oferece só "Mover para baixo" e o do Cap. II só "Mover para cima"; mover o Cap. II para cima pelo menu (ordem e renumeração de capítulos e artigos na tela; o artigo citado no bloco de alteração mantém o "Art. 1º"), desfazer e refazer pelos botões; Alt+↓ no Cap. I por evento nativo (o atalho pôde ser coberto no E2E, sem precisar de teste de componente).
- `cypress/e2e/revisao/revisao-mover-agrupador.cy.ts` (3): em revisão, mover o Cap. I para baixo pelo menu; marca só no capítulo e aceitar; excluir um artigo do capítulo (Ctrl+D nativo), recusar o movimento (o capítulo volta e a linha excluída fica dentro dele, com a marca própria) e recusar a exclusão (volta ao original); salvar, reabrir e recusar no reaberto.
- Decisão: em vez de uma fixture gerada por `criarDocumentoArticulado` (`demo/doc/teste_revisao_mover_agrupador.json`, como previa a tarefa 6.2), o terceiro caso salva pela tela (capturando o arquivo de `URL.createObjectURL`, como em `titulo-dispositivo.cy.ts`) e reabre por `#fileUpload`. Cobre o mesmo risco com a ida e volta real, sem arquivo novo no repositório.
- Ajustes do próprio teste durante a escrita (nenhum no app): linhas de bloco de alteração fora da comparação; rolar o capítulo para a área visível antes do clique nativo; esperar o histórico de texto do Quill esvaziar e clicar o desfazer com `click({ force: true })`.
- Prova: com o desvio de recusa do agrupador desligado de propósito, os 2 casos de recusa do spec de revisão falham; arquivo restaurado em seguida.
- ESLint e Prettier sem apontamentos nos dois specs.

## 7. Regressão e registro (10/12/2026)

### Unitários (`npm test` completo)

| | Linha de base (09/12) | Final (10/12) |
|---|---|---|
| Lotes | 12 | 12 |
| Passando | 6179 | 6299 |
| Falhando | 1 (instável, `vocabularioCasaEditor`, relógio) | 0 |

A diferença, 6299 − 6180 = 119, é exatamente a soma dos testes novos desta change: 9 + 7 (regra e menu), 27 + 8 (movimento), 31 + 5 + 1 (revisão e operações), 25 (ida e volta) e 6 (matriz). Os totais por lote mudaram porque os arquivos novos redistribuem os lotes. O teste instável da linha de base passou nesta execução.

Fora da suíte padrão (configuração longa): `reducer-paginacao.test.ts` e `reducer-paginacao-mover-agrupador.test.ts`, 17 passando, 0 falhando.

### E2E

| | Linha de base (09/12) | Final (10/12) |
|---|---|---|
| Specs | 18 | 20 (+ `agrupador/mover-agrupador`, `revisao/revisao-mover-agrupador`) |
| Testes | 61 passando | 67 passando (61 + 6 novos) |
| Falhando | 0 | 0 |

Mesmos resultados nos testes que já existiam.

### Registro

- `CLAUDE.md`: item 32 (desvio para agrupador nos reducers de mover, rotina central e lista de artigos refeita, marcador do histórico, revisão e recusa estrutural, desempate do lote, `localizaPaiDeOrigem` no bloco de alteração, paginação, testes e cuidados de E2E).
- `docs/sessao/TODO.md`: #1083 atualizada.
- `openspec validate 2026-12-09-c01-mover-agrupador --strict`: válida.
