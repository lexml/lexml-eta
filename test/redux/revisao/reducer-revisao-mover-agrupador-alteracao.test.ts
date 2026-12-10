import { expect } from '@open-wc/testing';
import { Dispositivo } from '../../../src/model/dispositivo/dispositivo';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { ACEITAR_REVISAO } from '../../../src/model/lexml/acao/aceitarRevisaoAction';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { REJEITAR_REVISAO } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { buildProjetoNormaFromJsonix } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { buscaDispositivoById, getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { findRevisaoPropriaByElementoUuid, getRevisoesElemento, isRevisaoPrincipal } from '../../../src/redux/elemento/util/revisaoUtil';
import { State } from '../../../src/redux/state';
import { MPV_1089_2021 } from '../../doc/mpv_1089_2021';

// Na MPV 1.089, o bloco de alteração do art. 2º cita os Capítulos III e V da norma alterada, vizinhos no bloco.
const CAP3 = 'art2_cpt_alt1_cap3';
const CAP5 = 'art2_cpt_alt1_cap5';

let state: State;

const carrega = (): void => {
  const projetoNorma = buildProjetoNormaFromJsonix(MPV_1089_2021);
  state = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: projetoNorma.articulacao, classificacao: ClassificacaoDocumento.PROJETO });
  state = elementoReducer(state, { type: ATIVAR_DESATIVAR_REVISAO });
};

const porId = (id: string): Dispositivo => buscaDispositivoById(state.articulacao!, id)!;
const leitura = (): string[] => getDispositivoAndFilhosAsLista(state.articulacao!).map(d => `${d.id} ${d.rotulo} ${d.texto}`);
const revisoes = (): RevisaoElemento[] => getRevisoesElemento(state.revisoes);
const principais = (): RevisaoElemento[] => revisoes().filter(isRevisaoPrincipal);
const propria = (id: string): RevisaoElemento | undefined => findRevisaoPropriaByElementoUuid(state.revisoes, porId(id).uuid);

describe('Agrupador movido em revisão dentro de bloco de alteração (#1083)', () => {
  let original: string[];

  beforeEach(() => {
    carrega();
    original = leitura();
    state = elementoReducer(state, { type: MOVER_ELEMENTO_ACIMA, atual: createElemento(porId(CAP5)) });
  });

  it('só o capítulo tem revisão própria, com a posição original na descrição', () => {
    expect(principais()).to.have.length(1);
    expect(propria(CAP5)!.revisao).to.equal('movido;2');
    expect(propria(CAP5)!.descricao).to.equal('Dispositivo movido (posição original 2)');
    expect(propria(CAP3)).to.be.undefined;
  });

  it('recusar devolve o bloco à ordem anterior, com os rótulos informados', () => {
    state = elementoReducer(state, { type: REJEITAR_REVISAO, revisao: propria(CAP5) });
    expect(leitura()).to.deep.equal(original);
    expect(revisoes()).to.be.empty;
  });

  it('desfazer e refazer a recusa', () => {
    const movido = leitura();
    state = elementoReducer(state, { type: REJEITAR_REVISAO, revisao: propria(CAP5) });
    state = elementoReducer(state, { type: UNDO });
    expect(leitura()).to.deep.equal(movido);
    expect(principais()).to.have.length(1);
    state = elementoReducer(state, { type: REDO });
    expect(leitura()).to.deep.equal(original);
    expect(revisoes()).to.be.empty;
  });

  it('aceitar mantém a nova ordem, sem revisões', () => {
    const movido = leitura();
    state = elementoReducer(state, { type: ACEITAR_REVISAO, revisao: propria(CAP5) });
    expect(leitura()).to.deep.equal(movido);
    expect(revisoes()).to.be.empty;
  });

  it('recusar todas devolve o bloco à ordem anterior', () => {
    state = elementoReducer(state, { type: REJEITAR_REVISAO });
    expect(leitura()).to.deep.equal(original);
    expect(revisoes()).to.be.empty;
  });
});
