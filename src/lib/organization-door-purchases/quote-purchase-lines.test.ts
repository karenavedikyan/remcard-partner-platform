import { describe, expect, it } from "vitest";
import {
  doorQuoteStatePurchaseLinesFromCalc,
  parseDoorQuoteStatePurchaseLines,
} from "@/lib/organization-door-purchases/quote-purchase-lines";

describe("quote purchase lines", () => {
  it("maps calc lines like seller request", () => {
    const rows = doorQuoteStatePurchaseLinesFromCalc([
      {
        k: "box",
        draftKey: "box",
        name: "Короб",
        qty: 2,
        catalogUnit: 100,
        draftUnit: "",
        effectiveUnit: 100,
        lineSum: 200,
      },
    ]);
    expect(rows).toEqual([
      { k: "box", name: "Короб", unit: "шт", qty: 2, est: 100, seller: "" },
    ]);
  });

  it("parses state purchaseLines", () => {
    expect(
      parseDoorQuoteStatePurchaseLines({
        purchaseLines: [{ k: "a1", name: "Позиция", unit: "шт", qty: 3, seller: "Опт", est: 50 }],
      }),
    ).toEqual([{ k: "a1", name: "Позиция", unit: "шт", qty: 3, seller: "Опт", est: 50 }]);
  });
});