# revisao-articulacao Specification

## Purpose
Define o controle de revisão da articulação: quais ações do usuário geram revisão, como as revisões se mantêm coerentes com o histórico de desfazer e refazer, como a revisão da ementa convive com as dos dispositivos e quais remoções o modo de revisão impede.

## Requirements

### Requirement: Sincronizar a marcação de remissão não gera revisão
Quando o texto de um dispositivo muda só na marcação das remissões, como quando o editor desenha ou retira os links de remissão interna ou externa, o sistema SHALL NOT criar revisão nem acrescentar operação a uma revisão existente. A descrição e as ações oferecidas pela marca de revisão do dispositivo SHALL ficar como estavam.

#### Scenario: Visitar um dispositivo com citação de norma
- **WHEN** a revisão está ativa, o usuário entra num artigo que cita uma lei, o editor desenha o link da remissão externa e o usuário sai da linha sem digitar
- **THEN** o artigo não recebe marca de revisão

#### Scenario: Visitar um dispositivo com citação logo depois de outra ação
- **WHEN** a revisão está ativa, o usuário adiciona um artigo e em seguida entra e sai, sem digitar, de outro artigo que cita uma lei
- **THEN** só o artigo adicionado tem marca de revisão

#### Scenario: Primeira ação da sessão de revisão
- **WHEN** a revisão é ativada com o histórico de desfazer vazio e a primeira linha que o usuário deixa é a de um artigo que cita uma lei, sem digitar
- **THEN** nenhum erro ocorre e nenhuma revisão é criada

#### Scenario: Dispositivo que já tem revisão
- **WHEN** um artigo já tem revisão de texto alterado e o editor só redesenha o link de uma remissão nele
- **THEN** a revisão continua com as mesmas operações e a mesma descrição

#### Scenario: Adicionar um dispositivo com o cursor num artigo que tem link de remissão
- **WHEN** a revisão está ativa, o cursor está num artigo cujo texto tem um link de remissão desenhado pelo editor e o usuário adiciona um artigo depois dele pelo menu
- **THEN** só o artigo adicionado tem marca de revisão, e o artigo onde estava o cursor continua sem marca

#### Scenario: Adicionar um dispositivo depois de alterar de fato o texto do atual
- **WHEN** a revisão está ativa, o usuário acrescenta texto a um artigo e adiciona um artigo depois dele
- **THEN** o artigo alterado também tem marca de revisão de texto alterado

### Requirement: Revisão de modificação guarda o estado anterior
Toda revisão de texto alterado SHALL guardar o estado do dispositivo antes da alteração. O sistema SHALL NOT criar uma revisão de modificação sem esse estado, para que recusá-la sempre devolva o dispositivo ao que era.

#### Scenario: Alterar e recusar
- **WHEN** a revisão está ativa, o usuário altera o texto do Art. 2º e recusa a revisão
- **THEN** o Art. 2º volta ao texto anterior e a marca de revisão some

#### Scenario: Alterar depois de outra ação
- **WHEN** a revisão está ativa, o usuário adiciona um artigo, altera o texto do Art. 3º e recusa a revisão do Art. 3º
- **THEN** o Art. 3º volta ao texto anterior, e o artigo adicionado continua com a marca dele

### Requirement: Desfazer a primeira ação feita em revisão
Desfazer uma ação feita em modo de revisão SHALL remover a marca de revisão que ela criou, sem erro, inclusive quando a revisão foi ativada com o histórico de desfazer vazio e a ação desfeita é a primeira da sessão.

#### Scenario: Desfazer a primeira edição de texto
- **WHEN** um documento é aberto, a revisão é ativada sem nenhuma ação anterior, o usuário altera o texto de um artigo e desfaz
- **THEN** o texto volta ao anterior, o artigo fica sem marca de revisão e nenhum erro ocorre

#### Scenario: Desfazer a primeira renumeração
- **WHEN** um documento é aberto, a revisão é ativada sem nenhuma ação anterior, o usuário renumera um artigo e desfaz
- **THEN** o rótulo volta ao anterior, o artigo fica sem marca de revisão e nenhum erro ocorre

