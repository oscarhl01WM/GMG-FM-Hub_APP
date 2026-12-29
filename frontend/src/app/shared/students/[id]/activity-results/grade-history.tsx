"use client";

import { useEffect, useState } from "react";
import { getGradeHistory, GradeHistoryError, type GradeHistoryPage } from "./activity-results-client";
import styles from "./activity-results.module.css";

type Loaded = { key: string; page: GradeHistoryPage | null; error: string };
const PAGE_SIZE = 10;

export function GradeHistory({ assignmentId }: { assignmentId: string }) {
  const [pagination, setPagination] = useState({ assignmentId, offset: 0 });
  const offset = pagination.assignmentId === assignmentId ? pagination.offset : 0;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${assignmentId}:${offset}`;
  const current = loaded?.key === key ? loaded : null;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getGradeHistory(assignmentId, offset, PAGE_SIZE, controller.signal).then(page => {
      if (active) setLoaded({ key, page, error: "" });
    }).catch((error: unknown) => {
      if (active) setLoaded({ key, page: null, error: error instanceof GradeHistoryError && error.status === 403
        ? "No tiene permiso para consultar este historial." : "No fue posible consultar el historial." });
    });
    return () => { active = false; controller.abort(); };
  }, [assignmentId, offset, key]);

  return <section className={styles.history} aria-label="Historial de calificaciones">
    <h3>Historial de calificaciones</h3>
    {!current && <p role="status">Cargando historial…</p>}
    {current?.error && <p role="alert">{current.error}</p>}
    {current?.page && <>
      {current.page.items.length === 0 ? <p>No hay calificaciones en esta página.</p> : <table>
        <caption>Revisiones de calificaciones</caption>
        <thead><tr><th>Fecha</th><th>Autor</th><th>Calificación</th><th>Módulos</th></tr></thead>
        <tbody>{current.page.items.map(item => <tr key={item.revisionId}>
          <td><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("es-CR")}</time></td>
          <td>{item.actorLabel}</td><td>{item.grade ?? "Sin calificación"}</td>
          <td>{item.modules.length ? item.modules.map(module => <div key={module.moduleId}>{module.name}: {module.grade ?? "Sin calificación"}</div>) : "—"}</td>
        </tr>)}</tbody>
      </table>}
      <div className={styles.pager}><button type="button" disabled={offset === 0} onClick={() => setPagination({ assignmentId, offset: Math.max(0, offset - PAGE_SIZE) })}>Anterior</button>
      <button type="button" disabled={!current.page.hasMore} onClick={() => setPagination({ assignmentId, offset: offset + PAGE_SIZE })}>Siguiente</button></div>
    </>}
  </section>;
}