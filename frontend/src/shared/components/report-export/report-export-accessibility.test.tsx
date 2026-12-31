import { fireEvent, render, screen, within } from "@testing-library/react";
import { ReportExport } from "./report-export";
import { requestReportExport } from "@/shared/utils/report-export/report-export-client";

jest.mock("@/shared/utils/report-export/report-export-client", () => ({
  requestReportExport: jest.fn(),
  downloadReportExport: jest.fn(),
  ReportExportError: class extends Error {},
}));

afterEach(() => jest.resetAllMocks());

it.each(["student-route-progress", "activity-tracking", "student-activity-results"] as const)(
  "mantiene etiquetas y diálogo accesible para %s", async (report) => {
    jest.mocked(requestReportExport).mockResolvedValue({ state: "partial" });
    render(<ReportExport report={report} filters={{}} columns={["student"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Resultado parcial" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription(/pueden faltar filas o datos/i);
    expect(within(dialog).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(within(dialog).getByRole("button", { name: "Continuar exportación" })).toBeEnabled();
  },
);

it("mantiene el foco dentro del aviso con Tab y restaura el disparador con Escape", async () => {
  jest.mocked(requestReportExport).mockResolvedValue({ state: "partial" });
  render(<ReportExport report="activity-tracking" filters={{}} columns={["route"]} />);
  const trigger = screen.getByRole("button", { name: "Exportar a Excel" });
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("alertdialog", { name: "Resultado parcial" });
  const cancel = within(dialog).getByRole("button", { name: "Cancelar" });
  const proceed = within(dialog).getByRole("button", { name: "Continuar exportación" });
  fireEvent.keyDown(cancel, { key: "Tab", shiftKey: true });
  expect(proceed).toHaveFocus();
  fireEvent.keyDown(proceed, { key: "Tab" });
  expect(cancel).toHaveFocus();
  fireEvent.keyDown(cancel, { key: "Escape" });
  expect(trigger).toHaveFocus();
});
