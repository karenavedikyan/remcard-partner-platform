// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  applyOrganizationDoorQuoteStatus,
  createOrganizationDoorQuoteStore,
  getOrganizationDoorQuoteDetail,
  listOrganizationDoorQuotesMine,
  listOrganizationDoorQuotesPublic,
  saveOrganizationDoorQuote,
  type OrganizationDoorQuoteRecord,
} from "@/lib/organization-door-quotes/server-logic";

const seed: OrganizationDoorQuoteRecord[] = [
  {
    id: "q1",
    authorId: "u1",
    client: "Анна",
    title: "Двери и проёмы",
    meta: "3 проёма",
    total: 88525,
    status: "quote",
    orderNo: null,
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
    state: { step: 4 },
  },
  {
    id: "d1",
    authorId: "u1",
    client: "",
    title: "Двери и проёмы",
    meta: "1 проём",
    total: 1000,
    status: "draft",
    orderNo: null,
    createdAt: "2026-12-27T08:00:00.000Z",
    updatedAt: "2026-12-27T09:00:00.000Z",
    state: { step: 4 },
  },
  {
    id: "d2",
    authorId: "u2",
    client: "",
    title: "T",
    meta: "1",
    total: 1,
    status: "draft",
    orderNo: null,
    createdAt: "2026-12-27T08:00:00.000Z",
    updatedAt: "2026-12-27T09:00:00.000Z",
    state: {},
  },
];

describe("organization door-quotes server-logic", () => {
  it("excludes drafts from public list", () => {
    const store = createOrganizationDoorQuoteStore(seed, 47);
    expect(listOrganizationDoorQuotesPublic(store)).toHaveLength(1);
  });

  it("lists mine by author sorted by updatedAt", () => {
    const store = createOrganizationDoorQuoteStore(seed, 47);
    const mine = listOrganizationDoorQuotesMine(store, "u1");
    expect(mine).toHaveLength(2);
    expect(mine[0]?.id).toBe("d1");
  });

  it("hides foreign draft on GET detail", () => {
    const store = createOrganizationDoorQuoteStore(seed, 1);
    expect(getOrganizationDoorQuoteDetail(store, "d2", "u1").ok).toBe(false);
    expect(getOrganizationDoorQuoteDetail(store, "d1", "u1").ok).toBe(true);
  });

  it("draft save ignored on non-draft id", () => {
    const store = createOrganizationDoorQuoteStore(seed, 5);
    const res = saveOrganizationDoorQuote(
      store,
      "u1",
      {
        id: "q1",
        client: "X",
        title: "T",
        meta: "M",
        total: 1,
        sent: false,
        draft: true,
        state: {},
      },
      () => "new",
    );
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.item.client).toBe("Анна");
  });

  it("promotes draft to quote", () => {
    const store = createOrganizationDoorQuoteStore(seed, 5);
    const res = saveOrganizationDoorQuote(
      store,
      "u1",
      {
        id: "d1",
        client: "Иван",
        title: "Двери",
        meta: "1 проём",
        total: 1200,
        sent: false,
        draft: false,
        state: {},
      },
      () => "new",
    );
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.item.status).toBe("quote");
  });

  it("rejects status change for draft", () => {
    const store = createOrganizationDoorQuoteStore(seed, 5);
    expect(applyOrganizationDoorQuoteStatus(store, "d1", "order").ok).toBe(false);
  });
});