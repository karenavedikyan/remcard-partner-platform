import { doorDeskBulkStatusSay } from "@/lib/organization-door-desk-lifecycle/bulk-status";
import type { OrganizationCalcCrewTaskBulkResponse } from "@/lib/organization-calc-crew-tasks/types";

export function calcCrewTaskBulkAssignSay(executor: string, done: number): string {
  return `Исполнитель назначен: ${executor} · ${done}`;
}

export function calcCrewTaskBulkNothingDoneSay(): string {
  return "Не удалось выполнить действие. Повторите.";
}

export function calcCrewTaskBulkStateSay(response: OrganizationCalcCrewTaskBulkResponse, total: number): string {
  return doorDeskBulkStatusSay(response.done.length, total);
}