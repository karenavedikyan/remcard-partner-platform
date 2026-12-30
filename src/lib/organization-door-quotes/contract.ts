import { readDoorDeskLifecycleFields } from "@/lib/organization-door-desk-lifecycle/contract";
import type {
  OrganizationDoorQuoteListItem,
  OrganizationDoorQuoteDetailResponse,
  OrganizationDoorQuoteSaveResponse,
  OrganizationDoorQuoteStatusResponse,
  OrganizationDoorQuoteStatus,
  OrganizationDoorQuotesListResponse,
  OrganizationDoorQuoteOrderResponse,
  OrganizationDoorQuotePerson,
  OrganizationDoorQuotesResponsibleOptionsResponse,
  OrganizationDoorQuotesResponsibleResponse,
} from "@/lib/organization-door-quotes/types";

const STATUSES = new Set<OrganizationDoorQuoteStatus>([
  "draft",
  "quote",
  "client",
  "peer",
  "incoming",
  "lost",
  "order",
  "done",
]);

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

function assertStatus(v: unknown): OrganizationDoorQuoteStatus {
  if (typeof v !== "string" || !STATUSES.has(v as OrganizationDoorQuoteStatus)) {
    throw new Error("doorQuotes.status");
  }
  return v as OrganizationDoorQuoteStatus;
}

function assertOrderNo(v: unknown): number | null {
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error("doorQuotes.orderNo");
  }
  return v;
}

function assertDoorQuotePerson(raw: unknown, label: string): OrganizationDoorQuotePerson {
  if (!isRecord(raw)) throw new Error(label);
  assertString(raw, "userId", label);
  assertString(raw, "name", label);
  return { userId: raw.userId as string, name: raw.name as string };
}

function assertResponsible(raw: unknown): OrganizationDoorQuotePerson | null {
  if (raw === null) return null;
  return assertDoorQuotePerson(raw, "doorQuotes.item.responsible");
}

function assertDocs(raw: unknown): OrganizationDoorQuoteListItem["docs"] {
  if (!isRecord(raw)) throw new Error("doorQuotes.item.docs");
  for (const key of ["kp", "buy", "task"] as const) {
    if (typeof raw[key] !== "boolean") {
      throw new Error(`doorQuotes.item.docs.${key}`);
    }
  }
  return { kp: raw.kp as boolean, buy: raw.buy as boolean, task: raw.task as boolean };
}

export function assertOrganizationDoorQuoteListItem(raw: unknown): OrganizationDoorQuoteListItem {
  if (!isRecord(raw)) throw new Error("doorQuotes.item");
  assertString(raw, "id", "doorQuotes.item");
  assertString(raw, "client", "doorQuotes.item");
  assertString(raw, "phone", "doorQuotes.item");
  assertString(raw, "title", "doorQuotes.item");
  assertString(raw, "meta", "doorQuotes.item");
  assertNumber(raw, "total", "doorQuotes.item");
  const status = assertStatus(raw.status);
  const orderNo = assertOrderNo(raw.orderNo);
  if (typeof raw.noCalc !== "boolean") {
    throw new Error("doorQuotes.item.noCalc");
  }
  assertString(raw, "createdAt", "doorQuotes.item");
  assertString(raw, "updatedAt", "doorQuotes.item");
  const author = assertResponsible(raw.author);
  const responsible = assertResponsible(raw.responsible);
  const docs = assertDocs(raw.docs);
  const lifecycle = readDoorDeskLifecycleFields(raw);
  const appealId =
    typeof raw.appealId === "string"
      ? raw.appealId
      : raw.appealId === null
        ? null
        : undefined;

  return {
    id: raw.id as string,
    ...(appealId !== undefined ? { appealId } : {}),
    client: raw.client as string,
    phone: raw.phone as string,
    title: raw.title as string,
    meta: raw.meta as string,
    total: raw.total as number,
    noCalc: raw.noCalc as boolean,
    status,
    orderNo,
    createdAt: raw.createdAt as string,
    updatedAt: raw.updatedAt as string,
    author,
    responsible,
    docs,
    ...lifecycle,
  };
}

