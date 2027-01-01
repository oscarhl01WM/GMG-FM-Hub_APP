import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AssignmentScreen } from "./assignment-screen";
import * as api from "./route-assignments-client";
import { getRoutes } from "../routes/routes-client";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { useRouter } from "next/navigation";

jest.mock("./route-assignments-client", () => ({
  ...jest.requireActual("./route-assignments-client"),
  createRouteSelection: jest.fn(), getSelectionCandidates: jest.fn(), updateRouteSelection: jest.fn(),
  createAssignmentReview: jest.fn(), confirmAssignmentReview: jest.fn(), getAssignmentOperation: jest.fn(),
}));
jest.mock("../routes/routes-client", () => ({ getRoutes: jest.fn() }));
jest.mock("@/shared/utils/students-api/students-api", () => ({ getStudent: jest.fn() }));
jest.mock("next/navigation", () => ({ useRouter: jest.fn() }));
const client = jest.mocked(api);
const routes = jest.mocked(getRoutes);

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  jest.mocked(useRouter).mockReturnValue({ replace: jest.fn() } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(getStudent).mockImplementation(async (id) => ({ id, name: id === "student" ? "Ana" : "Luis", email: null, phone: null,
    identification: null, specialty: null, coordination: null }));
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: [] });
  client.getSelectionCandidates.mockResolvedValue({ items: [{ studentId: "student", name: "Ana", email: null,
    specialty: "Contabilidad", coordination: "Norte" }], page: 1, total: 1, totalPages: 1, specialties: ["Contabilidad"], coordinations: [{ value: "owner-norte", name: "Norte" }] });
  routes.mockResolvedValue([{ routeId: "route", versionId: "version", versionNumber: 1, name: "Ruta", isActive: true,
    basedOnVersionId: null, createdBy: "actor", createdAt: "", version: "v", activities: [], requirements: [] }]);
  client.updateRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision-2", selectedStudentIds: ["student"] });
  client.createAssignmentReview.mockResolvedValue({ previewId: "preview", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: "old", currentRouteName: "Anterior",
      currentVersionNumber: 2, activities: [{ unitId: "unit", activityId: "activity", name: "Excel", typeName: "Curso", disposition: "create" }],
      requirements: [], excludedActivities: [] }] });
  client.confirmAssignmentReview.mockResolvedValue({ operationId: "operation", code: "completed" });
  client.getAssignmentOperation.mockResolvedValue({ operationId: "operation", status: "completed",
    items: [{ studentId: "student", status: "applied", code: "applied", message: "Ruta asignada" }] });
});

it("recupera una confirmación interrumpida con la misma clave y decisión", async () => {
  sessionStorage.setItem("rut03:pending-confirmation", JSON.stringify({ previewId: "preview", value: "stable-key", replace: false }));
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("button", { name: "Recuperar confirmación anterior" }));
  await waitFor(() => expect(client.confirmAssignmentReview).toHaveBeenCalledWith("preview", "stable-key", false));
  expect(await screen.findByRole("heading", { name: "Resultado recuperado" })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("link", { name: "Ana" })).toHaveAttribute("href", "/shared/students/student"));
});

it("no ofrece recuperar una confirmación cuando no existe ninguna en la sesión", async () => {
  render(<AssignmentScreen />);
  await screen.findByRole("radio", { name: /Ruta.*Versión 1/ });
  expect(screen.queryByRole("button", { name: "Recuperar confirmación anterior" })).not.toBeInTheDocument();
});

it("explica cuándo la fuente de asignación no está configurada", async () => {
  client.createRouteSelection.mockRejectedValue(new client.AssignmentClientError("assignment_source_not_configured", 503));
  render(<AssignmentScreen />);
  expect(await screen.findByRole("alert")).toHaveTextContent("La asignación de rutas no está habilitada en este ambiente");
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
});

