import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { evaluateResult, getActivityResult, getResultSendOperation, GradeHistoryError, requestResultSend, saveResult, type ActivityResultDetail } from "./activity-results-client";
import { ActivityResultForm } from "./activity-result-form";

jest.mock("./activity-results-client", () => ({ ...jest.requireActual("./activity-results-client"),
  getActivityResult: jest.fn(), getResultSendOperation: jest.fn(), evaluateResult: jest.fn(), saveResult: jest.fn(), requestResultSend: jest.fn() }));
beforeAll(() => {
  Object.defineProperty(globalThis.crypto, "subtle", { configurable: true, value: webcrypto.subtle });
  Object.defineProperty(globalThis, "TextEncoder", { configurable: true, value: TextEncoder });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => { jest.resetAllMocks(); sessionStorage.clear(); });

const detail: ActivityResultDetail = {
  assignmentId: "asignacion", studentId: "estudiante", activityId: "actividad", activityName: "Taller",
  criterion: { kind: "minimumGrade", minimum: 70 },
  template: { schemaVersion: 1, specialProperties: [], modules: [],
    localFields: [{ id: "detalle", name: "Detalle", propertyType: "text", isRequiredForCompletion: true }] },
  values: { criterionValue: null, modules: [], fields: [{ fieldId: "detalle", value: null }] },
  evaluation: { criterionState: "pending", missingRequiredFieldIds: ["detalle"], wouldComplete: false },
  version: "none", canEdit: true, hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [],
};

it("captura cero y números decimales de propiedades vinculadas como números", async () => {
  const numeric: ActivityResultDetail = { ...detail,
    template: { ...detail.template, specialProperties: [{ id: "cantidad", name: "Cantidad", propertyType: "number", isRequiredForCompletion: true }] },
    values: { ...detail.values, fields: [...detail.values.fields, { fieldId: "cantidad", value: 0 }] } };
  jest.mocked(getActivityResult).mockResolvedValue(numeric);
  jest.mocked(evaluateResult).mockResolvedValue(numeric.evaluation);
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "v", evaluation: numeric.evaluation,
    values: numeric.values, hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [] });
  render(<ActivityResultForm assignmentId="asignacion" />);
  const input = await screen.findByLabelText(/cantidad/i);
  expect(input).toHaveValue("0");
  fireEvent.change(input, { target: { value: "-12.345" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  await waitFor(() => expect(evaluateResult).toHaveBeenCalled());
  expect(jest.mocked(evaluateResult).mock.calls[0][1].values.fields.find(field => field.fieldId === "cantidad")?.value).toBe(-12.345);
});

it("conserva la entrada y bloquea el guardado si el navegador redondearía un número", async () => {
  const numeric: ActivityResultDetail = { ...detail,
    template: { ...detail.template, specialProperties: [{ id: "cantidad", name: "Cantidad", propertyType: "number", isRequiredForCompletion: true }] },
    values: { ...detail.values, fields: [...detail.values.fields, { fieldId: "cantidad", value: 0 }] } };
  jest.mocked(getActivityResult).mockResolvedValue(numeric);
  render(<ActivityResultForm assignmentId="asignacion" />);
  const input = await screen.findByLabelText(/cantidad/i);
  fireEvent.change(input, { target: { value: "9007199254740993" } });
  expect(input).toHaveValue("9007199254740993");
  expect(screen.getByRole("alert")).toHaveTextContent(/no se puede conservar este número con precisión/i);
  expect(screen.getByRole("button", { name: "Guardar avance" })).toBeDisabled();
  fireEvent.change(input, { target: { value: "123" } });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Guardar avance" })).toBeEnabled();
});

it("protege el criterio y los campos enviados mientras el resultado es incierto", async () => {
  const pending: ActivityResultDetail = { ...detail, hasTemporarySendProtection: true, temporarySendState: "unknown",
    pendingProtectedFieldIds: ["remoto"], template: { ...detail.template,
      specialProperties: [{ id: "remoto", name: "Campo vinculado", propertyType: "text", isRequiredForCompletion: false }] },
    values: { ...detail.values, fields: [...detail.values.fields, { fieldId: "remoto", value: "valor" }] } };
  jest.mocked(getActivityResult).mockResolvedValue(pending);
  render(<ActivityResultForm assignmentId="asignacion" />);
  expect(await screen.findByLabelText(/calificación/i)).toBeDisabled();
  expect(screen.getByLabelText(/campo vinculado/i)).toBeDisabled();
  expect(screen.getByLabelText(/detalle/i)).toBeEnabled();
  expect(screen.getByText(/resultado del envío no confirmado/i)).toBeInTheDocument();
});

it("actualiza el estado pendiente sin reemplazar los cambios locales", async () => {
  const pending: ActivityResultDetail = { ...detail, hasTemporarySendProtection: true, temporarySendState: "dispatching", pendingProtectedFieldIds: [] };
  const refreshed: ActivityResultDetail = { ...pending, hasTemporarySendProtection: false, temporarySendState: null,
    values: { ...pending.values, fields: [{ fieldId: "detalle", value: "valor guardado" }] } };
  jest.mocked(getActivityResult).mockResolvedValueOnce(pending).mockResolvedValue(refreshed);
  jest.useFakeTimers();
  try {
    render(<ActivityResultForm assignmentId="asignacion" />);
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByText(/envío pendiente a HubSpot/i)).toBeInTheDocument();
    expect(requestResultSend).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "mi cambio" } });
    await act(async () => { jest.advanceTimersByTime(5000); await Promise.resolve(); });
    expect(screen.getByLabelText(/detalle/i)).toHaveValue("mi cambio");
    expect(screen.queryByText(/envío pendiente a HubSpot/i)).not.toBeInTheDocument();
  } finally { jest.useRealTimers(); }
});

