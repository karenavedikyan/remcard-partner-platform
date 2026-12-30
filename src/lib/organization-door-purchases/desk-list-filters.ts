import {
  doorDeskListFilterByPeriod,
  doorDeskListFilterBySearch,
  doorDeskListHaystackIncludes,
  type DoorDeskListPeriod,
} from "@/lib/organization-door-quotes/desk-list-filters";
import { doorPurchasesDeskSellerDisplayName } from "@/lib/organization-door-purchases/desk-logic";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

export type { DoorDeskListPeriod } from "@/lib/organization-door-quotes/desk-list-filters";
export { DOOR_DESK_LIST_PERIODS } from "@/lib/organization-door-quotes/desk-list-filters";

export function doorPurchaseDeskListSearchHaystack(item: OrganizationDoorPurchaseListItem): string {
  const client = item.client.trim();
  const orderPart =
    item.orderNo != null
      ? `заказ № ${item.orderNo}${client ? ` · ${client}` : ""}`
      : client;
  return [doorPurchasesDeskSellerDisplayName(item.seller), item.title, orderPart, client]
    .filter(Boolean)
    .join(" ");
}

export function doorPurchaseDeskListApplyToolsFilters(
  items: OrganizationDoorPurchaseListItem[],
  opts: {
    query: string;
    period: DoorDeskListPeriod;
    now?: Date;
  },
): OrganizationDoorPurchaseListItem[] {
  let list = doorDeskListFilterByPeriod(items, opts.period, (j) => j.date, opts.now);
  list = doorDeskListFilterBySearch(list, opts.query, (j, q) =>
    doorDeskListHaystackIncludes(doorPurchaseDeskListSearchHaystack(j), q),
  );
  return list;
}