import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouteCreateForm } from "./route-create-form";
import { RouteClientError, type RoutePreview } from "./routes-client";

const source = { routeId: "r", versionId: "v", versionNumber: 1, name: "Ruta", isActive: true,
  basedOnVersionId: null, createdBy: "u", createdAt: "2026-12-28", version: "token", activities: [], requirements: [] };
const item = { activityId: "a", name: "Curso", typeId: "t", availableForSelection: true, isPlaceholder: false, position: 1 };
const preview: RoutePreview = { source, activities: [{ ...item, elementId: "e1" }, { ...item, elementId: "e2", position: 2 }],
  requirements: [], omittedActivities: [{ activityId: "hidden", name: "Oculta" }], repetitionConflicts: ["a"] };

it.each([true, false])("exige ajustar duplicados en la copia con espacios reservados %s", async (isPlaceholder) => {
  const save = jest.fn().mockResolvedValue(undefined);
  render(<RouteCreateForm initial={preview} activities={[{ id: "a", name: "Curso", typeId: "t", typeName: "Tipo", isPlaceholder }]}
    types={[{ id: "t", name: "Tipo", isPlaceholder }]} onSave={save} onCancel={jest.fn()} />);
  expect(screen.getByText(/No se copiarán las actividades ocultas/)).toHaveTextContent("Oculta");
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("actividades repetidas");
  expect(save).not.toHaveBeenCalled();
  expect(screen.getAllByRole("button", { name: "Quitar Curso" })).toHaveLength(2);
  fireEvent.click(screen.getAllByRole("button", { name: "Quitar Curso" })[0]);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(preview.activities).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ activities: [expect.objectContaining({ sourceElementId: "e2" })] }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled());
});


it("informa las actividades omitidas al fallar el guardado y conserva la propuesta", async () => {
  const save = jest.fn().mockRejectedValue(new RouteClientError("empty_after_omissions", 400, [{ activityId: "a", name: "Curso" }]));
  const onlyOne: RoutePreview = { ...preview, activities: [preview.activities[0]], omittedActivities: [], repetitionConflicts: [] };
  render(<RouteCreateForm initial={onlyOne} activities={[{ id: "a", name: "Curso", typeId: "t", typeName: "Tipo", isPlaceholder: false }]}
    types={[{ id: "t", name: "Tipo", isPlaceholder: false }]} onSave={save} onCancel={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Actividades omitidas: Curso");
  expect(screen.getByRole("button", { name: "Quitar Curso" })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled());
});


it("conserva la propuesta cuando el servidor detecta una repetición no permitida", async () => {
  const save = jest.fn().mockRejectedValue(new RouteClientError("repetition_not_allowed", 409));
  const oneItem: RoutePreview = { ...preview, activities: [preview.activities[0]], omittedActivities: [], repetitionConflicts: [] };
  render(<RouteCreateForm initial={oneItem} activities={[{ id: "a", name: "Curso", typeId: "t", typeName: "Tipo", isPlaceholder: true }]}
    types={[{ id: "t", name: "Tipo", isPlaceholder: true }]} onSave={save} onCancel={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("actividades repetidas");
  expect(screen.getByRole("button", { name: "Quitar Curso" })).toBeInTheDocument();
  expect(screen.getByLabelText("Nombre de la ruta")).toHaveValue("Ruta");
  await waitFor(() => expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled());
});


it("permite buscar actividades al preparar una nueva versión sin alterar la propuesta original", () => {
  const options = [
    { id: "a", name: "Curso", typeId: "t", typeName: "Tipo", isPlaceholder: false },
    { id: "b", name: "Mentoría", typeId: "t", typeName: "Tipo", isPlaceholder: false },
  ];
  render(<RouteCreateForm initial={preview} activities={options}
    types={[{ id: "t", name: "Tipo", isPlaceholder: false }]} onSave={jest.fn()} onCancel={jest.fn()} />);
  fireEvent.click(screen.getByLabelText(/^Seleccionar actividad/));
  fireEvent.change(screen.getByLabelText("Buscar actividad"), { target: { value: "mentoria" } });
  fireEvent.click(screen.getByRole("button", { name: "Seleccionar Mentoría — Tipo" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar actividad" }));
  expect(screen.getAllByRole("button", { name: "Quitar Curso" })).toHaveLength(2);
  expect(screen.getByRole("button", { name: "Quitar Mentoría" })).toBeInTheDocument();
});


it("conserva requisitos existentes de un tipo desmarcado al copiar y no ofrece agregar otros", async () => {
  const save = jest.fn().mockResolvedValue(undefined);
  const withRequirement: RoutePreview = { ...preview, activities: [], repetitionConflicts: [], omittedActivities: [],
    requirements: [{ elementId: "old", typeId: "t", name: "Tipo", position: 1 }] };
  render(<RouteCreateForm initial={withRequirement} activities={[]} types={[{ id: "t", name: "Tipo", isPlaceholder: false }]}
    onSave={save} onCancel={jest.fn()} />);
  expect(screen.getByRole("button", { name: "Quitar requisito Tipo" })).toBeInTheDocument();
  expect(within(screen.getByLabelText("Tipo de actividad")).queryByRole("option", { name: "Tipo" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ requirements: [expect.objectContaining({ typeId: "t", sourceElementId: "old" })] }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled());
});
