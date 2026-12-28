"use client";

import { useState } from "react";
import { CriteriaFields, type ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";
import { saveActivityTypeDefaults, type ActivityType } from "./activity-types-client";

type Props = { detail: ActivityType; onSaved: () => Promise<void> };

export function ActivityTypeDefaults({ detail, onSaved }: Props) {
  const [criteria, setCriteria] = useState<ActivityCriterion[]>(detail.defaultCriteria ?? []);
  const [company, setCompany] = useState(detail.defaultCompanyInternalName ?? "");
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
      await saveActivityTypeDefaults(detail.id, detail.version, criteria, company || null);
      await onSaved();
      setNotice("Valores predeterminados guardados.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No fue posible guardar los valores predeterminados.");
    } finally { setSaving(false); }
  }

  return <form className="hub-form" onSubmit={event => void save(event)}>
    <h3>Valores predeterminados</h3>
    <p>Las actividades nuevas reciben una copia; los cambios posteriores no modifican actividades existentes.</p>
    <CriteriaFields value={criteria} onChange={setCriteria} disabled={saving} />
    <label>Nombre interno de Compañía
      <input value={company} onChange={event => setCompany(event.target.value)} disabled={saving} />
    </label>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <button className="action-button" type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar predeterminados"}</button>
  </form>;
}
