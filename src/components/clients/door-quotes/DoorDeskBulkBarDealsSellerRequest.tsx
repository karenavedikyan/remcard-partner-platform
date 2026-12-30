"use client";

import { Button } from "@/components/ui/Button";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { DoorDeskBucket } from "@/lib/organization-door-desk-lifecycle/types";

type Props = {
  bucket: DoorDeskBucket;
  selectedCount: number;
  enabled: boolean;
  busy?: boolean;
  onOpen: () => void;
};

export function DoorDeskBulkBarDealsSellerRequest({
  bucket,
  selectedCount,
  enabled,
  busy,
  onOpen,
}: Props) {
  if (!enabled || bucket !== "active" || !selectedCount) return null;

  return (
    <Button
      type="button"
      variant="secondary"
      data-testid="cd-bulk-buy"
      disabled={busy}
      onClick={onOpen}
    >
      <RtIconByName name="truck" aria-hidden />
      <span>Заявка продавцу</span>
    </Button>
  );
}