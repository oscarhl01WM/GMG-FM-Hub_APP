import { render, screen } from "@testing-library/react";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { StudentProfile } from "./student-profile";

jest.mock("@/shared/utils/students-api/students-api", () => ({
  ...jest.requireActual("@/shared/utils/students-api/students-api"),
  getStudent: jest.fn(),
}));
jest.mock("./student-activity-assignments", () => ({
  StudentActivityAssignments: ({ studentId }: { studentId: string }) => <div>Actividades de {studentId}</div>,
}));

afterEach(() => { jest.resetAllMocks(); sessionStorage.clear(); });

it("muestra el perfil y advierte cuando el servidor confirma datos antiguos por falla", async () => {
  jest.mocked(getStudent).mockResolvedValue({
    id: "local", name: "Ejemplo", identification: null, specialty: null, coordination: null, email: null, phone: null,
    dataStatus: { hubspotOutdated: true, oldestFetchedAtUtc: "2026-12-27T00:00:00Z" },
  });
  render(<StudentProfile id="local" />);
  expect(await screen.findByRole("heading", { name: "Ejemplo" })).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent(/más de 24 horas/i);
});

it("conserva el mensaje de indisponibilidad cuando no hay perfil", async () => {
  jest.mocked(getStudent).mockRejectedValue(new Error("Información no disponible"));
  render(<StudentProfile id="local" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Información no disponible");
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
});

it("conserva la advertencia de caché y el aviso de ruta asignada en la misma ficha", async () => {
  sessionStorage.setItem("rut03:student-route-notice:local", "Informática");
  jest.mocked(getStudent).mockResolvedValue({
    id: "local", name: "Ejemplo", identification: null, specialty: null, coordination: null, email: null, phone: null,
    dataStatus: { hubspotOutdated: true, oldestFetchedAtUtc: "2026-12-27T00:00:00Z" },
  });
  render(<StudentProfile id="local" />);
  expect(await screen.findByText("Ruta Informática asignada")).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent(/más de 24 horas/i);
  expect(screen.getByText("Actividades de local")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Asignar ruta" })).toHaveAttribute("href", "/shared/students/local/assign-route");
});
