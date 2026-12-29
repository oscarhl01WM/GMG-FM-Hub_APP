import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouteReview, type RouteReviewData } from "./route-review";

const review: RouteReviewData = {
  previewId: "preview-1", routeName: "Ruta inicial", versionNumber: 2,
  activities: [
    { unitId: "unit-1", activityId: "secret-a", name: "Excel", typeName: "Curso", disposition: "reuse", wasAssigned: true, presentationLabel: "Opción 1" },
    { unitId: "unit-2", activityId: "secret-b", name: "Excel", typeName: "Curso", disposition: "create", presentationLabel: "Opción 2" },
  ],
  requirements: [{ unitId: "unit-3", typeName: "Taller", disposition: "pending" }],
};

it("no muestra fechas de registro en la revisión de actividades y espacios", () => {
  const dated: RouteReviewData = { ...review, activities: [
    { ...review.activities[0], catalogDate: "2026-12-28T16:41:31.022344+00:00" },
    { ...review.activities[1], catalogDate: "fecha-invalida" },
  ], requirements: [{ unitId: "unit-3", typeName: "Taller", disposition: "reuse", activityName: "Taller inicial", catalogDate: "2026-12-28T16:41:31Z" }] };
  const { container } = render(<RouteReview initialReview={dated} onExclude={jest.fn()} onConfirm={jest.fn()} onCancel={jest.fn()} />);
  expect(container).not.toHaveTextContent("T16:41:31");
  expect(container).not.toHaveTextContent("fecha-invalida");
  expect(container).not.toHaveTextContent("Registrada:");
});

it("permite quitar un curso y confirma únicamente la revisión actualizada", async () => {
  const updated: RouteReviewData = { ...review, previewId: "preview-2", activities: [
    { ...review.activities[0], disposition: "excluded" }, review.activities[1],
  ] };
  const remove = jest.fn().mockResolvedValue(updated);
  const confirm = jest.fn().mockResolvedValue(undefined);
  const { container } = render(<RouteReview initialReview={review} onExclude={remove} onConfirm={confirm} onCancel={jest.fn()} />);
  const activity = screen.getByRole("listitem", { name: /Excel.*Opción 1/ });
  fireEvent.click(within(activity).getByRole("button", { name: /Quitar/ }));
  expect(remove).toHaveBeenCalledWith("preview-1", "secret-a");
  expect(await screen.findByText(/sigue asignada al negocio/i)).toBeInTheDocument();
  expect(screen.getAllByText("Pendiente").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Confirmar asignación" }));
  await waitFor(() => expect(confirm).toHaveBeenCalledWith("preview-2"));
  expect(container).not.toHaveTextContent("secret-a");
  expect(container).not.toHaveTextContent("secret-b");
  expect(review.activities[0].disposition).toBe("reuse");
});

it("no confirma mientras se actualiza la revisión y permite cancelar sin cambios", async () => {
  let resolve!: (value: RouteReviewData) => void;
  const remove = jest.fn(() => new Promise<RouteReviewData>((done) => { resolve = done; }));
  const confirm = jest.fn();
  const cancel = jest.fn();
  render(<RouteReview initialReview={review} onExclude={remove} onConfirm={confirm} onCancel={cancel} />);
  fireEvent.click(within(screen.getByRole("listitem", { name: /Excel.*Opción 2/ })).getByRole("button", { name: /Quitar/ }));
  expect(screen.getByRole("button", { name: "Confirmar asignación" })).toBeDisabled();
  resolve(review);
  await waitFor(() => expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(cancel).toHaveBeenCalled();
  expect(confirm).not.toHaveBeenCalled();
});

it("informa errores de actualización sin confirmar y conserva la revisión anterior", async () => {
  const remove = jest.fn().mockRejectedValue(new Error("falló"));
  const confirm = jest.fn();
  render(<RouteReview initialReview={review} onExclude={remove} onConfirm={confirm} onCancel={jest.fn()} />);
  fireEvent.click(within(screen.getByRole("listitem", { name: /Excel.*Opción 1/ })).getByRole("button", { name: /Quitar/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/No se pudo actualizar/);
  expect(screen.getByRole("button", { name: "Confirmar asignación" })).toBeDisabled();
  expect(confirm).not.toHaveBeenCalled();
  expect(screen.getByText("Opción 1")).toBeInTheDocument();
});

it("permite excluir una actividad existente vinculada a un espacio", async () => {
  const withLinked: RouteReviewData = { ...review, requirements: [{ unitId: "unit-3", typeName: "Taller", disposition: "reuse", activityId: "secret-c", activityName: "Taller inicial" }] };
  const updated: RouteReviewData = { ...review, excludedActivities: [{ activityId: "secret-c", name: "Taller inicial", typeName: "Taller", wasAssigned: true }] };
  const remove = jest.fn().mockResolvedValue(updated);
  render(<RouteReview initialReview={withLinked} onExclude={remove} onConfirm={jest.fn()} onCancel={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Quitar Taller inicial/ }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith("preview-1", "secret-c"));
  expect(await screen.findByText(/sigue asignada al negocio/i)).toBeInTheDocument();
});

it("impide un nuevo intento desde una confirmación cuyo resultado es desconocido", async () => {
  const confirm = jest.fn().mockRejectedValue(new Error("timeout"));
  render(<RouteReview initialReview={review} onExclude={jest.fn()} onConfirm={confirm} onCancel={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Confirmar asignación" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/Revisa el estado/);
  expect(screen.getByRole("button", { name: "Confirmar asignación" })).toBeDisabled();
});
