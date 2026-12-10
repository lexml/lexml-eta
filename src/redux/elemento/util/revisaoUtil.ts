import { Articulacao, Dispositivo } from '../../../model/dispositivo/dispositivo';
import { isArtigo, isCaput } from '../../../model/dispositivo/tipo';
import { Elemento, Referencia } from '../../../model/elemento';
import { getDispositivoFromElemento, createElemento, isElementoDispositivoAlteracao } from '../../../model/elemento/elementoUtil';
import { ADICIONAR_ELEMENTO } from '../../../model/lexml/acao/adicionarElementoAction';
import { ADICIONAR_ELEMENTOS_FROM_CLIPBOARD } from '../../../model/lexml/acao/AdicionarElementosFromClipboardAction';
import { ativarDesativarRevisaoAction } from '../../../model/lexml/acao/ativarDesativarRevisaoAction';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../model/lexml/acao/atualizarTextoElementoAction';
import { ATUALIZAR_TITULO_DISPOSITIVO } from '../../../model/lexml/acao/atualizarTituloDispositivoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../model/lexml/acao/moverElementoAcimaAction';
import { REDO } from '../../../model/lexml/acao/redoAction';
import { REMOVER_ELEMENTO } from '../../../model/lexml/acao/removerElementoAction';
import { UNDO } from '../../../model/lexml/acao/undoAction';
import {
  findDispositivoByUuid,
  findDispositivoByUuid2,
  getArticulacao,
  getDispositivoAndFilhosAsLista,
  getTiposAgrupadorArtigoOrdenados,
  getUltimoFilho,
  isArticulacaoAlteracao,
  isDispositivoAlteracao,
} from '../../../model/lexml/hierarquia/hierarquiaUtil';
import { converteNumeroArabicoParaLetra, converteNumeroArabicoParaRomano, formatarMilhares } from '../../../model/lexml/numeracao/numeracaoUtil';
import { TipoDispositivo } from '../../../model/lexml/tipo/tipoDispositivo';
import { Revisao, RevisaoElemento } from '../../../model/revisao/revisao';
import { State, StateEvent, StateType } from '../../state';
import { unificarEvento } from '../evento/eventosUtil';
import { buildPast } from './stateReducerUtil';

export const getRevisoesElemento = (revisoes: Revisao[] = []): RevisaoElemento[] => {
  return revisoes.filter(isRevisaoElemento).map(r => r as RevisaoElemento);
};

export const findRevisaoById = (revisoes: Revisao[] = [], idRevisao: string): Revisao | undefined => {
  return revisoes?.find(r => r.id === idRevisao);
};

// Qualquer revisão (a última) do uuid; no código, prefira a variante própria, de carona ou exibida, porque um dispositivo pode ter mais de uma.
export const findRevisaoByElementoUuid = (revisoes: Revisao[] = [], uuid = 0): RevisaoElemento | undefined => {
  return getRevisoesElemento(revisoes)
    .filter(r => r.elementoAposRevisao.uuid === uuid)
    .slice(-1)[0];
};

// Revisão própria: a principal do dispositivo, que o usuário vê, aceita e recusa (no máximo uma por dispositivo).
export const findRevisaoPropriaByElementoUuid = (revisoes: Revisao[] = [], uuid = 0): RevisaoElemento | undefined =>
  getRevisoesElemento(revisoes)
    .filter(r => r.elementoAposRevisao.uuid === uuid && isRevisaoPrincipal(r))
    .slice(-1)[0];

export const findRevisaoPropriaByElementoUuid2 = (revisoes: Revisao[] = [], uuid2 = ''): RevisaoElemento | undefined =>
  getRevisoesElemento(revisoes)
    .filter(r => r.elementoAposRevisao.uuid2 === uuid2 && isRevisaoPrincipal(r))
    .slice(-1)[0];

// Revisões subordinadas do dispositivo: caronas de movimentação/transformação ou membros de grupo de inclusão/exclusão.
export const findRevisoesSubordinadasByElementoUuid = (revisoes: Revisao[] = [], uuid = 0): RevisaoElemento[] =>
  getRevisoesElemento(revisoes).filter(r => r.elementoAposRevisao.uuid === uuid && !isRevisaoPrincipal(r));

// Carona: subordinada de um grupo de movimentação ou transformação; só serve para a recusa da principal do grupo.
export const isRevisaoDeCarona = (revisoes: Revisao[] = [], revisao: RevisaoElemento): boolean => {
  if (isRevisaoPrincipal(revisao)) {
    return false;
  }
  const principal = findRevisaoById(revisoes, revisao.idRevisaoElementoPrincipal!);
  return !!principal && (isRevisaoDeMovimentacao(principal) || isRevisaoDeTransformacao(principal));
};

export const findRevisoesDeCaronaByElementoUuid = (revisoes: Revisao[] = [], uuid = 0): RevisaoElemento[] =>
  findRevisoesSubordinadasByElementoUuid(revisoes, uuid).filter(r => isRevisaoDeCarona(revisoes, r));

// Revisão exibida no elemento: a própria; sem ela, a exclusão de que faz parte (o excluído também tem a carona do pai movido, e a
// ordem na lista não é garantida ao desfazer); senão, a última subordinada (com caronas aninhadas, todas descrevem movimentação/transformação).
export const findRevisaoExibidaByElementoUuid = (revisoes: Revisao[] = [], uuid = 0): RevisaoElemento | undefined => {
  const subordinadas = findRevisoesSubordinadasByElementoUuid(revisoes, uuid);
  return findRevisaoPropriaByElementoUuid(revisoes, uuid) ?? subordinadas.filter(isRevisaoDeExclusao).slice(-1)[0] ?? subordinadas.slice(-1)[0];
};

// Caronas dos dispositivos das revisões informadas, pelo uuid2 (o excluído reposicionado tem uuid novo, a carona não).
export const caronasDosDispositivos = (revisoes: Revisao[] = [], de: RevisaoElemento[]): RevisaoElemento[] => {
  const uuid2s = new Set(de.map(r => r.elementoAposRevisao.uuid2).filter(Boolean));
  return getRevisoesElemento(revisoes).filter(r => uuid2s.has(r.elementoAposRevisao.uuid2) && isRevisaoDeCarona(revisoes, r));
};

// Revisão que recebe uma nova ação do usuário no dispositivo: a própria, ou a de grupo de inclusão/exclusão; carona nunca acumula.
export const findRevisaoQueAcumulaByElementoUuid = (revisoes: Revisao[] = [], uuid = 0): RevisaoElemento | undefined => {
  const exibida = findRevisaoExibidaByElementoUuid(revisoes, uuid);
  return exibida && !isRevisaoDeCarona(revisoes, exibida) ? exibida : undefined;
};

export const findRevisaoByElementoUuidAndStateType = (revisoes: Revisao[] = [], uuid = 0, stateType: StateType): RevisaoElemento | undefined => {
  return getRevisoesElemento(revisoes)
    .filter(r => r.elementoAposRevisao.uuid === uuid && r.stateType === stateType)
    .slice(-1)[0];
};

export const findRevisaoByElementoUuid2 = (revisoes: Revisao[] = [], uuid2 = ''): RevisaoElemento | undefined => {
  return getRevisoesElemento(revisoes)
    .filter(r => r.elementoAposRevisao.uuid2 === uuid2)
    .slice(-1)[0];
};

export const findRevisoesByElementoUuid = (revisoes: Revisao[] = [], uuid = 0): RevisaoElemento[] => {
  return getRevisoesElemento(revisoes).filter(r => r.elementoAposRevisao.uuid === uuid);
};

