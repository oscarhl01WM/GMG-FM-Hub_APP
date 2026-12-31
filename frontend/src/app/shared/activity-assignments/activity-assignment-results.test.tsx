import { render, screen } from "@testing-library/react";
import { ActivityAssignmentResults } from "./activity-assignment-results";
test("un 200 con corte no presenta negocios no procesados como confirmados", () => {
  render(<ActivityAssignmentResults result={{ items: [{ studentId: "s", status: "failed", code: "source_unavailable", message: "No se guardó este negocio.", activities: [] }],
    stopped: true, stopCode: "source_unavailable", message: "Proceso detenido." }} />);
  expect(screen.getByText("Proceso detenido.")).toBeInTheDocument();
  expect(screen.getByText("No se guardó este negocio.")).toBeInTheDocument();
  expect(screen.getByText(/Los negocios no procesados/)).toBeInTheDocument();
  expect(screen.queryByText(/Todos.*asignad/i)).not.toBeInTheDocument();
});
