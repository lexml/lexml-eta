import { expect, fixture } from '@open-wc/testing';
import '../../../src';
import type { LexmlEtaComponent } from '../../../src';
import { novoDocumentoComArtigos } from '../../doc/documentoArticulado';

const TOTAL_ARTIGOS = 40;
const ARTIGO_VAZIO = 20;
const ARTIGO_LONGO = 30;

const texto = (n: number): string | undefined => (n === ARTIGO_VAZIO ? '' : n === ARTIGO_LONGO ? 'Texto longo do artigo. '.repeat(300).trim() : undefined);

const documento = (): any =>
  novoDocumentoComArtigos(
    Array.from({ length: TOTAL_ARTIGOS }, (_, i) => {
      const n = i + 1;
      return { rotulo: `Art. ${n}${n < 10 ? 'º' : '.'}`, id: `art${n}`, texto: texto(n) };
    })
  );

// #1111: o <br> do texto vazio fica oculto e tem retângulo zerado (o Quill rolava como se o cursor estivesse acima da área),
// e a linha fora da área ia para o topo dela em vez de rolar só o necessário.
describe('ETA — rolagem ao mudar a linha do cursor', () => {
  let component: LexmlEtaComponent;
  let quill: any;
  let root: HTMLElement;

  const artigo = (numero: number): any => {
    let linha = quill.getPrimeiraLinha();
    while (linha && !(linha.tipo === 'Artigo' && linha.numero === String(numero))) {
      linha = linha.next;
    }
    return linha;
  };

  // Bordas da área visível do editor, sem a borda do elemento.
  const area = (): { topo: number; base: number } => {
    const topo = root.getBoundingClientRect().top + root.clientTop;
    return { topo, base: topo + root.clientHeight };
  };

  const retangulo = (linha: any): DOMRect => linha.domNode.getBoundingClientRect();

  // Rola a área até o topo da linha ficar `deslocamento` px abaixo da borda de cima.
  const rolarAte = (linha: any, deslocamento: number): void => {
    root.scrollTop += retangulo(linha).top - area().topo - deslocamento;
  };

  // A rolagem até a linha atual é agendada num setTimeout.
  const mudarParaLinha = async (linha: any): Promise<void> => {
    quill.atualizarLinhaCorrente(linha);
    await new Promise(resolve => setTimeout(resolve, 20));
  };

  beforeEach(async () => {
    component = await fixture<LexmlEtaComponent>('<lexml-eta></lexml-eta>');
    (component as any).getParlamentares = async (): Promise<[]> => [];
    await component.abrirDocumentoArticulado(documento());
    const editor: any = component.querySelector('lexml-eta-proposicao-editor');
    await editor.aguardarCarregamentoDasLinhas();
    await new Promise(resolve => setTimeout(resolve, 50));
    quill = editor.quill;
    root = quill.root;
    root.style.height = '300px';
    root.style.overflowY = 'auto';
  });

  it('a área do editor não começa no topo da janela, e o texto do artigo vazio só tem o <br> oculto', () => {
    expect(root.getBoundingClientRect().top > 0).to.be.true;
    const conteudo: HTMLElement = artigo(ARTIGO_VAZIO).blotConteudo.domNode;
    expect(conteudo.textContent).to.equal('');
    expect(getComputedStyle(conteudo.querySelector('br')!).display).to.equal('none');
  });

  it('com o cursor num artigo vazio no meio da área, o scrollIntoView do Quill não rola a tela', () => {
    const vazio = artigo(ARTIGO_VAZIO);
    rolarAte(vazio, 100);
    quill.setSelection(quill.getIndex(vazio.blotConteudo), 0, 'silent');
    const rolagem = root.scrollTop;

    quill.scrollIntoView();

    expect(root.scrollTop).to.equal(rolagem);
  });

  it('com o cursor num artigo com texto abaixo da área, o scrollIntoView do Quill continua rolando até o cursor', () => {
    rolarAte(artigo(ARTIGO_VAZIO), 100);
    let abaixo = artigo(ARTIGO_VAZIO);
    while (abaixo.domNode.getBoundingClientRect().top <= root.getBoundingClientRect().bottom) {
      abaixo = abaixo.next;
    }
    quill.setSelection(quill.getIndex(abaixo.blotConteudo), 0, 'silent');
    expect(abaixo.domNode.getBoundingClientRect().top > root.getBoundingClientRect().bottom, 'artigo abaixo da área').to.be.true;
    const rolagem = root.scrollTop;

    quill.scrollIntoView();

    expect(root.scrollTop > rolagem).to.be.true;
  });

  it('linha cortada pela borda de baixo fica com a base na borda de baixo', async () => {
    const linha = artigo(25);
    rolarAte(linha, root.clientHeight - 10);
    expect(retangulo(linha).height > 10).to.be.true;
    const rolagem = root.scrollTop;

    await mudarParaLinha(linha);

    expect(retangulo(linha).bottom).to.be.closeTo(area().base, 1);
    expect(root.scrollTop - rolagem).to.be.closeTo(retangulo(linha).height - 10, 1);
  });

  it('linha em parte acima da área fica com o topo na borda de cima', async () => {
    const linha = artigo(25);
    rolarAte(linha, -10);

    await mudarParaLinha(linha);

    expect(retangulo(linha).top).to.be.closeTo(area().topo, 1);
  });

  it('linha inteira na área não rola a tela', async () => {
    const linha = artigo(25);
    rolarAte(linha, 100);
    const rolagem = root.scrollTop;

    await mudarParaLinha(linha);

    expect(root.scrollTop).to.equal(rolagem);
  });

  it('linha mais alta que a área, ocupando parte dela, não rola a tela', async () => {
    const longo = artigo(ARTIGO_LONGO);
    expect(retangulo(longo).height > root.clientHeight, 'artigo mais alto que a área').to.be.true;
    rolarAte(longo, -50);
    const rolagem = root.scrollTop;

    await mudarParaLinha(longo);

    expect(root.scrollTop).to.equal(rolagem);
  });

  it('linha mais alta que a área, abaixo dela, fica com o topo na borda de cima', async () => {
    const longo = artigo(ARTIGO_LONGO);
    rolarAte(longo, root.clientHeight + 100);

    await mudarParaLinha(longo);

    expect(retangulo(longo).top).to.be.closeTo(area().topo, 1);
  });
});
