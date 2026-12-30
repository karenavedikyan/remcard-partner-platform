import { pluralRu } from "@/lib/repair-projects/format";
import type { DoorDeskBucket, DoorDeskTab } from "@/lib/organization-door-desk-lifecycle/types";

export const DOOR_DESK_TRASH_RETENTION_DAYS = 30;

export const DOOR_DESK_LIFECYCLE_EMPTY = {
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
} as const;

const KIND_LABELS: Record<DoorDeskTab, [string, string, string]> = {
  quotes: ["просчёт", "просчёта", "просчётов"],
  orders: ["заказ", "заказа", "заказов"],
  buys: ["заявка", "заявки", "заявок"],
  tasks: ["задание", "задания", "заданий"],
};

export function doorDeskLifeBucket(
  item: Pick<{ archivedAt?: string | null; deletedAt?: string | null }, "archivedAt" | "deletedAt">,
): DoorDeskBucket {
  if (item.deletedAt) return "trash";
  if (item.archivedAt) return "arch";
  return "active";
}

type DoorDeskLifeItem = Pick<
  { archivedAt?: string | null; deletedAt?: string | null },
  "archivedAt" | "deletedAt"
>;

export function doorDeskFilterByBucket<T extends DoorDeskLifeItem>(
  items: T[],
  bucket: DoorDeskBucket,
  readBucket: (item: T) => DoorDeskBucket = doorDeskLifeBucket,
): T[] {
  return items.filter((x) => readBucket(x) === bucket);
}

export function doorDeskBucketCount<T extends DoorDeskLifeItem>(
  items: T[],
  bucket: DoorDeskBucket,
  readBucket: (item: T) => DoorDeskBucket = doorDeskLifeBucket,
): number {
  return doorDeskFilterByBucket(items, bucket, readBucket).length;
}

export function doorDeskBucketEmptyMessage(bucket: DoorDeskBucket): string {
  if (bucket === "arch") {
    return "В архиве пусто. Сюда уходит то, с чем работа закончена.";
  }
  if (bucket === "trash") {
    return "Корзина пуста.";
  }
  return "Здесь пусто.";
}

export function doorDeskKindCountLabel(tab: DoorDeskTab, n: number): string {
  return `${n} ${pluralRu(n, ...KIND_LABELS[tab])}`;
}

export function doorDeskTrashRowHint(
  item: Pick<{ daysLeft?: number | null }, "daysLeft">,
): string | null {
  const left = item.daysLeft;
  if (left == null || !Number.isFinite(left)) return null;
  const days = Math.max(1, Math.round(left));
  return `в корзине ещё ${days} ${pluralRu(days, "день", "дня", "дней")}`;
}

export function doorDeskOpenAllowed(bucket: DoorDeskBucket): boolean {
  return bucket !== "trash";
}