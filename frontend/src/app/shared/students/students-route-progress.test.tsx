import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getStudents, type StudentPage } from "@/shared/utils/students-api/students-api";
import { StudentsList } from "./students-list";

jest.mock("@/shared/utils/students-api/students-api", () => ({
  ...jest.requireActual("@/shared/utils/students-api/students-api"),
  getStudents: jest.fn(),
}));

const page: StudentPage = {
  items: [{ id: "one", name: "Estudiante", identification: null, specialty: null, coordination: null,
    routeProgress: { status: "available", completed: 1, total: 3, percentage: 33.33 }, trackingStatus: "green" }],
  page: 1, totalPages: 1, total: 1, coordinationOptions: [], selectedCoordination: null,
  dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null },
};

afterEach(() => jest.resetAllMocks());

it("presenta avance, estado y filtros diferenciados", async () => {
  jest.mocked(getStudents).mockResolvedValue(page);
  render(<StudentsList />);
  expect(await screen.findByText(/1\/3.*33,33\s*%/)).toBeInTheDocument();
  expect(within(screen.getByText("Estudiante").closest("tr")!).getByText("Adecuado")).toBeInTheDocument();
  expect(screen.getByLabelText("Estado")).toHaveValue("Activo");
  expect(screen.getByLabelText("Filtrar por estado de seguimiento").tagName).toBe("SELECT");
  expect(screen.getByRole("option", { name: "Todos los estados" })).toBeInTheDocument();
  expect(screen.getByLabelText("Avance mínimo (%)")).toBeInTheDocument();
  expect(screen.getByLabelText("Avance máximo (%)")).toBeInTheDocument();
});

it("aplica ambos filtros y reinicia la página", async () => {
  jest.mocked(getStudents).mockResolvedValue(page);
  render(<StudentsList />);
  fireEvent.change(await screen.findByLabelText("Filtrar por estado de seguimiento"), { target: { value: "green" } });
  fireEvent.change(screen.getByLabelText("Avance mínimo (%)"), { target: { value: "33.33" } });
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.objectContaining({ trackingStatus: "green" }), undefined, expect.any(AbortSignal),
    { minimum: "33.33", maximum: "" }));
});

it("permite seleccionar y limpiar el estado de seguimiento", async () => {
  jest.mocked(getStudents).mockResolvedValue(page);
  render(<StudentsList />);
  const filter = await screen.findByLabelText("Filtrar por estado de seguimiento");
  expect(within(filter).getAllByRole("option")).toHaveLength(8);
  expect(within(filter).getByRole("option", { name: "Adecuado" })).toHaveValue("green");
  expect(within(filter).getByRole("option", { name: "Atención" })).toHaveValue("yellow");
  expect(within(filter).getByRole("option", { name: "Prioridad alta" })).toHaveValue("orange");
  expect(within(filter).getByRole("option", { name: "Crítico" })).toHaveValue("red");
  expect(within(filter).queryByRole("option", { name: "No disponible" })).not.toBeInTheDocument();
  fireEvent.change(filter, { target: { value: "no_results" } });
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.objectContaining({ trackingStatus: "no_results" }), undefined, expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  expect(await screen.findByLabelText("Filtrar por estado de seguimiento")).toHaveValue("");
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.objectContaining({ trackingStatus: "" }), undefined, expect.any(AbortSignal)));
});

it("advierte una búsqueda parcial sin afirmar que no existen coincidencias", async () => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [], total: 0, totalPages: 0,
    dataStatus: { partial: true, hubspotOutdated: false, oldestFetchedAtUtc: null,
      progressFilterPartial: false, trackingFilterPartial: true } });
  render(<StudentsList />);
  expect(await screen.findByText(/no hay coincidencias confirmadas.*búsqueda es parcial/i)).toBeInTheDocument();
  expect(screen.queryByText("No hay estudiantes para los filtros seleccionados.")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
});

it("permite corregir un intervalo inválido sin perder los controles", async () => {
  jest.mocked(getStudents).mockResolvedValue(page);
  render(<StudentsList />);
  fireEvent.change(await screen.findByLabelText("Avance mínimo (%)"), { target: { value: "80" } });
  fireEvent.change(screen.getByLabelText("Avance máximo (%)"), { target: { value: "20" } });
  expect(screen.getByRole("alert")).toHaveTextContent("El avance mínimo no puede superar el máximo");
  fireEvent.change(screen.getByLabelText("Avance máximo (%)"), { target: { value: "90" } });
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.anything(), undefined, expect.any(AbortSignal), { minimum: "80", maximum: "90" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("conserva la fracción cuando un porcentaje se redondea a 100", async () => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [{ ...page.items[0],
    routeProgress: { status: "available", completed: 19999, total: 20000, percentage: 100 } }] });
  render(<StudentsList />);
  expect(await screen.findByText(/19999\/20000.*100\s*%/)).toBeInTheDocument();
});

it.each([
  ["green", "Adecuado"],
  ["yellow", "Atención"],
  ["orange", "Prioridad alta"],
  ["red", "Crítico"],
  ["no_route", "Sin ruta"],
  ["no_results", "Sin resultados"],
  ["insufficient_results", "Sin resultados suficientes"],
  ["unavailable", "No disponible"],
] as const)("muestra el estado %s con texto", async (trackingStatus, label) => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [{ ...page.items[0], trackingStatus }] });
  render(<StudentsList />);
  const student = await screen.findByText("Estudiante");
  const cells = within(student.closest("tr")!).getAllByRole("cell");
  expect(cells[cells.length - 1]).toHaveTextContent(label);
});

it("advierte resultados parciales al filtrar por avance", async () => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [], total: 0, totalPages: 0,
    dataStatus: { partial: true, hubspotOutdated: false, oldestFetchedAtUtc: null,
      progressFilterPartial: true, trackingFilterPartial: false } });
  render(<StudentsList />);
  expect(await screen.findByText(/no hay coincidencias confirmadas.*búsqueda es parcial/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
});
