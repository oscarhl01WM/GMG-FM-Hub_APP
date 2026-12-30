import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getActivityTracking, inspectBulk, previewBulk, saveBulk, BulkTrackingError, TrackingReferenceError, type TrackingPage } from "./activity-tracking-client";
import { getActivityResult, getResultSendOperation, type ActivityResultDetail, type SendOperation } from "../students/[id]/activity-results/activity-results-client";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { ActivityResultScreen } from "../students/[id]/activity-results/activity-result-screen";
import { ActivityTrackingList } from "./activity-tracking-list";
import { rememberTrackingView, takeTrackingView } from "./activity-tracking-view-state";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));

jest.mock("./activity-tracking-client", () => {
  const actual = jest.requireActual("./activity-tracking-client");
  return { ...actual, getActivityTracking: jest.fn(), inspectBulk: jest.fn(), previewBulk: jest.fn(), saveBulk: jest.fn() };
});
jest.mock("../students/[id]/activity-results/activity-results-client", () => ({
  ...jest.requireActual("../students/[id]/activity-results/activity-results-client"), getActivityResult: jest.fn(), getResultSendOperation: jest.fn(),
}));
jest.mock("@/shared/utils/students-api/students-api", () => ({ getStudent: jest.fn() }));
jest.mock("../students/[id]/activity-results/activity-result-form", () => ({ ActivityResultForm: () => <p>Resultado individual</p> }));

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});

const page = (overrides: Partial<TrackingPage> = {}): TrackingPage => ({
  items: [{ assignmentId: "asignacion", studentId: "estudiante", retired: true, student: "Ana Ejemplo", identification: "123",
    coordination: "Norte", activityType: "Gira", activity: "Museo",
    route: { state: "available", name: "Ruta A", version: 2 },
    activityState: { state: "unavailable", value: null }, result: { state: "unavailable", display: null },
    specialFields: { state: "available", items: [{ name: "Comentarios", state: "missing", display: null }] } }],
  page: 1, pageSize: 20, totalItems: 21, totalPages: 2, pageAdjusted: false,
  coordinationOptions: [{ ref: "token-norte", label: "Norte" }, { ref: "token-sur", label: "Sur" }],
  selectedCoordination: "ref:token-norte", routeOptions: [{ ref: "ruta", name: "Ruta A", version: 2 }],
  cache: { partial: false, outdated: false, oldestAffectedAtUtc: null }, ...overrides,
});

beforeEach(() => {
  jest.mocked(inspectBulk).mockImplementation(async ids => ({ binding: "sesion", items: ids.map(assignmentId => ({
    assignmentId, status: "available", criterionKind: "minimumGrade", version: "none", activity: "Museo",
    classification: null, missingFields: null, requiresCorrection: false, currentValue: null, simulated: false,
  })) }));
});
afterEach(() => { takeTrackingView(); jest.resetAllMocks(); });

