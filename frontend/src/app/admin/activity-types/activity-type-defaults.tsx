"use client";

import type { ActivityType } from "./activity-types-client";
import { ActivityTypeWizard } from "./activity-type-wizard";

type Props = { detail: ActivityType; onSaved: () => Promise<void>; onCancel: () => void };

export function ActivityTypeDefaults({ detail, onSaved, onCancel }: Props) {
  return <ActivityTypeWizard mode="edit" detail={detail} onSaved={onSaved} onCancel={onCancel} />;
}
