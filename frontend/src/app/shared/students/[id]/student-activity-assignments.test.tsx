import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudentRoute } from "../../route-assignments/route-assignments-client";
import { StudentActivityAssignments } from "./student-activity-assignments";
import { getActivityResult, getAssignments } from "./activity-results/activity-results-client";
import { getStudentHistory, type HistoryEvent } from "./student-history-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
jest.mock("./activity-results/activity-results-client", () => ({ ...jest.requireActual("./activity-results/activity-results-client"), getActivityResult: jest.fn(), getAssignments: jest.fn() }));
jest.mock("./student-history-client", () => ({ getStudentHistory: jest.fn() }));
jest.mock("../../route-assignments/route-assignments-client", () => ({ getStudentRoute: jest.fn(), assignmentSourceMessage: () => null }));
jest.mock("../../route-assignments/manual-route-link-connected", () => ({
  ManualRouteLinkConnected: ({ unitName, pendingLabel }: { unitName: string; pendingLabel?: string }) => <><span>{pendingLabel}</span><button type="button">Vincular {unitName}</button></>,
}));

const active = { assignmentId: "a1", activityName: "Inglés", typeName: "Curso", isActive: true, canRetire: true, unitName: "Inglés",
  assignedAtUtc: "2026-01-01T12:00:00Z", assignedBy: "coordinacion@example.invalid", retiredBy: null,
  retiredAtUtc: null, retirementReason: null, previousUnitName: null,
  previousRouteAssignmentId: null, previousUnitId: null, previousUnitKind: null };
const retired = { ...active, assignmentId: "a2", activityName: "Robótica", isActive: false, canRetire: false,
  assignedAtUtc: "2026-01-02T12:00:00Z", retiredAtUtc: "2026-02-01T12:00:00Z", retirementReason: "Solicitud del estudiante",
  previousUnitName: "Robótica", previousRouteAssignmentId: "r1", previousUnitId: "u2", previousUnitKind: "activity",
  retiredBy: "retiro@example.invalid" };
const extra = { ...active, assignmentId: "a3", activityName: "Taller adicional", unitName: null };
const route = { routeAssignmentId: "r1", version: "v1", name: "Informática", canEdit: true, units: [
  { unitId: "u1", name: "Inglés", linkedActivityName: "Inglés", linkedActivityAssignmentId: "a1" },
  { unitId: "u2", name: "Robótica", linkedActivityName: null, linkedActivityAssignmentId: null },
  { unitId: "u3", name: "Giras empresariales", linkedActivityName: null, linkedActivityAssignmentId: null, isReserved: true },
] };
const data = { actorId: "actor-1", assignments: [active, retired, extra], currentRoute: { routeAssignmentId: "r1", version: "v1" },
  routeAssignments: [{ routeAssignmentId: "r1", routeName: "Informática", assignedAtUtc: "2025-12-31T12:00:00Z" }] };
const response = (value: unknown) => ({ ok: true, json: async () => value }) as Response;
function historyOf(assignments: { assignmentId: string; activityName: string; typeName: string; isActive: boolean;
  assignedAtUtc: string; assignedBy: string | null; retiredAtUtc: string | null; retiredBy: string | null;
  retirementReason: string | null; previousUnitName: string | null }[]) {
  const events: HistoryEvent[] = assignments.flatMap(item => {
    const base = { name: item.activityName, assignmentId: item.assignmentId, typeName: item.typeName,
      reason: null, previousUnitName: null, grade: null };
    const assigned: HistoryEvent = { ...base, id: `assigned-${item.assignmentId}`, kind: "assigned", date: item.assignedAtUtc, actor: item.assignedBy };
    return item.isActive ? [assigned] : [assigned, { ...base, id: `retired-${item.assignmentId}`, kind: "retired" as const,
      date: item.retiredAtUtc, actor: item.retiredBy, reason: item.retirementReason, previousUnitName: item.previousUnitName }];
  });
  events.push({ id: "route-r1", kind: "route", name: "Informática", assignmentId: null, typeName: null,
    date: "2025-12-31T12:00:00Z", actor: null, reason: null, previousUnitName: null, grade: null });
  events.sort((a, b) => (Date.parse(b.date ?? "") || 0) - (Date.parse(a.date ?? "") || 0));
  return { items: events, offset: 0, limit: 20, hasMore: false, gradesRestricted: false };
}

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true,
    value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true,
    value: function (this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); } });
  Object.defineProperty(globalThis.crypto, "randomUUID", { configurable: true, value: () => "operation-key" });
});
beforeEach(() => { jest.mocked(getStudentRoute).mockResolvedValue(route); jest.mocked(apiRequest).mockResolvedValue(response(data));
  jest.mocked(getAssignments).mockResolvedValue({ items: [], offset: 0, limit: 50, hasMore: false });
  jest.mocked(getStudentHistory).mockResolvedValue(historyOf(data.assignments));
  jest.mocked(getActivityResult).mockImplementation(() => new Promise(() => {})); });
