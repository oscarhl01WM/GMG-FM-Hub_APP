import { apiRequest } from "@/shared/utils/api-client/api-client";

export type ReportQueryFilters = { period: string; route: string; activityTypeId: string; coordinatorId: string };

export type ReportRow = { routeId: string | null; routeName: string; activityId: string; activityName: string;
  activityTypeId: string; activityTypeName: string; assigned: number; inProgress: number; completed: number };
export type ReportPage = { items: ReportRow[]; page: number; pageSize: number; totalRows: number; totalPages: number;
  filters: { periods: { value: string; label: string }[]; routes: { id: string; name: string }[];
    activityTypes: { id: string; name: string }[]; coordinators: { id: string; name: string }[] };
  dataStatus: { partial: boolean; hubspotOutdated: boolean; oldestFetchedAtUtc: string | null } };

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

export async function getActivityTrackingReport(page: number, pageSize: number, signal: AbortSignal,
  filters?: ReportQueryFilters): Promise<ReportPage> {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (filters?.period) params.set("period", filters.period);
  if (filters?.route === "without") params.set("withoutRoute", "true");
  else if (filters?.route) params.set("routeId", filters.route);
  if (filters?.activityTypeId) params.set("activityTypeId", filters.activityTypeId);
  if (filters?.coordinatorId) params.set("coordinatorId", filters.coordinatorId);
  for (;;) {
    if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
    let response: Response;
    try { response = await apiRequest("/api/v1/reports/activity-tracking?" + params.toString(), { signal }); }
    catch (error) {
      if (signal.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
      throw new Error("No fue posible consultar el reporte. Inténtalo de nuevo.", { cause: error });
    }
    if (response.status === 202) { await waitForRetry(response.headers.get("Retry-After"), signal); continue; }
    if (response.status === 401 || response.status === 403) throw new Error("Inicia sesión con una cuenta autorizada para consultar el reporte.");
    if (!response.ok) throw new Error("No fue posible consultar el reporte. Inténtalo de nuevo.");
    return response.json() as Promise<ReportPage>;
  }
}
