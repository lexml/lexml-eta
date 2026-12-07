import { expect } from '@open-wc/testing';
import { State, StateType } from '../../../src/redux/state';
import { MPV_905_2019 } from '../../doc/mpv_905_2019';
import { buildProjetoNormaFromJsonix, lerRevisoesArticulacao } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { buildJsonixArticulacaoFromProjetoNorma } from '../../../src/model/lexml/documento/conversor/buildJsonixFromProjetoNorma';
import { montaRevisoesArticulacao } from '../../../src/model/lexml/documento/conversor/revisaoArticulacao';
import { reconstroiRevisoes } from '../../../src/model/lexml/documento/conversor/reconstroiRevisoes';
import { criarDocumentoArticulado } from '../../../src/model/lexml/documento/documentoArticulado';
import { aplicarRevisoesAction } from '../../../src/model/lexml/acao/aplicarRevisoes';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { ATUALIZAR_USUARIO } from '../../../src/model/lexml/acao/atualizarUsuarioAction';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { REJEITAR_REVISAO } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { ACEITAR_REVISAO } from '../../../src/model/lexml/acao/aceitarRevisaoAction';
import { buscaDispositivoById } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { isRevisaoDeCarona, isRevisaoPrincipal } from '../../../src/redux/elemento/util/revisaoUtil';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';

// Ajudantes da ida e volta das revisões (sessão → arquivo → documento reaberto), comuns aos testes de reconstroiRevisoes.

export const URN = 'urn:lex:br:senado.federal:projeto.lei:2026;1';

export const abre = (): State => {
  const projetoNorma = buildProjetoNormaFromJsonix(MPV_905_2019);
  const s = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: projetoNorma.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
  const comUsuario = elementoReducer(s, { type: ATUALIZAR_USUARIO, usuario: { nome: 'Fulano de Tal', id: 'sf:fulano', sigla: 'FT' } });
  return elementoReducer(comUsuario, { type: ATIVAR_DESATIVAR_REVISAO });
};

export const elemento = (s: State, id: string): ReturnType<typeof createElemento> => createElemento(buscaDispositivoById(s.articulacao!, id)!);

export const altera = (s: State, id: string, texto: string): State => {
  const e = elemento(s, id);
  e.conteudo!.texto = texto;
  return elementoReducer(s, { type: ATUALIZAR_TEXTO_ELEMENTO, atual: e });
};

export const principais = (s: State): RevisaoElemento[] => s.revisoes!.filter(isRevisaoPrincipal) as RevisaoElemento[];

export const json = (s: State): string => JSON.stringify(buildJsonixArticulacaoFromProjetoNorma(s.articulacao!));

// Estado B: a articulação salva de A, aberta de novo, com as revisões lidas do arquivo e reaplicadas.
export const abreComRevisoes = (origem: State): State => {
  const documento = criarDocumentoArticulado(origem.articulacao!.projetoNorma!, URN, {}, {}, {});
  const projetoNorma = buildProjetoNormaFromJsonix(documento, true);
  const aberto = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: projetoNorma.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
  const lidas = lerRevisoesArticulacao(montaRevisoesArticulacao(origem)!);
  return elementoReducer(aberto, aplicarRevisoesAction.execute(reconstroiRevisoes(aberto.articulacao!, lidas)));
};

// Sessão da MPV 905/2019 em revisão, sobre a qual cada cenário age.
export interface SessaoDeCenario {
  estado: () => State;
  despacha: (acao: any) => void;
  alteraTexto: (id: string, texto: string) => void;
  el: (id: string) => ReturnType<typeof createElemento>;
}

