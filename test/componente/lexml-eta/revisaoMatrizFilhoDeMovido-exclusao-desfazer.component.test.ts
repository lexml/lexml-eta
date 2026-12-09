import { expect } from '@open-wc/testing';
import { ART4, INC2, INC2_ALI1, INC3, INC7, descreveMatrizDeRevisao } from './revisaoMatrizFilhoDeMovido';

descreveMatrizDeRevisao('ETA — revisão em artigo movido: exclusão de descendente com desfazer e lote (#1117)', m => {
  it('excluir o inciso, mover duas vezes, recusar a exclusão, recusar todas', async () => {
    await m.excluir(INC2);
    await m.mover(ART4, 'abaixo');
    await m.mover(ART4, 'abaixo');
    await m.recusar(INC2);
    await m.voltaAoOriginal();
  });

  it('mover, excluir o inciso, recusar a exclusão, desfazer três vezes', async () => {
    await m.mover(ART4, 'abaixo');
    await m.excluir(INC7);
    await m.recusar(INC7);
    await m.desfazer();
    await m.desfazer();
    await m.desfazer();
    await m.voltaAoOriginal();
  });

  it('mover, excluir inciso e alínea de outro inciso, aceitar todas', async () => {
    await m.mover(ART4, 'abaixo');
    await m.excluir(INC3);
    await m.excluir(INC2_ALI1);
    await m.aceitarTodas();
    expect(m.revisoesPrincipais().length).to.equal(0);
  });
});
