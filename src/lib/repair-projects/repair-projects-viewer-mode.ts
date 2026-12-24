"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchRepairProjects } from "@/lib/repair-projects/api";
import { REPAIR_PROJECTS_HREF } from "@/lib/repair-projects/routes";
import {
  repairProjectListStaffMode,
  repairProjectStaffCanCreateProjects,
} from "@/lib/repair-projects/staff-logic";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

/** Подсказка режима для вкладок между переходами (не для ворот доступа). */
let viewerModeTabHint: Pick<RepairProjectListResponse, "viewerMode"> | null = null;

export function publishRepairProjectsListMeta(data: RepairProjectListResponse): void {
  viewerModeTabHint = { viewerMode: data.viewerMode };
}

export function peekRepairProjectsViewerModeTabHint():
  | Pick<RepairProjectListResponse, "viewerMode">
  | null {
  return viewerModeTabHint;
}

export function resetRepairProjectsListMetaForTests(): void {
  viewerModeTabHint = null;
}

/** Режим сотрудника для вкладок: ответ списка или подсказка, пока список грузится. */
export function repairProjectsStaffModeForTabs(
  listMeta: RepairProjectListResponse | null | undefined,
  listMetaLoading?: boolean,
): boolean {
  if (listMeta) return repairProjectListStaffMode(listMeta);
  if (listMetaLoading) {
    const hint = peekRepairProjectsViewerModeTabHint();
    if (hint) return repairProjectListStaffMode(hint);
  }
  return false;
}

export type RepairProjectsStaffGate = "pending" | "allowed" | "redirecting";

type StaffGateOptions = {
  /** Уже загруженный ответ fetchRepairProjects — повторный запрос не нужен. */
  listMeta?: RepairProjectListResponse | null;
  /** true: ждём listMeta с этой страницы. */
  listMetaLoading?: boolean;
};

function gateFromListMeta(listMeta: RepairProjectListResponse): RepairProjectsStaffGate {
  if (repairProjectListStaffMode(listMeta) && !repairProjectStaffCanCreateProjects(listMeta)) {
    return "redirecting";
  }
  return "allowed";
}

function useRepairProjectsStaffGateState(options?: StaffGateOptions): RepairProjectsStaffGate {
  const listMeta = options?.listMeta;
  const listMetaLoading = options?.listMetaLoading ?? false;
  const pageLoadsList = options?.listMeta !== undefined;

  const [gate, setGate] = useState<RepairProjectsStaffGate>(() => {
    if (listMetaLoading) return "pending";
    if (listMeta) return gateFromListMeta(listMeta);
    if (pageLoadsList) return "pending";
    return "pending";
  });

  useEffect(() => {
    if (listMetaLoading) {
      setGate("pending");
      return;
    }
    if (listMeta) {
      publishRepairProjectsListMeta(listMeta);
      setGate(gateFromListMeta(listMeta));
      return;
    }
    if (pageLoadsList) {
      setGate("pending");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchRepairProjects("active");
        if (cancelled) return;
        publishRepairProjectsListMeta(data);
        setGate(gateFromListMeta(data));
      } catch {
        if (!cancelled) setGate("allowed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listMeta, listMetaLoading, pageLoadsList]);

  return gate;
}

/** Блокирует ведущие страницы для сотрудника и уводит на /projects. */
export function useRepairProjectsStaffGate(options?: StaffGateOptions): RepairProjectsStaffGate {
  const router = useRouter();
  const gate = useRepairProjectsStaffGateState(options);
  useEffect(() => {
    if (gate === "redirecting") router.replace(REPAIR_PROJECTS_HREF);
  }, [gate, router]);
  return gate;
}