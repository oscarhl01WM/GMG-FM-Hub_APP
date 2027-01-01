"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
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
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const listId = useId();
  const popupId = useId();
  const active = versions.filter(version => version.isActive);
  const selected = active.find(version => version.versionId === selectedVersionId);
  const matching = active.filter(version => containsSearch(version.name, search));
  const visible = open && !disabled && active.length > 0;
  const highlighted = matching[activeIndex];

  useEffect(() => {
    if (!visible) return;
    searchInput.current?.focus();
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [visible]);

  useEffect(() => {
    if (!visible || !highlighted) return;
    document.getElementById(`${listId}-option-${activeIndex}`)?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, highlighted, listId, visible]);

  function close(restoreFocus = false) {
    setOpen(false);
    setSearch("");
    if (restoreFocus) trigger.current?.focus();
  }
  function toggle() {
    if (visible) { close(); return; }
    setSearch("");
    setActiveIndex(Math.max(0, active.findIndex(version => version.versionId === selectedVersionId)));
    setOpen(true);
  }
  function choose(versionId: string) {
    onSelect(versionId);
    close(true);
  }
  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (matching.length > 0) setActiveIndex(current => event.key === "ArrowDown"
        ? Math.min(current + 1, matching.length - 1) : Math.max(current - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (highlighted) choose(highlighted.versionId);
    }
  }

  return <div className={styles.routeSelector} ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
  }} onKeyDown={event => {
    if (event.key === "Escape" && visible) { event.preventDefault(); event.stopPropagation(); close(true); }
  }}>
    <span className={styles.visuallyHidden} id={`${popupId}-label`}>Ruta</span>
    <button ref={trigger} className={styles.routeTrigger} type="button" disabled={disabled || active.length === 0}
      aria-labelledby={`${popupId}-label ${popupId}-value`} aria-haspopup="dialog" aria-expanded={visible}
      aria-controls={visible ? popupId : undefined} onClick={toggle}>
      <span id={`${popupId}-value`} className={selected ? styles.routeValue : styles.routePlaceholder}>
        {selected ? `${selected.name} · Versión ${selected.versionNumber}` : "Selecciona una ruta"}
      </span>
      <span className={styles.routeChevron} aria-hidden="true" />
    </button>
    {visible && <div className={styles.routePopover} role="dialog" aria-label="Seleccionar ruta" id={popupId}>
      <label className={styles.routeSearchLabel} htmlFor={`${popupId}-search`}>Buscar ruta</label>
      <input ref={searchInput} className={styles.routeSearch} id={`${popupId}-search`} type="search" role="combobox"
        placeholder="Escribe el nombre de una ruta…" value={search} aria-autocomplete="list" aria-expanded="true"
        aria-controls={listId} aria-activedescendant={highlighted ? `${listId}-option-${activeIndex}` : undefined}
        onChange={event => { setSearch(event.target.value); setActiveIndex(0); }} onKeyDown={onSearchKey} />
      <ul className={styles.routeList} id={listId} role="listbox" aria-label="Versiones de ruta activas">
        {matching.map((version, index) => <li key={version.versionId} id={`${listId}-option-${index}`} role="option"
          aria-selected={version.versionId === selectedVersionId} data-highlighted={index === activeIndex || undefined}
          className={styles.routeOption} onMouseDown={event => event.preventDefault()}
          onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(version.versionId)}>
          <span>{version.name} · Versión {version.versionNumber}</span>
          {version.versionId === selectedVersionId && <span className={styles.routeCheck} aria-hidden="true">✓</span>}
        </li>)}
      </ul>
      {matching.length === 0 && <p className={styles.routeEmpty} role="status">No se encontraron rutas.</p>}
    </div>}
    {selectedVersionId && !selected && <p role="status" className={styles.selectionNote}>La versión seleccionada ya no está activa. Selecciona otra.</p>}
    {active.length === 0 && <p className={styles.selectionNote}>No hay versiones activas disponibles.</p>}
  </div>;
}
