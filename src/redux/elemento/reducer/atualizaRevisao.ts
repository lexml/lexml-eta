import { getRevisoesElemento, isRevisaoDeExclusao } from './../util/revisaoUtil';
import { createElemento } from './../../../model/elemento/elementoUtil';
import { Elemento } from '../../../model/elemento';
import { REDO } from '../../../model/lexml/acao/redoAction';
import { UNDO } from '../../../model/lexml/acao/undoAction';
import { RENUMERAR_ELEMENTO } from '../../../model/lexml/acao/renumerarElementoAction';
import { TipoDispositivo } from '../../../model/lexml/tipo/tipoDispositivo';
import { Revisao, RevisaoElemento } from '../../../model/revisao/revisao';
import { formatDateTime } from '../../../util/date-util';
import { State, StateEvent, StateType } from '../../state';
import { getDispositivoFromElemento } from '../../../model/elemento/elementoUtil';
import {
  findRevisaoExibidaByElementoUuid,
  findRevisaoPropriaByElementoUuid,
  findRevisaoQueAcumulaByElementoUuid,
  findRevisoesSubordinadasByElementoUuid,
  identificarRevisaoElementoPai,
  buildDescricaoRevisaoDeModificacao,
  removeAtributosDoElemento,
  atualizaReferenciaElementoAnteriorSeNecessario,
  isRevisaoPrincipal,
  isRevisaoDeModificacao,
  associarRevisoesAosElementosDosEventos,
  anexarOperacaoRevisao,
  formatarOperacoesRevisao,
  getOperacaoDeMovimentacaoOuTransformacao,
  getOperacoesDaRevisao,
  getOperacoesRevisao,
  getPosicaoOriginalParaMovimentacao,
  getPosicaoDeOrigem,
  getReferenciaDeOrigem,
  getRevisoesElementoAssociadas,
  getUuidPaiEfetivoDoElemento,
  isMesmoTextoETitulo,
  reconciliarOperacoesRevisao,
  OPERACAO_ADICIONADO,
  OPERACAO_ALTERACAO_ROTULO,
  OPERACAO_ALTERADO,
  OPERACAO_EXCLUIDO,
  OPERACAO_MOVIDO,
  buildDescricaoRevisaoElemento,
  OperacaoRevisao,
  principalDoExcluido,
  excluidoImediatamenteAntes,
} from '../util/revisaoUtil';
import { aceitarRevisaoAction } from '../../../model/lexml/acao/aceitarRevisaoAction';
import { rejeitarRevisaoAction } from '../../../model/lexml/acao/rejeitarRevisaoAction';
import { APLICAR_REVISOES } from '../../../model/lexml/acao/aplicarRevisoes';
import { TipoMensagem } from '../../../model/lexml/util/mensagem';
import { ATUALIZAR_USUARIO } from '../../../model/lexml/acao/atualizarUsuarioAction';
import { ABRIR_ARTICULACAO } from '../../../model/lexml/acao/openArticulacaoAction';
import { VALIDAR_ARTICULACAO } from '../../../model/lexml/acao/validarArticulacaoAction';
import { getEvento } from '../evento/eventosUtil';
import { TEXTO_OMISSIS } from '../../../model/lexml/conteudo/textoOmissis';
import { SELECIONAR_PAGINA_ARTICULACAO } from '../../../model/lexml/acao/selecionarPaginaArticulacaoAction';
import { descartarCaronasDeDispositivosAusentes, reapontarRevisoesDeDispositivosVivos, reposicionarLinhasExcluidas } from '../util/reapontamentoRevisaoUtil';

