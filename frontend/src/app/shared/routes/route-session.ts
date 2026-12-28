import { apiRequest } from "@/shared/utils/api-client/api-client";

export type RouteRole = "SuperAdmin" | "Coordination";

/** Comprueba la sesión antes de cargar información de rutas. */
export async function getRouteRole(): Promise<RouteRole> {
  const response = await apiRequest("/api/v1/auth/session");
  if (!response.ok) throw new Error("Inicia sesión para consultar las rutas.");
  const session: unknown = await response.json();
  if (!session || typeof session !== "object" || !("role" in session) || !("mustChangePassword" in session) ||
      session.mustChangePassword !== false || (session.role !== "Coordination" && session.role !== "SuperAdmin"))
    throw new Error("No tienes acceso a las rutas.");
  return session.role;
}
