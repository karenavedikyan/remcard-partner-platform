import { describe, expect, it } from "vitest";
import {
  doorDeskBulkStatusSay,
  resolveDoorDeskBulkPurchaseStatusAction,
  resolveDoorDeskBulkQuoteStatusAction,
} from "@/lib/organization-door-desk-lifecycle/bulk-status";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

const baseQuote = (over: Partial<OrganizationDoorQuoteListItem>): OrganizationDoorQuoteListItem => ({
  id: "q1",
  client: "Анна",
  phone: "",
  title: "Двери",
  meta: "2 проёма",
  total: 1000,
  noCalc: false,
  status: "quote",
  orderNo: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
  ...over,
});

const baseBuy = (over: Partial<OrganizationDoorPurchaseListItem>): OrganizationDoorPurchaseListItem => ({
  id: "b1",
  quoteId: null,
  quoteIds: [],
  orderNo: null,
  client: "",
  seller: "Тандор",
  status: "invoiced",
  title: "Двери",
  lines: [],
  total: 1000,
  date: "2026-12-20",
  token: null,
  answer: null,
  invoice: null,
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
  ...over,
});

describe("doorDeskBulkStatusSay", () => {
  it("matches prototype wording", () => {
    expect(doorDeskBulkStatusSay(3, 3)).toBe("Состояние изменено: 3");
    expect(doorDeskBulkStatusSay(2, 5)).toBe(
      "Состояние изменено: 2 из 5. Остальным оно не подходит",
    );
  });
});

describe("resolveDoorDeskBulkQuoteStatusAction", () => {
  it("maps quote tab actions", () => {
    expect(resolveDoorDeskBulkQuoteStatusAction(baseQuote({ status: "quote" }), "order", true)).toBe(
      "order",
    );
    expect(resolveDoorDeskBulkQuoteStatusAction(baseQuote({ status: "quote" }), "order", false)).toBe(
      null,
    );
    expect(resolveDoorDeskBulkQuoteStatusAction(baseQuote({ status: "lost" }), "back", true)).toBe(
      "back",
    );
  });

  it("maps order tab actions", () => {
    expect(
      resolveDoorDeskBulkQuoteStatusAction(
        baseQuote({ status: "order", orderNo: 1 }),
        "done",
        true,
      ),
    ).toBe("done");
    expect(
      resolveDoorDeskBulkQuoteStatusAction(
        baseQuote({ status: "done", orderNo: 1 }),
        "order",
        true,
      ),
    ).toBe("reopen");
  });
});

describe("resolveDoorDeskBulkPurchaseStatusAction", () => {
  it("maps buy bulk states to API", () => {
    expect(resolveDoorDeskBulkPurchaseStatusAction(baseBuy({ status: "invoiced" }), "paid")).toBe(
      "paid",
    );
    expect(resolveDoorDeskBulkPurchaseStatusAction(baseBuy({ status: "shipped" }), "received")).toBe(
      "received",
    );
    expect(resolveDoorDeskBulkPurchaseStatusAction(baseBuy({ status: "sent" }), "off")).toBe("cancel");
    expect(resolveDoorDeskBulkPurchaseStatusAction(baseBuy({ status: "off" }), "back")).toBe("restore");
  });
});