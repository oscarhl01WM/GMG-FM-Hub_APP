import { apiRequest } from "@/shared/utils/api-client/api-client";
import { confirmActivities, confirmActivityBatch, DirectAssignmentClientError, getActivityCatalog, reviewActivities } from "./activity-assignments-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
const request = jest.mocked(apiRequest);
beforeEach(() => jest.resetAllMocks());

test("mantiene el orden visible y usa revisión individual sin store de rutas", async () => {
  request.mockResolvedValue({ ok: true, json: async () => ({ activities: [], businesses: [] }) } as unknown as Response);
  await reviewActivities(["s"], ["b", "a"], "s");
  expect(request).toHaveBeenCalledWith("/api/v1/students/s/activity-assignment-reviews", expect.objectContaining({
    method: "POST", body: JSON.stringify({ activityIds: ["b", "a"] }),
  }));
  expect(request).toHaveBeenCalledTimes(1);
});

test.each([401, 403, 409, 503])("conserva errores controlados de lectura (%s)", async status => {
  request.mockResolvedValue({ ok: false, status, json: async () => ({ code: "source_unavailable" }) } as unknown as Response);
  await expect(getActivityCatalog("", 1)).rejects.toMatchObject({ status, code: "source_unavailable" });
});

test("una respuesta perdida no reenvía la confirmación", async () => {
  request.mockRejectedValue(new TypeError("network"));
  await expect(confirmActivities("s", { activities: [{ activityId: "a", expectedCatalogVersion: "v" }], expectedReviewVersion: "r" }))
    .rejects.toMatchObject({ outcome: "unknown" });
  expect(request).toHaveBeenCalledTimes(1);
});

test("respeta resumen mixto con corte compartido aunque HTTP sea 200", async () => {
  const result = { items: [{ studentId: "s", status: "failed", code: "source_unavailable", activities: [] }], stopped: true, stopCode: "source_unavailable" };
  request.mockResolvedValue({ ok: true, json: async () => result } as unknown as Response);
  await expect(confirmActivityBatch({ activities: [], businesses: [] })).resolves.toEqual(result);
  expect(request).toHaveBeenCalledTimes(1);
});

test("la incertidumbre del servidor prevalece sobre una respuesta de error", async () => {
  request.mockResolvedValue({ ok: false, status: 503, json: async () => ({ code: "outcome_unknown", outcome: "unknown" }) } as unknown as Response);
  await expect(confirmActivityBatch({ activities: [], businesses: [] })).rejects.toBeInstanceOf(DirectAssignmentClientError);
});

test("un estado HTTP sin cuerpo fiable no demuestra que la confirmación no guardó", async () => {
  request.mockResolvedValue({ ok: false, status: 403, json: async () => { throw new SyntaxError("proxy"); } } as unknown as Response);
  await expect(confirmActivities("s", { activities: [{ activityId: "a", expectedCatalogVersion: "v" }], expectedReviewVersion: "r" }))
    .rejects.toMatchObject({ outcome: "unknown" });
  expect(request).toHaveBeenCalledTimes(1);
});
