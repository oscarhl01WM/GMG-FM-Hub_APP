import { redirect } from "next/navigation";

export default async function RouteAssignmentsPage({ searchParams }: { searchParams: Promise<{ studentId?: string }> }) {
  const { studentId } = await searchParams;
  const query = studentId ? `?${new URLSearchParams({ studentId })}` : "";
  redirect(`/shared/assign-students${query}`);
}
