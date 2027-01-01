import { apiRequest } from "@/shared/utils/api-client/api-client";
import type { ManualCandidatePage } from "./manual-route-link";
import type { BatchFilter, BatchSelectionChange } from "./batch-assignment";
import type { ReviewActivity, ReviewRequirement } from "./route-review";
import type { StudentDataStatus } from "@/shared/utils/students-api/students-api";

type CandidateResponse = Omit<ManualCandidatePage, "items"> & {
  items: readonly (Omit<ManualCandidatePage["items"][number], "catalogDate"> & { catalogCreatedAt?: string | null })[];
};
export class AssignmentClientError extends Error {
  constructor(public readonly code: string, public readonly status?: number) { super("No fue posible completar la operación."); }
}

export function assignmentSourceMessage(error: unknown): string | null {
  if (!(error instanceof AssignmentClientError)) return null;
  if (error.status === 401) return "Tu sesión ya no está activa. Inicia sesión para continuar.";
  if (error.status === 403) return "Tu cuenta no tiene permiso para consultar esta información.";
  if (error.code === "assignment_source_not_configured")
    return "La asignación de rutas no está habilitada en este ambiente. Consulta con el equipo administrador.";
  if (error.code === "selection_source_unavailable")
    return "No fue posible consultar los datos para la selección. Verifica que el servicio y sus fuentes estén disponibles.";
  return null;
}

export type StudentRoute = {
  routeAssignmentId: string;
  version: string;
  name: string;
  canEdit: boolean;
  units: readonly { unitId: string; name: string; linkedActivityName: string | null; isReserved?: boolean;
    linkedActivityAssignmentId?: string | null; isExplicitlyExcluded?: boolean }[];
};
export type RouteSelection = { selectionId: string; revision: string; selectedStudentIds: string[] };
export type SelectionCandidates = { items: { studentId: string; name: string; email: string | null; specialty: string | null; coordination: string | null }[];
  page: number; totalPages: number; total: number; specialties: string[]; coordinations: { value: string; name: string }[];
  dataStatus?: StudentDataStatus };
export type ReviewBusiness = { studentId: string; studentName: string; canAssign: boolean; currentRouteVersionId: string | null; currentRouteName: string | null;
  currentVersionNumber: number | null; activities: ReviewActivity[]; requirements: ReviewRequirement[];
  excludedActivities: { activityId: string; name: string; typeName: string; presentationLabel?: string | null; wasAssigned: boolean }[] };
export type AssignmentReview = { previewId: string | null; routeName: string; versionNumber: number;
  businesses: ReviewBusiness[]; omissions: { studentId: string; code: string; studentName?: string | null }[];
  dataStatus?: StudentDataStatus };
export type AssignmentOperation = { operationId: string; status: string;
  items: { studentId: string; status: string; code: string | null; message: string | null }[] };

export async function getStudentRoute(studentId: string): Promise<StudentRoute | null> {
  const response = await apiRequest(`/api/v1/students/${encodeURIComponent(studentId)}/route-assignment`);
  await requireSuccess(response);
  return ((await response.json()) as { route: StudentRoute | null }).route;
}

function unitUrl(routeAssignmentId: string, unitId: string): string {
  return `/api/v1/route-assignments/${encodeURIComponent(routeAssignmentId)}/units/${encodeURIComponent(unitId)}`;
}

async function requireSuccess(response: Response): Promise<void> {
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { code?: unknown } | null;
    throw new AssignmentClientError(typeof body?.code === "string" ? body.code : "unavailable", response.status);
  }
}

async function json<T>(response: Response): Promise<T> {
  await requireSuccess(response);
  return response.json() as Promise<T>;
}

export function createRouteSelection(studentIds: readonly string[] = []): Promise<RouteSelection> {
  return apiRequest("/api/v1/route-assignment-selections", { method: "POST", body: JSON.stringify({ studentIds }) }).then(json<RouteSelection>);
}

