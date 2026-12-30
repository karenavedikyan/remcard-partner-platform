import type {
  OrganizationCalcCrewTaskStatus,
  OrganizationCalcCrewTaskStatusAction,
} from "@/lib/organization-calc-crew-tasks/types";

export type CalcCrewTaskDeskActionUi = {
  action: OrganizationCalcCrewTaskStatusAction;
  label: string;
  primary?: boolean;
};

export function calcCrewTaskDeskPrimaryAction(
  status: OrganizationCalcCrewTaskStatus,
): CalcCrewTaskDeskActionUi | null {
  switch (status) {
    case "new":
      return { action: "assign", label: "Назначить", primary: true };
    case "work":
      return { action: "done", label: "Выполнено", primary: true };
    default:
      return null;
  }
}

export function calcCrewTaskDeskRowActions(
  status: OrganizationCalcCrewTaskStatus,
): CalcCrewTaskDeskActionUi[] {
  const primary = calcCrewTaskDeskPrimaryAction(status);
  const out: CalcCrewTaskDeskActionUi[] = [];
  if (primary) out.push(primary);
  if (status === "done") {
    out.push({ action: "work", label: "Вернуть в работу" });
  }
  return out;
}

export function calcCrewTaskStatusActionSay(action: OrganizationCalcCrewTaskStatusAction): string {
  switch (action) {
    case "assign":
      return "Задание назначено";
    case "done":
      return "Задание выполнено";
    case "work":
      return "Задание снова в работе";
    case "back":
      return "Задание снова в работе";
    default:
      return "Готово";
  }
}