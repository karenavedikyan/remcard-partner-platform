import { IcSearch } from './DoorWizardIcons';

export function DoorCatalogSearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  testId,
}: {
  value: string;
  onChange: (value: string) => void;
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
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete="off"
        data-testid={testId}
      />
    </label>
  );
}