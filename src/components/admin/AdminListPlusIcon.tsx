type AdminListPlusIconProps = {
  size?: number;
  className?: string;
};

/** Prototype list-plus: list lines left, plus on the right (nav + taxonomy rows). */
export function AdminListPlusIcon({ size = 18, className }: AdminListPlusIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden
    >
      <path d="M11 12H3" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      <path d="M16 6H3" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      <path d="M16 18H3" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      <path d="M18 9v6" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      <path d="M21 12h-6" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}