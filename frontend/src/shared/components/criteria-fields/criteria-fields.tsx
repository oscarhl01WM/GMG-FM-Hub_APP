"use client";

import { useId } from "react";
import styles from "./criteria-fields.module.css";

export type CriterionKind = "minimumGrade" | "attendance" | "passFail" | "modules";
export type ActivityCriterion = { kind: CriterionKind; minimum: number | null };

const choices: { kind: CriterionKind; label: string }[] = [
  { kind: "minimumGrade", label: "Nota mínima" },
  { kind: "attendance", label: "Asistencia" },
  { kind: "passFail", label: "Aprobado/reprobado" },
  { kind: "modules", label: "Completitud de módulos" },
];

type Props = {
  value: ActivityCriterion[];
  onChange: (criteria: ActivityCriterion[]) => void;
  disabled?: boolean;
  allowEmpty?: boolean;
  allowModules?: boolean;
};

/** Selecciona un criterio; el servidor valida nuevamente su valor y alcance. */
export function CriteriaFields({ value, onChange, disabled = false, allowEmpty = true, allowModules = true }: Props) {
  const groupName = useId();
  const selected = value[0];

  return <fieldset className={styles.criteria} disabled={disabled}>
    <legend>Criterio de aprobación{!allowEmpty && " (obligatorio)"}</legend>
    {allowEmpty && <label className={styles.choice}>
      <input type="radio" name={groupName} checked={!selected} onChange={() => onChange([])} /> Sin criterio
    </label>}
    {choices.filter(choice => allowModules || choice.kind !== "modules").map(choice => <div key={choice.kind}>
      <label className={styles.choice}>
        <input type="radio" name={groupName} required={!allowEmpty} checked={selected?.kind === choice.kind}
          onChange={() => onChange([{ kind: choice.kind, minimum: choice.kind === "minimumGrade" ? 70 : null }])} />
        {" "}{choice.label}
      </label>
      {choice.kind === "minimumGrade" && selected?.kind === choice.kind && <label className={styles.minimum}>
        {" "}Nota mínima (0 a 100)
        <input type="number" min="0" max="100" step="0.01" required value={selected.minimum ?? ""}
          onChange={event => onChange([{ ...selected, minimum: event.target.value === "" ? null : Number(event.target.value) }])} />
      </label>}
    </div>)}
  </fieldset>;
}
