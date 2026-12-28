"use client";

import { useState } from "react";
import { synchronizeActivities, type ActivitySyncSummary } from "@/app/shared/activities/activities-client";
import styles from "./activity-type-synchronization.module.css";

export function ActivitySynchronization() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ActivitySyncSummary | null>(null);
  const [error, setError] = useState("");
  async function start() {
    if (pending) return;
    setPending(true); setError(""); setResult(null);
    try { setResult(await synchronizeActivities()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible sincronizar las actividades."); }
    finally { setPending(false); }
  }
  return <section className={styles.panel} aria-labelledby="activity-sync-title">
    <h2 id="activity-sync-title">Sincronizar actividades</h2>
    <p>Actualiza el catálogo de actividades desde HubSpot.</p>
    <button className={styles.button} type="button" disabled={pending} onClick={() => void start()}>{pending ? "Sincronizando…" : "Sincronizar actividades"}</button>
    {pending && <p role="status">Sincronizando actividades…</p>}
    {error && <p role="alert">{error}</p>}
    {result && <div aria-live="polite"><p>Procesados: {result.processedTypes}. Actualizados: {result.updatedTypes}. Con error: {result.failedTypes}. Omitidos: {result.skippedTypes ?? 0}.</p>
      {result.skipped?.map((item, index) => <p key={`${item.typeName}-${index}`}>{item.typeName}: {item.message}</p>)}
      {result.errors.map((item, index) => <p key={`${item.typeName}-${index}`}>{item.typeName}: {item.code}</p>)}
    </div>}
  </section>;
}
