"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  doorCalculatorHubTabCounts,
  type DoorCalculatorHubTabCounts,
} from "@/lib/door-calculator/hub-tab-counts";
import { fetchOrganizationCalcCrewTasks } from "@/lib/organization-calc-crew-tasks/api";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import { fetchOrganizationDoorPurchases } from "@/lib/organization-door-purchases/api";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import { fetchOrganizationDoorQuotes } from "@/lib/organization-door-quotes/api";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

const EMPTY_COUNTS: DoorCalculatorHubTabCounts = {
  quotes: 0,
  orders: 0,
  buys: 0,
  tasks: 0,
};

type HubListSnapshot = {
  quotes: OrganizationDoorQuoteListItem[];
  purchases: OrganizationDoorPurchaseListItem[];
  tasks: OrganizationCalcCrewTaskListItem[];
};

const EMPTY_LISTS: HubListSnapshot = {
  quotes: [],
  purchases: [],
  tasks: [],
};

type Options = {
  hubVisible: boolean;
  includePurchasesAndTasks: boolean;
  reloadToken: number;
};

export function useDoorCalculatorHubTabCounts({
  hubVisible,
  includePurchasesAndTasks,
  reloadToken,
}: Options) {
  const [lists, setLists] = useState<HubListSnapshot>(EMPTY_LISTS);

  useEffect(() => {
    if (!hubVisible) {
      setLists(EMPTY_LISTS);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const quotesPromise = fetchOrganizationDoorQuotes();
        const purchasesPromise = includePurchasesAndTasks
          ? fetchOrganizationDoorPurchases()
          : Promise.resolve({ items: [] as OrganizationDoorPurchaseListItem[] });
        const tasksPromise = includePurchasesAndTasks
          ? fetchOrganizationCalcCrewTasks()
          : Promise.resolve({ items: [] as OrganizationCalcCrewTaskListItem[] });
        const [quotesRes, purchasesRes, tasksRes] = await Promise.all([
          quotesPromise,
          purchasesPromise,
          tasksPromise,
        ]);
        if (cancelled) return;
        setLists({
          quotes: quotesRes.items,
          purchases: purchasesRes.items,
          tasks: tasksRes.items,
        });
      } catch {
        if (!cancelled) setLists(EMPTY_LISTS);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [hubVisible, includePurchasesAndTasks, reloadToken]);

  const patchLists = useCallback((patch: Partial<HubListSnapshot>) => {
    setLists((prev) => ({ ...prev, ...patch }));
  }, []);

  const onQuotesListChange = useCallback(
    (items: OrganizationDoorQuoteListItem[]) => patchLists({ quotes: items }),
    [patchLists],
  );

  const onPurchasesListChange = useCallback(
    (items: OrganizationDoorPurchaseListItem[]) => patchLists({ purchases: items }),
    [patchLists],
  );

  const onTasksListChange = useCallback(
    (items: OrganizationCalcCrewTaskListItem[]) => patchLists({ tasks: items }),
    [patchLists],
  );

  const counts = useMemo(
    () => (hubVisible ? doorCalculatorHubTabCounts(lists) : EMPTY_COUNTS),
    [hubVisible, lists],
  );

  return {
    counts,
    onQuotesListChange,
    onPurchasesListChange,
    onTasksListChange,
  };
}