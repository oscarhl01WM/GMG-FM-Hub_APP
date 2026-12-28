"use client";

import { useState } from "react";
import { CriteriaFields, type ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";
import { saveActivityTypeConfiguration, type ActivityType, type NewSpecialProperty } from "./activity-types-client";
import { SpecialPropertiesForm } from "./special-properties-form";
import styles from "./activity-type-form.module.css";

type Props = { detail: ActivityType; onSaved: () => Promise<void>; onCancel: () => void };

export function ActivityTypeDefaults({ detail, onSaved, onCancel }: Props) {
  const [criteria, setCriteria] = useState<ActivityCriterion[]>(detail.defaultCriteria ?? []);
  const [isPlaceholder, setIsPlaceholder] = useState(detail.isPlaceholder ?? false);
  const [properties, setProperties] = useState<NewSpecialProperty[]>(detail.specialProperties.map(property => property.isLocal
    ? { id: property.id, isLocal: true, name: property.name, propertyType: property.propertyType as "text" | "textarea", isRequiredForCompletion: property.isRequiredForCompletion }
    : { id: property.id, isLocal: false, internalName: property.internalName ?? "", isRequiredForCompletion: property.isRequiredForCompletion }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail.version || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await saveActivityTypeConfiguration(detail.id, detail.version, criteria, properties, isPlaceholder);
      await onSaved();
      setNotice("Valores predeterminados guardados.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No fue posible guardar los valores predeterminados.");
    } finally { setSaving(false); }
  }

  return <form className="hub-form" onSubmit={event => void save(event)}>
    <h3>Valores predeterminados</h3>
    <p>Las actividades nuevas reciben una copia; los cambios posteriores no modifican actividades existentes.</p>
    {!detail.version && <p role="alert">No es posible editar este tipo porque falta su versión. Vuelve a tipos y recarga.</p>}
    <CriteriaFields value={criteria} onChange={setCriteria} disabled={saving || !detail.version} />
    <label className={styles.checkLabel}><input type="checkbox" checked={isPlaceholder} disabled={saving || !detail.version}
      onChange={event => setIsPlaceholder(event.target.checked)} /> Permitir espacios reservados en rutas</label>
    <SpecialPropertiesForm value={properties} onChange={setProperties} disabled={saving || !detail.version} />
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <div className={styles.editActions}>
      <button className={styles.cancelButton} type="button" disabled={saving} onClick={onCancel}>Cancelar</button>
      <button className={styles.saveButton} type="submit" disabled={saving || !detail.version}>{saving ? "Guardando…" : "Guardar cambios"}</button>
    </div>
  </form>;
}
