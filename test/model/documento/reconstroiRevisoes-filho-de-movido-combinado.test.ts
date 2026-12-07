import { ADICIONAR_ELEMENTO } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { descreveIdaEVoltaDeDescendente } from './reconstroiRevisoesIdaEVolta';

descreveIdaEVoltaDeDescendente('reconstroiRevisoes — revisões combinadas em descendentes de artigo movido (#1117, MPV 905/2019)', ({ despacha, alteraTexto, el }) => [
  [
    'artigo movido com inciso alterado e outro excluído',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
      alteraTexto('art11_cpt_inc1', 'inciso alterado;');
      despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc2') });
    },
  ],
  [
    'artigo movido com inciso alterado, outro excluído e um incluído',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
      alteraTexto('art11_cpt_inc1', 'inciso alterado;');
      despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc2') });
      despacha({ type: ADICIONAR_ELEMENTO, atual: el('art11_cpt_inc1'), novo: { tipo: 'Inciso' } });
    },
  ],
  [
    'inciso com alíneas movido dentro de artigo movido, com alínea alterada',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art9') });
      despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('art10_cpt_inc3') });
      alteraTexto('art10_cpt_inc2_ali1', 'alínea alterada;');
    },
  ],
]);
