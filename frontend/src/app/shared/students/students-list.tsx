"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  displayStudentValue,
  getStudents,
  type StudentFilters,
  type StudentCurrentRoute,
  type StudentPage,
  type StudentRouteProgress,
  type StudentStatus,
  type StudentTrackingStatus,
} from "@/shared/utils/students-api/students-api";
import styles from "./students.module.css";

const states: StudentStatus[] = ["Activo", "Egresado", "Excluido", "Retiro voluntario"];
const filterDelayMs = 300;
const textColumns = [
  { key: "name", title: "Nombre y apellido", label: "Filtrar por nombre y apellido" },
  { key: "identification", title: "Cédula", label: "Filtrar por cédula" },
  { key: "specialty", title: "Especialidad", label: "Filtrar por especialidad" },
] as const;

function emptyFilters(): StudentFilters {
  return { ...Object.fromEntries(textColumns.map(column => [column.key, ""])), trackingStatus: "" };
}

function filtersEqual(left: StudentFilters, right: StudentFilters): boolean {
  return [...textColumns.map(column => column.key), "trackingStatus"]
    .every(key => (left[key] ?? "") === (right[key] ?? ""));
}

const trackingLabels: Record<StudentTrackingStatus, string> = {
  green: "Adecuado", yellow: "Atención", orange: "Prioridad alta", red: "Crítico", no_results: "Sin resultados",
  insufficient_results: "Sin resultados suficientes", no_route: "Sin ruta", unavailable: "No disponible",
};
const trackingDescriptions: Partial<Record<StudentTrackingStatus, string>> = {
  green: "Hasta 10 % de actividades evaluadas reprobadas",
  yellow: "Más de 10 % y hasta 30 % de actividades evaluadas reprobadas",
  orange: "Más de 30 % y hasta 60 % de actividades evaluadas reprobadas",
  red: "Más de 60 % de actividades evaluadas reprobadas",
};
const selectableTrackingStates: StudentTrackingStatus[] = [
  "green", "yellow", "orange", "red", "no_results", "insufficient_results", "no_route",
];

function isProgressApproximate(progress: StudentRouteProgress | null | undefined): boolean {
  if (progress?.status !== "available" || progress.completed === null || progress.total === null ||
    progress.percentage === null || !Number.isSafeInteger(progress.completed) || !Number.isSafeInteger(progress.total) ||
    progress.total <= 0 || !Number.isFinite(progress.percentage)) return false;
  return progress.completed * 10000 !== Math.round(progress.percentage * 100) * progress.total;
}

function progressText(progress: StudentRouteProgress | null | undefined) {
  if (!progress || progress.status === "unavailable" || progress.percentage === null) return "No disponible";
  const percentage = `${new Intl.NumberFormat("es-CR", { maximumFractionDigits: 2 }).format(progress.percentage)} %`;
  if (progress.status === "no_route") return percentage;
  if (progress.completed === null || progress.total === null) return "No disponible";
  return <>{progress.completed}/{progress.total} · {isProgressApproximate(progress) && <>
    <span aria-hidden="true">≈ </span><span className={styles.visuallyHidden}>aproximadamente </span>
  </>}{percentage}</>;
}

function currentRouteText(route: StudentCurrentRoute | null | undefined): string {
  if (route?.status === "no_route") return "Sin ruta";
  if (route?.status !== "available") return "No disponible";
  const name = route.name?.trim();
  if (!name) return "No disponible";
  return typeof route.versionNumber === "number" && Number.isInteger(route.versionNumber) && route.versionNumber > 0
    ? `${name} · v${route.versionNumber}` : name;
}

function progressRangeError(minimum: string, maximum: string): string | null {
  const valid = (value: string) => !value || (/^[0-9]{1,3}([.,][0-9]{1,2})?$/.test(value) && Number(value.replace(",", ".")) <= 100);
  if (!valid(minimum) || !valid(maximum)) return "Ingresa porcentajes entre 0 y 100 con hasta dos decimales.";
  if (minimum && maximum && Number(minimum.replace(",", ".")) > Number(maximum.replace(",", ".")))
    return "El avance mínimo no puede superar el máximo.";
  return null;
}

