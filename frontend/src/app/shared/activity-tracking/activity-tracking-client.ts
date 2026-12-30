import { apiRequest } from "@/shared/utils/api-client/api-client";

export type TrackingStatus = "Activo" | "Egresado" | "Excluido" | "Retiro voluntario";
export type TrackingQuery = {
  businessState: TrackingStatus;
  page: number;
  includeRetired: boolean;
  route: string;
  activityState: string;
  student: string;
  identification: string;
  activity: string;
  result: string;
  specialFields: string;
};
export type TrackingValue = { state: "available" | "missing" | "unavailable"; display: string | null };
export type TrackingItem = {
  assignmentId: string;
  studentId: string;
  retired: boolean;
  student: string | null;
  identification: string | null;
  coordination: string | null;
  activityType: string;
  activity: string;
  route: { state: "available" | "none" | "unavailable"; name: string | null; version: number | null };
  activityState: { state: "available" | "missing" | "unavailable"; value: string | null };
  result: TrackingValue;
  specialFields: { state: "available" | "unavailable"; items: (TrackingValue & { name: string })[] };
};
export type TrackingPage = {
  items: TrackingItem[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  pageAdjusted: boolean;
  coordinationOptions: { ref: string; label: string }[];
  selectedCoordination: string;
  routeOptions: { ref: string; name: string; version: number }[];
  cache: { partial: boolean; outdated: boolean; oldestAffectedAtUtc: string | null };
};

export class TrackingReferenceError extends Error {
  constructor(public readonly code: string) { super("La selección ya no está disponible."); }
}

function waitForRetry(value: string | null, signal: AbortSignal): Promise<void> {
  const seconds = value && /^\d+$/.test(value) ? Number(value) : 2;
  const delay = Math.min(30000, Math.max(1000, seconds * 1000));
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Consulta cancelada.", "AbortError")); return; }
    const abort = () => { clearTimeout(timer); reject(new DOMException("Consulta cancelada.", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, delay);
    signal.addEventListener("abort", abort, { once: true });
  });
}

/** Consulta la API propia y espera la primera carga de la caché cuando corresponda. */
export async function getActivityTracking(query: TrackingQuery, coordination: string | undefined,
  signal: AbortSignal): Promise<TrackingPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "boolean") { if (value) params.set(key, "true"); }
    else if (typeof value === "number" || value.trim()) params.set(key, String(value));
  }
  if (coordination) params.set("coordination", coordination);
  for (;;) {
    if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
    let response: Response;
    try { response = await apiRequest(`/api/v1/activity-tracking?${params}`, { signal }); }
    catch (error) {
      if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
      throw new Error("No fue posible consultar el seguimiento. Inténtalo de nuevo.", { cause: error });
    }
    if (response.status === 202) { await waitForRetry(response.headers.get("Retry-After"), signal); continue; }
    if (response.status === 409) {
      const data = await response.json().catch(() => ({})) as { code?: string };
      throw new TrackingReferenceError(data.code ?? "reference_stale");
    }
    if (response.status === 401 || response.status === 403) throw new Error("Inicia sesión con una cuenta autorizada para consultar el seguimiento.");
    if (!response.ok) throw new Error("No fue posible consultar el seguimiento. Inténtalo de nuevo.");
    return response.json() as Promise<TrackingPage>;
  }
}
