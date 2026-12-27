import type {
  OrganizationDoorQuoteListItem,
  OrganizationDoorQuoteStatus,
} from "@/lib/organization-door-quotes/types";

export type DoorQuotesDeskFilter = "open" | "lost" | "all";

const Q_OPEN: OrganizationDoorQuoteStatus[] = ["quote", "client"];
const Q_ALL: OrganizationDoorQuoteStatus[] = ["quote", "client", "lost"];
const O_ALL: OrganizationDoorQuoteStatus[] = ["order", "done"];

export function doorQuotesDeskFilterItems(
  items: OrganizationDoorQuoteListItem[],
  filter: DoorQuotesDeskFilter,
): OrganizationDoorQuoteListItem[] {
  const quoteItems = items.filter((j) => Q_ALL.includes(j.status));
  if (filter === "open") return quoteItems.filter((j) => Q_OPEN.includes(j.status));
  if (filter === "lost") return quoteItems.filter((j) => j.status === "lost");
  return quoteItems;
}

export function doorQuotesDeskFilterCount(
  items: OrganizationDoorQuoteListItem[],
  filter: DoorQuotesDeskFilter,
): number {
  return doorQuotesDeskFilterItems(items, filter).length;
}

export function doorQuoteDeskOrderItems(
  items: OrganizationDoorQuoteListItem[],
): OrganizationDoorQuoteListItem[] {
  return items
    .filter((j) => O_ALL.includes(j.status))
    .slice()
    .sort((a, b) => {
      if (a.status === b.status) return (b.orderNo ?? 0) - (a.orderNo ?? 0);
      return a.status === "order" ? -1 : 1;
    });
}