"use client";

import { useId, useRef, useState } from "react";
import styles from "./report-columns.module.css";

export type ReportColumnOption = {
  id: string;
  label: string;
};

type Props = {
  columns: readonly ReportColumnOption[];
  selected: readonly string[];
  onChange: (selected: string[]) => void;
};

/** Selector controlado; el estado pertenece a la consulta que lo presenta. */
export function ReportColumns({ columns, selected, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const selectedIds = new Set(selected);
  const visibleCount = columns.filter((column) => selectedIds.has(column.id)).length;

  function toggle(id: string, checked: boolean) {
    if (!checked && selectedIds.has(id) && visibleCount <= 1) return;
    const next = new Set(selectedIds);
    if (checked) next.add(id);
    else next.delete(id);
    onChange(columns.filter((column) => next.has(column.id)).map((column) => column.id));
  }

  return (
    <div className={styles.selector} onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button ref={trigger} type="button" className={"action-button " + styles.trigger}
        aria-expanded={open} aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(value => !value)}>
        Columnas
      </button>
      {open && <div id={panelId} className={styles.panel}>
        <fieldset>
          <legend>Columnas visibles</legend>
          {columns.map((column) => {
            const checked = selectedIds.has(column.id);
            return (
              <label className={styles.option} key={column.id}>
                <input type="checkbox" aria-label={"Columna: " + column.label}
                  checked={checked} disabled={checked && visibleCount <= 1}
                  onChange={(event) => toggle(column.id, event.target.checked)} />
                <span className={styles.visuallyHidden}>Columna: </span>
                <span>{column.label}</span>
              </label>
            );
          })}
        </fieldset>
        <p className={styles.help}>Selecciona al menos una columna.</p>
      </div>}
    </div>
  );
}
