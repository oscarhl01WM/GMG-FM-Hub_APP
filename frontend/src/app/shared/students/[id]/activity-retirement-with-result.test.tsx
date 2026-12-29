import { fireEvent, render, screen } from "@testing-library/react";
import { getActivityResult, GradeHistoryError, type ActivityResultDetail } from "./activity-results/activity-results-client";
import { ActivityRetirementWithResult } from "./activity-retirement-with-result";
import type { ActivityRetirementProps } from "./activity-retirement";

jest.mock("./activity-results/activity-results-client", () => ({ ...jest.requireActual("./activity-results/activity-results-client"), getActivityResult: jest.fn() }));
jest.mock("./activity-retirement", () => ({ ActivityRetirement: ({ result, onOpen }: ActivityRetirementProps) =>
  <div><button onClick={onOpen}>Retirar</button><span>{result.state === "available" ? result.label : result.state}</span></div> }));
afterEach(() => jest.resetAllMocks());

const props = { studentId: "estudiante", actorId: "actor", assignmentId: "asignacion", activityName: "Taller",
  businessName: "Estudiante", isActiveAssignment: true, isActiveBusiness: true, canRetire: true,
  onRetire: jest.fn(), onRetired: jest.fn() };
const detail: ActivityResultDetail = { assignmentId: "asignacion", studentId: "estudiante", activityId: "actividad", activityName: "Taller", version: "v1",
  evaluation: { criterionState: "passed", wouldComplete: true, missingRequiredFieldIds: [] }, criterion: { kind: "attendance", minimum: null },
  template: { schemaVersion: 1, specialProperties: [], modules: [], localFields: [] },
  values: { criterionValue: true, fields: [], modules: [] }, canEdit: true, hasConfirmedSync: false, lastConfirmedAt: null, protectedFieldIds: [] };

it("consulta el resultado al abrir el retiro y muestra su estado real", async () => {
  jest.mocked(getActivityResult).mockResolvedValue(detail);
  render(<ActivityRetirementWithResult {...props} />);
  expect(getActivityResult).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  expect(await screen.findByText("Actividad completada; criterio aprobado")).toBeInTheDocument();
});

it("distingue ausencia de resultado y falta de permiso", async () => {
  jest.mocked(getActivityResult).mockResolvedValueOnce({ ...detail, version: "none" })
    .mockRejectedValueOnce(new GradeHistoryError(403));
  render(<ActivityRetirementWithResult {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  expect(await screen.findByText("none")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  expect(await screen.findByText("restricted")).toBeInTheDocument();
});

it("no muestra datos de otra asignación", async () => {
  jest.mocked(getActivityResult).mockResolvedValue({ ...detail, studentId: "otro" });
  render(<ActivityRetirementWithResult {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  expect(await screen.findByText("unavailable")).toBeInTheDocument();
});
