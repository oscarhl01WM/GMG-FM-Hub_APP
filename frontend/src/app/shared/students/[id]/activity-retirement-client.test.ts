import { apiRequest } from "@/shared/utils/api-client/api-client";
import { ActivityRetirementClientError, retireActivity } from "./activity-retirement-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => jest.resetAllMocks());

it("envía la asignación, la clave estable y el motivo sin truncarlo", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 204 } as Response);
  const request = { assignmentId: "assignment/id", operationKey: "key-1", reason: "Asignación por error" };
  await retireActivity(request);
  await retireActivity(request);
  expect(apiRequest).toHaveBeenCalledTimes(2);
  expect(apiRequest).toHaveBeenNthCalledWith(1, "/api/v1/activity-assignments/assignment%2Fid/retirements", {
    method: "POST", headers: { "Idempotency-Key": "key-1" }, body: JSON.stringify({ reason: request.reason }),
  });
  expect(jest.mocked(apiRequest).mock.calls[0]).toEqual(jest.mocked(apiRequest).mock.calls[1]);
});

it("conserva la diferencia entre motivo omitido y vacío para el contrato pendiente", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 204 } as Response);
  await retireActivity({ assignmentId: "a", operationKey: "k" });
  await retireActivity({ assignmentId: "a", operationKey: "k", reason: "" });
  expect(jest.mocked(apiRequest).mock.calls[0][1]?.body).toBe("{}");
  expect(jest.mocked(apiRequest).mock.calls[1][1]?.body).toBe('{"reason":""}');
});

it("distingue conflictos conocidos sin exponer mensajes del servidor", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 409,
    json: async () => ({ code: "idempotency_conflict", message: "detalle interno" }) } as Response);
  const error = await retireActivity({ assignmentId: "a", operationKey: "k" }).catch((value: unknown) => value);
  expect(error).toBeInstanceOf(ActivityRetirementClientError);
  expect(error).toMatchObject({ code: "idempotency_conflict", status: 409 });
  if (error instanceof ActivityRetirementClientError) expect(error.message).not.toContain("detalle interno");
});

it("identifica cuando el retiro debe esperar al envío", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 409, json: async () => ({ code: "send_in_progress" }) } as Response);
  await expect(retireActivity({ assignmentId: "a", operationKey: "k" })).rejects.toMatchObject({ code: "send_in_progress", status: 409 });
});

it("trata una respuesta perdida como incierta para conservar la misma solicitud", async () => {
  jest.mocked(apiRequest).mockRejectedValue(new Error("detalle privado"));
  const error = await retireActivity({ assignmentId: "a", operationKey: "k" }).catch((value: unknown) => value);
  expect(error).toBeInstanceOf(ActivityRetirementClientError);
  expect(error).toMatchObject({ code: "response_unknown" });
  if (error instanceof ActivityRetirementClientError) expect(error.message).not.toContain("detalle privado");
});

it("no interpreta una respuesta inesperada como retiro confirmado", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 200, json: async () => ({}) } as Response);
  await expect(retireActivity({ assignmentId: "a", operationKey: "k" })).rejects.toMatchObject({ code: "response_unknown" });
});
