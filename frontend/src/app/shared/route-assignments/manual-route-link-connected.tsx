"use client";

import { useCallback } from "react";
import { ManualRouteLink } from "./manual-route-link";
import { assignAndLinkNewActivity, getManualCandidates, linkRouteActivity, unlinkRouteActivity } from "./route-assignments-client";

type Props = {
  routeAssignmentId: string;
  unitId: string;
  unitName: string;
  linkedActivityName?: string | null;
  expectedVersion: string;
  onChanged: () => void;
  isReserved?: boolean;
  pendingLabel?: string;
};

/** Conecta la unidad visible con el contrato autorizado de vínculos. */
export function ManualRouteLinkConnected({ routeAssignmentId, unitId, unitName, linkedActivityName, expectedVersion, onChanged, isReserved, pendingLabel }: Props) {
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
  const assignNew = useCallback(async (activityId: string, version: string, catalogRevision: string) => {
    await assignAndLinkNewActivity(routeAssignmentId, unitId, activityId, version, catalogRevision);
    onChanged();
  }, [routeAssignmentId, unitId, onChanged]);
  return <ManualRouteLink unitName={unitName} linkedActivityName={linkedActivityName} isReserved={isReserved} pendingLabel={pendingLabel} expectedVersion={expectedVersion}
    loadCandidates={load} onLink={link} onAssignNew={isReserved ? assignNew : undefined} onUnlink={unlink} />;
}
