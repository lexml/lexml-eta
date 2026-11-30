// #1111: incluir um dispositivo ou mudar de linha só rola a tela quando a linha fica fora da área visível, e só o necessário.
// Eventos nativos (CDP): o Enter e as setas sintéticos não passam pelo mesmo caminho do teclado.
import { TECLA_ENTER, TECLA_SETA_ABAIXO, cliqueNativo, teclaNativa } from '../../support/eventos-nativos';

const getQuill = (win: any): any => win.document.querySelector('lexml-eta-proposicao-editor').quill;

const linhas = (quill: any): any[] => {
  const lista: any[] = [];
  for (let linha = quill.getPrimeiraLinha(); linha; linha = linha.next) lista.push(linha);
  return lista;
};

const linhaPorUuid = (quill: any, uuid: number): any => linhas(quill).find(l => l.uuid === uuid);

// Bordas da área visível do editor, na janela.
const area = (quill: any): { topo: number; base: number } => {
  const topo = quill.root.getBoundingClientRect().top + quill.root.clientTop;
  return { topo, base: topo + quill.root.clientHeight };
};

// Posição da linha em relação à borda de cima da área.
const posicaoNaArea = (quill: any, linha: any): { topo: number; base: number; altura: number } => {
  const r = (linha.domNode as HTMLElement).getBoundingClientRect();
  return { topo: r.top - area(quill).topo, base: r.bottom - area(quill).topo, altura: r.height };
};

// Posição da linha no conteúdo rolável, independente da rolagem atual.
const posicaoNoConteudo = (quill: any, linha: any): number => posicaoNaArea(quill, linha).topo + quill.root.scrollTop;

const temTexto = (linha: any): boolean => /[a-zà-ú]/i.test(linha?.blotConteudo?.domNode?.textContent || '');

// Clique nativo na metade direita do último caractere do texto, o que deixa o cursor no fim.
const clicarNoFimDoTexto = (win: any, linha: any): Promise<void> => {
  const conteudo: HTMLElement = linha.blotConteudo.domNode;
  const textos = win.document.createTreeWalker(conteudo, NodeFilter.SHOW_TEXT);
  let ultimo: Text | undefined;
  while (textos.nextNode()) if ((textos.currentNode as Text).data.trim()) ultimo = textos.currentNode as Text;
  const caractere = win.document.createRange();
  caractere.setStart(ultimo!, ultimo!.data.length - 1);
  caractere.setEnd(ultimo!, ultimo!.data.length);
  const r = caractere.getBoundingClientRect();
  return cliqueNativo(win, r.right - 1, r.top + r.height / 2);
};

// Clica no fim do texto da linha guardada em win.__origem e registra em win.__antes a rolagem e a posição dela.
const clicarNoFimDaOrigem = (): void => {
  cy.window().then((win: any) => clicarNoFimDoTexto(win, linhaPorUuid(getQuill(win), win.__origem)));
  cy.window().should((win: any) => {
    const quill = getQuill(win);
    expect(quill.linhaAtual?.uuid, 'cursor na linha clicada').to.equal(win.__origem);
    expect(quill.isProcessandoMudancaLinha).to.be.false;
  });
  // O menu da linha é remontado depois do clique; uma tecla logo em seguida pode cair durante a remontagem.
  cy.wait(500);
  cy.window().then((win: any) => {
    const quill = getQuill(win);
    win.__antes = { rolagem: quill.root.scrollTop, ...posicaoNaArea(quill, linhaPorUuid(quill, win.__origem)) };
  });
};

// Tecla Enter no fim do texto da origem e espera o dispositivo novo, vazio, logo abaixo dela.
const enterNoFimDaOrigem = (): void => {
  clicarNoFimDaOrigem();
  cy.window().then(() => teclaNativa(TECLA_ENTER));
  cy.window().should((win: any) => {
    const quill = getQuill(win);
    expect(quill.linhaAtual === linhaPorUuid(quill, win.__origem).next, 'cursor no dispositivo novo, logo abaixo').to.be.true;
    expect(quill.linhaAtual.blotConteudo.domNode.textContent, 'dispositivo novo vazio').to.equal('');
  });
  // A rolagem até a linha atual é agendada num setTimeout depois da troca de linha.
  cy.wait(500);
};

