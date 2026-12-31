import { apiRequest } from "@/shared/utils/api-client/api-client";
import type { ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";

export type ActivityPropertyType = "multiSelect" | "select" | "text" | "textarea" | "phoneNumber" | "number";
export type ActivityOption = { value: string; label: string; hidden: boolean };
export type ActivityPropertyMetadata = {
  internalName: string;
  name: string;
  propertyType: ActivityPropertyType;
  options?: ActivityOption[];
};
export type ActivityTypeSummary = {
  id: string;
  name: string;
  internalName: string;
  propertyType: ActivityPropertyType;
};
export type ActivitySpecialProperty = {
  id: string;
  name: string;
  propertyType: ActivityPropertyType;
  isLocal: boolean;
  isRequiredForCompletion: boolean;
  internalName?: string | null;
  options?: ActivityOption[] | null;
};
export type ActivityType = ActivityTypeSummary & { description?: string | null; specialProperties: ActivitySpecialProperty[]; defaultCriteria?: ActivityCriterion[]; defaultCriterion?: ActivityCriterion | null; isPlaceholder?: boolean; version?: string };
export type NewSpecialProperty =
  | { id?: string; isLocal: true; name: string; propertyType: "text" | "textarea" | "phoneNumber"; isRequiredForCompletion: boolean }
  | { id?: string; isLocal: false; internalName: string; customName?: string; isRequiredForCompletion: boolean };
export type NewActivityType = { internalName: string; customName?: string; description?: string; specialProperties: NewSpecialProperty[]; defaultCriterion?: ActivityCriterion | null; isPlaceholder?: boolean };

type Operation = "lookup" | "create" | "read";
const path = "/api/v1/activity-types";

async function readResponse<T>(response: Response, operation: Operation): Promise<T> {
  if (response.status === 401 || response.status === 403)
    throw new Error("Inicia sesión con una cuenta Super admin.");
  if (response.status === 404)
    throw new Error(operation === "lookup" || operation === "create"
      ? "No se encontró la propiedad solicitada." : "No se encontró el tipo solicitado.");
  if (response.status === 409) {
    const body: unknown = await response.json().catch(() => null);
    const code = body && typeof body === "object" && "code" in body ? body.code : undefined;
    if (operation === "create" && code === "duplicate_type")
      throw new Error("Ya existe un tipo de actividad con este nombre o propiedad de HubSpot. Revisa la información del primer paso.");
    if (operation === "create" && code === "duplicate_property")
      throw new Error("Una propiedad especial de HubSpot ya está en uso. Revisa las propiedades del paso 3.");
    throw new Error("El tipo o alguna propiedad ya está en uso.");
  }
  if (response.status === 422) throw new Error("El tipo de propiedad no está soportado.");
  if (response.status === 502 || response.status === 503)
    throw new Error("No se pudo consultar HubSpot. Inténtalo de nuevo.");
  if (!response.ok) throw new Error("No fue posible procesar la solicitud. Revisa los datos e inténtalo de nuevo.");
  return response.json() as Promise<T>;
}

export async function lookupActivityProperty(internalName: string): Promise<ActivityPropertyMetadata> {
  return readResponse(await apiRequest(`${path}/hubspot-properties/${encodeURIComponent(internalName)}`), "lookup");
}

export async function createActivityType(request: NewActivityType): Promise<ActivityType> {
  return readResponse(await apiRequest(path, { method: "POST", body: JSON.stringify({
    internalName: request.internalName, defaultCriterion: request.defaultCriterion ?? null,
    ...(request.customName !== undefined ? { customName: request.customName } : {}),
    ...(request.description !== undefined ? { description: request.description } : {}),
    isPlaceholder: request.isPlaceholder ?? false,
    typeTemplate: { schemaVersion: 1, specialProperties: request.specialProperties },
  }) }), "create");
}

export async function listActivityTypes(): Promise<ActivityTypeSummary[]> {
  return readResponse(await apiRequest(path), "read");
}

export async function getActivityType(id: string): Promise<ActivityType> {
  return readResponse(await apiRequest(`${path}/${encodeURIComponent(id)}`), "read");
}


export async function saveActivityTypeConfiguration(id: string, version: string, criteria: ActivityCriterion[],
  specialProperties: NewSpecialProperty[], isPlaceholder: boolean, description?: string): Promise<void> {
  const response = await apiRequest(path + "/" + encodeURIComponent(id) + "/configuration", {
    method: "PUT", body: JSON.stringify({ version, defaultCriterion: criteria[0] ?? null, isPlaceholder, ...(description !== undefined ? { description } : {}),
      typeTemplate: { schemaVersion: 1, specialProperties } }),
  });
  if (response.status === 409) throw new Error("El tipo o una propiedad cambió. Recarga la información antes de guardar.");
  if (!response.ok) throw new Error("No fue posible guardar la configuración. Revisa los datos.");
}
