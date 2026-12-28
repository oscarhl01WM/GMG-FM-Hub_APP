import { AppShell } from "@/shared/components/app-shell/app-shell";
import { RoutesCatalog } from "./routes-catalog";

export default function RoutesPage() {
  return <AppShell><div className="page-heading"><p className="eyebrow">Hub Fundación Monge</p><h1>Rutas</h1></div><RoutesCatalog /></AppShell>;
}
