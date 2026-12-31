import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ActivityTypeForm } from "./activity-type-form";
import { createActivityType, lookupActivityProperty } from "./activity-types-client";

jest.mock("./activity-types-client", () => ({ createActivityType: jest.fn(), lookupActivityProperty: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

async function findProperty() {
  fireEvent.change(screen.getByLabelText("Nombre interno de HubSpot"), { target: { value: "programa" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad" }));
  await screen.findByRole("button", { name: "Editar nombre visible" });
}
function next() { fireEvent.click(screen.getByRole("button", { name: "Siguiente" })); }

it("permite personalizar nombre y descripción y guarda solo desde revisión", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "programa", name: "Programa", propertyType: "text" });
  jest.mocked(createActivityType).mockResolvedValue({ id: "tipo", internalName: "programa", name: "Nuevo", propertyType: "text", specialProperties: [] });
  const onCreated = jest.fn(); render(<ActivityTypeForm onCreated={onCreated} />);
  await findProperty();
  fireEvent.click(screen.getByRole("button", { name: "Editar nombre visible" }));
  fireEvent.change(screen.getByLabelText("Nombre visible"), { target: { value: "Nuevo" } });
  fireEvent.change(screen.getByLabelText("Descripción (opcional)"), { target: { value: "Una descripción" } });
  next(); expect(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" })).not.toBeChecked();
  next(); next();
  expect(screen.getByText("Nuevo")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Editar información" }));
  expect(screen.getByLabelText("Nombre visible")).toHaveValue("Nuevo");
  next(); next(); next();
  expect(createActivityType).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Crear tipo" }));
  await waitFor(() => expect(createActivityType).toHaveBeenCalledWith({ internalName: "programa", customName: "Nuevo", description: "Una descripción", specialProperties: [], defaultCriterion: null, isPlaceholder: false }));
  expect(onCreated).toHaveBeenCalled();
});

it("bloquea avanzar sin propiedad verificada o nombre válido y conserva errores de búsqueda", async () => {
  jest.mocked(lookupActivityProperty).mockRejectedValueOnce(new Error("No se encontró la propiedad solicitada.")).mockResolvedValue({ internalName: "programa", name: "Programa", propertyType: "select" });
  render(<ActivityTypeForm />);
  next(); expect(screen.getByRole("alert")).toHaveTextContent("Busca y selecciona");
  fireEvent.change(screen.getByLabelText("Nombre interno de HubSpot"), { target: { value: "programa" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No se encontró");
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad" }));
  fireEvent.click(await screen.findByRole("button", { name: "Editar nombre visible" }));
  fireEvent.change(screen.getByLabelText("Nombre visible"), { target: { value: " " } });
  next(); expect(screen.getByRole("alert")).toHaveTextContent("nombre visible");
  fireEvent.change(screen.getByLabelText("Nombre interno de HubSpot"), { target: { value: "otro" } });
  next(); expect(screen.getByRole("alert")).toHaveTextContent("Busca y selecciona");
});

it("conserva datos al retroceder, valida la nota y permite agregar una propiedad", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "programa", name: "Programa", propertyType: "text" });
  jest.mocked(createActivityType).mockResolvedValue({ id: "1", internalName: "programa", name: "Programa", propertyType: "text", specialProperties: [] });
  render(<ActivityTypeForm />); await findProperty(); next();
  fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "101" } });
  next(); expect(screen.getByRole("alert")).toHaveTextContent("nota entre 0 y 100");
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "75" } });
  next(); fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  fireEvent.change(screen.getByLabelText("Nombre de la propiedad"), { target: { value: "Observación" } });
  fireEvent.click(screen.getByRole("radio", { name: "No, es opcional" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
  expect(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" })).toHaveValue(75);
  next(); next(); fireEvent.click(screen.getByRole("button", { name: "Crear tipo" }));
  await waitFor(() => expect(createActivityType).toHaveBeenCalledWith(expect.objectContaining({ defaultCriterion: { kind: "minimumGrade", minimum: 75 }, specialProperties: [
    { isLocal: true, name: "Observación", propertyType: "text", isRequiredForCompletion: false },
  ] })));
});

it("advierte sobre una propiedad sin agregar y permite conservarla o descartarla", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "programa", name: "Programa", propertyType: "text" });
  render(<ActivityTypeForm />); await findProperty(); next(); next();
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  fireEvent.change(screen.getByLabelText("Nombre de la propiedad"), { target: { value: "Sin terminar" } });
  next(); expect(screen.getByRole("alertdialog")).toHaveTextContent("propiedad sin agregar");
  fireEvent.click(screen.getByRole("button", { name: "Volver a la propiedad" }));
  expect(screen.getByLabelText("Nombre de la propiedad")).toHaveValue("Sin terminar");
  next(); fireEvent.click(screen.getByRole("button", { name: "Descartar y continuar" }));
  expect(screen.getByRole("button", { name: "Crear tipo" })).toBeInTheDocument();
});

it("mantiene los datos y muestra el conflicto al guardar", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "programa", name: "Programa", propertyType: "text" });
  jest.mocked(createActivityType).mockRejectedValue(new Error("El tipo o alguna propiedad ya está en uso."));
  render(<ActivityTypeForm />); await findProperty(); next(); next(); next();
  fireEvent.click(screen.getByRole("button", { name: "Crear tipo" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("ya está en uso");
  expect(within(screen.getByRole("dialog")).getAllByText("Programa").length).toBeGreaterThan(0);
});

it("pide confirmar antes de descartar datos y permite continuar editando", () => {
  const onCancel = jest.fn(); render(<ActivityTypeForm onCancel={onCancel} />);
  fireEvent.change(screen.getByLabelText("Nombre interno de HubSpot"), { target: { value: "borrador" } });
  fireEvent(screen.getByRole("dialog"), new Event("cancel", { bubbles: false, cancelable: true }));
  expect(screen.getByRole("alertdialog")).toHaveTextContent("Descartar los cambios");
  fireEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
  expect(screen.getByLabelText("Nombre interno de HubSpot")).toHaveValue("borrador");
  fireEvent.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
  fireEvent.click(screen.getByRole("button", { name: "Descartar cambios" }));
  expect(onCancel).toHaveBeenCalledTimes(1);
});

it("presenta y guarda una propiedad de HubSpot con su etiqueta personalizada", async () => {
  jest.mocked(lookupActivityProperty).mockImplementation(async name => name === "programa"
    ? { internalName: name, name: "Programa", propertyType: "text" }
    : { internalName: name, name: "Teléfono", propertyType: "phoneNumber" });
  jest.mocked(createActivityType).mockResolvedValue({ id: "1", internalName: "programa", name: "Programa", propertyType: "text", specialProperties: [] });
  render(<ActivityTypeForm />); await findProperty(); next(); next();
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "telefono" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  fireEvent.click(await screen.findByRole("button", { name: "Editar nombre de propiedad" }));
  fireEvent.change(screen.getByLabelText("Nombre visible de propiedad"), { target: { value: "Teléfono del mentor" } });
  fireEvent.click(screen.getByRole("radio", { name: "Sí, es requerida" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" })); next();
  expect(screen.getByText(/Vinculada a HubSpot · Teléfono · Requerida/)).toHaveTextContent("Teléfono del mentor");
  fireEvent.click(screen.getByRole("button", { name: "Crear tipo" }));
  await waitFor(() => expect(createActivityType).toHaveBeenCalledWith(expect.objectContaining({ specialProperties: [
    { isLocal: false, internalName: "telefono", customName: "Teléfono del mentor", isRequiredForCompletion: true },
  ] })));
});
