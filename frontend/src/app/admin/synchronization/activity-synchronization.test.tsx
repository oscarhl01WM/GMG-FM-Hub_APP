import { fireEvent, render, screen } from "@testing-library/react";
import { synchronizeActivities } from "@/app/shared/activities/activities-client";
import { ActivitySynchronization } from "./activity-synchronization";

jest.mock("@/app/shared/activities/activities-client", () => ({ synchronizeActivities: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

it("muestra el resultado y tipos omitidos", async () => {
  jest.mocked(synchronizeActivities).mockResolvedValue({ status: "empty", processedTypes: 0, updatedTypes: 0,
    failedTypes: 0, errors: [], skippedTypes: 1, skipped: [{ typeName: "Curso", code: "missing_default_criterion", message: "Falta el criterio" }] });
  render(<ActivitySynchronization />);
  fireEvent.click(screen.getByRole("button", { name: "Sincronizar actividades" }));
  expect(await screen.findByText("Curso: Falta el criterio")).toBeInTheDocument();
});

it("comunica fallas al sincronizar", async () => {
  jest.mocked(synchronizeActivities).mockRejectedValue(new Error("No fue posible sincronizar."));
  render(<ActivitySynchronization />);
  fireEvent.click(screen.getByRole("button", { name: "Sincronizar actividades" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No fue posible sincronizar.");
});
