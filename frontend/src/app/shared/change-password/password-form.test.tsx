import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { apiRequest } from "@/shared/utils/api-client/api-client";
import { ChangePasswordForm } from "./password-form";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

it("does not enable password submission before hydration", () => {
  const html = renderToStaticMarkup(<ChangePasswordForm />);
  const container = document.createElement("div");
  container.innerHTML = html;
  const form = container.querySelector("form");
  expect(form).toHaveAttribute("method", "post");
  expect(form).toHaveAttribute("action", "/shared/change-password");
  expect(form?.querySelector('button[type="submit"]')).toBeDisabled();
});

it("valida la longitud en caracteres Unicode antes de enviar", async () => {
  render(<ChangePasswordForm />);
  const password = "A1" + "😀".repeat(127);
  fireEvent.change(screen.getByLabelText("Contraseña actual"), { target: { value: "Anterior1" } });
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("Confirmar contraseña nueva"), { target: { value: password } });
  fireEvent.submit(screen.getByLabelText("Nueva contraseña").closest("form")!);
  expect(screen.getByRole("alert")).toHaveTextContent("entre 8 y 128 caracteres");
  expect(apiRequest).not.toHaveBeenCalled();
});

it("evita solicitudes repetidas mientras se cambia la contraseña", async () => {
  let finish!: (response: Response) => void;
  jest.mocked(apiRequest).mockReturnValue(new Promise(resolve => { finish = resolve; }));
  render(<ChangePasswordForm />);
  fireEvent.change(screen.getByLabelText("Contraseña actual"), { target: { value: "Anterior1" } });
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: "Abcdefg1" } });
  fireEvent.change(screen.getByLabelText("Confirmar contraseña nueva"), { target: { value: "Abcdefg1" } });
  const form = screen.getByLabelText("Nueva contraseña").closest("form")!;
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(apiRequest).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Cambiando contraseña…" })).toBeDisabled();
  finish({ ok: false } as Response);
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cambiar contraseña" })).toBeEnabled();
});

it("submits a new password with eight characters", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true } as Response);
  render(<ChangePasswordForm />);

  fireEvent.change(screen.getByLabelText("Contraseña actual"), { target: { value: "Anterior1" } });
  expect(screen.getByLabelText("Nueva contraseña")).toHaveAttribute("minlength", "8");
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: "Abcdefg1" } });
  fireEvent.change(screen.getByLabelText("Confirmar contraseña nueva"), { target: { value: "Abcdefg1" } });

  const button = screen.getByRole("button", { name: "Cambiar contraseña" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);

  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(
    "/api/v1/auth/password-changes",
    expect.objectContaining({ method: "POST", body: JSON.stringify({ currentPassword: "Anterior1", newPassword: "Abcdefg1" }) }),
  ));
});
