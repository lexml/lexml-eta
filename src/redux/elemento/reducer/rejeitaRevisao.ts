import { aplicarEmLote, isRevisaoDeModificacao } from './../util/revisaoUtil';
import { validaDispositivo } from '../../../model/lexml/dispositivo/dispositivoValidator';
import { updateIdDispositivoAndFilhos } from '../../../model/lexml/util/idUtil';
import { isCaput, isPena } from './../../../model/dispositivo/tipo';
import { Dispositivo } from '../../../model/dispositivo/dispositivo';
import { Elemento } from '../../../model/elemento/elemento';
import { Counter } from '../../../util/counter';
import {
  createElemento,
  createElementoValidado,
  criaListaElementosAfinsValidados,
  getDispositivoFromElemento,
  getElementos,
  listaDispositivosRenumerados,
} from '../../../model/elemento/elementoUtil';
import { getDispositivoAndFilhosAsLista, getDispositivoAnteriorNaSequenciaDeLeitura, getUltimoFilho } from '../../../model/lexml/hierarquia/hierarquiaUtil';
import { Revisao, RevisaoElemento } from '../../../model/revisao/revisao';
import { State, StateEvent, StateType } from '../../state';
import { buildEventoAtualizacaoElemento, getElementosRemovidosEIncluidos, unificarEvento } from '../evento/eventosUtil';
import { getElementosAlteracaoASeremAtualizados } from '../util/reducerUtil';
import {
  caronasDosDispositivos,
  findRevisaoExibidaByElementoUuid,
  findRevisaoPropriaByElementoUuid,
  findRevisaoDeExclusaoComElementoAnteriorApontandoPara,
  findUltimaRevisaoDoGrupo,
  getRevisoesElementoAssociadas,
  getOperacoesRevisao,
  getPosicaoDeOrigem,
  isMovimentacaoSemEfeito,
  isRevisaoDeTransformacao,
  isRevisaoPrincipal,
  OPERACAO_ALTERACAO_ROTULO,
  OPERACAO_ALTERADO,
  rotuloDoTipoPorNumero,
  tipoDoDescendenteDeslocado,
} from '../util/revisaoUtil';
import { buildPast } from '../util/stateReducerUtil';
import { ajustarAtributosAgrupadorIncluidoPorUndoRedo, ajustarHierarquivoAgrupadorIncluidoPorUndoRedo, incluir } from '../util/undoRedoReducerUtil';
import { agrupaElemento } from './agrupaElemento';
import { atualizaTextoElemento } from './atualizaTextoElemento';
import { removeElemento } from './removeElemento';
import { isRevisaoDeMovimentoDeAgrupador, rejeitaMovimentoAgrupador } from './rejeitaMovimentoAgrupador';

export const rejeitaRevisao = (state: any, action: any): State => {
  if (action.revisao || action.elemento) {
    return rejeitarRevisao(state, action);
  } else {
    return rejeitarRevisaoEmLote(state, state.revisoes);
  }
};

export const rejeitarRevisaoEmLote = (state: State, revisoes: Revisao[] = []): State =>
  aplicarEmLote(state, revisoes, (tempState, revisao) => rejeitarRevisao(tempState, { revisao }, false), 'rejeitar');

