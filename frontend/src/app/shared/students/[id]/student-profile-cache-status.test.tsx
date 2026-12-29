import { render, screen } from "@testing-library/react";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { StudentProfile } from "./student-profile";

jest.mock("@/shared/utils/students-api/students-api", () => ({
  ...jest.requireActual("@/shared/utils/students-api/students-api"),
  getStudent: jest.fn(),
}));

afterEach(() => jest.resetAllMocks());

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
