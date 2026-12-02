## MODIFIED Requirements

### Requirement: Norma alterada preenchida pela única remissão externa do artigo
Quando um artigo com bloco de alteração não tem norma alterada informada e passa a ter exatamente uma remissão externa no próprio texto, o sistema SHALL definir a norma alterada como a norma dessa remissão. Quando o bloco de alteração é criado, pelo menu ou por Enter, num artigo que já tem exatamente uma remissão externa, o sistema SHALL criá-lo com a norma alterada igual à norma dessa remissão. O sistema SHALL contar cada trecho citado no texto uma só vez, mesmo que ele tenha sido detectado mais de uma vez. O sistema SHALL NOT substituir uma norma alterada já informada, e SHALL NOT definir a norma alterada quando o artigo tiver duas ou mais remissões externas.

#### Scenario: Remissão automática preenche a norma alterada
- **WHEN** o usuário escreve "A Lei nº 14.133, de 1º de abril de 2021, passa a vigorar com as seguintes alterações:", cria o bloco de alteração e sai da linha, e a detecção cria a remissão externa para essa lei
- **THEN** a norma alterada do artigo passa a ser a Lei nº 14.133/2021 e o alerta "É necessário informar a norma a ser alterada" deixa de ser exibido

#### Scenario: Remissão manual preenche a norma alterada
- **WHEN** o artigo de alteração não tem norma alterada e o usuário cria manualmente, pelo diálogo de remissão, uma remissão externa para uma norma
- **THEN** a norma alterada do artigo passa a ser a norma escolhida no diálogo

#### Scenario: Bloco criado pelo menu com a remissão já existente
- **WHEN** o artigo sem bloco de alteração tem exatamente uma remissão externa, automática, manual ou vinda do documento aberto, e o usuário aciona "Adicionar alteração de norma" no menu
- **THEN** o bloco é criado com a norma alterada igual à norma da remissão, e o alerta "É necessário informar a norma a ser alterada" não é exibido

#### Scenario: Bloco criado por Enter com a remissão já existente
- **WHEN** o artigo termina em "passa a vigorar com as seguintes alterações:", tem exatamente uma remissão externa já criada e o usuário pressiona Enter no fim do texto
- **THEN** o bloco é criado com a norma alterada igual à norma da remissão, e o alerta "É necessário informar a norma a ser alterada" não é exibido

#### Scenario: Bloco criado logo depois de digitar a citação
- **WHEN** o usuário escreve a citação de uma única norma e cria o bloco, por menu ou Enter, antes de a detecção terminar
- **THEN** a norma alterada é preenchida quando a detecção cria a remissão

#### Scenario: Bloco criado logo depois de acrescentar outra citação
- **WHEN** o artigo tem uma remissão externa, o usuário acrescenta ao texto a citação de outra norma e cria o bloco antes de a detecção terminar
- **THEN** a norma alterada continua sem valor e o alerta "É necessário informar a norma a ser alterada" é exibido

#### Scenario: Bloco criado sem remissão única
- **WHEN** o usuário cria o bloco num artigo sem remissão externa ou com duas ou mais
- **THEN** a norma alterada fica sem valor e o alerta "É necessário informar a norma a ser alterada" é exibido

#### Scenario: Texto detectado mais de uma vez
- **WHEN** o artigo cita uma única norma, o usuário altera outra parte do texto, a detecção volta a encontrar a mesma citação e o bloco é criado
- **THEN** a norma alterada é a da citação, que conta como uma só remissão

#### Scenario: Citação completada depois de detectada
- **WHEN** a detecção encontra "Lei nº 14.133" e depois, com o texto completado, "Lei nº 14.133, de 1º de abril de 2021", e o bloco é criado
- **THEN** a norma alterada é a da citação, que conta como uma só remissão

#### Scenario: Norma alterada já informada é preservada
- **WHEN** o artigo de alteração já tem norma alterada e uma remissão externa para outra norma é criada no texto
- **THEN** a norma alterada permanece a mesma e o aviso de divergência passa a ser exibido

#### Scenario: Duas remissões externas não preenchem a norma alterada
- **WHEN** o artigo de alteração sem norma alterada tem duas remissões externas
- **THEN** a norma alterada continua sem valor e o alerta "É necessário informar a norma a ser alterada" continua exibido

#### Scenario: Remover a remissão não apaga a norma alterada
- **WHEN** a norma alterada foi preenchida a partir da remissão e o usuário remove essa remissão do texto
- **THEN** a norma alterada permanece como estava

#### Scenario: Desfazer o preenchimento
- **WHEN** a norma alterada de um bloco existente foi preenchida a partir de uma remissão e o usuário aciona desfazer
- **THEN** o preenchimento é desfeito como um passo próprio do histórico e a norma alterada volta a ficar sem valor

#### Scenario: Desfazer e refazer a criação do bloco com a norma
- **WHEN** o bloco foi criado com a norma da remissão e o usuário aciona desfazer e depois refazer
- **THEN** desfazer remove o bloco num só passo, sem deixar aviso de divergência no artigo, e refazer o devolve com a mesma norma alterada

#### Scenario: Criação do bloco em modo de revisão
- **WHEN** o modo de revisão está ativo e o bloco é criado com a norma da remissão, sem mudança no texto do artigo
- **THEN** o artigo não ganha marca de revisão por causa da norma preenchida

#### Scenario: Duas citações da mesma norma não preenchem a norma alterada
- **WHEN** o artigo de alteração sem norma alterada tem duas remissões externas, em trechos distintos, para a mesma norma
- **THEN** a norma alterada continua sem valor, pois a regra conta remissões e não normas distintas
