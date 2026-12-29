import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityResultScreen } from "../activity-result-screen";

export default async function ActivityResultPage({ params }: { params: Promise<{ id: string; assignmentId: string }> }) {
  const { id, assignmentId } = await params;
  return <AppShell>
    <ActivityResultScreen key={`${id}:${assignmentId}`} studentId={id} assignmentId={assignmentId} />
  </AppShell>;
}