afterEach(() => { jest.resetAllMocks(); sessionStorage.clear(); });

it("reúne una sola vez actividades de ruta y adicionales, mantiene espacios y oculta la concreta retirada", async () => {
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  const panel = await screen.findByRole("tabpanel", { name: "Actividades" });
  expect(within(panel).getAllByRole("heading", { name: "Inglés" })).toHaveLength(1);
  expect(within(panel).getByRole("heading", { name: "Taller adicional" })).toBeInTheDocument();
  expect(within(panel).getByRole("heading", { name: "Actividades adicionales" })).toBeInTheDocument();
  expect(within(panel).getByRole("heading", { name: "Ruta: Informática" })).toBeInTheDocument();
  expect(within(panel).queryByText("Sin vínculo con la ruta")).not.toBeInTheDocument();
  expect(within(panel).getByRole("link", { name: "Inglés" })).toHaveAttribute("href", "/shared/students/s1/activity-results/a1");
  expect(within(panel).getByRole("link", { name: "Taller adicional" })).toHaveAttribute("href", "/shared/students/s1/activity-results/a3");
  const assignedRow = within(panel).getByRole("link", { name: "Inglés" }).closest("li")!;
  expect(within(assignedRow).getByRole("button", { name: "Retirar" }).closest("a")).toBeNull();
  expect(within(panel).getByRole("button", { name: "Vincular Giras empresariales" }).closest("li")?.querySelector("a")).toBeNull();
  expect(within(panel).queryByText("Robótica")).not.toBeInTheDocument();
  expect(within(panel).getByRole("button", { name: "Vincular Giras empresariales" })).toBeInTheDocument();
  expect(within(within(panel).getByRole("button", { name: "Vincular Giras empresariales" }).closest("li")!).getByText("Por vincular")).toBeInTheDocument();
  expect(within(panel).queryByRole("button", { name: /desvincular/i })).not.toBeInTheDocument();
  expect(within(panel).getAllByRole("button", { name: "Retirar" })).toHaveLength(2);
});

it("integra los estados de seguimiento de todas las páginas", async () => {
  const item = { assignmentId: "a1", activityId: "catalog-1", activityName: "Inglés", typeName: "Curso",
    source: "route" as const, status: "active" as const, canEdit: true, criterionState: "passed", isComplete: false, activityState: "approved" as const };
  jest.mocked(getAssignments).mockResolvedValueOnce({ items: [{ ...item, assignmentId: "other" }], offset: 0, limit: 50, hasMore: true })
    .mockResolvedValueOnce({ items: [item], offset: 1, limit: 50, hasMore: false });
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByText("Aprobada")).toBeInTheDocument();
  expect(screen.queryByText(/Seguimiento:/)).not.toBeInTheDocument();
  expect(getAssignments).toHaveBeenCalledWith("s1", 1, 50, expect.any(AbortSignal));
});

it.each([
  ["pending", "Pendiente"],
  ["in_progress", "En progreso"],
  ["approved", "Aprobada"],
  ["failed", "Reprobada"],
  [null, "No disponible"],
] as const)("presenta el estado %s como %s", async (activityState, label) => {
  jest.mocked(getAssignments).mockResolvedValue({ items: [{ assignmentId: "a1", activityId: "catalog-1", activityName: "Inglés",
    typeName: "Curso", source: "route", status: "active", canEdit: true, criterionState: "passed", isComplete: false, activityState }],
    offset: 0, limit: 50, hasMore: false });
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  const row = (await screen.findByRole("link", { name: "Inglés" })).closest("li")!;
  await waitFor(() => expect(within(row).getByText(label)).toBeInTheDocument());
  expect(within(row).queryByText("Asignada")).not.toBeInTheDocument();
  expect(within(row).queryByText(/Seguimiento:/)).not.toBeInTheDocument();
});

