// Caracterização do comportamento ANTERIOR à #1117 (revisão de filho de dispositivo movido presa à do pai).
// Cada caso descreve o que acontece hoje; a correção deve inverter conscientemente os que forem defeito.
import { expect } from '@open-wc/testing';
import { State } from '../../../src/redux/state';
import { MPV_905_2019 } from '../../doc/mpv_905_2019';
import { MPV_1234_2024 } from '../../doc/mpv_1234_2024';
import { buildProjetoNormaFromJsonix, lerRevisoesArticulacao } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { montaRevisoesArticulacao } from '../../../src/model/lexml/documento/conversor/revisaoArticulacao';
import { reconstroiRevisoes } from '../../../src/model/lexml/documento/conversor/reconstroiRevisoes';
import { criarDocumentoArticulado } from '../../../src/model/lexml/documento/documentoArticulado';
import { aplicarRevisoesAction } from '../../../src/model/lexml/acao/aplicarRevisoes';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { ADICIONAR_ELEMENTO } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { ATUALIZAR_TITULO_DISPOSITIVO } from '../../../src/model/lexml/acao/atualizarTituloDispositivoAction';
import { TAB } from '../../../src/model/lexml/acao/tabAction';
import { RENUMERAR_ELEMENTO } from '../../../src/model/lexml/acao/renumerarElementoAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { REJEITAR_REVISAO, rejeitarRevisaoAction } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { ACEITAR_REVISAO, aceitarRevisaoAction } from '../../../src/model/lexml/acao/aceitarRevisaoAction';
import { buscaDispositivoById } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { Elemento } from '../../../src/model/elemento';
import {
  findRevisaoByElementoUuid,
  findRevisaoExibidaByElementoUuid,
  findRevisaoPropriaByElementoUuid,
  findRevisoesByElementoUuid,
  findRevisoesDeCaronaByElementoUuid,
  isRevisaoPrincipal,
} from '../../../src/redux/elemento/util/revisaoUtil';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';

const URN = 'urn:lex:br:senado.federal:projeto.lei:2026;1';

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
const revisaoDe = (id: string): RevisaoElemento | undefined => findRevisaoExibidaByElementoUuid(s.revisoes, dispositivo(id)!.uuid);
const propriaDe = (id: string): RevisaoElemento | undefined => findRevisaoPropriaByElementoUuid(s.revisoes, dispositivo(id)!.uuid);
const caronasDe = (id: string): string[] => findRevisoesDeCaronaByElementoUuid(s.revisoes, dispositivo(id)!.uuid).map(r => r.revisao ?? '');
const revisaoDoMovido = (id: string): RevisaoElemento => propriaDe(id)!;

// Botões aceitar/recusar do elemento no último lote de eventos.
const temAceitarRecusar = (id: string): boolean => {
  const uuid = dispositivo(id)!.uuid;
  const e = (s.ui?.events ?? [])
    .flatMap(ev => ev.elementos ?? [])
    .filter(x => x?.uuid === uuid)
    .pop();
  return !!e?.acoesPossiveis?.includes(aceitarRevisaoAction) && !!e?.acoesPossiveis?.includes(rejeitarRevisaoAction);
};

const gravadas = (): Array<{ ref?: string; revisao: string }> =>
  (montaRevisoesArticulacao(s)?.revisoesArticulacao.revisaoArticulacao ?? []).map((r: any) => ({ ref: r.refIdDispositivo, revisao: r.revisao }));

const salvaEReabre = (): State => {
  const documento = criarDocumentoArticulado(s.articulacao!.projetoNorma!, URN, {}, {}, {});
  const pn = buildProjetoNormaFromJsonix(documento, true);
  const aberto = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: pn.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
  const lidas = lerRevisoesArticulacao(montaRevisoesArticulacao(s)!);
  return elementoReducer(aberto, aplicarRevisoesAction.execute(reconstroiRevisoes(aberto.articulacao!, lidas)));
};

