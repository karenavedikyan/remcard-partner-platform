import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

export type DoorPurchasesDeskStatusFilter = "all" | "active" | "received" | "off";

export type DoorPurchasesDeskSellerFilter = string;

const ACTIVE: OrganizationDoorPurchaseListItem["status"][] = [
  "draft",
  "sent",
  "invoiced",
  "paid",
  "shipped",
];

export function doorPurchasesDeskUniqueSellers(items: OrganizationDoorPurchaseListItem[]): string[] {
  const set = new Set<string>();
  for (const it of items) {
    const s = it.seller.trim();
    if (s) set.add(s);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "ru"));
}

export function doorPurchasesDeskFilterItems(
  items: OrganizationDoorPurchaseListItem[],
  statusFilter: DoorPurchasesDeskStatusFilter,
  sellerFilter: DoorPurchasesDeskSellerFilter,
): OrganizationDoorPurchaseListItem[] {
  return items.filter((it) => {
    if (sellerFilter !== "" && it.seller.trim() !== sellerFilter) return false;
    if (statusFilter === "all") return true;
    if (statusFilter === "active") return ACTIVE.includes(it.status);
    if (statusFilter === "received") return it.status === "received";
    return it.status === "off";
  });
}

export function doorPurchasesDeskStatusFilterCount(
  items: OrganizationDoorPurchaseListItem[],
  filter: DoorPurchasesDeskStatusFilter,
): number {
  return doorPurchasesDeskFilterItems(items, filter, "").length;
}

export function doorPurchasesDeskSellerFilterCount(
  items: OrganizationDoorPurchaseListItem[],
  seller: DoorPurchasesDeskSellerFilter,
): number {
  return doorPurchasesDeskFilterItems(items, "all", seller).length;
}

export function doorPurchaseDeskWhoLabel(item: OrganizationDoorPurchaseListItem): string {
  if (item.orderNo != null) return `Заказ № ${item.orderNo}`;
  const client = item.client.trim();
  return client || "Клиент не указан";
}

export function doorPurchaseUnavailableCount(
  item: OrganizationDoorPurchaseListItem,
): number {
  if (!item.answer) return 0;
  return item.lines.filter((line) => item.answer?.availability[line.k] === "no").length;
}