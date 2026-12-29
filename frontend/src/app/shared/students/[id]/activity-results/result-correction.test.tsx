import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { ResultCorrection } from "./result-correction";

function Example() {
  const [correcting, setCorrecting] = useState(false);
  return <>
    <ResultCorrection confirmedAt="2026-12-01T12:00:00Z" correcting={correcting} onCorrect={() => setCorrecting(true)} />
    <label>Nota<input aria-label="Nota" disabled={!correcting} /></label>
    <label>Dato local<input aria-label="Dato local" /></label>
    <button onClick={() => setCorrecting(false)}>Guardar</button>
  </>;
}

describe("corrección de resultado confirmado", () => {
  it("habilita solo los campos protegidos después de advertir y vuelve a bloquear tras guardar", () => {
    render(<Example />);
    expect(screen.getByLabelText("Nota")).toBeDisabled();
    expect(screen.getByLabelText("Dato local")).toBeEnabled();
    expect(screen.getByText("Último envío confirmado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Corregir" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/replicar.*manualmente.*HubSpot/i);
    expect(screen.getByLabelText("Nota")).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByLabelText("Nota")).toBeDisabled();
    expect(screen.getByLabelText("Dato local")).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("no inventa una fecha cuando no consta y mantiene la corrección tras un error", () => {
    const retry = jest.fn();
    const { rerender } = render(<ResultCorrection confirmedAt={null} correcting onCorrect={retry} />);
    expect(screen.getByText("Último envío confirmado")).toBeInTheDocument();
    expect(document.querySelector("time")).not.toBeInTheDocument();
    rerender(<ResultCorrection confirmedAt={null} correcting onCorrect={retry} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});