import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ManualRouteLink, type ManualCandidatePage } from "./manual-route-link";

const first: ManualCandidatePage = { candidateSetToken: "opaque-set", routeAssignmentVersion: "opaque-version", nextPage: 2,
  items: [{ activityAssignmentId: "secret-a", name: "Excel", typeName: "Curso", presentationLabel: "Opción 1", isExcluded: true }] };
const second: ManualCandidatePage = { ...first, nextPage: null,
  items: [{ activityAssignmentId: "secret-b", name: "Excel", typeName: "Curso", presentationLabel: "Opción 2", isExcluded: false }] };

it("carga páginas del mismo conjunto y vincula una candidata excluida sin mostrar su identidad", async () => {
  const load = jest.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
  const link = jest.fn().mockResolvedValue(undefined);
  const { container } = render(<ManualRouteLink unitName="Curso" expectedVersion="original" loadCandidates={load} onLink={link} onUnlink={jest.fn()} />);
  expect(await screen.findByLabelText(/Excel.*Opción 1/)).toBeInTheDocument();
  expect(screen.getByText(/Excluida de esta ruta/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
  expect(await screen.findByLabelText(/Excel.*Opción 2/)).toBeInTheDocument();
  expect(load).toHaveBeenNthCalledWith(2, "opaque-set", 2);
  fireEvent.click(screen.getByLabelText(/Excel.*Opción 1/));
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  await waitFor(() => expect(link).toHaveBeenCalledWith("secret-a", "opaque-version"));
  expect(container).not.toHaveTextContent("secret-a");
  expect(container).not.toHaveTextContent("opaque-set");
});

it("muestra una lista vacía y ofrece volver a consultar si falla la fuente", async () => {
  const load = jest.fn().mockRejectedValueOnce(new Error("failure")).mockResolvedValueOnce({ ...first, items: [], nextPage: null });
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/No se pudieron consultar/);
  fireEvent.click(screen.getByRole("button", { name: "Volver a consultar" }));
  expect(await screen.findByText(/Solo se muestran actividades asignadas a este negocio/)).toBeInTheDocument();
});

it("muestra la carga y una actividad oculta ya autorizada por el servidor", async () => {
  let resolve!: (value: ManualCandidatePage) => void;
  const load = jest.fn(() => new Promise<ManualCandidatePage>((done) => { resolve = done; }));
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  expect(screen.getByRole("status")).toHaveTextContent("Consultando");
  resolve({ ...first, nextPage: null, items: [{ ...first.items[0], name: "Actividad oculta", presentationLabel: null }] });
  expect(await screen.findByLabelText(/Actividad oculta/)).toBeInTheDocument();
});

it("impide mezclar páginas si cambia el conjunto", async () => {
  const load = jest.fn().mockResolvedValueOnce(first).mockResolvedValueOnce({ ...second, candidateSetToken: "changed" });
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  await screen.findByLabelText(/Excel.*Opción 1/);
  fireEvent.click(screen.getByRole("button", { name: "Cargar más" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/cambió/);
  expect(screen.getByRole("button", { name: "Vincular actividad" })).toBeDisabled();
  expect(screen.queryByLabelText(/Excel.*Opción 2/)).not.toBeInTheDocument();
});

it("rechaza una página que repite una candidata", async () => {
  const load = jest.fn().mockResolvedValue({ ...first, items: [first.items[0], first.items[0]], nextPage: null });
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={jest.fn()} onUnlink={jest.fn()} />);
  expect(await screen.findByRole("alert")).toHaveTextContent(/No se pudieron consultar/);
  expect(screen.getByRole("button", { name: "Vincular actividad" })).toBeDisabled();
  expect(screen.queryByLabelText(/Excel.*Opción 1/)).not.toBeInTheDocument();
});

it("pide confirmación antes de desvincular y conserva la actividad", async () => {
  const unlink = jest.fn().mockResolvedValue(undefined);
  render(<ManualRouteLink unitName="Curso" linkedActivityName="Excel" expectedVersion="v" loadCandidates={jest.fn()} onLink={jest.fn()} onUnlink={unlink} />);
  fireEvent.click(screen.getByRole("button", { name: "Desvincular actividad" }));
  expect(screen.getByText(/seguirá asignada al negocio/)).toBeInTheDocument();
  expect(unlink).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar desvinculación" }));
  await waitFor(() => expect(unlink).toHaveBeenCalledWith("v"));
  expect(await screen.findByText(/La unidad quedó pendiente/)).toBeInTheDocument();
});

it("solicita una consulta nueva ante un conflicto de vinculación", async () => {
  const load = jest.fn().mockResolvedValue({ ...first, nextPage: null });
  const link = jest.fn().mockRejectedValue(new Error("private conflict"));
  render(<ManualRouteLink unitName="Curso" expectedVersion="v" loadCandidates={load} onLink={link} onUnlink={jest.fn()} />);
  fireEvent.click(await screen.findByLabelText(/Excel.*Opción 1/));
  fireEvent.click(screen.getByRole("button", { name: "Vincular actividad" }));
  expect(await screen.findByRole("alert")).not.toHaveTextContent("private conflict");
  expect(screen.getByRole("button", { name: "Vincular actividad" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Volver a consultar" }));
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  expect(await screen.findByLabelText(/Excel.*Opción 1/)).toBeEnabled();
});
