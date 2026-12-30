// @vitest-environment node
/**
 * In-memory reference for the door-quotes API contract (tests only; not production).
 */
import { describe, expect, it } from "vitest";
import { doorQuoteListItemFixture } from "@/lib/organization-door-quotes/test-fixtures";
import type {
  OrganizationDoorQuoteListItem,
  OrganizationDoorQuoteSaveBody,
  OrganizationDoorQuoteStatus,
  OrganizationDoorQuoteStatusAction,
} from "@/lib/organization-door-quotes/types";

const DEFAULT_AUTHOR = { userId: "test-user", name: "Тест" };

type TestOrgStore = {
  items: OrganizationDoorQuoteListItem[];
  nextOrderNo: number;
  sentHistory: Set<string>;
};

function createTestOrgStore(
  seed: OrganizationDoorQuoteListItem[] = [],
  nextOrderNo = 1,
): TestOrgStore {
  const sentHistory = new Set<string>();
  for (const item of seed) {
    if (item.status === "client" || item.status === "order" || item.status === "done") {
      sentHistory.add(item.id);
    }
  }
  return { items: seed.map((x) => ({ ...x })), nextOrderNo, sentHistory };
}

function listNewestFirst(store: TestOrgStore): OrganizationDoorQuoteListItem[] {
  return store.items
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function testSave(
  store: TestOrgStore,
  body: OrganizationDoorQuoteSaveBody,
  newId: () => string,
) {
  const ts = new Date().toISOString();
  if (body.id) {
    const existing = store.items.find((x) => x.id === body.id);
    if (!existing) return { ok: false as const, status: 404 as const };
    if (existing.status === "order" || existing.status === "done") {
      return { ok: true as const, item: { ...existing }, locked: true };
    }
    let status: OrganizationDoorQuoteStatus = body.sent ? "client" : "quote";
    if (existing.status === "client" && !body.sent) status = "client";
    if (existing.status === "lost") status = body.sent ? "client" : "quote";
    if (body.sent) store.sentHistory.add(body.id);
    const item: OrganizationDoorQuoteListItem = {
      ...existing,
      client: body.client,
      title: body.title,
      meta: body.meta,
      total: Math.round(body.total),
      status,
      updatedAt: ts,
    };
    const idx = store.items.findIndex((x) => x.id === body.id);
    store.items[idx] = item;
    return { ok: true as const, item, locked: false };
  }
  const id = newId();
  const status: OrganizationDoorQuoteStatus = body.sent ? "client" : "quote";
  if (body.sent) store.sentHistory.add(id);
  const item: OrganizationDoorQuoteListItem = doorQuoteListItemFixture({
    id,
    client: body.client,
    title: body.title,
    meta: body.meta,
    total: Math.round(body.total),
    status,
    createdAt: ts,
    updatedAt: ts,
    author: DEFAULT_AUTHOR,
    responsible: null,
  });
  store.items.unshift(item);
  return { ok: true as const, item, locked: false };
}

function testApplyStatus(store: TestOrgStore, id: string, action: OrganizationDoorQuoteStatusAction) {
  const item = store.items.find((x) => x.id === id);
  if (!item) return { ok: false as const, status: 404 as const };
  const ts = new Date().toISOString();
  const cur = item.status;

  if (action === "order") {
    if (item.orderNo != null) return { ok: true as const, item: { ...item } };
    if (cur !== "quote" && cur !== "client") return { ok: false as const, status: 409 as const };
    item.status = "order";
    item.orderNo = store.nextOrderNo;
    store.nextOrderNo += 1;
    item.updatedAt = ts;
    return { ok: true as const, item: { ...item } };
  }
  if (action === "lost") {
    if (cur !== "quote" && cur !== "client") return { ok: false as const, status: 409 as const };
    item.status = "lost";
    item.updatedAt = ts;
    return { ok: true as const, item: { ...item } };
  }
  if (action === "back") {
    if (cur !== "lost") return { ok: false as const, status: 409 as const };
    item.status = store.sentHistory.has(id) ? "client" : "quote";
    item.updatedAt = ts;
    return { ok: true as const, item: { ...item } };
  }
  if (action === "done") {
    if (cur !== "order") return { ok: false as const, status: 409 as const };
    item.status = "done";
    item.updatedAt = ts;
    return { ok: true as const, item: { ...item } };
  }
  if (action === "reopen") {
    if (cur !== "done") return { ok: false as const, status: 409 as const };
    item.status = "order";
    item.updatedAt = ts;
    return { ok: true as const, item: { ...item } };
  }
  return { ok: false as const, status: 409 as const };
}

const seed: OrganizationDoorQuoteListItem[] = [
  doorQuoteListItemFixture({
    id: "q1",
    client: "Анна Смирнова",
    meta: "3 проёма",
    total: 88525,
    status: "quote",
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
  }),
  doorQuoteListItemFixture({
    id: "q2",
    client: "Марина Ковалёва",
    meta: "4 проёма",
    total: 96400,
    status: "client",
    createdAt: "2026-12-25T10:00:00.000Z",
    updatedAt: "2026-12-25T10:00:00.000Z",
  }),
];

describe("organization door-quotes server contract (test stub)", () => {
  it("assigns orderNo once and sorts newest first", () => {
    const store = createTestOrgStore(seed, 47);
    const order1 = testApplyStatus(store, "q1", "order");
    expect(order1.ok).toBe(true);
    if (!order1.ok) return;
    expect(order1.item.orderNo).toBe(47);

    const orderAgain = testApplyStatus(store, "q1", "order");
    expect(orderAgain.ok).toBe(true);
    if (!orderAgain.ok) return;
    expect(orderAgain.item.orderNo).toBe(47);

    expect(listNewestFirst(store)[0]?.id).toBe("q1");
  });

  it("lost, back, done, reopen transitions", () => {
    const store = createTestOrgStore(seed, 10);
    expect(testApplyStatus(store, "q2", "lost").ok).toBe(true);
    const back = testApplyStatus(store, "q2", "back");
    expect(back.ok).toBe(true);
    if (back.ok) expect(back.item.status).toBe("client");

    testApplyStatus(store, "q2", "order");
    testApplyStatus(store, "q2", "done");
    const reopen = testApplyStatus(store, "q2", "reopen");
    expect(reopen.ok).toBe(true);
    if (reopen.ok) expect(reopen.item.status).toBe("order");
  });

  it("rejects invalid transitions with 409", () => {
    const store = createTestOrgStore(seed, 1);
    expect(testApplyStatus(store, "q1", "done").ok).toBe(false);
    testApplyStatus(store, "q1", "order");
    expect(testApplyStatus(store, "q1", "lost").ok).toBe(false);
  });

  it("save locks order/done and restores lost to quote/client", () => {
    const store = createTestOrgStore(seed, 5);
    testApplyStatus(store, "q1", "order");
    const locked = testSave(
      store,
      {
        id: "q1",
        client: "X",
        title: "T",
        meta: "M",
        total: 1,
        sent: false,
        state: {},
      },
      () => "new",
    );
    expect(locked.ok).toBe(true);
    if (locked.ok) expect(locked.locked).toBe(true);

    testApplyStatus(store, "q2", "lost");
    const revived = testSave(
      store,
      {
        id: "q2",
        client: "Марина Ковалёва",
        title: "Двери",
        meta: "2 проёма",
        total: 50000,
        sent: true,
        state: {},
      },
      () => "new",
    );
    expect(revived.ok).toBe(true);
    if (revived.ok) expect(revived.item.status).toBe("client");
  });
});