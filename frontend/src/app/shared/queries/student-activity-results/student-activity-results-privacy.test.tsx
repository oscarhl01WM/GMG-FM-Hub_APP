import { render, screen } from "@testing-library/react";
import { getStudentActivityResults } from "./student-activity-results-client";
import { StudentActivityResultsScreen } from "./student-activity-results-screen";

jest.mock("./student-activity-results-client", () => ({ getStudentActivityResults: jest.fn() }));

it("no conserva datos cuando la sesión es rechazada", async () => {
  jest.mocked(getStudentActivityResults).mockRejectedValue(new Error("Inicia sesión con una cuenta autorizada"));
  render(<StudentActivityResultsScreen />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Inicia sesión");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});
