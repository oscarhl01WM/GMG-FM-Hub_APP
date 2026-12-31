import { render, screen } from "@testing-library/react";
import Page from "./page";
jest.mock("@/shared/components/app-shell/app-shell", () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
jest.mock("../../activity-assignments/activity-assignment-screen", () => ({ ActivityAssignmentScreen: ({ studentId }: { studentId?: string }) => <p>{studentId ?? "Selección grupal en memoria"}</p> }));
test("abre el flujo grupal sin imponer una ruta", () => {
  render(<Page />); expect(screen.getByRole("heading", { name: "Añadir actividades a estudiantes" })).toBeInTheDocument();
  expect(screen.getByText("Selección grupal en memoria")).toBeInTheDocument();
});
