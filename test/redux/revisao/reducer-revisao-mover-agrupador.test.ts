import { expect } from '@open-wc/testing';
import { Dispositivo } from '../../../src/model/dispositivo/dispositivo';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { ACEITAR_REVISAO } from '../../../src/model/lexml/acao/aceitarRevisaoAction';
import { ADICIONAR_ELEMENTO } from '../../../src/model/lexml/acao/adicionarElementoAction';
import { ATIVAR_DESATIVAR_REVISAO } from '../../../src/model/lexml/acao/ativarDesativarRevisaoAction';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { REJEITAR_REVISAO } from '../../../src/model/lexml/acao/rejeitarRevisaoAction';
import { REMOVER_ELEMENTO } from '../../../src/model/lexml/acao/removerElementoAction';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { ArticulacaoParser } from '../../../src/model/lexml/parser/articulacaoParser';
import { updateIdDispositivoAndFilhos } from '../../../src/model/lexml/util/idUtil';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import {
  findRevisaoPropriaByElementoUuid,
  findRevisoesDeCaronaByElementoUuid,
  getRevisoesElemento,
  isRevisaoDeExclusao,
  isRevisaoPrincipal,
} from '../../../src/redux/elemento/util/revisaoUtil';
import { State } from '../../../src/redux/state';

const artigo = (n: number, paragrafos = 0): any => ({
  '@id': `art${n}`,
  Rotulo: `Art. ${n}º`,
  Caput: { '@id': `art${n}_cpt`, p: `Texto do artigo ${n}.` },
  ...(paragrafos
    ? { Paragrafo: Array.from({ length: paragrafos }, (_, i) => ({ '@id': `art${n}_par${i + 1}`, Rotulo: `§ ${i + 1}º`, p: `Parágrafo ${i + 1} do artigo ${n}.` })) }
    : {}),
});

const capitulo = (n: number, artigos: any[], extras: any = {}): any => ({
  '@id': `cap${n}`,
  Rotulo: `CAPÍTULO ${['I', 'II', 'III', 'IV'][n - 1]}`,
  NomeAgrupador: `NOME DO CAPÍTULO ${n}`,
  ...(artigos.length ? { Artigo: artigos } : {}),
  ...extras,
});

// Cap. I: arts. 1º e 2º (com parágrafo); Cap. II: art. 3º (com parágrafo) e art. 4º.
const DOIS_CAPITULOS = { Articulacao: { Capitulo: [capitulo(1, [artigo(1), artigo(2, 1)]), capitulo(2, [artigo(3, 1), artigo(4)])] } };
const ARTIGO_SOLTO_E_CAPITULOS = { Articulacao: { Artigo: [artigo(1)], Capitulo: [capitulo(1, [artigo(2)]), capitulo(2, [artigo(3)])] } };
const QUATRO_CAPITULOS = { Articulacao: { Capitulo: [capitulo(1, [artigo(1)]), capitulo(2, [artigo(2)]), capitulo(3, [artigo(3)]), capitulo(4, [artigo(4)])] } };
const COM_SECOES = {
  Articulacao: {
    Capitulo: [
      capitulo(1, [artigo(1)]),
      capitulo(2, [], {
        Secao: [
          { '@id': 'cap2_sec1', Rotulo: 'Seção I', NomeAgrupador: 'SEÇÃO 1', Artigo: [artigo(2)] },
          { '@id': 'cap2_sec2', Rotulo: 'Seção II', NomeAgrupador: 'SEÇÃO 2', Artigo: [artigo(3)] },
        ],
      }),
    ],
  },
};

const ORIGINAL = [
  'CAPÍTULO I NOME DO CAPÍTULO 1',
  'Art. 1º Texto do artigo 1.',
  'Art. 2º Texto do artigo 2.',
  '§ 1º Parágrafo 1 do artigo 2.',
  'CAPÍTULO II NOME DO CAPÍTULO 2',
  'Art. 3º Texto do artigo 3.',
  '§ 1º Parágrafo 1 do artigo 3.',
  'Art. 4º Texto do artigo 4.',
];

const MOVIDO = [
  'CAPÍTULO I NOME DO CAPÍTULO 2',
  'Art. 1º Texto do artigo 3.',
  '§ 1º Parágrafo 1 do artigo 3.',
  'Art. 2º Texto do artigo 4.',
  'CAPÍTULO II NOME DO CAPÍTULO 1',
  'Art. 3º Texto do artigo 1.',
  'Art. 4º Texto do artigo 2.',
  '§ 1º Parágrafo 1 do artigo 2.',
];

