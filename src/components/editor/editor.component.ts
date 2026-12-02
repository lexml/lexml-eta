import {
  isRevisaoPrincipal,
  findRevisaoById,
  getQuantidadeRevisoes,
  isRevisaoDeTransformacao,
  isRevisaoDeExclusao,
  isRevisaoComTextoAlterado,
  setCheckedElement,
} from '../../redux/elemento/util/revisaoUtil';
import { colarTextoArticuladoDialog, onChangeColarDialog } from './colarTextoArticuladoDialog';
import { InfoTextoColado } from '../../redux/elemento/util/colarUtil';
import { AdicionarAgrupadorArtigo } from '../../model/lexml/acao/adicionarAgrupadorArtigoAction';
import { adicionarAgrupadorArtigoDialog } from './adicionarAgrupadorArtigoDialog';
import { SlButton, SlInput } from '@shoelace-style/shoelace';
import { html, LitElement, PropertyValues, TemplateResult } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { customElement, property, query, state } from 'lit/decorators.js';
import { connect } from 'pwa-helpers';
import { adicionarAlerta } from '../../model/alerta/acao/adicionarAlerta';
import { removerAlerta } from '../../model/alerta/acao/removerAlerta';
import { ClassificacaoDocumento } from '../../model/documento/classificacao';
import { Elemento } from '../../model/elemento';
import { ElementoAction, isAcaoMenu } from '../../model/lexml/acao';
import { adicionarAlteracaoComAssistenteAction } from '../../model/lexml/acao/adicionarAlteracaoComAssistenteAction';
import {
  adicionarElementoAction,
  adicionarArtigoAntes,
  adicionarParagrafoAntes,
  adicionarIncisoAntes,
  adicionarAlineaAntes,
  adicionarItemAntes,
} from '../../model/lexml/acao/adicionarElementoAction';
import { atualizarReferenciaElementoAction } from '../../model/lexml/acao/atualizarReferenciaElementoAction';
import { atualizarTextoElementoAction } from '../../model/lexml/acao/atualizarTextoElementoAction';
import { autofixAction } from '../../model/lexml/acao/autoFixAction';
import { elementoSelecionadoAction } from '../../model/lexml/acao/elementoSelecionadoAction';
import { considerarElementoExistenteNaNorma, considerarElementoNovoNaNorma } from '../../model/lexml/acao/informarExistenciaDoElementoNaNormaAction';
import { moverElementoAbaixoAction } from '../../model/lexml/acao/moverElementoAbaixoAction';
import { moverElementoAcimaAction } from '../../model/lexml/acao/moverElementoAcimaAction';
import { redoAction } from '../../model/lexml/acao/redoAction';
import { removerElementoAction } from '../../model/lexml/acao/removerElementoAction';
import { removerElementoSemTextoAction } from '../../model/lexml/acao/removerElementoSemTextoAction';
import { renumerarElementoAction } from '../../model/lexml/acao/renumerarElementoAction';
import { shiftTabAction } from '../../model/lexml/acao/shiftTabAction';
import { tabAction } from '../../model/lexml/acao/tabAction';
import { UndoAction } from '../../model/lexml/acao/undoAction';
import { validarArticulacaAction } from '../../model/lexml/acao/validarArticulacaoAction';
import { validarElementoAction } from '../../model/lexml/acao/validarElementoAction';
import { avaliarNormaAlteradaDivergente, reunirUrnsCitadas } from '../../model/lexml/conteudo/normaAlteradaDivergente';
import { normalizaSeForOmissis } from '../../model/lexml/conteudo/conteudoUtil';
import { TEXTO_OMISSIS } from '../../model/lexml/conteudo/textoOmissis';
import { getNomeExtenso } from '../../model/lexml/documento/urnUtil';
import { formatarMilhares, podeRenumerar, rotuloParaEdicao, isNumeracaoValidaPorTipo } from '../../model/lexml/numeracao/numeracaoUtil';
import { TipoDispositivo } from '../../model/lexml/tipo/tipoDispositivo';
import { Paginacao, StateEvent, StateType } from '../../redux/state';
import { AutoFix, TipoMensagem } from '../../model/lexml/util/mensagem';
import { rootStore } from '../../redux/store';
import { EtaBlotConteudo } from '../../util/eta-quill/eta-blot-conteudo';
import { EtaBlotMenu } from '../../util/eta-quill/eta-blot-menu';
import { EtaBlotMenuBotao } from '../../util/eta-quill/eta-blot-menu-botao';
import { EtaBlotMenuConteudo } from '../../util/eta-quill/eta-blot-menu-conteudo';
import { EtaBlotMenuItem } from '../../util/eta-quill/eta-blot-menu-item';
import { EtaBlotRotulo } from '../../util/eta-quill/eta-blot-rotulo';
import { EtaContainerTable } from '../../util/eta-quill/eta-container-table';
import { Keyboard } from '../../util/eta-quill/eta-keyboard';
import { EtaQuill } from '../../util/eta-quill/eta-quill';
import { EtaQuillUtil } from '../../util/eta-quill/eta-quill-util';
import { Subscription } from '../../util/observable';
import { AtalhosModalComponent } from '../ajuda/atalhos.modal.component';
import { atualizarNotaAlteracaoAction } from '../../model/lexml/acao/atualizarNotaAlteracaoAction';
import { assistenteAlteracaoDialog } from './assistenteAlteracaoDialog';
import { editarNotaAlteracaoDialog } from './editarNotaAlteracaoDialog';
import { editarTituloDispositivoDialog } from './editarTituloDispositivoDialog';
import { editarRotuloPenaDialog } from './editarRotuloPenaDialog';
import { AdicionarPena, AlterarRotuloPena, adicionarPenaAction } from '../../model/lexml/acao/penaAction';
import { nomeDispositivoComArtigo } from '../../model/lexml/dispositivo/dispositivoValidator';
import { AtualizarTituloDispositivo, removerTituloDispositivoAction } from '../../model/lexml/acao/atualizarTituloDispositivoAction';
import { informarNormaDialog } from './informarNormaDialog';
import { RevisaoElemento } from '../../model/revisao/revisao';
import { transformarAction } from '../../model/lexml/acao/transformarAction';
import { LexmlEtaConfig } from '../../model/lexmlEtaConfig';
import { aceitarRevisaoAction } from '../../model/lexml/acao/aceitarRevisaoAction';
import { rejeitarRevisaoAction } from '../../model/lexml/acao/rejeitarRevisaoAction';
import { exibirDiferencasDialog, montaTextoDiff } from './exibirDiferencaDialog';
import { EtaContainerRevisao } from '../../util/eta-quill/eta-container-revisao';
import { isCaput, isPena } from '../../model/dispositivo/tipo';
import { EtaContainerOpcoes } from '../../util/eta-quill/eta-container-opcoes';
import { findDispositivoByUuid, getDispositivoAndFilhosAsLista } from '../../model/lexml/hierarquia/hierarquiaUtil';
import { Articulacao, Dispositivo } from '../../model/dispositivo/dispositivo';
import { exibirDiferencaAction } from '../../model/lexml/acao/exibirDiferencaAction';
import { alertarInfo } from '../../redux/elemento/util/alertaUtil';
import { SufixosModalComponent } from '../sufixos/sufixos.modal.componet';
import { createElementoValidadoComExtras, createElemento, getDispositivoFromElemento } from '../../model/elemento/elementoUtil';
import { getCadeiaAgrupadores } from '../../model/lexml/hierarquia/cadeiaAgrupadores';
import { stripHtml } from '../../util/html-util';
import { selecionarPaginaArticulacaoAction } from '../../model/lexml/acao/selecionarPaginaArticulacaoAction';
import { navegarEntreElementosAlteradosAction, TDirecao } from '../../model/lexml/acao/navegarEntreElementosAlteradosAction';
import { ProposicaoDivididaDialog } from './proposicaoDivididaDialog';
import { adicionarRemissaoInternaAction } from '../../model/lexml/acao/adicionarRemissaoInternaAction';
import { iconeComentario, iconeIndicadorAgrupador, iconeRemissaoInterna } from '../../../assets/icons/icons';
import { EtaBlotOpcoesComentario } from '../../util/eta-quill/eta-blot-opcoes-comentario';
import { remissaoDialog, ModoEdicaoRemissao } from './remissaoDialog';
import { RemissaoExternaValue, RemissaoInternaValue } from '../../model/remissao';
import { MENSAGEM_REMISSAO_INVALIDA, MENSAGEM_REMISSAO_TEXTO_PRESERVADO } from '../../model/remissao/remissao';
import { marcarRemissaoRevisadaAction } from '../../model/lexml/acao/marcarRemissaoRevisaoAction';
import { excluirRemissaoManualAction } from '../../model/lexml/acao/excluirRemissaoManualAction';
import { iniciarBlocoAlteracao } from '../../model/lexml/acao/blocoAlteracaoAction';
import { adicionarRemissaoExternaAction } from '../../model/lexml/acao/adicionarRemissaoExternaAction';
import { removerRemissaoExternaAction } from '../../model/lexml/acao/removerRemissaoExternaAction';
import { REMISSAO_INTERNA_REMOVE_EVENT } from './moduloRemissao';
import { redirecionarRemissaoAction } from '../../model/lexml/acao/redirecionarRemissaoAction';
import { criarPopup, mostrarPopup, esconderPopup } from '../popup-inline/popupInline';
import { removerRemissaoInvalidaAction } from '../../model/lexml/acao/removerRemissaoInvalidaAction';
import { gerarRefId } from '../../model/remissao/refId';
import { RemissaoExternaDetectada } from '../../util/lexml-linker/lexmlLinker.types';
import { lexmlLinkerClient } from '../../util/lexml-linker/lexmlLinkerClient';
import PrivateQuill from '../../internal/quill/private-quill';
import { QuillOptions, QuillRange, QuillSelectionChangeHandler, QuillSource } from '../../internal/quill/quill-types';

// A busca da linha dessas partes não parte da linha anterior (não pertencem à articulação).
const ehParteInicial = (elemento: Elemento): boolean => elemento.tipo === 'Ementa' || elemento.tipo === 'Preambulo';

// A ementa fica fora da árvore da articulação (#1085); o preâmbulo fica de fora de propósito, sem remissão.
const findDispositivoOuEmentaByUuid = (articulacao: Articulacao, uuid: number): Dispositivo | null => {
  const ementa = articulacao?.projetoNorma?.ementa;
  return findDispositivoByUuid(articulacao, uuid, true) ?? (ementa?.uuid === uuid ? ementa : null);
};

interface ItemCadeiaAgrupador {
  uuid2: string;
  rotulo: string;
}

// Tempo do indicador do agrupador visível depois da última rolagem (#1080).
export const TEMPO_INDICADOR_AGRUPADOR_MS = 3000;
// Rolagem até esse tempo depois de roda, toque ou tecla conta como do usuário.
const MARGEM_INTERACAO_ROLAGEM_MS = 500;
const TECLAS_DE_ROLAGEM = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

@customElement('lexml-eta-proposicao-editor')
export class EditorComponent extends connect(rootStore)(LitElement) {
  @property({ type: Object }) lexmlEtaConfig: LexmlEtaConfig = new LexmlEtaConfig();

  @query('lexml-eta-atalhos-modal')
  private atalhosModal!: AtalhosModalComponent;

  @query('lexml-eta-sufixos-modal')
  private sufixosModal!: SufixosModalComponent;

  @query('#btnAceitarTodasRevisoes')
  private btnAceitarTodasRevisoes!: HTMLButtonElement;

  @query('#btnRejeitarTodasRevisoes')
  private btnRejeitarTodasRevisoes!: HTMLButtonElement;

  @query('proposicao-dividida-modal')
  private proposicaoDivididaDialog!: ProposicaoDivididaDialog;

  private modo = ClassificacaoDocumento.PROJETO;

  private _quill?: EtaQuill;
  private get quill(): EtaQuill {
    return this._quill as EtaQuill;
  }

  private _remissaoPopup?: HTMLDivElement;
  private _popupRefIdAtual?: string;

  private eventosOnChange: StateType[] = [];

  private inscricoes: Subscription[] = [];
  private timerOnChange?: any;
  // Em revisão, a exclusão pelo usuário deixa o cursor na linha excluída (vale só durante o lote de eventos).
  private cursorPosicionadoPelaExclusao = false;

  // Uuids já varridos pelo linker externo nesta sessão — libera a 1ª visita mesmo sem edição (ver detectarRemissoesAoSairDaLinha).
  // Opcional (não inicializado no campo) pois testes constroem EditorComponent via Object.create, sem passar pelo construtor.
  private uuidsJaDetectadosExternamente?: Set<number>;

  // Última detecção externa pedida por dispositivo; não concluída, o registro de remissões pode estar defasado. Opcional pelo mesmo motivo acima.
  private ultimaDeteccaoExterna?: Map<number, { texto: string; concluida: boolean }>;

  private _idSwitchRevisao = 'chk-em-revisao';
  private _idBadgeQuantidadeRevisao = 'badge-marca-alteracao';

  constructor() {
    super();
    this.tabIndex = -1;
  }

  createRenderRoot(): LitElement {
    return this;
  }

  async firstUpdated(): Promise<void> {
    this.inicializar(this.configEditor());
    this.querySelectorAll('.ql-bold, .ql-italic, .ql-script').forEach(tool => {
      tool.addEventListener('click', (event: any) => {
        event.stopImmediatePropagation();
      });
    });
  }

  stateChanged(state: any): void {
    // A abertura com revisões liga o modo sem evento próprio, por isso ele é lido a cada atualização (#1097).
    this._emRevisao = !!state.elementoReducer.emRevisao;
    if (!this.quill) {
      this.quillNaoInicializado(state);
      return;
    }
    this.quill!.undoEstruturaVazio = (state.elementoReducer.past ?? []).length === 0;
    this.quill!.redoEstruturaVazio = (state.elementoReducer.future ?? []).length === 0;

    if (state.elementoReducer.ui) {
      if (state.elementoReducer.ui.message) {
        //this.alertar(state.elementoReducer.ui.message.descricao);
        alertarInfo(state.elementoReducer.ui.message.descricao);
      } else if (state.elementoReducer.ui.events[0]?.stateType !== 'AtualizacaoAlertas') {
        this.processarStateEvents(state.elementoReducer.ui);
      }
    }
  }

  disconnectedCallback(): void {
    clearTimeout(this.timerIndicadoresComentario);
    this.inscricoes.forEach((i: Subscription) => i.cancel());
    this.destroiQuill();
    super.disconnectedCallback();
  }

  @property({ type: Boolean })
  exibirBotoesParaTratarTodas = false;

  @state() private _temSelecao = false;

  @state() private _emRevisao = false;

  // uuid2 dos dispositivos com comentário, informado pelo componente raiz.
  @property({ attribute: false }) uuid2DispositivosComentados: string[] = [];

  @state() private elementoSelecionadoAtual?: Elemento;
  private timerIndicadoresComentario?: ReturnType<typeof setTimeout>;

  // Cadeia de agrupadores do dispositivo no topo da área de texto (#1080).
  @state() private _cadeiaAgrupadores: ItemCadeiaAgrupador[] = [];
  @state() private _indicadorAgrupadorVisivel = false;
  private quadroIndicadorAgrupador?: number;
  private timerOcultarIndicadorAgrupador?: ReturnType<typeof setTimeout>;
  private observadorTamanhoEditor?: ResizeObserver;
  private fimInteracaoRolagem = 0;
  private ponteiroNaBarraDeRolagem = false;

