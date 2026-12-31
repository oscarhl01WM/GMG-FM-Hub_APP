import { AppShell } from "@/shared/components/app-shell/app-shell";
import { AssignmentScreen } from "../route-assignments/assignment-screen";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function AssignStudentsPage({ searchParams }: { searchParams: Promise<{ studentId?: string }> }) {
  const { studentId } = await searchParams;
  if (studentId) redirect(`/shared/students/${encodeURIComponent(studentId)}/assign-route`);
  return <AppShell>
    <div className="page-heading"><p className="eyebrow">Asignación masiva</p><h1>Asignar estudiantes</h1>
      <p>Selecciona estudiantes y asígnales una ruta de estudio.</p>
      <Link href="/shared/assign-students/activities">Añadir actividades</Link>
    </div>
    <AssignmentScreen />
  </AppShell>;
}