export function assertOrganizationDoorQuotesResponsibleOptionsResponse(
  raw: unknown,
): OrganizationDoorQuotesResponsibleOptionsResponse {
  if (!isRecord(raw)) throw new Error("doorQuotes.responsibleOptions");
  if (!Array.isArray(raw.users)) throw new Error("doorQuotes.responsibleOptions.users");
  const users = raw.users.map((u, i) => assertDoorQuotePerson(u, `doorQuotes.responsibleOptions.users.${i}`));
  return { users };
}

export function assertOrganizationDoorQuotesResponsibleResponse(
  raw: unknown,
): OrganizationDoorQuotesResponsibleResponse {
  if (!isRecord(raw)) throw new Error("doorQuotes.responsible");
  if (!Array.isArray(raw.done)) throw new Error("doorQuotes.responsible.done");
  const done = raw.done.map((id, i) => {
    if (typeof id !== "string") throw new Error(`doorQuotes.responsible.done.${i}`);
    return id;
  });
  if (!Array.isArray(raw.skipped)) throw new Error("doorQuotes.responsible.skipped");
  const skipped = raw.skipped.map((row, i) => {
    if (!isRecord(row)) throw new Error(`doorQuotes.responsible.skipped.${i}`);
    assertString(row, "id", `doorQuotes.responsible.skipped.${i}`);
    assertString(row, "reason", `doorQuotes.responsible.skipped.${i}`);
    return { id: row.id as string, reason: row.reason as string };
  });
  return { done, skipped };
}

export function assertOrganizationDoorQuoteOrderResponse(
  raw: unknown,
): OrganizationDoorQuoteOrderResponse {
  if (!isRecord(raw)) throw new Error("doorQuotes.order");
  const item = assertOrganizationDoorQuoteListItem(raw.item);
  return { item };
}

export function assertOrganizationDoorQuotesListResponse(
  raw: unknown,
): OrganizationDoorQuotesListResponse {
  if (!isRecord(raw)) throw new Error("doorQuotes.list");
  if (!Array.isArray(raw.items)) throw new Error("doorQuotes.list.items");
  const items = raw.items.map(assertOrganizationDoorQuoteListItem);
  if (typeof raw.canManageOrders !== "boolean") {
    throw new Error("doorQuotes.list.canManageOrders");
  }
  const canDelete = typeof raw.canDelete === "boolean" ? raw.canDelete : false;
  return { items, canManageOrders: raw.canManageOrders, canDelete };
}

export function assertOrganizationDoorQuoteDetailResponse(
  raw: unknown,
): OrganizationDoorQuoteDetailResponse {
  if (!isRecord(raw)) throw new Error("doorQuotes.detail");
  if (!isRecord(raw.item)) throw new Error("doorQuotes.detail.item");
  const base = assertOrganizationDoorQuoteListItem(raw.item);
  if (!isRecord(raw.item.state)) throw new Error("doorQuotes.detail.item.state");
  return { item: { ...base, state: raw.item.state as Record<string, unknown> } };
}

export function assertOrganizationDoorQuoteSaveResponse(
  raw: unknown,
): OrganizationDoorQuoteSaveResponse {
  if (!isRecord(raw)) throw new Error("doorQuotes.save");
  if (typeof raw.locked !== "boolean") throw new Error("doorQuotes.save.locked");
  const item = assertOrganizationDoorQuoteListItem(raw.item);
  return { item, locked: raw.locked };
}

export function assertOrganizationDoorQuoteStatusResponse(
  raw: unknown,
): OrganizationDoorQuoteStatusResponse {
  if (!isRecord(raw)) throw new Error("doorQuotes.status");
  const item = assertOrganizationDoorQuoteListItem(raw.item);
  return { item };
}