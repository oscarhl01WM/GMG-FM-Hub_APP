import { apiRequest } from "@/shared/utils/api-client/api-client";
import { evaluateResult, getActivityResult, getAssignments, getResultSendOperation, requestResultSend, saveResult } from "./activity-results-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));

it("solicita el envío de la versión guardada con una identidad estable y sin destino CRM del cliente", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ operationId: "op", state: "queued", resultVersion: "v" }) } as Response);
  const proposal = { operationId: "op", mode: "saved", version: "v" } as const;
  await requestResultSend("asignacion", proposal);
  await requestResultSend("asignacion", proposal);
  expect(jest.mocked(apiRequest).mock.calls.at(-1)).toEqual([
    "/api/v1/activity-assignments/asignacion/result/send", { method: "POST", body: JSON.stringify(proposal) }]);
  await getResultSendOperation("asignacion", "op");
  expect(jest.mocked(apiRequest).mock.calls.at(-1)).toEqual([
    "/api/v1/activity-assignments/asignacion/result/send-operations/op", { signal: undefined }]);
});

it("conserva el código cuando la configuración vinculada cambió", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false, status: 409, json: async () => ({ code: "mapping_changed" }) } as Response);
  await expect(requestResultSend("asignacion", { operationId: "op", mode: "saved", version: "v" }))
    .rejects.toMatchObject({ status: 409, code: "mapping_changed" });
});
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
