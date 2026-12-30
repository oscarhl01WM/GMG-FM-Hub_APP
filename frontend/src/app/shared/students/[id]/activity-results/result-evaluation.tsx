"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./activity-results.module.css";

type Props = {
  onSaveLocal: () => void;
  onCancel: () => void;
  onSaveAndSend?: () => void;
  canSend?: boolean;
  error?: string;
  saving?: boolean;
};

/** Solicita una decisión explícita y respeta la elegibilidad informada por el servidor. */
export function ResultEvaluation({ onSaveLocal, onCancel, onSaveAndSend, canSend = false, saving = false, error }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const noticeId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    cancelButton.current?.focus();
    return () => { if (element.open) element.close(); };
  }, []);

  function cancel() {
    if (saving) return;
    if (dialog.current?.open) dialog.current.close();
    onCancel();
  }

  return <dialog ref={dialog} className={styles.saveDialog} aria-labelledby={titleId} aria-describedby={noticeId}
    onCancel={event => { event.preventDefault(); cancel(); }}>
    <div className={styles.dialogContent}>
      <h2 id={titleId}>Guardar actividad</h2>
      <p>La actividad cumple los requisitos para completarse. Elige cómo guardar.</p>
      <p id={noticeId}>{canSend ? "Puedes guardar y enviar el resultado o guardarlo solo en el Hub." : "El envío a HubSpot estará disponible más adelante."}</p>
      {error && <p role="alert">{error}</p>}
      <div className={styles.dialogActions}>
        <button type="button" className={styles.sendButton} disabled={!canSend || saving || !onSaveAndSend} onClick={onSaveAndSend}>Guardar y enviar a HubSpot</button>
        <button type="button" className="action-button" disabled={saving} onClick={onSaveLocal}>{saving ? "Guardando…" : "Guardar solo en el Hub"}</button>
        <button ref={cancelButton} type="button" className={styles.cancelButton} disabled={saving} onClick={cancel}>Cancelar</button>
      </div>
    </div>
  </dialog>;
}
