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
async function openEditor(onClose = jest.fn(), onSaved = jest.fn()) {
  render(<ActivityEditor id="1" onClose={onClose} onSaved={onSaved} />);
  await screen.findByRole("radio", { name: "Completitud de módulos" });
}
function next() { fireEvent.click(screen.getByRole("button", { name: "Siguiente" })); }
function attendance() { fireEvent.click(screen.getByRole("radio", { name: "Asistencia" })); }

it("configura propiedades heredadas y locales y muestra el resumen antes de guardar", async () => {
  const onSaved = jest.fn(); jest.mocked(saveActivity).mockResolvedValue();
  await openEditor(jest.fn(), onSaved);
  fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "80" } });
  next();
  const local = screen.getByRole("group", { name: "Observación" });
  const remote = screen.getByRole("group", { name: "País" });
  expect(within(remote).queryByRole("textbox", { name: "Nombre" })).not.toBeInTheDocument();
  fireEvent.change(within(local).getByRole("textbox", { name: "Nombre" }), { target: { value: "Detalle" } });
  fireEvent.click(within(remote).getByRole("checkbox", { name: "Requerida para captura" }));
  next();
  expect(screen.getByText("Nota mínima: 80", { exact: false })).toBeInTheDocument();
  expect(screen.getByText("País · Texto · Opcional")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  expect(jest.mocked(saveActivity).mock.calls[0][0]).toMatchObject({ criteria: [{ kind: "minimumGrade", minimum: 80 }], specialProperties: [{ name: "Detalle" }, { name: "País", internalName: "pais", isRequiredForCompletion: false }] });
});

