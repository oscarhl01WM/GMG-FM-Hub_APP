import { apiRequest } from "@/shared/utils/api-client/api-client";

export type StudentStatus = "Activo" | "Egresado" | "Excluido" | "Retiro voluntario";
export type StudentRouteProgress = {
  status: "available" | "no_route" | "unavailable";
  completed: number | null;
  total: number | null;
  percentage: number | null;
};
export type StudentTrackingStatus = "green" | "yellow" | "orange" | "red" | "no_results" |
  "insufficient_results" | "no_route" | "unavailable";
export type StudentProgressRange = { minimum: string; maximum: string };
export type StudentCurrentRoute = { status: "available" | "no_route" | "unavailable"; name: string | null;
  versionId?: string | null; versionNumber?: number | null };
export type StudentRouteOption = { ref: string; name: string; version: number };
export type Student = {
  id: string;
  name: string | null;
  identification: string | null;
  specialty: string | null;
  coordination: string | null;
  currentRoute?: StudentCurrentRoute | null;
  routeProgress?: StudentRouteProgress | null;
  trackingStatus?: StudentTrackingStatus | null;
};
export type StudentDataStatus = { partial?: boolean; hubspotOutdated: boolean; oldestFetchedAtUtc: string | null;
  progressFilterPartial?: boolean; trackingFilterPartial?: boolean; routeFilterPartial?: boolean; routeOptionsPartial?: boolean };
export type StudentProfile = Student & { email: string | null; phone: string | null; dataStatus?: StudentDataStatus };
export type StudentFilters = Record<string, string>;
export type StudentPage = {
  items: Student[];
  page: number;
  totalPages: number;
  total: number;
  coordinationOptions: string[];
  selectedCoordination: string | null;
  routeOptions?: StudentRouteOption[] | null;
  dataStatus?: StudentDataStatus;
};

async function readResponse<T>(response: Response): Promise<T> {
  if (response.status === 401 || response.status === 403) throw new Error("Inicia sesión con una cuenta autorizada para consultar estudiantes.");
  if (response.status === 404) throw new Error("No se encontró el estudiante solicitado.");
  if (!response.ok) throw new Error("No fue posible consultar la información de estudiantes. Inténtalo de nuevo.");
  return response.json() as Promise<T>;
}

export async function getStudents(
  state: StudentStatus,
  page: number,
  filters?: StudentFilters,
  coordination?: string,
  signal?: AbortSignal,
  progress?: StudentProgressRange,
): Promise<StudentPage> {
  const query = new URLSearchParams({ state, page: String(page) });
  for (const [column, value] of Object.entries(filters ?? {})) {
    if (value.trim()) query.set(`filters[${column}]`, value.trim());
  }
  if (coordination?.trim()) query.set("coordination", coordination.trim());
  if (progress?.minimum) query.set("progressMin", progress.minimum);
  if (progress?.maximum) query.set("progressMax", progress.maximum);
  const path = `/api/v1/students?${query}`;
  for (;;) {
    if (signal?.aborted) throw new DOMException("Consulta cancelada.", "AbortError");
    const response = await (signal ? apiRequest(path, { signal }) : apiRequest(path));
    if (response.status !== 202) return readResponse<StudentPage>(response);
    await waitForRetry(response.headers.get("Retry-After"), signal);
  }
}

function waitForRetry(retryAfter: string | null, signal?: AbortSignal): Promise<void> {
  const seconds = retryAfter !== null && /^\d+$/.test(retryAfter) ? Number(retryAfter) : NaN;
  const date = retryAfter === null ? NaN : Date.parse(retryAfter);
  const requested = Number.isFinite(seconds) ? seconds * 1000 : Number.isFinite(date) ? date - Date.now() : 2000;
  const delay = Math.min(2_147_483_647, Math.max(1000, requested));
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new DOMException("Consulta cancelada.", "AbortError")); return; }
    const abort = () => { clearTimeout(timer); reject(new DOMException("Consulta cancelada.", "AbortError")); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", abort); resolve(); }, delay);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

export async function getStudent(id: string, signal?: AbortSignal): Promise<StudentProfile> {
  const path = `/api/v1/students/${encodeURIComponent(id)}/profile`;
  return readResponse<StudentProfile>(await (signal ? apiRequest(path, { signal }) : apiRequest(path)));
}

export function displayStudentValue(value: string | null | undefined): string {
  return value?.trim() || "No disponible";
}
