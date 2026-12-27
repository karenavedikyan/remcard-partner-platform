import type { OrganizationDoorQuoteStatus } from "@/lib/organization-door-quotes/types";

export type DoorQuoteDeskPillTone = "" | "accent" | "good";

export function doorQuoteDeskStatusLabel(status: OrganizationDoorQuoteStatus): string {
  switch (status) {
    case "quote":
      return "Не отправлен";
    case "client":
      return "Клиент думает";
    case "lost":
      return "Отказ";
    case "order":
      return "В работе";
    case "done":
      return "Выполнен";
    default:
      return status;
  }
}

export function doorQuoteDeskStatusTone(status: OrganizationDoorQuoteStatus): DoorQuoteDeskPillTone {
  switch (status) {
    case "client":
      return "accent";
    case "order":
      return "good";
    default:
      return "";
  }
}