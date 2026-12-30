import { assertOrganizationCalcCrewTaskResponsible } from "@/lib/organization-calc-crew-tasks/desk-responsible-contract";
import type {
  OrganizationCalcCrewTaskListItem,
  OrganizationCalcCrewTaskSaveResponse,
  OrganizationCalcCrewTasksListResponse,
  OrganizationCalcCrewTaskStatus,
  OrganizationCalcCrewTaskStatusResponse,
  OrganizationCalcCrewTaskWorkLine,
  PublicCalcCrewTaskGetResponse,
} from "@/lib/organization-calc-crew-tasks/types";

const STATUSES = new Set<OrganizationCalcCrewTaskStatus>(["new", "work", "done"]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function assertString(obj: Record<string, unknown>, key: string, label: string): void {
  if (typeof obj[key] !== "string") {
    throw new Error(`${label}.${key}`);
  }
}

function assertNumber(obj: Record<string, unknown>, key: string, label: string): void {
  const n = obj[key];
  if (typeof n !== "number" || !Number.isFinite(n)) {
    throw new Error(`${label}.${key}`);
  }
}

function assertNullableString(v: unknown, label: string): string | null {
  if (v === null) return null;
  if (typeof v !== "string") throw new Error(label);
  return v;
}

function assertStatus(v: unknown): OrganizationCalcCrewTaskStatus {
  if (typeof v !== "string" || !STATUSES.has(v as OrganizationCalcCrewTaskStatus)) {
    throw new Error("calcCrewTasks.status");
  }
  return v as OrganizationCalcCrewTaskStatus;
}

function assertOrderNo(v: unknown): number | null {
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error("calcCrewTasks.orderNo");
  }
  return v;
}

function assertToken(v: unknown): string | null {
  if (v === null) return null;
  if (typeof v !== "string") throw new Error("calcCrewTasks.token");
  return v;
}

function assertWorks(v: unknown): OrganizationCalcCrewTaskWorkLine[] {
  if (!Array.isArray(v)) throw new Error("calcCrewTasks.works");
  return v.map((raw, i) => {
    if (!isRecord(raw)) throw new Error(`calcCrewTasks.works[${i}]`);
    assertString(raw, "name", `calcCrewTasks.works[${i}]`);
    assertString(raw, "unit", `calcCrewTasks.works[${i}]`);
    assertNumber(raw, "qty", `calcCrewTasks.works[${i}]`);
    assertNumber(raw, "price", `calcCrewTasks.works[${i}]`);
    return {
      name: raw.name as string,
      unit: raw.unit as string,
      qty: raw.qty as number,
      price: raw.price as number,
    };
  });
}

function assertItem(raw: unknown, label: string): OrganizationCalcCrewTaskListItem {
  if (!isRecord(raw)) throw new Error(label);
  assertString(raw, "id", label);
  assertString(raw, "executor", label);
  assertString(raw, "title", label);
  assertString(raw, "client", label);
  assertString(raw, "place", label);
  assertString(raw, "context", label);
  assertString(raw, "createdAt", label);
  assertString(raw, "updatedAt", label);
  const quoteId = raw.quoteId;
  if (quoteId !== null && typeof quoteId !== "string") {
    throw new Error(`${label}.quoteId`);
  }
  assertNumber(raw, "total", label);
  const responsible = assertOrganizationCalcCrewTaskResponsible(raw.responsible);
  return {
    id: raw.id as string,
    quoteId: quoteId as string | null,
    orderNo: assertOrderNo(raw.orderNo),
    executor: raw.executor as string,
    title: raw.title as string,
    client: raw.client as string,
    place: raw.place as string,
    context: raw.context as string,
    works: assertWorks(raw.works),
    total: raw.total as number,
    status: assertStatus(raw.status),
    archivedAt: assertNullableString(raw.archivedAt, `${label}.archivedAt`),
    deletedAt: assertNullableString(raw.deletedAt, `${label}.deletedAt`),
    purgeAt: assertNullableString(raw.purgeAt, `${label}.purgeAt`),
    daysLeft:
      raw.daysLeft === null
        ? null
        : typeof raw.daysLeft === "number" && Number.isFinite(raw.daysLeft)
          ? raw.daysLeft
          : (() => {
              throw new Error(`${label}.daysLeft`);
            })(),
    token: assertToken(raw.token),
    createdAt: raw.createdAt as string,
    updatedAt: raw.updatedAt as string,
    responsible,
  };
}

export function assertPublicCalcCrewTaskGetResponse(
  raw: unknown,
): PublicCalcCrewTaskGetResponse {
  if (!isRecord(raw)) throw new Error("calcCrewTasks.public");
  assertString(raw, "title", "calcCrewTasks.public");
  assertString(raw, "executor", "calcCrewTasks.public");
  assertString(raw, "context", "calcCrewTasks.public");
  assertNumber(raw, "total", "calcCrewTasks.public");
  const from = raw.from;
  if (from !== null && typeof from !== "string") {
    throw new Error("calcCrewTasks.public.from");
  }
  return {
    title: raw.title as string,
    executor: raw.executor as string,
    context: raw.context as string,
    works: assertWorks(raw.works),
    total: raw.total as number,
    from: from as string | null,
  };
}

export function assertOrganizationCalcCrewTasksListResponse(
  raw: unknown,
): OrganizationCalcCrewTasksListResponse {
  if (!isRecord(raw)) throw new Error("calcCrewTasks.list");
  if (!Array.isArray(raw.items)) throw new Error("calcCrewTasks.list.items");
  return {
    items: raw.items.map((it, i) => assertItem(it, `calcCrewTasks.list.items[${i}]`)),
  };
}

export function assertOrganizationCalcCrewTaskSaveResponse(
  raw: unknown,
): OrganizationCalcCrewTaskSaveResponse {
  if (!isRecord(raw)) throw new Error("calcCrewTasks.save");
  return { item: assertItem(raw.item, "calcCrewTasks.save.item") };
}

export function assertOrganizationCalcCrewTaskStatusResponse(
  raw: unknown,
): OrganizationCalcCrewTaskStatusResponse {
  if (!isRecord(raw)) throw new Error("calcCrewTasks.status");
  return { item: assertItem(raw.item, "calcCrewTasks.status.item") };
}

const BULK_SKIP = new Set(["not_found", "forbidden", "wrong_state"]);

export function assertOrganizationCalcCrewTaskBulkResponse(
  raw: unknown,
): import("@/lib/organization-calc-crew-tasks/types").OrganizationCalcCrewTaskBulkResponse {
  if (!isRecord(raw)) throw new Error("calcCrewTasks.bulk");
  if (!Array.isArray(raw.done)) throw new Error("calcCrewTasks.bulk.done");
  if (!Array.isArray(raw.skipped)) throw new Error("calcCrewTasks.bulk.skipped");
  for (const row of raw.skipped) {
    if (!isRecord(row) || typeof row.id !== "string") throw new Error("calcCrewTasks.bulk.skipped");
    if (typeof row.reason !== "string" || !BULK_SKIP.has(row.reason)) {
      throw new Error("calcCrewTasks.bulk.skipped.reason");
    }
  }
  return {
    done: raw.done.filter((id): id is string => typeof id === "string"),
    skipped: raw.skipped as Array<{ id: string; reason: "not_found" | "forbidden" | "wrong_state" }>,
  };
}