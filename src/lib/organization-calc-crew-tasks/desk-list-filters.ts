import {
  doorDeskListFilterByPeriod,
  doorDeskListFilterBySearch,
  doorDeskListHaystackIncludes,
  type DoorDeskListPeriod,
} from "@/lib/organization-door-quotes/desk-list-filters";
import { calcCrewTaskExecutorDisplayName } from "@/lib/organization-calc-crew-tasks/desk-logic";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";

export type { DoorDeskListPeriod } from "@/lib/organization-door-quotes/desk-list-filters";
export { DOOR_DESK_LIST_PERIODS } from "@/lib/organization-door-quotes/desk-list-filters";

export function calcCrewTaskDeskListSearchHaystack(item: OrganizationCalcCrewTaskListItem): string {
  const order = item.orderNo != null ? `№ ${item.orderNo}` : "";
  return [
    calcCrewTaskExecutorDisplayName(item.executor),
    item.title,
    item.context,
    item.place,
    item.client,
    order,
  ]
    .filter(Boolean)
    .join(" ");
}

export function calcCrewTaskDeskListApplyToolsFilters(
  items: OrganizationCalcCrewTaskListItem[],
  opts: {
    query: string;
    period: DoorDeskListPeriod;
    now?: Date;
  },
): OrganizationCalcCrewTaskListItem[] {
  let list = doorDeskListFilterByPeriod(items, opts.period, (j) => j.createdAt, opts.now);
  list = doorDeskListFilterBySearch(list, opts.query, (j, q) =>
    doorDeskListHaystackIncludes(calcCrewTaskDeskListSearchHaystack(j), q),
  );
  return list;
}