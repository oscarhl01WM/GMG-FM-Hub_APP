import { render, screen } from "@testing-library/react";
import ActivityResultPage from "./page";

jest.mock("@/shared/components/app-shell/app-shell", () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
jest.mock("../activity-result-screen", () => ({ ActivityResultScreen: ({ returnTo }: { returnTo: string }) => <span>Destino: {returnTo}</span> }));

it.each([
  ["tracking", "tracking"],
  [undefined, "student"],
  ["https://example.invalid", "student"],
])("acepta solo el origen conocido %s", async (from, expected) => {
  render(await ActivityResultPage({ params: Promise.resolve({ id: "estudiante", assignmentId: "actividad" }),
    searchParams: Promise.resolve({ from }) }));
  expect(screen.getByText(`Destino: ${expected}`)).toBeInTheDocument();
});
