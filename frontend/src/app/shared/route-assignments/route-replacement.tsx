"use client";

import { useEffect, useRef } from "react";
import styles from "./route-review.module.css";

export type BusinessWithRoute = {
  studentId: string;
  name: string;
  routeName: string;
  versionNumber: number;
};

type Props = {
  businesses: readonly BusinessWithRoute[];
  busy?: boolean;
  individual?: boolean;
  onDecide: (confirmReplacement: boolean) => void;
  onCancel: () => void;
};

/** Solicita una decisión general; los casos especiales se gestionan individualmente. */
export function RouteReplacement({ businesses, busy = false, individual = false, onDecide, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (businesses.length > 0 && element && !element.open) {
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
      heading.current?.focus();
    }
    return () => { if (element?.open && typeof element.close === "function") element.close(); };
  }, [businesses.length]);
  function cancel() {
    if (busy) return;
    if (dialog.current?.open && typeof dialog.current.close === "function") dialog.current.close();
    onCancel();
  }
  if (businesses.length === 0) return null;
  return (
    <dialog ref={dialog} className={styles.modalDialog} aria-labelledby="route-replacement-title" aria-modal="true"
      onCancel={event => { event.preventDefault(); cancel(); }}>
    <section aria-labelledby="route-replacement-title" className={`${styles.review} ${styles.replacementCard}`}>
      <h2 ref={heading} tabIndex={-1} id="route-replacement-title">{individual ? "El estudiante ya tiene una ruta vigente" : "Negocios con una ruta vigente"}</h2>
      <p>Al reemplazarla, se conserva el historial y las actividades ya asignadas.{!individual && " La decisión se aplica a todos los negocios de esta lista."}</p>
      <ul className={styles.list}>
        {businesses.map((business) => <li key={business.studentId} className={styles.item}>
          <span><strong>{business.name}</strong> · {business.routeName} · Versión {business.versionNumber}</span>
        </li>)}
      </ul>
      <p>{individual ? "Si continúas sin reemplazar, se conservará la ruta vigente." : "Si continúas sin reemplazar, estos negocios se omitirán y los demás elegibles seguirán en el proceso."}</p>
      <div className={styles.actions}>
        <button className={styles.secondaryButton} type="button" disabled={busy} onClick={cancel}>Cancelar</button>
        <button className={styles.secondaryButton} type="button" disabled={busy} onClick={() => onDecide(false)}>Continuar sin reemplazar</button>
        <button className={styles.primaryButton} type="button" disabled={busy} onClick={() => onDecide(true)}>{individual ? "Reemplazar ruta vigente" : "Reemplazar rutas vigentes"}</button>
      </div>
    </section>
    </dialog>
  );
}