it("filtra por nombre actividades de ruta, unidades pendientes y adicionales", async () => {
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("link", { name: "Inglés" });
  const search = screen.getByRole("searchbox", { name: "Buscar actividades" });
  fireEvent.change(search, { target: { value: " INGLES " } });
  expect(screen.getByRole("link", { name: "Inglés" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Taller adicional" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Vincular Giras empresariales" })).not.toBeInTheDocument();
  fireEvent.change(search, { target: { value: "giras" } });
  expect(screen.getByRole("button", { name: "Vincular Giras empresariales" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Inglés" })).not.toBeInTheDocument();
  fireEvent.change(search, { target: { value: "taller" } });
  expect(screen.getByRole("link", { name: "Taller adicional" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Actividades adicionales" })).toBeInTheDocument();
  fireEvent.change(search, { target: { value: "inexistente" } });
  expect(screen.getByRole("status")).toHaveTextContent("No hay actividades que coincidan con la búsqueda.");
  fireEvent.change(search, { target: { value: "" } });
  expect(screen.getByRole("link", { name: "Inglés" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Vincular Giras empresariales" })).toBeInTheDocument();
});

it("encuentra una actividad vinculada por el nombre de la unidad de ruta", async () => {
  jest.mocked(getStudentRoute).mockResolvedValue({ ...route, units: route.units.map(unit =>
    unit.unitId === "u1" ? { ...unit, name: "Competencia lingüística" } : unit) });
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("link", { name: "Inglés" });
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar actividades" }), { target: { value: "linguistica" } });
  expect(screen.getByRole("link", { name: "Inglés" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Taller adicional" })).not.toBeInTheDocument();
});

it("informa y permite reintentar cuando los estados de seguimiento no están disponibles", async () => {
  jest.mocked(getAssignments).mockRejectedValueOnce(new Error("Sin servicio"));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible consultar el estado de seguimiento");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await waitFor(() => expect(getAssignments).toHaveBeenCalledTimes(2));
});

it("muestra en Historial asignaciones de actividad y ruta, además del retiro con fecha y motivo", async () => {
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("heading", { name: "Inglés" });
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  const history = screen.getByRole("tabpanel", { name: "Historial" });
  const list = await within(history).findByRole("list");
  expect(within(list).getByText("Ruta asignada")).toBeInTheDocument();
  expect(within(list).getAllByText("Actividad asignada")).toHaveLength(3);
  expect(within(list).getByText("Actividad retirada")).toBeInTheDocument();
  expect(within(history).getByText("Motivo: Solicitud del estudiante")).toBeInTheDocument();
  expect(within(history).getByText("Registrado por: retiro@example.invalid")).toBeInTheDocument();
  expect(within(history).getByText("Unidad anterior: Robótica")).toBeInTheDocument();
  expect(within(history).getAllByRole("link", { name: "Ver seguimiento de Robótica" })[0]).toHaveAttribute("href", "/shared/students/s1/activity-results/a2");
  expect(within(history).getAllByText("Robótica")).toHaveLength(2);
  expect(history.querySelectorAll("time")).toHaveLength(5);
});

it("permite cambiar pestañas con teclado", async () => {
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("heading", { name: "Inglés" });
  const activities = screen.getByRole("tab", { name: "Actividades" });
  activities.focus(); fireEvent.keyDown(activities, { key: "ArrowRight" });
  expect(screen.getByRole("tab", { name: "Historial" })).toHaveFocus();
  expect(screen.getByRole("tab", { name: "Historial" })).toHaveAttribute("aria-selected", "true");
  await screen.findByRole("list");
});

it("retira desde la fila de ruta y refresca ambas consultas", async () => {
  jest.mocked(apiRequest).mockResolvedValueOnce(response(data)).mockResolvedValueOnce({ status: 204 } as Response)
    .mockResolvedValueOnce(response({ ...data, assignments: [{ ...active, isActive: false, canRetire: false,
      retiredAtUtc: "2026-02-02T12:00:00Z", previousRouteAssignmentId: "r1", previousUnitId: "u1", previousUnitKind: "activity" }, retired, extra] }));
  jest.mocked(getStudentRoute).mockResolvedValueOnce(route).mockResolvedValueOnce({ ...route, units: route.units.map(unit =>
    unit.unitId === "u1" ? { ...unit, linkedActivityName: null, linkedActivityAssignmentId: null } : unit) });
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  const row = (await screen.findByRole("heading", { name: "Inglés" })).closest("li")!;
  fireEvent.click(within(row).getByRole("button", { name: "Retirar" }));
  expect(screen.getByRole("dialog")).not.toHaveTextContent("quedará pendiente");
  expect(screen.getByRole("dialog")).toHaveTextContent("seguirá contando para el avance de la ruta");
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await waitFor(() => expect(getStudentRoute).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByRole("heading", { name: "Inglés" })).not.toBeInTheDocument());
  jest.mocked(getStudentHistory).mockResolvedValue(historyOf([{ ...active, isActive: false,
    retiredAtUtc: "2026-02-02T12:00:00Z" }, retired, extra]));
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  expect(within(await screen.findByRole("list")).getAllByText("Actividad retirada")).toHaveLength(2);
});

it("no mezcla consultas inconsistentes ni muestra una acción para una asignación desconocida", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, assignments: [retired, extra] }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/cambiaron|actualizar/i);
  expect(screen.queryByRole("button", { name: "Retirar" })).not.toBeInTheDocument();
});

it("pide actualizar si las consultas corresponden a versiones distintas de la ruta", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, currentRoute: { routeAssignmentId: "r1", version: "v2" } }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/cambiaron|actualizar/i);
  expect(screen.queryByRole("button", { name: "Retirar" })).not.toBeInTheDocument();
});

it("mantiene pendiente un espacio reservado después de retirar su actividad", async () => {
  const prior = { ...retired, assignmentId: "a4", activityName: "Gira anterior", previousUnitId: "u3", previousUnitKind: "requirement" };
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, assignments: [...data.assignments, prior] }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("button", { name: "Vincular Giras empresariales" })).toBeInTheDocument();
});

it("mantiene una unidad concreta excluida manualmente aunque exista un retiro anterior", async () => {
  jest.mocked(getStudentRoute).mockResolvedValue({ ...route, units: route.units.map(unit =>
    unit.unitId === "u2" ? { ...unit, isExplicitlyExcluded: true } : unit) });
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("button", { name: "Vincular Robótica" })).toBeInTheDocument();
});

it("distingue actividades homónimas en las filas, confirmaciones e historial por tipo y referencia estable", async () => {
  const first = { ...extra, assignmentId: "same-name-1", activityName: "Taller", typeName: "Curso" };
  const second = { ...extra, assignmentId: "same-name-2", activityName: "Taller", typeName: "Curso" };
  const third = { ...extra, assignmentId: "same-name-3", activityName: "Taller", typeName: "Visita" };
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, assignments: [active, first, second, third] }));
  jest.mocked(getStudentHistory).mockResolvedValue(historyOf([active, first, second, third]));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  const rows = (await screen.findAllByRole("heading", { name: "Taller" })).map(heading => heading.closest("li")!);
  expect(rows).toHaveLength(3);
  expect(rows[0]).toHaveTextContent("Tipo: Curso");
  expect(rows[0]).toHaveTextContent("Referencia de asignación: same-name-1");
  expect(rows[1]).toHaveTextContent("Referencia de asignación: same-name-2");
  expect(rows[2]).toHaveTextContent("Tipo: Visita");
  fireEvent.click(within(rows[1]).getByRole("button", { name: "Retirar" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Curso");
  expect(screen.getByRole("dialog")).toHaveTextContent("same-name-2");
  expect(screen.getByRole("dialog")).not.toHaveTextContent("same-name-1");
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  const history = screen.getByRole("tabpanel", { name: "Historial" });
  expect(await within(history).findByText("Referencia de asignación: same-name-1")).toBeInTheDocument();
  expect(within(history).getByText("Referencia de asignación: same-name-2")).toBeInTheDocument();
  expect(within(history).getByText("Tipo: Visita")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Actividades" }));
  fireEvent.click(within(rows[1]).getByRole("button", { name: "Retirar" }));
  jest.mocked(apiRequest).mockResolvedValueOnce({ status: 204 } as Response);
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(
    "/api/v1/activity-assignments/same-name-2/retirements", expect.objectContaining({ method: "POST" })));
});

it("permite recuperar desde el historial un retiro confirmado con respuesta perdida", async () => {
  sessionStorage.setItem("rut05:pending:actor-1:a2", JSON.stringify({ operationKey: "key-original" }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("heading", { name: "Inglés" });
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  fireEvent.click(await screen.findByRole("button", { name: "Recuperar retiro" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(/escribe de nuevo el mismo motivo/i);
});

it("conserva accesible el historial si la consulta de ruta falla", async () => {
  jest.mocked(getStudentRoute).mockRejectedValue(new Error("No disponible"));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible consultar la ruta");
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  expect(await within(screen.getByRole("tabpanel", { name: "Historial" })).findByText("Motivo: Solicitud del estudiante")).toBeInTheDocument();
});

it("muestra las actividades adicionales cuando el estudiante no tiene ruta", async () => {
  jest.mocked(getStudentRoute).mockResolvedValue(null);
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, currentRoute: null, routeAssignments: [], assignments: [extra] }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("heading", { name: "Taller adicional" })).toBeInTheDocument();
  expect(screen.getByText("Sin ruta asignada")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Retirar" })).toBeInTheDocument();
});

it("no inventa fecha ni motivo cuando un retiro anterior carece de evento", async () => {
  const noDetails = { ...retired, retiredAtUtc: null, retirementReason: null, retiredBy: null };
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, assignments: [active, noDetails] }));
  jest.mocked(getStudentHistory).mockResolvedValue(historyOf([active, noDetails]));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("heading", { name: "Inglés" });
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  const history = screen.getByRole("tabpanel", { name: "Historial" });
  expect(await within(history).findByText("Fecha no disponible")).toBeInTheDocument();
  expect(within(history).getByText("Los detalles del retiro no están disponibles.")).toBeInTheDocument();
});
