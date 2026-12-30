import { act, render, screen } from "@testing-library/react";
import { getStudent, type StudentProfile } from "@/shared/utils/students-api/students-api";
import { ActivityResultScreen } from "./activity-result-screen";

jest.mock("@/shared/utils/students-api/students-api", () => ({ getStudent: jest.fn() }));
jest.mock("./activity-result-form", () => ({
  ActivityResultForm: ({ studentId, assignmentId }: { studentId: string; assignmentId: string }) =>
    <span>Formulario {studentId} {assignmentId}</span>,
}));

afterEach(() => jest.resetAllMocks());

it("muestra el nombre autorizado y permite cerrar hacia la ficha", async () => {
  jest.mocked(getStudent).mockResolvedValue({ id: "estudiante 1", name: "Ana Ejemplo", identification: null,
    specialty: null, coordination: null, email: null, phone: null });
  render(<ActivityResultScreen studentId="estudiante 1" assignmentId="asignacion-1" />);
  expect(screen.getByRole("heading", { name: "Seguimiento de actividad" })).toBeInTheDocument();
  expect(screen.getByText("Formulario estudiante 1 asignacion-1")).toBeInTheDocument();
  expect(await screen.findByText("Estudiante: Ana Ejemplo")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Cerrar y volver" })).toHaveAttribute("href", "/shared/students/estudiante%201");
});

it("vuelve a seguimiento de actividades cuando se abrió desde la tabla", async () => {
  jest.mocked(getStudent).mockResolvedValue({ id: "estudiante", name: "Luis Ejemplo", identification: null,
    specialty: null, coordination: null, email: null, phone: null });
  render(<ActivityResultScreen studentId="estudiante" assignmentId="asignacion" returnTo="tracking" />);
  expect(await screen.findByText("Estudiante: Luis Ejemplo")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Cerrar y volver" })).toHaveAttribute("href", "/shared/activity-tracking");
});

it("no muestra el nombre de otro estudiante y conserva el formulario ante un fallo de perfil", async () => {
  jest.mocked(getStudent).mockResolvedValue({ id: "otro", name: "Nombre ajeno", identification: null,
    specialty: null, coordination: null, email: null, phone: null });
  const { rerender } = render(<ActivityResultScreen studentId="estudiante" assignmentId="asignacion" />);
  expect(await screen.findByText("Estudiante: No disponible")).toBeInTheDocument();
  expect(screen.queryByText(/Nombre ajeno/)).not.toBeInTheDocument();
  jest.mocked(getStudent).mockRejectedValue(new Error("No disponible"));
  rerender(<ActivityResultScreen studentId="segundo" assignmentId="asignacion" />);
  expect(await screen.findByText("Estudiante: No disponible")).toBeInTheDocument();
  expect(screen.getByText("Formulario segundo asignacion")).toBeInTheDocument();
});

it("ignora respuestas anteriores cuando cambia el estudiante", async () => {
  let resolveFirst: (profile: StudentProfile) => void = () => {};
  const first = new Promise<StudentProfile>(resolve => { resolveFirst = resolve; });
  const profile = (id: string, name: string): StudentProfile => ({ id, name, identification: null, specialty: null,
    coordination: null, email: null, phone: null });
  jest.mocked(getStudent).mockImplementation(id => id === "uno" ? first : Promise.resolve(profile("dos", "Nombre dos")));
  const { rerender } = render(<ActivityResultScreen studentId="uno" assignmentId="a" />);
  rerender(<ActivityResultScreen studentId="dos" assignmentId="b" />);
  expect(await screen.findByText("Estudiante: Nombre dos")).toBeInTheDocument();
  await act(async () => { resolveFirst(profile("uno", "Nombre anterior")); await first; });
  expect(screen.getByText("Estudiante: Nombre dos")).toBeInTheDocument();
  expect(screen.queryByText(/Nombre anterior/)).not.toBeInTheDocument();
});

it("advierte cuando el nombre procede de una caché desactualizada", async () => {
  jest.mocked(getStudent).mockResolvedValue({ id: "estudiante", name: "Ana", identification: null, specialty: null,
    coordination: null, email: null, phone: null, dataStatus: { hubspotOutdated: true, oldestFetchedAtUtc: null } });
  render(<ActivityResultScreen studentId="estudiante" assignmentId="a" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("más de 24 horas");
});

