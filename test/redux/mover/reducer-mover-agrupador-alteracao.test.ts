import { expect } from '@open-wc/testing';
import { Articulacao, Dispositivo } from '../../../src/model/dispositivo/dispositivo';
import { isArtigo } from '../../../src/model/dispositivo/tipo';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { buildProjetoNormaFromJsonix } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { buscaDispositivoById, getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { State, StateType } from '../../../src/redux/state';
import { MPV_1089_2021 } from '../../doc/mpv_1089_2021';

// Na MPV 1.089, o bloco de alteração do art. 2º cita os Capítulos III e V da norma alterada, vizinhos no bloco.
const CAP3 = 'art2_cpt_alt1_cap3';
const CAP5 = 'art2_cpt_alt1_cap5';

let state: State;

const carrega = (): void => {
  const projetoNorma = buildProjetoNormaFromJsonix(MPV_1089_2021);
  state = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: projetoNorma.articulacao, classificacao: ClassificacaoDocumento.PROJETO });
};

const porId = (id: string): Dispositivo => buscaDispositivoById(state.articulacao!, id)!;
const bloco = (): Articulacao => porId(CAP3).pai as Articulacao;
const mover = (id: string, sentido: 'acima' | 'abaixo'): void => {
  state = elementoReducer(state, { type: sentido === 'acima' ? MOVER_ELEMENTO_ACIMA : MOVER_ELEMENTO_ABAIXO, atual: createElemento(porId(id)) });
};
const leituraDoBloco = (): string[] =>
  getDispositivoAndFilhosAsLista(bloco())
    .slice(1)
    .map(d => `${d.id} ${d.rotulo}`);
const leituraDoTexto = (): string[] => getDispositivoAndFilhosAsLista(state.articulacao!).map(d => `${d.id} ${d.rotulo} ${d.texto}`);
const artigosDaArvore = (raiz: Dispositivo): Dispositivo[] => getDispositivoAndFilhosAsLista(raiz).filter(d => isArtigo(d) && d.pai !== undefined && d !== raiz);

describe('Mover agrupador dentro de bloco de alteração (#1083)', () => {
  beforeEach(() => carrega());

  it('Os capítulos citados são irmãos vizinhos no bloco', () => {
    const filhos = bloco().filhos;
    expect(filhos.indexOf(porId(CAP5))).to.equal(filhos.indexOf(porId(CAP3)) + 1);
  });

  it('O Capítulo V sobe com o conteúdo e mantém os rótulos e ids informados', () => {
    const cap3Antes = getDispositivoAndFilhosAsLista(porId(CAP3)).map(d => `${d.id} ${d.rotulo}`);
    const cap5Antes = getDispositivoAndFilhosAsLista(porId(CAP5)).map(d => `${d.id} ${d.rotulo}`);
    const leituraAntes = leituraDoBloco();
    const inicio = leituraAntes.indexOf(cap3Antes[0]);

    mover(CAP5, 'acima');

    const depois = leituraDoBloco();
    expect(depois.slice(0, inicio)).to.deep.equal(leituraAntes.slice(0, inicio));
    expect(depois.slice(inicio, inicio + cap5Antes.length)).to.deep.equal(cap5Antes);
    expect(depois.slice(inicio + cap5Antes.length, inicio + cap5Antes.length + cap3Antes.length)).to.deep.equal(cap3Antes);
    expect(depois.slice(inicio + cap5Antes.length + cap3Antes.length)).to.deep.equal(leituraAntes.slice(inicio + cap5Antes.length + cap3Antes.length));
    expect(porId(CAP5).rotulo).to.equal('CAPÍTULO V');
    expect(porId(CAP3).rotulo).to.equal('CAPÍTULO III');
  });

  it('A lista de artigos da articulação do bloco segue a ordem da árvore', () => {
    mover(CAP5, 'acima');

    expect(bloco().artigos.map(a => a.id)).to.deep.equal(artigosDaArvore(bloco()).map(a => a.id));
  });

  it('O texto fora do bloco não muda', () => {
    const blocoAntes = new Set(getDispositivoAndFilhosAsLista(bloco()).map(d => d.uuid2));
    const fora = (): string[] =>
      getDispositivoAndFilhosAsLista(state.articulacao!)
        .filter(d => !blocoAntes.has(d.uuid2))
        .map(d => `${d.id} ${d.rotulo} ${d.texto}`);
    const antes = fora();

    mover(CAP5, 'acima');

    expect(fora()).to.deep.equal(antes);
    expect(state.articulacao!.artigos.map(a => a.id)).to.deep.equal(
      artigosDaArvore(state.articulacao!)
        .filter(a => a.pai === state.articulacao)
        .map(a => a.id)
    );
  });

  it('Mover o Capítulo III para baixo dá o mesmo resultado', () => {
    mover(CAP5, 'acima');
    const esperado = leituraDoBloco();
    carrega();

    mover(CAP3, 'abaixo');

    expect(leituraDoBloco()).to.deep.equal(esperado);
  });

  it('Eventos pareados e capítulo marcado', () => {
    mover(CAP5, 'acima');

    const removidos = state.ui!.events.find(ev => ev.stateType === StateType.ElementoRemovido)!.elementos!;
    const incluidos = state.ui!.events.find(ev => ev.stateType === StateType.ElementoIncluido)!.elementos!;
    expect(removidos.map(e => e.uuid2)).to.deep.equal(incluidos.map(e => e.uuid2));
    expect(state.ui!.events.find(ev => ev.stateType === StateType.ElementoMarcado)!.elementos![0].uuid).to.equal(porId(CAP5).uuid);
  });

  it('Sem irmão do mesmo tipo no sentido, o texto não muda', () => {
    const antes = leituraDoTexto();
    mover(CAP3, 'acima');
    expect(leituraDoTexto()).to.deep.equal(antes);
    mover(CAP5, 'abaixo');
    expect(leituraDoTexto()).to.deep.equal(antes);
  });

  it('Desfazer e refazer', () => {
    const antes = leituraDoTexto();
    mover(CAP5, 'acima');
    const depois = leituraDoTexto();

    state = elementoReducer(state, { type: UNDO });
    expect(leituraDoTexto()).to.deep.equal(antes);
    expect(bloco().artigos.map(a => a.id)).to.deep.equal(artigosDaArvore(bloco()).map(a => a.id));

    state = elementoReducer(state, { type: REDO });
    expect(leituraDoTexto()).to.deep.equal(depois);
  });
});