export const rejeitarRevisao = (state: any, action: any, descartarMovimentacoesSemEfeito = true): State => {
  const revisao = (action.revisao || findRevisaoExibidaByElementoUuid(state.revisoes, action.elemento.uuid)) as RevisaoElemento;
  // No agrupador, remover e reincluir passaria os filhos a outro agrupador (#1083).
  if (isRevisaoDeMovimentoDeAgrupador(state, revisao)) {
    return rejeitaMovimentoAgrupador(state, revisao);
  }
  const revisoesAssociadas = getRevisoesElementoAssociadas(state.revisoes, revisao);
  const idsRevisoesAssociadas = revisoesAssociadas.map(r => r.id);

  const elementos = revisoesAssociadas.map(r => {
    r.elementoAposRevisao.revisao = JSON.parse(JSON.stringify(r));
    return r.elementoAposRevisao as Elemento;
  });

  const eventos: StateEvent[] = [{ stateType: StateType.RevisaoRejeitada, elementos }];

  // As revisões próprias dos descendentes continuam pendentes (#1117); só saem as caronas do dispositivo que deixa de existir.
  if (!revisao.elementoAntesRevisao && revisao.stateType === StateType.ElementoIncluido) {
    idsRevisoesAssociadas.push(...caronasDosDispositivos(state.revisoes, revisoesAssociadas).map(r => r.id));
  }

  const tempState = { ...state, past: [] };

  eventos.push(...processaRevisoes(tempState, revisoesAssociadas.filter(isRevisaoPrincipal)));

  if (descartarMovimentacoesSemEfeito) {
    // Entram no mesmo evento de rejeição, que o undo/redo já sabe devolver/remover.
    const descartadas = state.revisoes
      .filter((r: Revisao) => !idsRevisoesAssociadas.includes(r.id) && isRevisaoPrincipal(r) && isMovimentacaoSemEfeito(state.articulacao!, r as RevisaoElemento))
      .flatMap((r: RevisaoElemento) => getRevisoesElementoAssociadas(state.revisoes, r));
    if (descartadas.length) {
      descartadas.forEach((r: RevisaoElemento) => {
        r.elementoAposRevisao.revisao = JSON.parse(JSON.stringify(r));
        elementos.push(r.elementoAposRevisao as Elemento);
      });
      idsRevisoesAssociadas.push(...descartadas.map((r: RevisaoElemento) => r.id));
      eventos.push({
        stateType: StateType.SituacaoElementoModificada,
        elementos: descartadas
          .map((r: RevisaoElemento) => getDispositivoFromElemento(state.articulacao!, r.elementoAposRevisao))
          .filter(Boolean)
          .map((d: any) => createElemento(d)),
      });
    }
  }

  const eventosPast = isRevisaoDeModificacao(revisao) ? montarEventosDeModificacaoParaHistorico(eventos, revisao, state) : eventos;

  return {
    ...state,
    past: buildPast(state, eventosPast),
    present: eventos,
    future: [],
    ui: {
      events: eventos,
      alertas: state.ui?.alertas,
    },
    revisoes: state.revisoes?.filter((r: Revisao) => !idsRevisoesAssociadas.includes(r.id)),
  };
};

const montarEventosDeModificacaoParaHistorico = (eventos: StateEvent[], revisao: RevisaoElemento, state: State): StateEvent[] => {
  // O PASSADO de evento de modificação (StateType.ElementoModificado) deve possuir 2 itens no array elemento:
  // Item 0: valor a ser retornado para a articulação em caso de UNDO
  // Item 1: valor a ser retornado para a articulação em caso de REDO
  const eventosPast = eventos.filter(ev => ev.stateType !== StateType.ElementoModificado) as StateEvent[];
  const dispositivo = getDispositivoFromElemento(state.articulacao!, revisao.elementoAposRevisao)!;
  eventosPast.push({ stateType: StateType.ElementoModificado, elementos: [revisao.elementoAposRevisao! as Elemento, revisao.elementoAntesRevisao as Elemento] });
  eventosPast.push({ stateType: StateType.ElementoValidado, elementos: criaListaElementosAfinsValidados(dispositivo, true) });
  return eventosPast;
};

const processaRevisoes = (state: State, revisoes: RevisaoElemento[]): StateEvent[] => {
  const eventos: StateEvent[] = [];

  revisoes.forEach(r => {
    r.stateType === StateType.ElementoModificado && eventos.push(...rejeitaModificacao(state, r));
    r.stateType === StateType.ElementoIncluido && eventos.push(...rejeitaInclusao(state, r));
    r.stateType === StateType.ElementoRemovido && eventos.push(...rejeitaExclusao(state, r));
  });

  return unificarEvento(state, eventos, StateType.ElementoRenumerado);
};

const rejeitaModificacao = (state: State, revisao: RevisaoElemento): StateEvent[] => {
  const operacoes = getOperacoesRevisao(revisao.revisao);
  if (!operacoes.some(o => o.nome === OPERACAO_ALTERACAO_ROTULO)) {
    return restauraTextoETitulo(state, revisao);
  }

  const eventosRotulo = restauraRotulo(state, revisao);
  const eventosTexto = operacoes.some(o => o.nome === OPERACAO_ALTERADO) ? restauraTextoETitulo(state, revisao) : [];
  // O evento de texto já traz o dispositivo com o rótulo restaurado.
  const textoModificou = eventosTexto.some(ev => ev.stateType === StateType.ElementoModificado);
  return [...eventosRotulo.filter(ev => !(textoModificou && ev.stateType === StateType.ElementoModificado)), ...eventosTexto];
};

