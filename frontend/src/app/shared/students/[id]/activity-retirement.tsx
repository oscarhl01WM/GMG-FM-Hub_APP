"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ActivityRetirementClientError, type ActivityRetirementRequest } from "./activity-retirement-client";
import { validateRetirementReason } from "./activity-retirement-reason";
import styles from "./activity-retirement.module.css";

export type ActivityResultView =
  | { state: "loading" | "none" | "unavailable" | "restricted" | "not_implemented" }
  | { state: "available"; label: string };

export type ActivityRetirementProps = {
  actorId: string;
  assignmentId: string;
  activityName: string;
  activityTypeName?: string | null;
  assignmentReference?: string | null;
  businessName: string;
  isActiveAssignment: boolean;
  isActiveBusiness: boolean;
  canRetire: boolean;
  businessDataOutdated?: boolean;
  unitName?: string | null;
  unitWillRemainPending?: boolean;
  result: ActivityResultView;
  onRetire: (request: ActivityRetirementRequest) => Promise<void>;
  onRetired: () => void;
  onOpen?: () => void;
  createOperationKey?: () => string;
};

/** Confirmación aislada; solo debe conectarse cuando existan las fuentes y la autorización reales. */
const subscribeToPending = () => () => {};
const emptyPending = () => "";

export function ActivityRetirement({ actorId, assignmentId, activityName, activityTypeName, assignmentReference, businessName, isActiveAssignment,
  isActiveBusiness, canRetire, businessDataOutdated, unitName, unitWillRemainPending = true, result, onRetire, onRetired, onOpen, createOperationKey }: ActivityRetirementProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const success = useRef<HTMLParagraphElement>(null);
  const busyRef = useRef(false);
  const pendingRequest = useRef<ActivityRetirementRequest | null>(null);
  const [reason, setReason] = useState("");
  const [hasPendingRequest, setHasPendingRequest] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [terminal, setTerminal] = useState(false);
  const [retired, setRetired] = useState(false);
  const [openedKey, setOpenedKey] = useState<string | null>(null);
  const storageKey = `rut05:pending:${actorId}:${assignmentId}`;
  const readPending = useCallback(() => {
    try { return sessionStorage.getItem(storageKey) ?? ""; } catch { return ""; }
  }, [storageKey]);
  const persisted = useSyncExternalStore(subscribeToPending, readPending, emptyPending);
  let restoredKey: string | null = null;
  try {
    const saved: unknown = persisted ? JSON.parse(persisted) : null;
    if (saved && typeof saved === "object" && "operationKey" in saved && typeof saved.operationKey === "string" &&
        saved.operationKey.trim() && saved.operationKey.length <= 200) restoredKey = saved.operationKey;
  } catch { /* Un valor inválido no se considera una operación recuperable. */ }
  const recoveryKey = restoredKey ?? openedKey;
  const titleId = useId();
  const reasonId = useId();
  const helpId = useId();
  const validation = validateRetirementReason(reason);

  useEffect(() => { if (retired) success.current?.focus(); }, [retired]);

  async function confirm() {
    if (busyRef.current || terminal || !validation.valid) return;
    if (pendingRequest.current && pendingRequest.current.assignmentId !== assignmentId) {
      setTerminal(true); setError("La actividad cambió. Actualiza la ficha antes de continuar."); return;
    }
    if (!pendingRequest.current) {
      try {
        // Se vuelve a leer antes de enviar por si la hidratación aún no mostró una operación pendiente.
        const raw = sessionStorage.getItem(storageKey);
        const saved = raw ? JSON.parse(raw) as { operationKey?: unknown } : null;
        if (saved && (typeof saved.operationKey !== "string" || !saved.operationKey.trim() || saved.operationKey.length > 200))
          throw new Error("recuperación inválida");
        const key = (saved?.operationKey as string | undefined) ?? recoveryKey ??
          (createOperationKey ? createOperationKey() : globalThis.crypto.randomUUID());
        if (!key.trim()) throw new Error("clave vacía");
        sessionStorage.setItem(storageKey, JSON.stringify({ operationKey: key }));
        pendingRequest.current = { assignmentId, operationKey: key, reason };
        setHasPendingRequest(true);
      } catch {
        setError("No fue posible guardar la clave de recuperación en el almacenamiento de esta pestaña. Revisa su disponibilidad."); return;
      }
    }
    busyRef.current = true; setBusy(true); setError("");
    try {
      await onRetire(pendingRequest.current);
    } catch (failure) {
      const known = failure instanceof ActivityRetirementClientError && failure.code !== "response_unknown";
      const canCorrectReason = known && failure.code === "idempotency_conflict" && recoveryKey !== null;
      const alreadyRetired = known && failure.code === "assignment_already_retired";
      const waitingForSend = known && failure.code === "send_in_progress";
      if (canCorrectReason) { pendingRequest.current = null; setHasPendingRequest(false); }
      if (alreadyRetired) {
        pendingRequest.current = null; setHasPendingRequest(false); setOpenedKey(null);
        try { sessionStorage.removeItem(storageKey); } catch { /* No se confirmó un retiro con esta operación. */ }
      }
      setTerminal(known && !canCorrectReason && !waitingForSend);
      setError(canCorrectReason ? "El motivo no coincide con el intento anterior. Escríbelo de nuevo exactamente como lo enviaste."
        : alreadyRetired ? "Esta actividad ya fue retirada. Actualiza la ficha para ver su estado actual."
        : waitingForSend ? "Espera a que se resuelva el envío a HubSpot antes de retirar la actividad."
        : known ? "No se pudo completar el retiro. Actualiza la ficha para revisar el estado y tus permisos."
        : "No se pudo confirmar el retiro. Puedes reintentar la misma solicitud.");
      return;
    } finally {
      busyRef.current = false; setBusy(false);
    }
    pendingRequest.current = null;
    try { sessionStorage.removeItem(storageKey); } catch { /* La operación ya fue confirmada. */ }
    setHasPendingRequest(false);
    setRetired(true);
    dialog.current?.close();
    onRetired();
  }

  if (retired) return <p ref={success} tabIndex={-1} role="status">Actividad retirada. Su historial se conserva.</p>;
  if ((!isActiveAssignment || !isActiveBusiness || !canRetire) && !recoveryKey) return null;
  const resultText = result.state === "available" ? result.label : result.state === "none" ? "Sin resultado registrado"
    : result.state === "loading" ? "Consultando resultado…" : result.state === "restricted" ? "Resultado no disponible"
      : result.state === "not_implemented" ? "La consulta de resultados aún no está disponible"
      : "No se pudo consultar el resultado";

  return <>
    <button ref={trigger} className={styles.trigger} type="button" onClick={() => { setOpenedKey(recoveryKey); dialog.current?.showModal(); onOpen?.(); }}>{recoveryKey ? "Recuperar retiro" : "Retirar"}</button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
      onCancel={event => { if (busyRef.current) event.preventDefault(); }}
      onClose={() => { if (!pendingRequest.current) { setReason(""); setError(""); setTerminal(false); } trigger.current?.focus(); }}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h2 id={titleId}>Retirar actividad</h2>
          <p>Revisa la información antes de confirmar.</p>
        </header>
        {businessDataOutdated && <p role="status" className={styles.warning}>Algunos datos no se pudieron actualizar desde HubSpot y tienen más de 24 horas de antigüedad.</p>}
        <dl className={styles.summary}>
          <div><dt>Estudiante</dt><dd>{businessName}</dd></div>
          <div><dt>Actividad</dt><dd>{activityName}</dd></div>
          <div><dt>Tipo</dt><dd>{activityTypeName || "No disponible"}</dd></div>
          {assignmentReference && <div><dt>Referencia de asignación</dt><dd>{assignmentReference}</dd></div>}
          <div><dt>Resultado</dt><dd>{resultText}</dd></div>
        </dl>
        <div className={styles.details}>
          <p>La asignación y sus resultados permanecerán en el historial.</p>
          {unitName && (unitWillRemainPending ? <p>La unidad «{unitName}» quedará pendiente.</p>
            : <p>La actividad se desvinculará de la unidad «{unitName}», que seguirá contando para el avance de la ruta.</p>)}
        </div>
        {recoveryKey && !hasPendingRequest && <p>Para recuperar el intento anterior, escribe de nuevo el mismo motivo; si estaba vacío, déjalo vacío.</p>}
        <div className={styles.reason}>
          <label htmlFor={reasonId}>Motivo del retiro <span>(opcional)</span></label>
          <textarea id={reasonId} value={reason} aria-describedby={helpId} aria-invalid={!validation.valid}
            disabled={busy || hasPendingRequest} onChange={event => setReason(event.target.value)} />
          <p id={helpId}>Máximo 500 caracteres. <span>{validation.count}/500</span></p>
        </div>
        {!validation.valid && <p role="alert" className={styles.error}>El motivo debe ser texto válido y no superar 500 caracteres.</p>}
        {busy && <p role="status">Confirmando retiro…</p>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.cancelButton} autoFocus disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
          <button type="button" className={styles.confirmButton} disabled={busy || terminal || !validation.valid} onClick={() => void confirm()}>Confirmar retiro</button>
        </div>
      </div>
    </dialog>
  </>;
}
