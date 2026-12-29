import styles from "./route-review.module.css";

export type ReviewRequirement = {
  unitId: string;
  typeName: string;
  disposition: "reuse" | "pending";
  activityId?: string | null;
  activityName?: string | null;
  catalogDate?: string | null;
  presentationLabel?: string | null;
  approvalState?: "approved" | "not_approved" | null;
};

type Props = {
  units: readonly ReviewRequirement[];
  onExclude?: (activityId: string) => void;
  disabled?: boolean;
};

/** Presenta etiquetas calculadas por el servidor sin mostrar las identidades internas. */
export function RouteUnitList({ units, onExclude, disabled = false }: Props) {
  if (units.length === 0) return <p className={styles.emptyState}>Esta ruta no tiene espacios reservados.</p>;
  return (
    <>
    {units.some((unit) => unit.disposition === "pending") && <p>Los espacios pendientes se pueden completar desde la ficha del estudiante después de asignar la ruta.</p>}
    <ul className={styles.list}>
      {units.map((unit) => {
        const label = [unit.activityName, unit.typeName, unit.presentationLabel].filter(Boolean).join(" — ");
        return (
          <li key={unit.unitId} aria-label={label} className={`${styles.item} ${styles.previewItem}`}>
            <div>
              <strong>{unit.typeName}</strong>
              <p className={`${styles.status} ${unit.disposition === "pending" ? styles.statusPending : styles.statusReady}`}>{unit.disposition === "pending" ? "Pendiente" : `Vinculada: ${unit.activityName ?? "Actividad existente"}`}</p>
              {unit.presentationLabel && <p>{unit.presentationLabel}</p>}
              {unit.presentationLabel && !unit.catalogDate && <p>Sin más detalles disponibles en el catálogo.</p>}
              {unit.approvalState === "approved" && <p>Aprobada</p>}
              {unit.approvalState === "not_approved" && <p>No aprobada</p>}
            </div>
            {unit.disposition === "reuse" && unit.activityId && onExclude && (
              <button className={styles.removeButton} type="button" disabled={disabled} onClick={() => onExclude(unit.activityId!)}
                aria-label={`Quitar ${unit.activityName ?? "actividad existente"} — ${unit.typeName}${unit.presentationLabel ? ` — ${unit.presentationLabel}` : ""}`}>
                Quitar
              </button>
            )}
          </li>
        );
      })}
    </ul>
    </>
  );
}
