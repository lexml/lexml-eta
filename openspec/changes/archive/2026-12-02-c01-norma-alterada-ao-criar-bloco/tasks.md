## 1. Contagem por trecho do texto

- [x] 1.1 Em `test/redux/elemento/reducer/adicionaRemissaoExterna.test.ts`, acrescentar: mesma citação detectada duas vezes preenche a norma; citação completada depois de detectada preenche com a mais recente; duas citações em trechos distintos da mesma norma, com `textoRef`, não preenchem. Verificar que os dois primeiros falham antes da 1.2.
- [x] 1.2 Implementar a contagem em `remissoesDoArtigo.ts` e usá-la em `adicionaRemissaoExterna.ts` (design, decisão 2). Verificar com o teste da 1.1 e com `autoFixNormaDivergente.test.ts`, `atualizaReferenciaElemento.test.ts` e `aberturaNormaAlterada.test.ts`.

## 2. Norma preenchida ao criar o bloco

- [x] 2.1 Criar `test/redux/elemento/reducer/normaAlteradaAoCriarBloco.test.ts`: menu e Enter com uma remissão automática, manual e com link no texto (norma preenchida e sem o alerta no `ElementoValidado`); 0 e 2 remissões, órfã e remissão de outro artigo (sem norma e com o alerta); `aguardarDeteccaoExterna` (não preenche, e a remissão criada depois preenche); desfazer e refazer, com e sem mudança de texto na ação; modo de revisão sem marca no artigo; novo dispositivo em bloco que já existe sem norma (não preenche). Verificar que os casos de preenchimento falham antes da 2.2.
- [x] 2.2 Preencher a norma em `adicionaElemento.ts` (design, decisão 1). Verificar com o teste da 2.1 e com `reducer-adiciona-dispositivo-alteracao.test.ts` e `penaBlocoAlteracao.test.ts`.

## 3. Detecção em andamento e aviso no editor

- [x] 3.1 Em `editor.component.ts`, registrar as detecções externas em andamento e levar `aguardarDeteccaoExterna` nas ações de Enter e de "Adicionar alteração de norma", disparando no menu a detecção de texto ainda não detectado (design, decisão 3). Verificar com teste em `test/components/editor/` (marca com detecção pendente; sem marca depois de concluída, com erro ou com `identificarRemissaoExterna: false`).
- [x] 3.2 Exigir bloco de alteração em `comAvisoNormaAlterada` (design, decisão 4). Verificar com teste em `test/components/editor/` (artigo com norma e sem bloco não recebe o aviso) e com `cypress/e2e/alteracao-norma/aviso-norma-divergente.cy.ts`.

## 4. E2E e registro

- [x] 4.1 Criar `cypress/e2e/alteracao-norma/norma-alterada-ao-criar-bloco.cy.ts` (viável: molde de `corrigir-agora-norma-nao-informada.cy.ts`, com o linker real e a norma lida do store): remissão já detectada e menu; remissão já detectada e Enter; texto recém-digitado e Enter; outra citação acrescentada e Enter (alerta permanece); sem remissão (alerta); desfazer e refazer. Verificar que os dois primeiros falham sem a 2.2.
- [x] 4.2 Rodar os specs de `cypress/e2e/alteracao-norma/` e `cypress/e2e/remissao-externa/`, um por vez, e o `npm test` completo, sem falhas novas.
- [x] 4.3 Registrar a #1112 em `docs/sessao/TODO.md` e as invariantes novas no item 16 do `CLAUDE.md`. Verificar com `openspec validate 2026-12-02-c01-norma-alterada-ao-criar-bloco --strict` sem erros.
