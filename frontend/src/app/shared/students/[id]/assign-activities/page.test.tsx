import { render, screen } from "@testing-library/react";
import Page from "./page";
jest.mock("@/shared/components/app-shell/app-shell", () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
jest.mock("../../../activity-assignments/activity-assignment-screen", () => ({ ActivityAssignmentScreen: ({ studentId }: { studentId: string }) => <p>Negocio fijo: {studentId}</p> }));
test("resuelve params prometidos y delega la asignación individual", async () => {
  render(await Page({ params: Promise.resolve({ id: "s1" }) }));
  expect(screen.getByRole("heading", { name: "Añadir actividades" })).toBeInTheDocument();
  expect(screen.getByText("Negocio fijo: s1")).toBeInTheDocument();
});
