# mover-agrupador Specification

## Purpose
Mover agrupador de artigo (Parte, Livro, Título, Capítulo, Seção e Subseção) para cima e para baixo entre os irmãos do mesmo tipo, no texto principal e em bloco de alteração, levando todo o conteúdo, para reordenar blocos inteiros do texto sem mover artigo por artigo.

## Requirements

### Requirement: Opções de mover no menu do agrupador

O editor SHALL oferecer, no menu de um agrupador de artigo, "Mover para cima" quando o irmão imediatamente anterior for um agrupador do mesmo tipo, e "Mover para baixo" quando o irmão imediatamente posterior for um agrupador do mesmo tipo. Os itens SHALL ter os mesmos nomes e atalhos (Alt+↑ e Alt+↓) dos demais dispositivos. Quando o irmão no sentido do movimento não existir ou não for um agrupador do mesmo tipo, a opção correspondente SHALL NOT ser oferecida, e o atalho SHALL NOT alterar o texto. A regra vale no texto principal e dentro de bloco de alteração.

#### Scenario: Capítulo do meio
- **WHEN** a articulação tem os Capítulos I, II e III e o usuário abre o menu do Capítulo II
- **THEN** o menu oferece "Mover para cima" e "Mover para baixo"

#### Scenario: Primeiro capítulo
- **WHEN** o usuário abre o menu do Capítulo I, que é o primeiro filho da articulação
- **THEN** o menu oferece "Mover para baixo" e não oferece "Mover para cima"

#### Scenario: Último capítulo
- **WHEN** o usuário abre o menu do último capítulo da articulação
- **THEN** o menu oferece "Mover para cima" e não oferece "Mover para baixo"

#### Scenario: Artigo solto antes do primeiro capítulo
- **WHEN** a articulação tem o art. 1º fora de agrupador seguido do Capítulo I, e o usuário abre o menu do Capítulo I
- **THEN** o menu não oferece "Mover para cima"

#### Scenario: Agrupador único no pai
- **WHEN** um capítulo tem uma só seção e o usuário abre o menu dessa seção
- **THEN** o menu não oferece "Mover para cima" nem "Mover para baixo"

#### Scenario: Atalho sem irmão do mesmo tipo
- **WHEN** o cursor está no Capítulo I, primeiro filho da articulação, e o usuário pressiona Alt+↑
- **THEN** o texto não muda

#### Scenario: Capítulo em bloco de alteração
- **WHEN** um bloco de alteração cita os Capítulos III e IV da norma alterada e o usuário abre o menu do Capítulo IV
- **THEN** o menu oferece "Mover para cima" e não oferece "Mover para baixo"

### Requirement: Agrupador troca de lugar com o irmão levando o conteúdo

Ao mover um agrupador, o editor SHALL trocar a posição dele com a do irmão agrupador adjacente no sentido do movimento, sob o mesmo pai, e SHALL levar junto todo o seu conteúdo: sub-agrupadores, artigos e os dispositivos de cada artigo, inclusive blocos de alteração, na mesma ordem e com o mesmo texto. O irmão SHALL levar o seu conteúdo para a posição deixada pelo agrupador movido. Nenhum dispositivo de fora dos dois agrupadores SHALL mudar de lugar. O agrupador movido SHALL ficar selecionado, com o cursor nele.

#### Scenario: Inverter dois capítulos (exemplo da issue)
- **WHEN** o Capítulo I contém os arts. 1º e 2º, o Capítulo II contém o art. 3º, e o usuário move o Capítulo II para cima
- **THEN** o texto passa a ter o capítulo com o antigo art. 3º primeiro e, depois, o capítulo com os antigos arts. 1º e 2º

#### Scenario: Mover para baixo
- **WHEN** os Capítulos I, II e III estão em sequência e o usuário move o Capítulo I para baixo
- **THEN** a ordem passa a ser antigo Capítulo II, antigo Capítulo I e Capítulo III, cada um com o seu conteúdo

#### Scenario: Conteúdo aninhado acompanha
- **WHEN** o Título I contém capítulos e seções com artigos, parágrafos e incisos, e o usuário move o Título I para baixo
- **THEN** toda a estrutura do Título I aparece depois do título que vinha depois dele, sem perda nem reordenação interna

#### Scenario: Seção não sai do capítulo
- **WHEN** a Seção I é a primeira do Capítulo II
- **THEN** não há como movê-la para cima, e ela não passa para o Capítulo I

#### Scenario: Capítulo com artigo de alteração
- **WHEN** o Capítulo II contém um artigo com bloco de alteração e o usuário move o Capítulo II para cima
- **THEN** o artigo e todo o bloco de alteração acompanham o capítulo, sem mudança no texto do bloco

