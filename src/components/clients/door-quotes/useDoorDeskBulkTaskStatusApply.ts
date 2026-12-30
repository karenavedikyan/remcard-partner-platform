"use client";

import { useCallback, useState } from "react";
import { doorDeskBulkStatusSay } from "@/lib/organization-door-desk-lifecycle/bulk-status";
import {
  calcCrewTaskDeskBulkCrewSay,
  resolveCalcCrewTaskDeskBulkStatusAction,
  type CalcCrewTaskDeskBulkStateUiAction,
} from "@/lib/organization-calc-crew-tasks/desk-bulk-status";
import type {
  OrganizationCalcCrewTaskListItem,
  OrganizationCalcCrewTaskStatusAction,
} from "@/lib/organization-calc-crew-tasks/types";

type PostStatus = (
  id: string,
  action: OrganizationCalcCrewTaskStatusAction,
  executor?: string,
) => Promise<{ item: OrganizationCalcCrewTaskListItem }>;

export function useDoorDeskBulkTaskStatusApply(input: {
  selectedIds: string[];
  items: OrganizationCalcCrewTaskListItem[];
  postStatus: PostStatus;
  onPatch: (item: OrganizationCalcCrewTaskListItem) => void;
  onSay?: (message: string) => void;
  onClearSelection: () => void;
  externalBusy?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  const applyState = useCallback(
    async (uiAction: CalcCrewTaskDeskBulkStateUiAction) => {
      if (input.externalBusy || busy) return;
      const ids = input.selectedIds;
      if (!ids.length) return;
      setBusy(true);
      const byId = new Map(input.items.map((x) => [x.id, x]));
      let changed = 0;
      try {
        for (const id of ids) {
          const item = byId.get(id);
          if (!item) continue;
          const action = resolveCalcCrewTaskDeskBulkStatusAction(item, uiAction);
          if (!action) continue;
          try {
            const res = await input.postStatus(id, action);
            input.onPatch(res.item);
            byId.set(id, res.item);
            changed += 1;
          } catch {
            /* несовместимое состояние */
          }
        }
        input.onSay?.(doorDeskBulkStatusSay(changed, ids.length));
        input.onClearSelection();
      } finally {
        setBusy(false);
      }
    },
    [busy, input],
  );

  const applyCrew = useCallback(
    async (executor: string) => {
      const who = executor.trim();
      if (!who || input.externalBusy || busy) return;
      const ids = input.selectedIds;
      if (!ids.length) return;
      setBusy(true);
      const byId = new Map(input.items.map((x) => [x.id, x]));
      let changed = 0;
      try {
        for (const id of ids) {
          const item = byId.get(id);
          if (!item) continue;
          try {
            const res = await input.postStatus(id, "assign", who);
            input.onPatch(res.item);
            byId.set(id, res.item);
            changed += 1;
          } catch {
            /* skip */
          }
        }
        if (changed) input.onSay?.(calcCrewTaskDeskBulkCrewSay(who, changed));
        input.onClearSelection();
      } finally {
        setBusy(false);
      }
    },
    [busy, input],
  );

  return {
    busy: busy || Boolean(input.externalBusy),
    applyState,
    applyCrew,
  };
}