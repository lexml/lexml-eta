import { Articulacao, Dispositivo } from '../../../model/dispositivo/dispositivo';
import { Elemento, Referencia } from '../../../model/elemento';
import { createElemento } from '../../../model/elemento/elementoUtil';
import { RevisaoElemento } from '../../../model/revisao/revisao';
import { buscarDispositivoPorUuid, buscarDispositivoPorUuid2 } from '../../../model/remissao/sincronizarRemissoes';
import { Counter } from '../../../util/counter';
import { State, StateEvent, StateType } from '../../state';
import {
  getRevisoesElemento,
  getRevisoesElementoAssociadas,
  isRevisaoDeCarona,
  isRevisaoDeExclusao,
  isRevisaoDeModificacao,
  isRevisaoPrincipal,
  nivelComoPai,
  rotuloDoTipoPorNumero,
  tipoDeslocado,
} from './revisaoUtil';

// Mover, transformar, recusar, desfazer e refazer trocam o uuid (mover) ou o uuid2 (transformar) do dispositivo; o outro se mantém.
const resolver = (articulacao: Articulacao, ref?: Partial<Referencia>): Dispositivo | undefined => {
  if (!ref) {
    return undefined;
  }
  return (ref.uuid !== undefined ? buscarDispositivoPorUuid(articulacao, ref.uuid) : undefined) ?? (ref.uuid2 ? buscarDispositivoPorUuid2(articulacao, ref.uuid2) : undefined);
};

const copiaIdentidade = (alvo: Partial<Referencia> | undefined, d: Dispositivo): void => {
  if (alvo) {
    alvo.uuid = d.uuid;
    alvo.uuid2 = d.uuid2;
    alvo.lexmlId = d.id;
  }
};

const referenciaDoPai = (d: Dispositivo): Partial<Referencia> => createElemento(d).hierarquia?.pai ?? {};

/**
 * D4: revisão de dispositivo vivo cujo uuid deixou de resolver volta a apontar para ele (pelo uuid2).
 * O `apos` de próprias e caronas acompanha; o `antes` só nas próprias de modificação, porque a recusa da carona devolve o uuid antigo.
 */
export const reapontarRevisoesDeDispositivosVivos = (state: State): void => {
  const articulacao = state.articulacao;
  if (!articulacao) {
    return;
  }
  getRevisoesElemento(state.revisoes)
    .filter(r => !isRevisaoDeExclusao(r) && r.elementoAposRevisao.uuid !== undefined)
    .forEach(r => {
      const apos = r.elementoAposRevisao;
      const vivo = buscarDispositivoPorUuid(articulacao, apos.uuid!);
      const d = vivo ?? (apos.uuid2 ? buscarDispositivoPorUuid2(articulacao, apos.uuid2) : undefined);
      // A recusa da transformação do pai muda o tipo do descendente (o arquivo grava o estado anterior pelo tipo).
      if (d && d.tipo !== apos.tipo) {
        apos.tipo = d.tipo;
        apos.rotulo = d.rotulo;
      }
      if (vivo || !d) {
        return;
      }
      copiaIdentidade(apos, d);
      apos.hierarquia && (apos.hierarquia.pai = referenciaDoPai(d) as Referencia);
      if (isRevisaoPrincipal(r) && isRevisaoDeModificacao(r) && r.elementoAntesRevisao) {
        r.elementoAntesRevisao.uuid = d.uuid;
        r.elementoAntesRevisao.uuid2 = d.uuid2;
      }
    });

  // A recusa da própria reinclui pelo pai do `antes` (uuid, depois lexmlId, que pode ser de outro dispositivo após mover).
  getRevisoesElemento(state.revisoes)
    .filter(r => isRevisaoPrincipal(r) && !isRevisaoDeExclusao(r))
    .forEach(r => {
      const pai = r.elementoAntesRevisao?.hierarquia?.pai;
      if (!pai || pai.uuid === undefined || buscarDispositivoPorUuid(articulacao, pai.uuid)) {
        return;
      }
      const d = pai.uuid2 ? buscarDispositivoPorUuid2(articulacao, pai.uuid2) : undefined;
      d && copiaIdentidade(pai, d);
    });
};

// Carona de dispositivo que saiu de vez (nem vivo, nem com exclusão pendente) não tem o que devolver na recusa do pai.
export const descartarCaronasDeDispositivosAusentes = (state: State): void => {
  const articulacao = state.articulacao;
  if (!articulacao || !state.revisoes?.length) {
    return;
  }
  const exclusoesPendentes = new Set(
    getRevisoesElemento(state.revisoes)
      .filter(isRevisaoDeExclusao)
      .map(r => r.elementoAposRevisao.uuid2)
  );
  const ausentes = getRevisoesElemento(state.revisoes).filter(
    r =>
      isRevisaoDeCarona(state.revisoes, r) &&
      !exclusoesPendentes.has(r.elementoAposRevisao.uuid2) &&
      !resolver(articulacao, { uuid: r.elementoAposRevisao.uuid, uuid2: r.elementoAposRevisao.uuid2 })
  );
  ausentes.length && (state.revisoes = state.revisoes.filter(r => !ausentes.includes(r as RevisaoElemento)));
};

