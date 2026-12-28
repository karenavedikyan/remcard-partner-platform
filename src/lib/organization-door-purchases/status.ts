import type { OrganizationDoorPurchaseStatus } from "@/lib/organization-door-purchases/types";

export type DoorPurchaseDeskPillTone = "" | "accent" | "good";

const LABELS: Record<OrganizationDoorPurchaseStatus, string> = {
  draft: "Черновик",
  sent: "Отправлена",
  invoiced: "Счёт от продавца",
  paid: "Оплачена",
  shipped: "Отгружено",
  received: "Получено",
  off: "Отменена",
};

export function organizationDoorPurchaseStatusLabel(
  status: OrganizationDoorPurchaseStatus,
): string {
  return LABELS[status];
}

export function organizationDoorPurchaseStatusTone(
  status: OrganizationDoorPurchaseStatus,
): DoorPurchaseDeskPillTone {
  switch (status) {
    case "sent":
    case "invoiced":
      return "accent";
    case "received":
      return "good";
    default:
      return "";
  }
}

export function organizationDoorPurchaseAvailabilityLabel(
  code: "yes" | "order" | "no",
): string {
  switch (code) {
    case "yes":
      return "В наличии";
    case "order":
      return "Под заказ";
    default:
      return "Нет";
  }
}