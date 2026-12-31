import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StudentHistory } from "./student-history";
import { getStudentHistory, type HistoryEvent } from "./student-history-client";

jest.mock("./student-history-client", () => ({ getStudentHistory: jest.fn() }));

const event: HistoryEvent = { id: "revision-1", kind: "grade", name: "Inglés", assignmentId: "a1", typeName: "Curso",
  date: "2026-01-02T12:00:00Z", actor: "persona@example.test", reason: null, previousUnitName: null,
  grade: { previous: 0, current: 85, previousKnown: true, modules: [] } };
const page = { items: [event], offset: 0, limit: 20, hasMore: false, gradesRestricted: false };
beforeEach(() => jest.mocked(getStudentHistory).mockResolvedValue(page));
afterEach(() => { jest.resetAllMocks(); jest.useRealTimers(); });

it("muestra nota anterior, nueva, responsable y fecha", async () => {
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  expect(await screen.findByText("Nota anterior")).toHaveTextContent("Nota anterior");
  expect(screen.getByText("Nota anterior").nextElementSibling).toHaveTextContent("0");
  expect(screen.getByText("Nota nueva").nextElementSibling).toHaveTextContent("85");
  expect(screen.getByText("Registrado por: persona@example.test")).toBeInTheDocument();
  expect(screen.getByText("Inglés")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ver seguimiento de Inglés" })).toHaveTextContent("Inglés");
  expect(screen.getByRole("link", { name: "Ver seguimiento de Inglés" })).toHaveAttribute("href", "/shared/students/s1/activity-results/a1");
  expect(screen.queryByText("Ver seguimiento")).not.toBeInTheDocument();
  expect(screen.getByRole("navigation", { name: "Paginación del historial" })).toHaveTextContent("Página 1");
});

it("envía los filtros combinados y permite limpiar y paginar", async () => {
  jest.mocked(getStudentHistory).mockResolvedValue({ ...page, hasMore: true });
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  await screen.findByText("Inglés");
  fireEvent.change(screen.getByLabelText("Tipo de evento"), { target: { value: "grade" } });
  fireEvent.change(screen.getByLabelText("Actividad"), { target: { value: "Inglés" } });
  fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-01-01" } });
  fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2026-01-31" } });
  expect(screen.getByLabelText("Responsable")).toBeVisible();
  expect(screen.queryByText("Filtros adicionales")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Buscar" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Responsable"), { target: { value: "persona" } });
  await waitFor(() => expect(getStudentHistory).toHaveBeenLastCalledWith("s1",
    { kind: "grade", activity: "Inglés", from: "2026-01-01", to: "2026-01-31", actor: "persona" }, 0, expect.any(AbortSignal)));
  await screen.findByText("Inglés");
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  await waitFor(() => expect(getStudentHistory).toHaveBeenLastCalledWith("s1", expect.objectContaining({ kind: "grade" }), 20, expect.any(AbortSignal)));
  expect(await screen.findByText("Página 2")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Actividad"), { target: { value: "Curso" } });
  await waitFor(() => expect(getStudentHistory).toHaveBeenLastCalledWith("s1", expect.objectContaining({ activity: "Curso" }), 0, expect.any(AbortSignal)));
  expect(await screen.findByText("Página 1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
  await waitFor(() => expect(getStudentHistory).toHaveBeenLastCalledWith("s1", { kind: "", activity: "", from: "", to: "", actor: "" }, 0, expect.any(AbortSignal)));
  expect(await screen.findByText("Página 1")).toBeInTheDocument();
});

it("distingue un valor anterior desconocido y muestra módulos", async () => {
  jest.mocked(getStudentHistory).mockResolvedValue({ ...page, items: [{ ...event, grade: { previous: null, current: null,
    previousKnown: false, modules: [{ name: "Módulo 1", previous: null, current: 90, previousKnown: false }] } }] });
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  const moduleHeading = await screen.findByText("Módulo 1");
  const comparison = moduleHeading.parentElement!;
  expect(within(comparison).getByText("Nota anterior").nextElementSibling).toHaveTextContent("No disponible");
  expect(within(comparison).getByText("Nota nueva").nextElementSibling).toHaveTextContent("90");
});

it("distingue un historial vacío de una búsqueda sin resultados", async () => {
  jest.mocked(getStudentHistory).mockResolvedValue({ ...page, items: [] });
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  expect(await screen.findByText("Aún no hay eventos en el historial.")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Actividad"), { target: { value: "Inglés" } });
  expect(await screen.findByText("No hay eventos para los filtros seleccionados.")).toBeInTheDocument();
});

it("espera a que termine la escritura y consulta solo el último texto", async () => {
  jest.useFakeTimers();
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  await act(async () => {});
  const activity = screen.getByLabelText("Actividad");
  fireEvent.change(activity, { target: { value: "I" } });
  act(() => { jest.advanceTimersByTime(250); });
  fireEvent.change(activity, { target: { value: "Ing" } });
  act(() => { jest.advanceTimersByTime(399); });
  expect(getStudentHistory).toHaveBeenCalledTimes(1);
  await act(async () => { jest.advanceTimersByTime(1); });
  expect(getStudentHistory).toHaveBeenCalledTimes(2);
  expect(getStudentHistory).toHaveBeenLastCalledWith("s1", expect.objectContaining({ activity: "Ing" }), 0, expect.any(AbortSignal));
});

it("cancela consultas anteriores e ignora sus respuestas tardías", async () => {
  jest.useFakeTimers();
  let resolveOld!: (value: typeof page) => void;
  const oldRequest = new Promise<typeof page>(resolve => { resolveOld = resolve; });
  jest.mocked(getStudentHistory).mockResolvedValueOnce(page).mockReturnValueOnce(oldRequest)
    .mockResolvedValueOnce({ ...page, items: [{ ...event, name: "Nuevo resultado" }] });
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  await act(async () => {});
  const activity = screen.getByLabelText("Actividad");
  fireEvent.change(activity, { target: { value: "anterior" } });
  await act(async () => { jest.advanceTimersByTime(400); });
  const oldSignal = jest.mocked(getStudentHistory).mock.calls[1][3];
  fireEvent.change(activity, { target: { value: "nuevo" } });
  expect(oldSignal.aborted).toBe(true);
  await act(async () => { jest.advanceTimersByTime(400); });
  expect(screen.getByText("Nuevo resultado")).toBeInTheDocument();
  await act(async () => { resolveOld(page); });
  expect(screen.getByText("Nuevo resultado")).toBeInTheDocument();
  expect(screen.queryByText("Inglés")).not.toBeInTheDocument();
});

it("avisa de un rango de fechas invertido y evita consultar hasta corregirlo", async () => {
  jest.useFakeTimers();
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  await act(async () => {});
  fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-02-01" } });
  fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2026-01-01" } });
  expect(screen.getByRole("alert")).toHaveTextContent("La fecha desde debe ser anterior o igual a la fecha hasta.");
  await act(async () => { jest.advanceTimersByTime(1000); });
  expect(getStudentHistory).toHaveBeenCalledTimes(1);
  fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2026-02-10" } });
  await act(async () => { jest.advanceTimersByTime(400); });
  expect(getStudentHistory).toHaveBeenCalledTimes(2);
  expect(getStudentHistory).toHaveBeenLastCalledWith("s1", expect.objectContaining({ from: "2026-02-01", to: "2026-02-10" }), 0, expect.any(AbortSignal));
});

it("permite abrir el seguimiento de eventos de asignación y retiro, sin crear enlaces para rutas", async () => {
  const assigned = { ...event, id: "assigned", kind: "assigned" as const, grade: null };
  const retired = { ...event, id: "retired", kind: "retired" as const, name: "Robótica", assignmentId: "a2", grade: null };
  const route = { ...event, id: "route", kind: "route" as const, name: "Ruta", assignmentId: null, grade: null };
  jest.mocked(getStudentHistory).mockResolvedValue({ ...page, items: [assigned, retired, route] });
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  expect(await screen.findByRole("link", { name: "Ver seguimiento de Inglés" })).toHaveAttribute("href", "/shared/students/s1/activity-results/a1");
  expect(screen.getByRole("link", { name: "Ver seguimiento de Robótica" })).toHaveAttribute("href", "/shared/students/s1/activity-results/a2");
  expect(screen.queryByRole("link", { name: "Ver seguimiento de Ruta" })).not.toBeInTheDocument();
});

it("informa restricciones y permite recuperar una falla sin mostrar un historial vacío", async () => {
  jest.mocked(getStudentHistory).mockRejectedValueOnce(new Error("Sin conexión"))
    .mockResolvedValueOnce({ ...page, gradesRestricted: true, items: [] });
  render(<StudentHistory studentId="s1" revision={0} renderRecovery={() => null} referenceForAssignment={() => null} />);
  expect(within(await screen.findByRole("alert")).getByText("Sin conexión")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("No tiene permiso para consultar el historial de calificaciones.")).toBeInTheDocument();
});
