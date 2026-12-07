import { expect } from '@open-wc/testing';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { buscaDispositivoById } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { descreveIdaEVoltaDeDescendente, principais } from './reconstroiRevisoesIdaEVolta';

descreveIdaEVoltaDeDescendente('reconstroiRevisoes — revisão anterior, bloco de alteração e parágrafo movido (#1117, MPV 905/2019)', ({ estado, despacha, alteraTexto, el }) => [
  [
    'inciso alterado antes de mover o artigo',
    (): void => {
      alteraTexto('art10_cpt_inc1', 'inciso alterado;');
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    },
  ],
  [
    'artigo com bloco de alteração movido, com artigo do bloco alterado',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art25') });
      const doBloco = (buscaDispositivoById(estado().articulacao!, 'art26') as any).alteracoes.filhos[0].id;
      alteraTexto(doBloco, 'artigo do bloco alterado.');
      expect(principais(estado()).map(r => r.revisao?.split(';')[0])).to.deep.equal(['movido', 'alterado']);
    },
  ],
  [
    'parágrafo movido com inciso alterado',
    (): void => {
      despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art15_par1') });
      alteraTexto('art15_par2_inc1', 'inciso alterado;');
    },
  ],
]);
