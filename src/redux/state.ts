import { Alerta } from '../model/alerta/alerta';
import { Articulacao } from '../model/dispositivo/dispositivo';
import { PaginaArticulacao } from '../model/paginacao/paginacao';
import { Elemento } from '../model/elemento';
import { Mensagem } from '../model/lexml/util/mensagem';
import { NumeracaoIrregular } from '../model/lexml/numeracao/numeracaoRepetida';
import { Revisao } from '../model/revisao/revisao';
import { Usuario } from '../model/revisao/usuario';
import { RemissaoExternaValue, RemissaoInternaValue } from '../model/remissao';

export enum StateType {
  ArticulacaoAtualizada = 'ArticulacaoAtualizada',
  DocumentoCarregado = 'DocumentoCarregado',
  InformarDadosAssistente = 'InformarDadosAssistente',
  InformarNorma = 'InformarNorma',
  ElementoModificado = 'ElementoModificado',
  ElementoIncluido = 'ElementoIncluido',
  ElementoRemovido = 'ElementoRemovido',
  ElementoRenumerado = 'ElementoRenumerado',
  ElementoValidado = 'ElementoValidado',
  ElementoSelecionado = 'ElementoSelecionado',
  ElementoMarcado = 'ElementoMarcado',
  SituacaoElementoModificada = 'SituacaoElementoModificada',
  AtualizacaoAlertas = 'AtualizacaoAlertas',
  ElementoReferenciado = 'ElementoReferenciado',
  RevisaoAtivada = 'RevisaoAtivada',
  RevisaoDesativada = 'RevisaoDesativada',
  AtualizaUsuario = 'AtualizaUsuario',
  RevisaoAceita = 'RevisaoAceita',
  RevisaoRejeitada = 'RevisaoRejeitada',
  RevisaoAdicionalRejeitada = 'RevisaoAdicionalRejeitada',
  PaginaArticulacaoSelecionada = 'PaginaArticulacaoSelecionada',
  RemissaoRedirecionar = 'RemissaoRedirecionar',
  AtualizaRemissaoInterna = 'AtualizaRemissaoInterna',
  RemissaoRenumerada = 'RemissaoRenumerada',
  RemissaoInvalidada = 'RemissaoInvalidada',
  RemissaoRestaurada = 'RemissaoRestaurada',
  AgrupadorMovido = 'AgrupadorMovido',
}
export interface StateEvent {
  stateType: StateType;
  referencia?: Elemento;
  pai?: Elemento;
  moverParaFimLinha?: boolean;
  // Exclusão feita pelo usuário: o cursor vai para a linha que toma o lugar do excluído (#1075).
  cursorNaLinhaSeguinte?: boolean;
  // Correção automática de numeração: desfazer e refazer restauram os números, mas não geram revisão.
  renumeracaoAutomatica?: boolean;
  // Só a marcação das remissões mudou (links desenhados ou retirados): não é edição do usuário e não gera revisão.
  somenteMarcacaoRemissao?: boolean;
  elementos?: Elemento[];
  remissaoRenumeracao?: { lexmlIdAntigo: string; lexmlIdNovo: string; novoUuid: number };
  remissaoInvalidacao?: { lexmlId: string; uuid: number };
  // Só no histórico: desfazer/refazer repetem o movimento do agrupador (StateType.AgrupadorMovido).
  movimentoAgrupador?: MovimentoAgrupador;
}

// Posições no pai sem o agrupador; os uuids seguem a ordem da subárvore.
export interface MovimentoAgrupador {
  posicaoAntes: number;
  posicaoDepois: number;
  uuidsAntes: number[];
  uuidsDepois: number[];
}

export interface Paginacao {
  // numPagina?: number;
  paginasArticulacao?: PaginaArticulacao[];
  paginaSelecionada?: PaginaArticulacao;
}

export interface State {
  articulacao?: Articulacao;
  modo: string | undefined;
  past?: StateEvent[];
  present: StateEvent[];
  future?: StateEvent[];
  ui?: {
    events: StateEvent[];
    message?: Mensagem;
    alertas?: Alerta[];
    paginacao?: Paginacao;
  };
  emRevisao?: boolean;
  usuario?: Usuario;
  revisoes?: Revisao[];
  numEventosPassadosAntesDaRevisao?: number;
  mensagensCritical?: Array<string>;
  remissoes?: Record<number, RemissaoInternaValue[]>;
  remissoesExternas?: Record<string, RemissaoExternaValue>;
  // Irregularidade de numeração por uuid; recalculado a cada ação.
  numeracaoIrregular?: Record<number, NumeracaoIrregular>;
}

export const createState = (state: any, events: StateEvent[], past: StateEvent[], present: StateEvent[], future: StateEvent[]): State => {
  return {
    articulacao: state.articulacao,
    modo: undefined,
    past: past,
    present: present,
    future: future,
    ui: {
      events,
    },
  };
};

export class DefaultState implements State {
  articulacao?: Articulacao;
  modo: string | undefined;
  past?: StateEvent[];
  present: StateEvent[] = [];
  future?: StateEvent[];
  ui?: {
    events: StateEvent[];
    message?: Mensagem;
    alertas?: Alerta[];
  };
}
