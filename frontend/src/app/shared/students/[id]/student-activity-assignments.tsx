"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudentRoute, type StudentRoute } from "../../route-assignments/route-assignments-client";
import { ManualRouteLinkConnected } from "../../route-assignments/manual-route-link-connected";
import { retireActivity } from "./activity-retirement-client";
import { ActivityRetirementWithResult } from "./activity-retirement-with-result";
import Link from "next/link";
import { getAssignments as getResultSummaries, type ActivityAssignment } from "./activity-results/activity-results-client";
import { StudentHistory } from "./student-history";
import { containsSearch } from "@/shared/utils/text-search/text-search";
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
type SummaryResult = { studentId: string; attempt: number; items: ActivityAssignment[] | null };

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
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<"activities" | "history">("activities");
  const [notice, setNotice] = useState("");
  const [searchState, setSearchState] = useState({ studentId, text: "" });
  const activitiesTab = useRef<HTMLButtonElement>(null);
  const historyTab = useRef<HTMLButtonElement>(null);
  const id = useId();
  const reload = useCallback(() => { setAttempt(value => value + 1); onAssignmentsChanged?.(); }, [onAssignmentsChanged]);
  const current = result?.studentId === studentId ? result : null;
  const activitySearch = searchState.studentId === studentId ? searchState.text : "";

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void Promise.allSettled([getAssignments(studentId), getStudentRoute(studentId)]).then(([assignments, route]) => {
      if (active) setResult({ studentId, assignments: assignments.status === "fulfilled" ? assignments.value : null,
        route: route.status === "fulfilled" ? route.value : null, routeError: route.status === "rejected" });
    });
    async function loadSummaries() {
      const items: ActivityAssignment[] = [];
      let offset = 0;
      while (true) {
        const page = await getResultSummaries(studentId, offset, 50, controller.signal);
        items.push(...page.items);
        if (!page.hasMore) return items;
        if (page.items.length === 0) throw new Error("Página de actividades inválida");
        offset += page.items.length;
      }
    }
    void loadSummaries().then(items => { if (active) setSummary({ studentId, attempt, items }); })
      .catch(() => { if (active) setSummary({ studentId, attempt, items: null }); });
    return () => { active = false; controller.abort(); };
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
  const currentSummary = summary?.studentId === studentId && summary.attempt === attempt ? summary : null;
  const summaries = new Map(currentSummary?.items?.map(item => [item.assignmentId, item]) ?? []);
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
  const filteredUnits = visibleUnits.filter(unit => {
    const item = unit.linkedActivityAssignmentId ? byId.get(unit.linkedActivityAssignmentId) : undefined;
    return containsSearch(unit.name, activitySearch) || (item && containsSearch(item.activityName, activitySearch));
  });
  const filteredAdditional = additional.filter(item => containsSearch(item.activityName, activitySearch));

  function retirement(item: Assignment, unitName?: string | null, unitWillRemainPending = true) {
    return <ActivityRetirementWithResult key={`${actorId}:${item.assignmentId}`} studentId={studentId} actorId={actorId} assignmentId={item.assignmentId}
      activityName={item.activityName} activityTypeName={item.typeName} assignmentReference={referenceFor(item)}
      businessName={studentName} isActiveAssignment={item.isActive}
      isActiveBusiness={item.canRetire} canRetire={item.canRetire} businessDataOutdated={businessDataOutdated}
      unitName={unitName} unitWillRemainPending={unitWillRemainPending}
      onRetire={retireActivity} onRetired={() => { setNotice("Actividad retirada. Su historial se conserva."); reload(); }} />;
  }

  function activityTitle(item: Assignment) {
    return <h3><Link className={styles.cardLink} href={`/shared/students/${encodeURIComponent(studentId)}/activity-results/${encodeURIComponent(item.assignmentId)}`}>{item.activityName}</Link></h3>;
  }

  function activityBadge(item: Assignment) {
    const value = summaries.get(item.assignmentId);
    const states = {
      pending: { label: "Pendiente", style: styles.pending },
      in_progress: { label: "En progreso", style: styles.inProgress },
      approved: { label: "Aprobada", style: styles.approved },
      failed: { label: "Reprobada", style: styles.failed },
    };
    const state = value?.activityState ? states[value.activityState] : null;
    return <span className={`${styles.badge} ${state?.style ?? styles.pending}`}>
      {!currentSummary ? "Consultando…" : state?.label ?? "No disponible"}
    </span>;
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
        {currentSummary && currentSummary.items === null && <div role="alert" className={styles.error}>
          <p>No fue posible consultar el estado de seguimiento.</p><button type="button" onClick={reload}>Reintentar</button>
        </div>}
        {current.routeError || inconsistent ? <div role="alert" className={styles.error}>
          <p>{inconsistent ? "Las actividades o la ruta cambiaron. Actualiza la información." : "No fue posible consultar la ruta."}</p>
          <button type="button" onClick={reload}>Actualizar</button>
        </div> : <>
          <label className={styles.activitySearch}>Buscar actividades
            <input type="search" value={activitySearch} placeholder="Buscar por nombre"
              onChange={event => setSearchState({ studentId, text: event.target.value })} />
          </label>
          {route && <h3 className={styles.groupTitle}>Ruta: <strong>{route.name}</strong></h3>}
          {!route && <p className={styles.routeName}>Sin ruta asignada</p>}
          {visibleUnits.length === 0 && additional.length === 0 ? <p>No hay actividades vigentes.</p> :
            filteredUnits.length === 0 && filteredAdditional.length === 0 ? <p role="status">No hay actividades que coincidan con la búsqueda.</p> : null}
          {filteredUnits.length > 0 &&
            <ul className={styles.list}>
              {filteredUnits.map(unit => {
                const item = unit.linkedActivityAssignmentId ? byId.get(unit.linkedActivityAssignmentId) : undefined;
                if (!item && route?.canEdit) return <li key={unit.unitId} className={styles.pendingUnit}>
                  <ManualRouteLinkConnected routeAssignmentId={route.routeAssignmentId} unitId={unit.unitId}
                    unitName={unit.name} linkedActivityName={null} expectedVersion={route.version} isReserved={unit.isReserved}
                    pendingLabel="Por vincular" onChanged={reload} />
                </li>;
                return <li key={unit.unitId} className={`${styles.item} ${item ? styles.clickableItem : ""}`}>
                  <div className={styles.identity}><div className={styles.titleLine}>{item ? activityTitle(item) : <h3>{unit.name}</h3>}
                    {item ? activityBadge(item) : <span className={`${styles.badge} ${styles.pending}`}>Por vincular</span>}</div>
                    {item && item.activityName !== unit.name && <p>Unidad: {unit.name}</p>}
                    {item && <p>Tipo: {item.typeName || "No disponible"}</p>}
                    {item && referenceFor(item) && <p>Referencia de asignación: {referenceFor(item)}</p>}
                  </div>
                  {item && <div className={styles.cardActions}>{retirement(item, unit.name, !!unit.isReserved)}</div>}
                </li>;
              })}
            </ul>}
          {filteredAdditional.length > 0 && <><h3 className={`${styles.groupTitle} ${styles.additionalTitle}`}>Actividades adicionales</h3><ul className={styles.list}>
              {filteredAdditional.map(item => <li key={item.assignmentId} className={`${styles.item} ${styles.clickableItem}`}>
                <div className={styles.identity}><div className={styles.titleLine}>{activityTitle(item)}
                  {activityBadge(item)}</div>
                  <p>Tipo: {item.typeName || "No disponible"}</p>
                  {referenceFor(item) && <p>Referencia de asignación: {referenceFor(item)}</p>}
                </div>
                <div className={styles.cardActions}>{retirement(item)}</div>
              </li>)}
            </ul></>}
        </>}
      </div>
      <div role="tabpanel" id={`${id}-history-panel`} aria-labelledby={`${id}-history`} hidden={tab !== "history"}>
        <h2>Historial</h2>
        {tab === "history" && <StudentHistory studentId={studentId} revision={attempt} referenceForAssignment={assignmentId => {
          const assignment = assignments.find(item => item.assignmentId === assignmentId);
          return assignment ? referenceFor(assignment) : null;
        }} renderRecovery={event => {
          const assignment = assignments.find(item => item.assignmentId === event.assignmentId);
          return assignment ? retirement(assignment) : null;
        }} />}
      </div>
    </>}
  </section>;
}
