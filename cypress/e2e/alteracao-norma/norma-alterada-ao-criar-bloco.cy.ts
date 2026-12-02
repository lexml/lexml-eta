// #1112: ao criar o bloco de alteração num artigo com uma única remissão externa, a norma alterada já é a dela.
// Linker real (Worker); o Enter é nativo (CDP), porque o sintético não passa pelo mesmo caminho do teclado.
import { TECLA_ENTER, teclaNativa } from '../../support/eventos-nativos';

const URN_LEI_14133 = 'urn:lex:br:federal:lei:2021-04-01;14133';
const CITACAO = 'A Lei nº 14.133, de 1º de abril de 2021,';
const OUTRA_CITACAO = ' e a Lei nº 8.666, de 21 de junho de 1993,';
const FIM = ' passa a vigorar com as seguintes alterações:';

const quillDe = (win: any): any => win.document.querySelector('lexml-eta-proposicao-editor').quill;
const pDoArtigo = (win: any): HTMLElement => win.document.querySelectorAll('div.container__elemento.elemento-tipo-artigo')[0].querySelector('p.texto__dispositivo') as HTMLElement;
const artigo = (): Cypress.Chainable<JQuery<HTMLElement>> => cy.get('div.container__elemento.elemento-tipo-artigo').first();
const artigoDoEstado = (win: any): any => win.__rootStore.getState().elementoReducer.articulacao.filhos[0];

const esperarBloco = (existe: boolean): Cypress.Chainable<any> => cy.window().should(win => expect(artigoDoEstado(win).hasAlteracao(), 'bloco de alteração').to.equal(existe));
// should() repete até estabilizar; then() devolveria a janela quando o valor é undefined.
const esperarBase = (esperado: string | undefined): Cypress.Chainable<any> =>
  cy.window().should(win => expect(artigoDoEstado(win).alteracoes?.base, 'norma alterada').to.equal(esperado));

const cursorNoFimDoArtigo = (): void => {
  cy.window().then(win => {
    const quill = quillDe(win);
    const blot = quill.constructor.find(pDoArtigo(win));
    quill.setSelection(blot.offset(quill.scroll) + blot.length() - 1, 0, 'user');
  });
  cy.wait(500);
};

// Sair da linha dispara a detecção assíncrona; a espera cobre detecção, criação e desenho dos links.
const sairDaLinha = (): void => {
  cy.window().then(win => {
    const quill = quillDe(win);
    // A linha anterior é o preâmbulo, onde o cursor não entra.
    const ementa = quill.constructor.find(win.document.querySelector('div.container__elemento.elemento-tipo-ementa p.texto__dispositivo'));
    quill.setSelection(ementa.offset(quill.scroll), 0, 'user');
  });
  cy.wait(3000);
};

const escrever = (texto: string): void => {
  cursorNoFimDoArtigo();
  cy.window().then(win => {
    const quill = quillDe(win);
    const blot = quill.constructor.find(pDoArtigo(win));
    const inicio = blot.offset(quill.scroll);
    if (blot.length() > 1) quill.deleteText(inicio, blot.length() - 1, 'user');
    quill.insertText(inicio, texto, 'user');
    quill.setSelection(inicio + texto.length, 0, 'user');
  });
};

const acrescentarAntesDe = (trecho: string, texto: string): void => {
  cy.window().then(win => {
    const quill = quillDe(win);
    const p = pDoArtigo(win);
    const inicio = quill.constructor.find(p).offset(quill.scroll) + (p.textContent ?? '').indexOf(trecho);
    quill.insertText(inicio, texto, 'user');
    const blot = quill.constructor.find(p);
    quill.setSelection(blot.offset(quill.scroll) + blot.length() - 1, 0, 'user');
  });
};

// O artigo pode receber uma remissão já detectada (linha deixada) antes de o bloco ser criado.
const escreverEDetectar = (texto: string, links: number): void => {
  escrever(texto);
  sairDaLinha();
  artigo().find('a.lexml-remissao-externa').should('have.length', links);
};

const enter = (): void => {
  cy.window().then(() => teclaNativa(TECLA_ENTER));
};

const semAlerta = (): void => {
  cy.get('body').should($b => expect($b.find('div.mensagem:contains("informar a norma")').length, 'alerta de norma').to.equal(0));
};
const comAlerta = (): void => {
  artigo().find('.mensagem--danger').should('contain.text', 'informar a norma');
};

describe('Norma alterada ao criar o bloco de alteração (#1112)', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.novaProposicao();
    cy.getContainerArtigoByNumero(1).should('exist');
    cy.wait(1500);
  });

  it('menu, com a remissão já detectada: o bloco nasce com a norma e sem o alerta', () => {
    escreverEDetectar(CITACAO + FIM, 1);

    cy.getContainerArtigoByNumero(1).selecionarOpcaoDeMenuDoDispositivo('Adicionar alteração de norma');

    esperarBloco(true);
    esperarBase(URN_LEI_14133);
    semAlerta();
  });

  it('Enter, com a remissão já detectada: o bloco nasce com a norma; desfazer o remove e refazer devolve a norma', () => {
    escreverEDetectar(CITACAO + FIM, 1);
    cursorNoFimDoArtigo();

    enter();

    esperarBloco(true);
    esperarBase(URN_LEI_14133);
    semAlerta();
    cy.wait(1500);

    cy.get('.lx-eta-btn-desfazer').click();
    esperarBloco(false);
    semAlerta();

    cy.get('.lx-eta-btn-desfazer').next().click();
    esperarBloco(true);
    esperarBase(URN_LEI_14133);
  });

  it('Enter logo depois de digitar: a detecção preenche a norma ao terminar', () => {
    escrever(CITACAO + FIM);

    enter();

    esperarBloco(true);
    esperarBase(URN_LEI_14133);
    semAlerta();
  });

  it('Enter logo depois de acrescentar outra citação: a norma fica sem valor e o alerta aparece', () => {
    escreverEDetectar(CITACAO + FIM, 1);
    cursorNoFimDoArtigo();
    acrescentarAntesDe(FIM, OUTRA_CITACAO);

    enter();

    esperarBloco(true);
    artigo().find('a.lexml-remissao-externa').should('have.length', 2);
    esperarBase(undefined);
    comAlerta();
  });

  it('sem remissão: a norma fica sem valor e o alerta aparece', () => {
    escreverEDetectar('O regulamento' + FIM, 0);
    cursorNoFimDoArtigo();

    enter();

    esperarBloco(true);
    esperarBase(undefined);
    cursorNoFimDoArtigo();
    comAlerta();
  });
});
