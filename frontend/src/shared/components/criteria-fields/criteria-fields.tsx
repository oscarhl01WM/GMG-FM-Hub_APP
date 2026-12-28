"use client";

export type CriterionKind = "minimumGrade" | "attendance" | "passFail" | "modules";
export type ActivityCriterion = { kind: CriterionKind; minimum: number | null };

const choices: { kind: CriterionKind; label: string }[] = [
  { kind: "minimumGrade", label: "Nota mínima" },
  { kind: "attendance", label: "Asistencia" },
  { kind: "passFail", label: "Aprobado/reprobado" },
  { kind: "modules", label: "Completitud de módulos" },
];

type Props = { value: ActivityCriterion[]; onChange: (criteria: ActivityCriterion[]) => void; disabled?: boolean };

/** Configura categorías sin evaluar resultados ni anticipar reglas pendientes. */
export function CriteriaFields({ value, onChange, disabled = false }: Props) {
  function toggle(kind: CriterionKind, enabled: boolean) {
    onChange(enabled ? [...value, { kind, minimum: null }] : value.filter(item => item.kind !== kind));
  }

  return <fieldset disabled={disabled}>
    <legend>Criterios de aprobación</legend>
    <p>Los detalles de evaluación se completarán en el seguimiento de actividades.</p>
    {choices.map(choice => {
      const selected = value.find(item => item.kind === choice.kind);
      return <div key={choice.kind}>
        <label>
          <input type="checkbox" checked={!!selected} onChange={event => toggle(choice.kind, event.target.checked)} />
          {" "}{choice.label}
        </label>
        {choice.kind === "minimumGrade" && selected && <label>
          {" "}Nota mínima (0 a 100)
          <input type="number" min="0" max="100" step="any" required value={selected.minimum ?? ""}
            onChange={event => {
              const raw = event.target.value;
              onChange(value.map(item => item.kind === "minimumGrade" ?
                { ...item, minimum: raw === "" ? null : Number(raw) } : item));
            }} />
        </label>}
      </div>;
    })}
  </fieldset>;
}
