// @vitest-environment node
import { describe, expect, it } from "vitest";
import { doorCalculatorHubTabCounts } from "@/lib/door-calculator/hub-tab-counts";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

function quote(
  id: string,
  status: OrganizationDoorQuoteListItem["status"],
  life?: Partial<Pick<OrganizationDoorQuoteListItem, "archivedAt" | "deletedAt">>,
): OrganizationDoorQuoteListItem {
  return {
    id,
    client: "",
    phone: "",
    title: "T",
    meta: "",
    total: 1,
    noCalc: false,
    status,
    orderNo: status === "order" || status === "done" ? 1 : null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    author: null,
    responsible: null,
    docs: { kp: false, buy: false, task: false },
    ...life,
  };
}

function purchase(
  id: string,
  status: OrganizationDoorPurchaseListItem["status"],
): OrganizationDoorPurchaseListItem {
  return {
    id,
    quoteId: null,
    quoteIds: [],
    orderNo: null,
    client: "",
    seller: "S",
    status,
    title: "T",
    lines: [],
    total: 0,
    date: "2026-01-01",
    token: null,
    answer: null,
    invoice: null,
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
  };
}

function task(
  id: string,
  status: OrganizationCalcCrewTaskListItem["status"],
): OrganizationCalcCrewTaskListItem {
  return {
    id,
    quoteId: null,
    orderNo: null,
    executor: "",
    title: "T",
    client: "",
    place: "",
    context: "",
    works: [],
    total: 0,
    status,
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    token: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("doorCalculatorHubTabCounts", () => {
  it("matches prototype deskCounts rules on active items only", () => {
    const quotes = [
      quote("q1", "quote"),
      quote("q2", "client"),
      quote("q3", "lost"),
      quote("q4", "order"),
      quote("q5", "done"),
      quote("q6", "quote", { archivedAt: "2026-01-02T00:00:00.000Z" }),
      quote("q7", "quote", { deletedAt: "2026-01-02T00:00:00.000Z" }),
    ];
    const purchases = [
      purchase("b1", "sent"),
      purchase("b2", "invoiced"),
      purchase("b3", "received"),
      purchase("b4", "draft"),
      purchase("b5", "paid"),
    ];
    const tasks = [task("t1", "new"), task("t2", "work"), task("t3", "done")];

    expect(
      doorCalculatorHubTabCounts({ quotes, purchases, tasks }),
    ).toEqual({
      quotes: 2,
      orders: 1,
      buys: 3,
      tasks: 2,
    });
  });
});