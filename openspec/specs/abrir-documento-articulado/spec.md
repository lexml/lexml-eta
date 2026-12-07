# Abrir Documento Articulado

## Purpose

Abrir documento articulado é a leitura e reconstrução, no lexml-eta, de um documento em edição a partir de um arquivo `documento-articulado.json` — o contrato Jsonix LexML definido pela capability irmã `salvar-documento-articulado`. Valida estruturalmente a entrada antes de substituir o documento aberto no editor.

## Requirements

### Requirement: Preservação da URN recebida ao abrir
O sistema SHALL preservar integralmente a URN recebida ao interpretar o documento aberto, inclusive quando provisória.

#### Scenario: Abertura de documento com URN provisória
- **WHEN** um documento com URN terminando em `:9999;999999` é aberto
- **THEN** o documento carregado no editor mantém essa URN provisória, sem substituí-la por outro valor

#### Scenario: Abertura de documento com URN definitiva contendo evento
- **WHEN** um documento com URN definitiva contendo um fragmento de evento é aberto
- **THEN** o documento carregado no editor preserva a URN completa, incluindo o fragmento de evento

### Requirement: Recuperação completa da parte inicial
O sistema SHALL recuperar todo o conteúdo suportado da epígrafe e da ementa, e todos os parágrafos do preâmbulo — não apenas o primeiro item ou parágrafo.

#### Scenario: Preâmbulo com múltiplos parágrafos é recuperado integralmente
- **WHEN** um documento cujo preâmbulo tem mais de um parágrafo é aberto
- **THEN** todos os parágrafos do preâmbulo aparecem no documento carregado no editor, na mesma ordem do arquivo

### Requirement: Preservação literal do texto no caminho de abertura
Ao interpretar o texto de um documento aberto por este caminho, o sistema SHALL preservar caracteres literais (incluindo aspas retas), sem aplicar a normalização tipográfica usada na inicialização de um documento novo.

#### Scenario: Abertura preserva aspas retas
- **WHEN** o texto de um dispositivo no arquivo aberto contém aspas retas
- **THEN** o documento carregado no editor mantém as aspas retas, sem convertê-las em aspas curvas

### Requirement: Verificação do conversor antes de substituir o documento
O sistema SHALL interpretar o documento pelo conversor do ETA antes de permitir a substituição do estado do editor, rejeitando documentos que passam na validação estrutural mas que o conversor não consegue interpretar.

#### Scenario: Falha de interpretação da parte inicial ou da articulação
- **WHEN** um documento passa na validação estrutural mas contém uma combinação que o conversor do ETA não consegue interpretar
- **THEN** o sistema rejeita a abertura com um erro descritivo, sem alterar o documento em edição

### Requirement: Seletores de arquivo para abrir
O sistema SHALL usar o seletor nativo de abertura quando disponível no navegador, e um seletor de arquivo alternativo quando não estiver disponível; SHALL retornar `undefined` quando o usuário cancelar a operação, sem selecionar arquivo; e SHALL propagar qualquer erro de leitura ou de estrutura para a aplicação consumidora tratar.

#### Scenario: Navegador com File System Access API
- **WHEN** o navegador suporta `showOpenFilePicker`
- **THEN** o sistema abre o diálogo nativo de seleção de arquivo, restrito a arquivos `.json`

#### Scenario: Navegador sem seletor nativo
- **WHEN** o navegador não suporta `showOpenFilePicker`
- **THEN** o sistema usa um seletor de arquivo alternativo (input HTML de arquivo)

#### Scenario: Cancelamento da abertura
- **WHEN** o usuário cancela o diálogo de abertura sem selecionar um arquivo
- **THEN** a operação de abrir retorna `undefined`, sem lançar erro

#### Scenario: Falha de leitura ou de estrutura
- **WHEN** o arquivo selecionado não pode ser lido, ou falha na validação estrutural
- **THEN** o erro é propagado para a aplicação consumidora tratar

### Requirement: Rejeição do formato antigo com invólucro Proposicao
O sistema SHALL rejeitar arquivos no formato antigo, com invólucro `Proposicao`, usado pela demonstração antes desta entrega.

#### Scenario: Tentativa de abrir arquivo no formato antigo
- **WHEN** o usuário tenta abrir um arquivo salvo no formato antigo (invólucro `Proposicao`, sem a raiz Jsonix `LexML`)
- **THEN** o sistema rejeita a abertura com um erro descritivo, sem alterar o documento em edição

### Requirement: Reconstrução de remissões internas inválidas ao abrir
Ao abrir um documento, para cada identificador listado no grupo de remissões internas inválidas dos metadados do LexEdit, o sistema SHALL reconstruir no dispositivo de origem correspondente o mesmo estado inválido existente no momento em que a remissão foi salva — incluindo mensagem de erro associada ao dispositivo e alerta global —, tratando esse identificador como autoritativo mesmo que o destino textual do link volte a resolver para algum dispositivo existente no documento aberto.

#### Scenario: Abertura reconstrói mensagem e alerta de remissão inválida
- **WHEN** um documento salvo com uma remissão interna inválida é reaberto
- **THEN** o dispositivo de origem exibe a mesma mensagem de erro associada à remissão inválida, e o alerta global correspondente é exibido

#### Scenario: Identificador listado prevalece sobre destino textual reaproveitado
- **WHEN** um documento é reaberto e o identificador de uma remissão consta na lista de remissões internas inválidas, mas o texto do link aponta para um identificador de dispositivo que passou a existir novamente no documento (reaproveitado por um dispositivo diferente do original)
- **THEN** a remissão permanece reconstruída como inválida, sem ser tratada como um link válido para esse dispositivo diferente

#### Scenario: Documento sem metadados do LexEdit continua detectando remissões inválidas
- **WHEN** um documento sem o ponto de extensão de metadados do LexEdit é aberto e contém um link de remissão interna cujo destino não existe na articulação
- **THEN** o sistema ainda reconstrói o estado inválido correspondente, sem depender da lista de remissões internas inválidas

### Requirement: Recuperação das opções de impressão ao abrir
Ao abrir um documento, o sistema SHALL aplicar ao formulário de opções de impressão os valores do grupo `OpcoesImpressao` dos metadados do LexEdit. Cada atributo ausente, ou com valor fora do tipo esperado, SHALL assumir o valor padrão da aplicação (brasão impresso, cabeçalho vazio, espaço entre linhas normal e tamanho de letra 14), sem impedir a leitura dos demais atributos. `tamanhoFonte` SHALL aceitar qualquer inteiro positivo. O valor padrão SHALL ser o mesmo independentemente da aplicação consumidora e das opções de impressão padrão informadas por ela na inicialização.

