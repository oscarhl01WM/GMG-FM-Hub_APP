import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { saveActivityTypeConfiguration } from "./activity-types-client";
import { ActivityTypeDefaults } from "./activity-type-defaults";

jest.mock("./activity-types-client", () => ({ saveActivityTypeConfiguration: jest.fn(), lookupActivityProperty: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

it("guarda el criterio y el indicador de espacios reservados", async () => {
  const onSaved = jest.fn().mockResolvedValue(undefined);
  jest.mocked(saveActivityTypeConfiguration).mockResolvedValue();
  render(<ActivityTypeDefaults detail={{ id: "1", name: "Curso", internalName: "curso", propertyType: "select",
    specialProperties: [], defaultCriteria: [], version: "version" }} onSaved={onSaved} onCancel={jest.fn()} />);
  expect(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" })).not.toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "75" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(saveActivityTypeConfiguration).toHaveBeenCalledWith("1", "version",
    [{ kind: "minimumGrade", minimum: 75 }], [], true));
});

it("mantiene los datos cuando el servidor informa un conflicto", async () => {
  jest.mocked(saveActivityTypeConfiguration).mockRejectedValue(new Error("El tipo cambió."));
  render(<ActivityTypeDefaults detail={{ id: "1", name: "Curso", internalName: "curso", propertyType: "select",
    specialProperties: [], defaultCriteria: [], version: "version" }} onSaved={jest.fn()} onCancel={jest.fn()} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("El tipo cambió.");
  expect(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" })).toBeChecked();
});
