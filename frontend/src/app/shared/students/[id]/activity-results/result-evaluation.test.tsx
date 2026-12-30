import { fireEvent, render, screen } from "@testing-library/react";
import { ResultEvaluation } from "./result-evaluation";

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});

describe("diálogo para guardar la actividad", () => {
  it("ofrece tres botones y mantiene deshabilitado el envío a HubSpot", () => {
    const save = jest.fn(); const cancel = jest.fn();
    render(<ResultEvaluation onSaveLocal={save} onCancel={cancel} />);
    const dialog = screen.getByRole("dialog", { name: "Guardar actividad" });
    expect(dialog).toBeVisible();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Guardar y enviar a HubSpot" })).toBeDisabled();
    expect(screen.getByText(/envío a HubSpot estará disponible más adelante/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Guardar solo en el Hub" }));
    expect(save).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();
  });

  it("permite cancelar con el botón o Escape sin guardar", () => {
    const save = jest.fn(); const cancel = jest.fn();
    const { unmount } = render(<ResultEvaluation onSaveLocal={save} onCancel={cancel} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(cancel).toHaveBeenCalledTimes(1);
    unmount();
    render(<ResultEvaluation onSaveLocal={save} onCancel={cancel} />);
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { bubbles: true, cancelable: true }));
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(save).not.toHaveBeenCalled();
  });

  it("permite guardar y enviar solo cuando el servidor informa elegibilidad", () => {
    const send = jest.fn();
    render(<ResultEvaluation onSaveLocal={jest.fn()} onCancel={jest.fn()} canSend onSaveAndSend={send} />);
    const button = screen.getByRole("button", { name: "Guardar y enviar a HubSpot" });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("no permite cancelar o volver a guardar mientras el guardado está en curso", () => {
    const save = jest.fn(); const cancel = jest.fn();
    render(<ResultEvaluation onSaveLocal={save} onCancel={cancel} saving />);
    expect(screen.getByRole("button", { name: /guardando/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { bubbles: true, cancelable: true }));
    expect(cancel).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
