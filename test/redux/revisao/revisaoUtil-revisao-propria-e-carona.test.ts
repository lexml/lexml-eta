import { expect } from '@open-wc/testing';
import { StateType } from '../../../src/redux/state';
import { RevisaoElemento } from '../../../src/model/revisao/revisao';
import {
  findRevisaoExibidaByElementoUuid,
  findRevisaoPropriaByElementoUuid,
  findRevisaoPropriaByElementoUuid2,
  findRevisoesDeCaronaByElementoUuid,
  findRevisoesSubordinadasByElementoUuid,
  isRevisaoDeCarona,
} from '../../../src/redux/elemento/util/revisaoUtil';

let seq = 0;

// Só os campos que as buscas consultam.
const revisao = (
  uuid: number,
  stateType: StateType,
  opcoes: { tipoAntes?: string; tipoApos?: string; principal?: RevisaoElemento; semAntes?: boolean; uuid2?: string } = {}
): RevisaoElemento =>
  ({
    id: `r${++seq}`,
    type: 'RevisaoElemento',
    stateType,
    elementoAntesRevisao: opcoes.semAntes ? undefined : { uuid, tipo: opcoes.tipoAntes ?? 'Inciso' },
    elementoAposRevisao: { uuid, uuid2: opcoes.uuid2 ?? `u${uuid}`, tipo: opcoes.tipoApos ?? 'Inciso' },
    idRevisaoElementoPrincipal: opcoes.principal?.id,
    idRevisaoElementoPai: opcoes.principal?.id,
  } as unknown as RevisaoElemento);

describe('revisaoUtil — revisão própria, de carona e exibida (#1117)', () => {
  it('dispositivo sem revisão', () => {
    const revisoes = [revisao(1, StateType.ElementoModificado)];
    expect(findRevisaoPropriaByElementoUuid(revisoes, 2)).to.be.undefined;
    expect(findRevisoesDeCaronaByElementoUuid(revisoes, 2)).to.be.empty;
    expect(findRevisaoExibidaByElementoUuid(revisoes, 2)).to.be.undefined;
  });

  it('dispositivo só com carona de movimentação', () => {
    const movido = revisao(1, StateType.ElementoIncluido, { tipoAntes: 'Artigo', tipoApos: 'Artigo' });
    const carona = revisao(2, StateType.ElementoIncluido, { principal: movido });
    const revisoes = [movido, carona];
    expect(findRevisaoPropriaByElementoUuid(revisoes, 2)).to.be.undefined;
    expect(findRevisoesDeCaronaByElementoUuid(revisoes, 2)).to.deep.equal([carona]);
    expect(isRevisaoDeCarona(revisoes, carona)).to.be.true;
    expect(findRevisaoExibidaByElementoUuid(revisoes, 2)).to.equal(carona);
  });

  it('dispositivo com carona e revisão própria: a própria é a exibida, qualquer que seja a ordem', () => {
    const movido = revisao(1, StateType.ElementoIncluido, { tipoAntes: 'Artigo', tipoApos: 'Artigo' });
    const carona = revisao(2, StateType.ElementoIncluido, { principal: movido });
    const propria = revisao(2, StateType.ElementoModificado);
    [
      [movido, carona, propria],
      [movido, propria, carona],
    ].forEach(revisoes => {
      expect(findRevisaoPropriaByElementoUuid(revisoes, 2)).to.equal(propria);
      expect(findRevisoesDeCaronaByElementoUuid(revisoes, 2)).to.deep.equal([carona]);
      expect(findRevisaoExibidaByElementoUuid(revisoes, 2)).to.equal(propria);
    });
  });

  it('dispositivo com duas caronas (grupo aninhado)', () => {
    const artigo = revisao(1, StateType.ElementoIncluido, { tipoAntes: 'Artigo', tipoApos: 'Artigo' });
    const inciso = revisao(2, StateType.ElementoIncluido);
    const caronaDoArtigo = revisao(3, StateType.ElementoIncluido, { tipoAntes: 'Alinea', tipoApos: 'Alinea', principal: artigo });
    const caronaDoInciso = revisao(3, StateType.ElementoIncluido, { tipoAntes: 'Alinea', tipoApos: 'Alinea', principal: inciso });
    const revisoes = [artigo, inciso, caronaDoArtigo, caronaDoInciso];
    expect(findRevisoesDeCaronaByElementoUuid(revisoes, 3)).to.deep.equal([caronaDoArtigo, caronaDoInciso]);
    expect(findRevisaoPropriaByElementoUuid(revisoes, 3)).to.be.undefined;
    expect(findRevisaoExibidaByElementoUuid(revisoes, 3)).to.equal(caronaDoInciso);
  });

  it('subordinada de grupo de exclusão ou de inclusão não é carona', () => {
    const excluido = revisao(1, StateType.ElementoRemovido, { tipoAntes: 'Artigo', tipoApos: 'Artigo' });
    const filhoExcluido = revisao(2, StateType.ElementoRemovido, { principal: excluido });
    const incluido = revisao(3, StateType.ElementoIncluido, { semAntes: true, tipoApos: 'Artigo' });
    const filhoIncluido = revisao(4, StateType.ElementoIncluido, { semAntes: true, principal: incluido });
    const revisoes = [excluido, filhoExcluido, incluido, filhoIncluido];
    expect(isRevisaoDeCarona(revisoes, filhoExcluido)).to.be.false;
    expect(isRevisaoDeCarona(revisoes, filhoIncluido)).to.be.false;
    expect(findRevisoesSubordinadasByElementoUuid(revisoes, 2)).to.deep.equal([filhoExcluido]);
    expect(findRevisaoExibidaByElementoUuid(revisoes, 2)).to.equal(filhoExcluido);
  });

  it('revisão própria pelo uuid2', () => {
    const movido = revisao(1, StateType.ElementoIncluido, { tipoAntes: 'Artigo', tipoApos: 'Artigo', uuid2: 'x' });
    const carona = revisao(2, StateType.ElementoIncluido, { principal: movido, uuid2: 'y' });
    const revisoes = [movido, carona];
    expect(findRevisaoPropriaByElementoUuid2(revisoes, 'x')).to.equal(movido);
    expect(findRevisaoPropriaByElementoUuid2(revisoes, 'y')).to.be.undefined;
  });
});
