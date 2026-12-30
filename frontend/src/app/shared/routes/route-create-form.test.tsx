import { fireEvent, render, screen, within } from "@testing-library/react";
import { RouteCreateForm } from "./route-create-form";

const types = [{ id: "t1", name: "Tipo", isPlaceholder: true }];
const activity = { id: "a1", name: "Curso", typeId: "t1", typeName: "Tipo", isPlaceholder: true };

function openActivities() { fireEvent.click(screen.getByLabelText(/^Seleccionar actividad/)); }
function selectActivity(name: string) { fireEvent.click(screen.getByRole("button", { name: `Seleccionar ${name}` })); }

it.each([true, false])("impide repetir una actividad con espacios reservados %s", (isPlaceholder) => {
  render(<RouteCreateForm activities={[{ ...activity, isPlaceholder }]} types={types} onSave={jest.fn()} onCancel={jest.fn()} />);
  openActivities();
  selectActivity("Curso — Tipo");
  fireEvent.click(screen.getByRole("button", { name: "Agregar actividad" }));
  expect(screen.getByRole("button", { name: "Agregar actividad" })).toBeDisabled();
  expect(screen.getAllByRole("button", { name: "Quitar Curso" })).toHaveLength(1);
  expect(screen.getByText("Ya agregada", { selector: "p" })).toBeInTheDocument();
});

