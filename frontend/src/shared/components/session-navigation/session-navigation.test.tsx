import { fireEvent, render, screen } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { SessionNavigation } from "./session-navigation";

let mockPathname = "/";
jest.mock("next/navigation", () => ({ usePathname: () => mockPathname, useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => { mockPathname = "/"; jest.resetAllMocks(); });

it.each(["SuperAdmin", "Coordination"])("muestra la lista compartida al rol %s", async role => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Estudiantes" })).toHaveAttribute("href", "/shared/students");
  expect(screen.getByRole("link", { name: "Asignar estudiantes" })).toHaveAttribute("href", "/shared/assign-students");
});

it("destaca Asignar estudiantes en su página independiente", async () => {
  mockPathname = "/shared/assign-students";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Asignar estudiantes" })).toHaveAttribute("aria-current", "page");
});

it.each(["SuperAdmin", "Coordination"])("solo muestra Usuarios al rol SuperAdmin (%s)", async role => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  const usersLink = await screen.findByRole("link", { name: "Estudiantes" });
  expect(usersLink).toBeInTheDocument();
  if (role === "SuperAdmin") expect(screen.getByRole("link", { name: "Usuarios y coberturas" })).toHaveAttribute("href", "/admin/users");
  else expect(screen.queryByRole("link", { name: "Usuarios y coberturas" })).not.toBeInTheDocument();
});

it("no muestra estudiantes sin sesión", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Iniciar sesión" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Estudiantes" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Seguimiento de actividades" })).not.toBeInTheDocument();
});

it.each(["SuperAdmin", "Coordination"])("restringe el menú de tipos por perfil (%s)", async role => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Estudiantes" });
  if (role === "SuperAdmin") {
    fireEvent.click(screen.getByRole("button", { name: /Administración/ }));
    expect(screen.getByRole("link", { name: "Tipos de actividad" })).toHaveAttribute("href", "/admin/activity-types");
  } else {
    fireEvent.click(screen.getByRole("button", { name: /Administración/ }));
    expect(screen.queryByRole("link", { name: "Tipos de actividad" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Rutas" })).toBeInTheDocument();
  }
});

it("mantiene abierto Administración y destaca la página al navegar", async () => {
  mockPathname = "/admin/activity-types";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "SuperAdmin", email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  const { rerender } = render(<SessionNavigation />);
  const types = await screen.findByRole("link", { name: "Tipos de actividad" });
  expect(screen.getByRole("button", { name: /Administración/ })).toHaveAttribute("aria-expanded", "true");
  expect(types).toHaveAttribute("aria-current", "page");
  mockPathname = "/admin/synchronization";
  rerender(<SessionNavigation />);
  expect(screen.getByRole("button", { name: /Administración/ })).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("link", { name: "Sincronización de datos" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Tipos de actividad" })).not.toHaveAttribute("aria-current");
});

it.each(["SuperAdmin", "Coordination"])("solo muestra Cobertura temporal a Coordinación (%s)", async role => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Estudiantes" });
  if (role === "Coordination") expect(screen.getByRole("link", { name: "Cobertura temporal" })).toHaveAttribute("href", "/coverage");
  else expect(screen.queryByRole("link", { name: "Cobertura temporal" })).not.toBeInTheDocument();
});

it("no muestra Cobertura temporal con cambio de contraseña pendiente", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", email: "cuenta@example.test", mustChangePassword: true }) } as Response);
  render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Cambiar contraseña", hidden: true });
  expect(screen.queryByRole("link", { name: "Cobertura temporal" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Seguimiento de actividades" })).not.toBeInTheDocument();
});

it("muestra Actividades dentro de Administración para SuperAdmin", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "SuperAdmin", email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  const admin = await screen.findByRole("button", { name: /Administración/ });
  expect(screen.queryByRole("link", { name: "Actividades" })).not.toBeInTheDocument();
  fireEvent.click(admin);
  expect(screen.getByRole("link", { name: "Actividades" })).toHaveAttribute("href", "/shared/activities");
});

it("no muestra Actividades a Coordinación", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Estudiantes" });
  expect(screen.queryByRole("link", { name: "Actividades", hidden: true })).not.toBeInTheDocument();
});

it("no muestra Actividades cuando se requiere cambiar la contraseña", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "SuperAdmin", email: "cuenta@example.test", mustChangePassword: true }) } as Response);
  render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Cambiar contraseña", hidden: true });
  expect(screen.queryByRole("link", { name: "Actividades" })).not.toBeInTheDocument();
});

