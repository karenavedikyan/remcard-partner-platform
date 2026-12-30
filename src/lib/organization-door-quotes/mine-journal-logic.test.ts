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
  {
    id: "5",
    client: "C",
    title: "T",
    meta: "1",
    total: 1,
    status: "peer",
    orderNo: null,
    createdAt: "e",
    updatedAt: "e",
  },
  {
    id: "6",
    client: "",
    title: "T",
    meta: "1",
    total: 1,
    status: "incoming",
    orderNo: null,
    createdAt: "f",
    updatedAt: "f",
  },
];

describe("doorMineJournalFilterItems", () => {
  it("filters by kind", () => {
    expect(doorMineJournalFilterItems(items, "draft")).toHaveLength(1);
    expect(doorMineJournalFilterItems(items, "quote")).toHaveLength(2);
    expect(doorMineJournalFilterItems(items, "project")).toHaveLength(1);
    expect(doorMineJournalFilterItems(items, "peer")).toHaveLength(1);
    expect(doorMineJournalFilterItems(items, "incoming")).toHaveLength(1);
    expect(doorMineJournalFilterCount(items, "all")).toBe(6);
    expect(doorMineJournalDraftCount(items)).toBe(1);
  });
});