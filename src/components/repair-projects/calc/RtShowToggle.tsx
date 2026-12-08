"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  checked: boolean;
  disabled?: boolean;
  label?: string;
  onChange: (next: boolean) => void;
  testId?: string;
};

export function RtShowToggle({
  checked,
  disabled,
  label = "Показать заказчику",
  onChange,
  testId,
}: Props) {
  return (
    <label className="rt-show" data-testid={testId}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <RtIconByName name={checked ? "eye" : "eye-off"} />
        {label}
      </span>
    </label>
  );
}