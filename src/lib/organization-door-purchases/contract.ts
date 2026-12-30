import { readDoorDeskLifecycleFields } from "@/lib/organization-door-desk-lifecycle/contract";
import { assertOrganizationDoorPurchaseResponsible } from "@/lib/organization-door-purchases/desk-responsible-contract";
import type {
  OrganizationDoorPurchaseFromQuotesPlanResponse,
  OrganizationDoorPurchaseFromQuotesResponse,
  OrganizationDoorPurchaseListItem,
  OrganizationDoorPurchaseMergeResponse,
  OrganizationDoorPurchaseSaveResponse,
  OrganizationDoorPurchaseSellerLineGroup,
  OrganizationDoorPurchaseStatus,
  OrganizationDoorPurchaseStatusResponse,
  OrganizationDoorPurchasesListResponse,
  PublicDoorPurchaseGetResponse,
} from "@/lib/organization-door-purchases/types";

const STATUSES = new Set<OrganizationDoorPurchaseStatus>([
  "draft",
  "sent",
  "invoiced",
  "paid",
  "shipped",
  "received",
  "off",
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

function assertStatus(v: unknown): OrganizationDoorPurchaseStatus {
  if (typeof v !== "string" || !STATUSES.has(v as OrganizationDoorPurchaseStatus)) {
    throw new Error("doorPurchases.status");
  }
  return v as OrganizationDoorPurchaseStatus;
}

function assertOrderNo(v: unknown): number | null {
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error("doorPurchases.orderNo");
  }
  return v;
}

function assertLines(v: unknown): OrganizationDoorPurchaseListItem["lines"] {
  if (!Array.isArray(v)) throw new Error("doorPurchases.lines");
  return v.map((raw, i) => {
    if (!isRecord(raw)) throw new Error(`doorPurchases.lines[${i}]`);
    assertString(raw, "k", `doorPurchases.lines[${i}]`);
    assertString(raw, "name", `doorPurchases.lines[${i}]`);
    assertString(raw, "unit", `doorPurchases.lines[${i}]`);
    assertNumber(raw, "qty", `doorPurchases.lines[${i}]`);
    const est = raw.est;
    if (est !== null && (typeof est !== "number" || !Number.isFinite(est))) {
      throw new Error(`doorPurchases.lines[${i}].est`);
    }
    const partsRaw = raw.parts;
    let parts: OrganizationDoorPurchaseListItem["lines"][number]["parts"];
    if (partsRaw !== undefined && partsRaw !== null) {
      if (!Array.isArray(partsRaw)) throw new Error(`doorPurchases.lines[${i}].parts`);
      parts = partsRaw.map((part, pi) => {
        if (!isRecord(part)) throw new Error(`doorPurchases.lines[${i}].parts[${pi}]`);
        assertString(part, "quoteId", `doorPurchases.lines[${i}].parts[${pi}]`);
        assertNumber(part, "qty", `doorPurchases.lines[${i}].parts[${pi}]`);
        return { quoteId: part.quoteId as string, qty: part.qty as number };
      });
    }
    return {
      k: raw.k as string,
      name: raw.name as string,
      unit: raw.unit as string,
      qty: raw.qty as number,
      est: est as number | null,
      ...(parts?.length ? { parts } : {}),
    };
  });
}

function assertSellerGroups(v: unknown): OrganizationDoorPurchaseSellerLineGroup[] {
  if (!Array.isArray(v)) throw new Error("doorPurchases.groups");
  return v.map((raw, i) => {
    if (!isRecord(raw)) throw new Error(`doorPurchases.groups[${i}]`);
    const seller = typeof raw.seller === "string" ? raw.seller : "";
    return { seller, lines: assertLines(raw.lines) };
  });
}

function assertTotal(v: unknown): number | null {
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error("doorPurchases.total");
  }
  return v;
}

function assertToken(v: unknown): string | null {
  if (v === null) return null;
  if (typeof v !== "string") throw new Error("doorPurchases.token");
  return v;
}

function assertQuoteId(v: unknown, label: string): string | null {
  if (v === null) return null;
  if (typeof v !== "string") throw new Error(`${label}.quoteId`);
  return v;
}

function assertQuoteIds(v: unknown, label: string): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new Error(`${label}.quoteIds`);
  return v.map((id, i) => {
    if (typeof id !== "string") throw new Error(`${label}.quoteIds[${i}]`);
    return id;
  });
}