#### Scenario: Documento com todas as opções de impressão
- **WHEN** o usuário abre um documento cujo grupo `OpcoesImpressao` tem `imprimirBrasao` falso, `textoCabecalho` "Gabinete do Senador", `tamanhoFonte` 18 e `reduzirEspacoEntreLinhas` verdadeiro
- **THEN** o formulário de opções de impressão exibe "Imprimir brasão" desmarcado, o cabeçalho "Gabinete do Senador", o tamanho de letra 18 e "Reduzir espaço entre linhas" marcado

#### Scenario: Documento com parte dos atributos
- **WHEN** o usuário abre um documento cujo grupo `OpcoesImpressao` contém somente `textoCabecalho` igual a "Liderança"
- **THEN** o formulário exibe o cabeçalho "Liderança" e os valores padrão nas demais opções

#### Scenario: Atributo com valor inválido
- **WHEN** o usuário abre um documento cujo grupo `OpcoesImpressao` tem `tamanhoFonte` igual a zero ou a um valor não numérico, e `imprimirBrasao` falso
- **THEN** o formulário exibe o tamanho de letra 14 e "Imprimir brasão" desmarcado

#### Scenario: Documento sem o grupo de opções de impressão
- **WHEN** o usuário abre um documento sem `MetadadoProprietario` ou sem o grupo `OpcoesImpressao`
- **THEN** o formulário exibe os valores padrão em todas as opções de impressão

#### Scenario: Salvar e reabrir preserva as opções
- **WHEN** o usuário altera as opções de impressão, salva o documento e abre o arquivo salvo
- **THEN** o formulário exibe as mesmas opções de impressão do momento em que o documento foi salvo

### Requirement: Recuperação do local e da data do fecho ao abrir
Ao abrir um documento, em qualquer modo (inclusive o anexo de parecer), o sistema SHALL aplicar ao campo "Data" a data do fecho registrada nos metadados do LexEdit. Data ausente, vazia ou fora do formato `AAAA-MM-DD` SHALL corresponder a "Não informar". O local registrado SHALL ser preservado para o próximo salvamento enquanto o destino não for alterado. O texto de `LocalDataFecho` não SHALL ser interpretado: os dados estruturados são a fonte, e o texto é gerado novamente ao salvar.

#### Scenario: Documento com data
- **WHEN** o usuário abre um documento cuja data do fecho é `2026-04-24`
- **THEN** o campo "Data" exibe 24/04/2026 como data informada

#### Scenario: Documento com data no modo anexo de parecer
- **WHEN** o usuário abre, no modo anexo de parecer, um documento cuja data do fecho é `2026-04-24`
- **THEN** o campo "Data" exibe 24/04/2026 como data informada

#### Scenario: Documento sem data ou com data vazia
- **WHEN** o usuário abre um documento sem o atributo de data, ou com ele vazio
- **THEN** o campo "Data" exibe a opção "Não informar" selecionada

#### Scenario: Documento com data inválida
- **WHEN** o usuário abre um documento cuja data do fecho é "24/04/2026"
- **THEN** o campo "Data" exibe a opção "Não informar" selecionada, sem impedir a abertura do documento

#### Scenario: Documento sem metadados do LexEdit
- **WHEN** o usuário abre um documento sem `MetadadoProprietario`, mesmo que contenha `LocalDataFecho`
- **THEN** o campo "Data" exibe "Não informar", e o local passa a ser derivado do destino

#### Scenario: Salvar e reabrir preserva o fecho
- **WHEN** o usuário salva um documento com data informada, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo registra o mesmo local, a mesma data e o mesmo texto de `LocalDataFecho` do primeiro

### Requirement: Recuperação da autoria de parlamentares ao abrir
Ao abrir um documento com autoria de tipo `Parlamentar` nos metadados do LexEdit, o sistema SHALL exibir na aba de autoria os parlamentares registrados, na ordem do arquivo, com os dados tal como gravados (sem consultar novamente a lista de parlamentares do host), e a opção de imprimir partido e UF registrada. Parlamentares sem identificação ou sem nome SHALL ser desconsiderados; atributo ausente ou inválido dos demais SHALL assumir o valor padrão do editor, e imprimir partido e UF ausente ou inválido SHALL assumir o valor padrão (marcado). Quando o documento não tiver autoria, tiver autoria de outro tipo ou não tiver nenhum parlamentar válido, SHALL valer a autoria padrão do editor. O texto de `AssinaturaTexto` não SHALL ser interpretado: os dados estruturados são a fonte, e o texto é gerado novamente ao salvar.

#### Scenario: Documento com dois parlamentares
- **WHEN** o usuário abre um documento cuja autoria registra Davi Alcolumbre e Soraya Thronicke, nessa ordem
- **THEN** a aba de autoria exibe os dois parlamentares nessa ordem, com o cargo do primeiro preenchido

#### Scenario: Impressão de partido e UF desmarcada
- **WHEN** o usuário abre um documento cuja autoria registra imprimir partido e UF como falso
- **THEN** a opção "Imprimir partido e UF para os signatários" aparece desmarcada

#### Scenario: Documento sem autoria
- **WHEN** o usuário abre um documento sem autoria nos metadados do LexEdit, mesmo que contenha `AssinaturaTexto`
- **THEN** a aba de autoria exibe a autoria padrão do editor

#### Scenario: Autoria de comissão
- **WHEN** o usuário abre um documento cuja autoria é de tipo `Comissão`
- **THEN** a aba de autoria exibe a autoria padrão do editor, sem impedir a abertura do documento

#### Scenario: Dados do arquivo prevalecem sobre a lista do host
- **WHEN** o usuário abre um documento cuja autoria registra para um parlamentar um partido diferente do informado na lista de parlamentares do host
- **THEN** a aba de autoria exibe o partido registrado no arquivo

#### Scenario: Salvar e reabrir preserva a autoria
- **WHEN** o usuário salva um documento com parlamentares, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo registra a mesma autoria e os mesmos `AssinaturaTexto` do primeiro

