import { requestReportExport } from "@/shared/utils/report-export/report-export-client";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getActivityTrackingReport } from "./activity-tracking-client";
import { ActivityTrackingScreen } from "./activity-tracking-screen";

jest.mock("./activity-tracking-client", () => ({ getActivityTrackingReport: jest.fn() }));

jest.mock("@/shared/utils/report-export/report-export-client", () => ({
  requestReportExport: jest.fn(), downloadReportExport: jest.fn(),
  ReportExportError: class extends Error {},
}));

it("permite seleccionar columnas agregadas sin mostrar estudiantes", async () => {
  jest.mocked(getActivityTrackingReport).mockResolvedValue({
    items: [{ routeId: "route", routeName: "Ruta sintética", activityId: "activity", activityName: "Curso sintético",
      activityTypeId: "type", activityTypeName: "Tipo", assigned: 4, inProgress: 3, completed: 1 }],
    page: 1, pageSize: 25, totalRows: 1, totalPages: 1,
    filters: { periods: [], routes: [], activityTypes: [], coordinators: [] },
    dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null },
  });
  jest.mocked(requestReportExport).mockResolvedValue({ state: "ready", blob: new Blob(["xlsx"]) });
  render(<ActivityTrackingScreen />);
  const row = (await screen.findByText("Curso sintético")).closest("tr")!;
  const table = screen.getByRole("table");
  const options = screen.getByRole("group", { name: "Opciones de tabla" });
  expect(within(options).getByRole("button", { name: "Columnas" })).toBeInTheDocument();
  expect(within(options).getByRole("button", { name: "Exportar a Excel" })).toBeInTheDocument();
  expect(within(options).getByLabelText("Filas por página")).toBeInTheDocument();
  expect(table).toHaveStyle({ minWidth: "48rem" });
  fireEvent.click(screen.getByText("Columnas"));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Asignados" }));
  expect(table).toHaveStyle({ minWidth: "40rem" });
  expect(screen.queryByRole("columnheader", { name: "Asignados" })).not.toBeInTheDocument();
  expect(within(row).queryByText("4")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
  await waitFor(() => expect(requestReportExport).toHaveBeenCalledWith("activity-tracking",
    expect.objectContaining({ columns: expect.not.arrayContaining(["assigned"]) }), expect.any(AbortSignal)));
  expect(screen.queryByRole("checkbox", { name: "Columna: Estudiante" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Asignados" }));
  expect(within(row).getByText("4")).toBeInTheDocument();
});
