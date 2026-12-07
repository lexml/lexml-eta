import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { SHIFT_TAB } from '../../../src/model/lexml/acao/shiftTabAction';
import { TAB } from '../../../src/model/lexml/acao/tabAction';
import { descreveIdaEVoltaDeDescendente } from './reconstroiRevisoesIdaEVolta';

descreveIdaEVoltaDeDescendente('reconstroiRevisoes — descendente de dispositivo transformado (#1117, MPV 905/2019)', ({ despacha, alteraTexto, el }) => [
  ['parágrafo com incisos transformado', (): void => despacha({ type: TAB, atual: el('art15_par1') })],
  ['inciso com alíneas transformado em parágrafo', (): void => despacha({ type: SHIFT_TAB, atual: el('art9_cpt_inc3') })],
  [
    'parágrafo transformado com alínea alterada',
    (): void => {
      despacha({ type: TAB, atual: el('art15_par1') });
      alteraTexto('art15_cpt_inc1_ali1', 'alínea alterada;');
    },
  ],
  [
    'parágrafo transformado com alínea excluída',
    (): void => {
      despacha({ type: TAB, atual: el('art15_par1') });
      despacha({ type: REMOVER_ELEMENTO, atual: el('art15_cpt_inc1_ali1') });
    },
  ],
]);
