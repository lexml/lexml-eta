# Spec Delta

## REMOVED Requirements

### Requirement: Modo de validação de numeração

**Reason**: o editor passa a trabalhar sempre como no antigo modo flexível (#1114); não há mais modo rígido nem escolha de modo.

**Migration**: o host deixa de informar `validacaoNumeracao` na configuração do componente e nos utilitários de arquivo. Documentos com dispositivos de numeração repetida passam a abrir e a ser salvos em qualquer configuração, com o erro, o alerta e a pendência de numeração irregular.

### Requirement: Reavaliação da numeração repetida a cada ação

**Reason**: o requisito distinguia os dois modos e tinha um cenário só do modo rígido; é substituído por "Reavaliação da numeração irregular a cada ação", sem modo.

**Migration**: nenhuma para o host; os cenários de renumeração, movimentação e inclusão seguem no novo requisito.

### Requirement: Erro contextualizado de complemento, lacuna e numeração fora de ordem

**Reason**: o requisito distinguia os dois modos e tinha um cenário só do modo rígido; é substituído por "Erros de complemento, lacuna e numeração fora de ordem", sem modo.

**Migration**: nenhuma; as mensagens não mudam.

## ADDED Requirements

### Requirement: Reavaliação da numeração irregular a cada ação

O sistema SHALL reavaliar depois de cada ação na articulação, inclusive desfazer e refazer, a numeração repetida, o complemento, a lacuna e a numeração fora de ordem de todo o documento. SHALL atualizar o erro de todo dispositivo cuja situação mudou, mesmo que a ação não o tenha alterado diretamente.

#### Scenario: Renumeração automática corrige a repetição

- **WHEN** o documento tem dois "Art. 5º" e o usuário inclui um artigo, o que renumera todos os artigos
- **THEN** nenhum dispositivo exibe o erro de numeração repetida, e o alerta deixa de ser exibido

#### Scenario: Renumeração manual cria a repetição

- **WHEN** o usuário renumera manualmente um artigo de um bloco de alteração com o número de um irmão
- **THEN** o erro "Dispositivo com numeração repetida" é exibido no segundo deles, e o alerta passa a ser exibido

#### Scenario: Mover dispositivo corrige a ordem

- **WHEN** o texto principal tem os artigos 1, 3, 2 e 4, nessa ordem, e o usuário move o "Art. 2º" para antes do "Art. 3º"
- **THEN** nenhum dispositivo exibe erro de numeração, e o alerta deixa de ser exibido

#### Scenario: Inclusão de artigo corrige a lacuna

- **WHEN** o documento tem os artigos 1, 3 e 4 e o usuário inclui um artigo, o que renumera todos os artigos
- **THEN** nenhum dispositivo exibe o erro de lacuna, e o alerta deixa de ser exibido

### Requirement: Erros de complemento, lacuna e numeração fora de ordem

Todo dispositivo com complemento na numeração SHALL exibir, abaixo dele, o erro "Dispositivo com complemento na numeração"; com lacuna, "Dispositivo com lacuna na numeração"; e com numeração fora de ordem, "Dispositivo com numeração fora de ordem". O erro SHALL deixar de ser exibido assim que a irregularidade deixar de existir.

#### Scenario: Erros nos artigos trocados

- **WHEN** o documento aberto tem os artigos 1, 3, 2 e 4, nessa ordem
- **THEN** o "Art. 3º" exibe "Dispositivo com lacuna na numeração", o "Art. 2º" exibe "Dispositivo com numeração fora de ordem", e o "Art. 1º" e o "Art. 4º" não exibem erro de numeração

#### Scenario: Erro de complemento

- **WHEN** o documento aberto tem os artigos 1, 2, 2-A e 3, nessa ordem
- **THEN** só o "Art. 2º-A" exibe erro de numeração, "Dispositivo com complemento na numeração"

## MODIFIED Requirements

### Requirement: Numeração repetida

Um dispositivo SHALL ter numeração repetida quando o seu identificador for igual ao de um dispositivo anterior na ordem de leitura, e o identificador do seu pai não se repetir. Um artigo SHALL ser comparado com todos os artigos da mesma articulação, e os demais dispositivos, com os irmãos do mesmo pai. Um descendente cujo identificador só se repete porque o do ancestral se repete SHALL NOT ter numeração repetida.

#### Scenario: Documento com artigos repetidos é aberto

- **WHEN** o host abre um documento com dois artigos de mesmo número, sem nenhuma configuração de numeração
- **THEN** o documento é aberto para edição, e o segundo artigo tem numeração repetida

#### Scenario: Artigos repetidos em capítulos diferentes

- **WHEN** o documento tem um "Art. 5º" no Capítulo I e outro "Art. 5º" no Capítulo II
- **THEN** só o "Art. 5º" do Capítulo II tem numeração repetida

#### Scenario: Descendentes do artigo repetido

- **WHEN** os dois "Art. 5º" têm incisos I e II
- **THEN** os incisos do segundo artigo não têm numeração repetida, embora os seus identificadores se repitam

#### Scenario: Incisos repetidos no mesmo caput

- **WHEN** o caput de um artigo tem três incisos com o rótulo "II"
- **THEN** o segundo e o terceiro desses incisos têm numeração repetida, e o primeiro não

### Requirement: Erro contextualizado de numeração repetida

Todo dispositivo com numeração repetida SHALL exibir, abaixo dele, o erro "Dispositivo com numeração repetida". O erro SHALL deixar de ser exibido assim que o dispositivo não tiver mais numeração repetida.

#### Scenario: Erro na segunda ocorrência

- **WHEN** o documento aberto tem dois "Art. 5º"
- **THEN** o erro "Dispositivo com numeração repetida" é exibido abaixo do segundo "Art. 5º", e não abaixo do primeiro

#### Scenario: Mensagem do bloco de alteração permanece

- **WHEN** dois artigos irmãos de um bloco de alteração têm o mesmo número
- **THEN** os dois exibem "O dispositivo tem número igual ao de outro dispositivo", e o segundo também exibe "Dispositivo com numeração repetida"

### Requirement: Referências a identificador repetido

Quando uma remissão interna, um comentário da articulação ou a situação na norma vigente gravados no arquivo apontarem para um identificador repetido, o sistema SHALL resolvê-los para a primeira ocorrência na ordem de leitura.

#### Scenario: Remissão para artigo repetido

- **WHEN** o documento aberto tem dois "Art. 5º" e uma remissão interna gravada para `art5`
- **THEN** a remissão aponta para o primeiro "Art. 5º"

### Requirement: Grupo de numeração automática

Complemento, lacuna e numeração fora de ordem SHALL ser avaliados só nos grupos de numeração automática: os artigos do texto principal, comparados com todos os artigos da articulação, e os irmãos de mesmo tipo de um pai que pode ser renumerado automaticamente. Artigo de bloco de alteração e filhos de pai "Existente" na norma alterada SHALL NOT ser avaliados. Um grupo que contém omissis SHALL NOT ter esses casos avaliados.

#### Scenario: Incisos do texto principal

- **WHEN** o caput de um artigo do texto principal tem os incisos I e III
- **THEN** o inciso III tem lacuna na numeração

#### Scenario: Pai existente na norma alterada

- **WHEN** um artigo marcado como "Existente" num bloco de alteração tem os parágrafos `§ 1º` e `§ 3º`
- **THEN** nenhum dos dois tem lacuna na numeração, e as mensagens próprias do bloco de alteração continuam como antes

#### Scenario: Artigos em capítulos diferentes

- **WHEN** o Capítulo I termina no "Art. 2º" e o Capítulo II começa no "Art. 4º"
- **THEN** o "Art. 4º" tem lacuna na numeração

#### Scenario: Grupo com omissis

- **WHEN** um artigo marcado como "Novo" num bloco de alteração tem os incisos I, um omissis e III
- **THEN** o inciso III não tem lacuna na numeração

### Requirement: Numeração fora de ordem

Um dispositivo de um grupo de numeração automática SHALL ter numeração fora de ordem quando o seu número for menor que o maior número dos anteriores do grupo mais um e ele não tiver numeração repetida nem complemento. Quando valer também a numeração repetida, SHALL prevalecer a repetida. Um dispositivo seguinte que continua a sequência a partir do maior número anterior SHALL NOT ter irregularidade.

#### Scenario: Artigos trocados

- **WHEN** o texto principal tem os artigos 1, 3, 2 e 4, nessa ordem
- **THEN** o "Art. 3º" tem lacuna na numeração, o "Art. 2º" tem numeração fora de ordem e o "Art. 4º" não tem irregularidade

#### Scenario: Repetição prevalece

- **WHEN** o texto principal tem os artigos 1, 2, 3, 2 e 4, nessa ordem
- **THEN** o segundo "Art. 2º" tem numeração repetida, e não numeração fora de ordem, e o "Art. 4º" não tem irregularidade
