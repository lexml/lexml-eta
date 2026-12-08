/**
 * Grupo O — Atualização de remissões ao excluir pelo teclado dispositivo sem texto (#1125)
 *
 * Backspace ou Del numa linha vazia despacha REMOVER_ELEMENTO_SEM_TEXTO, não REMOVER_ELEMENTO.
 * A remissão "art. 4º" do Art. 2º deve passar a "art. 3º" quando o Art. 3º vazio é apagado.
 * Eventos nativos (CDP): o clique sintético não move a seleção do Quill, e a tecla parte dela.
 */
import { TECLA_BACKSPACE, TECLA_DELETE, cliqueNativo, teclaNativa } from '../../support/eventos-nativos';

const SEL_LINK = 'a.lexml-remissao-interna';
const SEL_LINK_INVALIDO = 'a.lexml-remissao-interna.lexml-remissao-invalida';

const getQuill = (win: any): any => win.document.querySelector('lexml-eta-proposicao-editor').quill;

const artigos = (quill: any): any[] => {
  const lista: any[] = [];
  for (let linha = quill.getPrimeiraLinha(); linha; linha = linha.next) {
    if (linha.tipo === 'Artigo') lista.push(linha);
  }
  return lista;
};

const clicarNoTexto = (artigo: number): void => {
  cy.window().then(win => {
    const r = (artigos(getQuill(win))[artigo - 1].blotConteudo.domNode as HTMLElement).getBoundingClientRect();
    return cliqueNativo(win, r.left + 5, r.top + r.height / 2);
  });
  cy.window().should(win => {
    const quill = getQuill(win);
    expect(quill.linhaAtual === artigos(quill)[artigo - 1], `cursor no Art. ${artigo}º`).to.be.true;
    expect(quill.isProcessandoMudancaLinha).to.be.false;
  });
};

describe('Remissão atualizada ao excluir pelo teclado dispositivo sem texto (#1125)', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.novaProposicao();
    cy.getContainerArtigoByNumero(1).should('exist');

    // Menus antes de editar texto (alterarTextoDoDispositivo + menu no mesmo elemento quebra o Quill).
    [1, 2, 3].forEach(n => {
      cy.getContainerArtigoByNumero(n).selecionarOpcaoDeMenuDoDispositivo('Adicionar artigo depois');
      cy.getContainerArtigoByNumero(n + 1).should('exist');
    });

    cy.getContainerArtigoByNumero(4).alterarTextoDoDispositivo('Texto do quarto artigo.');
    cy.getContainerArtigoByNumero(2).digitarTextoRemissao('Conforme o art. 4º, aplica-se o seguinte.');
    cy.getContainerArtigoByNumero(2).dispararDeteccaoRemissao();
    cy.getContainerArtigoByNumero(2).find(SEL_LINK).should('have.length', 1).and('have.attr', 'data-lexml-ref', 'art4');
    // Clique logo depois da remontagem do menu de contexto não troca a linha (docs/analises/ANALISE_CORRIDA_CLIQUE_MENU_CONTEXTO.md).
    cy.wait(1000);
  });

  [
    { nome: 'Backspace', tecla: TECLA_BACKSPACE },
    { nome: 'Del', tecla: TECLA_DELETE },
  ].forEach(({ nome, tecla }) => {
    it(`${nome} no Art. 3º vazio atualiza a remissão "art. 4º" para "art. 3º"`, () => {
      clicarNoTexto(3);
      cy.then(() => teclaNativa(tecla));
      cy.window().should(win => expect(artigos(getQuill(win)).length).to.equal(3));

      cy.getContainerArtigoByNumero(2).find(SEL_LINK).should('have.length', 1).and('have.attr', 'data-lexml-ref', 'art3').and('contain.text', 'art. 3º');
      cy.getContainerArtigoByNumero(2).find(SEL_LINK_INVALIDO).should('not.exist');
    });
  });
});
