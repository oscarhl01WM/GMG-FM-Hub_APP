import { fireEvent, render, screen } from "@testing-library/react";
import { OrderedActivitySelection } from "./ordered-activity-selection";
import { useState } from "react";
import type { CatalogActivity } from "./activity-assignments-client";
const activities: CatalogActivity[] = ["A", "B"].map(name => ({ activityId: name, name, typeId: "t", typeName: "Tipo", presentationLabel: null }));
test("el orden visible cambia con botones accesibles y quitar solo edita la selección", () => {
  const change = jest.fn();
  render(<OrderedActivitySelection activities={activities} onChange={change} />);
  fireEvent.click(screen.getByRole("button", { name: "Subir B" }));
  expect(change.mock.calls[0][0].map((x: { name: string }) => x.name)).toEqual(["B", "A"]);
  fireEvent.click(screen.getByRole("button", { name: "Quitar A" }));
  expect(change.mock.calls[1][0].map((x: { name: string }) => x.name)).toEqual(["B"]);
});
test("no permite cambios mientras se confirma", () => {
  render(<OrderedActivitySelection activities={activities} onChange={jest.fn()} disabled />);
  expect(screen.getByRole("button", { name: "Quitar A" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Subir B" })).toBeDisabled();
});
test("anuncia la posición nueva sin depender de arrastrar", () => {
  function Harness() { const [items, setItems] = useState(activities); return <OrderedActivitySelection activities={items} onChange={setItems} />; }
  render(<Harness />); fireEvent.click(screen.getByRole("button", { name: "Subir B" }));
  expect(screen.getByRole("status")).toHaveTextContent("Orden actual: 1. B; 2. A");
  expect(screen.getByRole("button", { name: "Bajar B" })).toHaveFocus();
});
