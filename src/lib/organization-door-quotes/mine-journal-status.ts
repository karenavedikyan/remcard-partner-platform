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
    case "peer":
      return "Отправлен коллеге";
    case "incoming":
      return "От коллеги";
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
    case "peer":
      return "accent";
    case "order":
      return "good";
    default:
      return "";
  }
}