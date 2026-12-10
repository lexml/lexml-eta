import {
  ajustarAtributosAgrupadorIncluidoPorUndoRedo,
  ajustarHierarquivoAgrupadorIncluidoPorUndoRedo,
  getReferenciaParaReincluirAgrupador,
  isUndoRedoInclusaoExclusaoAgrupador,
} from './../util/undoRedoReducerUtil';
import { inicializaRemissoesExternasAoAbrir } from './inicializaRemissoesExternasAoAbrir';
import { State, StateEvent, StateType } from '../../state';
import { Eventos } from '../evento/eventos';
import { getElementosRemovidosEIncluidos, getEvento } from '../evento/eventosUtil';
import { getElementosAlteracaoASeremAtualizados } from '../util/reducerUtil';
import { buildPast } from '../util/stateReducerUtil';
import {
  incluir,
  linhasDeExclusoesRetiradasSemEvento,
  processaRenumerados,
  processarModificados,
  processaSituacoesAlteradas,
  processaValidados,
  remover,
} from '../util/undoRedoReducerUtil';
import { agrupaElemento } from './agrupaElemento';
import { construirEventosRemissaoParaRemocao, removeElemento } from './removeElemento';
import { Revisao, RevisaoElemento } from '../../../model/revisao/revisao';
import { findRevisoesByElementoUuid } from '../util/revisaoUtil';
import { getMovimentosAgrupadorDoHistorico, reaplicaMovimentoAgrupador, retiraInclusoesDesfeitasPeloMovimento } from './moveAgrupador';

