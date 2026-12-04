import { expect } from '@open-wc/testing';
import { abreArticulacao } from '../../../src/redux/elemento/reducer/abreArticulacao';
import { createArticulacao, criaDispositivo } from '../../../src/model/lexml/dispositivo/dispositivoLexmlFactory';
import { TipoDispositivo } from '../../../src/model/lexml/tipo/tipoDispositivo';
import { Artigo } from '../../../src/model/dispositivo/dispositivo';
import { StateType } from '../../../src/redux/state';

describe('Abertura de remissão inválida — identidade do link', () => {
  function abrir(texto: string, idsRemissoesInvalidas?: string[]) {
    const articulacao = createArticulacao();
    const artigo = criaDispositivo(articulacao, TipoDispositivo.artigo.tipo) as Artigo;
    articulacao.renumeraFilhos();
    artigo.createRotulo(artigo);
    artigo.id = 'art1';
    artigo.caput!.id = 'art1_cpt';
    artigo.texto = texto;
    const state = abreArticulacao({}, { articulacao, idsRemissoesInvalidas });
    const html = document.createElement('div');
    html.innerHTML = artigo.texto!;
    return { state, artigo, links: Array.from(html.querySelectorAll('a')) };
  }

  it('atribui ao link inválido o refId do registro antes de criar os Elementos da UI', () => {
    const { state, artigo, links } = abrir('Ver <a href="art99" data-lexml-ref="art99" class="lexml-remissao-interna">art. 99</a>.');
    const entry = state.remissoes![artigo.uuid!][0];
    expect(entry.valida).to.equal(false);
    expect(entry.targetUuid).to.be.undefined;
    expect(links[0].getAttribute('data-ref-id')).to.equal(entry.refId);
    const carregado = state.ui!.events.find(e => e.stateType === StateType.DocumentoCarregado)!;
    const elemento = carregado.elementos!.find(e => e.uuid === artigo.uuid)!;
    expect(elemento.conteudo?.texto).to.include(`data-ref-id="${entry.refId}"`);
  });

  it('mantém inválida a ocorrência persistida quando outro dispositivo herdou o id', () => {
    const { state, artigo, links } = abrir('Ver <a href="art1" data-lexml-ref="art1" data-ri-id="_ri1" class="lexml-remissao-interna">art. 1º</a>.', ['_ri1']);
    const entries = state.remissoes![artigo.uuid!];
    expect(entries).to.have.length(1);
    expect(entries[0]).to.include({ valida: false, idPersistido: '_ri1', targetLexmlId: 'art1' });
    expect(entries[0].targetUuid).to.be.undefined;
    expect(links[0].getAttribute('data-ref-id')).to.equal(entries[0].refId);
  });

  it('atribui identidades distintas a links para o mesmo destino excluído', () => {
    const link = '<a href="art99" data-lexml-ref="art99" class="lexml-remissao-interna">art. 99</a>';
    const { state, artigo, links } = abrir(`Ver ${link} e ${link}.`);
    const entries = state.remissoes![artigo.uuid!];
    expect(entries).to.have.length(2);
    expect(entries[0].refId).to.not.equal(entries[1].refId);
    expect(links.map(l => l.getAttribute('data-ref-id'))).to.deep.equal(entries.map(e => e.refId));
  });
});
