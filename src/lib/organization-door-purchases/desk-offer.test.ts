import { describe, expect, it } from "vitest";
import { buildDoorPurchaseDeskSellerOfferPayload } from "@/lib/organization-door-purchases/desk-offer";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

const baseItem = (): OrganizationDoorPurchaseListItem => ({
  id: "dp-desk",
  quoteId: null,
  quoteIds: ["dq-a", "dq-b"],
  orderNo: null,
  client: "Клиент в списке",
  seller: "Поставщик",
  status: "draft",
  title: "Сборная заявка",
  lines: [{ k: "m1", name: "Короб", unit: "шт", qty: 2, est: null }],
  total: null,
  date: "2026-01-01",
  token: null,
  answer: null,
  invoice: null,
});

describe("buildDoorPurchaseDeskSellerOfferPayload", () => {
  it("omits customer and openings data for desk purchases without quoteId", () => {
    const payload = buildDoorPurchaseDeskSellerOfferPayload(baseItem());
    expect(payload.per).toEqual([]);
    expect(payload.quoteId).toBe("");
    expect(payload.showCustomerInDoc).toBe(false);
    expect(payload.purchaseLines).toHaveLength(1);
  });

  it("keeps customer flag when quoteId is set", () => {
    const payload = buildDoorPurchaseDeskSellerOfferPayload({
      ...baseItem(),
      quoteId: "dq-single",
      quoteIds: ["dq-single"],
    });
    expect(payload.quoteId).toBe("dq-single");
    expect(payload.showCustomerInDoc).toBe(true);
  });
});