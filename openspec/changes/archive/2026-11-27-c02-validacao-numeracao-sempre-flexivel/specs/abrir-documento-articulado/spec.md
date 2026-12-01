# Spec Delta

## REMOVED Requirements

### Requirement: Validação estrutural na abertura

**Reason**: o requisito distinguia os modos rígido e flexível de validação de numeração, que deixam de existir (#1114); é substituído por "Validação estrutural do documento recebido", sem modo.

**Migration**: documentos com identificadores de dispositivo repetidos, antes recusados sem configuração, passam a ser aceitos; os demais critérios da validação não mudam.

## ADDED Requirements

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
