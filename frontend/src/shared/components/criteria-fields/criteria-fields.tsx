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
  variant?: "default" | "cards";
  error?: string;
};

/** Selecciona un criterio; el servidor valida nuevamente su valor y alcance. */
export function CriteriaFields({ value, onChange, disabled = false, allowEmpty = true, allowModules = true, variant = "default", error }: Props) {
  const groupName = useId();
  const selected = value[0];
  const errorId = `${groupName}-error`;
  const descriptions: Record<CriterionKind, string> = {
    minimumGrade: "La actividad requiere alcanzar una nota mínima.",
    attendance: "Registra la asistencia de la persona.",
    passFail: "La actividad se evalúa como aprobada o reprobada.",
    modules: "Se evalúa la completitud de sus módulos.",
  };

  if (variant === "cards") return <fieldset className={styles.cardGroup} disabled={disabled} aria-describedby={error ? errorId : undefined}>
    <legend>Criterio de aprobación{!allowEmpty && " (obligatorio)"}</legend>
    <div className={styles.cardGrid}>
      {allowEmpty && <div className={`${styles.card} ${!selected ? styles.cardSelected : ""}`}>
        <label className={styles.cardChoice}>
          <input type="radio" name={groupName} checked={!selected} onChange={() => onChange([])} />
          <span><strong>Sin criterio</strong></span>
        </label>
      </div>}
      {choices.filter(choice => allowModules || choice.kind !== "modules").map(choice => <div key={choice.kind} className={`${styles.card} ${selected?.kind === choice.kind ? styles.cardSelected : ""} ${choice.kind === "minimumGrade" && selected?.kind === choice.kind ? styles.cardWithMinimum : ""}`}>
        <label className={styles.cardChoice}>
          <input type="radio" name={groupName} aria-label={choice.label} aria-describedby={`${groupName}-${choice.kind}`} required={!allowEmpty} checked={selected?.kind === choice.kind}
            onChange={() => onChange([{ kind: choice.kind, minimum: choice.kind === "minimumGrade" ? 70 : null }])} />
          <span><strong>{choice.label}</strong><span id={`${groupName}-${choice.kind}`} className={styles.cardDescription}>{descriptions[choice.kind]}</span></span>
        </label>
        {choice.kind === "minimumGrade" && selected?.kind === choice.kind && <label className={styles.cardMinimum}>
          <span>Nota mínima (0 a 100)</span>
          <input type="number" min="0" max="100" step="0.01" required value={selected.minimum ?? ""} aria-invalid={!!error} aria-describedby={error ? errorId : undefined}
            onChange={event => onChange([{ ...selected, minimum: event.target.value === "" ? null : Number(event.target.value) }])} />
        </label>}
      </div>)}
    </div>
    {error && <p className={styles.inlineError} id={errorId}>{error}</p>}
  </fieldset>;

  return <fieldset className={styles.criteria} disabled={disabled} aria-describedby={error ? errorId : undefined}>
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
        <input type="number" min="0" max="100" step="0.01" required value={selected.minimum ?? ""} aria-invalid={!!error} aria-describedby={error ? errorId : undefined}
          onChange={event => onChange([{ ...selected, minimum: event.target.value === "" ? null : Number(event.target.value) }])} />
      </label>}
    </div>)}
    {error && <p className={styles.inlineError} id={errorId}>{error}</p>}
  </fieldset>;
}
