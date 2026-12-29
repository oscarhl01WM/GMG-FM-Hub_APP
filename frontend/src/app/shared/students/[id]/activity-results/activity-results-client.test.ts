import { apiRequest } from "@/shared/utils/api-client/api-client";
import { evaluateResult, getActivityResult, getAssignments, saveResult } from "./activity-results-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => jest.resetAllMocks());

it("usa únicamente los endpoints locales para leer, evaluar y guardar", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({}) } as Response);
  const proposal = { version: "none", values: { criterionValue: null, modules: [], fields: [] }, correctionConfirmed: false };
  await getActivityResult("asignación");
  await evaluateResult("asignación", proposal);
  await saveResult("asignación", proposal);
  expect(jest.mocked(apiRequest).mock.calls.map(call => call[0])).toEqual([
    "/api/v1/activity-assignments/asignaci%C3%B3n/result",
    "/api/v1/activity-assignments/asignaci%C3%B3n/result/evaluation",
    "/api/v1/activity-assignments/asignaci%C3%B3n/result",
  ]);
  expect(jest.mocked(apiRequest).mock.calls[1][1]).toMatchObject({ method: "POST", body: JSON.stringify(proposal) });
  expect(jest.mocked(apiRequest).mock.calls[2][1]).toMatchObject({ method: "PUT", body: JSON.stringify(proposal) });
});

it("consulta los resúmenes de seguimiento en una ruta distinta de la lista de RUT-05", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({}) } as Response);
  await getAssignments("estudiante", 50, 50);
  expect(apiRequest).toHaveBeenCalledWith("/api/v1/students/estudiante/activity-assignments/result-summaries?offset=50&limit=50", { signal: undefined });
});