it("solicita el envío independiente de la versión guardada y oculta el botón si hay cambios", async () => {
  const ready: ActivityResultDetail = { ...detail, version: "version-guardada", canRequestSend: true,
    evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true } };
  jest.mocked(getActivityResult).mockResolvedValue(ready);
  jest.mocked(requestResultSend).mockImplementation(async (_, request) => ({ operationId: request.operationId, state: "queued", resultVersion: ready.version }));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Enviar a HubSpot" }));
  await waitFor(() => expect(requestResultSend).toHaveBeenCalledTimes(1));
  expect(jest.mocked(requestResultSend).mock.calls[0][1]).toMatchObject({ mode: "saved", version: "version-guardada" });
  await waitFor(() => expect(screen.getByLabelText(/detalle/i)).toBeEnabled());
  fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "cambio" } });
  expect(screen.queryByRole("button", { name: "Enviar a HubSpot" })).not.toBeInTheDocument();
  expect(screen.getByText(/guarda los cambios antes de enviar/i)).toBeInTheDocument();
});

it("reutiliza la operación si se pierde la respuesta del envío", async () => {
  const ready: ActivityResultDetail = { ...detail, version: "version-guardada", canRequestSend: true,
    evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true } };
  jest.mocked(getActivityResult).mockResolvedValue(ready);
  jest.mocked(requestResultSend).mockRejectedValue(new Error("sin respuesta"));
  jest.mocked(getResultSendOperation).mockRejectedValue(new Error("sin estado"));
  const { unmount } = render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Enviar a HubSpot" }));
  await screen.findByText(/no fue posible confirmar la solicitud/i);
  const stored = sessionStorage.getItem("seg04:send:asignacion");
  expect(stored).not.toContain("detalle");
  unmount();
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Enviar a HubSpot" }));
  await waitFor(() => expect(requestResultSend).toHaveBeenCalledTimes(2));
  expect(jest.mocked(requestResultSend).mock.calls[0][1].operationId).toBe(jest.mocked(requestResultSend).mock.calls[1][1].operationId);
});

