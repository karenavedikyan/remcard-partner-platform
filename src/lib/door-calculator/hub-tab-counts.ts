import { calcCrewTasksDeskOpenCount } from "@/lib/organization-calc-crew-tasks/desk-logic";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import { doorDeskFilterByBucket } from "@/lib/organization-door-desk-lifecycle/logic";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import { ORGANIZATION_DOOR_PURCHASE_OPEN_STATUSES } from "@/lib/organization-door-purchases/desk-open-statuses";
import { doorQuotesDeskFilterItems } from "@/lib/organization-door-quotes/desk-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type DoorCalculatorHubTabCounts = {
  quotes: number;
  orders: number;
  buys: number;
  tasks: number;
};

function activeDeskItems<T extends { archivedAt?: string | null; deletedAt?: string | null }>(
  items: T[],
): T[] {
  return doorDeskFilterByBucket(items, "active");
}

export function doorCalculatorHubTabCounts(input: {
  quotes: OrganizationDoorQuoteListItem[];
  purchases: OrganizationDoorPurchaseListItem[];
  tasks: OrganizationCalcCrewTaskListItem[];
}): DoorCalculatorHubTabCounts {
  const liveQuotes = activeDeskItems(input.quotes);
  const livePurchases = activeDeskItems(input.purchases);
  const liveTasks = activeDeskItems(input.tasks);

  return {
    quotes: doorQuotesDeskFilterItems(liveQuotes, "open").length,
    orders: liveQuotes.filter((j) => j.status === "order").length,
    buys: livePurchases.filter((b) => ORGANIZATION_DOOR_PURCHASE_OPEN_STATUSES.has(b.status))
      .length,
    tasks: calcCrewTasksDeskOpenCount(liveTasks),
  };
}

export function doorCalculatorHubTabCountForBadge(
  counts: DoorCalculatorHubTabCounts,
  tab: keyof DoorCalculatorHubTabCounts,
): number | undefined {
  const n = counts[tab];
  return n > 0 ? n : undefined;
}