### Requirement: Revisão da ementa não impede as demais ações em revisão
Enquanto houver revisão do texto da ementa, o sistema SHALL continuar permitindo, em modo de revisão, adicionar, remover e mover dispositivos e aceitar ou recusar as revisões dos demais dispositivos, com o mesmo resultado que teriam sem a revisão da ementa.

#### Scenario: Recusar um artigo adicionado depois de alterar a ementa
- **WHEN** a revisão está ativa, o usuário adiciona um artigo antes do Art. 1º, altera o texto da ementa e recusa a revisão do artigo adicionado
- **THEN** o artigo adicionado sai do texto, os demais são renumerados e a revisão da ementa continua

#### Scenario: Aceitar um artigo adicionado depois de alterar a ementa
- **WHEN** a revisão está ativa, o usuário adiciona um artigo antes do Art. 1º, altera o texto da ementa e aceita a revisão do artigo adicionado
- **THEN** o artigo continua no texto sem marca de revisão, e a revisão da ementa continua

#### Scenario: Adicionar e remover dispositivos com a ementa alterada
- **WHEN** a revisão está ativa, a ementa tem revisão de texto alterado e o usuário adiciona um artigo e depois remove outro
- **THEN** as duas ações são feitas e ganham as suas marcas de revisão

#### Scenario: Aceitar a ementa e depois recusar o artigo
- **WHEN** a revisão está ativa, o usuário adiciona um artigo antes do Art. 1º, altera o texto da ementa, aceita a revisão da ementa e depois recusa a do artigo adicionado
- **THEN** o artigo adicionado sai do texto e não resta nenhuma marca de revisão

### Requirement: Remoção impedida para dispositivo com subordinado revisado
Em modo de revisão, o sistema SHALL impedir a remoção de um dispositivo que tenha, entre os seus subordinados, algum removido ou alterado durante a revisão. Os subordinados SHALL incluir os dispositivos de bloco de alteração do dispositivo, em qualquer nível.

#### Scenario: Artigo com inciso removido em revisão
- **WHEN** a revisão está ativa, o usuário remove o inciso I do Art. 2º e depois tenta remover o Art. 2º
- **THEN** o Art. 2º não é removido e o editor informa que não é possível remover dispositivo que possua dispositivo subordinado já removido ou alterado em modo de revisão

#### Scenario: Artigo com dispositivo removido no bloco de alteração
- **WHEN** a revisão está ativa, o usuário remove o Art. 1º da norma alterada no bloco de alteração do Art. 1º da proposição e depois tenta remover o Art. 1º da proposição
- **THEN** o Art. 1º da proposição não é removido, e recusar ou aceitar a revisão do dispositivo da norma alterada continua funcionando

#### Scenario: Artigo sem subordinado revisado
- **WHEN** a revisão está ativa e nenhum subordinado do Art. 3º foi removido ou alterado em revisão
- **THEN** o Art. 3º pode ser removido, como antes

### Requirement: Comandos de remoção indisponíveis quando a remoção é impedida
Quando a remoção de um dispositivo está impedida pela regra de subordinado revisado, o menu do dispositivo SHALL NOT oferecer a opção "Remover", e o atalho Ctrl+D SHALL NOT remover o dispositivo.

#### Scenario: Menu de artigo com subordinado removido
- **WHEN** a revisão está ativa, o inciso I do Art. 2º foi removido em revisão e o usuário abre o menu do Art. 2º
- **THEN** o menu não tem a opção "Remover"

#### Scenario: Ctrl+D em artigo com subordinado removido
- **WHEN** a revisão está ativa, o inciso I do Art. 2º foi removido em revisão, o cursor está no Art. 2º e o usuário tecla Ctrl+D
- **THEN** o Art. 2º não é removido

