"use client";

import { useRef, useState, type FormEvent } from "react";
import { RouteClientError, type RouteActivityOption, type RouteInput, type RoutePreview, type RouteTypeOption } from "./routes-client";
import styles from "./routes-page.module.css";

type ActivityEntry = { key: string; activityId: string; name: string; sourceElementId?: string };
type RequirementEntry = { key: string; typeId: string; name: string; sourceElementId?: string };
type Props = { activities: RouteActivityOption[]; types: RouteTypeOption[]; initial?: RoutePreview;
  onSave: (input: RouteInput) => Promise<void>; onCancel: () => void };

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es").trim();
}

export function RouteCreateForm({ activities, types, initial, onSave, onCancel }: Props) {
  const nextId = useRef(0);
  const activityDropdown = useRef<HTMLDetailsElement>(null);
  const [name, setName] = useState(initial?.source.name ?? "");
  const [activitySearch, setActivitySearch] = useState("");
  const [selectedActivityId, setSelectedActivityId] = useState("");
  const [activityTypeFilter, setActivityTypeFilter] = useState("");
  const [typeId, setTypeId] = useState("");
  const [items, setItems] = useState<ActivityEntry[]>(() => initial?.activities.map(item => ({
    key: item.elementId, activityId: item.activityId, name: item.name, sourceElementId: item.elementId,
  })) ?? []);
  const [requirements, setRequirements] = useState<RequirementEntry[]>(() => initial?.requirements.map(item => ({
    key: item.elementId, typeId: item.typeId, name: item.name, sourceElementId: item.elementId,
  })) ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const search = normalizeSearch(activitySearch);
  const matchingActivities = activities.filter(item =>
    (!activityTypeFilter || item.typeId === activityTypeFilter) &&
    (!search || normalizeSearch(item.name).includes(search)));
  const selectedActivity = activities.find(item => item.id === selectedActivityId &&
    (!activityTypeFilter || item.typeId === activityTypeFilter));
  const canAddActivity = !!selectedActivity &&
    (selectedActivity.isPlaceholder || !items.some(item => item.activityId === selectedActivity.id));
  const eligibleRequirementTypes = types.filter(type => type.isPlaceholder);
  const selectedRequirementType = eligibleRequirementTypes.find(type => type.id === typeId);
  const nextKey = () => `nuevo-${++nextId.current}`;

  function selectActivity(activity: RouteActivityOption) {
    setSelectedActivityId(activity.id);
    if (activityDropdown.current) {
      activityDropdown.current.open = false;
      activityDropdown.current.querySelector("summary")?.focus();
    }
  }

  function addActivity(activity: RouteActivityOption) {
    const key = nextKey();
    setItems(current => activity.isPlaceholder || !current.some(item => item.activityId === activity.id)
      ? [...current, { key, activityId: activity.id, name: activity.name }]
      : current);
  }

  function addRequirement() {
    const selectedType = selectedRequirementType;
    if (selectedType) {
      const key = nextKey();
      setRequirements(current => [...current, { key, typeId: selectedType.id, name: selectedType.name }]);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || items.length + requirements.length === 0) {
      setError("Indica un nombre y agrega al menos una actividad o requisito.");
      return;
    }
    const invalidRepeat = items.some((item, index) => items.findIndex(other => other.activityId === item.activityId) !== index &&
      activities.find(option => option.id === item.activityId)?.isPlaceholder !== true);
    if (invalidRepeat) {
      setError("Una actividad repetida ya no permite repeticiones. Ajusta la propuesta antes de guardar.");
      return;
    }
    if (requirements.some(item => !item.sourceElementId && !eligibleRequirementTypes.some(type => type.id === item.typeId))) {
      setError("Un tipo ya no permite espacios reservados. Quita los requisitos nuevos de ese tipo antes de guardar.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave({ name, activities: items.map((item, index) => ({ activityId: item.activityId, position: index + 1,
        ...(item.sourceElementId ? { sourceElementId: item.sourceElementId } : {}) })),
      requirements: requirements.map((item, index) => ({ typeId: item.typeId, position: index + 1,
        ...(item.sourceElementId ? { sourceElementId: item.sourceElementId } : {}) })) });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "No fue posible guardar la ruta.";
      const omitted = reason instanceof RouteClientError ? reason.omittedActivities : [];
      setError(omitted.length ? `${message} Actividades omitidas: ${omitted.map(item => item.name).join(", ")}.` : message);
    }
    finally { setSaving(false); }
  }

  return <section className={styles.formPanel} aria-labelledby="route-form-title">
    <h2 id="route-form-title">{initial ? "Nueva versión de la ruta" : "Crear ruta"}</h2>
    {initial && <p>La nueva versión conserva el estado de la versión original.</p>}
    {!!initial?.omittedActivities.length && <p role="status">No se copiarán las actividades ocultas: {initial.omittedActivities.map(item => item.name).join(", ")}.</p>}
    {!!initial?.repetitionConflicts.length && <p role="status">Hay actividades repetidas cuyo tipo ya no permite repeticiones. Ajusta la propuesta antes de guardar.</p>}
    <form onSubmit={event => void submit(event)}>
      <label className={styles.field}>Nombre de la ruta<input value={name} onChange={event => setName(event.target.value)} required /></label>
      <fieldset className={styles.group}><legend>Actividades concretas</legend>
        <label className={styles.field}>Filtrar actividades por tipo
          <select value={activityTypeFilter} onChange={event => { setActivityTypeFilter(event.target.value); setSelectedActivityId(""); }}>
            <option value="">Todos los tipos</option>
            {types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
          </select>
        </label>
        <section className={styles.activityBrowser} aria-label="Actividades disponibles">
          <h3>Actividades disponibles</h3>
          <details className={styles.activityDropdown} ref={activityDropdown} onKeyDown={event => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}>
            <summary aria-label={`Seleccionar actividad${selectedActivity ? `: ${selectedActivity.name} — ${selectedActivity.typeName}` : ""}`}>
              {selectedActivity ? `${selectedActivity.name} — ${selectedActivity.typeName}` : "Selecciona una actividad"}
            </summary>
            <div className={styles.activityDropdownContent}>
              <label className={styles.field}>Buscar actividad
                <input type="search" value={activitySearch} onChange={event => setActivitySearch(event.target.value)}
                  onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
                  placeholder="Buscar por nombre" />
              </label>
              {activities.length === 0 ? <p>No hay actividades disponibles.</p> : matchingActivities.length === 0
                ? <p role="status">No se encontraron actividades con esos filtros.</p>
                : <>
                  <p role="status">{matchingActivities.length} {matchingActivities.length === 1 ? "actividad encontrada" : "actividades encontradas"}.</p>
                  <ul className={styles.activityResults} aria-label="Actividades disponibles">
                    {matchingActivities.map(activity => {
                      const alreadyAdded = !activity.isPlaceholder && items.some(item => item.activityId === activity.id);
                      return <li key={activity.id}>
                        <button type="button" className={styles.activityOption} disabled={alreadyAdded}
                          aria-label={`Seleccionar ${activity.name} — ${activity.typeName}`} onClick={() => selectActivity(activity)}>
                          <span className={styles.activityDescription}><strong>{activity.name}</strong><span>{activity.typeName}</span>
                            {alreadyAdded && <span>Ya agregada</span>}</span>
                        </button>
                      </li>;
                    })}
                  </ul>
                </>}
            </div>
          </details>
          <button type="button" className={styles.secondaryButton} disabled={!canAddActivity}
            onClick={() => { if (selectedActivity) addActivity(selectedActivity); }}>Agregar actividad</button>
          {selectedActivity && !canAddActivity && <p>Ya agregada</p>}
        </section>
        <p><strong>Actividades agregadas</strong></p>
        {items.length === 0 ? <p>No hay actividades agregadas.</p> : <ul className={styles.units}>
          {items.map(item => <li key={item.key}><span>{item.name}</span><button type="button" className={styles.removeButton}
            aria-label={`Quitar ${item.name}`} onClick={() => setItems(current => current.filter(entry => entry.key !== item.key))}>Quitar</button></li>)}
        </ul>}
      </fieldset>
      <fieldset className={styles.group}><legend>Requisitos por tipo</legend>
        <p>Representan actividades que se seleccionarán después.</p>
        <label className={styles.field}>Tipo de actividad<select value={selectedRequirementType ? typeId : ""} onChange={event => setTypeId(event.target.value)}>
          <option value="">Selecciona un tipo</option>{eligibleRequirementTypes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        {eligibleRequirementTypes.length === 0 && <p>No hay tipos habilitados para espacios reservados.</p>}
        <button type="button" className={styles.secondaryButton} onClick={addRequirement} disabled={!selectedRequirementType}>Agregar requisito</button>
        {requirements.length > 0 && <ul className={styles.units}>{requirements.map(item => <li key={item.key}><span>{item.name}</span>
          <button type="button" className={styles.removeButton} aria-label={`Quitar requisito ${item.name}`}
            onClick={() => setRequirements(current => current.filter(entry => entry.key !== item.key))}>Quitar</button></li>)}</ul>}
      </fieldset>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}><button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
        <button type="button" className={styles.secondaryButton} disabled={saving} onClick={onCancel}>Cancelar</button></div>
    </form>
  </section>;
}
