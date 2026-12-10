import { expect } from '@open-wc/testing';
import { ART1, ART3, ART4, ART5, CAP1, CAP2, CAP3, descreveMatrizDeAgrupador } from './revisaoMatrizMoverAgrupador';

// Capítulo movido com artigo alterado ou incluído, aceitar e recusar, também em lote (#1083).
descreveMatrizDeAgrupador('ETA — capítulo movido com artigo alterado ou incluído, na tela e no modelo (#1083)', m => {
  const descricoes = (): string[] =>
    m
      .revisoesPrincipais()
      .map(r => `${r.revisao} ${r.elementoAposRevisao.tipo} ${r.elementoAposRevisao.lexmlId}`)
      .sort();

  it('mover o capítulo, alterar um artigo dele, recusar o movimento e depois a alteração', async () => {
    await m.mover(CAP1, 'abaixo');
    await m.alterar(ART1);
    await m.recusar(CAP1);
    await m.recusar(ART1);
    m.confereOriginal();
  });

  it('mover o capítulo duas vezes, alterar um artigo, aceitar o movimento e aceitar todas', async () => {
    await m.mover(CAP3, 'acima');
    await m.mover(CAP3, 'acima');
    await m.alterar(ART5);
    await m.aceitar(CAP3);
    expect(m.revisoesPrincipais().length, 'só a revisão própria do artigo').to.equal(1);
    await m.aceitarTodas();
    expect(m.revisoesPrincipais().length).to.equal(0);
  });

  it('mover o capítulo, excluir e incluir artigos, recusar todas, desfazer e refazer', async () => {
    await m.mover(CAP2, 'acima');
    await m.excluir(ART3);
    await m.incluirDepois(ART4);
    const antes = descricoes();
    await m.voltaAoOriginal();
    await m.desfazer();
    expect(descricoes(), 'revisões de volta ao desfazer o recusar todas').to.deep.equal(antes);
    await m.refazer();
    m.confereOriginal();
  });
});
