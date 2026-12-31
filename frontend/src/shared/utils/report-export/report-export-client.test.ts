import { apiRequest } from "@/shared/utils/api-client/api-client";
import { downloadReportExport, requestReportExport } from "./report-export-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));

const payload = { filters: { businessState: "Activo" }, columns: ["student"], acceptPartial: false };
const response = (status: number, contentType = "application/json", body: unknown = {}) => ({
  status, ok: status >= 200 && status < 300,
  headers: { get: (name: string) => name.toLowerCase() === "content-type" ? contentType : null },
  json: async () => body,
  blob: async () => new Blob(["xlsx"]),
} as unknown as Response);

afterEach(() => jest.resetAllMocks());

it("solicita el reporte autenticado con filtros y columnas congelados", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response(200, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
  const signal = new AbortController().signal;
  const result = await requestReportExport("student-route-progress", payload, signal);
  expect(result.state).toBe("ready");
  expect(jest.mocked(apiRequest)).toHaveBeenCalledWith("/api/v1/reports/student-route-progress/export",
    expect.objectContaining({ method: "POST", body: JSON.stringify(payload), signal }));
});

it("reconoce resultados parciales sin descargar JSON", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response(409, "application/json", { code: "export_partial_confirmation_required" }));
  expect(await requestReportExport("activity-tracking", payload, new AbortController().signal)).toEqual({ state: "partial" });
});

it("rechaza respuestas que no son archivos Excel", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response(200, "application/json"));
  await expect(requestReportExport("activity-tracking", payload, new AbortController().signal))
    .rejects.toThrow("No fue posible generar el archivo.");
});

it("conserva el código de una referencia vencida y no filtra detalles internos", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response(409, "application/json", { code: "route_reference_stale", detail: "interno" }));
  await expect(requestReportExport("student-activity-results", payload, new AbortController().signal))
    .rejects.toMatchObject({ code: "route_reference_stale", message: "La selección ya no está disponible. Actualiza los filtros." });
});

it("permite cancelar mientras se espera la primera carga", async () => {
  jest.mocked(apiRequest).mockResolvedValue(response(202));
  const controller = new AbortController();
  const pending = requestReportExport("activity-tracking", payload, controller.signal);
  await Promise.resolve();
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
});

it("libera la URL temporal después de iniciar la descarga", () => {
  jest.useFakeTimers();
  const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
  const originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
  const create = jest.fn(() => "blob:synthetic");
  const revoke = jest.fn();
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: create });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revoke });
  const click = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  try {
    downloadReportExport(new Blob(["xlsx"]), "activity-tracking");
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector("a[download]")).not.toBeInTheDocument();
    jest.runAllTimers();
    expect(revoke).toHaveBeenCalledWith("blob:synthetic");
  } finally {
    click.mockRestore();
    if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
    else Reflect.deleteProperty(URL, "createObjectURL");
    if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
    else Reflect.deleteProperty(URL, "revokeObjectURL");
    jest.useRealTimers();
  }
});
