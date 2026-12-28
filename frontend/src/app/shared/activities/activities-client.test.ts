import { apiRequest } from "@/shared/utils/api-client/api-client";
import { synchronizeActivities } from "./activities-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
const mockApi = jest.mocked(apiRequest);
beforeEach(() => mockApi.mockReset());

it("inicia la sincronización autenticada y devuelve el resumen", async () => {
  mockApi.mockResolvedValueOnce({ ok: true, json: async () => ({
    status: "completed", processedTypes: 2, updatedTypes: 1, failedTypes: 0, errors: [],
  }) } as Response);

  const result = await synchronizeActivities();

  expect(mockApi).toHaveBeenCalledWith("/api/v1/activities/synchronizations", { method: "POST" });
  expect(result).toEqual({ status: "completed", processedTypes: 2, updatedTypes: 1, failedTypes: 0, errors: [], skippedTypes: 0, skipped: [] });
});

it("conserva el estado de fallo parcial sin exponer mensajes internos", async () => {
  mockApi.mockResolvedValueOnce({ ok: true, json: async () => ({
    status: "completed_with_errors", processedTypes: 2, updatedTypes: 1, failedTypes: 1,
    errors: [{ typeName: "Curso", code: "source_unavailable", message: "detalles internos" }],
  }) } as Response);
  const result = await synchronizeActivities();
  expect(result.status).toBe("completed_with_errors");
  expect(result.failedTypes).toBe(1);
  expect(JSON.stringify(result)).not.toContain("detalles internos");
});

it("rechaza errores HTTP sin propagar detalles del servidor", async () => {
  mockApi.mockResolvedValueOnce({ ok: false, json: async () => ({ message: "detalle interno" }) } as Response);
  await expect(synchronizeActivities()).rejects.toThrow("No fue posible actualizar el catálogo.");
});

it.each([
  { status: "completed", processedTypes: -1, updatedTypes: 0, failedTypes: 0 },
  { status: "unknown", processedTypes: 1, updatedTypes: 0, failedTypes: 0 },
  { status: "completed", processedTypes: "1", updatedTypes: 0, failedTypes: 0 },
])("rechaza un resumen inválido", async (value) => {
  mockApi.mockResolvedValueOnce({ ok: true, json: async () => value } as Response);
  await expect(synchronizeActivities()).rejects.toThrow("No fue posible actualizar el catálogo.");
});
