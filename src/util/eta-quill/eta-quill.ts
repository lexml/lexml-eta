import PrivateQuill from '../../internal/quill/private-quill';
import { QuillDelta, QuillDeltaOperation, QuillOptions, QuillRange, QuillSelectionChangeHandler, QuillSource, QuillTextChangeHandler } from '../../internal/quill/quill-types';
import { TEXTO_OMISSIS } from '../../model/lexml/conteudo/textoOmissis';
import { Observable } from '../observable';
import { EtaBlot } from './eta-blot';
import { EtaBlotAbreAspas } from './eta-blot-abre-aspas';
import { EtaBlotConteudo } from './eta-blot-conteudo';
import { EtaBlotEspaco } from './eta-blot-espaco';
import { EtaBlotExistencia } from './eta-blot-existencia';
import { EtaBlotFechaAspas } from './eta-blot-fecha-aspas';
import { EtaBlotMensagens } from './eta-blot-mensagens';
import { EtaBlotMenu } from './eta-blot-menu';
import { EtaBlotNotaAlteracao } from './eta-blot-nota-alteracao';
import { EtaBlotQuebraLinha } from './eta-blot-quebra-linha';
import { EtaBlotRotulo } from './eta-blot-rotulo';
import { EtaBlotTipoOmissis } from './eta-blot-tipo-omissis';
import { EtaClipboard } from './eta-clipboard';
import { EtaContainerTable } from './eta-container-table';
import { EtaKeyboard } from './eta-keyboard';
import { EtaQuillBuffer } from './eta-quill-buffer';

export interface TextoSelecionado {
  conteudo: string;
  quantidadeCR: number;
}

export class EtaQuill extends PrivateQuill {
  static readonly UNDO: string = 'undo';
  static readonly REDO: string = 'redo';

  static import(path: string): any {
    if (path === 'modules/keyboard') {
      return EtaKeyboard;
    }
    if (path === 'modules/clipboard') {
      return EtaClipboard;
    }
    return PrivateQuill.import(path);
  }

  private _mudouDeLinha?: boolean;
  get mudouDeLinha(): boolean {
    return this._mudouDeLinha ?? false;
  }

  private _linhaAnterior?: EtaContainerTable;
  get linhaAnterior(): EtaContainerTable {
    return this._linhaAnterior as EtaContainerTable;
  }

  private _linhaAtual?: EtaContainerTable;
  get linhaAtual(): EtaContainerTable {
    return this._linhaAtual as EtaContainerTable;
  }

  get inicioConteudoAtual(): number {
    return this.linhaAtual.blotConteudo ? this.getIndex(this.linhaAtual.blotConteudo) : 0;
  }

  get fimConteudoAtual(): number {
    return this.inicioConteudoAtual + this.linhaAtual.blotConteudo.tamanho;
  }

  get textoSelecionado(): TextoSelecionado {
    const range = this.getSelection() ?? { index: 0, length: 0 };
    const texto: string = this.getText().substr(range.index, range.length);
    return {
      conteudo: texto,
      quantidadeCR: texto.match(/(\n)/gi)?.length ?? 0,
    };
  }

  private _undoEstruturaVazio = true;
  get isUndoEstruturaVazio(): boolean {
    return this._undoEstruturaVazio;
  }

  set undoEstruturaVazio(undoVazio: boolean) {
    this._undoEstruturaVazio = undoVazio;
  }

  private _redoEstruturaVazio = true;
  get isRedoEstruturaVazio(): boolean {
    return this._redoEstruturaVazio;
  }

  set redoEstruturaVazio(redoVazio: boolean) {
    this._redoEstruturaVazio = redoVazio;
  }

  // Utilizado no modulo keyboard para anular eventos subrepostos durante o
  // processamento da mudança de elemento atual. Isso acontece quando o usuário
  // aperta as teclas que provocam a mudança de elemento muito rápido
  // (ArrowDown e ArrowUp).
  private _processandoMudancaLinha = false;
  get isProcessandoMudancaLinha(): boolean {
    return this._processandoMudancaLinha;
  }

  set processandoMudancaLinha(processando: boolean) {
    this._processandoMudancaLinha = processando;
  }

  undoRedoEstrutura: Observable<string> = new Observable<string>();
  elementoSelecionado: Observable<number> = new Observable<number>();

  private buffer: EtaQuillBuffer;

  constructor(editorHtml: HTMLElement, bufferHtml: HTMLElement, op: QuillOptions) {
    super(editorHtml, op);
    this.on('text-change', this.onTextChange);
    this.on('selection-change', this.onSelectionChange);
    this.buffer = new EtaQuillBuffer(bufferHtml, {});
    this.root.addEventListener('dragstart', (e: Event) => {
      e.preventDefault();
    });
    this.root.addEventListener('drop', (e: Event) => {
      e.preventDefault();
    });
    this.root.addEventListener('click', this.customClickHandler);
    this.focarRootSemRolagem();
  }

