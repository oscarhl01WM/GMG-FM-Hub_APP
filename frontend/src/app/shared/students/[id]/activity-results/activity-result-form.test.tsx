import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { evaluateResult, getActivityResult, GradeHistoryError, saveResult, type ActivityResultDetail } from "./activity-results-client";
import { ActivityResultForm } from "./activity-result-form";

jest.mock("./activity-results-client", () => ({ ...jest.requireActual("./activity-results-client"),
  getActivityResult: jest.fn(), evaluateResult: jest.fn(), saveResult: jest.fn() }));
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => jest.resetAllMocks());

const detail: ActivityResultDetail = {
  assignmentId: "asignacion", studentId: "estudiante", activityId: "actividad", activityName: "Taller",
  criterion: { kind: "minimumGrade", minimum: 70 },
  template: { schemaVersion: 1, specialProperties: [], modules: [],
    localFields: [{ id: "detalle", name: "Detalle", propertyType: "text", isRequiredForCompletion: true }] },
  values: { criterionValue: null, modules: [], fields: [{ fieldId: "detalle", value: null }] },
  evaluation: { criterionState: "pending", missingRequiredFieldIds: ["detalle"], wouldComplete: false },
  version: "none", canEdit: true, hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [],
};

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
