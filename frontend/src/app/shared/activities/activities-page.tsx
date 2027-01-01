"use client";

import Link from "next/link";
import { useState } from "react";
import { containsSearch } from "@/shared/utils/text-search/text-search";
import styles from "./activities-page.module.css";

export type ActivitySummary = {
  id: string;
  name: string;
  typeId: string;
  typeName: string;
  availableForSelection: boolean;
  configurationStatus?: "ready" | "pending_configuration";
};

type ActivitiesPageProps = {
  items: readonly ActivitySummary[] | null;
  loading?: boolean;
  synchronizing?: boolean;
  error?: string;
  notice?: string;
  onSynchronize?: () => void;
  onRetry?: () => void;
  onConfigure?: (id: string, trigger: HTMLButtonElement) => void;
  synchronizationAvailable?: boolean;
};

/** Presenta el catálogo recibido; la carga y la autorización pertenecen al servidor y al cliente que lo integre. */
export function ActivitiesPage({
  items,
  loading = false,
  synchronizing = false,
  error = "",
  notice = "",
  onRetry,
  onConfigure,
}: ActivitiesPageProps) {
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const types = Array.from(new Map((items ?? []).map(item => [item.typeId, item.typeName])))
    .sort((left, right) => left[1].localeCompare(right[1], "es"));
  const selectedType = types.some(([id]) => id === typeFilter) ? typeFilter : "";
  const filteredItems = (items ?? []).filter(item =>
    (!selectedType || item.typeId === selectedType) && containsSearch(item.name, search));

  return (
    <section className={`panel ${styles.catalog}`} aria-labelledby="activities-title">
      <div className={styles.header}>
        <div>
          <h2 id="activities-title">Actividades</h2>
          <p>Consulta las actividades disponibles para configurar su seguimiento.</p>
        </div>

      </div>
      {items && items.length > 0 && <div className={styles.filters}>
        <label className={styles.filter}>
          <span>Tipo de actividad</span>
          <select value={selectedType} onChange={event => setTypeFilter(event.target.value)}>
            <option value="">Todos los tipos</option>
            {types.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className={styles.filter}>
          <span>Buscar por nombre</span>
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
      </div>}
      {loading && <p className={styles.message} role="status">Cargando actividades…</p>}
      {synchronizing && !loading && <p className={styles.message} role="status">Actualizando catálogo…</p>}
      {notice && !loading && !synchronizing && <p className={styles.message} role="status">{notice}</p>}
      {error && <div className={styles.error} role="alert"><p>{error}</p>{items === null && onRetry && <button className="action-button" type="button" onClick={onRetry}>Reintentar</button>}</div>}
      {!loading && items?.length === 0 && (
        <div className={styles.empty}>
          <p>Aún no hay actividades.</p>
        </div>
      )}
      {!loading && items && items.length > 0 && filteredItems.length === 0 && (
        <div className={styles.empty}><p>No hay actividades que coincidan con los filtros.</p></div>
      )}
      {!loading && filteredItems.length > 0 && (
        <div className={styles.tableScroll} role="region" aria-label="Lista de actividades" tabIndex={0}>
          <table className={styles.table} aria-label="Catálogo de actividades">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Tipo</th>
                <th scope="col">Disponibilidad</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.name}</th>
                  <td>{item.typeName}</td>
                  <td>
                    <span className={item.availableForSelection && item.configurationStatus !== "pending_configuration" ? styles.available : styles.unavailable}>
                      {!item.availableForSelection ? "No disponible" : item.configurationStatus === "pending_configuration" ? "Pendiente de configuración" : "Disponible"}
                    </span>
                  </td>
                  <td>{onConfigure ? <button type="button" className={"action-button " + styles.configureLink} aria-label={"Configurar " + item.name} onClick={event => onConfigure(item.id, event.currentTarget)}>Configurar</button> : <Link className={"action-button " + styles.configureLink} aria-label={"Configurar " + item.name} href={"/shared/activities/" + encodeURIComponent(item.id) + "/configure"}>Configurar</Link>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
