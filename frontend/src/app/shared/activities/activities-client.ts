import { apiRequest } from "@/shared/utils/api-client/api-client";
import type { ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";

export type ActivitySyncSummary = {
  status: "completed" | "completed_with_errors" | "failed" | "empty";
  processedTypes: number;
  updatedTypes: number;
  failedTypes: number;
  errors: { typeName: string; code: string }[];
  skippedTypes?: number;
  skipped?: { typeName: string; code: string; message: string }[];
};

const statuses = new Set<ActivitySyncSummary["status"]>(["completed", "completed_with_errors", "failed", "empty"]);

/** Inicia la actualización sin exponer detalles de la respuesta del proveedor. */
export async function synchronizeActivities(): Promise<ActivitySyncSummary> {
  try {
    const response = await apiRequest("/api/v1/activities/synchronizations", { method: "POST" });
    if (!response.ok) throw new Error();
    const data: unknown = await response.json();
    if (!data || typeof data !== "object") throw new Error();
    const item = data as Record<string, unknown>;
    if (typeof item.status !== "string" || !statuses.has(item.status as ActivitySyncSummary["status"]) ||
        !["processedTypes", "updatedTypes", "failedTypes"].every(key =>
          typeof item[key] === "number" && Number.isSafeInteger(item[key]) && (item[key] as number) >= 0) ||
        (item.updatedTypes as number) + (item.failedTypes as number) > (item.processedTypes as number) ||
        !Array.isArray(item.errors) || !item.errors.every((error: unknown) => {
          if (!error || typeof error !== "object") return false;
          const value = error as Record<string, unknown>;
          return typeof value.typeName === "string" && typeof value.code === "string";
        })) {
      throw new Error();
    }
    return {
      status: item.status as ActivitySyncSummary["status"],
      processedTypes: item.processedTypes as number,
      updatedTypes: item.updatedTypes as number,
      failedTypes: item.failedTypes as number,
      skippedTypes: typeof item.skippedTypes === "number" ? item.skippedTypes : 0,
      skipped: Array.isArray(item.skipped) ? item.skipped.filter((entry: unknown) => !!entry && typeof entry === "object" && typeof (entry as { typeName?: unknown }).typeName === "string" && typeof (entry as { code?: unknown }).code === "string" && typeof (entry as { message?: unknown }).message === "string") : [],
      errors: (item.errors as { typeName: string; code: string }[]).map(({ typeName, code }) => ({ typeName, code })),
    };
  } catch {
    throw new Error("No fue posible actualizar el catálogo.");
  }
}


export type ActivityProperty = {
  id: string;
  name: string;
  propertyType: "text" | "textarea" | "select" | "multiSelect" | "phoneNumber";
  isLocal: boolean;
  isRequiredForCompletion: boolean;
  internalName: string | null;
  options: { value: string; label: string; hidden: boolean }[] | null;
};

export type ActivityModule = { id: string; name: string; criterion: ActivityCriterion | null };
export type ActivityLocalField = { id: string; name: string; propertyType: "text"; isRequiredForCompletion: boolean };
export type ActivityTemplate = { schemaVersion: number; specialProperties: ActivityProperty[]; modules: ActivityModule[]; localFields: ActivityLocalField[] };

export type ActivityDetail = {
  id: string;
  typeName: string;
  name: string;
  version: string;
  specialProperties: ActivityProperty[];
  criteria: ActivityCriterion[];
  activityTemplate?: ActivityTemplate;
  configurationStatus?: "ready" | "pending_configuration";
  configurationIssues?: string[];
};

/** Consulta el detalle autorizado y conserva la versión para detectar cambios simultáneos. */
export async function getActivity(id: string): Promise<ActivityDetail> {
  try {
    const response = await apiRequest("/api/v1/activities/" + encodeURIComponent(id));
    if (!response.ok) throw new Error();
    const data: unknown = await response.json();
    if (!data || typeof data !== "object") throw new Error();
    const item = data as Record<string, unknown>;
    if (item.id !== id || typeof item.name !== "string" || typeof item.typeName !== "string" ||
        typeof item.version !== "string" || !item.version ||
        !Array.isArray(item.criteria) || !item.criteria.every((criterion: unknown) => {
          if (!criterion || typeof criterion !== "object") return false;
          const value = criterion as Record<string, unknown>;
          return ["minimumGrade", "attendance", "passFail", "modules"].includes(value.kind as string) &&
            (value.minimum === null || typeof value.minimum === "number");
        }) ||
        !Array.isArray(item.specialProperties) || !item.specialProperties.every((property: unknown) => {
          if (!property || typeof property !== "object") return false;
          const value = property as Record<string, unknown>;
          return typeof value.id === "string" && typeof value.name === "string" &&
            ["text", "textarea", "select", "multiSelect", "phoneNumber"].includes(value.propertyType as string) &&
            typeof value.isLocal === "boolean" && typeof value.isRequiredForCompletion === "boolean" &&
            (value.internalName === null || typeof value.internalName === "string") &&
            (value.options === null || (Array.isArray(value.options) && value.options.every((option: unknown) => {
              if (!option || typeof option !== "object") return false;
              const entry = option as Record<string, unknown>;
              return typeof entry.value === "string" && typeof entry.label === "string" && typeof entry.hidden === "boolean";
            })));
        })) throw new Error();
    return item as ActivityDetail;
  } catch {
    throw new Error("No fue posible consultar la actividad.");
  }
}

/** Guarda sobrescrituras locales y comunica un conflicto sin perder los cambios del formulario. */
export async function saveActivity(detail: ActivityDetail): Promise<void> {
  let response: Response;
  try { response = await apiRequest("/api/v1/activities/" + encodeURIComponent(detail.id) + "/configuration", {
    method: "PUT",
    body: JSON.stringify({
      version: detail.version,
      criterion: detail.criteria[0] ?? null,
      activityTemplate: { ...(detail.activityTemplate ?? { schemaVersion: 1, modules: [], localFields: [] }),
        specialProperties: detail.specialProperties },
    }),
  }); } catch { throw new Error("No fue posible guardar la actividad."); }
  if (response.status === 409) throw new Error("La actividad cambió. Recarga la información antes de guardar.");
  if (response.status === 400) {
    const data = await response.json().catch(() => null) as { code?: string } | null;
    const messages: Record<string, string> = {
      modules_required: "Agrega al menos un módulo.",
      modules_not_allowed: "Solo las actividades con criterio por módulos pueden tener módulos.",
      invalid_module: "Cada módulo necesita nombre y criterio válido.",
      invalid_local_field: "Cada campo local necesita nombre y debe ser de texto.",
      invalid_input: "Selecciona un criterio de aprobación válido.",
    };
    throw new Error(messages[data?.code ?? ""] ?? "Revisa la configuración de la actividad.");
  }
  if (!response.ok) throw new Error("No fue posible guardar la actividad.");
}
