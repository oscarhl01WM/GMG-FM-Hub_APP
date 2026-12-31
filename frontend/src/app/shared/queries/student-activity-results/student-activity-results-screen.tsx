"use client";

import { useEffect, useRef, useState } from "react";
import { getStudentActivityResults, type ResultFilters, type ResultPage, type ResultValue } from "./student-activity-results-client";
import styles from "./student-activity-results.module.css";

function Display({ value }: { value: ResultValue }) {
  if (value.state === "unavailable") return <>No disponible</>;
  if (value.state === "missing") return <span aria-label="Sin dato">-</span>;
  return <>{value.value}</>;
}
function Meaning({ value, labels }: { value: ResultValue; labels: Record<string, string> }) {
  if (value.state !== "available") return <Display value={value} />;
  return <>{labels[value.value ?? ""] ?? "No disponible"}</>;
}

export function StudentActivityResultsScreen() {
  const [data, setData] = useState<ResultPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [filters, setFilters] = useState<Omit<ResultFilters, "coordination">>(
    { businessState: "Activo", period: "", route: "", activity: "" });
  const coordination = useRef("all");
  const [selectedCoordination, setSelectedCoordination] = useState("all");
  const [needsCoordination, setNeedsCoordination] = useState(false);
  const [needsRoute, setNeedsRoute] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const request = { ...filters, coordination: coordination.current };
    void getStudentActivityResults(page, pageSize, controller.signal, request).then(result => {
      if (!active) return;
      coordination.current = result.selectedCoordination;
      setSelectedCoordination(result.selectedCoordination);
      setNeedsCoordination(false); setNeedsRoute(false);
      setData(result); setLoading(false);
    }).catch(async (reason: unknown) => {
      if (!active) return;
      const code = reason instanceof Error && "code" in reason ? String(reason.code) : "";
      if (code === "coordination_reference_stale" || code === "route_reference_stale") {
        try {
          const options = await getStudentActivityResults(1, pageSize, controller.signal, {
            ...request, coordination: code === "coordination_reference_stale" ? "all" : request.coordination,
            route: code === "route_reference_stale" ? "" : request.route,
          });
          if (!active) return;
          setData(options); setNeedsCoordination(code === "coordination_reference_stale");
          setNeedsRoute(code === "route_reference_stale");
          setError("La selección ya no está disponible. Selecciona una opción actual."); setLoading(false);
          return;
        } catch { if (!active) return; }
      }
      setData(null); setError(reason instanceof Error ? reason.message : "No fue posible consultar el reporte."); setLoading(false);
    });
    return () => { active = false; controller.abort(); };
  }, [attempt, page, pageSize, filters]);

  function changeFilter(key: keyof Omit<ResultFilters, "coordination">, value: string) {
    setLoading(true); setError(""); setPage(1);
    if (key === "route") setNeedsRoute(false);
    setFilters(current => ({ ...current, [key]: value }));
  }
  function changeCoordination(value: string) {
    coordination.current = value; setSelectedCoordination(value); setNeedsCoordination(false);
    setPage(1); setLoading(true); setError(""); setAttempt(current => current + 1);
  }
  function clearFilters() {
    coordination.current = "all"; setSelectedCoordination("all");
    setNeedsCoordination(false); setNeedsRoute(false); setError(""); setLoading(true); setPage(1);
    setFilters({ businessState: "Activo", period: "", route: "", activity: "" });
  }

  return <section className={"panel " + styles.report} aria-labelledby="results-heading">
    <h2 id="results-heading" className={styles.visuallyHidden}>Resultados por estudiante y actividad</h2>
    <div className={styles.toolbar}><p>Consulta los resultados de las actividades asignadas a cada estudiante.</p>
      <label>Filas por página<select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); setLoading(true); setError(""); }}>
        {[10, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}
      </select></label>
    </div>
    {(data || error) && <div className={styles.filters}>
      <label>Estado del negocio<select value={filters.businessState} onChange={event => changeFilter("businessState", event.target.value)}>
        {["Activo", "Egresado", "Excluido", "Retiro voluntario"].map(state => <option key={state} value={state}>{state}</option>)}
        <option value="all">Todos los estados</option>
      </select></label>
      <label>Período de permanencia<select value={filters.period} onChange={event => changeFilter("period", event.target.value)}>
        <option value="">Todos los períodos</option>
        {filters.period && !data?.filters.periods.some(option => option.value === filters.period) && <option value={filters.period}>{filters.period}</option>}
        {data?.filters.periods.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
      <label>Ruta<select value={needsRoute ? "__select__" : filters.route} onChange={event => changeFilter("route", event.target.value)}>
        {needsRoute && <option value="__select__">Selecciona una ruta</option>}
        <option value="">Todas las rutas</option><option value="none">Sin ruta</option>
        {filters.route && filters.route !== "none" && !data?.filters.routes.some(option => option.value === filters.route) &&
          <option value={filters.route}>Ruta seleccionada</option>}
        {data?.filters.routes.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
      <label>Coordinación<select value={needsCoordination ? "__select__" : selectedCoordination} onChange={event => changeCoordination(event.target.value)}>
        {needsCoordination && <option value="__select__">Selecciona una coordinación</option>}
        <option value="all">Todas las coordinaciones</option>
        {selectedCoordination !== "all" && !data?.filters.coordinations.some(option => option.value === selectedCoordination) &&
          <option value={selectedCoordination}>Coordinación seleccionada</option>}
        {data?.filters.coordinations.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
      <label>Actividad<input type="search" value={filters.activity} onChange={event => changeFilter("activity", event.target.value)} /></label>
      <button className="action-button" type="button" onClick={clearFilters}>Limpiar filtros</button>
    </div>}
    {loading && <p role="status">Cargando consulta…</p>}
    {!loading && error && <div role="alert"><p>{error}</p>{!needsCoordination && !needsRoute && <button className="action-button" type="button"
      onClick={() => { setLoading(true); setError(""); setAttempt(value => value + 1); }}>Reintentar</button>}</div>}
    {!loading && data && !needsCoordination && !needsRoute && <>
      {(data.dataStatus.partial || data.dataStatus.outdated) && <div role="alert" className={styles.warning}>
        {data.dataStatus.partial && <p>Los resultados, filtros y totales pueden estar incompletos.</p>}
        {data.dataStatus.outdated && <p>Algunos datos no se pudieron actualizar y tienen más de 24 horas.</p>}
      </div>}
      <div className={"table-scroll " + styles.tableScroll} role="region" aria-label="Tabla de resultados" tabIndex={0}>
        <table className={styles.table}><thead><tr><th scope="col">Estudiante</th><th scope="col">Cédula</th>
          <th scope="col">Período</th><th scope="col">Estado del negocio</th><th scope="col">Coordinación</th>
          <th scope="col">Actividad</th><th scope="col">Criterio</th><th scope="col">Ruta</th><th scope="col">Resultado</th>
          <th scope="col">Captura</th><th scope="col">Actividad completada</th><th scope="col">Campos especiales</th></tr></thead>
          <tbody>{data.items.length === 0 ? <tr><td className={styles.empty} colSpan={12}>No hay actividades para los filtros seleccionados.</td></tr> :
            data.items.map(row => <tr key={row.rowId}>
              <td><Display value={row.student} /></td><td><Display value={row.identification} /></td><td><Display value={row.period} /></td>
              <td>{row.businessState}</td><td><Display value={row.coordination} /></td>
              <td>{row.activity.name}<small className={styles.type}>{row.activity.type}</small></td>
              <td><Meaning value={row.criterion} labels={{ approved: "Aprobado", failed: "Reprobado", pending: "Pendiente", in_progress: "En progreso" }} /></td>
              <td>{row.route.state === "none" ? "Sin ruta" : row.route.state === "available" && row.route.value
                ? row.route.value.name + " · v" + row.route.value.version : "No disponible"}</td>
              <td><Display value={row.result} />{row.modules.state === "unavailable" ? <p>No disponible</p> :
                row.modules.items.map((item, index) => <div key={index}>{item.name}: <Display value={item.result} /></div>)}</td>
              <td><Meaning value={row.capture} labels={{ complete: "Completa", incomplete: "Faltan datos" }} /></td>
              <td><Meaning value={row.activityCompletion} labels={{ completed: "Sí", not_completed: "No" }} /></td>
              <td>{row.fields.state === "unavailable" ? "No disponible" : row.fields.items.map((field, index) =>
                <div key={index}><strong>{field.name}{field.required ? " (requerido)" : ""}:</strong> <Display value={field.value} /></div>)}</td>
            </tr>)}
          </tbody></table>
      </div>
      {data.totalPages > 0 && <div className={styles.pagination} aria-label="Paginación de resultados">
        <button className="action-button" type="button" disabled={data.page <= 1} onClick={() => { setLoading(true); setPage(data.page - 1); }}>Anterior</button>
        <span>Página {data.page} de {data.totalPages}</span>
        <button className="action-button" type="button" disabled={data.page >= data.totalPages} onClick={() => { setLoading(true); setPage(data.page + 1); }}>Siguiente</button>
      </div>}
    </>}
  </section>;
}
