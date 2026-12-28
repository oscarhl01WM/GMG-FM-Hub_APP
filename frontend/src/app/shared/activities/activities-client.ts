import { apiRequest } from "@/shared/utils/api-client/api-client";
import type { ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";

export type ActivitySyncSummary = {
  status: "completed" | "completed_with_errors" | "failed" | "empty";
  processedTypes: number;
  updatedTypes: number;
  failedTypes: number;
  errors: { typeName: string; code: string }[];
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

export type ActivityDetail = {
  id: string;
  typeName: string;
  name: string;
  version: string;
  specialProperties: ActivityProperty[];
  criteria: ActivityCriterion[];
  companyInternalName: string | null;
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
        (item.companyInternalName !== null && typeof item.companyInternalName !== "string") ||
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
      specialProperties: detail.specialProperties,
      criteria: detail.criteria,
      companyInternalName: detail.companyInternalName,
    }),
  }); } catch { throw new Error("No fue posible guardar la actividad."); }
  if (response.status === 409) throw new Error("La actividad cambió. Recarga la información antes de guardar.");
  if (!response.ok) throw new Error("No fue posible guardar la actividad.");
}
