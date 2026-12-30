"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { evaluateResult, getActivityResult, getResultSendOperation, GradeHistoryError, requestResultSend, saveResult, type ActivityResultDetail,
  type ActivityResultValues, type Criterion, type ResultEvaluation as Evaluation, type ResultFieldValue, type SendResultProposal, type SnapshotField } from "./activity-results-client";
import { ResultCorrection } from "./result-correction";
import { SendResultButton } from "./send-result-button";
import { parseNumericValue } from "./numeric-value";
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
  const [invalidNumericFields, setInvalidNumericFields] = useState<Set<string>>(() => new Set());
  const protectedCriterion = !!detail.hasTemporarySendProtection || (detail.hasConfirmedSync && !correcting);
  const fields = [...detail.template.specialProperties, ...detail.template.localFields];
  const operationStorageKey = `seg04:send:${detail.assignmentId}`;
  const fieldIsProtected = (id: string) => (!!detail.hasTemporarySendProtection && !!detail.pendingProtectedFieldIds?.includes(id)) ||
    (detail.hasConfirmedSync && !correcting && detail.protectedFieldIds.includes(id));
  const invalidEditableNumber = Array.from(invalidNumericFields).some(id => !fieldIsProtected(id));
  const dirty = invalidNumericFields.size > 0 || JSON.stringify(values) !== JSON.stringify(detail.values);
  const proposal = () => ({ version: detail.version, values, correctionConfirmed: correcting });
  const missingNames = (evaluation: Evaluation) => evaluation.missingRequiredFieldIds.map(id => fields.find(field => field.id === id)?.name ?? "Campo requerido");

  useEffect(() => {
    if (!detail.hasTemporarySendProtection) return;
    const controller = new AbortController();
    let active = true;
    const timer = setInterval(() => {
      void getActivityResult(detail.assignmentId, controller.signal).then(refreshed => {
        if (active && refreshed.assignmentId.toLowerCase() === detail.assignmentId.toLowerCase() &&
            refreshed.studentId.toLowerCase() === detail.studentId.toLowerCase()) setDetail(refreshed);
      }).catch(() => {});
    }, 5000);
    return () => { active = false; controller.abort(); clearInterval(timer); };
  }, [detail.assignmentId, detail.studentId, detail.hasTemporarySendProtection]);

  function changeValues(next: ActivityResultValues) { setValues(next); setPreview(null); setNotice(""); }
  function setNumericValidity(id: string, valid: boolean) {
    if (!valid) setPreview(null);
    setInvalidNumericFields(previous => {
      if (previous.has(id) === !valid) return previous;
      const next = new Set(previous);
      if (valid) next.delete(id); else next.add(id);
      return next;
    });
  }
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
    if (invalidEditableNumber) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const evaluated = await evaluateResult(detail.assignmentId, proposal());
      if (evaluated.wouldComplete) setPreview(evaluated);
      else { await persist(); }
    } catch (reason) { showError(reason); }
    finally { setBusy(false); }
  }

  async function send(mode: "saved" | "saveAndSend") {
    if (busy || invalidEditableNumber || (mode === "saved" && (dirty || !detail.canRequestSend || !detail.evaluation.wouldComplete)) || (mode === "saveAndSend" && !preview?.canRequestSend)) return;
    const content = mode === "saved" ? { mode, version: detail.version } : { mode, ...proposal() };
    setBusy(true); setError(""); setNotice("");
    let operationId: string;
    try {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(content)));
      const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      const raw = sessionStorage.getItem(operationStorageKey);
      const stored = raw ? JSON.parse(raw) as { operationId?: unknown; mode?: unknown; version?: unknown; fingerprint?: unknown } : null;
      if (stored && (typeof stored.operationId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(stored.operationId) ||
          (stored.mode !== "saved" && stored.mode !== "saveAndSend") || typeof stored.version !== "string" ||
          typeof stored.fingerprint !== "string" || !/^[0-9a-f]{64}$/i.test(stored.fingerprint))) throw new Error("Recuperación inválida");
      if (stored && (stored.mode !== mode || stored.version !== detail.version || stored.fingerprint !== fingerprint)) {
        const previous = await getResultSendOperation(detail.assignmentId, stored.operationId as string);
        if (previous.operationId.toLowerCase() !== (stored.operationId as string).toLowerCase() ||
            !["confirmed", "already_present", "failed_not_applied", "cancelled"].includes(previous.state))
          throw new Error("Solicitud anterior sin resolver");
        sessionStorage.removeItem(operationStorageKey);
        operationId = crypto.randomUUID();
      } else operationId = stored ? stored.operationId as string : crypto.randomUUID();
      sessionStorage.setItem(operationStorageKey, JSON.stringify({ operationId, mode, version: detail.version, fingerprint }));
    } catch {
      setError("No fue posible verificar una solicitud anterior o conservar su identificador. Consulta el estado antes de volver a enviar.");
      setBusy(false);
      return;
    }
    const request: SendResultProposal = { ...content, operationId };
    const validResponse = (result: { operationId: string; state: string; resultVersion: string }) =>
      typeof result.operationId === "string" && result.operationId.toLowerCase() === request.operationId.toLowerCase() &&
      ["queued", "dispatching", "confirmed", "already_present", "failed_not_applied", "unknown", "cancelled"].includes(result.state) &&
      typeof result.resultVersion === "string" && !!result.resultVersion;
    try {
      const accepted = await requestResultSend(detail.assignmentId, request);
      if (!validResponse(accepted)) throw new Error("Respuesta de envío inválida");
    } catch (failure) {
      if (failure instanceof GradeHistoryError && failure.status >= 400 && failure.status < 500) {
        setError(failure.code === "mapping_changed"
          ? "Las propiedades vinculadas de la actividad cambiaron. Revisa su configuración antes de enviar."
          : "No se pudo aceptar la solicitud. Consulta el estado de la actividad antes de volver a enviar.");
        setBusy(false);
        return;
      }
      try {
        const recovered = await getResultSendOperation(detail.assignmentId, operationId);
        if (!validResponse(recovered) || !recovered.isRequester) throw new Error("Estado de envío inválido");
      } catch {
        setError("No fue posible confirmar la solicitud de envío. Tu captura se conserva; puedes volver a intentar la misma solicitud.");
        setBusy(false);
        return;
      }
    }
    setPreview(null); setNotice("Solicitud de envío a HubSpot aceptada. Consulta su estado antes de volver a enviar.");
    try {
      const refreshed = await getActivityResult(detail.assignmentId);
      if (refreshed.assignmentId.toLowerCase() !== detail.assignmentId.toLowerCase() ||
          refreshed.studentId.toLowerCase() !== detail.studentId.toLowerCase()) throw new Error("Identidad incorrecta");
      setDetail(refreshed); setValues(refreshed.values); setCorrecting(false);
      try { sessionStorage.removeItem(operationStorageKey); } catch { /* Se mantiene la referencia para recuperación. */ }
    } catch {
      setDetail(previous => ({ ...previous, canEdit: false }));
      setNotice("La solicitud fue aceptada, pero no fue posible actualizar su estado. Vuelve a abrir la actividad para consultarlo.");
    } finally { setBusy(false); }
  }

  return <section className={styles.form} aria-label={`Seguimiento de ${detail.activityName}`}>
    <h3>{detail.activityName}</h3>
    <SendResultButton ready={!!detail.canRequestSend && detail.canEdit && detail.evaluation.wouldComplete} dirty={dirty} busy={busy}
      status={detail.syncStatus ?? (detail.hasTemporarySendProtection ? detail.temporarySendState === "unknown" ? "unknown" : "pending" : detail.hasConfirmedSync ? "confirmed" : "not_requested")}
      onSend={() => void send("saved")} />
    {dirty && detail.canRequestSend && <p>Guarda los cambios antes de enviar a HubSpot.</p>}
    {detail.hasTemporarySendProtection && <p role="status">{detail.temporarySendState === "unknown"
      ? "Resultado del envío no confirmado. Los campos enviados permanecerán protegidos hasta resolverlo."
      : "Envío pendiente a HubSpot. Los campos enviados permanecerán protegidos hasta que se resuelva."}</p>}
    {detail.syncStatus === "failed_not_applied" && <p role="alert">{detail.sendFailureCode === "permission_denied"
      ? "No se pudo enviar a HubSpot por falta de permisos. El resultado permanece guardado en el Hub."
      : detail.sendFailureCode === "property_changed"
        ? "No se pudo enviar a HubSpot. Una propiedad vinculada o sus opciones cambiaron, no existen o rechazaron el valor. Revisa su configuración; el resultado permanece guardado en el Hub."
        : "No se pudo completar el envío a HubSpot. El resultado permanece guardado en el Hub."}</p>}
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
        disabled={fieldIsProtected(field.id)} onValidityChange={valid => setNumericValidity(field.id, valid)}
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
    {error && !preview && <p role="alert">{error}</p>}
    {conflict && <button type="button" disabled={busy} onClick={() => void compareLatest()}>Comparar con la versión actual</button>}
    {notice && <p role="status">{notice}</p>}
    {detail.canEdit && <button ref={saveButton} className="action-button" type="button" disabled={busy || invalidEditableNumber} onClick={() => void review()}>Guardar avance</button>}
    {detail.canEdit && preview && <ResultEvaluation saving={busy} canSend={!!preview.canRequestSend} error={error}
      onSaveAndSend={() => void send("saveAndSend")} onCancel={() => { setPreview(null); saveButton.current?.focus(); }} onSaveLocal={() => void persist()} />}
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

