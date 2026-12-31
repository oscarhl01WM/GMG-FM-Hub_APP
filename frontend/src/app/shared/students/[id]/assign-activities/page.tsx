import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityAssignmentScreen } from "../../../activity-assignments/activity-assignment-screen";

export default async function AssignActivitiesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell><div className="page-heading"><p className="eyebrow">Asignación individual</p>
    <h1>Añadir actividades</h1><p>Revisa actividades vinculadas, complementarias o directas sin ruta antes de confirmar.</p>
  </div><ActivityAssignmentScreen key={id} studentId={id} /></AppShell>;
}
