"use client";

import { useCallback, useMemo, useState } from "react";
import type { DoorDeskBulkConfirmKind } from "@/components/clients/door-quotes/DoorDeskBulkConfirmDialog";
import type { DoorDeskBucket, DoorDeskTab } from "@/lib/organization-door-desk-lifecycle/types";
import type { DoorDeskBulkAction } from "@/lib/organization-door-desk-lifecycle/types";
import {
  doorDeskBulkArchiveSay,
  doorDeskBulkDoneCount,
  doorDeskBulkPurgeSay,
  doorDeskBulkRestoreSay,
  doorDeskBulkTrashSay,
  doorDeskBulkUnarchiveSay,
} from "@/lib/organization-door-desk-lifecycle/bulk-say";

type BulkRunner = (
  action: DoorDeskBulkAction,
  ids: string[],
) => Promise<import("@/lib/organization-door-desk-lifecycle/types").DoorDeskBulkResponse>;

type Options = {
  tab: DoorDeskTab;
  bucket: DoorDeskBucket;
  rowIds: string[];
  canManageArchive: boolean;
  canDelete: boolean;
  onReload: () => Promise<void>;
  onSay?: (message: string) => void;
  runBulk: BulkRunner;
};

export function useDoorDeskBulkSelection({
  tab,
  bucket,
  rowIds,
  canManageArchive,
  canDelete,
  onReload,
  onSay,
  runBulk,
}: Options) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<DoorDeskBulkConfirmKind | null>(null);

  const rowIdSet = useMemo(() => new Set(rowIds), [rowIds]);
  const selectedInView = useMemo(
    () => selectedIds.filter((id) => rowIdSet.has(id)),
    [selectedIds, rowIdSet],
  );
  const allSelected = rowIds.length > 0 && selectedInView.length === rowIds.length;

  const clearSelection = useCallback(() => setSelectedIds([]), []);

  const toggleOne = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const toggleAll = useCallback(() => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !rowIdSet.has(id)));
      return;
    }
    setSelectedIds((prev) => [...new Set([...prev, ...rowIds])]);
  }, [allSelected, rowIdSet, rowIds]);

  const run = useCallback(
    async (action: DoorDeskBulkAction) => {
      const ids = selectedInView;
      if (!ids.length) return;
      setBusy(true);
      try {
        const response = await runBulk(action, ids);
        const done = doorDeskBulkDoneCount(response);
        if (action === "archive") onSay?.(doorDeskBulkArchiveSay(tab, done));
        else if (action === "unarchive") onSay?.(doorDeskBulkUnarchiveSay(done));
        else if (action === "trash") onSay?.(doorDeskBulkTrashSay(tab, done));
        else if (action === "restore") onSay?.(doorDeskBulkRestoreSay(done));
        else if (action === "purge") onSay?.(doorDeskBulkPurgeSay(done));
        clearSelection();
        await onReload();
      } catch {
        onSay?.("Не удалось выполнить действие. Повторите.");
      } finally {
        setBusy(false);
        setConfirm(null);
      }
    },
    [clearSelection, onReload, onSay, runBulk, selectedInView, tab],
  );

  const resetOnBucketChange = useCallback(() => clearSelection(), [clearSelection]);

  return {
    busy,
    confirm,
    setConfirm,
    selectedInView,
    selectedCount: selectedInView.length,
    allSelected,
    toggleOne,
    toggleAll,
    clearSelection,
    resetOnBucketChange,
    canManageArchive,
    canDelete,
    run,
  };
}