"use client";
import { useState, type FormEvent } from "react";
import styles from "../route-assignments/route-review.module.css";
import selectionStyles from "../route-assignments/assignment-selection.module.css";

export type BatchCandidate = { studentId: string; name: string; selected: boolean; displayDetail?: string | null;
  specialty?: string | null; coordination?: string | null };
export type SelectedStudent = { studentId: string; name: string; status: "ready" | "loading" | "unavailable" };
export type BatchFilter = { search: string; specialty: string | null; coordination: string | null };
export type BatchSelectionChange =
  | { kind: "select" | "deselect"; studentIds: readonly string[] }
  | { kind: "addFiltered" | "removeFiltered"; filter: BatchFilter };

type Option = { id: string; name: string };
type Props = {
  candidates: readonly BatchCandidate[]; selectedStudents: readonly SelectedStudent[]; selectedCount: number;
  specialties: readonly Option[]; coordinators: readonly Option[];
  onFilter: (filter: BatchFilter) => Promise<void>;
  onSelectionChange: (change: BatchSelectionChange) => Promise<void>;
  onRetrySelectedNames: () => void; initialFilter?: BatchFilter;
  onPreviousPage?: () => void; onNextPage?: () => void;
  disabled?: boolean; onBusyChange?: (busy: boolean) => void; allFilteredSelected?: boolean;
};

