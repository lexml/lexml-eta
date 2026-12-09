import { expect } from '@open-wc/testing';
import { ART4, INC2, INC2_ALI1, INC3, INC7, descreveMatrizDeRevisao } from './revisaoMatrizFilhoDeMovido';

descreveMatrizDeRevisao('ETA — revisão em artigo movido: exclusão de descendente (#1117)', m => {
  it('mover o artigo, excluir o inciso, recusar a movimentação, recusar a exclusão', async () => {
    await m.mover(ART4, 'abaixo');
    await m.excluir(INC2);
    await m.recusar(ART4);
    await m.recusar(INC2);
    await m.voltaAoOriginal();
  });

  it('mover o artigo, excluir a alínea, aceitar a movimentação, recusar a exclusão', async () => {
    await m.mover(ART4, 'abaixo');
    await m.excluir(INC2_ALI1);
    await m.aceitar(ART4);
    await m.recusar(INC2_ALI1);
  });

  it('mover, excluir o inciso, aceitar a exclusão, recusar a movimentação', async () => {
    await m.mover(ART4, 'abaixo');
    await m.excluir(INC3);
    await m.aceitar(INC3);
    await m.recusar(ART4);
  });

  it('mover, excluir o inciso, desfazer, refazer, aceitar todas', async () => {
    await m.mover(ART4, 'abaixo');
    await m.excluir(INC7);
    await m.desfazer();
    await m.refazer();
    await m.aceitarTodas();
    expect(m.revisoesPrincipais().length).to.equal(0);
  });
});