function FieldInput({ field, value, disabled, onChange, onValidityChange }: { field: SnapshotField; value: ResultFieldValue;
  disabled: boolean; onChange: (value: ResultFieldValue) => void; onValidityChange: (valid: boolean) => void }) {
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
  if (field.propertyType === "number") return <NumericFieldInput label={label} value={value} disabled={disabled}
    onChange={onChange} onValidityChange={onValidityChange} />;
  if (field.propertyType === "textarea") return <label>{label}<textarea value={typeof value === "string" ? value : ""} disabled={disabled}
    onChange={event => onChange(event.currentTarget.value)} /></label>;
  return <label>{label}<input type={field.propertyType === "phoneNumber" ? "tel" : "text"} value={typeof value === "string" ? value : ""} disabled={disabled}
    onChange={event => onChange(event.currentTarget.value)} /></label>;
}

function NumericFieldInput({ label, value, disabled, onChange, onValidityChange }: {
  label: ReactNode; value: ResultFieldValue; disabled: boolean;
  onChange: (value: ResultFieldValue) => void; onValidityChange: (valid: boolean) => void;
}) {
  const errorId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [invalid, setInvalid] = useState(false);
  useEffect(() => { if (!focused && !invalid && input.current) input.current.value = typeof value === "number" ? String(value) : ""; }, [value, focused, invalid]);
  return <label>{label}<input ref={input} type="text" inputMode="decimal" defaultValue={typeof value === "number" ? String(value) : ""} disabled={disabled} aria-invalid={invalid}
    aria-describedby={invalid ? errorId : undefined} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    onChange={event => {
      const next = event.currentTarget.value;
      const parsed = parseNumericValue(next);
      setInvalid(!parsed.valid); onValidityChange(parsed.valid);
      if (parsed.valid) onChange(parsed.value);
    }} />
    {invalid && <span id={errorId} role="alert">No se puede conservar este número con precisión. Revisa el valor.</span>}
  </label>;
}
function displayValue(value: ResultFieldValue, field?: SnapshotField): string {
  if (value === null) return "Sin capturar";
  if (Array.isArray(value)) return value.length ? value.map(item => field?.options?.find(option => option.value === item)?.label ?? item).join(", ") : "Sin capturar";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "string") return field?.options?.find(option => option.value === value)?.label ?? value;
  return String(value);
}
