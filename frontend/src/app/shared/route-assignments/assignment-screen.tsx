"use client";

import { useEffect, useRef, useState } from "react";
import { getRoutes, type RouteVersion } from "../routes/routes-client";
import { BatchAssignment, type BatchFilter, type BatchSelectionChange, type SelectedStudent } from "./batch-assignment";
import { RouteReview, type RouteReviewData } from "./route-review";
import { RouteReplacement } from "./route-replacement";
import { RouteVersionSelector } from "./route-version-selector";
import { getStudent, type StudentProfile } from "@/shared/utils/students-api/students-api";
import { useRouter } from "next/navigation";
import { saveAssignmentNotice } from "./assignment-notice";
import Link from "next/link";
import selectionStyles from "./assignment-selection.module.css";
import reviewStyles from "./route-review.module.css";
import { assignmentSourceMessage, confirmAssignmentReview, createAssignmentReview, createRouteSelection, getAssignmentOperation,
  getSelectionCandidates, updateRouteSelection, AssignmentClientError, type AssignmentOperation, type AssignmentReview,
  type ReviewBusiness, type RouteSelection, type SelectionCandidates } from "./route-assignments-client";

const emptyFilter: BatchFilter = { search: "", specialty: null, coordination: null };
const bulkRecoveryKey = "rut03:pending-confirmation";
type StudentLabel = Omit<SelectedStudent, "studentId">;

function isSingleStudent(ids: readonly string[], studentId: string): boolean {
  return ids.length === 1 && ids[0].toLowerCase() === studentId.toLowerCase();
}

function reviewFor(review: AssignmentReview, business: ReviewBusiness): RouteReviewData {
  return { previewId: review.previewId ?? "", routeName: review.routeName, versionNumber: review.versionNumber,
    activities: business.activities, requirements: business.requirements, excludedActivities: business.excludedActivities };
}

function outcome(code: string | null): string {
  const messages: Record<string, string> = {
    applied: "Ruta asignada", already_assigned: "La ruta ya está asignada", permission_denied: "Sin permiso de edición",
    authorization_unavailable: "No se pudo verificar la autorización", approval_unavailable: "No se pudo verificar la aprobación",
    business_ineligible: "El negocio ya no está activo", business_unavailable: "No se pudo consultar el negocio",
    dependency_unavailable: "No se pudo consultar la información necesaria",
    route_activity_hidden: "La ruta contiene una actividad oculta", activity_configuration_invalid: "Una actividad requiere configurar sus criterios",
    duplicate_route_activity: "La ruta contiene una actividad repetida", empty_route: "La ruta no contiene actividades ni espacios",
    catalog_unavailable: "No se pudo consultar el catálogo", catalog_changed: "El catálogo cambió; vuelve a revisar",
    route_inactive: "La versión de ruta ya no está activa", selection_changed: "La selección cambió; vuelve a consultar",
    business_changed: "La información cambió; vuelve a revisar", replacement_not_confirmed: "Ruta vigente conservada",
    confirmation_failed: "No se pudo completar la asignación", route_changed: "La ruta cambió; vuelve a revisar",
  };
  return code ? messages[code] ?? "No se aplicaron cambios" : "Pendiente";
}

