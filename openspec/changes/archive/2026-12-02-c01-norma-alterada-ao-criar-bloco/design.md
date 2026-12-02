## Context

O preenchimento da norma alterada (`alteracoes.base`) por remissão reage a `ADICIONAR_REMISSAO_EXTERNA` (`adicionaRemissaoExterna.ts`, #266385). O bloco, porém, nasce em `adicionaElemento.ts` → `createByInferencia` → `createAlteracao`, sem norma, e se a remissão já existe não há nova ação que a preencha. O menu e o Enter chegam ao mesmo reducer (`ADICIONAR_ELEMENTO`).

Pontos lidos no código (ainda não reproduzidos em tela) que condicionam a solução:
- `coordenarDeteccaoExterna` gera um `refId` novo a cada detecção e o reducer só acrescenta ao registro, sem tirar a entrada anterior do mesmo trecho. `remissoesDoArtigo` conta as duas, porque o `textoRef` de ambas está no texto.
- No Enter com texto alterado, o editor despacha a atualização do texto e dispara a detecção assíncrona **antes** de `ADICIONAR_ELEMENTO`. Nesse instante o registro ainda reflete o texto anterior. No menu, o foco que sai do texto dispara a detecção (`onFocusoutEditor`), que pode não ter terminado.
- Desfazer a inclusão (`remover`, `undoRedoReducerUtil.ts`) tira a cabeça do bloco, mas conserva o objeto `alteracoes` (vazio, com a norma); `hasAlteracao()` fica falso. Refazer reutiliza esse objeto. Com texto alterado na mesma ação, `processarModificados` restaura a norma pelo elemento do evento.

## Goals / Non-Goals

**Goals:**
- Bloco criado com a norma quando o artigo já tem uma única remissão externa.
- Não preencher com uma norma que o registro desatualizado aponta.

**Non-Goals:**
- Mudar a regra de `hasIndicativoInicioAlteracao` (quando o Enter cria o bloco): decisão do usuário, fica para outra issue.
- Remover do registro as entradas repetidas ou órfãs: só a contagem muda.
- Preservar no desfazer as remissões criadas ao vivo (problema preexistente).
- Preencher a norma em blocos que já existem sem ela, ao abrir o documento ou ao incluir mais dispositivos no bloco.

## Decisions

### 1. Preencher em `adicionaElemento`, ao criar o bloco

Depois de criar `novo` e antes de montar os eventos, se a ação criou o bloco (o artigo não tinha alteração e passou a ter) e `base` está vazio, `base` recebe a URN da única remissão de `remissoesDoArtigo`. O texto da ação já foi aplicado nesse ponto, e os eventos de validação já saem sem o alerta. Não há `ElementoModificado` a mais, então não surge marca de revisão nem passo extra no histórico.

Alternativas: preencher em `createByInferencia` (não tem acesso ao registro); despachar outra ação no editor depois da criação (o alerta piscaria e o desfazer teria dois passos).

### 2. Contar trechos do texto, não entradas do registro

`remissoesDoArtigo` passa a fazer cada entrada ocupar uma ocorrência livre do seu `textoRef` no texto sem marcação, dos textos mais longos para os mais curtos e, no empate, da entrada mais recente para a mais antiga; entrada que não acha ocorrência livre não conta. Resolve a repetição e a citação completada depois ("Lei nº X" dentro de "Lei nº X, de …"). Entradas sem `textoRef` seguem valendo pelo `data-ref-id` no texto. Duas citações em trechos distintos continuam sendo duas.

`adicionaRemissaoExterna` usa a mesma contagem sobre o registro já com a remissão nova, que conta sempre (pode não ter `textoRef` ou não estar no texto), e vale o maior entre ela e `totalNoLote`, que já é o total da detecção do texto inteiro. A soma atual (anteriores + `totalNoLote`) conta em dobro o que foi redetectado.

Alternativa: limpar do registro as entradas antigas a cada detecção. Mexe no desenho dos links, na edição pelo popup e na gravação; fica fora.

### 3. Detecção em andamento adia o preenchimento

O editor guarda, por dispositivo, o texto da última detecção externa pedida e se ela foi concluída. Pedir de novo um texto já concluído não a reabre: o registro já reflete esse texto (caso do Enter depois de o link ser desenhado, que muda o HTML e não o texto). Concluem a detecção o resultado aplicado, o resultado vazio e o erro (sem ele, uma falha do linker impediria o preenchimento por remissão manual); não a concluem o resultado descartado por uma chamada mais nova (`null`) nem o descartado por mudança de texto. Ao criar o bloco por menu ou Enter, se a detecção do artigo não foi concluída, a ação leva `aguardarDeteccaoExterna: true` e o reducer não preenche; a detecção preenche ao criar a remissão, pelo caminho que já existe. No menu, se o texto da linha mudou e ainda não foi detectado, `flushEdicaoPendente` é chamado antes da ação, como o Enter já faz.

Alternativa: preencher sempre com o registro atual. Com uma norma já detectada e outra recém-digitada, gravaria a primeira sem alerta nem aviso, porque com duas remissões a divergência não é avaliada.

### 4. Aviso de divergência só com bloco

Depois de desfazer, o artigo conserva a norma num bloco vazio. `comAvisoNormaAlterada` passa a exigir que o artigo tenha bloco (`hasAlteracao()`), como o requisito do aviso já diz. Limpar a norma no desfazer faria o refazer perdê-la.

## Risks / Trade-offs

- **Detecção em andamento que não acha nada novo** (só remissão manual, texto alterado na hora) **ou descartada** (outra linha detectada logo em seguida): o bloco nasce sem norma e o alerta aparece; "Corrigir agora" preenche sem diálogo.
- **`remissoesDoArtigo` é compartilhada** com o "Corrigir agora" e com `atualizaReferenciaElemento`: a mudança corrige a mesma contagem nos dois; os testes existentes cobrem os casos de órfã, outro artigo e duas citações.
- **Desfazer reconstrói o registro a partir do texto:** depois de desfazer, recriar o bloco antes de nova detecção pode mostrar o alerta (preexistente).
- **Refazer depende de `alteracoes` conservado no desfazer:** teste próprio, com e sem mudança de texto na mesma ação.
