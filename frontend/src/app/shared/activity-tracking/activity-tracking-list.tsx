"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getActivityTracking, TrackingReferenceError, type TrackingPage, type TrackingQuery,
  type TrackingStatus, type TrackingValue } from "./activity-tracking-client";
import { rememberTrackingView, takeTrackingView } from "./activity-tracking-view-state";
import styles from "./activity-tracking.module.css";

const initialQuery = (): TrackingQuery => ({ businessState: "Activo", page: 1, includeRetired: false,
  route: "", activityState: "", student: "", identification: "", activity: "", result: "", specialFields: "" });
const activityStates: Record<string, string> = { pending: "Pendiente", in_progress: "En progreso", approved: "Aprobada", failed: "Reprobada" };
const activityStateStyles: Record<string, string> = { pending: styles.statusPending, in_progress: styles.statusInProgress, approved: styles.statusApproved, failed: styles.statusFailed };
const businessStates: TrackingStatus[] = ["Activo", "Egresado", "Excluido", "Retiro voluntario"];
const textKeys = ["student", "identification", "activity", "result", "specialFields"] as const;
type TextKey = typeof textKeys[number];
const initialTextFilters = (): Pick<TrackingQuery, TextKey> => ({ student: "", identification: "", activity: "", result: "", specialFields: "" });

function display(value: string | null | undefined): string { return value?.trim() || "-"; }
function Display({ value }: { value: string | null | undefined }) {
  const text = display(value);
  return text === "-" ? <span aria-label="Sin dato">-</span> : <>{text}</>;
}
function Value({ value }: { value: TrackingValue }) {
  if (value.state === "missing") return <span aria-label="Sin dato">-</span>;
  return value.state === "available" ? <Display value={value.display} /> : <>No disponible</>;
}
function ActivityState({ value }: { value: TrackingPage["items"][number]["activityState"] }) {
  if (value.state === "unavailable") return <>No disponible</>;
  const key = value.value ?? "";
  const label = activityStates[key];
  return label && activityStateStyles[key]
    ? <span className={`${styles.status} ${activityStateStyles[key]}`}>{label}</span>
    : <Display value={label} />;
}