#### Scenario: Mover capítulo dentro do bloco de alteração
- **WHEN** um bloco de alteração cita os Capítulos III e IV da norma alterada, cada um com artigos, e o usuário move o Capítulo IV para cima
- **THEN** dentro do bloco, o antigo Capítulo IV e os seus artigos passam a vir antes do antigo Capítulo III e dos seus, e o texto fora do bloco não muda

### Requirement: Numeração depois de mover agrupador

No texto principal, depois do movimento, os agrupadores irmãos envolvidos SHALL ser renumerados pela nova posição, e os artigos SHALL ser renumerados pela nova ordem de leitura do documento. Em bloco de alteração, a numeração SHALL seguir a regra do bloco: o número informado pelo usuário SHALL ser mantido, e só os filhos de dispositivo novo na norma alterada SHALL ser renumerados automaticamente. Os rótulos e a identificação dos dispositivos SHALL refletir a numeração resultante, e o texto das remissões aos dispositivos renumerados SHALL acompanhar a mudança como em qualquer outra renumeração.

#### Scenario: Numeração depois de inverter capítulos
- **WHEN** o Capítulo I contém os arts. 1º e 2º, o Capítulo II contém o art. 3º, e o usuário move o Capítulo II para cima
- **THEN** o primeiro capítulo é o "CAPÍTULO I" com o "Art. 1º" (antigo art. 3º), e o segundo é o "CAPÍTULO II" com os "Art. 2º" e "Art. 3º" (antigos arts. 1º e 2º)

#### Scenario: Artigos fora dos capítulos trocados
- **WHEN** os Capítulos I, II e III contêm os arts. 1º, 2º e 3º, um em cada, e o usuário move o Capítulo II para cima
- **THEN** o artigo do Capítulo III continua sendo o "Art. 3º"

#### Scenario: Remissão a artigo movido
- **WHEN** um dispositivo fora dos capítulos cita o "art. 3º", e o usuário inverte os capítulos de modo que o antigo art. 3º passe a ser o art. 1º
- **THEN** o texto da remissão passa a citar o "art. 1º"

#### Scenario: Numeração informada no bloco de alteração
- **WHEN** um bloco de alteração cita os Capítulos III e IV da norma alterada, existentes na norma, e o usuário move o Capítulo IV para cima
- **THEN** os capítulos mantêm os rótulos "CAPÍTULO IV" e "CAPÍTULO III", agora nessa ordem, e os artigos dentro deles mantêm os números informados

### Requirement: Desfazer e refazer o movimento de agrupador

Desfazer o movimento de um agrupador SHALL devolver os dois agrupadores e todo o seu conteúdo às posições e à numeração anteriores; refazer SHALL repetir o movimento. Desfazer e refazer SHALL continuar funcionando para as ações feitas antes do movimento.

#### Scenario: Desfazer a inversão de capítulos
- **WHEN** o usuário move o Capítulo II para cima e desfaz
- **THEN** o texto volta à ordem e à numeração anteriores, com o Capítulo I e os arts. 1º e 2º primeiro

#### Scenario: Refazer a inversão de capítulos
- **WHEN** o usuário move o Capítulo II para cima, desfaz e refaz
- **THEN** o texto fica como logo depois do movimento

#### Scenario: Desfazer ação anterior ao movimento
- **WHEN** o usuário altera o texto do art. 1º, move o Capítulo I para baixo, desfaz o movimento e desfaz de novo
- **THEN** o art. 1º volta ao texto de antes da alteração

#### Scenario: Dois movimentos seguidos
- **WHEN** num texto com três capítulos, o usuário move o Capítulo III para cima duas vezes e desfaz as duas ações
- **THEN** o texto volta à ordem e à numeração originais

### Requirement: Marca de revisão do agrupador movido

Em modo de revisão, mover um agrupador SHALL gerar a marca de dispositivo movido no agrupador, com aceitar e recusar, como no movimento de artigo. O conteúdo SHALL acompanhar a movimentação sem marca própria por causa dela. O irmão com que o agrupador trocou de lugar SHALL NOT receber marca por isso. A descrição da marca SHALL indicar o rótulo anterior no texto principal (ex.: `Dispositivo movido (antes era "CAPÍTULO II")`) e a posição original em bloco de alteração, como nos demais dispositivos de bloco de alteração. Mover o agrupador de volta ao lugar original SHALL remover a marca.

