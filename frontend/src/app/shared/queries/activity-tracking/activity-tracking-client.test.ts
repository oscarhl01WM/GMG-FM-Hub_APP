import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getActivityTrackingReport } from "./activity-tracking-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => { jest.resetAllMocks(); jest.useRealTimers(); });

it("espera la primera carga y solicita página y tamaño a la API propia", async () => {
  jest.useFakeTimers();
  jest.mocked(apiRequest).mockResolvedValueOnce({ status: 202, headers: { get: () => "0" } } as unknown as Response)
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ items: [] }) } as Response);
  const promise = getActivityTrackingReport(2, 25, new AbortController().signal);
  await jest.advanceTimersByTimeAsync(1000);
  await expect(promise).resolves.toEqual({ items: [] });
  expect(jest.mocked(apiRequest).mock.calls[0][0]).toContain("/api/v1/reports/activity-tracking?page=2&pageSize=25");
});

it("no expone errores internos y distingue la falta de acceso", async () => {
  jest.mocked(apiRequest).mockResolvedValueOnce({ status: 403 } as Response)
    .mockRejectedValueOnce(new Error("detalle interno"));
  await expect(getActivityTrackingReport(1, 25, new AbortController().signal)).rejects.toThrow("cuenta autorizada");
  await expect(getActivityTrackingReport(1, 25, new AbortController().signal)).rejects.toThrow("No fue posible consultar");
});


it("envía filtros combinados sin incluir opciones vacías", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ status: 200, ok: true, json: async () => ({ items: [] }) } as Response);
  await getActivityTrackingReport(1, 25, new AbortController().signal,
    { period: "2026", route: "without", activityTypeId: "type", coordinatorId: "token" });
  const path = jest.mocked(apiRequest).mock.calls[0][0];
  expect(path).toContain("period=2026");
  expect(path).toContain("withoutRoute=true");
  expect(path).toContain("activityTypeId=type");
  expect(path).toContain("coordinatorId=token");
  expect(path).not.toContain("routeId=");
});
