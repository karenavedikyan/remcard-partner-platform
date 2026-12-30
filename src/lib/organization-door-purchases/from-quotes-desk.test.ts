import { describe, expect, it } from "vitest";
import {
  DOOR_QUOTE_PURCHASE_PICK_STATUSES,
  doorPurchasePickQuotes,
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