// Devolve número, rótulo e ids (do dispositivo e dos descendentes) do snapshot anterior à renumeração.
const restauraRotulo = (state: State, revisao: RevisaoElemento): StateEvent[] => {
  const antes = revisao.elementoAntesRevisao!;
  const dispositivo = getDispositivoFromElemento(state.articulacao!, revisao.elementoAposRevisao, true);
  if (!dispositivo) {
    return [];
  }

  if (antes.numero !== undefined && antes.numero !== dispositivo.numero) {
    dispositivo.numero = antes.numero;
    dispositivo.rotulo = antes.rotulo;
    updateIdDispositivoAndFilhos(dispositivo);
  }

  const elemento = createElemento(dispositivo, true);
  elemento.mensagens = validaDispositivo(dispositivo);
  const eventos: StateEvent[] = [{ stateType: StateType.ElementoModificado, elementos: [elemento] }];

  const descendentes = getDispositivoAndFilhosAsLista(dispositivo)
    .slice(1)
    .map(d => createElemento(d));
  descendentes.length && eventos.push({ stateType: StateType.SituacaoElementoModificada, elementos: descendentes });

  eventos.push({ stateType: StateType.ElementoValidado, elementos: criaListaElementosAfinsValidados(dispositivo) });
  return eventos;
};

const restauraTextoETitulo = (state: State, revisao: RevisaoElemento): StateEvent[] => {
  const antes = revisao.elementoAntesRevisao;
  const dispositivo = antes ? getDispositivoFromElemento(state.articulacao!, antes, true) : undefined;
  const tituloMudou = !!dispositivo && dispositivo.tituloDispositivo !== antes!.tituloDispositivo;
  const rotuloMudou = !!dispositivo && isPena(dispositivo) && dispositivo.rotulo !== antes!.rotulo;

  // Título e rótulo (da pena) são restaurados antes do texto para que o elemento do evento já os traga.
  if (tituloMudou) {
    dispositivo!.tituloDispositivo = antes!.tituloDispositivo;
  }
  if (rotuloMudou) {
    dispositivo!.rotulo = antes!.rotulo;
  }

  const eventos = atualizaTextoElemento(state, { atual: revisao.elementoAntesRevisao }).ui?.events || [];

  // Sem mudança de texto o reducer de texto não emite nada, mas a linha precisa refletir o título e o rótulo.
  return (tituloMudou || rotuloMudou) && !eventos.length ? buildEventoAtualizacaoElemento(dispositivo!).build() : eventos;
};

// Movimentação/transformação recusada: o dispositivo volta com o estado de antes e os descendentes vivos com o estado atual,
// no tipo da carona (transformação); o uuid é o antigo da carona, ou um novo, para o editor não confundir com a linha que sai.
const montaGrupoParaReincluir = (state: State, revisao: RevisaoElemento, raiz: Dispositivo): Elemento[] => {
  const antes = revisao.elementoAntesRevisao as Elemento;
  const caronaPorUuid = new Map(
    getRevisoesElementoAssociadas(state.revisoes, revisao)
      .slice(1)
      .map(r => [r.elementoAposRevisao.uuid, r])
  );
  const novoUuid = new Map<number | undefined, number | undefined>([[raiz.uuid, antes.uuid]]);

  const descendentes = getElementos(raiz, false, true)
    .slice(1)
    .map(atual => {
      const carona = caronaPorUuid.get(atual.uuid);
      const elemento = JSON.parse(JSON.stringify(atual)) as Elemento;
      novoUuid.set(atual.uuid, carona?.elementoAntesRevisao?.uuid ?? Counter.next());
      // Sem carona (incluído depois, ou exclusão recusada em documento reaberto), ou transformado por conta própria depois dela
      // (a revisão própria continua pendente), o tipo segue o deslocamento da raiz.
      const propria = findRevisaoPropriaByElementoUuid(state.revisoes, atual.uuid);
      const caronaVale = !!carona?.elementoAntesRevisao && !(propria && isRevisaoDeTransformacao(propria));
      const tipoOriginal = caronaVale ? carona!.elementoAntesRevisao!.tipo : tipoDoDescendenteDeslocado(atual.tipo, raiz.tipo, antes.tipo);
      if (tipoOriginal && tipoOriginal !== atual.tipo) {
        elemento.tipo = tipoOriginal;
        elemento.rotulo = rotuloDoTipoPorNumero(tipoOriginal, elemento.hierarquia?.numero ?? elemento.numero) ?? carona?.elementoAntesRevisao?.rotulo ?? elemento.rotulo;
      }
      return elemento;
    });

  descendentes.forEach(e => {
    e.uuid = novoUuid.get(e.uuid);
    const pai = e.hierarquia?.pai;
    if (pai) {
      e.hierarquia!.pai = { ...pai, uuid: novoUuid.get(pai.uuid) ?? pai.uuid, uuidAlteracao: novoUuid.get(pai.uuidAlteracao) ?? pai.uuidAlteracao };
    }
  });

  return [antes, ...descendentes];
};

