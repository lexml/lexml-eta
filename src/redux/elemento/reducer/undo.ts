import { agrupaElemento } from './agrupaElemento';
import { removeElemento } from './removeElemento';
import { inicializaRemissoesExternasAoAbrir } from './inicializaRemissoesExternasAoAbrir';
import {
  ajustarAtributosAgrupadorIncluidoPorUndoRedo,
  isUndoRedoInclusaoExclusaoAgrupador,
  processaSituacoesAlteradas,
  processarRevisoesAceitasOuRejeitadas,
  ajustarHierarquivoAgrupadorIncluidoPorUndoRedo,
  getReferenciaParaReincluirAgrupador,
  isUndoRedoColarSubstituindo,
  linhasDeExclusoesDevolvidasSemEvento,
} from './../util/undoRedoReducerUtil';
import { State, StateEvent, StateType } from '../../state';
import { Eventos } from '../evento/eventos';
import { getElementosRemovidosEIncluidos, getEvento, unificarEvento } from '../evento/eventosUtil';
import { getElementosAlteracaoASeremAtualizados } from '../util/reducerUtil';
import { buildFuture } from '../util/stateReducerUtil';
import { incluir, processaRenumerados, processarModificados, processaValidados, remover } from '../util/undoRedoReducerUtil';
import { createElementoValidado, getDispositivoFromElemento } from '../../../model/elemento/elementoUtil';
import { findDispositivoByUuid } from '../../../model/lexml/hierarquia/hierarquiaUtil';
import { getMovimentosAgrupadorDoHistorico, reaplicaMovimentoAgrupador } from './moveAgrupador';

