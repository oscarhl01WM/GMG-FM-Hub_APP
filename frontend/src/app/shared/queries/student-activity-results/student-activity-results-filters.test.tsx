import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getStudentActivityResults, ResultReferenceError, type ResultPage } from "./student-activity-results-client";
import { StudentActivityResultsScreen } from "./student-activity-results-screen";

jest.mock("./student-activity-results-client", () => ({ getStudentActivityResults: jest.fn(), ResultReferenceError: class extends Error { constructor(public code: string) { super("Referencia vencida"); } } }));
const page: ResultPage = { items: [], page: 1, pageSize: 25, totalItems: 0, totalPages: 0, pageAdjusted: false,
  filters: { periods: [{ value: "2024", label: "2024" }], routes: [], coordinations: [
    { value: "ref:one", label: "Nombre igual" }, { value: "ref:two", label: "Nombre igual" }] },
  selectedCoordination: "all", dataStatus: { partial: false, outdated: false, oldestAffectedAtUtc: null } };
afterEach(() => jest.resetAllMocks());

it("muestra coordinaciones homónimas separadas y envía la identidad seleccionada", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValue(page);
  render(<StudentActivityResultsScreen />);
  const selector = await screen.findByRole("combobox", { name: "Coordinación" });
  expect(within(selector).getAllByRole("option", { name: "Nombre igual" })).toHaveLength(2);
  fireEvent.change(selector, { target: { value: "ref:two" } });
  await waitFor(() => expect(jest.mocked(getStudentActivityResults).mock.calls.some(call => call[3]?.coordination === "ref:two")).toBe(true));
  await screen.findByText("No hay actividades para los filtros seleccionados.");
});

it("empieza por activos y permite limpiar los filtros", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValue(page);
  render(<StudentActivityResultsScreen />);
  const state = await screen.findByRole("combobox", { name: "Estado del negocio" });
  expect(state).toHaveValue("Activo");
  fireEvent.change(state, { target: { value: "Egresado" } });
  await waitFor(() => expect(jest.mocked(getStudentActivityResults).mock.calls.some(call => call[3]?.businessState === "Egresado")).toBe(true));
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  expect(state).toHaveValue("Activo");
  await screen.findByText("No hay actividades para los filtros seleccionados.");
});


it("ante coordinación vencida solicita nueva selección sin mostrar la consulta ampliada", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValueOnce(page)
    .mockRejectedValueOnce(new ResultReferenceError("coordination_reference_stale"))
    .mockResolvedValueOnce(page).mockResolvedValueOnce(page);
  render(<StudentActivityResultsScreen />);
  const selector = await screen.findByRole("combobox", { name: "Coordinación" });
  fireEvent.change(selector, { target: { value: "ref:one" } });
  expect(await screen.findByText(/selecciona una opción actual/i)).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Coordinación" }), { target: { value: "ref:two" } });
  await waitFor(() => expect(jest.mocked(getStudentActivityResults).mock.calls.some(call => call[3]?.coordination === "ref:two")).toBe(true));
});

it("permite corregir un período que dejó de estar disponible sin mostrar resultados anteriores", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValueOnce(page)
    .mockRejectedValueOnce(new Error("No fue posible consultar el reporte."))
    .mockResolvedValueOnce(page);
  render(<StudentActivityResultsScreen />);
  const period = await screen.findByRole("combobox", { name: "Período de permanencia" });
  fireEvent.change(period, { target: { value: "2024" } });
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible consultar");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  const recovery = screen.getByRole("combobox", { name: "Período de permanencia" });
  expect(recovery).toHaveValue("2024");
  fireEvent.change(recovery, { target: { value: "" } });
  await waitFor(() => expect(jest.mocked(getStudentActivityResults).mock.calls.at(-1)?.[3]?.period).toBe(""));
  expect(await screen.findByRole("table")).toBeInTheDocument();
});
