import { describe, expect, it } from "vitest";
import { doorPurchaseBlankLinesWithOrderParts } from "@/lib/organization-door-purchases/blank-order-lines";

describe("doorPurchaseBlankLinesWithOrderParts", () => {
  it("adds parts when order selected", () => {
    const lines = [{ k: "m1", name: "Короб", unit: "шт", qty: 2, est: null }];
    expect(doorPurchaseBlankLinesWithOrderParts(lines, "dq-order-1")).toEqual([
      {
        k: "m1",
        name: "Короб",
        unit: "шт",
        qty: 2,
        est: null,
        parts: [{ quoteId: "dq-order-1", qty: 2 }],
      },
    ]);
  });

  it("leaves lines plain without order", () => {
    const lines = [{ k: "m1", name: "Короб", unit: "шт", qty: 1, est: null }];
    expect(doorPurchaseBlankLinesWithOrderParts(lines, "")).toEqual(lines);
    expect(doorPurchaseBlankLinesWithOrderParts(lines, null)).toEqual(lines);
  });
});