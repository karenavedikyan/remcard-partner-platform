"use client";

import { useEffect, useState } from "react";
import { fetchRepairProjectStaffList } from "@/lib/repair-projects/api";
import type { RepairProjectStaffRow } from "@/lib/repair-projects/staff-types";

/** Список сотрудников для «Поручить» / «Кто делает»; ошибка не ломает окно. */
export function useRepairProjectStaffList(enabled: boolean): {
  staff: RepairProjectStaffRow[];
  loadFailed: boolean;
} {
  const [staff, setStaff] = useState<RepairProjectStaffRow[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchRepairProjectStaffList();
        if (!cancelled) {
          setStaff(res.staff ?? []);
          setLoadFailed(false);
        }
      } catch {
        if (!cancelled) {
          setStaff([]);
          setLoadFailed(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { staff, loadFailed };
}