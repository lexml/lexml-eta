import { ART3, ART4, CAP2, descreveMatrizDeAgrupador } from './revisaoMatrizMoverAgrupador';

// Capítulo movido com artigo excluído: a linha excluída acompanha o capítulo na tela (#1083).
descreveMatrizDeAgrupador('ETA — capítulo movido com artigo excluído, na tela e no modelo (#1083)', m => {
  it('mover o capítulo, excluir um artigo dele, recusar o movimento e depois a exclusão', async () => {
    await m.mover(CAP2, 'acima');
    await m.excluir(ART3);
    await m.recusar(CAP2);
    await m.recusar(ART3);
    m.confereOriginal();
  });

  it('excluir um artigo, mover o capítulo, desfazer, refazer e recusar todas', async () => {
    await m.excluir(ART4);
    await m.mover(CAP2, 'acima');
    await m.desfazer();
    await m.refazer();
    await m.voltaAoOriginal();
  });

  it('mover o capítulo, excluir um artigo, mover de volta e recusar todas', async () => {
    await m.mover(CAP2, 'acima');
    await m.excluir(ART4);
    await m.mover(CAP2, 'abaixo');
    await m.voltaAoOriginal();
  });
});
