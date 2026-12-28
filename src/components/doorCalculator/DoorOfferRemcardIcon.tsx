type DoorOfferRemcardIconProps = {
  size?: number;
};

export function DoorOfferRemcardIcon({ size = 32 }: DoorOfferRemcardIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden>
      <rect width="36" height="36" rx="10" fill="var(--offer-brand)" />
      <path
        d="M10 26V12l8-5 8 5v14h-5v-8h-6v8z"
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}