import { readDoorDeskLifecycleFields } from "@/lib/organization-door-desk-lifecycle/contract";
import type {
  OrganizationDoorQuoteListItem,
  OrganizationDoorQuoteDetailResponse,
  OrganizationDoorQuoteSaveResponse,
  OrganizationDoorQuoteStatusResponse,
  OrganizationDoorQuoteStatus,
  OrganizationDoorQuotesListResponse,
  OrganizationDoorQuoteOrderResponse,
} from "@/lib/organization-door-quotes/types";

const STATUSES = new Set<OrganizationDoorQuoteStatus>([
  "draft",
  "quote",
  "client",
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
  const lifecycle = readDoorDeskLifecycleFields(raw);
  return {
    id: raw.id as string,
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
    ...lifecycle,
  };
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