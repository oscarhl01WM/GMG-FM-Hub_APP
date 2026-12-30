import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ActivityTrackingBulkDialog } from "./activity-tracking-bulk-dialog";
import { BulkTrackingError, previewBulk, saveBulk, type BulkTrackingItem, type TrackingItem } from "./activity-tracking-client";
import { getResultSendOperation } from "../students/[id]/activity-results/activity-results-client";

jest.mock("./activity-tracking-client", () => ({ ...jest.requireActual("./activity-tracking-client"), previewBulk: jest.fn(), saveBulk: jest.fn() }));
jest.mock("../students/[id]/activity-results/activity-results-client", () => ({
  ...jest.requireActual("../students/[id]/activity-results/activity-results-client"), getResultSendOperation: jest.fn(),
}));

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => jest.resetAllMocks());

function item(id: string, student: string): TrackingItem {
  return { assignmentId: id, studentId: id, retired: false, student, identification: null, coordination: null,
    activityType: "Curso", activity: "Inglés", route: { state: "none", name: null, version: null },
    activityState: { state: "available", value: "pending" }, result: { state: "missing", display: null },
    specialFields: { state: "available", items: [] } };
}
function row(id: string, classification: BulkTrackingItem["classification"], missingFields: string[] = []): BulkTrackingItem {
  return { assignmentId: id, status: "available", criterionKind: "minimumGrade", version: "none", activity: "Inglés",
    classification, missingFields, requiresCorrection: false, currentValue: null, simulated: false, canRequestSend: classification === "complete" };
}

it("revisa las tres categorías y solicita envío solo para filas completas marcadas", async () => {
  const rows = [item("a", "Ana"), item("l", "Luis"), item("s", "Sofía")];
  const capabilities = new Map(rows.map(entry => [entry.assignmentId, row(entry.assignmentId, null)]));
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete"), row("l", "partial", ["Centro"]), row("s", "failed")]);
  jest.mocked(saveBulk).mockImplementation(async request => [{ ...row("a", null), status: "saved", sendStatus: "queued", operationId: request.rows[0].operationId },
    { ...row("l", null), status: "saved" }, { ...row("s", null), status: "saved" }]);
  const onSaved = jest.fn();
  render(<ActivityTrackingBulkDialog items={rows} capabilities={capabilities} onClose={jest.fn()} onRemove={jest.fn()} onSaved={onSaved} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(await screen.findByText(/Falta el valor para Centro/)).toBeInTheDocument();
  expect(screen.getByRole("navigation", { name: "Progreso de la edición" }).querySelector('[aria-current="step"]')).toHaveTextContent("Revisión");
  expect(screen.getByText(/Marca las actividades completadas/)).toBeInTheDocument();
  expect(screen.queryByText("Simular sincronización")).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Completados" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Avance parcial" })).toBeInTheDocument();
  const approved = screen.getByRole("region", { name: "Aprobados" });
  const failed = screen.getByRole("region", { name: "Reprobados" });
  expect(within(approved).getByRole("region", { name: "Avance parcial" })).toBeInTheDocument();
  expect(approved).not.toContainElement(failed);
  expect(screen.getByRole("heading", { name: "Aprobados", level: 3 })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Reprobados", level: 3 })).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: /Enviar a HubSpot Ana/ })).toBeChecked();
  expect(screen.queryByRole("checkbox", { name: /Enviar a HubSpot Luis/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("checkbox", { name: /Enviar a HubSpot Sofía/ })).not.toBeInTheDocument();
  expect(within(screen.getByText("Reprobados").parentElement!).getByText(/Sofía/)).toBeInTheDocument();
  expect(saveBulk).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(screen.getByRole("navigation", { name: "Progreso de la edición" }).querySelector('[aria-current="step"]')).toHaveTextContent("Confirmación");
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(["a", "l", "s"]));
  expect(saveBulk).toHaveBeenCalledWith(expect.objectContaining({ value: 80, rows: [
    { assignmentId: "a", version: "none", requestSend: true, operationId: expect.any(String) }, { assignmentId: "l", version: "none", requestSend: false },
    { assignmentId: "s", version: "none", requestSend: false },
  ] }));
  expect(screen.getByText(/Envío pendiente/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Aceptar" })).toBeInTheDocument();
});

it("no ofrece reintento automático cuando se pierde la respuesta del guardado", async () => {
  const rows = [item("a", "Ana")];
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete")]);
  jest.mocked(saveBulk).mockRejectedValue(new TypeError("red"));
  const onUncertain = jest.fn();
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])} onClose={jest.fn()} onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={onUncertain} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  expect(await screen.findByText(/Resultado no confirmado/)).toBeInTheDocument();
  expect(onUncertain).toHaveBeenCalledWith(["a"]);
  expect(screen.queryByRole("button", { name: "Revisar filas omitidas" })).not.toBeInTheDocument();
});

