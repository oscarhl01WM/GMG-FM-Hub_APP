"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RouteCreateForm } from "./route-create-form";
import { copyRoute, createRoute, getCopyPreview, getRouteActivities, getRouteTypes,
  type RouteActivityOption, type RouteInput, type RoutePreview, type RouteTypeOption } from "./routes-client";
import { saveRouteNotice } from "./route-notice";
import { getRouteRole } from "./route-session";
import styles from "./routes-page.module.css";

type EditorData = { activities: RouteActivityOption[]; types: RouteTypeOption[]; preview?: RoutePreview };

/** Carga los selectores y, al copiar, la propuesta de la versión de origen. */
export function RouteEditorScreen({ versionId }: { versionId?: string }) {
  const router = useRouter();
  const [data, setData] = useState<EditorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await getRouteRole();
        const [activities, types, preview] = await Promise.all([
          getRouteActivities(), getRouteTypes(), versionId ? getCopyPreview(versionId) : Promise.resolve(undefined),
        ]);
        if (!Array.isArray(activities) || !Array.isArray(types) ||
            (versionId && (!preview?.source?.versionId || !preview.source.version)))
          throw new Error("No fue posible preparar la ruta.");
        if (active) { setData({ activities, types, preview }); setError(""); }
      } catch (reason) {
        if (active) { setData(null); setError(reason instanceof Error ? reason.message : "No fue posible preparar la ruta."); }
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [versionId, attempt]);

  async function save(input: RouteInput) {
    if (!data) return;
    let message: string;
    if (data.preview) {
      const result = await copyRoute(data.preview.source.versionId, data.preview.source.version, input);
      message = result.omittedActivities.length
        ? `Se creó la versión. Actividades omitidas: ${result.omittedActivities.map(item => item.name).join(", ")}.`
        : "La nueva versión se creó correctamente.";
    } else {
      await createRoute(input);
      message = "La ruta se creó correctamente.";
    }
    saveRouteNotice(message);
    router.push("/shared/routes");
  }

  if (loading) return <p role="status">Cargando ruta…</p>;
  if (!data) return <section className={styles.catalog}>
    <p role="alert" className={styles.error}>{error}</p>
    <div className={styles.actions}>
      <button type="button" className={styles.secondaryButton} onClick={() => { setLoading(true); setAttempt(value => value + 1); }}>Reintentar</button>
      <Link className="secondary-link" href="/shared/routes">Volver a rutas</Link>
    </div>
  </section>;
  return <RouteCreateForm activities={data.activities} types={data.types} initial={data.preview}
    onSave={save} onCancel={() => router.push("/shared/routes")} />;
}
