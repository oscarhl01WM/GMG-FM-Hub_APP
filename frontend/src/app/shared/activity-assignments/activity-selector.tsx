"use client";
import { useEffect, useRef, useState } from "react";
import { DirectAssignmentClientError, getActivityCatalog, type ActivityCatalogPage, type CatalogActivity } from "./activity-assignments-client";
import styles from "./activity-assignments.module.css";

export function ActivitySelector({ selected, onChange, disabled = false }: {
  selected: readonly CatalogActivity[]; onChange: (activities: CatalogActivity[]) => void; disabled?: boolean;
}) {
  const [query, setQuery] = useState({ search: "", page: 1, attempt: 0 });
  const [result, setResult] = useState<{ query: typeof query; data?: ActivityCatalogPage; code?: string } | null>(null);
  const revision = useRef<string | undefined>(undefined);
  const current = result?.query === query ? result : null;
  useEffect(() => {
    let active = true; const controller = new AbortController();
    void getActivityCatalog(query.search, query.page, revision.current, controller.signal).then(data => {
      if (active) { revision.current = data.catalogRevision; setResult({ query, data }); }
    }).catch(error => {
      if (active) setResult({ query, code: error instanceof DirectAssignmentClientError ? error.code : "source_unavailable" });
    });
    return () => { active = false; controller.abort(); };
  }, [query]);
  function refresh() { revision.current = undefined; setQuery(value => ({ ...value, page: 1, attempt: value.attempt + 1 })); }
  return <section className={styles.panel} aria-label="Catálogo de actividades">
    <h2>Elegir actividades</h2>
    <label className={styles.field}>Buscar actividades<input type="search" disabled={disabled} value={query.search}
      onChange={event => setQuery(value => ({ ...value, search: event.target.value, page: 1 }))} /></label>
    {!current && <p role="status">Consultando catálogo…</p>}
    {current?.code && <div role="alert"><p>{current.code === "catalog_set_changed" ? "El catálogo cambió. Actualízalo y revisa tu selección." : "No fue posible consultar las actividades."}</p>
      <button type="button" className={styles.button} disabled={disabled} onClick={refresh}>Actualizar catálogo</button></div>}
    {current?.data && <>
      {!current.data.items.length && <p>No hay actividades disponibles para esta búsqueda.</p>}
      <ul className={styles.list}>{current.data.items.map(item => <li key={item.activityId}><label className={styles.choice}>
        <input type="checkbox" disabled={disabled} checked={selected.some(x => x.activityId === item.activityId)} onChange={event =>
          onChange(event.target.checked ? [...selected, item] : selected.filter(x => x.activityId !== item.activityId))} />
        <span>{item.name} · {item.typeName}{item.presentationLabel && ` · ${item.presentationLabel}`}</span>
      </label></li>)}</ul>
      <nav className={styles.actions} aria-label="Páginas de actividades">
        <button className={styles.button} type="button" disabled={disabled || query.page === 1} onClick={() => setQuery(value => ({ ...value, page: value.page - 1 }))}>Anterior</button>
        <span>Página {query.page} · {current.data.totalCount} actividades</span>
        <button className={styles.button} type="button" disabled={disabled || query.page * current.data.pageSize >= current.data.totalCount} onClick={() => setQuery(value => ({ ...value, page: value.page + 1 }))}>Siguiente</button>
      </nav>
    </>}
  </section>;
}
