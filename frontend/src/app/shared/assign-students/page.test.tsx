import { redirect } from "next/navigation";
import AssignStudentsPage from "./page";

jest.mock("next/navigation", () => ({ redirect: jest.fn(() => { throw new Error("redirect"); }) }));

it("redirige enlaces anteriores de un estudiante al flujo individual", async () => {
  await expect(AssignStudentsPage({ searchParams: Promise.resolve({ studentId: "student&test" }) })).rejects.toThrow("redirect");
  expect(redirect).toHaveBeenCalledWith("/shared/students/student%26test/assign-route");
});
