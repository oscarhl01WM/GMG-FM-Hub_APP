"use client";

import { useId, useState } from "react";
import { containsSearch } from "@/shared/utils/text-search/text-search";
import styles from "./assignment-selection.module.css";

export type RouteVersionOption = {
  routeId: string;
  versionId: string;
  name: string;
  versionNumber: number;
  isActive: boolean;
};

type Props = {
  versions: readonly RouteVersionOption[];
  selectedVersionId: string;
  onSelect: (versionId: string) => void;
  disabled?: boolean;
};

/** La elegibilidad se revalida en el servidor antes de revisar y confirmar. */
export function RouteVersionSelector({ versions, selectedVersionId, onSelect, disabled = false }: Props) {
  const [search, setSearch] = useState("");
  const group = useId();
  const active = versions.filter((version) => version.isActive);
  const selected = active.find((version) => version.versionId === selectedVersionId);
  const matching = active.filter((version) => containsSearch(version.name, search));
  return <div className={styles.routeSelector}>
    <label className={styles.field}>Buscar ruta
      <input type="search" placeholder="Escribe el nombre de una ruta…" value={search}
        disabled={disabled || active.length === 0} onChange={(event) => setSearch(event.target.value)} />
    </label>
    {selected && <p className={styles.selectionNote}>Ruta seleccionada: <strong>{selected.name} · Versión {selected.versionNumber}</strong></p>}
    {active.length > 0 && matching.length > 0 && <fieldset className={styles.routeList} disabled={disabled}>
      <legend className={styles.visuallyHidden}>Versiones de ruta activas</legend>
      {matching.map((version) => <label key={version.versionId} className={styles.routeOption}>
        <input type="radio" name={group} value={version.versionId} checked={version.versionId === selectedVersionId}
          onChange={() => onSelect(version.versionId)} />
        <span><strong>{version.name} · Versión {version.versionNumber}</strong><small>Ruta activa</small></span>
      </label>)}
    </fieldset>}
    {selectedVersionId && !selected && <p role="status">La versión seleccionada ya no está activa. Selecciona otra.</p>}
    {active.length === 0 ? <p>No hay versiones activas disponibles.</p> : matching.length === 0 &&
      <p>No hay rutas activas que coincidan con la búsqueda.</p>}
  </div>;
}