#### Scenario: Remoção volta a ser possível
- **WHEN** a revisão do inciso removido do Art. 2º é aceita ou recusada e o usuário abre o menu do Art. 2º
- **THEN** o menu volta a oferecer "Remover"

### Requirement: Revisão própria de subordinado de dispositivo movido ou transformado
Em modo de revisão, quando o usuário age sobre um subordinado de um dispositivo movido ou transformado (alterar o texto ou o título, excluir, mover entre os irmãos, incluir um filho ou alterar o rótulo em norma alterada), o sistema SHALL registrar uma revisão própria desse subordinado, separada da revisão do dispositivo movido ou transformado. A revisão própria SHALL ter marca, descrição e cor próprias e oferecer aceitar e recusar, como qualquer revisão, e SHALL contar na quantidade de revisões e na navegação entre dispositivos alterados. A marca do dispositivo movido ou transformado SHALL continuar como antes.

#### Scenario: Alterar o texto de inciso de artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo (ele passa a Art. 2º) e altera o texto do inciso I desse artigo
- **THEN** o inciso I tem uma marca própria de texto alterado, com aceitar e recusar, e o Art. 2º continua com a marca de dispositivo movido

#### Scenario: Excluir inciso de artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo e exclui o inciso I desse artigo
- **THEN** o inciso I é exibido como excluído, com marca própria de dispositivo removido e com aceitar e recusar

#### Scenario: Mover inciso entre os irmãos em artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo e move o inciso I desse artigo para baixo
- **THEN** o inciso movido tem marca própria de dispositivo movido, com aceitar e recusar

#### Scenario: Incluir inciso em artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo e inclui um inciso depois do inciso I desse artigo
- **THEN** o inciso incluído tem marca própria de dispositivo adicionado, com aceitar e recusar

#### Scenario: Alterar inciso de parágrafo movido
- **WHEN** a revisão está ativa, o usuário move o § 1º de um artigo para baixo e altera o texto do inciso I desse parágrafo
- **THEN** o inciso I tem marca própria de texto alterado, com aceitar e recusar

#### Scenario: Alterar alínea de dispositivo transformado
- **WHEN** a revisão está ativa, o usuário transforma em inciso um parágrafo que tem incisos (os incisos passam a alíneas) e altera o texto de uma dessas alíneas
- **THEN** a alínea tem marca própria de texto alterado, com aceitar e recusar, e o dispositivo transformado continua com a marca de transformado

#### Scenario: Excluir alínea de dispositivo transformado
- **WHEN** a revisão está ativa, o usuário transforma em inciso um parágrafo que tem incisos (os incisos passam a alíneas) e exclui uma dessas alíneas
- **THEN** a alínea é exibida como excluída, com marca própria de dispositivo removido e com aceitar e recusar

#### Scenario: Renumerar dispositivo de artigo movido em norma alterada
- **WHEN** a revisão está ativa, o usuário move um dispositivo de bloco de alteração que tem subordinados e renumera um desses subordinados
- **THEN** o subordinado tem marca própria de rótulo alterado, com aceitar e recusar

#### Scenario: Contagem de revisões
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo e altera o texto do inciso I desse artigo
- **THEN** a quantidade de revisões é dois, e a navegação entre dispositivos alterados passa pelo artigo e pelo inciso

### Requirement: Revisão própria anterior à movimentação do ancestral
Uma revisão própria registrada num dispositivo antes de mover ou transformar um ancestral dele SHALL continuar própria depois da movimentação ou transformação, com as mesmas operações, marca e aceitar e recusar.

#### Scenario: Alterar o inciso e depois mover o artigo
- **WHEN** a revisão está ativa, o usuário altera o texto do inciso I do Art. 1º e depois move o Art. 1º para baixo
- **THEN** o artigo tem a marca de dispositivo movido, e o inciso I continua com a marca própria de texto alterado, com aceitar e recusar

#### Scenario: Excluir o inciso e depois mover o artigo
- **WHEN** a revisão está ativa, o usuário exclui o inciso I do Art. 1º e depois move o Art. 1º para baixo
- **THEN** o artigo é movido, e o inciso I acompanha o artigo, exibido como excluído no mesmo lugar dentro dele, com a marca própria de dispositivo removido