it("distingue un fallo de la fuente de selección sin revelar detalles", async () => {
  client.getSelectionCandidates.mockRejectedValue(new client.AssignmentClientError("selection_source_unavailable", 503));
  render(<AssignmentScreen />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible consultar los datos para la selección");
});

it("advierte cuando la selección usa datos antiguos por una falla de actualización", async () => {
  client.getSelectionCandidates.mockResolvedValueOnce({ items: [], page: 1, total: 0, totalPages: 0, specialties: [], coordinations: [],
    dataStatus: { hubspotOutdated: true, oldestFetchedAtUtc: "2026-12-27T00:00:00Z" } });
  render(<AssignmentScreen />);
  expect(await screen.findByRole("alert")).toHaveTextContent("más de 24 horas de antigüedad");
});

it("advierte si los datos de la revisión están desactualizados", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  client.createAssignmentReview.mockResolvedValueOnce({ previewId: "preview", routeName: "Ruta", versionNumber: 1, omissions: [],
    dataStatus: { hubspotOutdated: true, oldestFetchedAtUtc: "2026-12-27T00:00:00Z" },
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null, currentRouteName: null,
      currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }] });
  render(<AssignmentScreen initialStudentId="student" />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar asignación" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("más de 24 horas de antigüedad");
});

it("revisa únicamente el estudiante de la ficha sin mostrar ni consultar el selector masivo", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  client.createAssignmentReview.mockResolvedValueOnce({ previewId: "preview", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null, currentRouteName: null,
      currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }] });
  render(<AssignmentScreen initialStudentId="student" />);
  expect(await screen.findByText("Ana")).toBeInTheDocument();
  expect(client.createRouteSelection).toHaveBeenCalledWith(["student"]);
  expect(client.getSelectionCandidates).not.toHaveBeenCalled();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar asignación" }));
  expect(await screen.findByRole("heading", { name: "Revisar asignación", level: 2 })).toBeInTheDocument();
  expect(client.createAssignmentReview).toHaveBeenCalledWith(expect.objectContaining({ selectedStudentIds: ["student"] }), "version", []);
  fireEvent.click(screen.getByRole("button", { name: "Confirmar asignación" }));
  await waitFor(() => expect(client.confirmAssignmentReview).toHaveBeenCalledWith("preview", expect.any(String), false));
  await waitFor(() => expect(useRouter().replace).toHaveBeenCalledWith("/shared/students/student"));
  expect(sessionStorage.getItem("rut03:student-route-notice:student")).toBe("Ruta");
});

it("conserva el resultado individual sin redirigir cuando la asignación fue omitida", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  client.createAssignmentReview.mockResolvedValueOnce({ previewId: "preview", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null, currentRouteName: null,
      currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }] });
  client.getAssignmentOperation.mockResolvedValue({ operationId: "operation", status: "completed",
    items: [{ studentId: "student", status: "skipped", code: "permission_denied", message: null }] });
  render(<AssignmentScreen initialStudentId="student" />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar asignación" }));
  fireEvent.click(await screen.findByRole("button", { name: "Confirmar asignación" }));
  expect(await screen.findByRole("region", { name: "Resultados de la asignación" })).toHaveTextContent("Ana · Sin permiso de edición");
  expect(useRouter().replace).not.toHaveBeenCalled();
  expect(sessionStorage.getItem("rut03:student-route-notice:student")).toBeNull();
});

it("rechaza una selección individual que contenga otros negocios", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student", "other"] });
  render(<AssignmentScreen initialStudentId="student" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible iniciar");
  expect(screen.queryByRole("button", { name: "Revisar asignación" })).not.toBeInTheDocument();
  expect(client.createAssignmentReview).not.toHaveBeenCalled();
});

it("no recupera una operación masiva desde la ficha individual", async () => {
  sessionStorage.setItem("rut03:pending-confirmation", JSON.stringify({ previewId: "bulk", value: "key", replace: false }));
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  render(<AssignmentScreen initialStudentId="student" />);
  await screen.findByText("Ana");
  expect(screen.queryByRole("button", { name: "Recuperar confirmación anterior" })).not.toBeInTheDocument();
});