#### Scenario: Mover capítulo em revisão
- **WHEN** o modo de revisão está ativo, o Capítulo II contém o art. 3º com um parágrafo, e o usuário move o Capítulo II para cima
- **THEN** só o capítulo exibe a marca de dispositivo movido, com aceitar e recusar; o artigo, o parágrafo e o Capítulo I não exibem marca, e a quantidade de revisões é um

#### Scenario: Descrição da marca
- **WHEN** o usuário move o Capítulo II para cima em revisão
- **THEN** a descrição da marca do capítulo informa que ele foi movido e que antes era o "CAPÍTULO II"

#### Scenario: Voltar à posição original
- **WHEN** em revisão, o usuário move o Capítulo II para cima e depois o move para baixo, de volta à posição original
- **THEN** o capítulo fica sem marca de revisão

#### Scenario: Desfazer e refazer em revisão
- **WHEN** em revisão, o usuário move o Capítulo II para cima, desfaz e refaz
- **THEN** depois de desfazer o texto fica sem marca, e depois de refazer o capítulo volta a ter a marca de dispositivo movido

### Requirement: Revisões próprias do conteúdo do agrupador movido

Em modo de revisão, as ações do usuário sobre os dispositivos do conteúdo de um agrupador movido (alterar texto ou título, excluir, incluir, mover entre os irmãos, transformar) SHALL gerar revisões próprias desses dispositivos, com marca, aceitar e recusar, independentes da marca do agrupador, como nos subordinados de artigo movido. As revisões próprias registradas antes do movimento SHALL continuar próprias depois dele. O dispositivo excluído do conteúdo SHALL acompanhar o agrupador e ser exibido, como excluído, no mesmo lugar dentro dele. Mover um agrupador cujo conteúdo tenha revisões próprias, inclusive de exclusão, SHALL ser permitido.

#### Scenario: Alterar o texto de artigo do capítulo movido
- **WHEN** em revisão, o usuário move o Capítulo II para cima e altera o texto do artigo desse capítulo
- **THEN** o artigo tem marca própria de texto alterado, com aceitar e recusar, o capítulo continua com a marca de dispositivo movido, e a quantidade de revisões é dois

#### Scenario: Excluir artigo do capítulo movido
- **WHEN** em revisão, o usuário move o Capítulo II para cima e exclui um artigo desse capítulo
- **THEN** o artigo é exibido como excluído, dentro do capítulo, com marca própria de dispositivo removido e com aceitar e recusar

#### Scenario: Excluir o artigo e depois mover o capítulo
- **WHEN** em revisão, o usuário exclui um artigo do Capítulo II e depois move o Capítulo II para cima
- **THEN** o capítulo é movido, e o artigo excluído o acompanha, exibido como excluído no mesmo lugar dentro dele

#### Scenario: Incluir artigo no capítulo movido
- **WHEN** em revisão, o usuário move o Capítulo II para cima e inclui um artigo nele
- **THEN** o artigo incluído tem marca própria de dispositivo adicionado, com aceitar e recusar

#### Scenario: Recusar a revisão própria do conteúdo
- **WHEN** em revisão, o usuário move o Capítulo II para cima, altera o texto de um artigo dele e recusa a revisão desse artigo
- **THEN** o artigo volta ao texto original, sem marca, e o capítulo continua com a marca de dispositivo movido

### Requirement: Aceitar e recusar o movimento de agrupador

Aceitar a marca do agrupador movido SHALL manter a nova ordem e remover só a marca do agrupador. Recusar SHALL devolver o agrupador e todo o seu conteúdo ao lugar de origem, com a numeração correspondente, sem passar nenhum artigo para outro agrupador. O conteúdo SHALL voltar no estado atual (texto, título, ordem e dispositivos incluídos), e cada revisão própria do conteúdo SHALL continuar pendente, com aceitar e recusar; o dispositivo excluído do conteúdo SHALL voltar com o agrupador, exibido como excluído no mesmo lugar dentro dele.

#### Scenario: Aceitar
- **WHEN** em revisão, o usuário move o Capítulo II para cima e aceita a marca do capítulo
- **THEN** a nova ordem permanece e nenhum dispositivo fica com marca

#### Scenario: Aceitar com artigo alterado
- **WHEN** em revisão, o usuário move o Capítulo II para cima, altera o texto de um artigo dele e aceita a marca do capítulo
- **THEN** a nova ordem permanece, e o artigo continua com o texto alterado e a marca própria, com aceitar e recusar

#### Scenario: Recusar
- **WHEN** em revisão, o usuário move o Capítulo II para cima e recusa a marca do capítulo
- **THEN** o texto volta à ordem e à numeração de antes do movimento, sem marcas, e nenhum artigo do capítulo passa para outro capítulo

