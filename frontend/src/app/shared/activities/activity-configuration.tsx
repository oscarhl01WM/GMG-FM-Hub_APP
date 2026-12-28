"use client";

import { useRouter } from "next/navigation";
import { ActivityEditor } from "./activity-editor";

export function ActivityConfiguration({ id }: { id: string }) {
  const router = useRouter();
  function returnToCatalog() {
    router.push("/shared/activities");
  }

  return <ActivityEditor id={id} onClose={returnToCatalog} onSaved={returnToCatalog} />;
}
