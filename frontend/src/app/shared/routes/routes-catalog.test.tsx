import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { RoutesCatalog } from "./routes-catalog";
import * as client from "./routes-client";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
jest.mock("./routes-client", () => ({
  ...jest.requireActual("./routes-client"), getRoutes: jest.fn(), getRouteActivities: jest.fn(), getRouteTypes: jest.fn(),
  getCopyPreview: jest.fn(), createRoute: jest.fn(), copyRoute: jest.fn(), setRouteStatus: jest.fn(),
}));

const version: client.RouteVersion = { routeId: "r", versionId: "v", versionNumber: 1, name: "Ruta", isActive: true,
  basedOnVersionId: null, createdBy: "u", createdAt: "2026-12-28", version: "token", activities: [], requirements: [] };

beforeEach(() => { jest.mocked(client.getRoutes).mockResolvedValue([version]); sessionStorage.clear(); });
afterEach(() => jest.resetAllMocks());

it.each(["SuperAdmin", "Coordination"])("muestra el listado y lleva a %s a una página para copiar", async role => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, mustChangePassword: false }) } as Response);
  render(<RoutesCatalog />);
  expect(await screen.findByRole("link", { name: "Crear ruta" })).toHaveAttribute("href", "/shared/routes/new");
  expect(screen.queryByLabelText("Nombre de la ruta")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Crear nueva versión de Ruta" }));
  expect(mockPush).toHaveBeenCalledWith("/shared/routes/v/copy");
  expect(client.getCopyPreview).not.toHaveBeenCalled();
  expect(client.getRouteActivities).not.toHaveBeenCalled();
  expect(client.getRouteTypes).not.toHaveBeenCalled();
});

it("no muestra rutas sin sesión", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false } as Response);
  render(<RoutesCatalog />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Inicia sesión");
  expect(client.getRoutes).not.toHaveBeenCalled();
});

it("permite solicitar versiones inactivas", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", mustChangePassword: false }) } as Response);
  render(<RoutesCatalog />);
  fireEvent.click(await screen.findByLabelText("Mostrar versiones inactivas"));
  await waitFor(() => expect(client.getRoutes).toHaveBeenCalledWith(true));
});

it("muestra y consume el aviso del guardado al regresar", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", mustChangePassword: false }) } as Response);
  sessionStorage.setItem("hub.routes.notice", "La ruta se creó correctamente.");
  render(<RoutesCatalog />);
  expect(await screen.findByText("La ruta se creó correctamente.")).toBeInTheDocument();
  expect(sessionStorage.getItem("hub.routes.notice")).toBeNull();
});
