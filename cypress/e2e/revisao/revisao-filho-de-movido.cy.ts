// #1117: a revisão própria do inciso de um artigo movido é aceita ou recusada à parte da movimentação.
// Edição e exclusão por eventos nativos (CDP), para passarem pelo editor como as do usuário.
import { CTRL, TECLA_D, TECLA_X, cliqueNativo, teclaNativa } from '../../support/eventos-nativos';

const getQuill = (win: any): any => win.document.querySelector('lexml-eta-proposicao-editor').quill;

const linhasDoEditor = (quill: any): any[] => {
  const lista: any[] = [];
  for (let linha = quill.getPrimeiraLinha(); linha; linha = linha.next) lista.push(linha);
  return lista;
};

const textoDaLinha = (linha: any): string => linha.blotConteudo?.domNode?.textContent ?? '';
const excluida = (linha: any): boolean => linha.domNode.getAttribute('excluido') === 'true';

// Linhas achadas pelo texto original ("artigo 2", "inciso 1"): mover e excluir renumeram.
const linhaPorTexto = (quill: any, tipo: string, trecho: string): any =>
  linhasDoEditor(quill).find(l => l.tipo === tipo && textoDaLinha(l).includes(trecho) && !excluida(l)) ??
  linhasDoEditor(quill).find(l => l.tipo === tipo && textoDaLinha(l).includes(trecho));

// Sequência de artigos e incisos: "Art 2", "Inc 1", "Inc 2 EXCLUIDO".
const sequencia = (quill: any): string[] =>
  linhasDoEditor(quill)
    .filter(l => ['Artigo', 'Inciso'].includes(l.tipo))
    .map(l => `${l.tipo === 'Artigo' ? 'Art' : 'Inc'} ${/(?:artigo|inciso) (\d)/.exec(textoDaLinha(l))?.[1]}${excluida(l) ? ' EXCLUIDO' : ''}`);

const temMarca = (linha: any): boolean => !!linha?.domNode.querySelector('.blot__revisao_aceitar');

const clicarNoInicioDoTexto = (tipo: string, trecho: string): void => {
  // O menu da linha é remontado depois de cada ação; um clique logo em seguida pode não mudar a linha.
  cy.wait(500);
  cy.window().then(win => {
    const r = (linhaPorTexto(getQuill(win), tipo, trecho).blotConteudo.domNode as HTMLElement).getBoundingClientRect();
    return cliqueNativo(win, r.left + 2, r.top + r.height / 2);
  });
  cy.window().should(win => {
    const quill = getQuill(win);
    expect(quill.linhaAtual === linhaPorTexto(quill, tipo, trecho), `cursor em ${trecho}`).to.be.true;
    expect(quill.isProcessandoMudancaLinha).to.be.false;
  });
};

const clicarNaMarca = (tipo: string, trecho: string, botao: 'aceitar' | 'recusar'): void => {
  cy.wait(500);
  cy.window().then(win => (linhaPorTexto(getQuill(win), tipo, trecho).domNode.querySelector(`.blot__revisao_${botao}`) as HTMLElement).click());
};

// Arts. 1º a 3º; o caput do Art. 2º com os incisos I a III (estrutura do inciso tirada da fixture de pena).
const abrirDocumento = (): void => {
  cy.readFile('demo/doc/teste_pena_abertura.json').then(comIncisos => {
    const incisoModelo = comIncisos.value.projetoNorma.norma.articulacao.lXhier[0].value.lXcontainersOmissis[1].value.lXcontainersOmissis[0];
    cy.readFile('demo/doc/teste_opcoes_impressao.json').then(documento => {
      const articulacao = documento.value.projetoNorma.norma.articulacao;
      const modelo = JSON.stringify(articulacao.lXhier[0]);
      articulacao.lXhier = [1, 2, 3].map(n => {
        const artigo = JSON.parse(modelo.split('art1').join(`art${n}`));
        artigo.value.rotulo = `Art. ${n}º`;
        artigo.value.lXcontainersOmissis = artigo.value.lXcontainersOmissis.slice(0, 1);
        const caput = artigo.value.lXcontainersOmissis[0].value;
        caput.p[0].content = [n === 2 ? 'Texto do artigo 2:' : `Texto do artigo ${n}.`];
        if (n === 2) {
          caput.lXcontainersOmissis = ['I', 'II', 'III'].map((rotulo, i) => {
            const inciso = JSON.parse(JSON.stringify(incisoModelo));
            delete inciso.value.pena;
            inciso.value.id = `art2_cpt_inc${i + 1}`;
            inciso.value.rotulo = `${rotulo} –`;
            inciso.value.p[0].content = [`texto do inciso ${i + 1}${i === 2 ? '.' : ';'}`];
            return inciso;
          });
        }
        return artigo;
      });
      cy.get('#fileUpload').selectFile({ contents: Cypress.Buffer.from(JSON.stringify(documento)), fileName: 'filho-de-movido.json' }, { force: true });
    });
  });
  cy.window().should(win => expect(sequencia(getQuill(win))).to.deep.equal(['Art 1', 'Art 2', 'Inc 1', 'Inc 2', 'Inc 3', 'Art 3']));
  cy.wait(1000);
  cy.ativarRevisaoDispositivo();
};