it("restaura filtros y página al volver de una actividad y consulta resultados actualizados", async () => {
  jest.mocked(getActivityTracking).mockImplementation(async (query, coordination) =>
    page({ page: query.page, selectedCoordination: coordination ?? "ref:token-norte" }));
  const first = render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  fireEvent.change(screen.getByLabelText("Estado del negocio"), { target: { value: "Egresado" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Incluir asignaciones retiradas" }));
  fireEvent.change(screen.getByLabelText("Filtrar por coordinación"), { target: { value: "ref:token-sur" } });
  fireEvent.change(screen.getByLabelText("Filtrar por ruta"), { target: { value: "ref:ruta" } });
  fireEvent.change(screen.getByLabelText("Filtrar por estado de la actividad"), { target: { value: "approved" } });
  fireEvent.change(screen.getByLabelText("Filtrar por estudiante"), { target: { value: "Ana" } });
  fireEvent.change(screen.getByLabelText("Filtrar por actividad"), { target: { value: "Museo" } });
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({
    student: "Ana", activity: "Museo", route: "ref:ruta", activityState: "approved", businessState: "Egresado", includeRetired: true,
  }), "ref:token-sur", expect.any(AbortSignal)));
  await waitFor(() => expect(screen.getByRole("button", { name: "Siguiente" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Página 2 de 2");
  fireEvent.click(screen.getByText("Ana Ejemplo"));
  first.unmount();
  jest.mocked(getActivityTracking).mockClear();
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  expect(jest.mocked(getActivityTracking)).toHaveBeenCalledTimes(1);
  expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({
    page: 2, student: "Ana", activity: "Museo", route: "ref:ruta", activityState: "approved", businessState: "Egresado", includeRetired: true,
  }), "ref:token-sur", expect.any(AbortSignal));
  expect(screen.getByLabelText("Filtrar por estudiante")).toHaveValue("Ana");
  expect(screen.getByLabelText("Filtrar por actividad")).toHaveValue("Museo");
  expect(screen.getByLabelText("Filtrar por coordinación")).toHaveValue("ref:token-sur");
  expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
});

it("espera los resultados del filtro antes de abrir una actividad y conserva la primera página al volver", async () => {
  jest.mocked(getActivityTracking).mockImplementation(async (query, coordination) => page({ page: query.page, selectedCoordination: coordination ?? "ref:token-norte" }));
  const first = render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Página 2 de 2");
  fireEvent.change(screen.getByLabelText("Filtrar por actividad"), { target: { value: "Museo" } });
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  fireEvent.click(await screen.findByText("Ana Ejemplo"));
  first.unmount();
  jest.mocked(getActivityTracking).mockClear();
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ page: 1, activity: "Museo" }), "ref:token-norte", expect.any(AbortSignal));
  expect(screen.getByLabelText("Filtrar por actividad")).toHaveValue("Museo");
});

it("conserva la consulta al abrir el enlace accesible de una actividad", async () => {
  jest.mocked(getActivityTracking).mockImplementation(async (query, coordination) => page({ page: query.page, selectedCoordination: coordination ?? "ref:token-norte" }));
  const first = render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Página 2 de 2");
  document.addEventListener("click", event => event.preventDefault(), { once: true });
  fireEvent.click(screen.getByRole("link", { name: "Abrir seguimiento de Museo para Ana Ejemplo (retirada)" }));
  first.unmount();
  jest.mocked(getActivityTracking).mockClear();
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }), "ref:token-norte", expect.any(AbortSignal));
});

it("al restaurar una coordinación caducada solicita otra sin perder el filtro de texto", async () => {
  rememberTrackingView({ query: { businessState: "Activo", page: 2, includeRetired: false, route: "", activityState: "", student: "Ana", identification: "", activity: "", result: "", specialFields: "" }, coordination: "ref:caducado" });
  jest.mocked(getActivityTracking).mockRejectedValueOnce(new TrackingReferenceError("coordination_reference_stale"))
    .mockResolvedValueOnce(page({ selectedCoordination: "all" }));
  render(<ActivityTrackingList />);
  expect(await screen.findByText("Selecciona una coordinación para continuar.")).toBeInTheDocument();
  expect(screen.getByLabelText("Filtrar por estudiante")).toHaveValue("Ana");
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  expect(jest.mocked(getActivityTracking)).toHaveBeenNthCalledWith(1, expect.objectContaining({ page: 2, student: "Ana" }), "ref:caducado", expect.any(AbortSignal));
  expect(jest.mocked(getActivityTracking)).toHaveBeenNthCalledWith(2, expect.objectContaining({ page: 1, student: "Ana" }), "all", expect.any(AbortSignal));
});

