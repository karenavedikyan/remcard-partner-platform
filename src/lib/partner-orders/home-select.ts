import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { isSameVisitDay } from "@/lib/partner-orders/calendar";
import type { PartnerOrderWire } from "@/lib/partner-orders/types";

export function openPartnerOrders(items: readonly PartnerOrderWire[]): PartnerOrderWire[] {
  return items.filter((row) => !row.closedAt);
}

function visitOnDay(order: PartnerOrderWire, day: Date): boolean {
  if (!order.visitAt) return false;
  const visit = new Date(order.visitAt);
  if (Number.isNaN(visit.getTime())) return false;
  return isSameVisitDay(visit, day);
}

/** Блок «Сегодня» на главной: выезды по дате (С-2, С-5) или ближайшие заказы (С-4). */
export function homeTodayOrders(
  items: readonly PartnerOrderWire[],
  variant: CabinetVariant,
  reference: Date,
): PartnerOrderWire[] {
  const open = openPartnerOrders(items);
  if (variant.id === "c4") {
    return [...open]
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .slice(0, 3);
  }
  const today = open.filter((row) => visitOnDay(row, reference));
  today.sort((a, b) => {
    const ta = a.visitAt ? Date.parse(a.visitAt) : 0;
    const tb = b.visitAt ? Date.parse(b.visitAt) : 0;
    return ta - tb;
  });
  return today;
}

export function homeMainListOrders(
  items: readonly PartnerOrderWire[],
  visitDay: Date | null,
  limit = 3,
): PartnerOrderWire[] {
  let open = openPartnerOrders(items);
  if (visitDay) {
    open = open.filter((row) => visitOnDay(row, visitDay));
  }
  return [...open]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, limit);
}

export function aggregateOpenOrderMoney(items: readonly PartnerOrderWire[]): {
  sumRub: number;
  paidRub: number;
} {
  const open = openPartnerOrders(items);
  return {
    sumRub: open.reduce((sum, row) => sum + row.sumRub, 0),
    paidRub: open.reduce((sum, row) => sum + row.paidRub, 0),
  };
}