export const findRevisoesByElementoUuid2 = (revisoes: Revisao[] = [], uuid2 = ''): RevisaoElemento[] => {
  return getRevisoesElemento(revisoes).filter(r => r.elementoAposRevisao.uuid2 === uuid2);
};

export const findRevisoesByElementoLexmlId = (revisoes: Revisao[] = [], lexmlId = ''): RevisaoElemento[] => {
  return getRevisoesElemento(revisoes).filter(r => r.elementoAposRevisao.lexmlId === lexmlId);
};

export const findRevisaoByElementoLexmlId = (revisoes: Revisao[] = [], lexmlId = '?'): RevisaoElemento | undefined => {
  return getRevisoesElemento(revisoes)
    .filter(r => r.elementoAposRevisao.lexmlId === lexmlId)
    .slice(-1)[0];
};

export const existeRevisaoParaElementos = (revisoes: Revisao[] = [], elementos: Elemento[]): boolean => {
  const revisoesElemento = getRevisoesElemento(revisoes);
  return elementos.some(e => revisoesElemento.some(r => r.elementoAposRevisao.uuid === e.uuid));
};

// No primeiro nível de um bloco de alteração o pai registrado é a articulação de alteração; o pai efetivo é o artigo hospedeiro.
export const getUuidPaiEfetivoDoElemento = (elemento?: Partial<Elemento>): number | undefined => {
  const pai = elemento?.hierarquia?.pai;
  return pai?.tipo === TipoDispositivo.articulacao.tipo && pai.uuidAlteracao !== undefined ? pai.uuidAlteracao : pai?.uuid;
};

export const identificarRevisaoElementoPai = (state: State, revisoes: Revisao[]): Revisao[] => {
  const result: Revisao[] = [];

  revisoes?.forEach(r => {
    if (isRevisaoElemento(r)) {
      const rAux = r as RevisaoElemento;
      const uuidPai = rAux.stateType === StateType.ElementoIncluido ? getUuidPaiElementoRevisado(state, rAux) : getUuidPaiEfetivoDoElemento(rAux.elementoAntesRevisao);
      const rPai = uuidPai ? findRevisaoExibidaByElementoUuid(rAux.actionType === ADICIONAR_ELEMENTO ? state.revisoes : revisoes, uuidPai) : undefined;
      if (rPai && isRevisaoMesmoStateType(rAux, rPai) && !isInclusaoEmGrupoDeMovimentacao(state, rAux, rPai)) {
        rAux.idRevisaoElementoPai = rPai.id;
        rAux.idRevisaoElementoPrincipal = findRevisaoElementoPrincipal(state, revisoes!, rPai)?.id;
      }
    }
    result.push(r);
  });

  return result;
};

// Dispositivo incluído dentro de movido/transformado tem revisão própria: o grupo da movimentação só reúne o que foi movido junto.
const isInclusaoEmGrupoDeMovimentacao = (state: State, revisao: RevisaoElemento, rPai: RevisaoElemento): boolean =>
  !revisao.elementoAntesRevisao && (isRevisaoDeMovimentacao(rPai) || isRevisaoDeTransformacao(rPai) || isRevisaoDeCarona(state.revisoes, rPai));

export const findRevisaoElementoPrincipal = (state: State, revisoes: Revisao[], rPai: RevisaoElemento): RevisaoElemento | undefined => {
  // A subordinada já sabe a principal do grupo, que pode estar fora das revisões novas da ação (grupo aninhado).
  const principalConhecida = rPai.idRevisaoElementoPrincipal ? findRevisaoById([...revisoes, ...(state.revisoes ?? [])], rPai.idRevisaoElementoPrincipal) : undefined;
  if (principalConhecida) {
    return principalConhecida as RevisaoElemento;
  }
  const uuid = rPai.stateType === StateType.ElementoIncluido ? getUuidPaiElementoRevisado(state, rPai) : getUuidPaiEfetivoDoElemento(rPai.elementoAntesRevisao);
  const rAux = rPai && findRevisaoExibidaByElementoUuid(revisoes, uuid);
  return rAux ? findRevisaoElementoPrincipal(state, revisoes, rAux) : rPai;
};

export const buildDescricaoRevisao = (revisao: Revisao): string => {
  return isRevisaoElemento(revisao) ? buildDescricaoRevisaoElemento(revisao as RevisaoElemento) : buildDescricaoRevisaoTexto(revisao);
};

export const mudouRotuloDaPena = (antes?: Partial<Elemento>, apos?: Partial<Elemento>): boolean =>
  !!antes && !!apos && antes.tipo === TipoDispositivo.pena.tipo && apos.tipo === TipoDispositivo.pena.tipo && antes.rotulo !== apos.rotulo;

// A descrição acompanha o que de fato mudou entre o elemento antes e depois da revisão.
export const buildDescricaoRevisaoDeModificacao = (revisao: RevisaoElemento): string => {
  const { elementoAntesRevisao: antes, elementoAposRevisao: apos } = revisao;
  const tituloMudou = !!antes && antes.tituloDispositivo !== apos.tituloDispositivo;
  const textoMudou = !antes || antes.conteudo?.texto !== apos.conteudo?.texto;

  if (mudouRotuloDaPena(antes, apos)) {
    return textoMudou ? 'Texto e rótulo do dispositivo foram alterados' : 'Rótulo do dispositivo foi alterado';
  }
  if (tituloMudou) {
    return textoMudou ? 'Texto e título do dispositivo foram alterados' : 'Título do dispositivo foi alterado';
  }
  return 'Texto do dispositivo foi alterado';
};

const mapperActionTypeToDescricao = {
  [ADICIONAR_ELEMENTO]: (): string => 'Dispositivo adicionado',
  [REMOVER_ELEMENTO]: (): string => 'Dispositivo removido',
  [ATUALIZAR_TEXTO_ELEMENTO]: (revisao: RevisaoElemento): string => buildDescricaoRevisaoDeModificacao(revisao),
  [ATUALIZAR_TITULO_DISPOSITIVO]: (revisao: RevisaoElemento): string => buildDescricaoRevisaoDeModificacao(revisao),
  [MOVER_ELEMENTO_ABAIXO]: (revisao: RevisaoElemento): string => buildDescricaoRevisaoFromMovimentacaoElemento(revisao),
  [MOVER_ELEMENTO_ACIMA]: (): string => 'Dispositivo movido',
  [ADICIONAR_ELEMENTOS_FROM_CLIPBOARD]: (revisao: RevisaoElemento): string => buildDescricaoRevisaoFromStateType(revisao),
  [UNDO]: (revisao: RevisaoElemento): string => buildDescricaoRevisaoFromStateType(revisao),
  [REDO]: (revisao: RevisaoElemento): string => buildDescricaoRevisaoFromStateType(revisao),
};

const mapperStateTypeToDescricao = {
  [StateType.ElementoIncluido]: (): string => 'Dispositivo adicionado',
  [StateType.ElementoRemovido]: (): string => 'Dispositivo removido',
  [StateType.ElementoModificado]: (revisao: RevisaoElemento): string => buildDescricaoRevisaoDeModificacao(revisao),
  // [StateType.ElementoMovido]: (): string => 'Dispositivo movido',
};

// Nível de um dispositivo como pai de inciso/alínea/item; o deslocamento do pai transformado é o dos descendentes (TAB/SHIFT_TAB).
const NIVEL_COMO_PAI: Record<string, number> = { Artigo: 0, Caput: 0, Paragrafo: 0, Inciso: 1, Alinea: 2, Item: 3 };
const TIPO_DO_NIVEL = ['', 'Inciso', 'Alinea', 'Item'];

