import { apiRequest } from "@/shared/utils/api-client/api-client";

export type ReportValue = { state: "available" | "missing" | "unavailable"; value?: string };
export type ReportOption = { value: string; label: string };
export type ReportFilters = { businessState: string; period: string; route: string; coordination: string; trackingStatus: string };
export type ReportItem = { localStudentId?: ReportValue; hubspotDealId?: ReportValue; hubspotContactId?: ReportValue; associationGeneration?: ReportValue; pipeline?: ReportValue; technicalSpecialty?: ReportValue; hubspotSpecialty?: ReportValue; archived?: ReportValue; firstName?: ReportValue; lastName?: ReportValue; email?: ReportValue; phone?: ReportValue; rowId: string; student: ReportValue; identification: ReportValue; specialty: ReportValue;
  coordination: ReportValue; period: ReportValue; businessState: string;
  currentRoute: { status: "available" | "no_route" | "unavailable"; name: string | null; versionId: string | null; versionNumber: number | null };
  routeProgress: { status: "available" | "no_route" | "unavailable"; completed: number | null; total: number | null; percentage: number | null };
  trackingStatus: string };
export type ReportPage = { items: ReportItem[]; page: number; pageSize: number; totalItems: number; totalPages: number;
  pageAdjusted: boolean; filters: { periods: ReportOption[]; routes: ReportOption[]; coordinations: ReportOption[] };
  selectedCoordination: string; dataStatus: { partial: boolean; outdated: boolean; resultsPartial?: boolean; routeOptionsPartial?: boolean; periodOptionsPartial?: boolean; coordinationOptionsPartial?: boolean } };

export class ReportReferenceError extends Error {
  constructor(public readonly code: string) { super("La selección ya no está disponible. Selecciona una opción actual."); }
}

function waitForRetry(value: string | null, signal: AbortSignal): Promise<void> {
  const seconds = value && /^\d+$/.test(value) ? Number(value) : 2;
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Consulta cancelada.", "AbortError")); return; }
    const abort = () => { clearTimeout(timer); reject(new DOMException("Consulta cancelada.", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, Math.min(30000, Math.max(1000, seconds * 1000)));
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function getStudentRouteProgress(page: number, pageSize: number, signal: AbortSignal,
  filters: ReportFilters): Promise<ReportPage> {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), businessState: filters.businessState });
  if (filters.period) params.set("period", filters.period);
  if (filters.route) params.set("route", filters.route);
  if (filters.coordination) params.set("coordination", filters.coordination);
  if (filters.trackingStatus) params.set("trackingStatus", filters.trackingStatus);
  for (;;) {
    if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
    let response: Response;
    try { response = await apiRequest("/api/v1/reports/student-route-progress?" + params.toString(), { signal }); }
    catch (error) {
      if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
      throw new Error("No fue posible consultar el reporte. Inténtalo de nuevo.", { cause: error });
    }
    if (response.status === 202) { await waitForRetry(response.headers.get("Retry-After"), signal); continue; }
    if (response.status === 401 || response.status === 403) throw new Error("Inicia sesión con una cuenta autorizada para consultar el reporte.");
    if (response.status === 409) {
      const body = await response.json().catch(() => ({})) as { code?: string };
      throw new ReportReferenceError(body.code ?? "reference_stale");
    }
    if (!response.ok) throw new Error("No fue posible consultar el reporte. Inténtalo de nuevo.");
    return response.json() as Promise<ReportPage>;
  }
}
