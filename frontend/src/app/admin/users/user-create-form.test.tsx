import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { UserCreateForm } from "./user-create-form";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

it("acepta el máximo de caracteres Unicode al crear un usuario", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true } as Response);
  render(<UserCreateForm />);
  const password = "A1" + "😀".repeat(126);
  fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "persona@example.test" } });
  fireEvent.change(screen.getByLabelText("Contraseña temporal"), { target: { value: password } });
  fireEvent.submit(screen.getByLabelText("Contraseña temporal").closest("form")!);
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/api/v1/admin/users", expect.objectContaining({
    body: JSON.stringify({ email: "persona@example.test", role: "Coordination", temporaryPassword: password }),
  })));
});