export const nivelComoPai = (tipo: string | undefined): number | undefined => NIVEL_COMO_PAI[tipo ?? ''];

export const tipoDeslocado = (tipo: string | undefined, deslocamento: number): string | undefined => {
  const nivel = nivelComoPai(tipo);
  return deslocamento && nivel ? TIPO_DO_NIVEL[nivel + deslocamento] ?? tipo : tipo;
};

// Tipo do descendente quando o ancestral passa de `tipoDe` a `tipoPara`; ancestral fora da escala não desloca.
export const tipoDoDescendenteDeslocado = (tipo: string | undefined, tipoDe: string | undefined, tipoPara: string | undefined): string | undefined => {
  const de = nivelComoPai(tipoDe);
  const para = nivelComoPai(tipoPara);
  return de === undefined || para === undefined ? tipo : tipoDeslocado(tipo, para - de);
};

// A numeração (arábica) é a mesma em qualquer tipo; só o formato do rótulo muda.
export const rotuloDoTipoPorNumero = (tipo: string | undefined, numero: string | undefined): string | undefined => {
  if (!numero || !/^\d+$/.test(numero)) {
    return undefined;
  }
  const ordinal = parseInt(numero, 10) < 10;
  switch (tipo) {
    case 'Artigo':
      return ordinal ? `Art. ${numero}º` : `Art. ${formatarMilhares(numero)}.`;
    case 'Paragrafo':
      return ordinal ? `§ ${numero}º` : `§ ${numero}.`;
    case 'Inciso':
      return converteNumeroArabicoParaRomano(numero) + ' –';
    case 'Alinea':
      return converteNumeroArabicoParaLetra(numero) + ')';
    case 'Item':
      return numero + '.';
    default:
      return undefined;
  }
};

const isTipoAgrupadorDeArtigo = (tipo?: string): boolean => getTiposAgrupadorArtigoOrdenados().includes(tipo ?? '');

// Agrupador: o rótulo traz o nome do tipo ("CAPÍTULO II", "Seção I").
export const rotuloDoAgrupadorPorNumero = (tipo: string | undefined, numero: string | undefined): string | undefined => {
  const descricao = isTipoAgrupadorDeArtigo(tipo) ? Object.values(TipoDispositivo).find(t => t.tipo === tipo)?.descricao : undefined;
  if (!descricao || !numero || !/^\d+$/.test(numero)) {
    return undefined;
  }
  return `${['Secao', 'Subsecao'].includes(tipo!) ? descricao : descricao.toLocaleUpperCase()} ${converteNumeroArabicoParaRomano(numero)}`;
};

const nomeDoTipoNaRevisao = (nome: string): string =>
  Object.values(TipoDispositivo)
    .find(t => t.tipo.toLowerCase() === nome)
    ?.descricao?.toLowerCase() ?? nome;

// Só usa o que o arquivo guarda; em alteração de norma o rótulo anterior não se deduz da posição (Novo/Existente não é gravado).
const trechoDeMovimentacao = (revisao: RevisaoElemento, posicaoOriginal?: string): string => {
  const apos = revisao.elementoAposRevisao;
  const rotuloAgrupador = isElementoDispositivoAlteracao(apos) ? undefined : rotuloDoAgrupadorPorNumero(apos.tipo, posicaoOriginal);
  if (rotuloAgrupador) {
    return `movido (antes era "${rotuloAgrupador}")`;
  }
  const rotulo = isElementoDispositivoAlteracao(apos) ? undefined : rotuloDoTipoPorNumero(apos.tipo, posicaoOriginal);
  return rotulo ? `movido (antes era "${apos.tipo} ${rotulo}")` : `movido (posição original ${posicaoOriginal})`;
};

const trechoDaOperacao = (revisao: RevisaoElemento, operacao: OperacaoRevisao): string | undefined => {
  switch (operacao.nome) {
    case OPERACAO_MOVIDO:
      return trechoDeMovimentacao(revisao, operacao.argumento);
    case OPERACAO_TRANSFORMADO:
      return `transformado (antes era "${nomeDoTipoNaRevisao(operacao.argumento ?? '')}")`;
    case OPERACAO_ALTERADO:
      return 'texto alterado';
    case OPERACAO_ALTERACAO_ROTULO: {
      const anterior = revisao.elementoAntesRevisao?.rotulo;
      return `rótulo alterado${anterior ? ` (rótulo antes era "${anterior}")` : ''}`;
    }
    default:
      return undefined;
  }
};

// Devolve undefined quando as operações não bastam (sem atributo, ou só alteração de rótulo): vale a descrição de sempre.
export const buildDescricaoPorOperacoes = (revisao: RevisaoElemento): string | undefined => {
  const operacoes = getOperacoesRevisao(revisao.revisao);
  const tem = (...nomes: string[]): boolean => operacoes.some(o => nomes.includes(o.nome));
  if (tem(OPERACAO_EXCLUIDO)) {
    return 'Dispositivo removido';
  }
  if (tem(OPERACAO_ADICIONADO)) {
    return 'Dispositivo adicionado';
  }
  if (!tem(OPERACAO_MOVIDO, OPERACAO_TRANSFORMADO)) {
    return tem(OPERACAO_ALTERADO) && !tem(OPERACAO_ALTERACAO_ROTULO) ? buildDescricaoRevisaoDeModificacao(revisao) : undefined;
  }
  const principais = operacoes.filter(o => o.nome === OPERACAO_MOVIDO || o.nome === OPERACAO_TRANSFORMADO);
  const trechos = [...principais, ...operacoes.filter(o => !principais.includes(o))].map(o => trechoDaOperacao(revisao, o)).filter((t): t is string => !!t);
  return `Dispositivo ${trechos.length > 1 ? `${trechos.slice(0, -1).join(', ')} e ${trechos[trechos.length - 1]}` : trechos[0]}`;
};

export const buildDescricaoRevisaoElemento = (revisao: RevisaoElemento): string => {
  const porOperacoes = buildDescricaoPorOperacoes(revisao);
  if (porOperacoes) {
    return porOperacoes;
  }
  if (revisao.stateType === StateType.ElementoModificado && getOperacoesRevisao(revisao.revisao).some(o => o.nome === OPERACAO_ALTERACAO_ROTULO)) {
    return buildDescricaoRevisaoDeRotulo(revisao);
  }
  const fn = mapperActionTypeToDescricao[revisao.actionType];
  return fn ? mapperActionTypeToDescricao[revisao.actionType](revisao) : buildDescricaoRevisaoFromStateType(revisao);
};

export const buildDescricaoRevisaoTexto = (revisao: Revisao): string => {
  return revisao.descricao ?? '';
};

const buildDescricaoRevisaoDeRotulo = (revisao: RevisaoElemento): string => {
  const rotuloAnterior = revisao.elementoAntesRevisao?.rotulo;
  const combinada = getOperacoesRevisao(revisao.revisao).some(o => o.nome === OPERACAO_ALTERADO);
  return `${combinada ? 'Rótulo e texto do dispositivo foram alterados' : 'Rótulo do dispositivo foi alterado'}${rotuloAnterior ? ` (rótulo antes era "${rotuloAnterior}")` : ''}`;
};

export const buildDescricaoRevisaoFromMovimentacaoElemento = (revisao: RevisaoElemento): string => {
  const { tipo, rotulo } = revisao.elementoAntesRevisao || { tipo: '', numero: 0 };
  return `Dispositivo movido${tipo ? ` (antes era "${tipo} ${rotulo}")` : ''}`;
};

