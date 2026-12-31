import { apiRequest } from "@/shared/utils/api-client/api-client";

export type GradeHistoryModule = { moduleId: string; name: string; grade: number | null };
export type GradeHistoryItem = { revisionId: string; actorId: string; actorLabel: string; createdAt: string; grade: number | null; modules: GradeHistoryModule[] };
export type GradeHistoryPage = { items: GradeHistoryItem[]; offset: number; limit: number; hasMore: boolean };

export class GradeHistoryError extends Error {
  constructor(public readonly status: number, public readonly code?: string) { super("No fue posible consultar el historial."); }
}

export async function getGradeHistory(assignmentId: string, offset = 0, limit = 50, signal?: AbortSignal): Promise<GradeHistoryPage> {
  const query = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  const response = await apiRequest(`/api/v1/activity-assignments/${encodeURIComponent(assignmentId)}/result/grade-history?${query}`, { signal });
  if (!response.ok) throw new GradeHistoryError(response.status);
  return await response.json() as GradeHistoryPage;
}
export type ActivityAssignment = { assignmentId: string; activityId: string; activityName: string; typeName: string;
  source: "route" | "direct"; status: "active" | "retired"; canEdit: boolean; criterionState: string | null; isComplete: boolean;
  activityState?: "pending" | "in_progress" | "approved" | "failed" | null };
export type ActivityAssignmentPage = { items: ActivityAssignment[]; offset: number; limit: number; hasMore: boolean };

export async function getAssignments(studentId: string, offset = 0, limit = 50, signal?: AbortSignal): Promise<ActivityAssignmentPage> {
  const query = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  const response = await apiRequest(`/api/v1/students/${encodeURIComponent(studentId)}/activity-assignments/result-summaries?${query}`, { signal });
  if (!response.ok) throw new GradeHistoryError(response.status);
  return await response.json() as ActivityAssignmentPage;
}
export type Criterion = { kind: "minimumGrade" | "attendance" | "passFail" | "modules"; minimum: number | null };
export type FieldOption = { value: string; label: string; hidden: boolean };
export type SnapshotField = { id: string; name: string; propertyType: string; isRequiredForCompletion: boolean;
  isLocal?: boolean; options?: FieldOption[] | null };
export type ActivityTemplate = { schemaVersion: number; specialProperties: SnapshotField[];
  modules: { id: string; name: string; criterion: Criterion }[]; localFields: SnapshotField[] };
export type ResultFieldValue = string | string[] | number | boolean | null;
export type ActivityResultValues = { criterionValue: number | boolean | null;
  modules: { moduleId: string; value: number | boolean | null }[]; fields: { fieldId: string; value: ResultFieldValue }[] };
export type ResultEvaluation = { criterionState: "pending" | "in_progress" | "passed" | "failed";
  missingRequiredFieldIds: string[]; wouldComplete: boolean; canRequestSend?: boolean };
export type ActivityResultDetail = { assignmentId: string; studentId: string; activityId: string; activityName: string;
  criterion: Criterion; template: ActivityTemplate; values: ActivityResultValues; evaluation: ResultEvaluation; version: string;
  canEdit: boolean; hasConfirmedSync: boolean; lastConfirmedAt: string | null; protectedFieldIds: string[];
  hasTemporarySendProtection?: boolean; temporarySendState?: "queued" | "dispatching" | "unknown" | null; pendingProtectedFieldIds?: string[];
  canRequestSend?: boolean; syncStatus?: "not_requested" | "pending" | "confirmed" | "already_present" | "failed_not_applied" | "unknown" | "cancelled";
  sendFailureCode?: "permission_denied" | "property_changed" | "not_applied" | null };
export type ResultProposal = { version: string; values: ActivityResultValues; correctionConfirmed: boolean };
export type SendResultProposal = { operationId: string; mode: "saved"; version: string } |
  { operationId: string; mode: "saveAndSend"; version: string; values: ActivityResultValues; correctionConfirmed: boolean };
export type SendResultAccepted = { operationId: string; state: string; resultVersion: string };
export type SendOperation = SendResultAccepted & { failureCode: string | null; isRequester: boolean };
export type SavedResult = { id: string; version: string; evaluation: ResultEvaluation; values: ActivityResultValues;
  hasConfirmedSync: boolean; lastConfirmedAt: string | null; protectedFieldIds: string[] };

async function resultRequest<T>(assignmentId: string, suffix: string, init: RequestInit): Promise<T> {
  const response = await apiRequest(`/api/v1/activity-assignments/${encodeURIComponent(assignmentId)}/result${suffix}`, init);
  if (!response.ok) {
    let code: string | undefined;
    try { const body: unknown = await response.json(); if (body && typeof body === "object" && "code" in body && typeof body.code === "string") code = body.code; } catch { /* El estado HTTP sigue disponible. */ }
    throw new GradeHistoryError(response.status, code);
  }
  return await response.json() as T;
}

export function getActivityResult(assignmentId: string, signal?: AbortSignal): Promise<ActivityResultDetail> {
  return resultRequest(assignmentId, "", { signal });
}
export function evaluateResult(assignmentId: string, proposal: ResultProposal): Promise<ResultEvaluation> {
  return resultRequest(assignmentId, "/evaluation", { method: "POST", body: JSON.stringify(proposal) });
}
export function saveResult(assignmentId: string, proposal: ResultProposal): Promise<SavedResult> {
  return resultRequest(assignmentId, "", { method: "PUT", body: JSON.stringify(proposal) });
}
export function requestResultSend(assignmentId: string, proposal: SendResultProposal): Promise<SendResultAccepted> {
  return resultRequest(assignmentId, "/send", { method: "POST", body: JSON.stringify(proposal) });
}
export function getResultSendOperation(assignmentId: string, operationId: string, signal?: AbortSignal): Promise<SendOperation> {
  return resultRequest(assignmentId, `/send-operations/${encodeURIComponent(operationId)}`, { signal });
}
