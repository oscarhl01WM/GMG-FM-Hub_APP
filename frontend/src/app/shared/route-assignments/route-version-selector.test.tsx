import { fireEvent, render, screen } from "@testing-library/react";
import { RouteVersionSelector, type RouteVersionOption } from "./route-version-selector";

const versions: RouteVersionOption[] = [
  { routeId: "private-route", versionId: "private-v1", name: "Ruta inicial", versionNumber: 1, isActive: true },
  { routeId: "private-route", versionId: "private-v2", name: "Ruta avanzada", versionNumber: 2, isActive: true },
  { routeId: "private-route", versionId: "private-v3", name: "Ruta inactiva", versionNumber: 3, isActive: false },
];

it("permite buscar y seleccionar versiones activas sin mostrar sus identidades", () => {
  const onSelect = jest.fn();
  const { container, rerender } = render(<RouteVersionSelector versions={versions} selectedVersionId="" onSelect={onSelect} />);
  expect(screen.queryByRole("radio", { name: /Ruta inactiva/ })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar ruta" }), { target: { value: "avanzada" } });
  expect(screen.queryByRole("radio", { name: /Ruta inicial/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: /Ruta avanzada.*Versión 2/ }));
  expect(onSelect).toHaveBeenCalledWith("private-v2");
  rerender(<RouteVersionSelector versions={versions} selectedVersionId="private-v2" onSelect={onSelect} />);
  expect(screen.getByRole("radio", { name: /Ruta avanzada.*Versión 2/ })).toBeChecked();
  expect(container).not.toHaveTextContent("private-");
});

it("informa la versión inactiva y los estados sin resultados", () => {
  const { rerender } = render(<RouteVersionSelector versions={versions} selectedVersionId="private-v3" onSelect={jest.fn()} />);
  expect(screen.getByText(/ya no está activa/)).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar ruta" }), { target: { value: "no-existe" } });
  expect(screen.getByText("No hay rutas activas que coincidan con la búsqueda.")).toBeInTheDocument();
  rerender(<RouteVersionSelector versions={[]} selectedVersionId="" onSelect={jest.fn()} />);
  expect(screen.getByText("No hay versiones activas disponibles.")).toBeInTheDocument();
  expect(screen.getByRole("searchbox", { name: "Buscar ruta" })).toBeDisabled();
});

it("conserva la ruta seleccionada aunque el filtro la oculte temporalmente", () => {
  const onSelect = jest.fn();
  render(<RouteVersionSelector versions={versions} selectedVersionId="private-v1" onSelect={onSelect} />);
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar ruta" }), { target: { value: "avanzada" } });
  expect(screen.getByText(/Ruta seleccionada/)).toHaveTextContent("Ruta inicial · Versión 1");
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar ruta" }), { target: { value: "" } });
  expect(screen.getByRole("radio", { name: /Ruta inicial.*Versión 1/ })).toBeChecked();
});

it("encuentra rutas sin importar tildes", () => {
  const accented = [{ ...versions[0], name: "Formación técnica" }];
  render(<RouteVersionSelector versions={accented} selectedVersionId="" onSelect={jest.fn()} />);
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar ruta" }), { target: { value: "FORMACION TECNICA" } });
  expect(screen.getByRole("radio", { name: /Formación técnica/ })).toBeInTheDocument();
});
