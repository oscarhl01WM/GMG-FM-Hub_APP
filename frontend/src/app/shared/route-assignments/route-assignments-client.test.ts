import { apiRequest } from "@/shared/utils/api-client/api-client";
import { AssignmentClientError, assignmentSourceMessage, createRouteSelection, getStudentRoute } from "./route-assignments-client";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => jest.resetAllMocks());

it("propaga el código seguro y estado de la fuente de selección", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false, status: 503,
    json: async () => ({ code: "assignment_source_not_configured", message: "detalle interno" }) } as Response);
  const error = await createRouteSelection().catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(AssignmentClientError);
  expect(error).toMatchObject({ code: "assignment_source_not_configured", status: 503 });
  expect(assignmentSourceMessage(error)).toContain("no está habilitada");
  expect(assignmentSourceMessage(error)).not.toContain("detalle interno");
});

it("distingue una sesión vencida aunque el servidor no envíe JSON", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false, status: 401,
    json: async () => { throw new Error("sin cuerpo"); } } as unknown as Response);
  const error = await getStudentRoute("student").catch((reason: unknown) => reason);
  expect(assignmentSourceMessage(error)).toContain("Inicia sesión");
});