/** Vista de consulta por asignación, con acceso a su seguimiento individual. */
export function ActivityTrackingList() {
  const router = useRouter();
  const [query, setQuery] = useState<TrackingQuery>(initialQuery);
  const [textFilters, setTextFilters] = useState<Pick<TrackingQuery, TextKey>>(initialTextFilters);
  const [result, setResult] = useState<TrackingPage | null>(null);
  const [resultQuery, setResultQuery] = useState<TrackingQuery | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [needsCoordination, setNeedsCoordination] = useState(false);
  const [needsRoute, setNeedsRoute] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [ready, setReady] = useState(false);
  const coordination = useRef<string | undefined>(undefined);

  useEffect(() => {
    const saved = takeTrackingView();
    if (saved) {
      coordination.current = saved.coordination;
      setQuery(saved.query);
      setTextFilters({ student: saved.query.student, identification: saved.query.identification,
        activity: saved.query.activity, result: saved.query.result, specialFields: saved.query.specialFields });
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setQuery(current => textKeys.every(key => current[key] === textFilters[key])
      ? current : { ...current, ...textFilters, page: 1 }), 300);
    return () => window.clearTimeout(timer);
  }, [textFilters, ready]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    void getActivityTracking(query, coordination.current, controller.signal).then(data => {
      if (!active) return;
      coordination.current = data.selectedCoordination;
      setNeedsCoordination(false);
      setNeedsRoute(false);
      setResult(data);
      setResultQuery(query);
      setError("");
      setLoading(false);
      if (data.pageAdjusted) setNotice("La página solicitada ya no está disponible; se muestra la última página.");
    }).catch(async (reason: unknown) => {
      if (!active) return;
      if (reason instanceof TrackingReferenceError && reason.code === "coordination_reference_stale") {
        try {
          const options = await getActivityTracking({ ...query, page: 1 }, "all", controller.signal);
          if (!active) return;
          setResult(options);
          setResultQuery(query);
          setNeedsCoordination(true);
          setError("");
          setLoading(false);
          return;
        } catch (refreshError) { reason = refreshError; }
      }
      if (reason instanceof TrackingReferenceError && reason.code === "route_reference_stale") {
        try {
          const options = await getActivityTracking({ ...query, route: "", page: 1 }, coordination.current, controller.signal);
          if (!active) return;
          coordination.current = options.selectedCoordination;
          setResult(options);
          setResultQuery(query);
          setNeedsRoute(true);
          setNotice("La ruta seleccionada ya no está disponible. Selecciona una ruta actual.");
          setError("");
          setLoading(false);
          return;
        } catch (refreshError) { reason = refreshError; }
      }
      if (active) { setResult(null); setError(reason instanceof Error ? reason.message : "No fue posible consultar el seguimiento."); setLoading(false); }
    });
    return () => { active = false; controller.abort(); };
  }, [query, attempt, ready]);

  function change<K extends keyof TrackingQuery>(key: K, value: TrackingQuery[K]) {
    setSelected(new Set());
    setNotice("");
    setQuery(current => ({ ...current, [key]: value, page: key === "page" ? value as number : 1 }));
  }
  function chooseCoordination(value: string) {
    if (!value) return;
    setSelected(new Set());
    coordination.current = value;
    setNeedsCoordination(false);
    setNeedsRoute(false);
    setNotice("");
    setQuery(current => ({ ...current, page: 1 }));
  }
  function clearFilters() {
    setSelected(new Set());
    coordination.current = undefined;
    setNeedsCoordination(false);
    setNeedsRoute(false);
    setNotice("");
    setTextFilters(initialTextFilters());
    setQuery(initialQuery());
  }
  const filtersPending = textKeys.some(key => query[key] !== textFilters[key]);
  const resultsPending = loading || filtersPending || (result !== null && resultQuery !== query);
  function rememberView() {
    const page = filtersPending ? 1 : loading ? query.page : result?.page ?? query.page;
    rememberTrackingView({ query: { ...query, ...textFilters, page }, coordination: coordination.current });
  }
  const visibleItems = result && !resultsPending && !needsCoordination && !needsRoute ? result.items : [];
  const selectedVisibleCount = visibleItems.filter(item => selected.has(item.assignmentId)).length;
  const allVisibleSelected = visibleItems.length > 0 && selectedVisibleCount === visibleItems.length;
  const selectionDisabled = resultsPending || visibleItems.length === 0;
  function togglePage(checked: boolean) {
    setSelected(checked ? new Set(visibleItems.map(item => item.assignmentId)) : new Set());
  }
  function toggleRow(id: string, checked: boolean) {
    setSelected(current => {
      const next = new Set(current);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  }
  const input = (key: TextKey, label: string) => <>
    <label className={styles.visuallyHidden} htmlFor={`tracking-${key}`}>{`Filtrar por ${label}`}</label>
    <input className={styles.columnFilter} id={`tracking-${key}`} type="search" placeholder="Filtrar"
      value={textFilters[key]} onChange={event => { setSelected(new Set()); setNotice(""); setTextFilters(current => ({ ...current, [key]: event.target.value })); }} />
  </>;
  return <section className={`panel ${styles.directory}`} aria-labelledby="tracking-title">
    <h2 id="tracking-title" className={styles.visuallyHidden}>Seguimiento de actividades</h2>
    <div className={styles.toolbar}>
      <p className={styles.description}>Consulta las actividades asignadas a cada estudiante.</p>
      <div className={styles.controls}>
        <label className={styles.field} htmlFor="tracking-business-state">Estado del negocio
          <select id="tracking-business-state" value={query.businessState}
            onChange={event => change("businessState", event.target.value as TrackingStatus)}>
            {businessStates.map(state => <option key={state} value={state}>{state}</option>)}
          </select>
        </label>
        <label className={styles.retiredFilter}>
          <input className={styles.checkbox} type="checkbox" checked={query.includeRetired}
            onChange={event => change("includeRetired", event.target.checked)} />
          Incluir asignaciones retiradas
        </label>
        <button className="action-button" type="button" onClick={clearFilters}>Limpiar filtros</button>
      </div>
    </div>
    {!error && !result && resultsPending && <p role="status">Cargando seguimiento…</p>}
    {error && <div role="alert"><p>{error}</p><button className="action-button" type="button" onClick={() => { setError(""); setAttempt(x => x + 1); }}>Reintentar</button></div>}
    {notice && <p role="status">{notice}</p>}
    {!error && result && <>
      {!resultsPending && (result.cache.partial || result.cache.outdated) && <div role="alert" className={styles.warning}>
        {result.cache.partial && <p>La lista, los filtros y los totales son parciales porque algunos datos no están disponibles.</p>}
        {result.cache.outdated && <p>Algunos datos no se pudieron actualizar desde HubSpot y tienen más de 24 horas de antigüedad.</p>}
      </div>}
      <div className={`table-scroll ${styles.tableScroll}`} role="region" aria-label="Tabla de seguimiento" tabIndex={0} aria-busy={resultsPending}><table className={styles.table}>
        <thead><tr>
          <th scope="col" className={styles.selectionCell}><label className={styles.checkboxTarget}><input className={styles.checkbox} type="checkbox" aria-label="Seleccionar todas las actividades de esta página"
            ref={element => { if (element) element.indeterminate = selectedVisibleCount > 0 && !allVisibleSelected; }}
            checked={allVisibleSelected} disabled={selectionDisabled} onChange={event => togglePage(event.target.checked)} /></label></th>
          <th scope="col">Estudiante{input("student", "estudiante")}</th>
          <th scope="col">Cédula{input("identification", "cédula")}</th>
          <th scope="col">Coordinación
            <label className={styles.visuallyHidden} htmlFor="tracking-coordination">Filtrar por coordinación</label>
            <select id="tracking-coordination" className={styles.columnFilter}
              value={needsCoordination ? "" : resultsPending ? coordination.current ?? "" : result.selectedCoordination} onChange={event => chooseCoordination(event.target.value)}>
              {needsCoordination && <option value="">Selecciona una coordinación</option>}
              {!needsCoordination && resultsPending && !coordination.current && <option value="">Cargando coordinación…</option>}
              <option value="all">Todas</option>
              {result.coordinationOptions.map(option => <option key={option.ref} value={`ref:${option.ref}`}>{option.label}</option>)}
            </select>
          </th>
          <th scope="col">Actividad{input("activity", "actividad")}</th>
          <th scope="col">Estado
            <label className={styles.visuallyHidden} htmlFor="tracking-activity-state">Filtrar por estado de la actividad</label>
            <select id="tracking-activity-state" className={styles.columnFilter} value={query.activityState} onChange={event => change("activityState", event.target.value)}>
              <option value="">Todos</option>{Object.entries(activityStates).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </th>
          <th scope="col">Ruta
            <label className={styles.visuallyHidden} htmlFor="tracking-route">Filtrar por ruta</label>
            <select id="tracking-route" className={styles.columnFilter} value={needsRoute ? "__choose__" : query.route}
              onChange={event => { if (event.target.value !== "__choose__") { setNeedsRoute(false); change("route", event.target.value); } }}>
              {needsRoute && <option value="__choose__">Selecciona una ruta</option>}
              <option value="">Todas</option><option value="none">Sin ruta</option>
              {result.routeOptions.map(option => <option key={option.ref} value={`ref:${option.ref}`}>{option.name} · v{option.version}</option>)}
            </select>
          </th>
          <th scope="col">Resultado{input("result", "resultado")}</th>
          <th scope="col">Campos especiales{input("specialFields", "campos especiales")}</th>
        </tr></thead>
        <tbody>{resultsPending ? <tr><td className={styles.empty} colSpan={9}><span role="status">Cargando seguimiento…</span></td></tr>
          : needsCoordination ? <tr><td className={styles.empty} colSpan={9}>Selecciona una coordinación para continuar.</td></tr>
          : needsRoute ? <tr><td className={styles.empty} colSpan={9}>Selecciona una ruta para continuar.</td></tr>
          : result.items.length === 0 ? <tr><td className={styles.empty} colSpan={9}>No hay actividades para los filtros seleccionados.</td></tr>
          : result.items.map(item => {
            const href = `/shared/students/${encodeURIComponent(item.studentId)}/activity-results/${encodeURIComponent(item.assignmentId)}?from=tracking`;
            return <tr className={styles.activityRow} key={item.assignmentId} onClick={event => {
              if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              if (event.target instanceof Element && event.target.closest("a, button, input, select, textarea, label")) return;
              rememberView();
              router.push(href);
            }}>
            <td className={styles.selectionCell}><label className={styles.checkboxTarget}><input className={styles.checkbox} type="checkbox" aria-label={`Seleccionar ${display(item.student)} · ${display(item.activity)}${item.retired ? " (retirada)" : ""}`}
              checked={selected.has(item.assignmentId)} disabled={selectionDisabled} onChange={event => toggleRow(item.assignmentId, event.target.checked)} /></label></td>
            <td><Display value={item.student} /></td><td><Display value={item.identification} /></td><td><Display value={item.coordination} /></td>
            <td><Link className={styles.activityName} href={href} aria-label={`Abrir seguimiento de ${display(item.activity)} para ${display(item.student)}${item.retired ? " (retirada)" : ""}`}
              onClick={event => { if (!event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) rememberView(); }}><Display value={item.activity} /></Link>
              {item.activityType?.trim() && <span className={styles.activityType}>{item.activityType}</span>}
              {item.retired && <span className={styles.retired}>Retirada</span>}</td>
            <td><ActivityState value={item.activityState} /></td>
            <td>{item.route.state === "none" ? <Display value={null} /> : item.route.state === "available" ? <Display value={[item.route.name?.trim(), item.route.version != null ? `v${item.route.version}` : null].filter(Boolean).join(" · ")} /> : "No disponible"}</td>
            <td><Value value={item.result} /></td>
            <td>{item.specialFields.state === "unavailable" ? "No disponible" : item.specialFields.items.length === 0 ? <Display value={null} /> :
              <div className={styles.fieldValues}>{item.specialFields.items.map((field, index) =>
                <div key={`${field.name}-${index}`}><strong>{field.name}:</strong> <Value value={field} /></div>)}</div>}</td>
          </tr>; })}</tbody>
      </table></div>
      {!resultsPending && !needsCoordination && !needsRoute && result.totalPages > 1 && <div className={styles.pagination} aria-label="Paginación de actividades">
        <button className="action-button" type="button" disabled={result.page <= 1} onClick={() => change("page", result.page - 1)}>Anterior</button>
        <span>Página {result.page} de {result.totalPages}</span>
        <button className="action-button" type="button" disabled={result.page >= result.totalPages} onClick={() => change("page", result.page + 1)}>Siguiente</button>
      </div>}
    </>}
  </section>;
}
