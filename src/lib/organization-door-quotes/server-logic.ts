import type {
  OrganizationDoorQuoteListItem,
  OrganizationDoorQuoteSaveBody,
  OrganizationDoorQuoteStatus,
  OrganizationDoorQuoteStatusAction,
} from "@/lib/organization-door-quotes/types";

export type OrganizationDoorQuoteRecord = OrganizationDoorQuoteListItem & {
  authorId: string;
  state: Record<string, unknown>;
};

export type OrganizationDoorQuoteStore = {
  items: OrganizationDoorQuoteRecord[];
  nextOrderNo: number;
  sentHistory: Set<string>;
};

export function createOrganizationDoorQuoteStore(
  seed: OrganizationDoorQuoteRecord[] = [],
  nextOrderNo = 1,
): OrganizationDoorQuoteStore {
  const sentHistory = new Set<string>();
  for (const item of seed) {
    if (item.status === "client" || item.status === "order" || item.status === "done") {
      sentHistory.add(item.id);
    }
  }
  return {
    items: seed.map((x) => ({ ...x, state: { ...x.state } })),
    nextOrderNo,
    sentHistory,
  };
}

export function listOrganizationDoorQuotesPublic(
  store: OrganizationDoorQuoteStore,
): OrganizationDoorQuoteListItem[] {
  return store.items
    .filter((x) => x.status !== "draft")
    .map(stripRecord)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function listOrganizationDoorQuotesMine(
  store: OrganizationDoorQuoteStore,
  authorId: string,
): OrganizationDoorQuoteListItem[] {
  return store.items
    .filter((x) => x.authorId === authorId)
    .map(stripRecord)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function stripRecord(item: OrganizationDoorQuoteRecord): OrganizationDoorQuoteListItem {
  const { authorId: _a, state: _s, ...rest } = item;
  return rest;
}

export type DoorQuoteSaveInput = OrganizationDoorQuoteSaveBody & {
  draft?: boolean;
  state: Record<string, unknown>;
};

export type DoorQuoteSaveResult =
  | { ok: true; item: OrganizationDoorQuoteListItem; locked: boolean }
  | { ok: false; status: 404 | 409 };

export function saveOrganizationDoorQuote(
  store: OrganizationDoorQuoteStore,
  authorId: string,
  body: DoorQuoteSaveInput,
  newId: () => string,
): DoorQuoteSaveResult {
  const ts = new Date().toISOString();
  const isDraft = body.draft === true;

  if (body.id) {
    const existing = store.items.find((x) => x.id === body.id);
    if (!existing) return { ok: false, status: 404 };
    if (existing.authorId !== authorId) return { ok: false, status: 404 };

    if (isDraft) {
      if (existing.status !== "draft") {
        if (existing.status === "order" || existing.status === "done") {
          return { ok: true, item: stripRecord(existing), locked: true };
        }
        return { ok: true, item: stripRecord(existing), locked: false };
      }
      Object.assign(existing, {
        client: body.client,
        title: body.title,
        meta: body.meta,
        total: Math.round(body.total),
        state: body.state,
        updatedAt: ts,
      });
      return { ok: true, item: stripRecord(existing), locked: false };
    }

    if (existing.status === "order" || existing.status === "done") {
      return { ok: true, item: stripRecord(existing), locked: true };
    }

    let status: OrganizationDoorQuoteStatus = body.sent ? "client" : "quote";
    if (existing.status === "client" && !body.sent) status = "client";
    if (existing.status === "lost") status = body.sent ? "client" : "quote";
    if (existing.status === "draft") status = body.sent ? "client" : "quote";
    if (body.sent) store.sentHistory.add(body.id);

    Object.assign(existing, {
      client: body.client,
      title: body.title,
      meta: body.meta,
      total: Math.round(body.total),
      status,
      state: body.state,
      updatedAt: ts,
    });
    return { ok: true, item: stripRecord(existing), locked: false };
  }

  if (isDraft) {
    const id = newId();
    const item: OrganizationDoorQuoteRecord = {
      id,
      authorId,
      client: body.client,
      title: body.title,
      meta: body.meta,
      total: Math.round(body.total),
      status: "draft",
      orderNo: null,
      createdAt: ts,
      updatedAt: ts,
      state: body.state,
    };
    store.items.unshift(item);
    return { ok: true, item: stripRecord(item), locked: false };
  }

  const id = newId();
  const status: OrganizationDoorQuoteStatus = body.sent ? "client" : "quote";
  if (body.sent) store.sentHistory.add(id);
  const item: OrganizationDoorQuoteRecord = {
    id,
    authorId,
    client: body.client,
    title: body.title,
    meta: body.meta,
    total: Math.round(body.total),
    status,
    orderNo: null,
    createdAt: ts,
    updatedAt: ts,
    state: body.state,
  };
  store.items.unshift(item);
  return { ok: true, item: stripRecord(item), locked: false };
}

export function getOrganizationDoorQuoteDetail(
  store: OrganizationDoorQuoteStore,
  id: string,
  viewerId: string,
): { ok: true; item: OrganizationDoorQuoteRecord } | { ok: false; status: 404 } {
  const item = store.items.find((x) => x.id === id);
  if (!item) return { ok: false, status: 404 };
  if (item.status === "draft" && item.authorId !== viewerId) {
    return { ok: false, status: 404 };
  }
  return { ok: true, item: { ...item, state: { ...item.state } } };
}

export function applyOrganizationDoorQuoteStatus(
  store: OrganizationDoorQuoteStore,
  id: string,
  action: OrganizationDoorQuoteStatusAction,
): { ok: true; item: OrganizationDoorQuoteListItem } | { ok: false; status: 404 | 409 } {
  const item = store.items.find((x) => x.id === id);
  if (!item) return { ok: false, status: 404 };
  if (item.status === "draft") return { ok: false, status: 409 };

  const ts = new Date().toISOString();
  const cur = item.status;

  if (action === "order") {
    if (item.orderNo != null) return { ok: true, item: stripRecord(item) };
    if (cur !== "quote" && cur !== "client") return { ok: false, status: 409 };
    item.status = "order";
    item.orderNo = store.nextOrderNo;
    store.nextOrderNo += 1;
    item.updatedAt = ts;
    return { ok: true, item: stripRecord(item) };
  }
  if (action === "lost") {
    if (cur !== "quote" && cur !== "client") return { ok: false, status: 409 };
    item.status = "lost";
    item.updatedAt = ts;
    return { ok: true, item: stripRecord(item) };
  }
  if (action === "back") {
    if (cur !== "lost") return { ok: false, status: 409 };
    item.status = store.sentHistory.has(id) ? "client" : "quote";
    item.updatedAt = ts;
    return { ok: true, item: stripRecord(item) };
  }
  if (action === "done") {
    if (cur !== "order") return { ok: false, status: 409 };
    item.status = "done";
    item.updatedAt = ts;
    return { ok: true, item: stripRecord(item) };
  }
  if (action === "reopen") {
    if (cur !== "done") return { ok: false, status: 409 };
    item.status = "order";
    item.updatedAt = ts;
    return { ok: true, item: stripRecord(item) };
  }
  return { ok: false, status: 409 };
}