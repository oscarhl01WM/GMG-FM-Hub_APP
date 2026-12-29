import { apiRequest } from "@/shared/utils/api-client/api-client";
import { getStudent, getStudents } from "./students-api";

jest.mock("@/shared/utils/api-client/api-client", () => ({ apiRequest: jest.fn() }));
afterEach(() => { jest.resetAllMocks(); jest.useRealTimers(); });

it("espera Retry-After y consulta de nuevo cuando la carga inicial responde 202", async () => {
  jest.useFakeTimers();
  const page = { items: [], dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null } };
  jest.mocked(apiRequest)
    .mockResolvedValueOnce({ status: 202, headers: new Headers({ "Retry-After": "2" }) } as Response)
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => page } as Response);
  const pending = getStudents("Activo", 1);
  await Promise.resolve();
  await jest.advanceTimersByTimeAsync(1999);
  expect(apiRequest).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  await expect(pending).resolves.toEqual(page);
  expect(apiRequest).toHaveBeenCalledTimes(2);
});

it("cancela el sondeo al cancelar la consulta", async () => {
  jest.useFakeTimers();
  jest.mocked(apiRequest).mockResolvedValue({ status: 202, headers: new Headers({ "Retry-After": "2" }) } as Response);
  const controller = new AbortController();
  const pending = getStudents("Activo", 1, undefined, undefined, controller.signal);
  await Promise.resolve();
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  await jest.advanceTimersByTimeAsync(5000);
  expect(apiRequest).toHaveBeenCalledTimes(1);
});

it("consulta el estado seleccionado a través de la API del Hub", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ items: [] }) } as Response);
  await getStudents("Retiro voluntario", 2);
  expect(apiRequest).toHaveBeenCalledWith("/api/v1/students?state=Retiro+voluntario&page=2");
});

it("envía los filtros de columna y coordinación a la API", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ items: [] }) } as Response);

  await getStudents("Activo", 1, { name: "  Apellido  ", specialty: "  Redes  " }, "Coordinación A");

  expect(apiRequest).toHaveBeenCalledWith(
    "/api/v1/students?state=Activo&page=1&filters%5Bname%5D=Apellido&filters%5Bspecialty%5D=Redes&coordination=Coordinaci%C3%B3n+A",
  );
});

it("informa falta de autorización sin revelar el error del servidor", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: false, status: 403 } as Response);
  await expect(getStudent("id")).rejects.toThrow("cuenta autorizada");
});

it("consulta el perfil por el identificador local", async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ok: true, json: async () => ({ id: "student-1" }) } as Response);
  await getStudent("student-1");
  expect(apiRequest).toHaveBeenCalledWith("/api/v1/students/student-1/profile");
});