export const buildDescricaoRevisaoFromStateType = (revisao: RevisaoElemento, elementoAposRevisao?: Elemento): string => {
  const isUndoRedoDeMovimentacao = revisao.elementoAntesRevisao && elementoAposRevisao && revisao.elementoAntesRevisao.numero !== elementoAposRevisao.numero;
  return isUndoRedoDeMovimentacao ? buildDescricaoRevisaoFromMovimentacaoElemento(revisao) : mapperStateTypeToDescricao[revisao.stateType](revisao);
};

const getUuidPaiElementoRevisado = (state: State, revisao: RevisaoElemento): number => {
  // return revisao.elementoAposRevisao.hierarquia?.pai?.uuid || 0;
  return getUuidPai(state, revisao.elementoAposRevisao) || 0;
};

const getUuidPai = (state: State, elemento?: Partial<Elemento>): number | undefined => {
  const d = getDispositivoFromElemento(state.articulacao!, elemento!)!;
  if (!d) {
    return undefined;
  } else if (isDispositivoAlteracao(d)) {
    return isArticulacaoAlteracao(d.pai!) || isCaput(d.pai!) ? d.pai?.pai?.uuid : d.pai?.uuid;
  } else {
    return isCaput(d.pai!) ? d.pai?.pai?.uuid : d.pai?.uuid;
  }
};

const isRevisaoMesmoStateType = (r: RevisaoElemento, rPai: RevisaoElemento): boolean => {
  return r.stateType !== StateType.ElementoModificado && r.stateType === rPai.stateType;
};

export const getRevisoesElementoAssociadas = (revisoes: Revisao[] = [], revisao: RevisaoElemento): RevisaoElemento[] => {
  return [revisao, ...getRevisoesElemento(revisoes).filter(r => r.idRevisaoElementoPrincipal === revisao.id)];
};

// Com o estado, só os dispositivos vivos: a carona de um subordinado excluído não tem linha própria (a linha é da exclusão pendente).
export const getElementosFromRevisoes = (revisoes: Revisao[] = [], state?: State): Elemento[] => {
  const revisoesElemento = revisoes.filter(isRevisaoElemento).map(r => r as RevisaoElemento);
  if (!state) {
    return revisoesElemento.map(r => r.elementoAposRevisao as Elemento);
  }
  return revisoesElemento
    .map(r => getDispositivoFromElemento(state.articulacao!, r.elementoAposRevisao))
    .filter((d): d is Dispositivo => !!d)
    .map(d => createElemento(d));
};

export const getRevisoesFromElementos = (elementos: Elemento[] = []): RevisaoElemento[] => elementos!.map(e => e.revisao! as RevisaoElemento);

export const isRevisaoElemento = (revisao: Revisao): boolean => 'elementoAposRevisao' in revisao;

export const isRevisaoJustificativa = (revisao: Revisao): boolean => !isRevisaoElemento(revisao);

export const existeFilhoExcluidoOuAlteradoDuranteRevisao = (state: State, dispositivo: Dispositivo): boolean => {
  if (!state.revisoes?.length) {
    return false;
  }
  const uuids = getDispositivoAndFilhosAsLista(dispositivo).map(d => d.uuid);
  // A carona só acompanha a movimentação/transformação do pai: não é subordinado removido nem alterado (a transformação mantém o uuid).
  return state.revisoes
    .filter(isRevisaoElemento)
    .map(r => r as RevisaoElemento)
    .filter(r => !isRevisaoDeCarona(state.revisoes, r))
    .some(r => uuids.includes(r.elementoAntesRevisao?.uuid) || uuids.includes(getUuidPaiEfetivoDoElemento(r.elementoAntesRevisao)));
};

// Regra única de "remoção impedida": a guarda do reducer e o menu do dispositivo a consultam.
export const isRemocaoImpedidaPorSubordinadoRevisado = (state: State, dispositivo: Dispositivo): boolean =>
  !!state.emRevisao && existeFilhoExcluidoOuAlteradoDuranteRevisao(state, dispositivo);

export const isRevisaoPrincipal = (revisao: Revisao): boolean => isRevisaoElemento(revisao) && !(revisao as RevisaoElemento).idRevisaoElementoPrincipal;

export const existeRevisaoCriadaPorExclusao = (revisoes: Revisao[] = []): boolean => revisoes.some(r => isRevisaoDeExclusao(r as RevisaoElemento));

export enum RevisaoJustificativaEnum {
  JustificativaAlterada = 'Justificação Alterada',
}

export enum RevisaoTextoLivreEnum {
  TextoLivreAlterado = 'Texto Livre Alterado',
}

export const ordernarRevisoes = (revisoes: Revisao[] = []): Revisao[] => {
  const result: Revisao[] = revisoes.filter(r => isRevisaoElemento(r) && !isRevisaoDeExclusao(r as RevisaoElemento));
  result.push(...getRevisoesDeExclusaoOrdenadasPorUuid(revisoes));
  result.push(...revisoes.filter(isRevisaoJustificativa));
  return result;
};

const getRevisoesDeExclusaoOrdenadasPorUuid = (revisoes: Revisao[] = []): Revisao[] => {
  return revisoes
    .filter(r => isRevisaoElemento(r) && isRevisaoDeExclusao(r as RevisaoElemento))
    .sort((r1, r2) => (r1 as RevisaoElemento).elementoAposRevisao.uuid! - (r2 as RevisaoElemento).elementoAposRevisao.uuid!);
};

export const isRevisaoDeExclusao = (revisao: RevisaoElemento): boolean => revisao.stateType === StateType.ElementoRemovido;

// O anterior pode ser um descendente do excluído (o último filho): a revisão que importa é a da principal do grupo.
export const principalDoExcluido = (uuid: number | undefined, exclusoes: RevisaoElemento[], atual: RevisaoElemento): RevisaoElemento | undefined => {
  const encontrada = uuid === undefined ? undefined : exclusoes.find(r => r !== atual && r.elementoAposRevisao.uuid === uuid);
  return encontrada?.idRevisaoElementoPrincipal ? exclusoes.find(r => r.id === encontrada.idRevisaoElementoPrincipal) : encontrada;
};

// Em documento reaberto o encadeamento não tem uuid: o anterior é o excluído que o precede no mesmo lugar.
export const excluidoImediatamenteAntes = (revisao: RevisaoElemento, principais: RevisaoElemento[]): RevisaoElemento | undefined => {
  const h = revisao.elementoAposRevisao.hierarquia;
  return principais
    .slice(0, principais.indexOf(revisao))
    .reverse()
    .find(p => p.elementoAposRevisao.hierarquia?.posicao === h?.posicao && p.elementoAposRevisao.hierarquia?.pai?.lexmlId === h?.pai?.lexmlId);
};

export const removeAtributosDoElemento = (elemento: Partial<Elemento> | undefined): void => {
  if (!elemento) {
    return;
  }

  delete elemento.acoesPossiveis;
  delete elemento.tiposAgrupadoresQuePodemSerInseridosAntes;
  delete elemento.tiposAgrupadoresQuePodemSerInseridosDepois;

  removeAtributosDoElementoAnteriorNaSequenciaDeLeitura(elemento.elementoAnteriorNaSequenciaDeLeitura);
};

const atributosPermitidos = ['tipo', 'uuid', 'uuid2', 'lexmlId', 'conteudo', 'descricaoSituacao', 'uuidAlteracao', 'uuid2Alteracao', 'existeNaNormaAlterada'];

export const removeAtributosDoElementoAnteriorNaSequenciaDeLeitura = (elemento: Partial<Elemento> | undefined): void => {
  if (!elemento) {
    return;
  }

  for (const key in elemento) {
    if (!atributosPermitidos.includes(key)) {
      delete elemento[key];
    }
  }
};

