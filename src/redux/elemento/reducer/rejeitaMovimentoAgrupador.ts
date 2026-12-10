import { createElemento, getDispositivoFromElemento } from '../../../model/elemento/elementoUtil';
import { Elemento } from '../../../model/elemento';
import { isAgrupadorDeArtigo } from '../../../model/lexml/hierarquia/irmaoAgrupadorParaMover';
import { Revisao, RevisaoElemento } from '../../../model/revisao/revisao';
import { State, StateEvent, StateType } from '../../state';
import { getPosicaoDeOrigem, getRevisoesElementoAssociadas, isRevisaoDeMovimentacao } from '../util/revisaoUtil';
import { buildPast } from '../util/stateReducerUtil';
import { executaMovimentoAgrupador } from './moveAgrupador';

export const isRevisaoDeMovimentoDeAgrupador = (state: State, revisao?: RevisaoElemento): boolean => {
  if (!revisao || !isRevisaoDeMovimentacao(revisao)) {
    return false;
  }
  const dispositivo = getDispositivoFromElemento(state.articulacao!, revisao.elementoAposRevisao);
  return !!dispositivo && isAgrupadorDeArtigo(dispositivo);
};

const comRevisao = (revisao: RevisaoElemento): Elemento => {
  revisao.elementoAposRevisao.revisao = JSON.parse(JSON.stringify(revisao));
  return revisao.elementoAposRevisao as Elemento;
};

/*
 * Recusa o movimento sem remover o agrupador (a remoção passaria os filhos ao agrupador anterior e a reinclusão puxaria os
 * artigos seguintes): devolve-o à origem pela rotina do movimento. Saem a revisão do agrupador e as caronas do conteúdo; as
 * revisões próprias do conteúdo continuam pendentes e acompanham pelo reapontamento central (#1117).
 */
export const rejeitaMovimentoAgrupador = (state: State, revisao: RevisaoElemento): State => {
  const articulacao = state.articulacao!;
  const grupo = getRevisoesElementoAssociadas(state.revisoes, revisao);
  const rejeitadas: StateEvent = { stateType: StateType.RevisaoRejeitada, elementos: grupo.map(comRevisao) };

  const agrupador = getDispositivoFromElemento(articulacao, revisao.elementoAposRevisao)!;
  const antes = revisao.elementoAntesRevisao!;

  // O texto volta antes do movimento: no desfazer, o movimento é desfeito primeiro e o agrupador recupera estes uuids.
  const historicoTexto: StateEvent[] = [];
  const textoAntes = antes.conteudo?.texto ?? '';
  if (agrupador.texto !== textoAntes) {
    const depois = createElemento(agrupador);
    agrupador.texto = textoAntes;
    historicoTexto.push({ stateType: StateType.ElementoModificado, elementos: [depois, createElemento(agrupador)] });
  }

  const destino = getPosicaoDeOrigem(articulacao, antes, revisao.elementoAposRevisao, revisao.origemAntesDeUuid2) ?? antes.hierarquia?.posicao ?? 0;
  const { eventos, movimento } = executaMovimentoAgrupador(agrupador, destino);
  eventos.add(StateType.ElementoMarcado, [createElemento(agrupador)]);
  eventos.add(StateType.ElementoSelecionado, [createElemento(agrupador)]);

  const marcador: StateEvent = { stateType: StateType.AgrupadorMovido, movimentoAgrupador: movimento };
  const eventosTela = [rejeitadas, ...eventos.build()];
  const idsRemovidas = grupo.map(r => r.id);

  return {
    ...state,
    past: buildPast(state, [rejeitadas, ...historicoTexto, marcador]),
    present: eventosTela,
    future: [],
    ui: {
      events: eventosTela,
      alertas: state.ui?.alertas,
    },
    revisoes: state.revisoes?.filter((r: Revisao) => !idsRemovidas.includes(r.id)),
  };
};
