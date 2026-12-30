import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getStudents, type StudentFilters, type StudentPage } from "@/shared/utils/students-api/students-api";
import { StudentsList } from "./students-list";

jest.mock("@/shared/utils/students-api/students-api", () => ({
  ...jest.requireActual("@/shared/utils/students-api/students-api"),
  getStudents: jest.fn(),
}));

const example = {
  id: "student-1",
  name: "Nombre Apellido de prueba",
  identification: "ID de prueba",
  specialty: "Gestión de prueba",
  coordination: "Coordinadora de prueba",
  currentRoute: { status: "available" as const, name: "Ruta de prueba" },
  routeProgress: { status: "available" as const, completed: 1, total: 3, percentage: 33.33 },
  trackingStatus: "green" as const,
};
const noTextFilters: StudentFilters = { name: "", identification: "", specialty: "", trackingStatus: "" };

function result(overrides: Partial<StudentPage> = {}): StudentPage {
  return {
    items: [example],
    page: 1,
    totalPages: 1,
    total: 1,
    coordinationOptions: ["Coordinadora de prueba", "Otra coordinación"],
    selectedCoordination: null,
    ...overrides,
  };
}

afterEach(() => jest.resetAllMocks());

it("muestra nombre completo, filtros por columna y estado activo inicial", async () => {
  jest.mocked(getStudents).mockResolvedValue(result());
  render(<StudentsList />);

  expect(await screen.findByRole("link", { name: "Nombre Apellido de prueba" })).toHaveAttribute("href", "/shared/students/student-1");
  expect(screen.getByText("ID de prueba")).toBeInTheDocument();
  expect(screen.getByText("Gestión de prueba")).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Coordinadora de prueba" })).toBeInTheDocument();
  expect(screen.getByLabelText("Filtrar por nombre y apellido")).toBeInTheDocument();
  expect(screen.getByLabelText("Filtrar por cédula")).toBeInTheDocument();
  expect(screen.getByLabelText("Filtrar por especialidad")).toBeInTheDocument();
  expect(getStudents).toHaveBeenCalledWith("Activo", 1, noTextFilters, undefined, expect.any(AbortSignal));
  expect(screen.queryByRole("button", { name: /editar/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /asignar rutas|asignar estudiantes/i })).not.toBeInTheDocument();
});