it("redirige al recuperar una asignación individual aplicada", async () => {
  sessionStorage.setItem("rut03:pending-confirmation:student:student", JSON.stringify({ previewId: "preview", value: "key",
    replace: false, operationId: "operation", routeName: "Ruta" }));
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  render(<AssignmentScreen initialStudentId="student" />);
  fireEvent.click(await screen.findByRole("button", { name: "Recuperar confirmación anterior" }));
  await waitFor(() => expect(useRouter().replace).toHaveBeenCalledWith("/shared/students/student"));
  expect(sessionStorage.getItem("rut03:student-route-notice:student")).toBe("Ruta");
  expect(sessionStorage.getItem("rut03:pending-confirmation:student:student")).toBeNull();
});

it("impide confirmar si la revisión individual devuelve otro negocio", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  client.createAssignmentReview.mockResolvedValueOnce({ previewId: "wrong", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "other", studentName: "Otro", canAssign: true, currentRouteVersionId: null, currentRouteName: null,
      currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }] });
  render(<AssignmentScreen initialStudentId="student" />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar asignación" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible revisar la ruta");
  expect(screen.queryByRole("button", { name: "Confirmar asignación" })).not.toBeInTheDocument();
  expect(client.confirmAssignmentReview).not.toHaveBeenCalled();
});

it("solicita una decisión individual si el estudiante ya tiene ruta", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  render(<AssignmentScreen initialStudentId="student" />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar asignación" }));
  await screen.findByText("Excel");
  fireEvent.click(screen.getByRole("button", { name: "Confirmar asignación" }));
  expect(screen.getByRole("heading", { name: "El estudiante ya tiene una ruta vigente" })).toBeInTheDocument();
  expect(screen.queryByText(/todos los negocios/)).not.toBeInTheDocument();
  expect(client.confirmAssignmentReview).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Reemplazar ruta vigente" }));
  await waitFor(() => expect(client.confirmAssignmentReview).toHaveBeenCalledWith("preview", expect.any(String), true));
});

it("permite quitar una actividad de la revisión individual", async () => {
  const selection = { selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] };
  client.createRouteSelection.mockResolvedValue(selection);
  const business = { studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null,
    currentRouteName: null, currentVersionNumber: null, requirements: [], excludedActivities: [] };
  const activity = { unitId: "unit", activityId: "activity", name: "Excel", typeName: "Curso" };
  client.createAssignmentReview.mockResolvedValueOnce({ previewId: "first", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ ...business, activities: [{ ...activity, disposition: "create" }] }] })
    .mockResolvedValueOnce({ previewId: "second", routeName: "Ruta", versionNumber: 1, omissions: [],
      businesses: [{ ...business, activities: [{ ...activity, disposition: "excluded" }] }] });
  render(<AssignmentScreen initialStudentId="student" />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar asignación" }));
  fireEvent.click(await screen.findByRole("button", { name: /Quitar Excel/ }));
  await waitFor(() => expect(client.createAssignmentReview).toHaveBeenLastCalledWith(selection, "version", ["activity"]));
  expect(await screen.findByText("Pendiente")).toBeInTheDocument();
});

it("selecciona, revisa y pide decisión explícita antes de reemplazar", async () => {
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenCalled());
  fireEvent.click(await screen.findByRole("button", { name: "Revisar selección" }));
  expect(await screen.findByText("Excel")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar asignación" }));
  expect(screen.getByRole("dialog", { name: "Negocios con una ruta vigente" })).toHaveAttribute("open");
  expect(screen.getByText(/Al reemplazarla/)).toBeInTheDocument();
  expect(client.confirmAssignmentReview).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Continuar sin reemplazar" }));
  await waitFor(() => expect(client.confirmAssignmentReview).toHaveBeenCalledWith("preview", expect.any(String), false));
  const results = await screen.findByRole("region", { name: "Resultados de la asignación" });
  expect(screen.getByRole("dialog", { name: "Resultados" })).toHaveAttribute("open");
  expect(within(results).getByRole("link", { name: "Ana" })).toHaveAttribute("href", "/shared/students/student");
  expect(results).toHaveTextContent("Ana · Ruta asignada");
});

