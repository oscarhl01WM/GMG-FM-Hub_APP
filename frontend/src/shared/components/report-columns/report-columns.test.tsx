import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ReportColumns, type ReportColumnOption } from "./report-columns";

const columns: ReportColumnOption[] = [
  { id: "student", label: "Estudiante" },
  { id: "identification", label: "Identificación" },
  { id: "route", label: "Ruta" },
];

function Example() {
  const [selected, setSelected] = useState(["student", "identification", "route"]);
  return <ReportColumns columns={columns} selected={selected} onChange={setSelected} />;
}

describe("ReportColumns", () => {
  it("permite quitar y volver a agregar columnas en el orden original", () => {
    render(<Example />);
    fireEvent.click(screen.getByText("Columnas"));
    const student = screen.getByRole("checkbox", { name: "Columna: Estudiante" });
    fireEvent.click(student);
    expect(student).not.toBeChecked();
    fireEvent.click(student);
    expect(student).toBeChecked();
  });

  it("mantiene al menos una columna y explica la restricción", () => {
    render(<Example />);
    fireEvent.click(screen.getByText("Columnas"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Identificación" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Ruta" }));
    expect(screen.getByRole("checkbox", { name: "Columna: Estudiante" })).toBeDisabled();
    expect(screen.getByText("Selecciona al menos una columna.")).toBeInTheDocument();
  });

  it("restablece la selección inicial al desmontar y abrir de nuevo", () => {
    const first = render(<Example />);
    fireEvent.click(screen.getByText("Columnas"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Ruta" }));
    first.unmount();

    render(<Example />);
    fireEvent.click(screen.getByText("Columnas"));
    expect(screen.getByRole("checkbox", { name: "Columna: Ruta" })).toBeChecked();
  });

  it("mantiene el orden del catálogo al agregar una columna", () => {
    const onChange = jest.fn();
    render(<ReportColumns columns={columns} selected={["identification", "route"]} onChange={onChange} />);
    fireEvent.click(screen.getByText("Columnas"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Columna: Estudiante" }));
    expect(onChange).toHaveBeenCalledWith(["student", "identification", "route"]);
  });

  it("permite enfocar el control nativo con teclado", () => {
    render(<Example />);
    const trigger = screen.getByText("Columnas");
    trigger.focus();
    expect(trigger).toHaveFocus();
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("cierra con Escape y devuelve el foco al botón", () => {
    render(<Example />);
    const trigger = screen.getByRole("button", { name: "Columnas" });
    fireEvent.click(trigger);
    const option = screen.getByRole("checkbox", { name: "Columna: Estudiante" });
    option.focus();
    fireEvent.keyDown(option, { key: "Escape" });
    expect(screen.queryByRole("checkbox", { name: "Columna: Estudiante" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("expone los controles como un grupo con etiquetas", () => {
    render(<Example />);
    fireEvent.click(screen.getByText("Columnas"));
    const group = screen.getByRole("group", { name: "Columnas visibles" });
    expect(within(group).getAllByRole("checkbox")).toHaveLength(3);
  });
});
