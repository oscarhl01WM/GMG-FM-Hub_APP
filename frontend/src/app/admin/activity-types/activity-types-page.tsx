"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ActivityTypeForm } from "./activity-type-form";
import { listActivityTypes, type ActivityPropertyType, type ActivityTypeSummary } from "./activity-types-client";
import styles from "./activity-types-page.module.css";

const propertyTypeLabels: Record<ActivityPropertyType, string> = {
  multiSelect: "Selección múltiple",
  select: "Selección única",
  text: "Texto",
  textarea: "Texto de varias líneas",
  phoneNumber: "Teléfono",
  number: "Número",
};

export function ActivityTypesPage() {
  const [items, setItems] = useState<ActivityTypeSummary[] | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [dialogVersion, setDialogVersion] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    try { setItems(await listActivityTypes()); setMessage(""); }
    catch (cause) { setItems(null); setMessage(cause instanceof Error ? cause.message : "No fue posible consultar los tipos."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let active = true;
    void listActivityTypes().then(result => {
      if (active) { setItems(result); setMessage(""); setLoading(false); }
    }).catch(cause => {
      if (active) { setItems(null); setMessage(cause instanceof Error ? cause.message : "No fue posible consultar los tipos."); setLoading(false); }
    });
    return () => { active = false; };
  }, []);

  if (loading) return <p role="status">Cargando tipos de actividad…</p>;
  if (!items) return <p role="alert">{message}</p>;
  return <>
      <section className={`panel ${styles.catalog}`} aria-labelledby="activity-types-list">
        <div className={styles.header}>
          <div>
            <h2 id="activity-types-list">Tipos creados</h2>
            <p>Consulta y administra los tipos de actividad disponibles.</p>
          </div>
          <button ref={addButton} className={styles.primaryButton} type="button" onClick={() => {
            setNotice("");
            dialog.current?.showModal();
            dialog.current?.querySelector<HTMLInputElement>("#activity-property-name")?.focus();
          }}><span className={styles.plus} aria-hidden="true">+</span> Agregar tipo de actividad</button>
        </div>
        {notice && <p className={styles.notice} role="status">{notice}</p>}
        {message && <p role="alert">{message}</p>}
        {items.length === 0 ? <div className={styles.empty}><p>Aún no hay tipos de actividad.</p><span>Agrega uno para comenzar.</span></div> :
          <div className={styles.tableScroll} role="region" aria-label="Catálogo de tipos de actividad" tabIndex={0}>
            <table className={styles.table}>
              <thead><tr><th scope="col">Nombre</th><th scope="col">Nombre interno</th><th scope="col">Tipo de dato</th><th scope="col">Acciones</th></tr></thead>
              <tbody>{items.map(item => <tr key={item.id}>
                <th scope="row">{item.name}</th>
                <td><span className={styles.internalName}>{item.internalName}</span></td>
                <td><span className={styles.typeBadge}>{propertyTypeLabels[item.propertyType]}</span></td>
                <td><div className={styles.tableActions}>
                  <Link className={styles.tableButton} aria-label={`Ver ${item.name}`} href={`/admin/activity-types/${encodeURIComponent(item.id)}`}>Ver</Link>
                  <Link className={styles.tableButton} aria-label={`Editar ${item.name}`} href={`/admin/activity-types/${encodeURIComponent(item.id)}/edit`}>Editar</Link>
                </div></td>
              </tr>)}</tbody>
            </table>
          </div>}
      </section>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="create-activity-type-title"
        aria-describedby="activity-type-description" onClose={() => { setDialogVersion(value => value + 1); addButton.current?.focus(); }}>
        <button className={styles.closeButton} type="button" aria-label="Cerrar diálogo" onClick={() => dialog.current?.close()}>
          <span aria-hidden="true">×</span>
        </button>
        <ActivityTypeForm key={dialogVersion} embedded onCancel={() => dialog.current?.close()} onCreated={() => {
          dialog.current?.close();
          setNotice("Tipo de actividad creado correctamente.");
          void load();
        }} />
      </dialog>
  </>;
}
