import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type DoorMineJournalFilter =
  | "all"
  | "draft"
  | "quote"
  | "client"
  | "peer"
  | "project"
  | "incoming";

export function doorMineJournalFilterItems(
  items: OrganizationDoorQuoteListItem[],
  filter: DoorMineJournalFilter,
): OrganizationDoorQuoteListItem[] {
  if (filter === "all") return items;
  if (filter === "draft") return items.filter((j) => j.status === "draft");
  if (filter === "quote") {
    return items.filter((j) => j.status === "quote" || j.status === "lost");
  }
  if (filter === "client") return items.filter((j) => j.status === "client");
  if (filter === "peer") return items.filter((j) => j.status === "peer");
  if (filter === "incoming") return items.filter((j) => j.status === "incoming");
  if (filter === "project") {
    return items.filter((j) => j.status === "order" || j.status === "done");
  }
  return items;
}

export function doorMineJournalFilterCount(
  items: OrganizationDoorQuoteListItem[],
  filter: DoorMineJournalFilter,
): number {
  return doorMineJournalFilterItems(items, filter).length;
}

export function doorMineJournalDraftCount(items: OrganizationDoorQuoteListItem[]): number {
  return doorMineJournalFilterItems(items, "draft").length;
}