export const undo = (state: any): State => {
  if (state.past === undefined || state.past.length === 0) {
    state.ui.events = [];
    return state;
  }

  const eventos = state.past.pop();
  const future = buildFuture(state, eventos);

  const retorno: State = {
    articulacao: state.articulacao,
    modo: state.modo,
    past: state.past,
    present: [],
    future,
    ui: {
      events: [],
      alertas: state.ui?.alertas,
    },
    emRevisao: state.emRevisao,
    usuario: state.usuario,
    revisoes: state.revisoes,
    numEventosPassadosAntesDaRevisao: state.numEventosPassadosAntesDaRevisao,
    remissoes: state.remissoes,
  };

  // Antes dos caminhos especiais (o movimento cairia na inclusão/exclusão de agrupador). O movimento é desfeito primeiro;
  // o resto do lote (ex.: revisões da recusa) segue o caminho normal.
  const movimentosAgrupador = getMovimentosAgrupadorDoHistorico(eventos);
  if (movimentosAgrupador.length) {
    const eventosMovimento = [...movimentosAgrupador].reverse().flatMap(m => reaplicaMovimentoAgrupador(state, m, 'UNDO'));
    const resto = eventos.filter((ev: StateEvent) => ev.stateType !== StateType.AgrupadorMovido);
    const retornoResto = resto.length ? undo({ ...state, past: [...state.past, resto], future: [] }) : retorno;
    retornoResto.past = state.past;
    retornoResto.future = future;
    retornoResto.ui!.events = [...eventosMovimento, ...(resto.length ? retornoResto.ui!.events : [])];
    retornoResto.present = retornoResto.ui!.events;
    retornoResto.remissoesExternas = inicializaRemissoesExternasAoAbrir(retornoResto.articulacao!);
    return retornoResto;
  }

  if (isUndoRedoColarSubstituindo(eventos)) {
    const events = new Eventos();

    // inclui removidos
    events.add(StateType.ElementoIncluido, incluir(state, getEvento(eventos, StateType.ElementoRemovido), getEvento(events.eventos, StateType.ElementoIncluido)));

    // remove incluídos
    events.add(StateType.ElementoRemovido, remover(state, getEvento(eventos, StateType.ElementoIncluido)));

    // Sem isto, desfazer a rejeição de uma revisão cujo dispositivo volta com o mesmo id não devolve a revisão ao estado.
    const eventosRevisao = [
      ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoAceita),
      ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoRejeitada),
      ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoAdicionalRejeitada),
    ].filter(ev => ev.elementos?.length);

    retorno.ui!.events = [...eventosRevisao, ...events.build(), ...retorno.ui!.events];
    retorno.present = [...eventosRevisao, ...events.build(), ...retorno.present];

    return retorno;
  }

  if (isUndoRedoInclusaoExclusaoAgrupador(eventos)) {
    let tempState: State;
    tempState = { ...retorno };
    tempState.past = [];
    tempState.present = [];
    tempState.future = [];

    const eventosFiltrados = eventos.filter((ev: StateEvent) => ![StateType.RevisaoAceita, StateType.RevisaoRejeitada, StateType.RevisaoAdicionalRejeitada].includes(ev.stateType));

    if (eventosFiltrados[0].stateType === StateType.ElementoIncluido) {
      tempState = removeElemento(tempState, { atual: eventosFiltrados[0].elementos[0] });
    } else {
      const { atual, posicao } = getReferenciaParaReincluirAgrupador(state.articulacao, eventosFiltrados);
      const elementoASerIncluido = eventosFiltrados[0].elementos[0];
      tempState = agrupaElemento(tempState, {
        atual,
        novo: { tipo: elementoASerIncluido.tipo, uuid: elementoASerIncluido.uuid, posicao, manterNoMesmoGrupoDeAspas: elementoASerIncluido.manterNoMesmoGrupoDeAspas },
      });
      ajustarAtributosAgrupadorIncluidoPorUndoRedo(state.articulacao, eventosFiltrados, tempState.ui!.events);
      ajustarHierarquivoAgrupadorIncluidoPorUndoRedo(state.articulacao, eventosFiltrados, tempState.ui!.events);
    }

    const eventosRevisao = [
      ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoAceita),
      ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoRejeitada),
      ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoAdicionalRejeitada),
    ].filter(ev => ev.elementos?.length);

    retorno.ui!.events = [...eventosRevisao, ...tempState.ui!.events];
    retorno.present = [...eventosRevisao, ...tempState.ui!.events];
    retorno.remissoesExternas = inicializaRemissoesExternasAoAbrir(retorno.articulacao!);

    return retorno;
  }

  const events = new Eventos();

  events.add(StateType.ElementoRemovido, remover(state, getEvento(eventos, StateType.ElementoIncluido)));
  events.add(StateType.ElementoIncluido, incluir(state, getEvento(eventos, StateType.ElementoRemovido), getEvento(events.eventos, StateType.ElementoIncluido)));

  // A remoção emite um RemissaoInvalidada por dispositivo removido (raiz, descendentes e caput); todos são restaurados.
  const invalidacoes = eventos.filter((ev: StateEvent) => ev.stateType === StateType.RemissaoInvalidada && ev.remissaoInvalidacao).map((ev: StateEvent) => ev.remissaoInvalidacao!);
  if (invalidacoes.length > 0) {
    invalidacoes.forEach(remissaoInvalidacao => events.eventos.push({ stateType: StateType.RemissaoRestaurada, remissaoInvalidacao }));

    const uuidsRestaurados = new Set(invalidacoes.map(i => i.uuid));
    const lexmlIdsRestaurados = new Set(invalidacoes.map(i => i.lexmlId));
    // Pelo targetUuid (estável): uma entrada invalidada por outra ação, com id textual coincidente, continua inválida.
    const foiRestaurada = (r: any): boolean => r.valida === false && (r.targetUuid !== undefined ? uuidsRestaurados.has(r.targetUuid) : lexmlIdsRestaurados.has(r.targetLexmlId));

    // Restaura entradas valida:false → undefined e limpa mensagem de remissão inválida
    if (state.remissoes) {
      const novoRegistro: Record<number, any[]> = { ...state.remissoes };
      const sourceUuidsAfetados: number[] = [];

      for (const uuidStr of Object.keys(novoRegistro)) {
        const uuid = Number(uuidStr);
        const remissoes = novoRegistro[uuid];
        if (remissoes.some(foiRestaurada)) {
          novoRegistro[uuid] = remissoes.map((r: any) => {
            if (foiRestaurada(r)) {
              const copia = { ...r };
              delete copia.valida;
              return copia;
            }
            return r;
          });
          sourceUuidsAfetados.push(uuid);
        }
      }

      if (sourceUuidsAfetados.length > 0) {
        retorno.remissoes = novoRegistro;
        // Remove os alertas de remissão inválida dos dispositivos cujas remissões foram restauradas.
        const idsAlertasRestaurados = new Set(sourceUuidsAfetados.map(uuid => `alerta-remissao-invalida-${uuid}`));
        retorno.ui!.alertas = (retorno.ui!.alertas ?? []).filter((a: any) => !idsAlertasRestaurados.has(a.id));
        for (const sourceUuid of sourceUuidsAfetados) {
          const dispositivoOrigem = findDispositivoByUuid(state.articulacao, sourceUuid, true);
          if (dispositivoOrigem) {
            events.eventos.push({
              stateType: StateType.ElementoValidado,
              elementos: [createElementoValidado(dispositivoOrigem)],
            });
          }
        }
      }
    }
  }

  eventos
    .filter((ev: StateEvent) => ev.stateType === StateType.ElementoModificado)
    .forEach((ev: StateEvent) =>
      events.eventos.push({
        stateType: ev.renumeracaoAutomatica ? StateType.ElementoRenumerado : StateType.ElementoModificado,
        elementos: processarModificados(state, ev, 'UNDO'),
      })
    );

  events.add(StateType.ElementoRenumerado, processaRenumerados(state, getEvento(eventos, StateType.ElementoRenumerado)));
  events.add(StateType.ElementoValidado, processaValidados(state, eventos));

  const incluidos = events.get(StateType.ElementoIncluido);
  const primeiroElementoIncluidoEhAgrupador = !incluidos.elementos || !incluidos.elementos.length ? false : incluidos.elementos[0].agrupador;
  if (primeiroElementoIncluidoEhAgrupador) {
    events.add(StateType.ElementoMarcado, [incluidos.elementos![0]]);
    events.add(StateType.ElementoSelecionado, [incluidos.elementos![0]]);
  } else {
    const elementosParaMarcar = getEvento(eventos, StateType.ElementoMarcado)?.elementos?.filter(e => getDispositivoFromElemento(state.articulacao, e, true));
    if (elementosParaMarcar) {
      events.add(StateType.ElementoMarcado, [elementosParaMarcar[1], elementosParaMarcar[0]].filter(Boolean));
      events.add(StateType.ElementoSelecionado, [elementosParaMarcar[1]].filter(Boolean));
    }
  }

  events.add(StateType.SituacaoElementoModificada, events.get(StateType.ElementoIncluido).elementos || []);
  events.add(StateType.SituacaoElementoModificada, getElementosAlteracaoASeremAtualizados(state.articulacao, getElementosRemovidosEIncluidos(events.eventos)));
  events.add(StateType.SituacaoElementoModificada, processaSituacoesAlteradas(state, eventos));

  let eventosRevisao = [
    ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoAceita),
    ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoRejeitada),
    ...processarRevisoesAceitasOuRejeitadas(retorno, eventos, StateType.RevisaoAdicionalRejeitada),
  ].filter(ev => ev.elementos?.length);

  eventosRevisao = unificarEvento(retorno, eventosRevisao, StateType.ElementoIncluido);
  eventosRevisao = unificarEvento(retorno, eventosRevisao, StateType.SituacaoElementoModificada);
  eventosRevisao = unificarEvento(retorno, eventosRevisao, StateType.ElementoMarcado);

  retorno.ui!.events = [...eventosRevisao, ...events.build()];
  retorno.present = [...eventosRevisao, ...events.build()];
  retorno.remissoesExternas = inicializaRemissoesExternasAoAbrir(retorno.articulacao!);

  // Só de tela (fora do present), como as linhas excluídas reposicionadas (#1117).
  const linhasExcluidas = linhasDeExclusoesDevolvidasSemEvento(retorno, eventos, retorno.ui!.events);
  linhasExcluidas.length && retorno.ui!.events.push({ stateType: StateType.ElementoIncluido, elementos: linhasExcluidas });

  return retorno;
};
