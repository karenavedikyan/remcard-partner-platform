import type { OrganizationDoorQuotePerson } from "@/lib/organization-door-quotes/types";
import type {
  OrganizationCalcCrewTasksResponsibleOptionsResponse,
  OrganizationCalcCrewTasksResponsibleResponse,
} from "@/lib/organization-calc-crew-tasks/types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function assertString(obj: Record<string, unknown>, key: string, label: string): void {
  if (typeof obj[key] !== "string") {
    throw new Error(`${label}.${key}`);
  }
}

function assertDoorQuotePerson(raw: unknown, label: string): OrganizationDoorQuotePerson {
  if (!isRecord(raw)) throw new Error(label);
  assertString(raw, "userId", label);
  assertString(raw, "name", label);
  return { userId: raw.userId as string, name: raw.name as string };
}

export function assertOrganizationCalcCrewTaskResponsible(
  raw: unknown,
): OrganizationDoorQuotePerson | null {
  if (raw === null || raw === undefined) return null;
  return assertDoorQuotePerson(raw, "calcCrewTasks.item.responsible");
}

export function assertOrganizationCalcCrewTasksResponsibleOptionsResponse(
  raw: unknown,
): OrganizationCalcCrewTasksResponsibleOptionsResponse {
  if (!isRecord(raw)) throw new Error("calcCrewTasks.responsibleOptions");
  if (!Array.isArray(raw.users)) throw new Error("calcCrewTasks.responsibleOptions.users");
  const users = raw.users.map((u, i) =>
    assertDoorQuotePerson(u, `calcCrewTasks.responsibleOptions.users.${i}`),
  );
  return { users };
}

export function assertOrganizationCalcCrewTasksResponsibleResponse(
  raw: unknown,
): OrganizationCalcCrewTasksResponsibleResponse {
  if (!isRecord(raw)) throw new Error("calcCrewTasks.responsible");
  if (!Array.isArray(raw.done)) throw new Error("calcCrewTasks.responsible.done");
  const done = raw.done.map((id, i) => {
    if (typeof id !== "string") throw new Error(`calcCrewTasks.responsible.done.${i}`);
    return id;
  });
  if (!Array.isArray(raw.skipped)) throw new Error("calcCrewTasks.responsible.skipped");
  const skipped = raw.skipped.map((row, i) => {
    if (!isRecord(row)) throw new Error(`calcCrewTasks.responsible.skipped.${i}`);
    assertString(row, "id", `calcCrewTasks.responsible.skipped.${i}`);
    assertString(row, "reason", `calcCrewTasks.responsible.skipped.${i}`);
    return { id: row.id as string, reason: row.reason as string };
  });
  return { done, skipped };
}