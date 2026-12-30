import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import { pluralRu } from "@/lib/repair-projects/format";
import { parseDoorQuoteStatePurchaseLines } from "@/lib/organization-door-purchases/quote-purchase-lines";

export const DOOR_QUOTE_PURCHASE_PICK_STATUSES = new Set<OrganizationDoorQuoteListItem["status"]>([
  "quote",
  "client",
]);

export function doorPurchasePickOrders(
  items: OrganizationDoorQuoteListItem[],
): OrganizationDoorQuoteListItem[] {
  return items
    .filter((j) => j.status === "order")
    .slice()
    .sort((a, b) => (b.orderNo ?? 0) - (a.orderNo ?? 0));
}

export function doorPurchasePickQuotes(
  items: OrganizationDoorQuoteListItem[],
): OrganizationDoorQuoteListItem[] {
  return items.filter((j) => DOOR_QUOTE_PURCHASE_PICK_STATUSES.has(j.status));
}

function purchaseLinkedToQuoteId(
  purchase: OrganizationDoorPurchaseListItem,
  quoteId: string,
): boolean {
  if (purchase.quoteId === quoteId) return true;
  if (purchase.quoteIds.includes(quoteId)) return true;
  return purchase.lines.some((line) => line.parts?.some((part) => part.quoteId === quoteId));
}

export function purchasesLinkedToQuote(
  purchases: OrganizationDoorPurchaseListItem[],
  quoteId: string,
): OrganizationDoorPurchaseListItem[] {
  return purchases.filter((p) => purchaseLinkedToQuoteId(p, quoteId));
}

export function purchaseLineCountFromQuoteState(state: Record<string, unknown>): number {
  return parseDoorQuoteStatePurchaseLines(state).length;
}

export function purchasePositionsLabel(count: number): string {
  if (count <= 0) return "позиций закупки нет";
  return `${count} ${pluralRu(count, "позиция", "позиции", "позиций")}`;
}

export function purchasePickDefaultSelected(
  row: { id: string; status: OrganizationDoorQuoteListItem["status"]; lineCount: number },
  existingPurchaseCount: number,
): boolean {
  return (
    row.status === "order" &&
    row.lineCount > 0 &&
    existingPurchaseCount === 0
  );
}

export function existingPurchaseSellersLabel(
  purchases: OrganizationDoorPurchaseListItem[],
): string {
  const names = [...new Set(purchases.map((p) => p.seller.trim()).filter(Boolean))];
  return names.join(", ");
}