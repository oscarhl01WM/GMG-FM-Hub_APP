"use client";

import { useEffect, useRef, useState } from "react";
import { RouteReplacement, type BusinessWithRoute } from "./route-replacement";
import { RouteVersionSelector, type RouteVersionOption } from "./route-version-selector";
import styles from "./route-review.module.css";
import selectionStyles from "./assignment-selection.module.css";

export type { BatchCandidate, SelectedStudent, BatchFilter, BatchSelectionChange } from "../assign-students/student-selection";
import { StudentSelection, type BatchCandidate, type SelectedStudent, type BatchFilter, type BatchSelectionChange } from "../assign-students/student-selection";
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
  const [busy, setBusy] = useState(false);
  const [dismissedReview, setDismissedReview] = useState<string | null>(null);
  const reviewKey = replacementReviewId ?? selectionId;
  const activeVersion = routeVersions.some((version) => version.versionId === selectedVersionId && version.isActive);
  const namesPending = selectedStudents.some(student => student.status !== "ready") || selectedStudents.length !== selectedCount;
  useEffect(() => { if (focusOnMount) heading.current?.focus(); }, [focusOnMount]);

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
    <StudentSelection candidates={candidates} selectedStudents={selectedStudents} selectedCount={selectedCount}
      specialties={specialties} coordinators={coordinators} onFilter={onFilter} onSelectionChange={onSelectionChange}
      onRetrySelectedNames={onRetrySelectedNames} initialFilter={initialFilter}
      onPreviousPage={onPreviousPage} onNextPage={onNextPage} onBusyChange={setBusy} />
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
