import { fireEvent, render, screen } from "@testing-library/react";
import { ActivityConfiguration } from "./activity-configuration";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("./activity-editor", () => ({
  ActivityEditor: ({ id, onClose, onSaved }: { id: string; onClose: () => void; onSaved: () => void }) =>
    <div><span>{id}</span><button onClick={onClose}>Cerrar</button><button onClick={onSaved}>Guardar</button></div>,
}));

beforeEach(() => mockPush.mockReset());

it.each(["Cerrar", "Guardar"])("vuelve al catálogo al seleccionar %s", (action) => {
  render(<ActivityConfiguration id="123" />);
  expect(screen.getByText("123")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: action }));
  expect(mockPush).toHaveBeenCalledWith("/shared/activities");
});
