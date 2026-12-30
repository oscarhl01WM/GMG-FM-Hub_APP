import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getActivityTracking, inspectBulk, previewBulk, saveBulk, BulkTrackingError, TrackingReferenceError, type TrackingQuery } from "./activity-tracking-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
const query: TrackingQuery = { businessState: "Activo", page: 1, includeRetired: false, route: "", activityState: "",
  student: "", identification: "", activity: "", result: "", specialFields: "" };
afterEach(() => { jest.resetAllMocks(); jest.useRealTimers(); });

it("envía los filtros a la API propia y espera la carga inicial de la caché", async () => {
  jest.useFakeTimers();
  jest.mocked(apiRequest).mockResolvedValueOnce({ status: 202, headers: { get: () => "0" } } as unknown as Response)
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ items: [] }) } as Response);
  const promise = getActivityTracking({ ...query, student: "Ana", includeRetired: true }, "all", new AbortController().signal);
  await jest.advanceTimersByTimeAsync(1000);
  await expect(promise).resolves.toEqual({ items: [] });
  expect(jest.mocked(apiRequest)).toHaveBeenCalledTimes(2);
  const path = jest.mocked(apiRequest).mock.calls[0][0];
  expect(path).toContain("/api/v1/activity-tracking?");
  expect(path).toContain("student=Ana");
  expect(path).toContain("includeRetired=true");
  expect(path).toContain("coordination=all");
});

it("distingue referencias vencidas y no expone errores técnicos de red", async () => {
  jest.mocked(apiRequest).mockResolvedValueOnce({ status: 409, json: async () => ({ code: "coordination_reference_stale" }) } as Response)
    .mockRejectedValueOnce(new Error("detalle interno"));
  await expect(getActivityTracking(query, "ref:token", new AbortController().signal)).rejects.toBeInstanceOf(TrackingReferenceError);
  await expect(getActivityTracking(query, undefined, new AbortController().signal)).rejects.toThrow("No fue posible consultar el seguimiento.");
});

it("envía el vínculo de sesión y conserva el error de selección vencida", async () => {
  jest.mocked(apiRequest).mockResolvedValueOnce({ ok: true, json: async () => ({ binding: "nuevo", items: [] }) } as Response)
    .mockResolvedValueOnce({ ok: false, status: 409, json: async () => ({ code: "selection_session_changed" }) } as Response);
  await expect(inspectBulk(["a"], "anterior")).resolves.toEqual({ binding: "nuevo", items: [] });
  expect(jest.mocked(apiRequest)).toHaveBeenNthCalledWith(1, "/api/v1/activity-tracking/bulk/inspect", expect.objectContaining({
    method: "POST", body: JSON.stringify({ assignmentIds: ["a"], binding: "anterior" }),
  }));
  await expect(previewBulk({ rows: [{ assignmentId: "a" }], criterionKind: "attendance", value: true, binding: "anterior" }))
    .rejects.toMatchObject({ status: 409, code: "selection_session_changed" });
});

it("no repite automáticamente un guardado si la red falla", async () => {
  jest.mocked(apiRequest).mockRejectedValueOnce(new TypeError("red"));
  await expect(saveBulk({ rows: [{ assignmentId: "a", version: "none" }], criterionKind: "minimumGrade", value: 80 })).rejects.toThrow();
  expect(jest.mocked(apiRequest)).toHaveBeenCalledTimes(1);
  expect(new BulkTrackingError(503)).toBeInstanceOf(Error);
});

it("envía la intención real y la identidad por fila sin afirmar confirmación", async () => {
  jest.mocked(apiRequest).mockResolvedValueOnce({ ok: true, json: async () => [{ assignmentId: "a", status: "saved", sendStatus: "queued" }] } as Response);
  const request = { rows: [{ assignmentId: "a", version: "v1", requestSend: true, operationId: "op1" }],
    criterionKind: "attendance" as const, value: true, binding: "vinculo" };
  await expect(saveBulk(request)).resolves.toEqual([{ assignmentId: "a", status: "saved", sendStatus: "queued" }]);
  expect(apiRequest).toHaveBeenCalledWith("/api/v1/activity-tracking/bulk/save", expect.objectContaining({ body: JSON.stringify(request) }));
});
