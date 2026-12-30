import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function WizardIcon({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="i"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export function IcCheck(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M20 6 9 17l-5-5" />
    </WizardIcon>
  );
}

export function IcChevronLeft(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="m15 18-6-6 6-6" />
    </WizardIcon>
  );
}

export function IcChevronRight(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="m9 18 6-6-6-6" />
    </WizardIcon>
  );
}

export function IcCopy(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <rect width={14} height={14} x={8} y={8} rx={2} ry={2} />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </WizardIcon>
  );
}

export function IcDoorOpen(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M13 4h3a2 2 0 0 1 2 2v14" />
      <path d="M2 20h3" />
      <path d="M13 20H2" />
      <path d="M10 12v.01" />
      <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
    </WizardIcon>
  );
}

export function IcFileText(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </WizardIcon>
  );
}

export function IcMinus(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M5 12h14" />
    </WizardIcon>
  );
}

export function IcPencil(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
      <path d="m15 5 4 4" />
    </WizardIcon>
  );
}

export function IcImage(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <rect width={18} height={18} x={3} y={3} rx={2} ry={2} />
      <circle cx={9} cy={9} r={2} />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </WizardIcon>
  );
}

export function IcInfo(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <circle cx={12} cy={12} r={10} />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </WizardIcon>
  );
}

export function IcSend(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </WizardIcon>
  );
}

export function IcSearch(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <circle cx={11} cy={11} r={8} />
      <path d="m21 21-4.3-4.3" />
    </WizardIcon>
  );
}

export function IcPlus(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </WizardIcon>
  );
}

export function IcTrash2(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1={10} x2={10} y1={11} y2={17} />
      <line x1={14} x2={14} y1={11} y2={17} />
    </WizardIcon>
  );
}

export function IcX(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </WizardIcon>
  );
}


export function IcClipboardList(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </WizardIcon>
  );
}

export function IcLock(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </WizardIcon>
  );
}

export function IcCornerDownLeft(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="m9 10-5 5 5 5" />
      <path d="M20 4v7a4 4 0 0 1-4 4H4" />
    </WizardIcon>
  );
}

export function IcSliders(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M4 21v-7" />
      <path d="M4 10V3" />
      <path d="M12 21v-9" />
      <path d="M12 8V3" />
      <path d="M20 21v-5" />
      <path d="M20 12V3" />
      <path d="M2 14h4" />
      <path d="M10 8h4" />
      <path d="M18 16h4" />
    </WizardIcon>
  );
}

export function IcLayoutGrid(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </WizardIcon>
  );
}

export function IcMaximize2(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M15 3h6v6" />
      <path d="m21 3-7 7" />
      <path d="m3 21 7-7" />
      <path d="M9 21H3v-6" />
    </WizardIcon>
  );
}

export function IcUsers(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </WizardIcon>
  );
}

export function IcUserRound(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <circle cx={12} cy={8} r={4} />
      <path d="M6 20v-1a6 6 0 0 1 12 0v1" />
    </WizardIcon>
  );
}

export function IcShoppingCart(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <circle cx={8} cy={21} r={1} />
      <circle cx={19} cy={21} r={1} />
      <path d="M2 2h2l2.4 12h11.2a2 2 0 0 0 2-1.6L22 6H6" />
    </WizardIcon>
  );
}

export function IcHardHat(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="M2 18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2H2Z" />
      <path d="M10 10V4a2 2 0 0 1 4 0v6" />
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
    </WizardIcon>
  );
}

export function IcTrendingUp(props: IconProps) {
  return (
    <WizardIcon {...props}>
      <path d="m22 7-8.5 8.5-5-5L2 17" />
      <path d="M16 7h6v6" />
    </WizardIcon>
  );
}