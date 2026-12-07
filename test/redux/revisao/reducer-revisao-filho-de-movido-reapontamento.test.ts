// #1117, grupo 3: reapontamento das revisões próprias e linha excluída que acompanha o pai movido ou transformado.
import { expect } from '@open-wc/testing';
import { State, StateEvent, StateType } from '../../../src/redux/state';
import { MPV_905_2019 } from '../../doc/mpv_905_2019';
import { buildProjetoNormaFromJsonix } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { TAB } from '../../../src/model/lexml/acao/tabAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { REJEITAR_REVISAO } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { buscaDispositivoById, getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { Elemento } from '../../../src/model/elemento';
import { findRevisaoPropriaByElementoUuid, findRevisoesDeCaronaByElementoUuid, isRevisaoPrincipal } from '../../../src/redux/elemento/util/revisaoUtil';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';

let s: State;

const abre = (): void => {
  const pn = buildProjetoNormaFromJsonix(MPV_905_2019);
  s = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: pn.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
  s = elementoReducer(s, { type: ATIVAR_DESATIVAR_REVISAO });
};
const dispositivo = (id: string): any => buscaDispositivoById(s.articulacao!, id);
const el = (id: string): Elemento => createElemento(dispositivo(id)!);
const despacha = (acao: any): void => {
  s = elementoReducer(s, acao);
};
const altera = (id: string, texto: string): void => {
  const e = el(id);
  e.conteudo!.texto = texto;
  despacha({ type: ATUALIZAR_TEXTO_ELEMENTO, atual: e });
};
const texto = (id: string): string => dispositivo(id)?.texto ?? '';
const revisoes = (): RevisaoElemento[] => (s.revisoes ?? []) as RevisaoElemento[];
const principais = (): string[] =>
  revisoes()
    .filter(isRevisaoPrincipal)
    .map(r => r.revisao ?? '');
const propriaDe = (id: string): RevisaoElemento | undefined => findRevisaoPropriaByElementoUuid(s.revisoes, dispositivo(id)!.uuid);
const exclusoes = (): RevisaoElemento[] => revisoes().filter(r => r.stateType === StateType.ElementoRemovido);
const eventos = (tipo: StateType): StateEvent[] => (s.ui?.events ?? []).filter(ev => ev.stateType === tipo);
const uuidsNoHistoricoRecente = (): number[] => ((s.past?.slice(-1)[0] as any as StateEvent[]) ?? []).flatMap(ev => (ev.elementos ?? []).map(e => e.uuid!));
const textosVivos = (id: string): string[] =>
  getDispositivoAndFilhosAsLista(dispositivo(id))
    .slice(1)
    .filter((d: any) => d.tipo !== 'Caput')
    .map((d: any) => d.texto);

describe('#1117 grupo 3 — revisão própria de subordinado acompanha o pai (task 3.1)', () => {
  let original: string;

  beforeEach(() => {
    abre();
    original = texto('art10_cpt_inc1');
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    altera('art11_cpt_inc1', 'inciso alterado;');
  });

  it('mover de novo o artigo mantém uma única revisão de movimentação e a revisão própria do inciso apontando para ele', () => {
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11') });
    expect(principais().sort()).to.deep.equal(['alterado', 'movido;10']);
    expect(propriaDe('art12_cpt_inc1')!.elementoAposRevisao.uuid).to.equal(dispositivo('art12_cpt_inc1').uuid);
  });

  it('depois de mover de novo, recusar a alteração do inciso devolve o texto original', () => {
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11') });
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art12_cpt_inc1') });
    expect(texto('art12_cpt_inc1')).to.equal(original);
    expect(principais()).to.deep.equal(['movido;10']);
  });

  it('desfazer e refazer a nova movimentação mantém a revisão própria do inciso', () => {
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11') });
    despacha({ type: UNDO });
    expect(propriaDe('art11_cpt_inc1')!.revisao).to.equal('alterado');
    expect(propriaDe('art11_cpt_inc1')!.elementoAposRevisao.uuid).to.equal(dispositivo('art11_cpt_inc1').uuid);
    despacha({ type: REDO });
    expect(propriaDe('art12_cpt_inc1')!.revisao).to.equal('alterado');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art12_cpt_inc1') });
    expect(texto('art12_cpt_inc1')).to.equal(original);
  });
});

describe('#1117 grupo 3 — mover e transformar com revisão própria no subordinado (task 3.1)', () => {
  it('alterar inciso de parágrafo e transformar o parágrafo: a revisão própria continua recusável', () => {
    abre();
    const original = texto('art15_par1_inc1');
    altera('art15_par1_inc1', 'inciso alterado;');
    despacha({ type: TAB, atual: el('art15_par1') });
    expect(propriaDe('art15_cpt_inc1_ali1')!.revisao).to.equal('alterado');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art15_cpt_inc1_ali1') });
    expect(texto('art15_cpt_inc1_ali1')).to.equal(original);
  });
});

