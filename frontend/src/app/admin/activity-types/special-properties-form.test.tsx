import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SpecialPropertiesForm } from "./special-properties-form";
import { lookupActivityProperty } from "./activity-types-client";

jest.mock("./activity-types-client", () => ({ lookupActivityProperty: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

it("permite vincular una propiedad numérica usando su nombre interno", async () => {
  jest.mocked(lookupActivityProperty).mockResolvedValue({ internalName: "cantidad", name: "Cantidad", propertyType: "number" });
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[]} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText("Origen de la propiedad"), { target: { value: "remote" } });
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad"), { target: { value: "cantidad" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  expect(await screen.findByText(/Número/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("¿Es requerida para la captura?"), { target: { value: "true" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  expect(onChange).toHaveBeenCalledWith([{ isLocal: false, internalName: "cantidad", isRequiredForCompletion: true }]);
});

it("agrega una propiedad local solo después de indicar su obligatoriedad", () => {
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[]} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText("Nombre de la propiedad"), { target: { value: "Observaciones" } });
  expect(screen.getByRole("button", { name: "Agregar propiedad" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("¿Es requerida para la captura?"), { target: { value: "false" } });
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
  fireEvent.change(screen.getByLabelText("Origen de la propiedad"), { target: { value: "remote" } });
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad"), { target: { value: "centro" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  expect(await screen.findByText("Sede A")).toBeInTheDocument();
  expect(screen.getByText("Sede B (oculta)")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("¿Es requerida para la captura?"), { target: { value: "true" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar propiedad" }));
  expect(onChange).toHaveBeenCalledWith([{ isLocal: false, internalName: "centro", isRequiredForCompletion: true }]);
});

it("informa fallos de búsqueda y no permite agregar metadatos no verificados", async () => {
  jest.mocked(lookupActivityProperty).mockRejectedValue(new Error("No se encontró la propiedad solicitada."));
  render(<SpecialPropertiesForm value={[]} onChange={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Origen de la propiedad"), { target: { value: "remote" } });
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad"), { target: { value: "inexistente" } });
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
  const origin = screen.getByLabelText("Origen de la propiedad");
  fireEvent.change(origin, { target: { value: "remote" } });
  fireEvent.change(screen.getByLabelText("Nombre interno de la propiedad"), { target: { value: "centro" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad especial" }));
  expect((await screen.findByText("Nombre:")).parentElement).toHaveTextContent("Centro");
  fireEvent.change(origin, { target: { value: "local" } });
  fireEvent.change(origin, { target: { value: "remote" } });
  fireEvent.change(screen.getByLabelText("¿Es requerida para la captura?"), { target: { value: "true" } });
  expect(screen.queryByText("Nombre:")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Agregar propiedad" })).toBeDisabled();
});

it("edita una propiedad local conservando su identidad", () => {
  const onChange = jest.fn();
  render(<SpecialPropertiesForm value={[{ id: "prop-1", isLocal: true, name: "Nota", propertyType: "text", isRequiredForCompletion: false }]} onChange={onChange} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre de Nota" }), { target: { value: "Observación" } });
  expect(onChange).toHaveBeenCalledWith([{ id: "prop-1", isLocal: true, name: "Observación", propertyType: "text", isRequiredForCompletion: false }]);
});