describe('#1117 caracterização — artigo movido com incisos (art. 10 da MPV 905/2019 movido para baixo)', () => {
  let textoOriginalInciso1: string;

  beforeEach(() => {
    abre();
    textoOriginalInciso1 = texto('art10_cpt_inc1');
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
  });

  describe('só a movimentação', () => {
    it('gera uma revisão principal no artigo e uma subordinada "movido;<posição local>" em cada inciso', () => {
      expect(principais()).to.deep.equal(['movido;10']);
      expect(revisoes().map(r => `${r.elementoAposRevisao.lexmlId}:${r.revisao}`)).to.deep.equal(['art11:movido;10', 'art11_cpt_inc1:movido;1', 'art11_cpt_inc2:movido;2']);
      expect(revisaoDe('art11_cpt_inc1')!.idRevisaoElementoPrincipal).to.equal(revisaoDoMovido('art11').id);
    });

    it('só o artigo tem aceitar/recusar', () => {
      expect(temAceitarRecusar('art11')).to.be.true;
      expect(temAceitarRecusar('art11_cpt_inc1')).to.be.false;
    });

    it('remover o próprio artigo movido é recusado', () => {
      despacha({ type: REMOVER_ELEMENTO, atual: el('art11') });
      expect(s.ui?.message?.descricao).to.equal('Não é possível remover dispositivo movido em modo de revisão.');
    });
  });

  describe('alteração de texto do inciso', () => {
    beforeEach(() => altera('art11_cpt_inc1', 'inciso alterado;'));

    it('o inciso ganha revisão própria "alterado"; a carona da movimentação fica como estava (task 2.1)', () => {
      expect(propriaDe('art11_cpt_inc1')!.revisao).to.equal('alterado');
      expect(caronasDe('art11_cpt_inc1')).to.deep.equal(['movido;1']);
      expect(revisaoDe('art11_cpt_inc1')).to.equal(propriaDe('art11_cpt_inc1'));
      expect(principais()).to.deep.equal(['movido;10', 'alterado']);
    });

    it('o inciso tem aceitar/recusar (task 2.1)', () => {
      expect(temAceitarRecusar('art11_cpt_inc1')).to.be.true;
    });

    it('ao salvar, a alteração do inciso é gravada como revisão própria (task 2.1; ordem e estado anterior conferidos na 6.1)', () => {
      expect(gravadas()).to.deep.equal([
        { ref: 'art11', revisao: 'movido;10' },
        { ref: 'art11_cpt_inc1', revisao: 'alterado' },
      ]);
    });

    it('ao reabrir, o inciso tem a revisão própria "alterado" (task 2.1; ida e volta completa na 6.2)', () => {
      const reaberto = salvaEReabre();
      const inciso = buscaDispositivoById(reaberto.articulacao!, 'art11_cpt_inc1')!;
      expect(inciso.texto).to.equal('inciso alterado;');
      expect(findRevisaoPropriaByElementoUuid(reaberto.revisoes, inciso.uuid)?.revisao).to.equal('alterado');
    });

    it('voltar ao texto original remove a revisão própria (task 2.1)', () => {
      altera('art11_cpt_inc1', textoOriginalInciso1);
      expect(propriaDe('art11_cpt_inc1')).to.be.undefined;
      expect(principais()).to.deep.equal(['movido;10']);
    });

    it('desfazer a alteração remove a revisão própria (task 2.1)', () => {
      despacha({ type: UNDO });
      expect(texto('art11_cpt_inc1')).to.equal(textoOriginalInciso1);
      expect(propriaDe('art11_cpt_inc1')).to.be.undefined;
      expect(principais()).to.deep.equal(['movido;10']);
    });

    it('recusar a movimentação do artigo mantém a alteração do inciso, pendente (task 4.2)', () => {
      despacha({ type: REJEITAR_REVISAO, revisao: revisaoDoMovido('art11') });
      expect(texto('art10_cpt_inc1')).to.equal('inciso alterado;');
      expect(revisoes().map(r => r.revisao)).to.deep.equal(['alterado']);
      expect(propriaDe('art10_cpt_inc1')!.elementoAposRevisao.uuid).to.equal(dispositivo('art10_cpt_inc1').uuid);
      expect(temAceitarRecusar('art10_cpt_inc1')).to.be.true;
      despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art10_cpt_inc1') });
      expect(texto('art10_cpt_inc1')).to.equal(textoOriginalInciso1);
      expect(revisoes()).to.be.empty;
    });

    it('aceitar a movimentação do artigo mantém a revisão própria do inciso (D6; conferido na 4.1)', () => {
      despacha({ type: ACEITAR_REVISAO, revisao: revisaoDoMovido('art11') });
      expect(texto('art11_cpt_inc1')).to.equal('inciso alterado;');
      expect(revisoes().map(r => r.revisao)).to.deep.equal(['alterado']);
      expect(principais()).to.deep.equal(['alterado']);
    });

    it('recusar a movimentação e desfazer a recusa devolvem o grupo com a alteração', () => {
      despacha({ type: REJEITAR_REVISAO, revisao: revisaoDoMovido('art11') });
      despacha({ type: UNDO });
      expect(texto('art11_cpt_inc1')).to.equal('inciso alterado;');
      expect(principais().sort()).to.deep.equal(['alterado', 'movido;10']);
    });

    it('desfazer a alteração e a movimentação não deixa revisão', () => {
      despacha({ type: UNDO });
      despacha({ type: UNDO });
      expect(texto('art10_cpt_inc1')).to.equal(textoOriginalInciso1);
      expect(revisoes()).to.be.empty;
    });
  });

  describe('exclusão do inciso', () => {
    let uuidInciso1: number;

    beforeEach(() => {
      uuidInciso1 = dispositivo('art11_cpt_inc1')!.uuid;
      despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    });

    it('gera revisão principal "excluido", independente da movimentação', () => {
      expect(principais()).to.deep.equal(['movido;10', 'excluido']);
      const exclusao = findRevisaoByElementoUuid(s.revisoes, uuidInciso1)!;
      expect(exclusao.revisao).to.equal('excluido');
      expect(isRevisaoPrincipal(exclusao)).to.be.true;
    });

    it('o inciso excluído tem uma revisão própria (exclusão) e uma carona (movimentação do artigo) (task 2.3)', () => {
      expect(findRevisoesByElementoUuid(s.revisoes, uuidInciso1).map(r => r.revisao)).to.deep.equal(['movido;1', 'excluido']);
      expect(findRevisaoPropriaByElementoUuid(s.revisoes, uuidInciso1)!.revisao).to.equal('excluido');
      expect(findRevisoesDeCaronaByElementoUuid(s.revisoes, uuidInciso1).map(r => r.revisao)).to.deep.equal(['movido;1']);
    });

    it('a exclusão é gravada ao salvar', () => {
      expect(gravadas().map(g => g.revisao)).to.deep.equal(['movido;10', 'excluido']);
    });

    it('recusar a exclusão devolve o inciso e mantém a movimentação do artigo', () => {
      despacha({ type: REJEITAR_REVISAO, revisao: findRevisaoByElementoUuid(s.revisoes, uuidInciso1) });
      expect(texto('art11_cpt_inc1')).to.equal(textoOriginalInciso1);
      expect(principais()).to.deep.equal(['movido;10']);
    });

    it('recusar a movimentação do artigo mantém o inciso excluído, pendente, dentro do artigo restaurado (task 4.2)', () => {
      const textoInciso2 = texto('art11_cpt_inc1');
      despacha({ type: REJEITAR_REVISAO, revisao: revisaoDoMovido('art11') });
      expect(dispositivo('art10_cpt_inc2')).to.not.exist;
      expect(texto('art10_cpt_inc1')).to.equal(textoInciso2);
      expect(revisoes().map(r => r.revisao)).to.deep.equal(['excluido']);
      const exclusao = revisoes()[0];
      expect(exclusao.elementoAposRevisao.hierarquia!.pai!.uuid).to.equal(dispositivo('art10').uuid);

      despacha({ type: REJEITAR_REVISAO, revisao: exclusao });
      expect(texto('art10_cpt_inc1')).to.equal(textoOriginalInciso1);
      expect(texto('art10_cpt_inc2')).to.equal(textoInciso2);
      expect(revisoes()).to.be.empty;
    });
  });

  describe('movimentação do inciso entre irmãos', () => {
    beforeEach(() => despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11_cpt_inc1') }));

    it('o inciso movido ganha revisão própria "movido", com aceitar/recusar (task 2.2)', () => {
      expect(principais()).to.deep.equal(['movido;10', 'movido;1']);
      expect(propriaDe('art11_cpt_inc2')!.revisao).to.equal('movido;1');
      expect(caronasDe('art11_cpt_inc2')).to.deep.equal(['movido;1']);
      expect(temAceitarRecusar('art11_cpt_inc2')).to.be.true;
    });

    it('ao salvar, a movimentação do inciso é gravada como revisão própria (task 2.2; conferida na 6.1)', () => {
      expect(gravadas()).to.deep.equal([
        { ref: 'art11', revisao: 'movido;10' },
        { ref: 'art11_cpt_inc2', revisao: 'movido;1' },
      ]);
    });

    it('recusar a movimentação do artigo mantém os incisos na ordem atual, com a movimentação do inciso pendente (task 4.2)', () => {
      const textoInciso2 = texto('art11_cpt_inc1');
      despacha({ type: REJEITAR_REVISAO, revisao: revisaoDoMovido('art11') });
      expect([texto('art10_cpt_inc1'), texto('art10_cpt_inc2')]).to.deep.equal([textoInciso2, textoOriginalInciso1]);
      expect(principais()).to.deep.equal(['movido;1']);
      expect(temAceitarRecusar('art10_cpt_inc2')).to.be.true;

      despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art10_cpt_inc2') });
      expect([texto('art10_cpt_inc1'), texto('art10_cpt_inc2')]).to.deep.equal([textoOriginalInciso1, textoInciso2]);
      expect(revisoes()).to.be.empty;
    });
  });

  describe('inclusão de inciso no artigo movido', () => {
    beforeEach(() => despacha({ type: ADICIONAR_ELEMENTO, atual: el('art11_cpt_inc1'), novo: { tipo: 'Inciso' } }));

    it('"adicionado" é revisão própria, com aceitar/recusar (task 2.2)', () => {
      expect(propriaDe('art11_cpt_inc2')!.revisao).to.equal('adicionado');
      expect(caronasDe('art11_cpt_inc2')).to.be.empty;
      expect(temAceitarRecusar('art11_cpt_inc2')).to.be.true;
    });

    it('ao salvar, a inclusão é gravada (task 2.2; conferida na 6.1)', () => {
      expect(gravadas()).to.deep.equal([
        { ref: 'art11', revisao: 'movido;10' },
        { ref: 'art11_cpt_inc2', revisao: 'adicionado' },
      ]);
    });
  });

  describe('aceitar ou recusar todas (lote)', () => {
    beforeEach(() => altera('art11_cpt_inc1', 'inciso alterado;'));

    it('recusar todas devolve o artigo e o texto original do inciso, sem revisão remanescente (task 5.1)', () => {
      despacha({ type: REJEITAR_REVISAO });
      expect(texto('art10_cpt_inc1')).to.equal(textoOriginalInciso1);
      expect(revisoes()).to.be.empty;
    });

    it('aceitar todas não deixa revisão remanescente (task 5.1)', () => {
      despacha({ type: ACEITAR_REVISAO });
      expect(texto('art11_cpt_inc1')).to.equal('inciso alterado;');
      expect(revisoes()).to.be.empty;
    });

    it('depois de aceitar todas, uma nova alteração do inciso gera revisão nova, com aceitar/recusar (task 5.1)', () => {
      despacha({ type: ACEITAR_REVISAO });
      altera('art11_cpt_inc1', 'segunda alteração;');
      expect(principais()).to.deep.equal(['alterado']);
      expect(temAceitarRecusar('art11_cpt_inc1')).to.be.true;
    });
  });
});

describe('#1117 caracterização — parágrafo movido com incisos (§ 1º do art. 15 da MPV 905/2019 movido para baixo)', () => {
  beforeEach(() => {
    abre();
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art15_par1') });
  });

  it('gera revisão principal no parágrafo e subordinadas nos incisos', () => {
    expect(principais()).to.deep.equal(['movido;1']);
    expect(revisoes()).to.have.length(5);
  });

  it('alterar um inciso gera revisão própria "alterado", com aceitar/recusar (task 2.1)', () => {
    altera('art15_par2_inc1', 'inciso alterado;');
    expect(propriaDe('art15_par2_inc1')!.revisao).to.equal('alterado');
    expect(caronasDe('art15_par2_inc1')).to.deep.equal(['movido;1']);
    expect(principais()).to.deep.equal(['movido;1', 'alterado']);
    expect(temAceitarRecusar('art15_par2_inc1')).to.be.true;
  });

  it('excluir um inciso gera revisão principal "excluido"', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art15_par2_inc1') });
    expect(principais()).to.deep.equal(['movido;1', 'excluido']);
  });

  it('mover um inciso gera revisão própria "movido" (task 2.2)', () => {
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art15_par2_inc1') });
    expect(principais()).to.deep.equal(['movido;1', 'movido;1']);
    expect(propriaDe('art15_par2_inc2')!.revisao).to.equal('movido;1');
  });
});

