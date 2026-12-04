import { expect } from '@open-wc/testing';
import { ajustaHtmlParaColagem } from '../../src/redux/elemento/util/colarUtil';
import { EtaClipboard } from '../../src/util/eta-quill/eta-clipboard';

describe('Detecção de dispositivos na colagem', () => {
  const clipboard = Object.create(EtaClipboard.prototype);

  it('reconhece rótulos no início do texto ou imediatamente depois de uma linha de título', () => {
    const dispositivos = ['Art. 1º Texto', '§ 1º Texto', 'Parágrafo único. Texto', 'L - Texto', 'b) Texto', 'aa) Texto', '1. Texto'];
    dispositivos.forEach(dispositivo => {
      expect(clipboard.hasRotulo(dispositivo), dispositivo).to.equal(true);
      ['\n', '\r\n', '\r'].forEach(quebra => {
        const texto = `Direitos e garantias${quebra}  ${dispositivo}`;
        expect(clipboard.hasRotulo(texto), texto).to.equal(true);
      });
    });
  });

  it('reconhece título e artigo em parágrafos de HTML ajustado para colagem', () => {
    const texto = ajustaHtmlParaColagem('<p><strong>Direitos e garantias</strong></p><p>Art. 1º São assegurados os direitos.</p>');
    expect(clipboard.hasRotulo(texto)).to.equal(true);
  });

  it('reconhece agrupadores somente na primeira linha', () => {
    const agrupadores = ['PARTE I', 'LIVRO I', 'TÍTULO I', 'CAPÍTULO I', 'Seção I', 'Subseção I'];
    agrupadores.forEach(agrupador => {
      expect(clipboard.hasRotulo(agrupador), agrupador).to.equal(true);
      const texto = `Disposições gerais\n${agrupador}`;
      expect(clipboard.hasRotulo(texto), texto).to.equal(false);
    });
  });

  it('não procura dispositivos depois da segunda linha ou no meio de uma linha', () => {
    const textos = [
      '',
      'Texto simples',
      'Direitos e garantias\nTexto simples',
      'Direitos e Art. 1º na mesma linha',
      'Primeira linha\nSegunda linha\nArt. 1º Texto',
      'Direitos e garantias\n\nArt. 1º Texto',
      'Direitos e garantias\nReferência ao Art. 1º no texto',
    ];
    textos.forEach(texto => expect(clipboard.hasRotulo(texto), texto).to.equal(false));
  });
});