it("solicita nuevamente coordinación y ruta cuando ambas referencias caducan", async () => {
  rememberTrackingView({ query: { businessState: "Activo", page: 2, includeRetired: false, route: "ref:anterior", activityState: "",
    student: "Ana", identification: "", activity: "", result: "", specialFields: "" }, coordination: "ref:caducado" });
  jest.mocked(getActivityTracking).mockRejectedValueOnce(new TrackingReferenceError("coordination_reference_stale"))
    .mockRejectedValueOnce(new TrackingReferenceError("route_reference_stale"))
    .mockResolvedValueOnce(page({ selectedCoordination: "all" }));
  render(<ActivityTrackingList />);
  expect(await screen.findByText("Selecciona una coordinación para continuar.")).toBeInTheDocument();
  expect(screen.getByLabelText("Filtrar por ruta")).toHaveValue("__choose__");
  expect(screen.getByLabelText("Filtrar por estudiante")).toHaveValue("Ana");
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  expect(jest.mocked(getActivityTracking)).toHaveBeenNthCalledWith(3, expect.objectContaining({ route: "", student: "Ana" }), "all", expect.any(AbortSignal));
});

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
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo (retirada)" })).toBeDisabled();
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

it("muestra los valores de campos especiales recibidos para cada fila", async () => {
  const first = page().items[0];
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [
    { ...first, specialFields: { state: "available", items: [{ name: "Centro", state: "available", display: "Centro anterior" }] } },
    { ...first, assignmentId: "nueva", student: "Luis", retired: false,
      specialFields: { state: "available", items: [{ name: "Centro", state: "available", display: "Centro actual" }] } },
  ] }));
  render(<ActivityTrackingList />);
  expect(await screen.findByText("Centro anterior")).toBeInTheDocument();
  expect(screen.getByText("Centro actual")).toBeInTheDocument();
});

it("abre la actividad correcta al pulsar la fila y deja accesible el enlace sin interferir con la selección", async () => {
  const item = page().items[0];
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [item,
    { ...item, assignmentId: "otra asignacion", studentId: "otro estudiante", student: "Luis", activity: "Curso", retired: false }] }));
  render(<ActivityTrackingList />);
  const first = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo (retirada)" });
  fireEvent.click(first);
  expect(first).toBeChecked();
  expect(mockPush).not.toHaveBeenCalled();
  const link = screen.getByRole("link", { name: "Abrir seguimiento de Museo para Ana Ejemplo (retirada)" });
  expect(link).toHaveAttribute("href", "/shared/students/estudiante/activity-results/asignacion?from=tracking");
  link.focus();
  expect(link).toHaveFocus();
  fireEvent.click(screen.getByText("Ana Ejemplo"));
  expect(mockPush).toHaveBeenLastCalledWith("/shared/students/estudiante/activity-results/asignacion?from=tracking");
  fireEvent.click(screen.getByText("Luis"));
  expect(mockPush).toHaveBeenLastCalledWith("/shared/students/otro%20estudiante/activity-results/otra%20asignacion?from=tracking");
  expect(screen.getByRole("link", { name: "Abrir seguimiento de Curso para Luis" })).toHaveAttribute("href", "/shared/students/otro%20estudiante/activity-results/otra%20asignacion?from=tracking");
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

it("muestra y permite filtrar el resultado y estado disponibles", async () => {
  const item = page().items[0];
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [{ ...item,
    activityState: { state: "available", value: "approved" }, result: { state: "available", display: "85.5" } }] }));
  render(<ActivityTrackingList />);
  const row = (await screen.findByText("Ana Ejemplo")).closest("tr")!;
  expect(within(row).getByText("Aprobada")).toBeInTheDocument();
  expect(within(row).getByText("85.5")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Filtrar por estado de la actividad"), { target: { value: "approved" } });
  fireEvent.change(screen.getByLabelText("Filtrar por resultado"), { target: { value: "85" } });
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(
    expect.objectContaining({ activityState: "approved", result: "85" }), expect.anything(), expect.any(AbortSignal)));
});

