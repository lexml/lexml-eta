/**
 * Abertura de documento articulado salvo com remissão interna inválida.
 *
 * Cobre, pela UI real, o lado "abrir" da change 2026-09-16-c01-persistir-remissao-interna-invalida:
 * abrir um arquivo já salvo com uma remissão interna inválida (destino excluído antes de salvar,
 * com `MetadadoProprietario`/`RemissoesInternasInvalidas` populados) deve reconstruir o alerta
 * global e a mensagem de erro no dispositivo de origem — sem depender de nenhuma edição ao vivo.
 *
 * Fixture: demo/doc/teste_remissao_invalida.json, gerado por criarDocumentoArticulado() (mesmo
 * código de produção usado ao salvar) — não escrito à mão, para garantir fidelidade estrutural.
 */

const SEL_MENSAGEM_INVALIDA = '.container__texto--mensagem .mensagem--danger';

function abrirPopupRemissaoInvalidaPersistida(): void {
  cy.getContainerArtigoByNumero(1).find('a.lexml-remissao-interna').should('have.class', 'lexml-remissao-invalida').scrollIntoView();
  cy.getContainerArtigoByNumero(1)
    .find('a.lexml-remissao-interna')
    .then($link => {
      cy.window().then(win => {
        const editor = win.document.querySelector('lexml-eta-proposicao-editor') as any;
        const quill = editor.quill;
        const blot = quill.constructor.find($link[0]);
        // Mesmo posicionamento usado nos testes do popup: o clique sintético não move o cursor nativo.
        quill.setSelection(blot.offset(quill.scroll) + 1, 0, 'user');
      });
    });
  cy.get('#remissao-popup').should('be.visible').and('have.class', 'remissao-popup--invalido');
  cy.get('#remissao-popup .remissao-popup__rotulo').should('not.have.class', 'remissao-popup__rotulo--navegavel');
  cy.contains('#remissao-popup button', 'Editar').should('be.enabled');
  cy.contains('#remissao-popup button', 'Excluir').should('be.enabled');
}

describe('Abertura de remissão interna inválida persistida', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.get('#fileUpload').selectFile('demo/doc/teste_remissao_invalida.json', { force: true });
    cy.getContainerArtigoByNumero(1).find(SEL_MENSAGEM_INVALIDA).should('exist');
  });

  it('reconstrói o alerta global e a mensagem de erro no dispositivo ao abrir o arquivo', () => {
    cy.getContainerArtigoByNumero(1).should('exist');
    cy.getContainerArtigoByNumero(1).find(SEL_MENSAGEM_INVALIDA).should('exist').and('contain.text', 'excluído');

    cy.get('lexml-eta-alertas').shadow().find('sl-alert').should('contain.text', 'contém remissão inválida para dispositivo excluído');
  });

  it('exclui pelo popup a remissão inválida preservando o texto e removendo os alertas', () => {
    abrirPopupRemissaoInvalidaPersistida();
    cy.contains('#remissao-popup button', 'Excluir').click();
    cy.getContainerArtigoByNumero(1).find('a.lexml-remissao-interna').should('not.exist');
    cy.getContainerArtigoByNumero(1).should('contain.text', 'art. 99');
    cy.getContainerArtigoByNumero(1).find(SEL_MENSAGEM_INVALIDA).should('not.exist');
    cy.get('lexml-eta-alertas').shadow().should('not.contain.text', 'contém remissão inválida para dispositivo excluído');
  });

  it('edita pelo popup o destino da remissão inválida e remove os alertas', () => {
    abrirPopupRemissaoInvalidaPersistida();
    cy.contains('#remissao-popup button', 'Editar').click();
    cy.get('sl-dialog[label="Editar Remissão"]').find('#busca-int').shadow().find('input').type('Art. 1');
    cy.get('.dispositivo-item').contains('Art. 1').click();
    cy.get('#btn-confirmar').shadow().find('button').should('not.have.attr', 'disabled');
    cy.window().then(win => (win.document.querySelector('#btn-confirmar') as any).click());
    cy.get('#busca-int').should('not.exist');
    cy.getContainerArtigoByNumero(1).find('a.lexml-remissao-interna').should('have.length', 1).and('not.have.class', 'lexml-remissao-invalida');
    cy.getContainerArtigoByNumero(1).find(SEL_MENSAGEM_INVALIDA).should('not.exist');
    cy.get('lexml-eta-alertas').shadow().should('not.contain.text', 'contém remissão inválida para dispositivo excluído');
  });

  it('mantém a remissão inválida e o popup após salvar e reabrir', () => {
    abrirPopupRemissaoInvalidaPersistida();
    cy.window().then(win => {
      const proposicao = win.document.querySelector('lexml-eta-proposicao') as any;
      const salvo = proposicao.getProjetoAtualizado();
      cy.get('#fileUpload').selectFile({ contents: Cypress.Buffer.from(JSON.stringify(salvo)), fileName: 'remissao-invalida.json' }, { force: true });
    });
    cy.getContainerArtigoByNumero(1).find(SEL_MENSAGEM_INVALIDA).should('exist');
    abrirPopupRemissaoInvalidaPersistida();
  });
});