let state: State;

const carrega = (documento: any): void => {
  const articulacao = ArticulacaoParser.load(documento);
  getDispositivoAndFilhosAsLista(articulacao)
    .filter(d => d.rotulo)
    .forEach(d => d.createNumeroFromRotulo(d.rotulo!));
  articulacao.renumeraArtigos();
  updateIdDispositivoAndFilhos(articulacao);
  state = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao, classificacao: ClassificacaoDocumento.PROJETO });
  state = elementoReducer(state, { type: ATIVAR_DESATIVAR_REVISAO });
};

const porTexto = (texto: string): Dispositivo => getDispositivoAndFilhosAsLista(state.articulacao!).find(d => d.texto === texto)!;
const mover = (texto: string, sentido: 'acima' | 'abaixo'): void => {
  state = elementoReducer(state, { type: sentido === 'acima' ? MOVER_ELEMENTO_ACIMA : MOVER_ELEMENTO_ABAIXO, atual: createElemento(porTexto(texto)) });
};
const edita = (texto: string, novo: string): void => {
  const elemento = createElemento(porTexto(texto));
  elemento.conteudo!.texto = novo;
  state = elementoReducer(state, { type: ATUALIZAR_TEXTO_ELEMENTO, atual: elemento });
};
const exclui = (texto: string): void => {
  state = elementoReducer(state, { type: REMOVER_ELEMENTO, atual: createElemento(porTexto(texto)) });
};
const incluiArtigoDepois = (texto: string, novoTexto: string): void => {
  state = elementoReducer(state, { type: ADICIONAR_ELEMENTO, atual: createElemento(porTexto(texto)), novo: { tipo: 'Artigo' } });
  const novo = createElemento(state.articulacao!.artigos.find(a => !a.texto)!);
  novo.conteudo!.texto = novoTexto;
  state = elementoReducer(state, { type: ATUALIZAR_TEXTO_ELEMENTO, atual: novo });
};
const aceita = (texto: string): void => {
  state = elementoReducer(state, { type: ACEITAR_REVISAO, revisao: propria(texto) });
};
const recusa = (texto: string): void => {
  state = elementoReducer(state, { type: REJEITAR_REVISAO, revisao: propria(texto) });
};
const recusaExclusao = (texto: string): void => {
  state = elementoReducer(state, { type: REJEITAR_REVISAO, revisao: exclusao(texto) });
};
const desfaz = (): void => {
  state = elementoReducer(state, { type: UNDO });
};
const refaz = (): void => {
  state = elementoReducer(state, { type: REDO });
};

const leitura = (): string[] =>
  getDispositivoAndFilhosAsLista(state.articulacao!)
    .slice(1)
    .map(d => `${d.rotulo} ${d.texto}`);

const revisoes = (): RevisaoElemento[] => getRevisoesElemento(state.revisoes);
const principais = (): RevisaoElemento[] => revisoes().filter(isRevisaoPrincipal);
const propria = (texto: string): RevisaoElemento | undefined => findRevisaoPropriaByElementoUuid(state.revisoes, porTexto(texto)?.uuid);
const caronas = (texto: string): RevisaoElemento[] => findRevisoesDeCaronaByElementoUuid(state.revisoes, porTexto(texto)?.uuid);
const exclusao = (texto: string): RevisaoElemento | undefined =>
  revisoes().find(r => isRevisaoDeExclusao(r) && isRevisaoPrincipal(r) && r.elementoAposRevisao.conteudo?.texto === texto);
const artigosEmOrdem = (): string[] => state.articulacao!.artigos.map(a => a.texto);

// Não deixa principal sem dispositivo nem subordinada sem principal.
const confereRevisoesCoerentes = (): void => {
  const ids = new Set(revisoes().map(r => r.id));
  revisoes()
    .filter(r => r.idRevisaoElementoPrincipal)
    .forEach(r => expect(ids.has(r.idRevisaoElementoPrincipal!), `subordinada sem principal: ${r.elementoAposRevisao.rotulo}`).to.be.true);
};

