"use client";
import { useLayoutEffect, useRef } from "react";
import type { CatalogActivity } from "./activity-assignments-client";
import styles from "./activity-assignments.module.css";

/** El orden mostrado es exactamente el que se envía a la revisión. */
export function OrderedActivitySelection({ activities, onChange, disabled = false }: {
  activities: readonly CatalogActivity[]; onChange: (activities: CatalogActivity[]) => void; disabled?: boolean;
}) {
  const rows = useRef(new Map<string, HTMLLIElement>());
  const moved = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (moved.current) rows.current.get(moved.current)?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    moved.current = null;
  }, [activities]);
  function move(index: number, offset: number) {
    moved.current = activities[index].activityId;
    const next = [...activities]; [next[index], next[index + offset]] = [next[index + offset], next[index]]; onChange(next);
  }
  return <section className={styles.panel} aria-label="Orden de actividades">
    <h2>Actividades seleccionadas ({activities.length})</h2>
    <p>Primero se cubren las unidades concretas pendientes. Después, este orden decide los espacios compatibles.</p>
    <p className={styles.visuallyHidden} role="status" aria-live="polite">Orden actual: {activities.map((item, index) =>
      `${index + 1}. ${item.name}${item.presentationLabel ? ` · ${item.typeName} · ${item.presentationLabel}` : ""}`).join("; ") || "Sin actividades seleccionadas"}</p>
    {!activities.length && <p>Selecciona al menos una actividad.</p>}
    <ol className={styles.ordered}>{activities.map((item, index) => <li key={item.activityId}
      ref={node => { if (node) rows.current.set(item.activityId, node); else rows.current.delete(item.activityId); }}
      aria-posinset={index + 1} aria-setsize={activities.length}>
      <p><strong>{item.name}</strong> · {item.typeName} {item.presentationLabel && `· ${item.presentationLabel}`}</p>
      <div className={styles.actions}>
        <button className={styles.button} type="button" disabled={disabled || index === 0} aria-label={`Subir ${item.name}${item.presentationLabel ? ` · ${item.typeName} · ${item.presentationLabel}` : ""}`} onClick={() => move(index, -1)}>Subir</button>
        <button className={styles.button} type="button" disabled={disabled || index === activities.length - 1} aria-label={`Bajar ${item.name}${item.presentationLabel ? ` · ${item.typeName} · ${item.presentationLabel}` : ""}`} onClick={() => move(index, 1)}>Bajar</button>
        <button className={styles.button} type="button" disabled={disabled} aria-label={`Quitar ${item.name}${item.presentationLabel ? ` · ${item.typeName} · ${item.presentationLabel}` : ""}`} onClick={() => onChange(activities.filter(x => x.activityId !== item.activityId))}>Quitar</button>
      </div>
    </li>)}</ol>
  </section>;
}