function assertItem(raw: unknown, label: string): OrganizationDoorPurchaseListItem {
  if (!isRecord(raw)) throw new Error(label);
  assertString(raw, "id", label);
  const quoteId = assertQuoteId(raw.quoteId, label);
  const quoteIds = assertQuoteIds(raw.quoteIds, label);
  assertString(raw, "client", label);
  assertString(raw, "seller", label);
  assertString(raw, "title", label);
  assertString(raw, "date", label);
  const lifecycle = readDoorDeskLifecycleFields(raw);
  const responsible = assertOrganizationDoorPurchaseResponsible(raw.responsible);
  return {
    id: raw.id as string,
    quoteId,
    quoteIds,
    orderNo: assertOrderNo(raw.orderNo),
    client: raw.client as string,
    seller: raw.seller as string,
    status: assertStatus(raw.status),
    title: raw.title as string,
    lines: assertLines(raw.lines),
    total: assertTotal(raw.total),
    date: raw.date as string,
    token: assertToken(raw.token),
    answer: raw.answer === null || raw.answer === undefined ? null : (raw.answer as OrganizationDoorPurchaseListItem["answer"]),
    invoice:
      raw.invoice === null || raw.invoice === undefined
        ? null
        : (raw.invoice as OrganizationDoorPurchaseListItem["invoice"]),
    ...lifecycle,
    responsible,
  };
}

export function assertOrganizationDoorPurchasesListResponse(
  raw: unknown,
): OrganizationDoorPurchasesListResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.list");
  if (!Array.isArray(raw.items)) throw new Error("doorPurchases.list.items");
  const canDelete = typeof raw.canDelete === "boolean" ? raw.canDelete : false;
  return {
    items: raw.items.map((it, i) => assertItem(it, `doorPurchases.list.items[${i}]`)),
    canDelete,
  };
}

export function assertOrganizationDoorPurchaseSaveResponse(
  raw: unknown,
): OrganizationDoorPurchaseSaveResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.save");
  return { item: assertItem(raw.item, "doorPurchases.save.item") };
}

export function assertOrganizationDoorPurchaseMergeResponse(
  raw: unknown,
): OrganizationDoorPurchaseMergeResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.merge");
  return { item: assertItem(raw.item, "doorPurchases.merge.item") };
}

export function assertOrganizationDoorPurchaseFromQuotesPlanResponse(
  raw: unknown,
): OrganizationDoorPurchaseFromQuotesPlanResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.fromQuotesPlan");
  return { groups: assertSellerGroups(raw.groups) };
}

export function assertOrganizationDoorPurchaseFromQuotesResponse(
  raw: unknown,
): OrganizationDoorPurchaseFromQuotesResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.fromQuotes");
  if (!Array.isArray(raw.items)) throw new Error("doorPurchases.fromQuotes.items");
  return {
    items: raw.items.map((it, i) => assertItem(it, `doorPurchases.fromQuotes.items[${i}]`)),
  };
}

export function assertOrganizationDoorPurchaseStatusResponse(
  raw: unknown,
): OrganizationDoorPurchaseStatusResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.status");
  return { item: assertItem(raw.item, "doorPurchases.status.item") };
}

export function assertPublicDoorPurchaseGetResponse(raw: unknown): PublicDoorPurchaseGetResponse {
  if (!isRecord(raw)) throw new Error("doorPurchases.public");
  assertString(raw, "title", "doorPurchases.public");
  assertString(raw, "seller", "doorPurchases.public");
  if (!Array.isArray(raw.lines)) throw new Error("doorPurchases.public.lines");
  const from = raw.from;
  if (from !== null && typeof from !== "string") throw new Error("doorPurchases.public.from");
  return {
    status: assertStatus(raw.status),
    title: raw.title as string,
    seller: raw.seller as string,
    from: from as string | null,
    lines: raw.lines.map((line, i) => {
      if (!isRecord(line)) throw new Error(`doorPurchases.public.lines[${i}]`);
      assertString(line, "k", `doorPurchases.public.lines[${i}]`);
      assertString(line, "name", `doorPurchases.public.lines[${i}]`);
      assertString(line, "unit", `doorPurchases.public.lines[${i}]`);
      assertNumber(line, "qty", `doorPurchases.public.lines[${i}]`);
      return {
        k: line.k as string,
        name: line.name as string,
        unit: line.unit as string,
        qty: line.qty as number,
      };
    }),
    answer:
      raw.answer === null || raw.answer === undefined
        ? null
        : (raw.answer as PublicDoorPurchaseGetResponse["answer"]),
    invoice:
      raw.invoice === null || raw.invoice === undefined
        ? null
        : (raw.invoice as PublicDoorPurchaseGetResponse["invoice"]),
  };
}