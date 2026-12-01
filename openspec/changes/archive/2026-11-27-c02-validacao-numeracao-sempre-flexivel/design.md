# Design

## Context

O modo de validação de numeração (#1066) é lido de `LexmlEtaConfig.validacaoNumeracao` no começo de `novaProposicao`, `abrirDocumentoArticulado` e `alterarDadosBasicos`, repassado a `lerDocumentoArticulado` e registrado num estado de módulo (`validacaoNumeracao.ts`) em `inicializarEdicao`, só depois de a leitura dar certo. Três pontos consultam o modo:

```
  LexmlEtaConfig.validacaoNumeracao
          |
          v
  novaProposicao / abrir / alterarDadosBasicos --(opcoes)--> lerDocumentoArticulado
          |                                                      |
          v                                                      v
  inicializarEdicao: registraValidacaoNumeracao        [1] validarDocumentoArticulado
          |                                                (ids de hierarquia repetidos?)
          v
  estado de modulo (modoAtual)
     |               |                         |
     v               v                         v
  [2] validaNumeracao   [3] sincronizarNumeracaoIrregular   getDocumentoArticulado
      (descarta          (descarta 'repetida'               --(opcoes)--> criarDocumentoArticulado
       'repetida')        do alerta e da pendencia)                        --> [1]
```

A classificação dos grupos (`classificaGrupo`, `numeracaoRepetida.ts`) já não conhece o modo: calcula sempre a repetição, e só os consumidores [2] e [3] a descartam no rígido.

## Goals / Non-Goals

**Goals:**

- Os três pontos de decisão passam a se comportar sempre como no flexível, sem nenhum estado nem parâmetro de modo.
- Nenhuma mudança de comportamento para quem já usava o flexível.

**Non-Goals:**

- Mudar a classificação, as mensagens, a correção ou a ordem das pendências.
- Unificar as mensagens de número igual do bloco de alteração (decisão da exploração: manter as duas).
- Tratar a validação do XML pelo esquema em documentos com ids repetidos.

## Decisions

### Apagar o módulo de modo, e não fixá-lo em `'flexivel'`

`validacaoNumeracao.ts` sai inteiro: `normalizaValidacaoNumeracao`, `registraValidacaoNumeracao`, `getValidacaoNumeracao`, `isValidacaoNumeracaoFlexivel` e o tipo `ValidacaoNumeracao`. Nos pontos [2] e [3], a condição `flexivel`/`!isValidacaoNumeracaoFlexivel()` é removida e a repetição passa direto; em [1], `flexivel && nosHierarquia.has(valor)` vira `nosHierarquia.has(valor)`.

Alternativa considerada: manter o módulo com `modoAtual` fixo em `'flexivel'`. Rejeitada: deixaria um estado global e um ramo morto para testar, e a invariante "o modo é por documento, registrado depois da leitura" deixaria de ter sentido sem deixar de exigir cuidado.

### Remoção completa da API pública (BREAKING)

Saem `LexmlEtaConfig.validacaoNumeracao`, os tipos exportados `ValidacaoNumeracao` e `OpcoesValidacaoDocumento`, e o parâmetro `opcoes` de `validarDocumentoArticulado`, `criarDocumentoArticulado`, `serializarDocumentoArticulado` e dos três utilitários de arquivo. `lerDocumentoArticulado` fica com `{ verificarCasa?: boolean }`. A lista de tipos exportados conferida por `scripts/validate-package.mjs` perde `ValidacaoNumeracao`.

Alternativas consideradas: manter os tipos e o parâmetro como `@deprecated` e ignorados por uma versão, ou manter `OpcoesValidacaoDocumento` vazio para opções futuras. Rejeitadas na exploração: a issue pede a remoção, e o projeto já fez remoções assim com nota de coordenação (`lexmlEmendaConfig`, #1034). Em JavaScript nada quebra em execução; em TypeScript o host deixa de compilar enquanto passar o modo, o que torna a migração visível.

### `ParametrosEdicao` perde o modo

O campo `validacaoNumeracao` de `ParametrosEdicao`, as leituras da configuração em `novaProposicao`/`abrirDocumentoArticulado`/`alterarDadosBasicos`, o parâmetro de `abrirDocumentoLido` e o registro em `inicializarEdicao` saem. `lexml-eta-proposicao.component.ts#getDocumentoArticulado` deixa de passar `opcoes` a `criarDocumentoArticulado`.

### Testes: o flexível vira o único caminho

Os testes que só registravam `'flexivel'` perdem o registro e o `afterEach` de restauração; os que testavam o rígido (recusa ao abrir/salvar, ausência do erro de repetição, "lacuna no modo rígido") saem, ou, quando o cenário continua relevante (lacuna e fora de ordem sem configuração), passam a esperar o comportamento único. O teste de `documentoArticulado.test.ts` que espera a recusa de artigo repetido sem opção passa a esperar a aceitação; a recusa de ids que não são de hierarquia continua coberta.

## Risks / Trade-offs

- [Host em TypeScript deixa de compilar] → nota de coordenação no `CLAUDE.md` e em `docs/api-componente-lexml-eta.md`; a correção no host é só apagar a propriedade e o argumento.
- [Host que usava o padrão passa a abrir documentos com numeração repetida, e o arquivo salvo não valida pelo `xsd:ID`] → já aceito na #1066 para o flexível; a pendência "Existem dispositivos com numeração irregular." identifica esses arquivos, e o host não pode exigir a validação pelo esquema para eles.
- [Bloco de alteração passa a exibir duas mensagens na segunda ocorrência de número igual, e salvar deixa de falhar nesse caso] → comportamento já existente no flexível e coberto por teste; decisão explícita de manter.
- [Algum teste fora da numeração dependia do rígido sem declarar (por exemplo, documento de teste com ids repetidos que esperava recusa)] → rodar a suíte completa de unitários e a integração com o CLI real; os casos encontrados entram como ajuste de expectativa, não de código.

## Migration Plan

Sem migração de dados: arquivos salvos em qualquer modo continuam abrindo (o flexível aceita tudo o que o rígido aceitava). O host remove `validacaoNumeracao` da configuração e o argumento de opções dos utilitários de arquivo ao consumir a versão.
