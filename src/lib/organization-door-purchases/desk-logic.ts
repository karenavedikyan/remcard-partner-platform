import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type {
  OrganizationDoorPurchaseLine,
  OrganizationDoorPurchaseListItem,
  OrganizationDoorPurchaseStatus,
} from "@/lib/organization-door-purchases/types";
import { ORGANIZATION_DOOR_PURCHASE_STATUS_ORDER } from "@/lib/organization-door-purchases/status";
import { pluralRu } from "@/lib/repair-projects/format";

/** Все продавцы в отборе. */
export const DOOR_PURCHASE_SELLER_FILTER_ALL = "";

/** Ключ продавца без названия в отборе. */
export const DOOR_PURCHASE_SELLER_FILTER_UNSET = "__unset__";

export type DoorPurchasesDeskStatusFilter = "all" | OrganizationDoorPurchaseStatus;

export type DoorPurchasesDeskSellerFilter = string;

export function doorPurchasesDeskSellerKey(seller: string): string {
  const trimmed = seller.trim();
  return trimmed ? trimmed : DOOR_PURCHASE_SELLER_FILTER_UNSET;
}

export function doorPurchasesDeskSellerLabel(key: DoorPurchasesDeskSellerFilter): string {
  if (key === DOOR_PURCHASE_SELLER_FILTER_ALL) return "Все продавцы";
  if (key === DOOR_PURCHASE_SELLER_FILTER_UNSET) return "Продавец не указан";
  return key;
}

export function doorPurchasesDeskSellerDisplayName(seller: string): string {
  const trimmed = seller.trim();
  return trimmed || "Продавец не указан";
}

export function doorPurchasesDeskUniqueSellers(items: OrganizationDoorPurchaseListItem[]): string[] {
  const set = new Set<string>();
  for (const it of items) {
    const s = it.seller.trim();
    if (s) set.add(s);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "ru"));
}

export function doorPurchasesDeskSellerFilterKeys(items: OrganizationDoorPurchaseListItem[]): string[] {
  const keys = doorPurchasesDeskUniqueSellers(items);
  const hasUnset = items.some((it) => !it.seller.trim());
  if (hasUnset) keys.push(DOOR_PURCHASE_SELLER_FILTER_UNSET);
  return keys;
}

export function doorPurchasesDeskItemsForSeller(
  items: OrganizationDoorPurchaseListItem[],
  sellerFilter: DoorPurchasesDeskSellerFilter,
): OrganizationDoorPurchaseListItem[] {
  if (sellerFilter === DOOR_PURCHASE_SELLER_FILTER_ALL) return items;
  return items.filter((it) => doorPurchasesDeskSellerKey(it.seller) === sellerFilter);
}

export function doorPurchasesDeskPresentStatuses(
  items: OrganizationDoorPurchaseListItem[],
): OrganizationDoorPurchaseStatus[] {
  const present = new Set<OrganizationDoorPurchaseStatus>();
  for (const it of items) present.add(it.status);
  return ORGANIZATION_DOOR_PURCHASE_STATUS_ORDER.filter((s) => present.has(s));
}

export function doorPurchasesDeskFilterItems(
  items: OrganizationDoorPurchaseListItem[],
  statusFilter: DoorPurchasesDeskStatusFilter,
  sellerFilter: DoorPurchasesDeskSellerFilter,
): OrganizationDoorPurchaseListItem[] {
  return doorPurchasesDeskItemsForSeller(items, sellerFilter).filter((it) => {
    if (statusFilter === "all") return true;
    return it.status === statusFilter;
  });
}

export function doorPurchasesDeskStatusFilterCount(
  items: OrganizationDoorPurchaseListItem[],
  statusFilter: DoorPurchasesDeskStatusFilter,
  sellerFilter: DoorPurchasesDeskSellerFilter,
): number {
  return doorPurchasesDeskFilterItems(items, statusFilter, sellerFilter).length;
}

export function doorPurchasesDeskSellerFilterCount(
  items: OrganizationDoorPurchaseListItem[],
  seller: DoorPurchasesDeskSellerFilter,
): number {
  return doorPurchasesDeskItemsForSeller(items, seller).length;
}

export function doorPurchaseDeskWhoLabel(item: OrganizationDoorPurchaseListItem): string {
  if (item.orderNo != null) return `Заказ № ${item.orderNo}`;
  const client = item.client.trim();
  return client || "Клиент не указан";
}

