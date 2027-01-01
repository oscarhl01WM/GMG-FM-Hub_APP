import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { BatchAssignment, type BatchCandidate } from "./batch-assignment";

const candidates: BatchCandidate[] = [
  { studentId: "hidden-1", name: "Ana", selected: true },
  { studentId: "hidden-2", name: "Luis", selected: false },
];
const routeVersions = [{ routeId: "route", versionId: "version-1", name: "Ruta", versionNumber: 1, isActive: true }];
const routeProps = { routeVersions, selectedVersionId: "version-1", onVersionSelect: jest.fn(), onRetrySelectedNames: jest.fn(),
  selectedStudents: [{ studentId: "hidden-1", name: "Ana", status: "ready" as const }] };

it("muestra especialidad y coordinación en la tabla de selección", () => {
  render(<BatchAssignment {...routeProps} candidates={[{ ...candidates[0], specialty: "Tecnología", coordination: "Norte" }]}
    selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={jest.fn()} />);
  expect(screen.getByRole("columnheader", { name: "Estudiante" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Tecnología" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Norte" })).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).toBeChecked();
});

it("mantiene los filtros en sus columnas y disponibles cuando no hay resultados", () => {
  const props = { ...routeProps, candidates, selectedCount: 1, selectionId: "selection", specialties: [], coordinators: [],
    onFilter: jest.fn(), onSelectionChange: jest.fn(), onReview: jest.fn() };
  const { rerender } = render(<BatchAssignment {...props} />);
  const search = screen.getByLabelText("Buscar estudiante");
  expect(within(screen.getByRole("columnheader", { name: "Estudiante" })).getByLabelText("Buscar estudiante")).toBe(search);
  expect(within(screen.getByRole("columnheader", { name: "Especialidad" })).getByLabelText("Especialidad")).toBeInTheDocument();
  expect(within(screen.getByRole("columnheader", { name: "Coordinación" })).getByLabelText("Coordinación")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Revisa la selección" })).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Estudiantes seleccionados" })).getByRole("button", { name: "Limpiar selección" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
  search.focus();
  rerender(<BatchAssignment {...props} candidates={[]} />);
  expect(screen.getByText("No hay estudiantes para estos filtros.")).toBeInTheDocument();
  expect(screen.getByLabelText("Buscar estudiante")).toHaveFocus();
  expect(screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" })).toBeDisabled();
});

it("permite desmarcar la página sin quitar estudiantes de otras páginas", async () => {
  const change = jest.fn().mockResolvedValue(undefined);
  render(<BatchAssignment {...routeProps} candidates={candidates.map(candidate => ({ ...candidate, selected: true }))}
    totalCandidates={3} selectedCount={3} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={change} onReview={jest.fn()} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "deselect", studentIds: ["hidden-1", "hidden-2"] }));
});

