import type { ActivityReview } from "./activity-assignments-client";
import { failureLabel, relationLabel } from "./activity-assignment-notice";
import styles from "./activity-assignments.module.css";

export function ActivityAssignmentReview({ review }: { review: ActivityReview }) {
  const activities = new Map(review.activities.map(x => [x.activityId, x]));
  return <section className={styles.panel} aria-label="Revisión de actividades">
    <h2>Revisión de actividades</h2>
    <p>Las concretas pendientes tienen prioridad. Los espacios restantes siguen el orden seleccionado; las complementarias no aportan avance a la ruta.</p>
    {review.cacheNotice?.staleAfterFailure && <p className={styles.notice}>Se usan los últimos datos disponibles de la caché. Los permisos se comprobarán de nuevo al guardar.</p>}
    {review.businesses.map((business, index) => <section className={styles.business} key={business.studentId}>
      <h3>{business.displayName ?? `Negocio seleccionado ${index + 1}`}</h3>
      {!business.eligible ? <p>{failureLabel(business.code)}</p> : <>
        <p>{business.currentRoute ? `Ruta: ${business.currentRoute.name}` : "Sin ruta asignada"}</p>
        <ol className={styles.ordered}>{business.activities.map(item => {
          const activity = activities.get(item.activityId);
          return <li key={item.activityId}><strong>{activity?.name ?? "Actividad seleccionada"}</strong> · {activity?.typeName}
            {activity?.presentationLabel && ` · ${activity.presentationLabel}`}
            <p>{item.disposition === "already_assigned" ? "Ya asignada: se conserva su identidad, configuración y vínculo actual." : "Se creará una asignación nueva."}</p>
            <span className={styles.tag}>{relationLabel(item.relation)}</span>
            {item.unit && <span>Unidad {item.unit.kind === "activity" ? "concreta" : "reservada"}: {item.unit.name}</span>}
          </li>;
        })}</ol>
      </>}
    </section>)}
  </section>;
}
