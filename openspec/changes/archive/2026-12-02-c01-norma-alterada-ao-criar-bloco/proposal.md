## Why

Ao adicionar uma alteração de norma num artigo cujo texto já tem a remissão externa para a norma, o editor ainda pede "É necessário informar a norma a ser alterada" (issue #1112). A norma só é preenchida quando a remissão é criada **depois** do bloco (#266385). Se a remissão já existia, porque o usuário saiu da linha e voltou, a criou manualmente ou abriu o documento com ela, o bloco nasce sem norma.

## What Changes

- Ao criar o bloco de alteração, pelo menu "Adicionar alteração de norma" ou por Enter, num artigo com exatamente uma remissão externa, a norma alterada já nasce com a URN dessa remissão, e o alerta não aparece.
- Sem remissão, ou com duas ou mais, nada muda: o alerta pede a norma.
- A contagem de remissões do artigo deixa de contar mais de uma vez o mesmo trecho do texto. Hoje, cada nova detecção do mesmo texto acrescenta outra entrada ao registro, e uma única citação passa a valer por duas.
- Se há uma detecção de remissões em andamento no artigo, a norma é preenchida quando ela terminar, como hoje.
- O aviso de norma divergente deixa de valer para artigo sem bloco de alteração (o bloco desfeito conserva a norma para o refazer).
- Não muda: a regra que decide quando o Enter cria o bloco (decisão do usuário), a abertura de documentos, o assistente de alteração e a norma já informada.

## Capabilities

### New Capabilities

(nenhuma)

### Modified Capabilities

- `bloco-alteracao-norma`: o requisito "Norma alterada preenchida pela única remissão externa do artigo" passa a cobrir a criação do bloco, e a contagem passa a ser por trecho do texto.

## Impact

- Reducers: `adicionaElemento.ts`, `adicionaRemissaoExterna.ts` e `remissoesDoArtigo.ts`, usado também pelo "Corrigir agora" (`autoFixElemento.ts`) e por `atualizaReferenciaElemento.ts`.
- Editor: `editor.component.ts` (criação do bloco com detecção em andamento e aviso de norma divergente).
- Testes: reducers em `test/redux/elemento/reducer/`, editor em `test/components/editor/` e E2E em `cypress/e2e/alteracao-norma/`.