export const atualizaRevisao = (state: State, actionType: any): State => {
  const numElementos = state.ui?.events.map(se => se.elementos).flat().length;
  if ([ABRIR_ARTICULACAO, ATUALIZAR_USUARIO, VALIDAR_ARTICULACAO].includes(actionType) || !state.emRevisao || !actionType || !numElementos) {
    return state;
  } else if ([APLICAR_REVISOES, SELECIONAR_PAGINA_ARTICULACAO].includes(actionType)) {
    associarRevisoesAosElementosDosEventos(state);
    return state;
  }

  if (UNDO === actionType && (state.past?.length || 0) < state.numEventosPassadosAntesDaRevisao!) {
    associarRevisoesAosElementosDosEventos(state);
    return state;
  }

  if (REDO === actionType && (state.past?.length || 0) <= state.numEventosPassadosAntesDaRevisao!) {
    associarRevisoesAosElementosDosEventos(state);
    return state;
  }

  if (state.ui?.message?.tipo === TipoMensagem.ERROR) {
    return state;
  }

  let revisoes: Revisao[] = [];
  const linhasReposicionadasDesfeitas: Elemento[] = [];
  if ((UNDO !== actionType || !isUndoDeRevisaoAceitaOuRejeitada(state)) && !isAcaoDeRevisaoRejeitada(state)) {
    revisoes.push(...processaEventosDeModificacao(state, actionType));
    // revisoes.push(...processaEventosDeRenumeracao(state, actionType, elementoAntesAcao));

    if (isAcaoMoverOuTransformar(state)) {
      revisoes.push(...processaEventosDeMoverOuTransformar(state, actionType));
    } else {
      revisoes.push(...processaEventosDeInclusao(state, actionType, linhasReposicionadasDesfeitas));
      revisoes.push(...processaEventosDeRemocao(state, actionType));
    }
  }
  revisoes = identificarRevisaoElementoPai(state, revisoes);

  // Ponto único: toda ação (inclusive desfazer, refazer e recusar) passa por aqui antes de recalcular ids e posições.
  reapontarRevisoesDeDispositivosVivos(state);
  // O excluído que acompanha o pai mantém a posição dentro dele: o grupo é reincluído na mesma ordem.
  const { eventos: eventosDasLinhasExcluidas, reposicionadas } = reposicionarLinhasExcluidas(state);

  if (existeEventoDeInclusaoOuExclusao(state)) {
    atualizarLexmlIdEmElementosDeRevisoes(state);
    atualizarPosicaoDeElementosEmRevisoes(state, reposicionadas);
  }

  state.revisoes!.push(...revisoes);

  eventosDasLinhasExcluidas.length && (state.ui = { ...state.ui!, events: [...state.ui!.events, ...eventosDasLinhasExcluidas] });
  // Só de tela e depois do processamento: entre os eventos da ação, a remoção viraria uma nova exclusão.
  linhasReposicionadasDesfeitas.length &&
    (state.ui = { ...state.ui!, events: [...state.ui!.events, { stateType: StateType.ElementoRemovido, elementos: linhasReposicionadasDesfeitas }] });
  descartarCaronasDeDispositivosAusentes(state);

  if ([RENUMERAR_ELEMENTO, UNDO, REDO].includes(actionType)) {
    atualizarLexmlIdAposRenumeracao(state);
  }

  atualizarDescricoesDasRevisoes(state);

  associarRevisoesAosElementosDosEventos(state);

  adicionarOpcoesAoMenu(state);

  return state;
};

// A descrição decorre das operações da revisão; recalculá-la aqui evita que fique desatualizada.
const atualizarDescricoesDasRevisoes = (state: State): void => {
  getRevisoesElemento(state.revisoes).forEach(r => {
    if (r.revisao) {
      r.descricao = buildDescricaoRevisaoElemento(r);
    }
  });
};

const isUndoDeRevisaoAceitaOuRejeitada = (state: State): boolean => {
  return !!state.future?.length && [StateType.RevisaoAceita, StateType.RevisaoRejeitada].includes(state.future[state.future.length - 1][0].stateType);
};

const isAcaoDeRevisaoRejeitada = (state: State): boolean => !!state.ui?.events.some(ev => ev.stateType === StateType.RevisaoRejeitada);

