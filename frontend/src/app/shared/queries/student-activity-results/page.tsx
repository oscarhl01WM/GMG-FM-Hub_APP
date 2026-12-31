import { AppShell } from "@/shared/components/app-shell/app-shell";
import { StudentActivityResultsScreen } from "./student-activity-results-screen";

export default function StudentActivityResultsPage() {
  return <AppShell><div className="page-heading"><p className="eyebrow">Hub Fundación Monge</p>
    <h1>Resultados por estudiante y actividad</h1></div><StudentActivityResultsScreen /></AppShell>;
}
