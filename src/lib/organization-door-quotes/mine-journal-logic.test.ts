import { describe, expect, it } from "vitest";
import {
  doorMineJournalDraftCount,
  doorMineJournalFilterCount,
  doorMineJournalFilterItems,
} from "@/lib/organization-door-quotes/mine-journal-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

const items: OrganizationDoorQuoteListItem[] = [
  {
    id: "1",
    client: "",
    title: "T",
    meta: "1 проём",
    total: 1,
    status: "draft",
    orderNo: null,
    createdAt: "a",
    updatedAt: "a",
  },
  {
    id: "2",
    client: "C",
    title: "T",
    meta: "2",
    total: 2,
    status: "quote",
    orderNo: null,
    createdAt: "b",
    updatedAt: "b",
  },
  {
    id: "3",
    client: "C",
    title: "T",
    meta: "2",
    total: 2,
    status: "lost",
    orderNo: null,
    createdAt: "c",
    updatedAt: "c",
  },
  {
    id: "4",
    client: "C",
    title: "T",
    meta: "2",
    total: 2,
    status: "order",
    orderNo: 1,
    createdAt: "d",
    updatedAt: "d",
  },
];

describe("doorMineJournalFilterItems", () => {
  it("filters by kind", () => {
    expect(doorMineJournalFilterItems(items, "draft")).toHaveLength(1);
    expect(doorMineJournalFilterItems(items, "quote")).toHaveLength(2);
    expect(doorMineJournalFilterItems(items, "project")).toHaveLength(1);
    expect(doorMineJournalFilterCount(items, "all")).toBe(4);
    expect(doorMineJournalDraftCount(items)).toBe(1);
  });
});