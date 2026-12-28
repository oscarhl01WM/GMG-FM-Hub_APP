import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivitiesCatalog } from "./activities-catalog";

export default function ActivitiesRoute() {
  return <AppShell>
    <div className="page-heading">
      <p className="eyebrow">Hub Fundación Monge</p>
      <h1>Catálogo de actividades</h1>
    </div>
    <ActivitiesCatalog />
  </AppShell>;
}
