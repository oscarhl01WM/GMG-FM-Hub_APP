"use client";

import { useEffect, useId, useRef, useState } from "react";
import { lookupActivityProperty, type ActivityPropertyMetadata, type NewSpecialProperty } from "./activity-types-client";
import styles from "./activity-type-form.module.css";

const typeLabels = { multiSelect: "Selección múltiple", select: "Selección única", text: "Texto", textarea: "Texto de varias líneas", phoneNumber: "Teléfono", number: "Número" };

type Props = { value: NewSpecialProperty[]; onChange: (value: NewSpecialProperty[]) => void; disabled?: boolean; allowCustomName?: boolean;
  collapsible?: boolean; onDraftChange?: (dirty: boolean) => void; existingMetadata?: Record<string, ActivityPropertyMetadata>; onMetadata?: (property: ActivityPropertyMetadata) => void };

export function SpecialPropertiesForm({ value, onChange, disabled = false, allowCustomName = false, collapsible = false, onDraftChange, existingMetadata = {}, onMetadata }: Props) {
  const id = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const localInput = useRef<HTMLInputElement>(null);
  const customNameInput = useRef<HTMLInputElement>(null);
  const [origin, setOrigin] = useState<"local" | "remote">("local");
  const [name, setName] = useState("");
  const [localType, setLocalType] = useState<"text" | "textarea" | "phoneNumber">("text");
  const [customName, setCustomName] = useState<string | null>(null);
  const [remoteName, setRemoteName] = useState("");
  const [property, setProperty] = useState<ActivityPropertyMetadata | null>(null);
  const [required, setRequired] = useState<"" | "true" | "false">("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(!collapsible);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [lookedUpNames, setLookedUpNames] = useState<Record<string, string>>({});
  const draftDirty = !!(name.trim() || remoteName.trim() || required || origin !== "local" || localType !== "text" || customName !== null);
  const duplicate = !!property && value.some(item => !item.isLocal && item.internalName.trim().toUpperCase() === property.internalName.trim().toUpperCase());
  useEffect(() => { onDraftChange?.(draftDirty); }, [draftDirty, onDraftChange]);

  async function search() {
    if (!remoteName.trim() || searching || disabled) return;
    setSearching(true);
    setError("");
    setProperty(null);
    setCustomName(null);
    try { setProperty(await lookupActivityProperty(remoteName.trim())); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible buscar la propiedad."); }
    finally { setSearching(false); }
  }

  function resetDraft() {
    setName(""); setRemoteName(""); setProperty(null); setCustomName(null); setRequired("");
    setError(""); setOrigin("local"); setLocalType("text"); setConfirmDiscard(false);
    if (collapsible) {
      setExpanded(false);
      requestAnimationFrame(() => addButton.current?.focus());
    }
  }
  function add() {
    if (disabled || searching || required === "" || duplicate) return;
    const isRequiredForCompletion = required === "true";
    if (origin === "local") {
      if (!name.trim()) return;
      onChange([...value, { isLocal: true, name: name.trim(), propertyType: localType, isRequiredForCompletion }]);
    } else {
      if (!property || (customName !== null && !customName.trim())) return;
      onMetadata?.(property);
      setLookedUpNames(current => ({ ...current, [property.internalName]: customName?.trim() || property.name }));
      onChange([...value, { isLocal: false, internalName: property.internalName, isRequiredForCompletion, ...(customName !== null ? { customName: customName.trim() } : {}) }]);
    }
    resetDraft();
  }

  const canAdd = required !== "" && !duplicate && (origin === "local" ? !!name.trim() : !!property && (customName === null || !!customName.trim()));
  return <fieldset className={styles.special} disabled={disabled || searching}>
    <legend className={styles.srOnly}>Propiedades especiales</legend>
    <div className={styles.propertyHeader}>
      <div><h4>Propiedades agregadas <span className={styles.count}>{value.length}</span></h4>
        <p>Estos datos aparecerán al completar una actividad.</p></div>
      {collapsible && !expanded && <button ref={addButton} className={styles.secondaryButton} type="button" onClick={() => {
        setExpanded(true); requestAnimationFrame(() => localInput.current?.focus());
      }}><span aria-hidden="true">+ </span>Agregar propiedad</button>}
    </div>
    {value.length === 0 && !expanded && <p className={styles.emptyProperties}>Aún no has agregado propiedades. Puedes continuar sin agregar ninguna.</p>}
    {value.length > 0 && <ul className={styles.properties}>
      {value.map((item, index) => {
        const label = item.isLocal ? item.name : item.customName ?? lookedUpNames[item.internalName] ?? existingMetadata[item.internalName]?.name ?? item.internalName;
        const type = item.isLocal ? typeLabels[item.propertyType] : existingMetadata[item.internalName] && typeLabels[existingMetadata[item.internalName].propertyType];
        return <li key={item.id ?? index}>
          <div className={styles.propertyIdentity}>
            {item.isLocal ? <label className={styles.propertyName}>Nombre de {label}<input value={item.name} required onChange={event => {
              const name = event.target.value;
              onChange(value.map((entry, position) => position === index && entry.isLocal ? { ...entry, name } : entry));
            }} /></label> : <strong>{label}</strong>}
            <span className={styles.propertyMeta}>{item.isLocal ? "Local" : "HubSpot"}{type ? ` · ${type}` : ""}</span>
          </div>
          <label className={styles.checkLabel}><input type="checkbox" checked={item.isRequiredForCompletion} onChange={event => {
            const isRequiredForCompletion = event.target.checked;
            onChange(value.map((entry, position) => position === index ? { ...entry, isRequiredForCompletion } : entry));
          }} /> Requerida para completar</label>
          <button className={styles.removeButton} type="button" aria-label={`Quitar ${label}`} onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}>Quitar</button>
        </li>;
      })}
    </ul>}
    {expanded && <div className={styles.propertyEditor}>
      <div className={styles.editorHeading}><div><h4>Nueva propiedad</h4><p>Elige el origen y configura los datos de captura.</p></div>
        {collapsible && <button className={styles.closeEditor} type="button" onClick={() => draftDirty ? setConfirmDiscard(true) : resetDraft()}>Cerrar</button>}</div>
      {confirmDiscard && <div className={styles.discardDraft} role="alert"><p>Hay datos sin agregar. ¿Quieres descartarlos?</p>
        <div><button className={styles.secondaryButton} type="button" onClick={() => setConfirmDiscard(false)}>Seguir editando</button>
          <button className={styles.removeButton} type="button" onClick={resetDraft}>Descartar propiedad</button></div></div>}
      <fieldset className={styles.originChoices}>
        <legend>Origen de la propiedad</legend>
        <div className={styles.originGrid}>
          <label className={`${styles.originCard} ${origin === "local" ? styles.selectedOrigin : ""}`}>
            <input type="radio" name={`${id}-origin`} value="local" checked={origin === "local"} onChange={() => { setOrigin("local"); setProperty(null); setError(""); }} />
            <span><strong>Local</strong><small>Solo se guarda en el Hub.</small></span>
          </label>
          <label className={`${styles.originCard} ${origin === "remote" ? styles.selectedOrigin : ""}`}>
            <input type="radio" name={`${id}-origin`} value="remote" checked={origin === "remote"} onChange={() => { setOrigin("remote"); setProperty(null); setError(""); }} />
            <span><strong>HubSpot</strong><small>Vinculada a una propiedad existente.</small></span>
          </label>
        </div>
      </fieldset>
      {origin === "local" ? <div className={styles.fieldGrid}>
        <div className={styles.field}><label htmlFor={`${id}-name`}>Nombre de la propiedad</label>
          <input ref={localInput} id={`${id}-name`} value={name} placeholder="Ej. Nombre del mentor" onChange={event => setName(event.target.value)} /></div>
        <div className={styles.field}><label htmlFor={`${id}-type`}>Tipo de dato</label>
          <select id={`${id}-type`} value={localType} onChange={event => setLocalType(event.target.value as "text" | "textarea" | "phoneNumber")}>
            <option value="text">Texto</option><option value="textarea">Texto de varias líneas</option><option value="phoneNumber">Teléfono</option>
          </select></div>
      </div> : <>
        <div className={styles.field}><label htmlFor={`${id}-remote`}>Nombre interno de la propiedad en HubSpot</label>
          <div className={styles.search}><input id={`${id}-remote`} value={remoteName} placeholder="Ej. telefono_del_mentor" onChange={event => { setRemoteName(event.target.value); setProperty(null); setError(""); }} />
            <button className={styles.secondaryButton} type="button" disabled={!remoteName.trim()} onClick={() => void search()}>{searching ? "Buscando…" : "Buscar propiedad especial"}</button></div>
        </div>
        {property && <div className={styles.remoteDetails}>
          <div className={styles.remoteSummary}><div><span>Nombre visible</span><div>{customName === null ? <><strong>{property.name}</strong> {allowCustomName && <button className={styles.editName} type="button" aria-label="Editar nombre de propiedad" onClick={() => { setCustomName(property.name); requestAnimationFrame(() => customNameInput.current?.focus()); }}>✎</button>}</> :
            <input ref={customNameInput} aria-label="Nombre visible de propiedad" value={customName} onChange={event => setCustomName(event.target.value)} />}</div></div>
            <div><span>Tipo de dato</span><div>{typeLabels[property.propertyType]}</div></div></div>
          {property.options && property.options.length > 0 && <details className={styles.options}><summary>Ver opciones ({property.options.length})</summary><ul>{property.options.map(option => <li key={option.value}>{option.label}{option.hidden ? " (oculta)" : ""}</li>)}</ul></details>}
        </div>}
        {duplicate && <p role="alert" className={styles.duplicate}>Esta propiedad de HubSpot ya fue agregada. Elige otra propiedad.</p>}
        {error && <p role="alert" className={styles.duplicate}>{error}</p>}
      </>}
      <fieldset className={styles.requiredChoices}>
        <legend>¿Es requerida para completar la actividad?</legend>
        <p>Si es requerida, debe tener un valor para completar y sincronizar la actividad.</p>
        <div><label><input type="radio" name={`${id}-required`} value="true" checked={required === "true"} onChange={() => setRequired("true")} /> Sí, es requerida</label>
          <label><input type="radio" name={`${id}-required`} value="false" checked={required === "false"} onChange={() => setRequired("false")} /> No, es opcional</label></div>
      </fieldset>
      <div className={styles.editorActions}><button className={styles.primaryButton} type="button" disabled={!canAdd} onClick={add}>Agregar propiedad</button>
        {!canAdd && <span>Completa los datos y elige si es requerida.</span>}</div>
    </div>}
  </fieldset>;
}