describe('Rolagem ao incluir dispositivo (#1111)', () => {
  // Inciso III do art. 4º alterado pelo art. 3º, logo abaixo do parágrafo único da issue (cujo texto é omitido na demo).
  const INCISO = 'art3_cpt_alt1_art4_par1u_inc3';

  beforeEach(() => {
    cy.visit('/');
    cy.novaProposicao('mpv_885_2019', { naoMostrarExplicacaoSufixo: true });
    cy.window().should((win: any) => expect(linhas(getQuill(win)).some(l => l.lexmlId === INCISO)).to.be.true);
    cy.wait(1000);
  });

  it('Enter no fim de um dispositivo no meio da área cria o novo logo abaixo, sem rolar a tela', () => {
    cy.window().then((win: any) => {
      const quill = getQuill(win);
      const inciso = linhas(quill).find(l => l.lexmlId === INCISO);
      win.__origem = inciso.uuid;
      quill.root.scrollTop += posicaoNaArea(quill, inciso).topo - quill.root.clientHeight / 2;
    });
    cy.wait(300);

    enterNoFimDaOrigem();

    cy.window().then((win: any) => {
      const quill = getQuill(win);
      const inciso = posicaoNaArea(quill, linhaPorUuid(quill, win.__origem));
      const novo = posicaoNaArea(quill, quill.linhaAtual);
      expect(quill.root.scrollTop, 'rolagem').to.equal(win.__antes.rolagem);
      expect(inciso.topo, 'posição do inciso').to.equal(win.__antes.topo);
      expect(novo.topo, 'dispositivo novo logo abaixo do inciso').to.be.closeTo(inciso.base, 1);
      expect(novo.base <= quill.root.clientHeight, 'dispositivo novo inteiro na área').to.be.true;
    });
  });
});

describe('Rolagem mínima ao mudar de linha num documento longo (#1111)', () => {
  // Longe do início e do fim do documento, onde a rolagem não chega ao limite.
  const INICIO_DA_BUSCA = 3000;

  beforeEach(() => {
    cy.visit('/');
    cy.novaProposicao('mpv_905_2019', { naoMostrarExplicacaoSufixo: true });
    cy.getContainerArtigoByNumero(30).should('exist');
    cy.wait(1000);
  });

  it('Enter no fim do último dispositivo visível rola só até o novo ficar com a base na borda de baixo', () => {
    cy.window().then((win: any) => {
      const quill = getQuill(win);
      // Dispositivo com texto, sem filhos (o novo nasce logo abaixo) e sem fecha aspas.
      const origem = linhas(quill).find(
        l =>
          ['Paragrafo', 'Inciso', 'Alinea', 'Item'].includes(l.tipo) &&
          temTexto(l) &&
          !l.elemento?.fechaAspas &&
          l.next?.elemento?.hierarquia?.pai?.uuid !== l.uuid &&
          posicaoNoConteudo(quill, l) > INICIO_DA_BUSCA &&
          posicaoNaArea(quill, l).altura < 200
      );
      expect(!!origem, 'dispositivo para o Enter').to.be.true;
      win.__origem = origem.uuid;
      // Base da origem 5 px acima da borda de baixo: inteira na área, sem espaço para o novo.
      quill.root.scrollTop += posicaoNaArea(quill, origem).base - quill.root.clientHeight + 5;
    });
    cy.wait(300);

    enterNoFimDaOrigem();

    cy.window().then((win: any) => {
      const quill = getQuill(win);
      const origem = posicaoNaArea(quill, linhaPorUuid(quill, win.__origem));
      const novo = posicaoNaArea(quill, quill.linhaAtual);
      expect(novo.base, 'base do dispositivo novo na borda de baixo').to.be.closeTo(quill.root.clientHeight, 1);
      expect(quill.root.scrollTop - win.__antes.rolagem, 'rolagem').to.be.closeTo(novo.altura - 5, 1);
      expect(origem.topo >= 0, 'dispositivo de origem visível').to.be.true;
    });
  });

  it('↓ até um dispositivo cortado pela borda de baixo rola só até a base dele ficar na borda', () => {
    cy.window().then((win: any) => {
      const quill = getQuill(win);
      const origem = linhas(quill).find(
        l =>
          l.tipo !== 'Omissis' &&
          temTexto(l) &&
          l.next?.tipo !== 'Omissis' &&
          temTexto(l.next) &&
          posicaoNoConteudo(quill, l) > INICIO_DA_BUSCA &&
          posicaoNaArea(quill, l).altura < 200 &&
          posicaoNaArea(quill, l.next).altura > 40 &&
          posicaoNaArea(quill, l.next).altura < 300
      );
      expect(!!origem, 'par de dispositivos para a seta').to.be.true;
      win.__origem = origem.uuid;
      win.__seguinte = origem.next.uuid;
      // Topo do seguinte 10 px acima da borda de baixo: a origem fica inteira e o seguinte, cortado.
      quill.root.scrollTop += posicaoNaArea(quill, origem.next).topo - quill.root.clientHeight + 10;
    });
    cy.wait(300);

    clicarNoFimDaOrigem();
    cy.window().then(() => teclaNativa(TECLA_SETA_ABAIXO));
    cy.window().should((win: any) => expect(getQuill(win).linhaAtual?.uuid, 'cursor no dispositivo seguinte').to.equal(win.__seguinte));
    cy.wait(500);

    cy.window().then((win: any) => {
      const quill = getQuill(win);
      const seguinte = posicaoNaArea(quill, quill.linhaAtual);
      expect(seguinte.base, 'base do seguinte na borda de baixo').to.be.closeTo(quill.root.clientHeight, 1);
      expect(quill.root.scrollTop - win.__antes.rolagem, 'rolagem').to.be.closeTo(seguinte.altura - 10, 1);
    });
  });
});
