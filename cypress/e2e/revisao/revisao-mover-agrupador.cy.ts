// #1083: em revisão, o capítulo movido tem a marca própria; o artigo excluído dentro dele o acompanha e continua pendente.
//
// Fixture: demo/doc/plc_artigos_agrupados.json (arts. 1 a 3 fora de agrupador; TÍTULO I › CAPÍTULO I: arts. 4 a 7;
// CAPÍTULO II: arts. 8 e 9). Exclusão por eventos nativos (CDP), para passar pelo editor como a do usuário.
import { CTRL, TECLA_D, cliqueNativo, teclaNativa } from '../../support/eventos-nativos';

const FIXTURE = 'demo/doc/plc_artigos_agrupados.json';
const CAP_I = 'DAS DEFINIÇÕES TÉCNICAS';
const CAP_II = 'DAS OUTRAS DEFINIÇÕES';
const ART_UNIAO = 'A União não assumirá';
const SEL_CAPITULO = 'div.container__elemento.elemento-tipo-capitulo';

const textoDe = (el: Element): string => (el.querySelector('p.texto__dispositivo')?.textContent || '').replace(/\s+/g, ' ').trim();
const rotuloDe = (el: Element): string => (el.querySelector('label.texto__rotulo')?.textContent || '').trim();
const excluida = (el: Element): boolean => el.getAttribute('excluido') === 'true';
const temMarca = (el: Element): boolean => !!el.querySelector('.blot__revisao_aceitar');

// Agrupadores e artigos do texto principal (o bloco de alteração do art. 8º fica de fora); "X" marca a linha excluída.
const linhas = (win: Window): Element[] =>
  Array.from(win.document.querySelectorAll('div.container__elemento')).filter(
    el => /elemento-tipo-(artigo|titulo|capitulo)\b/.test(el.className) && !el.classList.contains('dispositivo-alteracao')
  );
const estrutura = (win: Window): string[] => linhas(win).map(el => `${excluida(el) ? 'X ' : ''}${rotuloDe(el)} ${textoDe(el).slice(0, 30)}`.trim());
const linhaCom = (win: Window, trecho: string): Element => linhas(win).find(el => textoDe(el).includes(trecho))!;
const comMarca = (win: Window): string[] =>
  linhas(win)
    .filter(temMarca)
    .map(el => [CAP_I, CAP_II, ART_UNIAO].find(t => textoDe(el).includes(t)) ?? textoDe(el));

const clicarNaMarca = (trecho: string, botao: 'aceitar' | 'recusar'): void => {
  cy.wait(500);
  cy.window().then(win => (linhaCom(win, trecho).querySelector(`.blot__revisao_${botao}`) as HTMLElement).click());
};

const excluirArtigo = (trecho: string): void => {
  cy.window().then(win => linhaCom(win, trecho).scrollIntoView({ block: 'center' }));
  cy.wait(500);
  cy.window().then(win => {
    const r = (linhaCom(win, trecho).querySelector('p.texto__dispositivo') as HTMLElement).getBoundingClientRect();
    return cliqueNativo(win, r.left + 2, r.top + r.height / 2);
  });
  cy.window().should(win => {
    const quill = (win.document.querySelector('lexml-eta-proposicao-editor') as any).quill;
    expect(textoDe(quill.linhaAtual.domNode), 'cursor no artigo').to.include(trecho);
    expect(quill.isProcessandoMudancaLinha).to.be.false;
  });
  cy.then(() => teclaNativa(TECLA_D, CTRL));
  cy.window().should(win => expect(excluida(linhaCom(win, trecho)), 'linha excluída').to.be.true);
};

const abrir = (conteudo?: string): void => {
  cy.visit('/');
  cy.window().then(win => win.localStorage.setItem('naoMostrarNovamenteDisclaimerMarcaAlteracao', 'true'));
  if (conteudo) {
    cy.get('#fileUpload').selectFile({ contents: Cypress.Buffer.from(conteudo), fileName: 'capitulo-movido.json' }, { force: true });
  } else {
    cy.get('#fileUpload').selectFile(FIXTURE, { force: true });
  }
  cy.getContainerArtigoByNumero(9).should('exist');
  cy.wait(1000);
};