#### Scenario: Recusar com artigo alterado
- **WHEN** em revisão, o usuário move o Capítulo II para cima, altera o texto de um artigo dele e recusa a marca do capítulo
- **THEN** o capítulo volta ao lugar original, e o artigo volta com ele, com o texto alterado e a marca própria de texto alterado

#### Scenario: Recusar com artigo excluído
- **WHEN** em revisão, o usuário move o Capítulo II para cima, exclui um artigo dele e recusa a marca do capítulo
- **THEN** o capítulo volta ao lugar original, e o artigo aparece dentro dele como excluído, no mesmo lugar, com a marca própria de dispositivo removido

#### Scenario: Recusar com artigo incluído
- **WHEN** em revisão, o usuário move o Capítulo II para cima, inclui um artigo nele e recusa a marca do capítulo
- **THEN** o capítulo volta ao lugar original com o artigo incluído, que continua com a marca própria de dispositivo adicionado

#### Scenario: Recusar depois de mover duas vezes
- **WHEN** em revisão, num texto com quatro capítulos, o usuário move o Capítulo III para cima duas vezes e recusa a marca do capítulo
- **THEN** o capítulo volta à posição de antes do primeiro movimento

#### Scenario: Desfazer e refazer a recusa
- **WHEN** o usuário recusa a marca do capítulo movido, desfaz e refaz
- **THEN** depois de desfazer o capítulo volta à posição movida, com a marca; depois de refazer fica no lugar original, sem a marca

#### Scenario: Recusar em bloco de alteração
- **WHEN** em revisão, o usuário move para cima o Capítulo IV citado num bloco de alteração e recusa a marca
- **THEN** o bloco volta à ordem anterior, com os rótulos informados de antes

### Requirement: Aceitar e recusar todas com agrupador movido

Aceitar todas ou recusar todas as revisões SHALL tratar o agrupador movido e as revisões próprias do seu conteúdo sem deixar revisões remanescentes nem linhas excluídas sobrando.

#### Scenario: Recusar todas
- **WHEN** em revisão, o usuário move o Capítulo II para cima, altera o texto de um artigo dele, inclui outro artigo nele e recusa todas as revisões
- **THEN** o texto volta ao de antes da revisão, sem o artigo incluído, e não resta nenhuma revisão

#### Scenario: Recusar todas com artigo excluído
- **WHEN** em revisão, o usuário move o Capítulo II para cima, exclui um artigo dele e recusa todas as revisões
- **THEN** o capítulo volta ao lugar original com o artigo no texto, e não resta nenhuma revisão nem linha excluída

#### Scenario: Aceitar todas
- **WHEN** em revisão, o usuário move o Capítulo II para cima, altera o texto de um artigo dele e aceita todas as revisões
- **THEN** a nova ordem e o texto alterado permanecem, sem nenhuma revisão

### Requirement: Revisão do agrupador movido ao salvar e reabrir

A marca do agrupador movido e as revisões próprias do seu conteúdo SHALL ser gravadas no arquivo e reconstruídas ao abrir, com as mesmas descrições. Aceitar e recusar no documento reaberto SHALL ter o mesmo efeito que na sessão em que o movimento foi feito.

#### Scenario: Reabrir e recusar
- **WHEN** em revisão, o usuário move o Capítulo II para cima, salva, reabre o arquivo e recusa a marca do capítulo
- **THEN** o texto volta à ordem e à numeração de antes do movimento, sem marcas

#### Scenario: Reabrir e aceitar
- **WHEN** o usuário reabre o arquivo com o capítulo movido em revisão e aceita a marca do capítulo
- **THEN** a nova ordem permanece, sem marcas

#### Scenario: Reabrir com artigo alterado no capítulo movido
- **WHEN** em revisão, o usuário move o Capítulo II para cima, altera o texto de um artigo dele, salva e reabre o arquivo
- **THEN** o capítulo tem a marca de dispositivo movido, o artigo tem a marca própria de texto alterado, e recusar a revisão do artigo devolve o texto original

### Requirement: Mover dos demais dispositivos não muda

O movimento dos demais dispositivos (artigo, parágrafo, inciso, alínea, item e omissis) SHALL continuar como antes desta mudança, inclusive o do artigo que atravessa agrupador ao subir ou descer, e também em modo de revisão.

#### Scenario: Artigo atravessa agrupador
- **WHEN** o art. 3º é o primeiro do Capítulo II e o usuário o move para cima
- **THEN** o art. 3º passa a ser o último artigo do Capítulo I, como antes desta mudança
