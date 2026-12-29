"use client";

import { useId, useState } from "react";
import { RouteUnitList, type ReviewRequirement } from "./route-unit-list";
import styles from "./route-review.module.css";

export type ReviewActivity = {
  unitId: string;
  activityId: string;
  name: string;
  typeName: string;
  catalogDate?: string | null;
  presentationLabel?: string | null;
  wasAssigned?: boolean;
  disposition: "create" | "reuse" | "excluded" | "pending";
};

export type { ReviewRequirement } from "./route-unit-list";

export type RouteReviewData = {
  previewId: string;
  routeName: string;
  versionNumber: number;
  activities: readonly ReviewActivity[];
  requirements: readonly ReviewRequirement[];
  excludedActivities?: readonly { activityId: string; name: string; typeName: string; presentationLabel?: string | null; wasAssigned: boolean }[];
};

type Props = {
  initialReview: RouteReviewData;
  onExclude: (previewId: string, activityId: string) => Promise<RouteReviewData>;
  onConfirm: (previewId: string) => Promise<void>;
  onCancel: () => void;
  showActions?: boolean;
  disabled?: boolean;
};

/** Presentación aislada: los cambios se calculan de nuevo en la fuente de revisión. */
export function RouteReview({ initialReview, onExclude, onConfirm, onCancel, showActions = true, disabled = false }: Props) {
  const headingId = useId();
  const [review, setReview] = useState(initialReview);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState<"review" | "confirmation" | null>(null);

  async function exclude(activityId: string) {
    setBusy(true);
    setError("");
    try {
      const updated = await onExclude(review.previewId, activityId);
      setReview(updated);
      setBlocked(null);
    } catch {
      setBlocked("review");
      setError("No se pudo actualizar la revisión. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await onConfirm(review.previewId);
    } catch {
      setBlocked("confirmation");
      setError("No se pudo confirmar la asignación. Revisa el estado antes de volver a intentar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={headingId} className={styles.review}>
      <div className={styles.reviewIntro}>
        <div><h2 id={headingId}>Revisar asignación</h2>
          <p className={styles.routeLabel}>{review.routeName} · Versión {review.versionNumber}</p></div>
        <p>Revisa las actividades y quita las que no deseas asignar. Sus unidades quedarán pendientes.</p>
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {busy && <p role="status">Procesando la revisión…</p>}
      <h3 className={styles.sectionTitle}>Actividades concretas</h3>
      {review.activities.length === 0 ? <p className={styles.emptyState}>Esta ruta no tiene actividades concretas.</p> : (
        <ul className={styles.list}>
          {review.activities.map((activity) => {
            const label = [activity.name, activity.typeName, activity.presentationLabel].filter(Boolean).join(" — ");
            return (
              <li key={activity.unitId} aria-label={label} className={`${styles.item} ${styles.previewItem}`}>
                <div>
                  <strong>{activity.name}</strong>
                  <p className={styles.itemDetail}>{activity.typeName}</p>
                  {activity.presentationLabel && <p>{activity.presentationLabel}</p>}
                  {activity.presentationLabel && !activity.catalogDate && <p>Sin más detalles disponibles en el catálogo.</p>}
                  <p className={`${styles.status} ${activity.disposition === "excluded" || activity.disposition === "pending" ? styles.statusPending : styles.statusReady}`}>{activity.disposition === "reuse" ? "Ya asignada al negocio" : activity.disposition === "create" ? "Se asignará" : "Pendiente"}</p>
                  {activity.disposition === "excluded" && activity.wasAssigned && <p>La actividad sigue asignada al negocio y conserva sus resultados.</p>}
                </div>
                {activity.disposition !== "excluded" && (
                  <button className={styles.removeButton} type="button" disabled={disabled || busy || blocked === "confirmation"} onClick={() => void exclude(activity.activityId)} aria-label={`Quitar ${label}`}>
                    Quitar
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <h3 className={styles.sectionTitle}>Espacios reservados</h3>
      <RouteUnitList units={review.requirements} disabled={disabled || busy || blocked === "confirmation"} onExclude={(id) => void exclude(id)} />
      {!!review.excludedActivities?.length && <>
        <h3 className={styles.sectionTitle}>Actividades excluidas</h3>
        <ul className={styles.list}>{review.excludedActivities.map((activity) => <li key={activity.activityId} className={`${styles.item} ${styles.previewItem}`}>
          <div><strong>{activity.name}</strong><p>{activity.typeName}{activity.presentationLabel ? ` · ${activity.presentationLabel}` : ""}</p>
            {activity.wasAssigned && <p>La actividad sigue asignada al negocio y conserva sus resultados.</p>}
          </div>
        </li>)}</ul>
      </>}
      {showActions && <div className={styles.actions}>
        <button className={styles.secondaryButton} type="button" disabled={busy} onClick={onCancel}>Cancelar</button>
        <button className={styles.primaryButton} type="button" disabled={busy || blocked !== null} onClick={() => void confirm()}>Confirmar asignación</button>
      </div>}
    </section>
  );
}
