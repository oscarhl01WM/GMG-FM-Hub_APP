"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CriteriaFields, type ActivityCriterion } from "@/shared/components/criteria-fields/criteria-fields";
import { createActivityType, lookupActivityProperty, saveActivityTypeConfiguration, type ActivityPropertyMetadata, type ActivityPropertyType, type ActivityType, type NewSpecialProperty } from "./activity-types-client";
import { SpecialPropertiesForm } from "./special-properties-form";
import formStyles from "./activity-type-form.module.css";
import styles from "./activity-type-wizard.module.css";

const typeLabels: Record<ActivityPropertyType, string> = {
  multiSelect: "Selección múltiple", select: "Selección única", text: "Texto", textarea: "Texto de varias líneas", phoneNumber: "Teléfono", number: "Número",
};
const steps = ["Información", "Configuración", "Propiedades especiales", "Revisión"];

type Props = { mode: "create"; onSaved?: () => void | Promise<void>; onCancel?: () => void } |
  { mode: "edit"; detail: ActivityType; onSaved: () => void | Promise<void>; onCancel: () => void };

function initialProperties(detail?: ActivityType): NewSpecialProperty[] {
  return detail?.specialProperties.map(property => property.isLocal
    ? { id: property.id, isLocal: true, name: property.name, propertyType: property.propertyType as "text" | "textarea" | "phoneNumber", isRequiredForCompletion: property.isRequiredForCompletion }
    : { id: property.id, isLocal: false, internalName: property.internalName ?? "", isRequiredForCompletion: property.isRequiredForCompletion }) ?? [];
}

function criterionLabel(criterion?: ActivityCriterion) {
  if (!criterion) return "Sin criterio";
  switch (criterion.kind) {
    case "minimumGrade": return `Nota mínima: ${criterion.minimum ?? "sin definir"}`;
    case "attendance": return "Asistencia";
    case "passFail": return "Aprobado/reprobado";
    case "modules": return "Completitud de módulos";
  }
}

