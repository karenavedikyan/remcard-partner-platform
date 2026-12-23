import type { MasterNavItem } from "@/lib/master-nav/sections";
import type { CabinetVariant } from "./types";
import {
  cabinetVariantNavItem,
  cabinetVariantNavMoreLeadKeys,
  type CabinetVariantNavKey,
} from "./nav-keys";

export type CabinetVariantNavModel = {
  /** Ordered keys from `CAB` for assertions in tests. */
  mobileBottomKeys: readonly CabinetVariantNavKey[];
  mainNavKey: CabinetVariantNavKey | null;
  navMoreKey: CabinetVariantNavKey | null;
  pinKeys: readonly CabinetVariantNavKey[];
  moreKeys: readonly CabinetVariantNavKey[];
  desktop: MasterNavItem[];
  mobileBottom: MasterNavItem[];
  moreItems: () => MasterNavItem[];
};

function dedupeKeys(keys: CabinetVariantNavKey[]): CabinetVariantNavKey[] {
  const seen = new Set<CabinetVariantNavKey>();
  const out: CabinetVariantNavKey[] = [];
  for (const key of keys) {
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function toMaster(item: ReturnType<typeof cabinetVariantNavItem>): MasterNavItem {
  return {
    href: item.href,
    label: item.label,
    icon: item.icon,
    cabinetVariantKey: item.key,
    ...(item.badgeKey ? { badgeKey: item.badgeKey } : {}),
  };
}

function dedupeByHref(items: MasterNavItem[]): MasterNavItem[] {
  const seen = new Set<string>();
  const out: MasterNavItem[] = [];
  for (const item of items) {
    if (seen.has(item.href)) continue;
    seen.add(item.href);
    out.push(item);
  }
  return out;
}

export function cabinetVariantNavModel(variant: CabinetVariant): CabinetVariantNavModel {
  const navMoreKey = (variant.navMore ?? null) as CabinetVariantNavKey | null;
  const mainNavKey = (variant.mainNav ?? null) as CabinetVariantNavKey | null;
  const mobileBottomKeys = variant.nav as readonly CabinetVariantNavKey[];
  const pinKeys = variant.pins as readonly CabinetVariantNavKey[];
  const moreKeys = variant.more as readonly CabinetVariantNavKey[];

  const navMoreLeadKeys =
    variant.navMore === "lead"
      ? cabinetVariantNavMoreLeadKeys(variant)
      : navMoreKey
        ? [navMoreKey]
        : [];

  const desktopKeys = dedupeKeys([
    ...mobileBottomKeys,
    ...navMoreLeadKeys,
    ...pinKeys,
    ...moreKeys,
    ...(navMoreLeadKeys.includes("profile") ? [] : (["profile"] as const)),
  ]);

  const desktop = dedupeByHref(
    desktopKeys.map((key) => toMaster(cabinetVariantNavItem(key, variant))),
  );
  const mobileBottom = mobileBottomKeys.map((key) => toMaster(cabinetVariantNavItem(key, variant)));

  const bottomHrefs = new Set(mobileBottom.map((i) => i.href));

  return {
    mobileBottomKeys,
    mainNavKey,
    navMoreKey,
    pinKeys,
    moreKeys,
    desktop,
    mobileBottom,
    moreItems: () => desktop.filter((item) => !bottomHrefs.has(item.href)),
  };
}