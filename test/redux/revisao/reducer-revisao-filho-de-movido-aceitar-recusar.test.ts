// #1117, grupo 4: aceitar e recusar o dispositivo movido/transformado e as revisões próprias dos subordinados.
import { expect } from '@open-wc/testing';
import { State, StateType } from '../../../src/redux/state';
import { MPV_905_2019 } from '../../doc/mpv_905_2019';
import { buildProjetoNormaFromJsonix } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { ADICIONAR_ELEMENTO } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { TAB } from '../../../src/model/lexml/acao/tabAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { REJEITAR_REVISAO } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { ACEITAR_REVISAO } from '../../../src/model/lexml/acao/aceitarRevisaoAction';
import { buscaDispositivoById, getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { Elemento } from '../../../src/model/elemento';
import { findRevisaoPropriaByElementoUuid, isRevisaoPrincipal } from '../../../src/redux/elemento/util/revisaoUtil';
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
    .map(r => r.revisao ?? '')
    .sort();
const propriaDe = (id: string): RevisaoElemento | undefined => findRevisaoPropriaByElementoUuid(s.revisoes, dispositivo(id)!.uuid);
const exclusao = (): RevisaoElemento => revisoes().find(r => r.stateType === StateType.ElementoRemovido)!;
// Texto e tipo dos subordinados vivos do dispositivo (sem o caput).
const vivos = (id: string): string[] =>
  getDispositivoAndFilhosAsLista(dispositivo(id))
    .slice(1)
    .filter((d: any) => d.tipo !== 'Caput')
    .map((d: any) => `${d.tipo}: ${d.texto}`);

describe('#1117 grupo 4 — aceitar a movimentação (task 4.1)', () => {
  beforeEach(() => {
    abre();
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
  });

  it('com inciso excluído: o artigo fica sem marca e o inciso continua excluído, pendente', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    despacha({ type: ACEITAR_REVISAO, revisao: propriaDe('art11') });
    expect(propriaDe('art11')).to.be.undefined;
    expect(principais()).to.deep.equal(['excluido']);
    expect(exclusao().elementoAposRevisao.hierarquia!.pai!.uuid).to.equal(dispositivo('art11').uuid);
  });
});

