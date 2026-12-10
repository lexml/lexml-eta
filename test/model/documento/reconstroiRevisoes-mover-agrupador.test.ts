import { adicionarArtigoAntes } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { descreveIdaEVoltaDeDescendente } from './reconstroiRevisoesIdaEVolta';

// Na MPV 905/2019, o Cap. I tem os arts. 1º a 18, o Cap. II os arts. 19 a 24 e o Cap. III começa no art. 25.
// Depois de mover o Cap. II para cima, ele vira "cap1" e o antigo art. 19 vira "art1".
descreveIdaEVoltaDeDescendente('reconstroiRevisoes — capítulo movido (#1083, MPV 905/2019)', ({ despacha, alteraTexto, el }) => [
  [
    'capítulo movido para cima',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('cap2') });
    },
  ],
  [
    'capítulo movido para baixo duas vezes',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('cap3') });
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('cap4') });
    },
  ],
  [
    // A origem é a ordem entre os capítulos, não a posição entre todos os filhos (o artigo solto ocupa a primeira).
    'artigo solto antes dos capítulos e capítulo movido para cima',
    (): void => {
      despacha(adicionarArtigoAntes.execute(el('cap1')));
      despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('cap3') });
    },
  ],
  [
    'capítulo movido com artigo alterado',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('cap2') });
      alteraTexto('art1', 'Texto alterado do antigo art. 19.');
    },
  ],
  [
    'capítulo movido com artigo excluído',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('cap2') });
      despacha({ type: REMOVER_ELEMENTO, atual: el('art2') });
    },
  ],
]);
