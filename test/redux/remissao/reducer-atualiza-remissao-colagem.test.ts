import { expect } from '@open-wc/testing';
import { adicionarElementoFromClipboardAction } from '../../../src/model/lexml/acao/AdicionarElementosFromClipboardAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { State } from '../../../src/redux/state';
import { RemissaoInternaValue } from '../../../src/model/remissao';
import { criaStateComNArtigos } from '../../helpers/dispositivo-helper';
import { TEXTO_003 } from '../../doc/textos-colar/texto_003';

// #1125: verifica se colar artigos no texto principal atualiza a remissão para o artigo renumerado.
let state: State;

const PREFIXO = 'Conforme o ';

const criaEntradaRemissao = (origem: any, destino: any, textoRef: string): RemissaoInternaValue => {
  origem.texto = `${PREFIXO}${textoRef}, aplica-se o disposto.`;
  return {
    refId: 'ref_teste',
    sourceUuid: origem.uuid,
    targetUuid: destino.uuid,
    targetLexmlId: destino.id,
    textoRef,
    inicio: PREFIXO.length,
  };
};

describe('Atualização de remissões ao colar artigos no texto principal', () => {
  let art1Uuid: number;

  beforeEach(() => {
    state = criaStateComNArtigos(3).state;
    const [art1, , art3] = state.articulacao!.artigos;
    art1Uuid = art1.uuid!;
    state.remissoes = { [art1Uuid]: [criaEntradaRemissao(art1, art3, 'art. 3º')] };
  });

  const colarDoisArtigosDepoisDoArt1 = (s: State): State => {
    const elemento = createElemento(s.articulacao!.artigos[0], true);
    return elementoReducer(s, adicionarElementoFromClipboardAction.execute(elemento, TEXTO_003 as any, undefined, false, false, 'depois'));
  };

  it('colar dois artigos depois do art. 1º leva a remissão "art. 3º" para "art. 5º"', () => {
    const art3 = state.articulacao!.artigos[2];
    const result = colarDoisArtigosDepoisDoArt1(state);

    expect(result.articulacao!.artigos.length).to.equal(5);
    expect(art3.id, 'o antigo art. 3º foi renumerado').to.equal('art5');
    expect(result.remissoes![art1Uuid][0].targetLexmlId).to.equal('art5');
    expect(result.remissoes![art1Uuid][0].textoRef).to.equal('art. 5º');
  });

  it('desfazer volta a remissão para "art. 3º" e refazer a leva de novo para "art. 5º"', () => {
    let result = colarDoisArtigosDepoisDoArt1(state);

    result = elementoReducer(result, { type: UNDO });
    expect(result.remissoes![art1Uuid][0].textoRef).to.equal('art. 3º');

    result = elementoReducer(result, { type: REDO });
    expect(result.remissoes![art1Uuid][0].textoRef).to.equal('art. 5º');
  });
});
