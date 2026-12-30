"use client";

import type { DoorDeskStaffFilterValue } from "@/lib/organization-door-quotes/desk-responsible";
import { DoorDeskListFilterSelect } from "./DoorDeskListFilterSelect";

type Option = { value: DoorDeskStaffFilterValue; label: string };

type Props = {
  value: DoorDeskStaffFilterValue;
  options: Option[];
  onChange: (value: DoorDeskStaffFilterValue) => void;
};

export function DoorDeskStaffFilterSelect({ value, options, onChange }: Props) {
  return (
    <DoorDeskListFilterSelect
      value={value}
      options={options}
      onChange={onChange}
      ariaLabel="Сотрудник"
      testId="cd-f-by"
    />
  );
}