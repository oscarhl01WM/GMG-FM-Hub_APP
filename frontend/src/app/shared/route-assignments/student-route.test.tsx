import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StudentRoute } from "./student-route";
import * as client from "./route-assignments-client";

jest.mock("./route-assignments-client", () => ({
  ...jest.requireActual("./route-assignments-client"), getStudentRoute: jest.fn(), getManualCandidates: jest.fn(),
  linkRouteActivity: jest.fn(), unlinkRouteActivity: jest.fn(),
}));
const api = jest.mocked(client);

beforeEach(() => jest.resetAllMocks());

it("consulta las candidatas de una unidad y refresca la ruta al vincular", async () => {
  api.getStudentRoute.mockResolvedValue({ routeAssignmentId: "route", version: "v1", name: "Mi ruta", canEdit: true,
    units: [{ unitId: "unit", name: "Curso", linkedActivityName: null }] });
  api.getManualCandidates.mockResolvedValue({ candidateSetToken: "set", routeAssignmentVersion: "v1", nextPage: null,
    items: [{ activityAssignmentId: "activity", name: "Excel", typeName: "Curso", isExcluded: true }] });
  api.linkRouteActivity.mockResolvedValue();
  render(<StudentRoute studentId="student" />);
  fireEvent.click(await screen.findByLabelText(/Excel.*Curso/));
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  await waitFor(() => expect(api.linkRouteActivity).toHaveBeenCalledWith("route", "unit", "activity", "v1"));
  await waitFor(() => expect(api.getStudentRoute).toHaveBeenCalledTimes(2));
});

it("muestra la ruta sin controles cuando el permiso de edición está ausente", async () => {
  api.getStudentRoute.mockResolvedValue({ routeAssignmentId: "route", version: "v1", name: "Mi ruta", canEdit: false,
    units: [{ unitId: "unit", name: "Curso", linkedActivityName: null }] });
  render(<StudentRoute studentId="student" />);
  expect(await screen.findByText("Curso: Pendiente")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Vincular actividad" })).not.toBeInTheDocument();
  expect(api.getManualCandidates).not.toHaveBeenCalled();
});

it("explica cuándo las rutas no están habilitadas y conserva la opción de reintento", async () => {
  api.getStudentRoute.mockRejectedValue(new client.AssignmentClientError("assignment_source_not_configured", 503));
  render(<StudentRoute studentId="student" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("La asignación de rutas no está habilitada en este ambiente");
  expect(screen.getByRole("button", { name: "Reintentar ruta" })).toBeInTheDocument();
});