it("pide confirmación y guarda sin módulos al cambiar a un criterio no modular", async () => {
  jest.mocked(getActivity).mockResolvedValue({ ...sample(), criteria: [{ kind: "modules", minimum: null }], activityTemplate: { schemaVersion: 1, specialProperties: sample().specialProperties, localFields: [], modules: [{ id: "m", name: "Módulo guardado", criterion: { kind: "attendance", minimum: null } }] } });
  jest.mocked(saveActivity).mockResolvedValue();
  await openEditor();
  fireEvent.click(screen.getByRole("radio", { name: "Aprobado/reprobado" }));
  expect(screen.getByRole("alertdialog")).toHaveTextContent("Los módulos se quitarán al guardar");
  fireEvent.click(screen.getByRole("button", { name: "Mantener criterio" }));
  expect(screen.getByRole("radio", { name: "Completitud de módulos" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Aprobado/reprobado" }));
  fireEvent.click(screen.getByRole("button", { name: "Cambiar criterio" }));
  expect(screen.queryByText("Módulos", { selector: "li" })).not.toBeInTheDocument();
  next(); next();
  expect(screen.getByText(/Los módulos se quitarán al guardar/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Editar módulos" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(saveActivity).toHaveBeenCalledWith(expect.objectContaining({ criteria: [{ kind: "passFail", minimum: null }], activityTemplate: expect.objectContaining({ modules: [] }) })));
});

it("recupera los módulos del borrador si se vuelve al criterio modular", async () => {
  jest.mocked(getActivity).mockResolvedValue({ ...sample(), criteria: [{ kind: "modules", minimum: null }], activityTemplate: { schemaVersion: 1, specialProperties: sample().specialProperties, localFields: [], modules: [{ id: "m", name: "Módulo guardado", criterion: { kind: "attendance", minimum: null } }] } });
  jest.mocked(saveActivity).mockResolvedValue();
  await openEditor();
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Cambiar criterio" }));
  fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" }));
  next();
  const toggle = screen.getByRole("button", { name: "Módulo guardado Asistencia" });
  fireEvent.click(toggle);
  expect(screen.getByRole("textbox", { name: "Nombre del módulo" })).toHaveValue("Módulo guardado");
  next(); next();
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(saveActivity).toHaveBeenCalledWith(expect.objectContaining({ criteria: [{ kind: "modules", minimum: null }], activityTemplate: expect.objectContaining({ modules: [expect.objectContaining({ id: "m" })] }) })));
});

it("permite configurar módulos y campos locales de texto", async () => {
  jest.mocked(saveActivity).mockResolvedValue(); await openEditor();
  fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" }));
  next();
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  const moduleGroup = screen.getByRole("group", { name: "Módulo 1" });
  fireEvent.change(within(moduleGroup).getByRole("textbox", { name: "Nombre del módulo" }), { target: { value: "Primero" } });
  fireEvent.click(within(moduleGroup).getByRole("radio", { name: "Asistencia" }));
  next();
  fireEvent.click(screen.getByRole("button", { name: "Agregar campo de texto" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre del campo" }), { target: { value: "Notas" } });
  next(); fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(saveActivity).toHaveBeenCalledWith(expect.objectContaining({ activityTemplate: expect.objectContaining({ modules: [expect.objectContaining({ name: "Primero", criterion: { kind: "attendance", minimum: null } })], localFields: [expect.objectContaining({ name: "Notas" })] }) })));
});

it("conserva el borrador después de un conflicto al guardar", async () => {
  jest.mocked(saveActivity).mockRejectedValue(new Error("La actividad cambió. Recarga la información antes de guardar."));
  await openEditor(); attendance(); next();
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre" }), { target: { value: "nueva" } });
  next(); fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("La actividad cambió.");
  fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
  expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue("nueva");
});

it("confirma el descarte solo cuando hay cambios", async () => {
  const close = jest.fn(); await openEditor(close);
  expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
  attendance(); fireEvent.click(screen.getByRole("button", { name: "Cerrar configuración" }));
  const confirmation = screen.getByRole("alertdialog");
  expect(confirmation.tagName).toBe("DIALOG");
  expect(confirmation).toHaveAttribute("open");
  expect(confirmation).toHaveTextContent("¿Descartar los cambios?");
  fireEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
  expect(screen.getByRole("radio", { name: "Asistencia" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar configuración" }));
  fireEvent.click(screen.getByRole("button", { name: "Descartar cambios" }));
  expect(close).toHaveBeenCalledTimes(1);
});

it("pide un criterio y vuelve a anunciar el error en cada intento", async () => {
  await openEditor(); next(); const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Selecciona un criterio de aprobación");
  next(); expect(screen.getByRole("alert")).not.toBe(alert);
  expect(saveActivity).not.toHaveBeenCalled();
});

it("valida los módulos y el umbral antes de avanzar", async () => {
  await openEditor();
  fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" })); next(); next();
  expect(screen.getByRole("alert")).toHaveTextContent("Agrega al menos un módulo");
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" })); next();
  expect(screen.getByRole("alert")).toHaveTextContent("Selecciona un criterio para cada módulo");
  const moduleGroup = screen.getByRole("group", { name: "Módulo 1" });
  fireEvent.click(within(moduleGroup).getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(within(moduleGroup).getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "101" } }); next();
  expect(screen.getByRole("alert")).toHaveTextContent("criterios de los módulos");
  fireEvent.change(within(moduleGroup).getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "70" } }); next();
  expect(screen.getByRole("alert")).toHaveTextContent("nombre de cada módulo");
});

it("valida los campos locales antes de revisar", async () => {
  await openEditor(); attendance(); next();
  fireEvent.click(screen.getByRole("button", { name: "Agregar campo de texto" })); next();
  expect(screen.getByRole("alert")).toHaveTextContent("nombre de cada campo local");
  expect(saveActivity).not.toHaveBeenCalled();
});

it("mantiene independientes los criterios de dos módulos", async () => {
  await openEditor(); fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" })); next();
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  const first = screen.getByRole("group", { name: "Módulo 1" }); const second = screen.getByRole("group", { name: "Módulo 2" });
  fireEvent.click(within(first).getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(within(second).getByRole("radio", { name: "Aprobado/reprobado" }));
  expect(within(first).getByRole("radio", { name: "Asistencia" })).toBeChecked();
  expect(within(second).getByRole("radio", { name: "Aprobado/reprobado" })).toBeChecked();
  expect(within(second).queryByRole("radio", { name: "Completitud de módulos" })).not.toBeInTheDocument();
});

it("cierra sin confirmación cuando no hay cambios", async () => {
  const close = jest.fn(); await openEditor(close);
  fireEvent.click(screen.getByRole("button", { name: "Cerrar configuración" }));
  expect(close).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
});

it("rechaza notas con más de dos decimales", async () => {
  await openEditor(); fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "70.123" } }); next();
  expect(screen.getByRole("alert")).toHaveTextContent("dos decimales");
});

it("evita guardar dos veces y bloquea la edición mientras guarda", async () => {
  let finish!: () => void;
  jest.mocked(saveActivity).mockReturnValue(new Promise<void>(resolve => { finish = resolve; }));
  const saved = jest.fn(); await openEditor(jest.fn(), saved); attendance(); next(); next();
  const button = screen.getByRole("button", { name: "Guardar cambios" });
  fireEvent.click(button); fireEvent.click(button);
  expect(saveActivity).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Guardando…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Cerrar configuración" })).toBeDisabled();
  finish(); await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
});

it("permite volver al formulario con Escape desde la confirmación", async () => {
  const close = jest.fn(); await openEditor(close); attendance();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar configuración" }));
  fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { bubbles: true, cancelable: true }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Asistencia" })).toBeChecked();
  expect(close).not.toHaveBeenCalled();
});

it("valida el nombre de las propiedades locales", async () => {
  await openEditor(); attendance(); next();
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre" }), { target: { value: "   " } }); next();
  expect(screen.getByRole("alert")).toHaveTextContent("nombre de cada propiedad local");
});


it("abre un módulo incompleto y muestra errores junto a sus campos", async () => {
  jest.mocked(getActivity).mockResolvedValue({ ...sample(), criteria: [{ kind: "modules", minimum: null }], activityTemplate: { schemaVersion: 1, specialProperties: sample().specialProperties, localFields: [], modules: [{ id: "incompleto", name: "", criterion: null }] } });
  await openEditor(); next();
  const toggle = screen.getByRole("button", { name: "Módulo 1 Sin criterio" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  next();
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const moduleGroup = screen.getByRole("group", { name: "Módulo 1" });
  expect(within(moduleGroup).getByRole("textbox", { name: "Nombre del módulo" })).toHaveAttribute("aria-invalid", "true");
  expect(within(moduleGroup).getByText("Completa el nombre del módulo.")).toBeInTheDocument();
  expect(within(moduleGroup).getByText("Selecciona un criterio para este módulo.")).toBeInTheDocument();
});


it("muestra el paso de módulos solo para el criterio modular", async () => {
  jest.mocked(getActivity).mockResolvedValue({ ...sample(), criteria: [{ kind: "modules", minimum: null }], activityTemplate: { schemaVersion: 1, specialProperties: sample().specialProperties, localFields: [], modules: [{ id: "m", name: "Primero", criterion: { kind: "attendance", minimum: null } }] } });
  await openEditor();
  expect(screen.queryByRole("button", { name: "Agregar módulo" })).not.toBeInTheDocument();
  next();
  expect(screen.getByRole("heading", { name: "Módulos" })).toBeInTheDocument();
  next();
  expect(screen.getByRole("heading", { name: "Propiedades y campos" })).toBeInTheDocument();
  next();
  fireEvent.click(screen.getByRole("button", { name: "Editar módulos" }));
  expect(screen.getByRole("button", { name: "Agregar módulo" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
  expect(screen.getByRole("radio", { name: "Completitud de módulos" })).toBeChecked();
});

it.each(["Nota mínima", "Asistencia", "Aprobado/reprobado"])("omite módulos para %s", async criterion => {
  await openEditor();
  fireEvent.click(screen.getByRole("radio", { name: criterion }));
  const steps = screen.getByRole("list", { name: "Pasos de configuración" });
  expect(within(steps).getAllByRole("listitem")).toHaveLength(3);
  next();
  expect(screen.getByRole("heading", { name: "Propiedades y campos" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
  expect(screen.getByRole("radio", { name: criterion })).toBeChecked();
});

it("solicita confirmación para configuraciones antiguas no modulares que contienen módulos", async () => {
  jest.mocked(getActivity).mockResolvedValue({ ...sample(), criteria: [{ kind: "attendance", minimum: null }], activityTemplate: { schemaVersion: 1, specialProperties: sample().specialProperties, localFields: [], modules: [{ id: "m", name: "Módulo anterior", criterion: { kind: "attendance", minimum: null } }] } });
  await openEditor(); next();
  expect(screen.getByRole("alertdialog")).toHaveTextContent("Los módulos se quitarán al guardar");
  fireEvent.click(screen.getByRole("button", { name: "Cambiar criterio" }));
  expect(screen.getByRole("heading", { name: "Propiedades y campos" })).toBeInTheDocument();
});

it("conserva módulos incompletos en el borrador al fallar el guardado sin módulos", async () => {
  jest.mocked(saveActivity).mockRejectedValue(new Error("La actividad cambió."));
  await openEditor();
  fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" }));
  next(); fireEvent.click(screen.getByRole("button", { name: "Agregar módulo" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre del módulo" }), { target: { value: "Borrador" } });
  fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent.click(screen.getByRole("button", { name: "Cambiar criterio" }));
  next(); next();
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("La actividad cambió.");
  expect(saveActivity).toHaveBeenCalledWith(expect.objectContaining({ activityTemplate: expect.objectContaining({ modules: [] }) }));
  fireEvent.click(screen.getByRole("button", { name: "Editar criterio de aprobación" }));
  fireEvent.click(screen.getByRole("radio", { name: "Completitud de módulos" }));
  next();
  expect(screen.getByRole("textbox", { name: "Nombre del módulo" })).toHaveValue("Borrador");
  expect(within(screen.getByRole("group", { name: "Módulo 1" })).getByRole("radio", { name: "Asistencia" })).not.toBeChecked();
});

it("permite cancelar el cambio de criterio con Escape", async () => {
  jest.mocked(getActivity).mockResolvedValue({ ...sample(), criteria: [{ kind: "modules", minimum: null }], activityTemplate: { schemaVersion: 1, specialProperties: sample().specialProperties, localFields: [], modules: [{ id: "m", name: "Módulo", criterion: { kind: "attendance", minimum: null } }] } });
  await openEditor();
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { bubbles: true, cancelable: true }));
  expect(screen.getByRole("radio", { name: "Completitud de módulos" })).toBeChecked();
  next();
  expect(screen.getByRole("button", { name: "Módulo Asistencia" })).toBeInTheDocument();
});