export function StudentsList() {
  const [status, setStatus] = useState<StudentStatus>("Activo");
  const [page, setPage] = useState(1);
  const [filterText, setFilterText] = useState<StudentFilters>(emptyFilters);
  const [filters, setFilters] = useState<StudentFilters>(emptyFilters);
  const [progressMinimum, setProgressMinimum] = useState("");
  const [progressMaximum, setProgressMaximum] = useState("");
  const [route, setRoute] = useState("");
  const [coordination, setCoordination] = useState<string | undefined>();
  const [canClearCoordination, setCanClearCoordination] = useState<boolean | null>(null);
  const initialCoordinationResolved = useRef(false);
  const [result, setResult] = useState<StudentPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const rangeError = progressRangeError(progressMinimum, progressMaximum);

  useEffect(() => {
    if (filtersEqual(filterText, filters)) return;
    const timeout = window.setTimeout(() => setFilters(filterText), filterDelayMs);
    return () => window.clearTimeout(timeout);
  }, [filterText, filters]);

  useEffect(() => {
    if (rangeError) return;
    let active = true;
    const controller = new AbortController();
    const appliedFilters = route ? { ...filters, route } : filters;
    const query = progressMinimum || progressMaximum
      ? getStudents(status, page, appliedFilters, coordination, controller.signal,
        { minimum: progressMinimum.replace(",", "."), maximum: progressMaximum.replace(",", ".") })
      : getStudents(status, page, appliedFilters, coordination, controller.signal);
    void query.then(data => {
      if (active) {
        if (!initialCoordinationResolved.current) {
          initialCoordinationResolved.current = true;
          setCanClearCoordination(data.selectedCoordination === null);
        }
        setResult(data);
        setError("");
        setLoading(false);
      }
    }).catch((reason: unknown) => {
      if (active) {
        setResult(null);
        setError(reason instanceof Error ? reason.message : "No fue posible consultar estudiantes.");
        setLoading(false);
      }
    });
    return () => { active = false; controller.abort(); };
  }, [status, page, filters, coordination, route, attempt, progressMinimum, progressMaximum, rangeError]);

  function changeStatus(next: StudentStatus) {
    setLoading(true); setError(""); setResult(null); setPage(1); setStatus(next);
  }

  function changeFilter(column: string, value: string) {
    setLoading(true); setError(""); setPage(1);
    setFilterText(current => ({ ...current, [column]: value }));
  }

  function changeCoordination(next: string) {
    setLoading(true); setError(""); setResult(null); setPage(1); setCoordination(next);
  }

  function changeRoute(next: string) {
    setLoading(true); setError(""); setPage(1); setRoute(next);
  }

  function changeProgress(which: "minimum" | "maximum", value: string) {
    setLoading(true); setError(""); setPage(1);
    if (which === "minimum") setProgressMinimum(value);
    else setProgressMaximum(value);
  }

  function changePage(next: number) {
    setLoading(true); setError(""); setResult(null); setPage(next);
  }

  function clearFilters() {
    const cleared = emptyFilters();
    setLoading(true); setError(""); setResult(null);
    setFilterText(cleared); setFilters(cleared);
    setStatus("Activo"); setCoordination(undefined); setRoute(""); setPage(1); setProgressMinimum(""); setProgressMaximum("");
    setAttempt(value => value + 1);
  }

  const selectedCoordination = coordination ?? result?.selectedCoordination ?? "";
  const filtersPending = !filtersEqual(filterText, filters);

  return <section className={`panel ${styles.directory}`} aria-labelledby="students-title">
    <h2 id="students-title" className={styles.visuallyHidden}>Lista de estudiantes</h2>
    <div className={styles.toolbar}>
      <p className={styles.description}>Consulta la información de cada estudiante.</p>
      <div className={styles.toolbarControls}>
        <div className={styles.filter}>
          <label htmlFor="student-status">Estado del negocio</label>
          <select id="student-status" value={status} onChange={event => changeStatus(event.target.value as StudentStatus)}>
            {states.map(state => <option key={state} value={state}>{state}</option>)}
          </select>
        </div>
        <button className="action-button" type="button" onClick={clearFilters}>Limpiar filtros</button>
      </div>
    </div>
    {(loading || filtersPending) && !rangeError && <p role="status">Cargando estudiantes…</p>}
    {rangeError && <p role="alert" className={styles.error}>{rangeError}</p>}
    {!rangeError && error && <div role="alert" className={styles.error}><p>{error}</p><button className="action-button" type="button" onClick={() => { setLoading(true); setError(""); setAttempt(value => value + 1); }}>Reintentar</button></div>}
    {!error && result && <>
      {(result.dataStatus?.partial || result.dataStatus?.hubspotOutdated || result.dataStatus?.routeOptionsPartial) && <div role="alert" className={styles.warning}>
        {result.dataStatus?.partial && <p>La lista, los filtros y los totales son parciales porque algunos datos no están disponibles.</p>}
        {result.dataStatus?.hubspotOutdated && <p>Algunos datos no se pudieron actualizar desde HubSpot y tienen más de 24 horas de antigüedad.</p>}
        {result.dataStatus?.routeOptionsPartial && <p>Las opciones de ruta son parciales porque algunos datos no están disponibles.</p>}
      </div>}
      {!rangeError && result.items.some(student => isProgressApproximate(student.routeProgress)) &&
        <p id="student-progress-precision" className={styles.roundingNote}>
          ≈ indica un porcentaje aproximado; el filtro usa el valor exacto.
        </p>}
      <div className={`table-scroll ${styles.tableScroll}`} role="region" aria-label="Tabla de estudiantes"
        tabIndex={0} aria-busy={loading || filtersPending}><table className={styles.table}>
        <colgroup>
          <col className={styles.nameColumn} />
          <col className={styles.identificationColumn} />
          <col className={styles.specialtyColumn} />
          <col className={styles.coordinationColumn} />
          <col className={styles.routeColumn} />
          <col className={styles.progressColumn} />
          <col className={styles.statusColumn} />
        </colgroup>
        <thead><tr>
          {textColumns.map(column => <th scope="col" key={column.key}>
            <span>{column.title}</span>
            <label className={styles.visuallyHidden} htmlFor={`student-filter-${column.key}`}>{column.label}</label>
            <input id={`student-filter-${column.key}`} className={styles.columnFilter} type="search"
              value={filterText[column.key] ?? ""} placeholder="Filtrar"
              onChange={event => changeFilter(column.key, event.target.value)} />
          </th>)}
          <th scope="col">
            <span>Coordinación</span>
            <label className={styles.visuallyHidden} htmlFor="student-coordination">Filtrar por coordinación</label>
            <select id="student-coordination" className={styles.coordinationFilter}
              value={selectedCoordination} onChange={event => changeCoordination(event.target.value)}>
              {canClearCoordination && <option value="">Todas</option>}
              {result.coordinationOptions.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </th>
          <th scope="col">
            <span>RUTA</span>
            <label className={styles.visuallyHidden} htmlFor="student-route">Filtrar por ruta</label>
            <select id="student-route" className={styles.coordinationFilter} value={route}
              onChange={event => changeRoute(event.target.value)}>
              <option value="">Todas</option>
              <option value="none">Sin ruta</option>
              {route.startsWith("ref:") && !(result.routeOptions ?? []).some(option => `ref:${option.ref}` === route) &&
                <option value={route}>Ruta seleccionada</option>}
              {(result.routeOptions ?? []).map(option => <option key={option.ref} value={`ref:${option.ref}`}>
                {option.name} · v{option.version}
              </option>)}
            </select>
          </th>
          <th scope="col">
            <span>Avance</span>
            <div className={styles.progressFilters}>
              <label className={styles.visuallyHidden} htmlFor="student-progress-min">Avance mínimo (%)</label>
              <input id="student-progress-min" className={styles.columnFilter} inputMode="decimal" placeholder="Mín. %"
                value={progressMinimum} onChange={event => changeProgress("minimum", event.target.value)} />
              <label className={styles.visuallyHidden} htmlFor="student-progress-max">Avance máximo (%)</label>
              <input id="student-progress-max" className={styles.columnFilter} inputMode="decimal" placeholder="Máx. %"
                value={progressMaximum} onChange={event => changeProgress("maximum", event.target.value)} />
            </div>
          </th>
          <th scope="col">
            <span>Estado</span>
            <label className={styles.visuallyHidden} htmlFor="student-tracking-status">Filtrar por estado de seguimiento</label>
            <select id="student-tracking-status" className={styles.coordinationFilter}
              value={filterText.trackingStatus ?? ""} onChange={event => changeFilter("trackingStatus", event.target.value)}>
              <option value="">Todos los estados</option>
              {selectableTrackingStates.map(state => <option key={state} value={state}>{trackingLabels[state]}</option>)}
            </select>
          </th>
        </tr></thead>
        <tbody>{rangeError ? <tr><td className={styles.empty} colSpan={textColumns.length + 4}>Corrige el intervalo para consultar estudiantes.</td></tr> : result.items.length === 0
          ? <tr><td className={styles.empty} colSpan={textColumns.length + 4}>
            {result.dataStatus?.partial ? <>
              <span>No hay coincidencias confirmadas; la búsqueda es parcial porque algunos datos no están disponibles.</span>{" "}
              <button className="action-button" type="button" onClick={() => { setLoading(true); setAttempt(value => value + 1); }}>Reintentar</button>
            </> : "No hay estudiantes para los filtros seleccionados."}
          </td></tr>
          : result.items.map(student => <tr className={styles.row} key={student.id}>
            {textColumns.map(column => <td key={column.key}>
              {column.key === "name"
                ? <Link className={styles.rowLink} href={`/shared/students/${encodeURIComponent(student.id)}`}>{displayStudentValue(student.name)}</Link>
                : displayStudentValue(student[column.key])}
            </td>)}
            <td>{displayStudentValue(student.coordination)}</td>
            <td>{currentRouteText(student.currentRoute)}</td>
            <td aria-describedby={isProgressApproximate(student.routeProgress) ? "student-progress-precision" : undefined}>
              {progressText(student.routeProgress)}
            </td>
            <td><span className={styles[`status_${student.trackingStatus ?? "unavailable"}`]}
              title={trackingDescriptions[student.trackingStatus ?? "unavailable"]}>
              {trackingLabels[student.trackingStatus ?? "unavailable"] ?? "No disponible"}
              {trackingDescriptions[student.trackingStatus ?? "unavailable"] && <span className={styles.visuallyHidden}>
                {` — ${trackingDescriptions[student.trackingStatus ?? "unavailable"]}`}
              </span>}
            </span></td>
          </tr>)}</tbody>
      </table></div>
      {result.totalPages > 1 && <div className={styles.pagination} aria-label="Paginación de estudiantes">
        <button className="action-button" type="button" disabled={page <= 1} onClick={() => changePage(page - 1)}>Anterior</button>
        <span>Página {page} de {result.totalPages}</span>
        <button className="action-button" type="button" disabled={page >= result.totalPages} onClick={() => changePage(page + 1)}>Siguiente</button>
      </div>}
    </>}
  </section>;
}
