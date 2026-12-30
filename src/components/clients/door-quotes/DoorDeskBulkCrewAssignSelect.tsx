"use client";

import { DoorDeskBulkSelect } from "./DoorDeskBulkSelect";

type Props = {
  executors: string[];
  disabled?: boolean;
  onPick: (executor: string) => void;
};

export function DoorDeskBulkCrewAssignSelect({ executors, disabled, onPick }: Props) {
  const options = executors.map((name) => ({ value: name, label: name }));
  if (!options.length) return null;
  return (
    <DoorDeskBulkSelect
      testId="cd-bulk-crew"
      ariaLabel="Исполнитель"
      placeholder="Исполнитель"
      options={options}
      disabled={disabled}
      onPick={onPick}
    />
  );
}