export function ActivityTypeWizard(props: Props) {
  const detail = props.mode === "edit" ? props.detail : undefined;
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const customNameInput = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [step, setStep] = useState(0);
  const [internalName, setInternalName] = useState(detail?.internalName ?? "");
  const [property, setProperty] = useState<ActivityPropertyMetadata | null>(detail ? { internalName: detail.internalName, name: detail.name, propertyType: detail.propertyType } : null);
  const [customName, setCustomName] = useState<string | null>(null);
  const [description, setDescription] = useState(detail?.description ?? "");
  const [criteria, setCriteria] = useState<ActivityCriterion[]>(detail?.defaultCriteria ?? (detail?.defaultCriterion ? [detail.defaultCriterion] : []));
  const [isPlaceholder, setIsPlaceholder] = useState(detail?.isPlaceholder ?? false);
  const [properties, setProperties] = useState<NewSpecialProperty[]>(() => initialProperties(detail));
  const [draftDirty, setDraftDirty] = useState(false);
  const [metadata, setMetadata] = useState<Record<string, ActivityPropertyMetadata>>(() => Object.fromEntries(
    detail?.specialProperties.filter(item => !item.isLocal && item.internalName).map(item => [item.internalName!, { internalName: item.internalName!, name: item.name, propertyType: item.propertyType }]) ?? []));
  const [propertyVersion, setPropertyVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<"close" | "draft" | null>(null);
  const [initial] = useState(() => JSON.stringify({ description: detail?.description ?? "", criteria: detail?.defaultCriteria ?? (detail?.defaultCriterion ? [detail.defaultCriterion] : []), isPlaceholder: detail?.isPlaceholder ?? false, properties: initialProperties(detail) }));
  const dirty = props.mode === "create"
    ? !!(internalName || customName !== null || description || criteria.length || isPlaceholder || properties.length || draftDirty)
    : draftDirty || initial !== JSON.stringify({ description, criteria, isPlaceholder, properties });
  const changes = detail ? [
    ...(description !== (detail.description ?? "") ? ["Descripción"] : []),
    ...(JSON.stringify(criteria) !== JSON.stringify(detail.defaultCriteria ?? (detail.defaultCriterion ? [detail.defaultCriterion] : [])) ? ["Criterio de aprobación"] : []),
    ...(isPlaceholder !== (detail.isPlaceholder ?? false) ? ["Espacios reservados"] : []),
    ...(JSON.stringify(properties) !== JSON.stringify(initialProperties(detail)) ? ["Propiedades especiales"] : []),
  ] : [];

  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (element && !element.open) {
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
      (element.querySelector<HTMLElement>("#activity-property-name") ?? heading.current)?.focus();
    }
    return () => { if (element?.open && typeof element.close === "function") element.close(); previous?.focus(); };
  }, []);
  useEffect(() => { if (confirmation) confirmButton.current?.focus(); }, [confirmation]);

  function askConfirmation(kind: "close" | "draft") {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setConfirmation(kind);
  }
  function dismissConfirmation() {
    setConfirmation(null);
    requestAnimationFrame(() => returnFocus.current?.focus());
  }
  function close() {
    if (busy) return;
    if (dirty) askConfirmation("close");
    else props.onCancel?.();
  }
  function go(next: number) {
    setError("");
    if (next > step && step === 0) {
      if (!property) { setError("Busca y selecciona una propiedad de HubSpot antes de continuar."); return; }
      if (customName !== null && !customName.trim()) { setError("El nombre visible no puede estar vacío."); return; }
    }
    if (next > step && step === 1 && criteria[0]?.kind === "minimumGrade") {
      const minimum = criteria[0].minimum;
      if (minimum === null || !Number.isFinite(minimum) || minimum < 0 || minimum > 100 || Math.abs(minimum * 100 - Math.round(minimum * 100)) > 1e-8) {
        setError("Ingresa una nota entre 0 y 100 con hasta dos decimales."); return;
      }
    }
    if (next > step && step === 2) {
      if (properties.some(item => item.isLocal && !item.name.trim())) { setError("El nombre de cada propiedad local es obligatorio."); return; }
      if (draftDirty) { askConfirmation("draft"); return; }
    }
    setStep(next);
    if (body.current) body.current.scrollTop = 0;
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function search() {
    if (!internalName.trim() || busy) return;
    setBusy(true); setError(""); setProperty(null); setCustomName(null);
    try { setProperty(await lookupActivityProperty(internalName.trim())); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible buscar la propiedad."); }
    finally { setBusy(false); }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || step !== 3 || !property || (detail && !detail.version)) return;
    setBusy(true); setError("");
    try {
      if (detail) await saveActivityTypeConfiguration(detail.id, detail.version!, criteria, properties, isPlaceholder, description);
      else await createActivityType({ internalName: property.internalName, specialProperties: properties, defaultCriterion: criteria[0] ?? null, isPlaceholder,
        ...(customName !== null ? { customName: customName.trim() } : {}), ...(description ? { description } : {}) });
      await props.onSaved?.();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible guardar el tipo."); }
    finally { setBusy(false); }
  }
  const title = detail ? "Editar tipo de actividad" : "Crear tipo de actividad";
  const name = customName ?? property?.name ?? "";
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); if (confirmation) dismissConfirmation(); else close(); }}>
    <form className={`hub-form ${formStyles.form} ${styles.layout}`} noValidate onSubmit={event => void save(event)} inert={!!confirmation} aria-hidden={!!confirmation}>
      <header className={styles.header}>
        <div className={styles.titleRow}><h2 id={titleId}>{title}</h2><button className={styles.close} type="button" aria-label="Cerrar diálogo" disabled={busy} onClick={close}>×</button></div>
        <nav aria-label="Pasos del formulario"><ol className={styles.steps}>{steps.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} className={index === step ? styles.current : index < step ? styles.completed : undefined}>
          <span className={styles.stepNumber}>{index + 1}</span><span>{label}</span></li>)}</ol></nav>
      </header>
      <div className={styles.body} ref={body}>
        <h3 ref={heading} tabIndex={-1}>{steps[step]}</h3>
        <section hidden={step !== 0}>
          {detail ? <><p>El nombre y el tipo se definieron al crear el tipo de actividad.</p><dl className={styles.metadata}>
            <div><dt>Nombre visible</dt><dd>{detail.name}</dd></div><div><dt>Nombre interno de HubSpot</dt><dd>{detail.internalName}</dd></div><div><dt>Tipo de dato</dt><dd>{typeLabels[detail.propertyType]}</dd></div></dl></> : <>
            <p>Busca una propiedad de negocio por su nombre interno en HubSpot.</p>
            <label htmlFor="activity-property-name">Nombre interno de HubSpot</label>
            <div className={`${formStyles.search} ${styles.searchLine}`}><input id="activity-property-name" value={internalName} disabled={busy} onChange={event => { setInternalName(event.target.value); setProperty(null); setCustomName(null); setError(""); }} />
              <button className={formStyles.secondaryButton} type="button" disabled={busy || !internalName.trim()} onClick={() => void search()}>{busy ? "Buscando…" : "Buscar propiedad"}</button></div>
            {property && <dl className={styles.metadata}><div><dt>Nombre visible</dt><dd>{customName === null ? <>{property.name} <button className={styles.pencil} type="button" aria-label="Editar nombre visible" onClick={() => { setCustomName(property.name); requestAnimationFrame(() => customNameInput.current?.focus()); }}>✎</button></> :
              <input ref={customNameInput} aria-label="Nombre visible" value={customName} onChange={event => setCustomName(event.target.value)} />}</dd></div><div><dt>Tipo de dato</dt><dd>{typeLabels[property.propertyType]}</dd></div></dl>}
          </>}
          {(property || detail) && <div className={styles.description}><label htmlFor={`${titleId}-description`}>Descripción (opcional)</label><textarea id={`${titleId}-description`} value={description} maxLength={250} disabled={busy} onChange={event => setDescription(event.target.value)} /><span aria-hidden="true">{description.length}/250 caracteres</span></div>}
        </section>
        <section hidden={step !== 1}>
          <p>Define los valores predeterminados para las actividades nuevas. Los cambios no modifican actividades existentes.</p>
          <CriteriaFields value={criteria} onChange={setCriteria} disabled={busy} />
          <label className={formStyles.checkLabel}><input type="checkbox" checked={isPlaceholder} disabled={busy} onChange={event => setIsPlaceholder(event.target.checked)} /> Permitir espacios reservados en rutas</label>
        </section>
        <section hidden={step !== 2}>
          <p>Agrega los datos adicionales que necesites capturar. Este paso es opcional.</p>
          <SpecialPropertiesForm key={propertyVersion} value={properties} onChange={setProperties} disabled={busy} allowCustomName={!detail} collapsible onDraftChange={setDraftDirty} existingMetadata={metadata} onMetadata={item => setMetadata(current => ({ ...current, [item.internalName]: item }))} />
        </section>
        <section hidden={step !== 3}>
          <p>Revisa la configuración antes de guardar. {detail && "Los cambios se aplicarán a las actividades nuevas."}</p>
          <div className={styles.reviewActions} aria-label="Editar secciones"><button className={styles.inlineAction} type="button" onClick={() => go(0)}>Editar información</button><button className={styles.inlineAction} type="button" onClick={() => go(1)}>Editar configuración</button><button className={styles.inlineAction} type="button" onClick={() => go(2)}>Editar propiedades</button></div>
          <dl className={styles.review}>
            <div><dt>Nombre visible</dt><dd>{name}</dd></div><div><dt>Nombre interno de HubSpot</dt><dd>{property?.internalName}</dd></div>
            <div><dt>Tipo de dato</dt><dd>{property && typeLabels[property.propertyType]}</dd></div><div><dt>Descripción</dt><dd>{description || "Sin descripción"}</dd></div>
            <div><dt>Criterio de aprobación</dt><dd>{criterionLabel(criteria[0])}</dd></div><div><dt>Espacios reservados en rutas</dt><dd>{isPlaceholder ? "Permitidos" : "No permitidos"}</dd></div>
          </dl>
          {detail && <p className={styles.changeSummary}><strong>Cambios:</strong> {changes.length ? changes.join(", ") : "Sin cambios"}</p>}
          <h4>Propiedades especiales</h4>{properties.length === 0 ? <p>No hay propiedades especiales.</p> : <ul className={styles.reviewList}>{properties.map((item, index) => <li key={item.id ?? index}>
            <strong>{item.isLocal ? item.name : item.customName ?? metadata[item.internalName]?.name ?? item.internalName}</strong> · {item.isLocal ? `Local · ${typeLabels[item.propertyType]}` : `Vinculada a HubSpot${metadata[item.internalName] ? ` · ${typeLabels[metadata[item.internalName].propertyType]}` : ""}`} · {item.isRequiredForCompletion ? "Requerida" : "Opcional"}
          </li>)}</ul>}
        </section>
        {detail && !detail.version && <p role="alert">No es posible editar este tipo porque falta su versión. Vuelve a tipos y recarga.</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <footer className={styles.footer}>
        <div><button className={formStyles.cancelButton} type="button" disabled={busy || step === 0} onClick={() => go(step - 1)}>Atrás</button>
          {step < 3 ? <button className={formStyles.primaryButton} type="button" disabled={busy || (!!detail && !detail.version)} onClick={() => go(step + 1)}>Siguiente</button>
            : <button className={formStyles.primaryButton} type="submit" disabled={busy || (!!detail && !detail.version)}>{busy ? "Guardando…" : detail ? "Guardar cambios" : "Crear tipo"}</button>}</div>
      </footer>
    </form>
    {confirmation && <div className={styles.confirmOverlay}><div className={styles.confirm} role="alertdialog" aria-modal="true" aria-labelledby={`${titleId}-confirm`}>
      <h3 id={`${titleId}-confirm`}>{confirmation === "close" ? "¿Descartar los cambios?" : "Hay una propiedad sin agregar"}</h3>
      <p>{confirmation === "close" ? "Los cambios que hiciste en este formulario se perderán." : "Agrega la propiedad o descarta sus datos para continuar."}</p>
      <div><button ref={confirmButton} className={styles.cancel} type="button" onClick={dismissConfirmation}>{confirmation === "close" ? "Seguir editando" : "Volver a la propiedad"}</button>
        <button className={styles.danger} type="button" onClick={() => { if (confirmation === "close") props.onCancel?.(); else { setPropertyVersion(value => value + 1); setDraftDirty(false); setConfirmation(null); setStep(3); if (body.current) body.current.scrollTop = 0; requestAnimationFrame(() => heading.current?.focus()); } }}>{confirmation === "close" ? "Descartar cambios" : "Descartar y continuar"}</button></div>
    </div></div>}
  </dialog>;
}