it("distingue visualmente los estados de la actividad sin ocultar su texto", async () => {
  const item = page().items[0];
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [
    { ...item, assignmentId: "aprobada", activityState: { state: "available", value: "approved" } },
    { ...item, assignmentId: "reprobada", activityState: { state: "available", value: "failed" } },
    { ...item, assignmentId: "pendiente", activityState: { state: "available", value: "pending" } },
    { ...item, assignmentId: "progreso", activityState: { state: "available", value: "in_progress" } },
  ] }));
  render(<ActivityTrackingList />);
  expect(await screen.findByText("Aprobada", { selector: "span" })).toHaveClass("status", "statusApproved");
  expect(screen.getByText("Reprobada", { selector: "span" })).toHaveClass("status", "statusFailed");
  expect(screen.getByText("Pendiente", { selector: "span" })).toHaveClass("status", "statusPending");
  expect(screen.getByText("En progreso", { selector: "span" })).toHaveClass("status", "statusInProgress");
});

it("vuelve a consultar el resultado al regresar a la tabla", async () => {
  const item = page().items[0];
  jest.mocked(getActivityTracking).mockResolvedValueOnce(page({ items: [{ ...item,
    activityState: { state: "available", value: "pending" }, result: { state: "missing", display: null } }] }))
    .mockResolvedValueOnce(page({ items: [{ ...item, activityState: { state: "available", value: "approved" },
      result: { state: "available", display: "85" } }] }));
  const first = render(<ActivityTrackingList />);
  const row = (await screen.findByText("Ana Ejemplo")).closest("tr")!;
  expect(within(row).getByText("Pendiente")).toBeInTheDocument();
  first.unmount();
  render(<ActivityTrackingList />);
  const refreshed = (await screen.findByText("Ana Ejemplo")).closest("tr")!;
  expect(within(refreshed).getByText("Aprobada")).toBeInTheDocument();
  expect(within(refreshed).getByText("85")).toBeInTheDocument();
});

