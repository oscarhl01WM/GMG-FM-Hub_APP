import { redirect } from "next/navigation";
import AssignStudentsPage from "./page";
import { render, screen } from "@testing-library/react";

jest.mock("next/navigation", () => ({ redirect: jest.fn(() => { throw new Error("redirect"); }) }));
jest.mock("@/shared/components/app-shell/app-shell", () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
jest.mock("../route-assignments/assignment-screen", () => ({ AssignmentScreen: () => <p>Asignar rutas</p> }));

it("conserva rutas y ofrece la entrada adicional", async () => {
  render(await AssignStudentsPage({ searchParams: Promise.resolve({}) }));
  expect(screen.getByRole("link", { name: "Añadir actividades" })).toHaveAttribute("href", "/shared/assign-students/activities");
  expect(screen.getByText("Asignar rutas")).toBeInTheDocument();
});

it("redirige enlaces anteriores de un estudiante al flujo individual", async () => {
  await expect(AssignStudentsPage({ searchParams: Promise.resolve({ studentId: "student&test" }) })).rejects.toThrow("redirect");
  expect(redirect).toHaveBeenCalledWith("/shared/students/student%26test/assign-route");
});
