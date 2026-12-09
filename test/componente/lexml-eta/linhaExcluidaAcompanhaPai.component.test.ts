import { expect, fixture } from '@open-wc/testing';
import '../../../src';
import type { LexmlEtaComponent } from '../../../src';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { ativarDesativarRevisaoAction } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { aceitarRevisaoAction } from '../../../src/model/lexml/acao/aceitarRevisaoAction';
import { atualizarTextoElementoAction } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { moverElementoAbaixoAction } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { moverElementoAcimaAction } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { redoAction } from '../../../src/model/lexml/acao/redoAction';
import { rejeitarRevisaoAction } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { removerElementoAction } from '../../../src/model/lexml/acao/removerElementoAction';
import { UndoAction } from '../../../src/model/lexml/acao/undoAction';
import { buscaDispositivoById } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';
import { findRevisaoPropriaByElementoUuid } from '../../../src/redux/elemento/util/revisaoUtil';
import { Usuario } from '../../../src/model/revisao/usuario';
import { StateType } from '../../../src/redux/state';
import { rootStore } from '../../../src/redux/store';
import { novoDocumentoArticulado } from '../../doc/documentoArticulado';

// Arts. 1º a 3º; o Art. 2º com um parágrafo.
const documentoComArtigos = (): any => {
  const documento = novoDocumentoArticulado();
  const articulacao = documento.value.projetoNorma.norma.articulacao;
  const modelo = JSON.stringify(articulacao.lXhier[0]);
  articulacao.lXhier = [1, 2, 3].map(n => {
    const artigo = JSON.parse(modelo.split('art1').join(`art${n}`));
    artigo.value.rotulo = `Art. ${n}º`;
    if (n !== 2) artigo.value.lXcontainersOmissis = artigo.value.lXcontainersOmissis.slice(0, 1);
    artigo.value.lXcontainersOmissis[0].value.p[0].content = [`Texto do artigo ${n}.`];
    return artigo;
  });
  return documento;
};