describe('#1117 grupo 4 — recusar a movimentação ou a transformação (task 4.2)', () => {
  beforeEach(() => abre());

  it('com inciso incluído: o artigo volta com o inciso incluído, ainda pendente', () => {
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    despacha({ type: ADICIONAR_ELEMENTO, atual: el('art11_cpt_inc1'), novo: { tipo: 'Inciso' } });
    altera('art11_cpt_inc2', 'inciso novo;');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art11') });
    expect(texto('art10_cpt_inc2')).to.equal('inciso novo;');
    expect(principais()).to.deep.equal(['adicionado']);
    expect(propriaDe('art10_cpt_inc2')!.revisao).to.equal('adicionado');
  });

  it('transformação com alínea alterada: volta aos tipos anteriores e o inciso mantém a alteração pendente', () => {
    const original = texto('art15_par1_inc1');
    despacha({ type: TAB, atual: el('art15_par1') });
    altera('art15_cpt_inc1_ali1', 'alínea alterada;');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art15_cpt_inc1') });
    expect(dispositivo('art15_par1').tipo).to.equal('Paragrafo');
    expect(dispositivo('art15_par1_inc1').tipo).to.equal('Inciso');
    expect(texto('art15_par1_inc1')).to.equal('alínea alterada;');
    expect(principais()).to.deep.equal(['alterado']);
    expect(propriaDe('art15_par1_inc1')!.elementoAposRevisao.tipo).to.equal('Inciso');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art15_par1_inc1') });
    expect(texto('art15_par1_inc1')).to.equal(original);
    expect(revisoes()).to.be.empty;
  });

  it('transformação com alínea excluída: o excluído volta a inciso excluído, e recusar a exclusão o devolve como inciso', () => {
    const textoExcluido = texto('art15_par1_inc1');
    despacha({ type: TAB, atual: el('art15_par1') });
    despacha({ type: REMOVER_ELEMENTO, atual: el('art15_cpt_inc1_ali1') });
    expect(exclusao().elementoAposRevisao.tipo).to.equal('Alinea');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art15_cpt_inc1') });
    expect(exclusao().elementoAposRevisao.tipo).to.equal('Inciso');
    expect(exclusao().elementoAposRevisao.hierarquia!.pai!.uuid).to.equal(dispositivo('art15_par1').uuid);
    despacha({ type: REJEITAR_REVISAO, revisao: exclusao() });
    expect(dispositivo('art15_par1_inc1').tipo).to.equal('Inciso');
    expect(texto('art15_par1_inc1')).to.equal(textoExcluido);
    expect(revisoes()).to.be.empty;
  });

  it('transformação com alínea incluída (sem carona): a incluída volta como inciso, ainda pendente', () => {
    const quantos = dispositivo('art15_par1').filhos.length;
    despacha({ type: TAB, atual: el('art15_par1') });
    despacha({ type: ADICIONAR_ELEMENTO, atual: el('art15_cpt_inc1_ali1'), novo: { tipo: 'Alinea' } });
    altera('art15_cpt_inc1_ali2', 'alínea nova;');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art15_cpt_inc1') });
    expect(dispositivo('art15_par1').filhos.map((f: any) => f.tipo)).to.deep.equal(Array(quantos + 1).fill('Inciso'));
    expect(texto('art15_par1_inc2')).to.equal('alínea nova;');
    expect(principais()).to.deep.equal(['adicionado']);
    expect(propriaDe('art15_par1_inc2')!.elementoAposRevisao.tipo).to.equal('Inciso');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art15_par1_inc2') });
    expect(dispositivo('art15_par1').filhos).to.have.length(quantos);
    expect(revisoes()).to.be.empty;
  });
});

describe('#1117 grupo 4 — desfazer e refazer a recusa e a aceitação do pai (task 4.3)', () => {
  beforeEach(() => {
    abre();
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    altera('art11_cpt_inc1', 'inciso alterado;');
  });

  it('recusar, desfazer e refazer a recusa mantém a revisão própria do inciso', () => {
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art11') });
    despacha({ type: UNDO });
    expect(principais()).to.deep.equal(['alterado', 'movido;10']);
    expect(texto('art11_cpt_inc1')).to.equal('inciso alterado;');
    despacha({ type: REDO });
    expect(principais()).to.deep.equal(['alterado']);
    expect(texto('art10_cpt_inc1')).to.equal('inciso alterado;');
    expect(propriaDe('art10_cpt_inc1')!.revisao).to.equal('alterado');
  });

  it('aceitar, desfazer e refazer a aceitação mantém a revisão própria do inciso', () => {
    despacha({ type: ACEITAR_REVISAO, revisao: propriaDe('art11') });
    despacha({ type: UNDO });
    expect(principais()).to.deep.equal(['alterado', 'movido;10']);
    despacha({ type: REDO });
    expect(principais()).to.deep.equal(['alterado']);
    expect(propriaDe('art11_cpt_inc1')!.revisao).to.equal('alterado');
  });

  it('sequência longa: cada passo desfeito e refeito volta ao mesmo estado', () => {
    const fotografa = (): string =>
      JSON.stringify({
        texto: getDispositivoAndFilhosAsLista(s.articulacao!)
          .filter((d: any) => ['Artigo', 'Inciso'].includes(d.tipo) && /^art1[0-2]/.test(d.id))
          .map((d: any) => `${d.id}=${d.texto}`),
        principais: principais(),
      });
    const estados = [fotografa()];
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11') });
    estados.push(fotografa());
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art12') });
    estados.push(fotografa());

    despacha({ type: UNDO });
    expect(fotografa()).to.equal(estados[1]);
    despacha({ type: UNDO });
    expect(fotografa()).to.equal(estados[0]);
    despacha({ type: REDO });
    expect(fotografa()).to.equal(estados[1]);
    despacha({ type: REDO });
    expect(fotografa()).to.equal(estados[2]);
  });
});

