"use client";

import { CALC_CREW_TASK_DESK_BULK_STATE_OPTIONS } from "@/lib/organization-calc-crew-tasks/desk-bulk-status";
import type { CalcCrewTaskDeskBulkStateUiAction } from "@/lib/organization-calc-crew-tasks/desk-bulk-status";
import { DoorDeskBulkSelect } from "./DoorDeskBulkSelect";

type Props = {
  disabled?: boolean;
  onPick: (action: CalcCrewTaskDeskBulkStateUiAction) => void;
};

export function DoorDeskBulkTaskStateSelect({ disabled, onPick }: Props) {
  const options = CALC_CREW_TASK_DESK_BULK_STATE_OPTIONS.map(([value, label]) => ({
    value,
    label,
  }));
  return (
    <DoorDeskBulkSelect
      testId="cd-bulk-state"
      ariaLabel="Состояние"
      placeholder="Состояние"
      options={options}
      disabled={disabled}
      onPick={(value) => onPick(value as CalcCrewTaskDeskBulkStateUiAction)}
    />
  );
}