it.each([
  ["una respuesta perdida", () => new TypeError("red"), "Resultado no confirmado"],
  ["un rechazo conocido", () => new BulkTrackingError(400), "Omitido: el valor no es válido"],
])("conserva las omisiones de la revisión tras %s", async (_name, failure, firstOutcome) => {
  const rows = [item("a", "Ana"), item("l", "Luis")];
  const capabilities = new Map(rows.map(entry => [entry.assignmentId, row(entry.assignmentId, null)]));
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete"), { ...row("l", null), status: "conflict" }]);
  jest.mocked(saveBulk).mockRejectedValue(failure());
  render(<ActivityTrackingBulkDialog items={rows} capabilities={capabilities} onClose={jest.fn()}
    onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  expect(await screen.findByText(new RegExp(firstOutcome))).toBeInTheDocument();
  const omitted = screen.getByText("Luis · Inglés").closest("li")!;
  expect(within(omitted).getByText("Omitido: el resultado cambió")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Revisar filas omitidas" })).toBeInTheDocument();
  if (failure() instanceof TypeError) {
    fireEvent.click(screen.getByRole("button", { name: "Revisar filas omitidas" }));
    await waitFor(() => expect(previewBulk).toHaveBeenLastCalledWith(expect.objectContaining({ rows: [{ assignmentId: "l" }] })));
    expect(saveBulk).toHaveBeenCalledTimes(1);
  }
});

it("recupera una aceptación perdida consultando la misma operación, sin reenviar", async () => {
  const rows = [item("a", "Ana")];
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete")]);
  jest.mocked(saveBulk).mockRejectedValue(new TypeError("respuesta perdida"));
  jest.mocked(getResultSendOperation).mockImplementation(async (_id, operationId) => ({
    operationId, state: "queued", resultVersion: "guardada", failureCode: null, isRequester: true,
  }));
  const onSaved = jest.fn(); const onAccepted = jest.fn(); const onUncertain = jest.fn();
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])} onClose={jest.fn()}
    onRemove={jest.fn()} onSaved={onSaved} onUncertain={onUncertain} onAccepted={onAccepted} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  expect(await screen.findByText(/Guardado o sin cambios · Envío pendiente/)).toBeInTheDocument();
  const operationId = jest.mocked(saveBulk).mock.calls[0][0].rows[0].operationId;
  expect(getResultSendOperation).toHaveBeenCalledWith("a", operationId, expect.any(AbortSignal));
  expect(saveBulk).toHaveBeenCalledTimes(1);
  expect(onSaved).toHaveBeenCalledWith(["a"]);
  expect(onUncertain).toHaveBeenCalledWith([]);
  expect(onAccepted).toHaveBeenCalledWith([expect.objectContaining({ assignmentId: "a", operationId, state: "queued" })]);
});

