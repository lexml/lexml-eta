## ADDED Requirements

### Requirement: Rolagem só quando a linha do cursor sai da área visível
Quando a linha do cursor muda, inclusive ao incluir um dispositivo, o editor SHALL NOT rolar a tela se a nova linha estiver inteira na área visível do editor. Se ela estiver total ou parcialmente fora da área, o editor SHALL rolar só o necessário para mostrá-la inteira: com a base na borda de baixo, quando estava abaixo, ou com o topo na borda de cima, quando estava acima. Uma linha mais alta que a área visível SHALL NOT provocar rolagem enquanto ocupar parte da área; totalmente fora dela, SHALL ficar com o topo na borda de cima.

#### Scenario: Enter no fim de um dispositivo no meio da tela
- **WHEN** a proposição é maior que a tela, um dispositivo está inteiro na área visível, longe da borda de baixo, e o usuário tecla Enter no fim do texto dele
- **THEN** o dispositivo novo aparece logo abaixo, e o dispositivo de onde se incluiu fica na mesma posição da tela

#### Scenario: Enter no último dispositivo visível
- **WHEN** um dispositivo está inteiro na área visível, junto à borda de baixo, e o usuário tecla Enter no fim do texto dele
- **THEN** a tela rola só até o dispositivo novo ficar com a base na borda de baixo, e o dispositivo de onde se incluiu continua visível

#### Scenario: Seta para baixo até um dispositivo cortado pela borda de baixo
- **WHEN** o dispositivo seguinte está em parte abaixo da área visível e o usuário tecla ↓ no fim do dispositivo atual
- **THEN** o cursor vai ao dispositivo seguinte, e a tela rola só até a base dele ficar na borda de baixo

#### Scenario: Linha acima da área visível
- **WHEN** a linha que recebe o cursor está em parte acima da área visível
- **THEN** a tela rola só até o topo dela ficar na borda de cima

#### Scenario: Clique num dispositivo inteiro na área visível
- **WHEN** o usuário clica no texto de um dispositivo que está inteiro na área visível
- **THEN** a tela não rola

#### Scenario: Dispositivo mais alto que a área visível
- **WHEN** um dispositivo mais alto que a área visível ocupa parte dela e o cursor vai para ele
- **THEN** a tela não rola

#### Scenario: Dispositivo mais alto que a área visível, fora dela
- **WHEN** um dispositivo mais alto que a área visível está inteiro fora dela e o cursor vai para ele
- **THEN** a tela rola até o topo dele ficar na borda de cima
