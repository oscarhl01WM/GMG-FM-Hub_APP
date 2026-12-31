import { fireEvent, render, screen } from "@testing-library/react";
import { getActivityCatalog } from "./activity-assignments-client";
import { ActivitySelector } from "./activity-selector";
jest.mock("./activity-assignments-client", () => ({ getActivityCatalog: jest.fn(), DirectAssignmentClientError: class extends Error {} }));
const getCatalog = jest.mocked(getActivityCatalog);
beforeEach(() => jest.resetAllMocks());
test("selecciona un homónimo con etiqueta autorizada sin mostrar IDs", async () => {
  getCatalog.mockResolvedValue({ items: [{ activityId: "private-id", typeId: "private-type", name: "Curso", typeName: "Tipo", presentationLabel: "Opción 2" }], page: 1, pageSize: 20, totalCount: 1, catalogRevision: "r" });
  const change = jest.fn(); render(<ActivitySelector selected={[]} onChange={change} />);
  fireEvent.click(await screen.findByRole("checkbox", { name: /Curso.*Tipo.*Opción 2/ }));
  expect(change.mock.calls[0][0][0].activityId).toBe("private-id");
  expect(screen.queryByText("private-id")).not.toBeInTheDocument();
});
test("una búsqueda conserva la selección y reinicia la página", async () => {
  getCatalog.mockResolvedValue({ items: [], page: 1, pageSize: 20, totalCount: 0, catalogRevision: "r" });
  const selected = [{ activityId: "a", name: "A", typeId: "t", typeName: "Tipo", presentationLabel: null }];
  const change = jest.fn(); render(<ActivitySelector selected={selected} onChange={change} />);
  await screen.findByText("No hay actividades disponibles para esta búsqueda.");
  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar actividades" }), { target: { value: "ñ" } });
  expect(change).not.toHaveBeenCalled();
});