### Requirement: Reconstrução das revisões da hierarquia ao abrir
Ao abrir um documento com `RevisoesArticulacao` nos metadados do LexEdit, o sistema SHALL reconstruir as revisões da hierarquia e ativar o modo de revisão, exibindo as marcas de cada revisão nos dispositivos correspondentes, com o autor e a data registrados. As revisões do arquivo SHALL prevalecer sobre quaisquer revisões informadas pela aplicação consumidora. Documento sem revisões SHALL ser aberto sem modo de revisão e sem marcas.

#### Scenario: Marca de dispositivo adicionado
- **WHEN** o usuário abre um documento com uma revisão `adicionado` para o artigo 4
- **THEN** o artigo 4 é exibido com a marca de dispositivo adicionado, com o autor e a data da revisão, e o modo de revisão fica ativo

#### Scenario: Documento sem revisões
- **WHEN** o usuário abre um documento sem `RevisoesArticulacao`
- **THEN** o editor abre sem modo de revisão e sem marcas de revisão

#### Scenario: Revisões de documento anterior não são herdadas
- **WHEN** o usuário abre um documento com revisões e, em seguida, abre outro documento sem revisões
- **THEN** o segundo documento é exibido sem marcas de revisão

### Requirement: Reconstrução de dispositivos excluídos ao abrir
Ao abrir um documento com revisões `excluido`, o sistema SHALL exibir cada dispositivo excluído, com sua hierarquia, na posição indicada por seu identificador (`_<id-base>-exc<sequencial>`): depois do dispositivo que antecede o `<id-base>` e antes do dispositivo de identificador `<id-base>`, na ordem do sequencial.

#### Scenario: Excluídos consecutivos
- **WHEN** o usuário abre um documento com `art1`, `art2` e dois dispositivos excluídos, `_art2-exc1` e `_art2-exc2`
- **THEN** o editor exibe, nesta ordem, `art1`, o excluído `_art2-exc1`, o excluído `_art2-exc2` e `art2`

#### Scenario: Excluído com filhos
- **WHEN** o usuário abre um documento cujo artigo excluído tem parágrafo e incisos
- **THEN** o editor exibe o artigo excluído com o parágrafo e os incisos, na hierarquia e na ordem salvas

### Requirement: Reconstrução de bloco de alteração em dispositivo excluído ao abrir
Ao abrir um documento com revisão `excluido` cujo dispositivo contém `Alteracao`, o sistema SHALL exibir o dispositivo excluído com o bloco de alteração reconstruído, na hierarquia e na ordem salvas, associando os dispositivos do bloco à revisão do dispositivo excluído, de modo que exista uma única marca de revisão.

#### Scenario: Excluído com bloco de alteração
- **WHEN** o usuário abre um documento cujo artigo excluído altera uma norma e contém um artigo de alteração com parágrafo
- **THEN** o editor exibe o artigo excluído, o artigo e o parágrafo do bloco, com uma única marca de revisão e a contagem de revisões igual a um

#### Scenario: Rejeitar a exclusão restaura o bloco
- **WHEN** o usuário abre esse documento e rejeita a revisão de exclusão
- **THEN** o artigo volta à articulação com a norma alterada e o bloco de alteração completo

#### Scenario: Ida e volta
- **WHEN** o usuário exclui, em revisão, um artigo que altera norma, salva, abre o arquivo e salva novamente
- **THEN** o bloco de alteração do excluído é preservado nos dois arquivos

### Requirement: Reconstrução das operações de dispositivo movido com bloco de alteração
Ao abrir um documento com revisão `movido` ou `transformado` em dispositivo que contém bloco de alteração, o sistema SHALL reconstruir uma única revisão principal para a movimentação ou transformação, e os dispositivos do bloco SHALL ser associados a ela sem revisões principais próprias, exceto quando o arquivo registrar uma revisão do próprio dispositivo do bloco: nesse caso, essa revisão SHALL ser reconstruída como revisão própria do dispositivo, com marca e aceitar e recusar.

#### Scenario: Artigo movido reaberto
- **WHEN** o usuário abre um documento com uma revisão `movido;3` em um artigo que altera norma
- **THEN** o editor exibe uma única marca de revisão, e rejeitá-la devolve o artigo e o bloco à posição 3

#### Scenario: Artigo movido reaberto com dispositivo do bloco alterado
- **WHEN** o usuário abre um documento com uma revisão `movido;3` em um artigo que altera norma e uma revisão `alterado` num artigo do bloco de alteração dele
- **THEN** o editor exibe a marca de dispositivo movido no artigo e a marca própria de texto alterado no artigo do bloco, e a quantidade de revisões é dois

### Requirement: Reconstrução das operações de cada revisão
Ao abrir um documento, o sistema SHALL reconstruir, a partir do atributo `revisao` e do conteúdo filho de cada `RevisaoArticulacao`, as operações registradas (`adicionado`, `excluido`, `alterado`, `movido`, `transformado`, `alteracaoRotulo`), inclusive combinadas, de modo que as marcas exibidas descrevam todas as operações, com a mesma descrição da sessão de edição em que a revisão foi criada, e o conteúdo, o título, a posição, o tipo e o rótulo anteriores possam ser restaurados. Quando o filho de uma revisão `alterado` for um dispositivo, o sistema SHALL ler dele o texto anterior e o título anterior, e a ausência de `TituloDispositivo` nesse dispositivo SHALL significar que não havia título. Um parágrafo solto como filho SHALL ser aceito na leitura, com o título anterior igual ao atual. Operações desconhecidas SHALL ser ignoradas, sem impedir a leitura das demais.

#### Scenario: Revisão combinada
- **WHEN** o usuário abre um documento com uma revisão `movido;3,alterado` e o texto original como filho
- **THEN** o dispositivo é exibido com a marca da revisão, e rejeitá-la devolve o dispositivo à posição 3 com o texto original

#### Scenario: Descrição da marca da revisão combinada
- **WHEN** o usuário abre um documento com uma revisão `movido;3,alterado` em um artigo do texto da proposição
- **THEN** a marca descreve "Dispositivo movido (antes era "Artigo Art. 3º") e texto alterado", e não "Dispositivo adicionado"

#### Scenario: Operação desconhecida
- **WHEN** o usuário abre um documento com uma revisão cuja operação não é reconhecida, como `operacaoFutura;x`
- **THEN** o documento abre normalmente, sem erro, e as demais revisões são reconstruídas