it("permite requisitos repetidos y conserva la entrada si el servidor rechaza el guardado", async () => {
  const save = jest.fn().mockRejectedValue(new Error("La configuración cambió"));
  render(<RouteCreateForm activities={[activity]} types={types} onSave={save} onCancel={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Nombre de la ruta"), { target: { value: "Mi ruta" } });
  fireEvent.change(screen.getByLabelText("Tipo de actividad"), { target: { value: "t1" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar requisito" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar requisito" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("La configuración cambió");
  expect(screen.getByLabelText("Nombre de la ruta")).toHaveValue("Mi ruta");
  expect(screen.getAllByRole("button", { name: "Quitar requisito Tipo" })).toHaveLength(2);
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ requirements: [
    { typeId: "t1", position: 1 }, { typeId: "t1", position: 2 },
  ] }));
});


it("no habilita agregar una actividad ausente del selector", () => {
  render(<RouteCreateForm activities={[]} types={types} onSave={jest.fn()} onCancel={jest.fn()} />);
  openActivities();
  expect(screen.getByText("No hay actividades disponibles.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Agregar actividad" })).toBeDisabled();
});


it("combina búsqueda sin tildes ni mayúsculas con el filtro por tipo", () => {
  const options = [
    { id: "a1", name: "Formación financiera", typeId: "t1", typeName: "Curso", isPlaceholder: true },
    { id: "a2", name: "Formación laboral", typeId: "t2", typeName: "Taller", isPlaceholder: false },
    { id: "a3", name: "Mentoría", typeId: "t1", typeName: "Curso", isPlaceholder: true },
  ];
  const filters = [{ id: "t1", name: "Curso", isPlaceholder: true }, { id: "t2", name: "Taller", isPlaceholder: false }];
  render(<RouteCreateForm activities={options} types={filters} onSave={jest.fn()} onCancel={jest.fn()} />);
  openActivities();
  fireEvent.change(screen.getByLabelText("Buscar actividad"), { target: { value: "FORMACION" } });
  expect(screen.getByRole("button", { name: "Seleccionar Formación financiera — Curso" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Seleccionar Formación laboral — Taller" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Seleccionar Mentoría — Curso" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Filtrar actividades por tipo"), { target: { value: "t2" } });
  expect(screen.queryByRole("button", { name: "Seleccionar Formación financiera — Curso" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Seleccionar Formación laboral — Taller" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar actividad" }));
  openActivities();
  fireEvent.change(screen.getByLabelText("Buscar actividad"), { target: { value: "sin resultados" } });
  expect(screen.getByText("No se encontraron actividades con esos filtros.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Quitar Formación laboral" })).toBeInTheDocument();
});

it("distingue ñ de n al buscar actividades", () => {
  const options = [
    { ...activity, id: "ninos", name: "Actividad para niños" },
    { ...activity, id: "ninos-sin-tilde", name: "Actividad para ninos" },
  ];
  render(<RouteCreateForm activities={options} types={types} onSave={jest.fn()} onCancel={jest.fn()} />);
  openActivities();
  fireEvent.change(screen.getByLabelText("Buscar actividad"), { target: { value: "ninos" } });
  expect(screen.getByRole("button", { name: "Seleccionar Actividad para ninos — Tipo" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Seleccionar Actividad para niños — Tipo" })).not.toBeInTheDocument();
});

it("permite buscar por nombre y quitar una actividad para volver a agregarla", () => {
  render(<RouteCreateForm activities={[{ ...activity, isPlaceholder: false }]} types={types} onSave={jest.fn()} onCancel={jest.fn()} />);
  openActivities();
  fireEvent.change(screen.getByLabelText("Buscar actividad"), { target: { value: "curso" } });
  selectActivity("Curso — Tipo");
  const add = screen.getByRole("button", { name: "Agregar actividad" });
  fireEvent.click(add);
  expect(add).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Quitar Curso" }));
  expect(add).toBeEnabled();
});


it("no guarda la ruta al pulsar Enter en la búsqueda", () => {
  const save = jest.fn();
  render(<RouteCreateForm activities={[activity]} types={types} onSave={save} onCancel={jest.fn()} />);
  openActivities();
  expect(fireEvent.keyDown(screen.getByLabelText("Buscar actividad"), { key: "Enter", code: "Enter" })).toBe(false);
  expect(save).not.toHaveBeenCalled();
});


it("muestra todos los tipos al inicio y actualiza la lista al seleccionar un tipo", () => {
  const options = [
    { id: "a1", name: "Finanzas", typeId: "t1", typeName: "Curso", isPlaceholder: false },
    { id: "a2", name: "Liderazgo", typeId: "t2", typeName: "Taller", isPlaceholder: false },
  ];
  const filters = [{ id: "t1", name: "Curso", isPlaceholder: false }, { id: "t2", name: "Taller", isPlaceholder: false }];
  render(<RouteCreateForm activities={options} types={filters} onSave={jest.fn()} onCancel={jest.fn()} />);
  const typeSelect = screen.getByLabelText("Filtrar actividades por tipo");
  openActivities();
  const list = screen.getByRole("region", { name: "Actividades disponibles" });
  expect(typeSelect).toHaveValue("");
  expect(screen.getByRole<HTMLOptionElement>("option", { name: "Todos los tipos" }).selected).toBe(true);
  expect(within(list).getByRole("button", { name: "Seleccionar Finanzas — Curso" })).toBeInTheDocument();
  expect(within(list).getByRole("button", { name: "Seleccionar Liderazgo — Taller" })).toBeInTheDocument();
  fireEvent.change(typeSelect, { target: { value: "t2" } });
  expect(within(list).queryByRole("button", { name: "Seleccionar Finanzas — Curso" })).not.toBeInTheDocument();
  expect(within(list).getByRole("button", { name: "Seleccionar Liderazgo — Taller" })).toBeInTheDocument();
  fireEvent.change(typeSelect, { target: { value: "" } });
  expect(within(list).getByRole("button", { name: "Seleccionar Finanzas — Curso" })).toBeInTheDocument();
});

it("busca solo por nombre en la lista de actividades", () => {
  render(<RouteCreateForm activities={[activity]} types={types} onSave={jest.fn()} onCancel={jest.fn()} />);
  openActivities();
  const list = screen.getByRole("region", { name: "Actividades disponibles" });
  fireEvent.change(within(list).getByLabelText("Buscar actividad"), { target: { value: "tipo" } });
  expect(within(list).getByText("No se encontraron actividades con esos filtros.")).toBeInTheDocument();
  fireEvent.change(within(list).getByLabelText("Buscar actividad"), { target: { value: "CURSO" } });
  expect(within(list).getByRole("button", { name: "Seleccionar Curso — Tipo" })).toBeInTheDocument();
});


it("ofrece como requisitos nuevos solo tipos con espacios reservados activos", () => {
  const choices = [{ id: "active", name: "Habilitado", isPlaceholder: true }, { id: "inactive", name: "Deshabilitado", isPlaceholder: false }];
  render(<RouteCreateForm activities={[]} types={choices} onSave={jest.fn()} onCancel={jest.fn()} />);
  const requirements = screen.getByLabelText("Tipo de actividad");
  expect(within(requirements).getByRole("option", { name: "Habilitado" })).toBeInTheDocument();
  expect(within(requirements).queryByRole("option", { name: "Deshabilitado" })).not.toBeInTheDocument();
});

it("no guarda requisitos nuevos si el tipo se desmarca antes de guardar", async () => {
  const save = jest.fn();
  const { rerender } = render(<RouteCreateForm activities={[]} types={types} onSave={save} onCancel={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Nombre de la ruta"), { target: { value: "Ruta" } });
  fireEvent.change(screen.getByLabelText("Tipo de actividad"), { target: { value: "t1" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar requisito" }));
  rerender(<RouteCreateForm activities={[]} types={[{ ...types[0], isPlaceholder: false }]} onSave={save} onCancel={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("ya no permite espacios reservados");
  expect(screen.getByRole("button", { name: "Quitar requisito Tipo" })).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});


it("cierra el desplegable con Escape y devuelve el foco", () => {
  render(<RouteCreateForm activities={[activity]} types={types} onSave={jest.fn()} onCancel={jest.fn()} />);
  const toggle = screen.getByLabelText(/^Seleccionar actividad/);
  openActivities();
  const input = screen.getByLabelText("Buscar actividad");
  input.focus();
  fireEvent.keyDown(input, { key: "Escape" });
  expect(toggle.closest("details")).not.toHaveAttribute("open");
  expect(toggle).toHaveFocus();
});

it("descarta la selección pendiente al cambiar el filtro de tipo", () => {
  const options = [activity, { id: "b", name: "Taller", typeId: "t2", typeName: "Otro", isPlaceholder: true }];
  const filters = [...types, { id: "t2", name: "Otro", isPlaceholder: true }];
  render(<RouteCreateForm activities={options} types={filters} onSave={jest.fn()} onCancel={jest.fn()} />);
  openActivities();
  selectActivity("Curso — Tipo");
  expect(screen.getByLabelText(/^Seleccionar actividad/)).toHaveFocus();
  expect(screen.getByRole("button", { name: "Agregar actividad" })).toBeEnabled();
  fireEvent.change(screen.getByLabelText("Filtrar actividades por tipo"), { target: { value: "t2" } });
  expect(screen.getByRole("button", { name: "Agregar actividad" })).toBeDisabled();
});
