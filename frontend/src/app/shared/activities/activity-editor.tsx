"use client";

import { useEffect, useRef, useState } from "react";
import { getActivity, saveActivity, type ActivityDetail } from "./activities-client";
import styles from "./activities-page.module.css";
import { CriteriaFields, type ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";

type Props = { id: string; onClose: () => void; onSaved: () => void };

/** Valida el umbral antes del envío, igual que la API. */
function hasValidCriterion(criterion: ActivityCriterion | null, allowModules = true): boolean {
  if (!criterion || !["minimumGrade", "attendance", "passFail", "modules"].includes(criterion.kind) ||
      (!allowModules && criterion.kind === "modules")) return false;
  if (criterion.kind !== "minimumGrade") return criterion.minimum === null;
  const minimum = criterion.minimum;
  return minimum !== null && Number.isFinite(minimum) && minimum >= 0 && minimum <= 100 &&
    Number(minimum.toFixed(2)) === minimum;
}

export function ActivityEditor({ id, onClose, onSaved }: Props) {
  const [detail, setDetail] = useState<ActivityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ id: number; message: string } | null>(null);
  const errorSequence = useRef(0);

  function showError(message: string) {
    setError({ id: ++errorSequence.current, message });
  }

  useEffect(() => {
    let active = true;
    void getActivity(id).then(value => {
      if (active) { setDetail(value); setLoading(false); }
    }).catch(() => {
      if (active) { showError("No fue posible consultar la actividad."); setLoading(false); }
    });
    return () => { active = false; };
  }, [id]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || saving) return;
    if (detail.criteria.length !== 1) { showError("Selecciona un criterio de aprobación para la actividad."); return; }
    if (!hasValidCriterion(detail.criteria[0])) { showError("La nota mínima debe estar entre 0 y 100 y tener hasta dos decimales."); return; }
    const modules = detail.activityTemplate?.modules ?? [];
    if (detail.criteria[0].kind === "modules" && modules.length === 0) {
      showError("Agrega al menos un módulo para completar la actividad por módulos."); return;
    }
    if (modules.some(item => !item.criterion)) { showError("Selecciona un criterio para cada módulo o quítalo."); return; }
    if (modules.some(item => !hasValidCriterion(item.criterion, false))) {
      showError("Revisa los criterios de los módulos. La nota mínima debe estar entre 0 y 100 y tener hasta dos decimales."); return;
    }
    if (modules.some(item => !item.name.trim())) { showError("Completa el nombre de cada módulo."); return; }
    if ((detail.activityTemplate?.localFields ?? []).some(field => !field.name.trim())) {
      showError("Completa el nombre de cada campo local."); return;
    }
    if (detail.specialProperties.some(property => property.isLocal && !property.name.trim())) {
      showError("Completa el nombre de cada propiedad local."); return;
    }
    setSaving(true);
    setError(null);
    try { await saveActivity(detail); onSaved(); }
    catch (reason) { showError(reason instanceof Error && reason.message ? reason.message : "No fue posible guardar la actividad."); }
    finally { setSaving(false); }
  }

  return <section className={"panel " + styles.editor} aria-labelledby="activity-editor-title">
    <div className={styles.editorHeading}>
      <h2 id="activity-editor-title">Configurar actividad</h2>
      <button className="action-button" type="button" onClick={onClose}>Cerrar</button>
    </div>
    {loading && <p role="status">Cargando actividad…</p>}
    {error && <div key={error.id} className={styles.toast} role="alert" aria-atomic="true">
      <span>{error.message}</span>
      <button className={styles.toastClose} type="button" aria-label="Cerrar aviso" onClick={() => setError(null)}>×</button>
    </div>}
    {detail && <form noValidate onSubmit={event => void save(event)}>
      <p><strong>Actividad:</strong> {detail.name}</p>
      <p><strong>Tipo:</strong> {detail.typeName}</p>
      {detail.configurationStatus === "pending_configuration" && <p role="status">Pendiente de configuración: completa el criterio y los módulos requeridos.</p>}
      <CriteriaFields value={detail.criteria} allowEmpty={false} disabled={saving} onChange={criteria =>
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
          <span>Requerida para captura</span>
        </label>
      </fieldset>)}
      <h3>Módulos</h3>
      {(detail.activityTemplate?.modules ?? []).map((module, index) => <fieldset key={module.id} className={styles.property}>
        <legend>Módulo {index + 1}</legend>
        <label className={styles.field}>Nombre del módulo<input required value={module.name} onChange={event => {
          const name = event.target.value;
          setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
            modules: current.activityTemplate.modules.map(item => item.id === module.id ? { ...item, name } : item) } } : current);
        }} /></label>
        <CriteriaFields value={module.criterion ? [module.criterion] : []} allowEmpty={false} allowModules={false}
          onChange={criteria => setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
            modules: current.activityTemplate.modules.map(item => item.id === module.id ? { ...item, criterion: criteria[0] ?? null } : item) } } : current)} />
        <button className={styles.removeButton} type="button" onClick={() => setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
          modules: current.activityTemplate.modules.filter(item => item.id !== module.id) } } : current)}>Quitar módulo</button>
      </fieldset>)}
      <button className={styles.secondaryButton} type="button" onClick={() => setDetail(current => current && { ...current, activityTemplate: {
        ...(current.activityTemplate ?? { schemaVersion: 1, specialProperties: current.specialProperties, modules: [], localFields: [] }),
        modules: [...(current.activityTemplate?.modules ?? []), { id: crypto.randomUUID(), name: "", criterion: null }] } })}>Agregar módulo</button>
      <h3>Campos locales de texto</h3>
      {(detail.activityTemplate?.localFields ?? []).map(field => <fieldset key={field.id} className={styles.property}>
        <legend>Campo local</legend>
        <label className={styles.field}>Nombre del campo<input required value={field.name} onChange={event => {
          const name = event.target.value;
          setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
            localFields: current.activityTemplate.localFields.map(item => item.id === field.id ? { ...item, name } : item) } } : current);
        }} /></label>
        <label className={styles.checkbox}><input type="checkbox" checked={field.isRequiredForCompletion} onChange={event => {
          const checked = event.target.checked;
          setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
            localFields: current.activityTemplate.localFields.map(item => item.id === field.id ? { ...item, isRequiredForCompletion: checked } : item) } } : current);
        }} /> Requerido para captura</label>
        <button className={styles.removeButton} type="button" onClick={() => setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
          localFields: current.activityTemplate.localFields.filter(item => item.id !== field.id) } } : current)}>Quitar campo</button>
      </fieldset>)}
      <button className={styles.secondaryButton} type="button" onClick={() => setDetail(current => current && { ...current, activityTemplate: {
        ...(current.activityTemplate ?? { schemaVersion: 1, specialProperties: current.specialProperties, modules: [], localFields: [] }),
        localFields: [...(current.activityTemplate?.localFields ?? []), { id: crypto.randomUUID(), name: "", propertyType: "text", isRequiredForCompletion: false }] } })}>Agregar campo de texto</button>
      <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button>
    </form>}
  </section>;
}