export function doorPurchaseDeskQuoteIds(item: OrganizationDoorPurchaseListItem): string[] {
  if (item.quoteIds.length) return item.quoteIds;
  if (item.quoteId) return [item.quoteId];
  return [];
}

/** Подпись «для какого заказа» (buyWho в прототипе). */
export function doorPurchaseDeskBuyWhoLabel(
  item: OrganizationDoorPurchaseListItem,
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem>,
): string {
  const ids = doorPurchaseDeskQuoteIds(item);
  if (ids.length > 1) {
    const quotes = ids
      .map((id) => quotesById.get(id))
      .filter((q): q is OrganizationDoorQuoteListItem => Boolean(q));
    if (quotes.length && quotes.every((q) => q.orderNo != null)) {
      return `заказы ${quotes.map((q) => `№ ${q.orderNo}`).join(", ")}`;
    }
    return `расчётов: ${ids.length}`;
  }
  if (ids.length === 1) {
    const q = quotesById.get(ids[0]!);
    if (q?.orderNo != null) {
      const client = q.client.trim();
      return client ? `заказ № ${q.orderNo} · ${client}` : `заказ № ${q.orderNo}`;
    }
    if (q) {
      return q.client.trim() || "";
    }
  }
  if (item.orderNo != null) {
    const client = item.client.trim();
    return client ? `заказ № ${item.orderNo} · ${client}` : `заказ № ${item.orderNo}`;
  }
  return item.client.trim() || "";
}

export function doorPurchaseDeskShowLineParts(item: OrganizationDoorPurchaseListItem): boolean {
  return doorPurchaseDeskQuoteIds(item).length > 1;
}

export function doorPurchaseDeskLinePartsLabel(
  line: OrganizationDoorPurchaseLine,
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem>,
): string {
  const parts = line.parts ?? [];
  return parts
    .map((p) => {
      const q = quotesById.get(p.quoteId);
      const orderLabel =
        q?.orderNo != null ? `№ ${q.orderNo}` : q?.client?.trim() || "заказ";
      const qtyLabel = Number.isInteger(p.qty) ? String(p.qty) : String(p.qty).replace(".", ",");
      return `${orderLabel}: ${qtyLabel}`;
    })
    .join(" · ");
}

export function doorPurchaseLinesCountLabel(count: number): string {
  return `${count} ${pluralRu(count, "позиция", "позиции", "позиций")}`;
}

export function doorPurchaseDeskCardHeadTitle(item: OrganizationDoorPurchaseListItem): string {
  const seller = item.seller.trim() || "продавец не указан";
  return `Заявка · ${seller}`;
}

export function doorPurchaseDeskCardHeadMeta(
  item: OrganizationDoorPurchaseListItem,
  dateLabel: string,
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem>,
): string {
  const who = doorPurchaseDeskBuyWhoLabel(item, quotesById);
  return [item.title, who, dateLabel].filter(Boolean).join(" · ");
}

export function doorPurchaseDeskRowSubtitle(
  item: OrganizationDoorPurchaseListItem,
  dateLabel: string,
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem>,
): string {
  const who = doorPurchaseDeskBuyWhoLabel(item, quotesById);
  const parts: string[] = [
    item.title,
    doorPurchaseLinesCountLabel(item.lines.length),
    who,
  ].filter(Boolean);
  const missing = doorPurchaseUnavailableCount(item);
  if (missing > 0) parts.push(`нет в наличии: ${missing}`);
  parts.push(dateLabel);
  return parts.join(" · ");
}

export function doorPurchaseUnavailableCount(item: OrganizationDoorPurchaseListItem): number {
  if (!item.answer) return 0;
  return item.lines.filter((line) => item.answer?.availability[line.k] === "no").length;
}

export function doorPurchaseLineUnitSum(
  item: OrganizationDoorPurchaseListItem,
  line: OrganizationDoorPurchaseListItem["lines"][number],
): number | null {
  if (!item.answer) return null;
  const av = item.answer.availability[line.k];
  const price = item.answer.prices[line.k];
  if (av === "no" || price == null || !Number.isFinite(price)) return null;
  return price * line.qty;
}

export function sellerFilterTestId(key: DoorPurchasesDeskSellerFilter): string {
  if (key === DOOR_PURCHASE_SELLER_FILTER_ALL) return "ch-b-filter-seller-all";
  if (key === DOOR_PURCHASE_SELLER_FILTER_UNSET) return "ch-b-filter-seller-unset";
  return `ch-b-filter-seller-${encodeURIComponent(key)}`;
}