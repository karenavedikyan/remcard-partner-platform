import { describe, expect, it } from "vitest";
import {
  DOOR_QUOTE_PURCHASE_PICK_STATUSES,
  doorPurchasePickQuotes,
  purchasePositionsLabel,
} from "@/lib/organization-door-purchases/from-quotes-desk";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

const quote = (
  id: string,
  status: OrganizationDoorQuoteListItem["status"],
): OrganizationDoorQuoteListItem => ({
  id,
  client: "Клиент",
  phone: "",
  title: "Двери",
  meta: "",
  total: 0,
  noCalc: false,
  status,
  orderNo: null,
  createdAt: "",
  updatedAt: "",
});

describe("doorPurchasePickQuotes", () => {
  it("includes quote and client only (Q_OPEN)", () => {
    expect(DOOR_QUOTE_PURCHASE_PICK_STATUSES.has("lost")).toBe(false);
    const items = [
      quote("1", "quote"),
      quote("2", "client"),
      quote("3", "lost"),
      quote("4", "order"),
    ];
    expect(doorPurchasePickQuotes(items).map((x) => x.id)).toEqual(["1", "2"]);
  });
});

describe("purchasePositionsLabel", () => {
  it("includes count with correct plural forms", () => {
    expect(purchasePositionsLabel(1)).toBe("1 позиция");
    expect(purchasePositionsLabel(2)).toBe("2 позиции");
    expect(purchasePositionsLabel(5)).toBe("5 позиций");
    expect(purchasePositionsLabel(21)).toBe("21 позиция");
    expect(purchasePositionsLabel(0)).toBe("позиций закупки нет");
  });
});