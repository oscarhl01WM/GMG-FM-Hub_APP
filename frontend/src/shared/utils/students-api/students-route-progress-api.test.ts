import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudents } from "./students-api";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => jest.resetAllMocks());

it("envía rango de avance y filtro de estado por separado", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ items: [] }) } as Response);
  await getStudents("Activo", 1, { trackingStatus: "green", route: "ref:11111111-1111-1111-1111-111111111111" }, undefined, undefined,
    { minimum: "0", maximum: "33.33" });
  expect(apiRequest).toHaveBeenCalledWith(
    "/api/v1/students?state=Activo&page=1&filters%5BtrackingStatus%5D=green&filters%5Broute%5D=ref%3A11111111-1111-1111-1111-111111111111&progressMin=0&progressMax=33.33",
  );
});