describe('#1117 caracterização — revisão do inciso feita ANTES de mover o artigo (art. 10)', () => {
  beforeEach(() => abre());

  it('a alteração anterior do inciso continua revisão própria depois de mover o artigo (task 2.4)', () => {
    altera('art10_cpt_inc1', 'inciso alterado;');
    expect(principais()).to.deep.equal(['alterado']);
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    expect(principais().sort()).to.deep.equal(['alterado', 'movido;10']);
    expect(propriaDe('art11_cpt_inc1')!.revisao).to.equal('alterado');
    expect(caronasDe('art11_cpt_inc1')).to.deep.equal(['movido;1']);
    expect(temAceitarRecusar('art11_cpt_inc1')).to.be.true;
  });

  it('a revisão própria anterior acompanha a nova identidade do inciso: recusá-la devolve o texto (task 2.4)', () => {
    const original = texto('art10_cpt_inc1');
    altera('art10_cpt_inc1', 'inciso alterado;');
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art11_cpt_inc1') });
    expect(texto('art11_cpt_inc1')).to.equal(original);
    expect(principais()).to.deep.equal(['movido;10']);
  });

  it('mover o artigo com inciso excluído em revisão é permitido (task 3.3; detalhes em reducer-revisao-filho-de-movido-reapontamento)', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art10_cpt_inc1') });
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    expect(s.ui?.message).to.be.undefined;
    expect(principais().sort()).to.deep.equal(['excluido', 'movido;10']);
  });

  it('mover de novo o artigo movido com inciso excluído é permitido (task 3.3)', () => {
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art11') });
    expect(s.ui?.message).to.be.undefined;
    expect(principais().sort()).to.deep.equal(['excluido', 'movido;10']);
  });

  it('transformar (TAB) parágrafo com inciso excluído em revisão é permitido, e o excluído vira alínea (task 3.4)', () => {
    despacha({ type: REMOVER_ELEMENTO, atual: el('art15_par1_inc1') });
    despacha({ type: TAB, atual: el('art15_par1') });
    expect(s.ui?.message).to.be.undefined;
    expect(principais()).to.include('transformado;paragrafo');
    expect(revisoes().find(r => r.revisao === 'excluido')!.elementoAposRevisao.tipo).to.equal('Alinea');
  });
});

