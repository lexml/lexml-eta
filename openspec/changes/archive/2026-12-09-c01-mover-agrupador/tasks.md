## 1. Linha de base (antes de qualquer código)

- [x] 1.1 Rodar e registrar no `relatorio.md` desta change o resultado atual de: `npm test` completo; os E2E `cypress/e2e/remissao-interna/grupo-k-mover-dispositivo.cy.ts`, `grupo-l-caput-undo.cy.ts`, `grupo-m-paragrafo-unico-undo.cy.ts`, `cypress/e2e/agrupador/` e `cypress/e2e/revisao/`. Serve de comparação na tarefa 7 (mesmos resultados, inclusive falhas preexistentes). Verificar com o registro feito.

## 2. Regra de oferta e menu

- [x] 2.1 Trazer da `tentativa-mover-capitulo` a função pura do irmão agrupador do mesmo tipo (decisão 2 do design), agora valendo também em bloco de alteração, e o teste dela. Verificar com o teste unitário em `test/model/lexml/hierarquia/` cobrindo: sem irmão, irmão artigo, irmão de outro tipo, irmão do mesmo tipo nos dois sentidos, e agrupador de bloco de alteração.
- [x] 2.2 Oferecer "Mover para cima/baixo" em `RegrasAgrupadores` só quando a função da 2.1 encontra o irmão. Verificar com teste das ações possíveis (cenários do requisito "Opções de mover no menu do agrupador", inclusive bloco de alteração) e com os testes de menu de agrupador existentes (`test/redux/agrupa/`) passando sem alteração.

## 3. Movimento e desfazer/refazer (fora de revisão)

- [x] 3.1 Trazer e adaptar `moveAgrupador.ts` (rotina central, decisão 3, sem a guarda de subordinado excluído em revisão) e o desvio em `moveElementoAcima`/`moveElementoAbaixo` (decisão 1). Verificar com `test/redux/mover/reducer-mover-agrupador.test.ts`: exemplo da issue, mover para baixo, três capítulos, artigo solto, título aninhado com seções, incisos e parágrafos, seção que não sai do capítulo, capítulo com artigo de alteração, `articulacao.artigos` na ordem da árvore, eventos pareados, referência, renumerados e marcado; e os testes existentes de `test/redux/mover/` passando sem alteração.
- [x] 3.2 Cobrir o movimento dentro de bloco de alteração (decisão 3a): capítulos existentes na norma mantêm os rótulos informados, filhos de dispositivo "Novo" são renumerados, ids coerentes, lista de artigos da articulação do bloco na ordem da árvore, texto fora do bloco intacto. Verificar com casos novos na suíte da 3.1.
- [x] 3.3 Conferir o pós-processamento central: remissão a artigo e a agrupador renumerados (texto acompanha), comentário da articulação em artigo e no próprio agrupador movido (sequência continua), numeração irregular sem alerta indevido. Verificar com casos na suíte da 3.1.
- [x] 3.4 Trazer o marcador `AgrupadorMovido` e o desvio de desfazer/refazer (decisão 4), antes dos caminhos especiais de `undo.ts`/`redo.ts`. Verificar com casos de reducer: desfazer e refazer (ordem, numeração, ids e uuids), várias vezes, edição anterior ao movimento, dois movimentos seguidos, e no bloco de alteração; e `test/redux/historico/` e `test/redux/agrupa/` passando sem alteração.

## 4. Modo de revisão

