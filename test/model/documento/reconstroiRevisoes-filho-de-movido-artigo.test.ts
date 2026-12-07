import { ADICIONAR_ELEMENTO } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { descreveIdaEVoltaDeDescendente } from './reconstroiRevisoesIdaEVolta';

descreveIdaEVoltaDeDescendente('reconstroiRevisoes — inciso de artigo movido (#1117, MPV 905/2019)', ({ despacha, alteraTexto, el }) => [
  [
    'artigo movido com inciso alterado',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
      alteraTexto('art11_cpt_inc1', 'inciso alterado;');
    },
  ],
  [
    'artigo movido com inciso incluído',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
      despacha({ type: ADICIONAR_ELEMENTO, atual: el('art11_cpt_inc1'), novo: { tipo: 'Inciso' } });
    },
  ],
  [
    'artigo movido com inciso excluído',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
      despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    },
  ],
  [
    'artigo movido com inciso movido entre irmãos',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11_cpt_inc1') });
    },
  ],
]);
