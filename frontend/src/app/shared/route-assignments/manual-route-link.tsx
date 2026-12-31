"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./route-review.module.css";

export type ManualCandidate = {
  activityAssignmentId: string;
  name: string;
  typeName: string;
  catalogDate?: string | null;
  presentationLabel?: string | null;
  isExcluded: boolean;
};
export type ManualNewCandidate = {
  activityId: string;
  name: string;
  typeName: string;
  catalogDate?: string | null;
  presentationLabel?: string | null;
  catalogRevision: string;
};
export type ManualCandidatePage = {
  candidateSetToken: string;
  routeAssignmentVersion: string;
  nextPage: number | null;
  items: readonly ManualCandidate[];
  newActivities?: readonly ManualNewCandidate[];
};
type Props = {
  unitName: string;
  linkedActivityName?: string | null;
  isReserved?: boolean;
  pendingLabel?: string;
  expectedVersion: string;
  loadCandidates: (token: string | null, page: number) => Promise<ManualCandidatePage>;
  onLink: (activityAssignmentId: string, expectedVersion: string) => Promise<void>;
  onAssignNew?: (activityId: string, expectedVersion: string, catalogRevision: string) => Promise<void>;
  onUnlink: (expectedVersion: string) => Promise<void>;
};

function validPage(page: ManualCandidatePage): boolean {
  if (!page?.candidateSetToken || !page.routeAssignmentVersion || !Array.isArray(page.items)) return false;
  const ids = page.items.map((item) => item.activityAssignmentId);
  const newIds = (page.newActivities ?? []).map((item) => item.activityId);
  return ids.every(Boolean) && new Set(ids).size === ids.length && newIds.every(Boolean) &&
    new Set(newIds).size === newIds.length && (page.newActivities ?? []).every((item) => !!item.catalogRevision);
}

const registrationDateFormatter = new Intl.DateTimeFormat("es-CR", {
  timeZone: "America/Costa_Rica", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "numeric", minute: "2-digit", hour12: true,
});

function formatRegistrationDate(value: string): string | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : registrationDateFormatter.format(date);
}

