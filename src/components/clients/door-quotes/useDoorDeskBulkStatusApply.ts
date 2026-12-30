"use client";

import { useCallback, useState } from "react";
import { RemcardApiError } from "@/lib/api-client";
import {
  doorDeskBulkStatusSay,
  resolveDoorDeskBulkPurchaseStatusAction,
  resolveDoorDeskBulkQuoteStatusAction,
} from "@/lib/organization-door-desk-lifecycle/bulk-status";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorPurchaseStatusAction } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import type { OrganizationDoorQuoteStatusAction } from "@/lib/organization-door-quotes/types";

type QuotePost = (
  id: string,
  action: OrganizationDoorQuoteStatusAction,
) => Promise<{ item: OrganizationDoorQuoteListItem }>;

type PurchasePost = (
  id: string,
  action: OrganizationDoorPurchaseStatusAction,
) => Promise<{ item: OrganizationDoorPurchaseListItem }>;

export function useDoorDeskBulkQuoteStatusApply(input: {
  selectedIds: string[];
  items: OrganizationDoorQuoteListItem[];
  canManageOrders: boolean;
  postStatus: QuotePost;
  onPatch: (item: OrganizationDoorQuoteListItem) => void;
  onSay?: (message: string) => void;
  onClearSelection: () => void;
  externalBusy?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const apply = useCallback(
    async (uiAction: string) => {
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
          const action = resolveDoorDeskBulkQuoteStatusAction(
            item,
            uiAction,
            input.canManageOrders,
          );
          if (!action) continue;
          try {
            const res = await input.postStatus(id, action);
            input.onPatch(res.item);
            byId.set(id, res.item);
            changed += 1;
          } catch {
            /* несовместимое состояние или сеть — пропускаем */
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
  return { busy: busy || Boolean(input.externalBusy), apply };
}

export function useDoorDeskBulkPurchaseStatusApply(input: {
  selectedIds: string[];
  items: OrganizationDoorPurchaseListItem[];
  postStatus: PurchasePost;
  onPatch: (item: OrganizationDoorPurchaseListItem) => void;
  onSay?: (message: string) => void;
  onClearSelection: () => void;
  externalBusy?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const apply = useCallback(
    async (uiAction: string) => {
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
          const action = resolveDoorDeskBulkPurchaseStatusAction(item, uiAction);
          if (!action) continue;
          try {
            const res = await input.postStatus(id, action);
            input.onPatch(res.item);
            byId.set(id, res.item);
            changed += 1;
          } catch {
            /* skip */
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
  return { busy: busy || Boolean(input.externalBusy), apply };
}

export function doorDeskBulkStatusErrorSay(caught: unknown): string {
  if (caught instanceof RemcardApiError) return caught.message;
  if (caught instanceof Error) return caught.message;
  return "Не удалось изменить состояние";
}