import { Articulacao, Artigo, Dispositivo } from '../../../model/dispositivo/dispositivo';
import { isArtigo, isCaput } from '../../../model/dispositivo/tipo';
import { Elemento } from '../../../model/elemento';
import { createElemento, getElementos } from '../../../model/elemento/elementoUtil';
import { isAcaoPermitida, montaEMostraMensagensErro } from '../../../model/lexml/acao/acaoUtil';
import { MoverElementoAbaixo } from '../../../model/lexml/acao/moverElementoAbaixoAction';
import { MoverElementoAcima } from '../../../model/lexml/acao/moverElementoAcimaAction';
import { validaDispositivo } from '../../../model/lexml/dispositivo/dispositivoValidator';
import {
  buildListaDispositivos,
  findDispositivoByUuid,
  getArticulacao,
  getDispositivoAndFilhosAsLista,
  getDispositivoAnteriorNaSequenciaDeLeitura,
  isArticulacaoAlteracao,
} from '../../../model/lexml/hierarquia/hierarquiaUtil';
import { getIrmaoAgrupadorParaMover, SentidoMovimento } from '../../../model/lexml/hierarquia/irmaoAgrupadorParaMover';
import { buildId, buildIdCaputEAlteracao } from '../../../model/lexml/util/idUtil';
import { Counter } from '../../../util/counter';
import { MovimentoAgrupador, State, StateEvent, StateType } from '../../state';
import { Eventos } from '../evento/eventos';
import { ajustaReferencia } from '../util/reducerUtil';
import { buildPast } from '../util/stateReducerUtil';

// Mesma cobertura de resetUuidTodaArvore: o caput mantém o uuid.
export const listarSubarvoreComUuid = (dispositivo: Dispositivo, lista: Dispositivo[] = []): Dispositivo[] => {
  lista.push(dispositivo);
  dispositivo.filhos?.forEach(f => listarSubarvoreComUuid(f, lista));
  dispositivo.alteracoes?.filhos?.forEach(f => listarSubarvoreComUuid(f, lista));
  return lista;
};

// removeFilho/addFilhoOnPosition só mantêm a lista plana de artigos quando o filho é artigo; mover agrupador exige refazê-la.
const reordenaListaDeArtigos = (articulacao: Articulacao): void => {
  const artigos: Artigo[] = [];
  const coletar = (d: Dispositivo): void => d.filhos.forEach(f => (isArtigo(f) ? artigos.push(f as Artigo) : coletar(f)));
  coletar(articulacao);
  (articulacao as any)._artigos = artigos;
};

const atualizaIds = (dispositivo: Dispositivo): void =>
  getDispositivoAndFilhosAsLista(dispositivo).forEach(d => {
    d.id = buildId(d);
    isArtigo(d) && buildIdCaputEAlteracao(d);
  });

export interface ResultadoMovimentoAgrupador {
  eventos: Eventos;
  movimento: MovimentoAgrupador;
}

// Leva o agrupador a `posicaoDestino` (índice no pai sem ele) e monta os eventos; `uuids` reaplica os de um movimento anterior (desfazer/refazer).
export const executaMovimentoAgrupador = (agrupador: Dispositivo, posicaoDestino: number, uuids?: number[]): ResultadoMovimentoAgrupador => {
  const removidos = getElementos(agrupador, false, true);
  const subarvore = listarSubarvoreComUuid(agrupador);
  const uuidsAntes = subarvore.map(d => d.uuid!);

  const pai = agrupador.pai!;
  const posicaoAntes = pai.indexOf(agrupador);
  pai.removeFilho(agrupador);
  pai.addFilhoOnPosition(agrupador, posicaoDestino);

  // Uuid novo para o editor remover e recriar as linhas (com o mesmo uuid no lote, a remoção é ignorada).
  subarvore.forEach((d, i) => (d.uuid = uuids?.[i] ?? Counter.next()));
  const uuidsDepois = subarvore.map(d => d.uuid!);

  reordenaListaDeArtigos(getArticulacao(agrupador));
  pai.renumeraFilhos();
  // Só os irmãos entre a origem e o destino mudam de lugar.
  const deslocados = pai.filhos.filter(f => f !== agrupador).slice(Math.min(posicaoAntes, posicaoDestino), Math.max(posicaoAntes, posicaoDestino));
  [agrupador, ...deslocados].forEach(atualizaIds);

  const referencia = getDispositivoAnteriorNaSequenciaDeLeitura(agrupador, d => !isCaput(d) && !isArticulacaoAlteracao(d))!;

  const eventos = new Eventos();
  eventos.add(StateType.ElementoRemovido, removidos);
  eventos.setReferencia(createElemento(ajustaReferencia(referencia, agrupador)));
  eventos.add(
    StateType.ElementoIncluido,
    buildListaDispositivos(agrupador, []).map(d => {
      d.mensagens = validaDispositivo(d);
      return createElemento(d);
    })
  );
  eventos.add(
    StateType.ElementoRenumerado,
    deslocados.flatMap(d => getDispositivoAndFilhosAsLista(d)).map(d => createElemento(d))
  );

  return { eventos, movimento: { posicaoAntes, posicaoDepois: pai.indexOf(agrupador), uuidsAntes, uuidsDepois } };
};

