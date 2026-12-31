import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ActivityTypesPage } from "./activity-types-page";
import { createActivityType, getActivityType, listActivityTypes, lookupActivityProperty } from "./activity-types-client";

jest.mock("./activity-types-client", () => ({
  createActivityType: jest.fn(), lookupActivityProperty: jest.fn(), listActivityTypes: jest.fn(), getActivityType: jest.fn(),
}));
beforeEach(() => jest.resetAllMocks());

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  } });
});

it("muestra el estado vacío y abre y cierra el diálogo de creación", async () => {
  jest.mocked(listActivityTypes).mockResolvedValue([]);
  render(<ActivityTypesPage />);
  expect(await screen.findByText("Aún no hay tipos de actividad.")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  const add = screen.getByRole("button", { name: "Agregar tipo de actividad" });
  fireEvent.click(add);
  expect(screen.getByRole("dialog", { name: "Crear tipo de actividad" })).toBeInTheDocument();
  expect(screen.getByLabelText("Nombre interno de HubSpot")).toHaveFocus();
  fireEvent.change(screen.getByLabelText("Nombre interno de HubSpot"), { target: { value: "borrador" } });
  fireEvent.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
  fireEvent.click(screen.getByRole("button", { name: "Descartar cambios" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await waitFor(() => expect(add).toHaveFocus());
  fireEvent.click(add);
  expect(screen.getByLabelText("Nombre interno de HubSpot")).toHaveValue("");
});

it("ofrece acciones separadas para ver y editar cada tipo", async () => {
  jest.mocked(listActivityTypes).mockResolvedValue([{ id: "1", name: "Curso", internalName: "curso", propertyType: "text" }]);
  render(<ActivityTypesPage />);
  const view = await screen.findByRole("link", { name: "Ver Curso" });
  const edit = screen.getByRole("button", { name: "Editar Curso" });
  expect(view).toHaveTextContent("Ver");
  expect(view).toHaveAttribute("href", "/admin/activity-types/1");
  expect(edit).toHaveTextContent("Editar");
  jest.mocked(getActivityType).mockResolvedValue({ id: "1", name: "Curso", internalName: "curso", propertyType: "text", specialProperties: [], version: "v1" });
  fireEvent.click(edit);
  expect(await screen.findByRole("dialog", { name: "Editar tipo de actividad" })).toBeInTheDocument();
});

it("cierra el diálogo y actualiza el catálogo después de crear", async () => {
  jest.mocked(listActivityTypes).mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: "1", name: "Curso", internalName: "curso", propertyType: "text" }]);
  jest.mocked(lookupActivityProperty).mockResolvedValue({ name: "Curso", internalName: "curso", propertyType: "text" });
  jest.mocked(createActivityType).mockResolvedValue({ id: "1", name: "Curso", internalName: "curso", propertyType: "text", specialProperties: [] });
  render(<ActivityTypesPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Agregar tipo de actividad" }));
  fireEvent.change(screen.getByLabelText("Nombre interno de HubSpot"), { target: { value: "curso" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar propiedad" }));
  await screen.findByRole("button", { name: "Editar nombre visible" });
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  fireEvent.click(screen.getByRole("button", { name: "Crear tipo" }));
  expect(await screen.findByRole("link", { name: "Ver Curso" })).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Tipo de actividad creado correctamente");
});

it("no muestra el formulario si falla la autorización", async () => {
  jest.mocked(listActivityTypes).mockRejectedValue(new Error("Inicia sesión con una cuenta Super admin."));
  render(<ActivityTypesPage />);
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Super admin"));
  expect(screen.queryByRole("heading", { name: "Crear tipo de actividad" })).not.toBeInTheDocument();
});
