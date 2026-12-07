import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function RtIcon({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export function RtIconRoute(props: IconProps) {
  return (
    <RtIcon {...props}>
      <circle cx="6" cy="19" r="3" />
      <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
      <circle cx="18" cy="5" r="3" />
    </RtIcon>
  );
}

export function RtIconChevronRight(props: IconProps) {
  return (
    <RtIcon {...props}>
      <path d="m9 18 6-6-6-6" />
    </RtIcon>
  );
}

export function RtIconPlus(props: IconProps) {
  return (
    <RtIcon {...props}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </RtIcon>
  );
}

export function RtIconInfo(props: IconProps) {
  return (
    <RtIcon {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </RtIcon>
  );
}

export function RtIconMapPin(props: IconProps) {
  return (
    <RtIcon {...props}>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </RtIcon>
  );
}

export function RtIconCalculator(props: IconProps) {
  return (
    <RtIcon {...props}>
      <rect width="16" height="20" x="4" y="2" rx="2" />
      <path d="M8 6h8" />
      <path d="M8 10h8" />
      <path d="M8 14h4" />
    </RtIcon>
  );
}

export function RtIconListChecks(props: IconProps) {
  return (
    <RtIcon {...props}>
      <path d="M11 18H3" />
      <path d="m15 18 2 2 4-4" />
      <path d="M16 12H3" />
      <path d="M16 6H3" />
    </RtIcon>
  );
}