import { expect } from '@open-wc/testing';
import { Articulacao, Artigo, Dispositivo } from '../../../../src/model/dispositivo/dispositivo';
import { ElementoAction } from '../../../../src/model/lexml/acao';
import { MOVER_ELEMENTO_ABAIXO } from '../../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../../src/model/lexml/acao/moverElementoAcimaAction';
import { createAlteracao, createArticulacao, criaDispositivo } from '../../../../src/model/lexml/dispositivo/dispositivoLexmlFactory';
import { TipoDispositivo } from '../../../../src/model/lexml/tipo/tipoDispositivo';

const agrupador = (pai: Dispositivo, tipo: string, rotulo: string): Dispositivo => {
  const d = criaDispositivo(pai, tipo);
  d.rotulo = rotulo;
  return d;
};

const opcoesDeMover = (dispositivo: Dispositivo): string[] =>
  dispositivo
    .getAcoesPossiveis(dispositivo)
    .map((a: ElementoAction) => a.descricao!)
    .filter((d: string) => [MOVER_ELEMENTO_ACIMA, MOVER_ELEMENTO_ABAIXO].includes(d))
    .sort();

describe('Opções de mover no menu do agrupador', () => {
  let articulacao: Articulacao;
  let cap1: Dispositivo;
  let cap2: Dispositivo;
  let cap3: Dispositivo;
  let secaoUnica: Dispositivo;

  beforeEach(() => {
    articulacao = createArticulacao();
    cap1 = agrupador(articulacao, TipoDispositivo.capitulo.tipo, 'CAPÍTULO I');
    criaDispositivo(cap1, TipoDispositivo.artigo.tipo);
    cap2 = agrupador(articulacao, TipoDispositivo.capitulo.tipo, 'CAPÍTULO II');
    secaoUnica = agrupador(cap2, TipoDispositivo.secao.tipo, 'Seção I');
    criaDispositivo(secaoUnica, TipoDispositivo.artigo.tipo);
    cap3 = agrupador(articulacao, TipoDispositivo.capitulo.tipo, 'CAPÍTULO III');
    criaDispositivo(cap3, TipoDispositivo.artigo.tipo);
  });

  it('capítulo do meio oferece mover para cima e para baixo', () => {
    expect(opcoesDeMover(cap2)).to.deep.equal([MOVER_ELEMENTO_ABAIXO, MOVER_ELEMENTO_ACIMA].sort());
  });

  it('primeiro capítulo oferece só mover para baixo', () => {
    expect(opcoesDeMover(cap1)).to.deep.equal([MOVER_ELEMENTO_ABAIXO]);
  });

  it('último capítulo oferece só mover para cima', () => {
    expect(opcoesDeMover(cap3)).to.deep.equal([MOVER_ELEMENTO_ACIMA]);
  });

  it('artigo solto antes do primeiro capítulo impede mover para cima', () => {
    const artSolto = criaDispositivo(articulacao, TipoDispositivo.artigo.tipo, undefined, 0) as Artigo;
    expect(articulacao.filhos[0]).to.equal(artSolto);
    expect(opcoesDeMover(cap1)).to.deep.equal([MOVER_ELEMENTO_ABAIXO]);
  });

  it('agrupador único no pai não oferece mover', () => {
    expect(opcoesDeMover(secaoUnica)).to.be.empty;
  });

  it('agrupador de bloco de alteração oferece mover só para o irmão do mesmo tipo no bloco', () => {
    const artHospedeiro = criaDispositivo(cap3, TipoDispositivo.artigo.tipo) as Artigo;
    createAlteracao(artHospedeiro);
    const capCitado1 = agrupador(artHospedeiro.alteracoes!, TipoDispositivo.capitulo.tipo, 'CAPÍTULO III');
    const capCitado2 = agrupador(artHospedeiro.alteracoes!, TipoDispositivo.capitulo.tipo, 'CAPÍTULO IV');
    capCitado1.isDispositivoAlteracao = true;
    capCitado2.isDispositivoAlteracao = true;
    expect(opcoesDeMover(capCitado1)).to.deep.equal([MOVER_ELEMENTO_ABAIXO]);
    expect(opcoesDeMover(capCitado2)).to.deep.equal([MOVER_ELEMENTO_ACIMA]);
  });

  it('as demais opções do agrupador continuam oferecidas', () => {
    const descricoes = cap2.getAcoesPossiveis(cap2).map((a: ElementoAction) => a.descricao);
    expect(descricoes).to.include('Numerar dispositivo');
    expect(descricoes).to.include('Adicionar Título, Capítulo, Seção e outros');
  });
});
