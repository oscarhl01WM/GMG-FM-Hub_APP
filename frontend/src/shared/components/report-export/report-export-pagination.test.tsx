import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StudentRouteProgressScreen } from "@/app/shared/queries/student-route-progress/student-route-progress-screen";
import { ActivityTrackingScreen } from "@/app/shared/queries/activity-tracking/activity-tracking-screen";
import { StudentActivityResultsScreen } from "@/app/shared/queries/student-activity-results/student-activity-results-screen";
import { getStudentRouteProgress } from "@/app/shared/queries/student-route-progress/student-route-progress-client";
import { getActivityTrackingReport } from "@/app/shared/queries/activity-tracking/activity-tracking-client";
import { getStudentActivityResults } from "@/app/shared/queries/student-activity-results/student-activity-results-client";
import { requestReportExport } from "@/shared/utils/report-export/report-export-client";

jest.mock("@/app/shared/queries/student-route-progress/student-route-progress-client", () => ({ getStudentRouteProgress: jest.fn() }));
jest.mock("@/app/shared/queries/activity-tracking/activity-tracking-client", () => ({ getActivityTrackingReport: jest.fn() }));
jest.mock("@/app/shared/queries/student-activity-results/student-activity-results-client", () => ({ getStudentActivityResults: jest.fn() }));
jest.mock("@/shared/utils/report-export/report-export-client", () => ({
  requestReportExport: jest.fn(), downloadReportExport: jest.fn(), ReportExportError: class extends Error {},
}));

afterEach(() => jest.resetAllMocks());

it.each(["student-route-progress", "activity-tracking", "student-activity-results"] as const)(
  "exporta el resultado completo desde la segunda página de %s", async (report) => {
    jest.mocked(requestReportExport).mockResolvedValue({ state: "ready", blob: new Blob(["xlsx"]) });
    jest.mocked(getStudentRouteProgress).mockImplementation(async (page) => ({
      items: [{ rowId: String(page), student: { state: "available", value: "Persona página " + page },
        identification: { state: "missing" }, specialty: { state: "missing" }, coordination: { state: "missing" },
        period: { state: "missing" }, businessState: "Activo",
        currentRoute: { status: "no_route", name: null, versionId: null, versionNumber: null },
        routeProgress: { status: "no_route", completed: null, total: null, percentage: 0 }, trackingStatus: "no_route" }],
      page, pageSize: 25, totalItems: 27, totalPages: 2, pageAdjusted: false,
      filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
      dataStatus: { partial: false, outdated: false },
    }));
    jest.mocked(getActivityTrackingReport).mockImplementation(async (page) => ({
      items: [{ routeId: null, routeName: "Sin ruta", activityId: String(page), activityName: "Actividad página " + page,
        activityTypeId: "type", activityTypeName: "Tipo", assigned: 1, inProgress: 0, completed: 0 }],
      page, pageSize: 25, totalRows: 27, totalPages: 2,
      filters: { periods: [], routes: [], activityTypes: [], coordinators: [] },
      dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null },
    }));
    jest.mocked(getStudentActivityResults).mockImplementation(async (page) => ({
      items: [{ rowId: String(page), student: { state: "available", value: "Persona página " + page },
        identification: { state: "missing" }, businessState: "Activo", period: { state: "missing" },
        coordination: { state: "missing" }, activity: { name: "Curso", type: "Tipo" }, route: { state: "none" },
        criterion: { state: "missing" }, capture: { state: "missing" }, activityCompletion: { state: "missing" },
        result: { state: "missing" }, modules: { state: "available", items: [] }, fields: { state: "available", items: [] } }],
      page, pageSize: 25, totalItems: 27, totalPages: 2, pageAdjusted: false,
      filters: { periods: [], routes: [], coordinations: [] }, selectedCoordination: "all",
      dataStatus: { partial: false, outdated: false, oldestAffectedAtUtc: null },
    }));
    const screenToRender = report === "student-route-progress" ? <StudentRouteProgressScreen /> :
      report === "activity-tracking" ? <ActivityTrackingScreen /> : <StudentActivityResultsScreen />;
    render(screenToRender);
    const name = report === "activity-tracking" ? "Actividad página " : "Persona página ";
    await screen.findByText(name + "1");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    await screen.findByText(name + "2");
    fireEvent.click(screen.getByRole("button", { name: "Exportar a Excel" }));
    await waitFor(() => expect(requestReportExport).toHaveBeenCalledTimes(1));
    const [requestedReport, request] = jest.mocked(requestReportExport).mock.calls[0];
    expect(requestedReport).toBe(report);
    expect(request.filters).not.toHaveProperty("page");
    expect(request.filters).not.toHaveProperty("pageSize");
    expect(request.columns.length).toBeGreaterThan(0);
  },
);
