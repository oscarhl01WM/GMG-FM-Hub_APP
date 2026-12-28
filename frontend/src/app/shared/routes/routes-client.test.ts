import { apiRequest } from "@/shared/utils/api-client/api-client";
import { createRoute, getRouteActivities, RouteClientError } from "./routes-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => jest.resetAllMocks());

it("comunica un conflicto de repetición sin perder su código", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false, status: 409, json: async () => ({ code: "repetition_not_allowed" }) } as Response);
  await expect(createRoute({ name: "Ruta", activities: [], requirements: [] })).rejects.toMatchObject({
    code: "repetition_not_allowed",
  } satisfies Partial<RouteClientError>);
});

it("envía las unidades de la nueva ruta", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ versionId: "v1" }) } as Response);
  await createRoute({ name: "Ruta", activities: [{ activityId: "a", position: 1 }], requirements: [] });
  expect(apiRequest).toHaveBeenCalledWith("/api/v1/routes", expect.objectContaining({ method: "POST" }));
});


it("recibe la capacidad de repetición de los selectores", async () => {
  const option = { id: "a", name: "Curso", typeId: "t", typeName: "Tipo", isPlaceholder: true };
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => [option] } as Response);
  await expect(getRouteActivities()).resolves.toEqual([option]);
});

it("comunica entrada inválida sin mostrar detalles internos", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false, status: 400,
    json: async () => ({ code: "invalid_input", message: "detalle interno" }) } as Response);
  const result = createRoute({ name: "", activities: [], requirements: [] });
  await expect(result).rejects.toMatchObject({ code: "invalid_input", status: 400 });
  await expect(result).rejects.not.toThrow("detalle interno");
});

it("informa un fallo de conexión con un mensaje seguro", async () => {
  jest.mocked(apiRequest).mockRejectedValue(new Error("detalle interno"));
  await expect(getRouteActivities()).rejects.toMatchObject({ code: "unavailable", status: 0 });
});


it("informa cuando el tipo ya no admite requisitos nuevos", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false, status: 409, json: async () => ({ code: "requirement_not_allowed" }) } as Response);
  await expect(createRoute({ name: "Ruta", activities: [], requirements: [{ typeId: "t", position: 1 }] }))
    .rejects.toMatchObject({ code: "requirement_not_allowed", message: expect.stringContaining("ya no permite nuevos espacios reservados") });
});
