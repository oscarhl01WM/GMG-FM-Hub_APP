import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { UsersPage } from "./users-page";
import { apiRequest } from "@/shared/utils/api-client/api-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
beforeEach(() => jest.clearAllMocks());

it("does not display administration forms when the API rejects access", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false } as Response);
  render(<UsersPage />);
  expect(await screen.findByText(/inicia sesión con una cuenta super admin/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Crear usuario" })).not.toBeInTheDocument();
});

it("reactivates an account with an eight-character temporary password", async () => {
  const user = { id: "user-1", email: "person@example.test", role: "Coordination", status: "Deactivated", mustChangePassword: false };
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => [user] } as Response);
  render(<UsersPage />);

  fireEvent.click(await screen.findByRole("button", { name: "Reactivar" }));
  const form = screen.getByRole("button", { name: "Confirmar reactivación" }).closest("form");
  const password = form?.querySelector('input[name="temporaryPassword"]');
  expect(password).toHaveAttribute("minlength", "8");
  fireEvent.change(password!, { target: { value: "Abcdefg1" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar reactivación" }));

  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(
    "/api/v1/admin/users/user-1/reactivation",
    expect.objectContaining({ method: "POST", body: JSON.stringify({ temporaryPassword: "Abcdefg1" }) }),
  ));
});

it("impide enviar dos reactivaciones mientras espera la respuesta", async () => {
  const user = { id: "user-1", email: "person@example.test", role: "Coordination", status: "Deactivated", mustChangePassword: false };
  let finish!: (response: Response) => void;
  jest.mocked(apiRequest).mockResolvedValueOnce({ ok: true, json: async () => [user] } as Response)
    .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  render(<UsersPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Reactivar" }));
  const field = screen.getByLabelText("Contraseña temporal");
  fireEvent.change(field, { target: { value: "A1" + "😀".repeat(126) } });
  const form = field.closest("form")!;
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(apiRequest).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("button", { name: "Reactivando…" })).toBeDisabled();
  finish({ ok: false } as Response);
  await waitFor(() => expect(screen.getByRole("button", { name: "Confirmar reactivación" })).toBeEnabled());
});

it("requires confirmation before granting cross-portfolio editing", async () => {
  const user = { id: "coord-1", email: "coord@example.test", role: "Coordination", status: "Active", mustChangePassword: false, canEditAcrossPortfolios: false };
  const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
  jest.mocked(apiRequest)
    .mockResolvedValueOnce({ ok: true, json: async () => [user] } as Response)
    .mockResolvedValueOnce({ ok: true } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => [user] } as Response);
  render(<UsersPage />);

  fireEvent.click(await screen.findByRole("button", { name: "Conceder edición transversal a coord@example.test" }));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(
    "/api/v1/admin/users/coord-1/cross-portfolio-edit",
    expect.objectContaining({ method: "PATCH", body: JSON.stringify({ enabled: true }) }),
  ));
  expect(confirm).toHaveBeenCalled();
  confirm.mockRestore();
});

it("requires confirmation before revoking cross-portfolio editing", async () => {
  const user = { id: "coord-1", email: "coord@example.test", role: "Coordination", status: "Active", mustChangePassword: false, canEditAcrossPortfolios: true };
  jest.spyOn(window, "confirm").mockReturnValue(true);
  jest.mocked(apiRequest)
    .mockResolvedValueOnce({ ok: true, json: async () => [user] } as Response)
    .mockResolvedValueOnce({ ok: true } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => [user] } as Response);
  render(<UsersPage />);

  fireEvent.click(await screen.findByRole("button", { name: "Retirar edición transversal a coord@example.test" }));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(
    "/api/v1/admin/users/coord-1/cross-portfolio-edit",
    expect.objectContaining({ method: "PATCH", body: JSON.stringify({ enabled: false }) }),
  ));
  jest.restoreAllMocks();
});

it("does not send a permission change when confirmation is cancelled", async () => {
  const user = { id: "coord-1", email: "coord@example.test", role: "Coordination", status: "Active", mustChangePassword: false, canEditAcrossPortfolios: false };
  jest.spyOn(window, "confirm").mockReturnValue(false);
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => [user] } as Response);
  render(<UsersPage />);

  fireEvent.click(await screen.findByRole("button", { name: "Conceder edición transversal a coord@example.test" }));
  expect(apiRequest).toHaveBeenCalledTimes(1);
  expect(apiRequest).not.toHaveBeenCalledWith(expect.stringContaining("cross-portfolio-edit"), expect.anything());
  jest.restoreAllMocks();
});

it("does not offer cross-portfolio editing to inactive or non-coordination accounts", async () => {
  const users = [
    { id: "inactive", email: "inactive@example.test", role: "Coordination", status: "Deactivated", mustChangePassword: false, canEditAcrossPortfolios: false },
    { id: "admin", email: "admin@example.test", role: "SuperAdmin", status: "Active", mustChangePassword: false, canEditAcrossPortfolios: false },
  ];
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => users } as Response);
  render(<UsersPage />);

  await screen.findByText("inactive@example.test");
  expect(screen.queryByRole("button", { name: /edición transversal/i })).not.toBeInTheDocument();
});

it("only opens global coverage management after the users API authorizes access", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => [] } as Response);
  render(<UsersPage />);
  expect(await screen.findByRole("link", { name: "Administrar coberturas" })).toHaveAttribute("href", "/admin/users/coverages");
  expect(screen.getByRole("link", { name: "Crear usuario" })).toHaveAttribute("href", "/admin/users/new");
});

it("permite enfocar la tabla de usuarios y explica su desplazamiento", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => [] } as Response);
  render(<UsersPage />);
  const region = await screen.findByRole("region", { name: "Tabla de usuarios" });
  expect(region).toHaveAttribute("tabindex", "0");
  expect(region).toHaveAccessibleDescription("Desplázate horizontalmente para ver todas las columnas.");
});
