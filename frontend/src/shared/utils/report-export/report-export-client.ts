import { apiRequest } from "@/shared/utils/api-client/api-client";

export type ReportName = "student-route-progress" | "activity-tracking" | "student-activity-results";
export type ExportFilters = Record<string, string | boolean | null | undefined>;
export type ReportExportRequest = { filters: ExportFilters; columns: string[]; acceptPartial: boolean };
export type ReportExportResult = { state: "ready"; blob: Blob } | { state: "partial" };

const excelType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const reportNames: readonly ReportName[] = ["student-route-progress", "activity-tracking", "student-activity-results"];
const reportFilenames: Record<ReportName, string> = {
  "student-route-progress": "consulta-avance-de-ruta.xlsx",
  "activity-tracking": "consulta-seguimiento-agregado.xlsx",
  "student-activity-results": "consulta-resultados-por-estudiante-y-actividad.xlsx",
};

export class ReportExportError extends Error {
  constructor(public readonly code: string, message: string) { super(message); }
}

function cancelled() { return new DOMException("Exportación cancelada.", "AbortError"); }

function waitForRetry(value: string | null, signal: AbortSignal): Promise<void> {
  const seconds = value && /^\d+$/.test(value) ? Number(value) : 2;
  const delay = Math.min(30000, Math.max(1000, seconds * 1000));
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(cancelled()); return; }
    const abort = () => { clearTimeout(timer); reject(cancelled()); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, delay);
    signal.addEventListener("abort", abort, { once: true });
  });
}

/** Solicita un libro completo; una respuesta parcial requiere confirmación antes de reintentar. */
export async function requestReportExport(report: ReportName, request: ReportExportRequest,
  signal: AbortSignal): Promise<ReportExportResult> {
  if (!reportNames.includes(report)) throw new ReportExportError("invalid_report", "No fue posible generar el archivo.");
  const body = JSON.stringify(request);
  for (;;) {
    if (signal.aborted) throw cancelled();
    let response: Response;
    try {
      response = await apiRequest("/api/v1/reports/" + report + "/export", { method: "POST", body, signal });
    } catch {
      if (signal.aborted) throw cancelled();
      throw new ReportExportError("network_error", "No fue posible generar el archivo.");
    }
    if (response.status === 202) {
      await waitForRetry(response.headers.get("Retry-After"), signal);
      continue;
    }
    if (response.status === 409) {
      const error = await response.json().catch(() => ({})) as { code?: string };
      if (error.code === "export_partial_confirmation_required") return { state: "partial" };
      if (error.code === "coordination_reference_stale" || error.code === "route_reference_stale")
        throw new ReportExportError(error.code, "La selección ya no está disponible. Actualiza los filtros.");
      if (error.code === "export_empty")
        throw new ReportExportError(error.code, "No hay resultados para exportar.");
      throw new ReportExportError(error.code ?? "export_conflict", "No fue posible generar el archivo. Inténtalo de nuevo.");
    }
    if (response.status === 401 || response.status === 403)
      throw new ReportExportError("unauthorized", "Inicia sesión con una cuenta autorizada para exportar.");
    if (response.status === 422)
      throw new ReportExportError("export_value_not_representable", "Un dato no puede representarse en Excel sin pérdida.");
    const contentType = response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
    if (response.status !== 200 || contentType !== excelType)
      throw new ReportExportError("export_failed", "No fue posible generar el archivo.");
    const blob = await response.blob();
    if (signal.aborted) throw cancelled();
    if (blob.size === 0) throw new ReportExportError("empty_file", "No fue posible generar el archivo.");
    return { state: "ready", blob };
  }
}

/** Inicia la descarga local y libera la URL una vez entregada al navegador. */
export function downloadReportExport(blob: Blob, report: ReportName): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = reportFilenames[report];
  document.body.appendChild(link);
  try { link.click(); }
  finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 0); }
}
