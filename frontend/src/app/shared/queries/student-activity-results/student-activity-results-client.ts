import { apiRequest } from "@/shared/utils/api-client/api-client";

export type ResultValue = { state: "available" | "missing" | "unavailable"; value?: string };
export type ResultRoute = { state: "available" | "none" | "unavailable"; value?: { name: string; version: number } };
export type ResultOption = { value: string; label: string };
export type ResultFilters = { businessState: string; period: string; route: string; coordination: string; activity: string };
export type ResultItem = { localStudentId?: ResultValue; hubspotDealId?: ResultValue; hubspotContactId?: ResultValue; associationGeneration?: ResultValue; pipeline?: ResultValue; technicalSpecialty?: ResultValue; hubspotSpecialty?: ResultValue; archived?: ResultValue; firstName?: ResultValue; lastName?: ResultValue; email?: ResultValue; phone?: ResultValue; rowId: string; student: ResultValue; identification: ResultValue; businessState: string;
  period: ResultValue; coordination: ResultValue; activity: { name: string; type: string }; route: ResultRoute;
  criterion: ResultValue; capture: ResultValue; activityCompletion: ResultValue; result: ResultValue;
  modules: { state: "available" | "unavailable"; items: { name: string; result: ResultValue }[] };
  fields: { state: "available" | "unavailable"; items: { name: string; required: boolean; value: ResultValue }[] } };
export type ResultPage = { items: ResultItem[]; page: number; pageSize: number; totalItems: number; totalPages: number;
  pageAdjusted: boolean; filters: { periods: ResultOption[]; routes: ResultOption[]; coordinations: ResultOption[] };
  selectedCoordination: string; dataStatus: { partial: boolean; outdated: boolean; oldestAffectedAtUtc: string | null } };

export class ResultReferenceError extends Error {
  constructor(public readonly code: string) { super("La selección ya no está disponible. Selecciona una opción actual."); }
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

export async function getStudentActivityResults(page: number, pageSize: number, signal: AbortSignal,
  filters?: ResultFilters): Promise<ResultPage> {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (filters) {
    params.set("businessState", filters.businessState);
    if (filters.period) params.set("period", filters.period);
    if (filters.route) params.set("route", filters.route);
    if (filters.coordination) params.set("coordination", filters.coordination);
    if (filters.activity.trim()) params.set("activity", filters.activity.trim());
  }
  for (;;) {
    if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
    let response: Response;
    try { response = await apiRequest("/api/v1/reports/student-activity-results?" + params.toString(), { signal }); }
    catch (error) {
      if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
      throw new Error("No fue posible consultar el reporte. Inténtalo de nuevo.", { cause: error });
    }
    if (response.status === 202) { await waitForRetry(response.headers.get("Retry-After"), signal); continue; }
    if (response.status === 401 || response.status === 403) throw new Error("Inicia sesión con una cuenta autorizada para consultar el reporte.");
    if (response.status === 409) {
      const body = await response.json().catch(() => ({})) as { code?: string };
      throw new ResultReferenceError(body.code ?? "reference_stale");
    }
    if (!response.ok) throw new Error("No fue posible consultar el reporte. Inténtalo de nuevo.");
    return response.json() as Promise<ResultPage>;
  }
}
