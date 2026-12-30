import type { OrganizationDoorQuotePerson } from "@/lib/organization-door-quotes/types";
import type {
  OrganizationDoorPurchasesResponsibleOptionsResponse,
  OrganizationDoorPurchasesResponsibleResponse,
} from "@/lib/organization-door-purchases/types";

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

export function assertOrganizationDoorPurchaseResponsible(
  raw: unknown,
): OrganizationDoorQuotePerson | null {
  if (raw === null || raw === undefined) return null;
  return assertDoorQuotePerson(raw, "doorPurchases.item.responsible");
}

export function assertOrganizationDoorPurchasesResponsibleOptionsResponse(
  raw: unknown,
): OrganizationDoorPurchasesResponsibleOptionsResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.responsibleOptions");
  if (!Array.isArray(raw.users)) throw new Error("doorPurchases.responsibleOptions.users");
  const users = raw.users.map((u, i) =>
    assertDoorQuotePerson(u, `doorPurchases.responsibleOptions.users.${i}`),
  );
  return { users };
}

export function assertOrganizationDoorPurchasesResponsibleResponse(
  raw: unknown,
): OrganizationDoorPurchasesResponsibleResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.responsible");
  if (!Array.isArray(raw.done)) throw new Error("doorPurchases.responsible.done");
  const done = raw.done.map((id, i) => {
    if (typeof id !== "string") throw new Error(`doorPurchases.responsible.done.${i}`);
    return id;
  });
  if (!Array.isArray(raw.skipped)) throw new Error("doorPurchases.responsible.skipped");
  const skipped = raw.skipped.map((row, i) => {
    if (!isRecord(row)) throw new Error(`doorPurchases.responsible.skipped.${i}`);
    assertString(row, "id", `doorPurchases.responsible.skipped.${i}`);
    assertString(row, "reason", `doorPurchases.responsible.skipped.${i}`);
    return { id: row.id as string, reason: row.reason as string };
  });
  return { done, skipped };
}