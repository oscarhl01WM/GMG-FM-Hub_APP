import { requestReportExport } from "@/shared/utils/report-export/report-export-client";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getStudentRouteProgress } from "./student-route-progress-client";
import { StudentRouteProgressScreen } from "./student-route-progress-screen";

jest.mock("./student-route-progress-client", () => ({ getStudentRouteProgress: jest.fn() }));

jest.mock("@/shared/utils/report-export/report-export-client", () => ({
  requestReportExport: jest.fn(), downloadReportExport: jest.fn(),
  ReportExportError: class extends Error {},
}));

it("permite ocultar y recuperar columnas sin cambiar filtros ni paginación", async () => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [{ rowId: "1", student: { state: "available", value: "Persona sintética" },
      localStudentId: { state: "available", value: "local-123" }, firstName: { state: "available", value: "Ana" }, lastName: { state: "available", value: "Pérez" }, email: { state: "available", value: "ana@example.invalid" }, phone: { state: "available", value: "88889999" },
      identification: { state: "available", value: "00123" }, specialty: { state: "missing" },
      coordination: { state: "missing" }, period: { state: "missing" }, businessState: "Activo",
      currentRoute: { status: "no_route", name: null, versionId: null, versionNumber: null },
      routeProgress: { status: "no_route", completed: null, total: null, percentage: 0 }, trackingStatus: "no_route" }],
    page: 1, pageSize: 25, totalItems: 1, totalPages: 1, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false },
  });
  jest.mocked(requestReportExport).mockResolvedValue({ state: "ready", blob: new Blob(["xlsx"]) });
  render(<StudentRouteProgressScreen />);
  const row = (await screen.findByText("Persona sintética")).closest("tr")!;
  const table = screen.getByRole("table");
  const options = screen.getByRole("group", { name: "Opciones de tabla" });
  expect(within(options).getByRole("button", { name: "Columnas" })).toBeInTheDocument();
  expect(within(options).getByRole("button", { name: "Exportar a Excel" })).toBeInTheDocument();
  expect(within(options).getByLabelText("Filas por página")).toBeInTheDocument();
  expect(table).toHaveStyle({ minWidth: "72rem" });
  expect(screen.queryByRole("columnheader", { name: "Correo" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByText("Columnas"));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: ID de estudiante" }));
  expect(within(row).getByText("local-123")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: ID de estudiante" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Correo" }));
  expect(within(row).getByText("ana@example.invalid")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
  await waitFor(() => expect(requestReportExport).toHaveBeenCalledWith("student-route-progress",
    expect.objectContaining({ columns: expect.arrayContaining(["email"]) }), expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Correo" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Identificación" }));
  expect(table).toHaveStyle({ minWidth: "64rem" });
  expect(screen.queryByRole("columnheader", { name: "Identificación" })).not.toBeInTheDocument();
  expect(within(row).queryByText("00123")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Estado del negocio")).toHaveValue("Activo");
  expect(screen.getByLabelText("Filas por página")).toHaveValue("25");
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Identificación" }));
  expect(within(row).getByText("00123")).toBeInTheDocument();
});