export const redo = (state: any): State => {
  if (state.future === undefined || state.future.length === 0) {
    state.ui.events = [];
    return state;
  }

  const eventos = state.future.pop();
  const past = buildPast(state, eventos);

  const retorno: State = {
    articulacao: state.articulacao,
    modo: state.modo,
    past,
    present: [],
    future: state.future,
    ui: {
      events: [],
      alertas: state.ui?.alertas,
    },
    emRevisao: state.emRevisao,
    usuario: state.usuario,
    revisoes: state.revisoes,
    numEventosPassadosAntesDaRevisao: state.numEventosPassadosAntesDaRevisao,
  };

  // Antes dos caminhos especiais (o movimento cairia na inclusão/exclusão de agrupador). O resto do lote
  // (ex.: revisões da recusa) segue o caminho normal e o movimento é refeito por último, simétrico ao desfazer.
  const movimentosAgrupador = getMovimentosAgrupadorDoHistorico(eventos);
  if (movimentosAgrupador.length) {
    const resto = eventos.filter((ev: StateEvent) => ev.stateType !== StateType.AgrupadorMovido);
    const retornoResto = resto.length ? redo({ ...state, future: [...state.future, resto], past: [] }) : retorno;
    const eventosMovimento = movimentosAgrupador.flatMap(m => reaplicaMovimentoAgrupador(retornoResto, m, 'REDO'));
    retornoResto.past = past;
    retornoResto.future = state.future;
    const eventosResto = resto.length ? retiraInclusoesDesfeitasPeloMovimento(retornoResto.ui!.events, eventosMovimento) : [];
    retornoResto.ui!.events = [...eventosResto, ...eventosMovimento];
    retornoResto.present = retornoResto.ui!.events;
    retornoResto.remissoesExternas = inicializaRemissoesExternasAoAbrir(retornoResto.articulacao!);
    return retornoResto;
  }

  if (isUndoRedoInclusaoExclusaoAgrupador(eventos)) {
    let tempState: State;
    tempState = { ...retorno };
    tempState.past = [];
    tempState.present = [];
    tempState.future = [];

    const listaSemEventosDeRevisao = eventos.filter(
      (se: StateEvent) => ![StateType.RevisaoAceita, StateType.RevisaoRejeitada, StateType.RevisaoAdicionalRejeitada].includes(se.stateType)
    );

    if (listaSemEventosDeRevisao[0].stateType === StateType.ElementoIncluido) {
      const { atual, posicao } = getReferenciaParaReincluirAgrupador(state.articulacao, listaSemEventosDeRevisao);
      const elementoASerIncluido = listaSemEventosDeRevisao[0].elementos[0];
      tempState = agrupaElemento(tempState, {
        atual,
        novo: { tipo: elementoASerIncluido.tipo, uuid: elementoASerIncluido.uuid, posicao, manterNoMesmoGrupoDeAspas: elementoASerIncluido.manterNoMesmoGrupoDeAspas },
      });
      ajustarAtributosAgrupadorIncluidoPorUndoRedo(state.articulacao, listaSemEventosDeRevisao, tempState.ui!.events);
      ajustarHierarquivoAgrupadorIncluidoPorUndoRedo(state.articulacao, listaSemEventosDeRevisao, tempState.ui!.events);
    } else {
      tempState = removeElemento(tempState, { atual: listaSemEventosDeRevisao[0].elementos[0] });
    }

    const eventosRevisao = getEventosDeRevisao(eventos);
    if (eventosRevisao.length) {
      const idsRevisoesAssociadas = idsDasRevisoesDosEventos(eventosRevisao, retorno.revisoes);

      retorno.revisoes = state.revisoes?.filter((r: Revisao) => !idsRevisoesAssociadas.includes(r.id));
    }

    retorno.ui!.events = [...eventosRevisao, ...tempState.ui!.events];
    retorno.present = [...eventosRevisao, ...tempState.ui!.events];
    retorno.remissoesExternas = inicializaRemissoesExternasAoAbrir(retorno.articulacao!);

    return retorno;
  }

  const events = new Eventos();

  events.add(StateType.ElementoRemovido, remover(state, getEvento(eventos, StateType.ElementoRemovido)));
  events.add(StateType.ElementoIncluido, incluir(state, getEvento(eventos, StateType.ElementoIncluido), getEvento(events.eventos, StateType.ElementoIncluido)));

  // A remoção refeita não passa por removeElemento: reaplica a invalidação a partir dos RemissaoInvalidada do lote (simétrico ao undo).
  const removidosDoLote = eventos
    .filter((ev: StateEvent) => ev.stateType === StateType.RemissaoInvalidada && ev.remissaoInvalidacao)
    .map((ev: StateEvent) => ev.remissaoInvalidacao!);
  if (removidosDoLote.length > 0) {
    const { novoRegistroRemissoes, eventosRemissao, novosAlertas } = construirEventosRemissaoParaRemocao(state.remissoes, state.articulacao, removidosDoLote);
    retorno.remissoes = novoRegistroRemissoes;
    events.eventos.push(...eventosRemissao);
    const alertasExistentes = retorno.ui!.alertas ?? [];
    retorno.ui!.alertas = [...alertasExistentes, ...novosAlertas.filter(a => !alertasExistentes.some(e => e.id === a.id))];
  }

  eventos
    .filter((ev: StateEvent) => ev.stateType === StateType.ElementoModificado)
    .forEach((ev: StateEvent) =>
      events.eventos.push({
        stateType: ev.renumeracaoAutomatica ? StateType.ElementoRenumerado : StateType.ElementoModificado,
        elementos: processarModificados(state, ev, 'REDO'),
      })
    );

  events.add(StateType.ElementoRenumerado, processaRenumerados(state, getEvento(eventos, StateType.ElementoRenumerado)));
  events.add(StateType.ElementoValidado, processaValidados(state, eventos));

  const elementosParaMarcar = getEvento(eventos, StateType.ElementoMarcado)?.elementos;
  if (elementosParaMarcar) {
    events.add(StateType.ElementoMarcado, elementosParaMarcar);
    events.add(StateType.ElementoSelecionado, [elementosParaMarcar[0]]);
  }

  events.add(StateType.SituacaoElementoModificada, getElementosAlteracaoASeremAtualizados(state.articulacao, getElementosRemovidosEIncluidos(events.eventos)));
  events.eventos.push({ stateType: StateType.SituacaoElementoModificada, elementos: processaSituacoesAlteradas(state, eventos) });

  const eventosRevisao = getEventosDeRevisao(eventos);
  if (eventosRevisao.length) {
    const idsRevisoesAssociadas = idsDasRevisoesDosEventos(eventosRevisao, retorno.revisoes);

    retorno.revisoes = state.revisoes?.filter((r: Revisao) => !idsRevisoesAssociadas.includes(r.id));
  }

  retorno.ui!.events = [...eventosRevisao, ...events.build()];
  retorno.present = [...eventosRevisao, ...events.build()];
  retorno.remissoesExternas = inicializaRemissoesExternasAoAbrir(retorno.articulacao!);

  // Só de tela (fora do present), simétrico ao desfazer (#1117).
  const linhasExcluidas = linhasDeExclusoesRetiradasSemEvento(eventos, retorno.ui!.events);
  linhasExcluidas.length && retorno.ui!.events.push({ stateType: StateType.ElementoRemovido, elementos: linhasExcluidas });

  return retorno;
};

// Pelo id da revisão de cada elemento do evento: o dispositivo pode ter outras revisões (a própria e as caronas) que não foram tratadas (#1117).
// Revisão recriada pelo refazer de outra ação tem outro id: nesse caso vale a do mesmo dispositivo.
const idsDasRevisoesDosEventos = (eventosRevisao: StateEvent[], revisoes: Revisao[] = []): string[] =>
  eventosRevisao
    .flatMap(se => se.elementos ?? [])
    .flatMap(e => {
      const id = (e.revisao as RevisaoElemento | undefined)?.id;
      return id && revisoes.some(r => r.id === id) ? [id] : findRevisoesByElementoUuid(revisoes, e.uuid).map(r => r.id);
    });

const getEventosDeRevisao = (eventos: StateEvent[]): StateEvent[] => {
  return eventos.filter((se: StateEvent) => [StateType.RevisaoAceita, StateType.RevisaoRejeitada, StateType.RevisaoAdicionalRejeitada].includes(se.stateType));
};
