import { render, screen, within } from "@testing-library/react";
import { getStudentRouteProgress } from "./student-route-progress-client";
import { StudentRouteProgressScreen } from "./student-route-progress-screen";

jest.mock("./student-route-progress-client", () => ({ getStudentRouteProgress: jest.fn() }));

it("muestra el avance por negocio sin controles operativos", async () => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [{ rowId: "1", student: { state: "available", value: "Estudiante de prueba" },
      identification: { state: "missing" }, specialty: { state: "available", value: "Informática" },
      businessState: "Activo", period: { state: "available", value: "2024" }, coordination: { state: "missing" },
      currentRoute: { status: "no_route", name: null, versionId: null, versionNumber: null },
      routeProgress: { status: "no_route", completed: null, total: null, percentage: 0 }, trackingStatus: "no_route" }],
    page: 1, pageSize: 25, totalItems: 1, totalPages: 1, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false },
  });
  render(<StudentRouteProgressScreen />);
  const row = (await screen.findByText("Estudiante de prueba")).closest("tr")!;
  expect(within(row).getByText("0 %")).toBeInTheDocument();
  expect(within(row).getAllByText("Sin ruta")).toHaveLength(2);
  expect(screen.getByLabelText("Estado del negocio")).toHaveValue("Activo");
  expect(screen.getByLabelText("Estado de seguimiento")).toHaveValue("");
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /guardar|retirar|enviar/i })).not.toBeInTheDocument();
});

it("distingue un resultado vacío parcial de una ausencia confirmada", async () => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [], page: 1, pageSize: 25, totalItems: 0, totalPages: 0, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: true, outdated: false },
  });
  render(<StudentRouteProgressScreen />);
  expect(await screen.findByText(/No hay coincidencias confirmadas/)).toBeInTheDocument();
  expect(screen.queryByText("No hay estudiantes para los filtros seleccionados.")).not.toBeInTheDocument();
});
