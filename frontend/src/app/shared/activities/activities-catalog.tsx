"use client";

import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { ActivitiesPage, type ActivitySummary } from "./activities-page";
import { synchronizeActivities } from "./activities-client";

type Result = { items: ActivitySummary[] | null; error: string };

const syncErrorMessages: Record<string, string> = {
  property_not_found: "No se encontró la propiedad.",
  source_unavailable: "No fue posible consultar HubSpot.",
  unsupported_type: "El tipo de propiedad no está soportado.",
  type_changed: "El tipo de propiedad cambió.",
  invalid_configuration: "La configuración no es válida.",
  invalid_response: "La respuesta no es válida.",
  obsolete: "Otra actualización más reciente reemplazó esta respuesta.",
  conflict: "Ocurrió un cambio simultáneo.",
};
function describeErrors(errors: { typeName: string; code: string }[]) {
  return errors.map(item => item.typeName + ": " + (syncErrorMessages[item.code] ?? "No fue posible actualizar.")).join(" ");
}
const unavailable = "El catálogo de actividades aún no está disponible. Inténtalo de nuevo más tarde.";

async function loadCatalog(): Promise<Result> {
  try {
    const sessionResponse = await apiRequest("/api/v1/auth/session");
    if (!sessionResponse.ok) return { items: null, error: "Inicia sesión para consultar el catálogo." };
    const session: unknown = await sessionResponse.json();
    if (!session || typeof session !== "object" || !("role" in session) || !("mustChangePassword" in session) ||
        session.mustChangePassword !== false || session.role !== "SuperAdmin") {
      return { items: null, error: "No tienes acceso al catálogo de actividades." };
    }
    const response = await apiRequest("/api/v1/activities");
    if (response.status === 401) return { items: null, error: "Inicia sesión para consultar el catálogo." };
    if (response.status === 403) return { items: null, error: "No tienes acceso al catálogo de actividades." };
    if (!response.ok) return { items: null, error: unavailable };
    const data: unknown = await response.json();
    if (!Array.isArray(data) || !data.every((item: unknown) =>
      !!item && typeof item === "object" && "id" in item && typeof item.id === "string" &&
      "name" in item && typeof item.name === "string" && "typeId" in item && typeof item.typeId === "string" && item.typeId.length > 0 &&
      "typeName" in item && typeof item.typeName === "string" &&
      "availableForSelection" in item && typeof item.availableForSelection === "boolean")) {
      return { items: null, error: unavailable };
    }
    return { items: data as ActivitySummary[], error: "" };
  } catch {
    return { items: null, error: unavailable };
  }
}

export function ActivitiesCatalog() {
  const [result, setResult] = useState<Result>({ items: null, error: "" });
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [synchronizing, setSynchronizing] = useState(false);
  const [notice, setNotice] = useState("");
  const syncInFlight = useRef(false);

  useEffect(() => {
    let active = true;
    void loadCatalog().then(next => {
      if (active) { setResult(next); setLoading(false); }
    });
    return () => { active = false; };
  }, [attempt]);

  async function synchronize() {
    if (syncInFlight.current || result.items === null) return;
    syncInFlight.current = true;
    setSynchronizing(true);
    setNotice("");
    setResult(current => ({ ...current, error: "" }));
    try {
      const summary = await synchronizeActivities();
      if (summary.status === "failed") {
        setResult(current => ({ ...current, error: "No fue posible actualizar el catálogo. " + describeErrors(summary.errors) }));
        return;
      }
      const refreshed = await loadCatalog();
      if (refreshed.items === null) {
        setResult(current => ({ ...current, error: refreshed.error }));
        return;
      }
      const error = summary.status === "completed_with_errors"
        ? "Algunas actividades no pudieron actualizarse. " + describeErrors(summary.errors) : "";
      setResult({ items: refreshed.items, error });
      if (!error) setNotice(summary.status === "empty" ? "No hay tipos de actividad para actualizar." : "Catálogo actualizado.");
    } catch {
      setResult(current => ({ ...current, error: "No fue posible actualizar el catálogo." }));
    } finally {
      syncInFlight.current = false;
      setSynchronizing(false);
    }
  }

  return <ActivitiesPage
    items={result.items}
    loading={loading}
    error={result.error}
    synchronizing={synchronizing}
    notice={notice}
    onSynchronize={() => void synchronize()}
    onRetry={() => { setLoading(true); setNotice(""); setResult({ items: null, error: "" }); setAttempt(value => value + 1); }}
  />;
}
