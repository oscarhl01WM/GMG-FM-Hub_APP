"use client";

import { useEffect, useRef, useState } from "react";
import { evaluateResult, getActivityResult, GradeHistoryError, saveResult, type ActivityResultDetail,
  type ActivityResultValues, type Criterion, type ResultEvaluation as Evaluation, type ResultFieldValue, type SnapshotField } from "./activity-results-client";
import { ResultCorrection } from "./result-correction";
import styles from "./activity-results.module.css";
import { ResultEvaluation } from "./result-evaluation";

type Loaded = { assignmentId: string; detail: ActivityResultDetail | null; error: string };

export function ActivityResultForm({ assignmentId, studentId }: { assignmentId: string; studentId?: string }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const current = loaded?.assignmentId === assignmentId ? loaded : null;
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getActivityResult(assignmentId, controller.signal).then(detail => {
      if (active) setLoaded({ assignmentId, detail, error: "" });
    }).catch((error: unknown) => {
      if (active) setLoaded({ assignmentId, detail: null, error: error instanceof GradeHistoryError && error.status === 403
        ? "No tiene permiso para consultar esta actividad." : "No fue posible consultar la actividad." });
    });
    return () => { active = false; controller.abort(); };
  }, [assignmentId]);
  if (!current) return <p role="status">Cargando actividad…</p>;
  if (current.error || !current.detail) return <p role="alert">{current.error || "No fue posible consultar la actividad."}</p>;
  if (current.detail.assignmentId.toLowerCase() !== assignmentId.toLowerCase() ||
      (studentId && current.detail.studentId.toLowerCase() !== studentId.toLowerCase()))
    return <p role="alert">La actividad no corresponde al estudiante.</p>;
  return <ActivityResultEditor key={assignmentId} initial={current.detail} />;
}

