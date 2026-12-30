/** Жизненный цикл строк списков «Просчёты», «Заказы», «Закупки», «Задания» (калькулятор дверей). */

export type DoorDeskBucket = "active" | "arch" | "trash";

export type DoorDeskTab = "quotes" | "orders" | "buys" | "tasks";

export type DoorDeskBulkAction =
  | "archive"
  | "unarchive"
  | "trash"
  | "restore"
  | "purge";

export type DoorDeskBulkSkipReason = "not_owner" | "wrong_state" | "not_found";

export type DoorDeskBulkResponse = {
  done: string[];
  skipped: Array<{ id: string; reason: DoorDeskBulkSkipReason }>;
};

export type DoorDeskLifecycleFields = {
  archivedAt: string | null;
  deletedAt: string | null;
  purgeAt: string | null;
  daysLeft: number | null;
};