/** Presentación común; cada llamador conserva su selección, transporte y política de recuperación. */
export function StudentSelection({ candidates, selectedStudents, selectedCount, specialties, coordinators,
  onFilter, onSelectionChange, onRetrySelectedNames, initialFilter = { search: "", specialty: null, coordination: null },
  onPreviousPage, onNextPage, disabled = false, onBusyChange, allFilteredSelected }: Props) {
  const [search, setSearch] = useState(initialFilter.search);
  const [specialty, setSpecialty] = useState(initialFilter.specialty ?? "");
  const [coordinator, setCoordinator] = useState(initialFilter.coordination ?? "");
  const [applied, setApplied] = useState<BatchFilter>(initialFilter);
  const [working, setWorking] = useState(false); const busy = working || disabled;
  const [error, setError] = useState(""); const [allFiltered, setAllFiltered] = useState(false);
  const visibleIds = new Set(candidates.map(candidate => candidate.studentId));
  const outsideCount = selectedStudents.filter(student => !visibleIds.has(student.studentId)).length;
  const hasUnavailableNames = selectedStudents.some(student => student.status === "unavailable");
  const labels = new Map<string, number>(); const totals = new Map<string, number>();
  for (const student of selectedStudents) totals.set(student.name, (totals.get(student.name) ?? 0) + 1);
  async function applyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const next = { search: search.trim(), specialty: specialty || null, coordination: coordinator || null };
    setWorking(true); onBusyChange?.(true); setError("");
    try { await onFilter(next); setApplied(next); setAllFiltered(false); }
    catch { setError("No se pudieron aplicar los filtros. Inténtalo nuevamente."); }
    finally { setWorking(false); onBusyChange?.(false); }
  }
  async function changeSelection(change: BatchSelectionChange) {
    if (busy) return;
    setWorking(true); onBusyChange?.(true); setError("");
    try { await onSelectionChange(change); setAllFiltered(change.kind === "addFiltered"); }
    catch { setError("No se pudo actualizar la selección. Inténtalo nuevamente."); }
    finally { setWorking(false); onBusyChange?.(false); }
  }
  return <section aria-label="Seleccionar negocios">
    <form onSubmit={(event) => void applyFilter(event)} className={selectionStyles.filters}>
      <label className={selectionStyles.field}>Especialidad <select disabled={busy} value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
        <option value="">Todas</option>{specialties.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
      <label className={selectionStyles.field}>Coordinación <select disabled={busy} value={coordinator} onChange={(event) => setCoordinator(event.target.value)}>
        <option value="">Todas</option>{coordinators.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
      <label className={`${selectionStyles.field} ${selectionStyles.search}`}>Buscar negocio
        <input type="search" disabled={busy} placeholder="Escribe un nombre o correo…" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <button className={selectionStyles.secondaryButton} type="submit" disabled={busy}>Aplicar filtros</button>
    </form>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {busy && <p role="status">Actualizando selección…</p>}
    <div className={selectionStyles.bulkActions}>
      <label className={selectionStyles.selectAll}><input type="checkbox" aria-label="Seleccionar todo" disabled={busy} checked={allFilteredSelected ?? (allFiltered && selectedCount > 0 && candidates.every(x => x.selected))} onChange={event => void changeSelection({ kind: event.target.checked ? "addFiltered" : "removeFiltered", filter: applied })} /> Seleccionar todo</label>
      <button className={selectionStyles.secondaryButton} type="button" disabled={busy} onClick={() => void changeSelection({ kind: "removeFiltered", filter: applied })}>Quitar los agregados por filtro</button>
    </div>
    {candidates.length === 0 ? <p>No hay negocios para estos filtros.</p> : <div className={selectionStyles.tableScroll} tabIndex={0} role="region" aria-label="Negocios disponibles">
      <table className={selectionStyles.table}>
        <thead><tr><th scope="col">Seleccionar</th><th scope="col">Estudiante / negocio</th><th scope="col">Especialidad</th><th scope="col">Coordinación</th></tr></thead>
        <tbody>{candidates.map((candidate) => <tr key={candidate.studentId}>
          <td><input type="checkbox" checked={candidate.selected} disabled={busy}
            aria-label={`Seleccionar ${candidate.name}${candidate.displayDetail ? ` — ${candidate.displayDetail}` : ""}`}
            onChange={(event) => void changeSelection({ kind: event.target.checked ? "select" : "deselect", studentIds: [candidate.studentId] })} /></td>
          <td><strong>{candidate.name}</strong>{candidate.displayDetail && <small>{candidate.displayDetail}</small>}</td>
          <td>{candidate.specialty || "—"}</td><td>{candidate.coordination || "—"}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    {(onPreviousPage || onNextPage) && <div className={styles.actions}>
      {onPreviousPage && <button type="button" disabled={busy} onClick={onPreviousPage}>Página anterior</button>}
      {onNextPage && <button type="button" disabled={busy} onClick={onNextPage}>Página siguiente</button>}
    </div>}
    <section className={selectionStyles.selectionSummary} aria-labelledby="selected-students-title">
      <div className={selectionStyles.selectionHeading}>
        <div><h3 id="selected-students-title">Estudiantes seleccionados</h3>
          <p aria-live="polite">{selectedCount} {selectedCount === 1 ? "estudiante seleccionado" : "estudiantes seleccionados"}
            {outsideCount > 0 && ` · ${outsideCount} fuera de la página visible`}</p></div>
        <button className={selectionStyles.secondaryButton} type="button" disabled={busy || selectedCount === 0 || selectedStudents.length !== selectedCount}
          onClick={() => void changeSelection({ kind: "deselect", studentIds: selectedStudents.map(student => student.studentId) })}>Limpiar selección</button>
      </div>
      {selectedCount === 0 ? <p>Ningún estudiante seleccionado.</p> : <ul className={selectionStyles.selectedList}>
        {selectedStudents.map(student => {
          const base = student.name;
          const number = (labels.get(base) ?? 0) + 1;
          labels.set(base, number);
          const label = (totals.get(base) ?? 0) > 1 ? `${base} — Opción ${number}` : base;
          return <li key={student.studentId} className={selectionStyles.selectedItem}>
            <span>{label}{student.status === "loading" && " · Consultando nombre…"}
              {student.status === "unavailable" && " · Nombre no disponible"}</span>
            <button className={selectionStyles.removeSelected} type="button" disabled={busy}
              aria-label={`Quitar ${label} de la selección`}
              onClick={() => void changeSelection({ kind: "deselect", studentIds: [student.studentId] })}><span aria-hidden="true">×</span></button>
          </li>;
        })}
      </ul>}
      {hasUnavailableNames && <div role="alert" className={selectionStyles.selectionWarning}>
        <p>No se pudieron consultar algunos nombres. Vuelve a intentarlo o quita esos estudiantes antes de revisar.</p>
        <button className={selectionStyles.secondaryButton} type="button" disabled={busy} onClick={onRetrySelectedNames}>Reintentar nombres</button>
      </div>}
    </section>
  </section>;
}
