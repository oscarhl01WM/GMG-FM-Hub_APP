"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { getStudentHistory, type HistoryEvent, type HistoryFilters, type HistoryPage } from "./student-history-client";
import styles from "./student-activity-assignments.module.css";

const empty: HistoryFilters = { kind: "", activity: "", from: "", to: "", actor: "" };
const filterDelayMs = 400;
const formatter = new Intl.DateTimeFormat("es-CR", { timeZone: "America/Costa_Rica", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const labels = { route: "Ruta asignada", assigned: "Actividad asignada", retired: "Actividad retirada", grade: "Calificación" };
const gradeLabel = (value: number | null) => value === null ? "Sin calificación" : value.toLocaleString("es-CR");

function GradeComparison({ name, previous, current, previousKnown }: {
  name?: string; previous: number | null; current: number | null; previousKnown: boolean;
}) {
  return <div className={styles.gradeComparison}>
    {name && <p className={styles.gradeName}>{name}</p>}
    <dl className={styles.gradeValues}>
      <div><dt>Nota anterior</dt><dd>{previousKnown ? gradeLabel(previous) : "No disponible"}</dd></div>
      <span className={styles.gradeArrow} aria-hidden="true">→</span>
      <div><dt>Nota nueva</dt><dd>{gradeLabel(current)}</dd></div>
    </dl>
  </div>;
}

export function StudentHistory({ studentId, revision, renderRecovery, referenceForAssignment }: {
  studentId: string; revision: number; renderRecovery: (event: HistoryEvent) => ReactNode;
  referenceForAssignment: (assignmentId: string) => string | null;
}) {
  const [draft, setDraft] = useState<HistoryFilters>(empty);
  const [query, setQuery] = useState({ filters: empty, offset: 0 });
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; page: HistoryPage | null; error: string } | null>(null);
  const dateErrorId = useId();
  const key = JSON.stringify([studentId, revision, retry, query]);
  const rangeInvalid = !!draft.from && !!draft.to && draft.from > draft.to;
  const filtersPending = (Object.keys(empty) as (keyof HistoryFilters)[]).some(name => draft[name] !== query.filters[name]);
  const current = !filtersPending && !rangeInvalid && loaded?.key === key ? loaded : null;
  const hasFilters = Object.values(query.filters).some(value => value.trim());

  useEffect(() => {
    if (!filtersPending || rangeInvalid) return;
    const timer = window.setTimeout(() => setQuery({ filters: draft, offset: 0 }), filterDelayMs);
    return () => window.clearTimeout(timer);
  }, [draft, filtersPending, rangeInvalid]);

  useEffect(() => {
    if (filtersPending || rangeInvalid) return;
    const controller = new AbortController();
    let active = true;
    void getStudentHistory(studentId, query.filters, query.offset, controller.signal)
      .then(page => { if (active) setLoaded({ key, page, error: "" }); })
      .catch((error: unknown) => { if (active) setLoaded({ key, page: null, error: error instanceof Error ? error.message : "No fue posible consultar el historial." }); });
    return () => { active = false; controller.abort(); };
  }, [studentId, key, query, filtersPending, rangeInvalid]);

  function clear() { setDraft(empty); setQuery({ filters: empty, offset: 0 }); }
  function field(name: keyof HistoryFilters, value: string) { setDraft(previous => ({ ...previous, [name]: value })); }

  return <>
    <form className={styles.filters} onSubmit={event => event.preventDefault()} aria-label="Filtros de historial">
      <label>Tipo de evento<select value={draft.kind} onChange={event => field("kind", event.target.value)}>
        <option value="">Todos</option><option value="route">Ruta asignada</option><option value="assigned">Actividad asignada</option>
        <option value="retired">Actividad retirada</option><option value="grade">Calificaciones</option>
      </select></label>
      <label>Actividad<input value={draft.activity} onChange={event => field("activity", event.target.value)} /></label>
      <label>Desde<input type="date" value={draft.from} max={draft.to || undefined} aria-invalid={rangeInvalid} aria-describedby={rangeInvalid ? dateErrorId : undefined} onChange={event => field("from", event.target.value)} /></label>
      <label>Hasta<input type="date" value={draft.to} min={draft.from || undefined} aria-invalid={rangeInvalid} aria-describedby={rangeInvalid ? dateErrorId : undefined} onChange={event => field("to", event.target.value)} /></label>
      <label>Responsable<input value={draft.actor} onChange={event => field("actor", event.target.value)} /></label>
      <div className={styles.filterActions}><button type="button" onClick={clear}>Limpiar filtros</button></div>
    </form>
    {rangeInvalid && <p id={dateErrorId} role="alert" className={styles.filterError}>La fecha desde debe ser anterior o igual a la fecha hasta.</p>}
    {!current && !rangeInvalid && <p role="status">{filtersPending ? "Actualizando filtros…" : "Consultando historial…"}</p>}
    {current?.error && <div className={styles.error} role="alert"><p>{current.error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Reintentar</button></div>}
    {current?.page && <>
      {current.page.gradesRestricted && <p>No tiene permiso para consultar el historial de calificaciones.</p>}
      {current.page.items.length === 0 ? <p role="status">{hasFilters ? "No hay eventos para los filtros seleccionados." : "Aún no hay eventos en el historial."}</p> : <ol className={styles.history}>
        {current.page.items.map(event => <li key={event.id} className={styles.historyItem}>
          <div className={styles.historyHeader}><span className={styles.eventType}>{labels[event.kind]}</span>
            {event.date && !Number.isNaN(Date.parse(event.date)) ? <time dateTime={event.date}>{formatter.format(new Date(event.date))}</time> : <span>Fecha no disponible</span>}</div>
          <h3>{event.kind !== "route" && event.assignmentId ? <Link className={styles.historyTitleLink}
            aria-label={`Ver seguimiento de ${event.name}`} href={`/shared/students/${encodeURIComponent(studentId)}/activity-results/${encodeURIComponent(event.assignmentId)}`}>{event.name}</Link> : event.name}</h3>
          <div className={styles.historyMeta}>
            {event.typeName && <p>Tipo: {event.typeName}</p>}
            {event.actor && <p>Registrado por: {event.actor}</p>}
            {event.assignmentId && referenceForAssignment(event.assignmentId) && <p>Referencia de asignación: {referenceForAssignment(event.assignmentId)}</p>}
          </div>
          {event.grade && (event.grade.modules.length > 0 ? event.grade.modules.map((module, index) =>
            <GradeComparison key={`${module.name}-${index}`} {...module} />) : <GradeComparison {...event.grade} />)}
          {event.kind === "retired" && event.reason && <p>Motivo: {event.reason}</p>}
          {event.kind === "retired" && !event.reason && event.date && <p>Motivo: No indicado</p>}
          {event.kind === "retired" && !event.date && <p>Los detalles del retiro no están disponibles.</p>}
          {event.previousUnitName && <p>Unidad anterior: {event.previousUnitName}</p>}
          {event.kind === "retired" && renderRecovery(event)}
        </li>)}
      </ol>}
      <nav className={styles.pager} aria-label="Paginación del historial"><button type="button" disabled={query.offset === 0} onClick={() => setQuery(previous => ({ ...previous, offset: Math.max(0, previous.offset - 20) }))}>Anterior</button>
        <span aria-live="polite">Página {Math.floor(query.offset / 20) + 1}</span>
        <button type="button" disabled={!current.page.hasMore} onClick={() => setQuery(previous => ({ ...previous, offset: previous.offset + 20 }))}>Siguiente</button></nav>
    </>}
  </>;
}
