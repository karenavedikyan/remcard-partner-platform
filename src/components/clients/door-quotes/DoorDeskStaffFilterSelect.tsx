"use client";

import type { DoorDeskStaffFilterValue } from "@/lib/organization-door-quotes/desk-responsible";

type Option = { value: DoorDeskStaffFilterValue; label: string };

type Props = {
  value: DoorDeskStaffFilterValue;
  options: Option[];
  onChange: (value: DoorDeskStaffFilterValue) => void;
};

export function DoorDeskStaffFilterSelect({ value, options, onChange }: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as DoorDeskStaffFilterValue)}
      aria-label="Сотрудник"
      data-testid="cd-f-by"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}