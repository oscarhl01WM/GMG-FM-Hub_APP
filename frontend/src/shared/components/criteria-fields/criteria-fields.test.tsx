import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { CriteriaFields, type ActivityCriterion } from "./criteria-fields";

function Example({ allowEmpty = true, allowModules = true }: { allowEmpty?: boolean; allowModules?: boolean }) {
  const [criteria, setCriteria] = useState<ActivityCriterion[]>([]);
  return <><CriteriaFields value={criteria} onChange={setCriteria} allowEmpty={allowEmpty} allowModules={allowModules} /><output>{JSON.stringify(criteria)}</output></>;
}

it("selecciona solo un criterio y propone 70 para nota mínima", () => {
  render(<Example />);
  fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  expect(screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" })).toHaveValue(70);
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  expect(screen.getByText('[{"kind":"attendance","minimum":null}]')).toBeInTheDocument();
});

it("permite quitar criterio solo cuando se admite y excluye módulos para módulos", () => {
  render(<Example allowEmpty={false} allowModules={false} />);
  expect(screen.queryByRole("radio", { name: "Sin criterio" })).not.toBeInTheDocument();
  expect(screen.queryByRole("radio", { name: "Completitud de módulos" })).not.toBeInTheDocument();
});

it("restringe la entrada de nota a dos decimales y 0 a 100", () => {
  render(<Example />);
  fireEvent.click(screen.getByRole("radio", { name: "Nota mínima" }));
  const input = screen.getByRole("spinbutton", { name: "Nota mínima (0 a 100)" });
  expect(input).toHaveAttribute("min", "0");
  expect(input).toHaveAttribute("max", "100");
  expect(input).toHaveAttribute("step", "0.01");
});


it("permite seleccionar y quitar un criterio en la vista de tarjetas", () => {
  function CardsExample() {
    const [criteria, setCriteria] = useState<ActivityCriterion[]>([]);
    return <><CriteriaFields value={criteria} onChange={setCriteria} variant="cards" /><output>{JSON.stringify(criteria)}</output></>;
  }
  render(<CardsExample />);
  fireEvent.click(screen.getByRole("radio", { name: "Asistencia" }));
  expect(screen.getByText('[{"kind":"attendance","minimum":null}]')).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Sin criterio" }));
  expect(screen.getByText("[]")).toBeInTheDocument();
});