it("combina búsqueda y filtros, selecciona todo el resultado y conserva la selección manual", async () => {
  const filter = jest.fn().mockResolvedValue(undefined);
  const change = jest.fn().mockResolvedValue(undefined);
  const review = jest.fn();
  const { container, rerender } = render(<BatchAssignment {...routeProps} candidates={candidates} totalCandidates={3} selectedCount={3} selectionId="hidden-selection"
    specialties={[{ id: "special", name: "Tecnología" }]} coordinators={[{ id: "coord", name: "Coordinación" }]}
    onFilter={filter} onSelectionChange={change} onReview={review} />);
  fireEvent.change(screen.getByLabelText("Buscar estudiante"), { target: { value: "Ana" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Especialidad" }), { target: { value: "special" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Coordinación" }), { target: { value: "coord" } });
  expect(screen.queryByRole("button", { name: "Aplicar filtros" })).not.toBeInTheDocument();
  await waitFor(() => expect(filter).toHaveBeenCalledWith({ search: "Ana", specialty: "special", coordination: "coord" }, expect.any(AbortSignal)));
  const master = screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" });
  await waitFor(() => expect(master).toBeEnabled());
  expect(master).toBePartiallyChecked();
  fireEvent.click(master);
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "select", studentIds: ["hidden-1", "hidden-2"] }));
  rerender(<BatchAssignment {...routeProps} candidates={candidates.map(candidate => ({ ...candidate, selected: true }))} totalCandidates={3}
    selectedCount={3} selectionId="hidden-selection" specialties={[{ id: "special", name: "Tecnología" }]}
    coordinators={[{ id: "coord", name: "Coordinación" }]} onFilter={filter} onSelectionChange={change} onReview={review} />);
  expect(screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Seleccionar los 3 estudiantes que coinciden con los filtros" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "addFiltered", filter: { search: "Ana", specialty: "special", coordination: "coord" } }));
  rerender(<BatchAssignment {...routeProps} selectedStudents={[...routeProps.selectedStudents,
    { studentId: "hidden-2", name: "Luis", status: "ready" }, { studentId: "hidden-3", name: "Eva", status: "ready" }]}
    candidates={[candidates[0]]} selectedCount={3} selectionId="hidden-selection"
    specialties={[]} coordinators={[]} onFilter={filter} onSelectionChange={change} onReview={review} />);
  expect(screen.getByLabelText("Seleccionar Ana")).toBeChecked();
  expect(screen.getByText(/3 estudiantes seleccionados/)).toBeInTheDocument();
  expect(container).not.toHaveTextContent("hidden-");
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  expect(review).toHaveBeenCalledWith("hidden-selection", "version-1");
});

it("muestra seleccionados fuera de la página y permite quitarlos individualmente", async () => {
  const change = jest.fn().mockResolvedValue(undefined);
  render(<BatchAssignment {...routeProps} candidates={[candidates[0]]} selectedStudents={[...routeProps.selectedStudents,
    { studentId: "hidden-2", name: "Luis", status: "ready" }]}
    selectedCount={2} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={change} onReview={jest.fn()} />);
  const summary = screen.getByRole("region", { name: "Estudiantes seleccionados" });
  expect(summary).toHaveTextContent("2 estudiantes seleccionados · 1 fuera de la página visible");
  expect(within(summary).getByText("Luis")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Estudiantes disponibles" }).compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(within(summary).getByRole("button", { name: "Quitar Luis de la selección" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "deselect", studentIds: ["hidden-2"] }));
});

it("impide revisar nombres no disponibles y permite reintentarlos", () => {
  const retry = jest.fn();
  const review = jest.fn();
  render(<BatchAssignment {...routeProps} candidates={[]} selectedStudents={[{ studentId: "hidden-1", name: "Estudiante", status: "unavailable" }]}
    selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]} onRetrySelectedNames={retry}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={review} />);
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  expect(screen.getByText("Reintenta o quita los estudiantes cuyos nombres no están disponibles.")).toBeInTheDocument();
  expect(review).not.toHaveBeenCalled();
  expect(screen.getByText(/Nombre no disponible/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar nombres" }));
  expect(retry).toHaveBeenCalled();
});

it("distingue estudiantes con nombres iguales sin mostrar sus identificadores", () => {
  render(<BatchAssignment {...routeProps} candidates={[]} selectedStudents={[
    { studentId: "hidden-1", name: "Ana", status: "ready" }, { studentId: "hidden-2", name: "Ana", status: "ready" }]}
    selectedCount={2} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={jest.fn()} />);
  const summary = screen.getByRole("region", { name: "Estudiantes seleccionados" });
  expect(within(summary).getByRole("button", { name: "Quitar Ana — Opción 1 de la selección" })).toBeInTheDocument();
  expect(within(summary).getByRole("button", { name: "Quitar Ana — Opción 2 de la selección" })).toBeInTheDocument();
  expect(summary).not.toHaveTextContent("hidden-");
});

it("permite deseleccionar individualmente e informa errores sin borrar la selección", async () => {
  const change = jest.fn().mockRejectedValue(new Error("private error"));
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={change} onReview={jest.fn()} />);
  fireEvent.click(screen.getByLabelText("Seleccionar Ana"));
  expect(await screen.findByRole("alert")).toHaveTextContent(/No se pudo actualizar/);
  expect(screen.getByLabelText("Seleccionar Ana")).toBeChecked();
  expect(screen.getByRole("alert")).not.toHaveTextContent("private error");
});

