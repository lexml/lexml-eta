import { expect, fixture } from '@open-wc/testing';
import '../../../src';
import type { LexmlEtaComponent } from '../../../src';
import { createElemento, getElementos } from '../../../src/model/elemento/elementoUtil';
import { ativarDesativarRevisaoAction } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { aceitarRevisaoAction } from '../../../src/model/lexml/acao/aceitarRevisaoAction';
import { adicionarElementoAction } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { atualizarTextoElementoAction } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { moverElementoAbaixoAction } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { moverElementoAcimaAction } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { redoAction } from '../../../src/model/lexml/acao/redoAction';
import { rejeitarRevisaoAction } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { removerElementoAction } from '../../../src/model/lexml/acao/removerElementoAction';
import { shiftTabAction } from '../../../src/model/lexml/acao/shiftTabAction';
import { tabAction } from '../../../src/model/lexml/acao/tabAction';
import { UndoAction } from '../../../src/model/lexml/acao/undoAction';
import { buildProjetoNormaFromJsonix } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { criarDocumentoArticulado } from '../../../src/model/lexml/documento/documentoArticulado';
import { buscaDispositivoById, getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';
import { Usuario } from '../../../src/model/revisao/usuario';
import { findRevisaoPropriaByElementoUuid, isRevisaoDeCarona, isRevisaoPrincipal } from '../../../src/redux/elemento/util/revisaoUtil';
import { StateType } from '../../../src/redux/state';
import { rootStore } from '../../../src/redux/store';
import { MPV_1089_2021 } from '../../doc/mpv_1089_2021';

// #1117: sequências de ações em revisão sobre descendentes de movido/transformado (MPV 1.089/2021); a cada passo, a tela confere
// com o modelo. Um arquivo por grupo de sequências: o limite de tempo do test runner vale por arquivo.

const URN = 'urn:lex:br:senado.federal:projeto.lei:2026;1';
const TIPOS_DISPOSITIVOS = ['Artigo', 'Paragrafo', 'Inciso', 'Alinea', 'Item'];

// Dispositivos pelo id inicial; durante o teste são achados pelo texto original (mover e transformar trocam id e uuid).
export const ART3 = 'art3';
export const ART4 = 'art4';
export const ART6 = 'art6';
export const INC2 = 'art4_cpt_inc2';
export const INC2_ALI1 = 'art4_cpt_inc2_ali1';
export const INC2_ALI2 = 'art4_cpt_inc2_ali2';
export const INC3 = 'art4_cpt_inc3';
export const INC3_ALI1 = 'art4_cpt_inc3_ali1';
export const INC3_ALI2 = 'art4_cpt_inc3_ali2';
export const INC7 = 'art4_cpt_inc7';
export const INC7_ALI2 = 'art4_cpt_inc7_ali2';
export const ART6_INC1 = 'art6_cpt_inc1';
export const ART6_INC2 = 'art6_cpt_inc2';
const IDS = [ART3, ART4, ART6, INC2, INC2_ALI1, INC2_ALI2, INC3, INC3_ALI1, INC3_ALI2, INC7, INC7_ALI2, ART6_INC1, ART6_INC2];

// Não são texto: o id dos links de remissão externa (regerado ao desfazer) e a marcação da remissão interna (detectada ao sair da linha).
const normaliza = (texto?: string): string =>
  (texto ?? '')
    .replace(/ data-ref-id="[^"]*"/g, '')
    .replace(/<a [^>]*lexml-remissao-interna[^>]*>(.*?)<\/a>/g, '$1')
    .replace(/[\s\u00a0\ufeff]+/g, ' ')
    .trim();

const documento = (): any => criarDocumentoArticulado(buildProjetoNormaFromJsonix(MPV_1089_2021), URN, {}, {}, {});

// Documento, dispositivos achados pelo texto original e tipos de linha conferidos; o padrão é o da #1117.
export interface CenarioDaMatriz {
  documento: () => any;
  ids: string[];
  tipos: string[];
}

const CENARIO_FILHO_DE_MOVIDO: CenarioDaMatriz = { documento, ids: IDS, tipos: TIPOS_DISPOSITIVOS };

export const criarDocumentoDaMatriz = (projetoNorma: any): any => criarDocumentoArticulado(projetoNorma, URN, {}, {}, {});

export interface MatrizDeRevisao {
  mover: (id: string, direcao: 'abaixo' | 'acima') => Promise<void>;
  excluir: (id: string) => Promise<void>;
  alterar: (id: string) => Promise<void>;
  // Inclui depois do dispositivo; o incluído é achado depois por `incluido <n>`.
  incluirDepois: (id: string) => Promise<void>;
  tab: (id: string) => Promise<void>;
  shiftTab: (id: string) => Promise<void>;
  aceitar: (id: string) => Promise<void>;
  recusar: (id: string) => Promise<void>;
  aceitarTodas: () => Promise<void>;
  recusarTodas: () => Promise<void>;
  desfazer: () => Promise<void>;
  refazer: () => Promise<void>;
  // Recusa todas e confere que a tela voltou ao documento de antes da revisão.
  voltaAoOriginal: () => Promise<void>;
  revisoesPrincipais: () => RevisaoElemento[];
  confereOriginal: () => void;
}

export const descreveMatrizDeRevisao = (titulo: string, definirSequencias: (m: MatrizDeRevisao) => void, cenario: CenarioDaMatriz = CENARIO_FILHO_DE_MOVIDO): void => {
  const TIPOS = cenario.tipos;
  describe(titulo, function () {
    this.timeout(120000);
    let component: LexmlEtaComponent;
    let quill: any;
    let editor: any;
    let log: string[] = [];
    let contador = 0;
    let textoOriginal: Record<string, string> = {};
    let original: string[] = [];

    const aguarda = (ms = 150): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));
    const estado = (): any => rootStore.getState().elementoReducer;
    const vivos = (): any[] => getDispositivoAndFilhosAsLista(estado().articulacao).filter((d: any) => TIPOS.includes(d.tipo));
    const revisoes = (): RevisaoElemento[] => (estado().revisoes ?? []) as RevisaoElemento[];
    const ondeEstou = (): string => log.join(' → ');
    const chave = (id: string): string => textoOriginal[id] ?? id;
    // Texto original, com ou sem o prefixo das alterações do teste.
    const eDe = (texto: string | undefined, id: string): boolean => normaliza(texto).replace(/^(ALT )+/, '') === chave(id);
    const achaVivo = (id: string): any => (id.startsWith('incluido') ? vivos().find((x: any) => (x.texto ?? '').includes(id)) : vivos().find((x: any) => eDe(x.texto, id)));
    const porId = (id: string): any => {
      const d = achaVivo(id);
      if (!d) throw new Error(`dispositivo vivo não encontrado: ${id} em: ${ondeEstou()}`);
      return d;
    };
    // Primeiras linhas que diferem, para a mensagem de falha.
    const diferenca = (obtido: string[], esperado: string[]): string => {
      const linhas: string[] = [];
      for (let i = 0; i < Math.max(obtido.length, esperado.length) && linhas.length < 4; i++) {
        obtido[i] !== esperado[i] && linhas.push(`\n   [${i}] obtido: ${obtido[i]}\n   [${i}] esperado: ${esperado[i]}`);
      }
      return linhas.join('');
    };

    const linhasTela = (): any[] => {
      const resultado: any[] = [];
      for (let l = quill.scroll.children.head; l; l = l.next) {
        TIPOS.includes(l.tipo) && resultado.push(l);
      }
      return resultado;
    };
    const excluida = (l: any): boolean => (l.elemento?.revisao as RevisaoElemento | undefined)?.stateType === StateType.ElementoRemovido;
    const temMarca = (l: any): boolean => !!l.containerRevisao?.blotBotaoAceitarRevisao;
    // O rótulo é o exibido: a renumeração atualiza o blot, não o elemento guardado na linha.
    const rotuloNaTela = (l: any): string => (l.blotRotulo?.domNode?.textContent ?? '').trim();
    const textosDaTela = (): string[] => linhasTela().map(l => `${excluida(l) ? 'X ' : ''}${l.tipo}: ${rotuloNaTela(l)} ${normaliza(l.elemento.conteudo?.texto)}`);

    // Invariantes tela × modelo.
    const verifica = (): void => {
      const linhas = linhasTela();
      const passo = ondeEstou();

      // A. Linhas vivas na ordem, com o rótulo e o texto do modelo.
      const modelo = getElementos(estado().articulacao)
        .filter(e => TIPOS.includes(e.tipo!))
        .map(e => `${e.uuid}|${(e.rotulo ?? '').trim()}|${normaliza(e.conteudo?.texto)}`);
      const tela = linhas.filter(l => !excluida(l)).map(l => `${l.elemento.uuid}|${rotuloNaTela(l)}|${normaliza(l.elemento.conteudo?.texto)}`);
      expect(tela, `A (vivas) em: ${passo}${diferenca(tela, modelo)}`).to.deep.equal(modelo);

      // B. Linhas excluídas = revisões de exclusão pendentes, uma linha cada.
      const excluidasNaTela = linhas.filter(excluida).map(l => l.elemento.uuid);
      const exclusoes = revisoes()
        .filter(r => r.stateType === StateType.ElementoRemovido)
        .map(r => r.elementoAposRevisao.uuid);
      expect([...excluidasNaTela].sort(), `B (excluídas) em: ${passo}`).to.deep.equal([...exclusoes].sort());

      // C. Marca exatamente nas linhas com revisão principal pendente.
      const comMarca = linhas.filter(temMarca).map(l => l.elemento.uuid);
      const principais = revisoes()
        .filter(isRevisaoPrincipal)
        .map(r => r.elementoAposRevisao.uuid);
      expect([...comMarca].sort(), `C (marcas) em: ${passo}`).to.deep.equal([...principais].sort());

      // D. Estado: uma própria por dispositivo, subordinada com principal, revisão de vivo aponta para vivo.
      // Todos os dispositivos, não só os tipos conferidos na tela: o omissis do bloco de alteração também leva carona.
      const uuidsVivos = new Set(getDispositivoAndFilhosAsLista(estado().articulacao).map((d: any) => d.uuid));
      const proprias = revisoes().filter(r => isRevisaoPrincipal(r) && r.stateType !== StateType.ElementoRemovido);
      expect(new Set(proprias.map(r => r.elementoAposRevisao.uuid)).size, `D (uma própria) em: ${passo}`).to.equal(proprias.length);
      revisoes()
        .filter(r => !isRevisaoPrincipal(r))
        .forEach(r => expect(!!revisoes().find(p => p.id === r.idRevisaoElementoPrincipal), `D (subordinada órfã ${r.revisao}) em: ${passo}`).to.be.true);
      // A carona do subordinado excluído fica enquanto a exclusão está pendente (serve à recusa do pai).
      const uuid2sExcluidos = new Set(
        revisoes()
          .filter(r => r.stateType === StateType.ElementoRemovido)
          .map(r => r.elementoAposRevisao.uuid2)
      );
      revisoes()
        .filter(r => r.stateType !== StateType.ElementoRemovido && !(isRevisaoDeCarona(revisoes(), r) && uuid2sExcluidos.has(r.elementoAposRevisao.uuid2)))
        .forEach(r => expect(uuidsVivos.has(r.elementoAposRevisao.uuid), `D (revisão ${r.revisao} sem dispositivo) em: ${passo}`).to.be.true);

      // E. Linha excluída dentro do bloco do pai: entre o pai e ela, só descendentes dele (pelo modelo; o recuo de agrupador e artigo é o mesmo).
      const porUuid = new Map(getDispositivoAndFilhosAsLista(estado().articulacao).map((d: any) => [d.uuid, d]));
      const descende = (uuid: number, uuidPai: number): boolean => {
        for (let d = porUuid.get(uuid)?.pai; d; d = d.pai) {
          if (d.uuid === uuidPai) return true;
        }
        return false;
      };
      linhas.forEach((l, x) => {
        const uuidPai = l.elemento.hierarquia?.pai?.uuid;
        const p = excluida(l) ? linhas.findIndex(o => o.elemento.uuid === uuidPai) : -1;
        if (p < 0) return;
        expect(p < x, `E (excluída antes do pai) em: ${passo}`).to.be.true;
        linhas.slice(p + 1, x).forEach(m => expect(excluida(m) || descende(m.elemento.uuid, uuidPai), `E (excluída fora do pai) em: ${passo}`).to.be.true);
      });
    };

    const despacha = async (descricao: string, acao: any): Promise<void> => {
      rootStore.dispatch(acao);
      await aguarda();
      const msg = estado().ui?.message;
      log.push(`${descricao}${msg?.descricao ? ` [mensagem: ${msg.descricao}]` : ''}`);
      verifica();
    };

    const revisaoDe = (id: string): RevisaoElemento => {
      const d = achaVivo(id);
      const r = d
        ? findRevisaoPropriaByElementoUuid(estado().revisoes, d.uuid)
        : revisoes().find(x => x.stateType === StateType.ElementoRemovido && isRevisaoPrincipal(x) && eDe(x.elementoAposRevisao.conteudo?.texto, id));
      if (!r) throw new Error(`revisão principal não encontrada: ${id} em: ${ondeEstou()}`);
      return r;
    };
    const recusarTodas = (): Promise<void> => despacha('recusar todas', rejeitarRevisaoAction.execute(undefined as any, undefined));

    const matriz: MatrizDeRevisao = {
      mover: (id, direcao) => despacha(`mover ${direcao} ${id}`, (direcao === 'abaixo' ? moverElementoAbaixoAction : moverElementoAcimaAction).execute(createElemento(porId(id)))),
      excluir: id => despacha(`excluir ${id}`, removerElementoAction.execute(createElemento(porId(id)), undefined)),
      alterar: id => {
        const e = createElemento(porId(id));
        e.conteudo!.texto = `ALT ${e.conteudo!.texto}`;
        return despacha(`alterar ${id}`, atualizarTextoElementoAction.execute(e));
      },
      incluirDepois: id => despacha(`incluir depois de ${id}`, adicionarElementoAction.execute(createElemento(porId(id)), `incluido ${++contador};`)),
      tab: id => despacha(`tab ${id}`, tabAction(createElemento(porId(id)))),
      shiftTab: id => despacha(`shift-tab ${id}`, shiftTabAction(createElemento(porId(id)))),
      aceitar: id => {
        const r = revisaoDe(id);
        return despacha(`aceitar ${id}`, aceitarRevisaoAction.execute(r.elementoAposRevisao as any, r));
      },
      recusar: id => {
        const r = revisaoDe(id);
        return despacha(`recusar ${id}`, rejeitarRevisaoAction.execute(r.elementoAposRevisao as any, r));
      },
      aceitarTodas: () => despacha('aceitar todas', aceitarRevisaoAction.execute(undefined as any, undefined)),
      recusarTodas,
      desfazer: () => despacha('desfazer', UndoAction()),
      refazer: () => despacha('refazer', redoAction()),
      voltaAoOriginal: async () => {
        await recusarTodas();
        expect(revisoes().length, `revisões depois de recusar todas em: ${ondeEstou()}`).to.equal(0);
        matriz.confereOriginal();
      },
      revisoesPrincipais: () => revisoes().filter(isRevisaoPrincipal),
      confereOriginal: () => expect(textosDaTela(), `texto original em: ${ondeEstou()}${diferenca(textosDaTela(), original)}`).to.deep.equal(original),
    };

    beforeEach(async () => {
      log = [];
      component = await fixture<LexmlEtaComponent>('<lexml-eta></lexml-eta>');
      (component as any).getParlamentares = async (): Promise<[]> => [];
      await component.abrirDocumentoArticulado(cenario.documento());
      component.setUsuario(new Usuario('Fulano de Tal', 'sf:fulano', 'FT'));
      editor = component.querySelector('lexml-eta-proposicao-editor');
      await editor.aguardarCarregamentoDasLinhas();
      await aguarda(50);
      quill = editor.quill;
      textoOriginal = {};
      cenario.ids.forEach(id => {
        const texto = normaliza(buscaDispositivoById(estado().articulacao, id)!.texto);
        expect(vivos().filter((d: any) => normaliza(d.texto) === texto).length, `texto único de ${id}`).to.equal(1);
        textoOriginal[id] = texto;
      });
      rootStore.dispatch(ativarDesativarRevisaoAction.execute());
      await aguarda();
      original = textosDaTela();
      verifica();
    });

    afterEach(() => {
      editor?.cancelarTimerOnChangePendente?.();
      estado().emRevisao && rootStore.dispatch(ativarDesativarRevisaoAction.execute());
    });

    definirSequencias(matriz);
  });
};