describe('Agrupador movido em modo de revisão (#1083)', () => {
  describe('Marca', () => {
    beforeEach(() => {
      carrega(DOIS_CAPITULOS);
      mover('NOME DO CAPÍTULO 2', 'acima');
    });

    it('só o capítulo tem revisão própria; o conteúdo leva caronas da movimentação', () => {
      const principal = propria('NOME DO CAPÍTULO 2')!;
      expect(leitura()).to.deep.equal(MOVIDO);
      expect(principais()).to.deep.equal([principal]);
      expect(principal.revisao).to.equal('movido;2');
      ['Texto do artigo 3.', 'Parágrafo 1 do artigo 3.', 'Texto do artigo 4.'].forEach(texto => {
        expect(propria(texto), texto).to.be.undefined;
        expect(
          caronas(texto).map(r => r.idRevisaoElementoPrincipal),
          texto
        ).to.deep.equal([principal.id]);
      });
    });

    it('o capítulo com que trocou de lugar e o seu conteúdo não recebem revisão', () => {
      ['NOME DO CAPÍTULO 1', 'Texto do artigo 1.', 'Texto do artigo 2.', 'Parágrafo 1 do artigo 2.'].forEach(texto => {
        expect(propria(texto), texto).to.be.undefined;
        expect(caronas(texto), texto).to.be.empty;
      });
    });

    it('a descrição do capítulo informa o rótulo anterior', () => {
      expect(propria('NOME DO CAPÍTULO 2')!.descricao).to.equal('Dispositivo movido (antes era "CAPÍTULO II")');
    });

    it('voltar à posição original remove a marca', () => {
      mover('NOME DO CAPÍTULO 2', 'abaixo');
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });

    it('desfazer tira a marca e refazer a devolve', () => {
      desfaz();
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;

      refaz();
      expect(leitura()).to.deep.equal(MOVIDO);
      expect(principais().map(r => r.descricao)).to.deep.equal(['Dispositivo movido (antes era "CAPÍTULO II")']);
      confereRevisoesCoerentes();
    });
  });

  describe('Descrição e origem', () => {
    it('mover para baixo informa o rótulo anterior', () => {
      carrega(DOIS_CAPITULOS);
      mover('NOME DO CAPÍTULO 1', 'abaixo');
      expect(propria('NOME DO CAPÍTULO 1')!.descricao).to.equal('Dispositivo movido (antes era "CAPÍTULO I")');
    });

    it('o artigo solto antes dos capítulos não entra na posição do capítulo', () => {
      carrega(ARTIGO_SOLTO_E_CAPITULOS);
      mover('NOME DO CAPÍTULO 2', 'acima');
      expect(propria('NOME DO CAPÍTULO 2')!.revisao).to.equal('movido;2');
      expect(propria('NOME DO CAPÍTULO 2')!.descricao).to.equal('Dispositivo movido (antes era "CAPÍTULO II")');
    });

    it('a seção usa o rótulo com a inicial maiúscula', () => {
      carrega(COM_SECOES);
      mover('SEÇÃO 2', 'acima');
      expect(propria('SEÇÃO 2')!.descricao).to.equal('Dispositivo movido (antes era "Seção II")');
    });

    it('as seções do capítulo movido levam caronas', () => {
      carrega(COM_SECOES);
      mover('NOME DO CAPÍTULO 2', 'acima');
      const principal = propria('NOME DO CAPÍTULO 2')!;
      expect(principais()).to.deep.equal([principal]);
      expect(caronas('SEÇÃO 1').map(r => r.idRevisaoElementoPrincipal)).to.deep.equal([principal.id]);
    });

    it('dois movimentos acumulados guardam o rótulo de antes do primeiro', () => {
      carrega(QUATRO_CAPITULOS);
      mover('NOME DO CAPÍTULO 3', 'acima');
      mover('NOME DO CAPÍTULO 3', 'acima');
      expect(principais()).to.have.length(1);
      expect(propria('NOME DO CAPÍTULO 3')!.descricao).to.equal('Dispositivo movido (antes era "CAPÍTULO III")');
    });
  });

  describe('Revisões próprias do conteúdo', () => {
    beforeEach(() => carrega(DOIS_CAPITULOS));

    it('alterar o artigo depois de mover gera revisão própria, independente da do capítulo', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 4.', 'Art. 4 alterado.');
      expect(principais()).to.have.length(2);
      expect(propria('Art. 4 alterado.')!.revisao).to.equal('alterado');
      expect(propria('NOME DO CAPÍTULO 2')!.revisao).to.equal('movido;2');
    });

    it('a revisão própria feita antes de mover continua própria', () => {
      edita('Parágrafo 1 do artigo 3.', 'P1 alterado.');
      mover('NOME DO CAPÍTULO 2', 'acima');
      expect(principais()).to.have.length(2);
      expect(propria('P1 alterado.')!.revisao).to.equal('alterado');
      expect(propria('P1 alterado.')!.idRevisaoElementoPrincipal).to.be.undefined;
    });

    it('excluir artigo depois de mover gera exclusão própria dentro do capítulo', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      exclui('Texto do artigo 4.');
      const excl = exclusao('Texto do artigo 4.')!;
      expect(excl).to.exist;
      expect(excl.elementoAposRevisao.hierarquia?.pai?.uuid2).to.equal(porTexto('NOME DO CAPÍTULO 2').uuid2);
      expect(principais()).to.have.length(2);
    });

    it('excluir o artigo e depois mover o capítulo é permitido e a exclusão acompanha', () => {
      exclui('Texto do artigo 4.');
      mover('NOME DO CAPÍTULO 2', 'acima');
      expect(leitura()[0]).to.equal('CAPÍTULO I NOME DO CAPÍTULO 2');
      const excl = exclusao('Texto do artigo 4.')!;
      expect(excl.elementoAposRevisao.hierarquia?.pai?.uuid).to.equal(porTexto('NOME DO CAPÍTULO 2').uuid);
      confereRevisoesCoerentes();
    });

    it('incluir artigo no capítulo movido gera revisão própria de adicionado', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      incluiArtigoDepois('Texto do artigo 4.', 'Artigo novo.');
      expect(propria('Artigo novo.')!.revisao).to.equal('adicionado');
      expect(propria('Artigo novo.')!.idRevisaoElementoPrincipal).to.be.undefined;
    });

    it('recusar a revisão própria do artigo não afeta a do capítulo', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 4.', 'Art. 4 alterado.');
      recusa('Art. 4 alterado.');
      expect(leitura()).to.deep.equal(MOVIDO);
      expect(principais().map(r => r.revisao)).to.deep.equal(['movido;2']);
    });
  });

  describe('Aceitar e recusar o movimento', () => {
    beforeEach(() => carrega(DOIS_CAPITULOS));

    it('aceitar mantém a nova ordem, sem revisões', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      aceita('NOME DO CAPÍTULO 2');
      expect(leitura()).to.deep.equal(MOVIDO);
      expect(revisoes()).to.be.empty;
    });

    it('aceitar com artigo alterado mantém a revisão própria do artigo', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 4.', 'Art. 4 alterado.');
      aceita('NOME DO CAPÍTULO 2');
      expect(principais().map(r => r.revisao)).to.deep.equal(['alterado']);
      confereRevisoesCoerentes();
    });

    it('recusar devolve a ordem e a numeração, sem revisões e sem artigo em outro capítulo', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      recusa('NOME DO CAPÍTULO 2');
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
      expect(artigosEmOrdem()).to.deep.equal(['Texto do artigo 1.', 'Texto do artigo 2.', 'Texto do artigo 3.', 'Texto do artigo 4.']);
      expect(porTexto('Texto do artigo 3.').pai!.texto).to.equal('NOME DO CAPÍTULO 2');
      expect(porTexto('Texto do artigo 1.').pai!.texto).to.equal('NOME DO CAPÍTULO 1');
    });

    it('recusar com artigo alterado devolve o capítulo e mantém a alteração com revisão própria', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 4.', 'Art. 4 alterado.');
      recusa('NOME DO CAPÍTULO 2');
      expect(leitura()).to.deep.equal(ORIGINAL.map(l => l.replace('Texto do artigo 4.', 'Art. 4 alterado.')));
      expect(principais().map(r => r.revisao)).to.deep.equal(['alterado']);
      confereRevisoesCoerentes();

      recusa('Art. 4 alterado.');
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });

    it('recusar com artigo excluído devolve o capítulo e a exclusão continua pendente dentro dele', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      exclui('Texto do artigo 4.');
      recusa('NOME DO CAPÍTULO 2');
      expect(leitura()).to.deep.equal(ORIGINAL.filter(l => l !== 'Art. 4º Texto do artigo 4.'));
      const excl = exclusao('Texto do artigo 4.')!;
      expect(excl).to.exist;
      expect(excl.elementoAposRevisao.hierarquia?.pai?.uuid).to.equal(porTexto('NOME DO CAPÍTULO 2').uuid);
      expect(principais()).to.have.length(1);

      recusaExclusao('Texto do artigo 4.');
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });

    it('recusar com artigo incluído devolve o capítulo com o artigo, que mantém a revisão de adicionado', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      incluiArtigoDepois('Texto do artigo 4.', 'Artigo novo.');
      recusa('NOME DO CAPÍTULO 2');
      expect(leitura()).to.deep.equal([...ORIGINAL, 'Art. 5º Artigo novo.']);
      expect(principais().map(r => r.revisao)).to.deep.equal(['adicionado']);
      confereRevisoesCoerentes();
    });

    it('recusar com o nome do capítulo alterado devolve o lugar e o nome; desfazer e refazer', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('NOME DO CAPÍTULO 2', 'NOME NOVO');
      expect(propria('NOME NOVO')!.revisao).to.equal('movido;2,alterado');
      const antes = leitura();

      recusa('NOME NOVO');
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;

      desfaz();
      expect(leitura()).to.deep.equal(antes);
      expect(propria('NOME NOVO')!.revisao).to.equal('movido;2,alterado');

      refaz();
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });

    it('recusar com artigo movido dentro do capítulo mantém a ordem atual e a revisão própria do artigo', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      mover('Texto do artigo 4.', 'acima');
      expect(propria('Texto do artigo 4.')!.revisao).to.match(/^movido;/);

      recusa('NOME DO CAPÍTULO 2');
      expect(leitura()).to.deep.equal([
        'CAPÍTULO I NOME DO CAPÍTULO 1',
        'Art. 1º Texto do artigo 1.',
        'Art. 2º Texto do artigo 2.',
        '§ 1º Parágrafo 1 do artigo 2.',
        'CAPÍTULO II NOME DO CAPÍTULO 2',
        'Art. 3º Texto do artigo 4.',
        'Art. 4º Texto do artigo 3.',
        '§ 1º Parágrafo 1 do artigo 3.',
      ]);
      expect(principais().map(r => r.revisao)).to.have.length(1);
      expect(propria('Texto do artigo 4.')!.revisao).to.match(/^movido;/);
      confereRevisoesCoerentes();

      recusa('Texto do artigo 4.');
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });

    it('depois de dois movimentos acumulados, volta à posição de antes do primeiro', () => {
      carrega(QUATRO_CAPITULOS);
      const original = leitura();
      mover('NOME DO CAPÍTULO 3', 'acima');
      mover('NOME DO CAPÍTULO 3', 'acima');
      recusa('NOME DO CAPÍTULO 3');
      expect(leitura()).to.deep.equal(original);
      expect(revisoes()).to.be.empty;
    });

    it('o último capítulo movido duas vezes volta para o fim', () => {
      carrega(QUATRO_CAPITULOS);
      const original = leitura();
      mover('NOME DO CAPÍTULO 4', 'acima');
      mover('NOME DO CAPÍTULO 4', 'acima');
      recusa('NOME DO CAPÍTULO 4');
      expect(leitura()).to.deep.equal(original);
    });

    it('desfazer e refazer a recusa', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 4.', 'Art. 4 alterado.');
      const antes = leitura();
      recusa('NOME DO CAPÍTULO 2');
      const recusado = leitura();

      desfaz();
      expect(leitura()).to.deep.equal(antes);
      expect(
        principais()
          .map(r => r.revisao)
          .sort()
      ).to.deep.equal(['alterado', 'movido;2']);
      confereRevisoesCoerentes();

      refaz();
      expect(leitura()).to.deep.equal(recusado);
      expect(principais().map(r => r.revisao)).to.deep.equal(['alterado']);
      confereRevisoesCoerentes();
    });
  });

  describe('Aceitar e recusar todas', () => {
    beforeEach(() => carrega(DOIS_CAPITULOS));

    it('recusar todas volta ao texto de antes da revisão, sem revisões', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 4.', 'Art. 4 alterado.');
      incluiArtigoDepois('Art. 4 alterado.', 'Artigo novo.');
      state = elementoReducer(state, { type: REJEITAR_REVISAO });
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });

    it('recusar todas com artigo excluído não deixa linha excluída', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      exclui('Texto do artigo 4.');
      state = elementoReducer(state, { type: REJEITAR_REVISAO });
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });

    it('aceitar todas mantém a nova ordem e o texto alterado, sem revisões', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 4.', 'Art. 4 alterado.');
      state = elementoReducer(state, { type: ACEITAR_REVISAO });
      expect(leitura()).to.deep.equal(MOVIDO.map(l => l.replace('Texto do artigo 4.', 'Art. 4 alterado.')));
      expect(revisoes()).to.be.empty;
    });

    it('desfazer e refazer recusar todas', () => {
      mover('NOME DO CAPÍTULO 2', 'acima');
      edita('Texto do artigo 1.', 'Art. 1 alterado fora do capítulo.');
      const antes = leitura();
      state = elementoReducer(state, { type: REJEITAR_REVISAO });
      desfaz();
      expect(leitura()).to.deep.equal(antes);
      expect(principais()).to.have.length(2);
      refaz();
      expect(leitura()).to.deep.equal(ORIGINAL);
      expect(revisoes()).to.be.empty;
    });
  });
});
