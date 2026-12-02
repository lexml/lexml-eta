import { isArtigo, isCaput, isEmenta, isPena } from './../../../model/dispositivo/tipo';
import { Artigo, Dispositivo } from '../../../model/dispositivo/dispositivo';
import { isAgrupador, isIncisoCaput, isOmissis } from '../../../model/dispositivo/tipo';
import { Elemento } from '../../../model/elemento';
import { createElemento, createElementos, createElementoValidado, getDispositivoFromElemento, listaDispositivosRenumerados } from '../../../model/elemento/elementoUtil';
import { normalizaSeForOmissis } from '../../../model/lexml/conteudo/conteudoUtil';
import { createByInferencia, criaDispositivo, criaDispositivoCabecaAlteracao } from '../../../model/lexml/dispositivo/dispositivoLexmlFactory';
import { copiaFilhos, podeSerUltimaalteracao } from '../../../model/lexml/dispositivo/dispositivoLexmlUtil';
import {
  hasFilhos,
  irmaosMesmoTipo,
  isArtigoUnico,
  isDispositivoAlteracao,
  isDispositivoCabecaAlteracao,
  isParagrafoUnico,
  podeRenumerarFilhosAutomaticamente,
} from '../../../model/lexml/hierarquia/hierarquiaUtil';
import { TipoDispositivo } from '../../../model/lexml/tipo/tipoDispositivo';
import { buildId, updateIdDispositivoAndFilhos } from '../../../model/lexml/util/idUtil';
import { TipoMensagem } from '../../../model/lexml/util/mensagem';
import { State, StateType } from '../../state';
import { adicionaAposPena } from './adicionaAposPena';
import { remissoesDoArtigo } from './remissoesDoArtigo';
import { buildEventoAdicionarElemento } from '../evento/eventosUtil';
import { isNovoDispositivoDesmembrandoAtual, MENSAGEM_ARTIGO_ALTERACAO_SEM_FILHOS_PROPRIOS, naoPodeCriarFilho, textoFoiModificado } from '../util/reducerUtil';
import { removerMarcacaoRemissao } from '../../../util/html-util';
import { buildPast, retornaEstadoAtualComMensagem } from '../util/stateReducerUtil';
import { getDispositivoAnteriorNaSequenciaDeLeitura, getArtigo } from './../../../model/lexml/hierarquia/hierarquiaUtil';
import { TipoArtigo } from '../../../model/lexml/tipo/tipoArtigo';

const calculaPosicao = (atual: Dispositivo, posicao: string): number | undefined => {
  const posicaoAtual = atual.pai!.indexOf(atual);
  if (posicao === 'antes') {
    return posicaoAtual;
  }
  return posicaoAtual === atual.pai!.filhos.length - 1 ? undefined : posicaoAtual + 1;
};

const preencheNormaPelaRemissaoUnica = (state: any, artigo: Artigo): void => {
  const remissoes = remissoesDoArtigo(state.remissoesExternas, artigo);
  if (remissoes.length === 1 && !artigo.alteracoes!.base) {
    artigo.alteracoes!.base = remissoes[0].targetUrn;
  }
};

