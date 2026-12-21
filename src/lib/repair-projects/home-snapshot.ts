import type { RepairProjectCard } from "@/lib/repair-projects/types";
import type { RepairProjectTaskBoardRow } from "@/lib/repair-projects/team-types";
import { addDaysIso } from "@/lib/repair-projects/team-logic";

/** Первые N проектов в порядке ответа списка «Проекты» (как на /projects). */
export function repairProjectsHomeLatest(
  projects: RepairProjectCard[],
  limit = 3,
): RepairProjectCard[] {
  if (limit <= 0) return [];
  return projects.slice(0, limit);
}

export function repairProjectsHomeTodayTasks(
  rows: RepairProjectTaskBoardRow[],
  todayIso: string,
  limit = 5,
): RepairProjectTaskBoardRow[] {
  const weekEnd = addDaysIso(todayIso, 7);
  const open = rows.filter((t) => !t.done && !t.skipped);
  const relevant = open.filter((t) => {
    if (t.overdue) return true;
    if (!t.due) return false;
    return t.due >= todayIso && t.due <= weekEnd;
  });
  return relevant
    .sort((a, b) => {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      return (a.due ?? "9999").localeCompare(b.due ?? "9999");
    })
    .slice(0, limit);
}