import { describe, expect, it } from "vitest";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import {
  doorDeskListMatchesPeriod,
  doorDeskListRecordAgeDays,
  doorQuoteDeskListApplyToolsFilters,
} from "@/lib/organization-door-quotes/desk-list-filters";

function quote(partial: Partial<OrganizationDoorQuoteListItem> & Pick<OrganizationDoorQuoteListItem, "id">) {
  return {
    client: "",
    phone: "",
    title: "Двери",
    meta: "",
    total: 0,
    noCalc: false,
    status: "quote" as const,
    orderNo: null,
    createdAt: "2026-12-30T12:00:00.000Z",
    updatedAt: "2026-12-30T12:00:00.000Z",
    ...partial,
  };
}

describe("doorDeskListRecordAgeDays", () => {
  const now = new Date(2026, 11, 30, 15, 0, 0);

  it("counts same calendar day as 0", () => {
    expect(doorDeskListRecordAgeDays("2026-12-30T08:00:00.000Z", now)).toBe(0);
    expect(doorDeskListRecordAgeDays("2026-12-30", now)).toBe(0);
  });

  it("counts prior calendar days", () => {
    expect(doorDeskListRecordAgeDays("2026-12-29T23:59:00.000Z", now)).toBe(1);
    expect(doorDeskListMatchesPeriod("2026-12-26", "7", now)).toBe(true);
    expect(doorDeskListMatchesPeriod("2026-12-01", "30", now)).toBe(true);
    expect(doorDeskListMatchesPeriod("2026-11-01", "30", now)).toBe(false);
  });
});

describe("doorQuoteDeskListApplyToolsFilters", () => {
  const now = new Date(2026, 11, 30, 12, 0, 0);
  const items = [
    quote({ id: "a", client: "Иван Петров", phone: "+79990001122", createdAt: "2026-12-30T10:00:00.000Z" }),
    quote({ id: "b", client: "Ольга Белова", createdAt: "2026-12-10T10:00:00.000Z" }),
  ];

  it("filters by search and period together", () => {
    const filtered = doorQuoteDeskListApplyToolsFilters(items, {
      query: "иван",
      period: "0",
      now,
    });
    expect(filtered.map((x) => x.id)).toEqual(["a"]);
  });

  it("matches order number in search", () => {
    const withOrder = [
      ...items,
      quote({ id: "c", client: "X", orderNo: 48, status: "order", createdAt: "2026-12-30T10:00:00.000Z" }),
    ];
    const filtered = doorQuoteDeskListApplyToolsFilters(withOrder, { query: "48", period: "all", now });
    expect(filtered.map((x) => x.id)).toEqual(["c"]);
  });
});