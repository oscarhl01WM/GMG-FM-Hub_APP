import type { TrackingQuery } from "./activity-tracking-client";

type TrackingViewState = { query: TrackingQuery; coordination: string | undefined };
let pending: TrackingViewState | null = null;

/** Conserva temporalmente la consulta al abrir el seguimiento individual en esta pestaña. */
export function rememberTrackingView(state: TrackingViewState): void {
  pending = { query: { ...state.query }, coordination: state.coordination };
}

/** La vista se recupera una sola vez y las referencias se revalidan en el servidor. */
export function takeTrackingView(): TrackingViewState | null {
  const state = pending;
  pending = null;
  return state;
}
