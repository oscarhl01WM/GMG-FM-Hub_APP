"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { RouteReplacement, type BusinessWithRoute } from "./route-replacement";
import { RouteVersionSelector, type RouteVersionOption } from "./route-version-selector";
import styles from "./route-review.module.css";
import selectionStyles from "./assignment-selection.module.css";

export type BatchCandidate = { studentId: string; name: string; selected: boolean; displayDetail?: string | null;
  specialty?: string | null; coordination?: string | null };
export type SelectedStudent = { studentId: string; name: string; status: "ready" | "loading" | "unavailable" };
export type BatchFilter = { search: string; specialty: string | null; coordination: string | null };
export type BatchSelectionChange =
  | { kind: "select" | "deselect"; studentIds: readonly string[] }
  | { kind: "addFiltered" | "removeFiltered"; filter: BatchFilter };
type Option = { id: string; name: string };
type BatchResult = { studentId: string; name: string; message: string };
type Props = {
  candidates: readonly BatchCandidate[];
  selectedStudents: readonly SelectedStudent[];
  selectedCount: number;
  selectionId: string;
  routeVersions: readonly RouteVersionOption[];
  selectedVersionId: string;
  onVersionSelect: (versionId: string) => void;
  specialties: readonly Option[];
  coordinators: readonly Option[];
  onFilter: (filter: BatchFilter) => Promise<void>;
  onSelectionChange: (change: BatchSelectionChange) => Promise<void>;
  onRetrySelectedNames: () => void;
  onReview: (selectionId: string, versionId: string) => void;
  initialFilter?: BatchFilter;
  replacements?: readonly BusinessWithRoute[];
  replacementReviewId?: string;
  onReplacementDecision?: (confirm: boolean) => void;
  results?: readonly BatchResult[];
  onPreviousPage?: () => void;
  onNextPage?: () => void;
  focusOnMount?: boolean;
};

/** Los resultados y la selección son autoritativos del servidor, incluso al cambiar de página. */
export function BatchAssignment({ candidates, selectedStudents, selectedCount, selectionId, routeVersions, selectedVersionId, onVersionSelect, specialties, coordinators,
  onFilter, onSelectionChange, onRetrySelectedNames, onReview, initialFilter = { search: "", specialty: null, coordination: null },
  replacements = [], replacementReviewId, onReplacementDecision, results = [],
  onPreviousPage, onNextPage, focusOnMount = false }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [search, setSearch] = useState(initialFilter.search);
  const [specialty, setSpecialty] = useState(initialFilter.specialty ?? "");
  const [coordinator, setCoordinator] = useState(initialFilter.coordination ?? "");
  const [applied, setApplied] = useState<BatchFilter>(initialFilter);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dismissedReview, setDismissedReview] = useState<string | null>(null);
  const reviewKey = replacementReviewId ?? selectionId;
  const activeVersion = routeVersions.some((version) => version.versionId === selectedVersionId && version.isActive);
  const visibleIds = new Set(candidates.map(candidate => candidate.studentId));
  const outsideCount = selectedStudents.filter(student => !visibleIds.has(student.studentId)).length;
  const hasUnavailableNames = selectedStudents.some(student => student.status === "unavailable");
  const namesPending = selectedStudents.some(student => student.status !== "ready") || selectedStudents.length !== selectedCount;
  const labels = new Map<string, number>();
  const totals = new Map<string, number>();
  for (const student of selectedStudents) {
    const label = student.name;
    totals.set(label, (totals.get(label) ?? 0) + 1);
  }

  useEffect(() => { if (focusOnMount) heading.current?.focus(); }, [focusOnMount]);

  async function applyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = { search: search.trim(), specialty: specialty || null, coordination: coordinator || null };
    setBusy(true); setError("");
    try { await onFilter(next); setApplied(next); }
    catch { setError("No se pudieron aplicar los filtros. Inténtalo nuevamente."); }
    finally { setBusy(false); }
  }

  async function changeSelection(change: BatchSelectionChange) {
    setBusy(true); setError("");
    try { await onSelectionChange(change); }
    catch { setError("No se pudo actualizar la selección. Inténtalo nuevamente."); }
    finally { setBusy(false); }
  }

  return <section aria-labelledby="batch-assignment-title" className={selectionStyles.panel}>
    <h2 ref={heading} tabIndex={-1} id="batch-assignment-title" className={selectionStyles.visuallyHidden}>Seleccionar negocios</h2>
    <div className={selectionStyles.stepHeading}>
      <span aria-hidden="true" className={selectionStyles.stepNumber}>1</span>
      <div><h3>Selecciona una ruta activa</h3><p>Una ruta inactiva no acepta nuevas asignaciones.</p></div>
    </div>
    <RouteVersionSelector versions={routeVersions} selectedVersionId={selectedVersionId} onSelect={onVersionSelect} disabled={busy} />
    <div className={selectionStyles.stepHeading}>
      <span aria-hidden="true" className={selectionStyles.stepNumber}>2</span>
      <div><h3>Busca y selecciona negocios</h3><p>Selecciona los negocios que deseas incluir en la revisión.</p></div>
    </div>
    <form onSubmit={(event) => void applyFilter(event)} className={selectionStyles.filters}>
      <label className={selectionStyles.field}>Especialidad <select value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
        <option value="">Todas</option>{specialties.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
      <label className={selectionStyles.field}>Coordinación <select value={coordinator} onChange={(event) => setCoordinator(event.target.value)}>
        <option value="">Todas</option>{coordinators.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select></label>
      <label className={`${selectionStyles.field} ${selectionStyles.search}`}>Buscar negocio
        <input type="search" placeholder="Escribe un nombre o correo…" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <button className={selectionStyles.secondaryButton} type="submit" disabled={busy}>Aplicar filtros</button>
    </form>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {busy && <p role="status">Actualizando selección…</p>}
    <div className={selectionStyles.bulkActions}>
      <button className={selectionStyles.secondaryButton} type="button" disabled={busy} onClick={() => void changeSelection({ kind: "addFiltered", filter: applied })}>Seleccionar todos los resultados</button>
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
    <div className={selectionStyles.footer}>
      <button className={selectionStyles.primaryButton} type="button" disabled={busy || namesPending || selectedCount === 0 || !selectionId || !activeVersion}
        onClick={() => onReview(selectionId, selectedVersionId)}>Revisar selección</button>
    </div>
    {dismissedReview !== reviewKey && replacements.length > 0 && onReplacementDecision && <RouteReplacement businesses={replacements} busy={busy}
      onDecide={(confirm) => { setDismissedReview(reviewKey); onReplacementDecision(confirm); }} onCancel={() => setDismissedReview(reviewKey)} />}
    {results.length > 0 && <><h3>Resultados por negocio</h3><ul className={styles.list}>
      {results.map((result) => <li key={result.studentId} className={styles.item}>{result.name} · {result.message}</li>)}
    </ul></>}
  </section>;
}
