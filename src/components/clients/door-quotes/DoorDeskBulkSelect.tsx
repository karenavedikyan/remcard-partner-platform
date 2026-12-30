"use client";

import styles from "./door-quotes-desk.module.css";

type Option = {
  value: string;
  label: string;
};

type Props = {
  testId: string;
  ariaLabel: string;
  placeholder: string;
  options: readonly Option[];
  disabled?: boolean;
  onPick: (value: string) => void;
};

export function DoorDeskBulkSelect({
  testId,
  ariaLabel,
  placeholder,
  options,
  disabled,
  onPick,
}: Props) {
  return (
    <select
      className={styles.bulkSelect}
      data-testid={testId}
      aria-label={ariaLabel}
      disabled={disabled}
      defaultValue=""
      onChange={(e) => {
        const value = e.target.value;
        e.target.value = "";
        if (value) onPick(value);
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}