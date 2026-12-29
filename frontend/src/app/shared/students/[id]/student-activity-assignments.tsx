"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudentRoute, type StudentRoute } from "../../route-assignments/route-assignments-client";
import { ManualRouteLinkConnected } from "../../route-assignments/manual-route-link-connected";
import { retireActivity } from "./activity-retirement-client";
import { ActivityRetirementWithResult } from "./activity-retirement-with-result";
import styles from "./student-activity-assignments.module.css";

type Assignment = {
  assignmentId: string;
  activityName: string;
  typeName?: string | null;
  isActive: boolean;
  canRetire: boolean;
  unitName: string | null;
  assignedAtUtc: string | null;
  assignedBy?: string | null;
  retiredBy?: string | null;
  retiredAtUtc: string | null;
  retirementReason: string | null;
  previousRouteAssignmentId: string | null;
  previousUnitId: string | null;
  previousUnitKind: string | null;
  previousUnitName: string | null;
};
type RouteHistory = { routeAssignmentId: string; routeName: string; assignedAtUtc: string; assignedBy?: string | null };
type AssignmentData = { actorId: string; assignments: Assignment[]; routeAssignments: RouteHistory[];
  currentRoute: { routeAssignmentId: string; version: string } | null };
type LoadResult = { studentId: string; assignments: AssignmentData | null; route: StudentRoute | null; routeError: boolean };
type HistoryEvent = { id: string; kind: "route" | "assigned" | "retired"; name: string; date: string | null;
  actor?: string | null; assignment?: Assignment };