  // Com o foco no <p> do dispositivo, o Quill chama root.focus() a cada setSelection, e o Chrome rolava ao topo (#1077).
  private focarRootSemRolagem(): void {
    this.root.focus = (opcoes?: FocusOptions): void => HTMLElement.prototype.focus.call(this.root, opcoes ?? { preventScroll: true });
  }

  // O <br> do texto vazio fica oculto e tem retângulo zerado: o Quill rolaria como se o cursor estivesse acima da área (#1111).
  scrollIntoView(): void {
    const selecao = (this as any).selection;
    const range: QuillRange | null = selecao.lastRange;
    const bounds = range ? selecao.getBounds(range.index, range.length) : null;
    if (bounds && bounds.top === 0 && bounds.bottom === 0) {
      return;
    }
    super.scrollIntoView();
  }

  customClickHandler = (ev: MouseEvent): void => {
    try {
      let blot = EtaQuill.find(ev.target as HTMLElement);
      if (['EtaBlotOpcoesDiff', 'EtaBlotOpcoesComentario'].includes(blot.instanceBlotName)) {
        return;
      }
      while (blot && blot.instanceBlotName !== 'EtaContainerTable') {
        blot = blot.parent;
      }
      blot && blot === this.linhaAtual && blot.blotConteudo.domNode.focus();
    } catch (error) {
      // não faz nada
    }
  };

  destroi(): void {
    this.root?.removeEventListener('click', this.customClickHandler);
    this.off('text-change', this.onTextChange);
    this.off('selection-change', this.onSelectionChange);
    this.keyboard?.operacaoTecladoInvalida.clean();
    this.keyboard?.adicionaElementoTeclaEnter.clean();
  }

  getConteudoHtmlParteLinha(blotConteudo: EtaBlotConteudo, offset: number, tamanho: number): string {
    return this.buffer.getConteudoHtml(blotConteudo.html, offset, tamanho);
  }

  getPrimeiraLinha(): EtaContainerTable {
    return this.scroll.children.head;
  }

  getUltimaLinha(): EtaContainerTable {
    return this.scroll.children.tail;
  }

  getLinhaByUuid2(uuid2: string, linha: EtaContainerTable = this.getPrimeiraLinha()): EtaContainerTable | undefined {
    if (linha.uuid2 === uuid2) {
      return linha;
    }
    if (linha.next) {
      return this.getLinhaByUuid2(uuid2, linha.next);
    } else {
      return undefined;
    }
  }

  getLinha(uuid: number, linha: EtaContainerTable = this.getPrimeiraLinha()): EtaContainerTable | undefined {
    if (linha.uuid === uuid) {
      return linha;
    }
    if (linha.next) {
      return this.getLinha(uuid, linha.next);
    } else {
      return undefined;
    }
  }

  getLinhaPorId(uuid: number): EtaContainerTable {
    return PrivateQuill.find(this.getHtmlElement(EtaContainerTable.criarId(uuid)), false);
  }

  setIndex(index: number, source: QuillSource = PrivateQuill.sources.USER): void {
    let range: QuillRange | null;
    try {
      range = this.getSelection(true) ?? { index: 0, length: 0 };
    } catch (error) {
      // O foco rola até a seleção salva, que pode cair num blot sem posição (menu vazio no fim do documento).
      range = null;
    }
    if (!range || index !== range.index || range.length !== 0) {
      try {
        this.setSelection(index, 0, source);
      } catch (error) {
        this.setSelection(index - 1, 0, source);
      }
    }
  }

  setConteudoLinha(blotConteudo: EtaBlotConteudo, delta: QuillDelta, source?: QuillSource): void {
    let index = this.getIndex(blotConteudo);

    if (blotConteudo.length() > 1) {
      this.deleteText(index, blotConteudo.length() - 1, source ?? PrivateQuill.sources.SILENT);
    }
    this.insertText(index, ' ', PrivateQuill.sources.SILENT);

    delta.ops?.forEach((op: QuillDeltaOperation): void => {
      if (op.attributes) {
        this.insertText(index, op.insert, op.attributes, source ?? PrivateQuill.sources.SILENT);
      } else {
        this.insertText(index, op.insert, source ?? PrivateQuill.sources.SILENT);
      }
      index += op.insert.length;
    });
    this.deleteText(index, 1, PrivateQuill.sources.SILENT);
  }

  converterHtmlParaDelta(html: string): QuillDelta {
    return this.buffer.converterHtmlParaDelta(html);
  }

  converterDeltaParaHtml(delta: QuillDelta): string {
    return this.buffer.converterDeltaParaHtml(delta);
  }

