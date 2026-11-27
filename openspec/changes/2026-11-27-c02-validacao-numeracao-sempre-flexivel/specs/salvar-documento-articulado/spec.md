# Spec Delta

## REMOVED Requirements

### Requirement: Identificadores de dispositivo repetidos ao salvar

**Reason**: o requisito distinguia os modos rígido e flexível de validação de numeração, que deixam de existir (#1114); é substituído por "Gravação de identificadores de dispositivo repetidos", sem modo.

**Migration**: salvar com identificadores de dispositivo repetidos deixa de falhar sem configuração; o arquivo é gerado com os identificadores como estão e não valida pelo `xsd:ID`.

## ADDED Requirements

### Requirement: Gravação de identificadores de dispositivo repetidos
O sistema SHALL gerar o arquivo mesmo quando dispositivos tiverem identificadores repetidos (ver `numeracao-repetida`), e SHALL gravar esses identificadores como estão, sem desambiguá-los. A tentativa de salvar um documento em que se repetem identificadores de outros elementos SHALL continuar a falhar com erro descritivo, que é propagado à aplicação consumidora.

#### Scenario: Salvar com artigos repetidos
- **WHEN** o usuário salva um documento com dois "Art. 5º"
- **THEN** o arquivo é gerado, e os dois artigos têm o `id` `art5`

#### Scenario: Ida e volta com artigos repetidos
- **WHEN** o arquivo salvo com dois "Art. 5º" é reaberto
- **THEN** os dois artigos são reabertos, e o segundo exibe o erro de numeração repetida

#### Scenario: Salvar com artigos de bloco de alteração renumerados para o mesmo número
- **WHEN** o usuário salva um documento em que dois artigos irmãos de um bloco de alteração foram renumerados para o mesmo número
- **THEN** o arquivo é gerado com os dois identificadores iguais, e a lista de pendências contém "Existem dispositivos com numeração irregular."

## MODIFIED Requirements

### Requirement: Ordem das pendências no arquivo salvo
Quando houver mais de uma pendência a gravar, o sistema SHALL gravar, nesta ordem, as que existirem: justificação não informada, numeração irregular, remissões internas inválidas, comentários, revisões de texto e revisões da hierarquia.

#### Scenario: Justificação vazia e remissão inválida
- **WHEN** o usuário salva um documento com a justificação obrigatória vazia e ao menos uma remissão interna inválida
- **THEN** a lista de pendências do arquivo salvo contém exatamente "Não foi informado um texto de justificação." seguido de "Corrigir remissões internas inválidas."

#### Scenario: Remissão inválida e revisões de texto e da hierarquia
- **WHEN** o usuário salva um documento com uma remissão interna inválida, uma marca de revisão de texto na justificação e uma revisão da hierarquia
- **THEN** a lista de pendências do arquivo salvo contém exatamente "Corrigir remissões internas inválidas.", "Resolver marcas de revisão de texto." e "Resolver marcas de revisão na articulação.", nessa ordem

#### Scenario: Comentário entre remissões e revisões
- **WHEN** o usuário salva um documento com uma remissão interna inválida, um trecho comentado na justificação e uma marca de revisão de texto
- **THEN** a lista de pendências do arquivo salvo contém exatamente "Corrigir remissões internas inválidas.", "Remover comentários." e "Resolver marcas de revisão de texto.", nessa ordem

#### Scenario: Numeração repetida entre justificação e remissões
- **WHEN** o usuário salva um documento com a justificação obrigatória vazia, dois "Art. 5º" e uma remissão interna inválida
- **THEN** a lista de pendências do arquivo salvo contém exatamente "Não foi informado um texto de justificação.", "Existem dispositivos com numeração irregular." e "Corrigir remissões internas inválidas.", nessa ordem

### Requirement: Pendência de numeração repetida
Enquanto houver dispositivo com numeração repetida, com complemento na numeração, com lacuna na numeração ou com numeração fora de ordem, o sistema SHALL incluir, na lista de pendências dos metadados do LexEdit do arquivo salvo, um único item "Existem dispositivos com numeração irregular.". A condição SHALL ser a mesma do alerta de numeração irregular da aba Avisos. Ao abrir um documento, a pendência gravada SHALL NOT ser usada para reconstruir o estado do editor.

#### Scenario: Pendência presente com numeração repetida
- **WHEN** o usuário salva um documento com dois "Art. 5º"
- **THEN** o arquivo salvo contém, na lista de pendências, o item "Existem dispositivos com numeração irregular."

#### Scenario: Pendência presente com lacuna e fora de ordem
- **WHEN** o usuário salva um documento com os artigos 1, 3, 2 e 4, nessa ordem
- **THEN** o arquivo salvo contém, uma única vez, o item "Existem dispositivos com numeração irregular."

#### Scenario: Pendência ausente depois da correção
- **WHEN** o usuário corrige a numeração irregular e salva
- **THEN** o arquivo salvo não contém o item "Existem dispositivos com numeração irregular."

#### Scenario: Pendência gravada não é lida ao abrir
- **WHEN** o usuário abre um arquivo cuja lista de pendências contém "Existem dispositivos com numeração irregular.", mas cuja numeração não tem irregularidade
- **THEN** a aba Avisos não exibe o alerta de numeração irregular

#### Scenario: Pendência antiga gravada não é lida ao abrir
- **WHEN** o usuário abre um arquivo salvo antes da mudança de numeração irregular, cuja lista de pendências contém "Existem dispositivos com numeração repetida.", mas cuja numeração não tem irregularidade
- **THEN** a aba Avisos não exibe o alerta de numeração irregular
