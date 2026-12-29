import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getActivityTracking, TrackingReferenceError, type TrackingPage } from "./activity-tracking-client";
import { ActivityTrackingList } from "./activity-tracking-list";

jest.mock("./activity-tracking-client", () => {
  const actual = jest.requireActual("./activity-tracking-client");
  return { ...actual, getActivityTracking: jest.fn() };
});

const page = (overrides: Partial<TrackingPage> = {}): TrackingPage => ({
  items: [{ assignmentId: "asignacion", retired: true, student: "Ana Ejemplo", identification: "123",
    coordination: "Norte", activityType: "Gira", activity: "Museo",
    route: { state: "available", name: "Ruta A", version: 2 },
    activityState: { state: "unavailable", value: null }, result: { state: "unavailable", display: null },
    specialFields: { state: "available", items: [{ name: "Comentarios", state: "missing", display: null }] } }],
  page: 1, pageSize: 20, totalItems: 21, totalPages: 2, pageAdjusted: false,
  coordinationOptions: [{ ref: "token-norte", label: "Norte" }, { ref: "token-sur", label: "Sur" }],
  selectedCoordination: "ref:token-norte", routeOptions: [{ ref: "ruta", name: "Ruta A", version: 2 }],
  cache: { partial: false, outdated: false, oldestAffectedAtUtc: null }, ...overrides,
});

afterEach(() => jest.resetAllMocks());

it("muestra las ocho columnas, retirada y ausencia sin inventar resultados", async () => {
  jest.mocked(getActivityTracking).mockResolvedValue(page());
  render(<ActivityTrackingList />);
  expect(await screen.findByText("Ana Ejemplo")).toBeInTheDocument();
  for (const label of ["Estudiante", "Cédula", "Coordinación", "Actividad", "Estado", "Ruta", "Resultado", "Campos especiales"])
    expect(screen.getByRole("columnheader", { name: new RegExp(label) })).toBeInTheDocument();
  const headers = screen.getAllByRole("columnheader");
  expect(headers.findIndex(header => header.textContent?.startsWith("Estado"))).toBe(headers.findIndex(header => header.textContent?.startsWith("Actividad")) + 1);
  const activityCell = screen.getByText("Museo").closest("td");
  expect(activityCell).toHaveTextContent(/Museo\s*Gira/);
  expect(screen.getByText("Retirada")).toBeInTheDocument();
  expect(screen.getByLabelText("Sin dato")).toHaveTextContent("-");
  expect(screen.getAllByText("No disponible")).toHaveLength(2);
  expect(screen.getByLabelText("Filtrar por resultado")).toBeEnabled();
  expect(screen.getByLabelText("Filtrar por estado de la actividad")).toBeEnabled();
  const region = screen.getByRole("region", { name: "Tabla de seguimiento" });
  expect(region).toHaveAttribute("tabindex", "0");
  region.focus();
  expect(region).toHaveFocus();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("muestra un guion para valores vacíos, pero distingue fuentes indisponibles y conserva cero", async () => {
  const item = page().items[0];
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [
    { ...item, student: "", identification: null, coordination: " ", activityType: "", activity: "",
      route: { state: "none", name: null, version: null }, activityState: { state: "missing", value: null },
      result: { state: "available", display: "0" }, specialFields: { state: "available", items: [] } },
    { ...item, assignmentId: "dos", specialFields: { state: "available", items: [{ name: "Precio", state: "available", display: " " }] } },
  ] }));
  render(<ActivityTrackingList />);
  const rows = await screen.findAllByRole("row");
  const first = within(rows[1]);
  expect(first.getAllByLabelText("Sin dato")).toHaveLength(7);
  expect(first.getByText("0")).toBeInTheDocument();
  expect(screen.queryByText("Sin campos especiales")).not.toBeInTheDocument();
  expect(within(rows[2]).getByText("Precio:").parentElement).toHaveTextContent("Precio: -");
  expect(within(rows[2]).getAllByText("No disponible")).toHaveLength(2);
});

it("selecciona filas y la página visible, y limpia la selección al cambiar de página o filtro", async () => {
  const item = page().items[0];
  jest.mocked(getActivityTracking).mockImplementation(async query => page({ page: query.page, items: [item,
    { ...item, assignmentId: "dos", student: "Luis", retired: false }] }));
  render(<ActivityTrackingList />);
  const first = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo (retirada)" });
  const second = screen.getByRole("checkbox", { name: "Seleccionar Luis · Museo" });
  const all = screen.getByRole("checkbox", { name: "Seleccionar todas las actividades de esta página" });
  fireEvent.click(first);
  expect(first).toBeChecked();
  expect(all).toBePartiallyChecked();
  fireEvent.click(all);
  expect(first).toBeChecked();
  expect(second).toBeChecked();
  expect(all).toBeChecked();
  expect(screen.queryByRole("button", { name: "Limpiar selección" })).not.toBeInTheDocument();
  expect(screen.queryByText(/actividades seleccionadas en esta página/)).not.toBeInTheDocument();
  fireEvent.click(all);
  expect(first).not.toBeChecked();
  expect(second).not.toBeChecked();
  fireEvent.click(all);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await waitFor(() => expect(screen.getByText("Página 2 de 2")).toBeInTheDocument());
  expect(first).not.toBeChecked();
  expect(all).not.toBeChecked();
  fireEvent.click(second);
  fireEvent.change(screen.getByLabelText("Filtrar por actividad"), { target: { value: "Museo" } });
  expect(second).not.toBeChecked();
});

