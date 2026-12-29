// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  doorQuoteDeskOrderItems,
  doorQuotesDeskFilterItems,
} from "@/lib/organization-door-quotes/desk-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

const items: OrganizationDoorQuoteListItem[] = [
  {
    id: "a",
    client: "A",
    phone: "",
    title: "T",
    noCalc: false,
    meta: "m",
    total: 1,
    status: "quote",
    orderNo: null,
    createdAt: "2026-12-27T00:00:00.000Z",
    updatedAt: "2026-12-27T00:00:00.000Z",
  },
  {
    id: "b",
    client: "B",
    phone: "",
    title: "T",
    noCalc: false,
    meta: "m",
    total: 2,
    status: "lost",
    orderNo: null,
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  },
  {
    id: "c",
    client: "C",
    phone: "",
    title: "T",
    noCalc: false,
    meta: "m",
    total: 3,
    status: "done",
    orderNo: 46,
    createdAt: "2026-12-25T00:00:00.000Z",
    updatedAt: "2026-12-25T00:00:00.000Z",
  },
  {
    id: "d",
    client: "D",
    phone: "",
    title: "T",
    noCalc: false,
    meta: "m",
    total: 4,
    status: "order",
    orderNo: 47,
    createdAt: "2026-12-24T00:00:00.000Z",
    updatedAt: "2026-12-24T00:00:00.000Z",
  },
];

describe("door quotes desk logic", () => {
  it("filters open/lost/all", () => {
    expect(doorQuotesDeskFilterItems(items, "open")).toHaveLength(1);
    expect(doorQuotesDeskFilterItems(items, "lost")).toHaveLength(1);
    expect(doorQuotesDeskFilterItems(items, "all")).toHaveLength(2);
  });

  it("sorts orders in work first then by orderNo desc", () => {
    const sorted = doorQuoteDeskOrderItems(items);
    expect(sorted.map((x) => x.id)).toEqual(["d", "c"]);
  });
});