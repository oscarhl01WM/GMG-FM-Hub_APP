import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { getActivityTrackingReport, type ReportPage } from "./activity-tracking-client";
import { ActivityTrackingScreen } from "./activity-tracking-screen";

jest.mock("./activity-tracking-client", () => ({ getActivityTrackingReport: jest.fn() }));
const page = (name = "Curso", overrides: Partial<ReportPage> = {}): ReportPage => ({
  items: [{ routeId: "route", routeName: "Ruta A", activityId: "activity", activityName: name, activityTypeId: "type", activityTypeName: "Tipo", assigned: 0, inProgress: 0, completed: 0 }],
  page: 1, pageSize: 25, totalRows: 26, totalPages: 2,
  filters: { periods: [{ value: "2026", label: "2026" }, { value: "2027", label: "2027" }],
    routes: [{ id: "route", name: "Ruta A" }], activityTypes: [{ id: "type", name: "Tipo" }], coordinators: [{ id: "token", name: "Norte" }] },
  dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null }, ...overrides,
});
afterEach(() => jest.resetAllMocks());

it("combina filtros y vuelve a la primera página", async () => {
  jest.mocked(getActivityTrackingReport).mockImplementation(async current => page("Curso", { page: current }));
  render(<ActivityTrackingScreen />);
  fireEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
  await screen.findByText("Página 2 de 2");
  fireEvent.change(screen.getByLabelText("Período de permanencia"), { target: { value: "2026" } });
  await waitFor(() => expect(jest.mocked(getActivityTrackingReport)).toHaveBeenLastCalledWith(1, 25, expect.any(AbortSignal), expect.objectContaining({ period: "2026" })));
  fireEvent.change(screen.getByLabelText("Ruta"), { target: { value: "without" } });
  fireEvent.change(screen.getByLabelText("Tipo de actividad"), { target: { value: "type" } });
  fireEvent.change(screen.getByLabelText("Coordinación"), { target: { value: "token" } });
  await waitFor(() => expect(jest.mocked(getActivityTrackingReport)).toHaveBeenLastCalledWith(1, 25, expect.any(AbortSignal),
    { period: "2026", route: "without", activityTypeId: "type", coordinatorId: "token" }));
});

it("descarta respuestas anteriores y mantiene los avisos de la consulta vigente", async () => {
  let first!: (value: ReportPage) => void;
  let second!: (value: ReportPage) => void;
  jest.mocked(getActivityTrackingReport).mockResolvedValueOnce(page())
    .mockImplementationOnce(() => new Promise(resolve => { first = resolve; }))
    .mockImplementationOnce(() => new Promise(resolve => { second = resolve; }));
  render(<ActivityTrackingScreen />);
  await screen.findByText("Curso");
  fireEvent.change(screen.getByLabelText("Período de permanencia"), { target: { value: "2026" } });
  fireEvent.change(screen.getByLabelText("Período de permanencia"), { target: { value: "2027" } });
  await act(async () => second(page("Actual", { dataStatus: { partial: true, hubspotOutdated: true, oldestFetchedAtUtc: null } })));
  expect(await screen.findByText("Actual")).toBeInTheDocument();
  expect(screen.getByText(/cifras.*parciales/i)).toBeInTheDocument();
  expect(screen.getByText(/más de 24 horas/i)).toBeInTheDocument();
  await act(async () => first(page("Obsoleta")));
  expect(screen.queryByText("Obsoleta")).not.toBeInTheDocument();
});
