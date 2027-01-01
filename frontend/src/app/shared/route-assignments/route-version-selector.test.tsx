import { fireEvent, render, screen, within } from "@testing-library/react";
import { RouteVersionSelector, type RouteVersionOption } from "./route-version-selector";

const versions: RouteVersionOption[] = [
  { routeId: "private-route", versionId: "private-v1", name: "Ruta inicial", versionNumber: 1, isActive: true },
  { routeId: "private-route", versionId: "private-v2", name: "Ruta avanzada", versionNumber: 2, isActive: true },
  { routeId: "private-route", versionId: "private-v3", name: "Ruta inactiva", versionNumber: 3, isActive: false },
];
function open() { fireEvent.click(screen.getByRole("button", { name: /^Ruta / })); }

it("busca y selecciona una versión activa y cierra el desplegable", () => {
  const onSelect = jest.fn();
  const { container, rerender } = render(<RouteVersionSelector versions={versions} selectedVersionId="" onSelect={onSelect} />);
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  open();
  expect(screen.queryByRole("option", { name: /Ruta inactiva/ })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Buscar ruta" }), { target: { value: "avanzada" } });
  expect(screen.queryByRole("option", { name: /Ruta inicial/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("option", { name: "Ruta avanzada · Versión 2" }));
  expect(onSelect).toHaveBeenCalledWith("private-v2");
  rerender(<RouteVersionSelector versions={versions} selectedVersionId="private-v2" onSelect={onSelect} />);
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Ruta Ruta avanzada · Versión 2" })).toHaveFocus();
  open();
  expect(screen.getByRole("option", { name: "Ruta avanzada · Versión 2" })).toHaveAttribute("aria-selected", "true");
  expect(container).not.toHaveTextContent("private-");
});

it("informa cuando la versión ya no está activa o no hay rutas disponibles", () => {
  const { rerender } = render(<RouteVersionSelector versions={versions} selectedVersionId="private-v3" onSelect={jest.fn()} />);
  expect(screen.getByText(/ya no está activa/)).toBeInTheDocument();
  open();
  fireEvent.change(screen.getByRole("combobox", { name: "Buscar ruta" }), { target: { value: "no-existe" } });
  expect(screen.getByText("No se encontraron rutas.")).toBeInTheDocument();
  rerender(<RouteVersionSelector versions={[]} selectedVersionId="" onSelect={jest.fn()} />);
  expect(screen.getByText("No hay versiones activas disponibles.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Ruta / })).toBeDisabled();
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

it("conserva la selección mientras se busca y al cerrar sin elegir", () => {
  const onSelect = jest.fn();
  render(<RouteVersionSelector versions={versions} selectedVersionId="private-v1" onSelect={onSelect} />);
  const trigger = screen.getByRole("button", { name: "Ruta Ruta inicial · Versión 1" });
  open();
  fireEvent.change(screen.getByRole("combobox", { name: "Buscar ruta" }), { target: { value: "avanzada" } });
  expect(trigger).toHaveTextContent("Ruta inicial · Versión 1");
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Buscar ruta" }), { key: "Escape" });
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(onSelect).not.toHaveBeenCalled();
  open();
  expect(screen.getByRole("option", { name: "Ruta inicial · Versión 1" })).toHaveAttribute("aria-selected", "true");
});

it("encuentra rutas sin importar tildes", () => {
  render(<RouteVersionSelector versions={[{ ...versions[0], name: "Formación técnica" }]} selectedVersionId="" onSelect={jest.fn()} />);
  open();
  fireEvent.change(screen.getByRole("combobox", { name: "Buscar ruta" }), { target: { value: "FORMACION TECNICA" } });
  expect(screen.getByRole("option", { name: /Formación técnica/ })).toBeInTheDocument();
});

it("navega y selecciona con teclado devolviendo el foco al selector", () => {
  const onSelect = jest.fn();
  render(<RouteVersionSelector versions={versions} selectedVersionId="" onSelect={onSelect} />);
  const trigger = screen.getByRole("button", { name: "Ruta Selecciona una ruta" });
  fireEvent.click(trigger);
  const input = screen.getByRole("combobox", { name: "Buscar ruta" });
  expect(input).toHaveFocus();
  const list = screen.getByRole("listbox", { name: "Versiones de ruta activas" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(input.getAttribute("aria-activedescendant")).toBe(within(list).getByRole("option", { name: "Ruta avanzada · Versión 2" }).id);
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onSelect).toHaveBeenCalledWith("private-v2");
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole("dialog", { name: "Seleccionar ruta" })).not.toBeInTheDocument();
});

it("cierra al pulsar fuera sin modificar la selección", () => {
  const onSelect = jest.fn();
  render(<><RouteVersionSelector versions={versions} selectedVersionId="private-v1" onSelect={onSelect} /><button>Otro control</button></>);
  open();
  fireEvent.pointerDown(screen.getByRole("button", { name: "Otro control" }));
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  expect(onSelect).not.toHaveBeenCalled();
});
