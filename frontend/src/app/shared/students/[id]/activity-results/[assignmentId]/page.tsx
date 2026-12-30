import { AppShell } from "@/shared/components/app-shell/app-shell";
import { ActivityResultScreen } from "../activity-result-screen";

export default async function ActivityResultPage({ params, searchParams }: {
  params: Promise<{ id: string; assignmentId: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const [{ id, assignmentId }, query] = await Promise.all([params, searchParams]);
  return <AppShell>
    <ActivityResultScreen key={`${id}:${assignmentId}`} studentId={id} assignmentId={assignmentId}
      returnTo={query.from === "tracking" ? "tracking" : "student"} />
  </AppShell>;
}