const dateFormatter = new Intl.DateTimeFormat("es-CR", { timeZone: "America/Costa_Rica",
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function dateLabel(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : dateFormatter.format(date);
}

async function getAssignments(studentId: string): Promise<AssignmentData> {
  const response = await apiRequest(`/api/v1/students/${encodeURIComponent(studentId)}/activity-assignments`);
  if (!response.ok) throw new Error("No disponible");
  const value = await response.json() as AssignmentData;
  if (typeof value.actorId !== "string" || !value.actorId.trim() || !Array.isArray(value.assignments) ||
      !Array.isArray(value.routeAssignments) || value.currentRoute === undefined) throw new Error("Respuesta inválida");
  return value;
}

/** Consolida la ruta y las asignaciones por identidad sin cambiar el cálculo de avance. */
export function StudentActivityAssignments({ studentId, studentName, businessDataOutdated, onAssignmentsChanged }: {
  studentId: string; studentName: string; businessDataOutdated?: boolean; onAssignmentsChanged?: () => void;
}) {
  const [result, setResult] = useState<LoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<"activities" | "history">("activities");
  const [notice, setNotice] = useState("");
  const activitiesTab = useRef<HTMLButtonElement>(null);
  const historyTab = useRef<HTMLButtonElement>(null);
  const id = useId();
  const reload = useCallback(() => { setAttempt(value => value + 1); onAssignmentsChanged?.(); }, [onAssignmentsChanged]);
  const current = result?.studentId === studentId ? result : null;

  useEffect(() => {
    let active = true;
    void Promise.allSettled([getAssignments(studentId), getStudentRoute(studentId)]).then(([assignments, route]) => {
      if (active) setResult({ studentId, assignments: assignments.status === "fulfilled" ? assignments.value : null,
        route: route.status === "fulfilled" ? route.value : null, routeError: route.status === "rejected" });
    });
    return () => { active = false; };
  }, [studentId, attempt]);

  function changeTab(next: "activities" | "history", focus = false) {
    setTab(next);
    if (focus) (next === "activities" ? activitiesTab : historyTab).current?.focus();
  }

  function handleTabs(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault(); changeTab(tab === "activities" ? "history" : "activities", true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault(); changeTab(event.key === "Home" ? "activities" : "history", true);
    }
  }

  const assignments = current?.assignments?.assignments ?? [];
  const nameCounts = new Map<string, number>();
  for (const item of assignments) {
    const name = item.activityName.trim().toLocaleLowerCase("es-CR");
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
  }
  const referenceFor = (item: Assignment) => (nameCounts.get(item.activityName.trim().toLocaleLowerCase("es-CR")) ?? 0) > 1
    ? item.assignmentId : null;
  const actorId = current?.assignments?.actorId ?? "";
  const activeAssignments = assignments.filter(item => item.isActive);
  const byId = new Map(activeAssignments.map(item => [item.assignmentId, item]));
  const route = current?.route ?? null;
  const routeRevision = current?.assignments?.currentRoute;
  const inconsistent = !current?.routeError && (!!route !== !!routeRevision || (!!route && !!routeRevision &&
    (route.routeAssignmentId !== routeRevision.routeAssignmentId || route.version !== routeRevision.version || route.units.some(unit =>
      (!!unit.linkedActivityName !== !!unit.linkedActivityAssignmentId) ||
      (!!unit.linkedActivityAssignmentId && !byId.has(unit.linkedActivityAssignmentId))))));
  const linkedIds = new Set(route?.units.flatMap(unit => unit.linkedActivityAssignmentId ? [unit.linkedActivityAssignmentId] : []) ?? []);
  const retiredConcrete = new Set(assignments.filter(item => !item.isActive && item.previousUnitKind === "activity" &&
    item.previousRouteAssignmentId === route?.routeAssignmentId && item.previousUnitId).map(item => item.previousUnitId));
  const visibleUnits = route?.units.filter(unit => unit.isReserved || unit.linkedActivityAssignmentId ||
    unit.isExplicitlyExcluded || !retiredConcrete.has(unit.unitId)) ?? [];
  const additional = activeAssignments.filter(item => !linkedIds.has(item.assignmentId));
  const events: HistoryEvent[] = [
    ...(current?.assignments?.routeAssignments ?? []).map(item => ({ id: `route-${item.routeAssignmentId}`,
      kind: "route" as const, name: item.routeName, date: item.assignedAtUtc, actor: item.assignedBy })),
    ...assignments.flatMap(item => [
      { id: `assigned-${item.assignmentId}`, kind: "assigned" as const, name: item.activityName, date: item.assignedAtUtc, actor: item.assignedBy, assignment: item },
      ...(!item.isActive ? [{ id: `retired-${item.assignmentId}`, kind: "retired" as const,
        name: item.activityName, date: item.retiredAtUtc, actor: item.retiredBy, assignment: item }] : []),
    ]),
  ].sort((a, b) => (Date.parse(b.date ?? "") || 0) - (Date.parse(a.date ?? "") || 0));

  function retirement(item: Assignment, unitName?: string | null, unitWillRemainPending = true) {
    return <ActivityRetirementWithResult key={`${actorId}:${item.assignmentId}`} studentId={studentId} actorId={actorId} assignmentId={item.assignmentId}
      activityName={item.activityName} activityTypeName={item.typeName} assignmentReference={referenceFor(item)}
      businessName={studentName} isActiveAssignment={item.isActive}
      isActiveBusiness={item.canRetire} canRetire={item.canRetire} businessDataOutdated={businessDataOutdated}
      unitName={unitName} unitWillRemainPending={unitWillRemainPending}
      onRetire={retireActivity} onRetired={() => { setNotice("Actividad retirada. Su historial se conserva."); reload(); }} />;
  }

  return <section className={styles.section} aria-label="Actividades e historial">
    <div className={styles.tabs} role="tablist" aria-label="Actividades e historial">
      <button ref={activitiesTab} id={`${id}-activities`} role="tab" type="button" aria-selected={tab === "activities"}
        aria-controls={`${id}-activities-panel`} tabIndex={tab === "activities" ? 0 : -1} onKeyDown={handleTabs}
        onClick={() => changeTab("activities")}>Actividades</button>
      <button ref={historyTab} id={`${id}-history`} role="tab" type="button" aria-selected={tab === "history"}
        aria-controls={`${id}-history-panel`} tabIndex={tab === "history" ? 0 : -1} onKeyDown={handleTabs}
        onClick={() => changeTab("history")}>Historial</button>
    </div>
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {!current && <p role="status">Consultando actividades…</p>}
    {current && !current.assignments && <div role="alert" className={styles.error}><p>No fue posible consultar las actividades y su historial.</p>
      <button type="button" onClick={reload}>Reintentar</button></div>}
    {current?.assignments && <>
      <div role="tabpanel" id={`${id}-activities-panel`} aria-labelledby={`${id}-activities`} hidden={tab !== "activities"}>
        <h2>Actividades</h2>
        {current.routeError || inconsistent ? <div role="alert" className={styles.error}>
          <p>{inconsistent ? "Las actividades o la ruta cambiaron. Actualiza la información." : "No fue posible consultar la ruta."}</p>
          <button type="button" onClick={reload}>Actualizar</button>
        </div> : <>
          {route && <p className={styles.routeName}>Ruta: <strong>{route.name}</strong></p>}
          {!route && <p className={styles.routeName}>Sin ruta asignada</p>}
          {visibleUnits.length === 0 && additional.length === 0 ? <p>No hay actividades vigentes.</p> :
            <ul className={styles.list}>
              {visibleUnits.map(unit => {
                const item = unit.linkedActivityAssignmentId ? byId.get(unit.linkedActivityAssignmentId) : undefined;
                if (!item && route?.canEdit) return <li key={unit.unitId}>
                  <ManualRouteLinkConnected routeAssignmentId={route.routeAssignmentId} unitId={unit.unitId}
                    unitName={unit.name} linkedActivityName={null} expectedVersion={route.version} isReserved={unit.isReserved} onChanged={reload} />
                </li>;
                return <li key={unit.unitId} className={styles.item}>
                  <div className={styles.identity}><div className={styles.titleLine}><h3>{unit.name}</h3>
                    <span className={`${styles.badge} ${item ? styles.assigned : styles.pending}`}>{item ? "Asignada" : "Pendiente"}</span></div>
                    {item && item.activityName !== unit.name && <p>Actividad: {item.activityName}</p>}
                    {item && <p>Tipo: {item.typeName || "No disponible"}</p>}
                    {item && referenceFor(item) && <p>Referencia de asignación: {referenceFor(item)}</p>}
                  </div>
                  {item && retirement(item, unit.name, !!unit.isReserved)}
                </li>;
              })}
              {additional.map(item => <li key={item.assignmentId} className={styles.item}>
                <div className={styles.identity}><div className={styles.titleLine}><h3>{item.activityName}</h3>
                  <span className={`${styles.badge} ${styles.assigned}`}>Asignada</span></div>
                  <p>Tipo: {item.typeName || "No disponible"}</p>
                  {referenceFor(item) && <p>Referencia de asignación: {referenceFor(item)}</p>}
                  {route && <p>Sin vínculo con la ruta</p>}</div>
                {retirement(item)}
              </li>)}
            </ul>}
        </>}
      </div>
      <div role="tabpanel" id={`${id}-history-panel`} aria-labelledby={`${id}-history`} hidden={tab !== "history"}>
        <h2>Historial</h2>
        {events.length === 0 ? <p>Aún no hay asignaciones registradas.</p> : <ol className={styles.history}>
          {events.map(event => <li key={event.id} className={styles.historyItem}>
            <div className={styles.historyHeader}><span className={styles.eventType}>{event.kind === "route" ? "Ruta asignada"
              : event.kind === "assigned" ? "Actividad asignada" : "Actividad retirada"}</span>
              {dateLabel(event.date) ? <time dateTime={event.date!}>{dateLabel(event.date)}</time> : <span>Fecha no disponible</span>}</div>
            <h3>{event.name}</h3>
            {event.assignment && <p>Tipo: {event.assignment.typeName || "No disponible"}</p>}
            {event.assignment && referenceFor(event.assignment) && <p>Referencia de asignación: {referenceFor(event.assignment)}</p>}
            {event.actor && <p>Registrado por: {event.actor}</p>}
            {event.kind === "retired" && event.assignment?.retirementReason && <p>Motivo: <span>{event.assignment.retirementReason}</span></p>}
            {event.kind === "retired" && !event.assignment?.retirementReason && event.date && <p>Motivo: No indicado</p>}
            {event.kind === "retired" && !event.date && <p>Los detalles del retiro no están disponibles.</p>}
            {event.kind === "retired" && event.assignment?.previousUnitName && <p>Unidad anterior: {event.assignment.previousUnitName}</p>}
            {event.kind === "retired" && event.assignment && retirement(event.assignment)}
          </li>)}
        </ol>}
      </div>
    </>}
  </section>;
}