// #1117: revisão própria de descendente de movido/transformado sobrevive à ida e volta, sem virar carona nem perder a carona.
// Um arquivo por grupo de cenários: montar a MPV 905 é caro, e o limite de tempo do test runner vale por arquivo.
export const descreveIdaEVoltaDeDescendente = (titulo: string, definirCenarios: (sessao: SessaoDeCenario) => Array<[string, () => void]>): void => {
  let a: State;
  const sessaoDeCenario: SessaoDeCenario = {
    estado: () => a,
    despacha: acao => {
      a = elementoReducer(a, acao);
    },
    alteraTexto: (id, texto) => {
      a = altera(a, id, texto);
    },
    el: id => elemento(a, id),
  };

  const papel = (s: State, r: RevisaoElemento): string => (isRevisaoPrincipal(r) ? 'própria' : isRevisaoDeCarona(s.revisoes, r) ? 'carona' : 'subordinada');
  // A exclusão vai pelo lugar: na sessão o id dela não acompanha uma inclusão posterior no mesmo pai (anterior à #1117).
  const chave = (r: RevisaoElemento): string =>
    r.stateType === StateType.ElementoRemovido
      ? `${r.elementoAposRevisao.hierarquia?.pai?.lexmlId}#${r.elementoAposRevisao.hierarquia?.posicao}|${r.revisao}`
      : `${r.elementoAposRevisao.lexmlId}|${r.revisao}`;
  // Limitações aceitas (design.md, D9): o arquivo não guarda a carona do excluído nem a posição da carona no momento em que o pai foi movido.
  // Excluídos no estado inicial de cada lado: a carona falta também depois de recusada a exclusão.
  let excluidosNoInicio = new Set<string | undefined>();
  const excluidos = (s: State): Array<string | undefined> =>
    (s.revisoes as RevisaoElemento[]).filter(r => r.stateType === StateType.ElementoRemovido).map(r => r.elementoAposRevisao.uuid2);
  const comparaveis = (s: State): RevisaoElemento[] =>
    (s.revisoes as RevisaoElemento[]).filter(
      r => !(papel(s, r) === 'carona' && (excluidosNoInicio.has(r.elementoAposRevisao.uuid2) || excluidos(s).includes(r.elementoAposRevisao.uuid2)))
    );
  const estrutura = (s: State): string[] =>
    comparaveis(s)
      .map(r => `${chave(r)}|${papel(s, r)}`.replace(/movido;\d+\|carona$/, 'movido|carona'))
      .sort();
  const descricoesDasProprias = (s: State): string[] =>
    comparaveis(s)
      .filter(r => papel(s, r) !== 'carona')
      .map(r => `${chave(r)}: ${r.descricao}`)
      .sort();
  const principalPorChave = (s: State, k: string): RevisaoElemento => principais(s).find(r => chave(r) === k)!;
  const chavesDasPrincipais = (s: State): string[] => principais(s).map(chave).sort();

  describe(titulo, () => {
    definirCenarios(sessaoDeCenario).forEach(([nome, prepara]) => {
      describe(nome, () => {
        // Um par por cenário, só para leitura; o "recusar todas", que o altera, vem por último.
        let sessao: State;
        let reaberto: State;

        // Um par novo: o reducer altera a articulação compartilhada entre os estados.
        const novoPar = (): [State, State] => {
          a = abre();
          prepara();
          const b = abreComRevisoes(a);
          excluidosNoInicio = new Set([...excluidos(a), ...excluidos(b)]);
          return [a, b];
        };
        const usaPar = (): void => {
          excluidosNoInicio = new Set([...excluidos(sessao), ...excluidos(reaberto)]);
        };

        before(() => {
          [sessao, reaberto] = novoPar();
        });

        it('reabre com as mesmas revisões, cada uma própria ou carona como na sessão', () => {
          usaPar();
          expect(estrutura(reaberto)).to.deep.equal(estrutura(sessao));
          expect(principais(reaberto)).to.have.length(principais(sessao).length);
        });

        it('mantém a mesma articulação e as mesmas descrições das revisões próprias', () => {
          usaPar();
          expect(json(reaberto)).to.equal(json(sessao));
          expect(descricoesDasProprias(reaberto)).to.deep.equal(descricoesDasProprias(sessao));
        });

        it('recusar cada revisão principal dá o mesmo resultado que na sessão', () => {
          chavesDasPrincipais(sessao).forEach(k => {
            const [x, y] = novoPar();
            const rejeitadaA = elementoReducer(x, { type: REJEITAR_REVISAO, revisao: principalPorChave(x, k) });
            const rejeitadaB = elementoReducer(y, { type: REJEITAR_REVISAO, revisao: principalPorChave(y, k) });
            expect(json(rejeitadaB), k).to.equal(json(rejeitadaA));
            expect(estrutura(rejeitadaB), k).to.deep.equal(estrutura(rejeitadaA));
          });
        });

        it('aceitar cada revisão principal dá o mesmo resultado que na sessão', () => {
          chavesDasPrincipais(sessao).forEach(k => {
            const [x, y] = novoPar();
            const aceitaA = elementoReducer(x, { type: ACEITAR_REVISAO, revisao: principalPorChave(x, k) });
            const aceitaB = elementoReducer(y, { type: ACEITAR_REVISAO, revisao: principalPorChave(y, k) });
            expect(json(aceitaB), k).to.equal(json(aceitaA));
            expect(estrutura(aceitaB), k).to.deep.equal(estrutura(aceitaA));
          });
        });

        it('recusar todas, uma a uma, devolve o texto original nos dois', () => {
          usaPar();
          let x = sessao;
          let y = reaberto;
          while (principais(x).length) {
            const k = chavesDasPrincipais(x)[0];
            x = elementoReducer(x, { type: REJEITAR_REVISAO, revisao: principalPorChave(x, k) });
            y = elementoReducer(y, { type: REJEITAR_REVISAO, revisao: principalPorChave(y, k) });
            expect(json(y), k).to.equal(json(x));
            expect(estrutura(y), k).to.deep.equal(estrutura(x));
          }
          expect(y.revisoes).to.be.empty;
        });
      });
    });
  });
};
