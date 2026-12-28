import { AppShell } from "@/shared/components/app-shell/app-shell";
import { RouteEditorScreen } from "../../route-editor-screen";

export default async function CopyRoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell>
    <div className="page-heading"><p className="eyebrow">Administración · Rutas</p><h1>Crear nueva versión</h1></div>
    <RouteEditorScreen versionId={id} />
  </AppShell>;
}
