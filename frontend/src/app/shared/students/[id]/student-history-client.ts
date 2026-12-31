import { apiRequest } from "@/shared/utils/api-client/api-client";

export type HistoryGradeModule = { name: string; previous: number | null; current: number | null; previousKnown: boolean };
export type HistoryEvent = { id: string; kind: "route" | "assigned" | "retired" | "grade"; name: string;
  assignmentId: string | null; typeName: string | null; date: string | null; actor: string | null;
  reason: string | null; previousUnitName: string | null;
  grade: { previous: number | null; current: number | null; previousKnown: boolean; modules: HistoryGradeModule[] } | null };
export type HistoryFilters = { kind: string; activity: string; from: string; to: string; actor: string };
export type HistoryPage = { items: HistoryEvent[]; offset: number; limit: number; hasMore: boolean; gradesRestricted: boolean };

export async function getStudentHistory(studentId: string, filters: HistoryFilters, offset: number, signal: AbortSignal): Promise<HistoryPage> {
  const query = new URLSearchParams({ offset: String(offset), limit: "20" });
  for (const [key, value] of Object.entries(filters)) if (value.trim()) query.set(key, value.trim());
  const response = await apiRequest(`/api/v1/students/${encodeURIComponent(studentId)}/history?${query}`, { signal });
  if (!response.ok) throw new Error(response.status === 403 ? "No tiene permiso para consultar el historial." : "No fue posible consultar el historial.");
  const page = await response.json() as HistoryPage;
  if (!Array.isArray(page.items) || typeof page.hasMore !== "boolean" || typeof page.gradesRestricted !== "boolean") throw new Error("Respuesta de historial inválida.");
  return page;
}