  render(): TemplateResult {
    return html`
      <style>
        :host {
          --lx-eta-editor-height: 100%;
          --lx-eta-editor-overflow: display;
        }

        lexml-eta-proposicao-editor .ql-editor {
          white-space: normal;
        }

        #lx-eta-editor {
          overflow: var(--lx-eta-editor-overflow);
          display: block;
          height: var(--heightToolbar);
        }
        .sl-toast-stack sl-alert::part(base) {
          background-color: var(--sl-color-danger-100);
        }
        .checkBoxRevisao {
          padding: 3px 5px;
          margin: 5px 5px 5px 4px;
        }
        lexml-eta-proposicao-editor a.lexml-remissao-interna,
        lexml-eta-proposicao-editor a.lexml-remissao-externa {
          color: #0066cc;
          text-decoration: underline;
          cursor: pointer;
        }

        lexml-eta-proposicao-editor a.lexml-remissao-interna:hover,
        lexml-eta-proposicao-editor a.lexml-remissao-externa:hover {
          color: #004499;
          text-decoration: underline;
        }

        lexml-eta-proposicao-editor a.lexml-remissao-interna:visited,
        lexml-eta-proposicao-editor a.lexml-remissao-externa:visited {
          color: #660099;
        }

        lexml-eta-proposicao-editor a.lexml-remissao-invalida {
          color: #cc0000;
          text-decoration: line-through;
        }

        lexml-eta-proposicao-editor .lexml-remissao-destaque {
          background-color: #fff3cd !important;
          transition: background-color 0.3s ease;
        }

        lexml-eta-proposicao-editor .btn-remissao-interna,
        lexml-eta-proposicao-editor .btn-remover-remissao {
          background: none;
          border: none;
          padding: 4px 6px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        lexml-eta-proposicao-editor .btn-remissao-interna:hover,
        lexml-eta-proposicao-editor .btn-remover-remissao:hover {
          background-color: var(--sl-color-neutral-100);
          border-radius: 4px;
        }

        lexml-eta-proposicao-editor .btn-remissao-interna svg,
        lexml-eta-proposicao-editor .btn-remover-remissao svg {
          width: 16px;
          height: 16px;
        }

        lexml-eta-proposicao-editor .btn-remissao-interna:disabled,
        lexml-eta-proposicao-editor .btn-remover-remissao:disabled {
          opacity: 0.35;
        }

        lexml-eta-proposicao-editor .btn-remissao-interna:disabled:hover,
        lexml-eta-proposicao-editor .btn-remover-remissao:disabled:hover {
          background-color: transparent;
        }
      </style>
      <div id="lx-eta-box">
        <div id="lx-eta-barra-ferramenta">
          <button class="ql-bold" title="Negrito (Ctrl+b)"></button>
          <button class="ql-italic" title="Itálico (Ctrl+i)"></button>
          <button class="ql-script" value="sub" title="Subscrito"></button>
          <button class="ql-script" value="super" title="Sobrescrito"></button>
          <button type="button" class="ql-clean" title="Remover formatação">
            <svg class="" viewBox="0 0 18 18">
              <line class="ql-stroke" x1="5" x2="13" y1="3" y2="3"></line>
              <line class="ql-stroke" x1="6" x2="9.35" y1="12" y2="3"></line>
              <line class="ql-stroke" x1="11" x2="15" y1="11" y2="15"></line>
              <line class="ql-stroke" x1="15" x2="11" y1="11" y2="15"></line>
              <rect class="ql-fill" height="1" rx="0.5" ry="0.5" width="7" x="2" y="14"></rect>
            </svg>
          </button>

          <button @click=${this.onClickUndo} class="lx-eta-ql-button lx-eta-btn-desfazer" title="Desfazer (Ctrl+Z)">
            <svg class="icon-undo-redo" id="undo" viewBox="0 0 512 512">
              <path
                d="M488,256c0,123.4-100.5,223.9-223.9,223.9c-48.8,0-95.2-15.6-134.2-44.9c-14.1-10.6-17-30.7-6.4-44.8 c10.6-14.1,30.6-16.9,44.8-6.4c27.8,20.9,61,31.9,95.9,31.9c88.1,0,159.8-71.7,159.8-159.8S352.3,96.2,264.2,96.2 c-37.5,0-73.1,13.5-101.3,36.6L208,178c17,17,5,46.1-19.1,46.1H43.2c-10.6,0-19.2-8.6-19.2-19.2V59C24,35,53.1,23,70.1,40l47.6,47.6 c40.2-34.9,91.8-55.5,146.4-55.5C387.5,32.1,488,132.6,488,256z"
              />
            </svg>
          </button>
          <button @click=${this.onClickRedo} class="lx-eta-ql-button" title="Refazer (Ctrl+y)">
            <svg class="icon-undo-redo lx-eta-rebate-180-graus" id="redo" viewBox="0 0 512 512">
              <path
                d="M488,256c0,123.4-100.5,223.9-223.9,223.9c-48.8,0-95.2-15.6-134.2-44.9c-14.1-10.6-17-30.7-6.4-44.8 c10.6-14.1,30.6-16.9,44.8-6.4c27.8,20.9,61,31.9,95.9,31.9c88.1,0,159.8-71.7,159.8-159.8S352.3,96.2,264.2,96.2 c-37.5,0-73.1,13.5-101.3,36.6L208,178c17,17,5,46.1-19.1,46.1H43.2c-10.6,0-19.2-8.6-19.2-19.2V59C24,35,53.1,23,70.1,40l47.6,47.6 c40.2-34.9,91.8-55.5,146.4-55.5C387.5,32.1,488,132.6,488,256z"
              />
            </svg>
          </button>

          <button type="button" class="btn-remissao-interna" title="Adicionar remissão" ?disabled=${!this._temSelecao} @click=${this.abrirDialogoRemissao}>
            ${unsafeHTML(iconeRemissaoInterna)}
          </button>

          <button
            type="button"
            class="button-comentario-articulacao"
            title=${this.getTituloBotaoComentario()}
            aria-label="Adicionar comentário"
            ?disabled=${!this.podeAdicionarComentario}
            @click=${this.abrirModalComentarioDispositivo}
          >
            ${unsafeHTML(iconeComentario)}
          </button>

          <span id="pos-select-paginacao"></span>

          <div class="grupo-navegacao-revisao">
            <button
              type="button"
              class="button-navegacao-marca"
              title="Ir para o próximo dispositivo revisado"
              ?disabled=${!this._emRevisao}
              @click=${(): void => this.navegarEntreElementosAlterados('proximo')}
            >
              <sl-icon name="arrow-down-circle"></sl-icon>
            </button>
            <button
              type="button"
              class="button-navegacao-marca"
              title="Ir para o dispositivo revisado anterior"
              ?disabled=${!this._emRevisao}
              @click=${(): void => this.navegarEntreElementosAlterados('anterior')}
            >
              <sl-icon name="arrow-up-circle"></sl-icon>
            </button>
            <lexml-eta-switch-revisao
              class="revisao-container"
              .nomeSwitch="${this._idSwitchRevisao}"
              .nomeBadgeQuantidadeRevisao="${this._idBadgeQuantidadeRevisao}"
              .contaRevisoesArticulacao=${true}
              modo="${this.modo}"
            >
            </lexml-eta-switch-revisao>
          </div>

          ${this.exibirBotoesParaTratarTodas ? this.renderBotoesParaTratarTodasRevisoes() : ''}

          <input type="button" @click=${this.artigoOndeCouber} class="${'ql-hidden'} btn--artigoOndeCouber" value="Propor artigo onde couber" title="Artigo onde couber"></input>
          <div class="mobile-buttons">
            <button type="button" class="mobile-button btn-comentarios" title="Comentários" @click=${this.abrirModalListaComentarios}>
              <sl-icon name="chat-left-text"></sl-icon>
              <span>Comentários</span>
            </button>
            <button class="mobile-button" title="Atalhos" @click=${this.showAtalhosModal}>
              <sl-icon name="keyboard"></sl-icon>
              <span>Atalhos</span>
            </button>
          </div>
        </div>
        <div class="lx-eta-area-texto">
          <div id="lx-eta-editor"></div>
          ${this.renderIndicadorAgrupador()}
        </div>
      </div>
      <div id="lx-eta-buffer"><p></p></div>
      <lexml-eta-atalhos-modal></lexml-eta-atalhos-modal>
      <lexml-eta-sufixos-modal></lexml-eta-sufixos-modal>
      <proposicao-dividida-modal></proposicao-dividida-modal>
    `;
  }

  // Fora do container do Quill (#lx-eta-editor), que é recriado a cada carga.
  private renderIndicadorAgrupador(): TemplateResult {
    const cadeia = this._cadeiaAgrupadores;
    const visivel = this._indicadorAgrupadorVisivel && cadeia.length > 0;
    return html`
      <div class="indicador-agrupador ${visivel ? 'indicador-agrupador--visivel' : ''}" aria-hidden=${visivel ? 'false' : 'true'}>
        ${unsafeHTML(iconeIndicadorAgrupador)}
        ${cadeia.map((item, i) => html`${i ? html`<span class="indicador-agrupador__separador">›</span>` : ''}<span class="indicador-agrupador__nivel">${item.rotulo}</span>`)}
      </div>
    `;
  }

  private renderBotoesParaTratarTodasRevisoes(): TemplateResult {
    return html`
      <sl-icon-button id="btnRejeitarTodasRevisoes" name="x" label="" title="Rejeitar Revisões" ?disabled=${true} @click=${(): void => this.rejeitarTodasRevisoes()}>
        Rejeitar Revisões
      </sl-icon-button>

      <sl-icon-button id="btnAceitarTodasRevisoes" name="check-lg" label="" title="Aceitar Revisões" ?disabled=${true} @click=${(): void => this.aceitarTodasRevisoes()}>
        Aceitar Revisões
      </sl-icon-button>
    `;
  }

  private showAtalhosModal(): void {
    this.atalhosModal.show();
  }

  private formatacaoAlterada(): void {
    const texto = document.getSelection()?.toString();
    if (texto) {
      this.agendarEmissaoEventoOnChange('toolbar');
    }
  }

  private onClickUndo(): void {
    this.quill.undo();
  }

  private onClickRedo(): void {
    this.quill.redo();
  }

  private artigoOndeCouber(): void {
    //rootStore.dispatch(validarArticulacaAction.execute());
  }

  private onSelectionChange: QuillSelectionChangeHandler = (range: QuillRange, oldRange: QuillRange, source: QuillSource): void => {
    if (range?.length === 0 && source === PrivateQuill.sources.USER) {
      this.ajustarLinkParaNorma();
    }
    this._temSelecao = (range?.length ?? 0) > 0;
    this.atualizarPopupRemissao();
  };

  private ajustarLinkParaNorma(): void {
    const linkTooltip = document.querySelector('a.ql-preview');
    const href = linkTooltip?.getAttribute('href');
    if (href?.startsWith('urn')) {
      const url = 'https://normas.leg.br/?urn=' + href;
      linkTooltip!.setAttribute('href', url);
      linkTooltip!.innerHTML = getNomeExtenso(href);
    }
  }

  private onBold(value: any): void {
    if (this.quill.keyboard.verificarOperacaoTecladoPermitida()) {
      this.quill.format('bold', value);
      this.formatacaoAlterada();
    }
  }

  private onItalic(value: any): void {
    if (this.quill.keyboard.verificarOperacaoTecladoPermitida()) {
      this.quill.format('italic', value);
      this.formatacaoAlterada();
    }
  }

  private onScript(value: any): void {
    if (this.quill.keyboard.verificarOperacaoTecladoPermitida()) {
      this.quill.format('script', value);
      this.formatacaoAlterada();
    }
  }

  private onOperacaoInvalida(): void {
    alertarInfo('Operação não permitida.');
  }

  private isDesmembramento(textoAnterior: string, textoLinhaAtual: string, textoNovaLinha: string): boolean {
    return (textoLinhaAtual + textoNovaLinha).localeCompare(textoAnterior) !== 0;
  }

  private adicionarElemento(range: QuillRange): void {
    const linha: EtaContainerTable = this.quill.linhaAtual;
    const blotConteudo: EtaBlotConteudo = linha.blotConteudo;

    const indexInicio: number = this.quill.inicioConteudoAtual ?? 0;
    const indexFim: number = indexInicio + blotConteudo.tamanho;
    // A pena não é desmembrada: Enter só vale com o cursor no fim do texto.
    if (linha.tipo === TipoDispositivo.pena.tipo && range.index !== indexFim) {
      return;
    }
    let textoLinha = '';
    let textoNovaLinha = '';
    let posicao: string | undefined = undefined;

    if (range.index === indexInicio) {
      // Cursor no início: novo dispositivo vazio criado ANTES, atual mantém conteúdo
      textoLinha = blotConteudo.html;
      textoNovaLinha = '';
      posicao = 'antes';
    } else if (range.index === indexFim) {
      textoLinha = blotConteudo.html;
      textoNovaLinha = '';
    } else {
      const tamanhoNovaLinha: number = indexFim - range.index;
      textoLinha = this.quill.getConteudoHtmlParteLinha(blotConteudo, 0, blotConteudo.tamanho - tamanhoNovaLinha);
      textoNovaLinha = this.quill.getConteudoHtmlParteLinha(blotConteudo, range.index - indexInicio, tamanhoNovaLinha);
    }
    const elemento: Elemento = this.criarElemento(linha.uuid, linha.uuid2, linha.lexmlId, linha.tipo, textoLinha, linha.numero, linha.hierarquia);

    if (this.isDesmembramento(blotConteudo.htmlAnt, textoLinha, textoNovaLinha)) {
      const elemento: Elemento = this.criarElemento(linha.uuid, linha.uuid2, linha.lexmlId, linha.tipo, textoLinha + textoNovaLinha, linha.numero, linha.hierarquia);
      rootStore.dispatch(atualizarTextoElementoAction.execute(elemento));
      rootStore.dispatch(adicionarRemissaoInternaAction.execute(elemento));

      // Enter nunca passava por detectarRemissoesAoSairDaLinha (só clique/seta) — remissão externa nunca era
      // detectada ao pressionar Enter para criar um novo dispositivo. Mesmo gatilho fire-and-forget do blur.
      if (linha.uuid !== undefined) {
        this.coordenarDeteccaoExterna(linha.uuid, stripHtml(textoLinha));
      }
    }

    this.cancelarTimerOnChangePendente();
    if (posicao === 'antes') {
      const actionAntes = this.getActionAdicionarAntes(linha.tipo);
      // Diferente do menu "antes", o Enter deixa o cursor no dispositivo que manteve o texto.
      rootStore.dispatch({ ...actionAntes.execute(elemento, textoNovaLinha), manterFocoNoAtual: true });
    } else {
      rootStore.dispatch({ ...adicionarElementoAction.execute(elemento, textoNovaLinha), aguardarDeteccaoExterna: this.isDeteccaoExternaPendente(linha.uuid) });
    }
  }

  private getActionAdicionarAntes(tipo: string): any {
    switch (tipo) {
      case 'Artigo':
        return adicionarArtigoAntes;
      case 'Paragrafo':
        return adicionarParagrafoAntes;
      case 'Inciso':
        return adicionarIncisoAntes;
      case 'Alinea':
        return adicionarAlineaAntes;
      case 'Item':
        return adicionarItemAntes;
      default:
        return adicionarElementoAction;
    }
  }

  private editarNotaAlteracao(elemento: Elemento): void {
    editarNotaAlteracaoDialog(elemento, this.quill, rootStore);
  }

  private editarTituloDispositivo(elemento: Elemento, itemMenu?: AtualizarTituloDispositivo): void {
    if (itemMenu === removerTituloDispositivoAction) {
      rootStore.dispatch(removerTituloDispositivoAction.execute(elemento));
      return;
    }
    const dispositivo = getDispositivoFromElemento(rootStore.getState().elementoReducer.articulacao, elemento, true);
    if (dispositivo) {
      editarTituloDispositivoDialog(elemento, nomeDispositivoComArtigo(dispositivo), this.quill, rootStore);
    }
  }

  // Com alguma pena no documento, a nova usa o rótulo da primeira; sem nenhuma, o usuário escolhe o rótulo.
  private adicionarPena(elemento: Elemento): void {
    const articulacao = rootStore.getState().elementoReducer.articulacao;
    if (articulacao && getDispositivoAndFilhosAsLista(articulacao).some(isPena)) {
      rootStore.dispatch(adicionarPenaAction.execute(elemento));
    } else {
      editarRotuloPenaDialog(elemento, this.quill, rootStore, true);
    }
  }

