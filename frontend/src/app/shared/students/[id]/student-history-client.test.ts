import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudentHistory } from "./student-history-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => jest.resetAllMocks());

it("envía filtros, paginación y señal en la consulta del estudiante", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ items: [], offset: 20, limit: 20, hasMore: false, gradesRestricted: false }) } as Response);
  const signal = new AbortController().signal;
  await getStudentHistory("estudiante/1", { kind: "grade", activity: "Inglés", from: "2026-01-01", to: "", actor: "" }, 20, signal);
  expect(apiRequest).toHaveBeenCalledWith("/api/v1/students/estudiante%2F1/history?offset=20&limit=20&kind=grade&activity=Ingl%C3%A9s&from=2026-01-01", { signal });
});

it("distingue denegación de una respuesta inválida", async () => {
  jest.mocked(apiRequest).mockResolvedValueOnce({ ok: false, status: 403 } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [] }) } as Response);
  const filters = { kind: "", activity: "", from: "", to: "", actor: "" };
  const signal = new AbortController().signal;
  await expect(getStudentHistory("s1", filters, 0, signal)).rejects.toThrow("No tiene permiso");
  await expect(getStudentHistory("s1", filters, 0, signal)).rejects.toThrow("Respuesta de historial inválida");
});
