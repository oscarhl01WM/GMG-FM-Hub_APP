"use client";

import { useEffect, useState } from "react";
import { getAssignments, GradeHistoryError, type ActivityAssignmentPage } from "./activity-results-client";
import styles from "./activity-results.module.css";
import Link from "next/link";

const PAGE_SIZE = 50;
type Loaded = { key: string; page: ActivityAssignmentPage | null; error: string };

export function ActivityResultsPanel({ studentId }: { studentId: string }) {
  const [pagination, setPagination] = useState({ studentId, offset: 0 });
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const offset = pagination.studentId === studentId ? pagination.offset : 0;
  const key = `${studentId}:${offset}`;
  const current = loaded?.key === key ? loaded : null;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getAssignments(studentId, offset, PAGE_SIZE, controller.signal).then(page => {
      if (active) setLoaded({ key, page, error: "" });
    }).catch((error: unknown) => {
      if (active) setLoaded({ key, page: null, error: error instanceof GradeHistoryError && error.status === 403
        ? "No tiene permiso para consultar las actividades." : "No fue posible consultar las actividades." });
    });
    return () => { active = false; controller.abort(); };
  }, [studentId, offset, key]);

  return <section className={styles.panel} aria-label="Actividades asignadas">
    <h2>Actividades asignadas</h2>
    {!current && <p role="status">Cargando actividades…</p>}
    {current?.error && <p role="alert">{current.error}</p>}
    {current?.page && <>
      {current.page.items.length === 0 ? <p>No hay actividades en esta página.</p> : <ul className={styles.assignments}>
        {current.page.items.map(item => <li className={styles.assignment} key={item.assignmentId}>
          <strong>{item.activityName}</strong> · {item.typeName} · <span>{item.source === "route" ? "De ruta" : "Directa"}</span> · {item.status === "retired" ? "Retirada" : item.isComplete ? "Completada" : "En seguimiento"}
          {" "}<Link className={styles.assignmentLink} href={`/shared/students/${encodeURIComponent(studentId)}/activity-results/${encodeURIComponent(item.assignmentId)}`}>Abrir seguimiento de {item.activityName}</Link>
          {" "}<Link className={styles.assignmentLink} href={`/shared/students/${encodeURIComponent(studentId)}/activity-results/${encodeURIComponent(item.assignmentId)}/history`}>Ver historial de {item.activityName}</Link>
        </li>)}
      </ul>}
      <div className={styles.pager}><button type="button" disabled={offset === 0} onClick={() => setPagination({ studentId, offset: Math.max(0, offset - PAGE_SIZE) })}>Anterior</button>
      <button type="button" disabled={!current.page.hasMore} onClick={() => setPagination({ studentId, offset: offset + PAGE_SIZE })}>Siguiente</button></div>
    </>}
  </section>;
}