it("no atribuye a la persona una operación recuperada de otro solicitante", async () => {
  const rows = [item("a", "Ana")];
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete")]);
  jest.mocked(saveBulk).mockRejectedValue(new TypeError("respuesta perdida"));
  jest.mocked(getResultSendOperation).mockImplementation(async (_id, operationId) => ({
    operationId, state: "confirmed", resultVersion: "v1", failureCode: null, isRequester: false,
  }));
  const onSaved = jest.fn(); const onUncertain = jest.fn();
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])} onClose={jest.fn()}
    onRemove={jest.fn()} onSaved={onSaved} onUncertain={onUncertain} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  expect(await screen.findByText(/Resultado no confirmado/)).toBeInTheDocument();
  expect(screen.queryByText(/Enviado a HubSpot/)).not.toBeInTheDocument();
  expect(onSaved).toHaveBeenCalledWith([]);
  expect(onUncertain).toHaveBeenCalledWith(["a"]);
  expect(saveBulk).toHaveBeenCalledTimes(1);
});

it("permite revisar un conflicto sin repetir las filas ya guardadas", async () => {
  const rows = [item("a", "Ana"), item("l", "Luis")];
  jest.mocked(previewBulk).mockResolvedValueOnce([row("a", "complete"), row("l", "complete")])
    .mockResolvedValueOnce([{ ...row("l", "complete"), version: "nueva", currentValue: 70 }]);
  jest.mocked(saveBulk).mockResolvedValueOnce([{ ...row("a", null), status: "saved" },
    { ...row("l", null), status: "result_version_conflict" }]).mockResolvedValueOnce([{ ...row("l", null), status: "saved" }]);
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map(rows.map(entry => [entry.assignmentId, row(entry.assignmentId, null)]))}
    onClose={jest.fn()} onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  fireEvent.click(await screen.findByRole("button", { name: "Revisar filas omitidas" }));
  expect(await screen.findByText(/Actual: 70 · Propuesto: 80/)).toBeInTheDocument();
  expect(previewBulk).toHaveBeenLastCalledWith(expect.objectContaining({ rows: [{ assignmentId: "l" }] }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await waitFor(() => expect(saveBulk).toHaveBeenCalledTimes(2));
  expect(jest.mocked(saveBulk).mock.calls[1][0].rows).toEqual([{ assignmentId: "l", version: "nueva", requestSend: true, operationId: expect.any(String) }]);
});

it("muestra la advertencia y requiere una confirmación explícita para la corrección protegida", async () => {
  const rows = [item("a", "Ana")];
  jest.mocked(previewBulk).mockResolvedValue([{ ...row("a", "complete"), requiresCorrection: true }]);
  jest.mocked(saveBulk).mockResolvedValue([{ ...row("a", null), status: "saved" }]);
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])} onClose={jest.fn()}
    onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  const confirmation = await screen.findByRole("checkbox", { name: /Confirmo la corrección/ });
  expect(confirmation).not.toBeChecked();
  fireEvent.click(confirmation);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await waitFor(() => expect(saveBulk).toHaveBeenCalledWith(expect.objectContaining({ correctionConfirmed: true })));
});

it("permite quitar una fila antes de revisar", () => {
  const rows = [item("a", "Ana"), item("l", "Luis")];
  const onRemove = jest.fn();
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map(rows.map(entry => [entry.assignmentId, row(entry.assignmentId, null)]))}
    onClose={jest.fn()} onRemove={onRemove} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  const entry = screen.getByText("Ana").closest("li")!;
  fireEvent.click(within(entry).getByRole("button", { name: "Quitar Ana · Inglés" }));
  expect(onRemove).toHaveBeenCalledWith("a");
  expect(previewBulk).not.toHaveBeenCalled();
});