it("señala Actividades como página actual", async () => {
  mockPathname = "/shared/activities";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "SuperAdmin", email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Actividades" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: /Administración/ })).toHaveAttribute("aria-expanded", "true");
});


it.each(["SuperAdmin", "Coordination"])("muestra rutas al rol %s", async role => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  fireEvent.click(await screen.findByRole("button", { name: /Administración/ }));
  expect(screen.getByRole("link", { name: "Rutas" })).toHaveAttribute("href", "/shared/routes");
  if (role === "SuperAdmin") {
    const links = screen.getByRole("link", { name: "Rutas" }).parentElement!.querySelectorAll("a");
    expect(Array.from(links).map(link => link.textContent)).toEqual(["Tipos de actividad", "Actividades", "Rutas", "Sincronización de datos"]);
  }
});

it("no muestra rutas si se requiere cambiar la contraseña", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", email: "cuenta@example.test", mustChangePassword: true }) } as Response);
  render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Cambiar contraseña", hidden: true });
  expect(screen.queryByRole("link", { name: "Rutas" })).not.toBeInTheDocument();
});


it("mantiene abierto Administración y señala Rutas en las páginas del formulario", async () => {
  mockPathname = "/shared/routes/new";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Rutas" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: /Administración/ })).toHaveAttribute("aria-expanded", "true");
});

it.each(["SuperAdmin", "Coordination"])("muestra Seguimiento de actividades al rol %s", async role => {
  mockPathname = "/shared/activity-tracking";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Seguimiento de actividades" })).toHaveAttribute("aria-current", "page");
});


it.each(["SuperAdmin", "Coordination"])("muestra Consultas y permite desplegar el reporte para %s", async role => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  const button = await screen.findByRole("button", { name: /Consultas/ });
  expect(button).toHaveAttribute("aria-expanded", "false");
  button.focus();
  expect(button).toHaveFocus();
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("link", { name: "Seguimiento agregado" })).toHaveAttribute("href", "/shared/queries/activity-tracking");
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "false");
});

it("abre Consultas y señala la página activa", async () => {
  mockPathname = "/shared/queries/activity-tracking";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "Coordination", email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Seguimiento agregado" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: /Consultas/ })).toHaveAttribute("aria-expanded", "true");
});

it("no muestra Consultas sin sesión o con cambio de contraseña pendiente", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false } as Response);
  const { unmount } = render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Iniciar sesión" });
  expect(screen.queryByRole("button", { name: /Consultas/ })).not.toBeInTheDocument();
  unmount();
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role: "SuperAdmin", email: "x@example.test", mustChangePassword: true }) } as Response);
  render(<SessionNavigation />);
  await screen.findByRole("link", { name: "Cambiar contraseña", hidden: true });
  expect(screen.queryByRole("button", { name: /Consultas/ })).not.toBeInTheDocument();
});


it.each(["SuperAdmin", "Coordination"])("muestra resultados individuales y mantiene REP-02 para %s", async role => {
  mockPathname = "/shared/queries/student-activity-results";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  expect(await screen.findByRole("link", { name: "Resultados por estudiante y actividad" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Seguimiento agregado" })).toHaveAttribute("href", "/shared/queries/activity-tracking");
  expect(screen.getByRole("button", { name: /Consultas/ })).toHaveAttribute("aria-expanded", "true");
});

it.each(["SuperAdmin", "Coordination"])("muestra Avance de ruta para %s sin habilitación adicional", async role => {
  mockPathname = "/shared/queries/student-route-progress";
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ role, email: "cuenta@example.test", mustChangePassword: false }) } as Response);
  render(<SessionNavigation />);
  const link = await screen.findByRole("link", { name: "Avance de ruta" });
  expect(link).toHaveAttribute("href", "/shared/queries/student-route-progress");
  expect(link).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: /Consultas/ })).toHaveAttribute("aria-expanded", "true");
});