### Requirement: Mover ou transformar dispositivo com subordinado revisado
Em modo de revisão, o sistema SHALL permitir mover ou transformar um dispositivo cujos subordinados tenham revisão própria, inclusive de exclusão, e cujos subordinados estejam ou não sob a revisão de uma movimentação anterior do próprio dispositivo. As revisões próprias dos subordinados SHALL acompanhar o dispositivo, continuar pendentes e manter aceitar e recusar. O subordinado excluído SHALL ser exibido, como excluído, no mesmo lugar dentro do dispositivo, no novo lugar deste.

#### Scenario: Mover de novo um artigo movido com inciso alterado
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e move o artigo para baixo outra vez
- **THEN** o artigo é movido, continua com uma única marca de dispositivo movido, e o inciso I continua com a marca própria de texto alterado

#### Scenario: Mover de novo um artigo movido com inciso excluído
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, exclui o inciso I e move o artigo para baixo outra vez
- **THEN** o artigo é movido, e o inciso I aparece como excluído dentro dele, no mesmo lugar, com a marca própria de dispositivo removido

#### Scenario: Transformar parágrafo com inciso excluído
- **WHEN** a revisão está ativa, o usuário exclui o inciso I de um parágrafo e transforma o parágrafo em inciso
- **THEN** o dispositivo excluído acompanha a transformação como alínea excluída no mesmo lugar, e recusar a exclusão o devolve como alínea nesse lugar

#### Scenario: Mover de volta ao lugar original com inciso alterado
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e move o artigo de volta para cima
- **THEN** o artigo fica sem marca de revisão, e o inciso I tem só a marca própria de texto alterado, sem marca de dispositivo movido

#### Scenario: Desfazer e refazer a nova movimentação com inciso excluído
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, exclui o inciso I, move o artigo outra vez, desfaz e refaz a última ação
- **THEN** em cada passo o inciso I aparece uma única vez, como excluído, dentro do artigo, e nunca volta como dispositivo vivo

#### Scenario: Desfazer a nova movimentação
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I, move o artigo outra vez e desfaz a última ação
- **THEN** o artigo volta ao lugar da primeira movimentação, e o inciso I continua com a marca própria de texto alterado

### Requirement: Aceitar a movimentação ou transformação mantém as revisões próprias dos subordinados
Aceitar a revisão de um dispositivo movido ou transformado SHALL aceitar só a movimentação ou transformação e o que ela registra para o próprio dispositivo. As revisões próprias dos subordinados SHALL continuar pendentes, com o texto, o lugar e as marcas atuais.

#### Scenario: Aceitar a movimentação com inciso alterado
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e aceita a revisão do artigo
- **THEN** o artigo fica sem marca de revisão, e o inciso I continua com o texto alterado e com a marca própria, com aceitar e recusar

#### Scenario: Aceitar a movimentação com inciso excluído
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, exclui o inciso I e aceita a revisão do artigo
- **THEN** o artigo fica sem marca de revisão, e o inciso I continua exibido como excluído, com a marca própria

### Requirement: Recusar a movimentação ou transformação preserva as revisões próprias dos subordinados
Recusar a revisão de um dispositivo movido ou transformado SHALL devolver o dispositivo ao lugar e ao estado de antes da movimentação ou transformação. Os subordinados SHALL voltar com ele no estado atual (texto, título, ordem entre si e filhos incluídos); numa transformação, SHALL voltar também ao tipo anterior. Cada revisão própria de subordinado SHALL continuar pendente, com aceitar e recusar. O subordinado excluído SHALL acompanhar o dispositivo e ser exibido, como excluído, no mesmo lugar dentro dele.

#### Scenario: Recusar a movimentação com inciso alterado
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e recusa a revisão do artigo
- **THEN** o artigo volta a ser o Art. 1º, no lugar original, e o inciso I volta com ele, com o texto alterado e a marca própria de texto alterado

