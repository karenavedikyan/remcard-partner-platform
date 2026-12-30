"use client";

import { Button } from "@/components/ui/Button";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { DoorDeskBucket } from "@/lib/organization-door-desk-lifecycle/types";

type Props = {
  bucket: DoorDeskBucket;
  selectedCount: number;
  busy?: boolean;
  onMerge: () => void;
};

export function DoorDeskBulkBarPurchasesMerge({
  bucket,
  selectedCount,
  busy,
  onMerge,
}: Props) {
  if (bucket !== "active" || !selectedCount) return null;

  return (
    <Button
      type="button"
      variant="secondary"
      data-testid="cd-bulk-merge"
      disabled={busy}
      onClick={onMerge}
    >
      <RtIconByName name="combine" aria-hidden />
      <span>Объединить</span>
    </Button>
  );
}