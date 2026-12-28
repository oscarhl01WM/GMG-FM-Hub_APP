import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { ActivitiesCatalog } from "./activities-catalog";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
const mockApi = jest.mocked(apiRequest);
const session = (role = "SuperAdmin", mustChangePassword = false) =>
  ({ ok: true, json: async () => ({ role, mustChangePassword }) }) as Response;

beforeEach(() => { mockApi.mockReset(); });

it("muestra el catálogo real y permite solicitar la actualización cuando el servicio responde", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({
    ok: true,
    json: async () => [{ id: "1", name: "Curso de prueba", typeId: "course", typeName: "Curso", availableForSelection: true }],
  } as Response);
  render(<ActivitiesCatalog />);
  expect(await screen.findByRole("rowheader", { name: "Curso de prueba" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Actualizar catálogo" })).toBeEnabled();
  expect(mockApi).toHaveBeenNthCalledWith(2, "/api/v1/activities");
});

it("distingue un servicio no disponible del catálogo vacío y permite reintentar", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: false, status: 404 } as Response)
    .mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [] } as Response);
  render(<ActivitiesCatalog />);
  expect(await screen.findByRole("alert")).toHaveTextContent("aún no está disponible");
  expect(screen.queryByText("Aún no hay actividades.")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Actualizar catálogo" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Aún no hay actividades.")).toBeInTheDocument();
});

it.each([
  ["sin sesión", { ok: false, status: 401 } as Response],
  ["sin permiso", session("Other")],
  ["con rol Coordinación", session("Coordination")],
  ["con cambio de contraseña pendiente", session("SuperAdmin", true)],
])("no consulta el catálogo %s", async (_description, response) => {
  mockApi.mockResolvedValueOnce(response);
  render(<ActivitiesCatalog />);
  await screen.findByRole("alert");
  expect(mockApi).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Actualizar catálogo" })).toBeDisabled();
});

it("no presenta una respuesta inválida como un catálogo vacío", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => ({}) } as Response);
  render(<ActivitiesCatalog />);
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("aún no está disponible"));
  expect(screen.queryByText("Aún no hay actividades.")).not.toBeInTheDocument();
});

it("maneja errores de red sin mostrar datos ficticios", async () => {
  mockApi.mockRejectedValueOnce(new Error("network"));
  render(<ActivitiesCatalog />);
  expect(await screen.findByRole("alert")).toHaveTextContent("aún no está disponible");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

it("sincroniza y vuelve a cargar el catálogo después de una respuesta exitosa", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [] } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({
      status: "completed", processedTypes: 1, updatedTypes: 1, failedTypes: 0, errors: [],
    }) } as Response)
    .mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [
      { id: "1", name: "Nueva actividad", typeId: "course", typeName: "Curso", availableForSelection: true },
    ] } as Response);
  render(<ActivitiesCatalog />);
  await screen.findByText("Aún no hay actividades.");
  fireEvent.click(screen.getByRole("button", { name: "Actualizar catálogo" }));
  expect(await screen.findByRole("rowheader", { name: "Nueva actividad" })).toBeInTheDocument();
  expect(mockApi).toHaveBeenCalledWith("/api/v1/activities/synchronizations", { method: "POST" });
});

it("conserva el catálogo consultado cuando falla la sincronización", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [
    { id: "1", name: "Actividad previa", typeId: "course", typeName: "Curso", availableForSelection: true },
  ] } as Response).mockResolvedValueOnce({ ok: false } as Response);
  render(<ActivitiesCatalog />);
  await screen.findByRole("rowheader", { name: "Actividad previa" });
  fireEvent.click(screen.getByRole("button", { name: "Actualizar catálogo" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible actualizar el catálogo.");
  expect(screen.getByRole("rowheader", { name: "Actividad previa" })).toBeInTheDocument();
});

it("informa errores parciales y actualiza los tipos que sí se procesaron", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [] } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({
      status: "completed_with_errors", processedTypes: 2, updatedTypes: 1, failedTypes: 1, errors: [{ typeName: "Talleres", code: "source_unavailable" }],
    }) } as Response)
    .mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [
      { id: "1", name: "Actividad actualizada", typeId: "course", typeName: "Curso", availableForSelection: true },
    ] } as Response);
  render(<ActivitiesCatalog />);
  await screen.findByText("Aún no hay actividades.");
  fireEvent.click(screen.getByRole("button", { name: "Actualizar catálogo" }));
  expect(await screen.findByRole("rowheader", { name: "Actividad actualizada" })).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("Algunas actividades no pudieron actualizarse.");
  expect(screen.getByRole("alert")).toHaveTextContent("Talleres: No fue posible consultar HubSpot.");
});
