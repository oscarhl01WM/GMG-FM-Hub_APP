"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ReportColumns } from "@/shared/components/report-columns/report-columns";
import { ReportExport } from "@/shared/components/report-export/report-export";
import { getStudentRouteProgress, type ReportFilters, type ReportItem, type ReportPage, type ReportValue } from "./student-route-progress-client";
import styles from "./student-route-progress.module.css";

const initialFilters: ReportFilters = { businessState: "Activo", period: "", route: "", coordination: "all", trackingStatus: "" };
const statuses: Record<string, string> = { green: "Adecuado", yellow: "Atención", orange: "Prioridad alta", red: "Crítico",
  no_results: "Sin resultados", insufficient_results: "Sin resultados suficientes", no_route: "Sin ruta", unavailable: "No disponible" };

const trackingDescriptions: Record<string, string> = {
  green: "Hasta 10 % de actividades evaluadas reprobadas",
  yellow: "Más de 10 % y hasta 30 % de actividades evaluadas reprobadas",
  orange: "Más de 30 % y hasta 60 % de actividades evaluadas reprobadas",
  red: "Más de 60 % de actividades evaluadas reprobadas",
};

function Display({ value }: { value: ReportValue }) {
  return <>{value.state === "available" ? value.value : value.state === "missing" ? "Sin dato" : "No disponible"}</>;
}
function Progress({ item }: { item: ReportItem }) {
  const p = item.routeProgress;
  if (p.status === "no_route") return <>0 %</>;
  if (p.status !== "available" || p.completed === null || p.total === null || p.percentage === null) return <>No disponible</>;
  const approximate = p.total > 0 && p.completed * 10000 !== Math.round(p.percentage * 100) * p.total;
  return <>{p.completed}/{p.total} · {approximate && <span aria-label="Aproximadamente">≈</span>}{p.percentage.toLocaleString("es-CR", { maximumFractionDigits: 2 })} %</>;
}

const reportColumns: { id: string; label: string; initiallyVisible?: boolean; render: (row: ReportItem) => ReactNode }[] = [
  { id: "student", label: "Estudiante", render: row => <Display value={row.student} /> },
  { id: "identification", label: "Identificación", render: row => <Display value={row.identification} /> },
  { id: "specialty", label: "Especialidad", render: row => <Display value={row.specialty} /> },
  { id: "coordination", label: "Coordinación", render: row => <Display value={row.coordination} /> },
  { id: "period", label: "Período de permanencia", render: row => <Display value={row.period} /> },
  { id: "businessState", label: "Estado del negocio", render: row => row.businessState },
  { id: "route", label: "Ruta", render: row => row.currentRoute.status === "no_route" ? "Sin ruta" :
    row.currentRoute.status === "available" ? row.currentRoute.name + " · v" + row.currentRoute.versionNumber : "No disponible" },
  { id: "progress", label: "Avance", render: row => <Progress item={row} /> },
  { id: "trackingStatus", label: "Estado de seguimiento", render: row =>
    <span className={styles[row.trackingStatus] ?? ""} title={trackingDescriptions[row.trackingStatus]}>
      {statuses[row.trackingStatus] ?? "No disponible"}
      {trackingDescriptions[row.trackingStatus] && <span className={styles.visuallyHidden}>{" — " + trackingDescriptions[row.trackingStatus]}</span>}
    </span> },
  { id: "firstName", label: "Nombre", initiallyVisible: false, render: row => <Display value={row.firstName ?? { state: "unavailable" }} /> },
  { id: "lastName", label: "Apellidos", initiallyVisible: false, render: row => <Display value={row.lastName ?? { state: "unavailable" }} /> },
  { id: "email", label: "Correo", initiallyVisible: false, render: row => <Display value={row.email ?? { state: "unavailable" }} /> },
  { id: "phone", label: "Teléfono", initiallyVisible: false, render: row => <Display value={row.phone ?? { state: "unavailable" }} /> },
  { id: "localStudentId", label: "ID de estudiante", initiallyVisible: false, render: row => <Display value={row.localStudentId ?? { state: "unavailable" }} /> },
  { id: "hubspotDealId", label: "ID de negocio en HubSpot", initiallyVisible: false, render: row => <Display value={row.hubspotDealId ?? { state: "unavailable" }} /> },
  { id: "hubspotContactId", label: "ID de contacto en HubSpot", initiallyVisible: false, render: row => <Display value={row.hubspotContactId ?? { state: "unavailable" }} /> },
  { id: "associationGeneration", label: "Generación de asociación", initiallyVisible: false, render: row => <Display value={row.associationGeneration ?? { state: "unavailable" }} /> },
  { id: "pipeline", label: "Pipeline", initiallyVisible: false, render: row => <Display value={row.pipeline ?? { state: "unavailable" }} /> },
  { id: "technicalSpecialty", label: "Especialidad técnica", initiallyVisible: false, render: row => <Display value={row.technicalSpecialty ?? { state: "unavailable" }} /> },
  { id: "hubspotSpecialty", label: "Especialidad de HubSpot", initiallyVisible: false, render: row => <Display value={row.hubspotSpecialty ?? { state: "unavailable" }} /> },
  { id: "archived", label: "Archivado", initiallyVisible: false, render: row => <Display value={row.archived ?? { state: "unavailable" }} /> },
];

