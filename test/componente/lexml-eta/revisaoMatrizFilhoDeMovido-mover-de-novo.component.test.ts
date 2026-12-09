import { ART4, ART6, ART6_INC1, ART6_INC2, INC2_ALI1, INC3, descreveMatrizDeRevisao } from './revisaoMatrizFilhoDeMovido';

descreveMatrizDeRevisao('ETA — revisão em artigo movido de novo, com desfazer e refazer (#1117)', m => {
  it('mover, alterar um inciso, excluir uma alínea, mover de volta, desfazer e refazer', async () => {
    await m.mover(ART4, 'abaixo');
    await m.alterar(INC3);
    await m.excluir(INC2_ALI1);
    await m.mover(ART4, 'acima');
    await m.desfazer();
    await m.desfazer();
    await m.refazer();
    await m.refazer();
    await m.voltaAoOriginal();
  });

  it('mover para cima, excluir um inciso, alterar outro, mover de novo, recusar todas', async () => {
    await m.mover(ART6, 'acima');
    await m.excluir(ART6_INC1);
    await m.alterar(ART6_INC2);
    await m.mover(ART6, 'acima');
    await m.voltaAoOriginal();
  });

  it('mover, excluir, mover de novo, desfazer e refazer a nova movimentação, aceitar a movimentação, recusar a exclusão', async () => {
    await m.mover(ART6, 'acima');
    await m.excluir(ART6_INC2);
    await m.mover(ART6, 'acima');
    await m.desfazer();
    await m.refazer();
    await m.aceitar(ART6);
    await m.recusar(ART6_INC2);
  });

  // O último do pai, movido duas vezes, volta ao fim (a referência de origem nula não é recalculada).
  it('mover o último artigo para cima duas vezes, recusar todas', async () => {
    await m.mover(ART6, 'acima');
    await m.mover(ART6, 'acima');
    await m.voltaAoOriginal();
  });

  it('mover para cima, excluir inciso, mover de novo, recusar a movimentação, recusar todas', async () => {
    await m.mover(ART6, 'acima');
    await m.excluir(ART6_INC1);
    await m.mover(ART6, 'acima');
    await m.recusar(ART6);
    await m.voltaAoOriginal();
  });

  it('mover para cima, excluir inciso, mover de novo, recusar todas', async () => {
    await m.mover(ART6, 'acima');
    await m.excluir(ART6_INC1);
    await m.mover(ART6, 'acima');
    await m.voltaAoOriginal();
  });
});
