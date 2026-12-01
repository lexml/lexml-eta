# Spec Delta

## REMOVED Requirements

### Requirement: Configuração da sessão

**Reason**: o requisito incluía o modo de validação de numeração, que deixa de existir (#1114), com dois cenários só desse modo; é substituído por "Configuração da sessão do componente".

**Migration**: o host deixa de informar `validacaoNumeracao` em `lexmlEtaConfig`. Usuário, paginação, autoria padrão e opções de impressão padrão continuam como antes.

## ADDED Requirements

### Requirement: Configuração da sessão do componente
O usuário, a configuração de paginação, a autoria padrão e as opções de impressão padrão SHALL ser definidos na configuração do componente (`lexmlEtaConfig`), não nos dados do documento. A autoria padrão e as opções de impressão padrão SHALL valer somente em `novaProposicao`, quando os dados correspondentes não forem informados; ao abrir, valem os valores do arquivo. A configuração SHALL NOT ter modo de validação de numeração: a numeração repetida é sempre aceita (ver `numeracao-repetida`).

#### Scenario: Padrão da sessão em nova proposição
- **WHEN** a configuração define a autoria padrão e `novaProposicao` não informa autoria
- **THEN** o documento criado usa a autoria padrão

#### Scenario: Dado informado vence o padrão
- **WHEN** a configuração define a autoria padrão e `novaProposicao` informa outra autoria
- **THEN** o documento criado usa a informada

#### Scenario: Padrão não se aplica ao abrir
- **WHEN** o host abre um documento cuja autoria foi gravada
- **THEN** o formulário mostra a autoria do arquivo, não a padrão

#### Scenario: Identificadores de dispositivo repetidos sem configuração
- **WHEN** a configuração não define nada sobre numeração e o host chama `abrirDocumentoArticulado` com um documento de dois artigos de mesmo número
- **THEN** a abertura e os salvamentos seguintes aceitam os identificadores de dispositivo repetidos
