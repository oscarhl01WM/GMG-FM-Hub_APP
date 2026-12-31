"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { SnapshotField } from "./activity-results-client";
import styles from "./activity-results.module.css";

type Props = {
  field: SnapshotField;
  label: ReactNode;
  selected: string[];
  disabled: boolean;
  onChange: (value: string[]) => void;
};

export function MultiSelectField({ field, label, selected, disabled, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pointerInside = useRef(false);
  const labelId = useId();
  const valueId = useId();
  const optionsId = useId();
  const options = field.options ?? [];
  const unknownOptions = selected.filter(value => !options.some(option => option.value === value))
    .map(value => ({ value, label: value, hidden: true }));
  const visibleOptions = [...options.filter(option => !option.hidden || selected.includes(option.value)), ...unknownOptions];
  const selectedLabels = selected.map(value => options.find(option => option.value === value)?.label ?? value);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      pointerInside.current = event.target instanceof Node && !!root.current?.contains(event.target);
      if (!pointerInside.current) setOpen(false);
    };
    const endPointer = () => { pointerInside.current = false; };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("pointerup", endPointer);
    document.addEventListener("pointercancel", endPointer);
    return () => {
      pointerInside.current = false;
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("pointerup", endPointer);
      document.removeEventListener("pointercancel", endPointer);
    };
  }, [open]);

  function toggle(value: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(value); else next.delete(value);
    onChange(visibleOptions.filter(option => next.has(option.value)).map(option => option.value));
  }

  return <div ref={root} className={styles.multiSelectField} onBlur={event => {
    if (!pointerInside.current && !event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
  }}>
    <span id={labelId} className={styles.multiLabel}>{label}</span>
    <div className={`${styles.multiControl} ${open && !disabled ? styles.multiControlOpen : ""}`}>
      {selected.length > 0 && <div className={styles.multiChips}>
        {selected.map((value, index) => <span className={styles.multiChip} key={value}>
          <span className={styles.multiChipText}>{selectedLabels[index]}</span>
          <button type="button" className={styles.multiRemove} disabled={disabled} aria-label={`Quitar ${selectedLabels[index]}`}
            onClick={() => { onChange(selected.filter(item => item !== value)); trigger.current?.focus(); }}>×</button>
        </span>)}
      </div>}
      <button ref={trigger} type="button" className={`${styles.multiTrigger} ${selected.length === 0 ? styles.multiTriggerEmpty : ""}`} disabled={disabled}
        aria-expanded={open && !disabled} aria-controls={optionsId} aria-labelledby={`${labelId} ${valueId}`}
        onClick={() => setOpen(previous => !previous)}>
        <span id={valueId} className={selected.length > 0 ? styles.visuallyHidden : styles.multiPlaceholder}>
          {selectedLabels.length ? `Opciones seleccionadas: ${selectedLabels.join(", ")}` : "Selecciona una o más opciones"}
        </span>
        <span className={styles.multiChevron} aria-hidden="true" />
      </button>
    </div>
    {open && !disabled && <div id={optionsId} className={styles.multiOptions} role="group" aria-labelledby={labelId}>
      {visibleOptions.length === 0 ? <p className={styles.multiEmpty}>No hay opciones disponibles.</p> : visibleOptions.map(option =>
        <label key={option.value} className={styles.multiOption}>
          <input type="checkbox" checked={selected.includes(option.value)} disabled={disabled}
            onChange={event => toggle(option.value, event.currentTarget.checked)} />
          <span>{option.label}{option.hidden && <span className={styles.multiUnavailable}> (ya no disponible)</span>}</span>
        </label>)}
    </div>}
  </div>;
}