const processaEventosDeModificacao = (state: State, actionType: any): Revisao[] => {
  const eventos = getEventos(state, StateType.ElementoModificado);
  const uuidsSoMarcacao = new Set(eventos.filter(ev => ev.somenteMarcacaoRemissao).flatMap(ev => (ev.elementos ?? []).map(e => e.uuid)));

  const result: Revisao[] = [];
  const revisoesParaRemover: Revisao[] = [];

  getElementosFromEventos(eventos).forEach(e => {
    // A carona só guarda a movimentação do pai: a alteração do dispositivo vira revisão própria.
    const revisao = findRevisaoQueAcumulaByElementoUuid(state.revisoes, e.uuid);
    const exibida = findRevisaoExibidaByElementoUuid(state.revisoes, e.uuid);
    if (exibida && uuidsSoMarcacao.has(e.uuid)) {
      // Mantém operações, descrição, usuário e data: o usuário não alterou o texto.
      exibida.elementoAposRevisao = JSON.parse(JSON.stringify(e));
    } else if (revisao) {
      if (isRevisaoDeModificacao(revisao) && revisaoDeElementoComMesmoUuid2RotuloEConteudo(revisao, e)) {
        revisoesParaRemover.push(revisao);
      }
      revisao.elementoAposRevisao = JSON.parse(JSON.stringify(e));
      isRevisaoDeModificacao(revisao) && (revisao.descricao = buildDescricaoRevisaoDeModificacao(revisao));
      state.usuario && (revisao.usuario = state.usuario);
      revisao.dataHora = formatDateTime(new Date());
      if (revisao.elementoAntesRevisao && revisao.stateType !== StateType.ElementoRemovido) {
        let operacoes = anexarOperacaoRevisao(getOperacoesDaRevisao(state, revisao), OPERACAO_ALTERADO);
        const alteracaoRotulo = getOperacaoDeAlteracaoRotulo(state, actionType, e);
        alteracaoRotulo && (operacoes = anexarOperacaoRevisao(operacoes, alteracaoRotulo.nome, alteracaoRotulo.argumento));
        revisao.revisao = operacoes;
        reconciliarOperacoesRevisao(state, revisao);
        // Sem operações restantes nada sobrou da revisão: ela e as associadas deixam de existir.
        if (revisao.revisao === '') {
          revisoesParaRemover.push(...getRevisoesElementoAssociadas(state.revisoes, revisao));
        }
      }
    } else if (!uuidsSoMarcacao.has(e.uuid)) {
      const eAux = getElementoAntesModificacao(state, e);
      // Sem estado anterior, recusar a revisão não teria o que restaurar.
      if (eAux && !isAjusteTextoOmitido(eAux, e)) {
        const nova = new RevisaoElemento(actionType, StateType.ElementoModificado, '', state.usuario!, formatDateTime(new Date()), eAux, JSON.parse(JSON.stringify(e)));
        nova.revisao = getOperacoesDeNovaModificacao(state, actionType, e, eAux);
        result.push(nova);
      }
    }
  });

  state.revisoes = state.revisoes?.filter(r => !revisoesParaRemover.includes(r));

  return result;
};

// UNDO não entra: o `past` já não guarda o evento desfeito, e a reconciliação por id descarta a operação revertida.
const getOperacaoDeAlteracaoRotulo = (state: State, actionType: any, elemento: Elemento): OperacaoRevisao | undefined => {
  if (![RENUMERAR_ELEMENTO, REDO].includes(actionType)) {
    return undefined;
  }
  const anterior = getElementoAntesModificacao(state, elemento);
  return anterior && anterior.tipo === elemento.tipo && elemento.tipo !== TipoDispositivo.pena.tipo && anterior.rotulo !== elemento.rotulo
    ? { nome: OPERACAO_ALTERACAO_ROTULO, argumento: anterior.lexmlId }
    : undefined;
};

const getOperacoesDeNovaModificacao = (state: State, actionType: any, elemento: Elemento, anterior: Elemento | undefined): string => {
  const alteracaoRotulo = getOperacaoDeAlteracaoRotulo(state, actionType, elemento);
  if (!alteracaoRotulo) {
    return OPERACAO_ALTERADO;
  }
  const operacoes = anexarOperacaoRevisao('', alteracaoRotulo.nome, alteracaoRotulo.argumento);
  return !isMesmoTextoETitulo(anterior, elemento) ? anexarOperacaoRevisao(operacoes, OPERACAO_ALTERADO) : operacoes;
};

const isAjusteTextoOmitido = (eAntesRevisao: Elemento | undefined, eAposRevisao: Elemento): boolean => {
  // O texto omitido do dispositivo original pode possuir um span com a classe texto__omissis, que não deve ser considerado para fins de comparação de modificação.
  return !!(
    eAposRevisao.tipo === eAntesRevisao?.tipo &&
    eAposRevisao.conteudo?.texto?.includes(TEXTO_OMISSIS) &&
    eAntesRevisao?.conteudo?.texto?.includes(TEXTO_OMISSIS) &&
    eAposRevisao.conteudo?.texto?.replace('<span class="texto__omissis">', '').replace('</span>', '') === eAntesRevisao?.conteudo?.texto
  );
};

