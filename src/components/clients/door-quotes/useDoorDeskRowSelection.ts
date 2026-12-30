"use client";

import { useCallback, useMemo, useState } from "react";

export function useDoorDeskRowSelection(rowIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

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

  return {
    selectedInView,
    selectedCount: selectedInView.length,
    allSelected,
    toggleOne,
    toggleAll,
    clearSelection,
  };
}