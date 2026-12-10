import { expect } from '@open-wc/testing';
import { PLP_68_2024 } from '../../../demo/doc/plp_68_2024';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { REJEITAR_REVISAO } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { buildProjetoNormaFromJsonix } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { buscaDispositivoById, getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { findRevisaoPropriaByElementoUuid, isRevisaoDeExclusao } from '../../../src/redux/elemento/util/revisaoUtil';
import { Paginacao } from '../../../src/redux/state';

// PLP 68/2024 paginada: a página 0 vai até o fim do Título IV do Livro I, a 1 começa no Título V e a 2 no meio do Título VIII (cap. VI).
let state: any;

const carrega = (): void => {
  const projetoNorma = buildProjetoNormaFromJsonix(PLP_68_2024);
  state = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: projetoNorma.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
};

const paginas = (): any[] => (state.ui.paginacao as Paginacao).paginasArticulacao!;
const porId = (id: string): any => buscaDispositivoById(state.articulacao, id)!;
const mover = (id: string, sentido: 'acima' | 'abaixo'): void => {
  state = elementoReducer(state, { type: sentido === 'acima' ? MOVER_ELEMENTO_ACIMA : MOVER_ELEMENTO_ABAIXO, atual: createElemento(porId(id)) });
};
const despacha = (acao: any): void => {
  state = elementoReducer(state, acao);
};

// As páginas, em sequência, são a ordem de leitura (sem ementa, preâmbulo e articulação, que só a página 0 tem); cada dispositivo numa só.
const conferePaginas = (passo: string): void => {
  const nasPaginas = paginas()
    .flatMap(p => p.dispositivos)
    .filter((d: any) => !['Ementa', 'Preambulo', 'Articulacao'].includes(d.tipo))
    .map((d: any) => d.uuid);
  const leitura = getDispositivoAndFilhosAsLista(state.articulacao)
    .filter(d => !['Caput', 'Articulacao'].includes(d.tipo))
    .map(d => d.uuid);
  expect(nasPaginas.length, `quantidade em: ${passo}`).to.equal(leitura.length);
  expect(nasPaginas, `ordem em: ${passo}`).to.deep.equal(leitura);
  // Em revisão, os ids dos excluídos também entram nas páginas (são linhas da tela), e o id de um excluído pode coincidir com o de
  // um vivo renumerado: os ids dos dispositivos aparecem na ordem, e sobra um id por excluído.
  const excluidos = (state.revisoes ?? []).filter((r: any) => isRevisaoDeExclusao(r)).length;
  const contem = (ids: string[], esperados: string[]): boolean => {
    let i = 0;
    ids.forEach(id => id === esperados[i] && i++);
    return i === esperados.length;
  };
  paginas().forEach(
    (p, i) =>
      expect(
        contem(
          p.ids,
          p.dispositivos.map((d: any) => d.id)
        ),
        `ids da página ${i} em: ${passo}`
      ).to.be.true
  );
  expect(paginas().flatMap(p => p.ids).length, `ids em: ${passo}`).to.equal(paginas().flatMap(p => p.dispositivos).length + excluidos);
};

const paginaDe = (id: string): number => paginas().findIndex(p => p.dispositivos.includes(porId(id)));

describe('Mover agrupador em proposição paginada (#1083)', function () {
  this.timeout(300000);

  beforeEach(() => carrega());

  it('capítulos na mesma página', () => {
    const pagina = paginaDe('liv1_tit5_cap2');
    expect(paginaDe('liv1_tit5_cap1')).to.equal(pagina);
    mover('liv1_tit5_cap2', 'acima');
    conferePaginas('mover cap. II do tít. V para cima');
    despacha({ type: UNDO });
    conferePaginas('desfazer');
    despacha({ type: REDO });
    conferePaginas('refazer');
  });

  it('títulos em páginas vizinhas (IV na página 0, V na 1)', () => {
    expect(paginaDe('liv1_tit4')).to.equal(0);
    expect(paginaDe('liv1_tit5')).to.equal(1);
    mover('liv1_tit5', 'acima');
    conferePaginas('mover tít. V para cima');
    despacha({ type: UNDO });
    conferePaginas('desfazer');
    despacha({ type: REDO });
    conferePaginas('refazer');
    mover('liv1_tit4', 'acima');
    conferePaginas('mover de volta');
  });

  it('título que atravessa páginas (VIII, partido entre as páginas 1 e 2)', () => {
    mover('liv1_tit8', 'acima');
    conferePaginas('mover tít. VIII para cima');
    despacha({ type: UNDO });
    conferePaginas('desfazer');
    mover('liv1_tit7', 'abaixo');
    conferePaginas('mover tít. VII para baixo');
  });

  it('em revisão: mover entre páginas com artigo excluído, recusar e desfazer', () => {
    despacha({ type: ATIVAR_DESATIVAR_REVISAO });
    mover('liv1_tit5', 'acima');
    conferePaginas('mover tít. V para cima');
    const titulo = porId('liv1_tit4');
    const artigo = getDispositivoAndFilhosAsLista(titulo).find(d => d.tipo === 'Artigo')!;
    despacha({ type: REMOVER_ELEMENTO, atual: createElemento(artigo) });
    expect(state.revisoes.some((r: any) => isRevisaoDeExclusao(r))).to.be.true;
    despacha({ type: REJEITAR_REVISAO, revisao: findRevisaoPropriaByElementoUuid(state.revisoes, titulo.uuid) });
    conferePaginas('recusar o movimento');
    despacha({ type: UNDO });
    conferePaginas('desfazer a recusa');
  });
});
