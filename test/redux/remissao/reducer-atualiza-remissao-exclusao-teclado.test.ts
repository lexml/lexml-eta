import { expect } from '@open-wc/testing';
import { removerElementoAction } from '../../../src/model/lexml/acao/removerElementoAction';
import { removerElementoSemTextoAction } from '../../../src/model/lexml/acao/removerElementoSemTextoAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { State } from '../../../src/redux/state';
import { RemissaoInternaValue } from '../../../src/model/remissao';
import { criaStateComNArtigos } from '../../helpers/dispositivo-helper';

// #1125: Backspace/Del em dispositivo sem texto despacha REMOVER_ELEMENTO_SEM_TEXTO, não REMOVER_ELEMENTO.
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

const entradaDoArt1 = (s: State): RemissaoInternaValue => {
  const art1 = s.articulacao!.artigos[0];
  return s.remissoes![art1.uuid!][0];
};

describe('Atualização de remissões ao excluir pelo teclado dispositivo sem texto (#1125)', () => {
  beforeEach(() => {
    state = criaStateComNArtigos(4).state;
    const [art1, , art3, art4] = state.articulacao!.artigos;
    art3.texto = '';
    state.remissoes = { [art1.uuid!]: [criaEntradaRemissao(art1, art4, 'art. 4º')] };
  });

  const excluirArt3 = (s: State, como: 'Backspace' | 'Delete' | 'menu'): State => {
    const elemento = createElemento(s.articulacao!.artigos[2], true);
    const action = como === 'menu' ? removerElementoAction.execute(elemento, undefined) : removerElementoSemTextoAction.execute(elemento, como);
    return elementoReducer(s, action);
  };

  it('controle: excluir pelo menu atualiza a remissão do art. 4º para art. 3º', () => {
    const result = excluirArt3(state, 'menu');

    expect(entradaDoArt1(result).targetLexmlId).to.equal('art3');
    expect(entradaDoArt1(result).textoRef).to.equal('art. 3º');
  });

  (['Backspace', 'Delete'] as const).forEach(tecla => {
    describe(`com ${tecla}`, () => {
      it('atualiza o texto e o destino da remissão para o dispositivo renumerado', () => {
        const result = excluirArt3(state, tecla);

        expect(result.articulacao!.artigos.length).to.equal(3);
        expect(entradaDoArt1(result).targetLexmlId).to.equal('art3');
        expect(entradaDoArt1(result).textoRef).to.equal('art. 3º');
        expect(result.articulacao!.artigos[0].texto).to.contain('art. 3º');
      });

      it('desfazer volta a remissão para art. 4º e refazer a leva de novo para art. 3º', () => {
        let result = excluirArt3(state, tecla);

        result = elementoReducer(result, { type: UNDO });
        expect(entradaDoArt1(result).targetLexmlId).to.equal('art4');
        expect(entradaDoArt1(result).textoRef).to.equal('art. 4º');

        result = elementoReducer(result, { type: REDO });
        expect(entradaDoArt1(result).targetLexmlId).to.equal('art3');
        expect(entradaDoArt1(result).textoRef).to.equal('art. 3º');
      });
    });
  });
});