export const getQuantidadeRevisoes = (revisoes: Revisao[] = []): number => {
  return revisoes.filter(isRevisaoPrincipal).length;
};

export const getQuantidadeRevisoesJustificativa = (revisoes: Revisao[] = []): number => {
  return revisoes.filter(e => e.descricao === RevisaoJustificativaEnum.JustificativaAlterada).length;
};

export const mostrarDialogDisclaimerRevisao = (): void => {
  if (localStorage.getItem('naoMostrarNovamenteDisclaimerMarcaAlteracao') !== 'true') {
    const dialog = document.createElement('sl-dialog');
    dialog.label = 'Marcas de revisão';
    const botoesHtml = ` <sl-button slot="footer" variant="primary" id="closeButton">Fechar</sl-button>`;
    dialog.innerHTML = `
      Todas as alterações realizadas no texto serão registradas e ficarão disponíveis para consulta.
      Esta é uma versão inicial da funcionalidade de controle de alterações/marcas de revisão.
      <br><br>
      <sl-switch id="chk-nao-mostrar-modal-novamente">Não mostrar mais essa mensagem</sl-switch>
    `.concat(botoesHtml);
    document.body.appendChild(dialog);
    dialog.show();

    dialog.addEventListener('sl-request-close', (event: any) => {
      if (event.detail.source === 'overlay') {
        event.preventDefault();
      }
    });

    const chkNaoMostrarNovamente = dialog.querySelector('#chk-nao-mostrar-modal-novamente') as any;
    chkNaoMostrarNovamente?.addEventListener('sl-change', () => {
      salvaNoNavegadorOpcaoNaoMostrarNovamente();
    });

    const closeButton = dialog.querySelector('#closeButton[slot="footer"]');
    closeButton?.addEventListener('click', () => {
      dialog.hide();
      dialog.remove();
    });
  }
};

export const getQuantidadeRevisoesTextoLivre = (revisoes: Revisao[] = []): number => {
  return revisoes.filter(e => e.descricao === RevisaoTextoLivreEnum.TextoLivreAlterado).length;
};

export const getQuantidadeRevisoesAll = (revisoesDispositivos: Revisao[] = []): number => {
  const cursorCode = 65279;

  const listaRevisoes = document.querySelectorAll('ins, del') || [];
  const revisoes = [] as any;

  for (let index = 0; index < listaRevisoes.length; index++) {
    const revisao = listaRevisoes[index] as any;
    if (revisao.innerText?.charCodeAt(0) !== cursorCode) {
      revisoes.push(revisao);
    }
  }

  return revisoes.length + getQuantidadeRevisoes(revisoesDispositivos);
};

const salvaNoNavegadorOpcaoNaoMostrarNovamente = (): void => {
  const checkbox = document.getElementById('chk-nao-mostrar-modal-novamente') as any;
  if (checkbox) {
    localStorage.setItem('naoMostrarNovamenteDisclaimerMarcaAlteracao', checkbox.checked ? 'true' : 'false');
  }
};

export const ativarDesativarMarcaDeRevisao = (rootStore: any, quantidade: number): void => {
  rootStore.dispatch(ativarDesativarRevisaoAction.execute(quantidade));
};

export const atualizaQuantidadeRevisao = (revisoes: Revisao[] = [], element: any): void => {
  const quantidade = getQuantidadeRevisoes(revisoes);
  if (element) {
    element.innerHTML = quantidade;
  }
};

export const atualizaQuantidadeRevisaoTextoRico = (quantidade: number, element: any): void => {
  if (element) {
    element.innerHTML = quantidade;
  }
};

export const setCheckedElement = (element: any, checked: boolean): void => {
  if (element) {
    if (checked) {
      element.setAttribute('checked', '');
    } else {
      element.removeAttribute('checked');
    }
  }
};

export const atualizaReferenciaElementoAnteriorSeNecessario = (articulacao: Articulacao, revisoes: Revisao[] = [], elemento: Elemento, tipoProcessamento: string): void => {
  // Procura o elemento anterior ao excluído/incluído nos elementos anteriores das outras revisões.
  const rAux = findRevisaoDeExclusaoComElementoAnteriorApontandoPara(revisoes, elemento.elementoAnteriorNaSequenciaDeLeitura!);
  if (rAux) {
    if (tipoProcessamento === 'exclusao') {
      // O excluído entra depois do último da cadeia de excluídos que partem do mesmo anterior, e não depois do primeiro.
      const ultimaDaCadeia = seguirCadeiaDeExcluidos(revisoes, rAux);
      elemento.elementoAnteriorNaSequenciaDeLeitura = JSON.parse(JSON.stringify(findUltimaRevisaoDoGrupo(revisoes, ultimaDaCadeia).elementoAposRevisao));
      removeAtributosDoElementoAnteriorNaSequenciaDeLeitura(elemento.elementoAnteriorNaSequenciaDeLeitura!);
    } else {
      // Pega o último filho do elemento incluído e utiliza como elemento anterior da revisão principal (rAux)
      const dPrimeiroElementoIncluido = getDispositivoFromElemento(articulacao, elemento)!;
      const ultimoFilho = createElemento(getUltimoFilho(dPrimeiroElementoIncluido));
      removeAtributosDoElementoAnteriorNaSequenciaDeLeitura(ultimoFilho);
      rAux.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura = ultimoFilho;
      rAux.elementoAntesRevisao!.elementoAnteriorNaSequenciaDeLeitura = ultimoFilho;

      const ePrimeiroElementoIncluido = createElemento(dPrimeiroElementoIncluido);
      if (isAtualizarPosicaoDeElementoExcluido(ePrimeiroElementoIncluido, rAux.elementoAposRevisao)) {
        rAux.elementoAposRevisao.hierarquia!.posicao = ePrimeiroElementoIncluido.hierarquia!.posicao! + 1;
        rAux.elementoAntesRevisao!.hierarquia!.posicao = ePrimeiroElementoIncluido.hierarquia!.posicao! + 1;
      }
    }
  }
};

export const findRevisaoDeExclusaoComElementoAnteriorApontandoPara = (revisoes: Revisao[] = [], elementoAnteriorNaSequenciaDeLeitura: Referencia): RevisaoElemento | undefined => {
  return revisoes
    .filter(isRevisaoElemento)
    .map(r => r as RevisaoElemento)
    .filter(isRevisaoDeExclusao)
    .find(r => r.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura!.uuid === elementoAnteriorNaSequenciaDeLeitura.uuid);
};

export const findUltimaRevisaoDoGrupo = (revisoes: Revisao[] = [], revisao: RevisaoElemento): RevisaoElemento => {
  return (
    revisoes
      .map(r => r as RevisaoElemento)
      .filter(r => r.idRevisaoElementoPrincipal === revisao.id)
      .slice(-1)[0] || revisao
  );
};

// Excluídos vizinhos formam uma cadeia: cada um tem como anterior o último elemento do excluído que o precede.
const seguirCadeiaDeExcluidos = (revisoes: Revisao[], inicio: RevisaoElemento): RevisaoElemento => {
  const principais = revisoes
    .filter(isRevisaoElemento)
    .map(r => r as RevisaoElemento)
    .filter(r => isRevisaoDeExclusao(r) && isRevisaoPrincipal(r));
  const visitadas = new Set<RevisaoElemento>();
  let atual = inicio;
  while (!visitadas.has(atual)) {
    visitadas.add(atual);
    const ultimoDoGrupo = findUltimaRevisaoDoGrupo(revisoes, atual).elementoAposRevisao;
    const seguinte = principais.find(r => !visitadas.has(r) && r.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura?.uuid === ultimoDoGrupo.uuid);
    if (!seguinte) {
      break;
    }
    atual = seguinte;
  }
  return atual;
};