- [x] 4.1 Ajustes de revisão restritos a agrupador em `revisaoUtil.ts` (decisão 5: posição original pela ordem entre os do mesmo tipo, descrição com o rótulo do tipo fora de alteração, número que o artigo levado tinha) e conferência da marca. Verificar com `test/redux/revisao/reducer-revisao-mover-agrupador.test.ts`: marca só no capítulo e caronas no conteúdo, irmão sem marca, contagem um, descrição, volta à origem sem marca, desfazer e refazer em revisão, bloco de alteração com "posição original".
- [x] 4.2 Conferir as revisões próprias do conteúdo do agrupador movido (requisito "Revisões próprias do conteúdo do agrupador movido"): alterar, excluir, incluir e mover artigo do capítulo, antes e depois do movimento, mover com artigo excluído, recusar a revisão própria; ajustar só o que for restrito a agrupador. Verificar com casos na suíte da 4.1.
- [x] 4.3 Criar o desvio de recusa de agrupador movido (decisão 5a) e conferir o aceitar. Verificar na suíte da 4.1 com os cenários dos requisitos "Aceitar e recusar o movimento de agrupador" e "Aceitar e recusar todas com agrupador movido" (inclusive movimentos acumulados, conteúdo alterado, excluído e incluído, desfazer e refazer a recusa, bloco de alteração), e as suítes de `test/redux/revisao/` passando sem alteração.
- [x] 4.4 Conferir salvar e reabrir (decisão 6), com ramo de agrupador em `reconstroiRevisoes.ts`. Verificar com teste de ida e volta sobre `reconstroiRevisoesIdaEVolta.ts` (marcas e descrições iguais depois de reabrir; recusar e aceitar no reaberto; artigo alterado no capítulo movido) e `reconstroiRevisoes*.test.ts`/`revisaoArticulacao*.test.ts` passando sem alteração.
- [x] 4.5 Estender a matriz de tela × modelo da #1117 ao agrupador (arquivo novo `revisaoMatrizMoverAgrupador-*.component.test.ts`, sobre `revisaoMatrizFilhoDeMovido.ts` ou base equivalente com documento de capítulos): mover capítulo, excluir e alterar artigo dele em várias ordens, mover de novo, desfazer, refazer, aceitar, recusar, aceitar e recusar todas, conferindo a cada passo linhas vivas, rótulos, excluídas, marcas e revisões. Verificar com as sequências passando, cada arquivo dentro do limite de 120 s.

## 5. Paginação

- [x] 5.1 Conferir o movimento de agrupador com a paginação ativa (decisão 7): na mesma página e com o bloco atravessando páginas, o desfazer e a recusa em revisão. Se precisar de ajuste, restringi-lo a um ramo de agrupador em `atualizaPaginacao.ts`. Verificar com teste novo em `test/redux/paginacao/` e os existentes passando sem alteração.

## 6. E2E

- [x] 6.1 Criar `cypress/e2e/agrupador/mover-agrupador.cy.ts`, com o documento do exemplo da issue (Cap. I com arts. 1º e 2º, Cap. II com art. 3º), seguindo `docs/guia-cypress.md` (marcar a linha com `getOpcoesDeMenuDoDispositivo` antes do menu): menu do Cap. I sem "Mover para cima" e com "Mover para baixo"; mover o Cap. II para cima pelo menu e conferir ordem e rótulos na tela; desfazer e refazer pelos botões; Alt+↓ no capítulo. Se o atalho não puder ser disparado de forma estável, registrar a decisão e cobri-lo por teste de componente. Verificar com o spec passando.
- [x] 6.2 Criar `cypress/e2e/revisao/revisao-mover-agrupador.cy.ts`: em revisão, mover o Cap. II para cima e conferir a marca só no capítulo (asserções no DOM das marcas, item 29 do `CLAUDE.md`); excluir um artigo do capítulo e conferir a linha excluída dentro dele; recusar a movimentação e conferir a ordem anterior com a linha excluída no lugar; aceitar num segundo cenário; reabrir uma fixture gerada por `criarDocumentoArticulado` (`demo/doc/teste_revisao_mover_agrupador.json`) e recusar. Verificar com o spec passando.

## 7. Regressão e registro

- [x] 7.1 Repetir a linha de base da 1.1 e comparar no `relatorio.md`: mesmos resultados nos testes que já existiam. Verificar com o registro da comparação.
- [x] 7.2 Registrar a #1083 em `docs/sessao/TODO.md` e acrescentar ao `CLAUDE.md` um item curto com o desvio para agrupador nos reducers de mover, a lista de artigos refeita na articulação do agrupador, o desfazer/refazer pelo marcador com restauração de uuids e a recusa estrutural do agrupador movido. Verificar com `openspec validate 2026-12-09-c01-mover-agrupador --strict` sem erros.
