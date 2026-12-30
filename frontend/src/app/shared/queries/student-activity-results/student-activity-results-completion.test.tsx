import { render, screen, within } from "@testing-library/react";
import { getStudentActivityResults } from "./student-activity-results-client";
import { StudentActivityResultsScreen } from "./student-activity-results-screen";

jest.mock("./student-activity-results-client", () => ({ getStudentActivityResults: jest.fn() }));

it("distingue criterio aprobado de captura incompleta y actividad no completada", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValue({ items: [{ rowId: "1",
    student: { state: "available", value: "Estudiante de prueba" }, identification: { state: "missing" },
    businessState: "Activo", period: { state: "missing" }, coordination: { state: "missing" },
    activity: { name: "Curso", type: "Tipo" }, route: { state: "none" },
    criterion: { state: "available", value: "approved" }, capture: { state: "available", value: "incomplete" },
    activityCompletion: { state: "available", value: "not_completed" }, result: { state: "available", value: "80" },
    modules: { state: "available", items: [] }, fields: { state: "available", items: [] } }],
    page: 1, pageSize: 25, totalItems: 1, totalPages: 1, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false, oldestAffectedAtUtc: null } });
  render(<StudentActivityResultsScreen />);
  const row = (await screen.findByText("Estudiante de prueba")).closest("tr")!;
  expect(within(row).getByText("Aprobado")).toBeInTheDocument();
  expect(within(row).getByText("Faltan datos")).toBeInTheDocument();
  expect(within(row).getByText("No")).toBeInTheDocument();
});
