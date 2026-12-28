import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getActivity, saveActivity } from "./activities-client";
import { ActivityEditor } from "./activity-editor";

jest.mock("./activities-client", () => ({ getActivity: jest.fn(), saveActivity: jest.fn() }));
const sample = () => ({
  id: "1", name: "Curso", typeName: "Formación", version: "AAAAAAAAAAE=", criteria: [],
  specialProperties: [
    { id: "local", name: "Observación", propertyType: "text" as const, isLocal: true, isRequiredForCompletion: false, internalName: null, options: null },
    { id: "remote", name: "País", propertyType: "text" as const, isLocal: false, isRequiredForCompletion: true, internalName: "pais", options: null },
  ],
});
beforeEach(() => { jest.resetAllMocks(); jest.mocked(getActivity).mockResolvedValue(sample()); });

it("muestra propiedades heredadas y guarda sobrescrituras locales", async () => {
  const onSaved = jest.fn();
  jest.mocked(saveActivity).mockResolvedValue();
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={onSaved} />);
  const local = await screen.findByRole("group", { name: "Observación" });
  const remote = screen.getByRole("group", { name: "País" });
  expect(within(remote).queryByRole("textbox", { name: "Nombre" })).not.toBeInTheDocument();
  fireEvent.change(within(local).getByRole("textbox", { name: "Nombre" }), { target: { value: "Detalle" } });
  fireEvent.click(within(remote).getByRole("checkbox", { name: "Requerida para captura" }));
  fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  expect(jest.mocked(saveActivity).mock.calls[0][0]).toMatchObject({
    criteria: [{ kind: "minimumGrade", minimum: 80 }],
    specialProperties: [{ name: "Detalle" }, { name: "País", internalName: "pais", isRequiredForCompletion: false }],
  });
});

it("conserva los cambios del formulario si ocurre un conflicto", async () => {
  jest.mocked(saveActivity).mockRejectedValue(new Error("La actividad cambió. Recarga la información antes de guardar."));
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre" }), { target: { value: "nueva" } });
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("La actividad cambió.");
  expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue("nueva");
});

it("permite configurar módulos y campos locales de texto", async () => {
  const onSaved = jest.fn();
  jest.mocked(saveActivity).mockResolvedValue();
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={onSaved} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre del módulo" }), { target: { value: "Primero" } });
  const moduleGroup = screen.getByRole("group", { name: "Módulo 1" });
  fireEvent.click(within(moduleGroup).getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar campo de texto" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre del campo" }), { target: { value: "Notas" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  expect(jest.mocked(saveActivity).mock.calls[0][0]).toMatchObject({ criteria: [{ kind: "modules" }],
    activityTemplate: { modules: [{ name: "Primero", criterion: { kind: "attendance" } }],
      localFields: [{ name: "Notas", propertyType: "text" }] } });
});


it("pide módulos antes de guardar un criterio modular", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Agrega al menos un módulo");
  expect(saveActivity).not.toHaveBeenCalled();
});

it("mantiene independientes los criterios de dos módulos", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  const first = screen.getByRole("group", { name: "Módulo 1" });
  const second = screen.getByRole("group", { name: "Módulo 2" });
  fireEvent.click(within(first).getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(within(second).getByRole("radio", { name: "Aprobado/reprobado" }));
  expect(within(first).getByRole("radio", { name: "Asistencia" })).toBeChecked();
  expect(within(second).getByRole("radio", { name: "Aprobado/reprobado" })).toBeChecked();
  expect(within(second).queryByRole("radio", { name: "Completitud de módulos" })).not.toBeInTheDocument();
});

it("muestra un aviso al guardar un módulo sin criterio, incluso si también falta su nombre", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  expect(within(screen.getByRole("group", { name: "Módulo 1" })).getByRole("radio", { name: "Asistencia" })).toBeRequired();
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Selecciona un criterio para cada módulo");
  expect(saveActivity).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Cerrar aviso" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("avisa cuando falta el nombre de un módulo", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  fireEvent.click(within(screen.getByRole("group", { name: "Módulo 1" })).getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByRole("alert")).toHaveTextContent("nombre de cada módulo");
  expect(saveActivity).not.toHaveBeenCalled();
});

it("avisa cuando la nota mínima tiene más de dos decimales", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "70.123" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByRole("alert")).toHaveTextContent("dos decimales");
  expect(saveActivity).not.toHaveBeenCalled();
});

it("aplica estilos a las acciones para agregar y quitar módulos y campos", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  expect(screen.getByRole("button", { name: "Agregar módulo" })).toHaveClass("secondaryButton");
  expect(screen.getByRole("button", { name: "Agregar campo de texto" })).toHaveClass("secondaryButton");
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar campo de texto" }));
  expect(screen.getByRole("button", { name: "Quitar módulo" })).toHaveClass("removeButton");
  expect(screen.getByRole("button", { name: "Quitar campo" })).toHaveClass("removeButton");
});

it("muestra un aviso cuando falta el nombre de un campo local", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar campo de texto" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByRole("alert")).toHaveTextContent("nombre de cada campo local");
  expect(saveActivity).not.toHaveBeenCalled();
});

it("avisa cuando la nota de un módulo es inválida", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  const moduleGroup = screen.getByRole("group", { name: "Módulo 1" });
  fireEvent.change(within(moduleGroup).getByRole("textbox", { name: "Nombre del módulo" }), { target: { value: "Módulo" } });
  fireEvent.click(within(moduleGroup).getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(within(moduleGroup).getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "101" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByRole("alert")).toHaveTextContent("criterios de los módulos");
  expect(saveActivity).not.toHaveBeenCalled();
});

it("anuncia el mismo error de nuevo al intentar guardar otra vez", async () => {
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  const firstAlert = screen.getByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(screen.getByRole("alert")).not.toBe(firstAlert);
  expect(screen.getByRole("alert")).toHaveTextContent("Selecciona un criterio de aprobación");
});