function ActivityResultEditor({ initial }: { initial: ActivityResultDetail }) {
  const saveButton = useRef<HTMLButtonElement>(null);
  const [detail, setDetail] = useState(initial);
  const [values, setValues] = useState<ActivityResultValues>(initial.values);
  const [preview, setPreview] = useState<Evaluation | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState(false);
  const [latest, setLatest] = useState<ActivityResultDetail | null>(null);
  const protectedCriterion = detail.hasConfirmedSync && !correcting;
  const fields = [...detail.template.specialProperties, ...detail.template.localFields];
  const proposal = () => ({ version: detail.version, values, correctionConfirmed: correcting });
  const missingNames = (evaluation: Evaluation) => evaluation.missingRequiredFieldIds.map(id => fields.find(field => field.id === id)?.name ?? "Campo requerido");

  function changeValues(next: ActivityResultValues) { setValues(next); setPreview(null); setNotice(""); }
  function showError(reason: unknown) {
    setConflict(reason instanceof GradeHistoryError && reason.status === 409);
    setError(reason instanceof GradeHistoryError && reason.status === 409
      ? "La actividad cambió o requiere confirmar una corrección. Conserva tus datos y vuelve a consultar." : "No fue posible guardar. Revisa los datos e inténtalo de nuevo.");
  }
  async function persist() {
    setBusy(true); setError("");
    let saved;
    try {
      saved = await saveResult(detail.assignmentId, proposal());
    } catch (reason) { setPreview(null); showError(reason); setBusy(false); return; }
    setValues(saved.values);
    setDetail(previous => ({ ...previous, values: saved.values, version: saved.version, evaluation: saved.evaluation,
      hasConfirmedSync: saved.hasConfirmedSync, lastConfirmedAt: saved.lastConfirmedAt, protectedFieldIds: saved.protectedFieldIds }));
    setPreview(null); setCorrecting(false); setConflict(false); setLatest(null);
    const success = saved.hasConfirmedSync ? "Guardado en el Hub." : "Guardado en el Hub. No hay envío confirmado a HubSpot.";
    setNotice(success);
    try {
      const refreshed = await getActivityResult(detail.assignmentId);
      if (refreshed.assignmentId.toLowerCase() !== detail.assignmentId.toLowerCase() ||
          refreshed.studentId.toLowerCase() !== detail.studentId.toLowerCase()) throw new Error("Identidad incorrecta");
      setDetail(refreshed); setValues(refreshed.values);
    } catch {
      setDetail(previous => ({ ...previous, canEdit: false }));
      setNotice(`${success} No fue posible actualizar la vista. Cierra y vuelve a abrir el seguimiento para consultar su estado actual.`);
    } finally { setBusy(false); }
  }
  async function compareLatest() {
    setBusy(true);
    try {
      const current = await getActivityResult(detail.assignmentId);
      if (JSON.stringify([current.criterion, current.template]) !== JSON.stringify([detail.criterion, detail.template])) {
        setError("La configuración de la actividad cambió. Conserva tu captura y vuelve a consultar.");
        return;
      }
      setLatest(current); setDetail(current); setPreview(null); setCorrecting(false); setConflict(false); setError("");
      setNotice("Se cargó la versión actual. Tu captura se conservó; compárala y revísala antes de guardar.");
    } catch { setError("No fue posible cargar la versión actual. Tu captura se conserva."); }
    finally { setBusy(false); }
  }
  async function review() {
    setBusy(true); setError(""); setNotice("");
    try {
      const evaluated = await evaluateResult(detail.assignmentId, proposal());
      if (evaluated.wouldComplete) setPreview(evaluated);
      else { await persist(); }
    } catch (reason) { showError(reason); }
    finally { setBusy(false); }
  }

  return <section className={styles.form} aria-label={`Seguimiento de ${detail.activityName}`}>
    <h3>{detail.activityName}</h3>
    {detail.hasConfirmedSync && <ResultCorrection confirmedAt={detail.lastConfirmedAt} correcting={correcting} disabled={!detail.canEdit || busy} onCorrect={() => setCorrecting(true)} />}
    {!detail.canEdit && <p>Esta actividad está disponible solo para consulta.</p>}
    <p>{detail.version === "none" ? "Evaluación inicial" : "Última evaluación guardada"}: {detail.evaluation.criterionState === "passed" ? "criterio aprobado" : detail.evaluation.criterionState === "failed" ? "criterio no aprobado" : detail.evaluation.criterionState === "in_progress" ? "criterio en progreso" : "criterio pendiente"}; {detail.evaluation.wouldComplete ? "actividad completada" : "actividad sin completar"}.</p>
    {detail.evaluation.missingRequiredFieldIds.length > 0 && <p>Campos requeridos pendientes: {missingNames(detail.evaluation).join(", ")}.</p>}
    <fieldset disabled={!detail.canEdit || busy}>
      <legend>Resultado de la actividad</legend>
      {detail.criterion.kind === "modules" ? detail.template.modules.map(module => {
        const value = values.modules.find(item => item.moduleId === module.id)?.value ?? null;
        return <CriterionInput key={module.id} name={module.name} criterion={module.criterion} value={value}
          disabled={protectedCriterion} onChange={next => changeValues({ ...values, modules: values.modules.map(item => item.moduleId === module.id ? { ...item, value: next } : item) })} />;
      }) : <CriterionInput name={detail.criterion.kind === "minimumGrade" ? "Calificación" : detail.criterion.kind === "attendance" ? "Asistencia" : "Aprobación"}
        criterion={detail.criterion} value={values.criterionValue} disabled={protectedCriterion}
        onChange={next => changeValues({ ...values, criterionValue: next })} />}
      {fields.map(field => <FieldInput key={field.id} field={field}
        value={values.fields.find(item => item.fieldId === field.id)?.value ?? null}
        disabled={detail.hasConfirmedSync && !correcting && detail.protectedFieldIds.includes(field.id)}
        onChange={next => changeValues({ ...values, fields: values.fields.map(item => item.fieldId === field.id ? { ...item, value: next } : item) })} />)}
    </fieldset>
    {latest && <section aria-label="Versión actual guardada">
      <h4>Versión actual guardada</h4>
      <dl>
        {latest.criterion.kind !== "modules" && <><dt>Resultado de aprobación</dt><dd>{displayValue(latest.values.criterionValue)}</dd></>}
        {latest.template.modules.map(module => <div key={module.id}><dt>{module.name}</dt>
          <dd>{displayValue(latest.values.modules.find(item => item.moduleId === module.id)?.value ?? null)}</dd></div>)}
        {[...latest.template.specialProperties, ...latest.template.localFields].map(field => <div key={field.id}><dt>{field.name}</dt>
          <dd>{displayValue(latest.values.fields.find(item => item.fieldId === field.id)?.value ?? null, field)}</dd></div>)}
      </dl>
    </section>}
    {error && <p role="alert">{error}</p>}
    {conflict && <button type="button" disabled={busy} onClick={() => void compareLatest()}>Comparar con la versión actual</button>}
    {notice && <p role="status">{notice}</p>}
    {detail.canEdit && <button ref={saveButton} className="action-button" type="button" disabled={busy} onClick={() => void review()}>Guardar avance</button>}
    {detail.canEdit && preview && <ResultEvaluation saving={busy} onCancel={() => { setPreview(null); saveButton.current?.focus(); }} onSaveLocal={() => void persist()} />}
  </section>;
}

