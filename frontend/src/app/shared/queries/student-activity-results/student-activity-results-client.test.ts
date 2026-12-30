import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudentActivityResults, ResultReferenceError } from "./student-activity-results-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));

afterEach(() => { jest.resetAllMocks(); jest.useRealTimers(); });

it("envía filtros y paginación al contrato de consulta", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 200, ok: true, json: async () => ({ items: [] }) } as Response);
  await getStudentActivityResults(1, 25, new AbortController().signal,
    { businessState: "Activo", period: "2024", route: "", coordination: "all", activity: "curso" });
  const url = String(jest.mocked(apiRequest).mock.calls[0][0]);
  expect(url).toContain("/api/v1/reports/student-activity-results?");
  expect(url).toContain("period=2024");
  expect(url).toContain("activity=curso");
});

it("rechaza el acceso sin sesión", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 401 } as Response);
  await expect(getStudentActivityResults(1, 25, new AbortController().signal)).rejects.toThrow(/sesión/i);
});


it("espera la carga y luego recibe resultados", async () => {
  jest.useFakeTimers();
  jest.mocked(apiRequest).mockResolvedValueOnce({ status: 202, headers: { get: () => "0" } } as unknown as Response)
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ items: [] }) } as Response);
  const result = getStudentActivityResults(1, 25, new AbortController().signal);
  await jest.advanceTimersByTimeAsync(1000);
  await expect(result).resolves.toEqual({ items: [] });
  jest.useRealTimers();
});

it.each([400, 503])("informa sin exponer errores internos para respuesta %i", async status => {
  jest.mocked(apiRequest).mockResolvedValue({ status, ok: false } as Response);
  await expect(getStudentActivityResults(1, 25, new AbortController().signal)).rejects.toThrow(/No fue posible/);
});

it("distingue una referencia de coordinación vencida", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 409, json: async () => ({ code: "coordination_reference_stale" }) } as Response);
  await expect(getStudentActivityResults(1, 25, new AbortController().signal)).rejects.toBeInstanceOf(ResultReferenceError);
});

it("rechaza acceso denegado", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 403 } as Response);
  await expect(getStudentActivityResults(1, 25, new AbortController().signal)).rejects.toThrow(/sesión/i);
});