it("permite seleccionar o deseleccionar desde la fila y procesa una sola vez la casilla", async () => {
  const change = jest.fn().mockResolvedValue(undefined);
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={change} onReview={jest.fn()} />);
  fireEvent.click(screen.getByText("Luis"));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "select", studentIds: ["hidden-2"] }));
  await waitFor(() => expect(screen.getByLabelText("Seleccionar Ana")).toBeEnabled());
  fireEvent.click(within(screen.getByRole("region", { name: "Estudiantes disponibles" })).getByText("Ana"));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "deselect", studentIds: ["hidden-1"] }));
  await waitFor(() => expect(screen.getByLabelText("Seleccionar Ana")).toBeEnabled());
  change.mockClear();
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
  await waitFor(() => expect(change).toHaveBeenCalledTimes(1));
  expect(change).toHaveBeenCalledWith({ kind: "deselect", studentIds: ["hidden-1"] });
});

it("no permite seleccionar una fila mientras los filtros se actualizan", () => {
  const change = jest.fn();
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={change} onReview={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Buscar estudiante"), { target: { value: "Luis" } });
  fireEvent.click(screen.getByText("Luis"));
  expect(change).not.toHaveBeenCalled();
});

it("muestra resultados y permite omitir reemplazos para el lote completo", () => {
  const decide = jest.fn();
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={2} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={jest.fn()}
    replacements={[{ studentId: "hidden-1", name: "Ana", routeName: "Ruta inicial", versionNumber: 1 }]}
    onReplacementDecision={decide} results={[{ studentId: "hidden-2", name: "Luis", message: "Sin permiso para asignar" }]} />);
  fireEvent.click(screen.getByRole("button", { name: "Continuar sin reemplazar" }));
  expect(decide).toHaveBeenCalledWith(false);
  expect(screen.getByText(/Luis.*Sin permiso para asignar/)).toBeInTheDocument();
});

it("evita seleccionar resultados anteriores si falla la actualización y permite reintentar", async () => {
  const filter = jest.fn().mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce(undefined);
  const change = jest.fn().mockResolvedValue(undefined);
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={filter} onSelectionChange={change} onReview={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Buscar estudiante"), { target: { value: "Otro" } });
  expect(screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" })).toBeDisabled();
  expect(await screen.findByRole("alert")).toHaveTextContent("Se muestran los resultados anteriores");
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar filtros" }));
  await waitFor(() => expect(screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" })).toBeEnabled());
  fireEvent.click(screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "select", studentIds: ["hidden-1", "hidden-2"] }));
});

it("aplica especialidad y coordinación automáticamente y conserva la selección", async () => {
  const filter = jest.fn().mockResolvedValue(undefined);
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection"
    specialties={[{ id: "special", name: "Tecnología" }]} coordinators={[{ id: "coord", name: "Norte" }]}
    onFilter={filter} onSelectionChange={jest.fn()} onReview={jest.fn()} />);
  fireEvent.change(screen.getByRole("combobox", { name: "Especialidad" }), { target: { value: "special" } });
  await waitFor(() => expect(filter).toHaveBeenCalledWith({ search: "", specialty: "special", coordination: null }, expect.any(AbortSignal)));
  fireEvent.change(screen.getByRole("combobox", { name: "Coordinación" }), { target: { value: "coord" } });
  await waitFor(() => expect(filter).toHaveBeenCalledWith({ search: "", specialty: "special", coordination: "coord" }, expect.any(AbortSignal)));
  expect(screen.getByRole("region", { name: "Estudiantes seleccionados" })).toHaveTextContent("Ana");
});

it("solicita nuevamente el reemplazo cuando cambia la revisión", () => {
  const replacements = [{ studentId: "hidden-1", name: "Ana", routeName: "Ruta inicial", versionNumber: 1 }];
  const props = { ...routeProps, candidates, selectedCount: 1, selectionId: "selection", specialties: [], coordinators: [],
    onFilter: jest.fn(), onSelectionChange: jest.fn(), onReview: jest.fn(), replacements, onReplacementDecision: jest.fn() };
  const { rerender } = render(<BatchAssignment {...props} replacementReviewId="preview-1" />);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByText("Negocios con una ruta vigente")).not.toBeInTheDocument();
  rerender(<BatchAssignment {...props} replacementReviewId="preview-2" />);
  expect(screen.getByText("Negocios con una ruta vigente")).toBeInTheDocument();
});

