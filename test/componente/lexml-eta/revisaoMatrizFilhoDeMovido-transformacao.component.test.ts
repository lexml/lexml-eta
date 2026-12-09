import { expect } from '@open-wc/testing';
import { ART4, INC2, INC2_ALI1, INC2_ALI2, INC3, INC3_ALI1, INC3_ALI2, INC7, INC7_ALI2, descreveMatrizDeRevisao } from './revisaoMatrizFilhoDeMovido';

descreveMatrizDeRevisao('ETA — revisão em descendente transformado, incluído ou movido entre irmãos (#1117)', m => {
  it('mover, incluir alínea, alterar outra, recusar a movimentação, recusar a inclusão', async () => {
    await m.mover(ART4, 'abaixo');
    await m.incluirDepois(INC3_ALI1);
    await m.alterar(INC2_ALI2);
    await m.recusar(ART4);
    await m.recusar('incluido 1');
    await m.voltaAoOriginal();
  });

  it('transformar inciso com alíneas em alínea (TAB), alterar e excluir os novos itens, recusar a transformação', async () => {
    await m.tab(INC3);
    await m.alterar(INC3_ALI1);
    await m.excluir(INC3_ALI2);
    await m.recusar(INC3);
    await m.voltaAoOriginal();
  });

  it('mover inciso entre irmãos, mover o artigo, alterar o inciso movido, excluir alínea dele, recusar a movimentação do artigo', async () => {
    await m.mover(INC2, 'abaixo');
    await m.mover(ART4, 'acima');
    await m.alterar(INC2);
    await m.excluir(INC2_ALI1);
    await m.recusar(ART4);
    await m.voltaAoOriginal();
  });

  it('transformar inciso com alíneas (TAB), alterar, excluir e aceitar a exclusão, recusar todas', async () => {
    await m.tab(INC3);
    await m.alterar(INC3_ALI1);
    await m.excluir(INC3);
    await m.aceitar(INC3);
    await m.recusarTodas();
    expect(m.revisoesPrincipais().length).to.equal(0);
  });

  // O descendente transformado por conta própria volta no tipo atual ao recusar a movimentação do pai (não no da carona).
  it('mover, transformar a última alínea em inciso (SHIFT+TAB), alterar, recusar a movimentação, recusar todas', async () => {
    await m.mover(ART4, 'abaixo');
    await m.shiftTab(INC7_ALI2);
    await m.alterar(INC7_ALI2);
    await m.recusar(ART4);
    await m.voltaAoOriginal();
  });

  it('excluir inciso sem mover, recusar todas, desfazer e refazer', async () => {
    await m.excluir(INC7);
    await m.voltaAoOriginal();
    await m.desfazer();
    await m.refazer();
    m.confereOriginal();
  });
});
