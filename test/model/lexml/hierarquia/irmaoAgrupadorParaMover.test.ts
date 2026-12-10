import { expect } from '@open-wc/testing';
import { Articulacao, Artigo, Dispositivo } from '../../../../src/model/dispositivo/dispositivo';
import { createAlteracao, createArticulacao, criaDispositivo } from '../../../../src/model/lexml/dispositivo/dispositivoLexmlFactory';
import { TipoDispositivo } from '../../../../src/model/lexml/tipo/tipoDispositivo';
import { getIrmaoAgrupadorParaMover } from '../../../../src/model/lexml/hierarquia/irmaoAgrupadorParaMover';

const agrupador = (pai: Dispositivo, tipo: string, rotulo: string): Dispositivo => {
  const d = criaDispositivo(pai, tipo);
  d.rotulo = rotulo;
  return d;
};

describe('getIrmaoAgrupadorParaMover', () => {
  let articulacao: Articulacao;
  let artSolto: Artigo;
  let cap1: Dispositivo;
  let cap2: Dispositivo;
  let cap3: Dispositivo;
  let secaoUnica: Dispositivo;

  beforeEach(() => {
    articulacao = createArticulacao();
    artSolto = criaDispositivo(articulacao, TipoDispositivo.artigo.tipo) as Artigo;
    cap1 = agrupador(articulacao, TipoDispositivo.capitulo.tipo, 'CAPÍTULO I');
    criaDispositivo(cap1, TipoDispositivo.artigo.tipo);
    cap2 = agrupador(articulacao, TipoDispositivo.capitulo.tipo, 'CAPÍTULO II');
    secaoUnica = agrupador(cap2, TipoDispositivo.secao.tipo, 'Seção I');
    criaDispositivo(secaoUnica, TipoDispositivo.artigo.tipo);
    cap3 = agrupador(articulacao, TipoDispositivo.capitulo.tipo, 'CAPÍTULO III');
  });

  it('capítulo do meio tem irmão acima e abaixo', () => {
    expect(getIrmaoAgrupadorParaMover(cap2, 'acima')).to.equal(cap1);
    expect(getIrmaoAgrupadorParaMover(cap2, 'abaixo')).to.equal(cap3);
  });

  it('último capítulo não tem irmão abaixo', () => {
    expect(getIrmaoAgrupadorParaMover(cap3, 'acima')).to.equal(cap2);
    expect(getIrmaoAgrupadorParaMover(cap3, 'abaixo')).to.be.undefined;
  });

  it('artigo solto antes do primeiro capítulo não é irmão para troca', () => {
    expect(getIrmaoAgrupadorParaMover(cap1, 'acima')).to.be.undefined;
    expect(getIrmaoAgrupadorParaMover(cap1, 'abaixo')).to.equal(cap2);
  });

  it('primeiro filho da articulação não tem irmão acima', () => {
    articulacao.removeFilho(artSolto);
    expect(articulacao.filhos[0]).to.equal(cap1);
    expect(getIrmaoAgrupadorParaMover(cap1, 'acima')).to.be.undefined;
  });

  it('agrupador único no pai não tem irmão em nenhum sentido', () => {
    expect(getIrmaoAgrupadorParaMover(secaoUnica, 'acima')).to.be.undefined;
    expect(getIrmaoAgrupadorParaMover(secaoUnica, 'abaixo')).to.be.undefined;
  });

  it('seção não troca com agrupador de outro tipo nem com artigo do mesmo pai', () => {
    const secao2 = agrupador(cap2, TipoDispositivo.secao.tipo, 'Seção II');
    const artDepoisDasSecoes = criaDispositivo(cap2, TipoDispositivo.artigo.tipo);
    expect(getIrmaoAgrupadorParaMover(secaoUnica, 'abaixo')).to.equal(secao2);
    expect(getIrmaoAgrupadorParaMover(secao2, 'acima')).to.equal(secaoUnica);
    expect(getIrmaoAgrupadorParaMover(secao2, 'abaixo')).to.be.undefined;
    expect(artDepoisDasSecoes.pai).to.equal(cap2);
  });

  it('título não troca com capítulo vizinho', () => {
    const titulo = agrupador(articulacao, TipoDispositivo.titulo.tipo, 'TÍTULO I');
    expect(getIrmaoAgrupadorParaMover(titulo, 'acima')).to.be.undefined;
    expect(getIrmaoAgrupadorParaMover(cap3, 'abaixo')).to.be.undefined;
  });

  it('artigo e articulação não são agrupadores que se movem por esta regra', () => {
    expect(getIrmaoAgrupadorParaMover(artSolto, 'abaixo')).to.be.undefined;
    expect(getIrmaoAgrupadorParaMover(articulacao, 'abaixo')).to.be.undefined;
  });

  it('agrupadores de bloco de alteração trocam entre si, sem sair do bloco', () => {
    const artHospedeiro = criaDispositivo(cap3, TipoDispositivo.artigo.tipo) as Artigo;
    createAlteracao(artHospedeiro);
    const capCitado1 = agrupador(artHospedeiro.alteracoes!, TipoDispositivo.capitulo.tipo, 'CAPÍTULO V');
    const capCitado2 = agrupador(artHospedeiro.alteracoes!, TipoDispositivo.capitulo.tipo, 'CAPÍTULO VI');
    capCitado1.isDispositivoAlteracao = true;
    capCitado2.isDispositivoAlteracao = true;
    expect(getIrmaoAgrupadorParaMover(capCitado1, 'abaixo')).to.equal(capCitado2);
    expect(getIrmaoAgrupadorParaMover(capCitado2, 'acima')).to.equal(capCitado1);
    expect(getIrmaoAgrupadorParaMover(capCitado1, 'acima')).to.be.undefined;
    expect(getIrmaoAgrupadorParaMover(capCitado2, 'abaixo')).to.be.undefined;
  });
});
