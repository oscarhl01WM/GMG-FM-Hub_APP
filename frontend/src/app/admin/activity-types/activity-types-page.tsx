"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ActivityTypeForm } from "./activity-type-form";
import { ActivityTypeDefaults } from "./activity-type-defaults";
import { getActivityType, listActivityTypes, type ActivityPropertyType, type ActivityType, type ActivityTypeSummary } from "./activity-types-client";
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
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ActivityType | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);

  async function openEdit(id: string, trigger: HTMLButtonElement) {
    if (opening) return;
    setOpening(id); setMessage(""); setNotice(""); lastTrigger.current = trigger;
    try { setEditing(await getActivityType(id)); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "No fue posible consultar el tipo."); }
    finally { setOpening(null); }
  }
  function closeWizard() {
    setCreating(false); setEditing(null);
    requestAnimationFrame(() => lastTrigger.current?.focus());
  }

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
          <button className={styles.primaryButton} type="button" disabled={!!opening} onClick={event => {
            setNotice(""); lastTrigger.current = event.currentTarget; setCreating(true);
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
                  <button className={styles.tableButton} type="button" disabled={!!opening} aria-label={`Editar ${item.name}`} onClick={event => void openEdit(item.id, event.currentTarget)}>{opening === item.id ? "Cargando…" : "Editar"}</button>
                </div></td>
              </tr>)}</tbody>
            </table>
          </div>}
      </section>
      {creating && <ActivityTypeForm onCancel={closeWizard} onCreated={() => {
        closeWizard(); setNotice("Tipo de actividad creado correctamente."); void load();
      }} />}
      {editing && <ActivityTypeDefaults detail={editing} onCancel={closeWizard} onSaved={async () => {
        closeWizard(); setNotice("Tipo de actividad actualizado correctamente."); await load();
      }} />}
  </>;
}