#### Scenario: Texto alterado reaberto
- **WHEN** o usuário abre um documento com uma revisão `alterado` cujo filho é um dispositivo com o texto original, em um dispositivo que tem título igual ao do filho
- **THEN** a marca descreve que o texto foi alterado, e rejeitar a revisão restaura o texto e mantém o título

#### Scenario: Artigo alterado reaberto
- **WHEN** o usuário abre um documento com uma revisão `alterado` cujo filho é um artigo com o texto original no `Caput`
- **THEN** rejeitar a revisão restaura o texto original do artigo

#### Scenario: Título adicionado reaberto
- **WHEN** o usuário abre um documento com um dispositivo que tem título e uma revisão `alterado` cujo filho é um dispositivo sem `TituloDispositivo`
- **THEN** a marca descreve que o título foi alterado, e rejeitar a revisão remove o título do dispositivo

#### Scenario: Título alterado reaberto
- **WHEN** o usuário abre um documento com um dispositivo de título "Da finalidade" e uma revisão `alterado` cujo filho é um dispositivo com `TituloDispositivo` "Do objeto"
- **THEN** rejeitar a revisão restaura o título "Do objeto", e aceitá-la mantém "Da finalidade"

#### Scenario: Título removido reaberto
- **WHEN** o usuário abre um documento com um dispositivo sem título e uma revisão `alterado` cujo filho é um dispositivo com `TituloDispositivo` "Do objeto"
- **THEN** a marca descreve que o título foi alterado, e rejeitar a revisão devolve o título "Do objeto"

#### Scenario: Título e texto alterados reabertos
- **WHEN** o usuário abre um documento com uma revisão `alterado` cujo filho é um dispositivo com título anterior e texto anterior diferentes dos atuais
- **THEN** a marca descreve que texto e título foram alterados, e rejeitar a revisão restaura os dois

#### Scenario: Parágrafo solto aceito na leitura
- **WHEN** o usuário abre um documento com uma revisão `alterado` cujo filho é um parágrafo solto, em um dispositivo que tem título
- **THEN** a marca descreve que o texto foi alterado, e rejeitar a revisão restaura o texto e mantém o título atual

### Requirement: Revisões reabertas podem ser resolvidas
O sistema SHALL permitir aceitar e rejeitar, após abrir o documento, as revisões reconstruídas, com o mesmo resultado das revisões criadas na sessão de edição.

#### Scenario: Rejeitar uma exclusão
- **WHEN** o usuário abre um documento com um artigo excluído em revisão e rejeita a revisão
- **THEN** o artigo volta à articulação, na posição indicada pelo identificador do excluído

#### Scenario: Rejeitar uma adição
- **WHEN** o usuário abre um documento com um artigo adicionado em revisão e rejeita a revisão
- **THEN** o artigo é removido da articulação

#### Scenario: Aceitar uma alteração de texto
- **WHEN** o usuário abre um documento com uma revisão `alterado` e a aceita
- **THEN** o dispositivo mantém o texto revisado, sem marca de revisão

### Requirement: Recuperação do autor e da data das revisões
Ao abrir um documento, o sistema SHALL identificar o autor de cada revisão pelo registro `Usuarios`, usando `idUsuario`, `nome` e `sigla`, e SHALL exibir a data de cada revisão no horário local. Quando `refIdUsuario` não constar de `Usuarios`, o autor SHALL ter o próprio `refIdUsuario` como identificador e nome.

#### Scenario: Autor registrado
- **WHEN** o usuário abre um documento com uma revisão de `refIdUsuario` igual a `sf:fulano`, registrado em `Usuarios` com nome "Fulano de Tal"
- **THEN** a marca da revisão exibe "Fulano de Tal" como autor

#### Scenario: Autor não registrado
- **WHEN** o usuário abre um documento com uma revisão de `refIdUsuario` igual a `sf:fulano` e sem registro correspondente em `Usuarios`
- **THEN** a revisão é exibida com `sf:fulano` como autor, sem impedir a abertura

### Requirement: Tolerância a revisões inconsistentes
Ao abrir um documento, o sistema SHALL ignorar a revisão que referenciar, em `refIdDispositivo`, um dispositivo inexistente na articulação, ou cujo atributo `revisao` não tenha nenhuma operação reconhecida, sem impedir a abertura nem a reconstrução das demais revisões.

#### Scenario: Revisão de dispositivo inexistente
- **WHEN** o usuário abre um documento com uma revisão cujo `refIdDispositivo` não existe na articulação
- **THEN** o documento abre sem erro, e as demais revisões são exibidas

### Requirement: Ida e volta das revisões da hierarquia
Ao salvar um documento aberto com revisões da hierarquia, sem alterações, o sistema SHALL gerar um arquivo com as mesmas revisões, os mesmos identificadores de excluídos, os mesmos usuários e as mesmas pendências do arquivo aberto.

#### Scenario: Salvar o documento reaberto
- **WHEN** o usuário salva um documento com adição, exclusão, alteração, movimentação e transformação, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo registra as mesmas revisões, na mesma ordem, e os mesmos usuários e pendências do primeiro

### Requirement: Reconstrução da revisão de alteração de rótulo
Ao abrir um documento com uma revisão `alteracaoRotulo;<idOriginal>`, o sistema SHALL reconstruir o rótulo anterior a partir de `<idOriginal>`, usando o formato de rótulo do tipo do dispositivo e letras como sufixo de encaixe em alteração de norma (por exemplo, `art1_cpt_alt1_art4_par4-1` corresponde a "§ 4º-A"), de modo que a revisão possa ser aceita e rejeitada com o mesmo resultado de uma revisão criada na sessão de edição.

#### Scenario: Rejeitar a revisão reaberta
- **WHEN** o usuário abre um documento com um parágrafo `§ 4º-B` e a revisão `alteracaoRotulo;art1_cpt_alt1_art4_par4-1`, e rejeita a revisão
- **THEN** o parágrafo volta a `§ 4º-A`, com o identificador `art1_cpt_alt1_art4_par4-1`, e os identificadores dos seus descendentes acompanham

#### Scenario: Aceitar a revisão reaberta
- **WHEN** o usuário abre o mesmo documento e aceita a revisão
- **THEN** o parágrafo permanece `§ 4º-B` e deixa de ter marca

