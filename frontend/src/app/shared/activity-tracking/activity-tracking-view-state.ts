import type { TrackingQuery, TrackingSelectionItem } from "./activity-tracking-client";

type TrackingViewState = { query: TrackingQuery; coordination: string | undefined; selected?: TrackingSelectionItem[]; binding?: string; uncertain?: string[] };
let pending: TrackingViewState | null = null;

/** Conserva temporalmente la consulta al abrir el seguimiento individual en esta pestaña. */
export function rememberTrackingView(state: TrackingViewState): void {
  pending = { query: { ...state.query }, coordination: state.coordination,
    selected: state.selected?.map(({ assignmentId, student, activity }) => ({ assignmentId, student, activity })), binding: state.binding,
    uncertain: state.uncertain ? [...state.uncertain] : undefined };
}

/** La vista se recupera una sola vez y las referencias se revalidan en el servidor. */
export function takeTrackingView(): TrackingViewState | null {
  const state = pending;
  pending = null;
  return state;
}
