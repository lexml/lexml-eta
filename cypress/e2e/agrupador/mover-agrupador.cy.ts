// #1083: o capítulo sobe e desce trocando de lugar com o irmão do mesmo tipo e leva o conteúdo.
//
// Fixture: demo/doc/plc_artigos_agrupados.json (arts. 1 a 3 fora de agrupador; TÍTULO I › CAPÍTULO I: arts. 4 a 7;
// CAPÍTULO II: arts. 8 e 9).
import { ALT, TECLA_SETA_ABAIXO, cliqueNativo, teclaNativa } from '../../support/eventos-nativos';

const FIXTURE = 'demo/doc/plc_artigos_agrupados.json';
const CAP_I = 'DAS DEFINIÇÕES TÉCNICAS';
const CAP_II = 'DAS OUTRAS DEFINIÇÕES';
const SEL_CAPITULO = 'div.container__elemento.elemento-tipo-capitulo';
// O botão de refazer não tem classe própria: é o seguinte ao de desfazer.
const BOTAO_DESFAZER = '.lx-eta-btn-desfazer';

const textoDe = (el: Element): string => (el.querySelector('p.texto__dispositivo')?.textContent || '').replace(/\s+/g, ' ').trim();
const rotuloDe = (el: Element): string => (el.querySelector('label.texto__rotulo')?.textContent || '').trim();

// Agrupadores e artigos do texto principal na ordem da tela ("CAPÍTULO I DAS ..."; artigo: rótulo e início do texto). O bloco de
// alteração do art. 8º, que cita um "Art. 1º" da norma alterada, fica de fora: o número dele é o informado.
const estrutura = (): Cypress.Chainable<string[]> =>
  cy.get('div.container__elemento').then($els =>
    $els
      .toArray()
      .filter(el => /elemento-tipo-(artigo|titulo|capitulo)\b/.test(el.className) && !el.classList.contains('dispositivo-alteracao'))
      .map(el => `${rotuloDe(el)} ${textoDe(el).slice(0, 30)}`.trim())
  );

const textosDoMenu = ($botao: JQuery<HTMLElement>): string[] =>
  $botao
    .closest('div.container__elemento')
    .find('sl-menu-item')
    .toArray()
    .map(el => (el.textContent || '').replace(/\s+/g, ' ').trim());

const capitulo = (nome: string): Cypress.Chainable<JQuery<HTMLElement>> => cy.contains(SEL_CAPITULO, nome);

// As linhas novas entram no histórico de texto do Quill, limpo num setTimeout; antes disso, o botão desfaz só o texto do Quill.
const aguardarHistoricoDoQuillVazio = (): void => {
  cy.window().should(win => {
    const quill = (win.document.querySelector('lexml-eta-proposicao-editor') as any).quill;
    expect(quill.history.stack.undo.length + quill.history.stack.redo.length, 'histórico de texto do Quill').to.equal(0);
  });
};

describe('Mover agrupador (#1083)', () => {
  let original: string[];
  let movido: string[];

  beforeEach(() => {
    cy.visit('/');
    cy.window().then(win => win.localStorage.setItem('naoMostrarNovamenteDisclaimerMarcaAlteracao', 'true'));
    cy.get('#fileUpload').selectFile(FIXTURE, { force: true });
    cy.getContainerArtigoByNumero(9).should('exist');
    cy.wait(1000);
    estrutura().then(e => {
      original = e;
      // O Cap. II, com os arts. 8 e 9, passa à frente do Cap. I; capítulos e artigos são renumerados.
      const i = e.findIndex(l => l.includes(CAP_I));
      const j = e.findIndex(l => l.includes(CAP_II));
      const semRotulo = (l: string): string => l.replace(/^(CAPÍTULO [IVX]+|Art\. \d+º?\.?) /, '');
      const ordem = [...e.slice(0, i), ...e.slice(j), ...e.slice(i, j)].map(semRotulo);
      let artigo = 0;
      let cap = 0;
      movido = ordem.map((l, k) => {
        const era = [...e.slice(0, i), ...e.slice(j), ...e.slice(i, j)][k];
        if (era.startsWith('CAPÍTULO')) return `CAPÍTULO ${['I', 'II'][cap++]} ${l}`;
        if (era.startsWith('Art.')) return `Art. ${++artigo}º ${l}`;
        return era;
      });
    });
  });

  it('o menu oferece só os sentidos em que há capítulo vizinho', () => {
    capitulo(CAP_I)
      .getOpcoesDeMenuDoDispositivo()
      .should('exist')
      .then($botao => {
        const textos = textosDoMenu($botao);
        expect(
          textos.some(t => t.startsWith('Mover para baixo')),
          'mover para baixo'
        ).to.be.true;
        expect(
          textos.some(t => t.startsWith('Mover para cima')),
          'mover para cima'
        ).to.be.false;
      });
    capitulo(CAP_II)
      .getOpcoesDeMenuDoDispositivo()
      .should('exist')
      .then($botao => {
        const textos = textosDoMenu($botao);
        expect(
          textos.some(t => t.startsWith('Mover para cima')),
          'mover para cima'
        ).to.be.true;
        expect(
          textos.some(t => t.startsWith('Mover para baixo')),
          'mover para baixo'
        ).to.be.false;
      });
  });

  it('mover o Capítulo II para cima pelo menu leva os artigos e renumera; desfazer e refazer', () => {
    capitulo(CAP_II).selecionarOpcaoDeMenuDoDispositivo('Mover para cima');
    estrutura().should(e => expect(e).to.deep.equal(movido));

    aguardarHistoricoDoQuillVazio();
    cy.get(BOTAO_DESFAZER).click({ force: true });
    estrutura().should(e => expect(e).to.deep.equal(original));

    aguardarHistoricoDoQuillVazio();
    cy.get(BOTAO_DESFAZER).next().click({ force: true });
    estrutura().should(e => expect(e).to.deep.equal(movido));
  });

  it('Alt+↓ no Capítulo I dá o mesmo resultado', () => {
    // O clique nativo é por coordenadas: o capítulo precisa estar na área visível.
    capitulo(CAP_I).then($cap => $cap[0].scrollIntoView({ block: 'center' }));
    cy.wait(500);
    capitulo(CAP_I).then($cap =>
      cy.window().then(win => {
        const r = ($cap[0].querySelector('p.texto__dispositivo') as HTMLElement).getBoundingClientRect();
        return cliqueNativo(win, r.left + 2, r.top + r.height / 2);
      })
    );
    cy.window().should(win => {
      const quill = (win.document.querySelector('lexml-eta-proposicao-editor') as any).quill;
      expect(quill.linhaAtual?.tipo, 'cursor no capítulo').to.equal('Capitulo');
      expect(quill.isProcessandoMudancaLinha).to.be.false;
    });
    cy.wait(500);
    cy.then(() => teclaNativa(TECLA_SETA_ABAIXO, ALT));
    estrutura().should(e => expect(e).to.deep.equal(movido));
  });
});