it("permite guardar localmente y explica cuándo el envío no está disponible", async () => {
  const rows = [item("a", "Ana"), item("l", "Luis")];
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete"), { ...row("l", "complete"), canRequestSend: false }]);
  jest.mocked(saveBulk).mockResolvedValue(rows.map(entry => ({ ...row(entry.assignmentId, null), status: "saved" })));
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map(rows.map(entry => [entry.assignmentId, row(entry.assignmentId, null)]))}
    onClose={jest.fn()} onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  const checkbox = await screen.findByRole("checkbox", { name: /Enviar a HubSpot Ana/ });
  fireEvent.click(checkbox);
  expect(screen.queryByRole("checkbox", { name: /Enviar a HubSpot Luis/ })).not.toBeInTheDocument();
  expect(screen.getByText(/Envío no disponible/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await waitFor(() => expect(saveBulk).toHaveBeenCalled());
  expect(jest.mocked(saveBulk).mock.calls[0][0].rows).toEqual([
    { assignmentId: "a", version: "none", requestSend: false }, { assignmentId: "l", version: "none", requestSend: false },
  ]);
});

it("distingue el contenido ya sincronizado de un envío no disponible", async () => {
  const rows = [item("a", "Ana"), item("l", "Luis")];
  jest.mocked(previewBulk).mockResolvedValue([
    { ...row("a", "complete"), canRequestSend: false, sendStatus: "already_synced" },
    { ...row("l", "complete"), canRequestSend: false, sendStatus: "unavailable" },
  ]);
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map(rows.map(entry => [entry.assignmentId, row(entry.assignmentId, null)]))}
    onClose={jest.fn()} onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(await screen.findByText("Ya sincronizada con HubSpot")).toBeInTheDocument();
  expect(screen.getByText("Envío no disponible para esta actividad.")).toBeInTheDocument();
  expect(screen.queryByRole("checkbox", { name: /Enviar a HubSpot/ })).not.toBeInTheDocument();
});

it("no atribuye un envío anterior al guardar localmente la misma actividad", async () => {
  const rows = [item("a", "Ana")];
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete")]);
  jest.mocked(saveBulk).mockResolvedValue([{ ...row("a", null), status: "saved" }]);
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])}
    onClose={jest.fn()} onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()}
    sendStates={new Map([["a", { assignmentId: "a", operationId: "anterior", state: "confirmed" }]])} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: /Enviar a HubSpot Ana/ }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  expect(await screen.findByText("Guardado")).toBeInTheDocument();
  expect(screen.queryByText(/Enviado a HubSpot/)).not.toBeInTheDocument();
});

it("muestra un fallo remoto posterior sin perder el guardado confirmado", async () => {
  const rows = [item("a", "Ana")];
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete")]);
  jest.mocked(saveBulk).mockImplementation(async request => [{ ...row("a", null), status: "saved", sendStatus: "queued", operationId: request.rows[0].operationId }]);
  const props = { items: rows, capabilities: new Map([["a", row("a", null)]]), onClose: jest.fn(),
    onRemove: jest.fn(), onSaved: jest.fn(), onUncertain: jest.fn() };
  const view = render(<ActivityTrackingBulkDialog {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await screen.findByText(/Guardado · Envío pendiente/);
  const operationId = jest.mocked(saveBulk).mock.calls[0][0].rows[0].operationId!;
  view.rerender(<ActivityTrackingBulkDialog {...props} sendStates={new Map([["a", {
    assignmentId: "a", operationId, state: "failed_not_applied", failureCode: "permission_denied",
  }]])} />);
  expect(screen.getByText(/Guardado · No se pudo enviar a HubSpot por falta de permisos/)).toBeInTheDocument();
  view.rerender(<ActivityTrackingBulkDialog {...props} sendStates={new Map([["a", {
    assignmentId: "a", operationId, state: "unknown",
  }]])} />);
  expect(screen.getByText(/Guardado · Resultado de envío desconocido/)).toBeInTheDocument();
  view.rerender(<ActivityTrackingBulkDialog {...props} sendStates={new Map([["a", {
    assignmentId: "a", operationId: "otra-operacion", state: "confirmed",
  }]])} />);
  expect(screen.getByText(/Guardado · Envío pendiente/)).toBeInTheDocument();
  expect(screen.queryByText(/Enviado a HubSpot/)).not.toBeInTheDocument();
});

it("mantiene el diálogo abierto y muestra progreso mientras se guarda", async () => {
  const rows = [item("a", "Ana")];
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete")]);
  let finish!: (value: BulkTrackingItem[]) => void;
  jest.mocked(saveBulk).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const onClose = jest.fn();
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])} onClose={onClose}
    onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  expect(screen.getByRole("status")).toHaveTextContent("Guardando los cambios");
  fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
  expect(onClose).not.toHaveBeenCalled();
  finish([{ ...row("a", null), status: "saved" }]);
  expect(await screen.findByText("Resultado de la operación")).toBeInTheDocument();
});

