import type {
  OrganizationCalcCrewTaskListItem,
  OrganizationCalcCrewTaskStatusAction,
} from "@/lib/organization-calc-crew-tasks/types";

export type CalcCrewTaskDeskBulkStateUiAction = "work" | "done";

export const CALC_CREW_TASK_DESK_BULK_STATE_OPTIONS: ReadonlyArray<
  readonly [CalcCrewTaskDeskBulkStateUiAction, string]
> = [
  ["work", "В работе"],
  ["done", "Выполнено"],
];

export function resolveCalcCrewTaskDeskBulkStatusAction(
  item: OrganizationCalcCrewTaskListItem,
  uiAction: CalcCrewTaskDeskBulkStateUiAction,
): OrganizationCalcCrewTaskStatusAction | null {
  if (uiAction === "work") {
    if (item.status === "done") return "work";
    if (item.status === "new") return "work";
    return null;
  }
  if (uiAction === "done") {
    if (item.status === "work" || item.status === "new") return "done";
    return null;
  }
  return null;
}

export function calcCrewTaskDeskBulkCrewSay(executor: string, count: number): string {
  return `Исполнитель назначен: ${executor} · ${count}`;
}