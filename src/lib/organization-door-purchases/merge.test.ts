import { describe, expect, it } from "vitest";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import {
  DOOR_PURCHASE_MERGE_DRAFT_ONLY,
  DOOR_PURCHASE_MERGE_NEED_TWO,
  DOOR_PURCHASE_MERGE_SAME_SELLER,
  doorPurchaseMergeValidationError,
} from "@/lib/organization-door-purchases/merge";

function item(
  partial: Pick<OrganizationDoorPurchaseListItem, "id" | "status" | "seller"> &
    Partial<OrganizationDoorPurchaseListItem>,
): OrganizationDoorPurchaseListItem {
  return {
    quoteId: null,
    quoteIds: [],
    orderNo: null,
    client: "",
    title: "",
    lines: [],
    total: null,
    date: "",
    token: null,
    answer: null,
    invoice: null,
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    ...partial,
  };
}

describe("doorPurchaseMergeValidationError", () => {
  it("requires at least two draft purchases for the same seller", () => {
    expect(doorPurchaseMergeValidationError([])).toBe(DOOR_PURCHASE_MERGE_NEED_TWO);
    expect(
      doorPurchaseMergeValidationError([item({ id: "a", status: "draft", seller: "Юг" })]),
    ).toBe(DOOR_PURCHASE_MERGE_NEED_TWO);
    expect(
      doorPurchaseMergeValidationError([
        item({ id: "a", status: "sent", seller: "Юг" }),
        item({ id: "b", status: "draft", seller: "Юг" }),
      ]),
    ).toBe(DOOR_PURCHASE_MERGE_DRAFT_ONLY);
    expect(
      doorPurchaseMergeValidationError([
        item({ id: "a", status: "draft", seller: "Юг" }),
        item({ id: "b", status: "draft", seller: "Север" }),
      ]),
    ).toBe(DOOR_PURCHASE_MERGE_SAME_SELLER);
    expect(
      doorPurchaseMergeValidationError([
        item({ id: "a", status: "draft", seller: "Юг" }),
        item({ id: "b", status: "draft", seller: "Юг" }),
      ]),
    ).toBeNull();
  });
});