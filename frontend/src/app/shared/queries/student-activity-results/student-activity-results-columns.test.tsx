import { requestReportExport } from "@/shared/utils/report-export/report-export-client";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getStudentActivityResults } from "./student-activity-results-client";
import { StudentActivityResultsScreen } from "./student-activity-results-screen";

jest.mock("./student-activity-results-client", () => ({ getStudentActivityResults: jest.fn() }));

jest.mock("@/shared/utils/report-export/report-export-client", () => ({
  requestReportExport: jest.fn(), downloadReportExport: jest.fn(),
  ReportExportError: class extends Error {},
}));

it("oculta y recupera una columna compuesta sin alterar la consulta", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValue({
    items: [{ rowId: "1", student: { state: "available", value: "Persona sintética" },
      localStudentId: { state: "available", value: "local-123" }, firstName: { state: "available", value: "Ana" }, lastName: { state: "available", value: "Pérez" }, email: { state: "available", value: "ana@example.invalid" }, phone: { state: "available", value: "88889999" },
      identification: { state: "missing" }, businessState: "Activo", period: { state: "missing" },
      coordination: { state: "missing" }, activity: { name: "Curso", type: "Formación" },
      route: { state: "none" }, criterion: { state: "available", value: "approved" },
      capture: { state: "available", value: "complete" }, activityCompletion: { state: "available", value: "completed" },
      result: { state: "available", value: "85" }, modules: { state: "available", items: [] },
      fields: { state: "available", items: [{ name: "Comentario sintético", required: true, value: { state: "missing" } }] } }],
    page: 1, pageSize: 25, totalItems: 1, totalPages: 1, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false, oldestAffectedAtUtc: null },
  });
  jest.mocked(requestReportExport).mockResolvedValue({ state: "ready", blob: new Blob(["xlsx"]) });
  render(<StudentActivityResultsScreen />);
  const row = (await screen.findByText("Persona sintética")).closest("tr")!;
  const table = screen.getByRole("table");
  const options = screen.getByRole("group", { name: "Opciones de tabla" });
  expect(within(options).getByRole("button", { name: "Columnas" })).toBeInTheDocument();
  expect(within(options).getByRole("button", { name: "Exportar a Excel" })).toBeInTheDocument();
  expect(within(options).getByLabelText("Filas por página")).toBeInTheDocument();
  expect(table).toHaveStyle({ minWidth: "96rem" });
  expect(screen.queryByRole("columnheader", { name: "Correo" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByText("Columnas"));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: ID de estudiante" }));
  expect(within(row).getByText("local-123")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: ID de estudiante" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Correo" }));
  expect(within(row).getByText("ana@example.invalid")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
  await waitFor(() => expect(requestReportExport).toHaveBeenCalledWith("student-activity-results",
    expect.objectContaining({ columns: expect.arrayContaining(["email"]) }), expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Correo" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Campos especiales" }));
  expect(table).toHaveStyle({ minWidth: "88rem" });
  expect(screen.queryByRole("columnheader", { name: "Campos especiales" })).not.toBeInTheDocument();
  expect(within(row).queryByText(/Comentario sintético/)).not.toBeInTheDocument();
  expect(screen.getByLabelText("Estado del negocio")).toHaveValue("Activo");
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Campos especiales" }));
  expect(within(row).getByText(/Comentario sintético/)).toBeInTheDocument();
});
