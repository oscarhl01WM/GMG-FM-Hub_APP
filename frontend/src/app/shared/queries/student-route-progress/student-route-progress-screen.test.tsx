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

it("mantiene resultados completos cuando solo faltan opciones de ruta", async () => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [], page: 1, pageSize: 25, totalItems: 0, totalPages: 0, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: true, resultsPartial: false, routeOptionsPartial: true, outdated: false },
  });
  render(<StudentRouteProgressScreen />);
  expect(await screen.findByText("No hay estudiantes para los filtros seleccionados.")).toBeInTheDocument();
  expect(screen.getByText("Total: 0")).toBeInTheDocument();
  expect(screen.getByText("Las opciones de filtro pueden estar incompletas.")).toBeInTheDocument();
  expect(screen.queryByText(/Los resultados y totales pueden estar incompletos/)).not.toBeInTheDocument();
});

it.each([
  ["green", "Hasta 10 % de actividades evaluadas reprobadas"],
  ["yellow", "Más de 10 % y hasta 30 % de actividades evaluadas reprobadas"],
  ["orange", "Más de 30 % y hasta 60 % de actividades evaluadas reprobadas"],
  ["red", "Más de 60 % de actividades evaluadas reprobadas"],
])("explica el estado %s y no aproxima porcentajes exactos", async (trackingStatus, description) => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [{ rowId: "1", student: { state: "available", value: "Persona de prueba" },
      identification: { state: "missing" }, specialty: { state: "missing" },
      businessState: "Activo", period: { state: "missing" }, coordination: { state: "missing" },
      currentRoute: { status: "available", name: "Ruta", versionId: "1", versionNumber: 1 },
      routeProgress: { status: "available", completed: 161, total: 250, percentage: 64.4 }, trackingStatus }],
    page: 1, pageSize: 25, totalItems: 1, totalPages: 1, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false },
  });
  render(<StudentRouteProgressScreen />);
  const row = (await screen.findByText("Persona de prueba")).closest("tr")!;
  expect(within(row).getByTitle(description)).toBeInTheDocument();
  expect(within(row).getByText(new RegExp(description))).toBeInTheDocument();
  expect(within(row).queryByLabelText("Aproximadamente")).not.toBeInTheDocument();
});

it("marca como aproximado un porcentaje redondeado", async () => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [{ rowId: "1", student: { state: "available", value: "Persona de prueba" },
      identification: { state: "missing" }, specialty: { state: "missing" },
      businessState: "Activo", period: { state: "missing" }, coordination: { state: "missing" },
      currentRoute: { status: "available", name: "Ruta", versionId: "1", versionNumber: 1 },
      routeProgress: { status: "available", completed: 1, total: 3, percentage: 33.33 }, trackingStatus: "green" }],
    page: 1, pageSize: 25, totalItems: 1, totalPages: 1, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false },
  });
  render(<StudentRouteProgressScreen />);
  await screen.findByText("Persona de prueba");
  expect(screen.getByLabelText("Aproximadamente")).toBeInTheDocument();
});
