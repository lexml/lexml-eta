import { expect } from '@open-wc/testing';
import { Artigo } from '../../../../src/model/dispositivo/dispositivo';
import { createElemento } from '../../../../src/model/elemento/elementoUtil';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { adicionarElementoAction } from '../../../../src/model/lexml/acao/adicionarElementoAction';
import { adicionarRemissaoExternaAction } from '../../../../src/model/lexml/acao/adicionarRemissaoExternaAction';
import { iniciarBlocoAlteracao } from '../../../../src/model/lexml/acao/blocoAlteracaoAction';
import { openArticulacaoAction } from '../../../../src/model/lexml/acao/openArticulacaoAction';
import { redoAction } from '../../../../src/model/lexml/acao/redoAction';
import { UndoAction } from '../../../../src/model/lexml/acao/undoAction';
import { createArticulacao, criaDispositivo } from '../../../../src/model/lexml/dispositivo/dispositivoLexmlFactory';
import { validaDispositivo } from '../../../../src/model/lexml/dispositivo/dispositivoValidator';
import { TipoDispositivo } from '../../../../src/model/lexml/tipo/tipoDispositivo';
import { AutoFix } from '../../../../src/model/lexml/util/mensagem';
import { RemissaoExternaValue } from '../../../../src/model/remissao';
import { elementoReducer } from '../../../../src/redux/elemento/reducer/elementoReducer';
import { State, StateType } from '../../../../src/redux/state';

const URN_LEI_14133 = 'urn:lex:br:federal:lei:2021-04-01;14133';
const URN_LEI_8666 = 'urn:lex:br:federal:lei:1993-06-21;8666';
const TEXTO = 'A Lei nº 14.133, passa a vigorar com as seguintes alterações:';
const TEXTO_DUAS = 'A Lei nº 14.133 e a Lei nº 8.666, passa a vigorar com as seguintes alterações:';

let artigo: Artigo;
let outro: Artigo;
let state: State;

const remissao = (refId: string, targetUrn: string, textoRef?: string, sourceUuid = artigo.uuid): RemissaoExternaValue => ({
  refId,
  targetUrn,
  targetNomeNorma: '',
  textoRef,
  sourceUuid,
});

const abre = (texto: string): void => {
  const articulacao = createArticulacao();
  artigo = criaDispositivo(articulacao, TipoDispositivo.artigo.tipo) as Artigo;
  outro = criaDispositivo(articulacao, TipoDispositivo.artigo.tipo) as Artigo;
  artigo.texto = texto;
  outro.texto = 'Esta Lei entra em vigor na data de sua publicação.';
  articulacao.renumeraArtigos();
  state = elementoReducer({}, openArticulacaoAction(articulacao));
};

const registra = (...valores: RemissaoExternaValue[]): void => {
  state.remissoesExternas = Object.fromEntries(valores.map(v => [v.refId, v]));
};

const base = (): string => artigo.alteracoes?.base ?? '';
const temAlerta = (): boolean => validaDispositivo(artigo).some(m => m.descricao === AutoFix.INFORMAR_NORMA);
const alertaNosEventos = (): boolean =>
  state.ui!.events.some(ev => ev.elementos?.some(e => e.uuid === artigo.uuid && e.mensagens?.some(m => m.descricao === AutoFix.INFORMAR_NORMA)));
const atual = (texto = artigo.texto): any => ({ ...createElemento(artigo), conteudo: { texto } });

const porMenu = (texto?: string): any => iniciarBlocoAlteracao.execute(atual(texto));
const porEnter = (texto?: string): any => adicionarElementoAction.execute(atual(texto), '');

