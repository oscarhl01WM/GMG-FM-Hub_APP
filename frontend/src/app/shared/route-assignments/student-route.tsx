"use client";

import { useCallback, useEffect, useState } from "react";
import { assignmentSourceMessage, getStudentRoute, type StudentRoute as StudentRouteValue } from "./route-assignments-client";
import { ManualRouteLinkConnected } from "./manual-route-link-connected";
import styles from "./route-review.module.css";

export function StudentRoute({ studentId }: { studentId: string }) {
  const [route, setRoute] = useState<StudentRouteValue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => { setLoading(true); setError(""); setAttempt(value => value + 1); }, []);
  useEffect(() => {
    let active = true;
    void getStudentRoute(studentId).then(value => { if (active) { setRoute(value); setError(""); } })
      .catch((reason: unknown) => { if (active) { setRoute(null); setError(assignmentSourceMessage(reason) ?? "No fue posible consultar la ruta."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [studentId, attempt]);
  return <section aria-label="Ruta del estudiante" className={styles.studentRoute}>
    <h2>Ruta</h2>
    {loading && <p role="status">Consultando ruta…</p>}
    {error && <div role="alert"><p>{error}</p><button type="button" onClick={reload}>Reintentar ruta</button></div>}
    {!loading && !error && !route && <p>No tiene una ruta asignada.</p>}
    {!loading && !error && route && <>
      <h3>{route.name}</h3>
      <div className={styles.units}>{route.units.map(unit => route.canEdit
        ? <ManualRouteLinkConnected key={`${unit.unitId}-${route.version}`} routeAssignmentId={route.routeAssignmentId}
            unitId={unit.unitId} unitName={unit.name} linkedActivityName={unit.linkedActivityName}
            expectedVersion={route.version} onChanged={reload} />
        : <p className={styles.readOnlyUnit} key={unit.unitId}>{unit.name}: {unit.linkedActivityName ?? "Pendiente"}</p>)}</div>
    </>}
  </section>;
}