const processaEventosDeMoverOuTransformar = (state: State, actionType: any): Revisao[] => {
  const incluidos = getElementosFromEventos(getEventos(state, StateType.ElementoIncluido));
  const removidos = getElementosFromEventos(getEventos(state, StateType.ElementoRemovido));

  const result: Revisao[] = [];
  const revisoesParaRemover: Revisao[] = [];

  const montarNovaRevisao = (eAntesRevisao: Elemento, eAposRevisao: Elemento): RevisaoElemento => {
    const revInclusao = new RevisaoElemento(
      actionType,
      StateType.ElementoIncluido,
      '',
      state.usuario!,
      formatDateTime(new Date()),
      eAntesRevisao ? JSON.parse(JSON.stringify(eAntesRevisao)) : undefined,
      JSON.parse(JSON.stringify(eAposRevisao))
    );

    revInclusao.revisao = formatarOperacoesRevisao([getOperacaoDeMovimentacaoOuTransformacao(state, eAntesRevisao, eAposRevisao)]);
    revInclusao.origemAntesDeUuid2 = getReferenciaDeOrigem(state.articulacao!, eAntesRevisao, eAposRevisao);
    // revExclusao.idRevisaoAssociada = revInclusao.id;
    // revInclusao.idRevisaoAssociada = revExclusao.id;
    // result.push(revExclusao);
    return revInclusao;
  };

  // O primeiro removido é o dispositivo movido/transformado (a raiz da ação); os demais são descendentes que o acompanham.
  let revisaoDaRaiz: RevisaoElemento | undefined;

  removidos.forEach((e, index) => {
    const incluido = incluidos[index];
    acompanharNovaIdentidade(state, e, incluido, index === 0);

    if (index === 0) {
      revisaoDaRaiz = processaRaizMovidaOuTransformada(state, actionType, e, incluido, montarNovaRevisao, result, revisoesParaRemover);
      return;
    }

    // Grupo descartado (a raiz voltou ao original) não ganha caronas; a revisão própria do descendente nunca é absorvida.
    const jaTemCaronaDoGrupo =
      !!revisaoDaRaiz && findRevisoesSubordinadasByElementoUuid(state.revisoes, incluido.uuid).some(r => r.idRevisaoElementoPrincipal === revisaoDaRaiz!.id);
    if (revisaoDaRaiz && !jaTemCaronaDoGrupo) {
      const carona = montarNovaRevisao(e, incluido);
      carona.idRevisaoElementoPai = revisaoDaRaiz.id;
      carona.idRevisaoElementoPrincipal = revisaoDaRaiz.id;
      result.push(carona);
    }
  });

  state.revisoes = state.revisoes?.filter(r => !revisoesParaRemover.includes(r));

  return result;
};

// A movimentação troca o uuid de todo o grupo: as revisões já existentes do dispositivo passam a apontar para o novo.
// Todas as subordinadas (a principal do grupo pode estar fora do estado durante o processamento da raiz).
const acompanharNovaIdentidade = (state: State, removido: Elemento, incluido: Elemento, isRaiz: boolean): void => {
  const apos = (): Partial<Elemento> => {
    const e = JSON.parse(JSON.stringify(incluido));
    removeAtributosDoElemento(e);
    return e;
  };
  findRevisoesSubordinadasByElementoUuid(state.revisoes, removido.uuid).forEach(r => (r.elementoAposRevisao = apos()));
  if (isRaiz) {
    return;
  }
  const propria = findRevisaoPropriaByElementoUuid(state.revisoes, removido.uuid);
  if (propria && !isRevisaoDeExclusao(propria)) {
    propria.elementoAposRevisao = apos();
    if (isRevisaoDeModificacao(propria) && propria.elementoAntesRevisao) {
      // A recusa da alteração localiza o dispositivo pelo estado anterior.
      propria.elementoAntesRevisao.uuid = incluido.uuid;
      propria.elementoAntesRevisao.uuid2 = incluido.uuid2;
    }
  }
};

