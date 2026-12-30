"use client";

import { useEffect, useState } from "react";
import { getActivityTrackingReport, type ReportPage, type ReportQueryFilters } from "./activity-tracking-client";
import styles from "./activity-tracking.module.css";

export function ActivityTrackingScreen() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [attempt, setAttempt] = useState(0);
  const [filters, setFilters] = useState<ReportQueryFilters>({ period: "", route: "", activityTypeId: "", coordinatorId: "" });
  const [data, setData] = useState<ReportPage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getActivityTrackingReport(page, pageSize, controller.signal, filters).then(result => {
      if (!active) return;
      if (page > 1 && (result.totalPages === 0 || page > result.totalPages)) {
        setPage(result.totalPages === 0 ? 1 : result.totalPages);
        return;
      }
      setData(result);
      setLoading(false);
    }).catch((reason: unknown) => {
      if (!active) return;
      setData(null);
      setError(reason instanceof Error ? reason.message : "No fue posible consultar el reporte.");
      setLoading(false);
    });
    return () => { active = false; controller.abort(); };
  }, [page, pageSize, attempt, filters]);

  function changeFilter(key: keyof ReportQueryFilters, value: string) {
    setLoading(true);
    setError("");
    setPage(1);
    setFilters(current => ({ ...current, [key]: value }));
  }

  function changePage(next: number) {
    setLoading(true);
    setError("");
    setPage(next);
  }

  return <section className={"panel " + styles.report} aria-labelledby="report-heading">
    <h2 id="report-heading" className={styles.visuallyHidden}>Seguimiento agregado por actividad</h2>
    <div className={styles.toolbar}>
      <p>Consulta el seguimiento de las actividades asignadas a negocios activos.</p>
      <label className={styles.pageSize}>Filas por página
        <select value={pageSize} onChange={event => { setLoading(true); setError(""); setPageSize(Number(event.target.value)); setPage(1); }}>
          {[10, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
    </div>
    {data && <div className={styles.filters}>
      <label>Período de permanencia<select value={filters.period} onChange={event => changeFilter("period", event.target.value)}>
        <option value="">Todos los períodos</option>{data.filters.periods.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
      <label>Ruta<select value={filters.route} onChange={event => changeFilter("route", event.target.value)}>
        <option value="">Todas las rutas</option><option value="without">Sin ruta · directa</option>{data.filters.routes.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
      <label>Tipo de actividad<select value={filters.activityTypeId} onChange={event => changeFilter("activityTypeId", event.target.value)}>
        <option value="">Todos los tipos</option>{data.filters.activityTypes.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
      <label>Coordinación<select value={filters.coordinatorId} onChange={event => changeFilter("coordinatorId", event.target.value)}>
        <option value="">Todas las coordinaciones</option>{data.filters.coordinators.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
    </div>}
    {loading && <p role="status">Cargando consulta…</p>}
    {!loading && error && <div role="alert"><p>{error}</p><button className="action-button" type="button" onClick={() => { setLoading(true); setError(""); setAttempt(value => value + 1); }}>Reintentar</button></div>}
    {!loading && data && <>
      {(data.dataStatus.partial || data.dataStatus.hubspotOutdated) && <div role="alert" className={styles.warning}>
        {data.dataStatus.partial && <p>Las cifras y opciones son parciales; los ceros no están confirmados.</p>}
        {data.dataStatus.hubspotOutdated && <p>Algunos datos no se pudieron actualizar desde HubSpot y tienen más de 24 horas.</p>}
      </div>}
      <div className={"table-scroll " + styles.tableScroll} role="region" aria-label="Tabla de seguimiento agregado" tabIndex={0}>
        <table className={styles.table}>
          <thead><tr><th scope="col">Ruta</th><th scope="col">Actividad</th><th scope="col">Tipo de actividad</th><th scope="col">Asignados</th><th scope="col">En curso</th><th scope="col">Completados</th></tr></thead>
          <tbody>{data.items.length === 0 ? <tr><td colSpan={6} className={styles.empty}>No hay actividades para mostrar.</td></tr> :
            data.items.map(row => <tr key={(row.routeId ?? "direct") + ":" + row.activityId}><td>{row.routeName}</td><td>{row.activityName}</td><td>{row.activityTypeName}</td><td>{row.assigned}</td><td>{row.inProgress}</td><td>{row.completed}</td></tr>)}
          </tbody>
        </table>
      </div>
      {data.totalPages > 0 && <div className={styles.pagination}>
        <button className="action-button" type="button" disabled={page <= 1} onClick={() => changePage(page - 1)}>Anterior</button>
        <span>Página {page} de {data.totalPages}</span>
        <button className="action-button" type="button" disabled={page >= data.totalPages} onClick={() => changePage(page + 1)}>Siguiente</button>
      </div>}
    </>}
  </section>;
}
