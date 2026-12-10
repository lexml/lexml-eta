import { Dispositivo } from '../../dispositivo/dispositivo';
import { getTiposAgrupadorArtigoOrdenados } from './hierarquiaUtil';

export type SentidoMovimento = 'acima' | 'abaixo';

export const isAgrupadorDeArtigo = (dispositivo: Dispositivo): boolean => getTiposAgrupadorArtigoOrdenados().includes(dispositivo?.tipo);

// Agrupador só troca com o vizinho imediato do mesmo tipo, sem sair do pai (texto principal ou bloco de alteração).
export const getIrmaoAgrupadorParaMover = (agrupador: Dispositivo, sentido: SentidoMovimento): Dispositivo | undefined => {
  if (!isAgrupadorDeArtigo(agrupador) || !agrupador.pai) {
    return undefined;
  }
  const irmaos = agrupador.pai.filhos;
  const pos = irmaos.indexOf(agrupador);
  if (pos < 0) {
    return undefined;
  }
  const irmao = irmaos[sentido === 'acima' ? pos - 1 : pos + 1];
  return irmao?.tipo === agrupador.tipo ? irmao : undefined;
};