export const isRevisaoDeMovimentacao = (revisao: Revisao): boolean => {
  const r = revisao as RevisaoElemento;
  return !!(
    isRevisaoElemento(revisao) &&
    r.stateType === StateType.ElementoIncluido &&
    r.elementoAntesRevisao &&
    r.elementoAposRevisao &&
    r.elementoAntesRevisao.tipo === r.elementoAposRevisao.tipo
  );
};

export const isRevisaoDeTransformacao = (revisao: Revisao): boolean => {
  const r = revisao as RevisaoElemento;
  return !!(isRevisaoElemento(revisao) && r.elementoAntesRevisao && r.elementoAposRevisao && r.elementoAntesRevisao.tipo !== r.elementoAposRevisao.tipo);
};

export const isRevisaoDeModificacao = (revisao: Revisao): boolean => {
  return isRevisaoElemento(revisao) && (revisao as RevisaoElemento).stateType === StateType.ElementoModificado;
};

// Modificação, ou movimentação/transformação que também alterou o texto: nos dois casos há texto anterior para comparar.
export const isRevisaoComTextoAlterado = (revisao: Revisao): boolean => {
  if (isRevisaoDeModificacao(revisao)) {
    return true;
  }
  const r = revisao as RevisaoElemento;
  return isRevisaoElemento(revisao) && !!r.elementoAntesRevisao && getOperacoesRevisao(r.revisao).some(o => o.nome === OPERACAO_ALTERADO);
};

export const isAtualizarPosicaoDeElementoExcluido = (elementoIncluido: Elemento, elementoExcluido: Partial<Elemento>): boolean => {
  return elementoIncluido.hierarquia?.pai?.lexmlId === elementoExcluido.hierarquia?.pai?.lexmlId && elementoIncluido.uuid! < elementoExcluido.uuid!;
};

export const associarRevisoesAosElementosDosEventos = (state: State): void => {
  state.ui?.events
    .filter(se => se.stateType !== StateType.RevisaoRejeitada)
    .filter(se => se.stateType !== StateType.RevisaoAdicionalRejeitada)
    .forEach(se => associarRevisoesAosElementos(state.revisoes, se.elementos));
};

export const associarRevisoesAosElementos = (revisoes: Revisao[] = [], elementos: Elemento[] = []): void => {
  elementos.filter(Boolean).forEach(e => {
    const r = findRevisaoExibidaByElementoUuid(revisoes, e.uuid);
    e.revisao = r ? JSON.parse(JSON.stringify(r)) : undefined;
  });
};

/**
 * Aceitar/recusar todas: uma revisão principal por vez, do dispositivo mais interno para o mais externo, cada uma vendo só as
 * revisões ainda pendentes; assim a recusa de um movido/transformado considera os subordinados no estado final (#1117).
 */
// O excluído não está na árvore: conta pelo pai registrado na revisão.
const profundidade = (state: State, revisao: RevisaoElemento): number => {
  const raiz = state.articulacao;
  const vivo = raiz ? getDispositivoFromElemento(raiz, revisao.elementoAposRevisao) : undefined;
  let d = vivo ?? (raiz ? localizaPaiDeOrigem(raiz, revisao.elementoAposRevisao.hierarquia?.pai) : undefined);
  let n = vivo ? 0 : 1;
  while (d?.pai) {
    n++;
    d = d.pai;
  }
  return n;
};

// O `nivel` é o recuo da linha (agrupador e artigo valem 0): com agrupador no empate, o conteúdo vem antes dele (#1083).
const desempateDeAgrupador = (state: State, a: RevisaoElemento, b: RevisaoElemento): number =>
  isTipoAgrupadorDeArtigo(a.elementoAposRevisao.tipo) || isTipoAgrupadorDeArtigo(b.elementoAposRevisao.tipo) ? profundidade(state, b) - profundidade(state, a) : 0;

export const aplicarEmLote = (state: State, revisoes: Revisao[], aplicar: (tempState: State, revisao: RevisaoElemento) => State, operacao: 'aceitar' | 'rejeitar'): State => {
  const tempStates: State[] = [];
  let pendentes = state.revisoes ?? [];
  const principais = getRevisoesElemento(revisoes)
    .filter(isRevisaoPrincipal)
    .sort((a, b) => (b.elementoAposRevisao.nivel ?? 0) - (a.elementoAposRevisao.nivel ?? 0) || desempateDeAgrupador(state, a, b));

  principais.forEach(revisao => {
    if (!pendentes.some(r => r.id === revisao.id)) {
      return;
    }
    const tempState = { ...state, revisoes: pendentes, past: [], present: [], future: [], ui: { ...state.ui!, events: [] } };
    const resultado = aplicar(tempState, revisao);
    tempStates.push(resultado);
    pendentes = resultado.revisoes ?? [];
  });

  compensarInclusoesRetiradasNoLote(tempStates);
  const merged = mergeEventosStatesAposAceitarOuRejeitarMultiplasRevisoes(state, tempStates, revisoes, operacao);
  // Nenhuma subordinada fica sem a principal (antes elas sobravam e engoliam as edições seguintes do dispositivo).
  merged.revisoes = pendentes.filter(r => !isRevisaoElemento(r) || isRevisaoPrincipal(r) || pendentes.some(p => p.id === (r as RevisaoElemento).idRevisaoElementoPrincipal));
  return merged;
};

/**
 * O dispositivo reincluído por uma revisão do lote e retirado por outra, posterior (ex.: a exclusão recusada dentro do artigo
 * cuja movimentação é recusada depois), não pode ficar incluído: unificados, o editor não remove o que incluiu no mesmo lote (#1117).
 * Na tela sai só a inclusão (a remoção tira a linha, que continua excluída); no histórico saem as duas, porque antes do lote ele
 * não estava vivo.
 */
const compensarInclusoesRetiradasNoLote = (tempStates: State[]): void => {
  const daTela = (t: State): StateEvent[] => t.ui?.events ?? [];
  const doHistorico = (t: State): StateEvent[] => (t.past?.[0] as any as StateEvent[]) ?? [];
  const uuidsDe = (eventos: StateEvent[], stateType: StateType): Set<number | undefined> =>
    new Set(eventos.filter(ev => ev.stateType === stateType).flatMap(ev => (ev.elementos ?? []).map(e => e.uuid)));
  const retira = (eventos: StateEvent[], stateType: StateType, uuids: Set<number | undefined>): void =>
    eventos.filter(ev => ev.stateType === stateType).forEach(ev => (ev.elementos = (ev.elementos ?? []).filter(e => !uuids.has(e.uuid))));
  const anulados = (anterior: StateEvent[], posterior: StateEvent[]): Set<number | undefined> => {
    const removidos = uuidsDe(posterior, StateType.ElementoRemovido);
    return new Set([...uuidsDe(anterior, StateType.ElementoIncluido)].filter(u => removidos.has(u)));
  };

  // A tela e o histórico podem compartilhar os objetos de evento: o histórico ganha cópias, para ser alterado à parte.
  tempStates.forEach(t => t.past?.length && (t.past = [doHistorico(t).map(ev => ({ ...ev })) as any, ...t.past.slice(1)]));

  tempStates.forEach((posterior, j) =>
    tempStates.slice(0, j).forEach(anterior => {
      const naTela = anulados(daTela(anterior), daTela(posterior));
      const noHistorico = anulados(doHistorico(anterior), doHistorico(posterior));
      naTela.size && retira(daTela(anterior), StateType.ElementoIncluido, naTela);
      if (noHistorico.size) {
        retira(doHistorico(anterior), StateType.ElementoIncluido, noHistorico);
        retira(doHistorico(posterior), StateType.ElementoRemovido, noHistorico);
      }
    })
  );
};

