import { expect } from '@open-wc/testing';
import { EditorComponent } from '../../../src/components/editor/editor.component';
import { rootStore } from '../../../src/redux/store';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { ADICIONAR_ELEMENTO } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { iniciarBlocoAlteracao } from '../../../src/model/lexml/acao/blocoAlteracaoAction';
import { ADICIONAR_REMISSAO_INTERNA } from '../../../src/model/lexml/acao/adicionarRemissaoInternaAction';
import { REMOVER_REMISSAO_INVALIDA } from '../../../src/model/lexml/acao/removerRemissaoInvalidaAction';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { createAlteracao, criaDispositivoCabecaAlteracao } from '../../../src/model/lexml/dispositivo/dispositivoLexmlFactory';
import { openArticulacaoAction } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { criaStateComNArtigos } from '../../helpers/dispositivo-helper';
import { lexmlLinkerClient } from '../../../src/util/lexml-linker/lexmlLinkerClient';
import { LexmlEtaConfig } from '../../../src/model/lexmlEtaConfig';

// Object.create(EditorComponent.prototype) em vez de document.createElement/fixture: o construtor seta this.tabIndex = -1, o que viola a regra de Custom Elements de não mutar atributos na construção.

function criarQuillFake(linhaAtual?: any): any {
  return {
    linhaAtual,
    getModule: (nome: string) => (nome === 'remissaoInterna' ? { getRemissoes: () => [] } : null),
  };
}

function criarLinhaFake(overrides: { alterado?: boolean; html?: string } = {}): any {
  return {
    uuid: 1,
    uuid2: 'u2',
    lexmlId: 'art1',
    tipo: 'Artigo',
    numero: '1',
    hierarquia: {},
    blotConteudo: {
      alterado: overrides.alterado ?? true,
      html: overrides.html ?? 'conforme o art. 2º',
    },
  };
}

