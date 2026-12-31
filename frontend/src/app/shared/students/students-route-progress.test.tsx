import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getStudents, type StudentPage } from "@/shared/utils/students-api/students-api";
import { StudentsList } from "./students-list";

jest.mock("@/shared/utils/students-api/students-api", () => ({
  ...jest.requireActual("@/shared/utils/students-api/students-api"),
  getStudents: jest.fn(),
}));

const page: StudentPage = {
  items: [{ id: "one", name: "Estudiante", identification: null, specialty: null, coordination: null,
    currentRoute: { status: "available", name: "Ruta de prueba" },
    routeProgress: { status: "available", completed: 1, total: 3, percentage: 33.33 }, trackingStatus: "green" }],
  page: 1, totalPages: 1, total: 1, coordinationOptions: [], selectedCoordination: null,
  routeOptions: [
    { ref: "11111111-1111-1111-1111-111111111111", name: "Ruta de prueba", version: 1 },
    { ref: "22222222-2222-2222-2222-222222222222", name: "Ruta de prueba", version: 2 },
  ],
  dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null },
};

afterEach(() => jest.resetAllMocks());

it.each([
  [{ status: "available", name: "Ruta de prueba", versionNumber: 1 }, "Ruta de prueba · v1"],
  [{ status: "available", name: "  Ruta de prueba  ", versionNumber: 2 }, "Ruta de prueba · v2"],
  [{ status: "available", name: "Ruta de prueba" }, "Ruta de prueba"],
  [{ status: "no_route", name: null }, "Sin ruta"],
  [{ status: "unavailable", name: null }, "No disponible"],
  [{ status: "available", name: "   " }, "No disponible"],
  [null, "No disponible"],
] as const)("muestra la ruta vigente o su disponibilidad", async (currentRoute, expected) => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [{ ...page.items[0], currentRoute }] });
  render(<StudentsList />);
  const student = await screen.findByText("Estudiante");
  const headers = screen.getAllByRole("columnheader");
  const routeIndex = headers.findIndex(header => header.textContent?.startsWith("RUTA"));
  expect(routeIndex).toBeGreaterThanOrEqual(0);
  expect(within(student.closest("tr")!).getAllByRole("cell")[routeIndex]).toHaveTextContent(expected);
});

it("filtra por versión de ruta y permite volver a todas", async () => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, totalPages: 2 });
  render(<StudentsList />);
  fireEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
  const route = await screen.findByLabelText("Filtrar por ruta");
  expect(within(route).getByRole("option", { name: "Ruta de prueba · v1" })).toBeInTheDocument();
  expect(within(route).getByRole("option", { name: "Ruta de prueba · v2" })).toBeInTheDocument();
  fireEvent.change(route, { target: { value: "ref:22222222-2222-2222-2222-222222222222" } });
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.objectContaining({ route: "ref:22222222-2222-2222-2222-222222222222" }), undefined, expect.any(AbortSignal)));
  fireEvent.change(screen.getByLabelText("Filtrar por ruta"), { target: { value: "none" } });
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.objectContaining({ route: "none" }), undefined, expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  expect(await screen.findByLabelText("Filtrar por ruta")).toHaveValue("");
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.not.objectContaining({ route: expect.anything() }), undefined, expect.any(AbortSignal)));
});

it("informa si las opciones de ruta son parciales", async () => {
  jest.mocked(getStudents).mockResolvedValue({ ...page,
    dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null, routeOptionsPartial: true } });
  render(<StudentsList />);
  expect(await screen.findByText(/las opciones de ruta son parciales/i)).toBeInTheDocument();
});

it("conserva la ruta seleccionada si deja de aparecer entre las opciones", async () => {
  jest.mocked(getStudents).mockResolvedValueOnce(page).mockResolvedValue({ ...page, routeOptions: [] });
  render(<StudentsList />);
  fireEvent.change(await screen.findByLabelText("Filtrar por ruta"),
    { target: { value: "ref:11111111-1111-1111-1111-111111111111" } });
  await waitFor(() => expect(within(screen.getByLabelText("Filtrar por ruta"))
    .getByRole("option", { name: "Ruta seleccionada" })).toBeInTheDocument());
  expect(screen.getByLabelText("Filtrar por ruta")).toHaveValue("ref:11111111-1111-1111-1111-111111111111");
});

it("advierte que la búsqueda es parcial si no se puede evaluar la ruta", async () => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [], total: 0, totalPages: 0,
    dataStatus: { partial: true, hubspotOutdated: false, oldestFetchedAtUtc: null, routeFilterPartial: true } });
  render(<StudentsList />);
  expect(await screen.findByText(/no hay coincidencias confirmadas.*búsqueda es parcial/i)).toBeInTheDocument();
});

it("presenta avance, estado y filtros diferenciados", async () => {
  jest.mocked(getStudents).mockResolvedValue(page);
  render(<StudentsList />);
  expect(await screen.findByText(/1\/3.*33,33\s*%/)).toBeInTheDocument();
  expect(within(screen.getByText("Estudiante").closest("tr")!).getByText("Adecuado")).toBeInTheDocument();
  expect(screen.getByLabelText("Estado del negocio")).toHaveValue("Activo");
  expect(screen.getByRole("region", { name: "Tabla de estudiantes" })).toHaveAttribute("tabindex", "0");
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
  const progress = await screen.findByText(/19999\/20000.*100\s*%/);
  expect(within(progress).getByText("≈")).toBeVisible();
});

it("identifica un porcentaje positivo redondeado a cero como aproximado", async () => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [{ ...page.items[0],
    routeProgress: { status: "available", completed: 1, total: 20001, percentage: 0 } }] });
  render(<StudentsList />);
  const progress = await screen.findByText(/1\/20001.*0\s*%/);
  expect(within(progress).getByText("≈")).toBeVisible();
});

it("identifica un tercio como aproximado y consulta el límite exacto", async () => {
  jest.mocked(getStudents).mockResolvedValueOnce(page).mockResolvedValue({ ...page, items: [], total: 0, totalPages: 0 });
  render(<StudentsList />);
  const student = await screen.findByText("Estudiante");
  const row = student.closest("tr")!;
  const fraction = within(row).getByText(/1\/3.*33,33\s*%/);
  expect(within(fraction).getByText("≈")).toBeVisible();
  expect(fraction).toHaveAccessibleDescription("≈ indica un porcentaje aproximado; el filtro usa el valor exacto.");
  expect(screen.getByText("≈ indica un porcentaje aproximado; el filtro usa el valor exacto.")).toBeVisible();

  fireEvent.change(screen.getByLabelText("Avance máximo (%)"), { target: { value: "33,33" } });
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1,
    expect.anything(), undefined, expect.any(AbortSignal), { minimum: "", maximum: "33.33" }));
  expect(await screen.findByText("No hay estudiantes para los filtros seleccionados.")).toBeInTheDocument();
});

it.each([
  [1, 4, 25],
  [0, 3, 0],
  [3, 3, 100],
])("no identifica %i/%i como aproximado si se representa exactamente", async (completed, total, percentage) => {
  jest.mocked(getStudents).mockResolvedValue({ ...page, items: [{ ...page.items[0],
    routeProgress: { status: "available", completed, total, percentage } }] });
  render(<StudentsList />);
  const student = await screen.findByText("Estudiante");
  expect(within(student.closest("tr")!).queryByText("≈")).not.toBeInTheDocument();
  expect(screen.queryByText(/indica un porcentaje aproximado/)).not.toBeInTheDocument();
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
