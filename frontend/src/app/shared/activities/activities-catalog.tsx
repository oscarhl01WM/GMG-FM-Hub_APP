"use client";

import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { ActivitiesPage, type ActivitySummary } from "./activities-page";
import { ActivityEditor } from "./activity-editor";

type Result = { items: ActivitySummary[] | null; error: string };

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
  const [editing, setEditing] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  function closeEditor() { setEditing(null); requestAnimationFrame(() => trigger.current?.focus()); }

  useEffect(() => {
    let active = true;
    void loadCatalog().then(next => {
      if (active) { setResult(next); setLoading(false); }
    });
    return () => { active = false; };
  }, [attempt]);

  return <><ActivitiesPage
    items={result.items}
    loading={loading}
    error={result.error}
    onConfigure={(id, element) => { trigger.current = element; setEditing(id); }}
    onRetry={() => { setLoading(true); setResult({ items: null, error: "" }); setAttempt(value => value + 1); }}
  />
  {editing && <ActivityEditor key={editing} id={editing} onClose={closeEditor} onSaved={() => { closeEditor(); setAttempt(value => value + 1); }} />}
  </>;
}
