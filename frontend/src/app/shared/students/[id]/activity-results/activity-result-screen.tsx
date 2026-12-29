"use client";

import Link from "next/link";
import { ActivityResultForm } from "./activity-result-form";
import styles from "./activity-results.module.css";

export function ActivityResultScreen({ studentId, assignmentId }: { studentId: string; assignmentId: string }) {
  const profileHref = `/shared/students/${encodeURIComponent(studentId)}`;

  return <>
    <div className={styles.screenHeading}>
      <div><p className="eyebrow">Seguimiento individual</p><h1>Seguimiento de actividad</h1></div>
      <Link className={styles.closeLink} href={profileHref}>Cerrar y volver a la ficha</Link>
    </div>
    <ActivityResultForm assignmentId={assignmentId} studentId={studentId} />
  </>;
}
