import type { DoorDeskBulkResponse } from "@/lib/organization-door-desk-lifecycle/types";
import type { DoorDeskTab } from "@/lib/organization-door-desk-lifecycle/types";
import {
  DOOR_DESK_TRASH_RETENTION_DAYS,
  doorDeskKindCountLabel,
} from "@/lib/organization-door-desk-lifecycle/logic";

export function doorDeskBulkArchiveSay(tab: DoorDeskTab, done: number): string {
  return `В архиве: ${doorDeskKindCountLabel(tab, done)}`;
}

export function doorDeskBulkUnarchiveSay(done: number): string {
  return `Возвращено из архива: ${done}`;
}

export function doorDeskBulkRestoreSay(done: number): string {
  return `Восстановлено: ${done}`;
}

export function doorDeskBulkTrashSay(tab: DoorDeskTab, done: number): string {
  return `В корзине: ${doorDeskKindCountLabel(tab, done)}. Хранятся ${DOOR_DESK_TRASH_RETENTION_DAYS} дней`;
}

export function doorDeskBulkPurgeSay(done: number): string {
  return `Удалено навсегда: ${done}`;
}

export function doorDeskBulkDoneCount(response: DoorDeskBulkResponse): number {
  return response.done.length;
}