#### Scenario: Identificador original inválido
- **WHEN** o usuário abre um documento com `alteracaoRotulo` cujo argumento não corresponde a um identificador do tipo do dispositivo
- **THEN** o documento abre normalmente e a revisão é descartada, sem impedir a leitura das demais

### Requirement: Ida e volta da revisão de alteração de rótulo
O sistema SHALL preservar a operação `alteracaoRotulo`, com seu argumento, na sequência salvar, abrir e salvar de novo, inclusive combinada com outras operações.

#### Scenario: Salvar, abrir e salvar de novo
- **WHEN** o usuário salva um documento com a revisão `alteracaoRotulo;<idOriginal>,alterado`, abre o arquivo e salva de novo
- **THEN** o novo arquivo tem a mesma revisão, com os mesmos `revisao`, `refIdDispositivo`, usuário e conteúdo anterior

### Requirement: Reaplicação da situação dos dispositivos de alteração ao abrir
Ao abrir um documento, o sistema SHALL restaurar a situação "Existente" ou "Novo" dos dispositivos de bloco de alteração a partir de `lexedit:SituacaoNaNormaVigente`. Identificador que não corresponda a nenhum dispositivo do documento SHALL ser ignorado, sem erro. Sem o elemento, o comportamento SHALL ser o de hoje.

#### Scenario: Situação restaurada
- **WHEN** o usuário abre um arquivo em que um dispositivo de alteração consta em `refIdsDispositivosExistentes` e outro em `refIdsDispositivosNovos`
- **THEN** o primeiro é exibido como "Existente" e o segundo como "Novo"

#### Scenario: Identificador inexistente
- **WHEN** o arquivo lista um identificador sem dispositivo correspondente
- **THEN** o documento abre normalmente e o identificador é ignorado

#### Scenario: Arquivo sem o elemento
- **WHEN** o usuário abre um arquivo sem `lexedit:SituacaoNaNormaVigente`
- **THEN** o documento abre como antes, sem alterar a situação dos dispositivos

### Requirement: Destino aplicado ao abrir
Ao abrir um documento de tipo suportado, em qualquer modo (inclusive o anexo de parecer), o sistema SHALL manter como colegiado do documento o `lexedit:ColegiadoApreciador` registrado, sem exibi-lo em formulário editável. Sem o elemento, o documento SHALL receber o colegiado padrão (Plenário, da casa do editor). Atributo ausente ou inválido no elemento SHALL assumir o padrão, sem invalidar os demais. A regra do local do fecho SHALL ser mantida: o local lido do arquivo SHALL valer enquanto o colegiado do documento for o lido ao abrir. Em documento de tipo não suportado, o colegiado lido SHALL ser ignorado.

#### Scenario: Destino restaurado
- **WHEN** o usuário abre um arquivo com `ColegiadoApreciador` de `tipoColegiado="Comissão"` e uma `siglaComissao`
- **THEN** o documento mantém esse colegiado e o grava ao ser salvo

#### Scenario: Arquivo sem ColegiadoApreciador
- **WHEN** o usuário abre um arquivo que não contém `lexedit:ColegiadoApreciador` (inclusive um salvo antes desta versão)
- **THEN** o documento abre sem erro com o colegiado padrão (Plenário)
- **AND** ao salvar, o arquivo registra `lexedit:ColegiadoApreciador` com `tipoColegiado="Plenário"` e sem `siglaComissao`

#### Scenario: Local preservado com destino igual
- **WHEN** o usuário abre um arquivo com colegiado Plenário e local "Sala das Sessões" e salva
- **THEN** o local gravado continua "Sala das Sessões"

#### Scenario: Atributo inválido
- **WHEN** o arquivo traz `tipoColegiado` fora dos valores conhecidos
- **THEN** o atributo inválido assume o padrão e os demais atributos válidos são aplicados

#### Scenario: Destino ignorado em tipo não suportado
- **WHEN** o usuário abre um arquivo de tipo não suportado com `tipoColegiado="Comissão"`
- **THEN** o colegiado lido é ignorado e o documento fica sem colegiado

### Requirement: Recuperação da justificação ao abrir
Ao abrir um documento, o sistema SHALL carregar no editor da justificação o conteúdo de `ProjetoNorma/Justificacao/PartePrincipal`, refazendo o caminho inverso das adaptações feitas ao salvar: `span` com a classe `p` dentro de célula volta a ser parágrafo, a largura em `style` volta a ser a largura do editor, e a imagem dentro de parágrafo volta a ser imagem do editor. Exceção: a largura de tabela e de coluna não volta ao editor, porque o plugin de tabelas do editor não a guarda e a descarta ao carregar o texto; a largura de imagem volta. Documento sem `Justificacao` SHALL abrir com a justificação vazia. O alerta e a pendência de justificação SHALL refletir a justificação aberta.

#### Scenario: Documento com justificação
- **WHEN** o usuário abre um documento cuja justificação tem parágrafos formatados, uma lista, um link, uma tabela e uma imagem
- **THEN** o editor da justificação exibe esse conteúdo, com a mesma formatação, a mesma largura de imagem e as mesmas células mescladas
- **AND** a aba Avisos não exibe o alerta "Não foi informado um texto de justificação."

#### Scenario: Documento sem justificação
- **WHEN** o usuário abre um documento sem `Justificacao`, com uma justificação preenchida antes no editor
- **THEN** o editor da justificação fica vazio, e a aba Avisos exibe o alerta "Não foi informado um texto de justificação." quando a justificação for obrigatória

#### Scenario: Modo anexo de parecer
- **WHEN** o usuário abre, no modo anexo de parecer, um documento que contém `Justificacao`
- **THEN** a justificação do arquivo não é carregada

#### Scenario: Conteúdo fora do subconjunto gravado pelo editor
- **WHEN** o usuário abre um documento cuja justificação contém um elemento LexML que o editor não grava
- **THEN** o documento é aberto, e o texto desse elemento é preservado na justificação

#### Scenario: Salvar e reabrir preserva a justificação
- **WHEN** o usuário salva um documento com a justificação preenchida, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo tem a mesma `Justificacao` do primeiro

#### Scenario: Largura de tabela e de coluna ao abrir
- **WHEN** o usuário abre um documento cuja justificação tem uma tabela com largura de 80% e uma coluna de 40%
- **THEN** a tabela é exibida no editor sem essas larguras
- **AND** salvar o documento aberto grava a tabela sem `style` de largura na tabela e na coluna