it("enlaza los resultados aplicados y omitidos a sus fichas", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student", "other&x"] });
  client.createAssignmentReview.mockResolvedValue({ previewId: "preview", routeName: "Ruta", versionNumber: 1,
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null,
      currentRouteName: null, currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }],
    omissions: [{ studentId: "other&x", studentName: "Luis", code: "permission_denied" }] });
  client.getAssignmentOperation.mockResolvedValue({ operationId: "operation", status: "completed", items: [
    { studentId: "student", status: "applied", code: "applied", message: null },
    { studentId: "other&x", status: "skipped", code: "permission_denied", message: null },
  ] });
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Revisar selección" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  fireEvent.click(await screen.findByRole("button", { name: "Confirmar asignación" }));
  const results = await screen.findByRole("region", { name: "Resultados de la asignación" });
  expect(within(results).getByRole("link", { name: "Ana" })).toHaveAttribute("href", "/shared/students/student");
  expect(within(results).getByRole("link", { name: "Luis" })).toHaveAttribute("href", "/shared/students/other%26x");
  expect(results).toHaveTextContent("Ana · Ruta asignada");
  expect(results).toHaveTextContent("Luis · Sin permiso de edición");
});

it("mantiene abierto el resultado en proceso y muestra allí los errores al recuperarlo", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  client.createAssignmentReview.mockResolvedValueOnce({ previewId: "preview", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null, currentRouteName: null,
      currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }] });
  client.getAssignmentOperation.mockResolvedValueOnce({ operationId: "operation", status: "processing", items: [] })
    .mockRejectedValueOnce(new Error("unavailable"))
    .mockResolvedValueOnce({ operationId: "operation", status: "completed", items: [] });
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  fireEvent.click(await screen.findByRole("button", { name: "Confirmar asignación" }));
  const dialog = await screen.findByRole("dialog", { name: "Resultados" });
  expect(within(dialog).getByRole("button", { name: "Aceptar" })).toBeDisabled();
  fireEvent(dialog, new Event("cancel", { bubbles: true, cancelable: true }));
  expect(screen.getByRole("dialog", { name: "Resultados" })).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole("button", { name: "Recuperar resultados" }));
  expect(await within(dialog).findByRole("alert")).toHaveTextContent("No fue posible recuperar el resultado");
  fireEvent.click(within(dialog).getByRole("button", { name: "Recuperar resultados" }));
  await waitFor(() => expect(within(dialog).getByRole("button", { name: "Aceptar" })).toBeEnabled());
  fireEvent.click(within(dialog).getByRole("button", { name: "Aceptar" }));
  expect(screen.queryByRole("dialog", { name: "Resultados" })).not.toBeInTheDocument();
});

