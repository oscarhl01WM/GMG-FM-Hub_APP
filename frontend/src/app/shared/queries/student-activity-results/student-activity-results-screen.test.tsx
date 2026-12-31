import { render, screen, within } from "@testing-library/react";
import { getStudentActivityResults } from "./student-activity-results-client";
import { StudentActivityResultsScreen } from "./student-activity-results-screen";

jest.mock("./student-activity-results-client", () => ({ getStudentActivityResults: jest.fn() }));

it("presenta el resultado por negocio sin controles operativos", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValue({
    items: [{ rowId: "1", student: { state: "available", value: "Estudiante de prueba" },
      identification: { state: "missing" }, businessState: "Activo", period: { state: "available", value: "2024" },
      coordination: { state: "available", value: "Coordinación" }, activity: { name: "Curso", type: "Formación" },
      route: { state: "none" }, criterion: { state: "available", value: "approved" },
      capture: { state: "available", value: "incomplete" }, activityCompletion: { state: "available", value: "not_completed" },
      result: { state: "available", value: "85" }, modules: { state: "available", items: [] },
      fields: { state: "available", items: [{ name: "Comentario", required: true, value: { state: "missing" } }] } }],
    page: 1, pageSize: 25, totalItems: 1, totalPages: 1, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false, oldestAffectedAtUtc: null },
  });
  render(<StudentActivityResultsScreen />);
  const row = (await screen.findByText("Estudiante de prueba")).closest("tr")!;
  expect(within(row).getByText("2024")).toBeInTheDocument();
  expect(within(row).getByText("Curso")).toBeInTheDocument();
  expect(within(row).getByText("Sin ruta")).toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /guardar|retirar|enviar/i })).not.toBeInTheDocument();
});