it("conserva la selección entre páginas y filtros y permite limpiarla", async () => {
  const item = { ...page().items[0], retired: false };
  jest.mocked(getActivityTracking).mockImplementation(async query => page({ page: query.page, items: query.page === 1 ? [item,
    { ...item, assignmentId: "dos", student: "Luis" }] : [{ ...item, assignmentId: "tres", student: "Marta" }] }));
  render(<ActivityTrackingList />);
  const first = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" });
  const second = screen.getByRole("checkbox", { name: "Seleccionar Luis · Museo" });
  const all = screen.getByRole("checkbox", { name: "Seleccionar todas las actividades de esta página" });
  expect(screen.getByRole("button", { name: "Editar" })).toBeDisabled();
  await waitFor(() => expect(first).toBeEnabled());
  fireEvent.click(first);
  expect(first).toBeChecked();
  await waitFor(() => expect(screen.getByRole("button", { name: "Editar" })).toBeEnabled());
  expect(all).toBePartiallyChecked();
  fireEvent.click(all);
  expect(first).toBeChecked();
  expect(second).toBeChecked();
  expect(all).toBeChecked();
  expect(screen.queryByText(/actividades seleccionadas en esta página/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await waitFor(() => expect(screen.getByText("Página 2 de 2")).toBeInTheDocument());
  const third = screen.getByRole("checkbox", { name: "Seleccionar Marta · Museo" });
  await waitFor(() => expect(third).toBeEnabled());
  fireEvent.click(third);
  fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" })).toBeChecked());
  fireEvent.change(screen.getByLabelText("Filtrar por actividad"), { target: { value: "Museo" } });
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" })).toBeChecked());
  fireEvent.click(screen.getByRole("button", { name: "Limpiar selección" }));
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" })).not.toBeChecked();
  expect(screen.getByRole("button", { name: "Editar" })).toBeDisabled();
});

it("advierte al recargar tras cerrar el diálogo mientras un envío aceptado sigue pendiente", async () => {
  const item = { ...page().items[0], retired: false };
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [item], totalPages: 1 }));
  const preview = { assignmentId: item.assignmentId, status: "available", criterionKind: "minimumGrade" as const,
    version: "none", activity: "Museo", classification: "complete" as const, missingFields: [], requiresCorrection: false,
    currentValue: null, canRequestSend: true };
  jest.mocked(previewBulk).mockResolvedValue([preview]);
  jest.mocked(saveBulk).mockImplementation(async request => [{ ...preview, status: "saved", sendStatus: "queued", operationId: request.rows[0].operationId }]);
  let finish!: (result: SendOperation) => void;
  jest.mocked(getResultSendOperation).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  render(<ActivityTrackingList />);
  const checkbox = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" });
  await waitFor(() => expect(checkbox).toBeEnabled());
  fireEvent.click(checkbox);
  fireEvent.click(screen.getByRole("button", { name: "Editar" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await screen.findByText(/Envío pendiente/);
  await waitFor(() => expect(getResultSendOperation).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
  const pending = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(pending);
  expect(pending.defaultPrevented).toBe(true);
  const operationId = jest.mocked(getResultSendOperation).mock.calls[0][1];
  await act(async () => finish({ operationId, state: "confirmed", resultVersion: "v1", failureCode: null, isRequester: true }));
  await waitFor(() => {
    const settled = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(settled);
    expect(settled.defaultPrevented).toBe(false);
  });
});

it("no restaura el progreso grupal después de volver a montar la página", async () => {
  const item = { ...page().items[0], retired: false };
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [item], totalPages: 1 }));
  const preview = { assignmentId: item.assignmentId, status: "available", criterionKind: "minimumGrade" as const,
    version: "none", activity: "Museo", classification: "complete" as const, missingFields: [], requiresCorrection: false,
    currentValue: null, canRequestSend: true };
  jest.mocked(previewBulk).mockResolvedValue([preview]);
  jest.mocked(saveBulk).mockImplementation(async request => [{ ...preview, status: "saved", sendStatus: "queued", operationId: request.rows[0].operationId }]);
  jest.mocked(getResultSendOperation).mockImplementation(() => new Promise(() => {}));
  const view = render(<ActivityTrackingList />);
  const checkbox = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" });
  await waitFor(() => expect(checkbox).toBeEnabled());
  fireEvent.click(checkbox);
  fireEvent.click(screen.getByRole("button", { name: "Editar" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await screen.findByText(/Envío pendiente/);
  view.unmount();
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  expect(screen.queryByText(/Resultado de la operación/)).not.toBeInTheDocument();
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
});

it("permite volver a seleccionar una fila incierta tras revisión explícita y verificación individual", async () => {
  const item = { ...page().items[0], retired: false };
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [item], totalPages: 1 }));
  const preview = { assignmentId: item.assignmentId, status: "available", criterionKind: "minimumGrade" as const,
    version: "none", activity: "Museo", classification: "complete" as const, missingFields: [], requiresCorrection: false,
    currentValue: null, canRequestSend: true };
  jest.mocked(previewBulk).mockResolvedValue([preview]);
  jest.mocked(saveBulk).mockRejectedValue(new TypeError("respuesta perdida"));
  jest.mocked(getResultSendOperation).mockRejectedValue(new Error("sin evidencia"));
  jest.mocked(getStudent).mockResolvedValue({ id: "estudiante", name: "Ana", identification: null, specialty: null,
    coordination: null, email: null, phone: null });
  jest.mocked(getActivityResult).mockResolvedValue({ assignmentId: "asignacion", studentId: "estudiante", canEdit: true,
    hasTemporarySendProtection: false, syncStatus: "not_requested" } as ActivityResultDetail);

  const list = render(<ActivityTrackingList />);
  const checkbox = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" });
  await waitFor(() => expect(checkbox).toBeEnabled());
  fireEvent.click(checkbox);
  fireEvent.click(screen.getByRole("button", { name: "Editar" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await screen.findByText(/Resultado no confirmado/);
  fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
  expect(screen.getByText(/confirma la revisión para volver a seleccionarla/i)).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" })).toBeDisabled();
  document.addEventListener("click", event => event.preventDefault(), { once: true });
  fireEvent.click(screen.getByRole("link", { name: "Abrir seguimiento de Museo para Ana Ejemplo" }));
  list.unmount();

  const individual = render(<ActivityResultScreen studentId="estudiante" assignmentId="asignacion" returnTo="tracking" />);
  fireEvent.click(await screen.findByRole("button", { name: "Ya revisé esta actividad" }));
  await screen.findByText(/podrás seleccionar esta actividad nuevamente/i);
  individual.unmount();

  render(<ActivityTrackingList />);
  const restored = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" });
  await waitFor(() => expect(restored).toBeEnabled());
  expect(restored).not.toBeChecked();
  expect(saveBulk).toHaveBeenCalledTimes(1);
});

it("revalida la selección al volver y la descarta si cambió la sesión", async () => {
  const item = { ...page().items[0], retired: false };
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [item] }));
  const first = render(<ActivityTrackingList />);
  const checkbox = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" });
  await waitFor(() => expect(checkbox).toBeEnabled());
  fireEvent.click(checkbox);
  expect(checkbox).toBeChecked();
  fireEvent.click(screen.getByText("Ana Ejemplo"));
  const remembered = takeTrackingView();
  expect(remembered?.selected).toHaveLength(1);
  expect(remembered?.selected?.[0]).not.toHaveProperty("identification");
  rememberTrackingView(remembered!);
  first.unmount();
  render(<ActivityTrackingList />);
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" })).toBeChecked());
  expect(jest.mocked(inspectBulk)).toHaveBeenCalledWith(["asignacion"], "sesion", expect.any(AbortSignal));
});

