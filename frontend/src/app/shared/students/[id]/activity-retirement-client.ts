import { apiRequest } from "@/shared/utils/api-client/api-client";

/** La persona que confirma conserva la misma solicitud y clave al recuperar una respuesta incierta. */
export type ActivityRetirementRequest = {
  assignmentId: string;
  operationKey: string;
  reason?: string;
};

export type ActivityRetirementErrorCode = "invalid_input" | "unauthenticated" | "permission_denied" | "not_found" |
  "assignment_already_retired" | "idempotency_conflict" | "business_changed" | "send_in_progress" | "conflict" | "response_unknown";

export class ActivityRetirementClientError extends Error {
  constructor(public readonly code: ActivityRetirementErrorCode, public readonly status?: number) {
    super("No fue posible confirmar el retiro.");
  }
}

/** Envía un retiro sin generar otra clave ni modificar el motivo del reintento. */
export async function retireActivity(request: ActivityRetirementRequest): Promise<void> {
  let response: Response;
  try {
    response = await apiRequest(`/api/v1/activity-assignments/${encodeURIComponent(request.assignmentId)}/retirements`, {
      method: "POST", headers: { "Idempotency-Key": request.operationKey }, body: JSON.stringify({ reason: request.reason }),
    });
  } catch {
    throw new ActivityRetirementClientError("response_unknown");
  }
  if (response.status === 204) return;
  const body = await response.json().catch(() => null) as { code?: unknown } | null;
  if (response.status === 400) throw new ActivityRetirementClientError("invalid_input", response.status);
  if (response.status === 401) throw new ActivityRetirementClientError("unauthenticated", response.status);
  if (response.status === 403) throw new ActivityRetirementClientError("permission_denied", response.status);
  if (response.status === 404) throw new ActivityRetirementClientError("not_found", response.status);
  if (response.status === 409) {
    const code = body?.code;
    if (code === "assignment_already_retired" || code === "idempotency_conflict" || code === "business_changed" || code === "send_in_progress")
      throw new ActivityRetirementClientError(code, response.status);
    throw new ActivityRetirementClientError("conflict", response.status);
  }
  // Tras respuestas inciertas la misma operación debe poder reintentarse sin cambiar su clave.
  throw new ActivityRetirementClientError("response_unknown", response.status);
}