#### Scenario: Recusar a movimentação e depois recusar a alteração do inciso
- **WHEN** depois de recusar a movimentação do artigo, o usuário recusa a revisão do inciso I
- **THEN** o inciso I volta ao texto original e não resta marca de revisão

#### Scenario: Recusar a movimentação com inciso excluído
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, exclui o inciso I e recusa a revisão do artigo
- **THEN** o artigo volta a ser o Art. 1º, no lugar original, e o inciso I aparece dentro dele como excluído, no mesmo lugar, com a marca própria de dispositivo removido

#### Scenario: Recusar depois a exclusão do inciso
- **WHEN** depois de recusar a movimentação do artigo com o inciso I excluído, o usuário recusa a revisão do inciso I
- **THEN** o inciso I volta ao texto como inciso I do Art. 1º, no lugar original

#### Scenario: Recusar a movimentação com incisos reordenados
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, move o inciso I para baixo e recusa a revisão do artigo
- **THEN** o artigo volta ao lugar original com os incisos na ordem atual, e o inciso movido continua com a marca própria de dispositivo movido

#### Scenario: Recusar a movimentação com inciso movido que tem alíneas
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, move para cima um inciso desse artigo que tem alíneas e recusa a revisão do artigo
- **THEN** o artigo volta ao lugar original, o inciso volta com todas as alíneas, e o inciso continua com a marca própria de dispositivo movido

#### Scenario: Recusar a movimentação de artigo com título
- **WHEN** a revisão está ativa, o usuário move para baixo um artigo que tem título e recusa a revisão do artigo
- **THEN** o artigo volta ao lugar original com o título, e desfazer a recusa o devolve ao lugar movido também com o título

#### Scenario: Recusar a movimentação com inciso incluído
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, inclui um inciso nele e recusa a revisão do artigo
- **THEN** o artigo volta ao lugar original com o inciso incluído, que continua com a marca própria de dispositivo adicionado

#### Scenario: Recusar a transformação com alínea alterada
- **WHEN** a revisão está ativa, o usuário transforma em inciso um parágrafo que tem incisos, altera o texto de uma das alíneas resultantes e recusa a revisão do dispositivo transformado
- **THEN** o parágrafo e os seus incisos voltam aos tipos anteriores, e o inciso correspondente à alínea alterada mantém o texto alterado e a marca própria de texto alterado

#### Scenario: Desfazer a recusa
- **WHEN** depois de recusar a movimentação do artigo com o inciso I alterado, o usuário desfaz a última ação
- **THEN** o artigo volta ao lugar para onde tinha sido movido, com a marca de dispositivo movido, e o inciso I continua com a marca própria de texto alterado

### Requirement: Aceitar ou recusar a revisão própria do subordinado não afeta a do dispositivo movido
Aceitar ou recusar a revisão própria de um subordinado de dispositivo movido ou transformado SHALL agir só sobre o subordinado. A revisão do dispositivo movido ou transformado SHALL continuar pendente, e recusá-la depois SHALL considerar o subordinado no estado em que ficou.

#### Scenario: Recusar a alteração do inciso de artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e recusa a revisão do inciso I
- **THEN** o inciso I volta ao texto original, sem marca de revisão, e o artigo continua com a marca de dispositivo movido

#### Scenario: Aceitar a alteração do inciso e depois recusar a movimentação
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I, aceita a revisão do inciso I e recusa a revisão do artigo
- **THEN** o artigo volta ao lugar original, e o inciso I volta com ele com o texto alterado, sem marca de revisão

#### Scenario: Aceitar a exclusão do inciso e depois recusar a movimentação
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, exclui o inciso I, aceita a revisão do inciso I e recusa a revisão do artigo
- **THEN** o artigo volta ao lugar original sem o inciso I, que continua fora do texto

