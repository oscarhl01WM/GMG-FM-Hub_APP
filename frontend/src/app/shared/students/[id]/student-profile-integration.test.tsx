import { fireEvent, render, screen } from "@testing-library/react";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { StudentProfile } from "./student-profile";

jest.mock("@/shared/utils/students-api/students-api", () => ({ ...jest.requireActual("@/shared/utils/students-api/students-api"), getStudent: jest.fn() }));
jest.mock("./student-activity-assignments", () => ({ StudentActivityAssignments: ({ onAssignmentsChanged }: { onAssignmentsChanged: () => void }) =>
  <button onClick={onAssignmentsChanged}>Confirmar cambio de asignaciones</button> }));
jest.mock("./activity-results/activity-results-panel", () => ({ ActivityResultsPanel: () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const [page, setPage] = React.useState(0);
  return <button onClick={() => setPage(value => value + 1)}>Página de seguimiento {page}</button>;
} }));

it("actualiza la lista de seguimiento después de cambiar las asignaciones", async () => {
  jest.mocked(getStudent).mockResolvedValue({ id: "student-1", name: "Estudiante", identification: null,
    specialty: null, coordination: null, email: null, phone: null });
  render(<StudentProfile id="student-1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Página de seguimiento 0" }));
  expect(screen.getByRole("button", { name: "Página de seguimiento 1" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar cambio de asignaciones" }));
  expect(screen.getByRole("button", { name: "Página de seguimiento 0" })).toBeInTheDocument();
});