// A revisão própria da raiz acumula a operação desta ação; sem ela, nasce uma. Voltar ao original esvazia as operações e descarta o grupo.
const processaRaizMovidaOuTransformada = (
  state: State,
  actionType: any,
  e: Elemento,
  incluido: Elemento,
  montarNovaRevisao: (eAntesRevisao: Elemento, eAposRevisao: Elemento) => RevisaoElemento,
  result: Revisao[],
  revisoesParaRemover: Revisao[]
): RevisaoElemento | undefined => {
  const revisao = findRevisaoPropriaByElementoUuid(state.revisoes, e.uuid);
  if (!revisao) {
    const nova = montarNovaRevisao(e, incluido);
    result.push(nova);
    return nova;
  }

  state.revisoes = state.revisoes?.filter(r => r.id !== revisao.id);

  // Revisão de dispositivo adicionado (sem antes) já cobre a movimentação; as demais acumulam a operação desta ação.
  const operacao = revisao.elementoAntesRevisao ? getOperacaoDeMovimentacaoOuTransformacao(state, e, incluido) : undefined;

  revisao.stateType = StateType.ElementoIncluido;
  revisao.actionType = actionType;
  revisao.dataHora = formatDateTime(new Date());
  revisao.elementoAposRevisao = JSON.parse(JSON.stringify(incluido));
  removeAtributosDoElemento(revisao.elementoAposRevisao);
  revisao.usuario = state.usuario!;

  if (operacao) {
    // null é referência válida (era o último do pai): só a ausência (undefined) é recalculada.
    revisao.origemAntesDeUuid2 = revisao.origemAntesDeUuid2 !== undefined ? revisao.origemAntesDeUuid2 : getReferenciaDeOrigem(state.articulacao!, e, incluido);
    revisao.revisao = anexarOperacaoRevisao(getOperacoesDaRevisao(state, revisao), operacao.nome, operacao.argumento);
    reconciliarOperacoesRevisao(state, revisao);
    if (revisao.revisao === '') {
      revisoesParaRemover.push(...getRevisoesElementoAssociadas(state.revisoes, revisao));
      return undefined;
    }
  }

  result.push(revisao);
  return revisao;
};

const comOperacao = (revisao: RevisaoElemento, operacao: string): RevisaoElemento => {
  revisao.revisao = operacao;
  return revisao;
};

const adicionado = (revisao: RevisaoElemento): RevisaoElemento => comOperacao(revisao, OPERACAO_ADICIONADO);

const excluido = (revisao: RevisaoElemento): RevisaoElemento => comOperacao(revisao, OPERACAO_EXCLUIDO);

const processaEventosDeInclusao = (state: State, actionType: any, linhasReposicionadas: Elemento[]): Revisao[] => {
  const eventos = getEventos(state, StateType.ElementoIncluido);

  const result: Revisao[] = [];
  const revisoesParaRemover: Revisao[] = [];
  const elementosIncluidos = getElementosFromEventos(eventos);
  const uuidsElementosIncluidos = elementosIncluidos.map(e => e.uuid);

  // Exclusão que acompanhou o pai ganhou uuid novo (reposicionamento central): o desfazer a acha pelo uuid2 e tira a linha (#1117).

  getElementosFromEventos(eventos).forEach(e => {
    const revisao = findRevisaoQueAcumulaByElementoUuid(state.revisoes, e.uuid);
    const exclusaoReposicionada = revisao ? undefined : findExclusaoReposicionada(state.revisoes, e);
    if (revisao) {
      revisoesParaRemover.push(revisao);
    } else if (exclusaoReposicionada) {
      revisoesParaRemover.push(exclusaoReposicionada);
      linhasReposicionadas.push(JSON.parse(JSON.stringify(exclusaoReposicionada.elementoAposRevisao)));
    } else {
      if (!uuidsElementosIncluidos.includes(getUuidPaiEfetivoDoElemento(e))) {
        atualizaReferenciaElementoAnteriorSeNecessario(state.articulacao!, state.revisoes, e, 'inclusao');
      }
      result.push(
        adicionado(new RevisaoElemento(actionType, StateType.ElementoIncluido, '', state.usuario!, formatDateTime(new Date()), undefined, JSON.parse(JSON.stringify(e))))
      );
    }
  });

  state.revisoes = state.revisoes?.filter(r => !revisoesParaRemover.includes(r));

  return result;
};