describe('Capítulo movido em revisão (#1083)', () => {
  let original: string[];
  let movido: string[];

  beforeEach(() => {
    abrir();
    cy.window().then(win => {
      const e = estrutura(win);
      original = e;
      // O Cap. I desce para depois do Cap. II; capítulos e artigos são renumerados.
      const i = e.findIndex(l => l.includes(CAP_I));
      const j = e.findIndex(l => l.includes(CAP_II));
      const ordem = [...e.slice(0, i), ...e.slice(j), ...e.slice(i, j)];
      let artigo = 0;
      let cap = 0;
      movido = ordem.map(l => {
        const resto = l.replace(/^(CAPÍTULO [IVX]+|Art\. \d+º?\.?) /, '');
        if (l.startsWith('CAPÍTULO')) return `CAPÍTULO ${['I', 'II'][cap++]} ${resto}`;
        if (l.startsWith('Art.')) return `Art. ${++artigo}º ${resto}`;
        return l;
      });
    });
    cy.ativarRevisaoDispositivo();
    cy.contains(SEL_CAPITULO, CAP_I).selecionarOpcaoDeMenuDoDispositivo('Mover para baixo');
    cy.window().should(win => expect(estrutura(win)).to.deep.equal(movido));
  });

  it('só o capítulo tem a marca; aceitar mantém a nova ordem, sem marcas', () => {
    cy.window().should(win => expect(comMarca(win)).to.deep.equal([CAP_I]));
    clicarNaMarca(CAP_I, 'aceitar');
    cy.window().should(win => {
      expect(estrutura(win)).to.deep.equal(movido);
      expect(comMarca(win)).to.be.empty;
    });
  });

  it('com artigo excluído, recusar devolve o capítulo e a linha excluída vai junto; recusar a exclusão volta ao original', () => {
    excluirArtigo(ART_UNIAO);
    cy.window().should(win => expect(comMarca(win).sort()).to.deep.equal([CAP_I, ART_UNIAO].sort()));

    clicarNaMarca(CAP_I, 'recusar');
    cy.window().should(win => {
      const e = estrutura(win);
      const capI = e.findIndex(l => l.includes(CAP_I));
      const capII = e.findIndex(l => l.includes(CAP_II));
      const excluido = e.findIndex(l => l.startsWith('X ') && l.includes(ART_UNIAO));
      expect(capI, 'Cap. I antes do Cap. II').to.be.lessThan(capII);
      expect(excluido, 'excluído dentro do Cap. I').to.be.greaterThan(capI).and.lessThan(capII);
      expect(comMarca(win)).to.deep.equal([ART_UNIAO]);
    });

    clicarNaMarca(ART_UNIAO, 'recusar');
    cy.window().should(win => {
      expect(estrutura(win)).to.deep.equal(original);
      expect(comMarca(win)).to.be.empty;
    });
  });

  it('salvar e reabrir mantém a marca, e recusar no reaberto devolve a ordem original', () => {
    // O download é um blob: captura o conteúdo em vez de depender do diretório de downloads do navegador.
    const arquivosSalvos: Promise<string>[] = [];
    cy.window().then(win => {
      const criarOriginal = win.URL.createObjectURL.bind(win.URL);
      cy.stub(win.URL, 'createObjectURL').callsFake((obj: Blob) => {
        arquivosSalvos.push(obj.text());
        return criarOriginal(obj);
      });
    });
    cy.get('input[type="button"][value="Salvar"]').click();
    cy.wrap(null).should(() => expect(arquivosSalvos, 'o arquivo deve ter sido gerado').to.have.length(1));
    cy.wrap(null)
      .then(() => cy.wrap(arquivosSalvos[0]))
      .then(conteudo => abrir(conteudo as string));

    cy.window().should(win => {
      expect(estrutura(win)).to.deep.equal(movido);
      expect(comMarca(win)).to.deep.equal([CAP_I]);
    });
    clicarNaMarca(CAP_I, 'recusar');
    cy.window().should(win => {
      expect(estrutura(win)).to.deep.equal(original);
      expect(comMarca(win)).to.be.empty;
    });
  });
});
