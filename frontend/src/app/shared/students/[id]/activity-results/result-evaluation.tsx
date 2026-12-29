"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./activity-results.module.css";

type Props = {
  onSaveLocal: () => void;
  onCancel: () => void;
  saving?: boolean;
};

/** Solicita una decisión sin habilitar el envío, que corresponde a SEG-04. */
export function ResultEvaluation({ onSaveLocal, onCancel, saving = false }: Props) {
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
      <p id={noticeId}>La opción predeterminada es guardar y enviar a HubSpot. El envío a HubSpot estará disponible más adelante.</p>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.sendButton} disabled>Guardar y enviar a HubSpot</button>
        <button type="button" className="action-button" disabled={saving} onClick={onSaveLocal}>{saving ? "Guardando…" : "Guardar solo en el Hub"}</button>
        <button ref={cancelButton} type="button" className={styles.cancelButton} disabled={saving} onClick={cancel}>Cancelar</button>
      </div>
    </div>
  </dialog>;
}