it("consulta el estado de la misma operación cuando se pierde la respuesta", async () => {
  const ready: ActivityResultDetail = { ...detail, version: "version-guardada", canRequestSend: true,
    evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true } };
  jest.mocked(getActivityResult).mockResolvedValue(ready);
  jest.mocked(requestResultSend).mockRejectedValue(new Error("sin respuesta"));
  jest.mocked(getResultSendOperation).mockImplementation(async (_, operationId) => ({ operationId, state: "queued", resultVersion: ready.version, failureCode: null, isRequester: true }));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Enviar a HubSpot" }));
  expect(await screen.findByText(/solicitud de envío a HubSpot aceptada/i)).toBeInTheDocument();
  expect(getResultSendOperation).toHaveBeenCalledWith("asignacion", jest.mocked(requestResultSend).mock.calls[0][1].operationId);
  expect(requestResultSend).toHaveBeenCalledTimes(1);
});

it("no atribuye al usuario actual una operación anterior de otra persona", async () => {
  const ready: ActivityResultDetail = { ...detail, version: "version-guardada", canRequestSend: true,
    evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true } };
  jest.mocked(getActivityResult).mockResolvedValue(ready);
  jest.mocked(requestResultSend).mockRejectedValue(new Error("sin respuesta"));
  jest.mocked(getResultSendOperation).mockImplementation(async (_, operationId) => ({ operationId, state: "queued", resultVersion: ready.version, failureCode: null, isRequester: false }));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Enviar a HubSpot" }));
  expect(await screen.findByText(/no fue posible confirmar la solicitud/i)).toBeInTheDocument();
  expect(screen.queryByText(/solicitud de envío a HubSpot aceptada/i)).not.toBeInTheDocument();
});

it("no atribuye una solicitud anterior a valores distintos después de recargar", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  jest.mocked(evaluateResult).mockResolvedValue({ criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true, canRequestSend: true });
  jest.mocked(requestResultSend).mockRejectedValue(new Error("sin respuesta"));
  jest.mocked(getResultSendOperation).mockRejectedValue(new Error("sin estado"));
  const { unmount } = render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/detalle/i), { target: { value: "primer valor privado" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  fireEvent.click(await screen.findByRole("button", { name: "Guardar y enviar a HubSpot" }));
  await screen.findByText(/no fue posible confirmar la solicitud/i);
  expect(sessionStorage.getItem("seg04:send:asignacion")).not.toContain("primer valor privado");
  unmount();
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/detalle/i), { target: { value: "otro valor" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  fireEvent.click(await screen.findByRole("button", { name: "Guardar y enviar a HubSpot" }));
  expect(await screen.findByText(/no fue posible verificar una solicitud anterior/i)).toBeInTheDocument();
  expect(requestResultSend).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText(/detalle/i)).toHaveValue("otro valor");
});

it("no presenta un conflicto de solicitud como si se hubiera aceptado", async () => {
  const ready: ActivityResultDetail = { ...detail, version: "version-guardada", canRequestSend: true,
    evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true } };
  jest.mocked(getActivityResult).mockResolvedValue(ready);
  jest.mocked(requestResultSend).mockRejectedValue(new GradeHistoryError(409));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Enviar a HubSpot" }));
  expect(await screen.findByText(/no se pudo aceptar la solicitud/i)).toBeInTheDocument();
  expect(getResultSendOperation).not.toHaveBeenCalled();
  expect(screen.queryByText(/solicitud de envío a HubSpot aceptada/i)).not.toBeInTheDocument();
});

it("solicita guardar y enviar en una sola operación cuando la evaluación lo permite", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  jest.mocked(evaluateResult).mockResolvedValue({ criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true, canRequestSend: true });
  jest.mocked(requestResultSend).mockImplementation(async (_, request) => ({ operationId: request.operationId, state: "queued", resultVersion: "nueva" }));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/calificación/i), { target: { value: "70" } });
  fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Listo" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  fireEvent.click(await screen.findByRole("button", { name: "Guardar y enviar a HubSpot" }));
  await waitFor(() => expect(requestResultSend).toHaveBeenCalledTimes(1));
  expect(jest.mocked(requestResultSend).mock.calls[0][1]).toMatchObject({ mode: "saveAndSend", version: "none",
    values: { criterionValue: 70, fields: [{ fieldId: "detalle", value: "Listo" }] } });
  expect(saveResult).not.toHaveBeenCalled();
});

