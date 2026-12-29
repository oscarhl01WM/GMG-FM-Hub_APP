"use client";

import { useEffect, useId, useState } from "react";
import styles from "./route-review.module.css";

export type ManualCandidate = {
  activityAssignmentId: string;
  name: string;
  typeName: string;
  catalogDate?: string | null;
  presentationLabel?: string | null;
  isExcluded: boolean;
};
export type ManualCandidatePage = {
  candidateSetToken: string;
  routeAssignmentVersion: string;
  nextPage: number | null;
  items: readonly ManualCandidate[];
};
type Props = {
  unitName: string;
  linkedActivityName?: string | null;
  expectedVersion: string;
  loadCandidates: (token: string | null, page: number) => Promise<ManualCandidatePage>;
  onLink: (activityAssignmentId: string, expectedVersion: string) => Promise<void>;
  onUnlink: (expectedVersion: string) => Promise<void>;
};

function validPage(page: ManualCandidatePage): boolean {
  if (!page?.candidateSetToken || !page.routeAssignmentVersion || !Array.isArray(page.items)) return false;
  const ids = page.items.map((item) => item.activityAssignmentId);
  return ids.every(Boolean) && new Set(ids).size === ids.length;
}

/** Control aislado; la autorización y validación final corresponden al servidor. */
export function ManualRouteLink({ unitName, linkedActivityName, expectedVersion, loadCandidates, onLink, onUnlink }: Props) {
  const groupName = useId();
  const [items, setItems] = useState<readonly ManualCandidate[]>([]);
  const [page, setPage] = useState<ManualCandidatePage | null>(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(!linkedActivityName);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (linkedActivityName) return;
    let cancelled = false;
    loadCandidates(null, 1).then((result) => {
      if (cancelled) return;
      if (!validPage(result)) throw new Error("invalid");
      setPage(result); setItems(result.items); setError(""); setBlocked(false);
    }).catch(() => {
      if (!cancelled) { setError("No se pudieron consultar las actividades compatibles."); setBlocked(true); }
    }).finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [linkedActivityName, loadCandidates]);

  async function reload() {
    setBusy(true); setError(""); setSelected("");
    try {
      const result = await loadCandidates(null, 1);
      if (!validPage(result)) throw new Error("invalid");
      setItems(result.items); setPage(result); setBlocked(false);
    } catch { setError("No se pudieron consultar las actividades compatibles."); setBlocked(true); }
    finally { setBusy(false); }
  }

  async function loadMore() {
    if (!page || page.nextPage === null) return;
    setBusy(true); setError("");
    try {
      const next = await loadCandidates(page.candidateSetToken, page.nextPage);
      const ids = new Set(items.map((item) => item.activityAssignmentId));
      if (!validPage(next) || next.candidateSetToken !== page.candidateSetToken || next.routeAssignmentVersion !== page.routeAssignmentVersion ||
          next.items.some((item) => ids.has(item.activityAssignmentId))) throw new Error("changed");
      setItems([...items, ...next.items]); setPage(next);
    } catch { setError("La selección cambió o no está disponible. Vuelve a consultar."); setBlocked(true); }
    finally { setBusy(false); }
  }

  async function link() {
    if (!page || !selected || blocked) return;
    setBusy(true); setError("");
    try { await onLink(selected, page.routeAssignmentVersion); setDone(true); }
    catch { setError("No se pudo vincular. Vuelve a consultar antes de intentarlo nuevamente."); setBlocked(true); }
    finally { setBusy(false); }
  }

  async function unlink() {
    setBusy(true); setError("");
    try { await onUnlink(expectedVersion); setDone(true); setConfirmUnlink(false); }
    catch { setError("No se pudo desvincular. Actualiza la ruta antes de intentarlo nuevamente."); setBlocked(true); }
    finally { setBusy(false); }
  }

  return (
    <section aria-label={`Vínculo de ${unitName}`} className={`${styles.review} ${styles.unit}`}>
      <h3>{unitName}</h3>
      {busy && <p role="status">Consultando…</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {done && <p role="status">{linkedActivityName ? "La unidad quedó pendiente; la actividad conserva sus resultados." : "El vínculo se actualizó."}</p>}
      {linkedActivityName && !done ? <>
        <p>Actividad vinculada: {linkedActivityName}</p>
        {!confirmUnlink ? <button type="button" disabled={busy || blocked || done} onClick={() => setConfirmUnlink(true)}>Desvincular actividad</button> : <>
          <p>La actividad seguirá asignada al negocio y conservará sus resultados. Esta unidad quedará pendiente.</p>
          <div className={styles.actions}>
            <button type="button" disabled={busy} onClick={() => setConfirmUnlink(false)}>Cancelar</button>
            <button type="button" disabled={busy || blocked} onClick={() => void unlink()}>Confirmar desvinculación</button>
          </div>
        </>}
      </> : !linkedActivityName ? <>
        {!done && <p>Unidad pendiente</p>}
        {!busy && !blocked && page && items.length === 0 && <p>No hay actividades compatibles disponibles para vincular. Solo se muestran actividades asignadas a este negocio que no estén vinculadas a otra unidad.</p>}
        {items.length > 0 && <fieldset disabled={busy || blocked || done}>
          <legend>Actividades compatibles</legend>
          <ul className={styles.list}>{items.map((item) => {
            const label = [item.name, item.typeName, item.presentationLabel].filter(Boolean).join(" — ");
            return <li key={item.activityAssignmentId} className={styles.item}><label>
              <input type="radio" name={groupName} value={item.activityAssignmentId} checked={selected === item.activityAssignmentId}
                onChange={() => setSelected(item.activityAssignmentId)} aria-label={label} /> {label}
              {item.catalogDate && <span> · Registrada: {item.catalogDate}</span>}
              {item.isExcluded && <span> · Excluida de esta ruta; al vincularla se levantará la exclusión.</span>}
            </label></li>;
          })}</ul>
        </fieldset>}
        {page?.nextPage !== null && page && !blocked && <button type="button" disabled={busy || done} onClick={() => void loadMore()}>Cargar más</button>}
        {blocked && <button type="button" disabled={busy} onClick={() => void reload()}>Volver a consultar</button>}
        <button type="button" disabled={busy || blocked || done || !selected} onClick={() => void link()}>Vincular actividad</button>
      </> : null}
    </section>
  );
}
