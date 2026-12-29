"use client";

type Props = {
  confirmedAt: string | null;
  correcting: boolean;
  onCorrect: () => void;
  disabled?: boolean;
};

/** Se presenta únicamente cuando el servidor devuelve evidencia de envío confirmado. */
export function ResultCorrection({ confirmedAt, correcting, onCorrect, disabled = false }: Props) {
  const date = confirmedAt ? new Date(confirmedAt) : null;
  const validDate = date && !Number.isNaN(date.getTime()) ? date : null;
  return <section aria-label="Corrección después de un envío">
    <p><strong>Último envío confirmado</strong>{validDate && <>: <time dateTime={confirmedAt!}>
      {new Intl.DateTimeFormat("es-CR", { dateStyle: "medium", timeStyle: "short" }).format(validDate)}
    </time></>}</p>
    {correcting ? <p role="alert">Cualquier corrección a los campos enviados o de aprobación deberá replicarse manualmente en HubSpot.</p>
      : <button className="action-button" type="button" disabled={disabled} onClick={onCorrect}>Corregir</button>}
  </section>;
}