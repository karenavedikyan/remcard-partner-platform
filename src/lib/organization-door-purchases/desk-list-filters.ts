import {
  doorDeskListFilterByPeriod,
  doorDeskListFilterBySearch,
  doorDeskListHaystackIncludes,
  type DoorDeskListPeriod,
} from "@/lib/organization-door-quotes/desk-list-filters";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  doorPurchaseDeskBuyWhoLabel,
  doorPurchasesDeskSellerDisplayName,
} from "@/lib/organization-door-purchases/desk-logic";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

export type { DoorDeskListPeriod } from "@/lib/organization-door-quotes/desk-list-filters";
export { DOOR_DESK_LIST_PERIODS } from "@/lib/organization-door-quotes/desk-list-filters";

/** Как в прототипе: продавец, название и подпись «для какого заказа». */
export function doorPurchaseDeskListSearchHaystack(
  item: OrganizationDoorPurchaseListItem,
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem> = new Map(),
): string {
  return [
    doorPurchasesDeskSellerDisplayName(item.seller),
    item.title,
    doorPurchaseDeskBuyWhoLabel(item, quotesById),
  ]
    .filter(Boolean)
    .join(" ");
}

export function doorPurchaseDeskListApplyToolsFilters(
  items: OrganizationDoorPurchaseListItem[],
  opts: {
    query: string;
    period: DoorDeskListPeriod;
    now?: Date;
    quotesById?: ReadonlyMap<string, OrganizationDoorQuoteListItem>;
  },
): OrganizationDoorPurchaseListItem[] {
  let list = doorDeskListFilterByPeriod(items, opts.period, (j) => j.date, opts.now);
  list = doorDeskListFilterBySearch(list, opts.query, (j, q) =>
    doorDeskListHaystackIncludes(doorPurchaseDeskListSearchHaystack(j, opts.quotesById), q),
  );
  return list;
}