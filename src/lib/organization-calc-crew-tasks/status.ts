import type { OrganizationCalcCrewTaskStatus } from "@/lib/organization-calc-crew-tasks/types";

export const ORGANIZATION_CALC_CREW_TASK_STATUS_ORDER: OrganizationCalcCrewTaskStatus[] = [
  "new",
  "work",
  "done",
];

export function organizationCalcCrewTaskStatusLabel(status: OrganizationCalcCrewTaskStatus): string {
  switch (status) {
    case "new":
      return "Не назначено";
    case "work":
      return "В работе";
    case "done":
      return "Выполнено";
    default:
      return status;
  }
}

export function organizationCalcCrewTaskStatusTone(
  status: OrganizationCalcCrewTaskStatus,
): "" | "accent" | "good" {
  switch (status) {
    case "new":
      return "accent";
    case "work":
      return "good";
    default:
      return "";
  }
}