// #1117 (D11): em revisão, a linha do subordinado excluído acompanha o pai movido, uma única vez, e o desfazer não a duplica nem a recria como viva.
describe('ETA — linha excluída acompanha o artigo movido em revisão', () => {
  let component: LexmlEtaComponent;
  let quill: any;

  const aguarda = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 50));
  const dispositivo = (id: string): any => buscaDispositivoById(rootStore.getState().elementoReducer.articulacao!, id);
  const despacha = async (acao: any): Promise<void> => {
    rootStore.dispatch(acao);
    await aguarda();
  };
  const excluida = (linha: any): boolean => (linha.elemento?.revisao as RevisaoElemento | undefined)?.stateType === StateType.ElementoRemovido;
  // Sequência das linhas da articulação: "Art: texto", "Par: texto" e "EXCLUIDO Par: texto".
  const linhas = (): string[] => {
    const resultado: string[] = [];
    for (let linha = quill.linhaAtual?.parent?.children?.head ?? quill.scroll.children.head; linha; linha = linha.next) {
      if (['Artigo', 'Paragrafo'].includes(linha.tipo)) {
        resultado.push(`${excluida(linha) ? 'EXCLUIDO ' : ''}${linha.tipo === 'Artigo' ? 'Art' : 'Par'}: ${linha.elemento?.conteudo?.texto ?? ''}`);
      }
    }
    return resultado;
  };

  beforeEach(async () => {
    component = await fixture<LexmlEtaComponent>('<lexml-eta></lexml-eta>');
    (component as any).getParlamentares = async (): Promise<[]> => [];
    await component.abrirDocumentoArticulado(documentoComArtigos());
    component.setUsuario(new Usuario('Fulano de Tal', 'sf:fulano', 'FT'));
    const editor: any = component.querySelector('lexml-eta-proposicao-editor');
    await editor.aguardarCarregamentoDasLinhas();
    await aguarda();
    quill = editor.quill;
    await despacha(ativarDesativarRevisaoAction.execute());
  });

  afterEach(() => {
    (component?.querySelector('lexml-eta-proposicao-editor') as any)?.cancelarTimerOnChangePendente?.();
    rootStore.getState().elementoReducer.emRevisao && rootStore.dispatch(ativarDesativarRevisaoAction.execute());
  });

  it('excluir o parágrafo e mover o artigo leva a linha excluída junto, uma única vez', async () => {
    const paragrafo = dispositivo('art2').filhos[0];
    const textoParagrafo = paragrafo.texto;
    await despacha(removerElementoAction.execute(createElemento(paragrafo), undefined));
    expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`, 'Art: Texto do artigo 3.']);

    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
    expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 3.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`]);

    await despacha(UndoAction());
    expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`, 'Art: Texto do artigo 3.']);

    await despacha(redoAction());
    expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 3.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`]);
  });

  it('recusar a movimentação devolve o artigo com a linha excluída junto, e desfazer a recusa a leva de novo', async () => {
    const paragrafo = dispositivo('art2').filhos[0];
    const textoParagrafo = paragrafo.texto;
    await despacha(removerElementoAction.execute(createElemento(paragrafo), undefined));
    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));

    const movido = findRevisaoPropriaByElementoUuid(rootStore.getState().elementoReducer.revisoes, dispositivo('art3').uuid)!;
    await despacha(rejeitarRevisaoAction.execute(createElemento(dispositivo('art3')), movido));
    expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`, 'Art: Texto do artigo 3.']);

    await despacha(UndoAction());
    expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 3.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`]);
  });

  // A linha do parágrafo já exibe a carona do artigo movido: excluí-lo não pode apagá-la da tela.
  describe('mover o artigo e depois excluir o parágrafo', () => {
    let textoParagrafo: string;
    const exclusao = (): RevisaoElemento =>
      (rootStore.getState().elementoReducer.revisoes as RevisaoElemento[]).find(r => r.stateType === StateType.ElementoRemovido && !r.idRevisaoElementoPrincipal)!;
    const linhaExcluida = (): any => {
      for (let l = quill.scroll.children.head; l; l = l.next) {
        if (excluida(l)) return l;
      }
      return undefined;
    };
    const movidoComExcluido = (): string[] => ['Art: Texto do artigo 1.', 'Art: Texto do artigo 3.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`];

    beforeEach(async () => {
      await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
      const paragrafo = dispositivo('art3').filhos[0];
      textoParagrafo = paragrafo.texto;
      await despacha(removerElementoAction.execute(createElemento(paragrafo), undefined));
    });

    it('a linha excluída fica na tela, com marca, cor de exclusão e menu de aceitar e recusar', () => {
      expect(linhas()).to.deep.equal(movidoComExcluido());
      const linha = linhaExcluida();
      expect(!!linha.containerRevisao?.blotBotaoAceitarRevisao).to.be.true;
      expect(linha.domNode.getAttribute('tipo-revisao')).to.equal('exclusao');
      expect(linha.elemento.acoesPossiveis.includes(aceitarRevisaoAction) && linha.elemento.acoesPossiveis.includes(rejeitarRevisaoAction)).to.be.true;
    });

    it('desfazer devolve o parágrafo vivo e refazer o exclui de novo, sem sumir da tela', async () => {
      await despacha(UndoAction());
      expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 3.', 'Art: Texto do artigo 2.', `Par: ${textoParagrafo}`]);
      await despacha(redoAction());
      expect(linhas()).to.deep.equal(movidoComExcluido());
    });

    it('aceitar a exclusão tira a linha e mantém o artigo movido', async () => {
      await despacha(aceitarRevisaoAction.execute(linhaExcluida().elemento, exclusao()));
      expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 3.', 'Art: Texto do artigo 2.']);
    });

    it('recusar a exclusão devolve o parágrafo vivo dentro do artigo movido', async () => {
      await despacha(rejeitarRevisaoAction.execute(linhaExcluida().elemento, exclusao()));
      expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 3.', 'Art: Texto do artigo 2.', `Par: ${textoParagrafo}`]);
    });

    it('mover de novo o artigo leva a linha excluída junto, uma única vez', async () => {
      await despacha(moverElementoAcimaAction.execute(createElemento(dispositivo('art3'))));
      expect(linhas()).to.deep.equal(['Art: Texto do artigo 1.', 'Art: Texto do artigo 2.', `EXCLUIDO Par: ${textoParagrafo}`, 'Art: Texto do artigo 3.']);
    });
  });
});