describe('EditorComponent — detecção híbrida de remissão (blur do dispositivo)', () => {
  let editor: any;
  let dispatched: any[];
  let dispatchOriginal: typeof rootStore.dispatch;
  let detectarRemissoesExternasOriginal: typeof lexmlLinkerClient.detectarRemissoesExternas;

  beforeEach(() => {
    editor = Object.create(EditorComponent.prototype);
    editor._quill = criarQuillFake();

    dispatched = [];
    dispatchOriginal = rootStore.dispatch;
    (rootStore as any).dispatch = (action: any): any => {
      dispatched.push(action);
      return action;
    };

    // Guard de "primeira visita" (ver detectarRemissoesAoSairDaLinha) agora sempre tenta o linker
    // externo na 1ª chamada de cada uuid nesta instância — sem isto, os testes abaixo disparariam
    // um Worker WASM real.
    detectarRemissoesExternasOriginal = lexmlLinkerClient.detectarRemissoesExternas;
    lexmlLinkerClient.detectarRemissoesExternas = async () => null;
  });

  afterEach(() => {
    (rootStore as any).dispatch = dispatchOriginal;
    lexmlLinkerClient.detectarRemissoesExternas = detectarRemissoesExternasOriginal;
  });

  function tipos(): string[] {
    return dispatched.map(a => a.type);
  }

  describe('atualizarTextoElemento — caminho de debounce/keystroke', () => {
    it('atualiza o texto no Redux mas não cria remissão', () => {
      editor.atualizarTextoElemento(criarLinhaFake());

      expect(tipos()).to.include(ATUALIZAR_TEXTO_ELEMENTO);
      expect(tipos()).to.include(REMOVER_REMISSAO_INVALIDA);
      expect(tipos()).to.not.include(ADICIONAR_REMISSAO_INTERNA);
    });

    it('não despacha nada quando a linha não foi alterada', () => {
      editor.atualizarTextoElemento(criarLinhaFake({ alterado: false }));

      expect(dispatched).to.have.length(0);
    });
  });

  describe('detectarRemissoesAoSairDaLinha — caminho de saída da linha (Gatilho A)', () => {
    it('dispara a criação/re-detecção de remissão quando somenteFormatoMudou é false', () => {
      editor.detectarRemissoesAoSairDaLinha(criarLinhaFake(), false);

      expect(tipos()).to.include(ADICIONAR_REMISSAO_INTERNA);
    });

    it('não despacha nada quando somenteFormatoMudou é true', () => {
      editor.detectarRemissoesAoSairDaLinha(criarLinhaFake(), true);

      expect(dispatched).to.have.length(0);
    });

    it('não duplica a atualização de texto (responsabilidade exclusiva de atualizarTextoElemento)', () => {
      editor.detectarRemissoesAoSairDaLinha(criarLinhaFake(), false);

      expect(tipos()).to.not.include(ATUALIZAR_TEXTO_ELEMENTO);
    });
  });

  describe('identificarRemissaoExterna — desliga a detecção externa automática', () => {
    let chamadasLinker: number;

    beforeEach(() => {
      chamadasLinker = 0;
      lexmlLinkerClient.detectarRemissoesExternas = async (): Promise<null> => {
        chamadasLinker++;
        return null;
      };
    });

    // Sem construtor, atribuir pelo setter do Lit quebraria em requestUpdate.
    function definirConfig(config: any): void {
      Object.defineProperty(editor, 'lexmlEtaConfig', { value: config });
    }

    function pressionarEnterNoFimDaLinha(): void {
      const linha = criarLinhaFake();
      linha.blotConteudo.tamanho = linha.blotConteudo.html.length;
      linha.blotConteudo.htmlAnt = '';
      editor._quill.linhaAtual = linha;
      editor._quill.inicioConteudoAtual = 0;
      editor.adicionarElemento({ index: linha.blotConteudo.tamanho, length: 0 });
    }

    it('com false, não chama o linker ao sair da linha e mantém a remissão interna', () => {
      definirConfig({ identificarRemissaoExterna: false });

      editor.detectarRemissoesAoSairDaLinha(criarLinhaFake(), false);

      expect(chamadasLinker).to.equal(0);
      expect(tipos()).to.include(ADICIONAR_REMISSAO_INTERNA);
    });

    it('com false, não chama o linker no Enter e mantém a remissão interna', () => {
      definirConfig({ identificarRemissaoExterna: false });

      pressionarEnterNoFimDaLinha();

      expect(chamadasLinker).to.equal(0);
      expect(tipos()).to.include(ADICIONAR_REMISSAO_INTERNA);
    });

    it('sem o campo, chama o linker ao sair da linha', () => {
      definirConfig({});

      editor.detectarRemissoesAoSairDaLinha(criarLinhaFake(), false);

      expect(chamadasLinker).to.equal(1);
    });

    it('sem o campo, chama o linker no Enter', () => {
      definirConfig({});

      pressionarEnterNoFimDaLinha();

      expect(chamadasLinker).to.equal(1);
    });

    it('com a configuração padrão, chama o linker ao sair da linha', () => {
      definirConfig(new LexmlEtaConfig());

      editor.detectarRemissoesAoSairDaLinha(criarLinhaFake(), false);

      expect(chamadasLinker).to.equal(1);
    });
  });

  describe('aguardarDeteccaoExterna — criação de bloco de alteração com detecção em andamento (#1112)', () => {
    let resolver: ((matches: any) => void)[];
    let rejeitar: ((erro: Error) => void)[];
    const TEXTO = 'A Lei nº 14.133, passa a vigorar com as seguintes alterações:';

    beforeEach(() => {
      resolver = [];
      rejeitar = [];
      lexmlLinkerClient.detectarRemissoesExternas = (): Promise<any> =>
        new Promise((res, rej) => {
          resolver.push(res);
          rejeitar.push(rej);
        });
      Object.defineProperty(editor, 'lexmlEtaConfig', { value: {}, writable: true });
    });

    function linhaAtual(htmlAnt: string, alterado = true): any {
      const linha = criarLinhaFake({ html: TEXTO, alterado });
      linha.blotConteudo.tamanho = TEXTO.length;
      linha.blotConteudo.htmlAnt = htmlAnt;
      editor._quill.linhaAtual = linha;
      editor._quill.inicioConteudoAtual = 0;
      return linha;
    }

    const enter = (): void => editor.adicionarElemento({ index: TEXTO.length, length: 0 });
    const menu = (): void => editor.processarEscolhaMenu(iniciarBlocoAlteracao);
    const marca = (): boolean => !!dispatched.filter(a => a.type === ADICIONAR_ELEMENTO).pop().aguardarDeteccaoExterna;

    it('Enter com texto ainda não detectado leva a marca', () => {
      linhaAtual('');

      enter();

      expect(resolver).to.have.length(1);
      expect(marca()).to.be.true;
    });

    it('menu com texto ainda não detectado dispara a detecção e leva a marca', () => {
      linhaAtual('');

      menu();

      expect(resolver).to.have.length(1);
      expect(dispatched.findIndex(a => a.type === ATUALIZAR_TEXTO_ELEMENTO)).to.be.lessThan(dispatched.findIndex(a => a.type === ADICIONAR_ELEMENTO));
      expect(marca()).to.be.true;
    });

    it('menu com detecção já disparada e pendente leva a marca, sem disparar outra', () => {
      const linha = linhaAtual(TEXTO, false);
      editor.detectarRemissoesAoSairDaLinha(linha, true);

      menu();

      expect(resolver).to.have.length(1);
      expect(marca()).to.be.true;
    });

    it('sem detecção pedida, não leva a marca', () => {
      linhaAtual(TEXTO, false);

      menu();

      expect(resolver).to.have.length(0);
      expect(marca()).to.be.false;
    });

    it('com a detecção concluída, não leva a marca', async () => {
      const linha = linhaAtual(TEXTO, false);
      editor.detectarRemissoesAoSairDaLinha(linha, true);
      resolver[0]([]);
      await new Promise(r => setTimeout(r, 0));

      menu();

      expect(marca()).to.be.false;
    });

    it('com o mesmo texto já detectado e pedido de novo, não leva a marca', async () => {
      const linha = linhaAtual(TEXTO, false);
      editor.detectarRemissoesAoSairDaLinha(linha, true);
      resolver[0]([]);
      await new Promise(r => setTimeout(r, 0));
      linhaAtual('A <a>Lei nº 14.133</a>, passa');

      enter();

      expect(resolver).to.have.length(2);
      expect(marca()).to.be.false;
    });

    it('com a detecção descartada por outra mais nova (null), leva a marca', async () => {
      const linha = linhaAtual(TEXTO, false);
      editor.detectarRemissoesAoSairDaLinha(linha, true);
      resolver[0](null);
      await new Promise(r => setTimeout(r, 0));

      menu();

      expect(marca()).to.be.true;
    });

    it('com erro na detecção, não leva a marca', async () => {
      linhaAtual(TEXTO, false);
      const deteccao = editor.coordenarDeteccaoExterna(1, TEXTO).catch(() => undefined);
      rejeitar[0](new Error('falha do worker'));
      await deteccao;

      menu();

      expect(marca()).to.be.false;
    });

    it('com identificarRemissaoExterna false, não leva a marca', () => {
      editor.lexmlEtaConfig = { identificarRemissaoExterna: false };
      linhaAtual('');

      enter();

      expect(resolver).to.have.length(0);
      expect(marca()).to.be.false;
    });
  });

  describe('somenteFormatoMudouNaLinha', () => {
    it('retorna true quando a linha não foi alterada', () => {
      expect(editor.somenteFormatoMudouNaLinha(criarLinhaFake({ alterado: false }))).to.be.true;
    });

    it('retorna false quando o texto difere do que está no Redux (sem articulacao carregada)', () => {
      expect(editor.somenteFormatoMudouNaLinha(criarLinhaFake())).to.be.false;
    });
  });

  describe('flushEdicaoPendente — rede de segurança determinística (usada por getProjetoAtualizado)', () => {
    it('sincroniza texto e remissão da linha atual, mesmo sem troca de linha', () => {
      editor._quill = criarQuillFake(criarLinhaFake());

      editor.flushEdicaoPendente();

      expect(tipos()).to.include(ATUALIZAR_TEXTO_ELEMENTO);
      expect(tipos()).to.include(ADICIONAR_REMISSAO_INTERNA);
    });

    it('cancela o debounce de keystroke pendente', () => {
      editor._quill = criarQuillFake(criarLinhaFake());
      editor.timerOnChange = setTimeout(() => {
        throw new Error('debounce não deveria disparar após o flush');
      }, 0);

      editor.flushEdicaoPendente();

      expect(editor.timerOnChange).to.be.null;
    });

    it('não faz nada (nem lança erro) quando não há linha atual', () => {
      editor._quill = criarQuillFake(undefined);

      expect(() => editor.flushEdicaoPendente()).to.not.throw();
      expect(dispatched).to.have.length(0);
    });

    it('é idempotente quando não há edição pendente na linha atual', () => {
      editor._quill = criarQuillFake(criarLinhaFake({ alterado: false }));

      editor.flushEdicaoPendente();

      expect(dispatched).to.have.length(0);
    });
  });

  describe('onFocusoutEditor — Gatilho B (foco sai do editor inteiro)', () => {
    let flushCalls: number;

    beforeEach(() => {
      flushCalls = 0;
      editor.flushEdicaoPendente = (): void => {
        flushCalls++;
      };
    });

    function criarLinhaComDom(): any {
      return { blotConteudo: { domNode: document.createElement('p') } };
    }

    // onFocusoutEditor adia o flush via setTimeout(0) — ver comentário no código-fonte (evita
    // corromper seleção síncrona de handlers de click que rodam logo após o focusout).
    function aguardarProximoTick(): Promise<void> {
      return new Promise(resolve => setTimeout(resolve, 0));
    }

    it('não chama o flush quando o novo foco permanece dentro do blotConteudo da linha ativa', async () => {
      const linha = criarLinhaComDom();
      const spanDentroDoTexto = document.createElement('span');
      linha.blotConteudo.domNode.appendChild(spanDentroDoTexto);
      editor._quill = criarQuillFake(linha);

      editor.onFocusoutEditor({ relatedTarget: spanDentroDoTexto } as unknown as FocusEvent);
      await aguardarProximoTick();

      expect(flushCalls).to.equal(0);
    });

    it('chama o flush quando o novo foco está fora do blotConteudo (ex.: botão de menu de outro dispositivo)', async () => {
      const botaoDeMenu = document.createElement('button');
      editor._quill = criarQuillFake(criarLinhaComDom());

      editor.onFocusoutEditor({ relatedTarget: botaoDeMenu } as unknown as FocusEvent);
      await aguardarProximoTick();

      expect(flushCalls).to.equal(1);
    });

    it('chama o flush quando relatedTarget é null (foco saiu do documento)', async () => {
      editor._quill = criarQuillFake(criarLinhaComDom());

      editor.onFocusoutEditor({ relatedTarget: null } as unknown as FocusEvent);
      await aguardarProximoTick();

      expect(flushCalls).to.equal(1);
    });

    it('chama o flush quando não há linha atual', async () => {
      editor._quill = criarQuillFake(undefined);

      editor.onFocusoutEditor({ relatedTarget: document.createElement('button') } as unknown as FocusEvent);
      await aguardarProximoTick();

      expect(flushCalls).to.equal(1);
    });
  });

  // Último bloco do arquivo de propósito: dispatch real (sem stub) muta o rootStore global de
  // forma permanente, o que poluiria os testes acima se rodasse antes deles.
  describe('comAvisoNormaAlterada — só em artigo com bloco de alteração (#1112)', () => {
    const URN_LEI_14133 = 'urn:lex:br:federal:lei:2021-04-01;14133';
    const URN_LEI_8666 = 'urn:lex:br:federal:lei:1993-06-21;8666';

    function avisosDoArtigo(comBloco: boolean): number {
      (rootStore as any).dispatch = dispatchOriginal;
      const { state, artigos } = criaStateComNArtigos(1);
      const artigo = artigos[0];
      // O desfazer da criação do bloco conserva o objeto, vazio e com a norma.
      createAlteracao(artigo);
      artigo.alteracoes.base = URN_LEI_14133;
      comBloco && criaDispositivoCabecaAlteracao('Artigo', artigo.alteracoes);
      rootStore.dispatch(openArticulacaoAction(state.articulacao));

      const domNode = document.createElement('p');
      domNode.innerHTML = `A <a class="lexml-remissao-externa" data-ref-id="r1" data-urn="${URN_LEI_8666}">Lei nº 8.666</a>`;
      editor._quill.getLinha = (): any => ({ blotConteudo: { domNode } });

      const elemento = { ...createElemento(artigo), mensagens: [] };
      expect(elemento.norma).to.equal(URN_LEI_14133);
      return editor.comAvisoNormaAlterada(elemento).mensagens.length;
    }

    it('artigo com bloco recebe o aviso', () => {
      expect(avisosDoArtigo(true)).to.equal(1);
    });

    it('artigo sem bloco não recebe o aviso', () => {
      expect(avisosDoArtigo(false)).to.equal(0);
    });
  });

  describe('sequência real (dispatch sem stub) — regressão do bug de ordenação do guard', () => {
    it('cria a remissão mesmo com atualizarTextoElemento já tendo sincronizado o texto no Redux', () => {
      (rootStore as any).dispatch = dispatchOriginal;

      const { state, artigos } = criaStateComNArtigos(2);
      rootStore.dispatch(openArticulacaoAction(state.articulacao));

      const artigo1 = artigos[0];
      const linha = criarLinhaFake({ html: 'Conforme o art. 2º.' });
      linha.uuid = artigo1.uuid;
      linha.uuid2 = artigo1.uuid2;
      linha.lexmlId = artigo1.id;
      linha.tipo = artigo1.tipo;
      linha.numero = artigo1.numero;
      linha.hierarquia = artigo1.hierarquia;

      // Mesma sequência de editor.component.ts: guard calculado ANTES do dispatch de texto.
      const somenteFormatoMudou = editor.somenteFormatoMudouNaLinha(linha);
      editor.atualizarTextoElemento(linha);
      editor.detectarRemissoesAoSairDaLinha(linha, somenteFormatoMudou);

      const remissoesDoArtigo1 = rootStore.getState().elementoReducer.remissoes?.[artigo1.uuid!] ?? [];
      expect(remissoesDoArtigo1).to.have.length(1);
    });
  });
});
