"use client";
import { useEffect, useRef, useState } from "react";
import { StudentSelection, type BatchFilter, type BatchSelectionChange, type SelectedStudent } from "../assign-students/student-selection";
import { getSelectionCandidates, type SelectionCandidates } from "../route-assignments/route-assignments-client";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { getActivityCandidateIds } from "./activity-assignments-client";
import styles from "./activity-assignments.module.css";

const emptyFilter: BatchFilter = { search: "", specialty: null, coordination: null };
type Label = Omit<SelectedStudent, "studentId">;
type Basis = { manual: Set<string>; filtered: Map<string, string[]>; excluded: Set<string> };
const filterKey = (filter: BatchFilter) => JSON.stringify([filter.search, filter.specialty, filter.coordination]);

/** Adaptador de selección adicional: conjuntos en memoria y lecturas comunes, sin store ni recuperación de rutas. */
export function ActivityAssignmentGroup({ selectedIds, onChange, disabled = false, onValidityChange, onNamesChange }: {
  selectedIds: readonly string[]; onChange: (ids: string[]) => void; disabled?: boolean;
  onValidityChange?: (ready: boolean) => void; onNamesChange?: (names: ReadonlyMap<string, string>) => void;
}) {
  const [data, setData] = useState<SelectionCandidates | null>(null);
  const [filter, setFilter] = useState<BatchFilter>(emptyFilter);
  const [labels, setLabels] = useState<Record<string, Label>>({});
  const [basis, setBasis] = useState<Basis>(() => ({ manual: new Set(selectedIds), filtered: new Map(), excluded: new Set() }));
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [working, setWorking] = useState(false); const [retry, setRetry] = useState(0); const [nameRetry, setNameRetry] = useState(0);
  const cache = useRef(new Map<string, Label>());
  function remember(page: SelectionCandidates) {
    const next: Record<string, Label> = {};
    page.items.forEach(item => { const label: Label = { name: item.name, status: "ready" }; cache.current.set(item.studentId, label); next[item.studentId] = label; });
    setLabels(previous => ({ ...previous, ...next }));
  }
  useEffect(() => {
    let active = true;
    void getSelectionCandidates(emptyFilter, 1).then(value => {
      if (active) { remember(value); setData(value); setLoading(false); setError(""); }
    }).catch(() => { if (active) { setError("No fue posible consultar los negocios."); setLoading(false); } });
    return () => { active = false; };
  }, [retry]);
  useEffect(() => {
    let active = true; let index = 0;
    const missing = selectedIds.filter(id => !cache.current.has(id));
    async function worker() {
      while (active && index < missing.length) {
        const id = missing[index++]; let label: Label;
        try { const profile = await getStudent(id); if (profile.id.toLowerCase() !== id.toLowerCase()) throw new Error("identity");
          label = { name: profile.name?.trim() || "Sin nombre", status: "ready" }; }
        catch { label = { name: "Estudiante", status: "unavailable" }; }
        if (active) { cache.current.set(id, label); setLabels(previous => ({ ...previous, [id]: label })); }
      }
    }
    void Promise.all(Array.from({ length: Math.min(4, missing.length) }, () => worker()));
    return () => { active = false; };
  }, [selectedIds, nameRetry]);
  const ready = !loading && !working && selectedIds.length > 0 && selectedIds.every(id => labels[id]?.status === "ready");
  useEffect(() => { onValidityChange?.(ready); }, [ready, onValidityChange]);
  useEffect(() => { onNamesChange?.(new Map(Object.entries(labels).filter(([, label]) => label.status === "ready").map(([id, label]) => [id, label.name]))); }, [labels, onNamesChange]);
  async function load(next: BatchFilter, page: number) {
    const value = await getSelectionCandidates(next, page); remember(value); setData(value); setFilter(next); setError("");
  }
  async function page(number: number) {
    setWorking(true); setError("");
    try { await load(filter, number); } catch { setError("No fue posible cambiar de página."); }
    finally { setWorking(false); }
  }
  async function change(change: BatchSelectionChange) {
    const next: Basis = { manual: new Set(basis.manual), filtered: new Map(basis.filtered), excluded: new Set(basis.excluded) };
    if (change.kind === "select" || change.kind === "deselect") for (const id of change.studentIds) {
      if (change.kind === "select") { next.manual.add(id); next.excluded.delete(id); }
      else { next.manual.delete(id); next.excluded.add(id); }
    }
    else if (change.kind === "addFiltered") {
      const found = await getActivityCandidateIds(change.filter); next.filtered.set(filterKey(change.filter), found.studentIds);
    } else if (change.kind === "removeFiltered") next.filtered.delete(filterKey(change.filter));
    const included = new Set([...next.manual, ...[...next.filtered.values()].flat()]);
    next.excluded.forEach(id => included.delete(id)); setBasis(next); onChange([...included]);
  }
  function retryNames() {
    selectedIds.filter(id => cache.current.get(id)?.status === "unavailable").forEach(id => cache.current.delete(id));
    setNameRetry(value => value + 1);
  }
  const filteredIds = basis.filtered.get(filterKey(filter));
  return <section className={styles.panel} aria-label="Negocios destinatarios"><h2>Seleccionar negocios</h2>
    {loading && <p role="status">Consultando negocios…</p>}
    {error && <div role="alert"><p>{error}</p>{!data && <button className={styles.button} type="button" onClick={() => setRetry(value => value + 1)}>Reintentar negocios</button>}</div>}
    {data && <StudentSelection candidates={data.items.map(item => ({ ...item, displayDetail: item.email, selected: selectedIds.includes(item.studentId) }))}
      selectedStudents={selectedIds.map(studentId => ({ studentId, ...(labels[studentId] ?? { name: "Estudiante", status: "loading" as const }) }))}
      selectedCount={selectedIds.length} specialties={data.specialties.map(value => ({ id: value, name: value }))}
      coordinators={data.coordinations.map(value => ({ id: value.value, name: value.name }))}
      initialFilter={filter} onFilter={next => load(next, 1)} onSelectionChange={change} onRetrySelectedNames={retryNames}
      disabled={disabled || working} onBusyChange={setWorking}
      allFilteredSelected={!!filteredIds?.length && filteredIds.every(id => selectedIds.includes(id))}
      onPreviousPage={data.page > 1 ? () => void page(data.page - 1) : undefined}
      onNextPage={data.page < data.totalPages ? () => void page(data.page + 1) : undefined} />}
  </section>;
}