### Requirement: Recuperação das notas de rodapé ao abrir
Ao abrir um documento, o sistema SHALL recriar no editor da justificação cada `NotaDeRodape` como nota de rodapé, no mesmo ponto do texto e com o mesmo texto e formatação. As notas SHALL ser numeradas pela ordem em que aparecem na justificação, sem usar nenhum número gravado no arquivo. A lista de notas de rodapé da aba "Notas" SHALL refletir as notas do documento aberto.

#### Scenario: Documento com notas de rodapé
- **WHEN** o usuário abre um documento cuja justificação tem duas notas de rodapé, a primeira com texto em negrito
- **THEN** o editor da justificação exibe as referências numeradas 1 e 2, na ordem do texto
- **AND** a nota 1 tem o texto com o negrito
- **AND** a aba "Notas" lista as duas notas

#### Scenario: Documento sem notas de rodapé
- **WHEN** o usuário abre um documento sem `NotaDeRodape` na justificação, depois de ter adicionado uma nota de rodapé no editor
- **THEN** o editor da justificação não exibe nenhuma nota, e a aba "Notas" informa que não há notas de rodapé

#### Scenario: Nota editada depois de abrir
- **WHEN** o usuário abre um documento com uma nota de rodapé e altera o texto dessa nota
- **THEN** salvar o documento grava o `NotaDeRodape` com o texto alterado, no mesmo ponto do texto

#### Scenario: Salvar e reabrir preserva as notas de rodapé
- **WHEN** o usuário salva um documento com notas de rodapé na justificação, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo tem a mesma `Justificacao` do primeiro, com os mesmos `NotaDeRodape`

### Requirement: Recuperação das revisões de texto ao abrir
Ao abrir um documento, o sistema SHALL recriar no editor da justificação cada `ins` e `del` como marca de revisão de texto, no mesmo ponto do texto e com o mesmo conteúdo, com o autor identificado pelo registro `Usuarios` e a data do `RevisaoTextual` correspondente no horário local. Marcas gravadas a partir da mesma revisão SHALL voltar agrupadas, para serem aceitas ou rejeitadas juntas. O contador de revisões, os botões de aceitar e rejeitar e o alerta de marcas de revisão SHALL refletir o documento aberto.

#### Scenario: Documento com marcas de revisão
- **WHEN** o usuário abre um documento cuja justificação tem um `ins` e um `del` com `RevisaoTextual` de `refIdUsuario` igual a `sf:fulano`, registrado em `Usuarios` com nome "Fulano de Tal", e data `2026-05-11T15:51:00-03:00`
- **THEN** o editor da justificação exibe o trecho incluído e o trecho excluído com as marcas de revisão
- **AND** a marca exibe "Fulano de Tal" como autor e a data no horário local
- **AND** o contador de revisões da justificação indica as duas marcas, e a aba Avisos exibe o alerta de marcas de revisão

#### Scenario: Revisão em mais de um trecho volta agrupada
- **WHEN** o usuário abre um documento com uma revisão de exclusão gravada em dois `del`, por atravessar um trecho em negrito, e rejeita essa revisão pela marca de um dos trechos
- **THEN** os dois trechos voltam ao texto sem marca

#### Scenario: Marcas reabertas podem ser resolvidas
- **WHEN** o usuário abre um documento com marcas de revisão de texto e aceita todas
- **THEN** o texto incluído fica sem marca, o texto excluído sai do texto, e salvar o documento não grava `ins`, `del`, `RevisoesTextuais` nem a pendência "Resolver marcas de revisão de texto."

#### Scenario: Autor não registrado
- **WHEN** o usuário abre um documento com um `RevisaoTextual` de `refIdUsuario` igual a `sf:fulano` sem registro correspondente em `Usuarios`
- **THEN** a marca é exibida com `sf:fulano` como autor, sem impedir a abertura

#### Scenario: Marca sem metadados de revisão
- **WHEN** o usuário abre um documento cuja justificação tem um `del` sem `RevisaoTextual` correspondente
- **THEN** o trecho excluído é exibido com a marca de revisão, com o autor "Anônimo" e a data e hora da abertura

#### Scenario: Salvar e reabrir preserva as revisões de texto
- **WHEN** o usuário salva um documento com marcas de revisão de texto na justificação, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo tem a mesma `Justificacao` e os mesmos `RevisoesTextuais` e `Usuarios` do primeiro

### Requirement: Abertura de documento de tipo não suportado
Ao abrir um documento cuja URN não seja de proposição suportada pelo editor (ver `vocabulario-urn`; por exemplo, uma medida provisória, de autoridade `federal`, ou uma norma), o sistema SHALL abrir o documento como tipo "não suportado": SHALL NOT exibir a edição do colegiado de destino nem a da autoria, SHALL ignorar os valores de destino e autoria do arquivo, e SHALL gravar ambos vazios ao salvar. A aba de avisos SHALL exibir uma mensagem de erro informando que esse tipo de documento não é completamente suportado pelo editor. O erro SHALL NOT impedir a edição do texto nem o salvamento.

#### Scenario: Formulários ausentes
- **WHEN** o usuário abre um documento de autoridade `federal`
- **THEN** a aba de destino, data, autoria e impressão não exibe os formulários de destino nem de autoria

#### Scenario: Aviso de documento não suportado
- **WHEN** o usuário abre um documento de autoridade `federal`
- **THEN** a aba de avisos exibe um erro informando que o tipo de documento não é completamente suportado

#### Scenario: Salvar documento de tipo não suportado
- **WHEN** o usuário edita o texto de um documento de tipo não suportado e o salva
- **THEN** o salvamento ocorre, o arquivo não contém destino nem autoria preenchidos, e `lexedit:Pendencias` traz a pendência de documento não suportado

#### Scenario: Norma de autoridade com casa
- **WHEN** o editor do Senado abre um documento de URN `senado.federal:resolucao`
- **THEN** o documento abre como tipo não suportado, sem os formulários de destino e de autoria

#### Scenario: Proposição inativa
- **WHEN** o editor do Senado abre um documento de URN `senado.federal:projeto.lei;pls`
- **THEN** o documento abre como tipo suportado, com os formulários de destino e de autoria

#### Scenario: Documento da casa oposta continua recusado
- **WHEN** o editor do Senado abre um documento de autoridade `camara.deputados`
- **THEN** a abertura é recusada com erro descritivo