it("limpia una selección restaurada si el vínculo ya pertenece a otra sesión", async () => {
  const item = { ...page().items[0], retired: false };
  rememberTrackingView({ query: { businessState: "Activo", page: 1, includeRetired: false, route: "", activityState: "",
    student: "", identification: "", activity: "", result: "", specialFields: "" }, coordination: undefined, selected: [item], binding: "anterior" });
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [item] }));
  jest.mocked(inspectBulk).mockRejectedValueOnce(new BulkTrackingError(409, "selection_session_changed"));
  render(<ActivityTrackingList />);
  expect(await screen.findByText("La sesión cambió; se limpió la selección.")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" })).toBeEnabled());
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" })).not.toBeChecked();
});

it.each(["attendance", "modules"] as const)("deshabilita la edición si la selección incluye criterio %s incompatible", async kind => {
  const item = { ...page().items[0], retired: false };
  jest.mocked(getActivityTracking).mockResolvedValue(page({ items: [item, { ...item, assignmentId: "dos", student: "Luis" }] }));
  jest.mocked(inspectBulk).mockImplementation(async ids => ({ binding: "sesion", items: ids.map(id => ({ assignmentId: id,
    status: "available", criterionKind: id === "dos" ? kind : "minimumGrade", version: "none", activity: "Museo",
    classification: null, missingFields: null, requiresCorrection: false, currentValue: null, simulated: false })) }));
  render(<ActivityTrackingList />);
  const first = await screen.findByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo" });
  await waitFor(() => expect(first).toBeEnabled());
  fireEvent.click(first);
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Luis · Museo" }));
  expect(screen.getByRole("button", { name: "Editar" })).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent("criterios distintos");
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
  expect(screen.queryByRole("checkbox", { name: "Seleccionar Ana Ejemplo · Museo (retirada)" })).not.toBeInTheDocument();
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ includeRetired: true, page: 1 }), expect.anything(), expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  expect(filter).not.toBeChecked();
  await waitFor(() => expect(jest.mocked(getActivityTracking)).toHaveBeenCalledWith(expect.objectContaining({ includeRetired: false }), undefined, expect.any(AbortSignal)));
});