const findExclusaoReposicionada = (revisoes: Revisao[] | undefined, e: Elemento): RevisaoElemento | undefined =>
  e.uuid2 ? getRevisoesElemento(revisoes).find(r => isRevisaoDeExclusao(r) && r.elementoAposRevisao.uuid2 === e.uuid2 && r.elementoAposRevisao.uuid !== e.uuid) : undefined;

const processaEventosDeRemocao = (state: State, actionType: any): Revisao[] => {
  const eventos = getEventos(state, StateType.ElementoRemovido);

  const result: Revisao[] = [];
  const revisoesParaRemover: Revisao[] = [];
  const elementosRemovidos = getElementosFromEventos(eventos);
  const uuidsElementosRemovidos = elementosRemovidos.map(e => e.uuid);

  elementosRemovidos.forEach(e => {
    // A carona fica: a recusa da movimentação do pai precisa do lugar e do tipo originais do excluído.
    const revisao = findRevisaoQueAcumulaByElementoUuid(state.revisoes, e.uuid);
    if (revisao) {
      revisoesParaRemover.push(revisao);
    } else {
      if (!uuidsElementosRemovidos.includes(getUuidPaiEfetivoDoElemento(e))) {
        atualizaReferenciaElementoAnteriorSeNecessario(state.articulacao!, state.revisoes, e, 'exclusao');
      }
      const eAux = JSON.parse(JSON.stringify(e)) as Elemento;
      result.push(excluido(new RevisaoElemento(actionType, StateType.ElementoRemovido, '', state.usuario!, formatDateTime(new Date()), eAux, { ...eAux, acoesPossiveis: [] })));
    }
  });

  state.revisoes = state.revisoes?.filter(r => !revisoesParaRemover.includes(r));

  return result;
};

const getEventos = (state: State, stateType: StateType): StateEvent[] => {
  return state.ui?.events.filter(se => se.stateType === stateType) || [];
};

const getElementosFromEventos = (eventos: StateEvent[]): Elemento[] => {
  return removeDuplicidades(eventos.map(se => se.elementos || []).flat());
};

const removeDuplicidades = (elementos: Elemento[]): Elemento[] => {
  const map = new Map<number, Elemento>();
  const result: Elemento[] = [];
  elementos.reverse().forEach(e => {
    if (!map.has(e.uuid!)) {
      map.set(e.uuid!, e);
      result.unshift(e);
    }
  });
  return result;
};

const revisaoDeElementoComMesmoUuid2RotuloEConteudo = (r: RevisaoElemento, e: Elemento): boolean => {
  return (
    r.elementoAntesRevisao?.uuid2 === e.uuid2 &&
    r.elementoAntesRevisao?.rotulo === e.rotulo &&
    r.elementoAntesRevisao?.conteudo?.texto === e.conteudo?.texto &&
    r.elementoAntesRevisao?.tituloDispositivo === e.tituloDispositivo &&
    r.elementoAntesRevisao?.hierarquia?.pai?.lexmlId === e.hierarquia?.pai?.lexmlId // Checa se elementos estão na mesma hierarquia
  );
};

const isAcaoMoverOuTransformar = (state: State): boolean => {
  const incluidos = getEventos(state, StateType.ElementoIncluido);
  const removidos = getEventos(state, StateType.ElementoRemovido);
  return !!incluidos.length && incluidos.length === removidos.length;
};

const getElementoAntesModificacao = (state: State, elemento: Elemento): Elemento | undefined => {
  const eventos = ([...(state.past ?? [])].pop() ?? []) as any as StateEvent[];
  const modificacoes = eventos.filter(se => se.stateType === StateType.ElementoModificado && se.elementos?.some(e => e.uuid === elemento.uuid));
  const modificacao = modificacoes.pop();
  return modificacao ? JSON.parse(JSON.stringify(modificacao.elementos![0])) : undefined;
};

