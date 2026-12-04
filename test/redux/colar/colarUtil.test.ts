import { expect } from '@open-wc/testing';
import { ajustarRotuloArtigo, converterSufixoDosRotulos, getJsonixFromTexto } from '../../../src/redux/elemento/util/colarUtil';

describe('Testando funções do colarUtil', () => {
  it('envia texto sem tags HTML ao parser, preservando o conteúdo e as quebras de linha', async () => {
    const fetchOriginal = window.fetch;
    let requisicao: RequestInit | undefined;
    window.fetch = async (_url, options) => {
      requisicao = options;
      return new Response(JSON.stringify({ resultado: 'ok' }));
    };
    try {
      const resultado = await getJsonixFromTexto('<b>Direitos e garantias</b>\nArt. 1º Texto <i>destacado</i> com x<sup>2</sup>.\n§ 1º Outro texto.');
      expect(requisicao?.body).to.equal('Direitos e garantias\nArt. 1º Texto destacado com x2.\n§ 1º Outro texto.');
      expect(resultado).to.deep.equal({ resultado: 'ok' });
    } finally {
      window.fetch = fetchOriginal;
    }
  });

  it('ajustarRotuloArtigo', () => {
    const texto = 'Art.          1 Novo texto para o artigo.';
    expect(ajustarRotuloArtigo(texto).startsWith('Art. 1 Novo texto')).to.be.true;
  });

  it('converterSufixoDosRotulos', () => {
    const texto = `Art. 1-1 Teste 1.
I - inciso 1;
I-1 - inciso 1;
II - inciso 2:
a) teste 1;
a-1) teste xxx;
a-27) teste xxx;
b) teste 2:
1. teste 1;
1-1. teste xxx;
2. teste 2;
§1 Parágrafo 1.
§1-1 Parágrafo 1.
§2 Parágrafo 2.
Art. 2-1 Teste 1.
`;

    const textoEsperado = `Art. 1-A Teste 1.
I - inciso 1;
I-A - inciso 1;
II - inciso 2:
a) teste 1;
a-A) teste xxx;
a-AA) teste xxx;
b) teste 2:
1. teste 1;
1-A. teste xxx;
2. teste 2;
§1 Parágrafo 1.
§1-A Parágrafo 1.
§2 Parágrafo 2.
Art. 2-A Teste 1.
`;

    expect(converterSufixoDosRotulos(texto)).to.equal(textoEsperado);
  });
});
