'use client';

import { IcSearch } from '@/components/doorCalculator/DoorWizardIcons';

export function DoorCatalogSearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  testId,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  ariaLabel: string;
  testId: string;
}) {
  return (
    <label className="pk__q">
      <IcSearch className="i" aria-hidden />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete="off"
        data-testid={testId}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}