  private async renumerarElemento(): Promise<any> {
    const linha: EtaContainerTable = this.quill.linhaAtual;
    const elemento: Elemento = this.criarElemento(
      linha!.uuid ?? 0,
      linha!.uuid2 ?? '',
      linha.lexmlId,
      linha!.tipo ?? '',
      '',
      linha.numero,
      linha.hierarquia,
      linha.existeNaNormaAlterada
    );

    if (!podeRenumerar(rootStore.getState().elementoReducer.articulacao, elemento)) {
      alertarInfo('Nessa situação, não é possível renumerar o dispositivo');
      return;
    }

    const dialogElem = document.createElement('sl-dialog');
    document.body.appendChild(dialogElem);

    dialogElem.label = 'Informar numeração';
    dialogElem.addEventListener('sl-request-close', (event: any) => {
      if (event.detail.source === 'overlay') {
        event.preventDefault();
      }
    });

    const getMsgPlaceholder = (tipo: string): string => {
      const tp = tipo.toLowerCase();
      const descricao = TipoDispositivo[tp].descricao?.toLowerCase();
      if (!tp) {
        return '';
      } else if (['artigo', 'paragrafo', 'item'].includes(tp)) {
        return 'Digite o número do ' + descricao + '. Ex: 5, 6-A' + (tp === 'paragrafo' ? ', único' : '');
      } else if (tp === 'alinea') {
        return 'Digite a letra da ' + descricao + '. Ex: b, c-A';
      } else {
        const genero = ['parte', 'secao', 'subsecao'].includes(tp) ? 'a' : 'o';
        return `Digite o número romano d${genero} ${descricao}. Ex: II, III-A'`;
      }
    };

    const content = document.createRange().createContextualFragment(`
      <div class="input-validation-required">
        <sl-input type="text" help-text="${getMsgPlaceholder(elemento.tipo ?? '')}" label="Numeração do dispositivo:" clearable></sl-input>
        <br/>
      </div>
      <br/>
      <sl-alert variant="warning" closable class="alert-closable">
        <sl-icon slot="icon" name="exclamation-triangle"></sl-icon>
        <div class="erro"></div>
      </sl-alert>
      <sl-button slot="footer" variant="default">Cancelar</sl-button>
      <sl-button slot="footer" variant="primary">Ok</sl-button>
    `);

    const input = <SlInput>content.querySelector('sl-input');
    const rotuloAtual = `${rotuloParaEdicao(linha.blotRotulo!.rotulo)}`;
    input.value = rotuloAtual;

    const botoes = content.querySelectorAll('sl-button');
    const cancelar = botoes[0];
    const ok = botoes[1];

    const erro = <HTMLDivElement>content.querySelector('.erro');
    const alerta = content.querySelector('sl-alert');

    ok.onclick = (): void => {
      this.quill.focus();
      dialogElem?.hide();
      dialogElem?.remove();

      if (input.value?.trim().toLowerCase() !== rotuloAtual?.toLowerCase()) {
        rootStore.dispatch(renumerarElementoAction.execute(elemento, input.value.trim()));
      }
    };

    cancelar.onclick = (): void => {
      this.quill.focus();
      dialogElem?.hide();
      dialogElem?.remove();
    };

    const validar = (): string => {
      const numeracao = input.value;
      if (/^\s*$/.test(numeracao)) {
        return 'A numeração não pode ser vazia.';
      }
      return '';
    };

    const validarInput = (evt: any): void => {
      let msgErro = validar();
      if (!msgErro && elemento.tipo && !isNumeracaoValidaPorTipo(input.value, elemento.tipo)) {
        msgErro = 'Numeração inválida.';
      }
      erro.innerText = msgErro;
      msgErro ? alerta?.show() : alerta?.hide();
      ok.disabled = Boolean(msgErro);
      if (!ok.disabled) {
        if (evt.key === 'Enter') {
          ok.click();
        }
      }
    };

    const aplicarMascaraNumeroArtigo = () => {
      if (elemento.tipo !== 'Artigo') return;

      let valor = input.value;

      // Garante que as letras após o hífen sejam maiúsculas
      const partes = valor.split('-');

      // Formata os números com pontos (ex.: 1111 -> 1.111) e Remove caracteres inválidos
      partes[0] = formatarMilhares(partes[0].replace(/[^0-9]/g, ''));

      if (partes.length > 1) {
        partes[1] = partes[1].toUpperCase(); // Converte letras para maiúsculas
        valor = partes.join('-');
      } else {
        valor = partes[0];
      }

      input.value = valor;
    };

    input.addEventListener('input', aplicarMascaraNumeroArtigo);
    input.addEventListener('keyup', validarInput);
    input.addEventListener('sl-clear', validarInput);

    dialogElem.appendChild(content);
    dialogElem?.show();
    ok.disabled = Boolean(validar());
    setTimeout(() => (input as SlInput).focus(), 0);
  }

  private toggleExistencia(): void {
    const linha: EtaContainerTable = this.quill.linhaAtual;
    const elemento: Elemento = this.criarElemento(
      linha!.uuid ?? 0,
      linha!.uuid2 ?? '',
      linha.lexmlId,
      linha!.tipo ?? '',
      '',
      linha.numero,
      linha.hierarquia,
      linha.existeNaNormaAlterada
    );
    this.toggleExistenciaElemento(elemento);
  }

  private adicionarAgrupadorArtigo(elemento: Elemento): void {
    adicionarAgrupadorArtigoDialog(elemento, this.quill, rootStore);
  }

  private toggleExistenciaElemento(elemento: Elemento): void {
    const action = elemento.existeNaNormaAlterada ? considerarElementoNovoNaNorma : considerarElementoExistenteNaNorma;
    rootStore.dispatch(action.execute(elemento));
  }

  private removerElementoSemTexto(key: string): void {
    const linha: EtaContainerTable = this.quill.linhaAtual;
    const elemento: Elemento = this.criarElemento(linha!.uuid ?? 0, linha!.uuid2, linha.lexmlId, linha!.tipo ?? '', '', linha.numero, linha.hierarquia);
    rootStore.dispatch(removerElementoSemTextoAction.execute(elemento, key));
  }

  private removerElemento(): void {
    const linha: EtaContainerTable = this.quill.linhaAtual;
    const elementoLinhaAnterior = this.quill.linhaAtual.prev?.elemento;
    const elemento: Elemento = this.criarElemento(linha!.uuid ?? 0, linha!.uuid2, linha.lexmlId, linha!.tipo ?? '', '', linha.numero, linha.hierarquia);
    rootStore.dispatch(removerElementoAction.execute(elemento, elementoLinhaAnterior));
  }

  private moverElemento(ev: KeyboardEvent): void {
    const linha: EtaContainerTable = this.quill.linhaAtual;
    if (linha) {
      const blotConteudo: EtaBlotConteudo = linha.blotConteudo;
      const textoLinha = blotConteudo.html;

      const elemento: Elemento = this.criarElemento(linha.uuid, linha.uuid2, linha.lexmlId, linha.tipo, textoLinha, linha.numero, linha.hierarquia);

      this.cancelarTimerOnChangePendente();
      if (ev.key === 'ArrowUp') {
        rootStore.dispatch(moverElementoAcimaAction.execute(elemento));
      } else if (ev.key === 'ArrowDown') {
        rootStore.dispatch(moverElementoAbaixoAction.execute(elemento));
      }
    }
  }

  private transformarElemento(ev: KeyboardEvent): void {
    const linha: EtaContainerTable = this.quill.linhaAtual;
    const blotConteudo: EtaBlotConteudo = linha.blotConteudo ?? '';
    const textoLinha = blotConteudo.html;

    const elemento: Elemento = this.criarElemento(linha.uuid, linha.uuid2, linha.lexmlId, linha.tipo, textoLinha, linha.numero, linha.hierarquia);

    this.cancelarTimerOnChangePendente();
    if (ev.key.toLowerCase() === 'o') {
      rootStore.dispatch(transformarAction(elemento, TipoDispositivo.omissis.name!));
    } else if (Keyboard.keys.TAB) {
      rootStore.dispatch(ev.shiftKey ? shiftTabAction(elemento) : tabAction(elemento));
    }
  }

  private elementoSelecionado(uuid: number): void {
    if (!this._quill) return;
    const linha: EtaContainerTable = this.quill.linhaAtual;
    if (linha) {
      const elemento: Elemento = this.criarElemento(uuid, linha!.uuid2, linha.lexmlId, linha.tipo ?? '', '', linha.numero, linha.hierarquia);
      rootStore.dispatch(elementoSelecionadoAction.execute(elemento));
      this.quill.processandoMudancaLinha = false;
    }
  }

  private undoRedoEstrutura(tipo: string): void {
    //
    // TODO: Chamar action para undo ou redo - estrutura.
    //
    this.cancelarTimerOnChangePendente();
    if (tipo === 'undo') {
      rootStore.dispatch(UndoAction());
    } else {
      rootStore.dispatch(redoAction());
    }
  }

  private configurarSeletorPaginacao(): void {
    this.querySelector('#selectPaginaArticulacao')?.remove();

    const paginasArticulacao = rootStore.getState().elementoReducer.ui?.paginacao?.paginasArticulacao ?? [];

    if (paginasArticulacao.length <= 1) {
      return;
    } else {
      this.proposicaoDivididaDialog.show();
    }

    // Cria elemento select para escolher a página
    const select = document.createElement('select');
    select.id = 'selectPaginaArticulacao';
    select.className = 'paginacao-articulacao';
    select.innerHTML = '';

    // Evento a ser disparado ao selecionar uma página
    select.onchange = (evt: Event): void => evt && this.onPaginaArticulacaoSelecionada(parseInt((evt.target as HTMLSelectElement).value));

    // Adiciona opções de páginas
    paginasArticulacao.forEach((pagina, index) => {
      const option = document.createElement('option');
      option.value = (index + 1).toString();
      option.text = pagina.descricao;
      select.add(option);
    });

    // Adiciona select após elemento pos-select-paginacao
    this.querySelector('#pos-select-paginacao')?.insertAdjacentElement('afterend', select);
  }

  private onPaginaArticulacaoSelecionada(numPagina: number): void {
    rootStore.dispatch(selecionarPaginaArticulacaoAction(numPagina));
  }

  private carregarPaginaArticulacao(elementos: Elemento[] = [], paginacao: Paginacao): void {
    this.quill.setText('', 'api');
    this.carregarArticulacao(elementos ?? [], true, paginacao);

    // Marca a linha do primeiro dispositivo da página
    const uuidPrimeiroElementoDaPagina = paginacao?.paginaSelecionada?.dispositivos.find(d => d.tipo !== 'Articulacao')?.uuid;
    if (uuidPrimeiroElementoDaPagina) {
      const linha = this.quill.getLinha(uuidPrimeiroElementoDaPagina);
      linha && this.quill.marcarLinhaAtual(linha);
    }
  }