describe('#1117 grupo 3 — linha excluída acompanha o pai movido (tasks 3.2 e 3.3)', () => {
  let textoInciso1: string;
  let textoInciso2: string;

  beforeEach(() => {
    abre();
    textoInciso1 = texto('art10_cpt_inc1');
    textoInciso2 = texto('art10_cpt_inc2');
  });

  const verificaExcluidoDentroDe = (idArtigo: string): void => {
    const artigo = dispositivo(idArtigo);
    const exclusao = exclusoes()[0];
    expect(exclusoes()).to.have.length(1);
    expect(exclusao.elementoAposRevisao.hierarquia!.pai!.uuid).to.equal(artigo.uuid);
    expect(exclusao.elementoAposRevisao.elementoAnteriorNaSequenciaDeLeitura!.uuid).to.equal(artigo.uuid);
    expect(exclusao.elementoAposRevisao.lexmlId).to.equal(`${idArtigo}_cpt_inc1`);
    // Nunca volta como vivo: o artigo só tem o inciso que não foi excluído.
    expect(textosVivos(idArtigo)).to.deep.equal([textoInciso2]);
  };

  it('excluir o inciso e mover o artigo é permitido; a linha excluída vai junto', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art10_cpt_inc1') });
    const uuidAntigo = exclusoes()[0].elementoAposRevisao.uuid!;
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    expect(s.ui?.message).to.be.undefined;
    verificaExcluidoDentroDe('art11');

    const uuidNovo = exclusoes()[0].elementoAposRevisao.uuid!;
    expect(uuidNovo).to.not.equal(uuidAntigo);
    expect(eventos(StateType.ElementoRemovido).some(ev => ev.elementos!.some(e => e.uuid === uuidAntigo))).to.be.true;
    expect(eventos(StateType.ElementoIncluido).some(ev => ev.elementos!.some(e => e.uuid === uuidNovo && (e.revisao as RevisaoElemento)?.stateType === StateType.ElementoRemovido)))
      .to.be.true;
    // O par da linha excluída é só de tela: não entra no histórico.
    expect(uuidsNoHistoricoRecente()).to.not.include(uuidAntigo);
    expect(uuidsNoHistoricoRecente()).to.not.include(uuidNovo);
  });

  it('mover, excluir o inciso e mover de novo é permitido; a linha excluída vai junto', () => {
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11') });
    expect(s.ui?.message).to.be.undefined;
    verificaExcluidoDentroDe('art12');
    expect(principais().sort()).to.deep.equal(['excluido', 'movido;10']);
  });

  it('desfazer e refazer a movimentação nunca recria o excluído como vivo', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art10_cpt_inc1') });
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    despacha({ type: UNDO });
    verificaExcluidoDentroDe('art10');
    despacha({ type: REDO });
    verificaExcluidoDentroDe('art11');
  });

  it('recusar a exclusão depois de mover devolve o inciso no lugar original dentro do artigo movido', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art10_cpt_inc1') });
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    despacha({ type: REJEITAR_REVISAO, revisao: exclusoes()[0] });
    expect(textosVivos('art11')).to.deep.equal([textoInciso1, textoInciso2]);
    expect(principais()).to.deep.equal(['movido;10']);
  });
});

describe('#1117 grupo 3 — transformação com subordinado excluído (task 3.4)', () => {
  beforeEach(() => {
    abre();
    despacha({ type: REMOVER_ELEMENTO, atual: el('art15_par1_inc1') });
    despacha({ type: TAB, atual: el('art15_par1') });
  });

  it('o inciso excluído passa a alínea excluída dentro do inciso resultante', () => {
    const exclusao = exclusoes()[0];
    expect(exclusao.elementoAposRevisao.tipo).to.equal('Alinea');
    expect(exclusao.elementoAntesRevisao!.tipo).to.equal('Alinea');
    expect(exclusao.elementoAposRevisao.hierarquia!.pai!.uuid).to.equal(dispositivo('art15_cpt_inc1').uuid);
    expect(isRevisaoPrincipal(exclusao)).to.be.true;
  });

  it('recusar a exclusão devolve o dispositivo como alínea, no lugar original', () => {
    const textoExcluido = exclusoes()[0].elementoAposRevisao.conteudo!.texto;
    despacha({ type: REJEITAR_REVISAO, revisao: exclusoes()[0] });
    expect(dispositivo('art15_cpt_inc1_ali1').tipo).to.equal('Alinea');
    expect(texto('art15_cpt_inc1_ali1')).to.equal(textoExcluido);
    expect(findRevisoesDeCaronaByElementoUuid(s.revisoes, dispositivo('art15_cpt_inc1_ali1').uuid)).to.be.empty;
  });
});
