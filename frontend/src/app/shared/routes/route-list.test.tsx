import { render, screen } from "@testing-library/react";
import { RouteList } from "./route-list";
import type { RouteVersion } from "./routes-client";

const version: RouteVersion = { routeId: "r", versionId: "v", versionNumber: 1, name: "Ruta", isActive: true,
  basedOnVersionId: null, createdBy: "u", createdAt: "2026-12-28", version: "token", activities: [], requirements: [] };

it.each(["Coordination", "SuperAdmin"] as const)("permite copiar a %s", role => {
  render(<RouteList versions={[version]} role={role} onCopy={jest.fn()} onStatus={jest.fn()} busy={false} />);
  expect(screen.getByRole("button", { name: "Crear nueva versión de Ruta" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /editar/i })).not.toBeInTheDocument();
  if (role === "SuperAdmin") expect(screen.getByRole("button", { name: "Desactivar Ruta" })).toBeInTheDocument();
  else expect(screen.queryByRole("button", { name: "Desactivar Ruta" })).not.toBeInTheDocument();
});

it("muestra cada aparición guardada por separado", () => {
  const activity = { activityId: "a", name: "Curso", typeId: "t", availableForSelection: true, position: 1, isPlaceholder: false };
  render(<RouteList versions={[{ ...version, activities: [{ ...activity, elementId: "e1" }, { ...activity, elementId: "e2", position: 2 }] }]}
    role="Coordination" onCopy={jest.fn()} onStatus={jest.fn()} busy={false} />);
  expect(screen.getAllByText("Curso")).toHaveLength(2);
});
