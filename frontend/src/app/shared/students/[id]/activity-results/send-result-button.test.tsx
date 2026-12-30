import { fireEvent, render, screen } from "@testing-library/react";
import { SendResultButton } from "./send-result-button";

it("ofrece el botón de envío solo cuando el resultado guardado está listo", () => {
  const onSend = jest.fn();
  const { rerender } = render(<SendResultButton ready dirty={false} status="not_requested" onSend={onSend} />);
  const button = screen.getByRole("button", { name: "Enviar a HubSpot" });
  expect(button).toHaveAttribute("title", "Enviar a HubSpot");
  button.focus();
  expect(button).toHaveFocus();
  fireEvent.click(button);
  expect(onSend).toHaveBeenCalledTimes(1);
  rerender(<SendResultButton ready dirty status="not_requested" onSend={onSend} />);
  expect(screen.queryByRole("button", { name: "Enviar a HubSpot" })).not.toBeInTheDocument();
  rerender(<SendResultButton ready={false} dirty={false} status="not_requested" onSend={onSend} />);
  expect(screen.queryByRole("button", { name: "Enviar a HubSpot" })).not.toBeInTheDocument();
});

it.each([["confirmed", "Último envío confirmado"], ["already_present", "Ya estaba en HubSpot"]] as const)(
  "muestra evidencia %s sin presentar el botón", (status, tooltip) => {
    render(<SendResultButton ready dirty={false} status={status} onSend={jest.fn()} />);
    expect(screen.getByRole("img", { name: tooltip })).toHaveAttribute("title", tooltip);
    expect(screen.queryByRole("button", { name: "Enviar a HubSpot" })).not.toBeInTheDocument();
  });
