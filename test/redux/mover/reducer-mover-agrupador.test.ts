import { expect } from '@open-wc/testing';
import { Artigo, Dispositivo } from '../../../src/model/dispositivo/dispositivo';
import { createAlteracao, criaDispositivo } from '../../../src/model/lexml/dispositivo/dispositivoLexmlFactory';
import { ClassificacaoDocumento } from '../../../src/model/documento/classificacao';
import { createElemento } from '../../../src/model/elemento/elementoUtil';
import { MOVER_ELEMENTO_ABAIXO } from '../../../src/model/lexml/acao/moverElementoAbaixoAction';
import { MOVER_ELEMENTO_ACIMA } from '../../../src/model/lexml/acao/moverElementoAcimaAction';
import { ABRIR_ARTICULACAO } from '../../../src/model/lexml/acao/openArticulacaoAction';
import { getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { ArticulacaoParser } from '../../../src/model/lexml/parser/articulacaoParser';
import { elementoReducer } from '../../../src/redux/elemento/reducer/elementoReducer';
import { State, StateEvent, StateType } from '../../../src/redux/state';
import { RemissaoInternaValue } from '../../../src/model/remissao';
import { textoCanonicoDoDispositivo } from '../../../src/model/remissao/lexmlIdUtil';
import { isDispositivoComentadoVivo } from '../../../src/model/comentario/dispositivoComentado';
import { UNDO } from '../../../src/model/lexml/acao/undoAction';
import { REDO } from '../../../src/model/lexml/acao/redoAction';
import { ATUALIZAR_TEXTO_ELEMENTO } from '../../../src/model/lexml/acao/atualizarTextoElementoAction';
import { TipoDispositivo } from '../../../src/model/lexml/tipo/tipoDispositivo';
import { updateIdDispositivoAndFilhos } from '../../../src/model/lexml/util/idUtil';

const artigo = (n: number, extras: any = {}): any => ({
  '@id': `art${n}`,
  Rotulo: `Art. ${n}º`,
  Caput: { '@id': `art${n}_cpt`, p: `Texto do artigo ${n}.`, ...(extras.incisos ? { Inciso: incisos(n, extras.incisos) } : {}) },
  ...(extras.paragrafos
    ? { Paragrafo: Array.from({ length: extras.paragrafos }, (_, i) => ({ '@id': `art${n}_par${i + 1}`, Rotulo: `§ ${i + 1}º`, p: `Parágrafo ${i + 1} do artigo ${n}.` })) }
    : {}),
});

const incisos = (n: number, qtd: number): any[] =>
  Array.from({ length: qtd }, (_, i) => ({ '@id': `art${n}_cpt_inc${i + 1}`, Rotulo: `${['I', 'II', 'III'][i]} –`, p: `inciso ${i + 1} do artigo ${n};` }));

const capitulo = (n: number, nome: string, artigos: any[], extras: any = {}): any => ({
  '@id': `cap${n}`,
  Rotulo: `CAPÍTULO ${['I', 'II', 'III', 'IV'][n - 1]}`,
  NomeAgrupador: nome,
  ...(artigos.length ? { Artigo: artigos } : {}),
  ...extras,
});

// Exemplo da issue #1083.
const DOIS_CAPITULOS = {
  Articulacao: { Capitulo: [capitulo(1, 'PRIMEIRO', [artigo(1), artigo(2, { paragrafos: 2 })]), capitulo(2, 'SEGUNDO', [artigo(3)])] },
};

const TRES_CAPITULOS = {
  Articulacao: {
    Capitulo: [capitulo(1, 'PRIMEIRO', [artigo(1)]), capitulo(2, 'SEGUNDO', [artigo(2), artigo(3)]), capitulo(3, 'TERCEIRO', [artigo(4)])],
  },
};

const ARTIGO_SOLTO_E_CAPITULOS = {
  Articulacao: { Artigo: [artigo(1)], Capitulo: [capitulo(1, 'PRIMEIRO', [artigo(2)]), capitulo(2, 'SEGUNDO', [artigo(3)])] },
};

const TITULOS_ANINHADOS = {
  Articulacao: {
    Titulo: [
      {
        '@id': 'tit1',
        Rotulo: 'TÍTULO I',
        NomeAgrupador: 'TÍTULO A',
        Capitulo: [
          {
            '@id': 'tit1_cap1',
            Rotulo: 'CAPÍTULO I',
            NomeAgrupador: 'CAPÍTULO A1',
            Secao: [
              { '@id': 'tit1_cap1_sec1', Rotulo: 'Seção I', NomeAgrupador: 'SEÇÃO A1-1', Artigo: [artigo(1, { incisos: 2, paragrafos: 1 })] },
              { '@id': 'tit1_cap1_sec2', Rotulo: 'Seção II', NomeAgrupador: 'SEÇÃO A1-2', Artigo: [artigo(2)] },
            ],
          },
          { '@id': 'tit1_cap2', Rotulo: 'CAPÍTULO II', NomeAgrupador: 'CAPÍTULO A2', Artigo: [artigo(3)] },
        ],
      },
      {
        '@id': 'tit2',
        Rotulo: 'TÍTULO II',
        NomeAgrupador: 'TÍTULO B',
        Capitulo: [{ '@id': 'tit2_cap1', Rotulo: 'CAPÍTULO I', NomeAgrupador: 'CAPÍTULO B1', Artigo: [artigo(4), artigo(5)] }],
      },
    ],
  },
};

let state: State;

const carrega = (documento: any): void => {
  const articulacao = ArticulacaoParser.load(documento);
  // O parser não deriva o número do rótulo; ao abrir arquivo, buildProjetoNormaFromJsonix faz isso.
  getDispositivoAndFilhosAsLista(articulacao)
    .filter(d => d.rotulo)
    .forEach(d => d.createNumeroFromRotulo(d.rotulo!));
  articulacao.renumeraArtigos();
  updateIdDispositivoAndFilhos(articulacao);
  state = elementoReducer(undefined, { type: ABRIR_ARTICULACAO, articulacao, classificacao: ClassificacaoDocumento.PROJETO });
};

const porTexto = (texto: string): Dispositivo => getDispositivoAndFilhosAsLista(state.articulacao!).find(d => d.texto === texto)!;

const mover = (texto: string, sentido: 'acima' | 'abaixo'): void => {
  state = elementoReducer(state, { type: sentido === 'acima' ? MOVER_ELEMENTO_ACIMA : MOVER_ELEMENTO_ABAIXO, atual: createElemento(porTexto(texto)) });
};

// Leitura do documento: "rótulo texto" de cada dispositivo, na ordem em que aparece.
const leitura = (): string[] =>
  getDispositivoAndFilhosAsLista(state.articulacao!)
    .slice(1)
    .map(d => `${d.rotulo} ${d.texto}`);

const evento = (tipo: StateType): StateEvent | undefined => state.ui!.events.find(ev => ev.stateType === tipo);

describe('Mover agrupador (#1083)', () => {
  describe('Exemplo da issue: dois capítulos', () => {
    beforeEach(() => carrega(DOIS_CAPITULOS));

    it('Capítulo II sobe com o conteúdo e tudo é renumerado', () => {
      mover('SEGUNDO', 'acima');

      expect(leitura()).to.deep.equal([
        'CAPÍTULO I SEGUNDO',
        'Art. 1º Texto do artigo 3.',
        'CAPÍTULO II PRIMEIRO',
        'Art. 2º Texto do artigo 1.',
        'Art. 3º Texto do artigo 2.',
        '§ 1º Parágrafo 1 do artigo 2.',
        '§ 2º Parágrafo 2 do artigo 2.',
      ]);
    });

    it('Ids acompanham a nova numeração', () => {
      mover('SEGUNDO', 'acima');

      expect(porTexto('SEGUNDO').id).to.equal('cap1');
      expect(porTexto('PRIMEIRO').id).to.equal('cap2');
      expect(porTexto('Texto do artigo 3.').pai!.id).to.equal('cap1');
      expect(state.articulacao!.artigos.map(a => a.id)).to.deep.equal(['art1', 'art2', 'art3']);
      expect(porTexto('Parágrafo 1 do artigo 2.').id).to.equal('art3_par1');
    });

    it('A lista de artigos da articulação segue a ordem da árvore', () => {
      mover('SEGUNDO', 'acima');

      expect(state.articulacao!.artigos.map(a => a.caput!.texto)).to.deep.equal(['Texto do artigo 3.', 'Texto do artigo 1.', 'Texto do artigo 2.']);
    });

    it('Mover para baixo o primeiro dá o mesmo resultado', () => {
      mover('PRIMEIRO', 'abaixo');

      expect(leitura()).to.deep.equal([
        'CAPÍTULO I SEGUNDO',
        'Art. 1º Texto do artigo 3.',
        'CAPÍTULO II PRIMEIRO',
        'Art. 2º Texto do artigo 1.',
        'Art. 3º Texto do artigo 2.',
        '§ 1º Parágrafo 1 do artigo 2.',
        '§ 2º Parágrafo 2 do artigo 2.',
      ]);
    });

    it('O primeiro capítulo não sobe e o último não desce', () => {
      const antes = leitura();

      mover('PRIMEIRO', 'acima');
      expect(leitura()).to.deep.equal(antes);
      mover('SEGUNDO', 'abaixo');
      expect(leitura()).to.deep.equal(antes);
    });

    it('Eventos: removidos e incluídos pareados, referência, irmão renumerado e agrupador marcado', () => {
      const uuidAntes = porTexto('SEGUNDO').uuid;
      mover('SEGUNDO', 'acima');

      const removidos = evento(StateType.ElementoRemovido)!.elementos!;
      const incluidos = evento(StateType.ElementoIncluido)!;
      expect(removidos.map(e => e.uuid2)).to.deep.equal(incluidos.elementos!.map(e => e.uuid2));
      expect(removidos[0].uuid).to.equal(uuidAntes);
      expect(incluidos.elementos![0].uuid).to.not.equal(uuidAntes);
      expect(incluidos.elementos!.map(e => e.rotulo)).to.deep.equal(['CAPÍTULO I', 'Art. 1º']);
      expect(incluidos.referencia).to.exist;

      const renumerados = evento(StateType.ElementoRenumerado)!.elementos!.map(e => e.rotulo);
      expect(renumerados).to.deep.equal(['CAPÍTULO II', 'Art. 2º', 'Art. 3º', '§ 1º', '§ 2º']);

      expect(evento(StateType.ElementoMarcado)!.elementos![0].uuid).to.equal(porTexto('SEGUNDO').uuid);
      expect(evento(StateType.ElementoSelecionado)!.elementos![0].uuid).to.equal(porTexto('SEGUNDO').uuid);
    });

    it('Mover para baixo emite a referência no último dispositivo do irmão', () => {
      mover('PRIMEIRO', 'abaixo');

      expect(evento(StateType.ElementoIncluido)!.referencia!.uuid).to.equal(porTexto('Texto do artigo 3.').uuid);
    });
  });

  describe('Três capítulos', () => {
    beforeEach(() => carrega(TRES_CAPITULOS));

    it('O capítulo do meio desce sem afetar o anterior', () => {
      mover('SEGUNDO', 'abaixo');

      expect(leitura()).to.deep.equal([
        'CAPÍTULO I PRIMEIRO',
        'Art. 1º Texto do artigo 1.',
        'CAPÍTULO II TERCEIRO',
        'Art. 2º Texto do artigo 4.',
        'CAPÍTULO III SEGUNDO',
        'Art. 3º Texto do artigo 2.',
        'Art. 4º Texto do artigo 3.',
      ]);
    });
  });

  describe('Artigo solto antes do primeiro capítulo', () => {
    beforeEach(() => carrega(ARTIGO_SOLTO_E_CAPITULOS));

    it('O primeiro capítulo não troca com o artigo solto', () => {
      const antes = leitura();
      mover('PRIMEIRO', 'acima');
      expect(leitura()).to.deep.equal(antes);
    });

    it('A troca entre capítulos mantém o artigo solto', () => {
      mover('SEGUNDO', 'acima');

      expect(leitura()).to.deep.equal(['Art. 1º Texto do artigo 1.', 'CAPÍTULO I SEGUNDO', 'Art. 2º Texto do artigo 3.', 'CAPÍTULO II PRIMEIRO', 'Art. 3º Texto do artigo 2.']);
    });
  });

  describe('Estrutura aninhada', () => {
    beforeEach(() => carrega(TITULOS_ANINHADOS));

    it('O título desce com capítulos, seções, artigos, incisos e parágrafos', () => {
      mover('TÍTULO A', 'abaixo');

      expect(leitura()).to.deep.equal([
        'TÍTULO I TÍTULO B',
        'CAPÍTULO I CAPÍTULO B1',
        'Art. 1º Texto do artigo 4.',
        'Art. 2º Texto do artigo 5.',
        'TÍTULO II TÍTULO A',
        'CAPÍTULO I CAPÍTULO A1',
        'Seção I SEÇÃO A1-1',
        'Art. 3º Texto do artigo 1.',
        'I – inciso 1 do artigo 1;',
        'II – inciso 2 do artigo 1;',
        '§ 1º Parágrafo 1 do artigo 1.',
        'Seção II SEÇÃO A1-2',
        'Art. 4º Texto do artigo 2.',
        'CAPÍTULO II CAPÍTULO A2',
        'Art. 5º Texto do artigo 3.',
      ]);
      expect(porTexto('SEÇÃO A1-1').id).to.equal('tit2_cap1_sec1');
      expect(porTexto('CAPÍTULO B1').id).to.equal('tit1_cap1');
    });

    it('A seção troca com a irmã dentro do capítulo', () => {
      mover('SEÇÃO A1-2', 'acima');

      expect(leitura().slice(0, 9)).to.deep.equal([
        'TÍTULO I TÍTULO A',
        'CAPÍTULO I CAPÍTULO A1',
        'Seção I SEÇÃO A1-2',
        'Art. 1º Texto do artigo 2.',
        'Seção II SEÇÃO A1-1',
        'Art. 2º Texto do artigo 1.',
        'I – inciso 1 do artigo 1;',
        'II – inciso 2 do artigo 1;',
        '§ 1º Parágrafo 1 do artigo 1.',
      ]);
    });

    it('A primeira seção não sai do capítulo e a última não passa para o capítulo seguinte', () => {
      const antes = leitura();
      mover('SEÇÃO A1-1', 'acima');
      expect(leitura()).to.deep.equal(antes);
      mover('SEÇÃO A1-2', 'abaixo');
      expect(leitura()).to.deep.equal(antes);
    });
  });

  describe('Pós-processamento central', () => {
    const PREFIXO = 'Conforme o ';

    const citar = (origem: Dispositivo, destino: Dispositivo, refId: string): RemissaoInternaValue => {
      const textoRef = textoCanonicoDoDispositivo(destino);
      origem.texto = `${PREFIXO}${textoRef}, aplica-se o disposto.`;
      return { refId, sourceUuid: origem.uuid, targetUuid: destino.uuid, targetLexmlId: destino.id, textoRef, inicio: PREFIXO.length };
    };

    const entradas = (): RemissaoInternaValue[] => Object.values(state.remissoes ?? {}).flat();

    beforeEach(() => carrega(ARTIGO_SOLTO_E_CAPITULOS));

    it('Remissão a artigo do capítulo movido acompanha a renumeração', () => {
      const origem = state.articulacao!.artigos[0];
      state.remissoes = { [origem.uuid!]: [citar(origem, state.articulacao!.artigos[2], 'r1')] };
      expect(origem.texto).to.contain('art. 3º');

      mover('SEGUNDO', 'acima');

      expect(entradas()[0].textoRef).to.equal('art. 2º');
      expect(state.articulacao!.artigos[0].texto).to.contain('art. 2º');
    });

    it('Remissão ao capítulo movido acompanha a renumeração', () => {
      const origem = state.articulacao!.artigos[0];
      state.remissoes = { [origem.uuid!]: [citar(origem, porTexto('SEGUNDO'), 'r2')] };
      const textoAntes = entradas()[0].textoRef;

      mover('SEGUNDO', 'acima');

      expect(entradas()[0].textoRef).to.not.equal(textoAntes);
      expect(entradas()[0].textoRef).to.equal(textoCanonicoDoDispositivo(porTexto('SEGUNDO')));
      expect(entradas()[0].textoRef!.toUpperCase()).to.contain('CAPÍTULO I');
    });

    it('Remissão de dentro do capítulo movido continua ligada ao destino renumerado', () => {
      const origem = state.articulacao!.artigos[2];
      state.remissoes = { [origem.uuid!]: [citar(origem, state.articulacao!.artigos[1], 'r3')] };

      mover('SEGUNDO', 'acima');

      const entrada = entradas()[0];
      expect(entrada.textoRef).to.equal('art. 3º');
      expect(state.articulacao!.artigos[1].texto).to.contain('art. 3º');
    });

    it('Agrupador e conteúdo mantêm o uuid2, que ancora os comentários', () => {
      const uuid2Capitulo = porTexto('SEGUNDO').uuid2!;
      const uuid2Artigo = state.articulacao!.artigos[2].uuid2!;

      mover('SEGUNDO', 'acima');

      expect(porTexto('SEGUNDO').uuid2).to.equal(uuid2Capitulo);
      expect(isDispositivoComentadoVivo(state.articulacao, state.revisoes, uuid2Capitulo)).to.be.true;
      expect(isDispositivoComentadoVivo(state.articulacao, state.revisoes, uuid2Artigo)).to.be.true;
    });

    it('Não acusa numeração irregular depois do movimento', () => {
      mover('SEGUNDO', 'acima');

      expect(Object.keys(state.numeracaoIrregular ?? {})).to.be.empty;
      expect((state.ui?.alertas ?? []).some(a => a.id === 'alerta-global-numeracao-irregular')).to.be.false;
    });
  });

  describe('Desfazer e refazer', () => {
    const uuidsDaArvore = (): number[] => getDispositivoAndFilhosAsLista(state.articulacao!).map(d => d.uuid!);
    const desfazer = (): void => {
      state = elementoReducer(state, { type: UNDO });
    };
    const refazer = (): void => {
      state = elementoReducer(state, { type: REDO });
    };

    beforeEach(() => carrega(DOIS_CAPITULOS));

    it('Desfazer volta à ordem, à numeração e aos uuids anteriores', () => {
      const leituraAntes = leitura();
      const uuidsAntes = uuidsDaArvore();
      const idsAntes = getDispositivoAndFilhosAsLista(state.articulacao!).map(d => d.id);

      mover('SEGUNDO', 'acima');
      desfazer();

      expect(leitura()).to.deep.equal(leituraAntes);
      expect(uuidsDaArvore()).to.deep.equal(uuidsAntes);
      expect(getDispositivoAndFilhosAsLista(state.articulacao!).map(d => d.id)).to.deep.equal(idsAntes);
      expect(state.articulacao!.artigos.map(a => a.caput!.texto)).to.deep.equal(['Texto do artigo 1.', 'Texto do artigo 2.', 'Texto do artigo 3.']);
    });

    it('Desfazer emite remoção e inclusão das linhas e marca o capítulo', () => {
      mover('SEGUNDO', 'acima');
      desfazer();

      expect(evento(StateType.ElementoRemovido)!.elementos!.length).to.equal(evento(StateType.ElementoIncluido)!.elementos!.length);
      expect(evento(StateType.ElementoMarcado)!.elementos![0].uuid).to.equal(porTexto('SEGUNDO').uuid);
      expect(state.ui!.events.some(ev => ev.stateType === StateType.AgrupadorMovido)).to.be.false;
    });

    it('Refazer repete o movimento com os mesmos uuids de depois', () => {
      mover('SEGUNDO', 'acima');
      const leituraDepois = leitura();
      const uuidsDepois = uuidsDaArvore();

      desfazer();
      refazer();

      expect(leitura()).to.deep.equal(leituraDepois);
      expect(uuidsDaArvore()).to.deep.equal(uuidsDepois);
    });

    it('Desfazer e refazer várias vezes', () => {
      const leituraAntes = leitura();
      mover('SEGUNDO', 'acima');
      const leituraDepois = leitura();

      desfazer();
      refazer();
      desfazer();
      expect(leitura()).to.deep.equal(leituraAntes);
      refazer();
      expect(leitura()).to.deep.equal(leituraDepois);
    });

    it('Edição anterior ao movimento continua desfazível', () => {
      const artigo1 = state.articulacao!.artigos[0];
      state = elementoReducer(state, {
        type: ATUALIZAR_TEXTO_ELEMENTO,
        atual: { tipo: TipoDispositivo.artigo.tipo, uuid: artigo1.uuid, conteudo: { texto: 'Texto alterado do artigo 1.' } },
      });
      expect(porTexto('Texto alterado do artigo 1.')).to.exist;

      mover('PRIMEIRO', 'abaixo');
      desfazer();
      desfazer();

      expect(porTexto('Texto alterado do artigo 1.')).to.be.undefined;
      expect(state.articulacao!.artigos[0].caput!.texto).to.equal('Texto do artigo 1.');
    });

    it('Dois movimentos seguidos são desfeitos na ordem inversa', () => {
      carrega(TRES_CAPITULOS);
      const leituraAntes = leitura();

      mover('TERCEIRO', 'acima');
      const leituraIntermediaria = leitura();
      mover('TERCEIRO', 'acima');
      expect(leitura().filter(l => l.startsWith('CAPÍTULO'))).to.deep.equal(['CAPÍTULO I TERCEIRO', 'CAPÍTULO II PRIMEIRO', 'CAPÍTULO III SEGUNDO']);

      desfazer();
      expect(leitura()).to.deep.equal(leituraIntermediaria);
      desfazer();
      expect(leitura()).to.deep.equal(leituraAntes);
    });
  });

  describe('Capítulo com artigo de alteração', () => {
    beforeEach(() => {
      carrega(DOIS_CAPITULOS);
      const hospedeiro = porTexto('Texto do artigo 3.') as Artigo;
      createAlteracao(hospedeiro);
      const citado = criaDispositivo(hospedeiro.alteracoes!, TipoDispositivo.artigo.tipo);
      citado.isDispositivoAlteracao = true;
      citado.rotulo = 'Art. 10.';
      citado.texto = 'Texto citado da norma alterada.';
    });

    it('O bloco de alteração acompanha o capítulo, sem mudança no texto', () => {
      mover('SEGUNDO', 'acima');

      const hospedeiro = porTexto('Texto do artigo 3.') as Artigo;
      expect(hospedeiro.rotulo).to.equal('Art. 1º');
      expect(hospedeiro.pai!.texto).to.equal('SEGUNDO');
      expect(hospedeiro.alteracoes!.filhos.map(d => `${d.rotulo} ${d.texto}`)).to.deep.equal(['Art. 10. Texto citado da norma alterada.']);
      expect(state.articulacao!.artigos.map(a => a.caput!.texto)).to.deep.equal(['Texto do artigo 3.', 'Texto do artigo 1.', 'Texto do artigo 2.']);
    });

    it('Desfazer devolve o capítulo com o bloco de alteração', () => {
      mover('SEGUNDO', 'acima');
      state = elementoReducer(state, { type: UNDO });

      const hospedeiro = porTexto('Texto do artigo 3.') as Artigo;
      expect(hospedeiro.rotulo).to.equal('Art. 3º');
      expect(hospedeiro.alteracoes!.filhos.map(d => d.texto)).to.deep.equal(['Texto citado da norma alterada.']);
    });
  });

  describe('Mover artigo continua como antes', () => {
    beforeEach(() => carrega(DOIS_CAPITULOS));

    it('O primeiro artigo do Capítulo II sobe para o fim do Capítulo I', () => {
      mover('Texto do artigo 3.', 'acima');

      expect(leitura()).to.deep.equal([
        'CAPÍTULO I PRIMEIRO',
        'Art. 1º Texto do artigo 1.',
        'Art. 2º Texto do artigo 2.',
        '§ 1º Parágrafo 1 do artigo 2.',
        '§ 2º Parágrafo 2 do artigo 2.',
        'Art. 3º Texto do artigo 3.',
        'CAPÍTULO II SEGUNDO',
      ]);
    });
  });
});
