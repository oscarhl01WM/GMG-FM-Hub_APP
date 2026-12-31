"use client";

import { ActivityTypeWizard } from "./activity-type-wizard";

type Props = { onCreated?: () => void; onCancel?: () => void; embedded?: boolean };

export function ActivityTypeForm({ onCreated, onCancel }: Props) {
  return <ActivityTypeWizard mode="create" onSaved={onCreated} onCancel={onCancel} />;
}
