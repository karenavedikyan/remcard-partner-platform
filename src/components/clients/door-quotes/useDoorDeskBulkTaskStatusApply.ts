"use client";

import { useCallback, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  calcCrewTaskBulkAssignSay,
  calcCrewTaskBulkNothingDoneSay,
  calcCrewTaskBulkStateSay,
} from "@/lib/organization-calc-crew-tasks/bulk-say";
import type { CalcCrewTaskDeskBulkStateUiAction } from "@/lib/organization-calc-crew-tasks/desk-bulk-status";
import { postOrganizationCalcCrewTasksBulk } from "@/lib/organization-calc-crew-tasks/api";

export function useDoorDeskBulkTaskStatusApply(input: {
  selectedIds: string[];
  onSay?: (message: string) => void;
  onReload: () => Promise<void>;
  onClearSelection: () => void;
  externalBusy?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  const runBulk = useCallback(
    async (
      action: CalcCrewTaskDeskBulkStateUiAction | "assign",
      executor?: string,
      successSay?: (done: number) => string,
    ) => {
      if (input.externalBusy || busy) return;
      const ids = input.selectedIds;
      if (!ids.length) return;
      setBusy(true);
      try {
        const response = await postOrganizationCalcCrewTasksBulk({
          action,
          ids,
          ...(action === "assign" && executor !== undefined ? { executor } : {}),
        });
        if (!response.done.length) {
          input.onSay?.(calcCrewTaskBulkNothingDoneSay());
          return;
        }
        input.onSay?.(
          successSay
            ? successSay(response.done.length)
            : calcCrewTaskBulkStateSay(response, ids.length),
        );
        input.onClearSelection();
        await input.onReload();
      } catch (caught) {
        const message =
          caught instanceof RemcardApiError
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : calcCrewTaskBulkNothingDoneSay();
        input.onSay?.(message);
      } finally {
        setBusy(false);
      }
    },
    [busy, input],
  );

  const applyState = useCallback(
    (uiAction: CalcCrewTaskDeskBulkStateUiAction) =>
      runBulk(uiAction),
    [runBulk],
  );

  const applyCrew = useCallback(
    (executor: string) => {
      const who = executor.trim();
      if (!who) return;
      return runBulk("assign", who, (done) => calcCrewTaskBulkAssignSay(who, done));
    },
    [runBulk],
  );

  return {
    busy: busy || Boolean(input.externalBusy),
    applyState,
    applyCrew,
  };
}