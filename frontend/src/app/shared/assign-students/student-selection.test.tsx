import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StudentSelection } from "./student-selection";
test("la casilla selecciona todas las coincidencias del filtro, no solo los IDs visibles", async () => {
  const change = jest.fn().mockResolvedValue(undefined);
  render(<StudentSelection candidates={[{ studentId: "a", name: "Ana", selected: false }]} selectedStudents={[]} selectedCount={0}
    specialties={[]} coordinators={[]} onFilter={async () => {}} onSelectionChange={change} onRetrySelectedNames={() => {}} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar todo" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "addFiltered", filter: { search: "", specialty: null, coordination: null } }));
  expect(change.mock.calls[0][0]).not.toHaveProperty("studentIds");
});
test("conserva la selección fuera de página y permite quitarla sin mostrar IDs", async () => {
  const change = jest.fn().mockResolvedValue(undefined);
  render(<StudentSelection candidates={[]} selectedStudents={[{ studentId: "private-id", name: "Luis", status: "ready" }]} selectedCount={1}
    specialties={[]} coordinators={[]} onFilter={async () => {}} onSelectionChange={change} onRetrySelectedNames={() => {}} />);
  expect(screen.getByText(/fuera de la página visible/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Quitar Luis de la selección" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "deselect", studentIds: ["private-id"] }));
  expect(screen.queryByText("private-id")).not.toBeInTheDocument();
});
