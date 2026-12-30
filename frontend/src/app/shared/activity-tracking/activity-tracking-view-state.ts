import type { TrackingQuery, TrackingSelectionItem } from "./activity-tracking-client";

type TrackingViewState = { query: TrackingQuery; coordination: string | undefined; selected?: TrackingSelectionItem[]; binding?: string; uncertain?: string[] };
let pending: TrackingViewState | null = null;
const listeners = new Set<() => void>();

export function subscribeTrackingView(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function notifyTrackingView(): void { listeners.forEach(listener => listener()); }

/** Conserva temporalmente la consulta al abrir el seguimiento individual en esta pestaña. */
export function rememberTrackingView(state: TrackingViewState): void {
  pending = { query: { ...state.query }, coordination: state.coordination,
    selected: state.selected?.map(({ assignmentId, student, activity }) => ({ assignmentId, student, activity })), binding: state.binding,
    uncertain: state.uncertain ? [...state.uncertain] : undefined };
  notifyTrackingView();
}

/** Consulta la revisión pendiente sin consumir la vista de la tabla. */
export function hasUncertainTrackingAssignment(assignmentId: string): boolean {
  return pending?.uncertain?.includes(assignmentId) ?? false;
}

/** Registra una revisión explícita para esa asignación, sin afectar las demás. */
export function resolveUncertainTrackingAssignment(assignmentId: string): boolean {
  if (!pending?.uncertain?.includes(assignmentId)) return false;
  pending.uncertain = pending.uncertain.filter(id => id !== assignmentId);
  notifyTrackingView();
  return true;
}

/** La vista se recupera una sola vez y las referencias se revalidan en el servidor. */
export function takeTrackingView(): TrackingViewState | null {
  const state = pending;
  pending = null;
  notifyTrackingView();
  return state;
}
