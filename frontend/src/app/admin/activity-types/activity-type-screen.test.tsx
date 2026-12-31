import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { getActivityType, saveActivityTypeConfiguration } from "./activity-types-client";
import { ActivityTypeScreen } from "./activity-type-screen";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("./activity-types-client", () => ({ getActivityType: jest.fn(), saveActivityTypeConfiguration: jest.fn(), lookupActivityProperty: jest.fn() }));

const detail = {
  id: "1", name: "Curso", internalName: "curso", propertyType: "text" as const, version: "version",
  defaultCriteria: [{ kind: "minimumGrade" as const, minimum: 70 }], isPlaceholder: true,
  specialProperties: [{ id: "p", name: "Nota", propertyType: "text" as const, isLocal: true, isRequiredForCompletion: true }],
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getActivityType).mockResolvedValue(detail);
});

it("muestra el detalle y solo permite volver al catálogo", async () => {
  render(<ActivityTypeScreen id="1" mode="detail" />);
  expect(await screen.findByRole("heading", { name: "Curso" })).toBeInTheDocument();
  expect(screen.getByText("Nota mínima: 70")).toBeInTheDocument();
  expect(screen.getByText("Permitidos")).toBeInTheDocument();
  expect(screen.getByText(/Nota · Local · Texto · Requerida para captura/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Guardar cambios" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Editar tipo de actividad" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Volver a tipos de actividad" })).toHaveAttribute("href", "/admin/activity-types");
});

it("muestra el formulario en edición y vuelve al detalle al guardar", async () => {
  jest.mocked(saveActivityTypeConfiguration).mockResolvedValue();
  render(<ActivityTypeScreen id="1" mode="edit" />);
  expect(await screen.findByRole("dialog", { name: "Editar tipo de actividad" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/activity-types/1"));
  expect(saveActivityTypeConfiguration).toHaveBeenCalledWith("1", "version", [{ kind: "minimumGrade", minimum: 70 }], [
    { id: "p", isLocal: true, name: "Nota", propertyType: "text", isRequiredForCompletion: true },
  ], true, "");
});

it("conserva el formulario al fallar el guardado", async () => {
  jest.mocked(saveActivityTypeConfiguration).mockRejectedValue(new Error("El tipo cambió."));
  render(<ActivityTypeScreen id="1" mode="edit" />);
  await screen.findByRole("dialog", { name: "Editar tipo de actividad" });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  const checkbox = screen.getByRole("checkbox", { name: "Permitir espacios reservados en rutas" });
  fireEvent.click(checkbox);
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("El tipo cambió.");
  expect(checkbox).not.toBeChecked();
  expect(push).not.toHaveBeenCalled();
});

it("presenta el error de consulta y permite volver al catálogo", async () => {
  jest.mocked(getActivityType).mockRejectedValue(new Error("No se encontró el tipo solicitado."));
  render(<ActivityTypeScreen id="inexistente" mode="detail" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No se encontró el tipo solicitado.");
  expect(screen.getByRole("link", { name: "Volver a tipos de actividad" })).toHaveAttribute("href", "/admin/activity-types");
});

it("no muestra los datos de otro tipo mientras carga un identificador distinto", async () => {
  jest.mocked(getActivityType).mockImplementation(id => id === "1" ? Promise.resolve(detail) : new Promise(() => {}));
  const { rerender } = render(<ActivityTypeScreen id="1" mode="detail" />);
  expect(await screen.findByRole("heading", { name: "Curso" })).toBeInTheDocument();
  rerender(<ActivityTypeScreen id="2" mode="detail" />);
  expect(screen.getByRole("status")).toHaveTextContent("Cargando tipo de actividad");
  expect(screen.queryByRole("heading", { name: "Curso" })).not.toBeInTheDocument();
});


it("cancela la edición y vuelve al catálogo sin guardar", async () => {
  render(<ActivityTypeScreen id="1" mode="edit" />);
  fireEvent.click(await screen.findByRole("button", { name: "Cerrar diálogo" }));
  expect(push).toHaveBeenCalledWith("/admin/activity-types");
  expect(saveActivityTypeConfiguration).not.toHaveBeenCalled();
});

it("permite cancelar y no permite guardar si falta la versión", async () => {
  jest.mocked(getActivityType).mockResolvedValue({ ...detail, version: undefined });
  render(<ActivityTypeScreen id="1" mode="edit" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("falta su versión");
  expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
  expect(push).toHaveBeenCalledWith("/admin/activity-types");
});