const rejeitaInclusao = (state: State, revisao: RevisaoElemento): StateEvent[] => {
  const dispositivoASerRemovido = getDispositivoFromElemento(state.articulacao!, revisao.elementoAposRevisao)!;
  const dispositivoAnterior = getDispositivoAnteriorNaSequenciaDeLeitura(dispositivoASerRemovido, d => !isCaput(d));
  // Lidos antes da remoção: depois dela os descendentes não estão mais na articulação.
  const grupoParaReincluir = revisao.elementoAntesRevisao ? montaGrupoParaReincluir(state, revisao, dispositivoASerRemovido) : undefined;
  const uuid2sDoGrupo = new Set(getDispositivoAndFilhosAsLista(dispositivoASerRemovido).map(d => d.uuid2));

  // Com elementoAntesRevisao é movimentação: o dispositivo é reincluído logo abaixo, então não há remissão a invalidar.
  const result =
    removeElemento(state, { atual: revisao.elementoAposRevisao, isRejeitandoRevisao: true, suprimirInvalidacaoRemissao: !!revisao.elementoAntesRevisao }).ui?.events || [];

  // Se existe elemento antes da revisão, então reinclui elemento (havia sido excluído por se tratar de uma movimentação)
  if (revisao.elementoAntesRevisao) {
    result.push(...rejeitaExclusao(state, revisao, grupoParaReincluir));
  }

  const ultimaRevisaoDoGrupo = findUltimaRevisaoDoGrupo(state.revisoes, revisao);
  const rAux2 = findRevisaoDeExclusaoComElementoAnteriorApontandoPara(state.revisoes, ultimaRevisaoDoGrupo.elementoAposRevisao);
  // Exclusão de subordinado do próprio dispositivo acompanha o pai (passo central de atualizaRevisao); só o vizinho excluído é reancorado.
  const isExclusaoDeSubordinado = !!rAux2 && uuid2sDoGrupo.has(rAux2.elementoAposRevisao.hierarquia?.pai?.uuid2);

  if (rAux2 && !isExclusaoDeSubordinado) {
    const e = dispositivoAnterior ? createElemento(dispositivoAnterior) : undefined;
    rAux2.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura = e ? JSON.parse(JSON.stringify(e)) : undefined;
    rAux2.elementoAntesRevisao!.elementoAnteriorNaSequenciaDeLeitura = e ? JSON.parse(JSON.stringify(e)) : undefined;
  }

  return result;
};

// Estado já sem o movido: a referência de origem dá o lugar certo mesmo que a posição guardada esteja defasada.
const atualizaPosicaoDeOrigem = (state: State, revisao: RevisaoElemento): void => {
  const antes = revisao.elementoAntesRevisao;
  const posicao = antes ? getPosicaoDeOrigem(state.articulacao!, antes, revisao.elementoAposRevisao, revisao.origemAntesDeUuid2) : undefined;
  if (antes?.hierarquia && posicao !== undefined) {
    antes.hierarquia.posicao = posicao;
  }
};