function CriterionInput({ name, criterion, value, disabled, onChange }: { name: string; criterion: Criterion;
  value: number | boolean | null; disabled: boolean; onChange: (value: number | boolean | null) => void }) {
  if (criterion.kind === "minimumGrade") return <label>{name}{criterion.minimum !== null && <span> (mínimo para aprobar: {criterion.minimum})</span>}
    <input type="number" min="0" max="100" step="0.01" value={typeof value === "number" ? value : ""} disabled={disabled}
      onChange={event => onChange(event.currentTarget.value === "" ? null : event.currentTarget.valueAsNumber)} />
  </label>;
  return <label>{name}<select value={value === null ? "" : String(value)} disabled={disabled}
    onChange={event => onChange(event.currentTarget.value === "" ? null : event.currentTarget.value === "true")}>
    <option value="">Sin capturar</option><option value="true">Sí</option><option value="false">No</option>
  </select></label>;
}

function FieldInput({ field, value, disabled, onChange }: { field: SnapshotField; value: ResultFieldValue;
  disabled: boolean; onChange: (value: ResultFieldValue) => void }) {
  const label = <>{field.name}{field.isRequiredForCompletion && " (requerido para completar)"}</>;
  if (field.propertyType === "select") {
    const selected = typeof value === "string" ? value : null;
    return <label>{label}<select value={selected === null ? "" : `v:${selected}`} disabled={disabled}
      onChange={event => onChange(event.currentTarget.value === "" ? null : event.currentTarget.value.slice(2))}>
      <option value="">Sin capturar</option>{field.options?.filter(option => !option.hidden || option.value === selected).map(option =>
        <option key={option.value} value={`v:${option.value}`}>{option.label}</option>)}
    </select></label>;
  }
  if (field.propertyType === "multiSelect") {
    const selected = Array.isArray(value) ? value : [];
    return <label>{label}<select multiple value={selected} disabled={disabled}
      onChange={event => onChange(Array.from(event.currentTarget.selectedOptions, option => option.value))}>
      {field.options?.filter(option => !option.hidden || selected.includes(option.value)).map(option =>
        <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></label>;
  }
  if (field.propertyType === "textarea") return <label>{label}<textarea value={typeof value === "string" ? value : ""} disabled={disabled}
    onChange={event => onChange(event.currentTarget.value)} /></label>;
  return <label>{label}<input type={field.propertyType === "phoneNumber" ? "tel" : "text"} value={typeof value === "string" ? value : ""} disabled={disabled}
    onChange={event => onChange(event.currentTarget.value)} /></label>;
}
function displayValue(value: ResultFieldValue, field?: SnapshotField): string {
  if (value === null) return "Sin capturar";
  if (Array.isArray(value)) return value.length ? value.map(item => field?.options?.find(option => option.value === item)?.label ?? item).join(", ") : "Sin capturar";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "string") return field?.options?.find(option => option.value === value)?.label ?? value;
  return String(value);
}
