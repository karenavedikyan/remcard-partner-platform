"use client";

import { useCallback, useState } from "react";
import {
  buildDoorDeskBulkPdfForCrewTasks,
  buildDoorDeskBulkPdfForPurchases,
  buildDoorDeskBulkPdfForQuotes,
} from "@/lib/organization-door-desk-lifecycle/bulk-pdf-build";
import { openDoorDeskBulkPdfPrint } from "@/lib/organization-door-desk-lifecycle/open-door-desk-bulk-pdf";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type DoorDeskBulkPdfKind = "quotes" | "purchases" | "tasks";

function bulkPdfOutcomeMessage(docCount: number, problemCount: number): string {
  if (problemCount === 0) {
    return `Открыта печать: документов ${docCount}`;
  }
  return `Открыта печать: документов ${docCount}. Не собрались: ${problemCount}`;
}

export function useDoorDeskBulkPdf(onSay?: (message: string) => void) {
  const [busy, setBusy] = useState(false);

  const runQuotes = useCallback(
    async (items: OrganizationDoorQuoteListItem[]) => {
      if (busy || !items.length) return;
      setBusy(true);
      try {
        const session = await buildDoorDeskBulkPdfForQuotes(items);
        const result = openDoorDeskBulkPdfPrint(session);
        if (!result.ok) {
          onSay?.(result.message);
          return;
        }
        onSay?.(bulkPdfOutcomeMessage(result.docCount, result.problemCount));
      } finally {
        setBusy(false);
      }
    },
    [busy, onSay],
  );

  const runPurchases = useCallback(
    (items: OrganizationDoorPurchaseListItem[]) => {
      if (busy || !items.length) return;
      setBusy(true);
      try {
        const session = buildDoorDeskBulkPdfForPurchases(items);
        const result = openDoorDeskBulkPdfPrint(session);
        if (!result.ok) {
          onSay?.(result.message);
          return;
        }
        onSay?.(bulkPdfOutcomeMessage(result.docCount, result.problemCount));
      } finally {
        setBusy(false);
      }
    },
    [busy, onSay],
  );

  const runTasks = useCallback(
    (
      items: OrganizationCalcCrewTaskListItem[],
      quoteMetaByQuoteId: Map<string, string>,
    ) => {
      if (busy || !items.length) return;
      setBusy(true);
      try {
        const session = buildDoorDeskBulkPdfForCrewTasks(items, quoteMetaByQuoteId);
        const result = openDoorDeskBulkPdfPrint(session);
        if (!result.ok) {
          onSay?.(result.message);
          return;
        }
        onSay?.(bulkPdfOutcomeMessage(result.docCount, result.problemCount));
      } finally {
        setBusy(false);
      }
    },
    [busy, onSay],
  );

  return { busy, runQuotes, runPurchases, runTasks };
}