  irProximaLinha(): void {
    const index: number = this.getIndex(this._linhaAtual?.next.blotConteudo);
    this.setSelection(index, 0);
  }

  desmarcarLinhaAtual(linhaCursorAnt: EtaContainerTable): void {
    this._linhaAnterior = linhaCursorAnt;
    linhaCursorAnt?.desativarBorda();
  }

  marcarLinhaAtual(linhaCursor: EtaContainerTable): void {
    if (linhaCursor && linhaCursor.editavel) {
      this.atualizarLinhaCorrente(linhaCursor);
      this.elementoSelecionado.notify(linhaCursor.uuid);
    }
  }

  undo(): void {
    if (this.history.stack.undo.length === 0) {
      if (!this.isUndoEstruturaVazio) {
        this.undoRedoEstrutura.notify(EtaQuill.UNDO);
      }
    } else {
      this.history.undo();
      this.focus();
    }
  }

  redo(): void {
    if (this.history.stack.redo.length === 0) {
      if (!this.isRedoEstruturaVazio) {
        this.undoRedoEstrutura.notify(EtaQuill.REDO);
      }
    } else {
      this.history.redo();
      this.focus();
    }
  }

  limparHistory(): void {
    setTimeout(() => {
      this.history.clear();
    }, 0);
  }

  private devolverCursorDeLinhaNaoEditavel(oldRange?: QuillRange): void {
    const linhaAnterior = oldRange ? this.getLine(oldRange.index)[0]?.linha : undefined;
    if (oldRange && linhaAnterior?.editavel) {
      this.setSelection(oldRange.index, 0, PrivateQuill.sources.SILENT);
    } else if (this._linhaAtual?.blotConteudo) {
      this.setSelection(this.getIndex(this._linhaAtual.blotConteudo), 0, PrivateQuill.sources.SILENT);
    }
  }

  private desmarcarLinhas(): void {
    document.querySelectorAll('.container__elemento--ativo').forEach(elemento => {
      const linha = this.getLinhaPorId(parseInt(elemento.id.substr(7), 0));
      linha.desativarBorda();
    });
  }

  private verificarMudouLinha(range: QuillRange, oldRange?: QuillRange): boolean {
    // correção bug: cursor se perde ao teclar ↑ na primeira linha
    if (oldRange && range?.index === 0 && range?.length === 0) {
      this.setSelection(oldRange.index, 0);
      return false;
    }

    if (range) {
      const blotCursor: EtaBlot = this.getLine(range.index)[0];
      const linhaCursor: EtaContainerTable = blotCursor.linha;

      // Linha não editável (epígrafe, preâmbulo) não recebe o cursor; testado antes do redirecionamento do rótulo/menu, que levaria a ela.
      if (range.length === 0 && linhaCursor && !linhaCursor.editavel) {
        this.devolverCursorDeLinhaNaoEditavel(oldRange);
        return false;
      }

      if (
        blotCursor.tagName === EtaBlotRotulo.tagName ||
        blotCursor.tagName === EtaBlotEspaco.tagName ||
        blotCursor.tagName === EtaBlotMenu.tagName ||
        blotCursor.tagName === EtaBlotMensagens.tagName ||
        blotCursor.tagName === EtaBlotAbreAspas.tagName ||
        blotCursor.tagName === EtaBlotTipoOmissis.tagName ||
        blotCursor.tagName === EtaBlotExistencia.tagName ||
        // Quebra entre o rótulo e o nome do agrupador: o ↑ a partir do nome parava nela (#1073).
        blotCursor.tagName === EtaBlotQuebraLinha.tagName
      ) {
        if (blotCursor.linha.blotConteudo && !this.recortarSelecaoNoInicioDoTexto(range, blotCursor.linha)) {
          this.setSelection(this.getIndex(blotCursor.linha.blotConteudo), 0, PrivateQuill.sources.SILENT);
        }
      } else if (blotCursor.tagName === EtaBlotFechaAspas.tagName || blotCursor.tagName === EtaBlotNotaAlteracao.tagName) {
        this.setSelection(this.getIndex(blotCursor.linha.blotFechaAspas) - 1, 0, PrivateQuill.sources.SILENT);
      }

      if (oldRange) {
        const blotCursorAnt: EtaBlot = this.getLine(oldRange.index)[0];

        if (blotCursorAnt) {
          const linhaCursorAnt: EtaContainerTable = blotCursorAnt.linha;

          if (linhaCursor === linhaCursorAnt) {
            return false;
          }
        }
      }

      this.desmarcarLinhas();
      this.marcarLinhaAtual(linhaCursor);
      return true;
    }
    return false;
  }