export function updateRouteSelection(selection: RouteSelection, change: BatchSelectionChange): Promise<RouteSelection> {
  const filtered = change.kind === "addFiltered" || change.kind === "removeFiltered";
  return apiRequest(`/api/v1/route-assignment-selections/${encodeURIComponent(selection.selectionId)}`, {
    method: "PUT", body: JSON.stringify({ expectedRevision: selection.revision, change: change.kind,
      studentIds: "studentIds" in change ? change.studentIds : [], filter: filtered ? change.filter : null }),
  }).then(json<RouteSelection>);
}

export function getSelectionCandidates(filter: BatchFilter, page: number, signal?: AbortSignal): Promise<SelectionCandidates> {
  const query = new URLSearchParams({ page: String(page) });
  if (filter.search) query.set("search", filter.search);
  if (filter.specialty) query.set("specialty", filter.specialty);
  if (filter.coordination) query.set("coordination", filter.coordination);
  const path = `/api/v1/route-assignment-candidates?${query}`;
  return (signal ? apiRequest(path, { signal }) : apiRequest(path)).then(json<SelectionCandidates>);
}

export function createAssignmentReview(selection: RouteSelection, routeVersionId: string, excludedActivityIds: readonly string[]): Promise<AssignmentReview> {
  return apiRequest("/api/v1/route-assignment-previews", { method: "POST", body: JSON.stringify({
    selectionId: selection.selectionId, selectionRevision: selection.revision, routeVersionId, excludedActivityIds,
  }) }).then(json<AssignmentReview>);
}

export async function confirmAssignmentReview(previewId: string, key: string, confirmReplacements: boolean): Promise<{ operationId: string; code: string }> {
  const response = await apiRequest(`/api/v1/route-assignment-previews/${encodeURIComponent(previewId)}/confirmations`, {
    method: "POST", headers: { "Idempotency-Key": key }, body: JSON.stringify({ confirmReplacements }),
  });
  const body = await response.json() as { operationId?: string; code?: string };
  const durable = ["permission_denied", "authorization_unavailable", "business_changed", "replacement_not_confirmed",
    "route_changed", "review_changed", "catalog_changed", "route_activity_hidden", "activity_configuration_invalid", "approval_unavailable"];
  if ((!response.ok && (!body.code || !durable.includes(body.code))) || !body.operationId) throw new Error("No fue posible confirmar la ruta.");
  return { operationId: body.operationId, code: body.code ?? "processing" };
}

export function getAssignmentOperation(operationId: string): Promise<AssignmentOperation> {
  return apiRequest(`/api/v1/route-assignment-operations/${encodeURIComponent(operationId)}`).then(json<AssignmentOperation>);
}

export async function getManualCandidates(routeAssignmentId: string, unitId: string, token: string | null, page: number): Promise<ManualCandidatePage> {
  const query = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (token) query.set("candidateSetToken", token);
  const response = await apiRequest(`${unitUrl(routeAssignmentId, unitId)}/activity-link-candidates?${query}`);
  await requireSuccess(response);
  const data = await response.json() as CandidateResponse;
  return { ...data, items: data.items.map(item => ({ ...item, catalogDate: item.catalogCreatedAt })) };
}

export async function assignAndLinkNewActivity(routeAssignmentId: string, unitId: string, activityId: string, expectedVersion: string, expectedCatalogVersion: string): Promise<void> {
  await requireSuccess(await apiRequest(`${unitUrl(routeAssignmentId, unitId)}/activity-link`, {
    method: "POST", body: JSON.stringify({ activityId, expectedVersion, expectedCatalogVersion }),
  }));
}

export async function linkRouteActivity(routeAssignmentId: string, unitId: string, activityAssignmentId: string, expectedVersion: string): Promise<void> {
  await requireSuccess(await apiRequest(`${unitUrl(routeAssignmentId, unitId)}/activity-link`, {
    method: "PUT", body: JSON.stringify({ activityAssignmentId, expectedVersion }),
  }));
}

export async function unlinkRouteActivity(routeAssignmentId: string, unitId: string, expectedVersion: string): Promise<void> {
  await requireSuccess(await apiRequest(`${unitUrl(routeAssignmentId, unitId)}/activity-link`, {
    method: "DELETE", headers: { "If-Match": `"${expectedVersion}"` },
  }));
}