  private atualizarSeletorPaginacao(paginacao: Paginacao): void {
    const indexPaginaSelecionada = paginacao.paginaSelecionada ? paginacao.paginasArticulacao!.indexOf(paginacao.paginaSelecionada) : 0;
    const select = this.querySelector('#selectPaginaArticulacao') as HTMLSelectElement;
    select.selectedIndex = indexPaginaSelecionada;
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has('uuid2DispositivosComentados')) {
      this.atualizarIndicadoresComentario();
    }
  }

  private get uuid2sComentados(): Set<string> {
    return new Set(this.uuid2DispositivosComentados);
  }

  private isComentado(uuid2?: string): boolean {
    return !!uuid2 && this.uuid2sComentados.has(uuid2);
  }

  private isExcluidoEmRevisao(elemento: Elemento): boolean {
    return (elemento.revisao as RevisaoElemento | undefined)?.stateType === StateType.ElementoRemovido;
  }

  private get podeAdicionarComentario(): boolean {
    const elemento = this.elementoSelecionadoAtual;
    return (
      !!elemento?.lexmlId &&
      !!elemento.uuid2 &&
      elemento.tipo !== 'Articulacao' &&
      elemento.tipo !== TipoDispositivo.omissis.tipo &&
      !this.isExcluidoEmRevisao(elemento) &&
      !this.isComentado(elemento.uuid2)
    );
  }

  private getTituloBotaoComentario(): string {
    if (this.podeAdicionarComentario) {
      return 'Adicionar comentário';
    }
    return this.isComentado(this.elementoSelecionadoAtual?.uuid2) ? 'Este dispositivo já possui comentário' : 'Selecione um dispositivo para adicionar comentário';
  }

  private abrirModalComentarioDispositivo = (): void => {
    const elemento = this.elementoSelecionadoAtual;
    if (!this.podeAdicionarComentario || !elemento) {
      return;
    }
    this.emitir('abrir-modal-comentario-dispositivo', { elemento, uuid2Dispositivo: elemento.uuid2 });
  };

  private abrirModalListaComentarios = (): void => {
    this.emitir('abrir-modal-lista-comentarios', {});
  };

  private emitir(nome: string, detail: Record<string, unknown>): void {
    this.dispatchEvent(new CustomEvent(nome, { bubbles: true, composed: true, detail }));
  }

  private getLinhasArticulacao(): EtaContainerTable[] {
    const linhas: EtaContainerTable[] = [];
    for (let linha = this.quill?.getPrimeiraLinha(); linha; linha = linha.next) {
      linhas.push(linha);
    }
    return linhas;
  }

  // As linhas são recriadas por várias ações (transformar, rejeitar revisão, desfazer): o indicador é reaplicado em todas.
  private atualizarIndicadoresComentario(): void {
    if (!this._quill) {
      return;
    }
    this.getLinhasArticulacao().forEach(linha => this.atualizarIndicadorComentarioLinha(linha, this.isComentado(linha.uuid2)));
  }

  private atualizarIndicadorComentarioLinha(linha: EtaContainerTable, comComentario: boolean): void {
    if (!linha?.lexmlId || linha.tipo === 'Articulacao' || !linha.elemento) {
      return;
    }

    const botao = linha.containerRevisao?.blotBotaoComentario ?? linha.containerOpcoes?.blotBotaoComentario;
    if (!comComentario) {
      botao?.remove();
      linha.containerOpcoes?.vazio && linha.containerOpcoes.remove();
      return;
    }

    // Como no lexml-emenda: com revisão, logo depois do ícone de informações ("Ação: …"); sem revisão, depois do de diferenças.
    const containerFinal = linha.containerRevisao ?? linha.containerOpcoes;
    if (botao && botao.parent === containerFinal && !botao.next) {
      botao.atualizarElemento(linha.elemento);
      return;
    }
    botao?.remove();

    if (containerFinal) {
      new EtaBlotOpcoesComentario(linha.elemento).insertInto(containerFinal);
      linha.containerOpcoes?.vazio && linha.containerOpcoes.remove();
      return;
    }
    linha.children.head.insertBefore(EtaQuillUtil.criarContainerOpcoes(linha.elemento, false, true), linha.containerDireito.prev);
  }

  /** uuid2 das linhas exibidas, na ordem do texto (inclui os excluídos em revisão). */
  getUuid2sDasLinhas(): string[] {
    return this.getLinhasArticulacao().map(linha => linha.uuid2);
  }

  /** Posiciona o cursor no dispositivo pelo uuid2; devolve false se ele não estiver na página exibida. */
  posicionarCursorNoDispositivo(uuid2: string): boolean {
    const linha = this._quill ? this.quill.getLinhaByUuid2(uuid2) : undefined;
    if (!linha?.blotConteudo) {
      return false;
    }
    this.quill.desmarcarLinhaAtual(this.quill.linhaAtual);
    this.quill.atualizarLinhaCorrente(linha);
    this.elementoSelecionado(linha.uuid);
    try {
      this.quill.setSelection(this.quill.getIndex(linha.blotConteudo), 0, PrivateQuill.sources.SILENT);
    } catch (error) {
      // Mantém só a marcação da linha quando o índice não pode ser aplicado.
    }
    (linha.domNode as HTMLElement).scrollIntoView?.({ block: 'center' });
    return true;
  }

  private agendarAtualizacaoIndicadorAgrupador = (): void => {
    if (this.quadroIndicadorAgrupador !== undefined) return;
    this.quadroIndicadorAgrupador = requestAnimationFrame(() => {
      this.quadroIndicadorAgrupador = undefined;
      this.atualizarIndicadorAgrupador();
    });
  };

  private atualizarIndicadorAgrupador(): void {
    const cadeia = this.getCadeiaAgrupadoresDoTopo().map(a => ({ uuid2: a.uuid2!, rotulo: (a.rotulo ?? '').trim() }));
    const chave = (c: ItemCadeiaAgrupador[]): string => c.map(item => `${item.uuid2}|${item.rotulo}`).join('\n');
    if (chave(cadeia) !== chave(this._cadeiaAgrupadores)) {
      this._cadeiaAgrupadores = cadeia;
    }
  }

  // Primeira linha cuja base passa do topo do .ql-editor; excluída em revisão (sem dispositivo) cede à anterior.
  private getCadeiaAgrupadoresDoTopo(): Dispositivo[] {
    const articulacao = rootStore.getState().elementoReducer.articulacao;
    if (!this._quill || !articulacao) return [];
    const topo = this.quill.root.getBoundingClientRect().top + 1;
    let linha: EtaContainerTable | undefined = this.quill.getPrimeiraLinha();
    while (linha && (linha.domNode as HTMLElement).getBoundingClientRect().bottom <= topo) {
      linha = linha.next as EtaContainerTable | undefined;
    }
    for (; linha; linha = linha.prev as EtaContainerTable | undefined) {
      try {
        const dispositivo = getDispositivoFromElemento(articulacao, linha.elemento);
        if (dispositivo) return getCadeiaAgrupadores(dispositivo);
      } catch (error) {
        // Linha sem dispositivo correspondente: tenta a anterior.
      }
    }
    return [];
  }

  // Só a rolagem do usuário exibe o indicador; a feita por código (carga, cursor levado a um dispositivo) não.
  private onRolagemTexto = (): void => {
    this.agendarAtualizacaoIndicadorAgrupador();
    if (this.ponteiroNaBarraDeRolagem || performance.now() <= this.fimInteracaoRolagem) {
      this._indicadorAgrupadorVisivel = true;
      clearTimeout(this.timerOcultarIndicadorAgrupador);
      this.timerOcultarIndicadorAgrupador = setTimeout(() => (this._indicadorAgrupadorVisivel = false), TEMPO_INDICADOR_AGRUPADOR_MS);
    }
  };

  private registrarInteracaoDeRolagem = (ev: Event): void => {
    if (ev instanceof KeyboardEvent && !TECLAS_DE_ROLAGEM.has(ev.key)) return;
    this.fimInteracaoRolagem = performance.now() + MARGEM_INTERACAO_ROLAGEM_MS;
  };

  // Na barra de rolagem o alvo é o próprio .ql-editor; o clique no texto cai num filho.
  private onPointerdownTexto = (ev: Event): void => {
    if (ev.target !== this.quill.root) return;
    this.ponteiroNaBarraDeRolagem = true;
    window.addEventListener('pointerup', this.onPointerupJanela, { once: true });
  };

  private onPointerupJanela = (): void => {
    this.ponteiroNaBarraDeRolagem = false;
  };

  private ocultarIndicadorAgrupador(): void {
    clearTimeout(this.timerOcultarIndicadorAgrupador);
    this._indicadorAgrupadorVisivel = false;
  }

  private configurarListenersIndicadorAgrupador(adicionar: boolean): void {
    const root = this.quill.root;
    const passivo = { passive: true };
    if (adicionar) {
      root.addEventListener('scroll', this.onRolagemTexto, passivo);
      root.addEventListener('wheel', this.registrarInteracaoDeRolagem, passivo);
      root.addEventListener('touchmove', this.registrarInteracaoDeRolagem, passivo);
      root.addEventListener('keydown', this.registrarInteracaoDeRolagem);
      root.addEventListener('pointerdown', this.onPointerdownTexto);
    } else {
      root.removeEventListener('scroll', this.onRolagemTexto);
      root.removeEventListener('wheel', this.registrarInteracaoDeRolagem);
      root.removeEventListener('touchmove', this.registrarInteracaoDeRolagem);
      root.removeEventListener('keydown', this.registrarInteracaoDeRolagem);
      root.removeEventListener('pointerdown', this.onPointerdownTexto);
    }
  }

  private processarStateEvents(ui: any): void {
    const events: StateEvent[] = ui.events;
    this.cursorPosicionadoPelaExclusao = false;
    const ultimoEventoElementoSelecionado = events.filter((ev: StateEvent) => ev.stateType === StateType.ElementoSelecionado).slice(-1)[0];
    // Transformações (TAB) preservam o UUID, gerando inclusão e remoção no mesmo lote.
    // Ignora a remoção no DOM para não apagar a linha recém-atualizada, mas o UUID segue no evento para o undo/redo.
    const uuidsIncluidosNoLote = new Set(
      events.filter((ev: StateEvent) => ev.stateType === StateType.ElementoIncluido).flatMap((ev: StateEvent) => ev.elementos?.map(e => e.uuid) ?? [])
    );
    events?.forEach((event: StateEvent): void => {
      switch (event.stateType) {
        case StateType.PaginaArticulacaoSelecionada:
          this.carregarPaginaArticulacao(event.elementos, ui.paginacao);
          this.atualizarSeletorPaginacao(ui.paginacao);
          break;
        case StateType.DocumentoCarregado:
          this.destroiQuill();
          this.inicializar(this.configEditor());
          this.configurarSeletorPaginacao();
          this.carregarArticulacao(event.elementos ?? [], false, ui.paginacao);
          setTimeout(() => this.ativarRemissoesExternas(), 0);
          setTimeout(() => this.ativarRemissoesInternas(), 0);
          break;

        case StateType.InformarDadosAssistente:
          assistenteAlteracaoDialog(event.elementos![0], this.quill, rootStore, adicionarAlteracaoComAssistenteAction, this.lexmlEtaConfig.urlAutocomplete);
          break;

        case StateType.InformarNorma:
          informarNormaDialog(event.elementos![0], this.quill, rootStore, atualizarReferenciaElementoAction, this.lexmlEtaConfig.urlAutocomplete);
          break;

        case StateType.ElementoIncluido:
          this.inserirNovoElementoNoQuill(event.elementos![0], event.referencia as Elemento, true);
          this.inserirNovosElementosNoQuill(event, true);
          break;

        case StateType.ElementoModificado:
          this.atualizarQuill(event);
          this.atualizarOmissis(event);
          if (events[events.length - 1] === event) {
            this.marcarLinha(event);
          }
          break;

        case StateType.ElementoRemovido:
          this.removerLinhaQuill(event, uuidsIncluidosNoLote);
          break;

        case StateType.ElementoRenumerado:
          this.renumerarQuill(event);
          break;

        case StateType.ElementoValidado:
          this.atualizarMensagemQuill(event);
          break;

        case StateType.ElementoSelecionado:
          this.atualizarAtributos(event);
          if (ultimoEventoElementoSelecionado === event) {
            this.montarMenuContexto(event);
            this.elementoSelecionadoAtual = event.elementos?.[0];
            this.emitir('comentario-dispositivo-selecionado', { uuid2Dispositivo: this.elementoSelecionadoAtual?.uuid2 });
          }
          this.atualizarMensagemQuill(event);
          break;

        case StateType.ElementoMarcado: {
          // O ElementoMarcado de uma exclusão em revisão (primeiro filho do agrupador) desfaria o cursor já posicionado.
          const cursorPosicionadoPelaExclusao = this.cursorPosicionadoPelaExclusao;
          setTimeout(() => !cursorPosicionadoPelaExclusao && this.marcarLinha(event), 0);
          break;
        }

        case StateType.SituacaoElementoModificada: {
          const eventoSemLinhasARecriar = this.semLinhasARecriar(event, uuidsIncluidosNoLote);
          this.atualizarQuill(eventoSemLinhasARecriar);
          this.atualizarSituacao(eventoSemLinhasARecriar);
          this.atualizarAtributos(eventoSemLinhasARecriar);
          this.atualizarMensagemQuill(eventoSemLinhasARecriar);
          this.atualizarOmissis(eventoSemLinhasARecriar);
          break;
        }

        case StateType.RevisaoAtivada:
          this.checkedSwitchMarcaAlteracao();
          break;
        case StateType.RevisaoDesativada:
          this.checkedSwitchMarcaAlteracao();
          this.atualizarEstiloBotaoRevisao();
          break;
        case StateType.RevisaoAceita:
          this.processaRevisoesAceitas(events, event);
          break;
        case StateType.RevisaoAdicionalRejeitada:
          this.removerLinhaQuill(event);
          break;

        default:
          this.handleRemissaoEvent(event);
          break;
      }

      this.disabledParagrafoElementoRemovido(event);
      this.quill.limparHistory();
    });

    this.processarPosLoopEventos(events);
  }

  // Atualizar antes da inclusão uma linha de outro tipo que será recriada a retipa, e a inclusão passa a só atualizá-la sem reposicioná-la.
  private semLinhasARecriar(event: StateEvent, uuidsIncluidosNoLote: Set<number | undefined>): StateEvent {
    const elementos = event.elementos?.filter(e => !(uuidsIncluidosNoLote.has(e.uuid) && this.quill.getLinha(e.uuid ?? 0) && this.quill.getLinha(e.uuid ?? 0)!.tipo !== e.tipo));
    return { ...event, elementos };
  }

  private handleRemissaoEvent(event: StateEvent): void {
    switch (event.stateType) {
      case StateType.RemissaoRedirecionar:
        this.redirecionarParaDispositivoRemissao(event);
        break;
      case StateType.AtualizaRemissaoInterna:
        this.renderizarRemissoesDoState(event);
        break;
      case StateType.RemissaoInvalidada:
        this.marcarRemissoesComoInvalidas(event);
        break;
      case StateType.RemissaoRestaurada:
        this.restaurarRemissoes(event);
        break;
    }
  }

  private processarPosLoopEventos(events: StateEvent[]): void {
    this.indicadorMarcaRevisao(events);
    this.indicadorTextoModificado(events);
    if (this.uuid2DispositivosComentados.length) {
      this.atualizarIndicadoresComentario();
      // Os contêineres de revisão e de diferenças podem ser criados depois deste ponto; a segunda passada reposiciona o comentário.
      clearTimeout(this.timerIndicadoresComentario);
      this.timerIndicadoresComentario = setTimeout(() => this.atualizarIndicadoresComentario(), 0);
    }
    this.atualizarStatusBotoesRevisao();
    this.agendarAtualizacaoIndicadorAgrupador();

    // Os eventos que estão no array abaixo devem emitir um custom event "ontextchange"
    const eventosQueDevemEmitirTextChange = [StateType.ElementoModificado, StateType.ElementoIncluido, StateType.ElementoRemovido, StateType.ElementoRenumerado];

    const eventosFiltrados = events?.filter(ev => eventosQueDevemEmitirTextChange.includes(ev.stateType)).map(ev => ev.stateType);

    if (eventosFiltrados?.length) {
      this.eventosOnChange.push(...eventosFiltrados);
      this.agendarEmissaoEventoOnChange('stateEvents', eventosFiltrados);
    }
  }

  private processaRevisoesAceitas(events: StateEvent[], event: StateEvent): void {
    if (this.isAceitandoRevisoesDeExclusao(event)) {
      this.removerLinhaQuill(event);
    } else {
      this.atualizarAtributos(event);
      if (events[events.length - 1] === event) {
        this.montarMenuContexto(event);
      }
      this.atualizarMensagemQuill(event);
    }
  }

  private isAceitandoRevisoesDeExclusao(event: StateEvent): boolean {
    return event.elementos?.some(e => (this.quill.getLinha(e.uuid!)?.elemento.revisao as RevisaoElemento)?.stateType === StateType.ElementoRemovido) ?? false;
  }

  private existeReinclusaoDoElemento(elementosIncluidos: Elemento[], elemento: Elemento): boolean {
    return elementosIncluidos.some(elementoIncluido => elementoIncluido.uuid === elemento.uuid);
  }

  private marcarLinha(event: StateEvent): void {
    try {
      this.quill.desmarcarLinhaAtual(this.quill.linhaAtual);
      const elemento = event.elementos![0];
      const linha = this.quill.getLinha(elemento.uuid!)!;
      this.quill.atualizarLinhaCorrente(linha);
      this.elementoSelecionado(linha.uuid);
      const index = this.quill.getIndex(linha.blotConteudo);
      try {
        this.quill.setIndex(index, PrivateQuill.sources.SILENT);
        // eslint-disable-next-line no-empty
      } catch (error) {}
      if (event.moverParaFimLinha) {
        setTimeout(() => {
          const posicao = this.quill.getSelection()!.index + this.quill.linhaAtual.blotConteudo.html.length;
          this.quill.setSelection(posicao, 0, PrivateQuill.sources.USER);
        }, 0);
      }
    } catch (error) {
      // linha, provavelmente, foi removida do Quill
    }
  }

  private processarEscolhaMenu(itemMenu: any): void {
    if (itemMenu === renumerarElementoAction) {
      this.renumerarElemento();
    } else if (itemMenu === atualizarNotaAlteracaoAction) {
      this.editarNotaAlteracao(this.quill.linhaAtual.elemento);
    } else if (itemMenu instanceof AtualizarTituloDispositivo) {
      this.editarTituloDispositivo(this.quill.linhaAtual.elemento, itemMenu);
    } else if (itemMenu instanceof AdicionarPena) {
      this.adicionarPena(this.quill.linhaAtual.elemento);
    } else if (itemMenu instanceof AlterarRotuloPena) {
      editarRotuloPenaDialog(this.quill.linhaAtual.elemento, this.quill, rootStore);
    } else if (itemMenu instanceof AdicionarAgrupadorArtigo) {
      this.adicionarAgrupadorArtigo(this.quill.linhaAtual.elemento);
    } else if (itemMenu === removerElementoAction) {
      const linha: EtaContainerTable = this.quill.linhaAtual;
      const elemento: Elemento = this.criarElemento(linha!.uuid ?? 0, linha!.uuid2, linha.lexmlId, linha!.tipo ?? '', '', linha.numero, linha.hierarquia);
      elemento.conteudo!.texto = linha.blotConteudo.html ?? '';

      const elementoLinhaAnterior = this.quill.linhaAtual.prev?.elemento;
      rootStore.dispatch(itemMenu.execute(elemento, elementoLinhaAnterior));
    } else if (itemMenu === exibirDiferencaAction) {
      this.exibirDiferencas(this.quill.linhaAtual.elemento);
    } else {
      const linha: EtaContainerTable = this.quill.linhaAtual;
      const iniciaBloco = itemMenu === iniciarBlocoAlteracao;
      // A citação recém-digitada precisa passar pela detecção, como no Enter.
      if (iniciaBloco && !this.somenteFormatoMudouNaLinha(linha)) {
        this.flushEdicaoPendente();
      }
      const elemento: Elemento = this.criarElemento(linha!.uuid ?? 0, linha!.uuid2, linha.lexmlId, linha!.tipo ?? '', '', linha.numero, linha.hierarquia);
      elemento.conteudo!.texto = linha.blotConteudo.html ?? '';
      const action = itemMenu.execute(elemento);
      rootStore.dispatch(iniciaBloco ? { ...action, aguardarDeteccaoExterna: this.isDeteccaoExternaPendente(linha.uuid) } : action);
    }
  }

  private inserirNovoElementoNoQuill(elemento: Elemento, referencia: Elemento, selecionarLinha?: boolean): void {
    const fnSelecionarNovaLinha = (linha: EtaContainerTable, linhaAtual: EtaContainerTable): void => {
      this.quill.desmarcarLinhaAtual(linhaAtual);
      this.quill.marcarLinhaAtual(linha);
      try {
        this.quill.setIndex(this.quill.getIndex(linha.blotConteudo), PrivateQuill.sources.SILENT);
      } catch (e) {
        // console.log(e);
      }
    };

    const linhaASerReinserida = this.quill.getLinha(elemento.uuid!);

    if (linhaASerReinserida && linhaASerReinserida.tipo === elemento.tipo) {
      linhaASerReinserida.atualizarElemento(elemento);
      selecionarLinha && fnSelecionarNovaLinha(linhaASerReinserida, this.quill.linhaAtual);
      return;
    }

    if (linhaASerReinserida) {
      // Recria o elemento do zero em transformações (TAB), pois atualizarElemento() não adapta as classes do container para o novo tipo.
      linhaASerReinserida.remove();
    }

    const linhaRef: EtaContainerTable | undefined = this.quill.getLinha(elemento.elementoAnteriorNaSequenciaDeLeitura?.uuid || referencia?.uuid || 0);

    if (linhaRef) {
      const novaLinha: EtaContainerTable = EtaQuillUtil.criarContainerLinha(elemento);

      if (linhaRef.next) {
        novaLinha.insertInto(this.quill.scroll, linhaRef.next);
      } else {
        novaLinha.insertInto(this.quill.scroll);
      }

      if (this.quill.linhaAtual?.blotConteudo?.html !== '' || novaLinha.blotConteudo.html === '' || elemento.tipo === 'Omissis') {
        selecionarLinha && !this.timerOnChange && fnSelecionarNovaLinha(novaLinha, this.quill.linhaAtual);
      } else {
        this.quill.linhaAtual?.blotConteudo && (this.quill.linhaAtual.blotConteudo.htmlAnt = this.quill.linhaAtual.blotConteudo.html);
      }

      novaLinha.existeNaNormaAlterada = elemento.existeNaNormaAlterada;
      novaLinha.setEstilo(elemento!);
    }
  }

  private inserirNovosElementosNoQuill(event: StateEvent, selecionarLinha?: boolean): void {
    const elementos: Elemento[] = event.elementos ?? [];

    for (let i = 1; i < elementos.length; i++) {
      this.inserirNovoElementoNoQuill(elementos[i], elementos[i - 1], selecionarLinha);
    }
  }

  private atualizarSituacao(event: StateEvent): void {
    const elementos: Elemento[] = event.elementos ?? [];
    let linha: EtaContainerTable | undefined;

    elementos.forEach((elemento: Elemento) => {
      linha = this.quill.getLinha(elemento.uuid ?? 0, ehParteInicial(elemento) ? undefined : linha);
      if (linha) {
        linha.setEstilo(elemento);
        linha.atualizarElemento(elemento);
      }
    });
  }

  private atualizarAtributos(event: StateEvent): void {
    const elementos: Elemento[] = event.elementos ?? [];
    let linha: EtaContainerTable | undefined;

    elementos.forEach((elemento: Elemento) => {
      linha = this.quill.getLinha(elemento.uuid ?? 0, ehParteInicial(elemento) ? undefined : linha);
      if (linha) {
        linha.atualizarElemento(elemento);
      }
    });
  }

  private atualizarOmissis(event: StateEvent): void {
    const elementos: Elemento[] = event.elementos ?? [];
    let linha: EtaContainerTable | undefined;

    elementos.forEach((elemento: Elemento) => {
      if (elemento.dispositivoAlteracao) {
        linha = this.quill.getLinha(elemento.uuid ?? 0, linha);
        if (linha && normalizaSeForOmissis(linha.blotConteudo?.html).indexOf(TEXTO_OMISSIS) >= 0) {
          linha.blotConteudo.html = EtaQuillUtil.montarSpanOmissisAsString();
        }
        if (elemento.conteudo?.texto !== linha?.blotConteudo.html) {
          const texto = normalizaSeForOmissis(elemento.conteudo?.texto ?? '');
          if (texto.indexOf(TEXTO_OMISSIS) >= 0) {
            linha?.domNode.classList.add('container_elemento--omissis');
          }
        }
      }
    });
  }

  private atualizarQuill(event: StateEvent): void {
    const elementos: Elemento[] = event.elementos ?? [];
    let linha: EtaContainerTable | undefined;

    elementos.map((elemento: Elemento) => {
      linha = this.quill.getLinha(elemento.uuid ?? 0, ehParteInicial(elemento) ? undefined : linha);
      if (linha) {
        let nivelAlerado = false;

        if (elemento.editavel !== linha.editavel) {
          linha.editavel = elemento.editavel;
        }

        if (elemento.rotulo !== linha.blotRotulo?.html) {
          linha.numero = elemento.numero ?? '';
          linha.blotRotulo?.format(EtaBlotRotulo.blotName, elemento.rotulo);
        }

        if (elemento.nivel !== linha.nivel) {
          linha.nivel = elemento.nivel;
          linha.format(EtaContainerTable.blotName, elemento);
          nivelAlerado = true;
        }

        if (elemento.agrupador !== linha.agrupador) {
          linha.agrupador = elemento.agrupador;
          linha.blotRotulo?.format(EtaBlotRotulo.formatoStyle, elemento);
          if (!nivelAlerado) {
            linha.format(EtaContainerTable.blotName, elemento);
          }
        }

        // Substituir o texto apenas quando precisa evita retorno do cursor para o início da linha.
        const novoTexto = elemento.conteudo?.texto ?? '';
        if (linha.blotConteudo.html !== novoTexto) {
          linha.blotConteudo.html = elemento.tipo === 'Omissis' ? EtaQuillUtil.montarSpanOmissisAsString() : novoTexto;
          this.redesenharRemissoesExternasDaLinha(elemento.uuid);
        }

        linha.setEstilo(elemento);

        linha.atualizarElemento(elemento);

        if (linha.children.length === 2) {
          linha.children.tail.remove();
        }

        const elementoComAvisos = this.comAvisoNormaAlterada(elemento);
        if (elementoComAvisos.mensagens && elementoComAvisos.mensagens.length > 0 && !this.elementoRemovidoEmRevisao(elemento)) {
          const avisoJaExiste = document.getElementById('onmodalsufixos');

          if (this.isMensagemSufixos(elementoComAvisos)) {
            if (avisoJaExiste === null) {
              EtaQuillUtil.criarContainerMensagens(elementoComAvisos).insertInto(linha);
            }
          } else {
            EtaQuillUtil.criarContainerMensagens(elementoComAvisos).insertInto(linha);
          }
        }
      }
    });
  }

  // O texto do estado não tem os links externos criados ao vivo: ao substituí-lo, o Quill os perde.
  private redesenharRemissoesExternasDaLinha(uuid?: number): void {
    const doArtigo = Object.values<RemissaoExternaValue>(rootStore.getState().elementoReducer.remissoesExternas ?? {}).filter(r => uuid !== undefined && r.sourceUuid === uuid);
    if (doArtigo.length === 0) return;
    this.quill.getModule('remissaoInterna')?.renderizarRemissoesExternasDoState(Object.fromEntries(doArtigo.map(r => [r.refId, r])));
  }

  private elementoRemovidoEmRevisao(elemento: Elemento): boolean {
    if (elemento.revisao && (elemento.revisao as RevisaoElemento).stateType === StateType.ElementoRemovido) {
      return true;
    }
    return false;
  }

  private removerLinhaQuill(event: StateEvent, uuidsParaIgnorar?: Set<number | undefined>): void {
    const elementos: Elemento[] = event.elementos ?? [];
    let linha: EtaContainerTable | undefined;
    let linhaExcluidaMantida: EtaContainerTable | undefined;
    const linhaSeguinte = event.cursorNaLinhaSeguinte ? this.getLinhaDepoisDosElementos(elementos) : undefined;

    elementos.forEach((elemento: Elemento, index) => {
      // uuid reaproveitado por uma transformação de tipo (TAB/SHIFT_TAB) na mesma ação: a linha já
      // foi atualizada pelo handler de ElementoIncluido — remover agora apagaria essa atualização.
      if (uuidsParaIgnorar?.has(elemento.uuid)) return;

      linha = this.quill.getLinha(elemento.uuid ?? 0, linha) || this.quill.getLinha(elemento.uuid ?? 0);
      if (linha) {
        const isRevisaoDeExclusaoOuTransformacao =
          elemento.revisao && (isRevisaoDeExclusao(elemento.revisao as RevisaoElemento) || isRevisaoDeTransformacao(elemento.revisao as RevisaoElemento));

        if (elemento.revisao && (!linha.elemento.revisao || !isRevisaoDeExclusaoOuTransformacao)) {
          linha.atualizarElemento(elemento);
          index === 0 && this.montarMenuContexto(event);
          if (index === 0 && isRevisaoDeExclusao(elemento.revisao as RevisaoElemento)) {
            linhaExcluidaMantida = linha;
          }
        } else {
          linha.remove();
        }
      }
    });

    const range = this.quill.getSelection();
    let editavelSeguinte = linhaSeguinte;
    while (editavelSeguinte && !editavelSeguinte.editavel) editavelSeguinte = editavelSeguinte.next as EtaContainerTable | undefined;
    if (event.cursorNaLinhaSeguinte && linhaExcluidaMantida?.domNode.isConnected && range) {
      // Em revisão a linha excluída continua na tela, marcada: o foco permanece nela (#1105).
      this.cursorPosicionadoPelaExclusao = true;
      this.quill.setSelection(this.quill.getIndex(linhaExcluidaMantida.blotConteudo), 0, PrivateQuill.sources.SILENT);
      this.quill.desmarcarLinhaAtual(this.quill.linhaAtual);
      this.quill.marcarLinhaAtual(linhaExcluidaMantida);
    } else if (range && editavelSeguinte?.domNode.isConnected) {
      this.quill.setSelection(this.quill.getIndex(editavelSeguinte.blotConteudo), 0, PrivateQuill.sources.SILENT);
      this.quill.marcarLinhaAtual(editavelSeguinte);
    } else if (range) {
      let linhaCursor: EtaContainerTable = this.quill.getLine(range.index - 1)[0].linha;

      // Linha anterior não editável (preâmbulo, epígrafe) não recebe cursor: vai à próxima editável.
      let proximaEditavel: EtaContainerTable | undefined = linhaCursor;
      while (proximaEditavel && !proximaEditavel.editavel) proximaEditavel = proximaEditavel.next as EtaContainerTable | undefined;
      linhaCursor = proximaEditavel ?? linhaCursor;

      const index: number = this.quill.getIndex(linhaCursor.blotConteudo);

      this.quill.setSelection(index, 0, PrivateQuill.sources.SILENT);
      this.quill.marcarLinhaAtual(linhaCursor);
    }
  }

  // Primeira linha depois do excluído e dos descendentes, que vêm em sequência no lote; em revisão elas ficam na tela.
  private getLinhaDepoisDosElementos(elementos: Elemento[]): EtaContainerTable | undefined {
    const uuids = new Set(elementos.map(e => e.uuid));
    let linha: EtaContainerTable | undefined = this.quill.getLinha(elementos[0]?.uuid ?? 0);
    while (linha && uuids.has(linha.uuid)) linha = linha.next as EtaContainerTable | undefined;
    return linha;
  }

  private renumerarQuill(event: StateEvent): void {
    const elementos: Elemento[] = event.elementos ?? [];
    let linha: EtaContainerTable | undefined;

    elementos.map((elemento: Elemento) => {
      linha = this.quill.getLinha(elemento.uuid ?? 0, linha) || this.quill.getLinha(elemento.uuid ?? 0);
      if (linha) {
        linha.blotRotulo?.format(EtaBlotRotulo.blotName, elemento.rotulo);
      }
    });
  }

  private atualizarMensagemQuill(event: StateEvent): void {
    const elementos: Elemento[] = event.elementos ?? [];
    let linha: EtaContainerTable | undefined;

    elementos.map((elemento: Elemento) => {
      linha = this.quill.getLinha(elemento.uuid ?? 0, linha);

      if (linha) {
        // Corrige erro de multiplas instâncias da msg de erro
        const hadPanel = linha?.children.length === 2;
        if (hadPanel) {
          linha.children.tail.remove();
        }

        const elementoComAvisos = this.comAvisoNormaAlterada(elemento);
        if (elementoComAvisos.mensagens && elementoComAvisos.mensagens.length > 0 && !this.elementoRemovidoEmRevisao(elemento)) {
          const avisoJaExiste = document.getElementById('onmodalsufixos');

          if (this.isMensagemSufixos(elementoComAvisos)) {
            if (avisoJaExiste === null) {
              EtaQuillUtil.criarContainerMensagens(elementoComAvisos).insertInto(linha);
            }
          } else {
            EtaQuillUtil.criarContainerMensagens(elementoComAvisos).insertInto(linha);
          }
        }
      }
    });
  }

  // Aviso só da tela (ver design D2): trabalha sobre cópia, pois o elemento do evento faz parte do estado e do histórico.
  private comAvisoNormaAlterada(elemento: Elemento): Elemento {
    if (!elemento.norma || elemento.uuid === undefined) return elemento;

    // Desfazer a criação do bloco conserva a norma no artigo.
    if (!findDispositivoByUuid(rootStore.getState().elementoReducer.articulacao, elemento.uuid, true)?.hasAlteracao()) return elemento;

    const dom = this.quill.getLinha(elemento.uuid)?.blotConteudo?.domNode as HTMLElement | undefined;
    if (!dom) return elemento;

    const links = Array.from(dom.querySelectorAll<HTMLElement>('a.lexml-remissao-externa[data-urn]')).map(a => ({ refId: a.dataset.refId, urn: a.dataset.urn! }));
    const registro = Object.values<RemissaoExternaValue>(rootStore.getState().elementoReducer.remissoesExternas ?? {}).filter(r => r.sourceUuid === elemento.uuid);
    const aviso = avaliarNormaAlteradaDivergente(elemento.norma, reunirUrnsCitadas(links, registro, dom.textContent ?? ''));

    // O uuid evita depender da linha onde está o cursor quando o usuário clica em "Corrigir agora".
    return aviso ? ({ ...elemento, mensagens: [...(elemento.mensagens ?? []), { ...aviso, detalhe: { ...aviso.detalhe, uuid: elemento.uuid } }] } as Elemento) : elemento;
  }

  private isMensagemSufixos(elemento: Elemento): boolean | undefined {
    return elemento.mensagens && elemento.mensagens.length === 1 && elemento.mensagens[0].nomeEvento === 'onmodalsufixos';
  }

  private montarMenuContexto(event: StateEvent): void {
    try {
      const elemento: Elemento = event.elementos ? event.elementos[0] : new Elemento();
      const acoesMenu: ElementoAction[] = (elemento?.acoesPossiveis ?? []).filter((acao: ElementoAction) => isAcaoMenu(acao));

      if (acoesMenu.length > 0) {
        const blotMenu: EtaBlotMenu = new EtaBlotMenu();
        const blotMenuConteudo: EtaBlotMenuConteudo = new EtaBlotMenuConteudo(this.quill.linhaAtual.containerDireito.alinhamentoMenu);
        const callback: any = (itemMenu: string) => {
          this.processarEscolhaMenu(itemMenu);
          this.quill.focus();
        };

        new EtaBlotMenuBotao().insertInto(blotMenu);

        acoesMenu.forEach((acao: ElementoAction) => {
          new EtaBlotMenuItem(acao, callback).insertInto(blotMenuConteudo);
        });
        blotMenuConteudo.insertInto(blotMenu);

        this.quill.linhaAtual.blotInsideContainerDireito?.remove();
        blotMenu.insertInto(this.quill.linhaAtual.containerDireito);
      }
    } catch (error) {
      // console.error('Erro ao montar menu de contexto', error);
    }
  }

  private criarElemento(uuid: number, uuid2: string, lexmlId: string, tipo: string, html: string, numero: string, hierarquia: any, existeNaNormaAlterada?: boolean): Elemento {
    const elemento: Elemento = new Elemento();
    elemento.uuid = uuid;
    elemento.uuid2 = uuid2;
    elemento.lexmlId = lexmlId;
    elemento.tipo = tipo;
    elemento.numero = numero;
    elemento.conteudo = { texto: html };
    elemento.hierarquia = hierarquia;
    elemento.existeNaNormaAlterada = existeNaNormaAlterada;
    return elemento;
  }

  private inicializar(op: QuillOptions): void {
    const editorHtml: HTMLElement = this.getHtmlElement('lx-eta-editor');
    const bufferHtml: HTMLElement = this.getHtmlElement('lx-eta-buffer');

    this._quill = new EtaQuill(editorHtml, bufferHtml, op);
    this._remissaoPopup = criarPopup();
    document.body.appendChild(this._remissaoPopup);
    this.quill.on('selection-change', this.onSelectionChange);
    this.configurarListenersIndicadorAgrupador(true);
    // Cobre redimensionamento e o editor passar de oculto a visível (troca de aba).
    this.observadorTamanhoEditor = new ResizeObserver(this.agendarAtualizacaoIndicadorAgrupador);
    this.observadorTamanhoEditor.observe(this.quill.root);
    this.inscricoes.push(this.quill.keyboard.operacaoTecladoInvalida.subscribe(this.onOperacaoInvalida.bind(this)));
    this.inscricoes.push(this.quill.keyboard.adicionaElementoTeclaEnter.subscribe(this.adicionarElemento.bind(this)));
    this.inscricoes.push(this.quill.keyboard.moveElemento.subscribe(this.moverElemento.bind(this)));
    this.inscricoes.push(this.quill.keyboard.removeElemento.subscribe(this.removerElemento.bind(this)));
    this.inscricoes.push(this.quill.keyboard.removeElementoSemTexto.subscribe(this.removerElementoSemTexto.bind(this)));
    this.inscricoes.push(this.quill.keyboard.renumeraElemento.subscribe(this.renumerarElemento.bind(this)));
    this.inscricoes.push(this.quill.keyboard.transformaElemento.subscribe(this.transformarElemento.bind(this)));
    this.inscricoes.push(this.quill.keyboard.toggleExistencia.subscribe(this.toggleExistencia.bind(this)));
    this.inscricoes.push(this.quill.undoRedoEstrutura.subscribe(this.undoRedoEstrutura.bind(this)));
    this.inscricoes.push(this.quill.elementoSelecionado.subscribe(this.elementoSelecionado.bind(this)));

    this.inscricoes.push(
      this.quill.observableSelectionChange.subscribe((linhaAnterior: EtaContainerTable) => {
        const somenteFormatoMudou = this.somenteFormatoMudouNaLinha(linhaAnterior);
        this.atualizarTextoElemento(linhaAnterior);
        this.detectarRemissoesAoSairDaLinha(linhaAnterior, somenteFormatoMudou);
      })
    );
    this.inscricoes.push(this.quill.keyboard.onChange.subscribe(this.agendarEmissaoEventoOnChange.bind(this)));
    this.inscricoes.push(this.quill.clipboard.onChange.subscribe(this.agendarEmissaoEventoOnChange.bind(this)));
    this.inscricoes.push(onChangeColarDialog.subscribe(this.agendarEmissaoEventoOnChange.bind(this)));
    this.inscricoes.push(this.quill.clipboard.onPasteTextoArticulado.subscribe(this.onPasteTextoArticulado.bind(this)));

    editorHtml.addEventListener('rotulo', (event: any) => {
      event.stopImmediatePropagation();
      this.renumerarElemento();
    });

    editorHtml.addEventListener('titulo-dispositivo', (event: any) => {
      event.stopImmediatePropagation();
      this.editarTituloDispositivo(event.detail.elemento);
    });

    editorHtml.addEventListener('nota-alteracao', (event: any) => {
      event.stopImmediatePropagation();
      this.editarNotaAlteracao(event.detail.elemento);
    });

    editorHtml.addEventListener('toggle-existencia', (event: any) => {
      event.stopImmediatePropagation();
      this.toggleExistenciaElemento(event.detail.elemento);
    });

    editorHtml.addEventListener('mensagem', (event: any) => {
      event.stopImmediatePropagation();

      const linha: EtaContainerTable = this.quill.linhaAtual;

      if (linha) {
        if (AutoFix.RENUMERAR_DISPOSITIVO === event.detail?.mensagem?.descricao) {
          this.renumerarElemento();
        } else {
          const blotConteudo: EtaBlotConteudo = linha.blotConteudo;
          const elemento: Elemento = this.criarElemento(linha.uuid, linha.uuid2, linha.lexmlId, linha.tipo, blotConteudo.html, linha.numero, linha.hierarquia);
          rootStore.dispatch(autofixAction.execute(elemento, event.detail.mensagem));
        }
      }
    });

    editorHtml.addEventListener('aceitar-revisao', (event: any) => {
      event.stopImmediatePropagation();
      this.aceitarRevisao(event.detail.elemento);
    });

    editorHtml.addEventListener('rejeitar-revisao', (event: any) => {
      event.stopImmediatePropagation();
      this.rejeitarRevisao(event.detail.elemento);
    });

    editorHtml.addEventListener('exibir-diferencas', (event: any) => {
      event.stopImmediatePropagation();
      this.exibirDiferencas(event.detail.elemento);
    });

    editorHtml.addEventListener('exibir-comentario-dispositivo', (event: any) => {
      event.stopImmediatePropagation();
      const uuid2 = event.detail.elemento?.uuid2;
      if (uuid2) {
        this.posicionarCursorNoDispositivo(uuid2);
        this.emitir('comentario-dispositivo-selecionado', { uuid2Dispositivo: uuid2, abrirAbaComentarios: true });
      }
    });

    editorHtml.addEventListener('onmodalsufixos', (event: any) => {
      event.stopImmediatePropagation();
      this.exibirModalSufixos();
    });

    // Gatilho B (docs/PLANO_DETECCAO_BLUR.md §2.3/§4.3): foco saindo do editor inteiro.
    editorHtml.addEventListener('focusout', this.onFocusoutEditor.bind(this));

    this.configListenersEta();
  }

  // Compara contra blotConteudo, não editorHtml inteiro: EtaBlotMenu é irmão de blotConteudo, então clicar nele já tira o foco da área de texto.
  private onFocusoutEditor(event: FocusEvent): void {
    const linhaAtual = this.quill.linhaAtual;
    const conteudoAtivo = linhaAtual?.blotConteudo?.domNode;
    const novoFoco = event.relatedTarget as Node | null;

    const permaneceNoDispositivo = !!conteudoAtivo && !!novoFoco && conteudoAtivo.contains(novoFoco);
    if (!permaneceNoDispositivo) {
      setTimeout(() => this.flushEdicaoPendente(), 0);
    }
  }

  exibirModalSufixos(): void {
    if (this.sufixosModal !== null) {
      this.sufixosModal.show();
    }
  }

  exibirDiferencas(elemento: Elemento): void {
    exibirDiferencasDialog(montaTextoDiff(elemento, this.quill));
  }

  aceitarRevisao(elemento: Elemento): void {
    rootStore.dispatch(aceitarRevisaoAction.execute(elemento, undefined));
    this.alertaGlobalRevisao();
    this.setCursorCurrentLine();
  }

  setCursorCurrentLine(): void {
    this.quill.focus();
  }

  rejeitarRevisao(elemento: Elemento): void {
    rootStore.dispatch(rejeitarRevisaoAction.execute(elemento, undefined));
    this.setCursorCurrentLine();
  }

  aceitarTodasRevisoes(): void {
    rootStore.dispatch(aceitarRevisaoAction.execute(undefined as any, undefined));
  }

  rejeitarTodasRevisoes(): void {
    rootStore.dispatch(rejeitarRevisaoAction.execute(undefined as any, undefined));
  }

  private agendarEmissaoEventoOnChange(origemEvento: string, statesType: StateType[] = []): void {
    clearTimeout(this.timerOnChange);
    this.timerOnChange = setTimeout(() => this.emitirEventoOnChange(origemEvento, statesType), 1000);
  }

  private verificarSomenteFormatoMudou(linhaAtual: EtaContainerTable): boolean {
    // Compara texto plano contra htmlAnt — não contra o Redux: o Redux pode já ter sido sincronizado
    // pelo debounce de keystroke (Caminho C) sem que o usuário tenha saído da linha ainda. htmlAnt é
    // preservado nesse caminho especificamente (ver atualizarTextoElemento) para que esta comparação
    // continue refletindo "o texto mudou desde a última entrada nesta linha", não "desde a última
    // sincronização com o Redux". Qualquer outro caminho que sincroniza o Redux (omissis, undo/redo,
    // comandos de teste) passa pelos mesmos eventos que resetam htmlAnt normalmente — só o Caminho C
    // é uma exceção deliberada.
    const textoAnteriorPlano = stripHtml(linhaAtual.blotConteudo?.htmlAnt ?? '');
    const textoAtualPlano = stripHtml(linhaAtual.blotConteudo?.html ?? '');
    return textoAtualPlano === textoAnteriorPlano;
  }

  // Deve ser chamado ANTES de atualizarTextoElemento() — este muta o texto em state.articulacao, que é exatamente contra o que a comparação acima é feita.
  private somenteFormatoMudouNaLinha(linha: EtaContainerTable): boolean {
    if (!linha?.blotConteudo?.alterado) return true;

    return this.verificarSomenteFormatoMudou(linha);
  }

  // Evita que inserirNovoElementoNoQuill pule o reposicionamento síncrono do cursor
  // (guarda "!this.timerOnChange") quando um elemento é criado ou transformado logo após outra edição.
  private cancelarTimerOnChangePendente(): void {
    clearTimeout(this.timerOnChange);
    this.timerOnChange = undefined;
  }

  // preservarHtmlAnt: usado só pelo Caminho C (debounce de keystroke, emitirEventoOnChange). O dispatch
  // abaixo roda atualizarAtributos() como efeito colateral síncrono (via processarStateEvents), que
  // reseta blotConteudo.htmlAnt e apagaria o sinal "há uma mudança pendente de detecção de remissão"
  // antes que o Gatilho A/B/flush tenham a chance de lê-lo — restaurado logo em seguida quando este
  // parâmetro é true. Sem isso, se o debounce dispara antes do usuário sair da linha (comportamento
  // humano normal, não uma exceção), a remissão nunca é criada — ver docs/guias/
  // ROTEIRO_QA_REFACTOR_BLUR_E_ATUALIZACAO.md §1.1 (bug reportado em QA manual).
  private atualizarTextoElemento(linhaAtual: EtaContainerTable, preservarHtmlAnt = false): void {
    if (linhaAtual?.blotConteudo?.alterado) {
      const elemento: Elemento = this.criarElemento(
        linhaAtual.uuid,
        linhaAtual.uuid2,
        linhaAtual.lexmlId,
        linhaAtual.tipo,
        linhaAtual.blotConteudo?.html ?? '',
        linhaAtual.numero,
        linhaAtual.hierarquia
      );

      const htmlAntPreservado = linhaAtual.blotConteudo.htmlAnt;

      rootStore.dispatch(atualizarTextoElementoAction.execute(elemento));

      if (preservarHtmlAnt) {
        linhaAtual.blotConteudo.htmlAnt = htmlAntPreservado;
      }

      // Limpa inválidas removidas antes de re-detectar (cobre deleção por teclado)
      const remissaoModule = this.quill.getModule('remissaoInterna');
      if (remissaoModule && linhaAtual.uuid !== undefined) {
        rootStore.dispatch(removerRemissaoInvalidaAction(linhaAtual.uuid, remissaoModule.getRemissoes()));
      }
    }
  }

  // Aguarda o blur (evita links incompletos) e confia na flag pré-mutação `somenteFormatoMudou`, já que `atualizarTextoElemento()` zerou o estado do blot.
  private detectarRemissoesAoSairDaLinha(linhaAnterior: EtaContainerTable, somenteFormatoMudou: boolean): void {
    const uuid = linhaAnterior?.uuid;
    // Documento recém-aberto já chega com alterado=false (nunca foi editado) — sem isto, um dispositivo nunca
    // visitado nesta sessão nunca passaria pelo linker externo, que (ao contrário do interno) não tem bootstrap na abertura.
    const jaDetectadosExternamente = (this.uuidsJaDetectadosExternamente ??= new Set<number>());
    const primeiraVisitaExterna = uuid !== undefined && !jaDetectadosExternamente.has(uuid);

    if (!somenteFormatoMudou) {
      const elemento: Elemento = this.criarElemento(
        linhaAnterior.uuid,
        linhaAnterior.uuid2,
        linhaAnterior.lexmlId,
        linhaAnterior.tipo,
        linhaAnterior.blotConteudo?.html ?? '',
        linhaAnterior.numero,
        linhaAnterior.hierarquia
      );
      rootStore.dispatch(adicionarRemissaoInternaAction.execute(elemento));
    }

    // Fire-and-forget deliberado — não bloqueia getProjetoAtualizado() (API pública síncrona). Janela residual aceita: docs/planos/PLANO_INTEGRACAO_LEXML_LINKER_WASM.md §8.3.
    if (uuid !== undefined && (!somenteFormatoMudou || primeiraVisitaExterna)) {
      jaDetectadosExternamente.add(uuid);
      this.coordenarDeteccaoExterna(uuid, stripHtml(linhaAnterior.blotConteudo?.html ?? ''));
    }
  }

  // Descarta o resultado se o texto mudou desde a chamada — evita aplicar offsets obsoletos.
  private async coordenarDeteccaoExterna(sourceUuid: number, texto: string): Promise<void> {
    if (this.lexmlEtaConfig?.identificarRemissaoExterna === false) return;

    const deteccoes = (this.ultimaDeteccaoExterna ??= new Map());
    if (deteccoes.get(sourceUuid)?.texto !== texto) {
      deteccoes.set(sourceUuid, { texto, concluida: false });
    }
    const concluir = (): void => {
      const deteccao = deteccoes.get(sourceUuid);
      if (deteccao?.texto === texto) deteccao.concluida = true;
    };

    let matches: RemissaoExternaDetectada[] | null;
    try {
      matches = await lexmlLinkerClient.detectarRemissoesExternas(texto);
    } catch (erro) {
      concluir();
      throw erro;
    }
    // null: descartada por uma chamada mais nova, sem resultado para este texto.
    if (!matches) return;
    if (matches.length === 0) {
      concluir();
      return;
    }

    const articulacaoAtual = rootStore.getState().elementoReducer.articulacao;
    const dispositivoAtual = findDispositivoOuEmentaByUuid(articulacaoAtual, sourceUuid);
    if (!dispositivoAtual || stripHtml(dispositivoAtual.texto ?? '') !== texto) return;

    for (const match of matches) {
      rootStore.dispatch(
        adicionarRemissaoExternaAction(
          {
            refId: gerarRefId(),
            targetUrn: match.targetUrn,
            targetNomeNorma: '',
            targetFragmento: match.targetFragmento,
            textoRef: match.textoRef,
            sourceUuid,
            inicio: match.inicio,
            fim: match.fim,
          },
          matches.length
        )
      );
    }
    concluir();

    // Reconciliação (achado #4) ANTES de renderizar a externa. O reducer só atualiza o registry —
    // não remove do DOM um link interno já renderizado cujo refId saiu do registry — então também
    // é preciso remover explicitamente o blot obsoleto, senão formatText da externa (abaixo) aplica
    // sobre um range que ainda tem o falso positivo interno por baixo, e o Quill separa o resultado
    // em dois <a> adjacentes.
    const remissaoModule = this.quill.getModule('remissaoInterna');
    const refIdsAntigos = new Set((rootStore.getState().elementoReducer.remissoes?.[sourceUuid] ?? []).map((r: { refId: string }) => r.refId));

    const elementoReconciliacao = createElemento(dispositivoAtual, true);
    rootStore.dispatch(adicionarRemissaoInternaAction.execute(elementoReconciliacao));

    const refIdsNovos = new Set((rootStore.getState().elementoReducer.remissoes?.[sourceUuid] ?? []).map((r: { refId: string }) => r.refId));
    for (const refId of refIdsAntigos) {
      // 'silent': reconciliação automática, não ação do usuário — ver comentário em removerRemissaoPorId.
      if (!refIdsNovos.has(refId)) remissaoModule?.removerRemissaoPorId(refId as string, 'silent');
    }

    const remissoesExternas = rootStore.getState().elementoReducer.remissoesExternas ?? {};
    remissaoModule?.renderizarRemissoesExternasDoState(remissoesExternas);

    // O desenho do link não gera evento; revalida para o aviso de norma divergente usar o link já no DOM.
    const artigo = findDispositivoByUuid(rootStore.getState().elementoReducer.articulacao, sourceUuid, true);
    artigo?.alteracoes?.base && rootStore.dispatch(validarElementoAction.execute(createElemento(artigo, true)));
  }

  private isDeteccaoExternaPendente(uuid?: number): boolean {
    return uuid !== undefined && this.ultimaDeteccaoExterna?.get(uuid)?.concluida === false;
  }

  // Rede de segurança determinística (docs/PLANO_DETECCAO_BLUR.md §2.4/§4.4), chamada por getProjetoAtualizado() para garantir sincronismo mesmo sem sair da linha antes de salvar.
  public flushEdicaoPendente(): void {
    clearTimeout(this.timerOnChange);
    this.timerOnChange = null;

    const linha = this.quill?.linhaAtual;
    if (!linha) return;

    const somenteFormatoMudou = this.somenteFormatoMudouNaLinha(linha);
    this.atualizarTextoElemento(linha);
    this.detectarRemissoesAoSairDaLinha(linha, somenteFormatoMudou);
  }

  private alertaGlobalRevisao(): void {
    const id = 'alerta-global-revisao';
    const revisoesElementos = document.getElementsByClassName('blot__revisao');

    if (revisoesElementos.length > 0) {
      const alerta = {
        id: id,
        tipo: TipoMensagem.INFO,
        mensagem: 'Este documento contém marcas de revisão e não deve ser protocolado até que estas sejam removidas.',
        podeFechar: true,
      };
      rootStore.dispatch(adicionarAlerta(alerta));
    } else if (rootStore.getState().elementoReducer.ui?.alertas?.some(alerta => alerta.id === id)) {
      rootStore.dispatch(removerAlerta(id));
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private emitirEventoOnChange(origemEvento: string, statesType: StateType[] = []): void {
    this.atualizarTextoElemento(this.quill.linhaAtual, true);

    this.dispatchEvent(
      new CustomEvent('onchange', {
        bubbles: true,
        composed: true,
        detail: {
          origemEvento,
        },
      })
    );

    this.alertaGlobalRevisao();
    this.eventosOnChange = [];
    this.timerOnChange = null;
  }

  private carregamentoDasLinhas: Promise<void> = Promise.resolve();

  /** Resolve quando as linhas da articulação carregada mais recentemente já existem no Quill. */
  aguardarCarregamentoDasLinhas(): Promise<void> {
    return this.carregamentoDasLinhas;
  }

  private carregarArticulacao(elementos: Elemento[], isMudancaDePagina: boolean, paginacao?: Paginacao): void {
    let primeiraLinhaDaPagina: EtaContainerTable | undefined;
    let concluirCarregamento!: () => void;
    this.carregamentoDasLinhas = new Promise<void>(resolve => (concluirCarregamento = resolve));
    setTimeout(() => {
      if (!this.quill) return concluirCarregamento();
      try {
        this.quill.getLine(0)[0].remove();
        // Set em vez do array de ids: a busca acontece uma vez por elemento do documento inteiro.
        const idsDaPagina = new Set(paginacao?.paginaSelecionada?.ids);
        const carregarTodos = !paginacao?.paginaSelecionada || paginacao.paginasArticulacao?.length === 1;
        elementos.forEach((elemento: Elemento) => {
          if ((elemento.tipo === 'Articulacao' && !elemento.lexmlId) || carregarTodos || idsDaPagina.has(elemento.lexmlId!)) {
            const etaContainerTable = EtaQuillUtil.criarContainerLinha(elemento);
            etaContainerTable.insertInto(this.quill.scroll);
            etaContainerTable.setEstilo(elemento);

            elemento.tipo === TipoDispositivo.generico.tipo && rootStore.dispatch(validarElementoAction.execute(elemento));

            if (!primeiraLinhaDaPagina && elemento.lexmlId) {
              primeiraLinhaDaPagina = etaContainerTable;
            }
          }
        });
      } finally {
        concluirCarregamento();
      }
      this.atualizarIndicadoresComentario();
      this.ocultarIndicadorAgrupador();
      this.agendarAtualizacaoIndicadorAgrupador();
      !isMudancaDePagina && this.quill.limparHistory();
      if (elementos.length > 1) {
        setTimeout(() => {
          // Não força o cursor se o usuário já assumiu o controle nesse meio-tempo — setRange/setNativeRange do Quill
          // move o cursor físico independentemente do source (SILENT só suprime o evento), então sem esse guard o
          // foco automático ainda rouba o cursor de quem já está digitando (ver docs/analises/
          // ANALISE_CORRIDA_ASSENTAMENTO_NOVA_PROPOSICAO.md).
          if (!this.quill || !this.isConnected || this.quill.linhaAtual) return;

          // No carregamento inicial (não em troca de página), o cursor deve começar na ementa, não no 1º artigo.
          const elementoEmenta = !isMudancaDePagina ? elementos.find(elemento => elemento.tipo === 'Ementa') : undefined;
          const el = (elementoEmenta && this.quill.getLinha(elementoEmenta.uuid!)) || primeiraLinhaDaPagina || this.quill.getLinha(elementos[1].uuid!);
          if (el?.blotConteudo) {
            this.quill.setSelection(this.quill.getIndex(el?.blotConteudo), 0, PrivateQuill.sources.SILENT);
            this.quill.marcarLinhaAtual(el);
            this.focarQuillQuandoVisivel();
          }
        }, 0);
      }
      !isMudancaDePagina && rootStore.dispatch(validarArticulacaAction.execute());
    }, 0);
  }

  // No carregamento inicial, o container do editor pode ainda estar oculto (ex.: aba ainda não exibida
  // pelo componente pai), quando o quill.focus() é chamado o foco não "pega" (root.focus() é no-op em
  // elemento oculto). Reaplica o foco (preservando a seleção já definida) até o editor ficar visível.
  private focarQuillQuandoVisivel(tentativasRestantes = 30): void {
    if (!this.quill?.root?.isConnected) return;

    if (this.quill.root.offsetParent) {
      this.quill.focus();
    } else if (tentativasRestantes > 0) {
      setTimeout(() => this.focarQuillQuandoVisivel(tentativasRestantes - 1), 70);
    }
  }

  private configEditor(): QuillOptions {
    return {
      formats: ['bold', 'italic', 'link', 'script', 'EtaBlotConteudoOmissis', 'remissao-interna', 'remissao-externa'],
      modules: {
        toolbar: {
          container: '#lx-eta-barra-ferramenta',
          handlers: {
            bold: this.onBold.bind(this),
            italic: this.onItalic.bind(this),
            script: this.onScript.bind(this),
          },
        },
        history: {
          delay: 0,
          maxStack: 500,
          userOnly: true,
        },
        remissaoInterna: true,
      },
      theme: 'snow',
    };
  }

  private async confirmar(mensagem: string, botoes: string[], callback: any): Promise<void> {
    let choice = '';
    const dialog = document.createElement('sl-dialog');
    dialog.label = 'Confirmação';
    const botoesHtml = `
      <sl-button slot="footer" variant="default">Não</sl-button>
      <sl-button slot="footer" variant="primary">Sim</sl-button>
    `;
    dialog.innerHTML = mensagem + botoesHtml;
    document.body.appendChild(dialog);
    await dialog.show();
    const botoesDialog = dialog.querySelectorAll('sl-button');
    const nao = botoesDialog[0] as SlButton;
    const sim = botoesDialog[1] as SlButton;
    sim.focus();

    nao.onclick = (): void => {
      choice = 'Não';
      dialog?.hide();
      dialog?.remove();
    };

    sim.onclick = (): void => {
      choice = 'Sim';
      dialog?.hide();
      dialog?.remove();
    };

    dialog.addEventListener('sl-request-close', (event: any) => {
      if (event.detail.source === 'overlay') {
        event.preventDefault();
      }
    });

    dialog.addEventListener('sl-hide', (event: any) => {
      event.detail.closeResult = choice;
      callback(event);
    });
  }
  private quillNaoInicializado(state: any): void {
    let elementos: Elemento[] = [];
    const verificarQuillInicializado: any = (elementos: Elemento[]): void => {
      setTimeout(() => {
        if (!this.quill) {
          verificarQuillInicializado(elementos);
        } else if (elementos.length > 0) {
          this.configurarSeletorPaginacao();
          this.carregarArticulacao(elementos, false, state.elementoReducer.ui?.paginacao);
        }
      }, 70);
    };

    if (state.elementoReducer.ui) {
      const event: StateEvent | undefined = state.elementoReducer.ui.events.find((event: StateEvent): boolean => event.stateType === StateType.DocumentoCarregado);
      elementos = event?.elementos ?? [];
    }
    verificarQuillInicializado(elementos);
  }

  private getHtmlElement(id: string): HTMLElement {
    return this.querySelector(`#${id}`) as HTMLElement;
  }

  private destroiQuill(): void {
    this.removeListenersEta();

    if (this._remissaoPopup) {
      this._remissaoPopup.remove();
      this._remissaoPopup = undefined;
      this._popupRefIdAtual = undefined;
    }

    this.getHtmlElement('lx-eta-editor')!.innerHTML = '';
    this.getHtmlElement('lx-eta-buffer')!.innerHTML = '';
    if (this.quill) {
      this.quill.off('selection-change', this.onSelectionChange);
      this.configurarListenersIndicadorAgrupador(false);
      this.quill.destroi();
    }
    this.observadorTamanhoEditor?.disconnect();
    this.observadorTamanhoEditor = undefined;
    if (this.quadroIndicadorAgrupador !== undefined) {
      cancelAnimationFrame(this.quadroIndicadorAgrupador);
      this.quadroIndicadorAgrupador = undefined;
    }
    this.ocultarIndicadorAgrupador();
    window.removeEventListener('pointerup', this.onPointerupJanela);
    this.ponteiroNaBarraDeRolagem = false;
    this._cadeiaAgrupadores = [];
    this._quill = undefined;
  }

  private listenerRotulo = (event: any): void => {
    event.stopImmediatePropagation();
    this.renumerarElemento();
  };

  private listenerNotaAlteracao = (event: any): void => {
    event.stopImmediatePropagation();
    this.editarNotaAlteracao(event.detail.elemento);
  };

  private listenerTituloDispositivo = (event: any): void => {
    event.stopImmediatePropagation();
    this.editarTituloDispositivo(event.detail.elemento);
  };

  private listenerRotuloPena = (event: any): void => {
    event.stopImmediatePropagation();
    editarRotuloPenaDialog(event.detail.elemento, this.quill, rootStore);
  };

  private listenerToggleExistencia = (event: any): void => {
    event.stopImmediatePropagation();
    this.toggleExistenciaElemento(event.detail.elemento);
  };

  private listenerMensagem = (event: any): void => {
    event.stopImmediatePropagation();

    const linha: EtaContainerTable = this.quill.linhaAtual;

    if (linha) {
      if (AutoFix.RENUMERAR_DISPOSITIVO === event.detail?.mensagem?.descricao) {
        this.renumerarElemento();
      } else {
        const blotConteudo: EtaBlotConteudo = linha.blotConteudo;
        const elemento: Elemento = this.criarElemento(linha.uuid, linha.uuid2, linha.lexmlId, linha.tipo, blotConteudo.html, linha.numero, linha.hierarquia);
        rootStore.dispatch(autofixAction.execute(elemento, event.detail.mensagem));
      }
    }
  };

  private listenerAceitarRevisao = (event: any): void => {
    event.stopImmediatePropagation();
    this.aceitarRevisao(event.detail.elemento);
  };

  private listenerRejeitarRevisao = (event: any): void => {
    event.stopImmediatePropagation();
    this.rejeitarRevisao(event.detail.elemento);
  };

  private listenerRemoveRemissao = (event: any): void => {
    event.stopImmediatePropagation();
    const linha = this.quill.linhaAtual;
    if (linha?.uuid !== undefined) {
      rootStore.dispatch(removerRemissaoInvalidaAction(linha.uuid, event.detail.remissoes ?? []));
    }
    // Mesmo evento cobre remissão externa editada em tempo real (ver moduloRemissao.ts).
    const refIdsExternosRemovidos: string[] = event.detail.refIdsExternosRemovidos ?? [];
    for (const refId of refIdsExternosRemovidos) {
      rootStore.dispatch(removerRemissaoExternaAction(refId));
    }
    // Fecha o popup imediata e assincronamente para evitar que um 'selection-change' atrasado do Quill o reabra com dados obsoletos.
    this.fecharPopupRemissao();
    setTimeout(() => this.fecharPopupRemissao(), 0);
  };

  private fecharPopupRemissao(): void {
    if (!this._remissaoPopup) return;
    esconderPopup(this._remissaoPopup);
    this._popupRefIdAtual = undefined;
  }

  private configListenersEta(): void {
    const editorHtml: HTMLElement = this.getHtmlElement('lx-eta-editor');
    editorHtml.addEventListener('rotulo', this.listenerRotulo);
    editorHtml.addEventListener('nota-alteracao', this.listenerNotaAlteracao);
    editorHtml.addEventListener('titulo-dispositivo', this.listenerTituloDispositivo);
    editorHtml.addEventListener('rotulo-pena', this.listenerRotuloPena);
    editorHtml.addEventListener('toggle-existencia', this.listenerToggleExistencia);
    editorHtml.addEventListener('mensagem', this.listenerMensagem);
    editorHtml.addEventListener('aceitar-revisao', this.listenerAceitarRevisao);
    editorHtml.addEventListener('rejeitar-revisao', this.listenerRejeitarRevisao);
    editorHtml.addEventListener(REMISSAO_INTERNA_REMOVE_EVENT, this.listenerRemoveRemissao);
  }

  private removeListenersEta(): void {
    const editorHtml: HTMLElement = this.getHtmlElement('lx-eta-editor');
    editorHtml.removeEventListener('rotulo', this.listenerRotulo);
    editorHtml.removeEventListener('nota-alteracao', this.listenerNotaAlteracao);
    editorHtml.removeEventListener('titulo-dispositivo', this.listenerTituloDispositivo);
    editorHtml.removeEventListener('rotulo-pena', this.listenerRotuloPena);
    editorHtml.removeEventListener('toggle-existencia', this.listenerToggleExistencia);
    editorHtml.removeEventListener('mensagem', this.listenerMensagem);
    editorHtml.removeEventListener('aceitar-revisao', this.listenerAceitarRevisao);
    editorHtml.removeEventListener('rejeitar-revisao', this.listenerRejeitarRevisao);
    editorHtml.removeEventListener(REMISSAO_INTERNA_REMOVE_EVENT, this.listenerRemoveRemissao);
  }

  private async onPasteTextoArticulado(payload: any): Promise<void> {
    const linha = this.quill.linhaAtual;
    const elemento: Elemento = new Elemento();
    elemento.uuid = linha.uuid;
    elemento.tipo = linha.tipo;

    const infoTextoColado = await InfoTextoColado.newInstanceFromTexto(
      payload.textoColadoOriginal,
      payload.textoColadoAjustado,
      rootStore.getState().elementoReducer.articulacao,
      linha.elemento
    );
    colarTextoArticuladoDialog(this.quill, rootStore, infoTextoColado, payload.range);
  }

  private atualizarEstiloBotaoRevisao(): void {
    const botaoRevisao = this.getHtmlElement('lx-eta-btn-revisao');
    if (botaoRevisao) {
      botaoRevisao.classList.toggle('revisao-ativa', rootStore.getState().elementoReducer.emRevisao);
    }
  }

  private indicadorTextoModificado(events: StateEvent[]): void {
    const ignorarStateTypes: StateType[] = [
      StateType.DocumentoCarregado,
      StateType.ElementoIncluido,
      StateType.ElementoValidado,
      StateType.AtualizaUsuario,
      StateType.AtualizacaoAlertas,
    ];
    const mapElementos: Map<number, Elemento> = new Map();

    events
      .filter(ev => !ignorarStateTypes.includes(ev.stateType))
      .map(ev => ev.elementos || [])
      .flat()
      .forEach(e => mapElementos.set(e.uuid!, e));

    const elementos: Elemento[] = [...mapElementos.values()];
    const uuidsElementosComModificacao = elementos.filter(e => e.revisao && isRevisaoComTextoAlterado(e.revisao)).map(e => e.uuid!);
    const uuidsElementosSemModificacao = elementos.filter(e => !uuidsElementosComModificacao.includes(e.uuid!)).map(e => e.uuid!);

    uuidsElementosSemModificacao.forEach(uuid => {
      const containerOpcoes = document.getElementById(EtaContainerOpcoes.className + uuid);
      if (containerOpcoes) {
        const linha = this.quill.getLinha(uuid);
        // Com comentário, o contêiner fica e só o ícone de diferenças sai.
        if (linha?.containerOpcoes?.blotBotaoComentario) {
          linha.containerOpcoes.blotBotaoExibirDiferencas?.remove();
        } else {
          linha?.containerOpcoes?.remove();
          containerOpcoes.remove();
        }
      }
    });

    uuidsElementosComModificacao.forEach(uuid => {
      const linha = this.quill.getLinha(uuid);
      if (linha) {
        this.adicionaRemoveOpcaoDiffMenu(linha.elemento, uuidsElementosComModificacao);

        if (linha.containerOpcoes?.blotBotaoExibirDiferencas) {
          linha.containerOpcoes.atualizarElemento(mapElementos.get(uuid)!);
        } else {
          const containerOpcoes = document.getElementById(EtaContainerOpcoes.className + uuid);
          if (containerOpcoes) {
            containerOpcoes.remove();
          }
          const containerTr = linha.children.head;
          containerTr.insertBefore(EtaQuillUtil.criarContainerOpcoes(mapElementos.get(uuid)!), linha.containerDireito.prev);
        }
      }
    });
  }

  private adicionaRemoveOpcaoDiffMenu(elemento: Elemento, uuidsElementosComModificacao: any): void {
    if (uuidsElementosComModificacao.includes(elemento.uuid)) {
      elemento.acoesPossiveis?.push(exibirDiferencaAction);
    }
  }

  private indicadorMarcaRevisao(events: StateEvent[]): void {
    const ignorarStateTypes: StateType[] = [
      StateType.DocumentoCarregado,
      StateType.ElementoIncluido,
      StateType.ElementoValidado,
      StateType.AtualizaUsuario,
      StateType.AtualizacaoAlertas,
    ];
    const mapElementos: Map<number, Elemento> = new Map();
    events
      .filter(ev => !ignorarStateTypes.includes(ev.stateType))
      .map(ev => ev.elementos || [])
      .flat()
      .forEach(e => mapElementos.set(e.uuid!, e));

    const elementos: Elemento[] = [...mapElementos.values()];
    // O elemento de RevisaoRejeitada carrega uma cópia da revisão que já saiu do estado; ela não mantém a marca.
    const revisoesDoEstado = rootStore.getState().elementoReducer.revisoes;
    const aindaEmRevisao = (e: Elemento): boolean => !!e.revisao && !!findRevisaoById(revisoesDoEstado, (e.revisao as RevisaoElemento).id);
    const uuidsElementosSemRevisao = elementos.filter(e => !aindaEmRevisao(e)).map(e => e.uuid!);
    const uuidsElementosComRevisao = elementos.filter(e => aindaEmRevisao(e) && isRevisaoPrincipal(e.revisao!)).map(e => e.uuid!);

    // Remove container de revisão de elementos que não estão mais em revisão
    uuidsElementosSemRevisao.forEach(uuid => {
      const containerRevisao = document.getElementById(EtaContainerRevisao.className + uuid);
      if (containerRevisao) {
        const linha = this.quill.getLinha(uuid);
        linha?.containerRevisao?.remove();
      }
    });

    // Adiciona (ou atualiza) container de revisão para elementos que estão em revisão
    uuidsElementosComRevisao.forEach(uuid => {
      const linha = this.quill.getLinha(uuid);
      if (linha) {
        if (linha.containerRevisao?.blotBotaoAceitarRevisao) {
          linha.containerRevisao.atualizarElemento(mapElementos.get(uuid)!);
        } else {
          const containerTr = linha.children.head;
          containerTr.insertBefore(EtaQuillUtil.criarContainerRevisao(mapElementos.get(uuid)!), linha.containerDireito.prev);
        }
      }
    });
  }

  private atualizarStatusBotoesRevisao(): void {
    const numRevisoes = getQuantidadeRevisoes(rootStore.getState().elementoReducer.revisoes);
    this.btnAceitarTodasRevisoes && (this.btnAceitarTodasRevisoes.disabled = numRevisoes === 0);
    this.btnRejeitarTodasRevisoes && (this.btnRejeitarTodasRevisoes.disabled = numRevisoes === 0);
  }

  private navegarEntreElementosAlterados = (direcao: TDirecao): void => {
    const linha = this.quill.linhaAtual;
    if (!linha) return;
    rootStore.dispatch(navegarEntreElementosAlteradosAction.execute(linha.elemento, direcao));
  };

  private checkedSwitchMarcaAlteracao = (): void => {
    const switchMarcaAlteracaoView = document.getElementById(this._idSwitchRevisao) as any;
    setCheckedElement(switchMarcaAlteracaoView, rootStore.getState().elementoReducer.emRevisao);
  };

  private disabledParagrafoElementoRemovido = (event: StateEvent): void => {
    const elementos: Elemento[] = event.elementos ?? [];
    elementos!.forEach((elemento: Elemento) => {
      const paragrafo = document.getElementById('texto__dispositivo' + elemento.uuid) as any;

      if (paragrafo) {
        if (elemento.revisao && elemento.revisao.descricao === 'Dispositivo removido') {
          paragrafo.setAttribute('contenteditable', 'false');
        } else {
          paragrafo.setAttribute('contenteditable', 'true');
        }
      }
    });
  };

  private redirecionarParaDispositivoRemissao(event: StateEvent): void {
    const elemento = event.elementos?.[0];
    if (!elemento?.uuid) return;

    const uuid = elemento.uuid;
    const linha = this.quill.getLinhaPorId(uuid);

    if (linha && linha.blotConteudo) {
      if (this.quill.linhaAtual && typeof this.quill.linhaAtual.desativarBorda === 'function') {
        this.quill.linhaAtual.desativarBorda();
      }

      const targetElement = document.getElementById(`lxEtaId${uuid}`);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'auto', block: 'center' });
        targetElement.classList.add('lexml-remissao-destaque');
        setTimeout(() => {
          targetElement.classList.remove('lexml-remissao-destaque');
        }, 2000);
      }

      this.quill.focus();
      const index = this.quill.getIndex(linha.blotConteudo);
      this.quill.setSelection(index, 0, 'user');

      if (typeof this.quill.atualizarLinhaCorrente === 'function') {
        this.quill.atualizarLinhaCorrente(linha);
      }
    }
  }

  private ativarRemissoesExternas(): void {
    const remissoesExternas = rootStore.getState()?.elementoReducer?.remissoesExternas;
    if (!remissoesExternas || Object.keys(remissoesExternas).length === 0) return;
    const remissaoModule = this.quill?.getModule('remissaoInterna');
    remissaoModule?.renderizarRemissoesExternasDoState(remissoesExternas);
    this.avisarNormaAlteradaAoAbrir(remissoesExternas);
  }

  // Só mostra o aviso (os eventos de load() chegam antes do DOM); nunca altera o base nem o estado.
  private avisarNormaAlteradaAoAbrir(remissoesExternas: Record<string, RemissaoExternaValue>): void {
    const articulacao = rootStore.getState().elementoReducer.articulacao;
    const uuids = new Set(Object.values(remissoesExternas).map(r => r.sourceUuid));
    uuids.forEach(uuid => {
      if (uuid === undefined) return;
      const artigo = findDispositivoByUuid(articulacao, uuid, true);
      if (!artigo?.alteracoes?.base) return;
      this.atualizarMensagemQuill({ stateType: StateType.ElementoValidado, elementos: [createElementoValidadoComExtras(artigo, [])] });
    });
  }

  private ativarRemissoesInternas(): void {
    const elementoState = rootStore.getState()?.elementoReducer;
    const remissoes = elementoState?.remissoes;
    if (!remissoes || Object.keys(remissoes).length === 0) return;
    const remissaoModule = this.quill?.getModule('remissaoInterna');
    if (!remissaoModule) return;
    const mensagemInvalida = { tipo: TipoMensagem.ERROR, descricao: MENSAGEM_REMISSAO_INVALIDA };
    const mensagemRevisao = { tipo: TipoMensagem.WARNING, descricao: MENSAGEM_REMISSAO_TEXTO_PRESERVADO };
    for (const uuid of Object.keys(remissoes)) {
      const uuidNum = parseInt(uuid, 10);
      remissaoModule.renderizarRemissoesDoState(remissoes, uuidNum);
      // Aplica mensagens para remissões inválidas ou com revisão pendente carregadas do disco
      // (os eventos ElementoValidado emitidos por load() chegam antes do DOM do Quill existir)
      const temInvalidas = remissoes[uuidNum]?.some((r: any) => r.valida === false);
      const temRevisoes = remissoes[uuidNum]?.some((r: any) => r.revisao === true);
      if (temInvalidas || temRevisoes) {
        const dispositivo = findDispositivoByUuid(elementoState.articulacao, uuidNum, true);
        if (dispositivo) {
          const mensagens: any[] = [];
          if (temInvalidas) mensagens.push(mensagemInvalida);
          if (temRevisoes) mensagens.push(mensagemRevisao);
          const elementoValidado = createElementoValidadoComExtras(dispositivo, mensagens);
          this.atualizarMensagemQuill({ stateType: StateType.ElementoValidado, elementos: [elementoValidado] });
        }
      }
    }
  }

  private renderizarRemissoesDoState(event: StateEvent): void {
    const elemento = event.elementos?.[0];
    if (!elemento?.uuid) {
      return;
    }

    const remissaoModule = this.quill.getModule('remissaoInterna');
    if (!remissaoModule) {
      return;
    }

    const state = rootStore.getState().elementoReducer;
    const remissoes = state.remissoes || {};

    remissaoModule.renderizarRemissoesDoState(remissoes, elemento.uuid);
  }

  private marcarRemissoesComoInvalidas(event: StateEvent): void {
    if (!event.remissaoInvalidacao) {
      return;
    }

    const { lexmlId } = event.remissaoInvalidacao;
    const remissaoModule = this.quill.getModule('remissaoInterna');

    if (!remissaoModule) {
      return;
    }

    // Marca todas as remissões que apontam para o dispositivo removido como inválidas
    remissaoModule.marcarRemissoesComoInvalidas(lexmlId);
  }

  private restaurarRemissoes(event: StateEvent): void {
    if (!event.remissaoInvalidacao) {
      return;
    }

    const { lexmlId } = event.remissaoInvalidacao;
    const remissaoModule = this.quill.getModule('remissaoInterna');

    if (!remissaoModule) {
      return;
    }

    // Restaura todas as remissões que apontam para o dispositivo restaurado
    remissaoModule.restaurarRemissoesPorLexmlId(lexmlId);
  }

  private atualizarPopupRemissao(): void {
    if (!this._remissaoPopup) return;
    const remissaoModule = this.quill?.getModule('remissaoInterna');

    const resultadoInterno = remissaoModule?.getRemissaoNoCursor();
    if (resultadoInterno) {
      const { value, linkEl } = resultadoInterno;
      if (value.refId === this._popupRefIdAtual) return;
      this._popupRefIdAtual = value.refId;

      const invalido = linkEl.classList.contains('lexml-remissao-invalida');
      const articulacao = rootStore.getState().elementoReducer.articulacao;
      const dispositivoDestino = articulacao && value.targetUuid ? findDispositivoByUuid(articulacao, value.targetUuid, true) : undefined;
      const dispositivoParaRotulo = dispositivoDestino && isCaput(dispositivoDestino) ? dispositivoDestino.pai : dispositivoDestino;
      const rotuloDestino = dispositivoParaRotulo?.rotulo ?? value.targetRotulo ?? '';
      const textoPrevia = (() => {
        const textoRaw = dispositivoDestino?.texto ?? '';
        const textoPlano = textoRaw.replace(/<[^>]*>/g, '').trim();
        if (!textoPlano) return undefined;
        return textoPlano.length > 60 ? textoPlano.slice(0, 60) + '...' : textoPlano;
      })();
      // Visualizar o popup = revisão confirmada (Bug B: não esperar clique no botão de navegação)
      // sourceUuid não é armazenado em atributo DOM, portanto formats() nunca o retorna —
      // busca pelo refId varrendo o registry para encontrar o dispositivo fonte.
      const stateRemissoes: Record<number, RemissaoInternaValue[]> = rootStore.getState().elementoReducer.remissoes || {};
      let sourceUuid: number | undefined = value.sourceUuid;
      if (sourceUuid === undefined && value.refId) {
        for (const [uuidStr, entries] of Object.entries(stateRemissoes)) {
          if ((entries as RemissaoInternaValue[]).some((r: any) => r.refId === value.refId && r.revisao === true)) {
            sourceUuid = parseInt(uuidStr, 10);
            break;
          }
        }
      }
      const pendenteRevisao = sourceUuid !== undefined && (stateRemissoes[sourceUuid] ?? []).some((r: any) => r.refId === value.refId && r.revisao === true);
      if (pendenteRevisao && sourceUuid !== undefined && value.refId) {
        rootStore.dispatch(marcarRemissaoRevisadaAction({ sourceUuid, refId: value.refId }));
      }
      // Resolução própria para o botão Excluir: precisa do sourceUuid mesmo fora do fluxo de
      // revisão pendente, para marcar o tombstone que impede a recriação do link.
      let sourceUuidParaExclusao: number | undefined = value.sourceUuid;
      if (sourceUuidParaExclusao === undefined && value.refId) {
        for (const [uuidStr, entries] of Object.entries(stateRemissoes)) {
          if ((entries as RemissaoInternaValue[]).some((r: any) => r.refId === value.refId)) {
            sourceUuidParaExclusao = parseInt(uuidStr, 10);
            break;
          }
        }
      }
      mostrarPopup(this._remissaoPopup, linkEl, {
        rotulo: rotuloDestino,
        textoPrevia,
        invalido,
        acaoNavegacao: () => rootStore.dispatch(redirecionarRemissaoAction.execute({ uuid: value.targetUuid })),
        botoes: [
          {
            titulo: 'Editar',
            acao: () => this.editarRemissao(value),
          },
          {
            titulo: 'Excluir',
            classe: 'remissao-popup__btn--excluir',
            acao: () => {
              remissaoModule.removerRemissaoPorId(value.refId!);
              if (sourceUuidParaExclusao !== undefined) {
                rootStore.dispatch(excluirRemissaoManualAction({ sourceUuid: sourceUuidParaExclusao, refId: value.refId! }));
              }
              this.fecharPopupRemissao();
              setTimeout(() => this.fecharPopupRemissao(), 0);
              this.quill.focus();
            },
          },
        ],
      });
      return;
    }

    const resultadoExterno = remissaoModule?.getRemissaoExternaEmCursor();
    if (resultadoExterno) {
      const { value, linkEl } = resultadoExterno;
      if (value.refId === this._popupRefIdAtual) return;
      this._popupRefIdAtual = value.refId;

      const fragmento = value.targetFragmento ? `!${value.targetFragmento}` : '';
      const urlPortal = `${this.lexmlEtaConfig.urlPortalNormas}/?urn=${value.targetUrn}${fragmento}`;
      mostrarPopup(this._remissaoPopup, linkEl, {
        rotulo: value.targetNomeNorma || linkEl.textContent || '',
        acaoNavegacao: () => window.open(urlPortal, '_blank', 'noopener'),
        botoes: [
          {
            titulo: 'Editar',
            acao: () => this.editarRemissaoExterna(value),
          },
          {
            titulo: 'Excluir',
            classe: 'remissao-popup__btn--excluir',
            acao: () => {
              remissaoModule.removerRemissaoExternaPorId(value.refId!);
              rootStore.dispatch(removerRemissaoExternaAction(value.refId!));
              this.fecharPopupRemissao();
              setTimeout(() => this.fecharPopupRemissao(), 0);
              this.quill.focus();
            },
          },
        ],
      });
      return;
    }

    this.fecharPopupRemissao();
  }

  private editarRemissao = async (value: RemissaoInternaValue): Promise<void> => {
    const remissaoModule = this.quill.getModule('remissaoInterna');
    if (!remissaoModule) return;

    const resultado = remissaoModule.findBlotByRefId(value.refId!);
    if (!resultado) return;

    const range = { index: resultado.index, length: resultado.blot.length() };

    const callbackInterna = (novoValue: RemissaoInternaValue): void => {
      const linhaParaAtualizar = this.quill.linhaAtual;
      novoValue.refId = value.refId!;
      remissaoModule.adicionarRemissao(value.refId!, novoValue);
      // Remove CSS inválido do blot editado para restaurar navegação e visual
      remissaoModule.restaurarRemissao(value.refId!);
      if (linhaParaAtualizar?.blotConteudo) {
        // Força a limpeza da entrada inválida para garantir a consistência (evita bloqueio no adicionarRemissaoInterna).
        rootStore.dispatch(
          removerRemissaoInvalidaAction(
            linhaParaAtualizar.uuid!,
            remissaoModule.getRemissoes().filter((r: RemissaoInternaValue) => r.refId !== value.refId!)
          )
        );
        const elemento = this.criarElemento(
          linhaParaAtualizar.uuid,
          linhaParaAtualizar.uuid2,
          linhaParaAtualizar.lexmlId,
          linhaParaAtualizar.tipo,
          linhaParaAtualizar.blotConteudo.html ?? '',
          linhaParaAtualizar.numero,
          linhaParaAtualizar.hierarquia
        );
        rootStore.dispatch(atualizarTextoElementoAction.execute(elemento));
        rootStore.dispatch(adicionarRemissaoInternaAction.execute(elemento));
      }
    };

    const callbackExterna = (novoValue: RemissaoExternaValue): void => {
      rootStore.dispatch(adicionarRemissaoExternaAction(novoValue));
    };

    const modoEdicao: ModoEdicaoRemissao = { tipo: 'interna', refId: value.refId!, valueInterna: value };
    await remissaoDialog(this.quill, range, this.lexmlEtaConfig.urlAutocomplete, callbackInterna, callbackExterna, modoEdicao);
  };

  private editarRemissaoExterna = async (value: RemissaoExternaValue): Promise<void> => {
    const remissaoModule = this.quill.getModule('remissaoInterna');
    if (!remissaoModule) return;

    const resultado = remissaoModule.findBlotExternoByRefId(value.refId!);
    if (!resultado) return;

    const range = { index: resultado.index, length: resultado.blot.length() };

    const callbackExterna = (novoValue: RemissaoExternaValue): void => {
      novoValue.refId = value.refId!;
      remissaoModule.adicionarRemissaoExterna(value.refId!, novoValue);
      rootStore.dispatch(adicionarRemissaoExternaAction(novoValue));
    };

    const callbackInterna = (novoValue: RemissaoInternaValue): void => {
      // Troca de tipo: substitui blot externo por interno
      remissaoModule.removerRemissaoExternaPorId(value.refId!);
      rootStore.dispatch(removerRemissaoExternaAction(value.refId!));

      const linhaParaAtualizar = this.quill.linhaAtual;
      remissaoModule.criarRemissao(novoValue, range);

      if (linhaParaAtualizar?.blotConteudo) {
        const elemento = this.criarElemento(
          linhaParaAtualizar.uuid,
          linhaParaAtualizar.uuid2,
          linhaParaAtualizar.lexmlId,
          linhaParaAtualizar.tipo,
          linhaParaAtualizar.blotConteudo.html ?? '',
          linhaParaAtualizar.numero,
          linhaParaAtualizar.hierarquia
        );
        rootStore.dispatch(atualizarTextoElementoAction.execute(elemento));
        rootStore.dispatch(adicionarRemissaoInternaAction.execute(elemento));
      }
    };

    const modoEdicao: ModoEdicaoRemissao = { tipo: 'externa', refId: value.refId!, valueExterna: value };
    await remissaoDialog(this.quill, range, this.lexmlEtaConfig.urlAutocomplete, callbackInterna, callbackExterna, modoEdicao);
  };

  private abrirDialogoRemissao = async (): Promise<void> => {
    const range = this.quill.getSelection();
    if (!range) {
      this.quill.focus();
      return;
    }

    // Salva o range para usar no callback (pois o foco pode ser perdido ao fechar o diálogo)
    const savedRange = { index: range.index, length: range.length };

    const callbackInterna = (value: RemissaoInternaValue): void => {
      const remissaoModule = this.quill.getModule('remissaoInterna');
      if (remissaoModule) {
        // Captura a linha ANTES de criarRemissao: setSelection(oldRange=null) pode chamar
        // marcarLinhaAtual e sincronizar htmlAnt=html, zerando o flag alterado.
        const linhaParaAtualizar = this.quill.linhaAtual;

        remissaoModule.criarRemissao(value, savedRange);

        // Despacha diretamente sem confiar em alterado: o htmlAnt já pode ter sido
        // sincronizado pelo setSelection ao retornar o foco do diálogo para o Quill.
        if (linhaParaAtualizar?.blotConteudo) {
          const elemento = this.criarElemento(
            linhaParaAtualizar.uuid,
            linhaParaAtualizar.uuid2,
            linhaParaAtualizar.lexmlId,
            linhaParaAtualizar.tipo,
            linhaParaAtualizar.blotConteudo.html ?? '',
            linhaParaAtualizar.numero,
            linhaParaAtualizar.hierarquia
          );
          rootStore.dispatch(atualizarTextoElementoAction.execute(elemento));
          rootStore.dispatch(adicionarRemissaoInternaAction.execute(elemento));
        }
      }
    };

    const callbackExterna = (value: RemissaoExternaValue): void => {
      const remissaoModule = this.quill.getModule('remissaoInterna');
      if (remissaoModule) {
        const linhaParaAtualizar = this.quill.linhaAtual;
        remissaoModule.criarRemissaoExterna(value, savedRange);
        if (linhaParaAtualizar?.blotConteudo) {
          const elemento = this.criarElemento(
            linhaParaAtualizar.uuid,
            linhaParaAtualizar.uuid2,
            linhaParaAtualizar.lexmlId,
            linhaParaAtualizar.tipo,
            linhaParaAtualizar.blotConteudo.html ?? '',
            linhaParaAtualizar.numero,
            linhaParaAtualizar.hierarquia
          );
          rootStore.dispatch(atualizarTextoElementoAction.execute(elemento));
        }
      }
      rootStore.dispatch(adicionarRemissaoExternaAction(value));
    };

    await remissaoDialog(this.quill, savedRange, this.lexmlEtaConfig.urlAutocomplete, callbackInterna, callbackExterna);
  };
}
