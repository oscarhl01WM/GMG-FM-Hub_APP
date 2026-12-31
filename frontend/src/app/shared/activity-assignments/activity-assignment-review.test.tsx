import { render, screen } from "@testing-library/react";
import { ActivityAssignmentReview } from "./activity-assignment-review";
import type { ActivityReview } from "./activity-assignments-client";
test("distingue vínculo, complementaria, sin ruta y omisión antes de confirmar", () => {
  const activities = ["A", "B", "C"].map((name, index) => ({ activityId: name, name, position: index + 1, typeName: "Tipo", catalogVersion: "v", presentationLabel: null }));
  const review: ActivityReview = { activities, cacheNotice: null, businesses: [{ studentId: "s", displayName: "Sintético", eligible: true, code: null, currentRoute: null, reviewVersion: "r",
    activities: activities.map((a, i) => ({ activityId: a.activityId, position: i + 1, disposition: i === 0 ? "already_assigned" : "create", assignmentId: null,
      relation: i === 0 ? "route" : i === 1 ? "extra" : "without_route", unit: i === 0 ? { unitId: "u", kind: "activity", name: "Unidad" } : null })) },
    { studentId: "denied", displayName: null, eligible: false, code: "permission_denied", currentRoute: null, reviewVersion: null, activities: [] }] };
  render(<ActivityAssignmentReview review={review} />);
  expect(screen.getByText("Complementaria")).toBeInTheDocument();
  expect(screen.getByText("Sin ruta · directa")).toBeInTheDocument();
  expect(screen.getByText(/Ya asignada/)).toBeInTheDocument();
  expect(screen.getByText(/Sin permiso/)).toBeInTheDocument();
  expect(screen.queryByText("denied")).not.toBeInTheDocument();
});
