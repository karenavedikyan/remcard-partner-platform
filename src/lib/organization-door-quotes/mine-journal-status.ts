import type { OrganizationDoorQuoteStatus } from "@/lib/organization-door-quotes/types";
import type { DoorQuoteDeskPillTone } from "@/lib/organization-door-quotes/desk-status";

export function doorMineJournalStatusLabel(status: OrganizationDoorQuoteStatus): string {
  switch (status) {
    case "draft":
      return "Черновик";
    case "quote":
      return "Просчёт";
    case "client":
      return "Отправлен клиенту";
    case "lost":
      return "Отказ";
    case "order":
      return "В заказе";
    case "done":
      return "Заказ выполнен";
    default:
      return status;
  }
}

export function doorMineJournalStatusTone(status: OrganizationDoorQuoteStatus): DoorQuoteDeskPillTone {
  switch (status) {
    case "client":
      return "accent";
    case "order":
    case "done":
      return "good";
    default:
      return "";
  }
}