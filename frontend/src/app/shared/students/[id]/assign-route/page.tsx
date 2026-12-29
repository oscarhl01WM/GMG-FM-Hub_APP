import { AppShell } from "@/shared/components/app-shell/app-shell";
import { AssignmentScreen } from "../../../route-assignments/assignment-screen";

export default async function AssignStudentRoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell>
    <div className="page-heading"><p className="eyebrow">Asignación individual</p><h1>Asignar ruta</h1>
      <p>Selecciona y revisa la ruta para este estudiante.</p>
    </div>
    <AssignmentScreen key={id} initialStudentId={id} />
  </AppShell>;
}
