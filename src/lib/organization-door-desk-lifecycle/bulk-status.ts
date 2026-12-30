import type { DoorDeskTab } from "@/lib/organization-door-desk-lifecycle/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorPurchaseStatusAction } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { OrganizationDoorQuoteStatusAction } from "@/lib/organization-door-quotes/types";

export type DoorDeskBulkStateUiAction = string;

export const DOOR_DESK_BULK_STATE_OPTIONS: Record<
  Exclude<DoorDeskTab, "tasks">,
  ReadonlyArray<readonly [DoorDeskBulkStateUiAction, string]>
> = {
  quotes: [
    ["order", "В заказ"],
    ["lost", "Отказ"],
    ["back", "Вернуть в работу"],
  ],
  orders: [
    ["done", "Выполнен"],
    ["order", "Вернуть в работу"],
  ],
  buys: [
    ["paid", "Оплачена"],
    ["received", "Получена"],
    ["off", "Отменить"],
    ["back", "Вернуть в работу"],
  ],
};

export function doorDeskBulkStatusSay(changed: number, total: number): string {
  return changed === total
    ? `Состояние изменено: ${changed}`
    : `Состояние изменено: ${changed} из ${total}. Остальным оно не подходит`;
}

export function resolveDoorDeskBulkQuoteStatusAction(
  item: OrganizationDoorQuoteListItem,
  uiAction: DoorDeskBulkStateUiAction,
  canManageOrders: boolean,
): OrganizationDoorQuoteStatusAction | null {
  if (uiAction === "order") {
    if (!canManageOrders) return null;
    if (item.status === "quote" || item.status === "client") return "order";
    if (item.status === "done") return "reopen";
    return null;
  }
  if (uiAction === "lost") {
    if (item.status !== "quote" && item.status !== "client") return null;
    return "lost";
  }
  if (uiAction === "back") {
    if (item.status !== "lost") return null;
    return "back";
  }
  if (uiAction === "done") {
    if (!canManageOrders) return null;
    if (item.status !== "order") return null;
    return "done";
  }
  return null;
}

export function resolveDoorDeskBulkPurchaseStatusAction(
  item: OrganizationDoorPurchaseListItem,
  uiAction: DoorDeskBulkStateUiAction,
): OrganizationDoorPurchaseStatusAction | null {
  if (uiAction === "paid") {
    if (item.status !== "invoiced") return null;
    return "paid";
  }
  if (uiAction === "received") {
    if (item.status !== "shipped") return null;
    return "received";
  }
  if (uiAction === "off") {
    if (item.status !== "draft" && item.status !== "sent" && item.status !== "invoiced") return null;
    return "cancel";
  }
  if (uiAction === "back") {
    if (item.status !== "off") return null;
    return "restore";
  }
  return null;
}