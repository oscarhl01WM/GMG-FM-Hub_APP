import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getActivity, saveActivity } from "./activities-client";
import { ActivityEditor } from "./activity-editor";

jest.mock("./activities-client", () => ({ getActivity: jest.fn(), saveActivity: jest.fn() }));
const sample = () => ({
  id: "1", name: "Curso", typeName: "Formación", version: "AAAAAAAAAAE=", companyInternalName: "company", criteria: [],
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
  fireEvent.click(within(remote).getByRole("checkbox", { name: "Requerida para completar" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "80" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre interno de Compañía" }), { target: { value: "otra_empresa" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  expect(jest.mocked(saveActivity).mock.calls[0][0]).toMatchObject({
    companyInternalName: "otra_empresa",
    criteria: [{ kind: "minimumGrade", minimum: 80 }],
    specialProperties: [{ name: "Detalle" }, { name: "País", internalName: "pais", isRequiredForCompletion: false }],
  });
});

it("conserva los cambios del formulario si ocurre un conflicto", async () => {
  jest.mocked(saveActivity).mockRejectedValue(new Error("La actividad cambió. Recarga la información antes de guardar."));
  render(<ActivityEditor id="1" onClose={jest.fn()} onSaved={jest.fn()} />);
  await screen.findByRole("group", { name: "Observación" });
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre interno de Compañía" }), { target: { value: "nueva" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("La actividad cambió.");
  expect(screen.getByRole("textbox", { name: "Nombre interno de Compañía" })).toHaveValue("nueva");
});