  // Seleção que alcança o rótulo (End + Shift+Home, arrasto) começa no início do texto, no mesmo sentido (#1070).
  private recortarSelecaoNoInicioDoTexto(range: QuillRange, linha: EtaContainerTable): boolean {
    const inicio = this.getIndex(linha.blotConteudo);
    const fim = range.index + range.length;
    const nativa = document.getSelection();
    if (range.length === 0 || fim <= inicio || !nativa?.rangeCount) {
      return false;
    }
    const paraTras = nativa.focusNode !== nativa.getRangeAt(0).endContainer || nativa.focusOffset !== nativa.getRangeAt(0).endOffset;
    const selecao = (this as any).selection;
    const [noInicio, offsetInicio, noFim, offsetFim] = selecao.rangeToNative({ index: inicio, length: fim - inicio });
    if (paraTras) {
      nativa.setBaseAndExtent(noFim, offsetFim, noInicio, offsetInicio);
    } else {
      nativa.setBaseAndExtent(noInicio, offsetInicio, noFim, offsetFim);
    }
    selecao.update(PrivateQuill.sources.SILENT);
    return true;
  }

  observableSelectionChange = new Observable<EtaContainerTable>();
  private onSelectionChange: QuillSelectionChangeHandler = (range: QuillRange, oldRange: QuillRange): void => {
    // Guarda a linhaAtual corrente
    // OBS: o valor de "this.linhaAtual" será alterado dentro de "this.verificarMudouLinha" de acordo com alguns critérios.
    const linhaAtualAux = this.linhaAtual;

    this._mudouDeLinha = this.verificarMudouLinha(range, oldRange);

    if (this._mudouDeLinha) {
      this.observableSelectionChange.notify(linhaAtualAux);
      this.limparHistory();
    }
  };

  private onTextChange: QuillTextChangeHandler = (): void => {
    if (this._linhaAtual) {
      setTimeout(() => {
        this.linhaAtual?.blotConteudo && this.acertarAspas();
      }, 0);
    }
  };

  private getHtmlElement(id: string): HTMLElement {
    return this.root.querySelector(`#${id}`) as HTMLElement;
  }

  private acertarAspas(): void {
    if (this._linhaAtual) {
      const index: number = this.inicioConteudoAtual;
      const texto: string = this.getText(index, this.linhaAtual?.blotConteudo.tamanho) ?? '';
      let posicaoTexto = index;

      if (texto.indexOf('"') > -1) {
        for (let i = 0; i < texto.length; i++) {
          if (texto[i] === '"') {
            const novaAspas = i === 0 || texto[i - 1].match(/\s/) ? '“' : '”';
            posicaoTexto += i;
            this.deleteText(posicaoTexto, 1, PrivateQuill.sources.SILENT);
            this.insertText(posicaoTexto, novaAspas, PrivateQuill.sources.SILENT);
            posicaoTexto = index;
          }
        }
      }
    }
  }

  atualizarLinhaCorrente(linha: EtaContainerTable): void {
    this.processandoMudancaLinha = true;

    this._linhaAtual = linha;
    if (this._linhaAtual.blotConteudo) this._linhaAtual.blotConteudo.htmlAnt = this._linhaAtual.blotConteudo.html;
    linha.ativarBorda();
    this.scrollToElemento(linha.uuid);
  }

  private scrollToElemento(uuid: number): void {
    setTimeout(() => {
      // O editor pode ter sido destruído antes do timer disparar.
      const el = this.getHtmlElement(EtaContainerTable.criarId(uuid));
      el && this.rolarAteMostrar(el);
    }, 0);
  }

  // Rola só o necessário para mostrar a linha; a mais alta que a área só rola se estiver fora dela, com o topo alinhado (#1111).
  private rolarAteMostrar(el: HTMLElement): void {
    const topoArea = this.root.getBoundingClientRect().top + this.root.clientTop;
    const topo = Math.max(topoArea, 0);
    const base = Math.min(topoArea + this.root.clientHeight, window.innerHeight);
    if (base <= topo) {
      return;
    }
    const linha = el.getBoundingClientRect();
    if (linha.height > base - topo) {
      if (linha.bottom <= topo || linha.top >= base) {
        this.root.scrollTop += linha.top - topo;
      }
    } else if (linha.top < topo) {
      this.root.scrollTop += linha.top - topo;
    } else if (linha.bottom > base) {
      this.root.scrollTop += linha.bottom - base;
    }
  }

  cursorDeTextoEstaSobreLink(deslocamento = 0): boolean {
    const range = this.getSelection();
    if (range) {
      const ops = this.getContents(range.index + deslocamento, 1).ops;
      return !ops || !ops[0] ? false : ops[0].attributes?.link;
    }
    return false;
  }

  cursorDeTextoEstaSobreOmissis(): boolean {
    const range = this.getSelection();
    if (range) {
      const textBlot = this.getLeaf(range.index);
      return textBlot[0].text === TEXTO_OMISSIS;
    }
    return false;
  }
}
