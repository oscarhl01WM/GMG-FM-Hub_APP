import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityTrackingScreen } from "./activity-tracking-screen";

export default function ActivityTrackingReportPage() {
  return <AppShell>
    <div className="page-heading"><p className="eyebrow">Hub Fundación Monge</p><h1>Seguimiento agregado</h1></div>
    <ActivityTrackingScreen />
  </AppShell>;
}
