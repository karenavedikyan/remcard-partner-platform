"use client";

import type { DoorDeskTab } from "@/lib/organization-door-desk-lifecycle/types";
import { DOOR_DESK_BULK_STATE_OPTIONS } from "@/lib/organization-door-desk-lifecycle/bulk-status";
import { DoorDeskBulkSelect } from "./DoorDeskBulkSelect";

type Props = {
  tab: Exclude<DoorDeskTab, "tasks">;
  disabled?: boolean;
  onPick: (action: string) => void;
};

export function DoorDeskBulkStateSelect({ tab, disabled, onPick }: Props) {
  const options = DOOR_DESK_BULK_STATE_OPTIONS[tab].map(([value, label]) => ({ value, label }));
  return (
    <DoorDeskBulkSelect
      testId="cd-bulk-state"
      ariaLabel="Состояние"
      placeholder="Состояние"
      options={options}
      disabled={disabled}
      onPick={onPick}
    />
  );
}