it("vuelve a mostrar el botón después de guardar y revalidar la elegibilidad", async () => {
  const initial: ActivityResultDetail = { ...detail, version: "anterior", canRequestSend: true,
    evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true } };
  const savedValues = { ...detail.values, fields: [{ fieldId: "detalle", value: "cambio" }] };
  const refreshed: ActivityResultDetail = { ...initial, version: "nueva", values: savedValues };
  jest.mocked(getActivityResult).mockResolvedValueOnce(initial).mockResolvedValue(refreshed);
  jest.mocked(evaluateResult).mockResolvedValue(initial.evaluation);
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "nueva", values: savedValues, evaluation: initial.evaluation,
    hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [] });
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/detalle/i), { target: { value: "cambio" } });
  expect(screen.queryByRole("button", { name: "Enviar a HubSpot" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  fireEvent.click(await screen.findByRole("button", { name: "Guardar solo en el Hub" }));
  expect(await screen.findByRole("button", { name: "Enviar a HubSpot" })).toBeEnabled();
});

it("comunica un rechazo de permisos sin afirmar un envío confirmado", async () => {
  jest.mocked(getActivityResult).mockResolvedValue({ ...detail, syncStatus: "failed_not_applied", sendFailureCode: "permission_denied" });
  render(<ActivityResultForm assignmentId="asignacion" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/no se pudo enviar a HubSpot por falta de permisos/i);
  expect(screen.queryByRole("img", { name: "Último envío confirmado" })).not.toBeInTheDocument();
});

it("no ofrece el envío si el servidor indica que la actividad no está lista", async () => {
  const evaluation: ActivityResultDetail["evaluation"] = { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true, canRequestSend: false };
  jest.mocked(getActivityResult).mockResolvedValue({ ...detail, evaluation, canRequestSend: false });
  jest.mocked(evaluateResult).mockResolvedValue(evaluation);
  render(<ActivityResultForm assignmentId="asignacion" />);
  await screen.findByRole("button", { name: "Guardar avance" });
  expect(screen.queryByRole("button", { name: "Enviar a HubSpot" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  expect(await screen.findByRole("button", { name: "Guardar y enviar a HubSpot" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Guardar solo en el Hub" })).toBeEnabled();
});

it("explica cuando HubSpot rechaza una propiedad vinculada o sus opciones", async () => {
  jest.mocked(getActivityResult).mockResolvedValue({ ...detail, syncStatus: "failed_not_applied", sendFailureCode: "property_changed" });
  render(<ActivityResultForm assignmentId="asignacion" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/propiedad vinculada o sus opciones cambiaron/i);
  expect(screen.queryByRole("img", { name: "Último envío confirmado" })).not.toBeInTheDocument();
});

it("explica si cambió la configuración local al solicitar el envío", async () => {
  const ready: ActivityResultDetail = { ...detail, version: "guardada", canRequestSend: true,
    evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true } };
  jest.mocked(getActivityResult).mockResolvedValue(ready);
  jest.mocked(requestResultSend).mockRejectedValue(new GradeHistoryError(409, "mapping_changed"));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Enviar a HubSpot" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/propiedades vinculadas de la actividad cambiaron/i);
});

it("guarda un avance parcial sin exigir campos requeridos", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  jest.mocked(evaluateResult).mockResolvedValue({ criterionState: "pending", missingRequiredFieldIds: ["detalle"], wouldComplete: false });
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "version-nueva", evaluation: detail.evaluation,
    values: detail.values, hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [] });
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/detalle/i), { target: { value: " avance " } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  await waitFor(() => expect(saveResult).toHaveBeenCalledTimes(1));
  expect(jest.mocked(saveResult).mock.calls[0][1].values.fields[0].value).toBe(" avance ");
  expect(await screen.findByRole("status")).toHaveTextContent(/guardado en el hub/i);
});

it("si se completa, exige elegir guardado local y no envía a HubSpot", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  jest.mocked(evaluateResult).mockResolvedValue({ criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true });
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "nueva", evaluation: { criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true },
    values: detail.values, hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [] });
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/calificación/i), { target: { value: "70" } });
  fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Listo" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  expect(await screen.findByRole("dialog", { name: "Guardar actividad" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Guardar y enviar a HubSpot" })).toBeDisabled();
  expect(saveResult).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Guardar solo en el Hub" }));
  await waitFor(() => expect(saveResult).toHaveBeenCalledTimes(1));
});