const elementoDaLinha = (r: RevisaoElemento): Elemento => {
  const e = JSON.parse(JSON.stringify(r.elementoAposRevisao)) as Elemento;
  e.revisao = JSON.parse(JSON.stringify(r));
  return e;
};

/**
 * D11: a linha excluída acompanha o pai quando ele muda de lugar (uuid) ou de tipo (uuid2).
 * Ganha uuid novo, porque o editor não reposiciona linha de mesmo uuid; os eventos são só de tela (fora do histórico),
 * porque o desfazer recriaria como vivo o que estivesse em `ElementoRemovido`.
 */
export const reposicionarLinhasExcluidas = (state: State): { eventos: StateEvent[]; reposicionadas: Set<RevisaoElemento> } => {
  const reposicionadas = new Set<RevisaoElemento>();
  const articulacao = state.articulacao;
  if (!articulacao) {
    return { eventos: [], reposicionadas };
  }
  const removidos: Elemento[] = [];
  const incluidos: Elemento[] = [];
  const novoUuid = new Map<number, number>();

  getRevisoesElemento(state.revisoes)
    .filter(r => isRevisaoDeExclusao(r) && isRevisaoPrincipal(r))
    .forEach(principal => {
      const refPai = principal.elementoAposRevisao.hierarquia?.pai;
      const pai = resolver(articulacao, refPai);
      if (!pai || !refPai || (pai.uuid === refPai.uuid && pai.uuid2 === refPai.uuid2)) {
        return;
      }
      const deslocamento = (nivelComoPai(pai.tipo) ?? 0) - (nivelComoPai(refPai.tipo) ?? 0);
      const novaRefPai: Partial<Referencia> = { tipo: pai.tipo, uuid: pai.uuid, uuid2: pai.uuid2, lexmlId: pai.id };
      const grupo = getRevisoesElementoAssociadas(state.revisoes, principal);

      reposicionadas.add(principal);
      grupo.forEach(r => removidos.push(elementoDaLinha(r)));
      grupo.forEach(r => novoUuid.set(r.elementoAposRevisao.uuid!, Counter.next()));

      // A paginação localiza o excluído pelo id: ele acompanha o prefixo do pai, para não coincidir com o de um dispositivo vivo.
      const prefixoAntigo = refPai.lexmlId;
      const trocaPrefixo = (id?: string): string | undefined =>
        id && prefixoAntigo && pai.id && id.startsWith(prefixoAntigo + '_') ? pai.id + id.substring(prefixoAntigo.length) : id;

      grupo.forEach(r => {
        [r.elementoAntesRevisao, r.elementoAposRevisao].forEach(e => {
          if (!e) {
            return;
          }
          e.uuid = novoUuid.get(e.uuid!) ?? e.uuid;
          e.lexmlId = trocaPrefixo(e.lexmlId);
          if (deslocamento) {
            e.tipo = tipoDeslocado(e.tipo, deslocamento);
            e.rotulo = rotuloDoTipoPorNumero(e.tipo, e.numero ?? e.hierarquia?.numero) ?? e.rotulo;
          }
          if (r === principal) {
            e.hierarquia && (e.hierarquia.pai = { ...e.hierarquia.pai, ...novaRefPai } as Referencia);
          } else if (e.hierarquia?.pai?.uuid !== undefined && novoUuid.has(e.hierarquia.pai.uuid)) {
            e.hierarquia.pai = { ...e.hierarquia.pai, uuid: novoUuid.get(e.hierarquia.pai.uuid), lexmlId: trocaPrefixo(e.hierarquia.pai.lexmlId) };
          }
        });
      });
    });

  // O anterior na leitura: outro excluído reposicionado (pelo uuid novo) ou um dispositivo vivo (pelo uuid2).
  getRevisoesElemento(state.revisoes)
    .filter(isRevisaoDeExclusao)
    .forEach(r =>
      [r.elementoAntesRevisao, r.elementoAposRevisao].forEach(e => {
        const anterior = e?.elementoAnteriorNaSequenciaDeLeitura;
        if (!anterior || anterior.uuid === undefined) {
          return;
        }
        if (novoUuid.has(anterior.uuid)) {
          anterior.uuid = novoUuid.get(anterior.uuid);
        } else if (!buscarDispositivoPorUuid(articulacao, anterior.uuid) && anterior.uuid2) {
          const d = buscarDispositivoPorUuid2(articulacao, anterior.uuid2);
          d && copiaIdentidade(anterior, d);
        }
      })
    );

  getRevisoesElemento(state.revisoes)
    .filter(r => isRevisaoDeExclusao(r) && [...novoUuid.values()].includes(r.elementoAposRevisao.uuid!))
    .forEach(r => incluidos.push(elementoDaLinha(r)));

  const eventos: StateEvent[] = removidos.length
    ? [
        { stateType: StateType.ElementoRemovido, elementos: removidos },
        { stateType: StateType.ElementoIncluido, elementos: incluidos },
      ]
    : [];
  return { eventos, reposicionadas };
};
