# Tasks

Cada grupo termina com a suíte de revisão (`test/redux/revisao/`, `test/model/documento/reconstroiRevisoes.test.ts`) passando e com pausa para validação do usuário. Os casos "HOJE:" de `reducer-revisao-filho-de-movido.caracterizacao.test.ts` são invertidos no grupo que trata deles, nunca apagados em silêncio.

## 1. Revisão própria e revisão de carona (base)

- [x] 1.1 Em `revisaoUtil.ts`, criar as buscas da revisão própria e das caronas de um dispositivo (D1, D2) e a escolha da revisão exibida no elemento (própria, senão a carona mais interna) em `associarRevisoesAosElementos`; verificar com testes unitários novos de `revisaoUtil` (dispositivo sem revisão, só carona, carona e própria, duas caronas)
- [x] 1.2 Corrigir `findRevisaoElementoPrincipal` para subir também pelas revisões já existentes (grupo aninhado, D1); verificar invertendo o caso "HOJE:" das alíneas perdidas e com teste de recusa do artigo com inciso movido que tem alíneas
- [x] 1.3 Copiar `tituloDispositivo` em `redodDispositivoExcluido` (D5); verificar invertendo o caso "HOJE:" do título perdido (recusa e desfazer a recusa) e com teste de desfazer a exclusão de artigo com título
- [x] 1.4 Revisar todos os usos de `findRevisaoByElementoUuid`, `findRevisoesByElementoUuid`, `findRevisaoByElementoUuid2` e afins (grep em `src/`), trocar pela variante certa ou comentar por que "qualquer revisão" vale; verificar que a suíte de revisão continua passando sem mudança de comportamento

## 2. Criação da revisão própria e reconciliação

