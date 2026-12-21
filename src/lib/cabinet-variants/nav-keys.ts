import type { NavIconKey } from "@/components/layout/NavIcons";
import type { CabinetVariant } from "./types";
import { REPAIR_PROJECTS_HREF, REPAIR_PROJECTS_RATES_HREF } from "@/lib/repair-projects/routes";
import { repairProjectNewWizardPath } from "@/lib/repair-projects/routes";
import {
  PARTNER_LEADS_HREF,
  PARTNER_STAGE_ORDERS_HREF,
  PARTNER_STAGE_ORDERS_NEW_HREF,
} from "./routes";

/** Prototype cabinet nav / pin / more key (partner/cab-variants.js). */
export type CabinetVariantNavKey =
  | "home"
  | "routes"
  | "calc"
  | "wallet"
  | "clients"
  | "install"
  | "lead"
  | "cert"
  | "scan"
  | "client"
  | "partner"
  | "new"
  | "mat"
  | "profile";

export type CabinetVariantNavItem = {
  key: CabinetVariantNavKey;
  href: string;
  label: string;
  icon: NavIconKey;
  badgeKey?: "partners";
};

function routesLabel(variant: CabinetVariant): string {
  return variant.section;
}

export function cabinetVariantNavItem(
  key: CabinetVariantNavKey,
  variant: CabinetVariant,
): CabinetVariantNavItem {
  switch (key) {
    case "home":
      return { key, href: "/", label: "Главная", icon: "home" };
    case "routes":
      return { key, href: REPAIR_PROJECTS_HREF, label: routesLabel(variant), icon: "route" };
    case "calc":
      return { key, href: REPAIR_PROJECTS_RATES_HREF, label: "Расчёт", icon: "route" };
    case "wallet":
      return { key, href: "/settlements", label: "Кошелёк", icon: "wallet" };
    case "clients":
      return { key, href: "/clients", label: "Клиенты", icon: "clients" };
    case "install":
      return { key, href: PARTNER_STAGE_ORDERS_HREF, label: routesLabel(variant), icon: "route" };
    case "lead":
      return { key, href: PARTNER_LEADS_HREF, label: "Заявки", icon: "clients" };
    case "cert":
      return { key, href: "/recommendations", label: "Сертификаты", icon: "recommendations" };
    case "scan":
      return { key, href: "/scanner", label: "Сканер", icon: "scanner" };
    case "client":
      return { key, href: "/clients", label: "Клиенты", icon: "clients" };
    case "partner":
      return {
        key,
        href: "/partners",
        label: "Партнёры",
        icon: "partners",
        badgeKey: "partners",
      };
    case "new":
      return {
        key,
        href: repairProjectNewWizardPath(),
        label: "Новый заказ",
        icon: "route",
      };
    case "mat":
      return {
        key,
        href: `${REPAIR_PROJECTS_HREF}/purchases`,
        label: "Материалы",
        icon: "catalog",
      };
    case "profile":
      return { key, href: "/profile", label: "Профиль", icon: "profile" };
    default: {
      const _exhaustive: never = key;
      return _exhaustive;
    }
  }
}

export function cabinetVariantMainActionHref(variant: CabinetVariant): string {
  const [icon] = variant.main;
  if (icon === "calculator" || variant.mainNav === "calc") {
    return REPAIR_PROJECTS_RATES_HREF;
  }
  if (variant.role === "specialist" && variant.id === "c1") {
    return repairProjectNewWizardPath();
  }
  if (variant.role === "specialist") {
    const label = variant.main[1];
    if (label.includes("выезд")) {
      return PARTNER_STAGE_ORDERS_NEW_HREF;
    }
    if (label.includes("заказ")) {
      return PARTNER_STAGE_ORDERS_NEW_HREF;
    }
    return repairProjectNewWizardPath();
  }
  return PARTNER_STAGE_ORDERS_NEW_HREF;
}