it("muestra opciones generales breves en los filtros con su etiqueta accesible", async () => {
  jest.mocked(getActivityTracking).mockResolvedValue(page({ selectedCoordination: "all" }));
  render(<ActivityTrackingList />);
  const coordination = await screen.findByLabelText("Filtrar por coordinación");
  expect(within(coordination).getByRole("option", { name: "Todas", selected: true })).toBeInTheDocument();
  expect(within(screen.getByLabelText("Filtrar por estado de la actividad")).getByRole("option", { name: "Todos", selected: true })).toBeInTheDocument();
  expect(within(screen.getByLabelText("Filtrar por ruta")).getByRole("option", { name: "Todas", selected: true })).toBeInTheDocument();
});

it("deshabilita la selección de página cuando no hay filas", async () => {
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [], totalItems: 0, totalPages: 0 }));
  render(<ActivityTrackingList />);
  expect(await screen.findByText("No hay actividades para los filtros seleccionados.")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Seleccionar todas las actividades de esta página" })).toBeDisabled();
});

it("incluye asignaciones retiradas al activar el filtro y lo restablece al limpiar", async () => {
  jest.mocked(getActivityTracking).mockResolvedValue(page());
  render(<ActivityTrackingList />);
  const filter = screen.getByRole("checkbox", { name: "Incluir asignaciones retiradas" });
  expect(filter).not.toBeChecked();
  const row = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo (retirada)" });
  fireEvent.click(row);
  fireEvent.click(filter);
  expect(filter).toBeChecked();
  expect(row).not.toBeChecked();
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ includeRetired: true, page: 1 }), expect.anything(), expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  expect(filter).not.toBeChecked();
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ includeRetired: false }), undefined, expect.any(AbortSignal)));
});

it("conserva la coordinación lógica cuando se renueva su referencia al cambiar página", async () => {
  jest.mocked(getActivityTracking).mockImplementation(async (query, coordination) => {
    if (coordination === "ref:token-sur") return page({ selectedCoordination: "ref:renovado", coordinationOptions: [{ ref: "renovado", label: "Sur" }] });
    if (coordination === "ref:renovado") return page({ page: query.page, selectedCoordination: "ref:nuevo", coordinationOptions: [{ ref: "nuevo", label: "Sur" }] });
    return page();
  });
  render(<ActivityTrackingList />);
  const select = await screen.findByLabelText("Filtrar por coordinación");
  fireEvent.change(select, { target: { value: "ref:token-sur" } });
  await waitFor(() => expect(select).toHaveValue("ref:renovado"));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }), "ref:renovado", expect.any(AbortSignal)));
  await waitFor(() => expect(select).toHaveValue("ref:nuevo"));
});

it("al vencer una referencia solicita elegir de nuevo sin mostrar filas de otra coordinación", async () => {
  jest.mocked(getActivityTracking).mockResolvedValueOnce(page())
    .mockRejectedValueOnce(new TrackingReferenceError("coordination_reference_stale"))
    .mockResolvedValueOnce(page({ selectedCoordination: "all" }));
  render(<ActivityTrackingList />);
  fireEvent.change(await screen.findByLabelText("Filtrar por coordinación"), { target: { value: "ref:token-sur" } });
  expect(await screen.findByText("Selecciona una coordinación para continuar.")).toBeInTheDocument();
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
});

it("al quedar obsoleta una ruta pide elegir otra sin presentar resultados de todas las rutas", async () => {
  jest.mocked(getActivityTracking).mockResolvedValue(page())
    .mockResolvedValueOnce(page())
    .mockRejectedValueOnce(new TrackingReferenceError("route_reference_stale"))
    .mockResolvedValueOnce(page());
  render(<ActivityTrackingList />);
  fireEvent.change(await screen.findByLabelText("Filtrar por ruta"), { target: { value: "ref:ruta" } });
  expect(await screen.findByText("Selecciona una ruta para continuar.")).toBeInTheDocument();
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Filtrar por ruta"), { target: { value: "" } });
  expect(await screen.findByText("Ana Ejemplo")).toBeInTheDocument();
});

it("limpia filtros y permite solicitar otra vez la coordinación inicial", async () => {
  jest.mocked(getActivityTracking).mockResolvedValue(page());
  render(<ActivityTrackingList />);
  fireEvent.change(await screen.findByLabelText("Filtrar por actividad"), { target: { value: "Museo" } });
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ activity: "Museo", page: 1 }), expect.anything(), expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ activity: "", businessState: "Activo" }), undefined, expect.any(AbortSignal)));
});

it("ignora una respuesta anterior cuando se cambia el filtro rápidamente", async () => {
  let resolveOld: ((value: TrackingPage) => void) | undefined;
  const oldResponse = new Promise<TrackingPage>(resolve => { resolveOld = resolve; });
  jest.mocked(getActivityTracking).mockImplementation(async query => {
    if (query.activity === "M") return oldResponse;
    if (query.activity === "Museo") return page({ items: [{ ...page().items[0], student: "Respuesta nueva" }] });
    return page();
  });
  render(<ActivityTrackingList />);
  const input = await screen.findByLabelText("Filtrar por actividad");
  fireEvent.change(input, { target: { value: "M" } });
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ activity: "M" }), expect.anything(), expect.any(AbortSignal)));
  fireEvent.change(input, { target: { value: "Museo" } });
  expect(await screen.findByText("Respuesta nueva")).toBeInTheDocument();
  await act(async () => { resolveOld?.(page({ items: [{ ...page().items[0], student: "Respuesta anterior" }] })); await oldResponse; });
  expect(screen.getByText("Respuesta nueva")).toBeInTheDocument();
  expect(screen.queryByText("Respuesta anterior")).not.toBeInTheDocument();
});