export const mergeEventosStatesAposAceitarOuRejeitarMultiplasRevisoes = (state: State, tempStates: State[], revisoes: Revisao[], operacao: 'aceitar' | 'rejeitar'): State => {
  const eventosParaUnificar = {
    aceitar: [StateType.ElementoValidado],
    rejeitar: [
      StateType.ElementoIncluido,
      StateType.ElementoRemovido,
      StateType.ElementoRenumerado,
      StateType.ElementoValidado,
      StateType.ElementoSelecionado,
      StateType.ElementoMarcado,
      StateType.SituacaoElementoModificada,
    ],
  };

  let eventosPast: StateEvent[] = [];
  let eventos: StateEvent[] = [];

  tempStates.forEach(tempState => {
    eventosPast.push(...(tempState.past![0] as any as StateEvent[]));
    eventos.push(...tempState.ui!.events);
  });

  const tempState: State = { ...state };

  eventosParaUnificar[operacao].forEach(stateType => {
    eventosPast = unificarEvento(tempState, eventosPast, stateType);
    eventos = unificarEvento(tempState, eventos, stateType);
  });

  const idsRevisoes = revisoes.map(r => r.id);

  tempState.past = buildPast(tempState, eventosPast);
  tempState.present = eventos;
  tempState.future = [];
  tempState.ui = {
    events: eventos,
    alertas: state.ui?.alertas,
  };
  tempState.revisoes = state.revisoes?.filter((r: Revisao) => !idsRevisoes.includes(r.id));

  return tempState;
};

export const countRevisoesByType = (revisoes: Revisao[] = [], type: string): number => {
  return revisoes.filter(r => r.type === type).length;
};

export const OPERACAO_ADICIONADO = 'adicionado';
export const OPERACAO_EXCLUIDO = 'excluido';
export const OPERACAO_ALTERADO = 'alterado';
export const OPERACAO_MOVIDO = 'movido';
export const OPERACAO_TRANSFORMADO = 'transformado';
export const OPERACAO_ALTERACAO_ROTULO = 'alteracaoRotulo';

export interface OperacaoRevisao {
  nome: string;
  argumento?: string;
}

