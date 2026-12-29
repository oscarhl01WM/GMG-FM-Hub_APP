import { render, screen } from "@testing-library/react";
import { ActivityResultScreen } from "./activity-result-screen";

jest.mock("./activity-result-form", () => ({
  ActivityResultForm: ({ studentId, assignmentId }: { studentId: string; assignmentId: string }) =>
    <span>Formulario {studentId} {assignmentId}</span>,
}));

it("muestra el seguimiento en su propia pantalla y permite cerrar hacia la ficha", () => {
  render(<ActivityResultScreen studentId="estudiante 1" assignmentId="asignacion-1" />);
  expect(screen.getByRole("heading", { name: "Seguimiento de actividad" })).toBeInTheDocument();
  expect(screen.getByText("Formulario estudiante 1 asignacion-1")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /cerrar/i })).toHaveAttribute("href", "/shared/students/estudiante%201");
});

