import { render, screen } from "@testing-library/react";
import { getAssignments, GradeHistoryError } from "./activity-results-client";
import { GradeHistoryScreen } from "./grade-history-screen";

jest.mock("./activity-results-client", () => ({ ...jest.requireActual("./activity-results-client"), getAssignments: jest.fn() }));
jest.mock("./grade-history", () => ({ GradeHistory: ({ assignmentId }: { assignmentId: string }) => <div>Historial de {assignmentId}</div> }));
afterEach(() => jest.resetAllMocks());

const item = { assignmentId: "asignacion-1", activityId: "actividad", activityName: "Taller", typeName: "Curso",
  source: "direct" as const, status: "retired" as const, canEdit: false, criterionState: null, isComplete: false };

it("abre el historial de la asignación y permite volver a la ficha", async () => {
  jest.mocked(getAssignments).mockResolvedValue({ items: [item], offset: 0, limit: 50, hasMore: false });
  render(<GradeHistoryScreen studentId="estudiante 1" assignmentId="asignacion-1" />);
  expect(screen.getByRole("heading", { name: "Historial de actividad" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /cerrar/i })).toHaveAttribute("href", "/shared/students/estudiante%201");
  expect(await screen.findByText("Historial de asignacion-1")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Taller" })).toBeInTheDocument();
});

it("encuentra asignaciones en páginas posteriores", async () => {
  jest.mocked(getAssignments).mockResolvedValueOnce({ items: [{ ...item, assignmentId: "otra" }], offset: 0, limit: 50, hasMore: true })
    .mockResolvedValueOnce({ items: [item], offset: 50, limit: 50, hasMore: false });
  render(<GradeHistoryScreen studentId="estudiante" assignmentId="asignacion-1" />);
  expect(await screen.findByText("Historial de asignacion-1")).toBeInTheDocument();
  expect(getAssignments).toHaveBeenLastCalledWith("estudiante", 50, 50, expect.any(AbortSignal));
});

it("no muestra el historial si la asignación no pertenece al estudiante", async () => {
  jest.mocked(getAssignments).mockResolvedValue({ items: [item], offset: 0, limit: 50, hasMore: false });
  render(<GradeHistoryScreen studentId="otro-estudiante" assignmentId="otra-asignacion" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/no corresponde al estudiante/i);
  expect(screen.queryByText(/historial de otra-asignacion/i)).not.toBeInTheDocument();
});

it("informa la falta de permiso al consultar las actividades", async () => {
  jest.mocked(getAssignments).mockRejectedValue(new GradeHistoryError(403));
  render(<GradeHistoryScreen studentId="estudiante" assignmentId="asignacion-1" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/no tiene permiso/i);
  expect(screen.queryByText("Historial de asignacion-1")).not.toBeInTheDocument();
});

it("oculta el historial anterior mientras carga otro estudiante", async () => {
  jest.mocked(getAssignments).mockResolvedValueOnce({ items: [item], offset: 0, limit: 50, hasMore: false })
    .mockImplementationOnce(() => new Promise(() => {}));
  const view = render(<GradeHistoryScreen studentId="uno" assignmentId="asignacion-1" />);
  expect(await screen.findByText("Historial de asignacion-1")).toBeInTheDocument();
  view.rerender(<GradeHistoryScreen studentId="dos" assignmentId="asignacion-1" />);
  expect(screen.queryByText("Historial de asignacion-1")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Cargando actividad");
});
