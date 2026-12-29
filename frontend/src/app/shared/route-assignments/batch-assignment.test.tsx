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
  expect(screen.getByRole("columnheader", { name: "Estudiante / negocio" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Tecnología" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Norte" })).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).toBeChecked();
});

it("combina búsqueda y filtros, selecciona todo el resultado y conserva la selección manual", async () => {
  const filter = jest.fn().mockResolvedValue(undefined);
  const change = jest.fn().mockResolvedValue(undefined);
  const review = jest.fn();
  const { container, rerender } = render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={3} selectionId="hidden-selection"
    specialties={[{ id: "special", name: "Tecnología" }]} coordinators={[{ id: "coord", name: "Coordinación" }]}
    onFilter={filter} onSelectionChange={change} onReview={review} />);
  fireEvent.change(screen.getByLabelText("Buscar negocio"), { target: { value: "Ana" } });
  fireEvent.change(screen.getByLabelText("Especialidad"), { target: { value: "special" } });
  fireEvent.change(screen.getByLabelText("Coordinación"), { target: { value: "coord" } });
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  await waitFor(() => expect(filter).toHaveBeenCalledWith({ search: "Ana", specialty: "special", coordination: "coord" }));
  fireEvent.click(screen.getByRole("button", { name: "Seleccionar todos los resultados" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "addFiltered", filter: { search: "Ana", specialty: "special", coordination: "coord" } }));
  fireEvent.click(screen.getByRole("button", { name: "Quitar los agregados por filtro" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "removeFiltered", filter: { search: "Ana", specialty: "special", coordination: "coord" } }));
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

it("muestra seleccionados fuera de la página y permite quitar uno o limpiar todos", async () => {
  const change = jest.fn().mockResolvedValue(undefined);
  render(<BatchAssignment {...routeProps} candidates={[candidates[0]]} selectedStudents={[...routeProps.selectedStudents,
    { studentId: "hidden-2", name: "Luis", status: "ready" }]}
    selectedCount={2} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={change} onReview={jest.fn()} />);
  const summary = screen.getByRole("region", { name: "Estudiantes seleccionados" });
  expect(summary).toHaveTextContent("2 estudiantes seleccionados · 1 fuera de la página visible");
  expect(within(summary).getByText("Luis")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Negocios disponibles" }).compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(within(summary).getByRole("button", { name: "Quitar Luis de la selección" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "deselect", studentIds: ["hidden-2"] }));
  fireEvent.click(within(summary).getByRole("button", { name: "Limpiar selección" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "deselect", studentIds: ["hidden-1", "hidden-2"] }));
});

it("impide revisar nombres no disponibles y permite reintentarlos", () => {
  const retry = jest.fn();
  render(<BatchAssignment {...routeProps} candidates={[]} selectedStudents={[{ studentId: "hidden-1", name: "Estudiante", status: "unavailable" }]}
    selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]} onRetrySelectedNames={retry}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={jest.fn()} />);
  expect(screen.getByRole("button", { name: "Revisar selección" })).toBeDisabled();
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

it("selecciona según el último filtro aplicado cuando la edición de filtros falla", async () => {
  const filter = jest.fn().mockRejectedValue(new Error("unavailable"));
  const change = jest.fn().mockResolvedValue(undefined);
  render(<BatchAssignment {...routeProps} candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={filter} onSelectionChange={change} onReview={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Buscar negocio"), { target: { value: "Otro" } });
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Seleccionar todos los resultados" }));
  await waitFor(() => expect(change).toHaveBeenCalledWith({ kind: "addFiltered", filter: { search: "", specialty: null, coordination: null } }));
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
  render(<BatchAssignment {...routeProps} routeVersions={routeVersions.map((item) => ({ ...item, isActive: false }))}
    candidates={candidates} selectedCount={1} selectionId="selection" specialties={[]} coordinators={[]}
    onFilter={jest.fn()} onSelectionChange={jest.fn()} onReview={jest.fn()} />);
  expect(screen.getByRole("button", { name: "Revisar selección" })).toBeDisabled();
  expect(screen.getByText(/ya no está activa/)).toBeInTheDocument();
});