export function StudentRouteProgressScreen() {
  const [selectedColumns, setSelectedColumns] = useState(() => reportColumns.filter(column => column.initiallyVisible !== false).map(column => column.id));
  const visibleColumns = reportColumns.filter(column => selectedColumns.includes(column.id));
  const [filters, setFilters] = useState<ReportFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<ReportPage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [stale, setStale] = useState<"coordination" | "route" | null>(null);
  const coordination = useRef("all");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const request = { ...filters, coordination: coordination.current };
    void getStudentRouteProgress(page, pageSize, controller.signal, request).then(result => {
      if (!active) return;
      coordination.current = result.selectedCoordination;
      setData(result); setError(""); setLoading(false);
    }).catch(async (reason: unknown) => {
      if (!active) return;
      const code = reason instanceof Error && "code" in reason ? String(reason.code) : "";
      const field = code === "coordination_reference_stale" ? "coordination" : code === "route_reference_stale" ? "route" : null;
      if (field) {
        try {
          const options = await getStudentRouteProgress(1, pageSize, controller.signal, {
            ...request, coordination: field === "coordination" ? "all" : request.coordination,
            route: field === "route" ? "" : request.route,
          });
          if (!active) return;
          setData(options); setStale(field); setError("La selección ya no está disponible. Selecciona una opción actual."); setLoading(false);
          return;
        } catch { if (!active) return; }
      }
      setData(null); setError(reason instanceof Error ? reason.message : "No fue posible consultar el reporte."); setLoading(false);
    });
    return () => { active = false; controller.abort(); };
  }, [attempt, page, pageSize, filters]);

  function changeFilter(key: keyof ReportFilters, value: string) {
    if (key === "coordination") coordination.current = value;
    setStale(null); setLoading(true); setError(""); setPage(1);
    setFilters(current => ({ ...current, [key]: value }));
    if (key === "coordination") setAttempt(current => current + 1);
  }
  function clear() {
    coordination.current = "all"; setStale(null); setLoading(true); setError(""); setPage(1);
    setFilters({ ...initialFilters }); setAttempt(value => value + 1);
  }
  const resultsPartial = data ? (data.dataStatus.resultsPartial ?? data.dataStatus.partial) : false;
  const optionsPartial = data && (data.dataStatus.routeOptionsPartial || data.dataStatus.periodOptionsPartial || data.dataStatus.coordinationOptionsPartial);
  return <section className={"panel " + styles.report} aria-labelledby="progress-heading">
    <h2 id="progress-heading" className={styles.visuallyHidden}>Avance de ruta</h2>
    <div className={styles.toolbar}><p>Consulta el avance de cada estudiante respecto a su ruta asignada.</p>
      <div className={styles.toolbarActions} role="group" aria-label="Opciones de tabla">
        <ReportColumns columns={reportColumns} selected={selectedColumns} onChange={setSelectedColumns} />
        <ReportExport report="student-route-progress" columns={selectedColumns}
          filters={{ businessState: filters.businessState, period: filters.period || null, route: filters.route || null,
            coordination: data?.selectedCoordination ?? filters.coordination, trackingStatus: filters.trackingStatus || null }}
          disabled={loading || !!error || !!stale || !data || (data.totalItems === 0 && !resultsPartial)} />
        <label>Filas por página<select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); setLoading(true); }}>
          {[10, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}
        </select></label>
      </div>
    </div>
    <div className={styles.filters}>
      <label>Estado del negocio<select value={filters.businessState} onChange={e => changeFilter("businessState", e.target.value)}>
        {["Activo", "Egresado", "Excluido", "Retiro voluntario"].map(value => <option key={value} value={value}>{value}</option>)}
        <option value="all">Todos los estados</option>
      </select></label>
      <label>Período de permanencia<select value={filters.period} onChange={e => changeFilter("period", e.target.value)}>
        <option value="">Todos los períodos</option>
        {filters.period && !data?.filters.periods.some(x => x.value === filters.period) && <option value={filters.period}>{filters.period}</option>}
        {data?.filters.periods.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}
      </select></label>
      <label>Ruta<select value={stale === "route" ? "__select__" : filters.route} onChange={e => changeFilter("route", e.target.value)}>
        {stale === "route" && <option value="__select__">Selecciona una ruta</option>}
        <option value="">Todas las rutas</option><option value="none">Sin ruta</option>
        {data?.filters.routes.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}
      </select></label>
      <label>Coordinación<select value={stale === "coordination" ? "__select__" : (data?.selectedCoordination ?? filters.coordination)}
        onChange={e => changeFilter("coordination", e.target.value)}>
        {stale === "coordination" && <option value="__select__">Selecciona una coordinación</option>}
        <option value="all">Todas las coordinaciones</option>
        {data?.filters.coordinations.map(x => <option key={x.value} value={x.value}>{x.label}</option>)}
      </select></label>
      <label>Estado de seguimiento<select value={filters.trackingStatus} onChange={e => changeFilter("trackingStatus", e.target.value)}>
        <option value="">Todos los estados</option>{Object.entries(statuses).filter(([key]) => key !== "unavailable").map(([key, value]) =>
          <option key={key} value={key}>{value}</option>)}
      </select></label>
      <button className="action-button" type="button" onClick={clear}>Limpiar filtros</button>
    </div>
    {loading && <p role="status">Cargando consulta…</p>}
    {!loading && error && <div role="alert"><p>{error}</p>{!stale && <button className="action-button" type="button"
      onClick={() => { setLoading(true); setError(""); setAttempt(value => value + 1); }}>Reintentar</button>}</div>}
    {!loading && data && !stale && <>
      {(data.dataStatus.partial || data.dataStatus.outdated) && <div role="alert" className={styles.warning}>
        {resultsPartial && <p>Los resultados y totales pueden estar incompletos.</p>}
        {optionsPartial && <p>Las opciones de filtro pueden estar incompletas.</p>}
        {data.dataStatus.outdated && <p>Algunos datos no se pudieron actualizar y tienen más de 24 horas.</p>}
      </div>}
      {data.pageAdjusted && <p role="status">La página solicitada cambió; se muestra una página disponible.</p>}
      <div className={"table-scroll " + styles.tableScroll} role="region" aria-label="Tabla de avance de ruta" tabIndex={0}>
        <table className={styles.table} style={{ minWidth: `${visibleColumns.length * 8}rem` }}>
          <thead><tr>{visibleColumns.map(column => <th key={column.id} scope="col">{column.label}</th>)}</tr></thead>
          <tbody>{data.items.length === 0 ? <tr><td className={styles.empty} colSpan={visibleColumns.length}>{resultsPartial
            ? "No hay coincidencias confirmadas; la búsqueda es parcial porque algunos datos no están disponibles."
            : "No hay estudiantes para los filtros seleccionados."}</td></tr> : data.items.map(row =>
            <tr key={row.rowId}>{visibleColumns.map(column => <td key={column.id}>{column.render(row)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className={styles.pagination}><span>{resultsPartial ? "Coincidencias confirmadas" : "Total"}: {data.totalItems}</span>
        <button className="action-button" type="button" disabled={data.page <= 1} onClick={() => { setPage(data.page - 1); setLoading(true); }}>Anterior</button>
        <span>Página {data.page} de {Math.max(1, data.totalPages)}</span>
        <button className="action-button" type="button" disabled={data.page >= data.totalPages} onClick={() => { setPage(data.page + 1); setLoading(true); }}>Siguiente</button>
      </div>
    </>}
  </section>;
}
