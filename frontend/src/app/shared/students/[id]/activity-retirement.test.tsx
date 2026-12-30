import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ActivityRetirement, type ActivityRetirementProps } from "./activity-retirement";
import { ActivityRetirementClientError } from "./activity-retirement-client";

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true,
    value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true,
    value: function (this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); } });
});
beforeEach(() => sessionStorage.clear());

function props(overrides: Partial<ActivityRetirementProps> = {}): ActivityRetirementProps {
  return { actorId: "actor-1", assignmentId: "assignment-1", activityName: "Educación financiera", businessName: "Negocio ejemplo",
    canRetire: true, isActiveBusiness: true, isActiveAssignment: true, unitName: "Finanzas básicas",
    result: { state: "available", label: "85 puntos" }, onRetire: jest.fn().mockResolvedValue(undefined),
    onRetired: jest.fn(), createOperationKey: () => "operation-key", ...overrides };
}

it("ofrece confirmación identificando negocio, actividad, resultado y unidad", () => {
  render(<ActivityRetirement {...props()} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Educación financiera");
  expect(screen.getByRole("dialog")).toHaveTextContent("Negocio ejemplo");
  expect(screen.getByRole("dialog")).toHaveTextContent("85 puntos");
  expect(screen.getByRole("dialog")).toHaveTextContent("Finanzas básicas");
  expect(screen.getByRole("dialog")).toHaveTextContent(/pendiente/i);
});

it("recupera tras navegar incluso si la asignación ya figura retirada, sin guardar el motivo en el navegador", async () => {
  const onRetire = jest.fn().mockRejectedValueOnce(new Error("respuesta perdida")).mockResolvedValueOnce(undefined);
  const first = render(<ActivityRetirement {...props({ onRetire })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  fireEvent.change(screen.getByRole("textbox", { name: /motivo/i }), { target: { value: "Motivo privado" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await screen.findByRole("alert");
  expect(JSON.stringify(sessionStorage)).not.toContain("Motivo privado");
  expect(sessionStorage.getItem("rut05:pending:actor-1:assignment-1")).toContain("operation-key");
  first.unmount();
  render(<ActivityRetirement {...props({ onRetire, isActiveAssignment: false, isActiveBusiness: false, canRetire: false })} />);
  fireEvent.click(await screen.findByRole("button", { name: "Recuperar retiro" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(/escribe de nuevo el mismo motivo/i);
  fireEvent.change(screen.getByRole("textbox", { name: /motivo/i }), { target: { value: "Motivo privado" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await screen.findByText("Actividad retirada. Su historial se conserva.");
  expect(onRetire.mock.calls[1][0]).toEqual(onRetire.mock.calls[0][0]);
  expect(sessionStorage.getItem("rut05:pending:actor-1:assignment-1")).toBeNull();
});

it("aísla la recuperación por actor y no envía solicitudes si no puede guardar la clave", async () => {
  sessionStorage.setItem("rut05:pending:actor-1:assignment-1", JSON.stringify({ operationKey: "old-key" }));
  const onRetire = jest.fn();
  render(<ActivityRetirement {...props({ actorId: "actor-2", onRetire })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  const fail = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("bloqueado"); });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/almacenamiento/i);
  expect(onRetire).not.toHaveBeenCalled();
  fail.mockRestore();
});

it("permite corregir el motivo al recuperar si el servidor identifica un contenido distinto", async () => {
  sessionStorage.setItem("rut05:pending:actor-1:assignment-1", JSON.stringify({ operationKey: "key-original" }));
  const onRetire = jest.fn().mockRejectedValueOnce(new ActivityRetirementClientError("idempotency_conflict", 409))
    .mockResolvedValueOnce(undefined);
  render(<ActivityRetirement {...props({ onRetire, isActiveAssignment: false, canRetire: false })} />);
  fireEvent.click(screen.getByRole("button", { name: "Recuperar retiro" }));
  fireEvent.change(screen.getByRole("textbox", { name: /motivo/i }), { target: { value: "equivocado" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/motivo no coincide/i);
  fireEvent.change(screen.getByRole("textbox", { name: /motivo/i }), { target: { value: "original" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await screen.findByText("Actividad retirada. Su historial se conserva.");
  expect(onRetire.mock.calls[0][0].operationKey).toBe("key-original");
  expect(onRetire.mock.calls[1][0].operationKey).toBe("key-original");
});

it("conserva la clave observada si la respuesta anterior limpia el almacenamiento durante la navegación", async () => {
  const storageKey = "rut05:pending:actor-1:assignment-1";
  sessionStorage.setItem(storageKey, JSON.stringify({ operationKey: "key-original" }));
  const onRetire = jest.fn().mockResolvedValue(undefined);
  render(<ActivityRetirement {...props({ onRetire, isActiveAssignment: false, canRetire: false })} />);
  fireEvent.click(screen.getByRole("button", { name: "Recuperar retiro" }));
  sessionStorage.removeItem(storageKey);
  fireEvent.change(screen.getByRole("textbox", { name: /motivo/i }), { target: { value: "original" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await screen.findByText("Actividad retirada. Su historial se conserva.");
  expect(onRetire).toHaveBeenCalledWith({ assignmentId: "assignment-1", operationKey: "key-original", reason: "original" });
});

it("no ofrece el retiro si falta permiso, negocio activo o asignación activa", () => {
  const { rerender } = render(<ActivityRetirement {...props({ canRetire: false })} />);
  expect(screen.queryByRole("button", { name: "Retirar" })).not.toBeInTheDocument();
  rerender(<ActivityRetirement {...props({ isActiveBusiness: false })} />);
  expect(screen.queryByRole("button", { name: "Retirar" })).not.toBeInTheDocument();
  rerender(<ActivityRetirement {...props({ isActiveAssignment: false })} />);
  expect(screen.queryByRole("button", { name: "Retirar" })).not.toBeInTheDocument();
});

it("cancelar no envía la solicitud y devuelve el foco", async () => {
  const input = props();
  render(<ActivityRetirement {...input} />);
  const trigger = screen.getByRole("button", { name: "Retirar" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(input.onRetire).not.toHaveBeenCalled();
  await waitFor(() => expect(trigger).toHaveFocus());
});

it("valida escalares Unicode sin truncar el motivo", () => {
  render(<ActivityRetirement {...props()} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  const reason = screen.getByRole("textbox", { name: /motivo/i });
  fireEvent.change(reason, { target: { value: "😀".repeat(500) } });
  expect(screen.getByRole("button", { name: "Confirmar retiro" })).toBeEnabled();
  fireEvent.change(reason, { target: { value: "😀".repeat(501) } });
  expect(reason).toHaveValue("😀".repeat(501));
  expect(screen.getByRole("button", { name: "Confirmar retiro" })).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent(/500/);
});

it("reintenta con la misma clave y el mismo motivo tras una respuesta incierta", async () => {
  const onRetire = jest.fn().mockRejectedValueOnce(new Error("red")).mockResolvedValueOnce(undefined);
  const input = props({ onRetire });
  render(<ActivityRetirement {...input} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  fireEvent.change(screen.getByRole("textbox", { name: /motivo/i }), { target: { value: "Asignación por error" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/reintentar/i);
  expect(screen.getByRole("textbox", { name: /motivo/i })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await waitFor(() => expect(input.onRetired).toHaveBeenCalledTimes(1));
  expect(onRetire).toHaveBeenCalledTimes(2);
  expect(onRetire.mock.calls[0][0]).toEqual(onRetire.mock.calls[1][0]);
  expect(onRetire.mock.calls[0][0]).toEqual({ assignmentId: "assignment-1", operationKey: "operation-key", reason: "Asignación por error" });
});

it("conserva la solicitud incierta al cerrar y volver a abrir el diálogo", async () => {
  const onRetire = jest.fn().mockRejectedValueOnce(new Error("red")).mockResolvedValueOnce(undefined);
  render(<ActivityRetirement {...props({ onRetire })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  fireEvent.change(screen.getByRole("textbox", { name: /motivo/i }), { target: { value: "Error de asignación" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  fireEvent.click(screen.getByRole("button", { name: "Recuperar retiro" }));
  expect(screen.getByRole("textbox", { name: /motivo/i })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  await waitFor(() => expect(onRetire).toHaveBeenCalledTimes(2));
  expect(onRetire.mock.calls[0][0]).toEqual(onRetire.mock.calls[1][0]);
});

it("advierte dentro del diálogo cuando los datos usados de la caché están desactualizados", () => {
  render(<ActivityRetirement {...props({ businessDataOutdated: true })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(/más de 24 horas de antigüedad/);
});

it("distingue la ausencia confirmada de la indisponibilidad del resultado", () => {
  const { rerender } = render(<ActivityRetirement {...props({ result: { state: "none" } })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Sin resultado registrado");
  rerender(<ActivityRetirement {...props({ result: { state: "unavailable" } })} />);
  expect(screen.getByRole("dialog")).toHaveTextContent("No se pudo consultar el resultado");
  expect(screen.getByRole("dialog")).not.toHaveTextContent("Sin resultado registrado");
});

it("no envía dos confirmaciones ni permite cerrar mientras la solicitud está en curso", async () => {
  let finish: (() => void) | undefined;
  const onRetire = jest.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  render(<ActivityRetirement {...props({ onRetire })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  const confirm = screen.getByRole("button", { name: "Confirmar retiro" });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  expect(onRetire).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  const cancelEvent = new Event("cancel", { bubbles: false, cancelable: true });
  fireEvent(screen.getByRole("dialog"), cancelEvent);
  expect(cancelEvent.defaultPrevented).toBe(true);
  finish?.();
  await screen.findByText("Actividad retirada. Su historial se conserva.");
});

it("no repite una operación cuando el servidor confirma un conflicto", async () => {
  const onRetire = jest.fn().mockRejectedValue(new ActivityRetirementClientError("idempotency_conflict", 409));
  render(<ActivityRetirement {...props({ onRetire })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/Actualiza la ficha/);
  expect(screen.getByRole("button", { name: "Confirmar retiro" })).toBeDisabled();
  expect(onRetire).toHaveBeenCalledTimes(1);
});

it("explica que debe resolverse el envío antes del retiro", async () => {
  const onRetire = jest.fn().mockRejectedValue(new ActivityRetirementClientError("send_in_progress", 409));
  render(<ActivityRetirement {...props({ onRetire })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/espera a que se resuelva el envío a HubSpot/i);
  expect(screen.getByRole("button", { name: "Confirmar retiro" })).toBeEnabled();
});

it("informa cuando otra operación ya retiró la actividad y elimina la recuperación de este intento", async () => {
  const onRetire = jest.fn().mockRejectedValue(new ActivityRetirementClientError("assignment_already_retired", 409));
  render(<ActivityRetirement {...props({ onRetire })} />);
  fireEvent.click(screen.getByRole("button", { name: "Retirar" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retiro" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Esta actividad ya fue retirada. Actualiza la ficha");
  expect(screen.getByRole("button", { name: "Confirmar retiro" })).toBeDisabled();
  expect(sessionStorage.getItem("rut05:pending:actor-1:assignment-1")).toBeNull();
  expect(onRetire).toHaveBeenCalledTimes(1);
});
