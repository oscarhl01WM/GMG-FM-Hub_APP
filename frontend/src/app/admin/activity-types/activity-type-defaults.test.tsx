import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { saveActivityTypeConfiguration } from "./activity-types-client";
import { ActivityTypeDefaults } from "./activity-type-defaults";

jest.mock("./activity-types-client", () => ({ saveActivityTypeConfiguration: jest.fn(), lookupActivityProperty: jest.fn() }));
beforeEach(() => jest.resetAllMocks());
const detail = { id: "1", name: "Curso", internalName: "curso", propertyType: "select" as const, specialProperties: [], defaultCriteria: [], version: "version" };
function next() { fireEvent.click(screen.getByRole("button", { name: "Siguiente" })); }

it("mantiene nombre y tipo de solo lectura y guarda criterio y espacios en revisión", async () => {
  const onSaved = jest.fn().mockResolvedValue(undefined);
  jest.mocked(saveActivityTypeConfiguration).mockResolvedValue();
  render(<ActivityTypeDefaults detail={detail} onSaved={onSaved} onCancel={jest.fn()} />);
  expect(screen.getAllByText("Curso").length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: "Editar nombre visible" })).not.toBeInTheDocument();
  next(); fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" }), { target: { value: "75" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" }));
  next(); next(); expect(saveActivityTypeConfiguration).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(saveActivityTypeConfiguration).toHaveBeenCalledWith("1", "version", [{ kind: "minimumGrade", minimum: 75 }], [], true, ""));
  expect(onSaved).toHaveBeenCalled();
});

it("mantiene los datos cuando el servidor informa un conflicto", async () => {
  jest.mocked(saveActivityTypeConfiguration).mockRejectedValue(new Error("El tipo cambió."));
  render(<ActivityTypeDefaults detail={detail} onSaved={jest.fn()} onCancel={jest.fn()} />);
  next(); fireEvent.click(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" })); next(); next();
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("El tipo cambió.");
  fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
  fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
  expect(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" })).toBeChecked();
});

it("muestra los cambios sin permitir personalizar propiedades vinculadas en edición", async () => {
  jest.mocked(saveActivityTypeConfiguration).mockResolvedValue();
  render(<ActivityTypeDefaults detail={{ ...detail, specialProperties: [{ id: "p", name: "Teléfono del mentor", internalName: "telefono", propertyType: "phoneNumber", isLocal: false, isRequiredForCompletion: true }] }} onSaved={jest.fn()} onCancel={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Descripción (opcional)"), { target: { value: "Actualizada" } });
  next(); next();
  expect(screen.getAllByText("Teléfono del mentor").length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: "Editar nombre de propiedad" })).not.toBeInTheDocument();
  next(); expect(screen.getByText(/Cambios:/).closest("p")).toHaveTextContent("Descripción");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(saveActivityTypeConfiguration).toHaveBeenCalledWith("1", "version", [], [
    { id: "p", isLocal: false, internalName: "telefono", isRequiredForCompletion: true },
  ], false, "Actualizada"));
});
