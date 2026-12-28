import { AppShell } from "@/shared/components/app-shell/app-shell";
import { RouteEditorScreen } from "../route-editor-screen";

export default function NewRoutePage() {
  return <AppShell>
    <div className="page-heading"><p className="eyebrow">Administración · Rutas</p><h1>Crear ruta</h1></div>
    <RouteEditorScreen />
  </AppShell>;
}
