import { fireEvent, render, screen, within } from "@testing-library/react";
import { RouteUnitList, type ReviewRequirement } from "./route-unit-list";

const units: ReviewRequirement[] = [
  { unitId: "private-unit-1", typeName: "Curso", disposition: "reuse", activityId: "private-a", activityName: "Excel", catalogDate: "10/01/2026", presentationLabel: "Opción 1", approvalState: "approved" },
  { unitId: "private-unit-2", typeName: "Curso", disposition: "reuse", activityId: "private-b", activityName: "Excel", catalogDate: "10/01/2026", presentationLabel: "Opción 2", approvalState: "not_approved" },
  { unitId: "private-unit-3", typeName: "Taller", disposition: "pending" },
];

it("muestra cada espacio, su estado y etiquetas distintas sin exponer identidades", () => {
  const remove = jest.fn();
  const { container, rerender } = render(<RouteUnitList units={units} onExclude={remove} />);
  const first = screen.getByRole("listitem", { name: /Excel.*Opción 1/ });
  expect(within(first).queryByText(/Registrada:/)).not.toBeInTheDocument();
  expect(within(first).getByText("Aprobada")).toBeInTheDocument();
  expect(screen.getByText("No aprobada")).toBeInTheDocument();
  expect(screen.getByText("Pendiente")).toBeInTheDocument();
  expect(screen.getByText(/se pueden completar desde la ficha del estudiante/)).toBeInTheDocument();
  expect(container).not.toHaveTextContent("private-");
  fireEvent.click(within(first).getByRole("button", { name: /Quitar Excel/ }));
  expect(remove).toHaveBeenCalledWith("private-a");
  rerender(<RouteUnitList units={[units[1], units[0], units[2]]} onExclude={remove} />);
  expect(screen.getByRole("listitem", { name: /Excel.*Opción 1/ })).toHaveTextContent("Aprobada");
});

it("no inventa aprobación o fecha y comunica cuando faltan detalles", () => {
  render(<RouteUnitList units={[{ ...units[0], catalogDate: null, approvalState: null }]} />);
  expect(screen.getByText(/Sin más detalles disponibles/)).toBeInTheDocument();
  expect(screen.queryByText("Aprobada")).not.toBeInTheDocument();
  expect(screen.queryByText(/Registrada:/)).not.toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("permite deshabilitar el retiro mientras se actualiza la revisión", () => {
  render(<RouteUnitList units={units} onExclude={jest.fn()} disabled />);
  expect(screen.getAllByRole("button")).toHaveLength(2);
  screen.getAllByRole("button").forEach((button) => expect(button).toBeDisabled());
});

it("distingue actividades con el mismo nombre y tipos diferentes", () => {
  render(<RouteUnitList units={[units[0], { ...units[1], typeName: "Taller", presentationLabel: null }]} onExclude={jest.fn()} />);
  expect(screen.getByRole("listitem", { name: /Excel.*Curso/ })).toHaveTextContent("Curso");
  expect(screen.getByRole("listitem", { name: /Excel.*Taller/ })).toHaveTextContent("Taller");
});
