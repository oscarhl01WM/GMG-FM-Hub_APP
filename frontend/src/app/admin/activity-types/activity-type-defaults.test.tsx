import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { saveActivityTypeDefaults } from "./activity-types-client";
import { ActivityTypeDefaults } from "./activity-type-defaults";

jest.mock("./activity-types-client", () => ({ saveActivityTypeDefaults: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

it("guarda criterios y Compañía para actividades nuevas", async () => {
  const onSaved = jest.fn().mockResolvedValue(undefined);
  jest.mocked(saveActivityTypeDefaults).mockResolvedValue();
  render(<ActivityTypeDefaults detail={{
    id: "1", name: "Curso", internalName: "curso", propertyType: "select",
    specialProperties: [], defaultCriteria: [], defaultCompanyInternalName: null, version: "version",
  }} onSaved={onSaved} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "75" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Asistencia" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre interno de Compañía" }), { target: { value: "empresa" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar predeterminados" }));
  await waitFor(() => expect(saveActivityTypeDefaults).toHaveBeenCalledWith("1", "version",
    [{ kind: "minimumGrade", minimum: 75 }, { kind: "attendance", minimum: null }], "empresa"));
  expect(await screen.findByRole("status")).toHaveTextContent("Valores predeterminados guardados.");
});

it("mantiene los datos cuando el servidor informa un conflicto", async () => {
  jest.mocked(saveActivityTypeDefaults).mockRejectedValue(new Error("El tipo cambió."));
  render(<ActivityTypeDefaults detail={{
    id: "1", name: "Curso", internalName: "curso", propertyType: "select",
    specialProperties: [], defaultCriteria: [], defaultCompanyInternalName: null, version: "version",
  }} onSaved={jest.fn()} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Nombre interno de Compañía" }), { target: { value: "empresa" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar predeterminados" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("El tipo cambió.");
  expect(screen.getByRole("textbox", { name: "Nombre interno de Compañía" })).toHaveValue("empresa");
});