- [x] 2.1 Em `atualizaRevisao.ts`, criar revisão própria para alteração de texto/título e alteração de rótulo em descendente que só tem carona (D3); verificar invertendo os casos "HOJE:" de alteração (artigo, parágrafo e transformação) e com o desfazer e a volta ao texto original removendo a operação
- [x] 2.2 Criar revisão própria para movimentação entre irmãos e para inclusão em descendente de movido/transformado, sem associá-las ao grupo (`identificarRevisaoElementoPai`); verificar invertendo os casos "HOJE:" de mover inciso e incluir inciso
- [x] 2.3 Exclusão de descendente: manter a carona do excluído junto da revisão própria de exclusão, e a regra de remoção impedida (#1106) passa a ignorar caronas (sem isso, nenhum descendente de transformado podia ser excluído); verificar invertendo o caso "HOJE:" de duas revisões no mesmo `uuid` para o novo invariante (uma própria e uma carona)
- [x] 2.4 Revisão própria anterior à movimentação do ancestral continua própria (D3); verificar invertendo o caso "HOJE:" de alterar antes de mover
- [x] 2.5 Voltar ao lugar original: carona comparada só por lugar e tipo, descarte só das caronas do grupo e nenhuma carona promovida a principal (D3); verificar invertendo o caso "HOJE:" da marca falsa de movido e com mover para baixo e para cima sem alterar (continua sem revisão)
- [x] 2.6 Montar o cenário de `alteracaoRotulo` de descendente de movido em norma alterada (Open Question do design) e cobri-lo com teste de reducer

## 3. Reapontamento e mover/transformar com subordinado revisado

- [x] 3.1 Passo único de reapontamento no fim de `atualizaRevisao` (D4: `uuid`, depois `uuid2`; `apos` das próprias e das caronas, `antes` só das próprias; exclusões pelo pai e pelo anterior na leitura); verificar com teste de mover duas vezes, mover e transformar, e desfazer/refazer cada um
- [x] 3.2 Linha excluída que acompanha o grupo (D11), produzida só pelo passo central sobre `ui.events` (fora do histórico): `uuid` novo para o excluído reposicionado, revisão de exclusão reapontada e par `ElementoRemovido`/`ElementoIncluido` de tela; conferir com grep as referências ao excluído por `uuid` (inclusive o encadeamento de excluídos vizinhos); verificar com teste de reducer (o par não aparece em `past`; desfazer e refazer nunca recriam o excluído como vivo) e com teste de componente do editor mostrando a linha excluída única e no lugar novo
- [x] 3.5 Paginação com excluído reposicionado: rodar `reducer-paginacao.test.ts` à parte (fora da suíte padrão) e acrescentar um cenário de artigo movido para outra página com inciso excluído; verificar que a página do excluído é a do artigo e que não há erro
- [x] 3.3 Retirar a guarda de subordinado excluído de `moveElementoAbaixo`/`Acima` usando 3.2 (D7); verificar invertendo os casos "HOJE:" de mover com inciso excluído
- [x] 3.4 Transformação com descendente excluído: o excluído acompanha o novo nível (D7); verificar invertendo o caso "HOJE:" do TAB e com recusa da exclusão e da transformação em seguida

## 4. Aceitar e recusar individualmente

- [x] 4.1 Aceitar a movimentação/transformação mantém as revisões próprias dos descendentes (D6); verificar invertendo o caso "HOJE:" de aceitar a movimentação
- [x] 4.2 Recusar a movimentação/transformação reinclui os descendentes no estado atual, com o tipo da carona numa transformação, redesenha os excluídos no lugar certo (D5, D11) e deixa de descartar as revisões dos descendentes (`outrasRevisoes`); verificar invertendo os casos "HOJE:" de recusar a movimentação (alteração, exclusão, reordenação) e com os cenários da spec de inclusão, transformação e inciso com alíneas
- [x] 4.3 Desfazer e refazer a recusa e a aceitação do pai com revisões próprias nos descendentes; o refazer passa a remover só as revisões do evento (pelo `id`), não todas as do `uuid` (`redo.ts`); verificar com testes de reducer dos cenários "Desfazer a recusa" e "Refazer a recusa" da spec e com uma sequência longa (mover, alterar filho, mover de novo, recusar; desfazer tudo e refazer tudo) comparando articulação e revisões em cada passo
- [x] 4.4 Aceitar e recusar a revisão própria do descendente sem afetar o pai, inclusive aceitar o filho e depois recusar o pai; exclusão aceita e inclusão recusada levam junto as caronas do dispositivo (D3); verificar com testes de reducer dos cenários da spec e invertendo o caso "HOJE:" da exclusão aceita ressuscitada

## 5. Aceitar e recusar todas

- [x] 5.1 Corrigir as revisões órfãs no lote, ordenar o lote (do mais interno para o mais externo) e fazer cada recusa ver só as revisões ainda pendentes (D8); verificar invertendo os casos "HOJE:" de lote e com teste de recusar todas com filho alterado, excluído e com grupo aninhado, e de desfazer o lote

## 6. Gravação e abertura

- [x] 6.1 Conferir em `montaRevisoesArticulacao` a gravação da revisão própria de descendente (ordem e estado anterior, D9); verificar invertendo os casos "HOJE:" de salvar
- [x] 6.2 Em `reconstroiRevisoes`/`aplicaRevisoes`, não criar carona para descendente com `adicionado` próprio e fazer `identificarRevisaoElementoPai` usar a busca tipada na abertura, sem associar revisão própria ao grupo (D9); verificar com testes de ida e volta em `reconstroiRevisoes.test.ts` (alteração, inclusão, exclusão e movimentação no filho; recusa do pai no documento reaberto) e o cenário de bloco de alteração da spec `abrir-documento-articulado`
- [x] 6.3 Rodar a integração com o CLI real (`npm run test:documento-articulado:xml`) com um cenário de revisão própria de descendente; verificar ida e volta pelo XML

## 7. Editor

- [x] 7.1 Conferir no editor a marca, o menu e a cor da revisão própria do descendente, e o redesenho da linha excluída ao mover e ao recusar o pai (D5, D7); verificar com teste de componente do `lexml-eta` (linha excluída única e no lugar certo)

## 8. E2E (Cypress)

- [x] 8.1 Spec em `cypress/e2e/revisao/` (seguindo `docs/guia-cypress.md`): mover artigo, alterar inciso, aceitar e recusar o inciso; recusar a movimentação com o inciso alterado e com o inciso excluído (linha excluída dentro do artigo restaurado); verificar com `npm run cy:run:local` só nessa spec. Se algum fluxo se mostrar inviável no Cypress, registrar a decisão aqui e cobri-lo por teste de componente

## 9. Fechamento

- [x] 9.1 `npm test` completo e lint só dos arquivos alterados; verificar ausência de falhas novas em relação à `develop`
- [x] 9.2 Registrar no `CLAUDE.md` as invariantes (uma revisão própria por dispositivo, carona derivada, reapontamento central, recusa com descendentes no estado atual) e validar com `openspec validate 2026-12-02-c01-revisao-propria-de-filho-de-movido --strict`
