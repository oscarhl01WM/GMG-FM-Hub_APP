"use client";

type SendStatus = "not_requested" | "pending" | "confirmed" | "already_present" | "failed_not_applied" | "unknown" | "cancelled";
type Props = { ready: boolean; dirty: boolean; status: SendStatus; busy?: boolean; onSend: () => void };

export function SendResultButton({ ready, dirty, status, busy = false, onSend }: Props) {
  if (status === "confirmed" || status === "already_present") {
    const label = status === "confirmed" ? "Último envío confirmado" : "Ya estaba en HubSpot";
    return <span role="img" aria-label={label} title={label}>✓</span>;
  }
  if (!ready || dirty || status === "pending" || status === "unknown") return null;
  return <button type="button" aria-label="Enviar a HubSpot" title="Enviar a HubSpot" disabled={busy} onClick={onSend}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 16V3m-5 5 5-5 5 5M4 17v3h16v-3" />
    </svg>
  </button>;
}