// #1117: a revisão própria do descendente tem marca, cor e menu próprios; a carona não tem marca.
describe('ETA — marca da revisão própria do descendente de artigo movido', () => {
  let component: LexmlEtaComponent;
  let editor: any;
  let quill: any;

  const aguarda = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 50));
  const dispositivo = (id: string): any => buscaDispositivoById(rootStore.getState().elementoReducer.articulacao!, id);
  const paragrafo = (): any => dispositivo('art2')?.filhos[0] ?? dispositivo('art3').filhos[0];
  const despacha = async (acao: any): Promise<void> => {
    rootStore.dispatch(acao);
    await aguarda();
  };
  const alteraParagrafo = async (texto: string): Promise<void> => {
    const elemento = createElemento(paragrafo());
    elemento.conteudo!.texto = texto;
    await despacha(atualizarTextoElementoAction.execute(elemento));
  };
  // Marca (botões aceitar/recusar), cor (tipo-revisao) e menu (aceitar/rejeitar nas ações) da linha.
  const linha = (d: any): { marca: boolean; cor: string | null; menu: boolean } => {
    const l = quill.getLinha(d.uuid);
    return {
      marca: !!l?.containerRevisao?.blotBotaoAceitarRevisao,
      cor: l?.domNode.getAttribute('tipo-revisao') ?? null,
      menu: !!l?.elemento?.acoesPossiveis?.some((a: any) => a === aceitarRevisaoAction) && !!l?.elemento?.acoesPossiveis?.some((a: any) => a === rejeitarRevisaoAction),
    };
  };
  const elementoDaLinha = (d: any): any => quill.getLinha(d.uuid).elemento;

  beforeEach(async () => {
    component = await fixture<LexmlEtaComponent>('<lexml-eta></lexml-eta>');
    (component as any).getParlamentares = async (): Promise<[]> => [];
    await component.abrirDocumentoArticulado(documentoComArtigos());
    component.setUsuario(new Usuario('Fulano de Tal', 'sf:fulano', 'FT'));
    editor = component.querySelector('lexml-eta-proposicao-editor');
    await editor.aguardarCarregamentoDasLinhas();
    await aguarda();
    quill = editor.quill;
    await despacha(ativarDesativarRevisaoAction.execute());
  });

  afterEach(() => {
    editor?.cancelarTimerOnChangePendente?.();
    rootStore.getState().elementoReducer.emRevisao && rootStore.dispatch(ativarDesativarRevisaoAction.execute());
  });

  it('só carona: o parágrafo do artigo movido fica sem marca', async () => {
    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
    expect(linha(dispositivo('art3')).marca).to.be.true;
    expect(!!quill.getLinha(paragrafo().uuid)).to.be.true;
    expect(linha(paragrafo()).marca).to.be.false;
  });

  it('alterar o parágrafo do artigo movido dá marca, cor e menu próprios; recusar o artigo e aceitar o parágrafo agem cada um na sua', async () => {
    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
    await alteraParagrafo('Texto novo do parágrafo.');
    expect(linha(paragrafo())).to.deep.equal({ marca: true, cor: 'alteracao', menu: true });
    expect(linha(dispositivo('art3')).marca).to.be.true;

    // Pelo botão da marca do artigo, como o usuário.
    editor.rejeitarRevisao(elementoDaLinha(dispositivo('art3')));
    await aguarda();
    expect(dispositivo('art2').texto).to.equal('Texto do artigo 2.');
    expect(linha(dispositivo('art2')).marca).to.be.false;
    expect(linha(paragrafo())).to.deep.equal({ marca: true, cor: 'alteracao', menu: true });

    editor.aceitarRevisao(elementoDaLinha(paragrafo()));
    await aguarda();
    expect(linha(paragrafo()).marca).to.be.false;
    expect(rootStore.getState().elementoReducer.revisoes).to.have.length(0);
  });

  it('a marca do parágrafo alterado antes de mover acompanha o artigo, também ao desfazer e refazer', async () => {
    await alteraParagrafo('Texto novo do parágrafo.');
    expect(linha(paragrafo()).marca).to.be.true;

    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
    expect(linha(paragrafo())).to.deep.equal({ marca: true, cor: 'alteracao', menu: true });

    await despacha(UndoAction());
    expect(linha(dispositivo('art2')).marca).to.be.false;
    expect(linha(paragrafo())).to.deep.equal({ marca: true, cor: 'alteracao', menu: true });

    await despacha(redoAction());
    expect(linha(dispositivo('art3')).marca).to.be.true;
    expect(linha(paragrafo())).to.deep.equal({ marca: true, cor: 'alteracao', menu: true });
  });

  it('aceitar ou recusar o parágrafo alterado tira a marca dele, que fica só com a carona, e mantém a do artigo', async () => {
    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
    await alteraParagrafo('Texto novo do parágrafo.');
    editor.aceitarRevisao(elementoDaLinha(paragrafo()));
    await aguarda();
    expect(linha(paragrafo()).marca).to.be.false;
    expect(linha(paragrafo()).menu).to.be.false;
    expect(linha(dispositivo('art3')).marca).to.be.true;

    await alteraParagrafo('Outro texto do parágrafo.');
    expect(linha(paragrafo()).marca).to.be.true;
    editor.rejeitarRevisao(elementoDaLinha(paragrafo()));
    await aguarda();
    expect(paragrafo().texto).to.equal('Texto novo do parágrafo.');
    expect(linha(paragrafo()).marca).to.be.false;
    expect(linha(dispositivo('art3')).marca).to.be.true;
  });

  it('aceitar a movimentação mantém a marca do parágrafo alterado', async () => {
    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
    await alteraParagrafo('Texto novo do parágrafo.');

    editor.aceitarRevisao(elementoDaLinha(dispositivo('art3')));
    await aguarda();
    expect(linha(dispositivo('art3')).marca).to.be.false;
    expect(linha(paragrafo())).to.deep.equal({ marca: true, cor: 'alteracao', menu: true });
  });

  it('a linha do parágrafo excluído do artigo movido tem a marca e a cor de exclusão', async () => {
    await despacha(removerElementoAction.execute(createElemento(paragrafo()), undefined));
    await despacha(moverElementoAbaixoAction.execute(createElemento(dispositivo('art2'))));
    const excluidas = (): any[] => {
      const resultado: any[] = [];
      for (let l = quill.scroll.children.head; l; l = l.next) {
        if ((l.elemento?.revisao as RevisaoElemento | undefined)?.stateType === StateType.ElementoRemovido) resultado.push(l);
      }
      return resultado;
    };
    expect(excluidas()).to.have.length(1);
    expect(!!excluidas()[0].containerRevisao?.blotBotaoAceitarRevisao).to.be.true;
    expect(excluidas()[0].domNode.getAttribute('tipo-revisao')).to.equal('exclusao');
  });
});
