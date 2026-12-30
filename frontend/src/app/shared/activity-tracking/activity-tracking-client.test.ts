import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getActivityTracking, TrackingReferenceError, type TrackingQuery } from "./activity-tracking-client";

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
