# Proposal

## Why

O modo rígido de validação de numeração, que é o padrão, recusa ao abrir e ao salvar todo documento com dispositivos de numeração repetida, justamente o caso de documentos importados ou legados que o modo flexível (#1066) passou a tratar como pendência corrigível. Manter os dois modos obriga o host a escolher e repassar o modo em cada chamada e mantém, no editor, um estado global por documento e dois comportamentos para testar e documentar. A issue #1114 decide trabalhar sempre no modo flexível e remover a configuração.

## What Changes

- A numeração repetida passa a ser sempre aceita, avisada e corrigível, como no modo flexível de hoje: ao abrir, ao editar e ao salvar, os ids de hierarquia (dispositivo, `Caput`, `Pena` e alteração) podem se repetir, e os demais ids continuam únicos.
- O erro "Dispositivo com numeração repetida", o alerta e a pendência "Existem dispositivos com numeração irregular." passam a valer sempre para a repetição, como já valem para complemento, lacuna e numeração fora de ordem.
- Salvar um documento com ids de dispositivo repetidos deixa de falhar: o arquivo é gerado com os ids como estão (o XML convertido não valida pelo `xsd:ID`, decisão já aceita na #1066). Isso vale também para dois irmãos de bloco de alteração renumerados para o mesmo número, que hoje fazem o salvamento falhar.
- Em bloco de alteração, a segunda ocorrência de número igual passa a exibir, além de "O dispositivo tem número igual ao de outro dispositivo", o erro "Dispositivo com numeração repetida". As duas mensagens são mantidas, como no modo flexível de hoje.
- **BREAKING**: sai `LexmlEtaConfig.validacaoNumeracao`, os tipos exportados `ValidacaoNumeracao` e `OpcoesValidacaoDocumento` e o parâmetro `opcoes` de `validarDocumentoArticulado`, `criarDocumentoArticulado`, `serializarDocumentoArticulado`, `lerArquivoDocumentoArticulado`, `salvarArquivoDocumentoArticulado` e `abrirArquivoDocumentoArticulado`. `lerDocumentoArticulado` mantém só a opção `verificarCasa`. Em JavaScript, o argumento e a propriedade restantes são ignorados; em TypeScript, o host deixa de compilar enquanto os passar.
- **BREAKING** de comportamento para o host que não configurava nada (rígido): documentos com numeração repetida passam a abrir, com erro, alerta e pendência, em vez de serem recusados com `fatalError`.
- A demo perde o seletor de modo de validação de numeração.
- Fora do escopo: unificar as mensagens de número igual do bloco de alteração; validar o XML pelo esquema em documentos com ids repetidos.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `numeracao-repetida`: sai o requisito de modo de validação de numeração; a numeração repetida passa a ser sempre avaliada, e os requisitos deixam de distinguir os modos.
- `interface-lexml-eta`: a configuração da sessão deixa de ter o modo de validação de numeração.
- `abrir-documento-articulado`: a validação estrutural passa a aceitar sempre ids de hierarquia repetidos, inclusive no modelo da nova proposição e em "Alterar dados básicos".
- `salvar-documento-articulado`: o arquivo é sempre gerado com ids de dispositivo repetidos, e a pendência de numeração irregular passa a incluir sempre a repetição.
- `pendencias-proposicao`: o alerta de numeração irregular passa a incluir sempre a repetição.

## Impact

- **Código**:
  - `src/model/lexml/numeracao/validacaoNumeracao.ts` (removido);
  - `src/model/lexml/documento/documentoArticulado.ts` (validação estrutural sempre flexível, sem `OpcoesValidacaoDocumento`) e `src/util/arquivoDocumentoArticulado.ts` (sem `opcoes`);
  - `src/model/lexml/numeracao/numeracaoValidator.ts` e `src/redux/elemento/reducer/sincronizarNumeracaoRepetida.ts` (repetição sempre avaliada);
  - `src/components/lexml-eta.component.ts` e `lexml-eta-proposicao.component.ts` (sem leitura, registro e repasse do modo);
  - `src/model/lexmlEtaConfig.ts`, `src/index.ts` e `scripts/validate-package.mjs` (API pública);
  - `demo/components/demoview.ts` (seletor).
- **Testes**: os unitários e de componente deixam de registrar o modo, e os casos do modo rígido saem ou passam a esperar o comportamento flexível; os E2E de abertura com numeração repetida e irregular deixam de selecionar o modo na demo.
- **Documentação**: `docs/api-componente-lexml-eta.md` (seções 5.1, 5.2, 5.3 e 7 e as descrições de abrir e salvar) e `CLAUDE.md` (item 28).
- **Coordenação com o `lexeditweb-editor`**: parar de informar `validacaoNumeracao` na configuração e nos utilitários de arquivo; documentos com numeração repetida passam a abrir em qualquer configuração, e o arquivo salvo com eles não valida pelo esquema.
