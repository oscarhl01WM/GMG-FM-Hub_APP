import { fireEvent, render, screen } from "@testing-library/react";
import { getGradeHistory, GradeHistoryError } from "./activity-results-client";
import { GradeHistory } from "./grade-history";

jest.mock("./activity-results-client", () => ({
  ...jest.requireActual("./activity-results-client"),
  getGradeHistory: jest.fn(),
}));

afterEach(() => jest.resetAllMocks());

it("muestra notas anteriores, autor, fecha y permite avanzar", async () => {
  jest.mocked(getGradeHistory).mockResolvedValueOnce({ items: [{ revisionId: "revision-1", actorId: "autor-1", actorLabel: "coordinacion@example.test",
    createdAt: "2026-12-01T12:00:00Z", grade: 82.5, modules: [{ moduleId: "modulo-1", name: "Módulo uno", grade: 75 }] }], offset: 0, limit: 10, hasMore: true })
    .mockResolvedValueOnce({ items: [], offset: 10, limit: 10, hasMore: false });
  render(<GradeHistory assignmentId="actividad-1" />);
  expect(await screen.findByText("82.5")).toBeInTheDocument();
  expect(screen.getByText("Módulo uno: 75")).toBeInTheDocument();
  expect(screen.getByText(/coordinacion@example.test/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(await screen.findByText(/no hay calificaciones en esta página/i)).toBeInTheDocument();
  expect(getGradeHistory).toHaveBeenLastCalledWith("actividad-1", 10, 10, expect.any(AbortSignal));
});

it("informa la denegación sin mostrar datos de historial", async () => {
  jest.mocked(getGradeHistory).mockRejectedValue(new GradeHistoryError(403));
  render(<GradeHistory assignmentId="actividad-2" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/no tiene permiso/i);
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});
it("reinicia la página y oculta el historial anterior al cambiar de actividad", async () => {
  jest.mocked(getGradeHistory).mockResolvedValueOnce({ items: [], offset: 0, limit: 10, hasMore: true })
    .mockResolvedValueOnce({ items: [], offset: 10, limit: 10, hasMore: false })
    .mockImplementationOnce(() => new Promise(() => {}));
  const view = render(<GradeHistory assignmentId="primera" />);
  fireEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
  await screen.findByRole("button", { name: "Anterior" });
  view.rerender(<GradeHistory assignmentId="segunda" />);
  expect(screen.getByRole("status")).toHaveTextContent("Cargando historial");
  expect(getGradeHistory).toHaveBeenLastCalledWith("segunda", 0, 10, expect.any(AbortSignal));
});