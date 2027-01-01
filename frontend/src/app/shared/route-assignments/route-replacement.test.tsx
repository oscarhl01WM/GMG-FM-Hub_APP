import { fireEvent, render, screen } from "@testing-library/react";
import { RouteReplacement } from "./route-replacement";

const businesses = [
  { studentId: "hidden-1", name: "Ana", routeName: "Ruta inicial", versionNumber: 1 },
  { studentId: "hidden-2", name: "Luis", routeName: "Ruta avanzada", versionNumber: 2 },
];

it("muestra negocios con ruta vigente y permite confirmar el reemplazo general", () => {
  const decide = jest.fn();
  const { container } = render(<RouteReplacement businesses={businesses} onDecide={decide} onCancel={jest.fn()} />);
  expect(screen.getByRole("dialog", { name: "Negocios con una ruta vigente" })).toHaveAttribute("open");
  expect(screen.getByText("Ana").closest("li")).toHaveTextContent("Ruta inicial · Versión 1");
  expect(screen.getByText("Luis").closest("li")).toHaveTextContent("Ruta avanzada · Versión 2");
  expect(container).not.toHaveTextContent("hidden-");
  fireEvent.click(screen.getByRole("button", { name: "Reemplazar rutas vigentes" }));
  expect(decide).toHaveBeenCalledWith(true);
});

it("permite continuar sin reemplazar o cancelar sin confirmar cambios", () => {
  const decide = jest.fn();
  const cancel = jest.fn();
  render(<RouteReplacement businesses={businesses} onDecide={decide} onCancel={cancel} />);
  fireEvent.click(screen.getByRole("button", { name: "Continuar sin reemplazar" }));
  expect(decide).toHaveBeenCalledWith(false);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(cancel).toHaveBeenCalledTimes(1);
});

it("deshabilita todas las decisiones mientras se procesa", () => {
  const cancel = jest.fn();
  render(<RouteReplacement businesses={businesses} busy onDecide={jest.fn()} onCancel={cancel} />);
  screen.getAllByRole("button").forEach((button) => expect(button).toBeDisabled());
  fireEvent(screen.getByRole("dialog", { name: "Negocios con una ruta vigente" }), new Event("cancel", { bubbles: true, cancelable: true }));
  expect(cancel).not.toHaveBeenCalled();
});

it("permite cancelar el diálogo con Escape", () => {
  const cancel = jest.fn();
  render(<RouteReplacement businesses={businesses} onDecide={jest.fn()} onCancel={cancel} />);
  fireEvent(screen.getByRole("dialog", { name: "Negocios con una ruta vigente" }), new Event("cancel", { bubbles: true, cancelable: true }));
  expect(cancel).toHaveBeenCalledTimes(1);
});
