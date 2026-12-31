"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActivitySelector } from "./activity-selector";
import { OrderedActivitySelection } from "./ordered-activity-selection";
import { ActivityAssignmentReview } from "./activity-assignment-review";
import { ActivityAssignmentResults } from "./activity-assignment-results";
import { ActivityAssignmentGroup } from "./activity-assignment-group";
import { assignmentErrorMessage, entryGuidance } from "./activity-assignment-notice";
import { confirmActivities, confirmActivityBatch, getActivityAssignments, reviewActivities, type ActivityBatchConfirmation, type ActivityReview, type CatalogActivity } from "./activity-assignments-client";
import styles from "./activity-assignments.module.css";

/** Selección, revisión y resultado viven exclusivamente durante el montaje actual. */
export function ActivityAssignmentScreen({ studentId }: { studentId?: string }) {
  const [selected, setSelected] = useState<CatalogActivity[]>([]);
  const [review, setReview] = useState<ActivityReview | null>(null);
  const [lastReview, setLastReview] = useState<ActivityReview | null>(null);
  const [result, setResult] = useState<ActivityBatchConfirmation | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [access, setAccess] = useState<{ studentId: string; allowed: boolean; error: boolean } | null>(null);
  const [studentIds, setStudentIds] = useState<string[]>([]); const [groupReady, setGroupReady] = useState(false);
  const [groupKey, setGroupKey] = useState(0); const [names, setNames] = useState<ReadonlyMap<string, string>>(new Map());
  const sending = useRef(false); const summary = useRef<HTMLDivElement>(null); const container = useRef<HTMLDivElement>(null);
  const allowed = studentId ? access?.studentId === studentId && access.allowed : true;
  const canReview = allowed && (studentId ? true : groupReady);
  useEffect(() => {
    if (!studentId) return;
    let active = true;
    void getActivityAssignments(studentId).then(value => { if (active) setAccess({ studentId, allowed: value.canAssignActivities === true, error: false }); })
      .catch(() => { if (active) setAccess({ studentId, allowed: false, error: true }); });
    return () => { active = false; };
  }, [studentId]);
  useEffect(() => { if (notice || review || result) summary.current?.focus(); }, [notice, review, result]);

  function change(next: CatalogActivity[]) {
    if (sending.current) return;
    setSelected(next); setReview(null); setResult(null); setNotice(""); setRefreshFailed(false);
  }
  function cancel() {
    if (sending.current) return;
    change([]); setStudentIds([]); setGroupKey(value => value + 1); setGroupReady(false);
    container.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
  }
  function changeStudents(ids: string[]) {
    if (sending.current) return;
    setStudentIds(ids); setReview(null); setResult(null); setNotice("");
  }
  async function calculateReview() {
    if (!canReview || !selected.length || sending.current) return;
    sending.current = true; setBusy(true); setNotice(""); setResult(null);
    try { const value = await reviewActivities(studentId ? [studentId] : studentIds, selected.map(x => x.activityId), studentId);
      setReview({ ...value, businesses: value.businesses.map(business => ({ ...business,
        displayName: business.eligible ? business.displayName ?? names.get(business.studentId) ?? null : null })) }); }
    catch (error) { setReview(null); setNotice(assignmentErrorMessage(error)); }
    finally { sending.current = false; setBusy(false); }
  }
  async function refresh() {
    if (!studentId || sending.current) return;
    sending.current = true; setBusy(true);
    try { const data = await getActivityAssignments(studentId); setAccess({ studentId, allowed: data.canAssignActivities === true, error: false }); setRefreshFailed(false); }
    catch { setRefreshFailed(true); }
    finally { sending.current = false; setBusy(false); }
  }
  async function confirm() {
    if (!review || !allowed || sending.current) return;
    const businesses = review.businesses.filter(x => x.eligible && x.reviewVersion);
    const business = businesses.find(x => x.studentId === studentId);
    if (!businesses.length || (studentId && !business)) return;
    sending.current = true; setBusy(true); setNotice(""); setLastReview(review);
    try {
      const activities = review.activities.map(x => ({ activityId: x.activityId, expectedCatalogVersion: x.catalogVersion }));
      const outcome = studentId ? { items: [await confirmActivities(studentId, { activities, expectedReviewVersion: business!.reviewVersion! })],
        stopped: false, stopCode: null, message: "Consulta el detalle de este negocio." } : await confirmActivityBatch({ activities,
          businesses: businesses.map(x => ({ studentId: x.studentId, expectedReviewVersion: x.reviewVersion! })) });
      setResult(outcome); setReview(null);
      if (studentId) try { const data = await getActivityAssignments(studentId); setAccess({ studentId, allowed: data.canAssignActivities === true, error: false }); }
      catch { setRefreshFailed(true); }
    } catch (error) { setReview(null); setNotice(assignmentErrorMessage(error)); }
    finally { sending.current = false; setBusy(false); }
  }
  return <div className={styles.screen} ref={container}>
    <p className={styles.guidance}>{entryGuidance}</p>
    {!studentId && <ActivityAssignmentGroup key={groupKey} selectedIds={studentIds} onChange={changeStudents} disabled={busy}
      onValidityChange={setGroupReady} onNamesChange={setNames} />}
    {studentId && <Link href={`/shared/students/${encodeURIComponent(studentId)}`}>Consultar actividades y volver a la ficha</Link>}
    {studentId && !access && <p role="status">Comprobando permiso para añadir actividades…</p>}
    {access && !allowed && <p role="alert">{access.error ? "No fue posible consultar el permiso para añadir actividades." : "No tienes permiso para añadir actividades a este negocio."}</p>}
    <ActivitySelector selected={selected} onChange={change} disabled={busy || !allowed} />
    <OrderedActivitySelection activities={selected} onChange={change} disabled={busy} />
    <div className={styles.actions}>
      <button className={styles.primary} type="button" disabled={busy || !canReview || !selected.length} onClick={() => void calculateReview()}>Revisar actividades</button>
      <button className={styles.button} type="button" disabled={busy} onClick={cancel}>Cancelar selección</button>
    </div>
    <div className={styles.summary} ref={summary} tabIndex={-1}>
      {busy && <p role="status">Procesando solicitud…</p>}
      {notice && <p role="alert" className={styles.notice}>{notice}</p>}
      {review && <><ActivityAssignmentReview review={review} />
        <button className={styles.primary} type="button" disabled={busy || !allowed || !review.businesses.some(x => x.eligible)} onClick={() => void confirm()}>Confirmar actividades</button></>}
      {result && <ActivityAssignmentResults result={result} review={lastReview} />}
      {refreshFailed && <div role="alert" className={styles.notice}><p>Asignación guardada; no fue posible actualizar la vista.</p>
        <button className={styles.button} type="button" disabled={busy} onClick={() => void refresh()}>Actualizar ficha</button></div>}
    </div>
  </div>;
}
