"use client";

import { useEffect, useState } from "react";
import { displayStudentValue, getStudent, type StudentProfile as Student } from "@/shared/utils/students-api/students-api";
import styles from "./student-profile.module.css";
import { ActivityResultsPanel } from "./activity-results/activity-results-panel";
import Link from "next/link";
import { takeAssignmentNotice } from "../../route-assignments/assignment-notice";
import { StudentActivityAssignments } from "./student-activity-assignments";

function initials(name: string | null): string {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  return parts.slice(0, 2).map(part => part[0]?.toLocaleUpperCase("es")).join("") || "ES";
}

export function StudentProfile({ id }: { id: string }) {
  const [result, setResult] = useState<{ id: string; student: Student | null; error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [assignmentsRevision, setAssignmentsRevision] = useState(0);
  const [assignedRoute, setAssignedRoute] = useState<{ id: string; name: string } | null>(null);
  const student = result?.id === id ? result.student : null;
  const error = result?.id === id ? result.error : "";
  const routeNotice = assignedRoute?.id === id ? assignedRoute.name : "";

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void getStudent(id, controller.signal).then(value => {
      if (active) {
        setResult({ id, student: value, error: "" });
        setAssignedRoute({ id, name: takeAssignmentNotice(id) });
      }
    })
      .catch((reason: unknown) => { if (active) setResult({ id, student: null, error: reason instanceof Error ? reason.message : "No fue posible consultar al estudiante." }); });
    return () => { active = false; controller.abort(); };
  }, [id, attempt]);

  return <section className={`panel ${styles.profile}`} aria-label="Ficha del estudiante">
      {routeNotice && <div className={styles.successToast} role="status" aria-atomic="true">
        <span>Ruta {routeNotice} asignada</span>
        <button type="button" aria-label="Cerrar aviso" onClick={() => setAssignedRoute(null)}>×</button>
      </div>}
      {!student && !error && <p role="status">Cargando ficha…</p>}
      {error && <div role="alert" className={styles.error}>
        <p>{error}</p>
        <button className="action-button" type="button" onClick={() => { setResult(null); setAttempt(value => value + 1); }}>Reintentar</button>
      </div>}
      {student && <>
        {student.dataStatus?.hubspotOutdated && <div role="alert" className={styles.warning}>
          Algunos datos no se pudieron actualizar desde HubSpot y tienen más de 24 horas de antigüedad.
        </div>}
        <header className={styles.summary}>
          <div className={styles.identity}>
            <div className={styles.avatar} aria-hidden="true">{initials(student.name)}</div>
            <h1>{displayStudentValue(student.name)}</h1>
          </div>
        </header>
        <dl className={styles.details}>
          <div><dt>Coordinación</dt><dd>{displayStudentValue(student.coordination)}</dd></div>
          <div><dt>Cédula</dt><dd>{displayStudentValue(student.identification)}</dd></div>
          <div><dt>Especialidad</dt><dd>{displayStudentValue(student.specialty)}</dd></div>
          <div><dt>Correo</dt><dd>{displayStudentValue(student.email)}</dd></div>
          <div><dt>Teléfono</dt><dd>{displayStudentValue(student.phone)}</dd></div>
        </dl>
        <Link className={`action-button ${styles.assignRoute}`} href={`/shared/students/${encodeURIComponent(id)}/assign-route`}>Asignar ruta</Link>
        <StudentActivityAssignments studentId={id} studentName={displayStudentValue(student.name)}
          businessDataOutdated={student.dataStatus?.hubspotOutdated} onAssignmentsChanged={() => setAssignmentsRevision(value => value + 1)} />
        <ActivityResultsPanel key={`${id}:${assignmentsRevision}`} studentId={id} />
      </>}
    </section>;
}