#### Scenario: Refazer a recusa da movimentação com inciso alterado
- **WHEN** depois de recusar a movimentação do artigo com o inciso I alterado, o usuário desfaz e refaz a recusa
- **THEN** o artigo fica no lugar original, e o inciso I continua com a marca própria de texto alterado

#### Scenario: Recusar a exclusão de inciso de artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, exclui o inciso I e recusa a revisão do inciso I
- **THEN** o inciso I volta ao texto, no lugar original dentro do artigo movido, e o artigo continua com a marca de dispositivo movido

#### Scenario: Recusar a movimentação do inciso de artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, move o inciso I para baixo e recusa a revisão do inciso movido
- **THEN** os incisos voltam à ordem original dentro do artigo, e o artigo continua com a marca de dispositivo movido

#### Scenario: Recusar a inclusão de inciso em artigo movido
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, inclui um inciso nele e recusa a revisão do inciso incluído
- **THEN** o inciso incluído sai do texto, e o artigo continua com a marca de dispositivo movido

### Requirement: Revisão própria de subordinado acompanha o desfazer e o texto
A revisão própria de um subordinado de dispositivo movido ou transformado SHALL seguir as mesmas regras de qualquer revisão própria: desfazer a ação que a criou SHALL remover a operação, e voltar ao texto e ao título anteriores SHALL remover a operação de texto alterado.

#### Scenario: Desfazer a alteração do inciso
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e desfaz a última ação
- **THEN** o inciso I volta ao texto original e fica sem marca própria, e o artigo continua com a marca de dispositivo movido

#### Scenario: Voltar ao texto original
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e depois digita de volta o texto original
- **THEN** o inciso I fica sem marca própria, e o artigo continua com a marca de dispositivo movido

### Requirement: Aceitar ou recusar todas não deixa revisões remanescentes
Aceitar todas ou recusar todas as revisões SHALL remover do registro todas as revisões tratadas, inclusive as subordinadas. Depois disso, uma nova ação do usuário num desses dispositivos SHALL gerar uma revisão nova, com marca e aceitar e recusar.

#### Scenario: Aceitar todas e alterar de novo
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I, aceita todas as revisões e altera de novo o texto do inciso I
- **THEN** o inciso I tem uma marca de texto alterado, com aceitar e recusar, e a quantidade de revisões é um

#### Scenario: Recusar todas
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I e recusa todas as revisões
- **THEN** o artigo volta ao lugar original, o inciso I volta ao texto original e não resta nenhuma revisão

#### Scenario: Recusar todas com inciso excluído
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, exclui o inciso I e recusa todas as revisões
- **THEN** o artigo volta ao lugar original com o inciso I no texto, e não resta nenhuma revisão nem linha excluída

### Requirement: Revisão própria de subordinado é gravada e reaberta
Ao salvar, cada revisão própria de subordinado de dispositivo movido ou transformado SHALL ser gravada como uma revisão do próprio subordinado, ao lado da revisão do dispositivo movido ou transformado. Ao abrir o arquivo, o sistema SHALL reconstruir as duas revisões, com as mesmas marcas, descrições e o mesmo comportamento de aceitar e recusar da sessão em que foram criadas.

#### Scenario: Salvar e reabrir artigo movido com inciso alterado
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, altera o texto do inciso I, salva e abre o arquivo salvo
- **THEN** o artigo tem a marca de dispositivo movido, o inciso I tem a marca própria de texto alterado, e recusar a revisão do inciso I devolve o texto original

#### Scenario: Salvar e reabrir artigo movido com inciso incluído
- **WHEN** a revisão está ativa, o usuário move o Art. 1º para baixo, inclui um inciso nele, salva e abre o arquivo salvo
- **THEN** o inciso incluído tem a marca própria de dispositivo adicionado

#### Scenario: Recusar a movimentação no documento reaberto
- **WHEN** o usuário abre um documento salvo com o Art. 1º movido e o inciso I alterado, e recusa a revisão do artigo
- **THEN** o artigo volta ao lugar original, e o inciso I volta com ele, com o texto alterado e a marca própria de texto alterado
