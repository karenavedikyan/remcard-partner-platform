"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  checked: boolean;
  disabled?: boolean;
  label?: string;
  onChange: (next: boolean) => void;
};

/** Общий переключатель «Показать заказчику» — как в прототипе routes.js (rt-show). */
export function RepairProjectShowCustomerToggle({
  checked,
  disabled,
  label = "Показать заказчику",
  onChange,
}: Props) {
  return (
    <label className="rt-show">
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