/** Control aislado; la autorización y validación final corresponden al servidor. */
export function ManualRouteLink({ unitName, linkedActivityName, isReserved, pendingLabel = "Pendiente", expectedVersion, loadCandidates, onLink, onAssignNew, onUnlink }: Props) {
  const activitySelectId = useId();
  const dialogTitle = useId();
  const unlinkTitle = useId();
  const unlinkDescription = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const unlinkDialog = useRef<HTMLDialogElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const unlinkButton = useRef<HTMLButtonElement>(null);
  const [items, setItems] = useState<readonly ManualCandidate[]>([]);
  const [newActivities, setNewActivities] = useState<readonly ManualNewCandidate[]>([]);
  const [page, setPage] = useState<ManualCandidatePage | null>(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(!linkedActivityName);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [done, setDone] = useState(false);
  const selectedExisting = items.find((item) => item.activityAssignmentId === selected);
  const registrationDate = selectedExisting?.catalogDate ? formatRegistrationDate(selectedExisting.catalogDate) : null;

  useEffect(() => {
    if (linkedActivityName) return;
    let cancelled = false;
    loadCandidates(null, 1).then((result) => {
      if (cancelled) return;
      if (!validPage(result)) throw new Error("invalid");
      setPage(result); setItems(result.items); setNewActivities(result.newActivities ?? []); setError(""); setBlocked(false);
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
      setItems(result.items); setNewActivities(result.newActivities ?? []); setPage(result); setBlocked(false);
    } catch { setError("No se pudieron consultar las actividades compatibles."); setBlocked(true); }
    finally { setBusy(false); }
  }

  async function loadMore() {
    if (!page || page.nextPage === null) return;
    setBusy(true); setError("");
    try {
      const next = await loadCandidates(page.candidateSetToken, page.nextPage);
      const ids = new Set(items.map((item) => item.activityAssignmentId));
      const newIds = new Set(newActivities.map((item) => item.activityId));
      if (!validPage(next) || next.candidateSetToken !== page.candidateSetToken || next.routeAssignmentVersion !== page.routeAssignmentVersion ||
          next.items.some((item) => ids.has(item.activityAssignmentId)) ||
          (next.newActivities ?? []).some((item) => newIds.has(item.activityId))) throw new Error("changed");
      setItems([...items, ...next.items]); setNewActivities([...newActivities, ...(next.newActivities ?? [])]); setPage(next);
    } catch { setError("La selección cambió o no está disponible. Vuelve a consultar."); setBlocked(true); }
    finally { setBusy(false); }
  }

  async function link() {
    if (!page || !selected || blocked) return;
    setBusy(true); setError("");
    try {
      if (selected.startsWith("new:")) {
        const item = newActivities.find((candidate) => candidate.activityId === selected.slice(4));
        if (!item || !onAssignNew) throw new Error("invalid");
        await onAssignNew(item.activityId, page.routeAssignmentVersion, item.catalogRevision);
      } else await onLink(selected, page.routeAssignmentVersion);
      setDone(true); dialog.current?.close();
    }
    catch { setError("No se pudo vincular. Vuelve a consultar antes de intentarlo nuevamente."); setBlocked(true); }
    finally { setBusy(false); }
  }

  async function unlink() {
    setBusy(true); setError("");
    try { await onUnlink(expectedVersion); unlinkDialog.current?.close(); setDone(true); }
    catch { setError("No se pudo desvincular. Actualiza la ruta antes de intentarlo nuevamente."); setBlocked(true); }
    finally { setBusy(false); }
  }

  return (
    <section aria-label={`Vínculo de ${unitName}`} className={`${styles.review} ${styles.unit}`}>
      <header className={styles.unitHeader}>
        <div className={styles.unitIdentity}>
          <h3>{unitName}</h3>
          {!done && <span className={`${styles.unitStatus} ${linkedActivityName ? styles.unitLinked : styles.unitPending}`}>
            {linkedActivityName ? "Vinculada" : pendingLabel}
          </span>}
        </div>
        {linkedActivityName && !done && <button ref={unlinkButton} type="button" disabled={busy || blocked} onClick={() => { setConfirmUnlink(true); unlinkDialog.current?.showModal(); }}>Desvincular actividad</button>}
        {!linkedActivityName && <button ref={openButton} type="button" disabled={done} onClick={() => dialog.current?.showModal()}>Vincular actividad</button>}
      </header>
      {done && <p role="status">{linkedActivityName ? "La unidad quedó pendiente; la actividad conserva sus resultados." : "El vínculo se actualizó."}</p>}
      {linkedActivityName && !done ? <>
        {!confirmUnlink && error && <p role="alert" className={styles.error}>{error}</p>}
        {isReserved && <p>Actividad: {linkedActivityName}</p>}
        <dialog ref={unlinkDialog} className={`${styles.manualDialog} ${styles.confirmDialog}`} aria-labelledby={unlinkTitle}
          aria-describedby={unlinkDescription} onCancel={(event) => { if (busy) event.preventDefault(); }}
          onClose={() => { setConfirmUnlink(false); unlinkButton.current?.focus(); }}>
          <div className={styles.dialogContent}>
          <h3 id={unlinkTitle}>Desvincular {linkedActivityName}</h3>
          <p id={unlinkDescription}>La actividad seguirá asignada al negocio y conservará sus resultados. Esta unidad quedará pendiente.</p>
          {busy && <p role="status">Procesando…</p>}
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <div className={styles.actions}>
            <button type="button" autoFocus disabled={busy} onClick={() => unlinkDialog.current?.close()}>Cancelar</button>
            <button type="button" disabled={busy || blocked} onClick={() => void unlink()}>Confirmar desvinculación</button>
          </div>
          </div>
        </dialog>
      </> : !linkedActivityName ? <>
        <dialog ref={dialog} className={styles.manualDialog} aria-labelledby={dialogTitle} onClose={() => openButton.current?.focus()}>
        <div className={styles.dialogContent}>
        <h3 id={dialogTitle}>Vincular actividad a {unitName}</h3>
        <p>Selecciona una actividad compatible para esta unidad.</p>
        {busy && <p role="status">Consultando…</p>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {!busy && !blocked && page && items.length === 0 && <p>No hay actividades compatibles asignadas a este negocio que estén disponibles para vincular.</p>}
        {onAssignNew && !busy && !blocked && page && newActivities.length === 0 && <p>No hay actividades nuevas compatibles disponibles.</p>}
        {(items.length > 0 || (onAssignNew && newActivities.length > 0)) && <div className={styles.activitySelect}>
          <label htmlFor={activitySelectId}>Actividad compatible</label>
          <select id={activitySelectId} value={selected} disabled={busy || blocked || done} onChange={(event) => setSelected(event.target.value)}>
            <option value="">Selecciona una actividad</option>
            {items.length > 0 && <optgroup label="Actividades ya asignadas">{items.map((item) =>
              <option key={item.activityAssignmentId} value={item.activityAssignmentId}>
                {[item.name, item.presentationLabel].filter(Boolean).join(" — ")}
              </option>)}</optgroup>}
            {onAssignNew && newActivities.length > 0 && <optgroup label="Asignar una actividad nueva">{newActivities.map((item) =>
              <option key={item.activityId} value={`new:${item.activityId}`}>
                {[item.name, item.presentationLabel].filter(Boolean).join(" — ")}
              </option>)}</optgroup>}
          </select>
        </div>}
        {selectedExisting?.catalogDate && (registrationDate
          ? <p>Registrada: <time dateTime={selectedExisting.catalogDate}>{registrationDate}</time></p>
          : <p>Fecha de registro no disponible</p>)}
        {selectedExisting?.isExcluded && <p>Excluida de esta ruta; al vincularla se levantará la exclusión.</p>}
        {selected.startsWith("new:") && <p>La actividad seleccionada se asignará al estudiante y se vinculará a esta unidad.</p>}
        {page?.nextPage !== null && page && !blocked && <button type="button" disabled={busy || done} onClick={() => void loadMore()}>Cargar más</button>}
        {blocked && <button type="button" disabled={busy} onClick={() => void reload()}>Volver a consultar</button>}
        <div className={styles.actions}>
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
          <button type="button" className={styles.primaryButton} disabled={busy || blocked || done || !selected} onClick={() => void link()}>Guardar vínculo</button>
        </div>
        </div>
        </dialog>
      </> : null}
    </section>
  );
}