it("no permite revisar si la versión seleccionada dejó de estar activa", () => {
  const review = jest.fn();
  render(<BatchAssignment {...routeProps} routeVersions={routeVersions.map((item) => ({ ...item, isActive: false }))}
    candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={review} />);
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Selecciona una ruta activa para continuar.");
  expect(review).not.toHaveBeenCalled();
  expect(screen.getByText(/ya no está activa/)).toBeInTheDocument();
});

it("mantiene el botón disponible e impide iniciar una revisión durante otra operación", () => {
  const review = jest.fn();
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection" pagePending
    specialties={[]} coordinators={[]} onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={review} />);
  const button = screen.getByRole("button", { name: "Revisar selección" });
  expect(button).toBeEnabled();
  fireEvent.click(button);
  expect(screen.getByRole("alert")).toHaveTextContent("Espera a que termine la operación en curso.");
  expect(review).not.toHaveBeenCalled();
});


it("aclara los requisitos de revisión y evita duplicar el estado vacío", () => {
  const base = { ...routeProps, candidates: [], selectedStudents: [], selectedCount: 0, selectionId: "selection", specialties: [], coordinators: [],
    onFilter: jest.fn(), onSelectionChange: jest.fn(), onReview: jest.fn() };
  const { rerender } = render(<BatchAssignment {...base} selectedVersionId="" />);
  const summary = screen.getByRole("region", { name: "Estudiantes seleccionados" });
  expect(within(summary).getByText("Ningún estudiante seleccionado.")).toBeInTheDocument();
  expect(within(summary).queryByRole("button", { name: "Limpiar selección" })).not.toBeInTheDocument();
  expect(within(summary).queryByText(/0 estudiantes seleccionados/)).not.toBeInTheDocument();
  expect(screen.queryByText("Selecciona una ruta activa y al menos un estudiante para continuar.")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  expect(screen.getByText("Selecciona una ruta activa y al menos un estudiante para continuar.")).toBeInTheDocument();
  expect(base.onReview).not.toHaveBeenCalled();
  rerender(<BatchAssignment {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  expect(screen.getByText("Selecciona al menos un estudiante para continuar.")).toBeInTheDocument();
  rerender(<BatchAssignment {...base} selectedStudents={routeProps.selectedStudents} selectedCount={1} selectedVersionId="" />);
  expect(within(summary).getByRole("button", { name: "Limpiar selección" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  expect(screen.getByText("Selecciona una ruta activa para continuar.")).toBeInTheDocument();
  rerender(<BatchAssignment {...base} selectedStudents={routeProps.selectedStudents} selectedCount={1} />);
  expect(screen.getByRole("button", { name: "Revisar selección" })).toBeEnabled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Revisar selección" }));
  expect(base.onReview).toHaveBeenCalledWith("selection", "version-1");
});

it("identifica las filas seleccionadas y explica el alcance de la selección masiva", () => {
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={jest.fn()} />);
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" }).closest("tr")).toHaveClass("selectedRow");
  expect(screen.getByRole("checkbox", { name: "Seleccionar Luis" }).closest("tr")).not.toHaveClass("selectedRow");
  expect(screen.getByRole("checkbox", { name: "Seleccionar estudiantes de esta página" })).toBeInTheDocument();
  expect(screen.queryByText("La casilla del encabezado selecciona los estudiantes de esta página.")).not.toBeInTheDocument();
});
