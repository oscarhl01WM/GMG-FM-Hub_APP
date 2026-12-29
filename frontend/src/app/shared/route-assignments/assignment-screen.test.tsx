import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AssignmentScreen } from "./assignment-screen";
import * as api from "./route-assignments-client";
import { getRoutes } from "../routes/routes-client";
import { getStudent } from "@/shared/utils/students-api/students-api";

jest.mock("./route-assignments-client", () => ({
  ...jest.requireActual("./route-assignments-client"),
  createRouteSelection: jest.fn(), getSelectionCandidates: jest.fn(), updateRouteSelection: jest.fn(),
  createAssignmentReview: jest.fn(), confirmAssignmentReview: jest.fn(), getAssignmentOperation: jest.fn(),
}));
jest.mock("../routes/routes-client", () => ({ getRoutes: jest.fn() }));
jest.mock("@/shared/utils/students-api/students-api", () => ({ getStudent: jest.fn() }));
const client = jest.mocked(api);
const routes = jest.mocked(getRoutes);

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  jest.mocked(getStudent).mockResolvedValue({ id: "student", name: "Ana", email: null, phone: null,
    identification: null, specialty: null, coordination: null });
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
  expect(screen.getByRole("link", { name: "Negocio 1" })).toHaveAttribute("href", "/shared/students/student");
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
  expect(await screen.findByText(/Ana · Ruta asignada/)).toBeInTheDocument();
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
  expect(screen.getByText(/Al reemplazarla/)).toBeInTheDocument();
  expect(client.confirmAssignmentReview).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Continuar sin reemplazar" }));
  await waitFor(() => expect(client.confirmAssignmentReview).toHaveBeenCalledWith("preview", expect.any(String), false));
  expect(await screen.findByText(/Ana · Ruta asignada/)).toBeInTheDocument();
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
  fireEvent.click(screen.getByRole("button", { name: "Volver a selección" }));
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

it("muestra el motivo de una denegación individual durable sin datos internos", async () => {
  client.confirmAssignmentReview.mockResolvedValue({ operationId: "operation", code: "permission_denied" });
  client.getAssignmentOperation.mockRejectedValue(new Error("denied"));
  render(<AssignmentScreen />);
  fireEvent.click(await screen.findByRole("radio", { name: /Ruta.*Versión 1/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
  await waitFor(() => expect(client.updateRouteSelection).toHaveBeenCalled());
  fireEvent.click(await screen.findByRole("button", { name: "Revisar selección" }));
  await screen.findByText("Excel");
  fireEvent.click(screen.getByRole("button", { name: "Confirmar asignación" }));
  fireEvent.click(screen.getByRole("button", { name: "Continuar sin reemplazar" }));
  expect(await screen.findByText(/Ana · Sin permiso de edición/)).toBeInTheDocument();
});
