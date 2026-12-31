import Link from "next/link";
import type { ActivityBatchConfirmation, ActivityReview } from "./activity-assignments-client";
import { failureLabel, relationLabel } from "./activity-assignment-notice";
import styles from "./activity-assignments.module.css";

export function ActivityAssignmentResults({ result, review }: { result: ActivityBatchConfirmation; review?: ActivityReview | null }) {
  return <section className={styles.panel} aria-label="Resultados de asignación">
    <h2>Resultado del intento</h2><p>{result.message}</p>
    {result.stopped && <div className={styles.notice}><p>{failureLabel(result.stopCode)}</p>
      <p>Los negocios no procesados no se consideran confirmados. Consulta las fichas y realiza una selección y revisión nuevas.</p></div>}
    {result.items.map((item, index) => <section className={styles.business} key={item.studentId}>
      <h3>{review?.businesses.find(x => x.studentId === item.studentId)?.displayName ?? `Negocio seleccionado ${index + 1}`}</h3>
      <p>{item.message}</p>
      {(item.status === "failed" || item.status === "skipped") && <p>{failureLabel(item.code)}</p>}
      <ul className={styles.list}>{item.activities.map(effect => <li key={effect.assignmentId}>
        <strong>{review?.activities.find(x => x.activityId === effect.activityId)?.name ?? "Actividad seleccionada"}</strong>
        <p>{effect.effect === "created" ? "Asignada" : "Ya asignada; conservada sin cambios"} · <span>{relationLabel(effect.relation)}</span></p>
      </li>)}</ul>
      <Link href={`/shared/students/${encodeURIComponent(item.studentId)}`}>Consultar ficha</Link>
    </section>)}
    <p>Este resultado solo permanece en esta pantalla. Las asignaciones guardadas y su historial están en las fichas.</p>
  </section>;
}
