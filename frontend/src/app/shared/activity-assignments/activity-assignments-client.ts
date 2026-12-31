import { apiRequest } from "@/shared/utils/api-client/api-client";
import type { BatchFilter } from "../route-assignments/batch-assignment";

export type ActivityRelation = "route" | "extra" | "without_route";
export type CatalogActivity = { activityId: string; name: string; typeId: string; typeName: string; presentationLabel: string | null };
export type ActivityCatalogPage = { items: CatalogActivity[]; page: number; pageSize: number; totalCount: number; catalogRevision: string };
export type ReviewedActivity = Omit<CatalogActivity, "typeId"> & { position: number; catalogVersion: string };
export type ProposedActivity = { activityId: string; position: number; disposition: "create" | "already_assigned";
  assignmentId: string | null; relation: ActivityRelation; unit: { unitId: string; kind: "activity" | "requirement"; name: string } | null };
export type BusinessReview = { studentId: string; displayName: string | null; eligible: boolean; code: string | null; reviewVersion: string | null;
  currentRoute: { routeAssignmentId: string; routeVersionId: string; versionNumber: number; version: string; name: string } | null;
  activities: ProposedActivity[] };
export type ActivityReview = { activities: ReviewedActivity[]; businesses: BusinessReview[];
  cacheNotice: { staleAfterFailure: boolean; oldestAffectedAtUtc: string | null } | null };
export type ActivitySelection = { activityId: string; expectedCatalogVersion: string };
export type ConfirmationInput = { activities: ActivitySelection[]; expectedReviewVersion: string };
export type BatchConfirmationInput = { activities: ActivitySelection[]; businesses: { studentId: string; expectedReviewVersion: string }[] };
export type ActivityEffect = { activityId: string; assignmentId: string; position: number; effect: "created" | "already_assigned";
  relation: ActivityRelation; routeAssignmentId: string | null; unitId: string | null; unitKind: string | null };
export type ActivityConfirmation = { studentId: string; status: "applied" | "already_assigned" | "skipped" | "failed";
  code: string | null; message: string; activities: ActivityEffect[] };
export type ActivityBatchConfirmation = { items: ActivityConfirmation[]; stopped: boolean; stopCode: string | null; message: string };

export class DirectAssignmentClientError extends Error {
  constructor(public readonly code: string, public readonly status?: number, public readonly outcome?: "not_applied" | "unknown") {
    super("No fue posible completar la solicitud de actividades.");
  }
}

/** Una confirmación se envía una sola vez. Un cuerpo perdido también deja su resultado desconocido. */
async function request<T>(path: string, init?: RequestInit, confirmation = false): Promise<T> {
  try {
    const response = await apiRequest(path, init);
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { code?: string; outcome?: string } | null;
      const outcome = body?.outcome === "unknown" ? "unknown" : body?.outcome === "not_applied" ? "not_applied" :
        confirmation ? "unknown" : undefined;
      throw new DirectAssignmentClientError(body?.code ?? "source_unavailable", response.status, outcome);
    }
    return await response.json() as T;
  } catch (error) {
    if (error instanceof DirectAssignmentClientError) throw error;
    throw new DirectAssignmentClientError(confirmation ? "outcome_unknown" : "source_unavailable", undefined,
      confirmation ? "unknown" : undefined);
  }
}

export function getActivityCatalog(search: string, page: number, expectedCatalogRevision?: string, signal?: AbortSignal): Promise<ActivityCatalogPage> {
  const query = new URLSearchParams({ search, page: String(page) });
  if (expectedCatalogRevision) query.set("expectedCatalogRevision", expectedCatalogRevision);
  return request(`/api/v1/activity-assignment-catalog?${query}`, { signal });
}
export function getActivityCandidateIds(filter: BatchFilter): Promise<{ studentIds: string[] }> {
  const query = new URLSearchParams();
  if (filter.search) query.set("search", filter.search);
  if (filter.specialty) query.set("specialty", filter.specialty);
  if (filter.coordination) query.set("coordination", filter.coordination);
  return request(`/api/v1/activity-assignment-candidate-ids?${query}`);
}
export function reviewActivities(studentIds: string[], activityIds: string[], studentId?: string): Promise<ActivityReview> {
  return request(studentId ? `/api/v1/students/${encodeURIComponent(studentId)}/activity-assignment-reviews` : "/api/v1/activity-assignment-reviews",
    { method: "POST", body: JSON.stringify(studentId ? { activityIds } : { studentIds, activityIds }) });
}
export function confirmActivities(studentId: string, input: ConfirmationInput): Promise<ActivityConfirmation> {
  return request(`/api/v1/students/${encodeURIComponent(studentId)}/activity-assignments`,
    { method: "POST", body: JSON.stringify(input) }, true);
}
export function confirmActivityBatch(input: BatchConfirmationInput): Promise<ActivityBatchConfirmation> {
  return request("/api/v1/activity-assignments/batches", { method: "POST", body: JSON.stringify(input) }, true);
}

export type StudentAssignment = { assignmentId: string; activityId?: string; activityName: string; typeName?: string | null;
  relation?: ActivityRelation | null; isActive: boolean; canRetire: boolean; unitName: string | null; assignedAtUtc: string | null;
  assignedBy?: string | null; retiredBy?: string | null; retiredAtUtc: string | null; retirementReason: string | null;
  previousRouteAssignmentId: string | null; previousUnitId: string | null; previousUnitKind: string | null; previousUnitName: string | null };
export type AssignmentData = { actorId: string; canAssignActivities?: boolean; assignments: StudentAssignment[];
  routeAssignments: { routeAssignmentId: string; routeName: string; assignedAtUtc: string; assignedBy?: string | null }[];
  currentRoute: { routeAssignmentId: string; version: string } | null };
export async function getActivityAssignments(studentId: string): Promise<AssignmentData> {
  const value = await request<AssignmentData>(`/api/v1/students/${encodeURIComponent(studentId)}/activity-assignments`);
  if (typeof value.actorId !== "string" || !value.actorId.trim() || !Array.isArray(value.assignments) ||
    !Array.isArray(value.routeAssignments) || value.currentRoute === undefined) throw new DirectAssignmentClientError("source_unavailable");
  return value;
}
