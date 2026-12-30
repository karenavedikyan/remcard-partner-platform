import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type DoorDeskListPeriod = "all" | "0" | "7" | "30";

export type DoorDeskListToolsVariant = "quotes" | "orders" | "buys" | "tasks";

export const DOOR_DESK_LIST_PERIODS: ReadonlyArray<{ id: DoorDeskListPeriod; label: string }> = [
  { id: "all", label: "Всё время" },
  { id: "0", label: "Сегодня" },
  { id: "7", label: "7 дней" },
  { id: "30", label: "30 дней" },
];

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Календарный день записи в локальной зоне. ISO или YYYY-MM-DD. */
export function doorDeskListParseLocalDay(value: string): Date | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, day] = trimmed.split("-").map(Number);
    const d = new Date(y, m - 1, day);
    if (Number.isNaN(d.getTime())) return null;
    return startOfLocalDay(d);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return startOfLocalDay(parsed);
}

/** Сколько полных календарных дней назад создана запись (0 — сегодня). */
export function doorDeskListRecordAgeDays(recordIsoOrYmd: string, now = new Date()): number | null {
  const recordDay = doorDeskListParseLocalDay(recordIsoOrYmd);
  if (!recordDay) return null;
  const today = startOfLocalDay(now);
  const diffMs = today.getTime() - recordDay.getTime();
  if (diffMs < 0) return 0;
  return Math.round(diffMs / 86_400_000);
}

export function doorDeskListMatchesPeriod(
  recordDate: string,
  period: DoorDeskListPeriod,
  now = new Date(),
): boolean {
  if (period === "all") return true;
  const age = doorDeskListRecordAgeDays(recordDate, now);
  if (age == null) return false;
  return age <= Number(period);
}

export function doorDeskListNormalizeSearch(query: string): string {
  return query.trim().toLowerCase();
}

export function doorDeskListHaystackIncludes(haystack: string, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  return haystack.toLowerCase().includes(normalizedQuery);
}

export function doorQuoteDeskListSearchHaystack(item: OrganizationDoorQuoteListItem): string {
  const parts = [
    item.client,
    item.phone,
    item.title,
    item.meta,
    item.orderNo != null ? `№ ${item.orderNo}` : "",
    item.orderNo != null ? String(item.orderNo) : "",
  ];
  return parts.filter(Boolean).join(" ");
}

export function doorDeskListFilterByPeriod<T>(
  items: T[],
  period: DoorDeskListPeriod,
  getRecordDate: (item: T) => string,
  now = new Date(),
): T[] {
  if (period === "all") return items;
  return items.filter((item) => doorDeskListMatchesPeriod(getRecordDate(item), period, now));
}

export function doorDeskListFilterBySearch<T>(
  items: T[],
  query: string,
  matches: (item: T, normalizedQuery: string) => boolean,
): T[] {
  const q = doorDeskListNormalizeSearch(query);
  if (!q) return items;
  return items.filter((item) => matches(item, q));
}

export function doorQuoteDeskListApplyToolsFilters(
  items: OrganizationDoorQuoteListItem[],
  opts: {
    query: string;
    period: DoorDeskListPeriod;
    now?: Date;
    getRecordDate?: (item: OrganizationDoorQuoteListItem) => string;
  },
): OrganizationDoorQuoteListItem[] {
  const getDate = opts.getRecordDate ?? ((j) => j.createdAt);
  let list = doorDeskListFilterByPeriod(items, opts.period, getDate, opts.now);
  list = doorDeskListFilterBySearch(list, opts.query, (j, q) =>
    doorDeskListHaystackIncludes(doorQuoteDeskListSearchHaystack(j), q),
  );
  return list;
}