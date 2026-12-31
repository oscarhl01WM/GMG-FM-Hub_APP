import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityAssignmentScreen } from "../../activity-assignments/activity-assignment-screen";

export default function AssignGroupActivitiesPage() {
  return <AppShell><div className="page-heading"><p className="eyebrow">Asignación grupal</p>
    <h1>Añadir actividades a estudiantes</h1><p>Selecciona los negocios y revisa las actividades de cada uno antes de confirmar.</p>
  </div><ActivityAssignmentScreen /></AppShell>;
}
