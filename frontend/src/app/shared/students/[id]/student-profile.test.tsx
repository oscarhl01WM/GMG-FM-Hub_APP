import { fireEvent, render, screen } from "@testing-library/react";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { StudentProfile } from "./student-profile";

jest.mock("@/shared/utils/students-api/students-api", () => ({
  ...jest.requireActual("@/shared/utils/students-api/students-api"),
  getStudent: jest.fn(),
}));
afterEach(() => { jest.resetAllMocks(); sessionStorage.clear(); });

it("muestra y permite cerrar el aviso de ruta asignada para este estudiante", async () => {
  sessionStorage.setItem("rut03:student-route-notice:student-1", "Test 2");
  jest.mocked(getStudent).mockResolvedValue({ id: "student-1", name: "Estudiante de prueba", identification: null,
    specialty: null, coordination: null, email: null, phone: null });
  render(<StudentProfile id="student-1" />);
  const notice = await screen.findByText("Ruta Test 2 asignada");
  expect(notice.closest("[role=status]")).toBeInTheDocument();
  expect(sessionStorage.getItem("rut03:student-route-notice:student-1")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
  expect(screen.queryByText("Ruta Test 2 asignada")).not.toBeInTheDocument();
});

it("mantiene el estado de carga sin advertencia mientras espera la ficha", () => {
  jest.mocked(getStudent).mockImplementation(() => new Promise(() => {}));
  render(<StudentProfile id="student-1" />);
  expect(screen.getByRole("status")).toHaveTextContent("Cargando ficha");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("oculta la ficha anterior al cambiar de estudiante mientras carga la nueva", async () => {
  jest.mocked(getStudent).mockResolvedValueOnce({ id: "student-1", name: "Persona anterior", identification: null,
    specialty: null, coordination: null, email: null, phone: null }).mockImplementationOnce(() => new Promise(() => {}));
  const view = render(<StudentProfile id="student-1" />);
  expect(await screen.findByRole("heading", { name: "Persona anterior" })).toBeInTheDocument();
  view.rerender(<StudentProfile id="student-2" />);
  expect(screen.queryByRole("heading", { name: "Persona anterior" })).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Cargando ficha");
});

it("no muestra el aviso de la ruta de otro estudiante mientras carga su ficha", async () => {
  sessionStorage.setItem("rut03:student-route-notice:student-1", "Informática");
  jest.mocked(getStudent).mockResolvedValueOnce({ id: "student-1", name: "Persona anterior", identification: null,
    specialty: null, coordination: null, email: null, phone: null }).mockImplementationOnce(() => new Promise(() => {}));
  const view = render(<StudentProfile id="student-1" />);
  expect(await screen.findByText("Ruta Informática asignada")).toBeInTheDocument();
  view.rerender(<StudentProfile id="student-2" />);
  expect(screen.queryByText("Ruta Informática asignada")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Cargando ficha");
});

it("presenta la ficha de solo lectura y sus campos de contacto", async () => {
  jest.mocked(getStudent).mockResolvedValue({ id: "student-1", name: "Nombre Apellido de prueba", identification: null,
    specialty: "Gestión de prueba", coordination: "Coordinadora de prueba", email: "persona@example.test", phone: "8000" });
  render(<StudentProfile id="student-1" />);
  expect(await screen.findByRole("heading", { level: 1, name: "Nombre Apellido de prueba" })).toBeInTheDocument();
  expect(screen.getByText("No disponible")).toBeInTheDocument();
  expect(screen.getByText("Gestión de prueba")).toBeInTheDocument();
  expect(screen.getByText("Coordinadora de prueba")).toBeInTheDocument();
  expect(screen.getByText("Coordinación").closest("div")).toContainElement(screen.getByText("Coordinadora de prueba"));
  expect(screen.getByText("Correo")).toBeInTheDocument();
  expect(screen.getByText("persona@example.test")).toBeInTheDocument();
  expect(screen.getByText("Teléfono")).toBeInTheDocument();
  expect(screen.getByText("8000")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Asignar ruta" })).toHaveAttribute("href", "/shared/students/student-1/assign-route");
  expect(screen.queryByRole("button", { name: /editar/i })).not.toBeInTheDocument();
  expect(screen.queryByText(/Datos de HubSpot · solo lectura/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Consulta de contacto en HubSpot · solo lectura/i)).not.toBeInTheDocument();
});

it("muestra errores y permite reintentar", async () => {
  jest.mocked(getStudent).mockRejectedValueOnce(new Error("No disponible"))
    .mockResolvedValueOnce({ id: "student-1", name: "Nombre recuperado", identification: null, specialty: null,
      coordination: null, email: null, phone: null });
  render(<StudentProfile id="student-1" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No disponible");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Nombre recuperado")).toBeInTheDocument();
});

