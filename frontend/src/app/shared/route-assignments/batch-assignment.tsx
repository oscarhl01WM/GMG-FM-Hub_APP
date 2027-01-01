"use client";

import { useEffect, useRef, useState } from "react";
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
  totalCandidates?: number;
  page?: number;
  totalPages?: number;
  pagePending?: boolean;
  selectedStudents: readonly SelectedStudent[];
  selectedCount: number;
  selectionId: string;
  routeVersions: readonly RouteVersionOption[];
  selectedVersionId: string;
  onVersionSelect: (versionId: string) => void;
  specialties: readonly Option[];
  coordinators: readonly Option[];
  onFilter: (filter: BatchFilter, signal: AbortSignal) => Promise<void>;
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
export function BatchAssignment({ candidates, totalCandidates = candidates.length, page = 1, totalPages = totalCandidates > 0 ? 1 : 0, pagePending = false, selectedStudents, selectedCount, selectionId, routeVersions, selectedVersionId, onVersionSelect, specialties, coordinators,
  onFilter, onSelectionChange, onRetrySelectedNames, onReview, initialFilter = { search: "", specialty: null, coordination: null },
  replacements = [], replacementReviewId, onReplacementDecision, results = [],
  onPreviousPage, onNextPage, focusOnMount = false }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const filterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filterController = useRef<AbortController | null>(null);
  const filterSequence = useRef(0);
  const [search, setSearch] = useState(initialFilter.search);
  const [specialty, setSpecialty] = useState(initialFilter.specialty ?? "");
  const [coordinator, setCoordinator] = useState(initialFilter.coordination ?? "");
  const [applied, setApplied] = useState<BatchFilter>(initialFilter);
  const [busy, setBusy] = useState(false);
  const [filterPending, setFilterPending] = useState(false);
  const [filterError, setFilterError] = useState("");
  const [error, setError] = useState("");
  const [reviewWarning, setReviewWarning] = useState("");
  const [dismissedReview, setDismissedReview] = useState<string | null>(null);
  const reviewKey = replacementReviewId ?? selectionId;
  const activeVersion = routeVersions.some((version) => version.versionId === selectedVersionId && version.isActive);
  const visibleIds = new Set(candidates.map(candidate => candidate.studentId));
  const selectedVisibleCount = candidates.filter(candidate => candidate.selected).length;
  const allVisibleSelected = candidates.length > 0 && selectedVisibleCount === candidates.length;
  const outsideCount = selectedStudents.filter(student => !visibleIds.has(student.studentId)).length;
  const hasUnavailableNames = selectedStudents.some(student => student.status === "unavailable");
  const namesPending = selectedStudents.some(student => student.status !== "ready") || selectedStudents.length !== selectedCount;
  const filtersChanged = search.trim() !== applied.search || (specialty || null) !== applied.specialty || (coordinator || null) !== applied.coordination;
  const reviewHint = busy || pagePending ? "Espera a que termine la operación en curso." :
    !activeVersion && selectedCount === 0 ? "Selecciona una ruta activa y al menos un estudiante para continuar." :
    !activeVersion ? "Selecciona una ruta activa para continuar." :
    selectedCount === 0 ? "Selecciona al menos un estudiante para continuar." :
    hasUnavailableNames ? "Reintenta o quita los estudiantes cuyos nombres no están disponibles." :
    namesPending ? "Espera a que se consulten los nombres seleccionados." :
    !selectionId ? "Espera a que se prepare la selección." :
    filterPending ? "Espera a que termine la actualización de resultados." : "";
  const showReviewWarning = Boolean(reviewHint && reviewWarning === reviewHint);
  const labels = new Map<string, number>();
  const totals = new Map<string, number>();
  for (const student of selectedStudents) {
    const label = student.name;
    totals.set(label, (totals.get(label) ?? 0) + 1);
  }

  useEffect(() => { if (focusOnMount) heading.current?.focus(); }, [focusOnMount]);
  useEffect(() => () => {
    filterSequence.current++;
    if (filterTimer.current !== null) clearTimeout(filterTimer.current);
    filterController.current?.abort();
  }, []);

  function scheduleFilter(next: BatchFilter, delay: number) {
    const sequence = ++filterSequence.current;
    if (filterTimer.current !== null) clearTimeout(filterTimer.current);
    filterController.current?.abort();
    setFilterError("");
    if (next.search === applied.search && next.specialty === applied.specialty && next.coordination === applied.coordination) {
      setFilterPending(false);
      return;
    }
    setFilterPending(true);
    filterTimer.current = setTimeout(() => {
      filterTimer.current = null;
      const controller = new AbortController();
      filterController.current = controller;
      void Promise.resolve().then(() => onFilter(next, controller.signal)).then(() => {
        if (sequence === filterSequence.current && !controller.signal.aborted) setApplied(next);
      }).catch(() => {
        if (sequence === filterSequence.current && !controller.signal.aborted)
          setFilterError("No se pudieron actualizar los resultados. Inténtalo nuevamente.");
      }).finally(() => {
        if (sequence === filterSequence.current && !controller.signal.aborted) setFilterPending(false);
      });
    }, delay);
  }

  async function changeSelection(change: BatchSelectionChange) {
    setBusy(true); setError("");
    try { await onSelectionChange(change); }
    catch { setError("No se pudo actualizar la selección. Inténtalo nuevamente."); }
    finally { setBusy(false); }
  }

  return <section aria-labelledby="batch-assignment-title" className={selectionStyles.panel}>
    <h2 ref={heading} tabIndex={-1} id="batch-assignment-title" className={selectionStyles.visuallyHidden}>Seleccionar estudiantes</h2>
    <div className={selectionStyles.stepHeading}>
      <span aria-hidden="true" className={selectionStyles.stepNumber}>1</span>
      <div><h3>Selecciona una ruta activa</h3><p>Una ruta inactiva no acepta nuevas asignaciones.</p></div>
    </div>
    <RouteVersionSelector versions={routeVersions} selectedVersionId={selectedVersionId} onSelect={onVersionSelect} disabled={busy} />
    <div className={selectionStyles.stepHeading}>
      <span aria-hidden="true" className={selectionStyles.stepNumber}>2</span>
      <div><h3>Busca y selecciona estudiantes</h3><p>Selecciona los estudiantes que deseas incluir en la revisión.</p></div>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {filterError && <div role="alert" className={selectionStyles.filterError}>
      <p>{filterError} Se muestran los resultados anteriores.</p>
      <button className={selectionStyles.secondaryButton} type="button" onClick={() => scheduleFilter({ search: search.trim(), specialty: specialty || null, coordination: coordinator || null }, 0)}>Reintentar filtros</button>
    </div>}
    {filterPending && <p role="status">Actualizando resultados…</p>}
    {busy && <p role="status">Actualizando selección…</p>}
    {allVisibleSelected && totalCandidates > candidates.length && <p className={selectionStyles.bulkHelp}>
      Seleccionaste esta página. <button type="button" className={selectionStyles.selectAllLink} disabled={busy || filterPending || filtersChanged}
        onClick={() => void changeSelection({ kind: "addFiltered", filter: applied })}>Seleccionar los {totalCandidates} estudiantes que coinciden con los filtros</button>
    </p>}
    <div className={selectionStyles.tableScroll} tabIndex={0} role="region" aria-label="Estudiantes disponibles" aria-busy={filterPending}>
      <table className={selectionStyles.table}>
        <thead><tr>
          <th scope="col" aria-label="Seleccionar" className={selectionStyles.selectionHeader}>
            <input type="checkbox" aria-label="Seleccionar estudiantes de esta página"
              ref={element => { if (element) element.indeterminate = selectedVisibleCount > 0 && !allVisibleSelected; }}
              checked={allVisibleSelected} disabled={busy || filterPending || filtersChanged || candidates.length === 0}
              onChange={event => void changeSelection({ kind: event.target.checked ? "select" : "deselect", studentIds: candidates.map(candidate => candidate.studentId) })} />
          </th>
          <th scope="col" aria-label="Estudiante">Estudiante
            <label className={selectionStyles.visuallyHidden} htmlFor="assignment-student-filter">Buscar estudiante</label>
            <input className={selectionStyles.columnFilter} id="assignment-student-filter" type="search" placeholder="Filtrar por nombre o correo" value={search} onChange={(event) => {
              const value = event.target.value; setSearch(value);
              scheduleFilter({ search: value.trim(), specialty: specialty || null, coordination: coordinator || null }, 300);
            }} />
          </th>
          <th scope="col" aria-label="Especialidad">Especialidad
            <label className={selectionStyles.visuallyHidden} htmlFor="assignment-specialty-filter">Especialidad</label>
            <select className={selectionStyles.columnFilter} id="assignment-specialty-filter" value={specialty} onChange={(event) => {
              const value = event.target.value; setSpecialty(value);
              scheduleFilter({ search: search.trim(), specialty: value || null, coordination: coordinator || null }, 0);
            }}>
              <option value="">Todas</option>{specialties.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </th>
          <th scope="col" aria-label="Coordinación">Coordinación
            <label className={selectionStyles.visuallyHidden} htmlFor="assignment-coordination-filter">Coordinación</label>
            <select className={selectionStyles.columnFilter} id="assignment-coordination-filter" value={coordinator} onChange={(event) => {
              const value = event.target.value; setCoordinator(value);
              scheduleFilter({ search: search.trim(), specialty: specialty || null, coordination: value || null }, 0);
            }}>
              <option value="">Todas</option>{coordinators.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </th>
        </tr></thead>
        <tbody>{candidates.length === 0 ? <tr><td colSpan={4} className={selectionStyles.empty}>No hay estudiantes para estos filtros.</td></tr> : candidates.map((candidate) => <tr key={candidate.studentId}
          className={[selectionStyles.candidateRow, candidate.selected && selectionStyles.selectedRow, (busy || filterPending || filtersChanged) && selectionStyles.rowDisabled].filter(Boolean).join(" ")}
          onClick={event => {
            if (busy || filterPending || filtersChanged || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (event.target instanceof Element && event.target.closest("a, button, input, select, textarea, label")) return;
            if (window.getSelection()?.isCollapsed === false) return;
            void changeSelection({ kind: candidate.selected ? "deselect" : "select", studentIds: [candidate.studentId] });
          }}>
          <td><input type="checkbox" checked={candidate.selected} disabled={busy || filterPending || filtersChanged}
            aria-label={`Seleccionar ${candidate.name}${candidate.displayDetail ? ` — ${candidate.displayDetail}` : ""}`}
            onChange={(event) => void changeSelection({ kind: event.target.checked ? "select" : "deselect", studentIds: [candidate.studentId] })} /></td>
          <td><strong>{candidate.name}</strong>{candidate.displayDetail && <small>{candidate.displayDetail}</small>}</td>
          <td>{candidate.specialty || "—"}</td><td>{candidate.coordination || "—"}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <nav className={selectionStyles.pagination} aria-label="Paginación de estudiantes">
      <button className="action-button" type="button" aria-label="Página anterior" disabled={!onPreviousPage || busy || pagePending || filterPending || filtersChanged} onClick={onPreviousPage}>Anterior</button>
      <span aria-live="polite">{totalPages > 0 ? `Página ${page} de ${totalPages}` : "Sin páginas"}</span>
      <button className="action-button" type="button" aria-label="Página siguiente" disabled={!onNextPage || busy || pagePending || filterPending || filtersChanged} onClick={onNextPage}>Siguiente</button>
    </nav>
    <div className={selectionStyles.stepHeading}>
      <span aria-hidden="true" className={selectionStyles.stepNumber}>3</span>
      <div><h3>Revisa la selección</h3><p>Comprueba los estudiantes seleccionados antes de continuar.</p></div>
    </div>
    <section className={selectionStyles.selectionSummary} aria-labelledby="selected-students-title">
      <div className={selectionStyles.selectionHeading}>
        <div><h3 id="selected-students-title">Estudiantes seleccionados</h3>
          <p aria-live="polite">{selectedCount === 0 ? "Ningún estudiante seleccionado." : <>{selectedCount} {selectedCount === 1 ? "estudiante seleccionado" : "estudiantes seleccionados"}
            {outsideCount > 0 && ` · ${outsideCount} fuera de la página visible`}</>}</p></div>
        {selectedCount > 0 && <button className="action-button" type="button" disabled={busy || selectedStudents.length !== selectedCount}
          onClick={() => void changeSelection({ kind: "deselect", studentIds: selectedStudents.map(student => student.studentId) })}>Limpiar selección</button>}
      </div>
      {selectedCount > 0 && <ul className={selectionStyles.selectedList}>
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
      {showReviewWarning && <p role="alert" className={selectionStyles.reviewWarning} id="review-selection-help">{reviewHint}</p>}
      <button className={selectionStyles.primaryButton} type="button" aria-describedby={showReviewWarning ? "review-selection-help" : undefined}
        onClick={() => { if (reviewHint) { setReviewWarning(reviewHint); return; } setReviewWarning(""); onReview(selectionId, selectedVersionId); }}>Revisar selección</button>
    </div>
    {dismissedReview !== reviewKey && replacements.length > 0 && onReplacementDecision && <RouteReplacement businesses={replacements} busy={busy}
      onDecide={(confirm) => { setDismissedReview(reviewKey); onReplacementDecision(confirm); }} onCancel={() => setDismissedReview(reviewKey)} />}
    {results.length > 0 && <><h3>Resultados por estudiante</h3><ul className={styles.list}>
      {results.map((result) => <li key={result.studentId} className={styles.item}>{result.name} · {result.message}</li>)}
    </ul></>}
  </section>;
}
