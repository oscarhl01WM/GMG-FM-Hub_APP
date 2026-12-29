import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StudentRoute } from "./student-route";
import * as client from "./route-assignments-client";

jest.mock("./route-assignments-client", () => ({
  ...jest.requireActual("./route-assignments-client"), getStudentRoute: jest.fn(), getManualCandidates: jest.fn(),
  linkRouteActivity: jest.fn(), unlinkRouteActivity: jest.fn(),
}));
const api = jest.mocked(client);

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); } });
});

beforeEach(() => jest.resetAllMocks());

it("consulta las candidatas de una unidad y refresca la ruta al vincular", async () => {
  api.getStudentRoute.mockResolvedValue({ routeAssignmentId: "route", version: "v1", name: "Mi ruta", canEdit: true,
    units: [{ unitId: "unit", name: "Curso", linkedActivityName: null }] });
  api.getManualCandidates.mockResolvedValue({ candidateSetToken: "set", routeAssignmentVersion: "v1", nextPage: null,
    items: [{ activityAssignmentId: "activity", name: "Excel", typeName: "Curso", isExcluded: true }] });
  api.linkRouteActivity.mockResolvedValue();
  render(<StudentRoute studentId="student" />);
  fireEvent.click(await screen.findByRole("button", { name: "Vincular actividad" }));
  await screen.findByRole("option", { name: "Excel" });
  fireEvent.change(screen.getByRole("combobox", { name: "Actividad compatible" }), { target: { value: "activity" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar vínculo" }));
  await waitFor(() => expect(api.linkRouteActivity).toHaveBeenCalledWith("route", "unit", "activity", "v1"));
  await waitFor(() => expect(api.getStudentRoute).toHaveBeenCalledTimes(2));
});

it("muestra la ruta sin controles cuando el permiso de edición está ausente", async () => {
  api.getStudentRoute.mockResolvedValue({ routeAssignmentId: "route", version: "v1", name: "Mi ruta", canEdit: false,
    units: [{ unitId: "unit", name: "Curso", linkedActivityName: null }] });
  render(<StudentRoute studentId="student" />);
  expect(await screen.findByRole("heading", { name: "Curso" })).toBeInTheDocument();
  expect(screen.getByText("Pendiente")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Vincular actividad" })).not.toBeInTheDocument();
  expect(api.getManualCandidates).not.toHaveBeenCalled();
});

it.each([true, false])("distingue unidades concretas y espacios reservados con permiso de edición %s", async (canEdit) => {
  api.getStudentRoute.mockResolvedValue({ routeAssignmentId: "route", version: "v1", name: "Mi ruta", canEdit,
    units: [
      { unitId: "concrete", name: "Inglés", linkedActivityName: "Inglés", isReserved: false },
      { unitId: "reserved", name: "Giras", linkedActivityName: "Visita al museo", isReserved: true },
      { unitId: "pending", name: "Curso pendiente", linkedActivityName: null, isReserved: false },
    ] });
  api.getManualCandidates.mockResolvedValue({ candidateSetToken: "set", routeAssignmentVersion: "v1", nextPage: null, items: [] });
  render(<StudentRoute studentId="student" />);
  const concrete = await screen.findByRole("region", { name: canEdit ? "Vínculo de Inglés" : "Unidad Inglés" });
  expect(within(concrete).getAllByText("Inglés")).toHaveLength(1);
  expect(within(concrete).getByText("Vinculada")).toBeInTheDocument();
  expect(within(concrete).queryByText(/Actividad:/)).not.toBeInTheDocument();
  const reserved = screen.getByRole("region", { name: canEdit ? "Vínculo de Giras" : "Unidad Giras" });
  expect(within(reserved).getByText("Vinculada")).toBeInTheDocument();
  expect(within(reserved).getByText("Actividad: Visita al museo")).toBeInTheDocument();
  const pending = screen.getByRole("region", { name: canEdit ? "Vínculo de Curso pendiente" : "Unidad Curso pendiente" });
  expect(within(pending).getByText("Pendiente")).toBeInTheDocument();
  if (canEdit) expect(within(reserved).getByRole("button", { name: "Desvincular actividad" })).toBeInTheDocument();
  else expect(within(reserved).queryByRole("button")).not.toBeInTheDocument();
});

it("explica cuándo las rutas no están habilitadas y conserva la opción de reintento", async () => {
  api.getStudentRoute.mockRejectedValue(new client.AssignmentClientError("assignment_source_not_configured", 503));
  render(<StudentRoute studentId="student" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("La asignación de rutas no está habilitada en este ambiente");
  expect(screen.getByRole("button", { name: "Reintentar ruta" })).toBeInTheDocument();
});
