import { fireEvent, render, screen } from "@testing-library/react";
import { StudentRouteProgressScreen } from "@/app/shared/queries/student-route-progress/student-route-progress-screen";
import { getStudentRouteProgress } from "@/app/shared/queries/student-route-progress/student-route-progress-client";
import { ActivityTrackingScreen } from "@/app/shared/queries/activity-tracking/activity-tracking-screen";
import { getActivityTrackingReport } from "@/app/shared/queries/activity-tracking/activity-tracking-client";
import { StudentActivityResultsScreen } from "@/app/shared/queries/student-activity-results/student-activity-results-screen";
import { getStudentActivityResults } from "@/app/shared/queries/student-activity-results/student-activity-results-client";

jest.mock("@/app/shared/queries/student-route-progress/student-route-progress-client", () => ({ getStudentRouteProgress: jest.fn() }));
jest.mock("@/app/shared/queries/activity-tracking/activity-tracking-client", () => ({ getActivityTrackingReport: jest.fn() }));
jest.mock("@/app/shared/queries/student-activity-results/student-activity-results-client", () => ({ getStudentActivityResults: jest.fn() }));

it("ajusta el espacio del resultado vacío de avance a las columnas visibles", async () => {
  jest.mocked(getStudentRouteProgress).mockResolvedValue({
    items: [], page: 1, pageSize: 25, totalItems: 0, totalPages: 0, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false },
  });
  render(<StudentRouteProgressScreen />);
  const empty = await screen.findByText("No hay estudiantes para los filtros seleccionados.");
  expect(empty).toHaveAttribute("colspan", "9");
  fireEvent.click(screen.getByRole("button", { name: "Columnas" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Ruta" }));
  expect(empty).toHaveAttribute("colspan", "8");
});

it("ajusta el espacio del resultado vacío agregado a las columnas visibles", async () => {
  jest.mocked(getActivityTrackingReport).mockResolvedValue({
    items: [], page: 1, pageSize: 25, totalRows: 0, totalPages: 0,
    filters: { periods: [], routes: [], activityTypes: [], coordinators: [] },
    dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null },
  });
  render(<ActivityTrackingScreen />);
  const empty = await screen.findByText("No hay actividades para mostrar.");
  expect(empty).toHaveAttribute("colspan", "6");
  fireEvent.click(screen.getByRole("button", { name: "Columnas" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Ruta" }));
  expect(empty).toHaveAttribute("colspan", "5");
});

it("ajusta el espacio del resultado vacío individual a las columnas visibles", async () => {
  jest.mocked(getStudentActivityResults).mockResolvedValue({
    items: [], page: 1, pageSize: 25, totalItems: 0, totalPages: 0, pageAdjusted: false,
    filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
    dataStatus: { partial: false, outdated: false, oldestAffectedAtUtc: null },
  });
  render(<StudentActivityResultsScreen />);
  const empty = await screen.findByText("No hay actividades para los filtros seleccionados.");
  expect(empty).toHaveAttribute("colspan", "12");
  fireEvent.click(screen.getByRole("button", { name: "Columnas" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Ruta" }));
  expect(empty).toHaveAttribute("colspan", "11");
});