// A linha incluída pelo resto do lote e retirada pelo movimento não pode ir à tela: no mesmo lote, o editor não remove o que incluiu.
export const retiraInclusoesDesfeitasPeloMovimento = (eventos: StateEvent[], eventosMovimento: StateEvent[]): StateEvent[] => {
  const removidos = new Set(eventosMovimento.filter(ev => ev.stateType === StateType.ElementoRemovido).flatMap(ev => (ev.elementos ?? []).map(e => e.uuid)));
  return eventos
    .map(ev => (ev.stateType === StateType.ElementoIncluido ? { ...ev, elementos: (ev.elementos ?? []).filter(e => !removidos.has(e.uuid)) } : ev))
    .filter(ev => ev.stateType !== StateType.ElementoIncluido || ev.elementos!.length);
};

export const getMovimentosAgrupadorDoHistorico = (eventos: StateEvent[] = []): MovimentoAgrupador[] =>
  eventos.filter(ev => ev.stateType === StateType.AgrupadorMovido && ev.movimentoAgrupador).map(ev => ev.movimentoAgrupador!);

// Desfazer volta à posição de antes com os uuids de antes; refazer repete o movimento com os de depois, para o histórico anterior continuar válido.
export const reaplicaMovimentoAgrupador = (state: State, movimento: MovimentoAgrupador, tipo: 'UNDO' | 'REDO'): StateEvent[] => {
  const desfazer = tipo === 'UNDO';
  const agrupador = findDispositivoByUuid(state.articulacao!, desfazer ? movimento.uuidsDepois[0] : movimento.uuidsAntes[0]);
  if (!agrupador?.pai) {
    return [];
  }

  const { eventos } = executaMovimentoAgrupador(agrupador, desfazer ? movimento.posicaoAntes : movimento.posicaoDepois, desfazer ? movimento.uuidsAntes : movimento.uuidsDepois);

  eventos.add(StateType.ElementoMarcado, [createElemento(agrupador)]);
  eventos.add(StateType.ElementoSelecionado, [createElemento(agrupador)]);
  return eventos.build();
};

export const moveAgrupador = (state: any, action: any, atual: Dispositivo, sentido: SentidoMovimento): State => {
  if (!isAcaoPermitida(atual, sentido === 'acima' ? MoverElementoAcima : MoverElementoAbaixo)) {
    return montaEMostraMensagensErro(atual, state);
  }

  const irmao = getIrmaoAgrupadorParaMover(atual, sentido);
  if (!irmao) {
    state.ui.events = [];
    return state;
  }

  // Com o agrupador ainda no lugar, o índice do irmão é o destino nos dois sentidos.
  const { eventos, movimento } = executaMovimentoAgrupador(atual, atual.pai!.indexOf(irmao));

  // Primeiro elemento marca o agrupador no editor; o segundo, em caso de "undo".
  eventos.add(StateType.ElementoMarcado, [createElemento(atual), action.atual as Elemento]);
  eventos.add(StateType.ElementoSelecionado, [createElemento(atual)]);

  // O histórico guarda só o marcador: desfazer e refazer não passam pelos caminhos genéricos de inclusão e remoção.
  const marcador: StateEvent = { stateType: StateType.AgrupadorMovido, movimentoAgrupador: movimento };

  return {
    articulacao: state.articulacao,
    modo: state.modo,
    past: buildPast(state, [marcador]),
    present: eventos.build(),
    future: [],
    ui: {
      events: eventos.build(),
      alertas: state.ui?.alertas,
    },
  };
};
