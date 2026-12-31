import { render, screen } from "@testing-library/react";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { StudentProfile } from "./student-profile";

jest.mock("@/shared/utils/students-api/students-api", () => ({ ...jest.requireActual("@/shared/utils/students-api/students-api"), getStudent: jest.fn() }));
jest.mock("./student-activity-assignments", () => ({ StudentActivityAssignments: ({ studentId }: { studentId: string }) =>
  <section aria-label="Actividades e historial">Asignaciones de {studentId}</section> }));

it("presenta una sola sección de actividades para el estudiante", async () => {
  jest.mocked(getStudent).mockResolvedValue({ id: "student-1", name: "Estudiante", identification: null,
    specialty: null, coordination: null, email: null, phone: null });
  render(<StudentProfile id="student-1" />);
  expect(await screen.findByRole("region", { name: "Actividades e historial" })).toHaveTextContent("Asignaciones de student-1");
  expect(screen.queryByRole("region", { name: "Actividades asignadas" })).not.toBeInTheDocument();
});