it("protege la nota confirmada, deja campos locales editables y advierte al corregir", async () => {
  jest.mocked(getActivityResult).mockResolvedValue({ ...detail, hasConfirmedSync: true, lastConfirmedAt: null });
  render(<ActivityResultForm assignmentId="asignacion" />);
  expect(await screen.findByLabelText(/calificación/i)).toBeDisabled();
  expect(screen.getByLabelText(/detalle/i)).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Corregir" }));
  expect(screen.getByRole("alert")).toHaveTextContent(/replicar.*manualmente/i);
  expect(screen.getByLabelText(/calificación/i)).toBeEnabled();
});

it("bloquea de nuevo los campos protegidos después de guardar una corrección", async () => {
  jest.mocked(getActivityResult).mockResolvedValue({ ...detail, hasConfirmedSync: true, lastConfirmedAt: null });
  jest.mocked(evaluateResult).mockResolvedValue({ criterionState: "failed", missingRequiredFieldIds: ["detalle"], wouldComplete: false });
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "nueva", evaluation: detail.evaluation,
    values: detail.values, hasConfirmedSync: true, lastConfirmedAt: null, protectedFieldIds: [] });
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Corregir" }));
  fireEvent.change(screen.getByLabelText(/calificación/i), { target: { value: "20" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  await waitFor(() => expect(screen.getByLabelText(/calificación/i)).toBeDisabled());
  expect(jest.mocked(saveResult).mock.calls[0][1].correctionConfirmed).toBe(true);
  expect(screen.getByText("Último envío confirmado")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
it("conserva la captura y la corrección al encontrar una versión obsoleta", async () => {
  jest.mocked(getActivityResult).mockResolvedValue({ ...detail, hasConfirmedSync: true, lastConfirmedAt: null });
  jest.mocked(evaluateResult).mockRejectedValue(new GradeHistoryError(409));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Corregir" }));
  fireEvent.change(screen.getByLabelText(/calificación/i), { target: { value: "75" } });
  fireEvent.change(screen.getByLabelText(/detalle/i), { target: { value: "Conservar" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  expect(await screen.findByText(/la actividad cambió/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/calificación/i)).toHaveValue(75);
  expect(screen.getByLabelText(/detalle/i)).toHaveValue("Conservar");
  expect(screen.getByText(/replicarse manualmente/i)).toBeInTheDocument();
  expect(saveResult).not.toHaveBeenCalled();
});
it("permite comparar la versión actual sin descartar la captura tras un conflicto", async () => {
  jest.mocked(getActivityResult).mockResolvedValueOnce(detail).mockResolvedValueOnce({ ...detail, version: "version-actual",
    values: { ...detail.values, criterionValue: 80, fields: [{ fieldId: "detalle", value: "Valor actual" }] } });
  jest.mocked(evaluateResult).mockRejectedValueOnce(new GradeHistoryError(409)).mockResolvedValueOnce({ criterionState: "pending", missingRequiredFieldIds: [], wouldComplete: false });
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "version-final", evaluation: detail.evaluation,
    values: detail.values, hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [] });
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/detalle/i), { target: { value: "Mi avance" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  fireEvent.click(await screen.findByRole("button", { name: /comparar con la versión actual/i }));
  expect(await screen.findByText("Valor actual")).toBeInTheDocument();
  expect(screen.getByLabelText(/detalle/i)).toHaveValue("Mi avance");
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  await waitFor(() => expect(evaluateResult).toHaveBeenLastCalledWith("asignacion", expect.objectContaining({ version: "version-actual" })));
});
it("rechaza una actividad que no corresponde a la ficha indicada", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  render(<ActivityResultForm assignmentId="asignacion" studentId="otro-estudiante" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/no corresponde al estudiante/i);
  expect(screen.queryByLabelText(/calificación/i)).not.toBeInTheDocument();
});

it("cancelar el diálogo conserva la captura y permite seguir editando", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  jest.mocked(evaluateResult).mockResolvedValue({ criterionState: "passed", missingRequiredFieldIds: [], wouldComplete: true });
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/detalle/i), { target: { value: "Mi avance" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  await screen.findByRole("dialog", { name: "Guardar actividad" });
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Guardar avance" })).toHaveFocus();
  expect(screen.getByLabelText(/detalle/i)).toHaveValue("Mi avance");
  expect(saveResult).not.toHaveBeenCalled();
});

it("conserva la captura si falla el guardado", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  jest.mocked(evaluateResult).mockResolvedValue({ criterionState: "pending", missingRequiredFieldIds: ["detalle"], wouldComplete: false });
  jest.mocked(saveResult).mockRejectedValue(new GradeHistoryError(503));
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.change(await screen.findByLabelText(/detalle/i), { target: { value: "Mi avance" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar avance" }));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.getByLabelText(/detalle/i)).toHaveValue("Mi avance");
});

it("actualiza el seguimiento tras guardar y muestra el estado y la protección vigentes", async () => {
  const evaluation = { criterionState: "passed" as const, missingRequiredFieldIds: [], wouldComplete: true };
  const values = { ...detail.values, criterionValue: 90, fields: [{ fieldId: "detalle", value: "Guardado" }] };
  jest.mocked(getActivityResult).mockResolvedValueOnce(detail).mockResolvedValueOnce({ ...detail, values, evaluation,
    version: "nueva", hasConfirmedSync: true, protectedFieldIds: ["detalle"] });
  jest.mocked(evaluateResult).mockResolvedValue(evaluation);
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "nueva", values, evaluation,
    hasConfirmedSync: true, lastConfirmedAt: null, protectedFieldIds: ["detalle"] });
  render(<ActivityResultForm assignmentId="asignacion" studentId="estudiante" />);
  fireEvent.click(await screen.findByRole("button", { name: "Guardar avance" }));
  fireEvent.click(await screen.findByRole("button", { name: "Guardar solo en el Hub" }));
  expect(await screen.findByText(/actividad completada/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByLabelText(/calificación/i)).toBeDisabled());
  expect(screen.getByLabelText(/detalle/i)).toBeDisabled();
  expect(screen.getByLabelText(/detalle/i)).toHaveValue("Guardado");
  expect(screen.getByRole("status")).toHaveTextContent(/guardado en el hub/i);
  expect(getActivityResult).toHaveBeenCalledTimes(2);
});

it("informa el guardado exitoso y bloquea la edición si falla la actualización posterior", async () => {
  jest.mocked(getActivityResult).mockResolvedValueOnce(detail).mockRejectedValueOnce(new GradeHistoryError(503));
  jest.mocked(evaluateResult).mockResolvedValue(detail.evaluation);
  jest.mocked(saveResult).mockResolvedValue({ id: "r", version: "nueva", values: detail.values, evaluation: detail.evaluation,
    hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [] });
  render(<ActivityResultForm assignmentId="asignacion" />);
  fireEvent.click(await screen.findByRole("button", { name: "Guardar avance" }));
  expect(await screen.findByText(/no fue posible actualizar la vista/i)).toHaveTextContent(/guardado en el hub/i);
  expect(screen.getByLabelText(/calificación/i)).toBeDisabled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
