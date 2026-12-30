"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getStudent, type StudentProfile } from "@/shared/utils/students-api/students-api";
import { hasUncertainTrackingAssignment, resolveUncertainTrackingAssignment, subscribeTrackingView } from "@/app/shared/activity-tracking/activity-tracking-view-state";
import { ActivityResultForm } from "./activity-result-form";
import { getActivityResult } from "./activity-results-client";
import styles from "./activity-results.module.css";

export function ActivityResultScreen({ studentId, assignmentId, returnTo = "student" }: {
  studentId: string; assignmentId: string; returnTo?: "student" | "tracking";
}) {
  const [loaded, setLoaded] = useState<{ id: string; profile: StudentProfile | null } | null>(null);
  const needsReview = useSyncExternalStore(subscribeTrackingView,
    () => returnTo === "tracking" && hasUncertainTrackingAssignment(assignmentId), () => false);
  const key = JSON.stringify([studentId, assignmentId, returnTo]);
  const [review, setReview] = useState<{ key: string; phase: "checking" | "reviewed" | "error"; message?: string } | null>(null);
  const currentReview = review?.key === key ? review : null;
  const reviewRequest = useRef<AbortController | null>(null);
  const current = loaded?.id === studentId ? loaded : null;
  const returnHref = returnTo === "tracking" ? "/shared/activity-tracking" : `/shared/students/${encodeURIComponent(studentId)}`;

  useEffect(() => () => { reviewRequest.current?.abort(); reviewRequest.current = null; }, [assignmentId, studentId, returnTo]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getStudent(studentId, controller.signal).then(profile => {
      if (active) setLoaded({ id: studentId, profile: profile.id.toLowerCase() === studentId.toLowerCase() ? profile : null });
    }).catch(() => { if (active) setLoaded({ id: studentId, profile: null }); });
    return () => { active = false; controller.abort(); };
  }, [studentId]);

  async function confirmReview() {
    if (reviewRequest.current) return;
    const controller = new AbortController();
    reviewRequest.current = controller;
    setReview({ key, phase: "checking" });
    try {
      const detail = await getActivityResult(assignmentId, controller.signal);
      if (controller.signal.aborted) return;
      const terminal = ["not_requested", "confirmed", "already_present", "failed_not_applied", "cancelled"].includes(detail.syncStatus ?? "");
      if (detail.assignmentId.toLowerCase() !== assignmentId.toLowerCase() || detail.studentId.toLowerCase() !== studentId.toLowerCase() ||
          !detail.canEdit || detail.hasTemporarySendProtection !== false || !terminal || !resolveUncertainTrackingAssignment(assignmentId)) {
        setReview({ key, phase: "error", message: "No se puede habilitar esta actividad: verifica sus permisos y que no haya un envío pendiente o desconocido." });
        return;
      }
      setReview({ key, phase: "reviewed" });
    } catch {
      if (!controller.signal.aborted) setReview({ key, phase: "error", message: "No se pudo verificar la actividad. Inténtalo de nuevo." });
    } finally {
      if (reviewRequest.current === controller) reviewRequest.current = null;
    }
  }

  return <>
    <div className={styles.screenHeading}>
      <div><p className="eyebrow">Seguimiento individual</p><h1>Seguimiento de actividad</h1>
        <p className={styles.studentName}>Estudiante: {current ? current.profile?.name?.trim() || "No disponible" : "Cargando…"}</p>
      </div>
      <Link className={styles.closeLink} href={returnHref}>Cerrar y volver</Link>
    </div>
    {current?.profile?.dataStatus?.hubspotOutdated && <p role="alert" className={styles.profileWarning}>
      Algunos datos no se pudieron actualizar desde HubSpot y tienen más de 24 horas de antigüedad.
    </p>}
    <ActivityResultForm assignmentId={assignmentId} studentId={studentId} />
    {(needsReview || currentReview?.phase === "reviewed") && <section className={styles.uncertainReview} aria-label="Revisión de resultado sin confirmar">
      <p>El resultado de una edición anterior no se pudo confirmar. Revisa esta actividad y su historial antes de continuar.</p>
      {currentReview?.phase !== "reviewed" ? <>
        <p>Al confirmar tu revisión se comprobará si puedes seleccionarla de nuevo. Esto no confirma ni repite la operación anterior.</p>
        <button className="action-button" type="button" disabled={currentReview?.phase === "checking"} onClick={() => void confirmReview()}>
          {currentReview?.phase === "checking" ? "Verificando…" : "Ya revisé esta actividad"}
        </button>
        {currentReview?.phase === "error" && <p role="alert">{currentReview.message}</p>}
      </> : <p role="status">Revisión registrada. Al volver, podrás seleccionar esta actividad nuevamente si sigue siendo editable.</p>}
    </section>}
  </>;
}
