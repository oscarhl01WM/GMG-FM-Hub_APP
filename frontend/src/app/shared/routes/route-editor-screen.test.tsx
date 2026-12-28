import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { RouteEditorScreen } from "./route-editor-screen";
import * as client from "./routes-client";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
jest.mock("./routes-client", () => ({
  ...jest.requireActual("./routes-client"), getRouteActivities: jest.fn(), getRouteTypes: jest.fn(),
  getCopyPreview: jest.fn(), createRoute: jest.fn(), copyRoute: jest.fn(),
}));
const source: client.RouteVersion = { routeId: "r", versionId: "v", versionNumber: 1, name: "Ruta", isActive: true,
  basedOnVersionId: null, createdBy: "u", createdAt: "2026-12-28", version: "token", activities: [], requirements: [] };
const requirement = { elementId: "e", typeId: "t", name: "Tipo", position: 1 };

beforeEach(() => {
  sessionStorage.clear();
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", mustChangePassword: false }) } as Response);
  jest.mocked(client.getRouteActivities).mockResolvedValue([]);
  jest.mocked(client.getRouteTypes).mockResolvedValue([{ id: "t", name: "Tipo", isPlaceholder: true }]);
  jest.mocked(client.getCopyPreview).mockResolvedValue({ source, activities: [], requirements: [requirement], omittedActivities: [], repetitionConflicts: [] });
});
afterEach(() => jest.resetAllMocks());

it("abre una página de creación y vuelve al listado al cancelar", async () => {
  render(<RouteEditorScreen />);
  expect(await screen.findByRole("heading", { name: "Crear ruta" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(mockPush).toHaveBeenCalledWith("/shared/routes");
  expect(client.createRoute).not.toHaveBeenCalled();
});

it("crea la ruta y vuelve al listado al guardar", async () => {
  jest.mocked(client.createRoute).mockResolvedValue(source);
  render(<RouteEditorScreen />);
  fireEvent.change(await screen.findByLabelText("Nombre de la ruta"), { target: { value: "Ruta nueva" } });
  fireEvent.change(screen.getByLabelText("Tipo de actividad"), { target: { value: "t" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar requisito" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/shared/routes"));
  expect(client.createRoute).toHaveBeenCalledWith(expect.objectContaining({ name: "Ruta nueva" }));
  expect(sessionStorage.getItem("hub.routes.notice")).toBe("La ruta se creó correctamente.");
});

it("guarda una nueva versión y comunica las omisiones en el listado", async () => {
  jest.mocked(client.copyRoute).mockResolvedValue({ version: source, omittedActivities: [{ activityId: "a", name: "Oculta" }] });
  render(<RouteEditorScreen versionId="v" />);
  expect(await screen.findByRole("heading", { name: "Nueva versión de la ruta" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/shared/routes"));
  expect(client.copyRoute).toHaveBeenCalledWith("v", "token", expect.objectContaining({ requirements: [expect.objectContaining({ sourceElementId: "e" })] }));
  expect(sessionStorage.getItem("hub.routes.notice")).toContain("Actividades omitidas: Oculta");
});

it("conserva la página y los datos si el guardado falla", async () => {
  jest.mocked(client.copyRoute).mockRejectedValue(new client.RouteClientError("stale_version", 409));
  render(<RouteEditorScreen versionId="v" />);
  fireEvent.click(await screen.findByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("La versión cambió");
  expect(screen.getByLabelText("Nombre de la ruta")).toHaveValue("Ruta");
  expect(mockPush).not.toHaveBeenCalled();
  await waitFor(() => expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled());
});

it("no carga selectores sin sesión y permite volver al listado", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false } as Response);
  render(<RouteEditorScreen />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Inicia sesión");
  expect(screen.getByRole("link", { name: "Volver a rutas" })).toHaveAttribute("href", "/shared/routes");
  expect(client.getRouteTypes).not.toHaveBeenCalled();
});

it("no convierte una vista previa inválida en creación de ruta", async () => {
  jest.mocked(client.getCopyPreview).mockResolvedValue({} as client.RoutePreview);
  render(<RouteEditorScreen versionId="v" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible preparar la ruta");
  expect(client.createRoute).not.toHaveBeenCalled();
});