export function AssignmentScreen({ initialStudentId }: { initialStudentId?: string } = {}) {
  const router = useRouter();
  const recoveryKey = initialStudentId ? `${bulkRecoveryKey}:student:${initialStudentId.toLowerCase()}` : bulkRecoveryKey;
  const [selection, setSelection] = useState<RouteSelection | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [candidates, setCandidates] = useState<SelectionCandidates | null>(null);
  const [versions, setVersions] = useState<RouteVersion[]>([]);
  const [filter, setFilter] = useState<BatchFilter>(emptyFilter);
  const [versionId, setVersionId] = useState("");
  const [review, setReview] = useState<AssignmentReview | null>(null);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [operation, setOperation] = useState<AssignmentOperation | null>(null);
  const [operationId, setOperationId] = useState<string | null>(null);
  const [replacementChoice, setReplacementChoice] = useState(false);
  const [reviewBlocked, setReviewBlocked] = useState(false);
  const [returnFocus, setReturnFocus] = useState(false);
  const [confirmationStarted, setConfirmationStarted] = useState(false);
  const [hasRecovery, setHasRecovery] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selectedLabels, setSelectedLabels] = useState<Record<string, StudentLabel>>({});
  const [nameRetry, setNameRetry] = useState(0);
  const labelCache = useRef(new Map<string, StudentLabel>());
  const labelRequests = useRef(new Map<string, Promise<StudentLabel>>());
  const key = useRef<{ previewId: string; replace: boolean; value: string; routeName: string } | null>(null);
  const updatingReview = useRef(false);
  const candidateRequest = useRef(0);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const resultDialog = useRef<HTMLDialogElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const individualHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([createRouteSelection(initialStudentId ? [initialStudentId] : []),
      initialStudentId ? Promise.resolve(null) : getSelectionCandidates(emptyFilter, 1), getRoutes(false),
      initialStudentId ? getStudent(initialStudentId) : Promise.resolve(null)])
      .then(([selected, list, routes, profile]) => {
        if (initialStudentId && (!isSingleStudent(selected.selectedStudentIds, initialStudentId) ||
            !profile || profile.id.toLowerCase() !== initialStudentId.toLowerCase())) throw new Error("selection");
        if (active) { if (list) rememberCandidates(list); setSelection(selected); setCandidates(list); setStudent(profile); setVersions(routes); setError(""); }
      })
      .catch((reason: unknown) => { if (active) setError(assignmentSourceMessage(reason) ?? "No fue posible iniciar la selección de rutas."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt, initialStudentId]);

  useEffect(() => {
    if (initialStudentId || !selection) return;
    const missing = selection.selectedStudentIds.filter(id => !labelCache.current.has(id));
    if (!missing.length) return;
    let active = true;
    let index = 0;
    async function worker() {
      while (active && index < missing.length) {
        const id = missing[index++];
        let request = labelRequests.current.get(id);
        if (!request) {
          request = getStudent(id).then(profile => {
            if (profile.id.toLowerCase() !== id.toLowerCase()) throw new Error("student");
            return { name: profile.name?.trim() || "Sin nombre", status: "ready" as const };
          }).catch(() => ({ name: "Estudiante", status: "unavailable" as const }))
            .finally(() => { labelRequests.current.delete(id); });
          labelRequests.current.set(id, request);
        }
        const label = await request;
        if (active) { labelCache.current.set(id, label); setSelectedLabels(current => ({ ...current, [id]: label })); }
      }
    }
    void Promise.all(Array.from({ length: Math.min(4, missing.length) }, () => worker()));
    return () => { active = false; };
  }, [initialStudentId, selection, nameRetry]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      try { if (active) setHasRecovery(sessionStorage.getItem(recoveryKey) !== null); } catch { /* El almacenamiento puede estar bloqueado. */ }
    });
    return () => { active = false; };
  }, [recoveryKey]);

  useEffect(() => {
    if (initialStudentId && returnFocus && !review) individualHeading.current?.focus();
  }, [initialStudentId, returnFocus, review]);

  useEffect(() => {
    if (review) reviewHeading.current?.focus();
  }, [review]);

  const resultDialogOpen = Boolean(operation && review);
  useEffect(() => {
    const element = resultDialog.current;
    if (resultDialogOpen && element && !element.open) {
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
    }
    return () => { if (element?.open && typeof element.close === "function") element.close(); };
  }, [resultDialogOpen]);

  useEffect(() => {
    if (operation) resultHeading.current?.focus();
  }, [operation]);

  function rememberCandidates(page: SelectionCandidates) {
    for (const item of page.items) labelCache.current.set(item.studentId, { name: item.name, status: "ready" });
    setSelectedLabels(Object.fromEntries(labelCache.current));
  }
  function retrySelectedNames() {
    for (const [id, label] of labelCache.current) if (label.status === "unavailable") labelCache.current.delete(id);
    setSelectedLabels(Object.fromEntries(labelCache.current));
    setNameRetry(value => value + 1);
  }
  async function applyFilter(next: BatchFilter, signal: AbortSignal) {
    const request = ++candidateRequest.current;
    const list = await getSelectionCandidates(next, 1, signal);
    if (signal.aborted || request !== candidateRequest.current) throw new DOMException("Consulta reemplazada", "AbortError");
    rememberCandidates(list); setFilter(next); setCandidates(list);
  }
  async function changePage(page: number) {
    const request = ++candidateRequest.current;
    setBusy(true); setError("");
    try {
      const list = await getSelectionCandidates(filter, page);
      if (request === candidateRequest.current) { rememberCandidates(list); setCandidates(list); }
    }
    catch { if (request === candidateRequest.current) setError("No fue posible consultar los estudiantes."); }
    finally { setBusy(false); }
  }
  async function changeSelection(change: BatchSelectionChange) {
    if (!selection) throw new Error("selection");
    setSelection(await updateRouteSelection(selection, change));
  }
  async function loadReview(exclusions: readonly string[]) {
    if (!selection || !versionId) throw new Error("selection");
    if (initialStudentId && !isSingleStudent(selection.selectedStudentIds, initialStudentId)) throw new Error("selection");
    const value = await createAssignmentReview(selection, versionId, exclusions);
    if (initialStudentId && !isSingleStudent([...value.businesses, ...value.omissions].map(item => item.studentId), initialStudentId))
      throw new Error("selection");
    setReview(value); setExcluded([...exclusions]); setOperation(null); setOperationId(null);
    setReviewBlocked(false); setConfirmationStarted(false); key.current = null;
    return value;
  }
  async function beginReview() {
    setBusy(true); setError("");
    try { await loadReview([]); }
    catch (reason) { setError(reason instanceof AssignmentClientError ? outcome(reason.code) :
      "No fue posible revisar la ruta. Actualiza la selección e inténtalo nuevamente."); }
    finally { setBusy(false); }
  }
  async function exclude(activityId: string, studentId: string): Promise<RouteReviewData> {
    if (updatingReview.current) throw new Error("review");
    updatingReview.current = true; setBusy(true);
    try {
      const next = await loadReview([...new Set([...excluded, activityId])]);
      const business = next.businesses.find(item => item.studentId === studentId);
      if (!business) throw new Error("review");
      return reviewFor(next, business);
    } catch (error) {
      setReviewBlocked(true);
      setError(error instanceof AssignmentClientError ? `${outcome(error.code)}. Vuelve a la selección antes de confirmar.` :
        "No se pudo actualizar la revisión. Vuelve a la selección antes de confirmar.");
      throw error;
    } finally { updatingReview.current = false; setBusy(false); }
  }
  function displayOperation(result: AssignmentOperation, routeName?: string) {
    if (initialStudentId && routeName && result.status === "completed" && result.items.length === 1 &&
        isSingleStudent(result.items.map(item => item.studentId), initialStudentId) &&
        result.items[0].status === "applied" && result.items[0].code === "applied") {
      saveAssignmentNotice(initialStudentId, routeName);
      try { sessionStorage.removeItem(recoveryKey); } catch { /* El resultado ya fue confirmado. */ }
      router.replace(`/shared/students/${encodeURIComponent(initialStudentId)}`);
      return;
    }
    setOperation(result);
  }
  async function confirm(replace: boolean) {
    if (!review?.previewId) return;
    setBusy(true); setError(""); setReplacementChoice(false);
    if (key.current?.previewId === review.previewId && key.current.replace !== replace) {
      setError("Mantén la misma decisión de reemplazo al recuperar el resultado de una confirmación iniciada.");
      setBusy(false); return;
    }
    if (!key.current || key.current.previewId !== review.previewId)
      key.current = { previewId: review.previewId, replace, value: crypto.randomUUID(), routeName: review.routeName };
    setConfirmationStarted(true);
    try {
      try { sessionStorage.setItem(recoveryKey, JSON.stringify(key.current)); setHasRecovery(true); } catch { /* La sesión puede impedir almacenamiento local. */ }
      const confirmation = await confirmAssignmentReview(review.previewId, key.current.value, replace);
      const id = confirmation.operationId;
      try { sessionStorage.setItem(recoveryKey, JSON.stringify({ ...key.current, operationId: id })); } catch { /* El resultado también puede consultarse en esta pantalla. */ }
      setOperationId(id);
      try { displayOperation(await getAssignmentOperation(id), review.routeName); }
      catch { setError("La confirmación se inició, pero no fue posible recuperar sus resultados. Inténtalo de nuevo."); }
    } catch { setError("No fue posible confirmar o recuperar el resultado. Puedes intentar de nuevo."); }
    finally { setBusy(false); }
  }
  async function recover() {
    if (!operationId) return;
    setBusy(true); setError("");
    try { displayOperation(await getAssignmentOperation(operationId), review?.routeName ?? key.current?.routeName); }
    catch { setError("No fue posible recuperar el resultado."); }
    finally { setBusy(false); }
  }
  async function recoverStored() {
    setBusy(true); setError("");
    try {
      const raw = sessionStorage.getItem(recoveryKey);
      if (!raw) throw new Error("missing");
      const saved = JSON.parse(raw) as { previewId?: unknown; replace?: unknown; value?: unknown; operationId?: unknown; routeName?: unknown };
      if (typeof saved.previewId !== "string" || typeof saved.value !== "string" || typeof saved.replace !== "boolean") throw new Error("invalid");
      const id = typeof saved.operationId === "string" ? saved.operationId :
        (await confirmAssignmentReview(saved.previewId, saved.value, saved.replace)).operationId;
      sessionStorage.setItem(recoveryKey, JSON.stringify({ ...saved, operationId: id }));
      setOperationId(id); displayOperation(await getAssignmentOperation(id), typeof saved.routeName === "string" ? saved.routeName : undefined);
    } catch { setError("No fue posible recuperar una confirmación de esta sesión."); }
    finally { setBusy(false); }
  }
  const replacements = review?.businesses.filter(item => item.canAssign && item.currentRouteName && item.currentRouteVersionId !== versionId)
    .map(item => ({ studentId: item.studentId, name: item.studentName, routeName: item.currentRouteName!,
      versionNumber: item.currentVersionNumber ?? 0 })) ?? [];
  const names = new Map(Object.entries(selectedLabels).filter(([, label]) => label.status === "ready")
    .map(([studentId, label]) => [studentId, label.name]));
  review?.businesses.forEach(item => names.set(item.studentId, item.studentName));
  review?.omissions.forEach(item => { if (item.studentName) names.set(item.studentId, item.studentName); });
  candidates?.items.forEach(item => names.set(item.studentId, item.name));
  const outdated = review ? review.dataStatus?.hubspotOutdated :
    initialStudentId ? student?.dataStatus?.hubspotOutdated : candidates?.dataStatus?.hubspotOutdated;

  return <section aria-label={initialStudentId ? "Asignar ruta al estudiante" : "Asignar estudiantes"}>
    {loading && <p role="status">Preparando selección…</p>}
    {!review && hasRecovery && <button className={`${selectionStyles.secondaryButton} ${selectionStyles.recoveryButton}`} type="button" disabled={busy} onClick={() => void recoverStored()}>Recuperar confirmación anterior</button>}
    {error && !resultDialogOpen && <div role="alert"><p>{error}</p>{!selection && <button type="button" onClick={() => { setLoading(true); setAttempt(x => x + 1); }}>Reintentar</button>}</div>}
    {outdated && <p role="alert" className={selectionStyles.cacheWarning}>
      Algunos datos no se pudieron actualizar desde HubSpot y tienen más de 24 horas de antigüedad.
    </p>}
    {initialStudentId && student && selection && !review && <section className={selectionStyles.panel}>
      <h2 ref={individualHeading} tabIndex={-1}>Asignar ruta a estudiante</h2>
      <p>Estudiante: <strong>{student.name?.trim() || "Nombre no disponible"}</strong></p>
      <p>Selecciona una ruta activa para revisar sus actividades antes de confirmar.</p>
      <RouteVersionSelector versions={versions} selectedVersionId={versionId} onSelect={setVersionId} disabled={busy} />
      <div className={selectionStyles.footer}>
        <Link href={`/shared/students/${encodeURIComponent(initialStudentId)}`}>Volver a la ficha</Link>
        <button className={selectionStyles.primaryButton} type="button" disabled={busy || !versions.some(version => version.versionId === versionId && version.isActive)}
          onClick={() => void beginReview()}>Revisar asignación</button>
      </div>
    </section>}
    {!initialStudentId && selection && candidates && !review && <BatchAssignment candidates={candidates.items.map(item => ({
      studentId: item.studentId, name: item.name, displayDetail: item.email, specialty: item.specialty,
      coordination: item.coordination, selected: selection.selectedStudentIds.includes(item.studentId),
    }))} totalCandidates={candidates.total} page={candidates.page} totalPages={candidates.totalPages} pagePending={busy} selectedStudents={selection.selectedStudentIds.map(studentId => ({ studentId,
      ...(selectedLabels[studentId] ?? { name: "Estudiante", status: "loading" as const }) }))}
      selectedCount={selection.selectedStudentIds.length} selectionId={selection.selectionId} routeVersions={versions}
      selectedVersionId={versionId} onVersionSelect={setVersionId}
      specialties={candidates.specialties.map(value => ({ id: value, name: value }))}
      coordinators={candidates.coordinations.map(option => ({ id: option.value, name: option.name }))}
      onFilter={applyFilter} onSelectionChange={changeSelection} onRetrySelectedNames={retrySelectedNames} onReview={() => void beginReview()}
      focusOnMount={returnFocus}
      initialFilter={filter} onPreviousPage={candidates.page > 1 ? () => void changePage(candidates.page - 1) : undefined}
      onNextPage={candidates.page < candidates.totalPages ? () => void changePage(candidates.page + 1) : undefined} />}
    {busy && <p role="status">Procesando…</p>}
    {!review && operation && <section aria-label="Resultado recuperado"><h2 ref={resultHeading} tabIndex={-1}>Resultado recuperado</h2>
      <p>{operation.status === "processing" ? "La operación sigue en proceso." : operation.status === "review_changed" ? "La ruta cambió; vuelve a revisarla." : "Operación terminada."}</p>
      <ul>{operation.items.map((item, index) => <li key={item.studentId}>
        <Link href={`/shared/students/${encodeURIComponent(item.studentId)}`}>{names.get(item.studentId) ?? `Negocio ${index + 1}`}</Link> · {outcome(item.code)}</li>)}</ul>
      {operation.status === "processing" && <button type="button" disabled={busy} onClick={() => void recover()}>Actualizar resultados</button>}
    </section>}
    {review && <div className={reviewStyles.reviewPage}>
      <div className={reviewStyles.pageIntro}>
      <h2 ref={reviewHeading} tabIndex={-1}>{initialStudentId ? "Revisión del estudiante" : "Revisión por negocio"}</h2>
      {review.businesses.length > 1 && <p>Al quitar una actividad, el cambio se aplica a todos los negocios compatibles de esta revisión.</p>}
      </div>
      {review.omissions.map((item, index) => <p className={reviewStyles.omission} key={item.studentId}>
        <Link href={`/shared/students/${encodeURIComponent(item.studentId)}`}>{item.studentName ?? names.get(item.studentId) ?? `Negocio omitido ${index + 1}`}</Link>: {outcome(item.code)}.</p>)}
      {review.businesses.map(item => <section className={reviewStyles.businessCard} key={`${review.previewId}-${item.studentId}`}>
        <header className={reviewStyles.businessHeader}><span>{initialStudentId ? "Estudiante" : "Estudiante / negocio"}</span><h3>{item.studentName}</h3></header>
        {!item.canAssign && <p className={reviewStyles.omission}>Este negocio se omitirá si el permiso sigue sin estar disponible al confirmar.</p>}
        <RouteReview initialReview={reviewFor(review, item)} onExclude={(_, activityId) => exclude(activityId, item.studentId)}
          onConfirm={async () => {}} onCancel={() => {}} showActions={false} disabled={busy || operation !== null || confirmationStarted} />
      </section>)}
      {!operation && <div className={reviewStyles.reviewFooter}>
        <button className={reviewStyles.secondaryButton} type="button" disabled={busy || confirmationStarted} onClick={() => { setReturnFocus(true); setReview(null); setExcluded([]); }}>Volver a selección</button>
        {operationId && <button className={reviewStyles.secondaryButton} type="button" disabled={busy} onClick={() => void recover()}>Recuperar resultados</button>}
        <button className={reviewStyles.primaryButton} ref={confirmButton} type="button" disabled={busy || reviewBlocked || !review.previewId || !!operationId} onClick={() => replacements.length ? setReplacementChoice(true) : void confirm(false)}>
          Confirmar asignación
        </button>
      </div>}
      {replacementChoice && <RouteReplacement businesses={replacements} busy={busy} individual={!!initialStudentId} onDecide={value => void confirm(value)}
        onCancel={() => { setReplacementChoice(false); confirmButton.current?.focus(); }} />}
      {operation && <dialog ref={resultDialog} className={reviewStyles.modalDialog} aria-labelledby="assignment-result-title" aria-modal="true"
        onCancel={event => { event.preventDefault(); if (!busy && operation.status !== "processing") { setReturnFocus(true); setReview(null); setOperation(null); setConfirmationStarted(false); } }}>
        <section className={reviewStyles.resultCard} aria-label="Resultados de la asignación"><h2 ref={resultHeading} tabIndex={-1} id="assignment-result-title">Resultados</h2>
        {error && <p role="alert" className={reviewStyles.error}>{error}</p>}
        {operation.status === "review_changed" && <p>La ruta cambió. Vuelve a revisarla antes de continuar.</p>}
        <ul>{operation.items.map(item => <li key={item.studentId}><Link href={`/shared/students/${encodeURIComponent(item.studentId)}`}>
          {names.get(item.studentId) ?? "Negocio seleccionado"}</Link> · {outcome(item.code)}</li>)}</ul>
        {operation.status === "processing" && <button className={reviewStyles.secondaryButton} type="button" disabled={busy} onClick={() => void recover()}>Recuperar resultados</button>}
        <button className={reviewStyles.primaryButton} type="button" disabled={busy || operation.status === "processing"} onClick={() => { setReturnFocus(true); setReview(null); setOperation(null); setConfirmationStarted(false); }}>Aceptar</button>
      </section></dialog>}
    </div>}
  </section>;
}
