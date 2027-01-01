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
  expect(screen.queryByRole("button", { name: "Actualizar catálogo" })).not.toBeInTheDocument();
  expect(mockApi).toHaveBeenNthCalledWith(2, "/api/v1/activities");
});

it("distingue un servicio no disponible del catálogo vacío y permite reintentar", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: false, status: 404 } as Response)
    .mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [] } as Response);
  render(<ActivitiesCatalog />);
  expect(await screen.findByRole("alert")).toHaveTextContent("aún no está disponible");
  expect(screen.queryByText("Aún no hay actividades.")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Actualizar catálogo" })).not.toBeInTheDocument();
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
  expect(screen.queryByRole("button", { name: "Actualizar catálogo" })).not.toBeInTheDocument();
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

it("abre la configuración como diálogo desde el catálogo y vuelve al listado al cerrar", async () => {
  mockApi.mockResolvedValueOnce(session()).mockResolvedValueOnce({ ok: true, json: async () => [
    { id: "1", name: "Curso", typeId: "course", typeName: "Curso", availableForSelection: true },
  ] } as Response).mockResolvedValueOnce({ ok: true, json: async () => ({
    id: "1", name: "Curso", typeName: "Curso", version: "v1", criteria: [], specialProperties: [],
  }) } as Response);
  render(<ActivitiesCatalog />);
  fireEvent.click(await screen.findByRole("button", { name: "Configurar Curso" }));
  expect(await screen.findByRole("dialog", { name: "Configurar actividad" })).toBeInTheDocument();
  await screen.findByRole("radio", { name: "Asistencia" });
  fireEvent.click(screen.getByRole("button", { name: "Cerrar configuración" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("rowheader", { name: "Curso" })).toBeInTheDocument();
});
