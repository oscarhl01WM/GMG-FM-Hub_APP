import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ActivityAssignmentGroup } from "./activity-assignment-group";
import { ActivityAssignmentScreen } from "./activity-assignment-screen";
import { getSelectionCandidates, createRouteSelection } from "../route-assignments/route-assignments-client";
import { getStudent } from "@/shared/utils/students-api/students-api";
import { getActivityCandidateIds, getActivityCatalog, reviewActivities, confirmActivityBatch } from "./activity-assignments-client";
jest.mock("../route-assignments/route-assignments-client", () => ({ getSelectionCandidates: jest.fn(), createRouteSelection: jest.fn() }));
jest.mock("@/shared/utils/students-api/students-api", () => ({ getStudent: jest.fn() }));
jest.mock("./activity-assignments-client", () => ({ ...jest.requireActual("./activity-assignments-client"),
  getActivityCandidateIds: jest.fn(), getActivityCatalog: jest.fn(), reviewActivities: jest.fn(), confirmActivityBatch: jest.fn() }));
const candidates = jest.mocked(getSelectionCandidates); const ids = jest.mocked(getActivityCandidateIds);
const catalog = jest.mocked(getActivityCatalog); const review = jest.mocked(reviewActivities); const confirm = jest.mocked(confirmActivityBatch);
const activity = { activityId: "act", typeId: "t", typeName: "Tipo", name: "Curso", presentationLabel: null };
beforeEach(() => {
  jest.resetAllMocks(); candidates.mockResolvedValue({ items: [{ studentId: "a", name: "Ana", email: null, specialty: null, coordination: null }], page: 1,
    totalPages: 2, total: 2, specialties: [], coordinations: [] });
  ids.mockResolvedValue({ studentIds: ["a", "b"] }); jest.mocked(getStudent).mockImplementation(async id => ({ id, name: id === "a" ? "Ana" : "Beto" } as Awaited<ReturnType<typeof getStudent>>));
  catalog.mockResolvedValue({ items: [activity], page: 1, pageSize: 20, totalCount: 1, catalogRevision: "set" });
});
function Harness() {
  const [selectedIds, onChange] = useState<string[]>([]);
  return <ActivityAssignmentGroup selectedIds={selectedIds} onChange={onChange} />;
}
test("filtrados y manuales conservan exclusiones entre páginas sin store de rutas", async () => {
  render(<Harness />);
  fireEvent.click(await screen.findByRole("checkbox", { name: "Seleccionar Ana" }));
  await screen.findByText(/1 estudiante seleccionado/);
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeEnabled());
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar todo" }));
  await screen.findByText(/2 estudiantes seleccionados/); await screen.findByText("Beto");
  fireEvent.click(screen.getByRole("button", { name: "Quitar Beto de la selección" }));
  await screen.findByText(/1 estudiante seleccionado/);
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeEnabled());
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar todo" }));
  await waitFor(() => expect(ids).toHaveBeenCalledTimes(2));
  expect(screen.getByText(/1 estudiante seleccionado/)).toBeInTheDocument();
  expect(createRouteSelection).not.toHaveBeenCalled();
});
test("el grupo revisa IDs explícitos y un corte 200 no confirma a los no procesados", async () => {
  const businesses = ["a", "b"].map(studentId => ({ studentId, displayName: studentId === "a" ? "Ana" : "Beto", eligible: true, code: null, reviewVersion: `r-${studentId}`,
    currentRoute: null, activities: [{ activityId: "act", position: 1, disposition: "create" as const, assignmentId: null, relation: "without_route" as const, unit: null }] }));
  review.mockResolvedValue({ activities: [{ ...activity, position: 1, catalogVersion: "v" }], businesses, cacheNotice: null });
  confirm.mockResolvedValue({ items: [{ studentId: "a", status: "applied", code: null, message: "Ana guardada.", activities: [] }], stopped: true,
    stopCode: "catalog_changed", message: "Se detuvo el intento." });
  render(<ActivityAssignmentScreen />);
  fireEvent.click(await screen.findByRole("checkbox", { name: "Seleccionar todo" }));
  await screen.findByText("Beto");
  fireEvent.click(screen.getByRole("checkbox", { name: /Curso.*Tipo/ }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Revisar actividades" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Revisar actividades" }));
  await screen.findByRole("heading", { name: "Revisión de actividades" });
  expect(review).toHaveBeenCalledWith(["a", "b"], ["act"], undefined);
  fireEvent.click(screen.getByRole("button", { name: "Confirmar actividades" }));
  await screen.findByText("Se detuvo el intento."); expect(screen.getByText(/Los negocios no procesados/)).toBeInTheDocument();
  expect(confirm).toHaveBeenCalledTimes(1); expect(createRouteSelection).not.toHaveBeenCalled();
});
test("remontar el grupo pierde la selección y no la reconstruye", async () => {
  const view = render(<Harness />); fireEvent.click(await screen.findByRole("checkbox", { name: "Seleccionar Ana" }));
  await screen.findByText(/1 estudiante seleccionado/); view.unmount(); render(<Harness />);
  await screen.findByText("Ningún estudiante seleccionado."); expect(ids).not.toHaveBeenCalled();
});
