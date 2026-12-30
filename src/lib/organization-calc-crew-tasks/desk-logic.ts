import type {
  OrganizationCalcCrewTaskListItem,
  OrganizationCalcCrewTaskStatus,
} from "@/lib/organization-calc-crew-tasks/types";
import { ORGANIZATION_CALC_CREW_TASK_STATUS_ORDER } from "@/lib/organization-calc-crew-tasks/status";

export type CalcCrewTasksDeskStatusFilter = "all" | OrganizationCalcCrewTaskStatus;

export function calcCrewTaskExecutorDisplayName(executor: string): string {
  const trimmed = executor.trim();
  return trimmed || "Исполнитель не назначен";
}

export function calcCrewTasksDeskPresentStatuses(
  items: OrganizationCalcCrewTaskListItem[],
): OrganizationCalcCrewTaskStatus[] {
  const present = new Set<OrganizationCalcCrewTaskStatus>();
  for (const it of items) present.add(it.status);
  return ORGANIZATION_CALC_CREW_TASK_STATUS_ORDER.filter((s) => present.has(s));
}

export function calcCrewTasksDeskFilterItems(
  items: OrganizationCalcCrewTaskListItem[],
  statusFilter: CalcCrewTasksDeskStatusFilter,
): OrganizationCalcCrewTaskListItem[] {
  return items.filter((it) => statusFilter === "all" || it.status === statusFilter);
}

export function calcCrewTasksDeskStatusFilterCount(
  items: OrganizationCalcCrewTaskListItem[],
  statusFilter: CalcCrewTasksDeskStatusFilter,
): number {
  return calcCrewTasksDeskFilterItems(items, statusFilter).length;
}

export function calcCrewTasksDeskOpenCount(items: OrganizationCalcCrewTaskListItem[]): number {
  return items.filter((it) => it.status !== "done").length;
}

export function calcCrewTaskDeskRowSubtitle(
  item: OrganizationCalcCrewTaskListItem,
  dateLabel: string,
): string {
  return [
    item.title,
    item.context,
    `работ: ${item.works.length}`,
    dateLabel,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function calcCrewTaskDeskUniqueExecutors(items: OrganizationCalcCrewTaskListItem[]): string[] {
  const set = new Set<string>();
  for (const it of items) {
    const name = it.executor.trim();
    if (name) set.add(name);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "ru"));
}