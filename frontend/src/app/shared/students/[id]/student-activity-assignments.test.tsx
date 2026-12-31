import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudentRoute } from "../../route-assignments/route-assignments-client";
import { StudentActivityAssignments } from "./student-activity-assignments";
import { getActivityResult } from "./activity-results/activity-results-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
jest.mock("./activity-results/activity-results-client", () => ({ ...jest.requireActual("./activity-results/activity-results-client"), getActivityResult: jest.fn() }));
jest.mock("../../route-assignments/route-assignments-client", () => ({ getStudentRoute: jest.fn(), assignmentSourceMessage: () => null }));
jest.mock("../../route-assignments/manual-route-link-connected", () => ({
  ManualRouteLinkConnected: ({ unitName }: { unitName: string }) => <button type="button">Vincular {unitName}</button>,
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

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true,
    value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true,
    value: function (this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); } });
  Object.defineProperty(globalThis.crypto, "randomUUID", { configurable: true, value: () => "operation-key" });
});
beforeEach(() => { jest.mocked(getStudentRoute).mockResolvedValue(route); jest.mocked(apiRequest).mockResolvedValue(response(data));
  jest.mocked(getActivityResult).mockImplementation(() => new Promise(() => {})); });
afterEach(() => { jest.resetAllMocks(); sessionStorage.clear(); });

it("ofrece añadir actividades con capacidad del servidor incluso sin ruta ni filas", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response({ actorId: "actor-1", canAssignActivities: true, assignments: [], routeAssignments: [], currentRoute: null }));
  jest.mocked(getStudentRoute).mockResolvedValue(null);
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("link", { name: "Añadir actividades" })).toHaveAttribute("href", "/shared/students/s1/assign-activities");
  expect(screen.getByText("No hay actividades vigentes.")).toBeInTheDocument();
});

it("etiqueta la complementaria desde el servidor aunque tenga resultados y conserva su historial", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, assignments: [
    { ...active, activityId: "catalog-a", relation: "route" }, retired,
    { ...extra, activityId: "catalog-extra", relation: "extra" },
  ] }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  const panel = await screen.findByRole("tabpanel", { name: "Actividades" });
  expect(within(panel).getByText("Complementaria")).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { name: "Taller adicional" })).toHaveLength(1);
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  expect(within(screen.getByRole("tabpanel", { name: "Historial" })).getByText("Complementaria")).toBeInTheDocument();
});

it("muestra Sin ruta · directa solo con relación verificada", async () => {
  jest.mocked(getStudentRoute).mockResolvedValue(null);
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, currentRoute: null, routeAssignments: [],
    assignments: [{ ...extra, activityId: "catalog-extra", relation: "without_route" }] }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  const panel = await screen.findByRole("tabpanel", { name: "Actividades" });
  expect(within(panel).getByText("Sin ruta · directa")).toBeInTheDocument();
});

it("no presenta como extra una discrepancia entre relación y ruta", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, assignments: [active, { ...extra, relation: "without_route" }] }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByText("Las actividades o la ruta cambiaron. Actualiza la información.")).toBeInTheDocument();
  expect(screen.queryByText("Sin ruta · directa")).not.toBeInTheDocument();
});

it("reúne una sola vez actividades de ruta y adicionales, mantiene espacios y oculta la concreta retirada", async () => {
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  const panel = await screen.findByRole("tabpanel", { name: "Actividades" });
  expect(within(panel).getAllByRole("heading", { name: "Inglés" })).toHaveLength(1);
  expect(within(panel).getByRole("heading", { name: "Taller adicional" })).toBeInTheDocument();
  expect(within(panel).queryByText("Robótica")).not.toBeInTheDocument();
  expect(within(panel).getByRole("button", { name: "Vincular Giras empresariales" })).toBeInTheDocument();
  expect(within(panel).queryByRole("button", { name: /desvincular/i })).not.toBeInTheDocument();
  expect(within(panel).getAllByRole("button", { name: "Retirar" })).toHaveLength(2);
});

it("muestra en Historial asignaciones de actividad y ruta, además del retiro con fecha y motivo", async () => {
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("heading", { name: "Inglés" });
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  const history = screen.getByRole("tabpanel", { name: "Historial" });
  expect(within(history).getByText("Ruta asignada")).toBeInTheDocument();
  expect(within(history).getAllByText("Actividad asignada")).toHaveLength(3);
  expect(within(history).getByText("Actividad retirada")).toBeInTheDocument();
  expect(within(history).getByText("Solicitud del estudiante")).toBeInTheDocument();
  expect(within(history).getByText("Registrado por: retiro@example.invalid")).toBeInTheDocument();
  expect(within(history).getByText("Unidad anterior: Robótica")).toBeInTheDocument();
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
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  expect(within(screen.getByRole("tabpanel", { name: "Historial" })).getAllByText("Actividad retirada")).toHaveLength(2);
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
  expect(within(history).getByText("Referencia de asignación: same-name-1")).toBeInTheDocument();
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
  fireEvent.click(screen.getByRole("button", { name: "Recuperar retiro" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(/escribe de nuevo el mismo motivo/i);
});

it("conserva accesible el historial si la consulta de ruta falla", async () => {
  jest.mocked(getStudentRoute).mockRejectedValue(new Error("No disponible"));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible consultar la ruta");
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  expect(screen.getByRole("tabpanel", { name: "Historial" })).toHaveTextContent("Solicitud del estudiante");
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
  jest.mocked(apiRequest).mockResolvedValue(response({ ...data, assignments: [active, { ...retired,
    retiredAtUtc: null, retirementReason: null, retiredBy: null }] }));
  render(<StudentActivityAssignments studentId="s1" studentName="Persona" />);
  await screen.findByRole("heading", { name: "Inglés" });
  fireEvent.click(screen.getByRole("tab", { name: "Historial" }));
  const history = screen.getByRole("tabpanel", { name: "Historial" });
  expect(within(history).getByText("Actividad retirada")).toBeInTheDocument();
  expect(within(history).getByText("Fecha no disponible")).toBeInTheDocument();
  expect(within(history).getByText("Los detalles del retiro no están disponibles.")).toBeInTheDocument();
});
