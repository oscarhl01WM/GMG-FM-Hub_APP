import { apiRequest } from "@/shared/utils/api-client/api-client";

export type RouteTypeOption = { id: string; name: string; isPlaceholder: boolean };
export type RouteActivityOption = { id: string; name: string; typeId: string; typeName: string; isPlaceholder: boolean };
export type RouteActivity = { elementId: string; activityId: string; name: string; typeId: string; availableForSelection: boolean; position: number; isPlaceholder: boolean };
export type RouteRequirement = { elementId: string; typeId: string; name: string; position: number };
export type RouteVersion = { routeId: string; versionId: string; versionNumber: number; name: string; isActive: boolean;
  basedOnVersionId: string | null; createdBy: string; createdAt: string; version: string;
  activities: RouteActivity[]; requirements: RouteRequirement[] };
export type RouteActivityInput = { activityId: string; position: number; sourceElementId?: string };
export type RouteRequirementInput = { typeId: string; position: number; sourceElementId?: string };
export type RouteInput = { name: string; activities: RouteActivityInput[]; requirements: RouteRequirementInput[] };
export type OmittedActivity = { activityId: string; name: string };
export type RoutePreview = { source: RouteVersion; activities: RouteActivity[]; requirements: RouteRequirement[];
  omittedActivities: OmittedActivity[]; repetitionConflicts: string[] };

const messages: Record<string, string> = {
  invalid_input: "Revisa el nombre y agrega al menos una actividad o requisito.",
  duplicate_name: "El nombre ya pertenece a otra ruta.",
  stale_version: "La versión cambió. Recarga la información antes de continuar.",
  repetition_not_allowed: "El tipo de actividad no permite repeticiones. Ajusta la ruta antes de guardar.",
  requirement_not_allowed: "El tipo de actividad ya no permite nuevos espacios reservados. Ajusta los requisitos antes de guardar.",
  selection_unavailable: "Una actividad ya no está disponible. Actualiza la selección.",
  empty_after_omissions: "Agrega al menos una actividad o requisito antes de guardar.",
  not_found: "No se encontró la versión de la ruta.",
};

export class RouteClientError extends Error {
  constructor(public readonly code: string, public readonly status: number,
    public readonly omittedActivities: OmittedActivity[] = []) {
    super(messages[code] ?? (status === 401 ? "Inicia sesión para continuar." : status === 403 ?
      "No tienes permiso para realizar esta acción." : "No fue posible completar la operación. Inténtalo nuevamente."));
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await apiRequest(path, init); }
  catch { throw new RouteClientError("unavailable", 0); }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = data && typeof data === "object" ? data as { code?: unknown; omittedActivities?: unknown } : {};
    const omitted = Array.isArray(error.omittedActivities) ? error.omittedActivities.filter((item: unknown): item is OmittedActivity =>
      !!item && typeof item === "object" && typeof (item as OmittedActivity).activityId === "string" && typeof (item as OmittedActivity).name === "string") : [];
    throw new RouteClientError(typeof error.code === "string" ? error.code : "unavailable", response.status, omitted);
  }
  if (data === null) throw new RouteClientError("unavailable", response.status);
  return data as T;
}

export function getRouteTypes() { return request<RouteTypeOption[]>("/api/v1/routes/options/activity-types"); }
export function getRouteActivities() { return request<RouteActivityOption[]>("/api/v1/routes/options/activities"); }
export function getRoutes(includeInactive: boolean) { return request<RouteVersion[]>(`/api/v1/routes/versions?includeInactive=${includeInactive}`); }
export function createRoute(input: RouteInput) {
  return request<RouteVersion>("/api/v1/routes", { method: "POST", body: JSON.stringify(input) });
}
export function getCopyPreview(versionId: string) {
  return request<RoutePreview>(`/api/v1/routes/versions/${encodeURIComponent(versionId)}/copy-preview`);
}
export function copyRoute(versionId: string, sourceVersion: string, input: RouteInput) {
  return request<{ version: RouteVersion; omittedActivities: OmittedActivity[] }>(`/api/v1/routes/versions/${encodeURIComponent(versionId)}/copies`,
    { method: "POST", body: JSON.stringify({ sourceVersion, ...input }) });
}
export function setRouteStatus(versionId: string, version: string, isActive: boolean) {
  return request<RouteVersion>(`/api/v1/routes/versions/${encodeURIComponent(versionId)}/status`,
    { method: "PUT", body: JSON.stringify({ version, isActive }) });
}
