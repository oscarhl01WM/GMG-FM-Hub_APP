import { DirectAssignmentClientError, type ActivityRelation } from "./activity-assignments-client";
export const entryGuidance = "Si vuelves tras una interrupción, consulta las actividades asignadas antes de realizar una nueva selección";
export const unknownOutcomeNotice = "No pudimos confirmar el resultado. Consulta las actividades asignadas antes de realizar una nueva selección";
export function relationLabel(relation: ActivityRelation): string {
  return relation === "route" ? "Vinculada a la ruta" : relation === "extra" ? "Complementaria" : "Sin ruta · directa";
}
export function assignmentErrorMessage(error: unknown): string {
  if (!(error instanceof DirectAssignmentClientError)) return "No fue posible consultar la información. Inténtalo de nuevo.";
  if (error.outcome === "unknown") return unknownOutcomeNotice;
  if (error.status === 401) return "Tu sesión ya no está activa. Inicia sesión para continuar.";
  if (error.status === 403) return "No tienes permiso para añadir actividades a este negocio.";
  if (error.status === 409) return "La información cambió. Solicita una revisión nueva antes de confirmar.";
  return "No fue posible completar la solicitud. Consulta las fichas y realiza una selección y revisión nuevas.";
}
export function failureLabel(code: string | null): string {
  switch (code) {
    case "permission_denied": return "Sin permiso para añadir actividades.";
    case "business_ineligible": return "El negocio no está activo o no admite cambios.";
    case "business_source_unavailable": return "No están disponibles los datos de este negocio.";
    case "business_changed": return "El negocio cambió; requiere una revisión nueva.";
    case "catalog_changed": case "activity_hidden": case "activity_configuration_invalid": return "El catálogo cambió; requiere una revisión nueva.";
    case "source_unavailable": return "La fuente compartida no está disponible.";
    case "assignment_failed": return "No se guardaron las actividades de este negocio.";
    case "session_invalid": return "La sesión dejó de estar activa.";
    default: return "No fue posible procesar este negocio.";
  }
}
