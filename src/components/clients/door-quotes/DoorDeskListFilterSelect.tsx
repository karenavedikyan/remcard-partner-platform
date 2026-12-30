"use client";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
  ariaLabel: string;
  testId: string;
};

export function DoorDeskListFilterSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  testId,
}: Props<T>) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      aria-label={ariaLabel}
      data-testid={testId}
    >
      {options.map((opt) => (
        <option key={opt.value === "" ? "__all" : opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}