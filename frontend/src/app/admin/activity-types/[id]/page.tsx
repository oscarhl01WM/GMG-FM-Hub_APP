import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityTypeScreen } from "../activity-type-screen";

export default async function ActivityTypeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell>
    <div className="page-heading"><p className="eyebrow">Administración</p><h1>Detalle del tipo de actividad</h1></div>
    <ActivityTypeScreen id={id} mode="detail" />
  </AppShell>;
}
