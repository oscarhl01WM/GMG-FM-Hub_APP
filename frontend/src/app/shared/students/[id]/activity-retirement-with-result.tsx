"use client";

import { useEffect, useRef, useState } from "react";
import { getActivityResult, GradeHistoryError } from "./activity-results/activity-results-client";
import { ActivityRetirement, type ActivityResultView, type ActivityRetirementProps } from "./activity-retirement";

export function ActivityRetirementWithResult({ studentId, ...props }: Omit<ActivityRetirementProps, "result" | "onOpen"> & { studentId: string }) {
  const [result, setResult] = useState<ActivityResultView>({ state: "loading" });
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function loadResult() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResult({ state: "loading" });
    void getActivityResult(props.assignmentId, controller.signal).then(detail => {
      if (controller.signal.aborted) return;
      if (detail.studentId.toLowerCase() !== studentId.toLowerCase() || detail.assignmentId.toLowerCase() !== props.assignmentId.toLowerCase()) {
        setResult({ state: "unavailable" }); return;
      }
      if (detail.version === "none") { setResult({ state: "none" }); return; }
      const criterion = detail.evaluation.criterionState === "passed" ? "criterio aprobado"
        : detail.evaluation.criterionState === "failed" ? "criterio no aprobado"
          : detail.evaluation.criterionState === "in_progress" ? "criterio en progreso" : "criterio pendiente";
      setResult({ state: "available", label: `${detail.evaluation.wouldComplete ? "Actividad completada" : "Actividad sin completar"}; ${criterion}` });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ state: error instanceof GradeHistoryError && error.status === 403 ? "restricted" : "unavailable" });
    });
  }

  return <ActivityRetirement {...props} result={result} onOpen={loadResult} />;
}
