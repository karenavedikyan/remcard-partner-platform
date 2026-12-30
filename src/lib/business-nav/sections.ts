import { DOORS_CALCULATOR_HREF } from "@/lib/door-calculator/access";
import { doorCalculatorCabinetSectionTitle } from "@/lib/door-calculator/cabinet-section-title";
import { PARTNER_1C_CATALOG_HREF } from "@/lib/partner-1c-catalog/gate";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";
import type { MasterNavItem } from "@/lib/master-nav/sections";

export type BusinessNavItem = MasterNavItem;

export type BusinessLeadNavKey =
  | "home"
  | "routes"
  | "clients"
  | "goods"
  | "wallet"
  | "scanner"
  | "recommendations"
  | "partners"
  | "calc"
  | "team"
  | "profile";

/** Prototype `LEAD_NAV_MAIN` keys for store (без «Проекты»). */
export const STORE_LEAD_MAIN_KEYS: readonly BusinessLeadNavKey[] = [
  "home",
  "clients",
  "goods",
  "wallet",
] as const;

/** Prototype `LEAD_NAV_MAIN` for company. */
export const COMPANY_LEAD_MAIN_KEYS: readonly BusinessLeadNavKey[] = [
  "home",
  "routes",
  "clients",
  "goods",
  "wallet",
] as const;

/** Prototype `LEAD_NAV_MORE` (порядок как в lead-desk.js). */
export const LEAD_MORE_KEYS: readonly BusinessLeadNavKey[] = [
  "scanner",
  "recommendations",
  "partners",
  "calc",
  "team",
  "profile",
] as const;

function markNavSectionStart(
  items: BusinessNavItem[],
  mainCount: number,
): BusinessNavItem[] {
  return items.map((item, index) =>
    index === mainCount ? { ...item, navSectionStart: true } : item,
  );
}

const BUSINESS_LEAD_ITEM: Record<
  Exclude<BusinessLeadNavKey, "team">,
  Omit<BusinessNavItem, "leadKey">
> = {
  home: { href: "/", label: "Главная", icon: "home" },
  routes: { href: REPAIR_PROJECTS_HREF, label: "Проекты", icon: "route" },
  clients: { href: "/clients", label: "Клиенты", icon: "clients" },
  goods: { href: PARTNER_1C_CATALOG_HREF, label: "Каталог", icon: "catalog" },
  wallet: { href: "/settlements", label: "Кошелёк", icon: "wallet" },
  scanner: { href: "/scanner", label: "Сканер", icon: "scanner" },
  recommendations: { href: "/recommendations", label: "Сертификаты", icon: "recommendations" },
  partners: { href: "/partners", label: "Партнёры", icon: "partners", badgeKey: "partners" },
  calc: {
    href: DOORS_CALCULATOR_HREF,
    label: doorCalculatorCabinetSectionTitle(["doors"]),
    icon: "doors",
  },
  profile: { href: "/profile", label: "Профиль", icon: "profile" },
};

function leadItem(key: BusinessLeadNavKey): BusinessNavItem {
  if (key === "team") {
    return {
      href: COMPANY_TEAM_NAV_HREF,
      label: "Сотрудники",
      icon: "team",
      leadKey: key,
    };
  }
  return { ...BUSINESS_LEAD_ITEM[key], leadKey: key };
}

export const COMPANY_TEAM_NAV_HREF = "/profile?section=team";

const STORE_LEAD_MAIN_NAV = STORE_LEAD_MAIN_KEYS.map(leadItem);
const STORE_LEAD_MORE_NAV = LEAD_MORE_KEYS.filter((key) => key !== "team").map(leadItem);

export const STORE_DESKTOP_NAV: BusinessNavItem[] = markNavSectionStart(
  [...STORE_LEAD_MAIN_NAV, ...STORE_LEAD_MORE_NAV],
  STORE_LEAD_MAIN_KEYS.length,
);

export const STORE_MOBILE_BOTTOM: BusinessNavItem[] = [...STORE_LEAD_MAIN_NAV];

const COMPANY_LEAD_MAIN_NAV = COMPANY_LEAD_MAIN_KEYS.map(leadItem);
const COMPANY_LEAD_MORE_NAV = LEAD_MORE_KEYS.map(leadItem);

export const COMPANY_DESKTOP_NAV: BusinessNavItem[] = markNavSectionStart(
  [...COMPANY_LEAD_MAIN_NAV, ...COMPANY_LEAD_MORE_NAV],
  COMPANY_LEAD_MAIN_KEYS.length,
);

/** Company mobile bottom: первые четыре главных (без «Кошелёк»). */
export const COMPANY_MOBILE_BOTTOM: BusinessNavItem[] = COMPANY_LEAD_MAIN_KEYS.slice(0, 4).map(
  leadItem,
);

/** @deprecated Use STORE_MOBILE_BOTTOM. */
export const BUSINESS_MOBILE_BOTTOM = STORE_MOBILE_BOTTOM;

export function businessLeadMainKeys(partnerType: "STORE" | "COMPANY"): readonly BusinessLeadNavKey[] {
  return partnerType === "COMPANY" ? COMPANY_LEAD_MAIN_KEYS : STORE_LEAD_MAIN_KEYS;
}

export function businessNavMoreItems(
  desktop: BusinessNavItem[],
  mobileBottom: BusinessNavItem[] = STORE_MOBILE_BOTTOM,
): BusinessNavItem[] {
  const bottomHrefs = new Set(mobileBottom.map((i) => i.href));
  return desktop.filter((item) => !bottomHrefs.has(item.href));
}

export function businessPageTitle(pathname: string, desktop: BusinessNavItem[]): string {
  const exact: Record<string, string> = {
    "/": "Главная",
    "/clients": "Клиенты",
    "/recommendations": "Сертификаты",
    "/scanner": "Сканер",
    "/catalog": "Каталог",
    "/doors-calculator": doorCalculatorCabinetSectionTitle(["doors"]),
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
  const match = desktop.find((item) => {
    const path = item.href.split("?")[0]!;
    return path !== "/" && (pathname === path || pathname.startsWith(`${path}/`));
  });
  return match?.label ?? "Кабинет партнёра";
}

export function businessPageTitleWithSection(
  pathname: string,
  section: string | null,
  desktop: BusinessNavItem[],
): string {
  if (pathname === "/profile" && section === "team") {
    return "Сотрудники";
  }
  return businessPageTitle(pathname, desktop);
}