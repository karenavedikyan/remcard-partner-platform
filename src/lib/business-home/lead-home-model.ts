import type { BusinessLeadNavKey, BusinessNavItem } from "@/lib/business-nav/sections";
import {
  businessLeadMainKeys,
  LEAD_MORE_KEYS,
} from "@/lib/business-nav/sections";
import type { BusinessHomePartnerType } from "@/lib/business-home/copy";
import type { BusinessHomeMetricSlice } from "@/lib/business-home/metrics-types";
import {
  isReceivingAppealActive,
  type ReceivingAppealListRow,
} from "@/lib/clients-parity/receiving-appeals-api";
import type { MasterNavItem } from "@/lib/master-nav/sections";
import type { NavIconKey } from "@/components/layout/NavIcons";

export type LeadHomeTile = {
  key: Exclude<BusinessLeadNavKey, "home">;
  href: string;
  title: string;
  note: string;
  icon: NavIconKey;
  value?: string;
  unit?: string;
};

export type LeadHomeRestItem = {
  key: BusinessLeadNavKey;
  href: string;
  title: string;
  icon: NavIconKey;
  count?: string;
};

export type LeadHomeTileMetrics = {
  activeProjects: number | null;
  catalogPositions: number | null;
  appeals: ReceivingAppealListRow[] | null;
  /** False when the appeals API returned another page — do not show a partial clients count. */
  appealsListComplete: boolean;
  /** First-page freshCount from GET /api/pro/client-appeals when the list is complete. */
  appealsFreshCount?: number | null;
  /** Store: new material requests (combined with site leads in desk badge). */
  materialRequestsNewCount: number | null;
  /** Shop / company: new site client leads (SENT). */
  siteClientLeadsNewCount: number | null;
};

export function russianPlural(
  n: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(n) % 100;
  const mod = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (mod === 1) return one;
  if (mod >= 2 && mod <= 4) return few;
  return many;
}

function formatRuInt(n: number): string {
  return new Intl.NumberFormat("ru-RU").format(n);
}

function clientsTileFigure(
  appeals: ReceivingAppealListRow[] | null,
  appealsListComplete: boolean,
  appealsFreshCount?: number | null,
): { value: string; unit: string } | null {
  if (!appealsListComplete) return null;

  const fresh =
    appealsFreshCount != null
      ? Math.max(0, Math.trunc(appealsFreshCount))
      : appeals?.filter((a) => a.fresh).length ?? 0;

  if (fresh > 0) {
    return {
      value: String(fresh),
      unit: russianPlural(fresh, "новое обращение", "новых обращения", "новых обращений"),
    };
  }

  const work =
    appeals?.filter((a) => isReceivingAppealActive(a) && !a.fresh).length ?? 0;
  if (work > 0) {
    return { value: String(work), unit: "в работе" };
  }
  return null;
}

function walletTileFigure(
  partnerType: BusinessHomePartnerType,
  primary: BusinessHomeMetricSlice,
): { value: string; unit: string } | null {
  if (partnerType !== "STORE") return null;
  if (primary.state !== "ok" && primary.state !== "empty") return null;
  const count = primary.state === "ok" ? primary.value : 0;
  return {
    value: String(count),
    unit: `${russianPlural(count, "продажа", "продажи", "продаж")} сегодня`,
  };
}

const TILE_NOTES: Partial<Record<Exclude<BusinessLeadNavKey, "home">, string>> = {
  routes: "Ремонт объектов: этапы, расчёты, команда",
  clients: "Обращения и заявки",
  goods: "Товары из 1С на сайте RemCard",
  wallet: "Вознаграждения и расчёты с партнёрами",
};

export function buildLeadHomeSections(params: {
  partnerType: BusinessHomePartnerType;
  visibleNav: readonly MasterNavItem[];
  metricsPrimary: BusinessHomeMetricSlice;
  tileMetrics: LeadHomeTileMetrics;
}): { tiles: LeadHomeTile[]; rest: LeadHomeRestItem[] } {
  const { partnerType, visibleNav, metricsPrimary, tileMetrics } = params;
  const mainKeys = new Set(businessLeadMainKeys(partnerType));
  const navByKey = new Map<BusinessLeadNavKey, MasterNavItem>();
  for (const item of visibleNav) {
    const key = item.leadKey as BusinessLeadNavKey | undefined;
    if (key) navByKey.set(key, item);
  }

  const tiles: LeadHomeTile[] = [];
  for (const key of mainKeys) {
    if (key === "home") continue;
    const item = navByKey.get(key);
    if (!item) continue;
    const note =
      key === "clients"
        ? TILE_NOTES.clients!
        : TILE_NOTES[key as keyof typeof TILE_NOTES] ?? "";
    let value: string | undefined;
    let unit: string | undefined;
    if (key === "routes" && tileMetrics.activeProjects != null && tileMetrics.activeProjects > 0) {
      value = String(tileMetrics.activeProjects);
      unit = "в работе";
    }
    if (key === "clients") {
      const fig = clientsTileFigure(
        tileMetrics.appeals,
        tileMetrics.appealsListComplete,
        tileMetrics.appealsFreshCount,
      );
      if (fig) {
        value = fig.value;
        unit = fig.unit;
      }
    }
    if (key === "goods" && tileMetrics.catalogPositions != null && tileMetrics.catalogPositions > 0) {
      const n = tileMetrics.catalogPositions;
      value = formatRuInt(n);
      unit = `${russianPlural(n, "товар", "товара", "товаров")} на сайте`;
    }
    if (key === "wallet") {
      const fig = walletTileFigure(partnerType, metricsPrimary);
      if (fig) {
        value = fig.value;
        unit = fig.unit;
      }
    }
    let href = item.href;
    const requestsNew =
      (tileMetrics.siteClientLeadsNewCount ?? 0) +
      (partnerType === "STORE" ? tileMetrics.materialRequestsNewCount ?? 0 : 0);
    if (key === "clients" && (partnerType === "STORE" || partnerType === "COMPANY") && requestsNew > 0) {
      href = "/clients?desk=requests";
    }
    tiles.push({
      key,
      href,
      title: item.label,
      note,
      icon: item.icon,
      value,
      unit,
    });
  }

  const rest: LeadHomeRestItem[] = [];
  for (const key of LEAD_MORE_KEYS) {
    if (key === "team" && partnerType !== "COMPANY") continue;
    const item = navByKey.get(key);
    if (!item) continue;
    rest.push({
      key,
      href: item.href,
      title: item.label,
      icon: item.icon,
    });
  }

  return { tiles, rest };
}

/** Visible nav items for tiles must match filtered sidebar (same order as desktop). */
export function businessNavItemsForLeadHome(
  desktopNav: readonly BusinessNavItem[],
): MasterNavItem[] {
  return desktopNav.filter((item) => item.leadKey);
}