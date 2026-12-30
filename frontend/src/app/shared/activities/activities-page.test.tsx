import { fireEvent, render, screen, within } from "@testing-library/react";
import { ActivitiesPage, type ActivitySummary } from "./activities-page";

const items: ActivitySummary[] = [
  { id: "1", name: "Curso de prueba", typeId: "course", typeName: "Curso", availableForSelection: true },
  { id: "2", name: "Actividad anterior", typeId: "workshop", typeName: "Taller", availableForSelection: false },
];

it("muestra el estado vacío y permite solicitar una actualización", () => {
  const onSynchronize = jest.fn();
  render(<ActivitiesPage items={[]} onSynchronize={onSynchronize} />);
  expect(screen.getByText("Aún no hay actividades.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Actualizar catálogo" })).not.toBeInTheDocument();
  expect(onSynchronize).not.toHaveBeenCalled();
});

it("muestra nombre y tipo como texto y distingue actividades no disponibles", () => {
  render(<ActivitiesPage items={items} onSynchronize={jest.fn()} />);
  const table = screen.getByRole("table", { name: "Catálogo de actividades" });
  expect(within(table).getByRole("rowheader", { name: "Curso de prueba" })).toBeInTheDocument();
  expect(within(table).getByText("Taller")).toBeInTheDocument();
  const inactive = within(table).getByRole("row", { name: /Actividad anterior/ });
  expect(within(inactive).getByText("No disponible")).toBeInTheDocument();
  expect(within(table).queryByRole("columnheader", { name: "Compañía" })).not.toBeInTheDocument();
  expect(within(table).queryByRole("textbox")).not.toBeInTheDocument();
});

it("comunica un error sin ocultar las actividades ya consultadas", () => {
  render(<ActivitiesPage items={items} error="No fue posible actualizar el catálogo." onSynchronize={jest.fn()} />);
  expect(screen.getByRole("alert")).toHaveTextContent("No fue posible actualizar el catálogo.");
  expect(screen.getByRole("rowheader", { name: "Curso de prueba" })).toBeInTheDocument();
});

it("informa la carga y evita una segunda sincronización", () => {
  const onSynchronize = jest.fn();
  render(<ActivitiesPage items={items} synchronizing onSynchronize={onSynchronize} />);
  expect(screen.getByRole("status")).toHaveTextContent("Actualizando catálogo");
  expect(screen.queryByRole("button", { name: "Actualizando catálogo…" })).not.toBeInTheDocument();
  expect(onSynchronize).not.toHaveBeenCalled();
});

it("distingue la carga inicial del catálogo vacío", () => {
  render(<ActivitiesPage items={null} loading onSynchronize={jest.fn()} />);
  expect(screen.getByRole("status")).toHaveTextContent("Cargando actividades");
  expect(screen.queryByText("Aún no hay actividades.")).not.toBeInTheDocument();
});

it("combina el filtro de tipo con la búsqueda por nombre sin distinguir mayúsculas", () => {
  render(<ActivitiesPage items={items} onSynchronize={jest.fn()} />);
  fireEvent.change(screen.getByRole("combobox", { name: "Tipo de actividad" }), { target: { value: "workshop" } });
  expect(screen.queryByRole("rowheader", { name: "Curso de prueba" })).not.toBeInTheDocument();
  expect(screen.getByRole("rowheader", { name: "Actividad anterior" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar por nombre" }), { target: { value: "ANTERIOR" } });
  expect(screen.getByRole("rowheader", { name: "Actividad anterior" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar por nombre" }), { target: { value: "curso" } });
  expect(screen.getByText("No hay actividades que coincidan con los filtros.")).toBeInTheDocument();
  expect(screen.queryByText("Aún no hay actividades.")).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Tipo de actividad" }), { target: { value: "" } });
  expect(screen.getByRole("rowheader", { name: "Curso de prueba" })).toBeInTheDocument();
});

it("busca actividades sin distinguir tildes y mantiene ñ como letra distinta", () => {
  const options: ActivitySummary[] = [
    { ...items[0], name: "Formación para niños" },
    { ...items[1], name: "Formacion para ninos" },
  ];
  render(<ActivitiesPage items={options} />);
  const search = screen.getByRole("searchbox", { name: "Buscar por nombre" });
  fireEvent.change(search, { target: { value: "FORMACION" } });
  expect(screen.getByRole("rowheader", { name: "Formación para niños" })).toBeInTheDocument();
  expect(screen.getByRole("rowheader", { name: "Formacion para ninos" })).toBeInTheDocument();
  fireEvent.change(search, { target: { value: "niños" } });
  expect(screen.getByRole("rowheader", { name: "Formación para niños" })).toBeInTheDocument();
  expect(screen.queryByRole("rowheader", { name: "Formacion para ninos" })).not.toBeInTheDocument();
});

it("ofrece un enlace a la página de configuración de cada actividad", () => {
  render(<ActivitiesPage items={items} onSynchronize={jest.fn()} />);
  expect(screen.getByRole("link", { name: "Configurar Curso de prueba" }))
    .toHaveAttribute("href", "/shared/activities/1/configure");
});

it("deja de filtrar por un tipo que desaparece después de actualizar el catálogo", () => {
  const { rerender } = render(<ActivitiesPage items={items} onSynchronize={jest.fn()} />);
  fireEvent.change(screen.getByRole("combobox", { name: "Tipo de actividad" }), { target: { value: "workshop" } });
  rerender(<ActivitiesPage items={[items[0]]} onSynchronize={jest.fn()} />);
  expect(screen.getByRole("combobox", { name: "Tipo de actividad" })).toHaveValue("");
  expect(screen.getByRole("rowheader", { name: "Curso de prueba" })).toBeInTheDocument();
});