describe('#1117 caracterização — defeitos da recusa da movimentação encontrados na verificação do desenho', () => {
  it('o título do artigo movido é mantido ao recusar a movimentação e ao desfazer a recusa (task 1.3)', () => {
    const pn = buildProjetoNormaFromJsonix(MPV_905_2019);
    s = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: pn.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
    despacha({ type: ATUALIZAR_TITULO_DISPOSITIVO, atual: el('art10'), tituloDispositivo: 'Título do art. 10' });
    despacha({ type: ATIVAR_DESATIVAR_REVISAO });
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    expect(dispositivo('art11').tituloDispositivo).to.equal('Título do art. 10');
    despacha({ type: REJEITAR_REVISAO, revisao: revisaoDoMovido('art11') });
    expect(dispositivo('art10').tituloDispositivo).to.equal('Título do art. 10');
    despacha({ type: UNDO });
    expect(dispositivo('art11').tituloDispositivo).to.equal('Título do art. 10');
  });

  it('desfazer a exclusão de artigo com título devolve o título (task 1.3)', () => {
    const pn = buildProjetoNormaFromJsonix(MPV_905_2019);
    s = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: pn.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
    despacha({ type: ATUALIZAR_TITULO_DISPOSITIVO, atual: el('art10'), tituloDispositivo: 'Título do art. 10' });
    despacha({ type: REMOVER_ELEMENTO, atual: el('art10') });
    despacha({ type: UNDO });
    expect(dispositivo('art10').tituloDispositivo).to.equal('Título do art. 10');
  });

  it('mover o artigo de volta depois de alterar o inciso deixa só a revisão própria de texto alterado (task 2.5)', () => {
    abre();
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    altera('art11_cpt_inc1', 'inciso alterado;');
    despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('art11') });
    expect(revisoes().map(r => r.revisao)).to.deep.equal(['alterado']);
    expect(revisaoDe('art10_cpt_inc1')!.descricao).to.equal('Texto do dispositivo foi alterado');
  });

  it('mover o artigo para baixo e de volta, sem alterar, não deixa revisão (task 2.5)', () => {
    abre();
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('art11') });
    expect(revisoes()).to.be.empty;
  });

  it('aceitar a exclusão do inciso e depois recusar a movimentação do artigo deixa o inciso fora do texto (task 4.4)', () => {
    abre();
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art10') });
    const textoInciso2 = texto('art11_cpt_inc2');
    const uuidInciso1 = dispositivo('art11_cpt_inc1').uuid;
    despacha({ type: REMOVER_ELEMENTO, atual: el('art11_cpt_inc1') });
    despacha({ type: ACEITAR_REVISAO, revisao: findRevisaoPropriaByElementoUuid(s.revisoes, uuidInciso1) });
    // A carona do inciso excluído sai junto com a exclusão aceita; fica a do inciso II.
    expect(revisoes().map(r => r.revisao)).to.deep.equal(['movido;10', 'movido;2']);
    despacha({ type: REJEITAR_REVISAO, revisao: revisaoDoMovido('art11') });
    expect(texto('art10_cpt_inc1')).to.equal(textoInciso2);
    expect(dispositivo('art10_cpt_inc2')).to.not.exist;
    expect(revisoes()).to.be.empty;
  });

  it('mover inciso com alíneas dentro de artigo movido mantém as alíneas no grupo do artigo, e a recusa as devolve (task 1.2)', () => {
    abre();
    const textosAlineas = dispositivo('art9_cpt_inc3').filhos.map((f: any) => f.texto);
    despacha({ type: MOVER_ELEMENTO_ABAIXO, atual: el('art9') });
    despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('art10_cpt_inc3') });
    // A alínea tem as caronas dos dois grupos (o do artigo e o do inciso movido, que é revisão própria do inciso).
    const principaisDasCaronas = findRevisoesDeCaronaByElementoUuid(s.revisoes, dispositivo('art10_cpt_inc2_ali1').uuid).map(r => r.idRevisaoElementoPrincipal);
    expect(principaisDasCaronas).to.deep.equal([revisaoDoMovido('art10').id, propriaDe('art10_cpt_inc2')!.id]);
    // Toda subordinada aponta, como principal, para uma revisão principal.
    expect(
      revisoes()
        .filter(r => !isRevisaoPrincipal(r))
        .every(r => isRevisaoPrincipal(revisoes().find(p => p.id === r.idRevisaoElementoPrincipal)!))
    ).to.be.true;

    // Recusar o artigo: o inciso movido volta com as alíneas, na ordem atual, e a movimentação dele continua pendente (task 4.2).
    despacha({ type: REJEITAR_REVISAO, revisao: revisaoDoMovido('art10') });
    expect(dispositivo('art9_cpt_inc2').filhos.map((f: any) => f.texto)).to.deep.equal(textosAlineas);
    expect(principais()).to.have.length(1);
    expect(propriaDe('art9_cpt_inc2')!.revisao!.startsWith('movido')).to.be.true;

    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art9_cpt_inc2') });
    expect(dispositivo('art9_cpt_inc3').filhos.map((f: any) => f.texto)).to.deep.equal(textosAlineas);
    expect(revisoes()).to.be.empty;
  });
});

