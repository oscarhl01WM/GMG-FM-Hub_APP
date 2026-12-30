import { act, fireEvent, render, screen } from "@testing-library/react";
import { getStudent, type StudentProfile } from "@/shared/utils/students-api/students-api";
import { rememberTrackingView, takeTrackingView } from "@/app/shared/activity-tracking/activity-tracking-view-state";
import { getActivityResult, type ActivityResultDetail } from "./activity-results-client";
import { ActivityResultScreen } from "./activity-result-screen";

jest.mock("@/shared/utils/students-api/students-api", () => ({ getStudent: jest.fn() }));
jest.mock("./activity-results-client", () => ({ ...jest.requireActual("./activity-results-client"), getActivityResult: jest.fn() }));
jest.mock("./activity-result-form", () => ({
  ActivityResultForm: ({ studentId, assignmentId }: { studentId: string; assignmentId: string }) =>
    <span>Formulario {studentId} {assignmentId}</span>,
}));

afterEach(() => { takeTrackingView(); jest.resetAllMocks(); });

function rememberUncertain() {
  rememberTrackingView({ query: { businessState: "Activo", page: 1, includeRetired: false, route: "", activityState: "",
    student: "", identification: "", activity: "", result: "", specialFields: "" }, coordination: undefined,
    uncertain: ["asignacion", "otra"] });
  jest.mocked(getStudent).mockResolvedValue({ id: "estudiante", name: "Ana", identification: null, specialty: null,
    coordination: null, email: null, phone: null });
}
function reviewedDetail(overrides: Partial<ActivityResultDetail> = {}): ActivityResultDetail {
  return { assignmentId: "asignacion", studentId: "estudiante", canEdit: true,
    hasTemporarySendProtection: false, syncStatus: "confirmed", ...overrides } as ActivityResultDetail;
}

it.each(["not_requested", "confirmed", "already_present", "failed_not_applied", "cancelled"] as const)("permite resolver explícitamente la revisión con estado %s sin volver a enviar", async syncStatus => {
  rememberUncertain();
  jest.mocked(getActivityResult).mockResolvedValue(reviewedDetail({ syncStatus }));
  render(<ActivityResultScreen studentId="estudiante" assignmentId="asignacion" returnTo="tracking" />);
  fireEvent.click(await screen.findByRole("button", { name: "Ya revisé esta actividad" }));
  expect(await screen.findByText(/podrás seleccionar esta actividad nuevamente/i)).toBeInTheDocument();
  expect(getActivityResult).toHaveBeenCalledWith("asignacion", expect.any(AbortSignal));
  expect(takeTrackingView()?.uncertain).toEqual(["otra"]);
});

it.each([
  ["pendiente", { syncStatus: "pending", hasTemporarySendProtection: true }],
  ["desconocido", { syncStatus: "unknown", hasTemporarySendProtection: true }],
  ["pendiente sin bandera de protección", { syncStatus: "pending", hasTemporarySendProtection: false }],
  ["desconocido sin bandera de protección", { syncStatus: "unknown", hasTemporarySendProtection: false }],
  ["protección sin estado", { syncStatus: "confirmed", hasTemporarySendProtection: true }],
  ["protección ausente", { hasTemporarySendProtection: undefined }],
  ["estado ausente", { syncStatus: undefined }],
  ["sin permiso", { canEdit: false }],
  ["asignación distinta", { assignmentId: "otra" }],
  ["estudiante distinto", { studentId: "otro" }],
])("mantiene el bloqueo cuando el estado es %s", async (_name, overrides) => {
  rememberUncertain();
  jest.mocked(getActivityResult).mockResolvedValue(reviewedDetail(overrides as Partial<ActivityResultDetail>));
  render(<ActivityResultScreen studentId="estudiante" assignmentId="asignacion" returnTo="tracking" />);
  fireEvent.click(await screen.findByRole("button", { name: "Ya revisé esta actividad" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/no se puede habilitar/i);
  expect(takeTrackingView()?.uncertain).toEqual(["asignacion", "otra"]);
});

it("ignora una verificación que responde después de salir de la actividad", async () => {
  rememberUncertain();
  let complete!: (detail: ActivityResultDetail) => void;
  jest.mocked(getActivityResult).mockImplementation(() => new Promise(resolve => { complete = resolve; }));
  const view = render(<ActivityResultScreen studentId="estudiante" assignmentId="asignacion" returnTo="tracking" />);
  fireEvent.click(await screen.findByRole("button", { name: "Ya revisé esta actividad" }));
  view.unmount();
  await act(async () => complete(reviewedDetail()));
  expect(takeTrackingView()?.uncertain).toEqual(["asignacion", "otra"]);
});

it("no libera una actividad incierta si falla la consulta o solo se abre la pantalla", async () => {
  rememberUncertain();
  jest.mocked(getActivityResult).mockRejectedValue(new Error("red"));
  render(<ActivityResultScreen studentId="estudiante" assignmentId="asignacion" returnTo="tracking" />);
  const button = await screen.findByRole("button", { name: "Ya revisé esta actividad" });
  expect(getActivityResult).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent(/no se pudo verificar/i);
  expect(takeTrackingView()?.uncertain).toEqual(["asignacion", "otra"]);
});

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

