## MODIFIED Requirements

### Requirement: Reconstrução das operações de dispositivo movido com bloco de alteração
Ao abrir um documento com revisão `movido` ou `transformado` em dispositivo que contém bloco de alteração, o sistema SHALL reconstruir uma única revisão principal para a movimentação ou transformação, e os dispositivos do bloco SHALL ser associados a ela sem revisões principais próprias, exceto quando o arquivo registrar uma revisão do próprio dispositivo do bloco: nesse caso, essa revisão SHALL ser reconstruída como revisão própria do dispositivo, com marca e aceitar e recusar.

#### Scenario: Artigo movido reaberto
- **WHEN** o usuário abre um documento com uma revisão `movido;3` em um artigo que altera norma
- **THEN** o editor exibe uma única marca de revisão, e rejeitá-la devolve o artigo e o bloco à posição 3

#### Scenario: Artigo movido reaberto com dispositivo do bloco alterado
- **WHEN** o usuário abre um documento com uma revisão `movido;3` em um artigo que altera norma e uma revisão `alterado` num artigo do bloco de alteração dele
- **THEN** o editor exibe a marca de dispositivo movido no artigo e a marca própria de texto alterado no artigo do bloco, e a quantidade de revisões é dois