export const getOperacoesRevisao = (revisao?: string): OperacaoRevisao[] =>
  (revisao ?? '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean)
    .map(o => {
      const sep = o.indexOf(';');
      return sep < 0 ? { nome: o } : { nome: o.substring(0, sep), argumento: o.substring(sep + 1) };
    });

export type TipoRevisaoElemento = 'inclusao' | 'alteracao' | 'exclusao';

// Mesma precedência de buildDescricaoPorOperacoes, para a cor da linha não contradizer a descrição da marca (#1095).
export const getTipoRevisaoElemento = (revisao: Pick<RevisaoElemento, 'revisao' | 'stateType'>): TipoRevisaoElemento => {
  const nomes = getOperacoesRevisao(revisao.revisao).map(o => o.nome);
  if (nomes.length === 0) {
    return revisao.stateType === StateType.ElementoRemovido ? 'exclusao' : revisao.stateType === StateType.ElementoIncluido ? 'inclusao' : 'alteracao';
  }
  return nomes.includes(OPERACAO_EXCLUIDO) ? 'exclusao' : nomes.includes(OPERACAO_ADICIONADO) ? 'inclusao' : 'alteracao';
};

export const formatarOperacoesRevisao = (operacoes: OperacaoRevisao[]): string => operacoes.map(o => (o.argumento === undefined ? o.nome : `${o.nome};${o.argumento}`)).join(',');

// Operação já presente não se repete: o argumento fica o da primeira ocorrência.
export const anexarOperacaoRevisao = (revisao: string | undefined, nome: string, argumento?: string): string => {
  const operacoes = getOperacoesRevisao(revisao);
  return formatarOperacoesRevisao(operacoes.some(o => o.nome === nome) ? operacoes : [...operacoes, { nome, argumento }]);
};

export const removerOperacaoRevisao = (revisao: string | undefined, nome: string): string => formatarOperacoesRevisao(getOperacoesRevisao(revisao).filter(o => o.nome !== nome));

const nomeTipoNaRevisao = (tipo?: string): string => (tipo ?? '').toLowerCase();

const isMesmoPai = (a?: Referencia, b?: Referencia): boolean => (a?.uuid2 !== undefined && b?.uuid2 !== undefined ? a.uuid2 === b.uuid2 : a?.uuid === b?.uuid);

// O título também é conteúdo revisável: mudar só o título conta como alteração. O rótulo só entra para a pena (nos demais, a troca é `alteracaoRotulo`).
export const isMesmoTextoETitulo = (a?: Partial<Elemento>, b?: Partial<Elemento>): boolean =>
  a?.conteudo?.texto === b?.conteudo?.texto && a?.tituloDispositivo === b?.tituloDispositivo && !mudouRotuloDaPena(a, b);

const isMesmoLugar = (antes: Partial<Elemento>, apos: Partial<Elemento>): boolean =>
  isMesmoPai(antes.hierarquia?.pai, apos.hierarquia?.pai) && antes.hierarquia?.posicao === apos.hierarquia?.posicao;

const localizaPaiDeOrigem = (raiz: Articulacao, pai?: Referencia): Dispositivo | undefined => {
  if (!pai) {
    return undefined;
  }
  return pai.tipo === 'Articulacao'
    ? articulacaoDoPai(raiz, pai)
    : (pai.uuid2 && findDispositivoByUuid2(raiz, pai.uuid2)) || (pai.uuid !== undefined && findDispositivoByUuid(raiz, pai.uuid, true)) || undefined;
};

// No 1º nível de bloco de alteração o pai é a articulação do bloco, achada pelo dispositivo que a hospeda (#1083).
const articulacaoDoPai = (raiz: Articulacao, pai: Referencia): Dispositivo => {
  const hospedeiro =
    (pai.uuid2Alteracao && findDispositivoByUuid2(raiz, pai.uuid2Alteracao)) ||
    (pai.uuidAlteracao !== undefined && findDispositivoByUuid(raiz, pai.uuidAlteracao, true)) ||
    undefined;
  return hospedeiro?.alteracoes ?? raiz;
};

// Quem seguia o lugar de origem, sem contar o movido: seu uuid2; `null` se o lugar era o fim do pai; `undefined` se o pai não foi achado.
export const getReferenciaDeOrigem = (raiz: Articulacao, antes: Partial<Elemento>, apos: Partial<Elemento>): string | null | undefined => {
  const posicao = antes.hierarquia?.posicao;
  const pai = localizaPaiDeOrigem(raiz, antes.hierarquia?.pai);
  if (!pai || posicao === undefined) {
    return undefined;
  }
  const movido = getDispositivoFromElemento(raiz, apos);
  return pai.filhos.filter(f => f !== movido)[posicao]?.uuid2 ?? null;
};

// Movimentação pura cujo lugar de origem voltou a ser o atual (ex.: o dispositivo que a deslocava teve a inclusão rejeitada).
export const isMovimentacaoSemEfeito = (raiz: Articulacao, revisao: RevisaoElemento): boolean => {
  const antes = revisao.elementoAntesRevisao;
  const operacoes = getOperacoesRevisao(revisao.revisao);
  if (!antes || !isRevisaoDeMovimentacao(revisao) || operacoes.length !== 1 || operacoes[0].nome !== OPERACAO_MOVIDO) {
    return false;
  }
  const movido = getDispositivoFromElemento(raiz, revisao.elementoAposRevisao);
  const pai = localizaPaiDeOrigem(raiz, antes.hierarquia?.pai);
  return !!movido && !!pai && movido.pai === pai && getPosicaoDeOrigem(raiz, antes, revisao.elementoAposRevisao, revisao.origemAntesDeUuid2) === pai.filhos.indexOf(movido);
};

// Deriva o lugar de origem da referência guardada, para não depender de quantas inclusões e remoções ocorreram desde então (nem do undo/redo).
export const getPosicaoDeOrigem = (raiz: Articulacao, antes: Partial<Elemento>, apos: Partial<Elemento>, referencia: string | null | undefined): number | undefined => {
  const pai = localizaPaiDeOrigem(raiz, antes.hierarquia?.pai);
  if (!pai || referencia === undefined) {
    return undefined;
  }
  const movido = getDispositivoFromElemento(raiz, apos);
  const irmaos = pai.filhos.filter(f => f !== movido);
  if (referencia === null) {
    return irmaos.length;
  }
  const indice = irmaos.findIndex(f => f.uuid2 === referencia);
  return indice < 0 ? undefined : indice;
};

// Artigo: sequencial entre todos os artigos da articulação; demais: posição entre os filhos do pai (iniciando em 1).
export const getPosicaoOriginalParaMovimentacao = (state: State, antes: Partial<Elemento>, apos: Partial<Elemento>): number => {
  const posicaoLocal = (antes.hierarquia?.posicao ?? 0) + 1;
  if (isTipoAgrupadorDeArtigo(apos.tipo) && state.articulacao) {
    return getPosicaoOriginalDoAgrupador(state.articulacao, antes, apos) ?? posicaoLocal;
  }
  if (apos.tipo !== 'Artigo' || !state.articulacao) {
    return posicaoLocal;
  }

  const movido = getDispositivoFromElemento(state.articulacao, apos);
  const paiAntes = antes.hierarquia?.pai;
  if (!movido || !paiAntes) {
    return posicaoLocal;
  }

  const raiz = getArticulacao(movido);
  const paiAntigo = paiAntes.tipo === 'Articulacao' ? raiz : (paiAntes.uuid2 && findDispositivoByUuid2(raiz, paiAntes.uuid2)) || findDispositivoByUuid(raiz, paiAntes.uuid!, true);
  if (!paiAntigo) {
    return posicaoLocal;
  }

  // O marcador é o irmão que ocupa o lugar de origem quando o movido não está mais entre os filhos.
  const lista = getDispositivoAndFilhosAsLista(raiz);
  const marcador = paiAntigo.filhos.filter(f => f !== movido)[antes.hierarquia?.posicao ?? 0];
  const indice = marcador ? lista.indexOf(marcador) : lista.indexOf(paiAntigo) + getDispositivoAndFilhosAsLista(paiAntigo).length;
  if (indice < 0) {
    return posicaoLocal;
  }

  const emAlteracao = isDispositivoAlteracao(movido);
  return lista.slice(0, indice).filter(d => isArtigo(d) && d !== movido && isDispositivoAlteracao(d) === emAlteracao).length + 1;
};

// Agrupador: a posição é a ordem entre os irmãos do mesmo tipo (o número que tinha), não entre todos os filhos.
const getPosicaoOriginalDoAgrupador = (raiz: Articulacao, antes: Partial<Elemento>, apos: Partial<Elemento>): number | undefined => {
  const paiAntigo = localizaPaiDeOrigem(raiz, antes.hierarquia?.pai);
  if (!paiAntigo) {
    return undefined;
  }
  const movido = getDispositivoFromElemento(raiz, apos);
  return (
    paiAntigo.filhos
      .filter(f => f !== movido)
      .slice(0, antes.hierarquia?.posicao ?? 0)
      .filter(f => f.tipo === apos.tipo).length + 1
  );
};

// Mesmo tipo: movimentação; tipo diferente: transformação.
export const getOperacaoDeMovimentacaoOuTransformacao = (state: State, antes: Partial<Elemento>, apos: Partial<Elemento>): OperacaoRevisao =>
  antes.tipo !== apos.tipo
    ? { nome: OPERACAO_TRANSFORMADO, argumento: nomeTipoNaRevisao(antes.tipo) }
    : { nome: OPERACAO_MOVIDO, argumento: String(getPosicaoOriginalParaMovimentacao(state, antes, apos)) };

// Para revisões que não têm o atributo (ex.: vindas de Proposicao.revisoes).
export const derivarOperacoesRevisao = (state: State, revisao: RevisaoElemento): string => {
  const antes = revisao.elementoAntesRevisao;
  const apos = revisao.elementoAposRevisao;
  if (revisao.stateType === StateType.ElementoRemovido) {
    return OPERACAO_EXCLUIDO;
  }
  if (revisao.stateType === StateType.ElementoModificado) {
    let operacoes = '';
    if (antes && apos && antes.tipo === apos.tipo && antes.tipo !== TipoDispositivo.pena.tipo && antes.rotulo !== apos.rotulo) {
      operacoes = anexarOperacaoRevisao(operacoes, OPERACAO_ALTERACAO_ROTULO, antes.lexmlId);
    }
    if (!isMesmoTextoETitulo(antes, apos)) {
      operacoes = anexarOperacaoRevisao(operacoes, OPERACAO_ALTERADO);
    }
    return operacoes || OPERACAO_ALTERADO;
  }
  if (!antes) {
    return OPERACAO_ADICIONADO;
  }
  let operacoes = '';
  if (antes.tipo !== apos.tipo || !isMesmoLugar(antes, apos)) {
    const operacao = getOperacaoDeMovimentacaoOuTransformacao(state, antes, apos);
    operacoes = anexarOperacaoRevisao(operacoes, operacao.nome, operacao.argumento);
  }
  return !isMesmoTextoETitulo(antes, apos) ? anexarOperacaoRevisao(operacoes, OPERACAO_ALTERADO) : operacoes;
};

export const getOperacoesDaRevisao = (state: State, revisao: RevisaoElemento): string => revisao.revisao ?? derivarOperacoesRevisao(state, revisao);

// Descarta as operações revertidas, mantendo a ordem das demais.
// Revisões de descendentes acompanham a principal: o lugar relativo deles não muda quando o grupo se move.
export const reconciliarOperacoesRevisao = (state: State, revisao: RevisaoElemento): void => {
  const antes = revisao.elementoAntesRevisao;
  if (!antes || revisao.revisao === undefined || revisao.idRevisaoElementoPrincipal || revisao.stateType === StateType.ElementoRemovido) {
    return;
  }
  const apos = revisao.elementoAposRevisao;
  let operacoes = revisao.revisao;
  if (antes.tipo === apos.tipo) {
    operacoes = removerOperacaoRevisao(operacoes, OPERACAO_TRANSFORMADO);
  }
  if (isMesmoTextoETitulo(antes, apos)) {
    operacoes = removerOperacaoRevisao(operacoes, OPERACAO_ALTERADO);
  }
  if (isMesmoLugar(antes, apos)) {
    operacoes = removerOperacaoRevisao(operacoes, OPERACAO_MOVIDO);
  }
  // Compara pelo id (e não pelo rótulo): em dispositivo movido ou transformado o rótulo difere do original por outra causa.
  const rotulo = getOperacoesRevisao(operacoes).find(o => o.nome === OPERACAO_ALTERACAO_ROTULO);
  if (rotulo && rotulo.argumento === apos.lexmlId) {
    operacoes = removerOperacaoRevisao(operacoes, OPERACAO_ALTERACAO_ROTULO);
  }
  revisao.revisao = operacoes;
};