it("conserva los nombres al cambiar de filtro y quita selecciones fuera de la página", async () => {
  client.updateRouteSelection.mockResolvedValueOnce({ selectionId: "selection", revision: "r2", selectedStudentIds: ["student", "other"] })
    .mockResolvedValueOnce({ selectionId: "selection", revision: "r3", selectedStudentIds: ["other"] })
    .mockResolvedValueOnce({ selectionId: "selection", revision: "r4", selectedStudentIds: [] });
  client.getSelectionCandidates.mockResolvedValueOnce({ items: [{ studentId: "student", name: "Ana", email: null,
    specialty: null, coordination: "Norte" }], page: 1, total: 1, totalPages: 1, specialties: [], coordinations: [] })
    .mockResolvedValueOnce({ items: [{ studentId: "other", name: "Luis", email: null,
      specialty: null, coordination: "Sur" }], page: 1, total: 1, totalPages: 1, specialties: [], coordinations: [] });
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("checkbox", { name: "Seleccionar Ana" }));
  const summary = await screen.findByRole("region", { name: "Estudiantes seleccionados" });
  expect(await within(summary).findByText("Luis")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Buscar negocio"), { target: { value: "Luis" } });
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  await screen.findByRole("checkbox", { name: "Seleccionar Luis" });
  expect(summary).toHaveTextContent("2 estudiantes seleccionados · 1 fuera de la página visible");
  expect(within(summary).getByText("Ana")).toBeInTheDocument();
  fireEvent.click(within(summary).getByRole("button", { name: "Quitar Ana de la selección" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenNthCalledWith(2,
    expect.objectContaining({ revision: "r2" }), { kind: "deselect", studentIds: ["student"] }));
  await waitFor(() => expect(summary).toHaveTextContent("1 estudiante seleccionado"));
  fireEvent.click(within(summary).getByRole("button", { name: "Limpiar selección" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenNthCalledWith(3,
    expect.objectContaining({ revision: "r3" }), { kind: "deselect", studentIds: ["other"] }));
  await waitFor(() => expect(summary).toHaveTextContent("Ningún estudiante seleccionado."));
});

it("permite reintentar el nombre de una selección fuera de la página", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student", "other"] });
  jest.mocked(getStudent).mockRejectedValueOnce(new Error("fuente no disponible"))
    .mockResolvedValueOnce({ id: "other", name: "Luis", email: null, phone: null, identification: null, specialty: null, coordination: null });
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  expect(await screen.findByText(/No se pudieron consultar algunos nombres/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Revisar selección" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar nombres" }));
  const summary = screen.getByRole("region", { name: "Estudiantes seleccionados" });
  expect(await within(summary).findByText("Luis")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Revisar selección" })).toBeEnabled();
});

it("dirige el foco a la revisión y al aviso de reemplazo y lo devuelve al cancelar", async () => {
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenCalled());
  fireEvent.click(await screen.findByRole("button", { name: "Revisar selección" }));
  const heading = await screen.findByRole("heading", { name: "Revisión por negocio" });
  await waitFor(() => expect(heading).toHaveFocus());
  const confirm = screen.getByRole("button", { name: "Confirmar asignación" });
  fireEvent.click(confirm);
  expect(await screen.findByRole("heading", { name: "Negocios con una ruta vigente" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(confirm).toHaveFocus();
});

it("mantiene el flujo de teclado tras quitar un curso y anunciar el resultado", async () => {
  const updated = { previewId: "preview-2", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null, currentRouteName: null,
      currentVersionNumber: null, activities: [{ unitId: "unit", activityId: "activity", name: "Excel", typeName: "Curso", disposition: "excluded" as const }],
      requirements: [], excludedActivities: [] }] };
  client.createAssignmentReview.mockResolvedValueOnce({ ...updated, previewId: "preview-1",
    businesses: [{ ...updated.businesses[0], activities: [{ ...updated.businesses[0].activities[0], disposition: "create" }] }] })
    .mockResolvedValueOnce(updated);
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenCalled());
  fireEvent.click(await screen.findByRole("button", { name: "Revisar selección" }));
  fireEvent.click(await screen.findByRole("button", { name: /Quitar Excel/ }));
  await waitFor(() => expect(screen.getByRole("heading", { name: "Revisión por negocio" })).toHaveFocus());
  expect(screen.getByText("Pendiente")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar asignación" }));
  expect(await screen.findByRole("heading", { name: "Resultados" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
  expect(await screen.findByRole("heading", { name: "Seleccionar negocios" })).toHaveFocus();
});

it("muestra un error seguro si las fuentes no están disponibles", async () => {
  client.createRouteSelection.mockRejectedValue(new Error("privado"));
  render(<AssignmentScreen />);
  const error = await screen.findByRole("alert");
  expect(error).toHaveTextContent("No fue posible iniciar");
  expect(error).not.toHaveTextContent("privado");
});

it("explica cuando una actividad oculta bloquea la ruta", async () => {
  client.createAssignmentReview.mockRejectedValue(new client.AssignmentClientError("route_activity_hidden"));
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenCalled());
  fireEvent.click(await screen.findByRole("button", { name: "Revisar selección" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("La ruta contiene una actividad oculta");
});

it("impide confirmar si no pudo quitar una actividad durante la revisión", async () => {
  client.createAssignmentReview.mockRejectedValueOnce(new Error("private"));
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenCalled());
  // La primera revisión es correcta y la actualización falla.
  client.createAssignmentReview.mockReset();
  const fixture = { previewId: "preview", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null, currentRouteName: null,
      currentVersionNumber: null, activities: [{ unitId: "unit", activityId: "activity", name: "Excel", typeName: "Curso", disposition: "create" as const }],
      requirements: [], excludedActivities: [] }] };
  client.createAssignmentReview.mockResolvedValueOnce(fixture).mockRejectedValueOnce(new Error("private"));
  fireEvent.click(await screen.findByRole("button", { name: "Revisar selección" }));
  fireEvent.click(await screen.findByRole("button", { name: /Quitar Excel/ }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Confirmar asignación" })).toBeDisabled());
  expect(client.confirmAssignmentReview).not.toHaveBeenCalled();
});

it.each(["completed", "processing"])("recupera el resultado real tras fallar su consulta con confirmación %s", async (code) => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student", "other&x"] });
  client.createAssignmentReview.mockResolvedValue({ previewId: "preview", routeName: "Ruta", versionNumber: 1,
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null,
      currentRouteName: null, currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }],
    omissions: [{ studentId: "other&x", studentName: "Luis", code: "permission_denied" }] });
  client.confirmAssignmentReview.mockResolvedValue({ operationId: "operation", code });
  client.getAssignmentOperation.mockRejectedValueOnce(new Error("privado")).mockResolvedValueOnce({
    operationId: "operation", status: "completed", items: [
      { studentId: "student", status: "applied", code: "applied", message: null },
      { studentId: "other&x", status: "skipped", code: "permission_denied", message: null },
    ],
  });
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Revisar selección" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  fireEvent.click(await screen.findByRole("button", { name: "Confirmar asignación" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("no fue posible recuperar sus resultados");
  expect(screen.queryByRole("region", { name: "Resultados de la asignación" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Confirmar asignación" })).toBeDisabled();
  expect(sessionStorage.getItem("rut03:pending-confirmation")).toContain('"operationId":"operation"');
  fireEvent.click(screen.getByRole("button", { name: "Recuperar resultados" }));
  const results = await screen.findByRole("region", { name: "Resultados de la asignación" });
  expect(results).toHaveTextContent("Ana · Ruta asignada");
  expect(results).toHaveTextContent("Luis · Sin permiso de edición");
  expect(client.getAssignmentOperation).toHaveBeenCalledTimes(2);
  expect(client.confirmAssignmentReview).toHaveBeenCalledTimes(1);
});

it("permite una nueva revisión después de un cambio de catálogo durable", async () => {
  client.createRouteSelection.mockResolvedValue({ selectionId: "selection", revision: "revision", selectedStudentIds: ["student"] });
  client.createAssignmentReview.mockResolvedValue({ previewId: "preview", routeName: "Ruta", versionNumber: 1, omissions: [],
    businesses: [{ studentId: "student", studentName: "Ana", canAssign: true, currentRouteVersionId: null,
      currentRouteName: null, currentVersionNumber: null, activities: [], requirements: [], excludedActivities: [] }] });
  client.confirmAssignmentReview.mockResolvedValue({ operationId: "operation", code: "catalog_changed" });
  client.getAssignmentOperation.mockResolvedValue({ operationId: "operation", status: "review_changed", items: [
    { studentId: "student", status: "skipped", code: "catalog_changed", message: null },
  ] });
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Revisar selección" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  fireEvent.click(await screen.findByRole("button", { name: "Confirmar asignación" }));
  const results = await screen.findByRole("region", { name: "Resultados de la asignación" });
  expect(results).toHaveTextContent("El catálogo cambió; vuelve a revisar");
  fireEvent.click(within(results).getByRole("button", { name: "Aceptar" }));
  fireEvent.click(await screen.findByRole("button", { name: "Revisar selección" }));
  expect(await screen.findByRole("button", { name: "Confirmar asignación" })).toBeEnabled();
});
