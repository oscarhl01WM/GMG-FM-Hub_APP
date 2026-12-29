import { render, screen } from "@testing-library/react";
import { getStudents } from "@/shared/utils/students-api/students-api";
import { StudentsList } from "./students-list";

jest.mock("@/shared/utils/students-api/students-api", () => ({
  ...jest.requireActual("@/shared/utils/students-api/students-api"),
  getStudents: jest.fn(),
}));

afterEach(() => jest.resetAllMocks());

it("advierte cuando la lista y los filtros son parciales y hay datos antiguos", async () => {
  jest.mocked(getStudents).mockResolvedValue({
    items: [], page: 1, totalPages: 0, total: 0, coordinationOptions: [], selectedCoordination: null,
    dataStatus: { partial: true, hubspotOutdated: true, oldestFetchedAtUtc: "2026-12-27T00:00:00Z" },
  });
  render(<StudentsList />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/lista.*filtros.*totales.*parciales/i);
  expect(screen.getByRole("alert")).toHaveTextContent(/más de 24 horas/i);
});

it("no muestra advertencia con datos disponibles y sin falla", async () => {
  jest.mocked(getStudents).mockResolvedValue({
    items: [], page: 1, totalPages: 0, total: 0, coordinationOptions: [], selectedCoordination: null,
    dataStatus: { partial: false, hubspotOutdated: false, oldestFetchedAtUtc: null },
  });
  render(<StudentsList />);
  expect(await screen.findByText(/no hay estudiantes/i)).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
