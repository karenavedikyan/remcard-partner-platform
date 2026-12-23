import type { SVGProps } from "react";
import { PartnersHandshakeIcon } from "@/components/layout/icons/PartnersHandshakeIcon";

type IconProps = SVGProps<SVGSVGElement>;

function BaseIcon({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export function NavIconHome(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </BaseIcon>
  );
}

export function NavIconPartners(props: IconProps) {
  return <PartnersHandshakeIcon {...props} size={20} strokeWidth={2} />;
}

function PrototypeNavIcon({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <BaseIcon strokeWidth={1.7} {...props}>
      {children}
    </BaseIcon>
  );
}

export function NavIconClients(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M18 21a8 8 0 0 0-16 0" />
      <circle cx="10" cy="8" r="5" />
      <path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" />
    </PrototypeNavIcon>
  );
}

export function NavIconRecommendations(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2" />
      <path d="M13 17v2" />
      <path d="M13 11v2" />
    </PrototypeNavIcon>
  );
}

export function NavIconWallet(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </PrototypeNavIcon>
  );
}

export function NavIconRoute(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <circle cx="6" cy="19" r="3" />
      <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
      <circle cx="18" cy="5" r="3" />
    </PrototypeNavIcon>
  );
}

export function NavIconCalculator(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <rect width="16" height="20" x="4" y="2" rx="2" />
      <line x1="8" x2="16" y1="6" y2="6" />
      <line x1="16" x2="16" y1="14" y2="18" />
      <path d="M16 10h.01" />
      <path d="M12 10h.01" />
      <path d="M8 10h.01" />
      <path d="M12 14h.01" />
      <path d="M8 14h.01" />
      <path d="M12 18h.01" />
      <path d="M8 18h.01" />
    </PrototypeNavIcon>
  );
}

export function NavIconClipboardList(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </PrototypeNavIcon>
  );
}

export function NavIconMapPin(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </PrototypeNavIcon>
  );
}

export function NavIconFileText(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </PrototypeNavIcon>
  );
}

export function NavIconDoors(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M14 4h4a2 2 0 0 1 2 2v14" />
      <path d="M3 20h4" />
      <path d="M14 20H3" />
      <path d="M11 12v.01" />
      <path d="M14 4.6v16.1a1 1 0 0 1-1.2.98L6 20V5.6a2 2 0 0 1 1.5-1.95l3.5-1A2 2 0 0 1 14 4.6Z" />
    </PrototypeNavIcon>
  );
}

export function NavIconScanner(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4 7V5a1 1 0 0 1 1-1h2M18 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
      <path d="M8 12h8" />
    </BaseIcon>
  );
}

export function NavIconCatalog(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
      <path d="M12 22V12" />
      <polyline points="3.29 7 12 12 20.71 7" />
      <path d="m7.5 4.27 9 5.15" />
    </PrototypeNavIcon>
  );
}

export function NavIconHistory(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </BaseIcon>
  );
}

export function NavIconSettlements(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v8M9.5 14.5h5" />
    </BaseIcon>
  );
}

export function NavIconProfile(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="8" r="5" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </BaseIcon>
  );
}

export function NavIconTeam(props: IconProps) {
  return (
    <PrototypeNavIcon {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </PrototypeNavIcon>
  );
}

export function NavIconNotifications(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M18 16H6l1.2-1.6c.6-.8.9-1.8.9-2.8V10a5 5 0 0 1 10 0v1.6c0 1 .3 2 .9 2.8L18 16z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </BaseIcon>
  );
}

export function NavIconMoreGrid(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <rect x="14" y="14" width="6" height="6" rx="1" />
    </BaseIcon>
  );
}

export const NAV_ICONS = {
  home: NavIconHome,
  route: NavIconRoute,
  calculator: NavIconCalculator,
  clipboardList: NavIconClipboardList,
  mapPin: NavIconMapPin,
  fileText: NavIconFileText,
  clients: NavIconClients,
  partners: NavIconPartners,
  recommendations: NavIconRecommendations,
  scanner: NavIconScanner,
  catalog: NavIconCatalog,
  doors: NavIconDoors,
  history: NavIconHistory,
  wallet: NavIconWallet,
  settlements: NavIconSettlements,
  profile: NavIconProfile,
  team: NavIconTeam,
  notifications: NavIconNotifications,
  more: NavIconMoreGrid,
} as const;

export type NavIconKey = keyof typeof NAV_ICONS;