it("oculta las filas y la paginación anteriores mientras aplica el estado del negocio", async () => {
  let resolveNew: (value: TrackingPage) => void = () => {};
  const newResponse = new Promise<TrackingPage>(resolve => { resolveNew = resolve; });
  jest.mocked(getActivityTracking).mockImplementation(query => query.businessState === "Egresado" ? newResponse : Promise.resolve(page()));
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  fireEvent.change(screen.getByLabelText("Estado del negocio"), { target: { value: "Egresado" } });
  expect(screen.getByLabelText("Estado del negocio")).toHaveValue("Egresado");
  expect(screen.getByLabelText("Filtrar por estudiante")).toBeEnabled();
  expect(screen.getByRole("region", { name: "Tabla de seguimiento" })).toHaveAttribute("aria-busy", "true");
  expect(screen.getByRole("status")).toHaveTextContent("Cargando seguimiento…");
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Abrir seguimiento/ })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Paginación de actividades")).not.toBeInTheDocument();
  expect(mockPush).not.toHaveBeenCalled();
  await act(async () => { resolveNew(page({ items: [{ ...page().items[0], student: "Luis Egresado" }] })); await newResponse; });
  expect(await screen.findByText("Luis Egresado")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Tabla de seguimiento" })).toHaveAttribute("aria-busy", "false");
  expect(screen.getByLabelText("Paginación de actividades")).toBeInTheDocument();
});

it("mantiene ocultas las filas al escribir aunque termine una respuesta anterior durante la espera", async () => {
  let resolveOld: (value: TrackingPage) => void = () => {};
  const oldResponse = new Promise<TrackingPage>(resolve => { resolveOld = resolve; });
  jest.mocked(getActivityTracking).mockImplementation(query => {
    if (query.businessState === "Egresado" && query.student === "") return oldResponse;
    return Promise.resolve(page({ items: [{ ...page().items[0], student: query.student || "Ana Ejemplo" }] }));
  });
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  fireEvent.change(screen.getByLabelText("Estado del negocio"), { target: { value: "Egresado" } });
  const filter = screen.getByLabelText("Filtrar por estudiante");
  filter.focus();
  fireEvent.change(filter, { target: { value: "María" } });
  expect(filter).toHaveFocus();
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  await act(async () => { resolveOld(page({ items: [{ ...page().items[0], student: "Respuesta anterior" }] })); await oldResponse; });
  expect(screen.queryByText("Respuesta anterior")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Cargando seguimiento…");
  expect(await screen.findByText("María")).toBeInTheDocument();
  expect(screen.queryByText("Respuesta anterior")).not.toBeInTheDocument();
  expect(filter).toHaveFocus();
});

it("oculta la página anterior hasta recibir la página solicitada", async () => {
  let resolvePage: (value: TrackingPage) => void = () => {};
  const nextPage = new Promise<TrackingPage>(resolve => { resolvePage = resolve; });
  jest.mocked(getActivityTracking).mockImplementation(query => query.page === 2 ? nextPage : Promise.resolve(page()));
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  expect(screen.queryByText("Página 1 de 2")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Cargando seguimiento…");
  await act(async () => { resolvePage(page({ page: 2, items: [{ ...page().items[0], student: "Segunda página" }] })); await nextPage; });
  expect(await screen.findByText("Segunda página")).toBeInTheDocument();
  expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
});

it("muestra la nueva coordinación mientras espera su respuesta", async () => {
  let resolveNew: (value: TrackingPage) => void = () => {};
  const newResponse = new Promise<TrackingPage>(resolve => { resolveNew = resolve; });
  jest.mocked(getActivityTracking).mockImplementation((_query, coordination) =>
    coordination === "ref:token-sur" ? newResponse : Promise.resolve(page()));
  render(<ActivityTrackingList />);
  await screen.findByText("Ana Ejemplo");
  const coordination = screen.getByLabelText("Filtrar por coordinación");
  fireEvent.change(coordination, { target: { value: "ref:token-sur" } });
  expect(coordination).toHaveValue("ref:token-sur");
  expect(screen.queryByText("Ana Ejemplo")).not.toBeInTheDocument();
  await act(async () => { resolveNew(page({ selectedCoordination: "ref:token-sur" })); await newResponse; });
  expect(await screen.findByText("Ana Ejemplo")).toBeInTheDocument();
  expect(coordination).toHaveValue("ref:token-sur");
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