### Requirement: Modo e referência aplicados ao abrir
Ao abrir um documento, o sistema SHALL aplicar o modo de anexo de parecer e a URN do documento referenciado lidos de `lexedit:Metadado`. Valores ausentes SHALL assumir o modo normal e a ausência de documento referenciado.

#### Scenario: Anexo de parecer lido do arquivo
- **WHEN** o usuário abre um arquivo com `anexoParecer="true"`
- **THEN** o editor abre no modo de anexo de parecer

#### Scenario: Documento referenciado lido do arquivo
- **WHEN** o usuário abre um arquivo com `urnDocumentoReferenciado`
- **THEN** o documento aberto mantém essa URN como documento referenciado

### Requirement: Recuperação da pena ao abrir
Ao abrir um documento, o sistema SHALL recuperar a pena de cada dispositivo que a tiver (inclusive o `Caput` e dispositivos de bloco de alteração) como último filho desse dispositivo, com o texto e o rótulo gravados. O separador do rótulo SHALL ser normalizado: o rótulo é o texto antes do separador (hífen, meia-risca, travessão ou o caractere de controle U+0096), sem espaços nas pontas, seguido de " –". A normalização SHALL NOT gerar revisão. Uma pena com mais de um parágrafo SHALL ter os parágrafos unidos num único texto.

#### Scenario: Abrir documento com pena
- **WHEN** o usuário abre um arquivo em que o `Paragrafo` `art2_par2` tem incisos e a `Pena` `art2_par2_pena`
- **THEN** o editor exibe a pena depois dos incisos do § 2º, com o rótulo e o texto gravados

#### Scenario: Rótulo com hífen
- **WHEN** o arquivo traz uma pena com o `Rotulo` "Pena -"
- **THEN** a pena é exibida com o rótulo "Pena –", e o próximo salvamento grava "Pena –"

#### Scenario: Rótulo fora da lista
- **WHEN** o arquivo traz uma pena com o `Rotulo` "Sanção -"
- **THEN** a pena é exibida com o rótulo "Sanção –", e o modal de rótulo abre com "Outro" e "Sanção"

#### Scenario: Ida e volta
- **WHEN** o usuário abre um arquivo com penas, salva sem editar e abre o novo arquivo
- **THEN** as penas têm os mesmos identificadores, rótulos e textos

### Requirement: Reconstrução do rótulo anterior da pena ao abrir
Ao abrir um documento com uma revisão `alterado` de uma pena cujo estado anterior traz um `Rotulo`, o sistema SHALL reconstruir o rótulo anterior, de modo que a marca tenha a mesma descrição da sessão em que foi criada e que rejeitar a revisão restaure o rótulo anterior. Sem `Rotulo` no estado anterior, o rótulo anterior SHALL ser considerado igual ao atual.

#### Scenario: Rejeitar a troca de rótulo reaberta
- **WHEN** o usuário abre um documento com a pena "Infração –" e uma revisão `alterado` cujo estado anterior tem o `Rotulo` "Pena –", e rejeita a revisão
- **THEN** a pena volta a exibir "Pena –"

#### Scenario: Estado anterior sem rótulo
- **WHEN** o usuário abre um documento com uma revisão `alterado` de uma pena cujo estado anterior não tem `Rotulo`
- **THEN** a revisão é tratada como alteração só do texto, com o rótulo anterior igual ao atual

#### Scenario: Pena excluída em revisão reaberta
- **WHEN** o usuário abre um documento com uma revisão `excluido` cujo dispositivo excluído é uma `Pena`, e rejeita a revisão
- **THEN** a pena volta como último filho do dono, com o rótulo e o texto gravados

### Requirement: Recuperação dos comentários da justificação ao abrir

Ao abrir um documento, o sistema SHALL recriar no editor da justificação cada `span` de `id` com prefixo `_tc` que pertença a uma sequência gravada como trecho comentado, no mesmo ponto do texto e com o mesmo conteúdo, e SHALL exibir na aba "Comentários" cada sequência, com os comentários na ordem gravada, o autor identificado pelo registro `Usuarios` e a data no horário local. Os fragmentos `_tc<id>_<n>` com a mesma parte `<id>` SHALL voltar como um único trecho da mesma sequência; um `id` `_tc<id>` sem sufixo SHALL ser lido como trecho de um só fragmento. O alerta e a pendência de comentários SHALL refletir o documento aberto.

#### Scenario: Documento com comentário

- **WHEN** o usuário abre um documento cuja justificação tem um `span` `_tc` referenciado por um `SequenciaComentario` com dois `Comentario` de `refIdUsuario` igual a `sf:fulano`, registrado em `Usuarios` com nome "Fulano de Tal"
- **THEN** o trecho é exibido destacado como comentado
- **AND** a aba "Comentários" exibe a sequência com os dois comentários, com "Fulano de Tal" como autor e a data no horário local
- **AND** a aba Avisos exibe o alerta de comentários

#### Scenario: Trecho em vários fragmentos

- **WHEN** o usuário abre um documento com um trecho comentado gravado em dois `span`, `_tc<id>_1` e `_tc<id>_2`, em parágrafos diferentes
- **THEN** a aba "Comentários" exibe uma única sequência
- **AND** excluir essa sequência retira o destaque dos dois fragmentos

#### Scenario: Comentário do usuário atual

- **WHEN** o usuário abre um documento com um comentário cujo `refIdUsuario` é o identificador do usuário atual do editor
- **THEN** esse comentário exibe o botão "Editar"

#### Scenario: Comentário em vários parágrafos

- **WHEN** o usuário abre um documento com um `Comentario` de dois `p`
- **THEN** a aba exibe o comentário em duas linhas

#### Scenario: Autor não registrado

- **WHEN** o usuário abre um documento com um `Comentario` de `refIdUsuario` igual a `sf:fulano` sem registro correspondente em `Usuarios`
- **THEN** o comentário é exibido com `sf:fulano` como autor, sem impedir a abertura

#### Scenario: Salvar e reabrir preserva os comentários

- **WHEN** o usuário salva um documento com comentários na justificação, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo tem a mesma `Justificacao` e os mesmos `Comentarios` e `Usuarios` do primeiro

### Requirement: Tolerância a comentários inconsistentes ao abrir

