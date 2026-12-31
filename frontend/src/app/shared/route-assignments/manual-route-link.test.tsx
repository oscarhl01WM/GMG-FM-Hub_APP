import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ManualRouteLink, type ManualCandidatePage } from "./manual-route-link";

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); } });
});

const first: ManualCandidatePage = { candidateSetToken: "opaque-set", routeAssignmentVersion: "opaque-version", nextPage: 2,
  items: [{ activityAssignmentId: "secret-a", name: "Excel", typeName: "Curso", presentationLabel: "Opción 1", isExcluded: true }] };
const second: ManualCandidatePage = { ...first, nextPage: null,
  items: [{ activityAssignmentId: "secret-b", name: "Excel", typeName: "Curso", presentationLabel: "Opción 2", isExcluded: false }] };

it("permite identificar un espacio por vincular sin cambiar la etiqueta predeterminada", async () => {
  const props = { expectedVersion: "v", loadCandidates: jest.fn().mockResolvedValue({ ...first, nextPage: null }), onLink: jest.fn(), onUnlink: jest.fn() };
  const { rerender } = render(<ManualRouteLink unitName="Giras" pendingLabel="Por vincular" {...props} />);
  expect(screen.getByText("Por vincular")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Vincular actividad" })).toBeInTheDocument();
  rerender(<ManualRouteLink unitName="Giras" {...props} />);
  expect(screen.getByText("Pendiente")).toBeInTheDocument();
  await waitFor(() => expect(props.loadCandidates).toHaveBeenCalled());
});

it("agrupa las actividades asignadas y nuevas y actualiza los avisos al cambiar de opción", async () => {
  const load = jest.fn().mockResolvedValue({ ...first, nextPage: null, newActivities: [
    { activityId: "new-activity", name: "Otra actividad", typeName: "Curso", catalogRevision: "v1" },
  ] });
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onAssignNew={jest.fn()} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  expect(await screen.findByRole("group", { name: "Actividades ya asignadas" })).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Asignar una actividad nueva" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "Excel — Opción 1" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "Otra actividad" })).toBeInTheDocument();
  const select = screen.getByRole("combobox", { name: "Actividad compatible" });
  fireEvent.change(select, { target: { value: "secret-a" } });
  expect(screen.getByText(/Excluida de esta ruta/)).toBeInTheDocument();
  fireEvent.change(select, { target: { value: "new:new-activity" } });
  expect(screen.queryByText(/Excluida de esta ruta/)).not.toBeInTheDocument();
  expect(screen.getByText(/se asignará al estudiante/)).toBeInTheDocument();
});

it("permite asignar y vincular una actividad nueva en una unidad reservada", async () => {
  const assign = jest.fn().mockResolvedValue(undefined);
  const existing = jest.fn();
  const load = jest.fn().mockResolvedValue({ ...first, items: [], nextPage: null, newActivities: [
    { activityId: "new-activity", name: "Gira al museo", typeName: "Giras empresariales", catalogRevision: "catalog-v1" },
  ] });
  render(<ManualRouteLink unitName="Giras empresariales" expectedVersion="v" loadCandidates={load} onLink={existing} onAssignNew={assign} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  expect(await screen.findByRole("option", { name: /Gira al museo/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Guardar vínculo" })).toBeDisabled();
  fireEvent.change(screen.getByRole("combobox", { name: "Actividad compatible" }), { target: { value: "new:new-activity" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar vínculo" }));
  await waitFor(() => expect(assign).toHaveBeenCalledWith("new-activity", "opaque-version", "catalog-v1"));
  expect(existing).not.toHaveBeenCalled();
});

it("muestra la fecha de registro en hora de Costa Rica y maneja fechas inválidas", async () => {
  const load = jest.fn().mockResolvedValue({ ...first, nextPage: null, items: [
    { ...first.items[0], catalogDate: "2026-12-29T13:47:55.309582+00:00" },
    { ...second.items[0], catalogDate: "fecha-invalida" },
  ] });
  const { container } = render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  await screen.findByRole("option", { name: /Excel.*Opción 1/ });
  const select = screen.getByRole("combobox", { name: "Actividad compatible" });
  fireEvent.change(select, { target: { value: "secret-a" } });
  const date = screen.getByText(/29\/12\/2026, 7:47/);
  expect(date.parentElement).toHaveTextContent("Registrada:");
  fireEvent.change(select, { target: { value: "secret-b" } });
  expect(screen.getByText(/Fecha de registro no disponible/)).toBeInTheDocument();
  expect(container).not.toHaveTextContent("fecha-invalida");
  expect(container).not.toHaveTextContent("T13:47:55");
});

it("carga páginas del mismo conjunto y vincula una candidata excluida sin mostrar su identidad", async () => {
  const load = jest.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
  const link = jest.fn().mockResolvedValue(undefined);
  const { container } = render(<ManualRouteLink unitName="Curso" expectedVersion="original" loadCandidates={load} onLink={link} onUnlink={jest.fn()} />);
  expect(screen.getByRole("button", { name: "Vincular actividad" }).closest("header")).toContainElement(screen.getByRole("heading", { name: "Curso" }));
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  expect(await screen.findByRole("option", { name: /Excel.*Opción 1/ })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Actividad compatible" }), { target: { value: "secret-a" } });
  expect(screen.getByText(/Excluida de esta ruta/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
  expect(await screen.findByRole("option", { name: /Excel.*Opción 2/ })).toBeInTheDocument();
  expect(load).toHaveBeenNthCalledWith(2, "opaque-set", 2);
  expect(screen.getByRole("combobox", { name: "Actividad compatible" })).toHaveValue("secret-a");
  fireEvent.click(screen.getByRole("button", { name: "Guardar vínculo" }));
  await waitFor(() => expect(link).toHaveBeenCalledWith("secret-a", "opaque-version"));
  expect(container).not.toHaveTextContent("secret-a");
  expect(container).not.toHaveTextContent("opaque-set");
});

it("muestra una lista vacía y ofrece volver a consultar si falla la fuente", async () => {
  const load = jest.fn().mockRejectedValueOnce(new Error("failure")).mockResolvedValueOnce({ ...first, items: [], nextPage: null });
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/No se pudieron consultar/);
  fireEvent.click(screen.getByRole("button", { name: "Volver a consultar" }));
  expect(await screen.findByText(/No hay actividades compatibles asignadas a este negocio/)).toBeInTheDocument();
});

it("muestra la carga y una actividad oculta ya autorizada por el servidor", async () => {
  let resolve!: (value: ManualCandidatePage) => void;
  const load = jest.fn(() => new Promise<ManualCandidatePage>((done) => { resolve = done; }));
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  expect(screen.getByRole("status")).toHaveTextContent("Consultando");
  resolve({ ...first, nextPage: null, items: [{ ...first.items[0], name: "Actividad oculta", presentationLabel: null }] });
  expect(await screen.findByRole("option", { name: /Actividad oculta/ })).toBeInTheDocument();
});

it("impide mezclar páginas si cambia el conjunto", async () => {
  const load = jest.fn().mockResolvedValueOnce(first).mockResolvedValueOnce({ ...second, candidateSetToken: "changed" });
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  await screen.findByRole("option", { name: /Excel.*Opción 1/ });
  fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/cambió/);
  expect(screen.getByRole("button", { name: "Guardar vínculo" })).toBeDisabled();
  expect(screen.queryByRole("option", { name: /Excel.*Opción 2/ })).not.toBeInTheDocument();
});

it("rechaza una página que repite una candidata", async () => {
  const load = jest.fn().mockResolvedValue({ ...first, items: [first.items[0], first.items[0]], nextPage: null });
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/No se pudieron consultar/);
  expect(screen.getByRole("button", { name: "Guardar vínculo" })).toBeDisabled();
  expect(screen.queryByRole("option", { name: /Excel.*Opción 1/ })).not.toBeInTheDocument();
});

it("pide confirmación antes de desvincular y conserva la actividad", async () => {
  const unlink = jest.fn().mockResolvedValue(undefined);
  render(<ManualRouteLink unitName="Curso" linkedActivityName="Excel" expectedVersion="v" loadCandidates={jest.fn()} onLink={jest.fn()} onUnlink={unlink} />);
  expect(screen.getByRole("button", { name: "Desvincular actividad" }).closest("header")).toContainElement(screen.getByRole("heading", { name: "Curso" }));
  fireEvent.click(screen.getByRole("button", { name: "Desvincular actividad" }));
  expect(screen.getByRole("dialog", { name: "Desvincular Excel" })).toBeVisible();
  expect(screen.getByText(/seguirá asignada al negocio/)).toBeInTheDocument();
  expect(unlink).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar desvinculación" }));
  await waitFor(() => expect(unlink).toHaveBeenCalledWith("v"));
  expect(await screen.findByText(/La unidad quedó pendiente/)).toBeInTheDocument();
});

it("cierra la confirmación sin desvincular y devuelve el foco al botón", () => {
  const unlink = jest.fn();
  render(<ManualRouteLink unitName="Curso" linkedActivityName="Excel" expectedVersion="v" loadCandidates={jest.fn()} onLink={jest.fn()} onUnlink={unlink} />);
  const open = screen.getByRole("button", { name: "Desvincular actividad" });
  fireEvent.click(open);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(open).toHaveFocus();
  expect(unlink).not.toHaveBeenCalled();
});

it("mantiene el error en la confirmación si falla la desvinculación", async () => {
  const unlink = jest.fn().mockRejectedValue(new Error("conflict"));
  render(<ManualRouteLink unitName="Curso" linkedActivityName="Excel" expectedVersion="v" loadCandidates={jest.fn()} onLink={jest.fn()} onUnlink={unlink} />);
  fireEvent.click(screen.getByRole("button", { name: "Desvincular actividad" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar desvinculación" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo desvincular");
  expect(screen.getByRole("dialog", { name: "Desvincular Excel" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Confirmar desvinculación" })).toBeDisabled();
});

it("solicita una consulta nueva ante un conflicto de vinculación", async () => {
  const load = jest.fn().mockResolvedValue({ ...first, nextPage: null });
  const link = jest.fn().mockRejectedValue(new Error("private conflict"));
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={link} onUnlink={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  await screen.findByRole("option", { name: /Excel.*Opción 1/ });
  fireEvent.change(screen.getByRole("combobox", { name: "Actividad compatible" }), { target: { value: "secret-a" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar vínculo" }));
  expect(await screen.findByRole("alert")).not.toHaveTextContent("private conflict");
  expect(screen.getByRole("button", { name: "Guardar vínculo" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Volver a consultar" }));
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  expect(await screen.findByRole("combobox", { name: "Actividad compatible" })).toBeEnabled();
});