export const adicionaElemento = (state: any, action: any): State => {
  let textoModificado = false;
  let somenteMarcacaoRemissao = false;

  const refAtual = getDispositivoFromElemento(state.articulacao, action.atual, true);
  const atualCaputPosicaoFilho = refAtual && isArtigo(refAtual) && action.novo.tipo === TipoDispositivo.inciso.tipo ? (refAtual as TipoArtigo).caput : undefined;
  const atual = action.posicao === 'filho' && atualCaputPosicaoFilho ? atualCaputPosicaoFilho : refAtual;
  // A pena é o último filho, mas não é referência para incluir um novo filho: ele entra antes dela.
  const refUltimoFilho = atual && action.posicao === 'filho' ? [...atual.filhos].reverse().find(f => !isPena(f)) : undefined;

  if (atual === undefined) {
    state.ui.events = [];
    return state;
  }

  // Última pena do bloco com o indicador de fim ("(NR)") ou ação de bloco: segue o caminho dos demais dispositivos e sai do bloco.
  if (isPena(atual) && !action.subType && !podeSerUltimaalteracao(atual, action)) {
    return adicionaAposPena(state, action, atual);
  }

  // Defesa para quando a ação não vem do menu (que já não a oferece para artigo de alteração).
  if (action.posicao === 'filho' && isArtigo(refAtual!) && refAtual!.hasAlteracao() && [TipoDispositivo.inciso.tipo, TipoDispositivo.paragrafo.tipo].includes(action.novo.tipo)) {
    return retornaEstadoAtualComMensagem(state, { tipo: TipoMensagem.INFO, descricao: MENSAGEM_ARTIGO_ALTERACAO_SEM_FILHOS_PROPRIOS });
  }

  let ref =
    atual.pai!.indexOf(atual) === 0
      ? !action.posicao && atual.hasAlteracao()
        ? atual
        : isIncisoCaput(atual!) || isDispositivoCabecaAlteracao(atual!)
        ? atual.pai!.pai!
        : atual.pai
      : atual.pai!.filhos[atual.pai!.indexOf(atual) - 1];

  const originalmenteUnico = isArtigoUnico(atual) || isParagrafoUnico(atual);

  const elementoAtualOriginal = createElementoValidado(atual);

  const elementosRemovidos: Elemento[] = [];

  createElementos(elementosRemovidos, atual);

  if (textoFoiModificado(atual, action, state)) {
    const textoAnterior = atual.texto;
    atual.texto = !isDispositivoAlteracao(atual) ? action.atual.conteudo?.texto : normalizaSeForOmissis(action.atual.conteudo?.texto ?? '');
    textoModificado = true;
    somenteMarcacaoRemissao = removerMarcacaoRemissao(textoAnterior ?? '') === removerMarcacaoRemissao(atual.texto ?? '');
  }

  if (naoPodeCriarFilho(atual)) {
    return retornaEstadoAtualComMensagem(state, { tipo: TipoMensagem.INFO, descricao: 'Não é possível criar dispositivos nessa situação' });
  }

  const tinhaAlteracao = atual.hasAlteracao();
  let novo;

  if (action.posicao && action.posicao !== 'filho' && !isEmenta(atual)) {
    if (atual.tipo === action.novo.tipo) {
      novo =
        action.posicao === 'antes'
          ? criaDispositivo(atual.pai!, action.novo.tipo, undefined, calculaPosicao(atual, action.posicao))
          : criaDispositivo(atual.pai!, action.novo.tipo, atual); // depois
    } else if (isAgrupador(atual) && action.novo.tipo === TipoDispositivo.artigo.tipo) {
      if (action.posicao === 'antes') {
        const anterior = getDispositivoAnteriorNaSequenciaDeLeitura(atual);
        ref = anterior;
        const paiDoNovo = !anterior ? atual.pai! : isAgrupador(anterior!) ? anterior : isArtigo(anterior) ? anterior.pai! : getArtigo(anterior).pai!;
        const posicao = anterior && isAgrupador(anterior) ? 0 : undefined;
        const referencia = !anterior || isAgrupador(anterior) ? undefined : isArtigo(anterior) ? anterior : getArtigo(anterior);
        novo = criaDispositivo(paiDoNovo, action.novo.tipo, referencia, posicao);
      } else {
        novo = criaDispositivo(atual, action.novo.tipo, undefined, 0);
      }
    }
  } else if (atual.hasAlteracao()) {
    novo = criaDispositivoCabecaAlteracao(TipoDispositivo.artigo.tipo, atual.alteracoes!, undefined, 0);
  } else if (isEmenta(atual) && action.novo.tipo) {
    novo = criaDispositivo(state.articulacao, action.novo.tipo, undefined, 0);
  } else if (action.novo.tipo && atual.tipo !== action.novo.tipo) {
    novo = criaDispositivo(atual, action.novo.tipo, refUltimoFilho);
  } else {
    novo = createByInferencia(atual, action);
  }

  // Com detecção em andamento, o registro pode estar defasado: ela preenche a norma ao criar a remissão.
  if (!tinhaAlteracao && atual.hasAlteracao() && !action.aguardarDeteccaoExterna) {
    preencheNormaPelaRemissaoUnica(state, atual as Artigo);
  }

  if (isDispositivoCabecaAlteracao(novo)) {
    // novo.cabecaAlteracao = isDispositivoCabecaAlteracao(novo);
    novo.notaAlteracao = 'NR';
  }

  if (isDispositivoCabecaAlteracao(novo)) {
    novo.notaAlteracao = 'NR';
  }

  if (isNovoDispositivoDesmembrandoAtual(action.novo?.conteudo?.texto) && atual.tipo === novo.tipo && hasFilhos(atual)) {
    copiaFilhos(atual, novo);
  }

  if (isDispositivoAlteracao(novo)) {
    novo.createRotulo(novo);
    novo.id = buildId(novo);
    novo.mensagens?.push({ tipo: TipoMensagem.WARNING, descricao: `É necessário informar o rótulo do dispositivo` });
    novo.existeNaNormaAlterada = isDispositivoCabecaAlteracao(novo) || !podeRenumerarFilhosAutomaticamente(novo.pai);
  }

  novo.pai!.renumeraFilhos();

  updateIdDispositivoAndFilhos(novo.pai!);

  const eventos =
    action.posicao && action.posicao === 'antes'
      ? buildEventoAdicionarElemento(ref!, novo)
      : action.posicao === 'filho' && refUltimoFilho
      ? buildEventoAdicionarElemento(refUltimoFilho, novo)
      : action.posicao === 'filho' && !refUltimoFilho && isCaput(atual)
      ? buildEventoAdicionarElemento(atual.pai!, novo)
      : buildEventoAdicionarElemento(atual, novo);

  const elementoAtualAtualizado = createElementoValidado(atual);

  if (isNovoDispositivoDesmembrandoAtual(action.novo?.conteudo?.texto) && atual.tipo === novo.tipo && elementosRemovidos && elementosRemovidos.length > 0) {
    eventos.add(StateType.ElementoRemovido, elementosRemovidos);
  }

  if (isAgrupador(novo) && irmaosMesmoTipo(novo).length === 2) {
    const irmao = irmaosMesmoTipo(novo).filter(a => a !== novo);
    eventos.add(StateType.ElementoModificado, [createElemento(irmao[0]!)]);
  }

  if (textoModificado || isNovoDispositivoDesmembrandoAtual(action.novo?.conteudo?.texto)) {
    eventos.add(StateType.ElementoModificado, [elementoAtualOriginal, elementoAtualAtualizado]);
    // Só vale quando o evento traz apenas o dispositivo atual: a marca é do evento, não de cada elemento.
    const eventoModificado = eventos.get(StateType.ElementoModificado);
    if (somenteMarcacaoRemissao && !isNovoDispositivoDesmembrandoAtual(action.novo?.conteudo?.texto) && eventoModificado.elementos?.every(e => e.uuid === atual.uuid)) {
      eventoModificado.somenteMarcacaoRemissao = true;
    }
  }

  if (textoModificado || isNovoDispositivoDesmembrandoAtual(action.novo?.conteudo?.texto) || isOmissis(atual)) {
    eventos.add(StateType.ElementoValidado, [elementoAtualAtualizado]);
  }

  if (isArtigoUnico(atual) || originalmenteUnico) {
    eventos.add(StateType.ElementoValidado, [elementoAtualAtualizado]);
    eventos.add(StateType.ElementoRenumerado, [elementoAtualAtualizado]);
  }

  if (action.posicao && action.posicao === 'antes') {
    eventos.add(
      StateType.ElementoRenumerado,
      listaDispositivosRenumerados(novo).map(d => createElemento(d))
    );
  }

  // Enter no início do texto: o cursor fica no dispositivo que manteve o texto (o menu "antes" vai para o novo).
  const manterFocoNoAtual = action.manterFocoNoAtual && action.posicao === 'antes';
  eventos.add(StateType.ElementoMarcado, manterFocoNoAtual ? [createElemento(atual), createElemento(novo)] : [createElemento(novo), createElemento(atual)]);

  const builtEvents = eventos.build();
  return {
    articulacao: state.articulacao,
    modo: state.modo,
    past: buildPast(state, builtEvents),
    present: builtEvents,
    future: [],

    ui: {
      events: builtEvents,
      alertas: state.ui?.alertas,
    },
  };
};
