import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityConfiguration } from "../../activity-configuration";

export default async function ConfigureActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell>
    <div className="page-heading">
      <p className="eyebrow">Hub Fundación Monge</p>
      <h1>Configuración de actividad</h1>
    </div>
    <ActivityConfiguration id={id} />
  </AppShell>;
}
