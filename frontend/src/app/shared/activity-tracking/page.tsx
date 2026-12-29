import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityTrackingList } from "./activity-tracking-list";

export default function ActivityTrackingPage() {
  return <AppShell>
    <div className="page-heading"><p className="eyebrow">Hub Fundación Monge</p><h1>Seguimiento de actividades</h1></div>
    <ActivityTrackingList />
  </AppShell>;
}
