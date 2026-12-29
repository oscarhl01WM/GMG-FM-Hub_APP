"use client";

import { useCallback } from "react";
import { ManualRouteLink } from "./manual-route-link";
import { getManualCandidates, linkRouteActivity, unlinkRouteActivity } from "./route-assignments-client";

type Props = {
  routeAssignmentId: string;
  unitId: string;
  unitName: string;
  linkedActivityName?: string | null;
  expectedVersion: string;
  onChanged: () => void;
};

/** Conecta la unidad visible con el contrato autorizado de vínculos. */
export function ManualRouteLinkConnected({ routeAssignmentId, unitId, unitName, linkedActivityName, expectedVersion, onChanged }: Props) {
  const load = useCallback((token: string | null, page: number) =>
    getManualCandidates(routeAssignmentId, unitId, token, page), [routeAssignmentId, unitId]);
  const link = useCallback(async (activityAssignmentId: string, version: string) => {
    await linkRouteActivity(routeAssignmentId, unitId, activityAssignmentId, version);
    onChanged();
  }, [routeAssignmentId, unitId, onChanged]);
  const unlink = useCallback(async (version: string) => {
    await unlinkRouteActivity(routeAssignmentId, unitId, version);
    onChanged();
  }, [routeAssignmentId, unitId, onChanged]);
  return <ManualRouteLink unitName={unitName} linkedActivityName={linkedActivityName} expectedVersion={expectedVersion}
    loadCandidates={load} onLink={link} onUnlink={unlink} />;
}
