"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  downloadReportExport, ReportExportError, requestReportExport,
  type ExportFilters, type ReportExportRequest, type ReportName,
} from "@/shared/utils/report-export/report-export-client";
import styles from "./report-export.module.css";

type Props = { report: ReportName; filters: ExportFilters; columns: readonly string[]; disabled?: boolean };
type Status = "idle" | "loading" | "partial" | "error";
type Pending = { report: ReportName; request: ReportExportRequest };

/** Control compartido; captura la selección antes de iniciar el primer intento. */
export function ReportExport({ report, filters, columns, disabled = false }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const pending = useRef<Pending | null>(null);
  const controller = useRef<AbortController | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => () => { controller.current?.abort(); }, []);
  useEffect(() => {
    if (status === "partial") cancelButton.current?.focus();
    if (status === "idle" && restoreFocus.current) {
      restoreFocus.current = false;
      trigger.current?.focus();
    }
  }, [status]);

  function cancel() {
    controller.current?.abort();
    controller.current = null;
    pending.current = null;
    setMessage("");
    restoreFocus.current = true;
    setStatus("idle");
  }

  async function execute(snapshot: Pending, acceptPartial: boolean) {
    const active = new AbortController();
    controller.current = active;
    setMessage("");
    setStatus("loading");
    try {
      const result = await requestReportExport(snapshot.report, { ...snapshot.request, acceptPartial }, active.signal);
      if (active.signal.aborted) return;
      if (result.state === "partial") {
        setStatus("partial");
        return;
      }
      downloadReportExport(result.blob, snapshot.report);
      pending.current = null;
      restoreFocus.current = true;
      setStatus("idle");
    } catch (error) {
      if (active.signal.aborted) return;
      setMessage(error instanceof ReportExportError ? error.message : "No fue posible generar el archivo.");
      setStatus("error");
    } finally {
      if (controller.current === active) controller.current = null;
    }
  }

  function start() {
    const snapshot: Pending = {
      report,
      request: { filters: { ...filters }, columns: [...columns], acceptPartial: false },
    };
    pending.current = snapshot;
    void execute(snapshot, false);
  }

  return (
    <div className={styles.export}>
      <button ref={trigger} className="action-button" type="button"
        disabled={disabled || status === "loading" || status === "partial"} onClick={start}>
        Exportar a Excel
      </button>
      {status === "loading" && <div role="status" className={styles.loading}>
        <span>Preparando exportación…</span>
        <button className="action-button" type="button" onClick={cancel}>Cancelar</button>
      </div>}
      {status === "error" && <p role="alert" className={styles.error}>{message}</p>}
      {status === "partial" && <div className={styles.backdrop}>
        <div role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}
          className={styles.dialog} onKeyDown={(event) => {
            if (event.key === "Escape") { event.preventDefault(); cancel(); }
            if (event.key === "Tab" && event.shiftKey && document.activeElement === cancelButton.current) {
              event.preventDefault(); continueButton.current?.focus();
            } else if (event.key === "Tab" && !event.shiftKey && document.activeElement === continueButton.current) {
              event.preventDefault(); cancelButton.current?.focus();
            }
          }}>
          <h3 id={titleId}>Resultado parcial</h3>
          <p id={descriptionId}>Los resultados están incompletos; pueden faltar filas o datos. ¿Deseas continuar con las filas disponibles?</p>
          <div className={styles.actions}>
            <button ref={cancelButton} className="action-button" type="button" onClick={cancel}>Cancelar</button>
            <button ref={continueButton} className="action-button" type="button"
              onClick={() => { if (pending.current) void execute(pending.current, true); }}>
              Continuar exportación
            </button>
          </div>
        </div>
      </div>}
    </div>
  );
}