describe('Norma alterada preenchida ao criar o bloco de alteração (#1112)', () => {
  [
    { nome: 'menu', acao: porMenu },
    { nome: 'Enter', acao: porEnter },
  ].forEach(({ nome, acao }) => {
    describe(`por ${nome}`, () => {
      it('preenche com a única remissão do registro', () => {
        abre(TEXTO);
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));

        state = elementoReducer(state, acao());

        expect(artigo.hasAlteracao()).to.equal(true);
        expect(base()).to.equal(URN_LEI_14133);
        expect(temAlerta()).to.equal(false);
        expect(alertaNosEventos()).to.equal(false);
      });

      it('preenche com remissão manual sobre texto que não cita a norma', () => {
        abre('A norma em vigor, passa a vigorar com as seguintes alterações:');
        registra(remissao('r1', URN_LEI_14133, 'norma em vigor'));

        state = elementoReducer(state, acao());

        expect(base()).to.equal(URN_LEI_14133);
      });

      it('preenche com remissão cujo link veio do arquivo', () => {
        abre(`A <a class="lexml-remissao-externa" href="#" data-urn="${URN_LEI_14133}">Lei nº 14.133</a>, passa a vigorar com as seguintes alterações:`);

        state = elementoReducer(state, acao());

        expect(base()).to.equal(URN_LEI_14133);
        expect(temAlerta()).to.equal(false);
      });

      it('considera o texto trazido pela ação, e o evento de validação sai sem o alerta', () => {
        abre('Texto anterior');
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));

        state = elementoReducer(state, acao(TEXTO));

        expect(base()).to.equal(URN_LEI_14133);
        const validado = state.ui!.events.find(e => e.stateType === StateType.ElementoValidado)?.elementos?.some(e => e.uuid === artigo.uuid);
        expect(validado).to.equal(true);
        expect(alertaNosEventos()).to.equal(false);
      });

      it('não preenche sem remissão', () => {
        abre(TEXTO);

        state = elementoReducer(state, acao());

        expect(artigo.hasAlteracao()).to.equal(true);
        expect(base()).to.equal('');
        expect(temAlerta()).to.equal(true);
      });

      it('não preenche com duas remissões', () => {
        abre(TEXTO_DUAS);
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'), remissao('r2', URN_LEI_8666, 'Lei nº 8.666'));

        state = elementoReducer(state, acao());

        expect(base()).to.equal('');
        expect(temAlerta()).to.equal(true);
      });

      it('ignora remissão órfã e de outro artigo', () => {
        abre(TEXTO);
        registra(remissao('orfa', URN_LEI_8666, 'Lei nº 8.666'), remissao('outra', URN_LEI_8666, 'Lei nº 14.133', outro.uuid));

        state = elementoReducer(state, acao());

        expect(base()).to.equal('');
        expect(temAlerta()).to.equal(true);
      });

      it('com detecção em andamento não preenche, e a remissão criada depois preenche', () => {
        abre(TEXTO);
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));

        state = elementoReducer(state, { ...acao(), aguardarDeteccaoExterna: true });
        expect(artigo.hasAlteracao()).to.equal(true);
        expect(base()).to.equal('');

        state = elementoReducer(state, adicionarRemissaoExternaAction(remissao('r2', URN_LEI_14133, 'Lei nº 14.133'), 1));
        expect(base()).to.equal(URN_LEI_14133);
      });

      it('com detecção em andamento que acha outra norma, continua sem preencher', () => {
        abre(TEXTO_DUAS);
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));

        state = elementoReducer(state, { ...acao(), aguardarDeteccaoExterna: true });
        state = elementoReducer(state, adicionarRemissaoExternaAction(remissao('r2', URN_LEI_14133, 'Lei nº 14.133'), 2));
        state = elementoReducer(state, adicionarRemissaoExternaAction(remissao('r3', URN_LEI_8666, 'Lei nº 8.666'), 2));

        expect(base()).to.equal('');
      });

      it('desfazer remove o bloco num só passo e refazer devolve a norma', () => {
        abre(TEXTO);
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));
        const passos = state.past?.length ?? 0;

        state = elementoReducer(state, acao());
        expect(state.past!.length).to.equal(passos + 1);

        state = elementoReducer(state, UndoAction());
        expect(artigo.hasAlteracao()).to.equal(false);

        state = elementoReducer(state, redoAction());
        expect(artigo.hasAlteracao()).to.equal(true);
        expect(base()).to.equal(URN_LEI_14133);
      });

      it('desfazer e refazer com mudança de texto na mesma ação devolve a norma', () => {
        abre('Texto anterior');
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));

        state = elementoReducer(state, acao(TEXTO));
        state = elementoReducer(state, UndoAction());
        expect(artigo.hasAlteracao()).to.equal(false);
        expect(artigo.texto).to.equal('Texto anterior');

        state = elementoReducer(state, redoAction());
        expect(artigo.texto).to.equal(TEXTO);
        expect(base()).to.equal(URN_LEI_14133);
      });

      it('em modo de revisão não marca o artigo pela norma preenchida', () => {
        abre(TEXTO);
        registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));
        state = elementoReducer(state, { type: ATIVAR_DESATIVAR_REVISAO });

        state = elementoReducer(state, acao());

        expect(base()).to.equal(URN_LEI_14133);
        expect(state.revisoes!.length).to.be.greaterThan(0);
        expect(state.revisoes!.some((r: any) => r.elementoAposRevisao?.uuid === artigo.uuid)).to.equal(false);
      });
    });
  });

  it('não preenche a norma de bloco que já existe ao incluir outro dispositivo nele', () => {
    abre(TEXTO);
    state = elementoReducer(state, porEnter());
    expect(base()).to.equal('');

    registra(remissao('r1', URN_LEI_14133, 'Lei nº 14.133'));
    state = elementoReducer(state, porEnter());

    expect(artigo.alteracoes!.filhos.length).to.equal(2);
    expect(base()).to.equal('');
  });
});
