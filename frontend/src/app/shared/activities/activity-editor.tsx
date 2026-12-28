"use client";

import { useEffect, useState } from "react";
import { getActivity, saveActivity, type ActivityDetail } from "./activities-client";
import styles from "./activities-page.module.css";
import { CriteriaFields } from "@/shared/components/criteria-fields/criteria-fields";

type Props = { id: string; onClose: () => void; onSaved: () => void };

export function ActivityEditor({ id, onClose, onSaved }: Props) {
  const [detail, setDetail] = useState<ActivityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getActivity(id).then(value => {
      if (active) { setDetail(value); setLoading(false); }
    }).catch(() => {
      if (active) { setError("No fue posible consultar la actividad."); setLoading(false); }
    });
    return () => { active = false; };
  }, [id]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || saving) return;
    setSaving(true);
    setError("");
    try { await saveActivity(detail); onSaved(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No fue posible guardar la actividad."); }
    finally { setSaving(false); }
  }

  return <section className={"panel " + styles.editor} aria-labelledby="activity-editor-title">
    <div className={styles.editorHeading}>
      <h2 id="activity-editor-title">Configurar actividad</h2>
      <button className="action-button" type="button" onClick={onClose}>Cerrar</button>
    </div>
    {loading && <p role="status">Cargando actividad…</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    {detail && <form onSubmit={event => void save(event)}>
      <p><strong>Actividad:</strong> {detail.name}</p>
      <p><strong>Tipo:</strong> {detail.typeName}</p>
      <label className={styles.field}>
        <span>Nombre interno de Compañía</span>
        <input value={detail.companyInternalName ?? ""} onChange={event =>
          setDetail(current => current && { ...current, companyInternalName: event.target.value || null })} />
      </label>
      <CriteriaFields value={detail.criteria} disabled={saving} onChange={criteria =>
        setDetail(current => current && { ...current, criteria })} />
      <h3>Propiedades especiales</h3>
      {detail.specialProperties.length === 0 && <p>Este tipo no tiene propiedades especiales.</p>}
      {detail.specialProperties.map((property, index) => <fieldset className={styles.property} key={property.id}>
        <legend>{property.name}</legend>
        {property.isLocal ? <label className={styles.field}>
          <span>Nombre</span>
          <input value={property.name} required onChange={event => {
            const value = event.target.value;
            setDetail(current => current && { ...current, specialProperties: current.specialProperties.map((item, position) =>
              position === index ? { ...item, name: value } : item) });
          }} />
        </label> : <p>Propiedad de HubSpot: {property.name}</p>}
        <p>Tipo: {property.propertyType}</p>
        <label className={styles.checkbox}>
          <input type="checkbox" checked={property.isRequiredForCompletion} onChange={event => {
            const checked = event.target.checked;
            setDetail(current => current && { ...current, specialProperties: current.specialProperties.map((item, position) =>
              position === index ? { ...item, isRequiredForCompletion: checked } : item) });
          }} />
          <span>Requerida para completar</span>
        </label>
      </fieldset>)}
      <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button>
    </form>}
  </section>;
}