describe('#1117 grupo 5 — aceitar e recusar todas (task 5.1)', () => {
  let original1: string;
  let original2: string;

  beforeEach(() => {
    abre();
    original1 = texto('art10_cpt_inc1');
    original2 = texto('art10_cpt_inc2');
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
  });

  it('recusar todas com inciso excluído: o artigo volta com o inciso no texto e sem linha excluída', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    despacha({ type: REJEITAR_REVISAO });
    expect(vivos('art10')).to.deep.equal([`Inciso: ${original1}`, `Inciso: ${original2}`]);
    expect(revisoes()).to.be.empty;
  });

  it('recusar todas com inciso alterado e excluído', () => {
    altera('art11_cpt_inc2', 'inciso II alterado;');
    despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    despacha({ type: REJEITAR_REVISAO });
    expect(vivos('art10')).to.deep.equal([`Inciso: ${original1}`, `Inciso: ${original2}`]);
    expect(revisoes()).to.be.empty;
  });

  it('recusar todas com grupo aninhado (inciso com alíneas movido dentro de artigo movido)', () => {
    abre();
    const antes = vivos('art9');
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art9') });
    despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('art10_cpt_inc3') });
    altera('art10_cpt_inc2_ali1', 'alínea alterada;');
    despacha({ type: REJEITAR_REVISAO });
    expect(vivos('art9')).to.deep.equal(antes);
    expect(revisoes()).to.be.empty;
  });

  it('desfazer o recusar todas devolve as revisões, e refazê-lo as recusa de novo', () => {
    altera('art11_cpt_inc1', 'inciso alterado;');
    despacha({ type: REJEITAR_REVISAO });
    despacha({ type: UNDO });
    expect(principais()).to.deep.equal(['alterado', 'movido;10']);
    expect(texto('art11_cpt_inc1')).to.equal('inciso alterado;');
    despacha({ type: REDO });
    expect(texto('art10_cpt_inc1')).to.equal(original1);
    expect(revisoes()).to.be.empty;
  });
});

describe('#1117 grupo 4 — aceitar e recusar a revisão própria do subordinado (task 4.4)', () => {
  let original: string;

  beforeEach(() => {
    abre();
    original = texto('art10_cpt_inc1');
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
  });

  it('recusar a alteração do inciso mantém a movimentação do artigo', () => {
    altera('art11_cpt_inc1', 'inciso alterado;');
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art11_cpt_inc1') });
    expect(texto('art11_cpt_inc1')).to.equal(original);
    expect(principais()).to.deep.equal(['movido;10']);
  });

  it('aceitar a alteração do inciso e depois recusar a movimentação: o inciso volta com o texto alterado, sem marca', () => {
    altera('art11_cpt_inc1', 'inciso alterado;');
    despacha({ type: ACEITAR_REVISAO, revisao: propriaDe('art11_cpt_inc1') });
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art11') });
    expect(texto('art10_cpt_inc1')).to.equal('inciso alterado;');
    expect(revisoes()).to.be.empty;
  });

  it('recusar a exclusão do inciso o devolve no lugar original dentro do artigo movido', () => {
    const antes = vivos('art11');
    despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    despacha({ type: REJEITAR_REVISAO, revisao: exclusao() });
    expect(vivos('art11')).to.deep.equal(antes);
    expect(principais()).to.deep.equal(['movido;10']);
  });

  it('recusar a inclusão de inciso no artigo movido o tira do texto e mantém a movimentação', () => {
    const antes = vivos('art11');
    despacha({ type: ADICIONAR_ELEMENTO, atual: el('art11_cpt_inc1'), novo: { tipo: 'Inciso' } });
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art11_cpt_inc2') });
    expect(vivos('art11')).to.deep.equal(antes);
    expect(principais()).to.deep.equal(['movido;10']);
  });
});
