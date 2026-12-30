"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BulkTrackingError, previewBulk, saveBulk, type BulkCriterionRequest, type BulkKind, type BulkTrackingItem, type TrackingSelectionItem } from "./activity-tracking-client";
import styles from "./activity-tracking.module.css";

type Props = { items: TrackingSelectionItem[]; capabilities: Map<string, BulkTrackingItem>; binding?: string; onClose: () => void;
  onRemove: (id: string) => void; onSaved: (ids: string[]) => void; onUncertain: (ids: string[]) => void };

/** Revisa y guarda un único criterio sin escribir en HubSpot. */
export function ActivityTrackingBulkDialog({ items, capabilities, binding, onClose, onRemove, onSaved, onUncertain }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [original] = useState(items);
  const title = useId();
  const [step, setStep] = useState(1);
  const [entry, setEntry] = useState("");
  const [preview, setPreview] = useState<BulkTrackingItem[]>([]);
  const [simulate, setSimulate] = useState<Set<string>>(() => new Set());
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [results, setResults] = useState<BulkTrackingItem[] | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [kind] = useState(() => capabilities.get(items[0]?.assignmentId)?.criterionKind as BulkKind | undefined);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);

  function label(id: string) {
    const item = original.find(row => row.assignmentId === id);
    return item ? `${item.student || "Estudiante"} · ${item.activity}` : "Actividad";
  }
  function outcome(status: string) {
    switch (status) {
      case "saved": return "Guardado";
      case "unchanged": return "Sin cambios";
      case "indeterminate": return "Resultado no confirmado";
      case "assignment_retired": return "Omitido: la asignación fue retirada";
      case "session_invalid": return "Omitido: la sesión ya no es válida";
      case "correction_confirmation_required": return "Omitido: requiere confirmar la corrección";
      case "conflict":
      case "result_version_conflict": return "Omitido: el resultado cambió";
      case "invalid":
      case "invalid_input": return "Omitido: el valor no es válido";
      default: return "Omitido: no se pudo verificar o guardar";
    }
  }
  function value(): number | boolean | null {
    if (kind === "minimumGrade") {
      if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(entry)) return null;
      const grade = Number(entry);
      return grade <= 100 ? grade : null;
    }
    return entry === "true" ? true : entry === "false" ? false : null;
  }
  function request(rows: BulkCriterionRequest["rows"]): BulkCriterionRequest | null {
    const next = value();
    return kind && kind !== "modules" && next !== null ? { rows, criterionKind: kind, value: next, correctionConfirmed: confirmed, binding } : null;
  }
  async function review(rows: BulkCriterionRequest["rows"], isRetry = false) {
    const proposal = request(rows);
    if (!proposal) { setError("Ingresa un valor válido para el criterio."); return; }
    setError(""); setBusy("Validando las actividades seleccionadas…");
    try {
      const result = await previewBulk(proposal);
      setPreview(result);
      setSimulate(new Set(result.filter(row => row.status === "available" && row.classification === "complete").map(row => row.assignmentId)));
      setConfirmed(false); setRetrying(isRetry); setResults(null); setStep(3);
    } catch { setError("No fue posible revisar las actividades. Inténtalo de nuevo."); }
    finally { setBusy(""); }
  }
  async function confirm() {
    const eligible = preview.filter(row => row.status === "available" && row.version);
    const proposal = request(eligible.map(row => ({ assignmentId: row.assignmentId, version: row.version, simulate: simulate.has(row.assignmentId) })));
    if (!proposal || eligible.length === 0) { setError("No hay actividades disponibles para guardar."); return; }
    setError(""); setBusy("Guardando los cambios y simulando la sincronización…");
    try {
      const saved = await saveBulk(proposal);
      const omitted = preview.filter(row => row.status !== "available");
      setResults([...saved, ...omitted]);
      onSaved(saved.filter(row => row.status === "saved" || row.status === "unchanged").map(row => row.assignmentId));
      onUncertain(saved.filter(row => row.status === "indeterminate").map(row => row.assignmentId));
    } catch (reason) {
      const uncertain = !(reason instanceof BulkTrackingError) || reason.status >= 500;
      setResults(eligible.map(row => ({ ...row, status: uncertain ? "indeterminate" : "invalid", simulated: false })));
      if (uncertain) onUncertain(eligible.map(row => row.assignmentId));
      setError(uncertain ? "No se pudo confirmar el resultado. No vuelvas a intentar estas filas hasta verificar su estado." : "No fue posible guardar las actividades.");
    } finally { setBusy(""); }
  }
  function requestClose() {
    if (busy) return;
    if (results) onClose();
    else setConfirmClose(true);
  }
  function keepEditing() { setConfirmClose(false); closeButton.current?.focus(); }
  function formatCriterion(result: number | boolean | null | undefined): string {
    if (result === null || result === undefined) return "Sin dato";
    if (typeof result === "boolean") {
      if (kind === "attendance") return result ? "Asistió" : "No asistió";
      if (kind === "passFail") return result ? "Aprobó" : "No aprobó";
    }
    return String(result);
  }
  function retry() {
    const rows = (results ?? []).filter(row => !["saved", "unchanged", "indeterminate"].includes(row.status))
      .map(row => ({ assignmentId: row.assignmentId }));
    if (rows.length) void review(rows, true);
  }
  const sections = [
    { name: "Completados", classification: "complete" },
    { name: "Avance parcial", classification: "partial" },
    { name: "Reprobados", classification: "failed" },
  ];
  function renderPanel(section: { name: string; classification: string }) {
    const rows = preview.filter(row => row.status === "available" && row.classification === section.classification);
    const failed = section.classification === "failed";
    return <section className={failed ? `${styles.bulkReviewGroup} ${styles.bulkReviewGroupFailed}` : styles.bulkPanel} key={section.name} aria-label={section.name}>
      {failed ? <h3 className={styles.bulkGroupHeading}>{section.name}</h3> : <h4>{section.name}</h4>}{rows.length === 0 ? <p className={styles.bulkEmpty}>No hay actividades en esta sección.</p> :
        <ul className={styles.bulkPanelList}>{rows.map(row => <li className={styles.bulkPanelRow} key={row.assignmentId}>
          {section.classification === "complete" && <input className={styles.checkbox} type="checkbox" aria-label={`Simular sincronización de ${label(row.assignmentId)}`} checked={simulate.has(row.assignmentId)} onChange={event => setSimulate(current => { const next = new Set(current); if (event.target.checked) next.add(row.assignmentId); else next.delete(row.assignmentId); return next; })} />}
          <span className={styles.bulkRowText}><strong>{label(row.assignmentId)}</strong>
            {row.missingFields?.map(field => <span key={field}>Falta el valor para {field}</span>)}
            {row.classification === "failed" && <span>{kind === "minimumGrade" ? "No alcanza la nota mínima" : kind === "attendance" ? "No asistió" : "No aprobó"}</span>}
            {row.requiresCorrection && <span>Requiere confirmar la corrección</span>}
            {retrying && <span>Actual: {formatCriterion(row.currentValue)} · Propuesto: {formatCriterion(value())}</span>}
          </span>
        </li>)}</ul>}
    </section>;
  }
  const steps = ["Selección", "Criterio", "Revisión", "Confirmación"];
  return <dialog ref={dialog} className={`${styles.bulkDialog} ${results && !busy ? styles.bulkResultDialog : ""}`} aria-labelledby={title}
    onCancel={event => { event.preventDefault(); requestClose(); }}>
    <div className={styles.bulkContent}>
      <header className={styles.bulkHeader}>
        <div className={styles.bulkHeading}><h2 id={title}>Editar actividades</h2>
          <button ref={closeButton} className={styles.bulkClose} type="button" aria-label="Cerrar diálogo" disabled={Boolean(busy)} onClick={requestClose}><span aria-hidden="true">×</span></button>
        </div>
        {!results && <nav aria-label="Progreso de la edición"><ol className={styles.bulkSteps}>
          {steps.map((name, index) => <li key={name} className={`${styles.bulkStep} ${index + 1 === step ? styles.bulkStepCurrent : ""} ${index + 1 < step ? styles.bulkStepComplete : ""}`}
            aria-current={index + 1 === step ? "step" : undefined}><span className={styles.bulkStepNumber}>{index + 1}</span><span className={styles.bulkStepLabel}>{name}</span></li>)}
        </ol></nav>}
      </header>
      <div className={styles.bulkBody}>
        {error && <p className={styles.bulkError} role="alert">{error}</p>}
        {busy ? <div role="status" className={styles.bulkProgress}><span className={styles.spinner} aria-hidden="true" />{busy}</div> : results ? <>
          <div className={styles.bulkSectionTitle}><h3>Resultado de la operación</h3><p>Revisa el resultado de cada actividad.</p></div>
          <ul className={styles.bulkList}>{results.map(row => <li className={styles.bulkRow} key={row.assignmentId}>
            <span className={styles.bulkRowText}><strong>{row.status === "unavailable" ? "Actividad no disponible" : label(row.assignmentId)}</strong>
              <span>{outcome(row.status)}{row.simulated ? " · Sincronización simulada" : ""}</span></span></li>)}</ul>
          {results.some(row => !["saved", "unchanged", "indeterminate"].includes(row.status)) && <button className={styles.bulkInlineAction} type="button" onClick={retry}>Revisar filas omitidas</button>}
        </> : <>
          {step === 1 && <><div className={styles.bulkSectionTitle}><h3>Estudiantes y actividades</h3><p>Revisa las actividades seleccionadas antes de continuar.</p></div>
            <ul className={styles.bulkList}>{items.map(item => <li className={styles.bulkRow} key={item.assignmentId}>
              <span className={styles.bulkRowText}><strong>{item.student || "Estudiante"}</strong><span>{item.activity}</span></span>
              <button className={styles.bulkRemove} type="button" aria-label={`Quitar ${label(item.assignmentId)}`} onClick={() => onRemove(item.assignmentId)}><span aria-hidden="true">×</span></button>
            </li>)}</ul></>}
          {step === 2 && <><div className={styles.bulkSectionTitle}><h3>Valor del criterio</h3><p>Este valor se aplicará a las actividades seleccionadas.</p></div>
            <div className={styles.bulkInputPanel}>{kind === "minimumGrade" ? <label className={styles.bulkInputLabel}>Nota (0–100)
              <input type="number" min="0" max="100" step="0.01" value={entry} onChange={event => setEntry(event.target.value)} /></label> :
              <label className={styles.bulkInputLabel}>{kind === "attendance" ? "Asistencia" : "Aprobación"}<select value={entry} onChange={event => setEntry(event.target.value)}>
                <option value="">Selecciona un valor</option><option value="true">{kind === "attendance" ? "Asistió" : "Aprobó"}</option><option value="false">{kind === "attendance" ? "No asistió" : "No aprobó"}</option></select></label>}</div></>}
          {step === 3 && <><div className={styles.bulkSectionTitle}><h3>Revisión de actividades</h3>
            <p>Marca las actividades completadas que deseas incluir en la sincronización simulada al guardar.</p></div>
            {retrying && <p className={styles.bulkNotice}>Revisa el valor actual y el propuesto antes de confirmar el reintento.</p>}
            <div className={styles.bulkPanels}>
              <section className={styles.bulkReviewGroup} aria-label="Aprobados"><h3 className={styles.bulkGroupHeading}>Aprobados</h3>
                <div className={styles.bulkPanels}>{sections.slice(0, 2).map(renderPanel)}</div>
              </section>
              {sections.slice(2).map(renderPanel)}
            </div>
            {preview.some(row => row.status !== "available") && <section className={styles.bulkPanel}><h4>Omitidos</h4><ul className={styles.bulkPanelList}>{preview.filter(row => row.status !== "available").map(row => <li className={styles.bulkPanelRow} key={row.assignmentId}>{row.status === "unavailable" ? "Actividad no disponible" : label(row.assignmentId)}: {row.status === "conflict" ? "El resultado cambió" : "No se pudo verificar"}</li>)}</ul>
              <button className={styles.bulkInlineAction} type="button" onClick={() => void review(preview.map(row => ({ assignmentId: row.assignmentId })), true)}>Actualizar revisión</button></section>}
            {preview.some(row => row.requiresCorrection) && <label className={styles.bulkConfirmation}><input className={styles.checkbox} type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /> Confirmo la corrección de las actividades con envío confirmado previo.</label>}</>}
          {step === 4 && <><div className={styles.bulkSectionTitle}><h3>Confirmar cambios</h3><p>Se guardará el criterio <strong>{formatCriterion(value())}</strong> en las actividades elegibles.</p></div>
            <ul className={styles.bulkList}>{preview.filter(row => row.status === "available").map(row => <li className={styles.bulkRow} key={row.assignmentId}>
              <span className={styles.bulkRowText}><strong>{label(row.assignmentId)}</strong><span>{simulate.has(row.assignmentId) ? "Sincronización simulada" : "Solo guardado local"}</span></span></li>)}</ul></>}
        </>}
      </div>
      {!busy && <footer className={styles.bulkActions}>
        {results ? <button className="action-button" type="button" onClick={onClose}>Aceptar</button> : <>
          <button className={styles.bulkBack} type="button" disabled={step === 1} onClick={() => { setError(""); setStep(step - 1); }}>Atrás</button>
          {step === 1 && <button className="action-button" type="button" disabled={!items.length} onClick={() => setStep(2)}>Siguiente</button>}
          {step === 2 && <button className="action-button" type="button" onClick={() => void review(items.map(item => ({ assignmentId: item.assignmentId, version: capabilities.get(item.assignmentId)?.version })))}>Siguiente</button>}
          {step === 3 && <button className="action-button" type="button" disabled={!preview.some(row => row.status === "available")} onClick={() => setStep(4)}>Siguiente</button>}
          {step === 4 && <button className="action-button" type="button" onClick={() => void confirm()}>Confirmar y guardar</button>}
        </>}
      </footer>}
    </div>
    {confirmClose && <CloseConfirmation onKeep={keepEditing} onClose={onClose} />}
  </dialog>;
}

/** Confirma la salida de una edición sin guardar. */
function CloseConfirmation({ onKeep, onClose }: { onKeep: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  function keepEditing() {
    if (dialog.current?.open) dialog.current.close();
    onKeep();
  }
  return <dialog ref={dialog} role="alertdialog" aria-labelledby={title} className={styles.bulkConfirmDialog}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); keepEditing(); }}>
    <h3 id={title}>¿Salir de la edición?</h3>
    <p>Los cambios que no hayas guardado se descartarán.</p>
    <div className={styles.bulkConfirmActions}>
      <button className={styles.bulkBack} type="button" autoFocus onClick={keepEditing}>Seguir editando</button>
      <button className="action-button" type="button" onClick={onClose}>Salir</button>
    </div>
  </dialog>;
}