const rejeitaExclusao = (state: State, revisao: RevisaoElemento, grupoParaReincluir?: Elemento[]): StateEvent[] => {
  atualizaPosicaoDeOrigem(state, revisao);
  const revisoesAssociadas = getRevisoesElementoAssociadas(state.revisoes, revisao);
  const evento: StateEvent = { stateType: StateType.ElementoRemovido, elementos: grupoParaReincluir ?? revisoesAssociadas.map(r => r.elementoAntesRevisao as Elemento) };
  const eventoAux: StateEvent = { stateType: StateType.ElementoIncluido, elementos: [] };

  const result: StateEvent[] = [];

  const elementoASerIncluido = revisao.elementoAntesRevisao ?? revisao.elementoAposRevisao;

  if (elementoASerIncluido.agrupador) {
    let tempState: State = { ...state, past: [], present: [], future: [], ui: { events: [] } };
    tempState = agrupaElemento(tempState, {
      atual: elementoASerIncluido.elementoAnteriorNaSequenciaDeLeitura,
      novo: {
        tipo: elementoASerIncluido.tipo,
        uuid: elementoASerIncluido.uuid,
        posicao: 'depois',
        manterNoMesmoGrupoDeAspas: elementoASerIncluido.manterNoMesmoGrupoDeAspas,
      },
    });

    const ev: StateEvent = { stateType: StateType.SituacaoElementoModificada, elementos: [elementoASerIncluido as Elemento] };
    ajustarAtributosAgrupadorIncluidoPorUndoRedo(state.articulacao!, [ev], tempState.ui!.events);
    ajustarHierarquivoAgrupadorIncluidoPorUndoRedo(state.articulacao!, [ev], tempState.ui!.events);

    // Atualiza elemento que seja agrupador de artigo em alteração de norma em eventos de inclusão
    // Isso é necessário porque a rejeição da exclusão desse tipo de dispositivo pode ter alterado a hierarquia
    tempState
      .ui!.events!.filter(ev => ev.stateType === StateType.ElementoIncluido)
      .forEach(ev => {
        ev.elementos = ev.elementos?.map(e => {
          if (e.agrupador && e.dispositivoAlteracao) {
            const d = getDispositivoFromElemento(tempState.articulacao!, e)!;
            return createElemento(d);
          } else {
            return e;
          }
        });
      });

    result.push(...tempState.ui!.events!);
  } else {
    // Sem a referência a interface não acha onde desenhar a linha quando o elemento não traz o anterior na leitura (ex.: revisão nascida como modificação).
    result.push({ stateType: StateType.ElementoIncluido, elementos: incluir(state, evento, eventoAux), referencia: eventoAux.referencia });
  }

  atualizaReferenciaElementoAnteriorEmRevisoesDeExclusaoAposRejeicao(state, revisao, result[0].elementos![0]);

  const dispositivosRenumerados = listaDispositivosRenumerados(getDispositivoFromElemento(state.articulacao!, result[0].elementos![0])!);
  result.push({ stateType: StateType.ElementoRenumerado, elementos: dispositivosRenumerados.map(d => createElemento(d)) });

  result.push({ stateType: StateType.SituacaoElementoModificada, elementos: getElementosAlteracaoASeremAtualizados(state.articulacao!, getElementosRemovidosEIncluidos(result)) });
  result.push({ stateType: StateType.ElementoValidado, elementos: montarListaElementosValidados(state, result) });

  return result.filter(ev => ev.elementos?.length);
};

const atualizaReferenciaElementoAnteriorEmRevisoesDeExclusaoAposRejeicao = (state: State, revisao: RevisaoElemento, primeiroElementoReincluido: Elemento): void => {
  // Atualizar referência
  const dUltimoFilho = getUltimoFilho(getDispositivoFromElemento(state.articulacao!, primeiroElementoReincluido)!);
  const eUltimoFilho = createElemento(dUltimoFilho, false, true);
  const revisaoASerAtualizada = findRevisaoDeExclusaoComElementoAnteriorApontandoPara(
    state.revisoes?.filter(r => r.id !== revisao.id),
    eUltimoFilho
  );

  if (revisaoASerAtualizada && revisaoASerAtualizada.id !== revisao.id) {
    // Atualiza referência
    revisaoASerAtualizada.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura = JSON.parse(JSON.stringify(eUltimoFilho));
    revisaoASerAtualizada.elementoAntesRevisao!.elementoAnteriorNaSequenciaDeLeitura = JSON.parse(JSON.stringify(eUltimoFilho));

    // // Atualiza posição
    // if (isAtualizarPosicaoDeElementoExcluido(primeiroElementoReincluido, revisaoASerAtualizada.elementoAposRevisao)) {
    //   revisaoASerAtualizada.elementoAposRevisao.hierarquia!.posicao = primeiroElementoReincluido.hierarquia!.posicao! + 1;
    //   revisaoASerAtualizada.elementoAntesRevisao!.hierarquia!.posicao = primeiroElementoReincluido.hierarquia!.posicao! + 1;
    // }
  }
};

const montarListaElementosValidados = (state: State, result: StateEvent[]): Elemento[] => {
  return result
    .filter(ev => ev.stateType === StateType.ElementoIncluido)
    .map(ev => ev.elementos || [])
    .flat()
    .map(e => getDispositivoFromElemento(state.articulacao!, e)!)
    .map(d => createElementoValidado(d));
};
