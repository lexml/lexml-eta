import { Artigo } from '../../../src/model/dispositivo/dispositivo';
import { isArtigo } from '../../../src/model/dispositivo/tipo';
import { buildProjetoNormaFromJsonix } from '../../../src/model/lexml/documento/conversor/buildProjetoNormaFromJsonix';
import { getDispositivoAndFilhosAsLista } from '../../../src/model/lexml/hierarquia/hierarquiaUtil';
import { updateIdDispositivoAndFilhos } from '../../../src/model/lexml/util/idUtil';
import { MPV_905_2019 } from '../../doc/mpv_905_2019';
import { CenarioDaMatriz, criarDocumentoDaMatriz, MatrizDeRevisao, descreveMatrizDeRevisao } from './revisaoMatrizFilhoDeMovido';

// #1083: a matriz de tela × modelo da #1117 aplicada ao capítulo movido. Documento: os três primeiros capítulos da MPV 905/2019,
// com dois artigos cada (Cap. I: arts. 1º e 2º; Cap. II: arts. 3º e 4º; Cap. III: arts. 5º e 6º).
export const CAP1 = 'cap1';
export const CAP2 = 'cap2';
export const CAP3 = 'cap3';
export const ART1 = 'art1';
export const ART3 = 'art3';
export const ART4 = 'art4';
export const ART5 = 'art5';

const documento = (): any => {
  const projetoNorma = buildProjetoNormaFromJsonix(MPV_905_2019);
  const articulacao = projetoNorma.articulacao!;
  const sai = (d: any): void => {
    getDispositivoAndFilhosAsLista(d)
      .filter(isArtigo)
      .reverse()
      .forEach(a => a.pai!.removeFilho(a as Artigo));
    d.pai?.removeFilho(d);
  };
  articulacao.filhos.slice(3).forEach(sai);
  articulacao.filhos.forEach(capitulo => capitulo.filhos.slice(2).forEach(sai));
  articulacao.renumeraArtigos();
  updateIdDispositivoAndFilhos(articulacao);
  return criarDocumentoDaMatriz(projetoNorma);
};

const CENARIO: CenarioDaMatriz = {
  documento,
  ids: [CAP1, CAP2, CAP3, ART1, ART3, ART4, ART5],
  tipos: ['Capitulo', 'Artigo', 'Paragrafo', 'Inciso', 'Alinea', 'Item'],
};

export const descreveMatrizDeAgrupador = (titulo: string, definirSequencias: (m: MatrizDeRevisao) => void): void => descreveMatrizDeRevisao(titulo, definirSequencias, CENARIO);