const adicionarOpcoesAoMenu = (state: State): void => {
  state.ui?.events.forEach(se =>
    se.elementos?.filter(Boolean).forEach(e => {
      if (e.revisao && !(e.revisao as RevisaoElemento).idRevisaoElementoPrincipal) {
        e.acoesPossiveis = se.stateType === StateType.ElementoRemovido ? [] : [...(e.acoesPossiveis || [])];
        !e.acoesPossiveis.includes(aceitarRevisaoAction) && e.acoesPossiveis.push(aceitarRevisaoAction);
        !e.acoesPossiveis.includes(rejeitarRevisaoAction) && e.acoesPossiveis.push(rejeitarRevisaoAction);
      }
    })
  );
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const existeEventoDeInclusaoOuExclusao = (state: State): boolean => {
  const eventos = state.ui?.events || [];
  return eventos.some(se => se.stateType === StateType.ElementoIncluido || se.stateType === StateType.ElementoRemovido);
};

// Só o `apos`: o `antes` preserva o id de origem da revisão.
const atualizarLexmlIdAposRenumeracao = (state: State): void => {
  getRevisoesElemento(state.revisoes || [])
    .filter(r => !isRevisaoDeExclusao(r))
    .forEach(r => {
      const d = getDispositivoFromElemento(state.articulacao!, r.elementoAposRevisao);
      if (d?.pai) {
        r.elementoAposRevisao.lexmlId = d.id;
        r.elementoAposRevisao.hierarquia!.pai!.lexmlId = d.pai.id;
      }
    });
};

// A ementa e o preâmbulo têm id fixo e não ficam na articulação: não há id nem posição a recalcular.
const isDaParteInicial = (elemento: Partial<Elemento>): boolean => [TipoDispositivo.ementa.tipo, TipoDispositivo.preambulo.tipo].includes(elemento.tipo as string);

const atualizarLexmlIdEmElementosDeRevisoes = (state: State): void => {
  let revisoes = getRevisoesElemento(state.revisoes || []).filter(r => !isRevisaoDeExclusao(r) && !isDaParteInicial(r.elementoAposRevisao));

  revisoes.forEach(r => {
    const d = getDispositivoFromElemento(state.articulacao!, r.elementoAposRevisao);
    if (d) {
      const e = createElemento(d, false, true);
      r.elementoAposRevisao.lexmlId = d.id;
      r.elementoAposRevisao.hierarquia!.pai!.lexmlId = d.pai!.id;
      r.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura = JSON.parse(JSON.stringify(e.elementoAnteriorNaSequenciaDeLeitura));

      if (r.elementoAntesRevisao) {
        r.elementoAntesRevisao.lexmlId = d.id;
        r.elementoAntesRevisao.hierarquia!.pai!.lexmlId = d.pai!.id;
        r.elementoAntesRevisao.elementoAnteriorNaSequenciaDeLeitura = JSON.parse(JSON.stringify(e.elementoAnteriorNaSequenciaDeLeitura));
      }
    }
  });

  revisoes = getRevisoesElemento(state.revisoes || []).filter(r => isRevisaoPrincipal(r) && isRevisaoDeExclusao(r));
  revisoes.forEach(r => {
    const d = getDispositivoFromElemento(state.articulacao!, r.elementoAposRevisao.hierarquia!.pai!)!;
    if (d) {
      r.elementoAposRevisao.hierarquia!.pai!.lexmlId = d.id;
    }
  });
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const atualizarPosicaoDeElementosEmRevisoes = (state: State, reposicionadas: Set<RevisaoElemento> = new Set()): void => {
  const exclusoes = getRevisoesElemento(state.revisoes || []).filter(isRevisaoDeExclusao);
  const revisoes = exclusoes.filter(r => isRevisaoPrincipal(r) && !reposicionadas.has(r));
  const isRejeicao = !!state.ui?.events.some(ev => ev.stateType === StateType.RevisaoRejeitada);
  atualizarPosicaoDeElementosEmRevisoesByEvento(revisoes, getEvento(state.ui!.events, StateType.ElementoIncluido), isRejeicao, exclusoes);
  atualizarPosicaoDeElementosEmRevisoesByEvento(revisoes, getEvento(state.ui!.events, StateType.ElementoRemovido), isRejeicao, exclusoes);
  atualizarPosicaoOriginalDasMovimentacoes(state);
};

// O lugar de origem (`antes`) decorre da referência guardada na criação; recalculá-lo aqui o mantém certo após qualquer inclusão, remoção, undo ou redo.
const atualizarPosicaoOriginalDasMovimentacoes = (state: State): void => {
  getRevisoesElemento(state.revisoes || [])
    .filter(r => isRevisaoPrincipal(r) && !isRevisaoDeExclusao(r) && r.elementoAntesRevisao?.hierarquia && r.origemAntesDeUuid2 !== undefined)
    .forEach(r => {
      const origem = r.elementoAntesRevisao!.hierarquia!;
      const posicao = getPosicaoDeOrigem(state.articulacao!, r.elementoAntesRevisao!, r.elementoAposRevisao, r.origemAntesDeUuid2);
      if (posicao !== undefined && posicao !== origem.posicao) {
        origem.posicao = posicao;
        atualizarPosicaoOriginalNaOperacaoMovido(state, r);
      }
    });
};

const atualizarPosicaoOriginalNaOperacaoMovido = (state: State, revisao: RevisaoElemento): void => {
  const operacoes = getOperacoesRevisao(revisao.revisao);
  if (operacoes.some(o => o.nome === OPERACAO_MOVIDO)) {
    const posicao = String(getPosicaoOriginalParaMovimentacao(state, revisao.elementoAntesRevisao!, revisao.elementoAposRevisao));
    revisao.revisao = formatarOperacoesRevisao(operacoes.map(o => (o.nome === OPERACAO_MOVIDO ? { ...o, argumento: posicao } : o)));
  }
};

const atualizarPosicaoDeElementosEmRevisoesByEvento = (
  revisoes: RevisaoElemento[] = [],
  evento: StateEvent | undefined,
  isRejeicao = false,
  exclusoes: RevisaoElemento[] = []
): void => {
  if (!evento) {
    return;
  }
  const fator = evento.stateType === StateType.ElementoIncluido ? 1 : -1;
  const uuidsDoEvento = new Set((evento.elementos ?? []).map(e => e.uuid));
  // Na reinclusão por rejeição, o empate de posição se desfaz pela cadeia de "elemento anterior": só desloca o excluído que vinha depois.
  const fnCondicaoInclusao = (e: Elemento, posicaoAtual: number, r: RevisaoElemento): boolean =>
    e.hierarquia!.posicao! < posicaoAtual || (e.hierarquia!.posicao! === posicaoAtual && (!isRejeicao || vemDepoisDosElementos(r, uuidsDoEvento, revisoes, exclusoes)));
  const fnCondicaoExclusao = (e: Elemento, posicaoAtual: number): boolean => e.hierarquia!.posicao! < posicaoAtual;
  const fnCondicao2 = evento.stateType === StateType.ElementoIncluido ? fnCondicaoInclusao : fnCondicaoExclusao;
  revisoes.forEach(r => {
    const lexmlIdPai = r.elementoAposRevisao.hierarquia!.pai!.lexmlId;
    const posicaoAtual = r.elementoAposRevisao.hierarquia!.posicao!;
    const deslocamento = evento.elementos!.filter(e => e.hierarquia?.pai?.lexmlId === lexmlIdPai && fnCondicao2(e, posicaoAtual, r)).length * fator;
    r.elementoAposRevisao.hierarquia!.posicao! += deslocamento;
    // Na sessão `antes` e `apos` compartilham o objeto `hierarquia`; em revisão reconstruída ao abrir o arquivo, não.
    const hierarquiaAntes = r.elementoAntesRevisao?.hierarquia;
    if (hierarquiaAntes && hierarquiaAntes !== r.elementoAposRevisao.hierarquia) {
      hierarquiaAntes.posicao! += deslocamento;
    }
  });
};

// Segue a cadeia de "elemento anterior na leitura" entre excluídos vizinhos até achar (ou não) um dos elementos informados.
const vemDepoisDosElementos = (revisao: RevisaoElemento, uuids: Set<number | undefined>, principais: RevisaoElemento[], exclusoes: RevisaoElemento[]): boolean => {
  const visitadas = new Set<RevisaoElemento>();
  let atual: RevisaoElemento | undefined = revisao;
  while (atual && !visitadas.has(atual)) {
    visitadas.add(atual);
    const anterior = atual.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura;
    if (!anterior) {
      return false;
    }
    if (anterior.uuid !== undefined && uuids.has(anterior.uuid)) {
      return true;
    }
    atual = anterior.uuid2 === '_encadeado' ? excluidoImediatamenteAntes(atual, principais) : principalDoExcluido(anterior.uuid, exclusoes, atual);
  }
  return false;
};
