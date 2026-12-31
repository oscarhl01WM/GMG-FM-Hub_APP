import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ActivityAssignmentScreen } from "./activity-assignment-screen";
import { confirmActivities, DirectAssignmentClientError, getActivityAssignments, getActivityCatalog, reviewActivities, type ActivityReview } from "./activity-assignments-client";
import { entryGuidance, unknownOutcomeNotice } from "./activity-assignment-notice";
jest.mock("./activity-assignments-client", () => ({ ...jest.requireActual("./activity-assignments-client"),
  confirmActivities: jest.fn(), getActivityAssignments: jest.fn(), getActivityCatalog: jest.fn(), reviewActivities: jest.fn() }));
const assignments = jest.mocked(getActivityAssignments); const catalog = jest.mocked(getActivityCatalog);
const review = jest.mocked(reviewActivities); const confirm = jest.mocked(confirmActivities);
const activity = { activityId: "a", typeId: "t", typeName: "Tipo", name: "Curso", presentationLabel: null };
const response: ActivityReview = { activities: [{ ...activity, position: 1, catalogVersion: "v" }], cacheNotice: null,
  businesses: [{ studentId: "s", displayName: null, eligible: true, code: null, reviewVersion: "r", currentRoute: null,
    activities: [{ activityId: "a", position: 1, disposition: "create", assignmentId: null, relation: "without_route", unit: null }] }] };
beforeEach(() => {
  jest.resetAllMocks();
  assignments.mockResolvedValue({ actorId: "actor", canAssignActivities: true, assignments: [], routeAssignments: [], currentRoute: null });
  catalog.mockResolvedValue({ items: [activity], page: 1, pageSize: 20, totalCount: 1, catalogRevision: "set" }); review.mockResolvedValue(response);
});
async function prepare() {
  fireEvent.click(await screen.findByRole("checkbox", { name: /Curso.*Tipo/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar actividades" }));
  await screen.findByRole("heading", { name: "Revisión de actividades" });
}
test("URL fija el negocio, revisión explícita y doble envío bloqueado", async () => {
  let finish!: (value: Awaited<ReturnType<typeof confirmActivities>>) => void;
  confirm.mockReturnValue(new Promise(resolve => { finish = resolve; })); render(<ActivityAssignmentScreen studentId="s" />);
  await prepare();
  const button = screen.getByRole("button", { name: "Confirmar actividades" }); fireEvent.click(button); fireEvent.click(button);
  expect(confirm).toHaveBeenCalledTimes(1); expect(confirm).toHaveBeenCalledWith("s", { activities: [{ activityId: "a", expectedCatalogVersion: "v" }], expectedReviewVersion: "r" });
  finish({ studentId: "s", status: "applied", code: null, message: "Actividades asignadas.", activities: [] });
  await screen.findByText("Actividades asignadas.");
});
test("editar selección invalida la revisión y cancelar no confirma", async () => {
  render(<ActivityAssignmentScreen studentId="s" />); await prepare();
  fireEvent.click(screen.getByRole("button", { name: "Quitar Curso" }));
  expect(screen.queryByRole("button", { name: "Confirmar actividades" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar selección" })); expect(confirm).not.toHaveBeenCalled();
});
test("respuesta perdida solo avisa durante el intento vivo y nunca reenvía", async () => {
  confirm.mockRejectedValue(new DirectAssignmentClientError("outcome_unknown", 503, "unknown"));
  const view = render(<ActivityAssignmentScreen studentId="s" />); await prepare();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar actividades" })); await screen.findByText(unknownOutcomeNotice);
  expect(confirm).toHaveBeenCalledTimes(1); view.unmount(); render(<ActivityAssignmentScreen studentId="s" />);
  expect(screen.getByText(entryGuidance)).toBeInTheDocument(); expect(screen.queryByText(unknownOutcomeNotice)).not.toBeInTheDocument();
  await waitFor(() => expect(assignments).toHaveBeenCalledTimes(2)); expect(confirm).toHaveBeenCalledTimes(1);
});
test("un refresco fallido conserva la certeza del guardado y solo permite repetir la lectura", async () => {
  assignments.mockResolvedValueOnce({ actorId: "actor", canAssignActivities: true, assignments: [], routeAssignments: [], currentRoute: null }).mockRejectedValueOnce(new Error("read"));
  confirm.mockResolvedValue({ studentId: "s", status: "applied", code: null, message: "Actividades asignadas.", activities: [] });
  render(<ActivityAssignmentScreen studentId="s" />); await prepare();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar actividades" }));
  await screen.findByText(/Asignación guardada; no fue posible actualizar la vista/);
  expect(screen.queryByText(unknownOutcomeNotice)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Actualizar ficha" }));
  await waitFor(() => expect(assignments).toHaveBeenCalledTimes(3)); expect(confirm).toHaveBeenCalledTimes(1);
});
test("la capacidad del servidor controla el alta aun cuando no hay ruta ni filas", async () => {
  assignments.mockResolvedValue({ actorId: "actor", canAssignActivities: false, assignments: [], routeAssignments: [], currentRoute: null });
  render(<ActivityAssignmentScreen studentId="s" />);
  await screen.findByText(/No tienes permiso para añadir actividades/);
  expect(screen.getByRole("button", { name: "Revisar actividades" })).toBeDisabled();
});
