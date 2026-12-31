import { AppShell } from "@/shared/components/app-shell/app-shell";
import { StudentRouteProgressScreen } from "./student-route-progress-screen";

export default function StudentRouteProgressPage() {
  return <AppShell><div className="page-heading"><p className="eyebrow">Hub Fundación Monge</p>
    <h1>Avance de ruta</h1></div><StudentRouteProgressScreen /></AppShell>;
}