it("mantiene el estado separado y la coordinación seleccionada al cambiar de página", async () => {
  jest.mocked(getStudents).mockResolvedValue(result({ selectedCoordination: "Coordinadora de prueba", totalPages: 2 }));
  render(<StudentsList />);

  expect(await screen.findByLabelText("Filtrar por coordinación")).toHaveValue("Coordinadora de prueba");
  expect(within(screen.getByLabelText("Filtrar por coordinación")).queryByRole("option", { name: "Todas" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Estado del negocio"), { target: { value: "Egresado" } });

  await waitFor(() => expect(getStudents).toHaveBeenCalledWith("Egresado", 1, noTextFilters, undefined, expect.any(AbortSignal)));
  fireEvent.change(await screen.findByLabelText("Filtrar por coordinación"), { target: { value: "Otra coordinación" } });
  await waitFor(() => expect(getStudents).toHaveBeenCalledWith("Egresado", 1, noTextFilters, "Otra coordinación", expect.any(AbortSignal)));
  fireEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
  await waitFor(() => expect(getStudents).toHaveBeenCalledWith("Egresado", 2, noTextFilters, "Otra coordinación", expect.any(AbortSignal)));
});

it("permite elegir otra coordinación y volver a todas cuando no hay filtro inicial", async () => {
  jest.mocked(getStudents).mockResolvedValue(result({ items: [], totalPages: 0, total: 0 }));
  render(<StudentsList />);

  const filter = await screen.findByLabelText("Filtrar por coordinación");
  expect(screen.getByText("No hay estudiantes para los filtros seleccionados.")).toBeInTheDocument();
  expect(within(filter).getByRole("option", { name: "Todas" })).toBeInTheDocument();
  fireEvent.change(filter, { target: { value: "Otra coordinación" } });
  await waitFor(() => expect(getStudents).toHaveBeenCalledWith("Activo", 1, noTextFilters, "Otra coordinación", expect.any(AbortSignal)));
  fireEvent.change(await screen.findByLabelText("Filtrar por coordinación"), { target: { value: "" } });
  await waitFor(() => expect(getStudents).toHaveBeenLastCalledWith("Activo", 1, noTextFilters, "", expect.any(AbortSignal)));
});

it("filtra por columna y reinicia la página sin perder el valor", async () => {
  jest.mocked(getStudents).mockResolvedValue(result({ totalPages: 2 }));
  render(<StudentsList />);

  fireEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
  await waitFor(() => expect(getStudents).toHaveBeenCalledWith("Activo", 2, noTextFilters, undefined, expect.any(AbortSignal)));
  fireEvent.change(await screen.findByLabelText("Filtrar por nombre y apellido"), { target: { value: "Apellido" } });

  await waitFor(() => expect(getStudents).toHaveBeenCalledWith(
    "Activo", 1, { ...noTextFilters, name: "Apellido" }, undefined, expect.any(AbortSignal),
  ));
  expect(screen.getByLabelText("Filtrar por nombre y apellido")).toHaveValue("Apellido");
});

it("limpia todos los filtros y restaura valores iniciales", async () => {
  jest.mocked(getStudents).mockResolvedValue(result({ selectedCoordination: null, totalPages: 2 }));
  render(<StudentsList />);

  fireEvent.change(await screen.findByLabelText("Filtrar por cédula"), { target: { value: "ID de prueba" } });
  await waitFor(() => expect(getStudents).toHaveBeenCalledWith(
    "Activo", 1, { ...noTextFilters, identification: "ID de prueba" }, undefined, expect.any(AbortSignal),
  ));
  fireEvent.change(screen.getByLabelText("Estado del negocio"), { target: { value: "Egresado" } });
  await waitFor(() => expect(getStudents).toHaveBeenCalledWith(
    "Egresado", 1, { ...noTextFilters, identification: "ID de prueba" }, undefined, expect.any(AbortSignal),
  ));
  fireEvent.change(await screen.findByLabelText("Filtrar por coordinación"), { target: { value: "Otra coordinación" } });
  await waitFor(() => expect(getStudents).toHaveBeenCalledWith(
    "Egresado", 1, { ...noTextFilters, identification: "ID de prueba" }, "Otra coordinación", expect.any(AbortSignal),
  ));

  fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));

  await waitFor(() => expect(getStudents).toHaveBeenCalledWith("Activo", 1, noTextFilters, undefined, expect.any(AbortSignal)));
  expect(screen.getByLabelText("Estado del negocio")).toHaveValue("Activo");
  expect(screen.getByLabelText("Filtrar por cédula")).toHaveValue("");
});

it("muestra campos ausentes y permite reintentar un error de consulta", async () => {
  jest.mocked(getStudents).mockRejectedValueOnce(new Error("Consulta no disponible"))
    .mockResolvedValueOnce(result({ items: [{ ...example, identification: null }] }));
  render(<StudentsList />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Consulta no disponible");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("No disponible")).toBeInTheDocument();
});

it("cancela la consulta pendiente al desmontar sin mostrar advertencia", () => {
  jest.mocked(getStudents).mockImplementation(() => new Promise(() => {}));
  const { unmount } = render(<StudentsList />);
  expect(screen.getByRole("status")).toHaveTextContent("Cargando estudiantes");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  const signal = jest.mocked(getStudents).mock.calls[0][4];
  expect(signal?.aborted).toBe(false);
  unmount();
  expect(signal?.aborted).toBe(true);
});
