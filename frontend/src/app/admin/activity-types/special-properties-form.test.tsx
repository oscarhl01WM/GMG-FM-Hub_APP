import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SpecialPropertiesForm } from "./special-properties-form";
import { lookupActivityProperty } from "./activity-types-client";

jest.mock("./activity-types-client", () => ({ lookupActivityProperty: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

it("permite personalizar el nombre vinculado durante la creación", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "centro", name: "Centro", propertyType: "select" });
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[]} onChange={onChange} allowCustomName />);
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "centro" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  fireEvent.click(await screen.findByRole("button", { name: "Editar nombre de propiedad" }));
  fireEvent.change(screen.getByLabelText("Nombre visible de propiedad"), { target: { value: "Lugar" } });
  fireEvent.click(screen.getByRole("radio", { name: "Sí, es requerida" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  expect(onChange).toHaveBeenCalledWith([{ isLocal: false, internalName: "centro", customName: "Lugar", isRequiredForCompletion: true }]);
});

it("permite seleccionar teléfono como propiedad local", () => {
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[]} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText("Nombre de la propiedad"), { target: { value: "Teléfono" } });
  fireEvent.change(screen.getByLabelText("Tipo de dato"), { target: { value: "phoneNumber" } });
  fireEvent.click(screen.getByRole("radio", { name: "No, es opcional" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  expect(onChange).toHaveBeenCalledWith([{ isLocal: true, name: "Teléfono", propertyType: "phoneNumber", isRequiredForCompletion: false }]);
});

it("permite vincular una propiedad numérica usando su nombre interno", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "cantidad", name: "Cantidad", propertyType: "number" });
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[]} onChange={onChange} />);
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "cantidad" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  expect(await screen.findByText(/Número/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Sí, es requerida" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  expect(onChange).toHaveBeenCalledWith([{ isLocal: false, internalName: "cantidad", isRequiredForCompletion: true }]);
});

it("agrega una propiedad local solo después de indicar su obligatoriedad", () => {
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[]} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText("Nombre de la propiedad"), { target: { value: "Observaciones" } });
  expect(screen.getByRole("button", { name: "Agregar propiedad" })).toBeDisabled();
  fireEvent.click(screen.getByRole("radio", { name: "No, es opcional" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  expect(onChange).toHaveBeenCalledWith([{ isLocal: true, name: "Observaciones", propertyType: "text", isRequiredForCompletion: false }]);
});

it("consulta una propiedad vinculada y muestra las opciones en modo de lectura", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "centro", name: "Centro", propertyType: "select", options: [
    { value: "a", label: "Sede A", hidden: false },
    { value: "b", label: "Sede B", hidden: true },
  ] });
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[]} onChange={onChange} />);
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "centro" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  expect(await screen.findByText("Sede A")).toBeInTheDocument();
  expect(screen.getByText("Sede B (oculta)")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Sí, es requerida" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  expect(onChange).toHaveBeenCalledWith([{ isLocal: false, internalName: "centro", isRequiredForCompletion: true }]);
});

it("informa fallos de búsqueda y no permite agregar metadatos no verificados", async () => {
  jest.mocked(lookupActivityProperty).mockRejectedValue(new Error("No se encontró la propiedad solicitada."));
  render(<SpecialPropertiesForm value={[]} onChange={jest.fn()} />);
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "inexistente" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("No se encontró la propiedad solicitada."));
  expect(screen.getByRole("button", { name: "Agregar propiedad" })).toBeDisabled();
});

it("permite retirar una propiedad antes de guardar el tipo", () => {
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[{ isLocal: true, name: "Nota", propertyType: "text", isRequiredForCompletion: true }]} onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Quitar Nota" }));
  expect(onChange).toHaveBeenCalledWith([]);
});

it("descarta los metadatos remotos al cambiar de origen", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "centro", name: "Centro", propertyType: "text" });
  render(<SpecialPropertiesForm value={[]} onChange={jest.fn()} />);
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "centro" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  expect(await screen.findByText("Centro")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: /Local/ }));
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.click(screen.getByRole("radio", { name: "Sí, es requerida" }));
  expect(screen.queryByText("Centro")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Agregar propiedad" })).toBeDisabled();
});

it("edita una propiedad local conservando su identidad", () => {
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[{ id: "prop-1", isLocal: true, name: "Nota", propertyType: "text", isRequiredForCompletion: false }]} onChange={onChange} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre de Nota" }), { target: { value: "Observación" } });
  expect(onChange).toHaveBeenCalledWith([{ id: "prop-1", isLocal: true, name: "Observación", propertyType: "text", isRequiredForCompletion: false }]);
});

it("presenta las opciones de HubSpot en una sección desplegable", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "centro", name: "Centro", propertyType: "select", options: [
    { value: "a", label: "Sede A", hidden: false }, { value: "b", label: "Sede B", hidden: true },
  ] });
  render(<SpecialPropertiesForm value={[]} onChange={jest.fn()} />);
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "centro" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  const summary = await screen.findByText("Ver opciones (2)");
  const details = summary.closest("details")!;
  expect(details).not.toHaveAttribute("open");
  fireEvent.click(summary);
  expect(details).toHaveAttribute("open");
  expect(screen.getByText("Sede B (oculta)")).toBeVisible();
});

it("impide agregar dos veces la misma propiedad de HubSpot", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "centro", name: "Centro", propertyType: "text" });
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[{ isLocal: false, internalName: "CENTRO", isRequiredForCompletion: false }]} onChange={onChange} />);
  fireEvent.click(screen.getByRole("radio", { name: /HubSpot/ }));
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad en HubSpot"), { target: { value: "centro" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("ya fue agregada");
  fireEvent.click(screen.getByRole("radio", { name: "No, es opcional" }));
  expect(screen.getByRole("button", { name: "Agregar propiedad" })).toBeDisabled();
  expect(onChange).not.toHaveBeenCalled();
});

it("permite cerrar una propiedad sin terminar sin perderla accidentalmente", () => {
  render(<SpecialPropertiesForm value={[]} onChange={jest.fn()} collapsible />);
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  fireEvent.change(screen.getByLabelText("Nombre de la propiedad"), { target: { value: "Pendiente" } });
  fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
  expect(screen.getByRole("alert")).toHaveTextContent("datos sin agregar");
  fireEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
  expect(screen.getByLabelText("Nombre de la propiedad")).toHaveValue("Pendiente");
  fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
  fireEvent.click(screen.getByRole("button", { name: "Descartar propiedad" }));
  expect(screen.queryByLabelText("Nombre de la propiedad")).not.toBeInTheDocument();
  expect(screen.getByText(/Aún no has agregado propiedades/)).toBeInTheDocument();
});
