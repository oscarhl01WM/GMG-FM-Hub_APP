import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getActivityTrackingReport, type ReportPage } from "./activity-tracking-client";
import { ActivityTrackingScreen } from "./activity-tracking-screen";

jest.mock("./activity-tracking-client", () => ({ getActivityTrackingReport: jest.fn() }));
const page = (overrides: Partial<ReportPage> = {}): ReportPage => ({
  items: [{ routeId: "route", routeName: "Ruta A", activityId: "activity", activityName: "Curso", activityTypeId: "type", activityTypeName: "Tipo", assigned: 0, inProgress: 0, completed: 0 }],
  page: 1, pageSize: 25, totalRows: 1, totalPages: 1,
  filters: { periods: [], routes: [], activityTypes: [], coordinators: [] },
  dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null }, ...overrides,
});
afterEach(() => jest.resetAllMocks());

it("muestra filas y ceros sin datos individuales", async () => {
  jest.mocked(getActivityTrackingReport).mockResolvedValue(page());
  render(<ActivityTrackingScreen />);
  const row = (await screen.findByText("Curso")).closest("tr")!;
  expect(within(row).getAllByText("0")).toHaveLength(3);
  expect(within(row).getByText("Ruta A")).toBeInTheDocument();
  expect(screen.queryByText("Estudiante")).not.toBeInTheDocument();
});

it("muestra que los ceros son parciales y avisa sobre datos antiguos", async () => {
  jest.mocked(getActivityTrackingReport).mockResolvedValue(page({ dataStatus: { partial: true, hubspotOutdated: true, oldestFetchedAtUtc: "2026-12-01T00:00:00Z" } }));
  render(<ActivityTrackingScreen />);
  expect(await screen.findByText(/cifras.*parciales/i)).toBeInTheDocument();
  expect(screen.getByText(/más de 24 horas/i)).toBeInTheDocument();
});

it("permite navegar y maneja una página posterior que queda vacía sin bucle", async () => {
  jest.mocked(getActivityTrackingReport).mockResolvedValueOnce(page({ totalRows: 26, totalPages: 2 }))
    .mockResolvedValueOnce(page({ page: 2, items: [], totalRows: 0, totalPages: 0 }))
    .mockResolvedValueOnce(page({ page: 1, items: [], totalRows: 0, totalPages: 0 }));
  render(<ActivityTrackingScreen />);
  fireEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
  await waitFor(() => expect(jest.mocked(getActivityTrackingReport)).toHaveBeenCalledTimes(3));
  expect(jest.mocked(getActivityTrackingReport).mock.calls.map(call => call[0])).toEqual([1, 2, 1]);
  expect(await screen.findByText("No hay actividades para mostrar.")).toBeInTheDocument();
});

it("muestra errores y permite reintentar", async () => {
  jest.mocked(getActivityTrackingReport).mockRejectedValueOnce(new Error("No fue posible consultar el reporte."))
    .mockResolvedValueOnce(page());
  render(<ActivityTrackingScreen />);
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible consultar");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Curso")).toBeInTheDocument();
});
