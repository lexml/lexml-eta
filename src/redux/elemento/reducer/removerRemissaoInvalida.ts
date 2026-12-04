import { State, StateType } from '../../state';
import { findDispositivoByUuid } from '../../../model/lexml/hierarquia/hierarquiaUtil';
import { createElementoValidado, createElementoValidadoComExtras } from '../../../model/elemento/elementoUtil';
import { TipoMensagem } from '../../../model/lexml/util/mensagem';
import { MENSAGEM_REMISSAO_INVALIDA } from '../../../model/remissao/remissao';

export const removerRemissaoInvalida = (state: any, action: any): State => {
  const oldEntries = state.remissoes?.[action.sourceUuid] ?? [];
  const oldInvalidas = oldEntries.filter((r: any) => r.valida === false);

  if (oldInvalidas.length === 0) {
    return { ...state, ui: { ...state.ui, events: [] } };
  }

  const restantesRefIds = new Set((action.remissoesRestantes ?? []).map((r: any) => r.refId));
  const invalidasRemovidas = oldInvalidas.filter((r: any) => !restantesRefIds.has(r.refId));

  if (invalidasRemovidas.length === 0) {
    return { ...state, ui: { ...state.ui, events: [] } };
  }

  // Inválida ainda no DOM mantém a entrada do registro: o DOM não traz idPersistido nem textoRef, e sem eles o id gravado no link e o da lista divergiriam ao salvar.
  const invalidasRestantes = oldInvalidas.filter((r: any) => restantesRefIds.has(r.refId));
  const invalidasRestantesPorRefId = new Map(invalidasRestantes.map((r: any) => [r.refId, r]));
  const novaEntradas = (action.remissoesRestantes ?? []).map((r: any) => invalidasRestantesPorRefId.get(r.refId) ?? r);

  const novoRegistro = { ...(state.remissoes || {}), [action.sourceUuid]: novaEntradas };

  const dispositivo = findDispositivoByUuid(state.articulacao, action.sourceUuid, true);
  if (!dispositivo) {
    return { ...state, remissoes: novoRegistro, ui: { ...state.ui, events: [] } };
  }

  let elementoValidado;
  let alertas = state.ui?.alertas ?? [];
  if (invalidasRestantes.length > 0) {
    // Ainda há links inválidos — mantém a mensagem e o alerta
    const mensagemInvalida = { tipo: TipoMensagem.ERROR, descricao: MENSAGEM_REMISSAO_INVALIDA };
    elementoValidado = createElementoValidadoComExtras(dispositivo, [mensagemInvalida]);
  } else {
    // Todos os links inválidos foram removidos — sem mensagem extra, remove o alerta
    elementoValidado = createElementoValidado(dispositivo);
    const idAlerta = `alerta-remissao-invalida-${action.sourceUuid}`;
    alertas = alertas.filter((a: any) => a.id !== idAlerta);
  }

  const events = [{ stateType: StateType.ElementoValidado, elementos: [elementoValidado] }];

  return {
    ...state,
    remissoes: novoRegistro,
    ui: { ...state.ui, events, alertas },
  };
};
