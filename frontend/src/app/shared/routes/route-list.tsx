"use client";

import type { RouteVersion } from "./routes-client";
import styles from "./routes-page.module.css";

type Props = { versions: RouteVersion[]; role: "SuperAdmin" | "Coordination"; busy: boolean;
  onCopy: (version: RouteVersion) => void; onStatus: (version: RouteVersion) => void };

export function RouteList({ versions, role, busy, onCopy, onStatus }: Props) {
  if (versions.length === 0) return <p>No hay versiones de rutas para mostrar.</p>;
  return <div className={styles.list}>{versions.map(item => <article className={styles.card} key={item.versionId}>
    <div className={styles.cardHeading}><h3>{item.name} — versión {item.versionNumber}</h3>
      <span className={`${styles.status} ${item.isActive ? "" : styles.inactive}`}>{item.isActive ? "Activa" : "Inactiva"}</span></div>
    <p><strong>Actividades</strong></p>
    {item.activities.length ? <ul>{item.activities.map(activity => <li key={activity.elementId}>{activity.name}
      {!activity.availableForSelection && " (oculta)"}</li>)}</ul> : <p>Sin actividades concretas.</p>}
    <p><strong>Requisitos por tipo</strong></p>
    {item.requirements.length ? <ul>{item.requirements.map(requirement => <li key={requirement.elementId}>{requirement.name}</li>)}</ul> : <p>Sin requisitos por tipo.</p>}
    <div className={styles.actions}><button type="button" className={styles.secondaryButton} disabled={busy}
      aria-label={`Crear nueva versión de ${item.name}`} onClick={() => onCopy(item)}>Crear nueva versión</button>
      {role === "SuperAdmin" && <button type="button" className={styles.secondaryButton} disabled={busy}
        aria-label={`${item.isActive ? "Desactivar" : "Activar"} ${item.name}`} onClick={() => onStatus(item)}>{item.isActive ? "Desactivar" : "Activar"}</button>}
    </div>
  </article>)}</div>;
}