describe('#1117 — renumeração de subordinado de dispositivo movido em norma alterada (MPV 1234/2024) (task 2.6)', () => {
  // § 5º do art. 4º do bloco de alteração ganha um inciso "I –" antes da revisão; em revisão, o § 5º é movido para cima.
  beforeEach(() => {
    const pn = buildProjetoNormaFromJsonix(MPV_1234_2024);
    s = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao: pn.articulacao!, classificacao: ClassificacaoDocumento.PROJETO });
    const par5 = dispositivo('art1_cpt_alt1_art4_par5');
    despacha({ type: ADICIONAR_ELEMENTO, atual: createElemento(par5), novo: { tipo: 'Inciso' } });
    const inciso = createElemento(par5.filhos[0]);
    inciso.conteudo!.texto = 'inciso do § 5º;';
    despacha({ type: ATUALIZAR_TEXTO_ELEMENTO, atual: inciso });
    despacha({ type: RENUMERAR_ELEMENTO, atual: createElemento(par5.filhos[0]), novo: { numero: 'I' } });
    despacha({ type: ATIVAR_DESATIVAR_REVISAO });
    despacha({ type: MOVER_ELEMENTO_ACIMA, atual: el('art1_cpt_alt1_art4_par5') });
  });

  it('renumerar o inciso do parágrafo movido gera revisão própria "alteracaoRotulo", com a carona separada', () => {
    despacha({ type: RENUMERAR_ELEMENTO, atual: el('art1_cpt_alt1_art4_par5_inc1'), novo: { numero: 'II' } });
    expect(propriaDe('art1_cpt_alt1_art4_par5_inc2')!.revisao).to.equal('alteracaoRotulo;art1_cpt_alt1_art4_par5_inc1');
    expect(propriaDe('art1_cpt_alt1_art4_par5_inc2')!.descricao).to.equal('Rótulo do dispositivo foi alterado (rótulo antes era "I –")');
    expect(caronasDe('art1_cpt_alt1_art4_par5_inc2')).to.deep.equal(['movido;1']);
    expect(principais()).to.deep.equal(['movido;3', 'alteracaoRotulo;art1_cpt_alt1_art4_par5_inc1']);
    expect(temAceitarRecusar('art1_cpt_alt1_art4_par5_inc2')).to.be.true;
  });

  it('recusar a renumeração do inciso devolve o rótulo e mantém a movimentação do parágrafo', () => {
    despacha({ type: RENUMERAR_ELEMENTO, atual: el('art1_cpt_alt1_art4_par5_inc1'), novo: { numero: 'II' } });
    despacha({ type: REJEITAR_REVISAO, revisao: propriaDe('art1_cpt_alt1_art4_par5_inc2') });
    expect(dispositivo('art1_cpt_alt1_art4_par5_inc1').rotulo).to.equal('I –');
    expect(principais()).to.deep.equal(['movido;3']);
  });
});