const moverArtigo2ParaBaixo = (): void => {
  cy.window().then(win => cy.get(`#${CSS.escape(linhaPorTexto(getQuill(win), 'Artigo', 'artigo 2').domNode.id)}`).selecionarOpcaoDeMenuDoDispositivo('Mover para baixo'));
  cy.window().should(win => expect(sequencia(getQuill(win))).to.deep.equal(['Art 1', 'Art 3', 'Art 2', 'Inc 1', 'Inc 2', 'Inc 3']));
};

// Altera o inciso I ("x" no início do texto) e sai da linha.
const alterarInciso1 = (): void => {
  clicarNoInicioDoTexto('Inciso', 'inciso 1');
  cy.then(() => teclaNativa(TECLA_X));
  clicarNoInicioDoTexto('Artigo', 'artigo 1');
  cy.window().should(win => {
    const quill = getQuill(win);
    expect(textoDaLinha(linhaPorTexto(quill, 'Inciso', 'inciso 1'))).to.equal('xtexto do inciso 1;');
    expect(temMarca(linhaPorTexto(quill, 'Inciso', 'inciso 1')), 'marca do inciso').to.be.true;
  });
};

describe('Revisão própria do inciso de artigo movido (#1117)', () => {
  beforeEach(() => {
    cy.visit('/');
    abrirDocumento();
  });

  it('aceitar o inciso alterado não mexe na movimentação do artigo', () => {
    moverArtigo2ParaBaixo();
    alterarInciso1();

    clicarNaMarca('Inciso', 'inciso 1', 'aceitar');
    cy.window().should(win => {
      const quill = getQuill(win);
      expect(temMarca(linhaPorTexto(quill, 'Inciso', 'inciso 1')), 'marca do inciso').to.be.false;
      expect(temMarca(linhaPorTexto(quill, 'Artigo', 'artigo 2')), 'marca do artigo').to.be.true;
      expect(textoDaLinha(linhaPorTexto(quill, 'Inciso', 'inciso 1'))).to.equal('xtexto do inciso 1;');
      expect(sequencia(quill)).to.deep.equal(['Art 1', 'Art 3', 'Art 2', 'Inc 1', 'Inc 2', 'Inc 3']);
    });
  });

  it('recusar o inciso alterado devolve o texto e mantém o artigo movido', () => {
    moverArtigo2ParaBaixo();
    alterarInciso1();

    clicarNaMarca('Inciso', 'inciso 1', 'recusar');
    cy.window().should(win => {
      const quill = getQuill(win);
      expect(textoDaLinha(linhaPorTexto(quill, 'Inciso', 'inciso 1'))).to.equal('texto do inciso 1;');
      expect(temMarca(linhaPorTexto(quill, 'Inciso', 'inciso 1')), 'marca do inciso').to.be.false;
      expect(temMarca(linhaPorTexto(quill, 'Artigo', 'artigo 2')), 'marca do artigo').to.be.true;
      expect(sequencia(quill)).to.deep.equal(['Art 1', 'Art 3', 'Art 2', 'Inc 1', 'Inc 2', 'Inc 3']);
    });
  });

  it('recusar a movimentação devolve o artigo e o inciso continua alterado e pendente', () => {
    moverArtigo2ParaBaixo();
    alterarInciso1();

    clicarNaMarca('Artigo', 'artigo 2', 'recusar');
    cy.window().should(win => {
      const quill = getQuill(win);
      expect(sequencia(quill)).to.deep.equal(['Art 1', 'Art 2', 'Inc 1', 'Inc 2', 'Inc 3', 'Art 3']);
      expect(temMarca(linhaPorTexto(quill, 'Artigo', 'artigo 2')), 'marca do artigo').to.be.false;
      expect(textoDaLinha(linhaPorTexto(quill, 'Inciso', 'inciso 1'))).to.equal('xtexto do inciso 1;');
      expect(temMarca(linhaPorTexto(quill, 'Inciso', 'inciso 1')), 'marca do inciso').to.be.true;
    });
  });

  it('com o inciso excluído, a linha excluída acompanha o artigo ao mover e ao recusar a movimentação', () => {
    clicarNoInicioDoTexto('Inciso', 'inciso 2');
    cy.then(() => teclaNativa(TECLA_D, CTRL));
    cy.window().should(win => expect(sequencia(getQuill(win))).to.deep.equal(['Art 1', 'Art 2', 'Inc 1', 'Inc 2 EXCLUIDO', 'Inc 3', 'Art 3']));

    cy.wait(500);
    cy.window().then(win => cy.get(`#${CSS.escape(linhaPorTexto(getQuill(win), 'Artigo', 'artigo 2').domNode.id)}`).selecionarOpcaoDeMenuDoDispositivo('Mover para baixo'));
    cy.window().should(win => expect(sequencia(getQuill(win))).to.deep.equal(['Art 1', 'Art 3', 'Art 2', 'Inc 1', 'Inc 2 EXCLUIDO', 'Inc 3']));

    clicarNaMarca('Artigo', 'artigo 2', 'recusar');
    cy.window().should(win => {
      const quill = getQuill(win);
      expect(sequencia(quill)).to.deep.equal(['Art 1', 'Art 2', 'Inc 1', 'Inc 2 EXCLUIDO', 'Inc 3', 'Art 3']);
      expect(temMarca(linhaPorTexto(quill, 'Inciso', 'inciso 2')), 'marca da exclusão').to.be.true;
    });
  });

  // A linha do inciso já exibe a carona do artigo movido; antes da correção, ela sumia da tela ao ser excluída.
  it('excluir o inciso do artigo já movido mantém a linha excluída na tela, e mover de novo a leva junto', () => {
    moverArtigo2ParaBaixo();

    clicarNoInicioDoTexto('Inciso', 'inciso 2');
    cy.then(() => teclaNativa(TECLA_D, CTRL));
    cy.window().should(win => {
      const quill = getQuill(win);
      expect(sequencia(quill)).to.deep.equal(['Art 1', 'Art 3', 'Art 2', 'Inc 1', 'Inc 2 EXCLUIDO', 'Inc 3']);
      expect(temMarca(linhaPorTexto(quill, 'Inciso', 'inciso 2')), 'marca da exclusão').to.be.true;
      expect(temMarca(linhaPorTexto(quill, 'Artigo', 'artigo 2')), 'marca do artigo').to.be.true;
    });

    cy.wait(500);
    cy.window().then(win => cy.get(`#${CSS.escape(linhaPorTexto(getQuill(win), 'Artigo', 'artigo 2').domNode.id)}`).selecionarOpcaoDeMenuDoDispositivo('Mover para cima'));
    cy.window().should(win => expect(sequencia(getQuill(win))).to.deep.equal(['Art 1', 'Art 2', 'Inc 1', 'Inc 2 EXCLUIDO', 'Inc 3', 'Art 3']));

    clicarNaMarca('Inciso', 'inciso 2', 'recusar');
    cy.window().should(win => {
      const quill = getQuill(win);
      expect(sequencia(quill)).to.deep.equal(['Art 1', 'Art 2', 'Inc 1', 'Inc 2', 'Inc 3', 'Art 3']);
      expect(temMarca(linhaPorTexto(quill, 'Inciso', 'inciso 2')), 'marca do inciso').to.be.false;
    });
  });
});
