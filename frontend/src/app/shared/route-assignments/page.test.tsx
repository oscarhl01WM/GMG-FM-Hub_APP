import { redirect } from "next/navigation";
import RouteAssignmentsPage from "./page";

jest.mock("next/navigation", () => ({ redirect: jest.fn(() => { throw new Error("redirect"); }) }));

it("conserva el negocio individual al redirigir la dirección anterior", async () => {
  await expect(RouteAssignmentsPage({ searchParams: Promise.resolve({ studentId: "student&test" }) })).rejects.toThrow("redirect");
  expect(redirect).toHaveBeenCalledWith("/shared/assign-students?studentId=student%26test");
});

it("redirige el acceso anterior sin selección a la página independiente", async () => {
  await expect(RouteAssignmentsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("redirect");
  expect(redirect).toHaveBeenCalledWith("/shared/assign-students");
});