A abertura SHALL NOT falhar por causa de comentários inconsistentes. Um `span` `_tc` sem `SequenciaComentario` correspondente SHALL virar texto comum. Um `SequenciaComentario` SHALL ser descartado quando não tiver nenhum `Comentario` ou quando o `refIdElementoComentado` não corresponder nem a um trecho comentado da justificação nem a um dispositivo do documento, inclusive os gravados em revisões de exclusão. Quando mais de um `SequenciaComentario` se referir ao mesmo dispositivo, SHALL valer o primeiro. Um `Comentario` com data inválida SHALL usar a data e a hora da abertura.

#### Scenario: Trecho sem sequência

- **WHEN** o usuário abre um documento cuja justificação tem um `span` `_tc` sem `SequenciaComentario`
- **THEN** o texto do `span` é exibido sem destaque e a aba "Comentários" não exibe sequência para ele

#### Scenario: Sequência sem trecho

- **WHEN** o usuário abre um documento com um `SequenciaComentario` cujo `refIdElementoComentado` tem prefixo `_tc` e não existe na justificação
- **THEN** a sequência não é exibida e o documento é aberto normalmente

#### Scenario: Sequência sobre dispositivo da articulação

- **WHEN** o usuário abre um documento com um `SequenciaComentario` cujo `refIdElementoComentado` é `art99` e o documento não tem esse dispositivo
- **THEN** a sequência não é exibida e o documento é aberto normalmente

#### Scenario: Duas sequências no mesmo dispositivo

- **WHEN** o usuário abre um documento com dois `SequenciaComentario` de `refIdElementoComentado` igual a `art1_cpt`
- **THEN** a aba exibe só a primeira sequência para o art. 1º

### Requirement: Recuperação dos comentários da articulação ao abrir

Ao abrir um documento, o sistema SHALL ligar cada `SequenciaComentario` cujo `refIdElementoComentado` seja o `id` de um dispositivo ao dispositivo correspondente, exibindo o ícone de comentário na linha e a sequência na aba "Comentários", com o local "No texto", a identificação do dispositivo e os comentários na ordem gravada, com autor e data como na justificação. Um `refIdElementoComentado` igual ao `id` do caput de um artigo SHALL ser ligado ao artigo; o `id` do próprio artigo também SHALL ser aceito. Um `refIdElementoComentado` igual ao `id` de um dispositivo gravado numa revisão de exclusão SHALL ser ligado ao dispositivo excluído reaberto. O alerta e a pendência de comentários SHALL refletir o documento aberto, também no modo anexo de parecer.

#### Scenario: Documento com comentário num dispositivo

- **WHEN** o usuário abre um documento com um `SequenciaComentario` de `refIdElementoComentado` igual a `art3_cpt_inc1`
- **THEN** o inciso I do art. 3º exibe o ícone de comentário
- **AND** a aba "Comentários" exibe a sequência com o local "No texto" e a identificação "inciso I do art. 3º"
- **AND** a aba Avisos exibe o alerta de comentários

#### Scenario: Caput de artigo

- **WHEN** o usuário abre um documento com um `SequenciaComentario` de `refIdElementoComentado` igual a `art2_cpt`
- **THEN** o art. 2º exibe o ícone de comentário e a sequência é identificada como "art. 2º"

#### Scenario: Id do artigo

- **WHEN** o usuário abre um documento com um `SequenciaComentario` de `refIdElementoComentado` igual a `art2`
- **THEN** o art. 2º exibe o ícone de comentário

#### Scenario: Dispositivo excluído em revisão

- **WHEN** o usuário abre um documento com um parágrafo excluído em revisão cuja sequência foi gravada com o `id` do parágrafo na revisão
- **THEN** o parágrafo é exibido como excluído, com o ícone de comentário, e a sequência é exibida na aba
- **AND** rejeitar a revisão mantém a sequência, e aceitá-la remove a sequência

#### Scenario: Comentário acompanha a renumeração depois de abrir

- **WHEN** o usuário abre um documento com um comentário no art. 3º e inclui um artigo antes dele
- **THEN** a sequência continua na aba, identificada como "art. 4º"

#### Scenario: Salvar e reabrir preserva os comentários da articulação

- **WHEN** o usuário salva um documento com comentários na articulação e na justificação, abre o arquivo salvo e o salva novamente sem alterações
- **THEN** o segundo arquivo tem os mesmos `Comentarios` e `Usuarios` do primeiro

### Requirement: Validação estrutural do documento recebido
O sistema SHALL validar estruturalmente o documento recebido — raiz Jsonix `LexML`, formato da URN, listas de dispositivos representadas como arrays, e identificadores de elementos sem espaços — antes de substituir o documento em edição. Os identificadores de dispositivo, de `Caput`, de `Pena` e de alteração SHALL poder se repetir (ver `numeracao-repetida`); os dos demais elementos SHALL continuar únicos e SHALL NOT coincidir com um identificador de dispositivo. A regra vale também para o modelo da nova proposição e para "Alterar dados básicos".

#### Scenario: Documento estruturalmente válido é aceito
- **WHEN** um arquivo com a raiz `LexML`, URN válida e articulação bem formada é aberto
- **THEN** o sistema aceita a entrada e prossegue para interpretá-la

#### Scenario: Raiz incorreta é rejeitada
- **WHEN** o arquivo aberto não tem a raiz Jsonix `LexML` (por exemplo, o invólucro `Proposicao` do formato antigo)
- **THEN** o sistema rejeita a abertura com um erro descritivo, sem alterar o documento em edição

#### Scenario: Identificadores de dispositivo repetidos
- **WHEN** o documento contém dois artigos com o mesmo `id`, e com isso os mesmos ids de caput e de incisos
- **THEN** o sistema aceita a entrada e prossegue para interpretá-la

#### Scenario: Outros identificadores repetidos
- **WHEN** o documento contém dois elementos `Remissao` com o mesmo `id`
- **THEN** o sistema rejeita a abertura com um erro descritivo

#### Scenario: Modelo da nova proposição com artigos repetidos
- **WHEN** o host cria uma nova proposição com um documento de modelo que tem dois artigos com o mesmo `id`
- **THEN** a nova proposição é criada com a articulação do modelo, inclusive os artigos de mesmo número

#### Scenario: JSON malformado é rejeitado
- **WHEN** o conteúdo do arquivo não é um JSON válido
- **THEN** o sistema rejeita a abertura com um erro descritivo, sem tentar interpretar parcialmente o conteúdo
