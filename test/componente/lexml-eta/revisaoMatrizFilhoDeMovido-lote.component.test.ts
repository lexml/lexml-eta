import { expect } from '@open-wc/testing';
import { ART4, INC2, INC2_ALI2, INC3, INC3_ALI1, INC7, descreveMatrizDeRevisao } from './revisaoMatrizFilhoDeMovido';

// No lote, o descendente reincluído por uma recusa e retirado pela recusa da movimentação do pai não fica na tela (#1117).
descreveMatrizDeRevisao('ETA — recusar todas com exclusão em artigo movido ou transformado, desfazer e refazer (#1117)', m => {
  it('mover, alterar inciso, excluir alínea, mover inciso entre irmãos, recusar todas', async () => {
    await m.mover(ART4, 'abaixo');
    await m.alterar(INC2);
    await m.excluir(INC3_ALI1);
    await m.mover(INC3, 'acima');
    await m.voltaAoOriginal();
  });

  it('mover o artigo para cima, excluir incisos, recusar todas, desfazer e refazer', async () => {
    await m.mover(ART4, 'acima');
    await m.excluir(INC7);
    await m.excluir(INC2_ALI2);
    await m.voltaAoOriginal();
    await m.desfazer();
    expect(m.revisoesPrincipais().length, 'revisões de volta ao desfazer o recusar todas').to.equal(3);
    await m.refazer();
    m.confereOriginal();
  });

  it('transformar (TAB), excluir descendente, mover o artigo, recusar todas, desfazer e refazer', async () => {
    await m.tab(INC3);
    await m.excluir(INC3_ALI1);
    await m.mover(ART4, 'abaixo');
    await m.voltaAoOriginal();
    await m.desfazer();
    expect(m.revisoesPrincipais().length, 'revisões de volta ao desfazer o recusar todas').to.equal(3);
    await m.refazer();
    m.confereOriginal();
  });
});
