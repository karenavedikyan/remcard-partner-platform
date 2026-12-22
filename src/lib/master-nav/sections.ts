import type { NavIconKey } from "@/components/layout/NavIcons";

export type MasterNavItem = {
  href: string;
  label: string;
  icon: NavIconKey;
  badgeKey?: "partners";
  /** Prototype `CAB` nav/pin key when built from {@link cabinetVariantNavModel}. */
  cabinetVariantKey?: string;
  /** Lead desk menu: visual break before secondary sections (прототип `nav-btn--second`). */
  navSectionStart?: boolean;
  /** Lead desk key for home tiles and test ids (`ld-tile-*`, `ld-mini-*`). */
  leadKey?: string;
};

/** Standalone MASTER sidebar order (reference roles.js pa). */
export const MASTER_DESKTOP_NAV: MasterNavItem[] = [
  { href: "/", label: "Главная", icon: "home" },
  { href: "/projects", label: "Проекты", icon: "route" },
  { href: "/clients", label: "Клиенты", icon: "clients" },
  { href: "/recommendations", label: "Сертификаты", icon: "recommendations" },
  { href: "/scanner", label: "Сканер", icon: "scanner" },
  { href: "/partners", label: "Партнёры", icon: "partners", badgeKey: "partners" },
  { href: "/settlements", label: "Кошелёк", icon: "wallet" },
  { href: "/profile", label: "Профиль", icon: "profile" },
];

export const MASTER_MOBILE_BOTTOM_KEYS = ["home", "scanner", "wallet", "profile"] as const;

export const MASTER_MOBILE_BOTTOM: MasterNavItem[] = [
  { href: "/", label: "Главная", icon: "home" },
  { href: "/projects", label: "Проекты", icon: "route" },
  { href: "/scanner", label: "Сканер", icon: "scanner" },
  { href: "/settlements", label: "Кошелёк", icon: "wallet" },
];

export function masterNavMoreItems(): MasterNavItem[] {
  const bottomHrefs = new Set(MASTER_MOBILE_BOTTOM.map((i) => i.href));
  return MASTER_DESKTOP_NAV.filter((item) => !bottomHrefs.has(item.href));
}

export function masterPageTitle(pathname: string): string {
  const exact: Record<string, string> = {
    "/": "Главная",
    "/clients": "Клиенты",
    "/recommendations": "Сертификаты",
    "/scanner": "Сканер",
    "/partners": "Партнёры",
    "/settlements": "Кошелёк",
    "/profile": "Профиль",
    "/projects": "Проекты",
    "/notifications": "Уведомления",
    "/login": "Вход",
    "/join": "Регистрация",
    "/onboarding": "Регистрация",
  };
  if (exact[pathname]) return exact[pathname]!;
  const match = MASTER_DESKTOP_NAV.find(
    (item) => item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`)),
  );
  return match?.label ?? "Кабинет партнёра";
}
