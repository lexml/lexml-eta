import { Artigo } from '../../../model/dispositivo/dispositivo';
import { RemissaoExternaValue } from '../../../model/remissao';
import { stripHtml } from '../../../util/html-util';

// Cada detecção acrescenta entradas ao registro: cada trecho do texto vale uma só vez, para a citação mais longa e, no empate, a mais recente.
export const remissoesDoArtigo = (remissoes: Record<string, RemissaoExternaValue> | undefined, artigo: Artigo): RemissaoExternaValue[] => {
  const texto = stripHtml(artigo.texto);
  const doArtigo = Object.values(remissoes ?? {}).filter(r => r.sourceUuid === artigo.uuid);
  const validas = new Set(doArtigo.filter(r => !(r.textoRef && texto.includes(r.textoRef)) && artigo.texto.includes(`data-ref-id="${r.refId}"`)));

  const ocupados: [number, number][] = [];
  const ocupaTrecho = (textoRef: string): boolean => {
    for (let inicio = texto.indexOf(textoRef); inicio !== -1; inicio = texto.indexOf(textoRef, inicio + 1)) {
      const fim = inicio + textoRef.length;
      if (ocupados.every(([i, f]) => fim <= i || inicio >= f)) {
        ocupados.push([inicio, fim]);
        return true;
      }
    }
    return false;
  };

  [...doArtigo]
    .reverse()
    .filter(r => !!r.textoRef)
    .sort((a, b) => b.textoRef!.length - a.textoRef!.length)
    .forEach(r => ocupaTrecho(r.textoRef!) && validas.add(r));

  return doArtigo.filter(r => validas.has(r));
};
