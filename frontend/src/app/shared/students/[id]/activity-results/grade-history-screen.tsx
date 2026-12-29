"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAssignments, GradeHistoryError } from "./activity-results-client";
import { GradeHistory } from "./grade-history";
import styles from "./activity-results.module.css";

type Lookup = { key: string; activityName: string | null; error: string };
const PAGE_SIZE = 50;

export function GradeHistoryScreen({ studentId, assignmentId }: { studentId: string; assignmentId: string }) {
  const [loaded, setLoaded] = useState<Lookup | null>(null);
  const key = `${studentId}:${assignmentId}`;
  const current = loaded?.key === key ? loaded : null;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    async function findAssignment() {
      let offset = 0;
      while (true) {
        const page = await getAssignments(studentId, offset, PAGE_SIZE, controller.signal);
        const item = page.items.find(row => row.assignmentId.toLowerCase() === assignmentId.toLowerCase());
        if (item) return item.activityName;
        if (!page.hasMore || page.items.length === 0) return null;
        offset += PAGE_SIZE;
      }
    }
    void findAssignment().then(activityName => {
      if (active) setLoaded({ key, activityName, error: activityName === null ? "La actividad no corresponde al estudiante." : "" });
    }).catch((reason: unknown) => {
      if (active) setLoaded({ key, activityName: null, error: reason instanceof GradeHistoryError && reason.status === 403
        ? "No tiene permiso para consultar las actividades." : "No fue posible consultar las actividades." });
    });
    return () => { active = false; controller.abort(); };
  }, [studentId, assignmentId, key]);

  return <>
    <div className={styles.screenHeading}>
      <div><p className="eyebrow">Seguimiento individual</p><h1>Historial de actividad</h1></div>
      <Link className={styles.closeLink} href={`/shared/students/${encodeURIComponent(studentId)}`}>Cerrar y volver a la ficha</Link>
    </div>
    {!current && <p role="status">Cargando actividad…</p>}
    {current?.error && <p role="alert">{current.error}</p>}
    {current?.activityName !== null && current?.activityName !== undefined && <>
      <h2>{current.activityName}</h2>
      <GradeHistory key={key} assignmentId={assignmentId} />
    </>}
  </>;
}
