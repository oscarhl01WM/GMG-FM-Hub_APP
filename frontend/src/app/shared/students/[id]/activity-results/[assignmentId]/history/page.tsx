import { AppShell } from "@/shared/components/app-shell/app-shell";
import { GradeHistoryScreen } from "../../grade-history-screen";

export default async function GradeHistoryPage({ params }: { params: Promise<{ id: string; assignmentId: string }> }) {
  const { id, assignmentId } = await params;
  return <AppShell>
    <GradeHistoryScreen key={`${id}:${assignmentId}`} studentId={id} assignmentId={assignmentId} />
  </AppShell>;
}
