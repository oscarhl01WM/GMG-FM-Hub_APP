import { render, screen } from "@testing-library/react";
import { getAssignments } from "./activity-results-client";
import { ActivityResultsPanel } from "./activity-results-panel";

jest.mock("./activity-results-client", () => ({ ...jest.requireActual("./activity-results-client"), getAssignments: jest.fn() }));
afterEach(() => jest.resetAllMocks());

it("lista asignaciones de ruta y directas y abre el historial por identidad", async () => {
  jest.mocked(getAssignments).mockResolvedValue({ items: [
    { assignmentId: "asignacion-1", activityId: "actividad", activityName: "Taller", typeName: "Curso", source: "route", status: "active", canEdit: true, criterionState: null, isComplete: false },
    { assignmentId: "asignacion-2", activityId: "actividad", activityName: "Taller", typeName: "Curso", source: "direct", status: "retired", canEdit: false, criterionState: "passed", isComplete: true },
  ], offset: 0, limit: 50, hasMore: false });
  render(<ActivityResultsPanel studentId="estudiante-1" />);
  expect(await screen.findByText("De ruta")).toBeInTheDocument();
  expect(screen.getByText("Directa")).toBeInTheDocument();
  const historyLinks = screen.getAllByRole("link", { name: /ver historial de taller/i });
  expect(historyLinks[1]).toHaveAttribute("href", "/shared/students/estudiante-1/activity-results/asignacion-2/history");
  expect(screen.queryByRole("table", { name: /revisiones/i })).not.toBeInTheDocument();
  const links = screen.getAllByRole("link", { name: /abrir seguimiento de taller/i });
  expect(links[0]).toHaveAttribute("href", "/shared/students/estudiante-1/activity-results/asignacion-1");
  expect(screen.queryByText("Captura asignacion-1")).not.toBeInTheDocument();
  expect(getAssignments).toHaveBeenCalledWith("estudiante-1", 0, 50, expect.any(AbortSignal));
});

it("oculta los datos anteriores cuando cambia el estudiante", async () => {
  jest.mocked(getAssignments).mockResolvedValueOnce({ items: [{ assignmentId: "anterior", activityId: "actividad", activityName: "Taller anterior", typeName: "Curso", source: "direct", status: "active", canEdit: true, criterionState: null, isComplete: false }], offset: 0, limit: 50, hasMore: false })
    .mockImplementationOnce(() => new Promise(() => {}));
  const view = render(<ActivityResultsPanel studentId="uno" />);
  expect(await screen.findByText("Taller anterior")).toBeInTheDocument();
  view.rerender(<ActivityResultsPanel studentId="dos" />);
  expect(screen.queryByText("Taller anterior")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Cargando actividades");
});