it("muestra el paso actual y dos acciones, y confirma el cierre sin guardar", () => {
  const rows = [item("a", "Ana")];
  const onClose = jest.fn();
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])} onClose={onClose}
    onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  expect(screen.getByRole("navigation", { name: "Progreso de la edición" }).querySelector('[aria-current="step"]')).toHaveTextContent("Selección");
  expect(screen.getByRole("button", { name: "Atrás" })).toBeDisabled();
  expect(within(screen.getByRole("contentinfo")).getAllByRole("button")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(screen.getByRole("navigation", { name: "Progreso de la edición" }).querySelector('[aria-current="step"]')).toHaveTextContent("Criterio");
  expect(within(screen.getByRole("contentinfo")).getAllByRole("button").map(button => button.textContent)).toEqual(["Atrás", "Siguiente"]);
  fireEvent.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
  expect(screen.getByRole("alertdialog", { name: "¿Salir de la edición?" })).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { bubbles: true, cancelable: true }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cerrar diálogo" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
  fireEvent.click(screen.getByRole("button", { name: "Salir" }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(saveBulk).not.toHaveBeenCalled();
});

it.each([["true", "Asistió"], ["false", "No asistió"]])("describe la asistencia %s como %s al confirmar", async (entry, expected) => {
  const rows = [item("a", "Ana")];
  const attendance = { ...row("a", null), criterionKind: "attendance" as const };
  jest.mocked(previewBulk).mockResolvedValue([{ ...attendance, classification: entry === "true" ? "complete" : "failed" }]);
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", attendance]])} onClose={jest.fn()}
    onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Asistencia"), { target: { value: entry } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(screen.getByText("Confirmar cambios").parentElement).toHaveTextContent(`Se guardará el criterio ${expected} en las actividades elegibles.`);
  expect(screen.queryByText("La sincronización marcada es simulada.")).not.toBeInTheDocument();
  expect(within(screen.getByRole("contentinfo")).getAllByRole("button").map(button => button.textContent)).toEqual(["Atrás", "Confirmar y guardar"]);
});

it.each(["equis", "escape", "aceptar"])("cierra el resultado sin confirmación mediante %s", async method => {
  const rows = [item("a", "Ana")];
  const onClose = jest.fn();
  jest.mocked(previewBulk).mockResolvedValue([row("a", "complete")]);
  jest.mocked(saveBulk).mockResolvedValue([{ ...row("a", null), status: "saved" }]);
  render(<ActivityTrackingBulkDialog items={rows} capabilities={new Map([["a", row("a", null)]])} onClose={onClose}
    onRemove={jest.fn()} onSaved={jest.fn()} onUncertain={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.change(screen.getByLabelText("Nota (0–100)"), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await screen.findByText("Completados");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar y guardar" }));
  await screen.findByText("Resultado de la operación");
  if (method === "escape") fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
  else fireEvent.click(screen.getByRole("button", { name: method === "equis" ? "Cerrar diálogo" : "Aceptar" }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(onClose).toHaveBeenCalledTimes(1);
});
