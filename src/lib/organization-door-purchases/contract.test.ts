import { describe, expect, it } from "vitest";
import { assertOrganizationDoorPurchaseSaveResponse } from "@/lib/organization-door-purchases/contract";

describe("organization door-purchases contract", () => {
  it("asserts save response", () => {
    const res = assertOrganizationDoorPurchaseSaveResponse({
      item: {
        id: "dp-1",
        quoteId: "dq-1",
        orderNo: null,
        client: "Клиент",
        seller: "Опт",
        status: "sent",
        title: "Двери",
        lines: [{ k: "box", name: "Короб", unit: "шт", qty: 2, est: 100 }],
        total: 200,
        date: "2026-01-01",
        token: "tok",
        answer: null,
        invoice: null,
      },
    });
    expect(res.item.id).toBe("dp-1");
  });
});