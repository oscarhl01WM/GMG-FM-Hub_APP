"use client";

import { useEffect, useRef, useState } from "react";
import { getActivity, saveActivity, type ActivityDetail } from "./activities-client";
import styles from "./activities-page.module.css";
import wizard from "./activity-editor.module.css";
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
  const dialog = useRef<HTMLDialogElement>(null);
  const confirmationDialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const initial = useRef("");
  const savingRef = useRef(false);
  const [step, setStep] = useState(0);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(() => new Set());
  const [attemptedCriteria, setAttemptedCriteria] = useState(false);
  const [attemptedModules, setAttemptedModules] = useState(false);
  const [confirmation, setConfirmation] = useState<"close" | "modules" | null>(null);
  const [pendingCriterion, setPendingCriterion] = useState<ActivityCriterion[] | null>(null);
  const [advanceAfterConfirmation, setAdvanceAfterConfirmation] = useState(false);
  const [removalConfirmed, setRemovalConfirmed] = useState(false);
  const confirmButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
    }
    return () => { if (element?.open && typeof element.close === "function") element.close(); };
  }, []);
  useEffect(() => {
    const element = confirmationDialog.current;
    if (confirmation && element && !element.open) {
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
      confirmButton.current?.focus();
    }
    return () => { if (element?.open && typeof element.close === "function") element.close(); };
  }, [confirmation]);

  function dismissConfirmation() {
    setConfirmation(null);
    setPendingCriterion(null);
    setAdvanceAfterConfirmation(false);
    requestAnimationFrame(() => returnFocus.current?.focus({ preventScroll: true }));
  }
  function requestClose() {
    if (savingRef.current) return;
    if (detail && JSON.stringify(detail) !== initial.current) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setConfirmation("close");
    } else onClose();
  }
  function requestCriterionChange(criteria: ActivityCriterion[], advance = false) {
    const removesModules = criteria[0]?.kind !== "modules" && (detail?.activityTemplate?.modules.length ?? 0) > 0;
    if (removesModules && !removalConfirmed) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setPendingCriterion(criteria);
      setAdvanceAfterConfirmation(advance);
      setConfirmation("modules");
      return;
    }
    setDetail(current => current && { ...current, criteria });
    if (criteria[0]?.kind === "modules") setRemovalConfirmed(false);
    if (advance) goTo(2);
  }
  function confirmModuleRemoval() {
    if (pendingCriterion) setDetail(current => current && { ...current, criteria: pendingCriterion });
    setRemovalConfirmed(true);
    setConfirmation(null);
    setPendingCriterion(null);
    if (advanceAfterConfirmation) goTo(2);
    else requestAnimationFrame(() => returnFocus.current?.focus({ preventScroll: true }));
    setAdvanceAfterConfirmation(false);
  }
  function goTo(next: number) {
    setError(null);
    setStep(next);
    if (body.current) body.current.scrollTop = 0;
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }


  function showError(message: string) {
    setError({ id: ++errorSequence.current, message });
  }

  useEffect(() => {
    let active = true;
    void getActivity(id).then(value => {
      if (active) { initial.current = JSON.stringify(value); setDetail(value); setLoading(false); }
    }).catch(() => {
      if (active) { showError("No fue posible consultar la actividad."); setLoading(false); }
    });
    return () => { active = false; };
  }, [id]);

  function validate(section: number): string | null {
    if (!detail) return null;
    if (section === 0) {
      if (detail.criteria.length !== 1) return "Selecciona un criterio de aprobación para la actividad.";
      if (!hasValidCriterion(detail.criteria[0])) return "La nota mínima debe estar entre 0 y 100 y tener hasta dos decimales.";
    }
    if (section === 1) {
      if (detail.criteria[0]?.kind !== "modules") return null;
      const modules = detail.activityTemplate?.modules ?? [];
      if (detail.criteria[0].kind === "modules" && modules.length === 0) return "Agrega al menos un módulo para completar la actividad por módulos.";
      if (modules.some(item => !item.criterion)) return "Selecciona un criterio para cada módulo o quítalo.";
      if (modules.some(item => !hasValidCriterion(item.criterion, false))) return "Revisa los criterios de los módulos. La nota mínima debe estar entre 0 y 100 y tener hasta dos decimales.";
      if (modules.some(item => !item.name.trim())) return "Completa el nombre de cada módulo.";
    }
    if (section === 2) {
      if ((detail.activityTemplate?.localFields ?? []).some(field => !field.name.trim())) return "Completa el nombre de cada campo local.";
      if (detail.specialProperties.some(property => property.isLocal && !property.name.trim())) return "Completa el nombre de cada propiedad local.";
    }
    return null;
  }
  function revealInvalidModule() {
    if (!detail || detail.criteria.length !== 1 || !hasValidCriterion(detail.criteria[0])) return;
    const modules = detail.activityTemplate?.modules ?? [];
    const invalid = modules.find(item => !item.criterion) ?? modules.find(item => !hasValidCriterion(item.criterion, false)) ?? modules.find(item => !item.name.trim());
    if (!invalid) return;
    setExpandedModules(current => new Set(current).add(invalid.id));
    requestAnimationFrame(() => {
      const container = document.getElementById(`activity-module-${invalid.id}`);
      const selector = !invalid.criterion ? 'input[type="radio"]' : !hasValidCriterion(invalid.criterion, false) ? 'input[type="number"]' : 'input[type="text"]';
      container?.querySelector<HTMLInputElement>(selector)?.focus();
    });
  }
  function next() {
    const message = validate(step);
    if (message) {
      if (step === 0) setAttemptedCriteria(true);
      if (step === 1) { setAttemptedModules(true); revealInvalidModule(); }
      showError(message); return;
    }
    setAttemptedCriteria(false);
    setAttemptedModules(false);
    if (step === 0 && detail?.criteria[0]?.kind !== "modules") {
      requestCriterionChange(detail?.criteria ?? [], true);
      return;
    }
    goTo(step + 1);
  }
  async function save() {
    if (!detail || savingRef.current) return;
    for (let section = 0; section < 3; section++) {
      const message = validate(section);
      if (message) { goTo(section); if (section === 0) setAttemptedCriteria(true); if (section === 1) { setAttemptedModules(true); revealInvalidModule(); } showError(message); return; }
    }
    savingRef.current = true;
    setSaving(true);
    setError(null);
    const toSave = detail.criteria[0]?.kind === "modules" || !detail.activityTemplate ? detail : {
      ...detail, activityTemplate: { ...detail.activityTemplate, modules: [] },
    };
    try { await saveActivity(toSave); onSaved(); }
    catch (reason) { showError(reason instanceof Error && reason.message ? reason.message : "No fue posible guardar la actividad."); }
    finally { savingRef.current = false; setSaving(false); }
  }
  const criterionText = (criterion: ActivityCriterion | null) => {
    if (!criterion) return "Sin criterio";
    if (criterion.kind === "minimumGrade") return `Nota mínima: ${criterion.minimum}`;
    return { attendance: "Asistencia", passFail: "Aprobado/reprobado", modules: "Completitud de módulos" }[criterion.kind];
  };
  const hasModulesStep = detail?.criteria[0]?.kind === "modules";
  const steps = [
    { id: 0, label: "Criterio" },
    ...(hasModulesStep ? [{ id: 1, label: "Módulos" }] : []),
    { id: 2, label: "Propiedades y campos" },
    { id: 3, label: "Revisión" },
  ];
  const typeLabels = { text: "Texto", textarea: "Texto de varias líneas", select: "Selección única", multiSelect: "Selección múltiple", phoneNumber: "Teléfono" };

  return <dialog ref={dialog} className={wizard.dialog} aria-labelledby="activity-editor-title" onCancel={event => { event.preventDefault(); if (confirmation) dismissConfirmation(); else requestClose(); }}>
    <form className={wizard.layout} noValidate onSubmit={event => event.preventDefault()} inert={!!confirmation} aria-hidden={!!confirmation}>
      <header className={wizard.header}>
        <div className={wizard.titleRow}>
          <div><h2 id="activity-editor-title">Configurar actividad</h2>{detail && <p>{detail.name} · {detail.typeName}</p>}</div>
          <button className={wizard.close} type="button" aria-label="Cerrar configuración" disabled={saving} onClick={requestClose}>×</button>
        </div>
        {detail && <ol className={`${wizard.steps} ${!hasModulesStep ? wizard.stepsWithoutModules : ""}`} aria-label="Pasos de configuración">{steps.map((item, index) => <li key={item.id} className={item.id <= step ? wizard.active : ""} aria-current={item.id === step ? "step" : undefined}><span>{index + 1}</span>{item.label}</li>)}</ol>}
      </header>
      <div className={wizard.body} ref={body}>
        {loading && <p role="status">Cargando actividad…</p>}
        {error && <div key={error.id} className={wizard.error} role="alert" aria-atomic="true"><span>{error.message}</span><button type="button" aria-label="Cerrar aviso" onClick={() => setError(null)}>×</button></div>}
        {detail && <fieldset className={wizard.fields} disabled={saving}>
          <h3 ref={heading} tabIndex={-1}>{["Criterio de aprobación", "Módulos", "Propiedades y campos", "Revisar configuración"][step]}</h3>
          <p className={wizard.hint}>{["Define cómo se completa la actividad.", "Configura los módulos de la actividad.", "Elige la información que se capturará durante el seguimiento.", "Comprueba la configuración antes de guardar."][step]}</p>
          {detail.configurationStatus === "pending_configuration" && step === 0 && <p role="status" className={wizard.hint}>Pendiente de configuración: revisa el criterio y los módulos configurados.</p>}
          <div hidden={step !== 0}>
            <CriteriaFields value={detail.criteria} variant="cards" allowEmpty={false} disabled={saving}
              error={attemptedCriteria && detail.criteria.length !== 1 ? "Selecciona un criterio de aprobación." : attemptedCriteria && !hasValidCriterion(detail.criteria[0]) ? "La nota mínima debe estar entre 0 y 100 y tener hasta dos decimales." : undefined}
              onChange={criteria => requestCriterionChange(criteria)} />
          </div>
          <div hidden={step !== 1}>
      <section className={wizard.modulesSection} aria-labelledby="modules-heading">
        <div className={wizard.modulesHeading}><div><h4 id="modules-heading">Módulos configurados</h4>
          <p className={wizard.sectionHint}>Agrega al menos un módulo y define cómo se aprueba.</p></div>
          <button className={styles.secondaryButton} type="button" onClick={() => {
            const id = crypto.randomUUID();
            setExpandedModules(current => new Set(current).add(id));
            setDetail(current => current && { ...current, activityTemplate: {
              ...(current.activityTemplate ?? { schemaVersion: 1, specialProperties: current.specialProperties, modules: [], localFields: [] }),
              modules: [...(current.activityTemplate?.modules ?? []), { id, name: "", criterion: null }] } });
          }}>Agregar módulo</button>
        </div>
        {attemptedModules && detail.criteria[0]?.kind === "modules" && !(detail.activityTemplate?.modules.length) && <p className={wizard.inlineError}>Agrega al menos un módulo para continuar.</p>}
        {(detail.activityTemplate?.modules ?? []).length === 0 && <p className={wizard.empty}>Todavía no hay módulos configurados.</p>}
        <div className={wizard.moduleList}>
        {(detail.activityTemplate?.modules ?? []).map((module, index) => {
          const nameError = attemptedModules && !module.name.trim();
          const criterionError = attemptedModules && !module.criterion ? "Selecciona un criterio para este módulo." : attemptedModules && !hasValidCriterion(module.criterion, false) ? "La nota mínima debe estar entre 0 y 100 y tener hasta dos decimales." : undefined;
          const expanded = expandedModules.has(module.id);
          return <fieldset key={module.id} className={wizard.moduleCard}>
            <legend className={wizard.srOnly}>Módulo {index + 1}</legend>
            <button className={wizard.moduleToggle} type="button" aria-expanded={expanded} aria-controls={`activity-module-${module.id}`} onClick={() => setExpandedModules(current => {
              const next = new Set(current); if (next.has(module.id)) next.delete(module.id); else next.add(module.id); return next;
            })}>
              <span className={wizard.moduleSummary}><strong>{module.name.trim() || `Módulo ${index + 1}`}</strong><span>{criterionText(module.criterion)}</span></span>
              <span className={wizard.moduleChevron} aria-hidden="true">⌄</span>
            </button>
            <div id={`activity-module-${module.id}`} className={wizard.moduleBody} hidden={!expanded}>
              <label className={styles.field}>Nombre del módulo<input type="text" required value={module.name} aria-invalid={nameError} aria-describedby={nameError ? `activity-module-${module.id}-name-error` : undefined} onChange={event => {
                const name = event.target.value;
                setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
                  modules: current.activityTemplate.modules.map(item => item.id === module.id ? { ...item, name } : item) } } : current);
              }} /></label>
              {nameError && <p className={wizard.inlineError} id={`activity-module-${module.id}-name-error`}>Completa el nombre del módulo.</p>}
              <CriteriaFields value={module.criterion ? [module.criterion] : []} allowEmpty={false} allowModules={false} error={criterionError}
                onChange={criteria => setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
                  modules: current.activityTemplate.modules.map(item => item.id === module.id ? { ...item, criterion: criteria[0] ?? null } : item) } } : current)} />
              <button className={styles.removeButton} type="button" onClick={() => {
                setExpandedModules(current => { const next = new Set(current); next.delete(module.id); return next; });
                setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
                  modules: current.activityTemplate.modules.filter(item => item.id !== module.id) } } : current);
              }}>Quitar módulo</button>
            </div>
          </fieldset>;
        })}
        </div>
      </section>
          </div>
          <div hidden={step !== 2} className={wizard.propertiesStep}>
      <section aria-labelledby="special-properties-heading">
        <h4 id="special-properties-heading">Propiedades especiales</h4>
        <p className={wizard.sectionHint}>Indica qué información será obligatoria al completar la actividad.</p>
        {detail.specialProperties.length === 0 && <p className={wizard.empty}>Este tipo no tiene propiedades especiales.</p>}
        <div className={wizard.propertyList}>
        {detail.specialProperties.map((property, index) => <fieldset className={wizard.propertyCard} key={property.id}>
          <legend className={wizard.srOnly}>{property.name || "Propiedad local"}</legend>
          <div className={wizard.propertyContent}>
            <div className={wizard.propertyInfo}>
              <strong className={wizard.propertyName}>{property.name || "Propiedad local"}</strong>
              <div className={wizard.propertyMeta}>
                <span>{property.isLocal ? "Propiedad local" : "Vinculada a HubSpot"}</span>
                <span>{typeLabels[property.propertyType]}</span>
              </div>
              {property.isLocal && <label className={`${styles.field} ${wizard.propertyField}`}>
                <span>Nombre</span>
                <input value={property.name} required onChange={event => {
                  const value = event.target.value;
                  setDetail(current => current && { ...current, specialProperties: current.specialProperties.map((item, position) =>
                    position === index ? { ...item, name: value } : item) });
                }} />
              </label>}
            </div>
            <label className={wizard.requiredOption}>
              <input type="checkbox" checked={property.isRequiredForCompletion} onChange={event => {
                const checked = event.target.checked;
                setDetail(current => current && { ...current, specialProperties: current.specialProperties.map((item, position) =>
                  position === index ? { ...item, isRequiredForCompletion: checked } : item) });
              }} />
              <span>Requerida para captura</span>
            </label>
          </div>
        </fieldset>)}
        </div>
      </section>
      <section className={wizard.localSection} aria-labelledby="local-fields-heading">
      <h4 id="local-fields-heading">Campos locales de texto</h4>
      <p className={wizard.sectionHint}>Agrega información adicional para registrar en el Hub.</p>
      <div className={wizard.propertyList}>
      {(detail.activityTemplate?.localFields ?? []).map(field => <fieldset key={field.id} className={wizard.propertyCard}>
        <legend className={wizard.srOnly}>Campo local</legend>
        <div className={wizard.localFieldContent}>
          <label className={`${styles.field} ${wizard.propertyField}`}>Nombre del campo<input required value={field.name} placeholder="Escribe el nombre del campo" onChange={event => {
            const name = event.target.value;
            setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
              localFields: current.activityTemplate.localFields.map(item => item.id === field.id ? { ...item, name } : item) } } : current);
          }} /></label>
          <div className={wizard.localFieldActions}>
            <label className={wizard.requiredOption}><input type="checkbox" checked={field.isRequiredForCompletion} onChange={event => {
              const checked = event.target.checked;
              setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
                localFields: current.activityTemplate.localFields.map(item => item.id === field.id ? { ...item, isRequiredForCompletion: checked } : item) } } : current);
            }} /> Requerido para captura</label>
            <button className={styles.removeButton} type="button" onClick={() => setDetail(current => current?.activityTemplate ? { ...current, activityTemplate: { ...current.activityTemplate,
              localFields: current.activityTemplate.localFields.filter(item => item.id !== field.id) } } : current)}>Quitar campo</button>
          </div>
        </div>
      </fieldset>)}
      </div>
      <button className={styles.secondaryButton} type="button" onClick={() => setDetail(current => current && { ...current, activityTemplate: {
        ...(current.activityTemplate ?? { schemaVersion: 1, specialProperties: current.specialProperties, modules: [], localFields: [] }),
        localFields: [...(current.activityTemplate?.localFields ?? []), { id: crypto.randomUUID(), name: "", propertyType: "text", isRequiredForCompletion: false }] } })}>Agregar campo de texto</button>
      </section>
          </div>
          {step === 3 && <div className={wizard.review}>
            <section><div className={wizard.reviewTitle}><h4>Criterio de aprobación</h4><button type="button" aria-label="Editar criterio de aprobación" onClick={() => goTo(0)}>Editar</button></div>
              <p>{criterionText(detail.criteria[0] ?? null)}</p>
            </section>
            {hasModulesStep && <section><div className={wizard.reviewTitle}><h4>Módulos</h4><button type="button" aria-label="Editar módulos" onClick={() => goTo(1)}>Editar</button></div>
              {(detail.activityTemplate?.modules.length ?? 0) > 0 ? <ul>{detail.activityTemplate!.modules.map(module => <li key={module.id}>{module.name} · {criterionText(module.criterion)}</li>)}</ul> : <p>Sin módulos.</p>}
            </section>}
            {!hasModulesStep && (detail.activityTemplate?.modules.length ?? 0) > 0 && <p className={wizard.removalNotice}>Los módulos se quitarán al guardar. Si vuelves al criterio de módulos antes de guardar, podrás recuperarlos.</p>}
            <section><div className={wizard.reviewTitle}><h4>Propiedades y campos</h4><button type="button" aria-label="Editar propiedades y campos" onClick={() => goTo(2)}>Editar</button></div>
              {detail.specialProperties.length + (detail.activityTemplate?.localFields.length ?? 0) === 0 ? <p>Sin propiedades ni campos adicionales.</p> : <ul>
                {detail.specialProperties.map(property => <li key={property.id}>{property.name} · {typeLabels[property.propertyType]} · {property.isRequiredForCompletion ? "Requerida" : "Opcional"}</li>)}
                {(detail.activityTemplate?.localFields ?? []).map(field => <li key={field.id}>{field.name} · Texto local · {field.isRequiredForCompletion ? "Requerido" : "Opcional"}</li>)}
              </ul>}
            </section>
          </div>}
        </fieldset>}
      </div>
      <footer className={wizard.footer}>
        {detail && <div>{step > 0 && <button className={styles.removeButton} type="button" disabled={saving} onClick={() => goTo(step === 2 && !hasModulesStep ? 0 : step - 1)}>Anterior</button>}
          {step < 3 ? <button className={styles.primaryButton} type="button" onClick={next}>Siguiente</button> : <button className={styles.primaryButton} type="button" disabled={saving} onClick={() => void save()}>{saving ? "Guardando…" : "Guardar cambios"}</button>}</div>}
      </footer>
    </form>
    {confirmation && <dialog ref={confirmationDialog} className={wizard.confirm} role="alertdialog" aria-modal="true" aria-labelledby="activity-discard-title" aria-describedby="activity-discard-description"
      onCancel={event => { event.preventDefault(); event.stopPropagation(); dismissConfirmation(); }}>
      <h3 id="activity-discard-title">{confirmation === "modules" ? "¿Cambiar el criterio?" : "¿Descartar los cambios?"}</h3>
      <p id="activity-discard-description">{confirmation === "modules" ? "Los módulos se quitarán al guardar. Si vuelves a seleccionar completitud de módulos antes de guardar, los recuperarás." : "Los cambios que hiciste en esta configuración se perderán."}</p>
      <div><button ref={confirmButton} className={styles.removeButton} type="button" onClick={dismissConfirmation}>{confirmation === "modules" ? "Mantener criterio" : "Seguir editando"}</button>
        <button className={wizard.danger} type="button" onClick={confirmation === "modules" ? confirmModuleRemoval : onClose}>{confirmation === "modules" ? "Cambiar criterio" : "Descartar cambios"}</button></div>
    </dialog>}
  </dialog>;
}
