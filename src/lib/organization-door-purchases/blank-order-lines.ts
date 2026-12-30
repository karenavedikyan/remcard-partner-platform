import type { OrganizationDoorPurchaseLine } from "@/lib/organization-door-purchases/types";

/** При выборе «К заказу» — parts на строках; верхний quoteId в POST не передаём. */
export function doorPurchaseBlankLinesWithOrderParts(
  lines: OrganizationDoorPurchaseLine[],
  orderQuoteId: string | null,
): OrganizationDoorPurchaseLine[] {
  const orderId = orderQuoteId?.trim() ?? "";
  if (!orderId) return lines;
  return lines.map((line) => ({
    ...line,
    parts: [{ quoteId: orderId, qty: line.qty }],
  }));
}