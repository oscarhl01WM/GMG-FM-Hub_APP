"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getStudent, type StudentProfile } from "@/shared/utils/students-api/students-api";
import { ActivityResultForm } from "./activity-result-form";
import styles from "./activity-results.module.css";

export function ActivityResultScreen({ studentId, assignmentId, returnTo = "student" }: {
  studentId: string; assignmentId: string; returnTo?: "student" | "tracking";
}) {
  const [loaded, setLoaded] = useState<{ id: string; profile: StudentProfile | null } | null>(null);
  const current = loaded?.id === studentId ? loaded : null;
  const returnHref = returnTo === "tracking" ? "/shared/activity-tracking" : `/shared/students/${encodeURIComponent(studentId)}`;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getStudent(studentId, controller.signal).then(profile => {
      if (active) setLoaded({ id: studentId, profile: profile.id.toLowerCase() === studentId.toLowerCase() ? profile : null });
    }).catch(() => { if (active) setLoaded({ id: studentId, profile: null }); });
    return () => { active = false; controller.abort(); };
  }, [studentId]);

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
  </>;
}
