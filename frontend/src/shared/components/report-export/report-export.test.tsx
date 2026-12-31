import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ReportExport } from "./report-export";
import { downloadReportExport, requestReportExport, ReportExportError } from "@/shared/utils/report-export/report-export-client";

jest.mock("@/shared/utils/report-export/report-export-client", () => ({
  requestReportExport: jest.fn(),
  downloadReportExport: jest.fn(),
  ReportExportError: class extends Error {
    constructor(public readonly code: string, message: string) { super(message); }
  },
}));

afterEach(() => jest.resetAllMocks());

it("descarga el archivo generado para la selección actual", async () => {
  const blob = new Blob(["xlsx"]);
  jest.mocked(requestReportExport).mockResolvedValue({ state: "ready", blob });
  render(<ReportExport report="activity-tracking" filters={{ period: "2024" }} columns={["route", "assigned"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
  await waitFor(() => expect(downloadReportExport).toHaveBeenCalledWith(blob, "activity-tracking"));
  expect(jest.mocked(requestReportExport).mock.calls[0][1]).toEqual({
    filters: { period: "2024" }, columns: ["route", "assigned"], acceptPartial: false,
  });
});

it("advierte parcialidad y conserva filtros y columnas al continuar", async () => {
  const blob = new Blob(["xlsx"]);
  jest.mocked(requestReportExport).mockResolvedValueOnce({ state: "partial" }).mockResolvedValueOnce({ state: "ready", blob });
  const view = render(<ReportExport report="activity-tracking" filters={{ period: "2024" }} columns={["route"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog).toHaveTextContent("pueden faltar");
  view.rerender(<ReportExport report="activity-tracking" filters={{ period: "2025" }} columns={["assigned"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Continuar exportación" }));
  await waitFor(() => expect(downloadReportExport).toHaveBeenCalledWith(blob, "activity-tracking"));
  expect(jest.mocked(requestReportExport).mock.calls[1][1]).toEqual({
    filters: { period: "2024" }, columns: ["route"], acceptPartial: true,
  });
});

it("permite cancelar la advertencia sin descargar y recupera el foco", async () => {
  jest.mocked(requestReportExport).mockResolvedValue({ state: "partial" });
  render(<ReportExport report="activity-tracking" filters={{}} columns={["route"]} />);
  const trigger = screen.getByRole("button", { name: "Exportar a Excel" });
  fireEvent.click(trigger);
  await screen.findByRole("alertdialog");
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(downloadReportExport).not.toHaveBeenCalled();
  expect(trigger).toHaveFocus();
});

it("informa errores y permite reintentar", async () => {
  jest.mocked(requestReportExport).mockRejectedValueOnce(new ReportExportError("export_failed", "No fue posible generar el archivo."));
  render(<ReportExport report="activity-tracking" filters={{}} columns={["route"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible generar");
  expect(screen.getByRole("button", { name: "Exportar a Excel" })).toBeEnabled();
});

it("permite cancelar una preparación en curso", async () => {
  let activeSignal: AbortSignal | undefined;
  jest.mocked(requestReportExport).mockImplementation((_report, _payload, signal) => {
    activeSignal = signal;
    return new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(new DOMException("Cancelado", "AbortError")), { once: true });
    });
  });
  render(<ReportExport report="activity-tracking" filters={{}} columns={["route"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Preparando");
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(activeSignal?.aborted).toBe(true);
  expect(downloadReportExport).not.toHaveBeenCalled();
});

it("cierra la advertencia con Escape y devuelve el foco", async () => {
  jest.mocked(requestReportExport).mockResolvedValue({ state: "partial" });
  render(<ReportExport report="activity-tracking" filters={{}} columns={["route"]} />);
  const trigger = screen.getByRole("button", { name: "Exportar a Excel" });
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("alertdialog");
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

it("deshabilita la exportación cuando no hay resultados confirmados", () => {
  render(<ReportExport report="activity-tracking" filters={{}} columns={["route"]} disabled />);
  expect(screen.getByRole("button", { name: "Exportar a Excel" })).toBeDisabled();
});
