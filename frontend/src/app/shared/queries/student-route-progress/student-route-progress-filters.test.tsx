import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { getStudentRouteProgress } from "./student-route-progress-client";
import { StudentRouteProgressScreen } from "./student-route-progress-screen";

jest.mock("./student-route-progress-client", () => ({ getStudentRouteProgress: jest.fn() }));
beforeEach(() => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [], page: 1, pageSize: 25, totalItems: 0, totalPages: 0, pageAdjusted: false,
    filters: { periods: [{ value: "2025", label: "2025" }], routes: [],
      coordinations: [{ value: "ref:one", label: "Misma" }, { value: "ref:two", label: "Misma" }] },
    selectedCoordination: "all", dataStatus: { partial: false, outdated: false },
  });
});
afterEach(() => jest.resetAllMocks());

it("combina período y estado de seguimiento y restaura valores iniciales", async () => {
  render(<StudentRouteProgressScreen />);
  await screen.findByText("No hay estudiantes para los filtros seleccionados.");
  fireEvent.change(screen.getByLabelText("Período de permanencia"), { target: { value: "2025" } });
  fireEvent.change(screen.getByLabelText("Estado de seguimiento"), { target: { value: "yellow" } });
  await waitFor(() => expect(jest.mocked(getStudentRouteProgress)).toHaveBeenLastCalledWith(
    1, 25, expect.any(AbortSignal), expect.objectContaining({ period: "2025", trackingStatus: "yellow", businessState: "Activo" })));
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  await waitFor(() => expect(jest.mocked(getStudentRouteProgress)).toHaveBeenLastCalledWith(
    1, 25, expect.any(AbortSignal), expect.objectContaining({ period: "", trackingStatus: "", businessState: "Activo" })));
});

it("conserva dos coordinaciones homónimas como opciones separadas", async () => {
  render(<StudentRouteProgressScreen />);
  await screen.findByText("No hay estudiantes para los filtros seleccionados.");
  const options = screen.getAllByRole("option", { name: "Misma" });
  expect(options).toHaveLength(2);
  expect(options[0]).toHaveValue("ref:one");
  expect(options[1]).toHaveValue("ref:two");
});

it("cambia el tamaño de página y vuelve a la primera página", async () => {
  render(<StudentRouteProgressScreen />);
  await screen.findByText("No hay estudiantes para los filtros seleccionados.");
  fireEvent.change(screen.getByLabelText("Filas por página"), { target: { value: "10" } });
  await waitFor(() => expect(jest.mocked(getStudentRouteProgress)).toHaveBeenLastCalledWith(
    1, 10, expect.any(AbortSignal), expect.objectContaining({ businessState: "Activo" })));
});

it("no muestra resultados ampliados mientras se vuelve a elegir una referencia caducada", async () => {
  render(<StudentRouteProgressScreen />);
  await screen.findByText("No hay estudiantes para los filtros seleccionados.");
  const error = Object.assign(new Error("caducada"), { code: "coordination_reference_stale" });
  jest.mocked(getStudentRouteProgress).mockRejectedValueOnce(error);
  fireEvent.change(screen.getByLabelText("Coordinación"), { target: { value: "ref:one" } });
  expect(await screen.findByText("La selección ya no está disponible. Selecciona una opción actual.")).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Coordinación")).toHaveValue("__select__");
});

it("cancela la solicitud anterior al cambiar un filtro", async () => {
  jest.mocked(getStudentRouteProgress).mockImplementationOnce((_page, _size, signal) =>
    new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new DOMException("Cancelada", "AbortError")))));
  render(<StudentRouteProgressScreen />);
  await waitFor(() => expect(getStudentRouteProgress).toHaveBeenCalledTimes(1));
  const oldSignal = jest.mocked(getStudentRouteProgress).mock.calls[0][2];
  fireEvent.change(screen.getByLabelText("Estado del negocio"), { target: { value: "Egresado" } });
  await waitFor(() => expect(oldSignal.aborted).toBe(true));
  await screen.findByText("No hay estudiantes para los filtros seleccionados.");
});