describe('#1117 caracterização — parágrafo com incisos transformado (TAB no § 1º do art. 15)', () => {
  beforeEach(() => {
    abre();
    despacha({ type: TAB, atual: el('art15_par1') });
  });

  it('gera revisão principal "transformado" e subordinadas nas alíneas (antes incisos)', () => {
    expect(principais()).to.deep.equal(['transformado;paragrafo']);
    expect(revisaoDe('art15_cpt_inc1_ali1')!.revisao).to.equal('transformado;inciso');
    expect(isRevisaoPrincipal(revisaoDe('art15_cpt_inc1_ali1')!)).to.be.false;
  });

  it('alterar uma alínea gera revisão própria "alterado", com aceitar/recusar (task 2.1)', () => {
    altera('art15_cpt_inc1_ali1', 'alínea alterada;');
    expect(propriaDe('art15_cpt_inc1_ali1')!.revisao).to.equal('alterado');
    expect(caronasDe('art15_cpt_inc1_ali1')).to.deep.equal(['transformado;inciso']);
    expect(principais()).to.deep.equal(['transformado;paragrafo', 'alterado']);
    expect(temAceitarRecusar('art15_cpt_inc1_ali1')).to.be.true;
  });

  it('excluir uma alínea gera revisão própria "excluido" e mantém a carona (task 2.3)', () => {
    const uuid = dispositivo('art15_cpt_inc1_ali1').uuid;
    despacha({ type: REMOVER_ELEMENTO, atual: el('art15_cpt_inc1_ali1') });
    expect(findRevisaoPropriaByElementoUuid(s.revisoes, uuid)!.revisao).to.equal('excluido');
    expect(findRevisoesDeCaronaByElementoUuid(s.revisoes, uuid).map(r => r.revisao)).to.deep.equal(['transformado;inciso']);
  });
});
